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

export async function getPDFMetadata(data: ArrayBuffer) {
  const doc = await loadPDFDocument(data);
  const metadata = await doc.getMetadata();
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

  return {
    title: metadata.info?.Title || "Untitled",
    author: metadata.info?.Author || "Unknown Author",
    totalPages: doc.numPages,
    coverImage,
  };
}

export async function generateThumbnail(
  data: ArrayBuffer,
  pageNum: number = 1,
  maxWidth: number = 300
): Promise<string> {
  const doc = await loadPDFDocument(data);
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

  return canvas.toDataURL("image/jpeg", 0.8);
}

export async function renderPage(
  data: ArrayBuffer,
  pageNum: number,
  canvas: HTMLCanvasElement,
  maxWidth?: number
) {
  const doc = await loadPDFDocument(data);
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
