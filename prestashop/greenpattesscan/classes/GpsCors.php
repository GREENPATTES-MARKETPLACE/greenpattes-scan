<?php
/** Origines autorisées à appeler l'API (adresse de l'appli), réglables dans la configuration du module. */
class GpsCors
{
    public static function originesAutorisees(string $reglage): array
    {
        $liste = preg_split('/[\s,]+/', trim($reglage)) ?: [];
        return array_values(array_filter(array_map(function ($o) {
            return rtrim(strtolower($o), '/');
        }, $liste), function ($o) {
            return (bool) preg_match('#^https?://[a-z0-9.-]+(:\d+)?$#', $o);
        }));
    }

    /** Renvoie l'origine à renvoyer dans Access-Control-Allow-Origin, ou null si elle n'est pas autorisée. */
    public static function origineAcceptee(?string $origine, array $autorisees)
    {
        if (!$origine) {
            return null;
        }
        $o = rtrim(strtolower($origine), '/');
        return in_array($o, $autorisees, true) ? $o : null;
    }
}
