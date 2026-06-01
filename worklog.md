---
Task ID: 2
Agent: main
Task: Complete UI redesign to remove AI-generated look, based on reference image

Work Log:
- Analyzed reference image with VLM: cool gray bg (#F5F5F7), white cards with shadow-only (no borders), Apple-inspired dark mode (true black #000000)
- Completely rewrote globals.css: new light theme (cool gray #F5F5F7 bg, #1D1D1F foreground), new dark theme (true black #000000, #1C1C1E cards), removed all Lith utilities, replaced with clean shadow-only cards, flat buttons, muted pills
- Restyled HomePage.tsx: removed greeting header, flat CTA buttons (bg-foreground instead of gradients), foreground-colored icons, muted stat cards
- Restyled AppShell.tsx: foreground-colored logo, neutral active nav states, clean sidebar
- Restyled LibraryPage.tsx: flat "Add Book" button, neutral filter pills, foreground-colored category icons
- Updated HeatmapCalendar.tsx: purple gradient cell colors (light/dark), cool hover ring colors
- Updated ReaderPage.tsx: cool gray reading surface, dark/foreground progress bar, Apple-style dark bookmark panel

Stage Summary:
- Build passes with zero errors
- Complete UI redesign from warm orange Lith theme to cool gray Apple-inspired minimalist design
- Key principle: foreground color (near-black/white) for interactions instead of orange accent everywhere
- Cards use shadow-only (no borders) — key anti-AI-pattern
- Flat buttons instead of gradients — another key anti-AI-pattern
- Files modified: globals.css, HomePage.tsx, AppShell.tsx, LibraryPage.tsx, HeatmapCalendar.tsx, ReaderPage.tsx
