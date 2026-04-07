import { useState, useEffect, useRef } from "react";
import { ArrowLeft, FileText, Loader2, Download, Printer, Sparkles, Paperclip, X, Eye, ScanText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import DelegaAssistant, { DelegaAssistantHandle } from "@/components/DelegaAssistant";
import DelegaPreview, { PlacedSignature } from "@/components/DelegaPreview";
import { useOcrExtract } from "@/hooks/useOcrExtract";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface DelegaTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;
  fields: { key: string; label: string; placeholder: string }[];
}

const templates: DelegaTemplate[] = [
  {
    id: "ritiro-documenti",
    title: "Ritiro documenti",
    description: "Delega per il ritiro di documenti presso uffici pubblici o privati",
    icon: "📄",
    fields: [
      { key: "delegante_nome", label: "Nome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegato_nome", label: "Nome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "ente", label: "Ente/Ufficio", placeholder: "Comune di Roma" },
      { key: "documenti", label: "Documenti da ritirare", placeholder: "Certificato di residenza" },
      { key: "luogo", label: "Luogo", placeholder: "Roma" },
    ],
  },
  {
    id: "operazioni-bancarie",
    title: "Operazioni bancarie",
    description: "Delega per operazioni presso istituti bancari",
    icon: "🏦",
    fields: [
      { key: "delegante_nome", label: "Nome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegato_nome", label: "Nome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "banca", label: "Istituto bancario", placeholder: "Banca Intesa" },
      { key: "operazioni", label: "Operazioni da compiere", placeholder: "Prelievo, versamento" },
      { key: "luogo", label: "Luogo", placeholder: "Milano" },
    ],
  },
  {
    id: "ritiro-raccomandata",
    title: "Ritiro raccomandata",
    description: "Delega per il ritiro di raccomandate presso l'ufficio postale",
    icon: "📬",
    fields: [
      { key: "delegante_nome", label: "Nome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegato_nome", label: "Nome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "ufficio_postale", label: "Ufficio postale", placeholder: "Ufficio Postale di Via Roma 1" },
      { key: "luogo", label: "Luogo", placeholder: "Napoli" },
    ],
  },
  {
    id: "assemblea-condominiale",
    title: "Assemblea condominiale",
    description: "Delega per partecipare all'assemblea di condominio",
    icon: "🏢",
    fields: [
      { key: "delegante_nome", label: "Nome delegante", placeholder: "Mario Rossi" },
      { key: "delegato_nome", label: "Nome delegato", placeholder: "Luigi Bianchi" },
      { key: "condominio", label: "Condominio", placeholder: "Condominio Via Garibaldi 10" },
      { key: "data_assemblea", label: "Data assemblea", placeholder: "15 aprile 2026" },
      { key: "luogo", label: "Luogo", placeholder: "Torino" },
    ],
  },
  {
    id: "disdetta-abbonamento",
    title: "Disdetta Abbonamento (es. Sky, TIM, ecc.)",
    description: "Modulo per la disdetta di servizi o abbonamenti",
    icon: "📺",
    fields: [
      { key: "mittente_nome", label: "Nome e Cognome (Intestatario)", placeholder: "Mario Rossi" },
      { key: "mittente_cf", label: "Codice Fiscale", placeholder: "RSSMRA80A01H501Z" },
      { key: "indirizzo", label: "Indirizzo completo", placeholder: "Via Roma 1, 00100 Roma" },
      { key: "servizio", label: "Servizio da disdire (es. Sky, TIM, Enel)", placeholder: "Sky Italia" },
      { key: "codice_cliente", label: "Codice Cliente / Contratto", placeholder: "123456789" },
      { key: "data_decorrenza", label: "A decorrere dal", placeholder: "Scadenza naturale o immediata" },
      { key: "luogo", label: "Luogo e Data", placeholder: "Roma, 15 Aprile 2026" },
    ],
  },
  {
    id: "curriculum-vitae",
    title: "Curriculum Vitae (Lettera Presentazione)",
    description: "Genera una lettera di presentazione professionale per accompagnare il tuo CV",
    icon: "👔",
    fields: [
      { key: "mittente_nome", label: "Tuo Nome e Cognome", placeholder: "Mario Rossi" },
      { key: "contatti", label: "Tuo Telefono e Email", placeholder: "3331234567 - mario@email.it" },
      { key: "azienda", label: "Azienda destinataria", placeholder: "Tech Corp SpA" },
      { key: "posizione", label: "Posizione desiderata", placeholder: "Sviluppatore Frontend" },
      { key: "competenze_chiave", label: "Le tue competenze principali", placeholder: "React, TypeScript, 5 anni esperienza" },
      { key: "tono", label: "Tono della lettera", placeholder: "Professionale e motivato" },
    ],
  },
  {
    id: "delega-generica",
    title: "Delega generica",
    description: "Delega personalizzata per qualsiasi necessità",
    icon: "📝",
    fields: [
      { key: "delegante_nome", label: "Nome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegato_nome", label: "Nome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "oggetto", label: "Oggetto della delega", placeholder: "Descrivi lo scopo della delega" },
      { key: "luogo", label: "Luogo", placeholder: "Roma" },
    ],
  },
];

interface SavedSignature {
  id: string;
  name: string;
  image_data: string;
}

const AttachmentImage = ({ file }: { file: File }) => {
  const [url, setUrl] = useState<string>("");
  
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return <img src={url} alt={file.name} className="w-full h-32 object-cover" />;
};

const DelegaIAPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [selectedTemplate, setSelectedTemplate] = useState<DelegaTemplate | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [generatedText, setGeneratedText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [signatures, setSignatures] = useState<SavedSignature[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [confirmedSignatures, setConfirmedSignatures] = useState<PlacedSignature[]>([]);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewModalUrl, setPreviewModalUrl] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [showOcrText, setShowOcrText] = useState(false);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const assistantRef = useRef<DelegaAssistantHandle>(null);
  const { extractTextFromFile, extracting } = useOcrExtract();

  const handleSignaturesConfirmed = (sigs: PlacedSignature[]) => {
    setConfirmedSignatures(sigs);
    // Trigger assistant when a new signature is confirmed
    if (sigs.length > confirmedSignatures.length) {
      assistantRef.current?.sendMessage(
        `Ho appena confermato la posizione di una firma sul documento "${selectedTemplate?.title || ""}". Spiegami cosa significa confermare la firma, è legalmente valida? Cosa devo sapere?`
      );
    }
  };

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    supabase
      .from("signatures")
      .select("id, name, image_data")
      .then(({ data }) => {
        if (data) setSignatures(data);
      });
  }, [user]);

  const handleSelectTemplate = (t: DelegaTemplate) => {
    setSelectedTemplate(t);
    setFieldValues({});
    setGeneratedText("");
  };

  const handleGenerate = async () => {
    if (!selectedTemplate) return;
    setGenerating(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-delega", {
        body: { templateType: selectedTemplate.title, fields: fieldValues },
      });
      if (error) throw error;
      if (data?.error) {
        toast.error(data.error);
      } else {
        setGeneratedText(data.text);
        toast.success("Delega generata!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Errore nella generazione");
    }
    setGenerating(false);
  };

  const generatePdfBytes = async (): Promise<Uint8Array | null> => {
    if (!generatedText) return null;
    try {
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const pageWidth = 595;
      const pageHeight = 842;
      const margin = 50;
      const fontSize = 11;
      const lineHeight = 16;
      const maxWidth = pageWidth - margin * 2;

      let page = pdfDoc.addPage([pageWidth, pageHeight]);
      let y = pageHeight - margin;

      // Title
      const title = `DELEGA - ${selectedTemplate?.title?.toUpperCase() || ""}`;
      page.drawText(title, { x: margin, y, font: boldFont, size: 16, color: rgb(0.1, 0.1, 0.18) });
      y -= 30;

      // Content with line breaks
      const lines = generatedText.split("\n");
      for (const rawLine of lines) {
        if (rawLine.trim() === "") {
          y -= lineHeight;
          if (y < margin + 100) {
            page = pdfDoc.addPage([pageWidth, pageHeight]);
            y = pageHeight - margin;
          }
          continue;
        }
        // Word wrap
        const words = rawLine.split(/\s+/);
        let line = "";
        for (const word of words) {
          const testLine = line ? `${line} ${word}` : word;
          const width = font.widthOfTextAtSize(testLine, fontSize);
          if (width > maxWidth && line) {
            page.drawText(line, { x: margin, y, font, size: fontSize, color: rgb(0.1, 0.1, 0.18) });
            y -= lineHeight;
            if (y < margin + 100) {
              page = pdfDoc.addPage([pageWidth, pageHeight]);
              y = pageHeight - margin;
            }
            line = word;
          } else {
            line = testLine;
          }
        }
        if (line) {
          page.drawText(line, { x: margin, y, font, size: fontSize, color: rgb(0.1, 0.1, 0.18) });
          y -= lineHeight;
        }
      }
      // Embed confirmed signatures
      for (const sig of confirmedSignatures) {
        const sigImgBytes = await fetch(sig.imageData).then((r) => r.arrayBuffer());
        const sigImage = await pdfDoc.embedPng(sigImgBytes);
        const sigWidth = sig.width;
        const sigHeight = (sigImage.height / sigImage.width) * sigWidth;
        // Find the right page (signatures are on page 0 in the A4 preview)
        const targetPage = pdfDoc.getPages()[0];
        const { height: pgH } = targetPage.getSize();
        targetPage.drawImage(sigImage, {
          x: sig.x,
          y: pgH - sig.y - sigHeight,
          width: sigWidth,
          height: sigHeight,
        });
      }

      // Embed attachments on separate pages
      for (const file of attachments) {
        try {
          const fileBytes = await file.arrayBuffer();
          let embeddedImg;
          if (file.type === "image/png") {
            embeddedImg = await pdfDoc.embedPng(fileBytes);
          } else if (file.type === "image/jpeg" || file.type === "image/jpg") {
            embeddedImg = await pdfDoc.embedJpg(fileBytes);
          } else {
            continue; // Skip unsupported formats
          }
          const imgAspect = embeddedImg.width / embeddedImg.height;
          const attachPage = pdfDoc.addPage([pageWidth, pageHeight]);
          // Title on attachment page
          attachPage.drawText("ALLEGATO", { x: margin, y: pageHeight - margin, font: boldFont, size: 14, color: rgb(0.1, 0.1, 0.18) });
          attachPage.drawText(file.name, { x: margin, y: pageHeight - margin - 18, font, size: 10, color: rgb(0.4, 0.4, 0.4) });
          // Fit image within page margins
          const availW = pageWidth - margin * 2;
          const availH = pageHeight - margin * 2 - 50; // space for title
          let imgW = availW;
          let imgH = imgW / imgAspect;
          if (imgH > availH) {
            imgH = availH;
            imgW = imgH * imgAspect;
          }
          const imgX = margin + (availW - imgW) / 2;
          const imgY = pageHeight - margin - 50 - imgH;
          attachPage.drawImage(embeddedImg, { x: imgX, y: imgY, width: imgW, height: imgH });
        } catch (attachErr) {
          console.error("Errore allegato:", attachErr);
        }
      }

      return await pdfDoc.save();
    } catch (err) {
      console.error(err);
      toast.error("Errore nella generazione PDF");
      return null;
    }
  };

  const handlePrint = async () => {
    if (!generatedText) return;
    const pdfBytes = await generatePdfBytes();
    if (!pdfBytes) return;
    
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    
    const printWindow = window.open(url, "_blank");
    if (!printWindow) {
      toast.error("Impossibile aprire la finestra di stampa. Controlla il blocco popup.");
      URL.revokeObjectURL(url);
      return;
    }
    
    // We let the browser's native PDF viewer handle the printing
    // The URL object will be revoked after a delay to ensure the browser has time to load it
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handleAttachFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setAttachments((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePreviewPdf = async () => {
    setDownloading(true);
    const pdfBytes = await generatePdfBytes();
    if (pdfBytes) {
      // Convertiamo l'ArrayBuffer in base64
      let binary = '';
      const bytes = new Uint8Array(pdfBytes);
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Pdf = window.btoa(binary);
      const dataUrl = `data:application/pdf;base64,${base64Pdf}`;

      setPreviewModalUrl(dataUrl);
      setShowPreviewModal(true);
    }
    setDownloading(false);
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    const pdfBytes = await generatePdfBytes();
    if (pdfBytes) {
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `delega_${selectedTemplate?.id || "ia"}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setDownloading(false);
  };

  if (!user) return null;

  // Template selection view
  if (!selectedTemplate) {
    return (
      <div className="min-h-screen bg-background pb-24 pt-20 sm:pt-24">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:py-10 flex flex-col lg:flex-row gap-6">
          {/* Main content */}
          <div className="flex-1 space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="-ml-2">
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <h1 className="text-2xl font-bold text-foreground">Delega IA</h1>
            </div>

            <p className="text-muted-foreground">
              Scegli un modello di delega. L'intelligenza artificiale genererà il testo completo per te.
            </p>

            <div className="grid gap-3">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleSelectTemplate(t)}
                  className="flex items-start gap-4 bg-card border border-border rounded-xl p-4 text-left hover:border-primary/50 transition-colors"
                >
                  <span className="text-2xl mt-0.5">{t.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground">{t.title}</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{t.description}</p>
                  </div>
                  <FileText className="w-5 h-5 text-muted-foreground shrink-0 mt-1" />
                </button>
              ))}
            </div>
          </div>

          {/* Assistant sidebar */}
          <div className="hidden lg:block w-[380px] shrink-0">
            <div className="sticky top-24 h-[calc(100vh-10rem)]">
              <DelegaAssistant />
            </div>
          </div>
        </div>

        {/* Mobile: assistant below content */}
        <div className="lg:hidden max-w-2xl mx-auto px-4 mt-6 h-[400px]">
          <DelegaAssistant />
        </div>
      </div>
    );
  }

  // Form + generation view
  return (
    <div className="min-h-screen bg-background pb-24 pt-20 sm:pt-24">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:py-10 flex flex-col lg:flex-row gap-6">
        {/* Main content */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <Button variant="ghost" size="icon" onClick={() => setSelectedTemplate(null)} className="-ml-2">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">{selectedTemplate.icon} {selectedTemplate.title}</h1>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{selectedTemplate.description}</p>
            </div>
          </div>

          {/* OCR Section */}
          <div className="bg-muted/30 border border-border rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <ScanText className="w-4 h-4 text-primary" />
                Strumento OCR (Estrai testo)
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Usa questo strumento per estrarre testo da una foto o un documento e aiutarti a compilare i campi.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                disabled={extracting}
                onClick={() => {
                  const input = document.createElement("input");
                  input.type = "file";
                  input.accept = "image/*,application/pdf";
                  input.onchange = async (e: any) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const text = await extractTextFromFile(file);
                      if (text) {
                        setOcrText(text);
                        setShowOcrText(true);
                      }
                    }
                  };
                  input.click();
                }}
              >
                {extracting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanText className="w-4 h-4" />}
                {extracting ? "Estrazione..." : "Estrai da file/foto"}
              </Button>
              {attachments.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={extracting}
                  onClick={async () => {
                    // Try to extract from the first image attachment
                    const imageAtt = attachments.find(a => a.type.startsWith("image/"));
                    if (imageAtt) {
                      const text = await extractTextFromFile(imageAtt);
                      if (text) {
                        setOcrText(text);
                        setShowOcrText(true);
                      }
                    } else {
                      toast.info("Nessun allegato immagine trovato.");
                    }
                  }}
                >
                  <Paperclip className="w-4 h-4" /> Estrai da allegato
                </Button>
              )}
            </div>

            {showOcrText && ocrText && (
              <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-muted-foreground">Testo estratto:</label>
                  <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setShowOcrText(false)}>
                    Nascondi
                  </Button>
                </div>
                <Textarea
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="min-h-[120px] text-sm bg-background"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1 text-xs"
                    onClick={() => {
                      navigator.clipboard.writeText(ocrText);
                      toast.success("Copiato!");
                    }}
                  >
                    Copia tutto
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => {
                      assistantRef.current?.sendMessage(
                        `Ho estratto questo testo con OCR:\n\n${ocrText}\n\nPuoi aiutarmi a compilare i dati della delega "${selectedTemplate.title}" basandoti su queste informazioni?`
                      );
                      toast.success("Inviato all'assistente!");
                    }}
                  >
                    Usa per compilare
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Fields */}
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-muted-foreground">Compila i dati</h2>
            {selectedTemplate.fields.map((f) => (
              <div key={f.key}>
                <label className="text-sm font-medium text-foreground mb-1 block">{f.label}</label>
                <Input
                  placeholder={f.placeholder}
                  value={fieldValues[f.key] || ""}
                  onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                />
              </div>
            ))}
          </div>

          <Button onClick={handleGenerate} disabled={generating} className="w-full gap-2">
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Generazione in corso...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> Genera delega con IA
              </>
            )}
          </Button>

          {/* Generated text */}
          {generatedText && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-medium text-muted-foreground">Testo generato (modificabile)</label>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-xs gap-1.5 text-primary hover:text-primary/80"
                    onClick={() => {
                      assistantRef.current?.sendMessage(
                        `Ho questo testo:\n\n${generatedText}\n\nPuoi migliorarlo, renderlo più professionale o correggere eventuali errori?`
                      );
                      toast.success("Richiesta inviata all'assistente!");
                    }}
                  >
                    <Sparkles className="w-3 h-3" /> Chiedi all'IA di migliorarlo
                  </Button>
                </div>
                <Textarea
                  value={generatedText}
                  onChange={(e) => setGeneratedText(e.target.value)}
                  className="min-h-[300px] font-mono text-sm"
                />
              </div>
            </div>
          )}

          {/* Preview - always visible */}
          <DelegaPreview
            title={selectedTemplate?.title || ""}
            text={generatedText}
            availableSignatures={signatures}
            attachments={attachments}
            onSignaturesConfirmed={handleSignaturesConfirmed}
          />

          {/* Attachments - always visible */}
          <div className="space-y-3 pb-32">
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Allegati</label>
            <input
              ref={attachInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleAttachFiles}
            />
            <Button
              variant="outline"
              onClick={() => attachInputRef.current?.click()}
              className="gap-2 w-full"
            >
              <Paperclip className="w-4 h-4" /> Allega file
            </Button>
            {attachments.length > 0 && (
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {attachments.map((file, i) => (
                  <div key={i} className="relative group border border-border rounded-xl overflow-hidden bg-muted">
                    <AttachmentImage file={file} />
                    <button
                      onClick={() => removeAttachment(i)}
                      className="absolute top-1.5 right-1.5 bg-background/80 backdrop-blur-sm rounded-full p-1 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Assistant sidebar - always visible on desktop */}
        <div className="hidden lg:block w-[380px] shrink-0">
          <div className="sticky top-24 h-[calc(100vh-10rem)]">
            <DelegaAssistant
              ref={assistantRef}
              templateTitle={selectedTemplate.title}
              fieldLabels={selectedTemplate.fields.map((f) => f.label)}
            />
          </div>
        </div>
      </div>

      {/* Sticky Action Footer (Solo quando il testo è generato) */}
      {generatedText && (
        <div className="fixed bottom-16 sm:bottom-0 left-0 right-0 z-40 bg-background/80 backdrop-blur-md border-t border-border p-4 shadow-lg animate-in slide-in-from-bottom duration-300">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row gap-2 sm:gap-3">
            <Button variant="outline" onClick={handlePreviewPdf} disabled={downloading} className="gap-2 flex-1 h-12 shadow-sm">
              <Eye className="w-4 h-4" /> Anteprima
            </Button>
            <Button variant="outline" onClick={handleDownloadPdf} disabled={downloading} className="gap-2 flex-1 h-12 shadow-sm">
              <Download className="w-4 h-4" /> {downloading ? "Generazione..." : "Scarica PDF"}
            </Button>
            <Button onClick={handlePrint} className="gap-2 flex-1 h-12 shadow-lg">
              <Printer className="w-4 h-4" /> Stampa Documento
            </Button>
          </div>
        </div>
      )}

      {/* Mobile: assistant below content */}
      <div className="lg:hidden max-w-2xl mx-auto px-4 mt-6 mb-32 h-[400px]">
        <DelegaAssistant
          ref={assistantRef}
          templateTitle={selectedTemplate.title}
          fieldLabels={selectedTemplate.fields.map((f) => f.label)}
        />
      </div>

      <Dialog open={showPreviewModal} onOpenChange={(open) => {
        setShowPreviewModal(open);
        if (!open) {
          setTimeout(() => setPreviewModalUrl(null), 300);
        }
      }}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-0">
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
              handleDownloadPdf();
            }} className="gap-2">
              <Download className="w-4 h-4" /> Scarica
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DelegaIAPage;
