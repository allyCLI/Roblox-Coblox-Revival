param(
    [Parameter(Mandatory = $true)]
    [string]$PatchedExe,
    [string]$BloxstrapRoot = (Join-Path $env:LOCALAPPDATA 'Bloxstrap'),
    [string]$ExpectedPatchedSha256 = ''
)

$ErrorActionPreference = 'Stop'

$modifications = Join-Path $BloxstrapRoot 'Modifications'
$modExe = Join-Path $modifications 'RobloxPlayerBeta.exe'
$playerStatePath = Join-Path $BloxstrapRoot 'PlayerState.json'
$settingsPath = Join-Path $BloxstrapRoot 'Settings.json'

if (-not (Test-Path -LiteralPath $PatchedExe -PathType Leaf)) {
    throw "Patched EXE not found: $PatchedExe"
}
if (-not (Test-Path -LiteralPath $playerStatePath -PathType Leaf)) {
    throw "PlayerState.json not found: $playerStatePath"
}
if (-not (Test-Path -LiteralPath $settingsPath -PathType Leaf)) {
    throw "Settings.json not found: $settingsPath"
}

$targetVersion = Join-Path $BloxstrapRoot 'Versions\version-c1f9d027352b4852\RobloxPlayerBeta.exe'
$sourceHash = (Get-FileHash -LiteralPath $PatchedExe -Algorithm SHA256).Hash
$targetHash = (Get-FileHash -LiteralPath $targetVersion -Algorithm SHA256).Hash
if ($ExpectedPatchedSha256 -and $sourceHash -ne $ExpectedPatchedSha256.ToUpperInvariant()) {
    throw "Unexpected patched EXE hash: $sourceHash"
}
if ($targetHash -ne '0B173BBF7444C8E7F479638B08C9FC6718D24EC0AACA60CEA00577A75C30A1A4'.ToUpperInvariant()) {
    throw "Version EXE is not the analyzed build: $targetHash"
}

New-Item -ItemType Directory -Path $modifications -Force | Out-Null
Copy-Item -LiteralPath $PatchedExe -Destination $modExe -Force

$state = Get-Content -LiteralPath $playerStatePath -Raw | ConvertFrom-Json
$manifest = @($state.ModManifest)
if ($manifest -notcontains 'RobloxPlayerBeta.exe') {
    $state.ModManifest = @($manifest + 'RobloxPlayerBeta.exe')
}
$state | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $playerStatePath -Encoding UTF8

$settings = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
$settings.CheckForUpdates = $false
$settings.BackgroundUpdatesEnabled = $false
$settings | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $settingsPath -Encoding UTF8

Write-Output "installed=$modExe"
Write-Output "installed_sha256=$((Get-FileHash -LiteralPath $modExe -Algorithm SHA256).Hash)"
Write-Output "version_sha256_before_mod=$targetHash"
Write-Output "check_for_updates=$($settings.CheckForUpdates)"
Write-Output "manifest=$((Get-Content -LiteralPath $playerStatePath -Raw | ConvertFrom-Json).ModManifest -join ',')"
