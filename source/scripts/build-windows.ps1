# Builds the Windows version: dist\win\Orbit Cyber\ and the portable archive Orbit-Cyber-Windows-x64.zip.
# Needs Node.js with npm (run npm ci first) and the .NET SDK 8 or newer. The Python runtime
# is the official embeddable package from python.org, checked against a pinned SHA-256.
param([switch]$NoZip)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)

$PyVersion = '3.15.3'
$PySha256 = '7a81e95e5d28752c0a22b3eb6511738ce22749c78d58785bcd41678477b1be50'
$PyTag = 'python315'
$App = Join-Path $PWD 'dist\win\Orbit Cyber'
$Res = Join-Path $App 'resources'
$Py = Join-Path $App 'runtime'
$Tmp = Join-Path $PWD '.tmp\win'
New-Item -ItemType Directory -Force $App, $Res, $Tmp | Out-Null

function Invoke-Checked([string]$exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "$exe exited with code $LASTEXITCODE" }
}

# Interface and content
Invoke-Checked node scripts/content.cjs
if (-not (Test-Path assets\Orbit.ico)) { Invoke-Checked node scripts/ico.cjs }
Invoke-Checked node scripts/ui.cjs (Join-Path $Res 'index.html')
foreach ($dep in 'react', 'react-dom', 'scheduler', 'lucide-react') {
    Copy-Item "node_modules\$dep\LICENSE" (Join-Path $Res "$dep.txt")
}

# Window host
Invoke-Checked dotnet publish windows\OrbitCyber.csproj -c Release -o $App --nologo -v quiet

# Python runtime, same module set as scripts/runtime.sh for macOS
$marker = Join-Path $Py 'version.txt'
if (-not (Test-Path $marker) -or (Get-Content $marker) -ne $PyVersion) {
    $zip = Join-Path $Tmp "python-$PyVersion-embed-amd64.zip"
    if (-not (Test-Path $zip)) {
        Invoke-WebRequest "https://www.python.org/ftp/python/$PyVersion/python-$PyVersion-embed-amd64.zip" -OutFile $zip -UseBasicParsing
    }
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $PySha256) { Remove-Item $zip; throw 'Python archive checksum mismatch' }
    $raw = Join-Path $Tmp 'python'
    if (Test-Path $raw) { Remove-Item -Recurse -Force $raw }
    Expand-Archive $zip $raw
    if (Test-Path $Py) { Remove-Item -Recurse -Force $Py }
    New-Item -ItemType Directory -Force $Py, (Join-Path $Py 'modules') | Out-Null
    foreach ($f in 'python.exe', "$PyTag.dll", 'python3.dll', 'vcruntime140.dll', 'vcruntime140_1.dll', 'libtommath.dll') {
        if (Test-Path (Join-Path $raw $f)) { Copy-Item (Join-Path $raw $f) $Py }
    }
    foreach ($m in 'unicodedata', '_decimal', '_uuid') {
        Copy-Item (Join-Path $raw "$m.pyd") (Join-Path $Py 'modules')
    }
    Copy-Item (Join-Path $raw 'LICENSE.txt') (Join-Path $Res 'CPython.txt')
    $filter = @'
import sys,zipfile
skip={'site-packages','test','idlelib','turtledemo','tkinter','ensurepip','venv','unittest','ctypes','http','multiprocessing','xmlrpc'}
with zipfile.ZipFile(sys.argv[1]) as src, zipfile.ZipFile(sys.argv[2],'w',compression=zipfile.ZIP_STORED) as dst:
    for item in sorted(src.infolist(),key=lambda i:i.filename):
        if item.filename.split('/')[0] not in skip and not item.is_dir():
            dst.writestr(item.filename,src.read(item))
'@
    $filterPath = Join-Path $Tmp 'filter.py'
    Set-Content -Path $filterPath -Value $filter -Encoding ascii
    Invoke-Checked (Join-Path $raw 'python.exe') -I -S $filterPath (Join-Path $raw "$PyTag.zip") (Join-Path $Py "$PyTag.zip")
    [IO.File]::WriteAllText((Join-Path $Py "$PyTag._pth"), "$PyTag.zip`r`nmodules`r`n")
    Set-Content -Path $marker -Value $PyVersion -Encoding ascii
}
Copy-Item windows\runner.py $Py

if (-not $NoZip) {
    $out = Join-Path $PWD 'Orbit-Cyber-Windows-x64.zip'
    if (Test-Path $out) { Remove-Item $out }
    # Compress-Archive in Windows PowerShell 5.1 stores paths with backslashes; write standard entries instead.
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $base = Split-Path -Parent $App
    $archive = [IO.Compression.ZipFile]::Open($out, 'Create')
    try {
        foreach ($file in Get-ChildItem $App -Recurse -File) {
            $name = $file.FullName.Substring($base.Length + 1).Replace('\', '/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $file.FullName, $name, 'Optimal') | Out-Null
        }
    } finally { $archive.Dispose() }
    Write-Host "Archive: $out"
}
Write-Host "App: $App\OrbitCyber.exe"
