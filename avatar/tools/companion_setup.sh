#!/usr/bin/env bash
# Gabriele · avatar AI — runtime setup on another device (D82).
# The plugin (code) comes from GitHub; the heavy, git-excluded runtime (ICT-FaceKit buffers, fit, textures, shirt; optional
# Kokoro voice) comes from a public release asset of the same repository (D84), checked by SHA-256, then three.js from npm.
#   bash tools/companion_setup.sh            card runtime only (3D avatar, text; no voice)
#   bash tools/companion_setup.sh --voice    also the local voice (Kokoro, ~340 MB, plus a Python venv)
# Everything goes to $GABRIELE_RUNTIME (default ~/.neurocinema/companion). Nothing is uploaded anywhere.
set -euo pipefail
REPO="${GABRIELE_REPO:-rickpic/neurocinema}"; TAG="${GABRIELE_RUNTIME_TAG:-companion-runtime-v1.1.0}"
RT="${GABRIELE_RUNTIME:-$HOME/.neurocinema/companion}"; VOICE=0; [ "${1:-}" = "--voice" ] && VOICE=1
HERE="$(cd "$(dirname "$0")/.." && pwd)"
need() { command -v "$1" >/dev/null || { echo "Manca $1: installalo e riprova ($2)."; exit 1; }; }
need node "https://nodejs.org, versione 24+"; need npm "con Node"; need curl "di sistema"
echo "Runtime: $RT"
echo "Scaricherò: dalla release pubblica $TAG di $REPO (asset del companion, circa 30 MB)$([ $VOICE = 1 ] && echo ' più la voce (circa 340 MB)'), e three.js 0.188.0 da npm (circa 21 MB)."
read -r -p "Procedo? [s/N] " ok; [ "$ok" = "s" ] || [ "$ok" = "S" ] || { echo "Annullato."; exit 0; }
mkdir -p "$RT/build"; TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
URL="https://github.com/$REPO/releases/download/$TAG"; SHA_RUNTIME="aa67ec98c955303b75b2b716fe511f31c9cc793ae6904ad39bd3833656d17dc1"
curl -fL --retry 2 -o "$TMP/companion-runtime-1.1.0.tar.gz" "$URL/companion-runtime-1.1.0.tar.gz"
echo "$SHA_RUNTIME  $TMP/companion-runtime-1.1.0.tar.gz" | shasum -a 256 -c - || { echo "Impronta SHA-256 diversa: pacchetto scartato."; exit 1; }
if [ $VOICE = 1 ]; then echo "La voce non è ancora pubblicata nella release: per ora solo avatar e testo."; VOICE=0; fi
tar -xzf "$TMP/companion-runtime-1.1.0.tar.gz" -C "$RT"
npm --prefix "$RT" install --no-audit --no-fund --save-exact three@0.188.0 >/dev/null
if [ $VOICE = 1 ]; then
  need python3 "3.11+"; python3 -m venv "$RT/tools/.venv"
  "$RT/tools/.venv/bin/pip" install -q -r "$HERE/tools/requirements.lock.txt"
fi
echo "Fatto. Il connettore usa $RT (variabile GABRIELE_RUNTIME per cambiarlo). Riavvia Claude Code o Claude Desktop."
