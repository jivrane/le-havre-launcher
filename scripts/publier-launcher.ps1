# Publie une nouvelle version du launcher : les joueurs la reçoivent automatiquement.
#   patch : 1.2.0 -> 1.2.1 (corrections)   minor : 1.2.0 -> 1.3.0 (nouveautés)
#   -Version 1.2.0 : publier exactement cette version (sans incrémenter)
param(
    [ValidateSet('patch', 'minor', 'major')]
    [string]$Type = 'patch',
    [string]$Version = ''
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectDir = Split-Path -Parent $ScriptDir
$Git = "C:\Users\elijo\AppData\Local\Programs\Git\cmd\git.exe"
$env:PATH = "C:\Program Files\nodejs;$env:PATH"
Set-Location $ProjectDir

Write-Host "==========================================" -ForegroundColor DarkYellow
Write-Host "   LE HAVRE // PUBLICATION DU LAUNCHER    " -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor DarkYellow

# 1. Numéro de version
if ($Version) {
    $current = (Get-Content package.json -Raw | ConvertFrom-Json).version
    if ($current -ne $Version) {
        & npm.cmd version $Version --no-git-tag-version | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Numéro de version invalide : $Version" }
    }
} else {
    & npm.cmd version $Type --no-git-tag-version | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Impossible d'incrémenter la version." }
}
$NewVersion = (Get-Content package.json -Raw | ConvertFrom-Json).version
Write-Host "[1/4] Version : $NewVersion" -ForegroundColor Cyan

# 2. Jeton GitHub : variable GH_TOKEN, sinon celui que Git utilise déjà pour pousser
if (-not $env:GH_TOKEN) {
    $cred = "protocol=https`nhost=github.com`n`n" | & $Git credential fill 2>$null
    $line = $cred | Where-Object { $_ -like 'password=*' } | Select-Object -First 1
    if (-not $line) { throw "Aucun jeton GitHub trouvé. Faites un 'git push' une fois, ou définissez GH_TOKEN." }
    $env:GH_TOKEN = $line.Substring('password='.Length)
}
Write-Host "[2/4] Jeton GitHub trouvé." -ForegroundColor Cyan

# 3. Construction et envoi sur les Releases GitHub (installeur + latest.yml)
Write-Host "[3/4] Construction et publication de la version $NewVersion..." -ForegroundColor Cyan
& npm.cmd run release
if ($LASTEXITCODE -ne 0) { throw "La publication a échoué (code $LASTEXITCODE). Rien n'a été commité." }

# 4. Commit du numéro de version
Write-Host "[4/4] Commit de la version..." -ForegroundColor Cyan
& $Git add package.json package-lock.json
& $Git commit -m "Launcher $NewVersion" | Out-Null
& $Git push origin main

Write-Host "`nLauncher $NewVersion publié : les joueurs le recevront au prochain démarrage (ou sous 30 min)." -ForegroundColor Green
Write-Host "Installeur : https://github.com/jivrane/le-havre-launcher/releases/latest" -ForegroundColor White
