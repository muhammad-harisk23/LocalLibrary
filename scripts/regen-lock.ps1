Push-Location "d:\localLibrary"
Write-Output "=== Regenerating lockfile ==="
npm install --package-lock-only 2>&1 | Out-String | Write-Output

if (Test-Path "package-lock.json") {
  Write-Output "package-lock.json created"
  $sz = (Get-Item "package-lock.json").Length
  Write-Output ("Lockfile size: $sz bytes")
} else {
  Write-Error "Lockfile creation failed"
}

Pop-Location
