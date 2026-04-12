import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search, Download, PenLine, ExternalLink, BookOpen } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  OFFICIAL_MODULES,
  MODULE_CATEGORIES,
  searchModules,
  type OfficialModule,
} from "@/data/officialModules";

const ModuleCard = ({ mod }: { mod: OfficialModule }) => {
  const navigate = useNavigate();

  const handleSign = () => {
    if (mod.pdfUrl) {
      navigate("/sign", { state: { remoteUrl: mod.pdfUrl, fileName: mod.name } });
    } else {
      window.open(mod.officialUrl, "_blank", "noopener");
    }
  };

  const handleDownload = () => {
    if (mod.pdfUrl) {
      window.open(mod.pdfUrl, "_blank", "noopener");
    } else {
      window.open(mod.officialUrl, "_blank", "noopener");
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 hover:border-primary/40 transition-colors">
      {/* Header */}
      <div className="flex items-start gap-3">
        <span className="text-2xl shrink-0 mt-0.5">{mod.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-sm">{mod.countryFlag}</span>
            <span className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
              {mod.category}
            </span>
          </div>
          <h3 className="font-semibold text-sm text-foreground leading-tight">{mod.name}</h3>
        </div>
      </div>

      {/* Description */}
      <p className="text-xs text-muted-foreground leading-relaxed flex-1">{mod.description}</p>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1 border-t border-border/50">
        {mod.canSign && (
          <Button
            size="sm"
            className="gap-1.5 text-xs h-8 flex-1"
            onClick={handleSign}
          >
            <PenLine className="w-3.5 h-3.5" />
            Firma nell'app
          </Button>
        )}
        <Button
          size="sm"
          variant={mod.canSign ? "outline" : "default"}
          className="gap-1.5 text-xs h-8 flex-1"
          onClick={handleDownload}
        >
          {mod.pdfUrl ? (
            <><Download className="w-3.5 h-3.5" /> Scarica PDF</>
          ) : (
            <><ExternalLink className="w-3.5 h-3.5" /> Fonte ufficiale</>
          )}
        </Button>
        {mod.pdfUrl && (
          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-xs h-8 px-2"
            title="Apri fonte ufficiale"
            onClick={() => window.open(mod.officialUrl, "_blank", "noopener")}
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
};

const ModuliPage = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Tutte");

  const results = useMemo(
    () => searchModules(query, activeCategory),
    [query, activeCategory]
  );

  const countByCategory = useMemo(() => {
    const map: Record<string, number> = { Tutte: OFFICIAL_MODULES.length };
    OFFICIAL_MODULES.forEach((m) => {
      map[m.category] = (map[m.category] ?? 0) + 1;
    });
    return map;
  }, []);

  return (
    <div className="min-h-screen pb-24 pt-12 sm:pt-14">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6">

        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <BookOpen className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground leading-tight">
              Libreria Moduli Ufficiali
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {OFFICIAL_MODULES.length} moduli · scarica, firma o accedi alla fonte ufficiale
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca per nome, paese, parola chiave... (es: permesso, visto, autocertificazione)"
            className="pl-9 h-11 text-sm"
          />
        </div>

        {/* Category pills */}
        <div className="flex flex-wrap gap-2">
          {MODULE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors border ${
                activeCategory === cat
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {cat}
              <span className="ml-1.5 opacity-60">{countByCategory[cat] ?? 0}</span>
            </button>
          ))}
        </div>

        {/* Results count */}
        {query || activeCategory !== "Tutte" ? (
          <p className="text-xs text-muted-foreground">
            {results.length} risultat{results.length === 1 ? "o" : "i"}
            {query && <> per <span className="font-medium text-foreground">"{query}"</span></>}
          </p>
        ) : null}

        {/* Grid */}
        {results.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {results.map((mod) => (
              <ModuleCard key={mod.id} mod={mod} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">Nessun modulo trovato</p>
            <p className="text-sm mt-1">Prova con un termine diverso o cambia categoria</p>
          </div>
        )}

        {/* Footer note */}
        <p className="text-[11px] text-muted-foreground text-center pt-4 border-t border-border">
          I moduli sono collegati alle fonti ufficiali (Polizia di Stato, Agenzia delle Entrate, INPS, Commissione Europea, ecc.).
          Verifica sempre che i requisiti siano aggiornati prima di presentarli.
        </p>
      </div>
    </div>
  );
};

export default ModuliPage;
