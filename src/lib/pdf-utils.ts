// PDF.js must be dynamically imported because it references browser APIs (DOMMatrix)
// at the module level, which don't exist during server-side rendering.

let pdfjsLib: typeof import("pdfjs-dist") | null = null;
let workerInitialized = false;

async function getPdfjs() {
  if (!pdfjsLib) {
    pdfjsLib = await import("pdfjs-dist");
    if (!workerInitialized) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      workerInitialized = true;
    }
  }
  return pdfjsLib;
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

  // Title priority: PDF metadata Title > filename (without .pdf) > "Untitled"
  const pdfTitle = metadata.info?.Title?.trim();
  const fallbackTitle = fileName ? fileName.replace(/\.pdf$/i, "").trim() : "";
  const title = pdfTitle || fallbackTitle || "Untitled";

  const author = metadata.info?.Author?.trim() || "";

  await doc.cleanup();
  return {
    title,
    author,
    totalPages: doc.numPages,
    coverImage,
  };
}

// ─── Page rendering (cancellable, DPR-aware) ───

/**
 * Render a page from a cached doc onto a canvas.
 * Returns a cancel function that aborts the render in progress.
 * Supports device pixel ratio for crisp rendering on retina displays.
 */
export function renderPageCancellable(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number,
  dpr?: number
): { promise: Promise<boolean>; cancel: () => void } {
  let cancelled = false;
  let renderTask: any;

  const promise = (async (): Promise<boolean> => {
    try {
      const page = await doc.getPage(pageNum);
      if (cancelled) return false;

      const effectiveDpr = dpr || window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: 1 });
      const scale = maxWidth ? maxWidth / viewport.width : viewport.scale;
      const scaledViewport = page.getViewport({ scale });

      // Set canvas buffer to DPR-scaled dimensions for crisp rendering
      canvas.width = Math.round(scaledViewport.width * effectiveDpr);
      canvas.height = Math.round(scaledViewport.height * effectiveDpr);

      const ctx = canvas.getContext("2d")!;
      // Reset transform and scale for DPR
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
 * Useful for sizing placeholders before actual render.
 */
export async function getPageViewport(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  maxWidth?: number
): Promise<{ width: number; height: number }> {
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });
  const scale = maxWidth ? maxWidth / viewport.width : viewport.scale;
  const scaled = page.getViewport({ scale });
  return { width: scaled.width, height: scaled.height };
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
