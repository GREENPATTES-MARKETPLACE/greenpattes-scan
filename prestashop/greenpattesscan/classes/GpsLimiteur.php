<?php
/**
 * Limitation des tentatives (connexion, inscription) : au plus MAX tentatives par fenêtre de FENETRE secondes
 * pour une même clé (adresse IP ou e-mail, conservés sous forme d'empreinte, jamais en clair).
 */
class GpsLimiteur
{
    const MAX = 5;
    const FENETRE = 900; // 15 minutes

    /** Calcul pur, testable : [autorisé, nouvel état]. $etat = ['n' => nombre, 'debut' => horodatage] ou null. */
    public static function decider($etat, int $maintenant, int $max = self::MAX, int $fenetre = self::FENETRE): array
    {
        if (!$etat || $maintenant - (int) $etat['debut'] >= $fenetre) {
            return [true, ['n' => 1, 'debut' => $maintenant]];
        }
        $n = (int) $etat['n'] + 1;
        return [$n <= $max, ['n' => $n, 'debut' => (int) $etat['debut']]];
    }

    public static function cle(string $type, string $valeur, string $sel): string
    {
        return hash('sha256', $type . '|' . strtolower(trim($valeur)) . '|' . $sel);
    }

    /** Enregistre une tentative en base et renvoie vrai si elle est autorisée. */
    public static function tenter(string $cle): bool
    {
        $table = _DB_PREFIX_ . 'gpscan_tentative';
        // Effacement des traces de plus de 15 minutes (politique de confidentialité)
        Db::getInstance()->execute('DELETE FROM `' . $table . '` WHERE debut < ' . (int) (time() - self::FENETRE));
        $ligne = Db::getInstance()->getRow('SELECT n, debut FROM `' . $table . '` WHERE cle = \'' . pSQL($cle) . '\'');
        list($ok, $etat) = self::decider($ligne ?: null, time());
        Db::getInstance()->execute('REPLACE INTO `' . $table . '` (cle, n, debut) VALUES (\'' . pSQL($cle) . '\', ' . (int) $etat['n'] . ', ' . (int) $etat['debut'] . ')');
        return $ok;
    }

    public static function effacer(string $cle): void
    {
        Db::getInstance()->delete('gpscan_tentative', 'cle = \'' . pSQL($cle) . '\'');
    }
}
