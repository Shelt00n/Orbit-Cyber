from pathlib import Path
from struct import pack
data=b''
for base,retina,tag in [(16,0,b'icp4'),(16,1,b'ic11'),(32,0,b'icp5'),(32,1,b'ic12'),(128,0,b'ic07'),(128,1,b'ic13'),(256,0,b'ic08'),(256,1,b'ic14'),(512,0,b'ic09'),(512,1,b'ic10')]:
    png=Path('.tmp/Orbit.iconset/icon_%dx%d%s.png'%(base,base,'@2x' if retina else '')).read_bytes()
    data+=tag+pack('>I',8+len(png))+png
Path('assets/Orbit.icns').write_bytes(b'icns'+pack('>I',8+len(data))+data)
