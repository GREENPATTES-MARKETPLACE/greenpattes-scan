<?php
/**
 * Jeton signé (HMAC-SHA256) remis à l'appli GREENPATTES Scan après connexion.
 * Format : base64url(charge utile JSON) . "." . base64url(signature)
 * La clé de signature est générée à l'installation du module (Configuration GPSCAN_SECRET) :
 * elle n'est jamais écrite dans le code ni dans le dépôt.
 */
class GpsToken
{
    const DUREE = 2592000; // 30 jours

    public static function b64(string $s): string
    {
        return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    }

    public static function unb64(string $s)
    {
        $s = strtr($s, '-_', '+/');
        return base64_decode($s . str_repeat('=', (4 - strlen($s) % 4) % 4), true);
    }

    /** Crée un jeton pour un client ; $version change quand le mot de passe change (déconnexion des appareils). */
    public static function creer(int $idClient, string $version, string $secret, ?int $maintenant = null): string
    {
        $maintenant = $maintenant ?? time();
        $charge = self::b64(json_encode(['c' => $idClient, 'v' => substr(hash('sha256', $version), 0, 16), 'e' => $maintenant + self::DUREE]));
        return $charge . '.' . self::b64(hash_hmac('sha256', $charge, $secret, true));
    }

    /** Renvoie ['c' => id client, 'v' => version] si le jeton est valide et non expiré, sinon null. */
    public static function verifier(string $jeton, string $secret, ?int $maintenant = null)
    {
        $maintenant = $maintenant ?? time();
        $parts = explode('.', $jeton);
        if (count($parts) !== 2 || $secret === '') {
            return null;
        }
        $attendu = self::b64(hash_hmac('sha256', $parts[0], $secret, true));
        if (!hash_equals($attendu, $parts[1])) {
            return null;
        }
        $donnees = json_decode((string) self::unb64($parts[0]), true);
        if (!is_array($donnees) || !isset($donnees['c'], $donnees['e'], $donnees['v']) || $donnees['e'] < $maintenant) {
            return null;
        }
        return ['c' => (int) $donnees['c'], 'v' => (string) $donnees['v']];
    }

    public static function versionValide(array $donnees, string $version): bool
    {
        return hash_equals(substr(hash('sha256', $version), 0, 16), $donnees['v']);
    }
}
