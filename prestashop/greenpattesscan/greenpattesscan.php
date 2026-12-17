<?php
/**
 * GREENPATTES Scan — comptes de l'appli GREENPATTES Scan stockés dans PrestaShop 9.
 *
 * - Les comptes sont les comptes clients de la boutique (même e-mail, même mot de passe).
 * - Le module ajoute une API JSON (contrôleur « api ») pour l'appli : inscription, connexion, profils d'animaux, favoris.
 * - Aucune clé dans le code : la clé de signature des jetons est générée à l'installation.
 * - Le compte reste facultatif dans l'appli (RGPD) ; les données de l'appli sont supprimées avec le compte client.
 */
if (!defined('_PS_VERSION_')) {
    exit;
}

require_once __DIR__ . '/classes/GpsToken.php';
require_once __DIR__ . '/classes/GpsCors.php';
require_once __DIR__ . '/classes/GpsLimiteur.php';

class Greenpattesscan extends Module
{
    const ORIGINE_PAR_DEFAUT = 'https://greenpattes-marketplace.github.io';

    public function __construct()
    {
        $this->name = 'greenpattesscan';
        $this->tab = 'front_office_features';
        $this->version = '0.1.0';
        $this->author = 'GREENPATTES';
        $this->need_instance = 0;
        $this->ps_versions_compliancy = ['min' => '9.0.0', 'max' => _PS_VERSION_];
        $this->bootstrap = true;
        parent::__construct();
        $this->displayName = 'GREENPATTES Scan';
        $this->description = 'Comptes, profils d\'animaux et favoris de l\'appli GREENPATTES Scan, pour les clients de la boutique.';
    }

    public function install()
    {
        return parent::install()
            && $this->installerTables()
            && Configuration::updateValue('GPSCAN_SECRET', bin2hex(random_bytes(32)))
            && Configuration::updateValue('GPSCAN_ORIGINES', self::ORIGINE_PAR_DEFAUT)
            && $this->registerHook('actionObjectCustomerDeleteAfter')
            && $this->registerHook('registerGDPRConsent')
            && $this->registerHook('actionDeleteGDPRCustomer')
            && $this->registerHook('actionExportGDPRData');
    }

    public function uninstall()
    {
        $p = _DB_PREFIX_;
        return Db::getInstance()->execute("DROP TABLE IF EXISTS `{$p}gpscan_donnees`, `{$p}gpscan_tentative`")
            && Configuration::deleteByName('GPSCAN_SECRET')
            && Configuration::deleteByName('GPSCAN_ORIGINES')
            && parent::uninstall();
    }

    private function installerTables()
    {
        $p = _DB_PREFIX_;
        $moteur = _MYSQL_ENGINE_;
        return Db::getInstance()->execute("CREATE TABLE IF NOT EXISTS `{$p}gpscan_donnees` (
                `id_customer` INT UNSIGNED NOT NULL PRIMARY KEY,
                `profils` MEDIUMTEXT NULL,
                `favoris` MEDIUMTEXT NULL,
                `historique` MEDIUMTEXT NULL,
                `cgu_acceptees` DATETIME NULL,
                `date_upd` DATETIME NOT NULL
            ) ENGINE={$moteur} DEFAULT CHARSET=utf8mb4")
            && Db::getInstance()->execute("CREATE TABLE IF NOT EXISTS `{$p}gpscan_tentative` (
                `cle` CHAR(64) NOT NULL PRIMARY KEY,
                `n` INT UNSIGNED NOT NULL,
                `debut` INT UNSIGNED NOT NULL
            ) ENGINE={$moteur} DEFAULT CHARSET=utf8mb4");
    }

    /** Page de configuration : adresses autorisées à appeler l'API. */
    public function getContent()
    {
        $message = '';
        if (Tools::isSubmit('gpscan_enregistrer')) {
            $origines = GpsCors::originesAutorisees((string) Tools::getValue('GPSCAN_ORIGINES'));
            Configuration::updateValue('GPSCAN_ORIGINES', implode("\n", $origines));
            if (Tools::getValue('GPSCAN_NOUVELLE_CLE')) {
                Configuration::updateValue('GPSCAN_SECRET', bin2hex(random_bytes(32)));
            }
            $message = $this->displayConfirmation('Réglages enregistrés.');
        }
        $url = $this->context->link->getModuleLink($this->name, 'api', [], true);
        $origines = htmlspecialchars((string) Configuration::get('GPSCAN_ORIGINES'), ENT_QUOTES, 'UTF-8');
        $action = htmlspecialchars($_SERVER['REQUEST_URI'], ENT_QUOTES, 'UTF-8');
        return $message . '<form method="post" action="' . $action . '" class="panel">
            <h3>GREENPATTES Scan</h3>
            <p>Adresse de l\'API à indiquer à l\'appli : <code>' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8') . '</code></p>
            <div class="form-group"><label for="gpscan-origines">Adresses de l\'appli autorisées (une par ligne)</label>
            <textarea class="form-control" id="gpscan-origines" name="GPSCAN_ORIGINES" rows="3">' . $origines . '</textarea></div>
            <div class="checkbox"><label><input type="checkbox" name="GPSCAN_NOUVELLE_CLE" value="1"> Générer une nouvelle clé de signature (déconnecte tous les appareils)</label></div>
            <button type="submit" name="gpscan_enregistrer" class="btn btn-primary">Enregistrer</button>
        </form>';
    }

    public static function supprimerDonnees(int $idClient): bool
    {
        return Db::getInstance()->delete('gpscan_donnees', 'id_customer = ' . $idClient);
    }

    public function hookActionObjectCustomerDeleteAfter($params)
    {
        if (!empty($params['object']->id)) {
            self::supprimerDonnees((int) $params['object']->id);
        }
    }

    public function hookActionDeleteGDPRCustomer($client)
    {
        if (!empty($client['id'])) {
            self::supprimerDonnees((int) $client['id']);
        }
        return json_encode(true);
    }

    public function hookActionExportGDPRData($client)
    {
        if (empty($client['id'])) {
            return json_encode([]);
        }
        $ligne = Db::getInstance()->getRow('SELECT profils, favoris, cgu_acceptees, date_upd FROM `' . _DB_PREFIX_ . 'gpscan_donnees` WHERE id_customer = ' . (int) $client['id']);
        return json_encode($ligne ? [$ligne] : []);
    }
}
