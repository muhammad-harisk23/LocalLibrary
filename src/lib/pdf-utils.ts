import * as pdfjsLib from "pdfjs-dist";

// Set worker source
if (typeof window !== "undefined") {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
}

export async function loadPDFDocument(data: ArrayBuffer) {
  return pdfjsLib.getDocument({ data }).promise;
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
