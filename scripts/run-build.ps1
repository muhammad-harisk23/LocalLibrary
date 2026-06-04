Push-Location "d:\localLibrary"
Write-Output "=== npm run build ==="
npm run build 2>&1 | Out-String | Write-Output
Pop-Location
