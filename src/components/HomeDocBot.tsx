import { useState, useRef, useCallback, useEffect } from "react";
import { Send, Loader2, Globe, ChevronRight, Sparkles, Download, PenLine } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { getModulesById, type OfficialModule } from "@/data/officialModules";
import { useDocBotNav } from "@/contexts/DocBotNavContext";

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/document-assistant`;

/** Estrae gli ID modulo dal testo tipo [MODULO:id1,id2] e li rimuove dal testo */
function extractModuleIds(text: string): { clean: string; ids: string[] } {
  const ids: string[] = [];
  const clean = text.replace(/\[MODULO:([^\]]+)\]/g, (_, raw: string) => {
    raw.split(",").forEach((id) => ids.push(id.trim()));
    return "";
  }).trim();
  return { clean, ids };
}

const QUICK = [
  "Permesso di soggiorno",
  "Visto USA",
  "Apostille",
  "Visto Arabia Saudita",
];

const HomeDocBot = () => {
  const navigate = useNavigate();
  const { registerHomeAsk } = useDocBotNav();
  const [input, setInput] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [suggestedModules, setSuggestedModules] = useState<OfficialModule[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const askingRef = useRef(false);

  const ask = useCallback(async (text: string) => {
    if (!text.trim() || askingRef.current) return;
    askingRef.current = true;
    setQuestion(text);
    setAnswer(null);
    setSuggestedModules([]);
    setInput("");
    setIsLoading(true);

    let accumulated = "";

    try {
      try {
        const resp = await fetch(CHAT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({ messages: [{ role: "user", content: text }] }),
        });

        if (!resp.ok || !resp.body) throw new Error("Errore di rete");

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let done = false;

        while (!done) {
          const { done: d, value } = await reader.read();
          if (d) break;
          buf += decoder.decode(value, { stream: true });

          let idx: number;
          while ((idx = buf.indexOf("\n")) !== -1) {
            let line = buf.slice(0, idx);
            buf = buf.slice(idx + 1);
            if (line.endsWith("\r")) line = line.slice(0, -1);
            if (!line.startsWith("data: ")) continue;
            const json = line.slice(6).trim();
            if (json === "[DONE]") { done = true; break; }
            try {
              const parsed = JSON.parse(json);
              const chunk = parsed.choices?.[0]?.delta?.content as string | undefined;
              if (chunk) {
                accumulated += chunk;
                const { clean } = extractModuleIds(accumulated);
                setAnswer(clean);
              }
            } catch { /* ignore */ }
          }
        }
      } catch {
        setAnswer("Mi dispiace, c'è stato un errore. Riprova o vai alla chat completa.");
      }

      const { ids } = extractModuleIds(accumulated);
      if (ids.length > 0) setSuggestedModules(getModulesById(ids));
    } finally {
      setIsLoading(false);
      askingRef.current = false;
    }
  }, []);

  useEffect(() => {
    registerHomeAsk(ask);
    return () => registerHomeAsk(null);
  }, [registerHomeAsk, ask]);

  return (
    <div id="home-docbot" className="w-full max-w-xl mx-auto px-2 mb-6 sm:mb-8 scroll-mt-28">
      {/* Header */}
      <div className="flex items-center justify-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
          <Globe className="w-3.5 h-3.5 text-primary" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Non sai cosa ti serve?{" "}
          <span className="text-primary">Chiedimi!</span>
        </p>
        <Sparkles className="w-3.5 h-3.5 text-primary/60" />
      </div>

      {/* Card */}
      <div className="bg-card/70 backdrop-blur-md border border-border/60 rounded-2xl overflow-hidden shadow-lg">
        {/* Answer area */}
        {(question || isLoading) && (
          <div className="px-4 pt-4 pb-2 space-y-2">
            {question && (
              <div className="flex justify-end">
                <span className="bg-primary text-primary-foreground text-xs rounded-2xl rounded-br-sm px-3 py-1.5 max-w-[85%] text-left">
                  {question}
                </span>
              </div>
            )}
            {isLoading && !answer && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="text-xs">Cerco informazioni...</span>
              </div>
            )}
            {answer && (
              <div className="text-xs text-foreground bg-muted/50 rounded-xl rounded-bl-sm px-3 py-2 max-h-40 overflow-y-auto">
                <div className="prose prose-xs max-w-none dark:prose-invert [&>p]:my-0.5 [&>ul]:my-1 [&>ul>li]:my-0 [&>strong]:text-foreground">
                  <ReactMarkdown>{answer}</ReactMarkdown>
                </div>
              </div>
            )}
            {/* Moduli suggeriti */}
            {suggestedModules.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-primary flex items-center gap-1">
                  <Download className="w-3 h-3" /> Moduli disponibili:
                </p>
                {suggestedModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="bg-primary/5 border border-primary/20 rounded-xl px-3 py-2 flex items-center gap-2"
                  >
                    <span className="text-base shrink-0">{mod.emoji}</span>
                    <span className="text-[11px] text-foreground font-medium flex-1 leading-tight">
                      {mod.name}
                    </span>
                    <div className="flex gap-1 shrink-0">
                      {mod.canSign && (
                        <button
                          onClick={() => navigate("/sign")}
                          className="text-[10px] bg-primary text-primary-foreground px-2 py-1 rounded-lg flex items-center gap-0.5 hover:bg-primary/90"
                        >
                          <PenLine className="w-2.5 h-2.5" /> Firma
                        </button>
                      )}
                      <button
                        onClick={() => window.open(mod.pdfUrl ?? mod.officialUrl, "_blank", "noopener")}
                        className="text-[10px] border border-border text-muted-foreground px-2 py-1 rounded-lg flex items-center gap-0.5 hover:text-foreground"
                      >
                        <Download className="w-2.5 h-2.5" /> PDF
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => navigate("/moduli")}
                  className="text-[11px] text-primary hover:underline flex items-center gap-0.5 mt-1"
                >
                  Vedi tutti i moduli <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}

            {answer && (
              <div className="flex justify-end">
                <button
                  onClick={() => navigate("/assistente-documenti")}
                  className="text-[11px] text-primary hover:underline flex items-center gap-0.5"
                >
                  Continua la chat <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Input */}
        <div className="flex items-center gap-2 px-3 py-2.5 border-t border-border/40">
          <input
            id="home-docbot-input"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask(input)}
            placeholder="Es: Che documenti servono per la Cina?"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none min-w-0"
            disabled={isLoading}
          />
          <button
            onClick={() => ask(input)}
            disabled={!input.trim() || isLoading}
            className="shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center disabled:opacity-40 transition-opacity"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 text-primary-foreground animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5 text-primary-foreground" />
            )}
          </button>
        </div>

        {/* Quick chips */}
        {!question && (
          <div className="flex flex-wrap gap-1.5 px-3 pb-3">
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => ask(q)}
                className="text-[11px] bg-secondary text-secondary-foreground px-2.5 py-1 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Link to full page */}
      <div className="text-center mt-2">
        <button
          onClick={() => navigate("/assistente-documenti")}
          className="text-[11px] text-muted-foreground hover:text-primary transition-colors flex items-center gap-1 mx-auto"
        >
          <Globe className="w-3 h-3" />
          Apri chat completa · 100+ paesi
        </button>
      </div>
    </div>
  );
};

export default HomeDocBot;
