import { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { Eye, Plus, Trash2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PlacedSignature {
  id: string;
  imageData: string;
  x: number;
  y: number;
  width: number;
}


interface DelegaPreviewProps {
  title: string;
  text: string;
  availableSignatures: { id: string; name: string; image_data: string }[];
  attachments: File[];
  onSignaturesConfirmed?: (signatures: PlacedSignature[]) => void;
}

const A4_WIDTH = 595;
const A4_HEIGHT = 842;
const SCALE_DEFAULT = 0.85;
const SIG_MIN_WIDTH = 60;
const SIG_MAX_WIDTH = 450;

type DragMode = { type: "move" | "resize"; sigId: string } | null;

const AttachmentPreviews = ({ attachments }: { attachments: File[] }) => {
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    const newUrls = attachments.map((f) => URL.createObjectURL(f));
    setUrls(newUrls);

    return () => {
      newUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [attachments]);

  return (
    <div className="flex gap-2 flex-wrap">
      {attachments.map((file, i) => (
        <div key={i} className="border border-border rounded-lg overflow-hidden w-16 h-16 relative group">
          <img src={urls[i]} alt={file.name} className="w-full h-full object-cover" />
        </div>
      ))}
    </div>
  );
};

const DelegaPreview = ({ title, text, availableSignatures, attachments, onSignaturesConfirmed }: DelegaPreviewProps) => {
  const [placedSigs, setPlacedSigs] = useState<PlacedSignature[]>([]);
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ mouseX: 0, startWidth: 0 });
  const [scale, setScale] = useState(SCALE_DEFAULT);

  // Responsive scale adjustment
  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current?.parentElement) return;
      const parentWidth = containerRef.current.parentElement.clientWidth - 32; // 32px for padding
      const newScale = Math.min(SCALE_DEFAULT, parentWidth / A4_WIDTH);
      setScale(newScale);
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const getRelativePos = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / scale,
      y: (clientY - rect.top) / scale,
    };
  }, [scale]);

  const addSignature = (sig: { id: string; image_data: string }) => {
    const newPlaced: PlacedSignature = {
      id: `${sig.id}-${Date.now()}`,
      imageData: sig.image_data,
      x: 50 + placedSigs.length * 30,
      y: 700 - placedSigs.length * 40,
      width: 180,
    };
    setPlacedSigs((prev) => [...prev, newPlaced]);
  };

  const removeSignature = (sigId: string) => {
    setPlacedSigs((prev) => prev.filter((s) => s.id !== sigId));
    setConfirmedIds((prev) => {
      const next = new Set(prev);
      next.delete(sigId);
      return next;
    });
    // Notify parent with updated confirmed list
    const remaining = placedSigs.filter((s) => s.id !== sigId && confirmedIds.has(s.id));
    onSignaturesConfirmed?.(remaining);
  };

  const confirmSignature = (sigId: string) => {
    const newConfirmed = new Set(confirmedIds);
    newConfirmed.add(sigId);
    setConfirmedIds(newConfirmed);
    // Notify parent with all confirmed signatures
    const confirmed = placedSigs.filter((s) => newConfirmed.has(s.id));
    onSignaturesConfirmed?.(confirmed);
  };

  const handleMoveDown = (e: React.PointerEvent, sigId: string) => {
    if (confirmedIds.has(sigId)) return; // Don't allow moving confirmed sigs
    e.preventDefault();
    e.stopPropagation();
    const pos = getRelativePos(e.clientX, e.clientY);
    const sig = placedSigs.find((s) => s.id === sigId);
    if (!sig) return;
    dragOffset.current = { x: pos.x - sig.x, y: pos.y - sig.y };
    setDragMode({ type: "move", sigId });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleResizeDown = (e: React.PointerEvent, sigId: string) => {
    if (confirmedIds.has(sigId)) return;
    e.preventDefault();
    e.stopPropagation();
    const sig = placedSigs.find((s) => s.id === sigId);
    if (!sig) return;
    resizeStartRef.current = { mouseX: e.clientX, startWidth: sig.width };
    setDragMode({ type: "resize", sigId });
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragMode) return;
    const { type, sigId } = dragMode;

    if (type === "move") {
      const pos = getRelativePos(e.clientX, e.clientY);
      setPlacedSigs((prev) =>
        prev.map((s) =>
          s.id === sigId
            ? {
                ...s,
                x: Math.max(0, Math.min(A4_WIDTH - s.width, pos.x - dragOffset.current.x)),
                y: Math.max(0, Math.min(A4_HEIGHT - 60, pos.y - dragOffset.current.y)),
              }
            : s
        )
      );
    } else if (type === "resize") {
      const delta = (e.clientX - resizeStartRef.current.mouseX) / scale;
      const newWidth = Math.max(SIG_MIN_WIDTH, Math.min(SIG_MAX_WIDTH, resizeStartRef.current.startWidth + delta));
      setPlacedSigs((prev) =>
        prev.map((s) => (s.id === sigId ? { ...s, width: newWidth } : s))
      );
    }
  };

  const handlePointerUp = () => setDragMode(null);

  const hasText = text.trim().length > 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Eye className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Anteprima documento</h3>
      </div>

      <div className="border border-border rounded-xl overflow-hidden bg-muted/30 p-2 sm:p-4 flex justify-center">
        <div
          ref={containerRef}
          className="relative bg-white shadow-lg select-none"
          style={{
            width: A4_WIDTH * scale,
            height: A4_HEIGHT * scale,
            overflow: "hidden",
          }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          <div
            className="absolute inset-0 origin-top-left"
            style={{
              width: A4_WIDTH,
              height: A4_HEIGHT,
              transform: `scale(${scale})`,
              padding: 50,
              fontFamily: "Arial, sans-serif",
              fontSize: 11,
              lineHeight: "16px",
              color: "#1a1a2e",
            }}
          >
            {hasText ? (
              <>
                <h1 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>
                  DELEGA - {title.toUpperCase()}
                </h1>
                <div style={{ whiteSpace: "pre-wrap" }}>{text}</div>
              </>
            ) : (
              <div style={{ color: "#aaa", textAlign: "center", marginTop: 200 }}>
                Genera il testo per vedere l'anteprima
              </div>
            )}
          </div>

          {/* Placed signatures */}
          {placedSigs.map((sig) => {
            const isActive = dragMode?.sigId === sig.id;
            const isConfirmed = confirmedIds.has(sig.id);
            return (
              <div
                key={sig.id}
                className="absolute group"
                style={{
                  left: sig.x * scale,
                  top: sig.y * scale,
                  width: sig.width * scale,
                  touchAction: "none",
                  userSelect: "none",
                }}
              >
                <img
                  src={sig.imageData}
                  alt="Firma"
                  onPointerDown={(e) => handleMoveDown(e, sig.id)}
                  className={`block w-full ${isConfirmed ? "cursor-default" : isActive && dragMode?.type === "move" ? "cursor-grabbing" : "cursor-grab"}`}
                  style={{
                    height: "auto",
                    maxHeight: (sig.width * 0.4) * scale,
                    objectFit: "contain",
                    border: "2px dashed",
                    borderColor: isConfirmed
                      ? "hsl(var(--primary))"
                      : isActive
                      ? "hsl(var(--primary))"
                      : "rgba(0,0,0,0.15)",
                    borderRadius: 4,
                    padding: 4,
                    backgroundColor: isConfirmed ? "rgba(255,255,255,1)" : "rgba(255,255,255,0.9)",
                    borderStyle: isConfirmed ? "solid" : "dashed",
                  }}
                  draggable={false}
                />
                {/* Confirm button - visible when not confirmed */}
                {!isConfirmed && (
                  <button
                    onClick={() => confirmSignature(sig.id)}
                    className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Conferma posizione"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                )}
                {/* Confirmed badge */}
                {isConfirmed && (
                  <div className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Check className="w-3 h-3" />
                  </div>
                )}
                {/* Delete button */}
                <button
                  onClick={() => removeSignature(sig.id)}
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                {/* Resize handle - only when not confirmed */}
                {!isConfirmed && (
                  <div
                    onPointerDown={(e) => handleResizeDown(e, sig.id)}
                    className="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-sm cursor-nwse-resize border-2"
                    style={{
                      backgroundColor: isActive ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))",
                      borderColor: "hsl(var(--background))",
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add signature buttons */}
      {availableSignatures.length > 0 && (
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Aggiungi firma al documento:</label>
          <div className="flex flex-wrap gap-2">
            {availableSignatures.map((sig) => (
              <Button
                key={sig.id}
                variant="outline"
                size="sm"
                className="gap-1.5 h-auto py-1.5"
                onClick={() => addSignature(sig)}
              >
                <Plus className="w-3.5 h-3.5" />
                <img src={sig.image_data} alt={sig.name} className="h-6 object-contain" />
                <span className="text-xs">{sig.name}</span>
              </Button>
            ))}
          </div>
          {placedSigs.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 bg-primary/10 border border-primary/20 rounded-xl px-4 py-3">
              <span className="text-sm font-bold text-muted-foreground">
                📝 {placedSigs.length} firma/e posizionata/e
              </span>
              <span className="text-sm text-muted-foreground font-medium">
                ↕ Trascina per spostare
              </span>
              <span className="text-sm font-semibold text-primary">
                ✓ Clicca per confermare
              </span>
            </div>
          )}
        </div>
      )}

      {/* Attachment previews */}
      {attachments.length > 0 && (
        <AttachmentPreviews attachments={attachments} />
      )}
    </div>
  );
};

export { DelegaPreview };
export type { DelegaPreviewProps, PlacedSignature };
export default DelegaPreview;
