import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export type CropNorm = { x: number; y: number; w: number; h: number };

const MIN_FRAC = 0.06;
const STEP = 0.008;
const STEP_SHIFT = 0.025;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type HitKind = "move" | "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

const finalize = (nx: number, ny: number, nw: number, nh: number): CropNorm => {
  let w = Math.max(MIN_FRAC, nw);
  let h = Math.max(MIN_FRAC, nh);
  let x = clamp01(nx);
  let y = clamp01(ny);
  if (x + w > 1) {
    w = Math.max(MIN_FRAC, 1 - x);
  }
  if (y + h > 1) {
    h = Math.max(MIN_FRAC, 1 - y);
  }
  if (x + w > 1) x = Math.max(0, 1 - w);
  if (y + h > 1) y = Math.max(0, 1 - h);
  x = clamp01(x);
  y = clamp01(y);
  w = Math.max(MIN_FRAC, Math.min(w, 1 - x));
  h = Math.max(MIN_FRAC, Math.min(h, 1 - y));
  return { x, y, w, h };
};

const hitTest = (clientX: number, clientY: number, rect: DOMRect, n: CropNorm): HitKind | null => {
  const cw = rect.width;
  const ch = rect.height;
  const l = rect.left + n.x * cw;
  const t = rect.top + n.y * ch;
  const r = l + n.w * cw;
  const b = t + n.h * ch;
  const th = Math.max(10, Math.min(24, 0.045 * Math.min(cw, ch)));

  if (clientX < l || clientX > r || clientY < t || clientY > b) return null;

  const onN = clientY <= t + th;
  const onS = clientY >= b - th;
  const onW = clientX <= l + th;
  const onE = clientX >= r - th;

  if (onN && onW) return "nw";
  if (onN && onE) return "ne";
  if (onS && onW) return "sw";
  if (onS && onE) return "se";
  if (onN) return "n";
  if (onS) return "s";
  if (onW) return "w";
  if (onE) return "e";
  return "move";
};

const cursorFor = (k: HitKind | null) => {
  if (!k) return "default";
  const map: Record<HitKind, string> = {
    move: "move",
    n: "ns-resize",
    s: "ns-resize",
    e: "ew-resize",
    w: "ew-resize",
    nw: "nwse-resize",
    se: "nwse-resize",
    ne: "nesw-resize",
    sw: "nesw-resize",
  };
  return map[k];
};

const applyDrag = (s: CropNorm, kind: HitKind, dx: number, dy: number): CropNorm => {
  const { x, y, w, h } = s;
  switch (kind) {
    case "move": {
      const nx = clamp01(x + dx);
      const ny = clamp01(y + dy);
      return finalize(Math.min(nx, 1 - w), Math.min(ny, 1 - h), w, h);
    }
    case "e":
      return finalize(x, y, w + dx, h);
    case "w":
      return finalize(x + dx, y, w - dx, h);
    case "n":
      return finalize(x, y + dy, w, h - dy);
    case "s":
      return finalize(x, y, w, h + dy);
    case "nw":
      return finalize(x + dx, y + dy, w - dx, h - dy);
    case "ne":
      return finalize(x, y + dy, w + dx, h - dy);
    case "sw":
      return finalize(x + dx, y, w - dx, h + dy);
    case "se":
      return finalize(x, y, w + dx, h + dy);
    default:
      return s;
  }
};

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });

interface ImageCropFrameProps {
  previewUrl: string;
  file: File;
  imageAlt?: string;
  onConfirm: (croppedFile: File) => void;
  onCancel: () => void;
}

const ImageCropFrame = ({ previewUrl, file, imageAlt = "", onConfirm, onCancel }: ImageCropFrameProps) => {
  const [norm, setNorm] = useState<CropNorm>({ x: 0, y: 0, w: 1, h: 1 });
  const [applying, setApplying] = useState(false);
  const [hoverKind, setHoverKind] = useState<HitKind | null>(null);
  const [dragKind, setDragKind] = useState<HitKind | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ kind: HitKind; startClient: { x: number; y: number }; start: CropNorm } | null>(null);
  const normRef = useRef(norm);
  normRef.current = norm;

  const applyKey = useCallback(
    (key: string, shift: boolean) => {
      const step = shift ? STEP_SHIFT : STEP;
      setNorm((prev) => {
        let { x, y, w, h } = prev;
        const minW = MIN_FRAC;
        const minH = MIN_FRAC;

        const trimLeft = () => {
          const d = Math.min(step, w - minW);
          x += d;
          w -= d;
        };
        const trimRight = () => {
          w = Math.max(minW, w - step);
        };
        const trimTop = () => {
          const d = Math.min(step, h - minH);
          y += d;
          h -= d;
        };
        const trimBottom = () => {
          h = Math.max(minH, h - step);
        };
        const growLeft = () => {
          const d = Math.min(step, x);
          x -= d;
          w += d;
        };
        const growRight = () => {
          const d = Math.min(step, 1 - (x + w));
          w += d;
        };
        const growTop = () => {
          const d = Math.min(step, y);
          y -= d;
          h += d;
        };
        const growBottom = () => {
          const d = Math.min(step, 1 - (y + h));
          h += d;
        };

        if (shift) {
          switch (key) {
            case "ArrowLeft":
              growLeft();
              break;
            case "ArrowRight":
              growRight();
              break;
            case "ArrowUp":
              growTop();
              break;
            case "ArrowDown":
              growBottom();
              break;
            default:
              return prev;
          }
        } else {
          switch (key) {
            case "ArrowLeft":
              trimLeft();
              break;
            case "ArrowRight":
              trimRight();
              break;
            case "ArrowUp":
              trimTop();
              break;
            case "ArrowDown":
              trimBottom();
              break;
            default:
              return prev;
          }
        }

        return finalize(x, y, w, h);
      });
    },
    [],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      applyKey(e.key, e.shiftKey);
    },
    [applyKey],
  );

  const handleConfirm = async () => {
    setApplying(true);
    try {
      const img = await loadImage(previewUrl);
      const sx = Math.round(norm.x * img.naturalWidth);
      const sy = Math.round(norm.y * img.naturalHeight);
      const sw = Math.max(1, Math.round(norm.w * img.naturalWidth));
      const sh = Math.max(1, Math.round(norm.h * img.naturalHeight));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas non disponibile");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, sw, sh);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
      if (!blob) throw new Error("Impossibile creare immagine");

      const stem = file.name.includes(".") ? file.name.slice(0, file.name.lastIndexOf(".")) : file.name;
      const base = stem.replace(/-ritagliata$/i, "");
      const croppedFile = new File([blob], `${base}.jpg`, { type: "image/jpeg" });
      onConfirm(croppedFile);
    } catch (err) {
      console.error(err);
      toast.error("Errore durante il ritaglio");
    } finally {
      setApplying(false);
    }
  };

  useEffect(() => {
    wrapRef.current?.focus();
  }, []);

  const onTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const kind = hitTest(e.clientX, e.clientY, rect, normRef.current);
    if (!kind) {
      wrapRef.current?.focus();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = {
      kind,
      startClient: { x: e.clientX, y: e.clientY },
      start: { ...normRef.current },
    };
    setDragKind(kind);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const onTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;

    if (dragRef.current) {
      const cw = Math.max(1, rect.width);
      const ch = Math.max(1, rect.height);
      const dx = (e.clientX - dragRef.current.startClient.x) / cw;
      const dy = (e.clientY - dragRef.current.startClient.y) / ch;
      setNorm(applyDrag(dragRef.current.start, dragRef.current.kind, dx, dy));
      return;
    }

    const k = hitTest(e.clientX, e.clientY, rect, normRef.current);
    setHoverKind(k);
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      setDragKind(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
  };

  const onTrackPointerLeave = () => {
    if (!dragRef.current) setHoverKind(null);
  };

  const px = norm.x * 100;
  const py = norm.y * 100;
  const pw = norm.w * 100;
  const ph = norm.h * 100;

  return (
    <div
      ref={wrapRef}
      data-crop-frame="true"
      role="group"
      aria-label="Ritaglio immagine"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        if (!(e.target as HTMLElement).closest("[data-crop-track]")) wrapRef.current?.focus();
      }}
      className="relative w-full max-w-full rounded-md border border-foreground/25 bg-white outline-none ring-2 ring-primary/30 ring-offset-2 ring-offset-background"
    >
      <img src={previewUrl} alt={imageAlt} className="w-full block select-none rounded-sm" draggable={false} />

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-0 right-0 top-0 bg-foreground/12" style={{ height: `${py}%` }} />
        <div className="absolute left-0 right-0 bottom-0 bg-foreground/12" style={{ height: `${100 - py - ph}%` }} />
        <div className="absolute left-0 bg-foreground/12" style={{ top: `${py}%`, height: `${ph}%`, width: `${px}%` }} />
        <div className="absolute right-0 bg-foreground/12" style={{ top: `${py}%`, height: `${ph}%`, width: `${100 - px - pw}%` }} />
        <div
          className="absolute box-border border-2 border-dashed border-foreground"
          style={{ left: `${px}%`, top: `${py}%`, width: `${pw}%`, height: `${ph}%` }}
        />
      </div>

      <div
        ref={trackRef}
        data-crop-track
        className="absolute inset-0 z-[5] touch-none"
        style={{ cursor: cursorFor(dragKind ?? hoverKind) }}
        onPointerDown={onTrackPointerDown}
        onPointerMove={onTrackPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={onTrackPointerLeave}
      />

      <p className="pointer-events-none absolute left-2 top-2 z-10 max-w-[min(100%,20rem)] rounded bg-background/85 px-2 py-1 text-[10px] leading-snug text-muted-foreground">
        Mouse: trascina dentro per spostare · dai bordi/angoli per ridimensionare · Frecce / Shift + frecce
      </p>

      <div className="absolute bottom-2 right-2 z-20 flex gap-1.5">
        <Button type="button" size="sm" variant="outline" className="h-8 text-xs bg-background/95" onClick={onCancel}>
          Annulla
        </Button>
        <Button type="button" size="sm" className="h-8 text-xs" onClick={handleConfirm} disabled={applying}>
          {applying ? "..." : "Applica"}
        </Button>
      </div>
    </div>
  );
};

export default ImageCropFrame;
