Push-Location "d:\localLibrary"

Write-Output "=== Upgrading next to ^16.2.7 to fix vulnerabilities ==="
npm install next@^16.2.7 --save-exact 2>&1 | Out-String | Write-Output

Write-Output ""
Write-Output "=== Upgrading eslint-config-next to match ==="
npm install eslint-config-next@^16.2.7 --save-exact 2>&1 | Out-String | Write-Output

Write-Output ""
Write-Output "=== Re-running npm audit ==="
npm audit 2>&1 | Out-String | Write-Output

Pop-Location
