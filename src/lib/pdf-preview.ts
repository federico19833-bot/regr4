import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = pdfWorker;

export interface RenderedPdfPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function renderPdfPagesFromData(
  data: ArrayBuffer | Uint8Array,
  scale = 1.25,
): Promise<RenderedPdfPage[]> {
  const source = data instanceof Uint8Array ? data : new Uint8Array(data);
  const loadingTask = getDocument({ data: source });
  const pdf = await loadingTask.promise;

  try {
    const pages: RenderedPdfPage[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        throw new Error("Canvas rendering unavailable");
      }

      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      pages.push({
        pageNumber,
        dataUrl: canvas.toDataURL("image/png"),
        width: canvas.width,
        height: canvas.height,
      });

      page.cleanup();
    }

    return pages;
  } finally {
    await loadingTask.destroy();
  }
}

export async function renderPdfPagesFromFile(file: File, scale = 1.25) {
  return renderPdfPagesFromData(await file.arrayBuffer(), scale);
}

export function openPrintWindowFromImages(imageUrls: string[], title: string) {
  const printWindow = window.open("", "_blank");

  if (!printWindow) {
    throw new Error("Print window blocked");
  }

  const pagesHtml = imageUrls
    .map(
      (src, index) => `
        <div style="page-break-after: ${index === imageUrls.length - 1 ? "auto" : "always"}; padding: 0; margin: 0;">
          <img src="${src}" style="display:block; width:100%; height:auto; margin:0 auto;" />
        </div>`,
    )
    .join("");

  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { margin: 0; background: white; }
          @media print {
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        ${pagesHtml}
        <script>
          window.onload = () => setTimeout(() => window.print(), 300);
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
