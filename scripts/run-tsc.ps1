Push-Location "d:\localLibrary"
Write-Output "=== Running local tsc --noEmit ==="
& "node" ".\node_modules\typescript\bin\tsc" --noEmit 2>&1
Pop-Location
