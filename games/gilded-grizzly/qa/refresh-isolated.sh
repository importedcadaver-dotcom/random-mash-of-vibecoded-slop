#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
p=dist/qa-desktop-private
mkdir -p "$p"
cp dist/*.js dist/*.css dist/*.html "$p/"
if test -L "$p/assets"; then rm "$p/assets"; fi
mkdir -p "$p/assets"
cp -R dist/assets/. "$p/assets/"
sed -i -e 's/gilded-grizzly-save-v1/gilded-grizzly-save-qa-desktop/g' -e 's#./play.js?v=overnight#./play.js?v=desktop-qa#' "$p/play.js" "$p/index.html"
sed -i 's/gilded-grizzly:save-writer:v1/gilded-grizzly:save-writer:qa-desktop/g' "$p/save-integrity.js"
cp qa/staging-fixtures.html "$p/fixtures.html"
cp qa/desktop-media.html "$p/media.html"
python3 - <<'PY'
from pathlib import Path
import json
p=Path('dist')
assets=[str(x.relative_to(p)) for x in (p/'assets').rglob('*') if x.is_file() and x.suffix in ['.webp','.png','.jpg','.mp3','.wav']]
(p/'qa-desktop-private'/'asset-manifest.json').write_text(json.dumps(sorted(assets)))
PY
