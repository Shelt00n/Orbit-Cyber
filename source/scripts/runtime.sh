#!/bin/bash
set -eu
P=${PYROOT:-/Library/Frameworks/Python.framework/Versions/3.15}
D="$P/lib/python3.15"
F="$APP/Contents/Frameworks"
M="$APP/Contents/MacOS"
R="$APP/Contents/Resources"
mkdir -p "$F/modules" "$M" "$R"
cp "$P/Python" "$F/OrbitPython"
install_name_tool -id @executable_path/../Frameworks/OrbitPython "$F/OrbitPython"
codesign -fs - "$F/OrbitPython"
cp "$D/LICENSE.txt" "$R/CPython.txt"
"$P/bin/python3.15" - "$D" "$R/python.zip" <<'PY'
import pathlib,sys,zipfile
src=pathlib.Path(sys.argv[1])
with zipfile.ZipFile(sys.argv[2],"w",compression=zipfile.ZIP_STORED) as z:
    for p in sorted(src.rglob('*.py')):
        rel=p.relative_to(src)
        if rel.parts[0] not in ('site-packages','test','idlelib','turtledemo','tkinter','ensurepip','venv','unittest','ctypes','http','multiprocessing','xmlrpc'):
            z.write(p,str(rel))
PY
for so in math _json _struct _csv _decimal _statistics _heapq _bisect _random _datetime _sha1 _sha2 _sha3 _blake2 _md5 _uuid binascii array unicodedata zlib _pickle _math_integer _hmac; do
    for f in "$D/lib-dynload/$so".*.so; do
     if [ -f "$f" ]; then cp "$f" "$F/modules/"; fi
    done
done
clang -arch arm64 -arch x86_64 -mmacosx-version-min=13 -Wno-deprecated-declarations -O2 -I"$P/include/python3.15" native/worker.c "$P/Python" -Wl,-headerpad_max_install_names -o "$M/OrbitRunner"
install_name_tool -change /Library/Frameworks/Python.framework/Versions/3.15/Python @executable_path/../Frameworks/OrbitPython "$M/OrbitRunner"
codesign -fs - "$M/OrbitRunner"
