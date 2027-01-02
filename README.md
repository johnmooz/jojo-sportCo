# Jojo Sport Co

Dix sports collectifs en 3D : football, rugby, handball, basket, baseball, softball, volley, ballon prisonnier, hockey sur glace et ultimate.

**Page du jeu : https://johnmooz.github.io/jojo-sportCo/** · **Jouer : https://johnmooz.github.io/jojo-sportCo/jeu/**

**Version Windows : [Jojo_Sport_Co_Windows.zip](Jojo_Sport_Co_Windows.zip)** (décompresser, puis double-cliquer sur l'exécutable)

**Android et casque Meta Quest : [Jojo_Sport_Co.apk](Jojo_Sport_Co.apk)** (le même fichier)

![Jojo Sport Co](jeu/img/partage.jpg)

- PC, téléphone (tactile ou manette Bluetooth), casque VR (sur le terrain ou en stade miniature), application Windows
- Seul, à deux sur le même écran, ou en ligne avec un code à 4 lettres : gratuit, sans compte, jusqu'à 8 joueurs
- Match, tournoi en trois tours, Olympiades (cinq sports à la suite), entraînement ; 4 niveaux d'ordinateurs
- 12 joueurs avec leur coup spécial (désactivable), 8 équipes, 9 ballons, 8 lieux, 8 sols
- Objets surprises en option : piment turbo, boule de neige, bombe confettis, rayon mini...
- Records en ligne par sport

## Fichiers

| Dossier | Contenu |
|---|---|
| `jeu/js/sports.js` | réglages : sports, ballons, sols, lieux, équipes, joueurs, coups spéciaux, objets |
| `jeu/js/sim/` | règles, physique et ordinateurs (`terr` sports de terrain, `volley`, `prison`, `baseball`), copie réseau (`miroir`) |
| `jeu/js/perso.js`, `jeu/js/objets3d.js`, `jeu/js/terrain.js`, `jeu/js/lieux.js`, `jeu/js/view.js` | personnages, ballons, terrains, décors, affichage |
| `jeu/js/rendu.js` | reflets, ombres douces, bloom, lumière volumétrique, flou, étalonnage par lieu |
| `jeu/js/pbr.js`, `jeu/js/sols.js` | matières PBR calculées au chargement (bois, pierre, métal, sable, bitume...), sols |
| `jeu/js/gfx.js` | fabrique des décors : les formes répétées sont dessinées en une fois (instancing) |
| `jeu/js/net.js`, `jeu/js/vr.js`, `jeu/js/input.js`, `jeu/js/audio.js` | réseau, casque, commandes, sons |
| `windows/` | code du lanceur Windows (`sh construire.sh`) |
| `apk/` | code de l'application Android (`bash construire-apk.sh`) |

Bibliothèques : three.js et PeerJS (licence MIT), polices Bricolage Grotesque et Onest (OFL).

Après une modification de `jeu/`, refaire l'APK et augmenter `versionCode` dans `apk/AndroidManifest.xml`. La clé de signature n'est pas dans le dépôt : sans elle, une nouvelle version demande de désinstaller l'ancienne.

## Application iPhone et iPad

`Jojo_Sport_Co.ipa` est fabriqué par `python3 ios/construire-ipa.py` (Python et Pillow, sans Mac). Après une modification de `jeu/`, augmenter `version` dans `ios/app.json` et relancer ce script. L'IPA n'est pas signé : Sideloadly ou AltStore le signe à l'installation. `ios/programme-ios` est `ios/Application.swift` compilé avec Xcode ; il ne change pas quand le jeu change.
