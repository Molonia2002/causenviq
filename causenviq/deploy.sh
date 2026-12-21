#!/usr/bin/env bash
set -euo pipefail
src=$(cd "$(dirname "$0")" && pwd)
if [[ ! -f manifest.yml && -f causenviq/manifest.yml ]]; then cd causenviq; fi
if [[ ! -f manifest.yml ]] || ! grep -q 'causenviq-panel' manifest.yml; then
 echo "Open the original Causenviq folder containing manifest.yml, then retry."; exit 1
fi
if ! grep -Eq 'ari:cloud:ecosystem::app/[a-fA-F0-9-]{36}' manifest.yml || grep -q '00000000-0000-0000-0000-000000000000' manifest.yml; then
 echo 'Original registered Forge ID missing. Open your previously registered project. No files changed.'; exit 1
fi
for key in 'rovo:agent' 'index.analyze' 'write:jira-work' 'read:jira-work'; do
 grep -q "$key" manifest.yml || { echo "Check existing manifest for $key. Stopping."; exit 1; }
done
command -v forge >/dev/null || { echo 'Install the Forge CLI in this Codespace first.'; exit 1; }
if [[ "$src" = "$PWD" ]]; then echo 'Run from the existing project, with the upgrade extracted separately.';exit 1;fi
old=$(sha256sum manifest.yml)
backup=$(mktemp -d "$HOME/causenviq-backup.XXXXXXXX")
echo "Backup saved to $backup"
files=(ui src test scripts dist package.json package-lock.json Causenviq-Preview.html Causenviq-Submission.txt Causenviq.png)
for f in manifest.yml "${files[@]}"; do if [[ -e "$f" ]]; then cp -a "$f" "$backup/"; fi; done
echo 'Checking release before applying it'
(cd "$src"; npm ci --no-audit --no-fund; npm test; npm run preview:build; npm run build)
for f in "${files[@]}"; do cp -r "$src/$f" ./; done
echo "$old" | sha256sum -c -
npm ci --no-audit --no-fund
npm test
forge lint
forge deploy -e development
forge install list -e development
echo 'If the demo site already has the current Jira installation, press Enter.'
echo 'For a first Jira installation type install. For a required upgrade type upgrade.'
read -r -p 'Choice [Enter/install/upgrade] ' choice
case "$choice" in
 install) forge install -e development --demo-site -p Jira ;;
 upgrade) forge install -e development --demo-site -p Jira --upgrade ;;
 '') echo 'No installation changes requested.' ;;
 *) echo 'Unrecognized choice. Installation skipped.'; exit 1 ;;
esac
forge install list -e development
