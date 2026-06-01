# ReadFlow UI Rebuild Worklog

**Date:** 2025-07-14
**Task:** Complete UI redesign to premium aesthetic (Kindle × Notion × Linear)

## Files Changed (7)

### 1. `src/app/globals.css`
- Replaced pure white/pure dark theme with warm stone undertones (oklch chroma 0.003–0.01, hue 40–80)
- Light theme: `oklch(0.99 0.003 80)` background — subtle warm cream instead of pure white
- Dark theme: `oklch(0.16 0.005 40)` background — warm charcoal instead of cold dark
- All card/border/muted colors now carry consistent warm hue throughout
- Added `.card-glass` utility class for glass-morphism pattern
- Thinner scrollbar (5px) with warm-tinted thumb colors

### 2. `src/components/app/AppShell.tsx`
- Sidebar widened to `w-[260px]` for more breathing room
- Logo: monochrome (foreground bg) instead of gradient — clean and minimal
- Navigation: section label ("Menu"), subtle `bg-secondary` active state instead of bright amber wash
- Removed `layoutId` bottom nav indicator — replaced with simple font-weight toggle
- Page transitions: opacity-only fade (`duration: 0.2`), no y-movement
- Added "Overview" section at bottom of sidebar with quick stats (books, streak)
- Loading state: minimal spinner, no ping animation or gradient orb
- Mobile drawer: clean sheet with scroll area, no excessive shadows

### 3. `src/components/home/HomePage.tsx`
- Greeting: `font-semibold tracking-tighter`, `text-2xl` — tighter heading style
- Continue reading card: `border border-border/60 bg-card/70 backdrop-blur-sm` — glass-morphism
- Removed all gradient backgrounds (amber-to-orange gradient hero, gradient left accent bar)
- Progress bars: default style (no gradient override) — clean single-color
- Stat pills: minimal card style with `border border-border/60`, muted icon color
- Empty state: muted upload icon, no pulsing gradient orb
- Stagger animation reduced from `0.07` to `0.04`, fade-only (no y-translate)
- Active shelf: hover shadow instead of scale/lift animation

### 4. `src/components/library/LibraryPage.tsx`
- Filter pills: replaced custom buttons with shadcn `Tabs`/`TabsList`/`TabsTrigger`
- Grid/list toggle: border container with `bg-secondary` active state
- Book cards: `border border-border/60 bg-card/70 backdrop-blur-sm`, hover shadow only
- Removed gradient progress bars — using default `h-1` style
- Upload dialog: clean `border-dashed rounded-2xl`, muted icon instead of gradient square
- Removed "Sparkles" icon and decorative gradient orb from upload area
- Status badges: `variant="secondary"` and `variant="outline"` — consistent shadcn usage

### 5. `src/components/dashboard/DashboardPage.tsx`
- Streak hero: clean SVG ring with `text-foreground` stroke, monochrome `Flame` icon
- Removed gradient circle background from streak number
- Stat cards: minimal `rounded-2xl border border-border/60` cards, no left-border accent or gradient bg
- Goal ring: `text-foreground` stroke color instead of amber-to-orange gradient
- Completion ring: `text-emerald-600/dark:text-emerald-400` — teal for completion
- All card headers: plain icon + title (text-sm font-semibold), no gradient icon badge

### 6. `src/components/statistics/StatisticsPage.tsx`
- Summary cards: clean minimal cards with `rounded-2xl border border-border/60`
- Chart colors: warm neutral (oklch(0.55 0.01 60)) for bars, teal (oklch(0.6 0.12 160)) for pages
- Pie chart colors: desaturated, elegant palette
- Card styling: `border border-border/60 bg-card/70 backdrop-blur-sm` throughout
- Chart icon badges removed — plain monochrome icons in headers

### 7. `src/components/settings/SettingsPage.tsx`
- Section headers: monochrome `w-9 h-9 rounded-lg bg-muted/60` icon container
- Removed all left-border accent colors and gradient backgrounds from cards
- Toggle/list controls use `border border-border/60 rounded-xl p-0.5` — consistent with library
- About section: `bg-secondary/50` rows — clean table style
- Dialogs: default shadcn styling, no `border-0 shadow-2xl` overrides
- Removed "Sparkles" icon from save button — clean text-only CTA

## Key Design Decisions

| Area | Before | After |
|------|--------|-------|
| **Color** | Amber/orange gradients everywhere | Warm neutral tones, accent colors used sparingly |
| **Cards** | `border-0 shadow-lg` | `border border-border/60 bg-card/70 backdrop-blur-sm` |
| **Borders** | No borders or gradient accents | Thin 60% opacity borders everywhere |
| **Animations** | Spring physics, y-movement, layoutId | Opacity-only fades, CSS transitions |
| **Typography** | `font-bold`, tracking-tight | `font-semibold`, `tracking-tighter` for headings |
| **Spacing** | `p-4`, `gap-3` | `p-5/p-8/p-10`, `gap-4/6/8` — more whitespace |
| **Shadows** | Heavy shadows, `shadow-xl`, `shadow-lg` | Subtle `shadow-sm` on hover |
| **Icons** | Gradient badge containers | Monochrome, `text-muted-foreground` |
| **Sidebar** | `w-64`, bright amber active | `w-[260px]`, subtle `bg-secondary` active |
| **Charts** | Amber gradient bars | Warm neutral bars, teal for pages/completion |

## Files NOT Modified (as instructed)
- `src/components/reader/ReaderPage.tsx` ✅
- `src/lib/pdf-utils.ts` ✅
- `src/lib/pdf-db.ts` ✅
- `src/lib/types.ts` ✅
- `src/store/pdf-store.ts` ✅

## Build Status
✅ Build successful — all 4 static pages generated, no errors.

---

## PDF Reader Re-rendering Fix (2026-06-01)

### Root Causes Found & Fixed:
1. **`renderPDFPage` had `rendering` state in `useCallback` deps** — Every time rendering finished (`setRendering(false)`), the callback was recreated, triggering the render `useEffect` infinitely
2. **`book` dependency in load effect** — `goToPage()` updates book state → book changes → load effect re-fires → page reloads
3. **`renderPage()` created new PDF.js document every call** — Expensive and unnecessary

### Fixes Applied in `ReaderPage.tsx`:
- Removed `rendering` from `useCallback` deps → uses `isRenderingRef` (ref) instead of state
- Load effect depends only on `currentBookId` (not `book`) → no re-loading on page changes
- Uses `getCachedPDFDocument()` to load document once, cached by bookId
- Uses `renderPageFromDoc()` to render from cached document (skips parsing)
- Added zoom controls (ZoomIn, ZoomOut, Reset)

### Fixes Applied in `pdf-utils.ts`:
- Added `getCachedPDFDocument(bookId, data)` — caches PDF.js document per book
- Added `releaseCachedDocument(bookId)` — cleanup on book close
- Added `renderPageFromDoc(doc, pageNum, canvas, maxWidth)` — renders from cached doc
- All document creation functions now call `doc.destroy()` after use

---

## Continuous Scroll Reader + Canvas Cancellation Fix (2026-06-01)

### Bug: "Cannot use the same canvas during multiple render() operations"
- **Cause**: Multiple render requests targeting the same canvas without cancelling the in-progress task
- **Fix**: Created `renderPageCancellable()` that returns `{ promise, cancel }`. The `cancel()` function calls `RenderTask.cancel()` on the in-progress PDF.js render. The reader now cancels any in-flight render before starting a new one for the same page.

### Feature: Continuous Scroll Layout (Native Reading Experience)
- **Before**: Single-page-at-a-time view with prev/next navigation
- **After**: All pages stacked vertically in a single scrollable container, like iBooks/Kindle/Edge PDF viewer

**Architecture:**
- All pages get placeholder divs with pre-calculated dimensions from `getPageViewport()`
- Each page has its own `<canvas>` element stored in a `Map<number, HTMLCanvasElement>`
- `IntersectionObserver` triggers rendering when pages enter the viewport (with 200px margin)
- Lazy rendering: only visible pages ± 2 are rendered, conserving memory
- Scroll position tracking detects current page (upper third of viewport)
- Zoom changes re-calculate all dimensions and re-render visible pages
- Floating toolbar (top + bottom) auto-hides after 3.5s of inactivity
- Page jump via input field and slider in bottom bar

---

## ReferenceError Fix: `cancelled is not defined` (2026-06-01)

### Bug
`renderSinglePage` callback referenced a `cancelled` variable that only existed inside the `loadPDF` closure in the useEffect — not in the callback scope.

### Fix
- `renderPageCancellable()` now returns `Promise<boolean>` instead of `Promise<void>` — resolves `true` on successful render, `false` on cancellation/error
- `renderSinglePage` now reads `const success = await promise` and checks `if (success)` instead of `if (!cancelled)`
- Updated `renderPageFromDoc()` and `renderPage()` return types to `Promise<boolean>`

### Build Status
✅ Build successful — no errors.

---

## PDF.js v6 Compatibility + Page Fitting + Book Name Fix (2026-06-01)

### Bug: `doc.destroy is not a function`
- **Cause**: PDF.js v6 renamed `PDFDocumentProxy.destroy()` to `cleanup()` (returns Promise)
- **Fix**: Replaced all 4 calls to `doc.destroy()` with `await doc.cleanup()` in `pdf-utils.ts`

### Bug: `cancelled is not defined`
- **Cause**: `renderSinglePage` callback referenced `cancelled` from wrong scope
- **Fix**: `renderPageCancellable()` now returns `Promise<boolean>`; ReaderPage checks `if (success)`

### Feature: DPR-Aware Crisp Page Rendering
- `renderPageCancellable()` now accepts optional `dpr` parameter
- Canvas buffer scaled by `devicePixelRatio`, CSS dimensions kept at logical size
- `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` for sharp text on retina displays

### Fix: Page Fitting (Native Reader Layout)
- Removed `w-full` from canvas — replaced with explicit `style={{ width, height }}` matching pixel dimensions
- Removed page number labels between pages — clean continuous scroll like native apps
- Removed `px-4 py-3` padding from page container — pages fill full width
- Removed 8px gap calculation from scroll tracking — seamless page-to-page
- Added subtle `shadow-[0_-1px_4px_rgba(0,0,0,0.06)]` between pages for depth
- Increased IntersectionObserver rootMargin to `300px` for smoother pre-rendering
- Container width measured without manual padding subtraction

### Feature: Smart Book Naming + Editable Upload Dialog
- `extractPDFInfo()` now accepts optional `fileName` parameter
- Title priority: PDF metadata Title → filename (without .pdf) → "Untitled"
- Author defaults to empty string instead of "Unknown Author" when not in metadata
- Upload dialog redesigned as two-step flow:
  1. File selection (drag-and-drop)
  2. Details form showing cover preview, editable title input, editable author input
- User can change the file or customize the name before saving
- "Add to Library" button only enabled when title is non-empty

### Build Status
✅ Build successful — no errors.

---

## Full-Screen Page Fitting + Rotation Support (2026-06-01)

### Feature: Full-Screen Native Reader Layout
- Pages now fill the full screen width edge-to-edge, no margins or padding
- Container width measured directly from `scrollContainerRef.current.clientWidth` — no manual subtraction
- Canvas uses explicit `style={{ width, height }}` in pixels matching PDF viewport exactly
- No gaps between pages — seamless continuous scroll like iBooks / Google Play Books
- DPR-aware rendering for crisp text on retina/high-DPI screens

### Feature: Page Rotation (Landscape ↔ Portrait)
- New `RotateCw` button in top toolbar (also keyboard shortcut `R`)
- Cycles through 0° → 90° → 180° → 270° → 0°
- Uses PDF.js native `getViewport({ rotation })` for proper rotation
- Landscape PDFs rotated to portrait fit vertically on screen for easy reading
- Rotation indicator shown in top bar ("Rotated 90°")
- All page dimensions, scroll tracking, and rendering automatically update on rotation
- `recalcDimensions()` async helper re-calculates all page sizes with rotation + zoom

### Changes in `pdf-utils.ts`:
- `getPageViewport()` — added `rotation` parameter, passes to `page.getViewport({ scale, rotation })`
- `renderPageCancellable()` — added `rotation` parameter, viewport calculated with rotation
- Both functions handle width/height swap automatically through PDF.js

### Changes in `ReaderPage.tsx`:
- Added `rotation` state (0/90/180/270)
- Added `RotateCw` icon button in toolbar
- Added `handleRotate` — cycles 90° at a time
- Added `recalcDimensions()` — async function that calculates all page dims with rotation + zoom
- Rotation `useEffect` — cancels renders, recalculates dims, re-renders, scrolls to current page
- Keyboard shortcut `R` added to keydown handler
- Rotation angle shown in page info line

### Build Status
✅ Build successful — no errors.
