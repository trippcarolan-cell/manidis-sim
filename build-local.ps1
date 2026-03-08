$nodeDir = Join-Path (Split-Path $PSScriptRoot -Parent) '.tools\node-v24.14.0-win-x64'
$env:PATH = "$nodeDir;$env:PATH"
& (Join-Path $nodeDir 'npm.cmd') run build
