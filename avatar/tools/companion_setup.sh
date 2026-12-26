#!/usr/bin/env bash
# Gabriele · avatar AI — runtime setup on another device (D82).
# The plugin (code) comes from GitHub; the heavy, git-excluded runtime (ICT-FaceKit buffers, fit, textures, shirt; optional
# Kokoro voice) comes from a release asset of the same private repository, then three.js from npm.
#   bash tools/companion_setup.sh            card runtime only (3D avatar, text; no voice)
#   bash tools/companion_setup.sh --voice    also the local voice (Kokoro, ~340 MB, plus a Python venv)
# Everything goes to $GABRIELE_RUNTIME (default ~/.neurocinema/companion). Nothing is uploaded anywhere.
set -euo pipefail
REPO="${GABRIELE_REPO:-rickpic/neurocinema}"; TAG="${GABRIELE_RUNTIME_TAG:-companion-runtime-v1.1.0}"
RT="${GABRIELE_RUNTIME:-$HOME/.neurocinema/companion}"; VOICE=0; [ "${1:-}" = "--voice" ] && VOICE=1
HERE="$(cd "$(dirname "$0")/.." && pwd)"
need() { command -v "$1" >/dev/null || { echo "Manca $1: installalo e riprova ($2)."; exit 1; }; }
need node "https://nodejs.org, versione 24+"; need npm "con Node"; need gh "https://cli.github.com, poi 'gh auth login'"
echo "Runtime: $RT"
echo "Scaricherò: dal repository privato $REPO la release $TAG (asset del companion, circa 30 MB)$([ $VOICE = 1 ] && echo ' più la voce (circa 340 MB)'), e three.js 0.188.0 da npm (circa 21 MB)."
read -r -p "Procedo? [s/N] " ok; [ "$ok" = "s" ] || [ "$ok" = "S" ] || { echo "Annullato."; exit 0; }
mkdir -p "$RT/build"; TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
gh release download "$TAG" -R "$REPO" -p 'companion-runtime-*.tar.gz' -D "$TMP"
[ $VOICE = 1 ] && gh release download "$TAG" -R "$REPO" -p 'companion-voice-*.tar.gz' -D "$TMP"
for f in "$TMP"/*.tar.gz; do (cd "$TMP" && shasum -a 256 "$(basename "$f")"); tar -xzf "$f" -C "$RT"; done
npm --prefix "$RT" install --no-audit --no-fund --save-exact three@0.188.0 >/dev/null
if [ $VOICE = 1 ]; then
  need python3 "3.11+"; python3 -m venv "$RT/tools/.venv"
  "$RT/tools/.venv/bin/pip" install -q -r "$HERE/tools/requirements.lock.txt"
fi
echo "Fatto. Il connettore usa $RT (variabile GABRIELE_RUNTIME per cambiarlo). Riavvia Claude Code o Claude Desktop."
