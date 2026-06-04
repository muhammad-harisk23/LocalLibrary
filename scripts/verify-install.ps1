Push-Location "d:\localLibrary"

# Copy PDF.js worker files
Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.mjs" -Destination "public\pdf-lib.mjs" -Force
Copy-Item -Path "node_modules\pdfjs-dist\build\pdf.worker.min.mjs" -Destination "public\pdf.worker.min.mjs" -Force

$pkg = Get-Content "node_modules\pdfjs-dist\package.json" | ConvertFrom-Json
$ver = $pkg.version

Write-Output "pdfjs-dist version: $ver"
Write-Output ("pdf-lib.mjs size: " + (Get-Item "public\pdf-lib.mjs").Length + " bytes")
Write-Output ("pdf.worker.min.mjs size: " + (Get-Item "public\pdf.worker.min.mjs").Length + " bytes")

Pop-Location
