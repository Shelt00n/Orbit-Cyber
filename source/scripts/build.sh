#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
export APP="$PWD/dist/Orbit Cyber.app"
M="$APP/Contents/MacOS"
R="$APP/Contents/Resources"
mkdir -p "$M" "$R" .tmp/Orbit.iconset
cp native/Info.plist "$APP/Contents/"
if [[ ! -f assets/Orbit.icns ]]; then
 swiftc -module-cache-path "$PWD/.tmp/cache" scripts/icon.swift -o .tmp/icon
 .tmp/icon .tmp/Orbit.iconset
 python3 scripts/icon.py
fi
cp assets/Orbit.icns "$R/"
if [[ ! -f "$M/OrbitRunner" || native/worker.c -nt "$M/OrbitRunner" || scripts/runtime.sh -nt "$M/OrbitRunner" ]];then bash scripts/runtime.sh; fi
if [[ ! -f "$M/OrbitCyber" || native/main.swift -nt "$M/OrbitCyber" ]];then
for arch in arm64 x86_64;do
 swiftc -swift-version 5 -O -module-cache-path "$PWD/.tmp/cache" -target "$arch-apple-macos13.0" native/main.swift -o .tmp/Orbit-$arch
done
lipo -create .tmp/Orbit-arm64 .tmp/Orbit-x86_64 -output "$M/OrbitCyber"
fi
node scripts/content.cjs
node scripts/ui.cjs "$R/index.html"
for dep in react react-dom scheduler lucide-react; do cp "node_modules/$dep/LICENSE" "$R/$dep.txt";done
codesign --force --deep --sign - "$APP"
codesign --verify --deep --strict --verbose=2 "$APP"
lipo -info "$M/OrbitCyber"
if [[ ${1:-} != --app ]];then
 ln -sfn /Applications dist/Applications
 hdiutil makehybrid -hfs -hfs-volume-name 'Orbit Cyber' -o .tmp/master.dmg dist -ov
 hdiutil convert .tmp/master.dmg -format UDZO -o "Orbit Cyber.dmg" -ov
 hdiutil verify "Orbit Cyber.dmg"
fi
