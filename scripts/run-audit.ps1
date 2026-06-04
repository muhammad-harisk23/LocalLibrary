Push-Location "d:\localLibrary"
Write-Output "=== npm audit ==="
npm audit 2>&1 | Out-String | Write-Output
Pop-Location
