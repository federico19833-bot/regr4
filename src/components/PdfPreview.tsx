import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import {
  renderPdfPagesFromFile,
  type RenderedPdfPage,
} from "@/lib/pdf-preview";

interface PdfPreviewProps {
  file: File;
  className?: string;
  pageClassName?: string;
  selectedPage?: number | null;
  onPageSelect?: (pageIndex: number) => void;
  renderPageOverlay?: (pageIndex: number, page: RenderedPdfPage) => React.ReactNode;
}

const PdfPreview = ({
  file,
  className,
  pageClassName,
  selectedPage,
  onPageSelect,
  renderPageOverlay,
}: PdfPreviewProps) => {
  const [pages, setPages] = useState<RenderedPdfPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError(null);
    setPages([]);

    renderPdfPagesFromFile(file)
      .then((renderedPages) => {
        if (active) {
          setPages(renderedPages);
        }
      })
      .catch(() => {
        if (active) {
          setError("Impossibile mostrare il PDF");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [file]);

  if (loading) {
    return (
      <div className={className ?? "space-y-3"}>
        <div className="rounded-xl border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
          Caricamento PDF...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={className ?? "space-y-3"}>
        <div className="rounded-xl border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className={className ?? "space-y-3"}>
      {pages.map((page, pageIndex) => {
        const isSelected = selectedPage === pageIndex;
        const clickable = Boolean(onPageSelect);

        return (
          <div
            key={`${file.name}-${page.pageNumber}`}
            role={clickable ? "button" : undefined}
            tabIndex={clickable ? 0 : -1}
            onClick={() => onPageSelect?.(pageIndex)}
            onKeyDown={(event) => {
              if (!clickable) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onPageSelect?.(pageIndex);
              }
            }}
            className={`overflow-hidden rounded-xl border bg-background shadow-sm ${
              isSelected ? "border-primary ring-2 ring-primary/30" : "border-border"
            } ${clickable ? "cursor-pointer" : ""} ${pageClassName ?? ""}`}
          >
            <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              <span>Pagina {page.pageNumber}</span>
            </div>
            <div className="relative">
              <img
                src={page.dataUrl}
                alt={`Anteprima PDF pagina ${page.pageNumber}`}
                className="block w-full h-auto"
              />
              {renderPageOverlay?.(pageIndex, page)}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PdfPreview;
