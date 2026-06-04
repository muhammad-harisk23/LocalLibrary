# Sync PDF.js worker files from node_modules to public/
# Ensures worker and library versions match exactly
$ErrorActionPreference = 'Stop'

$src = "node_modules\pdfjs-dist\build"
$dst = "public"

if (-not (Test-Path $src)) {
  Write-Error "pdfjs-dist build directory not found. Run 'npm install' first."
  exit 1
}

# pdf.mjs is the main ESM library
if (Test-Path "$src\pdf.mjs") {
  Copy-Item -Path "$src\pdf.mjs" -Destination "$dst\pdf-lib.mjs" -Force
  Write-Output "Copied pdf.mjs -> public/pdf-lib.mjs"
}

# pdf.worker.min.mjs is the worker
if (Test-Path "$src\pdf.worker.min.mjs") {
  Copy-Item -Path "$src\pdf.worker.min.mjs" -Destination "$dst\pdf.worker.min.mjs" -Force
  Write-Output "Copied pdf.worker.min.mjs -> public/pdf.worker.min.mjs"
}

# Verify versions match
$pkg = Get-Content "node_modules\pdfjs-dist\package.json" | ConvertFrom-Json
Write-Output "pdfjs-dist version: $($pkg.version)"

if ($pkg.version -ne "4.10.38") {
  Write-Warning "pdfjs-dist version is $($pkg.version), expected 4.10.38. Run 'npm install pdfjs-dist@4.10.38 --save-exact' to pin."
}
