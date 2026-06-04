# Wipe node_modules, package-lock.json, .next
$ErrorActionPreference = 'Stop'

if (Test-Path 'node_modules') {
  Write-Output "Removing node_modules..."
  Remove-Item -Path 'node_modules' -Recurse -Force
}

if (Test-Path 'package-lock.json') {
  Write-Output "Removing package-lock.json..."
  Remove-Item -Path 'package-lock.json' -Force
}

if (Test-Path '.next') {
  Write-Output "Removing .next..."
  Remove-Item -Path '.next' -Recurse -Force
}

Write-Output "Clean done."
