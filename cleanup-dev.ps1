# PowerShell cleanup script for dev environment
# Usage: powershell -ExecutionPolicy Bypass -File .\cleanup-dev.ps1

Write-Host "[Cleanup] Removing Hardhat build artifacts and cache..." -ForegroundColor Cyan
$paths = @("artifacts", "cache")
foreach ($p in $paths) {
  if (Test-Path $p) {
    Remove-Item -Recurse -Force $p
    Write-Host "[Removed] $p" -ForegroundColor Green
  } else {
    Write-Host "[Skip] $p not found" -ForegroundColor Yellow
  }
}

Write-Host "[Done] You can run: npx hardhat compile" -ForegroundColor Cyan
