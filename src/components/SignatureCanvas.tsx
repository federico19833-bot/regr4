import { useRef, useState, useEffect, useCallback } from "react";
import { Eraser, Undo2, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import SignatureCanvasModal from "@/components/SignatureCanvasModal";

interface SignatureCanvasProps {
  onSignatureChange: (dataUrl: string | null) => void;
}

const SignatureCanvas = ({ onSignatureChange }: SignatureCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const pathsRef = useRef<ImageData[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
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
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    return () => window.removeEventListener("resize", resizeCanvas);
  }, [resizeCanvas]);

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
    const canvas = canvasRef.current!;
    onSignatureChange(canvas.toDataURL("image/png"));
  };

  const clear = () => {
    const canvas = canvasRef.current!;
    const ctx = getCtx()!;
    ctx.clearRect(0, 0, canvas.width / (window.devicePixelRatio || 1), canvas.height / (window.devicePixelRatio || 1));
    setHasContent(false);
    pathsRef.current = [];
    onSignatureChange(null);
  };

  const undo = () => {
    const canvas = canvasRef.current!;
    const ctx = getCtx()!;
    if (pathsRef.current.length === 0) return;
    const prev = pathsRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    if (pathsRef.current.length === 0) {
      setHasContent(false);
      onSignatureChange(null);
    } else {
      onSignatureChange(canvas.toDataURL("image/png"));
    }
  };

  const handleModalConfirm = (dataUrl: string) => {
    // Draw the modal signature onto the inline canvas too
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d")!;
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      ctx.clearRect(0, 0, w, h);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(w / img.width, h / img.height) * 0.9;
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      };
      img.src = dataUrl;
    }
    setHasContent(true);
    onSignatureChange(dataUrl);
    setModalOpen(false);
  };

  return (
    <div className="space-y-2 sm:space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">{t("sign.drawSignature")}</p>
        <div className="flex gap-1 sm:gap-2">
          <Button size="sm" variant="outline" onClick={() => setModalOpen(true)} className="gap-1 text-xs px-2 sm:px-3">
            <Maximize2 className="w-3.5 h-3.5" /> {t("sign.expandCanvas")}
          </Button>
          <Button size="sm" variant="ghost" onClick={undo} disabled={!hasContent} className="gap-1 text-xs px-2 sm:px-3">
            <Undo2 className="w-3.5 h-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={clear} disabled={!hasContent} className="gap-1 text-xs px-2 sm:px-3">
            <Eraser className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
      <div className="border border-border rounded-xl overflow-hidden bg-card">
        <canvas
          ref={canvasRef}
          className="w-full h-32 sm:h-40 touch-none cursor-crosshair bg-white"
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
      </div>
      <p className="text-xs text-muted-foreground text-center">
        {t("sign.useFingerOrMouse")}
      </p>

      <SignatureCanvasModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
};

export default SignatureCanvas;
