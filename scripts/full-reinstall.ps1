Push-Location "d:\localLibrary"

# Full clean
if (Test-Path "node_modules") {
  Write-Output "Removing node_modules..."
  Remove-Item -Path "node_modules" -Recurse -Force
}
if (Test-Path "package-lock.json") {
  Write-Output "Removing package-lock.json..."
  Remove-Item -Path "package-lock.json" -Force
}
if (Test-Path ".next") {
  Write-Output "Removing .next..."
  Remove-Item -Path ".next" -Recurse -Force
}

# Full reinstall
Write-Output "Running fresh npm install..."
npm install 2>&1 | Out-String | Write-Output

# Sync PDF.js worker
if (Test-Path "node_modules\pdfjs-dist\build\pdf.mjs") {
  Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.mjs" -Destination "public\pdf-lib.mjs" -Force
  Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.worker.min.mjs" -Destination "public\pdf.worker.min.mjs" -Force
  Write-Output "PDF.js worker synced"
}

# Verify caniuse-lite is complete
if (Test-Path "node_modules\caniuse-lite\dist\unpacker\feature.js") {
  Write-Output "caniuse-lite is complete"
} else {
  Write-Error "caniuse-lite is INCOMPLETE"
}

Pop-Location
