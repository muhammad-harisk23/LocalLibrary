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
    doc.destroy();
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
  doc.destroy();
  return result;
}

export async function extractPDFInfo(
  data: ArrayBuffer,
  pageNum: number = 1,
  maxWidth: number = 300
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

  doc.destroy();
  return {
    title: metadata.info?.Title || "Untitled",
    author: metadata.info?.Author || "Unknown Author",
    totalPages: doc.numPages,
    coverImage,
  };
}

// ─── Page rendering (cancellable) ───

/**
 * Render a page from a cached doc onto a canvas.
 * Returns a cancel function that aborts the render in progress.
 * This is critical: PDF.js throws "Cannot use the same canvas during multiple render() operations"
 * if a new render starts before the old one finishes or is cancelled.
 */
export function renderPageCancellable(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
): { promise: Promise<void>; cancel: () => void } {
  let cancelled = false;
  let renderTask: ReturnType<typeof doc.getPage> extends Promise<infer T> ? T : never extends { render: infer R } ? R : never;

  const promise = (async () => {
    try {
      const page = await doc.getPage(pageNum);
      if (cancelled) return;

      const viewport = page.getViewport({ scale: 1 });
      const scale = maxWidth ? maxWidth / viewport.width : viewport.scale;
      const scaledViewport = page.getViewport({ scale });

      canvas.width = scaledViewport.width;
      canvas.height = scaledViewport.height;

      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const task = page.render({ canvasContext: ctx, viewport: scaledViewport });
      // Store the render task for cancellation
      renderTask = task as any;

      if (cancelled) {
        task.cancel();
        return;
      }

      await task.promise;
    } catch (err: any) {
      // "Rendering cancelled" is expected when we cancel — swallow it
      if (err?.name !== "RenderingCancelledException" && !cancelled) {
        console.error(`Failed to render page ${pageNum}:`, err);
      }
    }
  })();

  const cancel = () => {
    cancelled = true;
    try {
      (renderTask as any)?.cancel?.();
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
) {
  const { promise } = renderPageCancellable(doc, pageNum, canvas, maxWidth);
  return promise;
}

export async function renderPage(
  data: ArrayBuffer,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
) {
  const doc = await loadPDFDocument(data);
  await renderPageFromDoc(doc, pageNum, canvas, maxWidth);
  doc.destroy();
}
