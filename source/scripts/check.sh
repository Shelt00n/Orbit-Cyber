#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p .tmp
node scripts/content.cjs
node node_modules/typescript/bin/tsc
node -e "require('esbuild').buildSync({entryPoints:['tests/check.ts'],platform:'node',bundle:true,outfile:'.tmp/check.cjs'})"
node .tmp/check.cjs
python3 -I tests/references.py
