import { useState, useRef, useCallback, useEffect } from "react";
import { Upload, X, FileText, Image as ImageIcon, Printer, Crop } from "lucide-react";
import { Button } from "@/components/ui/button";
import PdfPreview from "@/components/PdfPreview";
import ImageCropFrame from "@/components/ImageCropFrame";
import { openPrintWindowFromImages, renderPdfPagesFromFile } from "@/lib/pdf-preview";
import { toast } from "sonner";

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  currentFile: File | null;
  onClear: () => void;
}

const FileUpload = ({ onFileSelected, currentFile, onClear }: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);
  /** Mostra il ritaglio stile cornice (stesso componente delle altre pagine). */
  const [cropOpen, setCropOpen] = useState(false);
  const [cropSession, setCropSession] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!currentFile || currentFile.type === "application/pdf") {
      setPreviewUrl(null);
      setCropOpen(false);
      return;
    }

    const url = URL.createObjectURL(currentFile);
    setPreviewUrl(url);
    setCropOpen(true);
    setCropSession((s) => s + 1);
    return () => URL.revokeObjectURL(url);
  }, [currentFile]);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files[0];
      if (file && (file.type === "application/pdf" || file.type.startsWith("image/"))) {
        onFileSelected(file);
      }
    },
    [onFileSelected],
  );

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onFileSelected(file);
  };

  const handlePrint = async () => {
    if (!currentFile) return;

    setIsPrinting(true);
    try {
      if (currentFile.type === "application/pdf") {
        const pages = await renderPdfPagesFromFile(currentFile, 1.5);
        openPrintWindowFromImages(
          pages.map((page) => page.dataUrl),
          currentFile.name,
        );
      } else if (previewUrl) {
        const printWindow = window.open("", "_blank");
        if (!printWindow) throw new Error("Print window blocked");
        printWindow.document.write(
          `<html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#fff"><img src="${previewUrl}" style="max-width:100%;max-height:100vh" onload="setTimeout(()=>{window.print()},300)" /></body></html>`,
        );
        printWindow.document.close();
      }
    } catch {
      toast.error("Errore nella stampa");
    } finally {
      setIsPrinting(false);
    }
  };

  const openCropUi = () => {
    setCropSession((s) => s + 1);
    setCropOpen(true);
  };

  if (currentFile && (currentFile.type === "application/pdf" || previewUrl)) {
    const isPdf = currentFile.type === "application/pdf";

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center gap-2 sm:gap-3 bg-card border border-border rounded-xl px-4 py-3">
          {isPdf ? (
            <FileText className="w-5 h-5 text-primary shrink-0" />
          ) : (
            <ImageIcon className="w-5 h-5 text-primary shrink-0" />
          )}
          <span className="text-sm text-foreground flex-1 min-w-0 break-all">
            {isPdf ? currentFile.name : "Immagine"}
          </span>
          <span className="text-xs text-muted-foreground shrink-0">{(currentFile.size / 1024).toFixed(0)} KB</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handlePrint} title="Stampa" disabled={isPrinting}>
            <Printer className="w-4 h-4" />
          </Button>
          {!isPdf && (
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={openCropUi} title="Ritaglia immagine">
              <Crop className="w-4 h-4" />
            </Button>
          )}
          <button type="button" onClick={onClear} className="text-muted-foreground hover:text-destructive transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border border-border rounded-xl overflow-hidden bg-muted/30">
          {isPdf ? (
            <div className="p-3">
              <PdfPreview file={currentFile} />
            </div>
          ) : cropOpen && previewUrl ? (
            <div className="p-3">
              <ImageCropFrame
                key={cropSession}
                previewUrl={previewUrl}
                file={currentFile}
                imageAlt="Anteprima"
                onConfirm={(croppedFile) => {
                  onFileSelected(croppedFile);
                  setCropOpen(false);
                  toast.success("Immagine ritagliata.");
                }}
                onCancel={() => setCropOpen(false)}
              />
            </div>
          ) : (
            <div className="relative flex items-center justify-center p-4">
              <Button type="button" size="sm" className="absolute top-3 right-3 z-10 gap-1.5" onClick={openCropUi}>
                <Crop className="w-4 h-4" /> Ritaglia
              </Button>
              <div className="relative inline-block rounded-lg border-2 border-primary/40 p-1 bg-white">
                <img
                  src={previewUrl!}
                  alt="Anteprima"
                  className="max-w-full max-h-[400px] sm:max-h-[500px] object-contain rounded block"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
        isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
      }`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        className="hidden"
        onChange={handleChange}
      />
      <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
      <p className="text-foreground font-medium">Trascina qui il tuo documento</p>
      <p className="text-sm text-muted-foreground mt-1">PDF o immagine • max 20 MB</p>
    </div>
  );
};

export default FileUpload;
