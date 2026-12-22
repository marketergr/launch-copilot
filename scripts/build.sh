#!/bin/bash
# Builds dist/extension (load unpacked), dist/web (static hosting) and a Chrome Web Store ZIP.
# Add --release to turn off the demo tier switcher.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist; mkdir -p dist/extension/extension dist/web/extension
for out in dist/extension dist/web; do cp -R app lib "$out/"; cp -R extension/icons "$out/extension/"; done
cp extension/*.js extension/*.html extension/*.css dist/extension/extension/
cp extension/manifest.json dist/extension/manifest.json
printf '<!DOCTYPE html><meta charset="utf-8"><title>Launch Copilot</title><meta http-equiv="refresh" content="0;url=app/app.html">' > dist/web/index.html
if [ "${1:-}" = "--release" ]; then
  for out in dist/extension dist/web; do sed -i.bak 's/DEMO_BUILD = true/DEMO_BUILD = false/' "$out/lib/config.js"; rm "$out/lib/config.js.bak"; grep -q 'DEMO_BUILD = false' "$out/lib/config.js"; done
  grep -q "LICENSE_API = ''" lib/config.js && echo "Warning: LICENSE_API is empty, so nobody can activate this build."
fi
(cd dist/extension && zip -qr ../launch-copilot-extension.zip . -x '*.DS_Store')
echo "Built dist/extension, dist/web and dist/launch-copilot-extension.zip"
