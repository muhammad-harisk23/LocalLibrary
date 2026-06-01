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
  // PDF.js transfers ownership of the ArrayBuffer (detaches it),
  // so we must pass a copy to keep the original usable.
  const copy = data.slice(0);
  return pdfjs.getDocument({ data: copy }).promise;
}

/**
 * A cached PDF document holder so we don't re-parse the same PDF
 * on every page render. Keyed by a caller-provided id (e.g. bookId).
 */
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

export async function getPDFMetadata(data: ArrayBuffer) {
  const doc = await loadPDFDocument(data);
  const metadata = await doc.getMetadata();
  doc.destroy();
  return {
    title: metadata.info?.Title || "Untitled",
    author: metadata.info?.Author || "Unknown Author",
    totalPages: doc.numPages,
  };
}

/**
 * Load PDF once and extract both metadata and cover thumbnail in one pass.
 * This avoids parsing the PDF twice during upload.
 */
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
  await page.render({
    canvasContext: ctx,
    viewport: scaledViewport,
  }).promise;

  const coverImage = canvas.toDataURL("image/jpeg", 0.8);

  const result = {
    title: metadata.info?.Title || "Untitled",
    author: metadata.info?.Author || "Unknown Author",
    totalPages: doc.numPages,
    coverImage,
  };

  doc.destroy();
  return result;
}

/**
 * Render a specific page from an ALREADY LOADED PDF document.
 * This is much faster because it skips document parsing.
 */
export async function renderPageFromDoc(
  doc: Awaited<ReturnType<typeof loadPDFDocument>>,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
) {
  const page = await doc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });

  const scale = maxWidth ? maxWidth / viewport.width : viewport.scale;
  const scaledViewport = page.getViewport({ scale });

  canvas.width = scaledViewport.width;
  canvas.height = scaledViewport.height;

  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport: scaledViewport,
  }).promise;
}

// Keep old signature for backwards compatibility, but use cached doc internally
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
