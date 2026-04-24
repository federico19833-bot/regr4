import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Crop, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface ImageCropModalProps {
  open: boolean;
  file: File | null;
  onClose: () => void;
  onConfirm: (file: File) => void;
  mode?: "modal" | "inline";
}

const PREVIEW_WIDTH = 960;
const PREVIEW_ASPECT = 4 / 3;
const PREVIEW_HEIGHT = Math.round(PREVIEW_WIDTH / PREVIEW_ASPECT);

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

const ImageCropModal = ({ open, file, onClose, onConfirm, mode = "modal" }: ImageCropModalProps) => {
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [saving, setSaving] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  }, [open, file]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleConfirm = async () => {
    if (!file || !previewUrl) return;
    setSaving(true);
    try {
      const img = await loadImage(previewUrl);
      const canvas = document.createElement("canvas");
      canvas.width = PREVIEW_WIDTH;
      canvas.height = PREVIEW_HEIGHT;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas non disponibile");

      const baseScale = Math.max(PREVIEW_WIDTH / img.naturalWidth, PREVIEW_HEIGHT / img.naturalHeight);
      const displayW = img.naturalWidth * baseScale * zoom;
      const displayH = img.naturalHeight * baseScale * zoom;
      const maxOffsetX = Math.max(0, (displayW - PREVIEW_WIDTH) / 2);
      const maxOffsetY = Math.max(0, (displayH - PREVIEW_HEIGHT) / 2);
      const clampedOffsetX = Math.min(maxOffsetX, Math.max(-maxOffsetX, offsetX));
      const clampedOffsetY = Math.min(maxOffsetY, Math.max(-maxOffsetY, offsetY));

      const drawX = (PREVIEW_WIDTH - displayW) / 2 + clampedOffsetX;
      const drawY = (PREVIEW_HEIGHT - displayH) / 2 + clampedOffsetY;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);
      ctx.drawImage(img, drawX, drawY, displayW, displayH);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
      if (!blob) throw new Error("Impossibile creare immagine ritagliata");

      const stem = file.name.includes(".") ? file.name.slice(0, file.name.lastIndexOf(".")) : file.name;
      const base = stem.replace(/-ritagliata$/i, "");
      const croppedFile = new File([blob], `${base}.jpg`, { type: "image/jpeg" });
      onConfirm(croppedFile);
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Errore durante il ritaglio immagine");
    } finally {
      setSaving(false);
    }
  };

  const baseScale = previewUrl ? `scale(${zoom})` : "none";

  if (!open) return null;

  const cropContent = (
    <div className="space-y-3">
      <div className="rounded-md border border-border bg-white p-2">
        <div className="mx-auto w-full max-w-2xl aspect-[4/3] overflow-hidden rounded-sm border border-border/70 bg-white relative">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Anteprima ritaglio"
              className="absolute inset-0 h-full w-full object-cover select-none"
              style={{ transform: `translate(${offsetX}px, ${offsetY}px) ${baseScale}` }}
              draggable={false}
            />
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <label className="text-xs text-muted-foreground">
          Zoom
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>
        <label className="text-xs text-muted-foreground">
          Sposta orizzontale
          <input
            type="range"
            min={-320}
            max={320}
            step={1}
            value={offsetX}
            onChange={(e) => setOffsetX(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>
        <label className="text-xs text-muted-foreground">
          Sposta verticale
          <input
            type="range"
            min={-240}
            max={240}
            step={1}
            value={offsetY}
            onChange={(e) => setOffsetY(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>
      </div>

      <div className="flex justify-between gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          className="gap-1.5"
          onClick={() => {
            setZoom(1);
            setOffsetX(0);
            setOffsetY(0);
          }}
        >
          <RotateCcw className="w-4 h-4" /> Reset
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Annulla
          </Button>
          <Button type="button" className="gap-1.5" onClick={handleConfirm} disabled={!file || saving}>
            <Crop className="w-4 h-4" /> {saving ? "Ritaglio..." : "Conferma ritaglio"}
          </Button>
        </div>
      </div>
    </div>
  );

  if (mode === "inline") {
    return (
      <div className="rounded-md border border-border/80 bg-background p-3">
        <h3 className="mb-2 text-sm font-medium text-foreground">Ritaglia foto</h3>
        {cropContent}
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Ritaglia foto</DialogTitle>
        </DialogHeader>
        {cropContent}
      </DialogContent>
    </Dialog>
  );
};

export default ImageCropModal;
