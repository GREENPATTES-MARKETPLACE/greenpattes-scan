<?php
// Tests des parties du module qui ne dépendent pas de PrestaShop : php prestashop/greenpattesscan/tests/run.php
require __DIR__ . '/../classes/GpsToken.php';
require __DIR__ . '/../classes/GpsCors.php';
require __DIR__ . '/../classes/GpsLimiteur.php';

$echecs = 0;
function verifie($nom, $ok) { global $echecs; echo ($ok ? 'ok   ' : 'ÉCHEC ') . $nom . PHP_EOL; if (!$ok) { $echecs++; } }

$secret = bin2hex(random_bytes(32));
$t = GpsToken::creer(42, 'hash-du-mot-de-passe', $secret, 1000);
$d = GpsToken::verifier($t, $secret, 2000);
verifie('jeton valide', $d && $d['c'] === 42);
verifie('version du mot de passe reconnue', $d && GpsToken::versionValide($d, 'hash-du-mot-de-passe'));
verifie('jeton refusé après changement de mot de passe', $d && !GpsToken::versionValide($d, 'nouveau-hash'));
verifie('jeton expiré refusé', GpsToken::verifier($t, $secret, 1000 + GpsToken::DUREE + 1) === null);
verifie('autre clé refusée', GpsToken::verifier($t, bin2hex(random_bytes(32)), 2000) === null);
list($charge, $sig) = explode('.', $t);
$falsifie = GpsToken::b64(json_encode(['c' => 1, 'v' => 'x', 'e' => 99999999999])) . '.' . $sig;
verifie('charge utile modifiée refusée', GpsToken::verifier($falsifie, $secret, 2000) === null);
verifie('jeton mal formé refusé', GpsToken::verifier('abc', $secret) === null && GpsToken::verifier('a.b.c', $secret) === null);
verifie('clé vide refusée', GpsToken::verifier($t, '', 2000) === null);

$orig = GpsCors::originesAutorisees("https://greenpattes-marketplace.github.io/\nhttp://localhost:5173, javascript:alert(1)  https://evil.example.com/path");
verifie('origines : nettoyage', $orig === ['https://greenpattes-marketplace.github.io', 'http://localhost:5173']);
verifie('origine autorisée', GpsCors::origineAcceptee('https://greenpattes-marketplace.github.io', $orig) === 'https://greenpattes-marketplace.github.io');
verifie('origine inconnue refusée', GpsCors::origineAcceptee('https://greenpattes-marketplace.github.io.evil.com', $orig) === null);
verifie('pas d\'origine', GpsCors::origineAcceptee(null, $orig) === null);

$etat = null; $autorises = 0;
for ($i = 0; $i < 8; $i++) { list($ok, $etat) = GpsLimiteur::decider($etat, 100 + $i); $autorises += $ok ? 1 : 0; }
verifie('5 tentatives autorisées sur 8', $autorises === GpsLimiteur::MAX);
list($ok) = GpsLimiteur::decider($etat, 100 + GpsLimiteur::FENETRE);
verifie('nouvelle fenêtre après 15 minutes', $ok);
verifie('clé de limitation : empreinte, insensible à la casse', GpsLimiteur::cle('email', 'A@B.fr ', 's') === GpsLimiteur::cle('email', 'a@b.fr', 's') && strlen(GpsLimiteur::cle('ip', '1.2.3.4', 's')) === 64);

echo $echecs ? "$echecs échec(s)\n" : "Tous les tests du module passent.\n";
exit($echecs ? 1 : 0);
