#!/bin/sh
# Deploiement sans FTP : recupere la branche "deploy" publiee par GitHub Actions
# et extrait son contenu dans la racine du site. A installer une seule fois,
# puis a appeler via cron toutes les 5 minutes.
set -e

REPO="https://github.com/kananijospin63/mhdprotection.git"
SRC="$HOME/mhdp-deploy-src"
DST="$HOME/domains/mhdprotection.org/public_html"

# 1. Premiere installation : clone le depot (branche deploy).
if [ ! -d "$SRC/.git" ]; then
  mkdir -p "$(dirname "$SRC")"
  git clone -q -b deploy "$REPO" "$SRC"
fi

# 2. Recupere le dernier build publie par GitHub.
cd "$SRC"
git fetch -q origin '+refs/heads/deploy:refs/remotes/origin/deploy'
git reset -q --hard origin/deploy

# 3. Copie le build dans public_html, sans le dossier .git.
mkdir -p "$DST"
git archive origin/deploy | tar -xf - -C "$DST"

echo "$(date '+%Y-%m-%d %H:%M:%S') deploy ok" >> "$HOME/mhdp-deploy.log"
