# One-step deploy for Windows: installs what's needed, signs you in to Cloudflare
# (a browser window opens the first time), uploads the game and checks it works.
# Continue, not Stop: Windows PowerShell treats the deploy tool's warnings as errors otherwise.
$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..')
$env:WRANGLER_SEND_METRICS = 'false'
function Say($t) { Write-Host "`n$t" -ForegroundColor Cyan }
function NodeOk { try { $v = (node --version) -replace 'v',''; $p = $v.Split('.'); return ([int]$p[0] -gt 22) -or ([int]$p[0] -eq 22 -and [int]$p[1] -ge 12) } catch { return $false } }

Say '1/4  Checking Node.js (22.12 or newer)'
if (-not (NodeOk)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Write-Host 'Installing Node.js LTS with winget...'
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
  }
  if (-not (NodeOk)) { Write-Host 'Node.js 22.12 or newer is needed. Install the LTS version from https://nodejs.org, then run this again.'; exit 1 }
}
node --version

Say '2/4  Installing the deploy tool (wrangler)'
npm install --no-fund --no-audit --loglevel=error
if ($LASTEXITCODE -ne 0) { Write-Host 'Installing failed: see the messages above.'; exit 1 }

Say '3/4  Signing in to Cloudflare'
$who = (cmd /c 'npx wrangler whoami 2>&1') | Out-String
if ($who -match 'not authenticated') {
  Write-Host 'A browser window will open. Sign in (or create a free account) and choose Allow.'
  npx wrangler login
  if ($LASTEXITCODE -ne 0) { Write-Host 'Sign-in did not finish. Run this again.'; exit 1 }
}

Say '4/4  Uploading the game'
# Not captured, so wrangler can ask its first-time questions (such as choosing your workers.dev name).
$log = Join-Path $env:TEMP ('wrangler-deploy-' + [guid]::NewGuid() + '.log')   # must end in .log
$env:WRANGLER_LOG_PATH = $log
npx wrangler deploy
$code = $LASTEXITCODE
Remove-Item Env:WRANGLER_LOG_PATH
if ($code -ne 0) { Remove-Item $log -ErrorAction SilentlyContinue; Write-Host 'The upload failed: see the messages above.'; exit 1 }
$m = [regex]::Matches((Get-Content $log -Raw), 'https://[A-Za-z0-9.-]+\.workers\.dev')
Remove-Item $log -ErrorAction SilentlyContinue
if ($m.Count -eq 0) { Write-Host "Deployed. Your address is the workers.dev line above (also in the Cloudflare dashboard, Workers & Pages)."; exit 0 }
$url = $m[$m.Count - 1].Value
Start-Sleep -Seconds 5
node scripts/check.js $url
if ($LASTEXITCODE -ne 0) { Write-Host "If this is your first deploy, the address can take a minute to start working. Run: node scripts/check.js $url"; exit 1 }
Start-Process $url
