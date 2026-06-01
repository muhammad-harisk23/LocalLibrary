---
Task ID: 1
Agent: main
Task: Fix PDF page fitting, add heatmap to dashboard, premium dashboard styling

Work Log:
- Fixed ResizeObserver dependency loop in ReaderPage.tsx — replaced [containerWidth] dependency with ref-based approach
- Fixed scroll container classes: added min-w-0 w-full to prevent flex overflow
- Fixed page wrapper: replaced flex justify-center with w-full and added maxWidth: "100%"
- Added HeatmapCalendar component import and section to HomePage.tsx dashboard
- Updated .dark .card-lith in globals.css with glassmorphism effects, deeper shadows, warmer gradients
- Added premium greeting header with time-based greeting and gradient avatar to HomePage

Stage Summary:
- Build passes with zero errors
- All 3 issues fixed: page fitting, heatmap, premium dashboard
- Files modified: ReaderPage.tsx, HomePage.tsx, globals.css
