// PDF.js loaded from public/ to completely bypass Turbopack's module system.
// Turbopack (Next.js 16 default bundler) intercepts ALL dynamic import() calls
// — even those inside string literals — causing hangs or ChunkLoadError.
// Solution: dynamically add a <script type="module"> tag to load the pre-built
// bundle, which sets globalThis.pdfjsLib during execution. Then we read that global.
// This approach never uses import() in our source code so Turbopack can't interfere.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfjsLib: any = null;
let workerInitialized = false;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let loadPromise: Promise<any> | null = null;

async function getPdfjs() {
  if (pdfjsLib) return pdfjsLib;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as any;

    // If the module was already loaded by a previous call, reuse it.
    if (g.pdfjsLib && g.pdfjsLib.getDocument) {
      pdfjsLib = g.pdfjsLib;
    } else {
      // Dynamically inject a <script type="module"> tag pointing to the pre-built bundle.
      // The bundle sets globalThis.pdfjsLib when it evaluates.
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.type = "module";
        // Use the public directory path — served as a static file by Next.js.
        script.src = "/pdf-loader.mjs";
        script.onload = () => {
          // Module loaded and executed — globalThis.pdfjsLib should now be set.
          cleanup();
          resolve();
        };
        script.onerror = (_e) => {
          cleanup();
          reject(new Error("Failed to load pdf-lib.mjs"));
        };
        const cleanup = () => {
          script.onload = null;
          script.onerror = null;
        };
        document.head.appendChild(script);
      });

      // Verify that the global was set.
      if (g.pdfjsLib && g.pdfjsLib.getDocument) {
        pdfjsLib = g.pdfjsLib;
      } else {
        throw new Error("pdf-lib.mjs loaded but globalThis.pdfjsLib was not set.");
      }
    }

    if (!workerInitialized) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      workerInitialized = true;
    }

    return pdfjsLib;
  })();

  return loadPromise;
}

export async function loadPDFDocument(data: ArrayBuffer) {
  const pdfjs = await getPdfjs();
  const copy = data.slice(0);
  return pdfjs.getDocument({ data: copy }).promise;
}

// ─── Document Cache ───
const docCache = new Map<string, Awaited<ReturnType<typeof loadPDFDocument>>>();

// ─── Page Cache (per document) ───
// Prevents repeated doc.getPage() calls which are expensive
const pageCache = new Map<string, Awaited<ReturnType<Awaited<ReturnType<typeof loadPDFDocument>>['getPage']>>>();
const pageCacheTimestamps = new Map<string, number>();
const PAGE_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getPageCacheKey(bookId: string, pageNum: number): string {
  return `${bookId}:${pageNum}`;
}

export async function getCachedPage(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  bookId: string,
  pageNum: number
) {
  const key = getPageCacheKey(bookId, pageNum);
  const cached = pageCache.get(key);
  const timestamp = pageCacheTimestamps.get(key);
  
  if (cached && timestamp && Date.now() - timestamp < PAGE_CACHE_TTL) {
    return cached;
  }
  
  const page = await doc.getPage(pageNum);
  pageCache.set(key, page);
  pageCacheTimestamps.set(key, Date.now());
  return page;
}

export async function getCachedPDFDocument(bookId: string, data: ArrayBuffer) {
  let doc = docCache.get(bookId);
  if (!doc) {
    doc = await loadPDFDocument(data);
    docCache.set(bookId, doc);
  }
  return doc;
}

export function releaseCachedDocument(bookId: string) {
  const doc = docCache.get(bookId);
  if (doc) {
    doc.cleanup();
    docCache.delete(bookId);
  }
  // Also clear page cache entries for this bookId
  for (const key of pageCache.keys()) {
    if (key.startsWith(`${bookId}:`)) {
      pageCache.delete(key);
      pageCacheTimestamps.delete(key);
    }
  }
}

// ─── Upload helpers ───
export async function getPDFMetadata(data: ArrayBuffer) {
  const doc = await loadPDFDocument(data);
  const metadata = await doc.getMetadata();
  const result = {
    title: metadata.info?.Title || "Untitled",
    author: metadata.info?.Author || "Unknown Author",
    totalPages: doc.numPages,
  };
  await doc.cleanup();
  return result;
}

export async function extractPDFInfo(
  data: ArrayBuffer,
  pageNum: number = 1,
  maxWidth: number = 300,
  fileName?: string
) {
  const doc = await loadPDFDocument(data);
  const metadata = await doc.getMetadata();

  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });
  const scale = maxWidth / viewport.width;
  const scaledViewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = scaledViewport.width;
  canvas.height = scaledViewport.height;

  const ctx = canvas.getContext("2d")!;
  await page.render({ canvasContext: ctx, viewport: scaledViewport }).promise;

  const coverImage = canvas.toDataURL("image/jpeg", 0.8);

  const pdfTitle = metadata.info?.Title?.trim();
  let author = metadata.info?.Author?.trim() || "";

  // Clean the title: try PDF metadata first, then clean the filename
  let title = pdfTitle || "";
  if (!title && fileName) {
    // Strip .pdf extension
    let clean = fileName.replace(/\.pdf$/i, "").trim();
    // Remove common patterns: leading "___", dashes used as separators, publisher suffixes
    // e.g. "Martin-Kleppmann---Designing-Data-Intensive-Applications_-O'Reilly-Media-(2017)"
    // Remove publisher/year suffix like _-Publisher-(Year) or -(Year) at the end
    clean = clean.replace(/[-_]*\(\d{4}\)\s*$/, "");
    clean = clean.replace(/[-_]+[-_]+/g, " - ");
    // If the first segment looks like an author name (word-word pattern before the title), try to extract it
    const parts = clean.split(/\s*-+\s*/);
    if (parts.length >= 2) {
      // First part might be an author name like "Martin-Kleppmann"
      const possibleAuthor = parts[0].trim();
      if (possibleAuthor.includes("-") || possibleAuthor.includes("_") || /^[A-Z][a-z]+\s/.test(possibleAuthor)) {
        title = parts.slice(1).join(" - ").trim();
        if (!author) {
          author = possibleAuthor.replace(/_/g, " ");
        }
      } else {
        title = parts.join(" - ").trim();
      }
    } else {
      title = clean.replace(/_/g, " ").trim();
    }
  }
  if (!title) title = "Untitled";
  title = title.replace(/_/g, " ").trim();

  await doc.cleanup();
  return {
    title,
    author,
    totalPages: doc.numPages,
    coverImage,
  };
}

// ─── Page rendering (cancellable, DPR-aware, rotation-aware) ───

/**
 * Render a page from a cached doc onto a canvas.
 * Returns a cancel function that aborts the render in progress.
 * Supports device pixel ratio for crisp rendering on retina displays.
 * Supports rotation (0, 90, 180, 270) for landscape-to-portrait conversion.
 * Uses 'print' intent for maximum text clarity and sharpness.
 * 
 * Rendering pipeline:
 * 1. Calculate base scale from maxWidth / baseViewport.width
 * 2. Calculate effective DPR: at zoom > 1, use slightly higher DPR for crispness;
 *    at zoom <= 1, use capped DPR (max 2x) for memory efficiency
 * 3. Set canvas buffer to DPR-scaled dimensions
 * 4. Fill white background → render PDF with 'print' intent
 * 5. This produces native-quality text rendering at all zoom levels
 */
export function renderPageCancellable(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number,
  dpr?: number,
  rotation?: number,
  bookId?: string
): { promise: Promise<boolean>; cancel: () => void } {
  let cancelled = false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let renderTask: any;

  const promise = (async (): Promise<boolean> => {
    try {
      // Use cached page if bookId is provided
      const page = bookId
        ? await getCachedPage(doc, bookId, pageNum)
        : await doc.getPage(pageNum);
      if (cancelled) return false;

      const baseDpr = dpr || window.devicePixelRatio || 1;

      // PDF.js getViewport with rotation — handles landscape↔portrait natively
      const baseViewport = page.getViewport({ scale: 1, rotation: rotation || 0 });
      const rawScale = maxWidth ? maxWidth / baseViewport.width : 1;
      const scaledViewport = page.getViewport({ scale: rawScale, rotation: rotation || 0 });

      // Adaptive DPR strategy:
      // - At rawScale >= 1.5x: allow up to 3x DPR for maximum crispness
      // - At rawScale >= 1.0x: allow up to 2x DPR (standard retina)
      // - Otherwise: cap at 1.5x DPR to save memory
      const dprCap = rawScale >= 1.5 ? 3 : rawScale >= 1.0 ? 2 : 1.5;
      // This ensures text is always crisp like a native PDF reader
      const dprScale = Math.max(1, Math.min(baseDpr, dprCap));
      canvas.width = Math.round(scaledViewport.width * dprScale);
      canvas.height = Math.round(scaledViewport.height * dprScale);

      const ctx = canvas.getContext("2d", {
        alpha: false,  // Opaque canvas for better performance
        willReadFrequently: false,
        // Enable desynchronized rendering for smoother visual updates during zoom
        desynchronized: true,
      })!;
      ctx.setTransform(dprScale, 0, 0, dprScale, 0, 0);

      // High-quality image smoothing for zoomed views
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // Fill with white background for crisp text rendering
      // Using pure white ensures maximum contrast with text
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, scaledViewport.width, scaledViewport.height);

      // Use 'print' intent for maximum text clarity and sharpness.
      // This renders text as vector paths (not bitmap), producing
      // perfectly sharp text at any zoom level — like a real PDF reader.
      const task = page.render({
        canvasContext: ctx,
        viewport: scaledViewport,
        intent: "print",
      });
      renderTask = task;

      if (cancelled) {
        task.cancel();
        return false;
      }

      await task.promise;
      return !cancelled;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err?.name === "RenderingCancelledException" || cancelled) {
        return false;
      }
      console.error(`Failed to render page ${pageNum}:`, err);
      return false;
    }
  })();

  const cancel = () => {
    cancelled = true;
    try {
      renderTask?.cancel?.();
    } catch {
      // ignore
    }
  };

  return { promise, cancel };
}

/**
 * Get the viewport dimensions for a page without rendering.
 * Supports rotation for landscape↔portrait conversion.
 */
export async function getPageViewport(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  maxWidth?: number,
  rotation?: number
): Promise<{ width: number; height: number; transform?: number[] }> {
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1, rotation: rotation || 0 });
  const scale = maxWidth ? maxWidth / viewport.width : 1;
  const scaled = page.getViewport({ scale, rotation: rotation || 0 });
  return { width: scaled.width, height: scaled.height, transform: scaled.transform };
}

// Keep old signature for backwards compatibility
export async function renderPageFromDoc(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
): Promise<boolean> {
  const { promise } = renderPageCancellable(doc, pageNum, canvas, maxWidth);
  return promise;
}

export async function renderPage(
  data: ArrayBuffer,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
): Promise<boolean> {
  const doc = await loadPDFDocument(data);
  const result = await renderPageFromDoc(doc, pageNum, canvas, maxWidth);
  await doc.cleanup();
  return result;
}
