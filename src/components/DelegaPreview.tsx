import { useState, useRef, useCallback, useEffect, forwardRef, useImperativeHandle, useMemo } from "react";
import { Plus, Trash2, Check, Crop } from "lucide-react";
import { Button } from "@/components/ui/button";
import ImageCropFrame from "@/components/ImageCropFrame";
import { toast } from "sonner";
import { stripDelegaLeadingHeadline } from "@/lib/delegaTextDisplay";

interface PlacedSignature {
  id: string;
  imageData: string;
  x: number;
  y: number;
  width: number;
}


export interface DelegaPreviewHandle {
  addSignature: (sig: { id: string; image_data: string }) => void;
}

interface DelegaPreviewProps {
  title: string;
  text: string;
  availableSignatures: { id: string; name: string; image_data: string }[];
  attachments: File[];
  onSignaturesConfirmed?: (signatures: PlacedSignature[]) => void;
  /** Sostituisce un allegato dopo il ritaglio (stesso componente cornice delle altre pagine). */
  onReplaceAttachment?: (index: number, newFile: File) => void;
}

const A4_WIDTH = 595;
const A4_HEIGHT = 842;
const SCALE_DEFAULT = 0.9;
const SIG_MIN_WIDTH = 60;
const SIG_MAX_WIDTH = 450;

type DragMode = { type: "move" | "resize"; sigId: string } | null;

const AttachmentPreviews = ({
  attachments,
  onReplaceAttachment,
}: {
  attachments: File[];
  onReplaceAttachment?: (index: number, newFile: File) => void;
}) => {
  const [urls, setUrls] = useState<string[]>([]);
  const [cropIndex, setCropIndex] = useState<number | null>(null);

  useEffect(() => {
    const newUrls = attachments.map((f) => URL.createObjectURL(f));
    setUrls(newUrls);

    return () => {
      newUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [attachments]);

  useEffect(() => {
    if (cropIndex !== null && cropIndex >= attachments.length) setCropIndex(null);
  }, [attachments.length, cropIndex]);

  if (attachments.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-col gap-2">
        {attachments.map((file, i) => {
          const u = urls[i];
          if (!u) return null;
          const isImage = file.type.startsWith("image/");
          if (cropIndex === i && isImage && onReplaceAttachment) {
            return (
              <div key={i} className="rounded-lg border border-border overflow-hidden bg-background">
                <ImageCropFrame
                  previewUrl={u}
                  file={file}
                  imageAlt=""
                  onConfirm={(f) => {
                    onReplaceAttachment(i, f);
                    setCropIndex(null);
                    toast.success("Immagine ritagliata.");
                  }}
                  onCancel={() => setCropIndex(null)}
                />
              </div>
            );
          }
          return (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <div className="border border-border rounded-lg overflow-hidden w-16 h-16 relative shrink-0 bg-white">
                <img src={u} alt="" className="w-full h-full object-cover" />
              </div>
              {isImage && onReplaceAttachment && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 shrink-0 gap-1 text-xs"
                  onClick={() => setCropIndex(i)}
                >
                  <Crop className="w-3.5 h-3.5" /> Ritaglia
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DelegaPreview = forwardRef<DelegaPreviewHandle, DelegaPreviewProps>(({ title: _title, text, availableSignatures, attachments, onSignaturesConfirmed, onReplaceAttachment }, ref) => {
  const [placedSigs, setPlacedSigs] = useState<PlacedSignature[]>([]);
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(new Set());
  const [dragMode, setDragMode] = useState<DragMode>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ mouseX: 0, startWidth: 0 });
  const [scale, setScale] = useState(SCALE_DEFAULT);

  // Responsive scale adjustment – based on the paper wrapper width
  const paperWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateScale = () => {
      const parent = paperWrapperRef.current;
      if (!parent) return;
      // padding 8px (p-2) or 16px (sm:p-4) on each side
      const available = parent.clientWidth - 32;
      setScale(Math.min(SCALE_DEFAULT, available / A4_WIDTH));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (paperWrapperRef.current) ro.observe(paperWrapperRef.current);
    return () => ro.disconnect();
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

  useImperativeHandle(ref, () => ({ addSignature }));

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

  const displayText = useMemo(() => stripDelegaLeadingHeadline(text ?? ""), [text]);
  const hasText = displayText.trim().length > 0;

  /** Escape HTML characters then replace leftover [brackets] with underline spans */
  const safeHtml = (raw: string) =>
    raw
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\[([^\]]*)\]/g, "<span style='border-bottom:1px solid #888;padding:0 18px;'>&nbsp;</span>");

  return (
    <div className="space-y-3" id="delega-preview-section">
      <div
        ref={paperWrapperRef}
        className="border border-border rounded-xl overflow-hidden bg-white p-2 sm:p-4 flex justify-center"
      >
        {/* Paper sheet – width fixed, height grows with content */}
        <div
          className="relative bg-white shadow-lg select-none"
          style={{ width: A4_WIDTH * scale }}
        >
          {/* ── Document text content ──
              zoom scales both layout & visual size, so the container height
              automatically matches the actual text length. */}
          <div
            style={{
              zoom: scale,
              width: A4_WIDTH,
              minHeight: A4_HEIGHT,
              boxSizing: "border-box",
              fontFamily: "'Times New Roman', Times, serif",
              fontSize: 11.5,
              lineHeight: "19px",
              color: "#1a1a2e",
              backgroundColor: "#fff",
            }}
          >
            {hasText ? (
              <>
                <div style={{ padding: "40px 52px 56px 52px" }}>
                  {/* Body text – strip any residual [brackets] just in case */}
                  <div
                    style={{ whiteSpace: "pre-wrap", textAlign: "justify" }}
                    dangerouslySetInnerHTML={{ __html: safeHtml(displayText) }}
                  />
                </div>
              </>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  height: A4_HEIGHT,
                  gap: 12,
                  color: "#bbb",
                }}
              >
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                  <polyline points="10 9 9 9 8 9"/>
                </svg>
                <span style={{ fontSize: 12 }}>Genera il testo per vedere l'anteprima</span>
              </div>
            )}
          </div>

          {/* ── Signature overlay ──
              Separate from the zoomed content so signature coordinates
              stay in screen-scaled space (sig.x * scale, sig.y * scale). */}
          <div
            ref={containerRef}
            className="absolute inset-0"
            style={{ pointerEvents: placedSigs.length > 0 ? "auto" : "none" }}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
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
                {/* Confirm button - always visible */}
                {!isConfirmed && (
                  <button
                    onClick={() => confirmSignature(sig.id)}
                    className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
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
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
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
          </div> {/* end signature overlay */}
        </div>   {/* end paper sheet */}
      </div>     {/* end paperWrapperRef */}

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
        <AttachmentPreviews attachments={attachments} onReplaceAttachment={onReplaceAttachment} />
      )}
    </div>
  );
});

DelegaPreview.displayName = "DelegaPreview";

export { DelegaPreview };
export type { DelegaPreviewProps, PlacedSignature };
export default DelegaPreview;
