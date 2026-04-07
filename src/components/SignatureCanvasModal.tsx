import { useRef, useState, useEffect, useCallback } from "react";
import { Eraser, Undo2, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useLanguage } from "@/contexts/LanguageContext";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: (dataUrl: string) => void;
}

const SignatureCanvasModal = ({ open, onClose, onConfirm }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const pathsRef = useRef<ImageData[]>([]);
  const { t } = useLanguage();

  const getCtx = () => canvasRef.current?.getContext("2d") ?? null;

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#1a1a2e";
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(resizeCanvas, 100);
      setHasContent(false);
      pathsRef.current = [];
    }
  }, [open, resizeCanvas]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      const touch = e.touches[0];
      return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const ctx = getCtx();
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    const canvas = canvasRef.current!;
    pathsRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing) return;
    const ctx = getCtx();
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setHasContent(true);
  };

  const clear = () => {
    const canvas = canvasRef.current!;
    const ctx = getCtx()!;
    ctx.clearRect(0, 0, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));
    setHasContent(false);
    pathsRef.current = [];
  };

  const undo = () => {
    const ctx = getCtx()!;
    if (pathsRef.current.length === 0) return;
    const prev = pathsRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    if (pathsRef.current.length === 0) setHasContent(false);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current!;
    onConfirm(canvas.toDataURL("image/png"));
  };

  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-[95vw] w-full sm:max-w-2xl p-3 sm:p-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-foreground">{t("sign.drawSignature")}</p>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={undo} disabled={!hasContent} className="gap-1 text-xs">
                <Undo2 className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={clear} disabled={!hasContent} className="gap-1 text-xs">
                <Eraser className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <div className="border-2 border-dashed border-primary/30 rounded-xl overflow-hidden bg-white">
            <canvas
              ref={canvasRef}
              className="w-full h-48 sm:h-64 md:h-72 touch-none cursor-crosshair"
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
            />
          </div>
          <p className="text-xs text-muted-foreground text-center">{t("sign.useFingerOrMouse")}</p>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose} className="gap-1">
              <X className="w-4 h-4" /> {t("sig.cancel")}
            </Button>
            <Button onClick={handleConfirm} disabled={!hasContent} className="gap-1">
              <Check className="w-4 h-4" /> {t("sign.confirmSignature")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SignatureCanvasModal;
