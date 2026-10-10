$ErrorActionPreference = 'Stop'
$toolRoot = Join-Path $env:LOCALAPPDATA 'PriceTracker/P01/tools'
$nodeDirectory = Join-Path $toolRoot 'node-v24.21.0-win-x64'
$pnpmDirectory = Join-Path $toolRoot 'package-manager/node_modules/@pnpm/exe.win32-x64'
if (!(Test-Path -LiteralPath (Join-Path $nodeDirectory 'node.exe')) -or !(Test-Path -LiteralPath (Join-Path $pnpmDirectory 'pnpm.exe'))) {
  throw 'Pinned portable tools are missing. Follow the root setup guide; this command does not install tools.'
}
$originalPath = $env:PATH
try {
  $env:PATH = $nodeDirectory + ';' + $pnpmDirectory + ';' + $originalPath
  if ((& (Join-Path $nodeDirectory 'node.exe') --version) -ne 'v24.21.0') { throw 'Wrong Node version' }
  if ((& (Join-Path $pnpmDirectory 'pnpm.exe') --version) -ne '12.10.1') { throw 'Wrong pnpm version' }
  & (Join-Path $pnpmDirectory 'pnpm.exe') @args
  exit $LASTEXITCODE
} finally {
  $env:PATH = $originalPath
}
