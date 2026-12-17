<?php
/**
 * API JSON de l'appli GREENPATTES Scan : index.php?fc=module&module=greenpattesscan&controller=api&action=…
 *
 * action=inscription  POST {email, motDePasse, prenom, nom, cgu: true}  → {jeton, client}
 * action=connexion    POST {email, motDePasse}                          → {jeton, client}
 * action=oubli        GET                                               → {url} (page « mot de passe oublié » de la boutique)
 * action=moi          GET  (Authorization: Bearer …)                    → {client, profils, favoris, historique}
 * action=donnees      PUT  (Authorization: Bearer …) {profils?, favoris?, historique?} → {ok}
 *
 * Sécurité : origines autorisées (CORS), jeton signé, tentatives limitées, réponses identiques pour un e-mail
 * inconnu ou un mauvais mot de passe, aucune donnée sensible renvoyée.
 */
class GreenpattesscanApiModuleFrontController extends ModuleFrontController
{
    const TAILLE_MAX = 200000; // octets

    public function initContent()
    {
        $this->repondre($this->traiter());
    }

    private function traiter()
    {
        $origine = GpsCors::origineAcceptee($_SERVER['HTTP_ORIGIN'] ?? null, GpsCors::originesAutorisees((string) Configuration::get('GPSCAN_ORIGINES')));
        if ($origine) {
            header('Access-Control-Allow-Origin: ' . $origine);
            header('Vary: Origin');
            header('Access-Control-Allow-Headers: Content-Type, Authorization');
            header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
            header('Access-Control-Max-Age: 600');
        } elseif (!empty($_SERVER['HTTP_ORIGIN'])) {
            return [403, ['erreur' => 'origine']];
        }
        $methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        if ($methode === 'OPTIONS') {
            return [204, null];
        }
        $action = (string) Tools::getValue('action');
        $corps = [];
        if (in_array($methode, ['POST', 'PUT'], true)) {
            $brut = file_get_contents('php://input', false, null, 0, self::TAILLE_MAX + 1);
            if (strlen((string) $brut) > self::TAILLE_MAX) {
                return [413, ['erreur' => 'trop-volumineux']];
            }
            $corps = json_decode((string) $brut, true);
            if (!is_array($corps)) {
                return [400, ['erreur' => 'json']];
            }
        }
        switch ($action . ':' . $methode) {
            case 'inscription:POST':
                return $this->inscription($corps);
            case 'connexion:POST':
                return $this->connexion($corps);
            case 'oubli:GET':
                return [200, ['url' => $this->context->link->getPageLink('password', true)]];
            case 'moi:GET':
                return $this->moi();
            case 'donnees:PUT':
                return $this->enregistrerDonnees($corps);
        }
        return [404, ['erreur' => 'action']];
    }

    private function sel()
    {
        return (string) Configuration::get('GPSCAN_SECRET');
    }

    private function limiter(string $email)
    {
        $ip = Tools::getRemoteAddr();
        return GpsLimiteur::tenter(GpsLimiteur::cle('ip', $ip, $this->sel()))
            && ($email === '' || GpsLimiteur::tenter(GpsLimiteur::cle('email', $email, $this->sel())));
    }

    private function inscription(array $c)
    {
        $email = trim((string) ($c['email'] ?? ''));
        $mdp = (string) ($c['motDePasse'] ?? '');
        $prenom = trim((string) ($c['prenom'] ?? ''));
        $nom = trim((string) ($c['nom'] ?? ''));
        if (!$this->limiter($email)) {
            return [429, ['erreur' => 'trop-de-tentatives']];
        }
        if (empty($c['cgu'])) {
            return [400, ['erreur' => 'cgu']];
        }
        if (!Validate::isEmail($email)) {
            return [400, ['erreur' => 'email']];
        }
        if (!Validate::isCustomerName($prenom) || !Validate::isCustomerName($nom) || $prenom === '' || $nom === '') {
            return [400, ['erreur' => 'nom']];
        }
        if (!Validate::isAcceptablePasswordLength($mdp) || !Validate::isAcceptablePasswordScore($mdp)) {
            return [400, ['erreur' => 'mot-de-passe-faible']];
        }
        if (Customer::customerExists($email, false, true)) {
            return [409, ['erreur' => 'compte-existant']];
        }
        $client = new Customer();
        $client->email = $email;
        $client->firstname = $prenom;
        $client->lastname = $nom;
        $client->passwd = \PrestaShop\PrestaShop\Adapter\ServiceLocator::get('\\PrestaShop\\PrestaShop\\Core\\Crypto\\Hashing')->hash($mdp);
        $client->newsletter = false;
        $client->optin = false;
        $client->is_guest = false;
        $client->active = true;
        $client->id_shop = (int) $this->context->shop->id;
        $client->id_lang = (int) $this->context->language->id;
        if (!$client->add()) {
            return [500, ['erreur' => 'creation']];
        }
        Db::getInstance()->insert('gpscan_donnees', [
            'id_customer' => (int) $client->id,
            'cgu_acceptees' => date('Y-m-d H:i:s'),
            'date_upd' => date('Y-m-d H:i:s'),
        ]);
        return [201, $this->session($client)];
    }

    private function connexion(array $c)
    {
        $email = trim((string) ($c['email'] ?? ''));
        $mdp = (string) ($c['motDePasse'] ?? '');
        if (!$this->limiter($email)) {
            return [429, ['erreur' => 'trop-de-tentatives']];
        }
        $client = new Customer();
        if (!Validate::isEmail($email) || $mdp === '' || !$client->getByEmail($email, $mdp) || !$client->active) {
            return [401, ['erreur' => 'identifiants']];
        }
        GpsLimiteur::effacer(GpsLimiteur::cle('email', $email, $this->sel()));
        return [200, $this->session($client)];
    }

    private function session(Customer $client)
    {
        return [
            'jeton' => GpsToken::creer((int) $client->id, (string) $client->passwd, $this->sel()),
            'client' => ['prenom' => $client->firstname, 'email' => $client->email],
        ];
    }

    /** Client authentifié par le jeton, ou null. */
    private function clientConnecte()
    {
        $entete = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
        if (!preg_match('/^Bearer\s+(\S+)$/', $entete, $m)) {
            return null;
        }
        $d = GpsToken::verifier($m[1], $this->sel());
        if (!$d) {
            return null;
        }
        $client = new Customer($d['c']);
        if (!Validate::isLoadedObject($client) || !$client->active || $client->deleted || !GpsToken::versionValide($d, (string) $client->passwd)) {
            return null;
        }
        return $client;
    }

    private function moi()
    {
        $client = $this->clientConnecte();
        if (!$client) {
            return [401, ['erreur' => 'session']];
        }
        $ligne = Db::getInstance()->getRow('SELECT profils, favoris, historique FROM `' . _DB_PREFIX_ . 'gpscan_donnees` WHERE id_customer = ' . (int) $client->id) ?: [];
        return [200, [
            'client' => ['prenom' => $client->firstname, 'email' => $client->email],
            'profils' => json_decode((string) ($ligne['profils'] ?? '[]'), true) ?: [],
            'favoris' => json_decode((string) ($ligne['favoris'] ?? '[]'), true) ?: [],
            'historique' => json_decode((string) ($ligne['historique'] ?? '[]'), true) ?: [],
        ]];
    }

    private function enregistrerDonnees(array $c)
    {
        $client = $this->clientConnecte();
        if (!$client) {
            return [401, ['erreur' => 'session']];
        }
        $valeurs = ['id_customer' => (int) $client->id, 'date_upd' => date('Y-m-d H:i:s')];
        foreach (['profils', 'favoris', 'historique'] as $cle) {
            if (array_key_exists($cle, $c)) {
                if (!is_array($c[$cle])) {
                    return [400, ['erreur' => $cle]];
                }
                $valeurs[$cle] = pSQL(json_encode(array_values($c[$cle]), JSON_UNESCAPED_UNICODE), true);
            }
        }
        $ok = Db::getInstance()->insert('gpscan_donnees', $valeurs, false, true, Db::ON_DUPLICATE_KEY);
        return $ok ? [200, ['ok' => true]] : [500, ['erreur' => 'enregistrement']];
    }

    private function repondre(array $r)
    {
        list($code, $donnees) = $r;
        http_response_code($code);
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        if ($donnees !== null) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode($donnees, JSON_UNESCAPED_UNICODE);
        }
        exit;
    }
}
