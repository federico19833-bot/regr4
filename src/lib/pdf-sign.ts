import { PDFDocument } from "pdf-lib";

interface SignaturePosition {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  pageIndex?: number;
}

export async function embedSignatureInPdf(
  file: File,
  signatureDataUrl: string,
  position?: SignaturePosition | SignaturePosition[],
): Promise<Uint8Array> {
  const sigBytes = await fetch(signatureDataUrl).then((response) => response.arrayBuffer());
  const positions = Array.isArray(position)
    ? position
    : position
      ? [position]
      : [];

  if (file.type === "application/pdf") {
    const pdfBytes = await file.arrayBuffer();
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const pngImage = await pdfDoc.embedPng(sigBytes);

    const pages = pdfDoc.getPages();
    const signaturesToDraw = positions.length
      ? positions
      : [{ xPercent: 70, yPercent: 85, widthPercent: 20, pageIndex: pages.length - 1 }];

    signaturesToDraw.forEach((sig) => {
      const targetPage = sig.pageIndex != null
        ? pages[Math.min(Math.max(sig.pageIndex, 0), pages.length - 1)]
        : pages[pages.length - 1];
      const { width, height } = targetPage.getSize();
      const sigWidth = (sig.widthPercent / 100) * width;
      const sigHeight = (pngImage.height / pngImage.width) * sigWidth;
      const x = (sig.xPercent / 100) * width;
      const y = height - (sig.yPercent / 100) * height - sigHeight;

      targetPage.drawImage(pngImage, { x, y, width: sigWidth, height: sigHeight });
    });

    return pdfDoc.save();
  }

  const pdfDoc = await PDFDocument.create();
  const imgBytes = await file.arrayBuffer();

  const embeddedImg = file.type === "image/png"
    ? await pdfDoc.embedPng(imgBytes)
    : await pdfDoc.embedJpg(imgBytes);

  const page = pdfDoc.addPage([embeddedImg.width, embeddedImg.height]);
  page.drawImage(embeddedImg, {
    x: 0,
    y: 0,
    width: embeddedImg.width,
    height: embeddedImg.height,
  });

  const pngSig = await pdfDoc.embedPng(sigBytes);
  const signaturesToDraw = positions.length
    ? positions
    : [{ xPercent: 70, yPercent: 85, widthPercent: 20 }];

  signaturesToDraw.forEach((sig) => {
    const sigWidth = (sig.widthPercent / 100) * embeddedImg.width;
    const sigHeight = (pngSig.height / pngSig.width) * sigWidth;
    const x = (sig.xPercent / 100) * embeddedImg.width;
    const y = embeddedImg.height - (sig.yPercent / 100) * embeddedImg.height - sigHeight;

    page.drawImage(pngSig, { x, y, width: sigWidth, height: sigHeight });
  });

  return pdfDoc.save();
}
