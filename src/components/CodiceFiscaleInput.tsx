import { useState, useEffect, useRef, useCallback } from "react";
import { Calculator, CheckCircle2, XCircle, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculateCF, validateCF, searchComune, type Comune } from "@/lib/codiceFiscale";

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  label?: string;
}

interface CalcForm {
  nome: string;
  cognome: string;
  giorno: string;
  mese: string;
  anno: string;
  sesso: "M" | "F";
  comune: string;
  codiceCatastale: string;
}

const MONTHS = [
  "Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno",
  "Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre",
];

export default function CodiceFiscaleInput({ value, onChange, placeholder, label }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CalcForm>({
    nome: "", cognome: "", giorno: "", mese: "1", anno: "",
    sesso: "M", comune: "", codiceCatastale: "",
  });
  const [comuniSuggestions, setComuniSuggestions] = useState<Comune[]>([]);
  const [loadingComuni, setLoadingComuni] = useState(false);
  const [calcResult, setCalcResult] = useState("");
  const [calcError, setCalcError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Validation state
  const isValid = value.length === 16 && validateCF(value);
  const isInvalid = value.length === 16 && !validateCF(value);

  const setField = (k: keyof CalcForm, v: string) =>
    setForm((prev) => ({ ...prev, [k]: v }));

  // Comune search with debounce
  const handleComuneSearch = useCallback((q: string) => {
    setField("comune", q);
    setField("codiceCatastale", "");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.length < 2) { setComuniSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      setLoadingComuni(true);
      const results = await searchComune(q);
      setComuniSuggestions(results);
      setLoadingComuni(false);
    }, 350);
  }, []);

  const selectComune = (c: Comune) => {
    setForm((prev) => ({ ...prev, comune: `${c.nome} (${c.provincia})`, codiceCatastale: c.codiceCatastale }));
    setComuniSuggestions([]);
  };

  const handleCalculate = () => {
    setCalcError("");
    if (!form.nome || !form.cognome || !form.giorno || !form.anno) {
      setCalcError("Compila almeno: nome, cognome, giorno, mese, anno di nascita.");
      return;
    }
    if (!form.codiceCatastale) {
      setCalcError("Seleziona il comune di nascita dall'elenco per ottenere il codice catastale.");
      return;
    }
    try {
      const giorno = form.giorno.padStart(2, "0");
      const mese = String(parseInt(form.mese)).padStart(2, "0");
      const cf = calculateCF({
        nome: form.nome,
        cognome: form.cognome,
        dataNascita: `${giorno}/${mese}/${form.anno}`,
        sesso: form.sesso,
        codiceCatastale: form.codiceCatastale,
      });
      setCalcResult(cf);
    } catch {
      setCalcError("Impossibile calcolare il codice fiscale. Verifica i dati inseriti.");
    }
  };

  const applyResult = () => {
    onChange(calcResult.toUpperCase());
    setOpen(false);
    setCalcResult("");
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="space-y-1">
      {label && <Label className="text-sm font-medium">{label}</Label>}

      {/* Main input row */}
      <div className="flex gap-2 items-center">
        <div className="relative flex-1">
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            placeholder={placeholder ?? "Codice fiscale"}
            maxLength={16}
            className={`pr-8 font-mono tracking-wide ${isValid ? "border-green-500 focus-visible:ring-green-500" : isInvalid ? "border-red-500 focus-visible:ring-red-500" : ""}`}
          />
          {/* Validation icon */}
          <span className="absolute right-2 top-1/2 -translate-y-1/2">
            {isValid && <CheckCircle2 className="w-4 h-4 text-green-500" />}
            {isInvalid && <XCircle className="w-4 h-4 text-red-500" />}
          </span>
        </div>

        {/* Calculator button */}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setOpen((o) => !o)}
          title="Calcola codice fiscale"
          className="shrink-0"
        >
          <Calculator className="w-4 h-4" />
        </Button>
      </div>

      {/* Validation message */}
      {isInvalid && (
        <p className="text-xs text-red-500">Codice fiscale non valido — controlla i dati.</p>
      )}
      {isValid && (
        <p className="text-xs text-green-600">Codice fiscale valido ✓</p>
      )}

      {/* Calculator panel */}
      {open && (
        <div
          ref={panelRef}
          className="mt-1 border border-border rounded-xl bg-card shadow-lg p-4 space-y-3 z-50"
        >
          <p className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Calculator className="w-4 h-4 text-primary" />
            Calcolatore codice fiscale
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Cognome *</Label>
              <Input
                value={form.cognome}
                onChange={(e) => setField("cognome", e.target.value)}
                placeholder="Rossi"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nome *</Label>
              <Input
                value={form.nome}
                onChange={(e) => setField("nome", e.target.value)}
                placeholder="Mario"
                className="h-8 text-sm"
              />
            </div>
          </div>

          {/* Birth date */}
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Giorno *</Label>
              <Input
                value={form.giorno}
                onChange={(e) => setField("giorno", e.target.value.replace(/\D/g, ""))}
                placeholder="01"
                maxLength={2}
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Mese *</Label>
              <div className="relative">
                <select
                  value={form.mese}
                  onChange={(e) => setField("mese", e.target.value)}
                  className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm appearance-none pr-6"
                >
                  {MONTHS.map((m, i) => (
                    <option key={i} value={i + 1}>{m}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Anno *</Label>
              <Input
                value={form.anno}
                onChange={(e) => setField("anno", e.target.value.replace(/\D/g, ""))}
                placeholder="1980"
                maxLength={4}
                className="h-8 text-sm"
              />
            </div>
          </div>

          {/* Sex */}
          <div className="space-y-1">
            <Label className="text-xs">Sesso *</Label>
            <div className="flex gap-2">
              {(["M", "F"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setField("sesso", s)}
                  className={`flex-1 h-8 rounded-md border text-sm font-medium transition-colors ${form.sesso === s ? "bg-primary text-primary-foreground border-primary" : "bg-background border-input hover:bg-muted"}`}
                >
                  {s === "M" ? "Maschio" : "Femmina"}
                </button>
              ))}
            </div>
          </div>

          {/* Comune */}
          <div className="space-y-1 relative">
            <Label className="text-xs">Comune di nascita *</Label>
            <div className="relative">
              <Input
                value={form.comune}
                onChange={(e) => handleComuneSearch(e.target.value)}
                placeholder="Cerca comune..."
                className="h-8 text-sm pr-6"
              />
              {loadingComuni && (
                <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 animate-spin text-muted-foreground" />
              )}
            </div>
            {comuniSuggestions.length > 0 && (
              <div className="absolute z-50 w-full bg-card border border-border rounded-lg shadow-lg overflow-hidden">
                {comuniSuggestions.map((c) => (
                  <button
                    key={c.codiceCatastale}
                    type="button"
                    onMouseDown={() => selectComune(c)}
                    className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted flex justify-between items-center"
                  >
                    <span>{c.nome} ({c.provincia})</span>
                    <span className="text-xs text-muted-foreground font-mono">{c.codiceCatastale}</span>
                  </button>
                ))}
              </div>
            )}
            {form.codiceCatastale && (
              <p className="text-xs text-muted-foreground">
                Codice catastale: <span className="font-mono font-semibold">{form.codiceCatastale}</span>
              </p>
            )}
          </div>

          {calcError && <p className="text-xs text-red-500">{calcError}</p>}

          {/* Result */}
          {calcResult && (
            <div className="bg-primary/10 border border-primary/20 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="font-mono font-bold text-primary tracking-widest">{calcResult}</span>
              <Button size="sm" onClick={applyResult} className="h-7 text-xs">
                Usa questo CF
              </Button>
            </div>
          )}

          <Button
            type="button"
            onClick={handleCalculate}
            className="w-full gap-2"
            size="sm"
          >
            <Calculator className="w-4 h-4" />
            Calcola codice fiscale
          </Button>
        </div>
      )}
    </div>
  );
}
