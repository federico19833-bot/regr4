import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Download, Printer, ScanText, Loader2, Eye, Check, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import FileUpload from "@/components/FileUpload";
import SignatureCanvas from "@/components/SignatureCanvas";
import DraggableSignature, { type DraggableSignatureHandle } from "@/components/DraggableSignature";
import { embedSignatureInPdf } from "@/lib/pdf-sign";
import { renderPdfPagesFromFile, type RenderedPdfPage } from "@/lib/pdf-preview";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { useOcrExtract } from "@/hooks/useOcrExtract";
import { useDocumentHistory } from "@/hooks/useDocumentHistory";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import OfficialModulesSection from "@/components/OfficialModulesSection";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface SignaturePosition {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  pageIndex?: number;
}

const SignDocumentPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<RenderedPdfPage[]>([]);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [sigPosition, setSigPosition] = useState<SignaturePosition | null>(null);
  const [sigConfirmed, setSigConfirmed] = useState(false);
  const [selectedPdfPageIndex, setSelectedPdfPageIndex] = useState(0);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [showExtractedText, setShowExtractedText] = useState(false);
  const [placedSignatures, setPlacedSignatures] = useState<SignaturePosition[]>([]);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const draggableSigRef = useRef<DraggableSignatureHandle>(null);
  const { extractTextFromFile, extracting } = useOcrExtract();
  const { saveToHistory } = useDocumentHistory();

  useEffect(() => {
    const state = location.state as { cameraFile?: File } | null;
    if (state?.cameraFile) {
      setFile(state.cameraFile);
    }
  }, [location.state]);

  useEffect(() => {
    const id = location.hash.replace(/^#/, "");
    if (id === "moduli-officiali") {
      requestAnimationFrame(() => {
        document.getElementById("moduli-officiali")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [location.pathname, location.hash]);

  useEffect(() => {
    let active = true;

    if (!file) {
      setPreviewUrl(null);
      setPdfPages([]);
      setIsLoadingPdf(false);
      setPlacedSignatures([]);
      return;
    }

    setSigPosition(null);
    setSigConfirmed(false);
    setSelectedPdfPageIndex(0);
    setPlacedSignatures([]);

    if (file.type === "application/pdf") {
      setPreviewUrl(null);
      setPdfPages([]);
      setIsLoadingPdf(true);

      renderPdfPagesFromFile(file, 1.3)
        .then((pages) => {
          if (active) setPdfPages(pages);
        })
        .catch(() => {
          if (active) toast.error("Impossibile mostrare il PDF");
        })
        .finally(() => {
          if (active) setIsLoadingPdf(false);
        });

      return () => { active = false; };
    }

    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setPdfPages([]);
    setIsLoadingPdf(false);

    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const handleConfirmPosition = (position: { xPercent: number; yPercent: number; widthPercent: number }) => {
    setSigPosition(
      file?.type === "application/pdf"
        ? { ...position, pageIndex: selectedPdfPageIndex }
        : position,
    );
    setSigConfirmed(true);
  };

  const handleResetPosition = () => {
    setSigConfirmed(false);
  };

  const handleAddSignaturePosition = () => {
    if (!sigPosition || !sigConfirmed) {
      toast.info("Conferma prima la posizione della firma.");
      return;
    }

    setPlacedSignatures((prev) => [...prev, sigPosition]);
    setSigPosition(null);
    setSigConfirmed(false);
    toast.success("Firma aggiunta al documento.");
  };

  const allSignaturePositions = [
    ...placedSignatures,
    ...(sigPosition && sigConfirmed ? [sigPosition] : []),
  ];
  const canGenerateSignedFile = Boolean(file && signatureDataUrl && allSignaturePositions.length > 0);

  const handleDownload = async () => {
    if (!file || !signatureDataUrl || allSignaturePositions.length === 0) return;
    setIsProcessing(true);
    try {
      const pdfBytes = await embedSignatureInPdf(file, signatureDataUrl, allSignaturePositions);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `firmato_${file.name.replace(/\.[^.]+$/, "")}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
      const fileName = file.name;
      if (user) {
        toast.success("Documento scaricato!", {
          description: "Vuoi salvarlo nel tuo storico personale?",
          duration: 8000,
          action: {
            label: "Salva nello storico",
            onClick: () => saveToHistory({ name: fileName, doc_type: "documento_firmato" }),
          },
          cancel: {
            label: "No grazie",
            onClick: () => {},
          },
        });
      } else {
        toast.success("Documento scaricato!");
        setShowRegisterPrompt(true);
      }
    } catch (error) {
      console.error("Error signing PDF:", error);
      toast.error("Errore nella firma del PDF");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePreview = async () => {
    if (!file || !signatureDataUrl || allSignaturePositions.length === 0) return;
    setIsProcessing(true);
    try {
      const pdfBytes = await embedSignatureInPdf(file, signatureDataUrl, allSignaturePositions);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      
      setPreviewModalUrl(url);
      setShowPreviewModal(true);
    } catch (error) {
      console.error("Error previewing PDF:", error);
      toast.error("Errore nell'anteprima del PDF");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePrint = async () => {
    if (!file || !signatureDataUrl || allSignaturePositions.length === 0) return;
    setIsProcessing(true);
    try {
      const pdfBytes = await embedSignatureInPdf(file, signatureDataUrl, allSignaturePositions);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const printWindow = window.open(url, "_blank");
      if (!printWindow) {
        toast.error("Impossibile aprire la stampa. Controlla il blocco popup.");
        URL.revokeObjectURL(url);
        return;
      }

      setTimeout(() => {
        try {
          printWindow.focus();
          printWindow.print();
        } catch {
          // fallback: alcuni browser stampano solo manualmente dal visualizzatore PDF
        }
      }, 800);

      // lascia il tempo al visualizzatore PDF di caricare
      setTimeout(() => URL.revokeObjectURL(url), 300000);
    } catch (error) {
      console.error("Error printing signed PDF:", error);
      toast.error("Errore nella stampa");
    } finally {
      setIsProcessing(false);
    }
  };

  const showPreviewWithSignature = Boolean(
    file && signatureDataUrl &&
    ((file.type === "application/pdf" && pdfPages.length > 0) || (file.type !== "application/pdf" && previewUrl)),
  );

  const activeInitialPosition =
    file?.type === "application/pdf"
      ? sigPosition?.pageIndex === selectedPdfPageIndex
        ? { xPercent: sigPosition.xPercent, yPercent: sigPosition.yPercent, widthPercent: sigPosition.widthPercent }
        : undefined
      : sigPosition
        ? { xPercent: sigPosition.xPercent, yPercent: sigPosition.yPercent, widthPercent: sigPosition.widthPercent }
        : undefined;

  const activeConfirmed =
    file?.type === "application/pdf"
      ? Boolean(sigConfirmed && sigPosition?.pageIndex === selectedPdfPageIndex)
      : sigConfirmed;

  return (
    <div className="min-h-screen pb-24 pt-nav">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-10">
        <div className="flex-1 space-y-6 sm:space-y-8">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="-ml-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl sm:text-2xl font-bold leading-tight text-foreground break-words">
              Firma documento
            </h1>
          </div>

          <div className="space-y-5 sm:space-y-6">
            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-2 sm:mb-3">1. Carica il documento</h2>
              <FileUpload
                onFileSelected={setFile}
                currentFile={file}
                onClear={() => {
                  setFile(null);
                  setSigPosition(null);
                  setSigConfirmed(false);
                  setPdfPages([]);
                  setPreviewUrl(null);
                  setExtractedText(null);
                  setShowExtractedText(false);
                }}
              />
              {file && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2 items-start">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs sm:text-sm w-full sm:w-auto"
                      disabled={extracting}
                      onClick={async () => {
                        if (file.type === "application/pdf" && pdfPages.length > 0) {
                          const resp = await fetch(pdfPages[0].dataUrl);
                          const blob = await resp.blob();
                          const imgFile = new File([blob], "page.png", { type: "image/png" });
                          const text = await extractTextFromFile(imgFile);
                          if (text) {
                            setExtractedText(text);
                            setShowExtractedText(true);
                          }
                        } else if (file.type.startsWith("image/")) {
                          const text = await extractTextFromFile(file);
                          if (text) {
                            setExtractedText(text);
                            setShowExtractedText(true);
                          }
                        } else {
                          toast.info("Formato non supportato per OCR. Usa un'immagine o un PDF.");
                        }
                      }}
                    >
                      {extracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
                      {extracting ? "Estrazione in corso..." : "Estrai testo (OCR)"}
                    </Button>
                  </div>
                  {showExtractedText && extractedText !== null && (
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-muted-foreground">Testo estratto (modificabile):</label>
                      <Textarea
                        value={extractedText}
                        onChange={(e) => setExtractedText(e.target.value)}
                        className="min-h-[120px] sm:min-h-[150px] text-sm"
                        placeholder="Nessun testo estratto..."
                      />
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full sm:w-auto"
                          onClick={() => {
                            navigator.clipboard.writeText(extractedText);
                            toast.success("Testo copiato!");
                          }}
                        >
                          Copia testo
                        </Button>
                        <Button size="sm" variant="ghost" className="w-full sm:w-auto" onClick={() => setShowExtractedText(false)}>
                          Nascondi
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-sm font-medium text-muted-foreground mb-2 sm:mb-3">2. Disegna la tua firma</h2>
              <SignatureCanvas
                onSignatureChange={(url) => {
                  setSignatureDataUrl(url);
                  setSigPosition(null);
                  setSigConfirmed(false);
                }}
              />
              {file && signatureDataUrl && !showPreviewWithSignature && (
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4">
                  <Button
                    variant="outline"
                    size="lg"
                    className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                    disabled={!sigConfirmed || isProcessing}
                    onClick={handlePreview}
                  >
                    <Eye className="w-4 h-4" />
                    Anteprima
                  </Button>
                  <Button
                    size="lg"
                    className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                    disabled={!sigConfirmed || isProcessing}
                    onClick={handleDownload}
                  >
                    <Download className="w-4 h-4" />
                    {isProcessing ? "Elaborazione..." : "Scarica PDF firmato"}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                    onClick={handlePrint}
                    disabled={file.type === "application/pdf" && pdfPages.length === 0}
                  >
                    <Printer className="w-4 h-4" /> Stampa
                  </Button>
                </div>
              )}
            </div>

            {showPreviewWithSignature && file && signatureDataUrl && (
              <div>
                <h2 className="text-sm font-medium text-muted-foreground mb-2 sm:mb-3">3. Posiziona la firma sul documento</h2>
                <p className="text-xs text-muted-foreground mb-2">
                  {file.type === "application/pdf"
                    ? "Tocca la pagina del PDF dove vuoi mettere la firma, poi trascinala e conferma."
                    : "Trascina la firma dove vuoi posizionarla, ridimensionala, poi conferma."}
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleAddSignaturePosition}
                    disabled={!sigConfirmed || !sigPosition}
                  >
                    Aggiungi firma al foglio
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Firme aggiunte: <span className="font-medium text-foreground">{placedSignatures.length}</span>
                  </span>
                  {placedSignatures.length > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPlacedSignatures((prev) => prev.slice(0, -1))}
                    >
                      Rimuovi ultima
                    </Button>
                  )}
                </div>

                <div className="border border-border rounded-xl overflow-hidden bg-muted/30">
                  {file.type === "application/pdf" ? (
                    <div className="p-2 sm:p-4 space-y-3 sm:space-y-4">
                      {isLoadingPdf ? (
                        <div className="rounded-xl border border-border bg-background px-4 py-10 text-center text-sm text-muted-foreground">
                          Caricamento PDF...
                        </div>
                      ) : (
                        pdfPages.map((page, index) => {
                          const isSelected = index === selectedPdfPageIndex;
                          return (
                            <div
                              key={`pdf-page-${page.pageNumber}`}
                              className={`rounded-xl overflow-hidden border ${
                                isSelected ? "border-primary ring-2 ring-primary/20" : "border-border"
                              }`}
                            >
                              <button
                                onClick={() => setSelectedPdfPageIndex(index)}
                                className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-background text-sm text-foreground active:bg-muted/40 transition-colors"
                              >
                                <span className="font-medium">Pagina {page.pageNumber}</span>
                                <span className="text-xs text-muted-foreground text-right shrink-0">
                                  {isSelected ? "Pagina attiva" : "Tocca per firmare qui"}
                                </span>
                              </button>

                              <div ref={isSelected ? previewContainerRef : undefined} className="relative bg-background">
                                <img
                                  src={page.dataUrl}
                                  alt={`Anteprima PDF pagina ${page.pageNumber}`}
                                  className="block w-full h-auto pointer-events-none select-none"
                                />
                                {isSelected && (
                                  <DraggableSignature
                                    ref={draggableSigRef}
                                    signatureDataUrl={signatureDataUrl}
                                    containerRef={previewContainerRef}
                                    onConfirm={handleConfirmPosition}
                                    onReset={handleResetPosition}
                                    confirmed={activeConfirmed}
                                    initialPosition={activeInitialPosition}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center p-2 sm:p-4 min-h-[300px] sm:min-h-[400px]">
                      <div
                        ref={previewContainerRef}
                        className="relative inline-block max-w-full"
                        style={{ touchAction: "none" }}
                      >
                        <img
                          src={previewUrl!}
                          alt="Anteprima"
                          className="block max-w-full max-h-[400px] sm:max-h-[500px] object-contain rounded pointer-events-none"
                        />
                        <DraggableSignature
                          ref={draggableSigRef}
                          signatureDataUrl={signatureDataUrl}
                          containerRef={previewContainerRef}
                          onConfirm={handleConfirmPosition}
                          onReset={handleResetPosition}
                          confirmed={activeConfirmed}
                          initialPosition={activeInitialPosition}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Confirm/reset position buttons — outside the document sheet */}
            {showPreviewWithSignature && (
              <div className="flex gap-2">
                {!activeConfirmed ? (
                  <Button
                    className="flex-1 gap-2"
                    onClick={() => draggableSigRef.current?.confirm()}
                  >
                    <Check className="w-4 h-4" /> Conferma posizione
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="flex-1 gap-2"
                    onClick={() => draggableSigRef.current?.reset()}
                  >
                    <RotateCcw className="w-4 h-4" /> Sposta di nuovo
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              <Button
                variant="outline"
                size="lg"
                className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                disabled={!canGenerateSignedFile || isProcessing}
                onClick={handlePreview}
              >
                <Eye className="w-4 h-4" />
                Anteprima
              </Button>
              <Button
                size="lg"
                className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                disabled={!canGenerateSignedFile || isProcessing}
                onClick={handleDownload}
              >
                <Download className="w-4 h-4" />
                {isProcessing ? "Elaborazione..." : "Scarica PDF"}
              </Button>
              {file && (
                <Button
                  size="lg"
                  variant="outline"
                  className="flex-1 gap-2 text-sm sm:text-base w-full sm:w-auto"
                  onClick={handlePrint}
                  disabled={!canGenerateSignedFile || (file.type === "application/pdf" && pdfPages.length === 0)}
                >
                  <Printer className="w-4 h-4" /> Stampa
                </Button>
              )}
            </div>
          </div>

          <OfficialModulesSection />
        </div>
      </div>

      <Dialog open={showPreviewModal} onOpenChange={(open) => {
        setShowPreviewModal(open);
        if (!open && previewModalUrl) {
          setTimeout(() => {
            URL.revokeObjectURL(previewModalUrl);
            setPreviewModalUrl(null);
          }, 300);
        }
      }}>
        <DialogContent className="max-w-4xl h-[85dvh] flex flex-col p-0">
          <DialogHeader className="px-4 py-3 border-b">
            <DialogTitle>Anteprima Documento</DialogTitle>
            <DialogDescription>
              Controlla il documento prima di scaricarlo o stamparlo.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 bg-muted/30 overflow-hidden relative">
            {previewModalUrl && (
              <iframe
                src={`${previewModalUrl}#toolbar=0`}
                className="w-full h-full border-none absolute inset-0"
                title="Anteprima PDF"
              />
            )}
          </div>
          <div className="p-3 border-t bg-background flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowPreviewModal(false)}>Chiudi</Button>
            <Button onClick={() => {
              setShowPreviewModal(false);
              handleDownload();
            }} className="gap-2">
              <Download className="w-4 h-4" /> Scarica
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showRegisterPrompt} onOpenChange={setShowRegisterPrompt}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("sign.registerPromptTitle")}</DialogTitle>
            <DialogDescription className="text-left pt-1">
              {t("sign.registerPromptDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-2">
            <Button variant="outline" onClick={() => setShowRegisterPrompt(false)}>
              {t("sign.registerPromptLater")}
            </Button>
            <Button
              onClick={() => {
                setShowRegisterPrompt(false);
                navigate("/login", {
                  state: {
                    from: `${location.pathname}${location.search}`,
                    forwardState: location.state,
                  },
                });
              }}
            >
              {t("sign.registerPromptCta")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SignDocumentPage;
