Push-Location "d:\localLibrary"

# Remove incomplete typescript install
if (Test-Path "node_modules\typescript") {
  Write-Output "Removing incomplete typescript..."
  Remove-Item -Path "node_modules\typescript" -Recurse -Force
}

# Reinstall only typescript
Write-Output "Reinstalling typescript..."
npm install typescript@^5 --no-save --force 2>&1 | Out-String | Write-Output

# Verify
if (Test-Path "node_modules\typescript\lib\lib.dom.d.ts") {
  Write-Output "typescript reinstalled successfully"
  $ver = (Get-Content "node_modules\typescript\package.json" | ConvertFrom-Json).version
  Write-Output "typescript version: $ver"
} else {
  Write-Error "typescript reinstall failed"
}

Pop-Location
