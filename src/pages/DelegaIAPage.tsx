import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, FileText, Loader2, Download, Printer, Sparkles, Paperclip, X, Eye, ScanText, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import DelegaAssistant, { DelegaAssistantHandle } from "@/components/DelegaAssistant";
import CodiceFiscaleInput from "@/components/CodiceFiscaleInput";
import DelegaPreview, { PlacedSignature } from "@/components/DelegaPreview";
import type { DelegaPreviewHandle } from "@/components/DelegaPreview";
import SignatureCanvasModal from "@/components/SignatureCanvasModal";
import { useOcrExtract } from "@/hooks/useOcrExtract";
import { useDocumentHistory } from "@/hooks/useDocumentHistory";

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
      { key: "delegante_nome", label: "Nome e cognome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegante_data_nascita", label: "Data di nascita delegante", placeholder: "01/01/1980" },
      { key: "delegante_luogo_nascita", label: "Luogo di nascita delegante", placeholder: "Roma (RM)" },
      { key: "delegante_residenza", label: "Residenza delegante", placeholder: "Via Roma 1, 00100 Roma" },
      { key: "delegato_nome", label: "Nome e cognome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "delegato_data_nascita", label: "Data di nascita delegato", placeholder: "15/03/1985" },
      { key: "delegato_luogo_nascita", label: "Luogo di nascita delegato", placeholder: "Milano (MI)" },
      { key: "ente", label: "Ente / Ufficio", placeholder: "Comune di Roma – Ufficio Anagrafe" },
      { key: "documenti", label: "Documenti da ritirare", placeholder: "Certificato di residenza storico" },
      { key: "luogo_data", label: "Luogo e data di sottoscrizione", placeholder: "Roma, 09 aprile 2026" },
    ],
  },
  {
    id: "operazioni-bancarie",
    title: "Operazioni bancarie",
    description: "Delega per operazioni presso istituti bancari",
    icon: "🏦",
    fields: [
      { key: "delegante_nome", label: "Nome e cognome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegante_data_nascita", label: "Data di nascita delegante", placeholder: "01/01/1980" },
      { key: "delegante_luogo_nascita", label: "Luogo di nascita delegante", placeholder: "Roma (RM)" },
      { key: "delegante_residenza", label: "Residenza delegante", placeholder: "Via Roma 1, 00100 Roma" },
      { key: "delegato_nome", label: "Nome e cognome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "delegato_data_nascita", label: "Data di nascita delegato", placeholder: "15/03/1985" },
      { key: "delegato_luogo_nascita", label: "Luogo di nascita delegato", placeholder: "Milano (MI)" },
      { key: "banca", label: "Istituto bancario", placeholder: "Intesa Sanpaolo – Agenzia di Via Verdi 5, Roma" },
      { key: "operazioni", label: "Operazioni autorizzate", placeholder: "Prelievo di contante, versamento assegni, richiesta estratto conto" },
      { key: "iban", label: "IBAN conto corrente (opzionale)", placeholder: "IT60 X054 2811 1010 0000 0123 456" },
      { key: "luogo_data", label: "Luogo e data di sottoscrizione", placeholder: "Roma, 09 aprile 2026" },
    ],
  },
  {
    id: "ritiro-raccomandata",
    title: "Ritiro raccomandata",
    description: "Delega per il ritiro di raccomandate o plichi postali",
    icon: "📬",
    fields: [
      { key: "delegante_nome", label: "Nome e cognome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegante_data_nascita", label: "Data di nascita delegante", placeholder: "01/01/1980" },
      { key: "delegante_luogo_nascita", label: "Luogo di nascita delegante", placeholder: "Roma (RM)" },
      { key: "delegante_residenza", label: "Residenza delegante", placeholder: "Via Roma 1, 00100 Roma" },
      { key: "delegato_nome", label: "Nome e cognome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "delegato_data_nascita", label: "Data di nascita delegato", placeholder: "15/03/1985" },
      { key: "delegato_luogo_nascita", label: "Luogo di nascita delegato", placeholder: "Milano (MI)" },
      { key: "ufficio_postale", label: "Ufficio postale", placeholder: "Ufficio Postale di Via Nazionale 10, Roma" },
      { key: "numero_avviso", label: "N° avviso di giacenza (opzionale)", placeholder: "123456789IT" },
      { key: "luogo_data", label: "Luogo e data di sottoscrizione", placeholder: "Roma, 09 aprile 2026" },
    ],
  },
  {
    id: "assemblea-condominiale",
    title: "Assemblea condominiale",
    description: "Delega per partecipare e votare all'assemblea di condominio",
    icon: "🏢",
    fields: [
      { key: "delegante_nome", label: "Nome e cognome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegante_unita", label: "Unità immobiliare (interno/scala)", placeholder: "Interno 5, Scala A" },
      { key: "delegato_nome", label: "Nome e cognome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "condominio", label: "Denominazione / indirizzo condominio", placeholder: "Condominio \"Il Giardino\" – Via Garibaldi 10, Torino" },
      { key: "data_ora_assemblea", label: "Data e ora assemblea", placeholder: "15 aprile 2026, ore 18:30" },
      { key: "tipo_convocazione", label: "Tipo convocazione", placeholder: "Prima convocazione (ordinaria)" },
      { key: "poteri", label: "Poteri conferiti", placeholder: "Votare su tutti i punti all'ordine del giorno, comprese delibere straordinarie" },
      { key: "luogo_data", label: "Luogo e data di sottoscrizione", placeholder: "Torino, 09 aprile 2026" },
    ],
  },
  {
    id: "disdetta-abbonamento",
    title: "Disdetta contratto / abbonamento",
    description: "Lettera di disdetta per servizi, abbonamenti o contratti",
    icon: "📺",
    fields: [
      { key: "mittente_nome", label: "Nome e cognome intestatario", placeholder: "Mario Rossi" },
      { key: "mittente_cf", label: "Codice fiscale intestatario", placeholder: "RSSMRA80A01H501Z" },
      { key: "mittente_data_nascita", label: "Data di nascita", placeholder: "01/01/1980" },
      { key: "mittente_luogo_nascita", label: "Luogo di nascita", placeholder: "Roma (RM)" },
      { key: "mittente_indirizzo", label: "Indirizzo completo", placeholder: "Via Roma 1, 00100 Roma (RM)" },
      { key: "mittente_contatti", label: "Telefono / Email", placeholder: "3331234567 – mario@email.it" },
      { key: "servizio", label: "Gestore / Servizio da disdire", placeholder: "Sky Italia S.r.l. – abbonamento TV" },
      { key: "codice_cliente", label: "Codice cliente / contratto", placeholder: "SKY-123456789" },
      { key: "data_decorrenza", label: "Decorrenza richiesta", placeholder: "Immediata" },
      { key: "motivazione", label: "Motivazione (opzionale)", placeholder: "Recesso per scadenza naturale del contratto" },
      { key: "luogo_data", label: "Luogo e data", placeholder: "Roma, 09 aprile 2026" },
    ],
  },
  {
    id: "curriculum-vitae",
    title: "Lettera di presentazione (CV)",
    description: "Lettera di presentazione professionale da allegare al curriculum",
    icon: "👔",
    fields: [
      { key: "mittente_nome", label: "Nome e cognome", placeholder: "Mario Rossi" },
      { key: "mittente_contatti", label: "Telefono e email", placeholder: "3331234567 – mario@email.it" },
      { key: "mittente_indirizzo", label: "Città di residenza", placeholder: "Roma" },
      { key: "azienda", label: "Azienda / Ente destinatario", placeholder: "Tech Corp S.p.A." },
      { key: "referente", label: "Referente / Ufficio (opzionale)", placeholder: "Ufficio Risorse Umane" },
      { key: "posizione", label: "Posizione desiderata", placeholder: "Sviluppatore Frontend Senior" },
      { key: "anni_esperienza", label: "Anni di esperienza nel settore", placeholder: "5 anni" },
      { key: "competenze_chiave", label: "Competenze principali", placeholder: "React, TypeScript, Node.js, gestione team" },
      { key: "punto_forza", label: "Il tuo punto di forza distintivo", placeholder: "Capacità di tradurre requisiti complessi in interfacce intuitive" },
      { key: "tono", label: "Tono della lettera", placeholder: "Professionale e diretto" },
      { key: "luogo_data", label: "Luogo e data", placeholder: "Roma, 09 aprile 2026" },
    ],
  },
  {
    id: "delega-generica",
    title: "Delega generica",
    description: "Delega personalizzata per qualsiasi necessità",
    icon: "📝",
    fields: [
      { key: "delegante_nome", label: "Nome e cognome delegante", placeholder: "Mario Rossi" },
      { key: "delegante_cf", label: "Codice fiscale delegante", placeholder: "RSSMRA80A01H501Z" },
      { key: "delegante_data_nascita", label: "Data di nascita delegante", placeholder: "01/01/1980" },
      { key: "delegante_luogo_nascita", label: "Luogo di nascita delegante", placeholder: "Roma (RM)" },
      { key: "delegante_residenza", label: "Residenza delegante", placeholder: "Via Roma 1, 00100 Roma" },
      { key: "delegato_nome", label: "Nome e cognome delegato", placeholder: "Luigi Bianchi" },
      { key: "delegato_cf", label: "Codice fiscale delegato", placeholder: "BNCLGU85B02F205X" },
      { key: "delegato_data_nascita", label: "Data di nascita delegato", placeholder: "15/03/1985" },
      { key: "delegato_luogo_nascita", label: "Luogo di nascita delegato", placeholder: "Milano (MI)" },
      { key: "oggetto", label: "Oggetto / Scopo della delega", placeholder: "Ritiro e consegna di documentazione presso gli uffici di…" },
      { key: "poteri", label: "Poteri e facoltà conferiti", placeholder: "Firmare documenti, ricevere atti, rappresentarmi in ogni fase della pratica" },
      { key: "validita", label: "Validità della delega (opzionale)", placeholder: "Valida fino al 31 dicembre 2026" },
      { key: "luogo_data", label: "Luogo e data di sottoscrizione", placeholder: "Roma, 09 aprile 2026" },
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
  const [firmaActive, setFirmaActive] = useState(false);
  const [showSignatureModal, setShowSignatureModal] = useState(false);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const firmaRef = useRef<HTMLDivElement>(null);
  const delegaPreviewRef = useRef<DelegaPreviewHandle>(null);
  const assistantRef = useRef<DelegaAssistantHandle>(null);
  const { extractTextFromFile, extracting } = useOcrExtract();
  const { saveToHistory } = useDocumentHistory();

  const handleSignaturesConfirmed = useCallback((sigs: PlacedSignature[]) => {
    setConfirmedSignatures(prev => {
      if (sigs.length > prev.length) {
        assistantRef.current?.sendMessage(
          `Ho appena confermato la posizione di una firma sul documento "${selectedTemplate?.title || ""}". Spiegami cosa significa confermare la firma, è legalmente valida? Cosa devo sapere?`
        );
      }
      return sigs;
    });
  }, [selectedTemplate]);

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
    } catch (err: unknown) {
      console.error("generate-delega error:", err);
      let msg = "Generazione fallita";

      if (err && typeof err === "object") {
        // FunctionsHttpError has a `.context` Response we can read
        if ("context" in err) {
          const ctx = (err as { context: Response }).context;
          const status = ctx?.status ?? "?";
          try {
            const bodyText = await ctx?.clone?.().text?.();
            msg = `HTTP ${status}: ${bodyText?.slice(0, 200) ?? "nessun dettaglio"}`;
          } catch {
            msg = `HTTP ${status}`;
          }
        } else if ("message" in err) {
          msg = String((err as { message: unknown }).message);
        }
      }

      toast.error(msg);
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
        const mime = sig.imageData.match(/^data:([^;]+);/)?.[1] ?? "image/png";
        const sigImage = mime === "image/jpeg" || mime === "image/jpg"
          ? await pdfDoc.embedJpg(sigImgBytes)
          : await pdfDoc.embedPng(sigImgBytes);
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

    // Iframe nascosto: non viene bloccato dai browser come window.open dopo await
    const iframe = document.createElement("iframe");
    iframe.style.cssText =
      "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;";
    iframe.src = url;
    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        toast.info(
          "Impossibile avviare la stampa automatica. Usa Anteprima PDF e stampa dal browser.",
        );
      }
      setTimeout(() => {
        document.body.removeChild(iframe);
        URL.revokeObjectURL(url);
      }, 60_000);
    };

    iframe.onerror = () => {
      toast.error("Errore nel caricamento del PDF per la stampa.");
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    };
  };

  const handleFirma = () => {
    setFirmaActive(true);
    setTimeout(() => {
      firmaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const handleSignatureDrawn = (dataUrl: string) => {
    const tempSig = {
      id: `temp-${Date.now()}`,
      name: "Firma disegnata",
      image_data: dataUrl,
    };
    setSignatures((prev) => [...prev, tempSig]);
    setShowSignatureModal(false);
    delegaPreviewRef.current?.addSignature(tempSig);
    setTimeout(() => {
      document.getElementById("delega-preview-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
    toast.success(
      "Firma aggiunta! Trascinala nella posizione desiderata nel documento in anteprima.",
    );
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
      const templateTitle = selectedTemplate?.title || "Delega";
      toast.success("Delega scaricata!", {
        description: "Vuoi salvarla nel tuo storico personale?",
        duration: 8000,
        action: {
          label: "Salva nello storico",
          onClick: () => saveToHistory({
            name: templateTitle,
            doc_type: "delega",
            template: templateTitle,
          }),
        },
        cancel: {
          label: "No grazie",
          onClick: () => {},
        },
      });
    }
    setDownloading(false);
  };

  if (!user) return null;

  // Template selection view
  if (!selectedTemplate) {
    return (
      <div className="min-h-screen pb-24 pt-nav">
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
            <div className="sticky top-24 h-[calc(100dvh-10rem)]">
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
    <div className="min-h-screen pb-24 pt-nav">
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
            {selectedTemplate.fields.map((f) => {
              const isCF = f.key.includes("_cf") || f.key === "cf";
              return (
                <div key={f.key}>
                  {isCF ? (
                    <CodiceFiscaleInput
                      label={f.label}
                      placeholder={f.placeholder}
                      value={fieldValues[f.key] || ""}
                      onChange={(val) => setFieldValues((prev) => ({ ...prev, [f.key]: val }))}
                    />
                  ) : (
                    <>
                      <label className="text-sm font-medium text-foreground mb-1 block">{f.label}</label>
                      <Input
                        placeholder={f.placeholder}
                        value={fieldValues[f.key] || ""}
                        onChange={(e) => setFieldValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      />
                    </>
                  )}
                </div>
              );
            })}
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

          {/* Sezione firma – appare quando si clicca "Firma" */}
          <div ref={firmaRef} />
          {firmaActive && generatedText && (
            <div className="border border-primary/40 bg-primary/5 rounded-xl p-4 space-y-4 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-foreground">Apponi la tua firma</h3>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setFirmaActive(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>

              <p className="text-sm text-muted-foreground">
                Disegna una nuova firma oppure scegli una firma già salvata per aggiungerla al documento.
                Dopo averla aggiunta, potrai trascinarla nella posizione desiderata nell'anteprima qui sotto.
              </p>

              <Button
                variant="default"
                className="gap-2 w-full"
                onClick={() => setShowSignatureModal(true)}
              >
                <PenTool className="w-4 h-4" /> Disegna una firma
              </Button>

              {signatures.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Oppure usa una firma salvata:
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {signatures.map((sig) => (
                      <button
                        key={sig.id}
                        onClick={() => {
                          delegaPreviewRef.current?.addSignature(sig);
                          setTimeout(() => {
                            document
                              .getElementById("delega-preview-section")
                              ?.scrollIntoView({ behavior: "smooth", block: "start" });
                          }, 100);
                          toast.success(
                            "Firma aggiunta! Trascinala nel documento in anteprima.",
                          );
                        }}
                        className="flex flex-col items-center gap-1 border border-border rounded-lg p-2 bg-background hover:border-primary hover:bg-primary/5 transition-colors"
                      >
                        <img
                          src={sig.image_data}
                          alt={sig.name}
                          className="h-10 max-w-[120px] object-contain"
                        />
                        <span className="text-xs text-muted-foreground">{sig.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {signatures.length === 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Non hai firme salvate. Usa il pulsante qui sopra per disegnarne una.
                </p>
              )}
            </div>
          )}

          {/* Preview documento */}
          <DelegaPreview
            ref={delegaPreviewRef}
            title={selectedTemplate?.title || ""}
            text={generatedText}
            availableSignatures={signatures}
            attachments={attachments}
            onSignaturesConfirmed={handleSignaturesConfirmed}
          />

          {/* Attachments + Azioni documento - always visible */}
          <div className="space-y-3 pb-32">
            <label className="text-sm font-medium text-muted-foreground mb-2 block">Allegati e azioni</label>
            <input
              ref={attachInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleAttachFiles}
            />

            {/* 4 action buttons in a 2x2 grid */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => attachInputRef.current?.click()}
                className="gap-2 h-11"
              >
                <Paperclip className="w-4 h-4" /> Allega file
              </Button>

              <Button
                variant="outline"
                onClick={handlePreviewPdf}
                disabled={!generatedText || downloading}
                className="gap-2 h-11"
              >
                {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                Anteprima PDF
              </Button>

              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={!generatedText}
                className="gap-2 h-11"
              >
                <Printer className="w-4 h-4" /> Stampa
              </Button>

              <Button
                variant={firmaActive ? "default" : "outline"}
                disabled={!generatedText}
                onClick={handleFirma}
                className="gap-2 h-11"
              >
                <PenTool className="w-4 h-4" /> Firma
              </Button>
            </div>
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
          <div className="sticky top-24 h-[calc(100dvh-10rem)]">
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

      <SignatureCanvasModal
        open={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        onConfirm={handleSignatureDrawn}
      />

      <Dialog open={showPreviewModal} onOpenChange={(open) => {
        setShowPreviewModal(open);
        if (!open) {
          setTimeout(() => setPreviewModalUrl(null), 300);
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
