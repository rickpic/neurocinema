#!/bin/bash
# NeuroCinema: keep the collaborator's copy current. Runs after each Claude turn (Stop hook in .claude/settings.local.json,
# on Riccardo's Mac only) and can be run by hand. Two parts:
#   1. GitHub: commit and push whatever changed in the repository (.gitignore keeps personal data out), after a scan for
#      secret-looking strings in the staged diff; nothing is pushed if the scan hits.
#   2. Google Drive: mirror the private folders that are not in git (likeness, companion build and renders, videos, voice)
#      into "NeuroCinema — materiali privati/cartelle" with rclone; only changed files are uploaded. Skipped if the
#      rclone remote "gdrive:" is not configured (e.g. on the collaborator's Mac).
# One run at a time (lock); output goes to .git/sync_share.log.
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT" || exit 0
LOG="$ROOT/.git/sync_share.log"; LOCK="${TMPDIR:-/tmp}/neurocinema_sync.lock"
mkdir "$LOCK" 2>/dev/null || exit 0
trap 'rmdir "$LOCK"' EXIT
exec >>"$LOG" 2>&1
echo "=== $(date '+%Y-%m-%d %H:%M:%S') sync"

# 1. GitHub
if [ -n "$(git status --porcelain)" ]; then
  git add -A
  if git diff --cached -U0 | grep -E '^\+' | grep -qE 'gh[opsu]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|BEGIN (RSA|OPENSSH|EC|PGP) PRIVATE|xox[bpas]-[A-Za-z0-9-]{10,}'; then
    echo "secret-like string in the staged changes: nothing committed or pushed"; git reset -q; exit 0
  fi
  LOGIN="$(gh api user --jq .login 2>/dev/null || echo rickpic)"; UID_="$(gh api user --jq '.id|tostring' 2>/dev/null || echo 0)"
  git -c user.name="$LOGIN" -c user.email="${UID_}+${LOGIN}@users.noreply.github.com" commit -q \
    -m "sync: aggiornamento automatico $(date '+%Y-%m-%d %H:%M')" -m "$(git diff --cached --stat HEAD 2>/dev/null | tail -1)" \
    -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" && git push -q && echo "git: pushed $(git rev-parse --short HEAD)"
else
  echo "git: nothing to commit"
fi

# 2. Google Drive (mirror of the private folders)
if command -v rclone >/dev/null && rclone listremotes 2>/dev/null | grep -qx 'gdrive:'; then
  DEST="gdrive:NeuroCinema — materiali privati/cartelle"
  for p in assets avatar/build avatar/evidence studio/evidence studio/build/voice_ref studio/build/b01/speech studio/build/b02/speech; do
    [ -e "$p" ] || continue
    rclone sync "$p" "$DEST/$p" --exclude ".DS_Store" --exclude "private_capture/**" --exclude ".card_token" --drive-chunk-size 64M --transfers 2 2>&1 | grep -v "shared Google Drive client_id" | grep -v '^\s*$'
  done
  echo "drive: mirrored"
else
  echo "drive: rclone remote gdrive: not configured, skipped"
fi
