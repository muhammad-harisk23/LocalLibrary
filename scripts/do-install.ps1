Push-Location "d:\localLibrary"

Write-Output "=== Running npm install ==="
npm install 2>&1 | Out-String | Write-Output

if (Test-Path "node_modules\pdfjs-dist\build\pdf.mjs") {
  Write-Output "=== Syncing PDF.js worker ==="
  Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.mjs" -Destination "public\pdf-lib.mjs" -Force
  Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.worker.min.mjs" -Destination "public\pdf.worker.min.mjs" -Force
  $pkg = Get-Content "node_modules\pdfjs-dist\package.json" | ConvertFrom-Json
  Write-Output "pdfjs-dist version: $($pkg.version)"
  Write-Output "pdf-lib.mjs size: $((Get-Item 'public\pdf-lib.mjs').Length) bytes"
  Write-Output "pdf.worker.min.mjs size: $((Get-Item 'public\pdf.worker.min.mjs').Length) bytes"
}

Pop-Location
