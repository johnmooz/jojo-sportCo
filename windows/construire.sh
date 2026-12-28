#!/bin/sh
# Construit Jojo_Sport_Co_Windows.zip (Go installé). Depuis le dossier windows : sh construire.sh
set -e
cd "$(dirname "$0")"; rm -rf jeu sortie; mkdir -p jeu "sortie/Jojo Sport Co"
cp -r ../index.html ../style.css ../scores.js ../quitter-vr.js ../manifest.webmanifest ../js ../lib ../fonts ../img jeu/
python3 icone.py
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H=windowsgui" -o "sortie/Jojo Sport Co/Jojo Sport Co.exe" .
cp LISEZ-MOI.txt "sortie/Jojo Sport Co/"; rm -f ../Jojo_Sport_Co_Windows.zip
(cd sortie && zip -qr ../../Jojo_Sport_Co_Windows.zip "Jojo Sport Co"); rm -rf jeu sortie
