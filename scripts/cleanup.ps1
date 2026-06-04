# Cleanup dead files
$ErrorActionPreference = 'SilentlyContinue'

# API routes
Remove-Item -Path 'src\app\api\recap' -Recurse -Force
Remove-Item -Path 'src\app\api\route.ts' -Force

# Unused shadcn UI components
$uiFiles = @(
  'accordion.tsx', 'aspect-ratio.tsx', 'avatar.tsx', 'breadcrumb.tsx',
  'calendar.tsx', 'carousel.tsx', 'checkbox.tsx', 'collapsible.tsx',
  'command.tsx', 'context-menu.tsx', 'drawer.tsx', 'form.tsx',
  'hover-card.tsx', 'input-otp.tsx', 'menubar.tsx', 'navigation-menu.tsx',
  'pagination.tsx', 'popover.tsx', 'progress.tsx', 'radio-group.tsx',
  'resizable.tsx', 'sheet.tsx', 'sidebar.tsx', 'skeleton.tsx',
  'slider.tsx', 'table.tsx', 'toast.tsx', 'toaster.tsx',
  'toggle.tsx', 'toggle-group.tsx'
)
foreach ($f in $uiFiles) {
  Remove-Item -Path "src\components\ui\$f" -Force
}

# Unused hooks
Remove-Item -Path 'src\hooks\use-toast.ts' -Force
Remove-Item -Path 'src\hooks\use-mobile.ts' -Force

# Unused memory component
Remove-Item -Path 'src\components\memory\SmartSessionResume.tsx' -Force

Write-Output 'cleanup complete'
