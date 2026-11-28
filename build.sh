#!/bin/sh
# bundles the page scripts and builds the pages; rings.js (the Privacy Rings SDK) is its own chunk, loaded only by the console
set -e
cd "$(dirname "$0")"
npx esbuild src/home.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/home.js --log-level=warning
npx esbuild src/console.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/console.js --log-level=warning --external:/assets/js/rings.js
npx esbuild src/docs.js --bundle --format=esm --minify --target=es2020 --outfile=assets/js/docs.js --log-level=warning
npx esbuild src/rings-entry.js --bundle --format=esm --platform=browser --minify --target=es2022 --outfile=assets/js/rings.js --log-level=warning
python3 dev/build.py
(cd kit && rm -f ../nda-kit.zip && zip -q -r ../nda-kit.zip nda.mjs mcp.mjs package.json README.md)
