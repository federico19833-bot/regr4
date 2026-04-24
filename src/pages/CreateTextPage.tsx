import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Download, Paperclip, X, Save, FileText, Eye, Printer, ChevronDown, ChevronUp, Move, RefreshCw, Camera, ScanText, Loader2, Crop } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PDFDocument, rgb, StandardFonts, PDFImage } from "pdf-lib";
import PdfPreview from "@/components/PdfPreview";
import { renderPdfPagesFromData, type RenderedPdfPage } from "@/lib/pdf-preview";
import { openPrintWindowFromImages } from "@/lib/pdf-preview";
import { useOcrExtract } from "@/hooks/useOcrExtract";
import SignatureCanvasModal from "@/components/SignatureCanvasModal";
import ImageCropFrame from "@/components/ImageCropFrame";

interface SavedSignature {
  id: string;
  name: string;
  image_data: string;
}

interface AttachmentItem {
  file: File;
  name: string;
  previewUrl: string | null;
  kind: "image" | "file";
}

interface SignaturePosition {
  attachmentIndex?: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// StandardFonts in pdf-lib do not support all Unicode chars (especially emoji).
// This sanitization prevents preview generation crashes in CreateText.
const sanitizePdfText = (value: string) =>
  value
    .replace(/[\u{1F300}-\u{1FAFF}]/gu, "") // emoji blocks
    .replace(/[^\x20-\x7E\u00A0-\u00FF]/g, " "); // keep Latin-1 + basic ASCII

const fetchBytesWithTimeout = async (input: string, timeoutMs = 8000): Promise<ArrayBuffer> => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(input, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.arrayBuffer();
  } finally {
    window.clearTimeout(timer);
  }
};

const embedSignatureSafely = async (pdfDoc: PDFDocument, imageData: string): Promise<PDFImage | null> => {
  try {
    const bytes = imageData.startsWith("data:")
      ? await fetchBytesWithTimeout(imageData, 15_000)
      : await fetchBytesWithTimeout(imageData, 8000);
    const mime = imageData.match(/^data:([^;]+);/)?.[1]?.toLowerCase() ?? "";

    if (mime.includes("jpeg") || mime.includes("jpg")) {
      try {
        return await pdfDoc.embedJpg(bytes);
      } catch {
        return await pdfDoc.embedPng(bytes);
      }
    }

    if (mime.includes("png")) {
      try {
        return await pdfDoc.embedPng(bytes);
      } catch {
        return await pdfDoc.embedJpg(bytes);
      }
    }

    // Unknown format from DB/storage URL: try both.
    try {
      return await pdfDoc.embedPng(bytes);
    } catch {
      return await pdfDoc.embedJpg(bytes);
    }
  } catch (err) {
    console.error("embedSignatureSafely error:", err);
    return null;
  }
};

const DEFAULT_TEXT_SIGNATURE_POSITION: SignaturePosition = {
  xPercent: 58,
  yPercent: 68,
  widthPercent: 28,
};

const DEFAULT_IMAGE_SIGNATURE_POSITION: SignaturePosition = {
  xPercent: 50,
  yPercent: 65,
  widthPercent: 25,
};

const FONT_OPTIONS = [
  { label: "Helvetica", value: "Helvetica", bold: "HelveticaBold" },
  { label: "Times Roman", value: "TimesRoman", bold: "TimesRomanBold" },
  { label: "Courier", value: "Courier", bold: "CourierBold" },
] as const;

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24];

const buildAttachment = (file: File): AttachmentItem => ({
  file,
  name: file.name,
  previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
  kind: file.type.startsWith("image/") ? "image" : "file",
});

const revokePreview = (att: AttachmentItem) => {
  if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
};

/* ─── Draggable signature placement surface ─── */
const SignaturePlacementSurface = ({
  children,
  signatureDataUrl,
  position,
  onUpdate,
  onRemove,
  className = "",
}: {
  children: React.ReactNode;
  signatureDataUrl: string;
  position: SignaturePosition;
  onUpdate: (pos: SignaturePosition) => void;
  onRemove: () => void;
  className?: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sigRef = useRef<HTMLDivElement>(null);
  const [draftPosition, setDraftPosition] = useState(position);
  const draftPositionRef = useRef(position);
  const onUpdateRef = useRef(onUpdate);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ mouseX: 0, startWidth: position.widthPercent });
  const [interactionMode, setInteractionMode] = useState<"drag" | "resize" | null>(null);
  const [positionConfirmed, setPositionConfirmed] = useState(false);

  useEffect(() => {
    draftPositionRef.current = position;
    setDraftPosition(position);
    resizeStart.current.startWidth = position.widthPercent;
    setPositionConfirmed(false);
  }, [position.xPercent, position.yPercent, position.widthPercent]);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  const updateDraftPosition = useCallback((next: SignaturePosition) => {
    draftPositionRef.current = next;
    setDraftPosition(next);
  }, []);

  useEffect(() => {
    if (!interactionMode) return;

    const handlePointerMove = (event: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      if (interactionMode === "drag") {
        const sigHeightPercent = sigRef.current
          ? (sigRef.current.getBoundingClientRect().height / rect.height) * 100
          : 0;
        const nextX = ((event.clientX - rect.left - dragOffset.current.x) / rect.width) * 100;
        const nextY = ((event.clientY - rect.top - dragOffset.current.y) / rect.height) * 100;

        updateDraftPosition({
          ...draftPositionRef.current,
          xPercent: clamp(nextX, 0, 100 - draftPositionRef.current.widthPercent),
          yPercent: clamp(nextY, 0, Math.max(0, 100 - sigHeightPercent)),
        });
      }

      if (interactionMode === "resize") {
        const widthDelta = ((event.clientX - resizeStart.current.mouseX) / rect.width) * 100;
        const nextWidth = clamp(resizeStart.current.startWidth + widthDelta, 12, 52);

        updateDraftPosition({
          ...draftPositionRef.current,
          widthPercent: nextWidth,
          xPercent: clamp(draftPositionRef.current.xPercent, 0, 100 - nextWidth),
        });
      }
    };

    const handlePointerEnd = () => {
      setInteractionMode(null);
      onUpdateRef.current(draftPositionRef.current);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [interactionMode, updateDraftPosition]);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (positionConfirmed) return;
    event.preventDefault();
    event.stopPropagation();

    const sigRect = sigRef.current?.getBoundingClientRect();
    if (!sigRect) return;

    dragOffset.current = {
      x: event.clientX - sigRect.left,
      y: event.clientY - sigRect.top,
    };
    setInteractionMode("drag");
  }, [positionConfirmed]);

  const handleResizeDown = useCallback((event: React.PointerEvent<HTMLButtonElement>) => {
    if (positionConfirmed) return;
    event.preventDefault();
    event.stopPropagation();
    resizeStart.current = { mouseX: event.clientX, startWidth: draftPositionRef.current.widthPercent };
    setInteractionMode("resize");
  }, [positionConfirmed]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-lg border border-border bg-white ${className}`}
      style={{ touchAction: "none" }}
    >
      {children}

      <div
        ref={sigRef}
        className={`absolute z-20 select-none ${positionConfirmed ? "cursor-default" : "cursor-grab active:cursor-grabbing"}`}
        style={{ left: `${draftPosition.xPercent}%`, top: `${draftPosition.yPercent}%`, width: `${draftPosition.widthPercent}%` }}
        onPointerDown={handlePointerDown}
      >
        <div className={`relative rounded-lg border-2 ${positionConfirmed ? "border-primary/70" : "border-dashed border-primary"} bg-background/95 p-2 shadow-lg ring-2 ring-primary/15 backdrop-blur-sm`}>
          <div className="absolute -top-3 -left-3 rounded-full bg-primary p-1 text-primary-foreground shadow-sm">
            <Move className="h-3 w-3" />
          </div>
          <img
            src={signatureDataUrl}
            alt="Firma"
            className="pointer-events-none h-auto w-full"
            style={{ filter: "contrast(1.95) brightness(0.78) saturate(0)", minHeight: "28px" }}
            draggable={false}
          />
          {!positionConfirmed && (
            <button
              type="button"
              aria-label="Ridimensiona firma"
              className="absolute -bottom-2 -right-2 flex h-5 w-5 cursor-se-resize items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm"
              onPointerDown={handleResizeDown}
            >
              <span className="text-[10px] font-bold leading-none">⤡</span>
            </button>
          )}

          <div className="mt-2 flex justify-center">
            {!positionConfirmed ? (
              <Button
                type="button"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onUpdate(draftPositionRef.current);
                  setPositionConfirmed(true);
                }}
              >
                Conferma posizione
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[11px]"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setPositionConfirmed(false);
                }}
              >
                Modifica posizione
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center px-3">
        <span className="rounded-full bg-background/90 px-2.5 py-1 text-[11px] text-muted-foreground shadow-sm">
          {positionConfirmed ? "Posizione firma confermata" : "Trascina la firma e usa l'angolo per ridimensionarla"}
        </span>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="absolute right-2 top-2 z-30 rounded-lg bg-destructive px-2.5 py-1 text-xs text-destructive-foreground shadow hover:bg-destructive/90"
      >
        Rimuovi firma
      </button>
    </div>
  );
};

/* ─── Collapsible section ─── */
const PreviewSection = ({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-muted/50 hover:bg-muted transition-colors text-sm font-medium text-foreground"
      >
        {title}
        {open ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && <div className="p-4 bg-background">{children}</div>}
    </div>
  );
};

/* ─── Main page ─── */
const CreateTextPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const attachmentsRef = useRef<AttachmentItem[]>([]);
  const { extractTextFromFile, extracting } = useOcrExtract();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [signatures, setSignatures] = useState<SavedSignature[]>([]);
  const [selectedSigId, setSelectedSigId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [showOcrText, setShowOcrText] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [fontFamily, setFontFamily] = useState("Helvetica");
  const [fontSize, setFontSize] = useState(11);
  const [sigPositions, setSigPositions] = useState<Record<number, SignaturePosition>>({});
  const [textSigPosition, setTextSigPosition] = useState<SignaturePosition | null>(null);
  const [sigOnFooter, setSigOnFooter] = useState(true);
  const [pdfPreviewPages, setPdfPreviewPages] = useState<RenderedPdfPage[] | null>(null);
  const [generatingPreview, setGeneratingPreview] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [previewIframeKey, setPreviewIframeKey] = useState(0);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const [cropAttachmentIndex, setCropAttachmentIndex] = useState<number | null>(null);
  const pdfBytesCache = useRef<Uint8Array | null>(null);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    supabase.from("signatures").select("id, name, image_data").then(({ data }) => { if (data) setSignatures(data); });
  }, [user, navigate]);

  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  useEffect(() => () => { attachmentsRef.current.forEach(revokePreview); }, []);

  useEffect(() => {
    if (cropAttachmentIndex === null) return;
    const id = window.requestAnimationFrame(() => {
      document.querySelector("[data-crop-frame='true']")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => window.cancelAnimationFrame(id);
  }, [cropAttachmentIndex]);

  const selectedSig = signatures.find((s) => s.id === selectedSigId);

  useEffect(() => {
    if (selectedSigId) {
      setTextSigPosition((prev) => prev ?? { ...DEFAULT_TEXT_SIGNATURE_POSITION });
    } else {
      setTextSigPosition(null);
    }
  }, [selectedSigId]);

  useEffect(() => {
    setPdfPreviewPages(null);
    pdfBytesCache.current = null;
  }, [attachments, content, fontFamily, fontSize, selectedSigId, sigOnFooter, sigPositions, textSigPosition, title]);

  const previewFontFamily =
    fontFamily === "Courier" ? '"Courier New", Courier, monospace'
    : fontFamily === "TimesRoman" ? '"Times New Roman", Times, serif'
    : "Helvetica, Arial, sans-serif";

  const getFonts = (v: string) => {
    const o = FONT_OPTIONS.find((f) => f.value === v) || FONT_OPTIONS[0];
    return { regular: StandardFonts[o.value as keyof typeof StandardFonts], bold: StandardFonts[o.bold as keyof typeof StandardFonts] };
  };

  const toggleSigOnImage = (index: number) => {
    setSigPositions((prev) => {
      const next = { ...prev };
      if (next[index]) {
        delete next[index];
      } else {
        next[index] = { ...DEFAULT_IMAGE_SIGNATURE_POSITION, attachmentIndex: index };
      }
      return next;
    });
  };

  const updateSigPosition = (index: number, pos: SignaturePosition) => {
    setSigPositions((prev) => ({ ...prev, [index]: { ...pos, attachmentIndex: index } }));
  };

  const toggleSigOnText = () => {
    setTextSigPosition((prev) => (prev ? null : { ...DEFAULT_TEXT_SIGNATURE_POSITION }));
  };

  const generatePdfBytes = useCallback(async () => {
    const pdfDoc = await PDFDocument.create();
    const fonts = getFonts(fontFamily);
    const font = await pdfDoc.embedFont(fonts.regular);
    const boldFont = await pdfDoc.embedFont(fonts.bold);
    const pageWidth = 595;
    const pageHeight = 842;
    const margin = 50;
    const lineHeight = fontSize * 1.45;
    const maxWidth = pageWidth - margin * 2;
    const embeddedSignature = selectedSig ? await embedSignatureSafely(pdfDoc, selectedSig.image_data) : null;

    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - margin;

    const ensureSpace = (h: number) => { if (y - h < margin) { page = pdfDoc.addPage([pageWidth, pageHeight]); y = pageHeight - margin; } };

    // Title
    const safeTitle = sanitizePdfText(title.trim());
    const safeContent = sanitizePdfText(content);

    if (safeTitle) {
      const ts = Math.min(fontSize + 7, 28);
      ensureSpace(ts + 14);
      page.drawText(safeTitle, { x: margin, y, font: boldFont, size: ts, color: rgb(0.1, 0.1, 0.18) });
      y -= ts + 14;
    }

    // Content
    for (const para of safeContent.split("\n")) {
      if (!para.trim()) { ensureSpace(lineHeight); y -= lineHeight; continue; }
      const words = para.split(/\s+/);
      let line = "";
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (font.widthOfTextAtSize(test, fontSize) > maxWidth && line) {
          ensureSpace(lineHeight);
          page.drawText(line, { x: margin, y, font, size: fontSize, color: rgb(0.1, 0.1, 0.18) });
          y -= lineHeight;
          line = w;
        } else { line = test; }
      }
      if (line) { ensureSpace(lineHeight); page.drawText(line, { x: margin, y, font, size: fontSize, color: rgb(0.1, 0.1, 0.18) }); y -= lineHeight; }
    }

    // Attachments (solo contenuto visivo, senza titolo né nome file nel PDF)
    if (attachments.length > 0) {
      for (let i = 0; i < attachments.length; i++) {
        const att = attachments[i];
        const mime = att.file.type.toLowerCase();
        const canEmbed = mime === "image/png" || mime === "image/jpeg" || mime === "image/jpg";

        if (att.kind === "image" && canEmbed) {
          try {
            const imgBytes = await att.file.arrayBuffer();
            const img = mime === "image/png" ? await pdfDoc.embedPng(imgBytes) : await pdfDoc.embedJpg(imgBytes);
            const dims = img.scaleToFit(maxWidth, 300);
            ensureSpace(dims.height + 24);
            const imgY = y - dims.height;
            page.drawImage(img, { x: margin, y: imgY, width: dims.width, height: dims.height });

            // Draw signature on image if positioned
            const sigPos = sigPositions[i];
            if (sigPos && embeddedSignature) {
              try {
                const sigW = dims.width * (sigPos.widthPercent / 100);
                const sigDims = embeddedSignature.scaleToFit(sigW, sigW * 0.5);
                const sigX = margin + clamp((sigPos.xPercent / 100) * dims.width, 0, Math.max(0, dims.width - sigDims.width));
                const imageOffsetY = clamp((sigPos.yPercent / 100) * dims.height, 0, Math.max(0, dims.height - sigDims.height));
                const sigY = imgY + dims.height - imageOffsetY - sigDims.height;
                page.drawImage(embeddedSignature, { x: sigX, y: sigY, width: sigDims.width, height: sigDims.height });
              } catch (sigErr) {
                console.error("Errore disegno firma su allegato:", sigErr);
              }
            }

            y -= dims.height + 10;
          } catch { /* skip unreadable image */ }
        } else {
          ensureSpace(12);
          y -= 12;
        }
      }
    }

    if (embeddedSignature && textSigPosition) {
      try {
        const firstPage = pdfDoc.getPages()[0];
        const drawableHeight = pageHeight - margin * 2;
        const sigW = maxWidth * (textSigPosition.widthPercent / 100);
        const sigDims = embeddedSignature.scaleToFit(sigW, sigW * 0.5);
        const sigX = margin + clamp((textSigPosition.xPercent / 100) * maxWidth, 0, Math.max(0, maxWidth - sigDims.width));
        const textOffsetY = clamp((textSigPosition.yPercent / 100) * drawableHeight, 0, Math.max(0, drawableHeight - sigDims.height));
        const sigY = pageHeight - margin - textOffsetY - sigDims.height;
        firstPage.drawImage(embeddedSignature, { x: sigX, y: sigY, width: sigDims.width, height: sigDims.height });
      } catch (sigErr) {
        console.error("Errore disegno firma sul testo:", sigErr);
      }
    }

    // Footer signature
    if (embeddedSignature && sigOnFooter) {
      ensureSpace(96);
      y -= 12;
      page.drawText("Firma", { x: margin, y, font: boldFont, size: 12, color: rgb(0.1, 0.1, 0.18) });
      y -= 18;
      try {
        const sigDims = embeddedSignature.scaleToFit(180, 60);
        ensureSpace(sigDims.height);
        page.drawImage(embeddedSignature, { x: margin, y: y - sigDims.height, width: sigDims.width, height: sigDims.height });
      } catch (sigErr) {
        console.error("Errore disegno firma in calce:", sigErr);
      }
    }

    return await pdfDoc.save();
  }, [attachments, content, fontFamily, fontSize, selectedSig, sigPositions, sigOnFooter, textSigPosition, title]);

  const handleAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setAttachments((prev) => [...prev, ...Array.from(files).map(buildAttachment)]);
    e.target.value = "";
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => {
      const next = [...prev];
      const [removed] = next.splice(idx, 1);
      if (removed) revokePreview(removed);
      return next;
    });
    setSigPositions((prev) => {
      const next: Record<number, SignaturePosition> = {};
      Object.entries(prev).forEach(([key, value]) => {
        const numericKey = Number(key);
        if (numericKey < idx) next[numericKey] = value;
        if (numericKey > idx) next[numericKey - 1] = { ...value, attachmentIndex: numericKey - 1 };
      });
      return next;
    });
  };

  const updateAttachmentFile = (index: number, newFile: File) => {
    setAttachments((prev) => {
      const next = [...prev];
      const current = next[index];
      if (!current) return prev;
      revokePreview(current);
      next[index] = buildAttachment(newFile);
      return next;
    });
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const { data: doc, error } = await supabase.from("documents").insert({
        user_id: user.id, title: title || "Documento senza titolo", content,
        signature_id: selectedSigId, signature_data: selectedSig?.image_data || null,
      }).select().single();
      if (error) throw error;
      for (const att of attachments) {
        const path = `${user.id}/${doc.id}/${att.name}`;
        const { error: ue } = await supabase.storage.from("attachments").upload(path, att.file);
        if (!ue) {
          await supabase.from("document_attachments").insert({
            document_id: doc.id, user_id: user.id, file_name: att.name, file_url: path, file_type: att.file.type, file_size: att.file.size,
          });
        }
      }
      toast.success("Documento salvato!");
    } catch { toast.error("Errore nel salvataggio"); }
    setSaving(false);
  };

  const handleGeneratePreview = async () => {
    setGeneratingPreview(true);
    try {
      const bytes = await generatePdfBytes();
      pdfBytesCache.current = bytes;
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      if (previewModalUrl) URL.revokeObjectURL(previewModalUrl);
      setPreviewModalUrl(url);
      setPreviewIframeKey((k) => k + 1);
      setShowPreviewModal(true);

      // Thumbnail rendering can hang on some PDF.js paths: never block the UI spinner on it.
      void (async () => {
        try {
          const pages = await renderPdfPagesFromData(bytes, 1.2);
          setPdfPreviewPages(pages);
        } catch {
          setPdfPreviewPages(null);
        }
      })();
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Errore sconosciuto";
      toast.error(`Errore nella generazione anteprima: ${msg}`);
    } finally {
      setGeneratingPreview(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const bytes = pdfBytesCache.current ?? await generatePdfBytes();
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${title || "documento"}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (err) { console.error(err); toast.error("Errore nella generazione PDF"); }
    setDownloading(false);
  };

  const handlePrint = async () => {
    setPrinting(true);
    try {
      const bytes = pdfBytesCache.current ?? await generatePdfBytes();
      const pages = pdfPreviewPages ?? await renderPdfPagesFromData(bytes, 1.5);
      openPrintWindowFromImages(pages.map(p => p.dataUrl), title || "documento");
    } catch (err) {
      console.error(err);
      toast.error("Errore nella stampa");
    }
    setPrinting(false);
  };

  const handleNewSignature = (dataUrl: string) => {
    const tempId = `temp-signature-${Date.now()}`;
    const tempName = "Nuova firma";
    const newSignature: SavedSignature = {
      id: tempId,
      name: tempName,
      image_data: dataUrl,
    };
    setSignatures((prev) => [newSignature, ...prev]);
    setSelectedSigId(tempId);
    setShowSignatureModal(false);
    toast.success("Nuova firma aggiunta e selezionata.");
  };

  if (!user) return null;

  const hasContent = Boolean(title.trim() || content.trim() || attachments.length || selectedSig);
  const textPreviewContent = (
    <div className="min-h-[320px] px-8 py-6 pb-20">
      {title.trim() ? (
        <h2 className="mb-4 font-semibold break-words text-[#111827]" style={{ fontFamily: previewFontFamily, fontSize: `${Math.min(fontSize + 7, 28)}px`, lineHeight: 1.2 }}>
          {title.trim()}
        </h2>
      ) : null}
      {content.trim() ? (
        <div className="whitespace-pre-wrap break-words text-[#111827]" style={{ fontFamily: previewFontFamily, fontSize: `${fontSize}px`, lineHeight: 1.45 }}>
          {content}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">Scrivi qualcosa per vedere l'anteprima...</p>
      )}
    </div>
  );

  return (
    <div className="min-h-screen pb-32 pt-nav">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Crea testo</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* ─── Editor ─── */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Titolo</label>
              <Input placeholder="Titolo del documento" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="flex gap-3">
              <div className="flex-1">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Carattere</label>
                <Select value={fontFamily} onValueChange={setFontFamily}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FONT_OPTIONS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-28">
                <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Dimensione</label>
                <Select value={String(fontSize)} onValueChange={(v) => setFontSize(Number(v))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FONT_SIZES.map((s) => <SelectItem key={s} value={String(s)}>{s}pt</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-1.5 block">Contenuto</label>
              
              {/* OCR Tool Box */}
              <div className="mb-4 bg-muted/30 border border-border rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2 text-primary">
                    <ScanText className="w-5 h-5" />
                    Strumento OCR (Riconoscimento Testo)
                  </h2>
                </div>
                
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Carica una foto o un documento per estrarne il testo e inserirlo automaticamente nel contenuto.
                </p>

                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 bg-background hover:bg-muted"
                      onClick={() => cameraInputRef.current?.click()}
                    >
                      <Camera className="w-4 h-4" />
                      Scatta o Carica foto
                    </Button>
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        e.target.value = "";
                        setAttachments((prev) => [...prev, buildAttachment(f)]);
                        toast.success("Documento aggiunto agli allegati");
                      }}
                    />
                  </div>

                  {/* List of images available for OCR */}
                  {attachments.some(a => a.kind === "image") && (
                    <div className="space-y-2 pt-1 border-t border-border/50">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scegli una foto da scansionare:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {attachments.map((att, attachmentIdx) => (
                          att.kind !== "image" ? null : (
                          <div key={`ocr-list-${att.name}-${attachmentIdx}`} className="flex items-center justify-between bg-background border border-border rounded-lg p-2 group hover:border-primary/50 transition-colors">
                            <div className="flex items-center gap-2 min-w-0">
                              {att.previewUrl && (
                                <img src={att.previewUrl} className="w-8 h-8 rounded object-cover border border-border" alt="" />
                              )}
                              <span className="text-xs font-medium truncate">{att.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] gap-1.5 font-semibold shrink-0"
                                onClick={() => setCropAttachmentIndex(attachmentIdx)}
                              >
                                <Crop className="w-3 h-3" />
                                Ritaglia
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 px-3 text-[11px] gap-1.5 font-semibold shrink-0"
                                disabled={extracting}
                                onClick={async () => {
                                  const text = await extractTextFromFile(att.file);
                                  if (text) {
                                    setOcrText(text);
                                    setShowOcrText(true);
                                  }
                                }}
                              >
                                {extracting ? <Loader2 className="w-3 h-3 animate-spin" /> : <ScanText className="w-3 h-3" />}
                                {extracting ? "Scansione..." : "Leggi testo"}
                              </Button>
                            </div>
                          </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {showOcrText && ocrText && (
                  <div className="mt-4 p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-3 animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-primary flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        Testo Estratto:
                      </label>
                      <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setShowOcrText(false)}>
                        Nascondi
                      </Button>
                    </div>
                    <Textarea
                      value={ocrText}
                      onChange={(e) => setOcrText(e.target.value)}
                      className="min-h-[140px] text-sm bg-background border-primary/10 focus:border-primary/30"
                      placeholder="Modifica qui il testo estratto..."
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 text-xs font-medium"
                        onClick={() => {
                          navigator.clipboard.writeText(ocrText);
                          toast.success("Copiato negli appunti!");
                        }}
                      >
                        Copia
                      </Button>
                      <Button
                        size="sm"
                        className="flex-1 text-xs font-bold"
                        onClick={() => {
                          setContent((prev) => prev ? `${prev}\n\n${ocrText}` : ocrText);
                          toast.success("Aggiunto al documento!");
                          setShowOcrText(false);
                        }}
                      >
                        Inserisci nel documento
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <Textarea
                placeholder="Scrivi il tuo testo qui..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="min-h-[200px]"
                style={{ fontFamily: previewFontFamily, fontSize: `${fontSize}px`, lineHeight: 1.45 }}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">Firma</label>
              <Button
                variant="default"
                size="sm"
                className="mb-3 gap-1.5"
                onClick={() => setShowSignatureModal(true)}
              >
                <FileText className="w-4 h-4" /> Disegna nuova firma
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="mb-3 ml-2 gap-1.5"
                onClick={() => navigate("/signatures")}
              >
                Gestisci firme salvate
              </Button>
              {signatures.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nessuna firma salvata.{" "}
                  <button onClick={() => navigate("/signatures")} className="text-primary underline">Crea una firma</button>
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {signatures.map((sig) => (
                    <button
                      key={sig.id}
                      onClick={() => setSelectedSigId(selectedSigId === sig.id ? null : sig.id)}
                      className={`border rounded-xl p-3 flex flex-col items-center gap-2 transition-colors ${selectedSigId === sig.id ? "border-primary bg-primary/10 ring-2 ring-primary/20" : "border-border bg-white hover:border-primary/50"}`}
                    >
                      <div className="w-full rounded-md border border-border bg-white p-2 shadow-sm">
                        <img
                          src={sig.image_data}
                          alt={sig.name}
                          className="h-10 w-full object-contain"
                          style={{ filter: "contrast(2.3) brightness(0.65) saturate(0)" }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground truncate w-full text-center">{sig.name}</span>
                    </button>
                  ))}
                </div>
              )}
              {selectedSig && (
                <label className="flex items-center gap-2 mt-3 text-sm text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={sigOnFooter} onChange={(e) => setSigOnFooter(e.target.checked)} className="rounded border-border" />
                  Mostra firma anche in fondo al documento
                </label>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-muted-foreground mb-2 block">File caricati</label>
              <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleAttach} />
              <Button variant="outline" size="sm" className="gap-1.5" onClick={() => fileInputRef.current?.click()}>
                <Paperclip className="w-4 h-4" /> Allega file
              </Button>
              {attachments.length > 0 && (
                <div className="mt-3 space-y-2">
                  {attachments.map((att, i) => (
                      <div key={`${att.name}-${i}`} className="flex items-center gap-3 bg-card border border-border rounded-lg px-3 py-2">
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-sm text-foreground truncate flex-1">{att.name}</span>
                        <span className="text-xs text-muted-foreground">{(att.file.size / 1024).toFixed(0)} KB</span>
                        {att.kind === "image" && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                              title="Ritaglia questa immagine"
                              onClick={() => setCropAttachmentIndex(i)}
                            >
                              <Crop className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-primary"
                              title="Estrai testo da questa immagine"
                              disabled={extracting}
                              onClick={async () => {
                                const text = await extractTextFromFile(att.file);
                                if (text) {
                                  setOcrText(text);
                                  setShowOcrText(true);
                                }
                              }}
                            >
                              {extracting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanText className="h-4 w-4" />}
                            </Button>
                          </>
                        )}
                        <button onClick={() => removeAttachment(i)} className="text-muted-foreground hover:text-destructive"><X className="w-4 h-4" /></button>
                      </div>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <Button onClick={handleSave} disabled={saving || !hasContent} className="gap-2 flex-1">
                <Save className="w-4 h-4" /> {saving ? "Salvataggio..." : "Salva"}
              </Button>
              <Button onClick={handleGeneratePreview} disabled={!hasContent} className="gap-2 flex-1" variant="outline">
                <Eye className="w-4 h-4" /> {generatingPreview ? "Generazione..." : "Anteprima PDF"}
              </Button>
              <Button onClick={handleDownloadPdf} disabled={downloading || !hasContent} className="gap-2 flex-1" variant="outline">
                <Download className="w-4 h-4" /> {downloading ? "Scaricamento..." : "Scarica PDF"}
              </Button>
              <Button variant="outline" onClick={handlePrint} disabled={printing || !hasContent} className="gap-2 flex-1">
                <Printer className="w-4 h-4" /> {printing ? "Preparazione..." : "Stampa"}
              </Button>
            </div>
          </div>

          {/* ─── Preview ─── */}
          <div className="space-y-3 lg:sticky lg:top-20">
            <div className="space-y-3">
              {/* Sezione Testo */}
              <PreviewSection title="📄 Testo">
                {selectedSig && textSigPosition ? (
                  <SignaturePlacementSurface
                    signatureDataUrl={selectedSig.image_data}
                    position={textSigPosition}
                    onUpdate={setTextSigPosition}
                    onRemove={toggleSigOnText}
                    className="bg-background"
                  >
                    {textPreviewContent}
                  </SignaturePlacementSurface>
                ) : (
                  <div className="relative rounded-lg border border-border bg-white">
                    {textPreviewContent}
                    {selectedSig && (
                      <div className="absolute bottom-3 right-3 z-10">
                        <Button size="sm" onClick={toggleSigOnText} className="gap-1.5 shadow-sm">
                          <Move className="w-4 h-4" /> Posiziona firma nel testo
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </PreviewSection>

              {attachments.length > 0 && (
                <PreviewSection title={`📎 (${attachments.length})`}>
                  <div className="space-y-4">
                    {attachments.map((att, i) => (
                      <div key={`prev-${att.name}-${i}`} className="space-y-2">
                        {att.kind === "image" && att.previewUrl ? (
                          cropAttachmentIndex === i ? (
                            <ImageCropFrame
                              previewUrl={att.previewUrl}
                              file={att.file}
                              imageAlt=""
                              onConfirm={(croppedFile) => {
                                updateAttachmentFile(i, croppedFile);
                                setCropAttachmentIndex(null);
                                toast.success("Immagine ritagliata.");
                              }}
                              onCancel={() => setCropAttachmentIndex(null)}
                            />
                          ) : selectedSig && sigPositions[i] ? (
                            <div className="space-y-2">
                              <div className="flex justify-end">
                                <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setCropAttachmentIndex(i)}>
                                  <Crop className="w-4 h-4" /> Ritaglia foto
                                </Button>
                              </div>
                              <SignaturePlacementSurface
                                signatureDataUrl={selectedSig.image_data}
                                position={sigPositions[i]}
                                onUpdate={(pos) => updateSigPosition(i, pos)}
                                onRemove={() => toggleSigOnImage(i)}
                              >
                                <img src={att.previewUrl} alt="" className="w-full block pointer-events-none select-none rounded-lg border-2 border-primary/40" draggable={false} />
                              </SignaturePlacementSurface>
                            </div>
                          ) : (
                            <div className="relative rounded-lg border border-border overflow-hidden bg-white">
                              <img src={att.previewUrl} alt="" className="w-full block rounded-lg border-2 border-primary/40" />
                              <button
                                type="button"
                                onClick={() => setCropAttachmentIndex(i)}
                                className="absolute top-2 left-2 z-10 bg-background/90 text-foreground text-xs px-3 py-1.5 rounded-lg shadow hover:bg-background transition-colors flex items-center gap-1.5"
                              >
                                <Crop className="w-3.5 h-3.5" />
                                Ritaglia
                              </button>
                              {selectedSig && (
                                <button
                                  type="button"
                                  onClick={() => toggleSigOnImage(i)}
                                  className="absolute bottom-2 right-2 z-10 bg-primary text-primary-foreground text-xs px-3 py-1.5 rounded-lg shadow-lg hover:bg-primary/90 transition-colors"
                                >
                                  Posiziona firma sulla foto
                                </button>
                              )}
                            </div>
                          )
                        ) : att.file.type === "application/pdf" ? (
                          <PdfPreview file={att.file} />
                        ) : (
                          <div className="rounded-lg border border-border bg-muted/20 px-4 py-3 flex items-center gap-3">
                            <FileText className="w-5 h-5 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">File non visualizzabile in anteprima</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </PreviewSection>
              )}

              {/* Sezione Firma - più visibile */}
              {selectedSig && sigOnFooter && (
                <PreviewSection title="✍️ Firma">
                  <div className="bg-background border-2 border-primary/30 rounded-lg px-8 py-6">
                    <p className="text-sm font-medium text-foreground mb-3">Firma in calce al documento</p>
                    <div className="border-t-2 border-foreground/20 pt-4 inline-block">
                      <img src={selectedSig.image_data} alt={`Firma ${selectedSig.name}`} className="max-h-[100px] object-contain bg-white p-2 rounded" style={{ filter: "contrast(2.3) brightness(0.65) saturate(0)" }} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">{selectedSig.name}</p>
                  </div>
                </PreviewSection>
              )}
            </div>

            {/* Anteprima PDF generata */}
            {pdfPreviewPages && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">📄 Anteprima PDF finale ({pdfPreviewPages.length} {pdfPreviewPages.length === 1 ? "pagina" : "pagine"})</p>
                  <Button size="sm" variant="ghost" onClick={() => { setPdfPreviewPages(null); pdfBytesCache.current = null; }} className="text-xs gap-1">
                    <RefreshCw className="w-3 h-3" /> Rigenera
                  </Button>
                </div>
                <div className="space-y-2 max-h-[500px] overflow-y-auto rounded-lg border border-border p-2 bg-muted/20">
                  {pdfPreviewPages.map((pg) => (
                    <div key={pg.pageNumber} className="rounded-lg overflow-hidden border border-border bg-white shadow-sm">
                      <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                        <FileText className="h-3 w-3" />
                        <span>Pagina {pg.pageNumber}</span>
                      </div>
                      <img src={pg.dataUrl} alt={`PDF pagina ${pg.pageNumber}`} className="w-full h-auto block" />
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button onClick={handleDownloadPdf} disabled={downloading} className="gap-2 flex-1">
                    <Download className="w-4 h-4" /> {downloading ? "Scaricamento..." : "Scarica PDF"}
                  </Button>
                  <Button variant="outline" onClick={handlePrint} disabled={printing} className="gap-2 flex-1">
                    <Printer className="w-4 h-4" /> {printing ? "Preparazione..." : "Stampa"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <SignatureCanvasModal
        open={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        onConfirm={handleNewSignature}
      />
      <Dialog
        open={showPreviewModal}
        onOpenChange={(open) => {
          setShowPreviewModal(open);
          if (!open && previewModalUrl) {
            setTimeout(() => {
              URL.revokeObjectURL(previewModalUrl);
              setPreviewModalUrl(null);
            }, 200);
          }
        }}
      >
        <DialogContent className="max-w-5xl h-[86dvh] p-0 flex flex-col">
          <DialogHeader className="px-4 py-3 border-b">
            <DialogTitle>Anteprima PDF finale</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 bg-white">
            {previewModalUrl && (
              <iframe
                key={previewIframeKey}
                src={`${previewModalUrl}#toolbar=0`}
                className="w-full h-full min-h-0 border-0"
                title="Anteprima PDF"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CreateTextPage;
