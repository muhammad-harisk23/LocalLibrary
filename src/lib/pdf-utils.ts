// PDF.js loaded from public/ to completely bypass Turbopack's module system.
// Turbopack (Next.js 16 default bundler) intercepts ALL dynamic import() calls
// — even those inside string literals — causing hangs or ChunkLoadError.
// Solution: dynamically add a <script type="module"> tag to load the pre-built
// bundle, which sets globalThis.pdfjsLib during execution. Then we read that global.
// This approach never uses import() in our source code so Turbopack can't interfere.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pdfjsLib: any = null;
let workerInitialized = false;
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
        script.src = "/pdf-lib.mjs";
        script.onload = () => {
          // Module loaded and executed — globalThis.pdfjsLib should now be set.
          cleanup();
          resolve();
        };
        script.onerror = (e) => {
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
 */
export function renderPageCancellable(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number,
  dpr?: number,
  rotation?: number
): { promise: Promise<boolean>; cancel: () => void } {
  let cancelled = false;
  let renderTask: any;

  const promise = (async (): Promise<boolean> => {
    try {
      const page = await doc.getPage(pageNum);
      if (cancelled) return false;

      const effectiveDpr = dpr || window.devicePixelRatio || 1;

      // PDF.js getViewport with rotation — handles landscape↔portrait natively
      const baseViewport = page.getViewport({ scale: 1, rotation: rotation || 0 });
      const scale = maxWidth ? maxWidth / baseViewport.width : 1;
      const scaledViewport = page.getViewport({ scale, rotation: rotation || 0 });

      // Set canvas buffer to DPR-scaled dimensions for crisp rendering
      canvas.width = Math.round(scaledViewport.width * effectiveDpr);
      canvas.height = Math.round(scaledViewport.height * effectiveDpr);

      const ctx = canvas.getContext("2d")!;
      ctx.setTransform(effectiveDpr, 0, 0, effectiveDpr, 0, 0);
      ctx.clearRect(0, 0, scaledViewport.width, scaledViewport.height);

      const task = page.render({ canvasContext: ctx, viewport: scaledViewport });
      renderTask = task;

      if (cancelled) {
        task.cancel();
        return false;
      }

      await task.promise;
      return !cancelled;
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

/**
 * Extract text content from a specific page of a cached PDF document.
 * Used for AI-powered Smart Session Resume feature.
 */
export async function extractPageText(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number
): Promise<string> {
  try {
    const page = await doc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const text = textContent.items
      .map((item: any) => item.str)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    return text;
  } catch (err) {
    console.error(`Failed to extract text from page ${pageNum}:`, err);
    return "";
  }
}
