#!/bin/bash
set -eu
A="$PWD/.tmp/Orbit QA.app"
mkdir -p .tmp
ditto 'dist/Orbit Cyber.app' "$A"
plutil -replace CFBundleIdentifier -string 'studio.orbit.cyber.qa' "$A/Contents/Info.plist"
plutil -replace CFBundleName -string 'Orbit QA' "$A/Contents/Info.plist"
sed 's/appendingPathComponent("Orbit Cyber")/appendingPathComponent("Orbit QA tests")/' native/main.swift >.tmp/main.swift
swiftc -module-cache-path "$PWD/.tmp/cache" .tmp/main.swift -o "$A/Contents/MacOS/OrbitCyber"
cat src/app.tsx tests/ui.ts >src/qa.tsx
sed 's/app.tsx/qa.tsx/' scripts/ui.cjs >.tmp/qa.cjs
node .tmp/qa.cjs "$A/Contents/Resources/index.html"
rm src/qa.tsx
codesign --deep --force --sign - "$A"
