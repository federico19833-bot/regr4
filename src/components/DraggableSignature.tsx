import { useState, useRef, useCallback, useEffect } from "react";
import { Check, Move, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SignaturePosition {
  xPercent: number;
  yPercent: number;
  widthPercent: number;
}

interface DraggableSignatureProps {
  signatureDataUrl: string;
  containerRef: React.RefObject<HTMLDivElement>;
  onConfirm: (position: SignaturePosition) => void;
  onReset: () => void;
  confirmed: boolean;
  initialPosition?: SignaturePosition;
}

const DraggableSignature = ({
  signatureDataUrl,
  containerRef,
  onConfirm,
  onReset,
  confirmed,
  initialPosition,
}: DraggableSignatureProps) => {
  const sigRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: initialPosition?.xPercent ?? 50, y: initialPosition?.yPercent ?? 70 });
  const [sigWidth, setSigWidth] = useState(initialPosition?.widthPercent ?? 25);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ mouseX: 0, startWidth: 0 });

  useEffect(() => {
    setPos({ x: initialPosition?.xPercent ?? 50, y: initialPosition?.yPercent ?? 70 });
    setSigWidth(initialPosition?.widthPercent ?? 25);
  }, [initialPosition?.xPercent, initialPosition?.yPercent, initialPosition?.widthPercent]);

  const getContainerRect = () => containerRef.current?.getBoundingClientRect();

  const handlePointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (confirmed) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = getContainerRect();
      const sigEl = sigRef.current;
      if (!rect || !sigEl) return;

      const sigRect = sigEl.getBoundingClientRect();
      dragOffset.current = {
        x: event.clientX - sigRect.left,
        y: event.clientY - sigRect.top,
      };
      setDragging(true);
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    },
    [confirmed],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (confirmed) return;
      const rect = getContainerRect();
      if (!rect) return;

      if (dragging) {
        const x = ((event.clientX - rect.left - dragOffset.current.x) / rect.width) * 100;
        const y = ((event.clientY - rect.top - dragOffset.current.y) / rect.height) * 100;
        setPos({
          x: Math.max(0, Math.min(100 - sigWidth, x)),
          y: Math.max(0, Math.min(95, y)),
        });
      }

      if (resizing) {
        const dx = event.clientX - resizeStart.current.mouseX;
        const newWidth = resizeStart.current.startWidth + (dx / rect.width) * 100;
        setSigWidth(Math.max(10, Math.min(50, newWidth)));
      }
    },
    [dragging, resizing, confirmed, sigWidth],
  );

  const handlePointerUp = useCallback(() => {
    setDragging(false);
    setResizing(false);
  }, []);

  const handleResizeDown = useCallback(
    (event: React.PointerEvent) => {
      if (confirmed) return;
      event.preventDefault();
      event.stopPropagation();
      resizeStart.current = { mouseX: event.clientX, startWidth: sigWidth };
      setResizing(true);
      (event.target as HTMLElement).setPointerCapture(event.pointerId);
    },
    [confirmed, sigWidth],
  );

  return (
    <>
      <div
        ref={sigRef}
        className={`absolute select-none ${confirmed ? "" : "cursor-grab active:cursor-grabbing"}`}
        style={{
          left: `${pos.x}%`,
          top: `${pos.y}%`,
          width: `${sigWidth}%`,
          zIndex: 20,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className={`relative border-2 border-dashed rounded-lg p-2 transition-colors ${
            confirmed
              ? "border-green-500 bg-white/90 shadow-md"
              : "border-primary bg-white/95 shadow-lg hover:border-primary ring-2 ring-primary/20"
          }`}
        >
          <img
            src={signatureDataUrl}
            alt="Firma"
            className="w-full h-auto pointer-events-none"
            style={{ filter: "contrast(1.5) brightness(0.9)", minHeight: "30px" }}
            draggable={false}
          />
          {!confirmed && (
            <>
              <div className="absolute -top-3 -left-3 bg-primary text-primary-foreground rounded-full p-1">
                <Move className="w-3 h-3" />
              </div>
              <div
                className="absolute -bottom-2 -right-2 w-5 h-5 bg-primary text-primary-foreground rounded-full flex items-center justify-center cursor-se-resize"
                onPointerDown={handleResizeDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
              >
                <span className="text-[10px] font-bold">⤡</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex gap-2">
        {!confirmed ? (
          <Button size="sm" onClick={() => onConfirm({ xPercent: pos.x, yPercent: pos.y, widthPercent: sigWidth })} className="gap-1.5 shadow-lg">
            <Check className="w-4 h-4" /> Conferma posizione
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={onReset} className="gap-1.5 shadow-lg bg-card">
            <RotateCcw className="w-4 h-4" /> Sposta di nuovo
          </Button>
        )}
      </div>
    </>
  );
};

export default DraggableSignature;
