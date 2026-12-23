$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $runtime = '.local-tools/node_modules/node/bin/node.exe'
    if (!(Test-Path -LiteralPath $runtime)) { $runtime = 'node.exe' }
    if ((& $runtime -p 'process.versions.node.split(".")[0]') -ne '22') {
        throw 'Install Node.js 22 before starting the LMS.'
    }
    & $runtime node_modules/next/dist/bin/next dev -H 127.0.0.1 -p 3000
    if ($LASTEXITCODE) { throw "Next.js exited with code $LASTEXITCODE" }
} finally {
    Pop-Location
}
