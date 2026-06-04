Push-Location "d:\localLibrary"

Write-Output "=== Adding tailwindcss-animate (used by tailwind.config.ts) ==="
npm install tailwindcss-animate --save 2>&1 | Out-String | Write-Output

Pop-Location
