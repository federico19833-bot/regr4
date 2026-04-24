import { useState, useRef, useEffect } from "react";
import { ArrowLeft, Send, Loader2, Bot, User, Globe, FileText, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useNavigate, useLocation } from "react-router-dom";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/document-assistant`;

const CATEGORIES = [
  {
    icon: "🇮🇹",
    label: "Permesso di soggiorno",
    questions: [
      "Che documenti servono per il permesso di soggiorno per lavoro?",
      "Come faccio a rinnovare il permesso di soggiorno?",
      "Cosa serve per il permesso di soggiorno per ricongiungimento familiare?",
      "Quanto costa il kit postale per il permesso di soggiorno?",
    ],
  },
  {
    icon: "✈️",
    label: "Visti per paese",
    questions: [
      "Che documenti servono per andare in Arabia Saudita?",
      "Come si fa il visto per gli USA?",
      "Serve il visto per la Cina?",
      "Documenti per andare in Australia?",
    ],
  },
  {
    icon: "📄",
    label: "Documenti per stranieri",
    questions: [
      "Come ottengo il codice fiscale come straniero?",
      "Documenti per iscriversi al medico di base?",
      "Come convertire la patente straniera in Italia?",
      "Cosa serve per la tessera sanitaria?",
    ],
  },
  {
    icon: "👨‍👩‍👧",
    label: "Famiglia e minori",
    questions: [
      "Un minore può viaggiare con un solo genitore?",
      "Cosa serve per il ricongiungimento familiare?",
      "Documenti per far venire il coniuge in Italia?",
      "Come si fa l'assenso all'espatrio per minori?",
    ],
  },
  {
    icon: "📜",
    label: "Apostille e traduzioni",
    questions: [
      "Cos'è l'apostille e quando serve?",
      "Come si ottiene l'apostille in Italia?",
      "Devo far tradurre il mio documento straniero?",
      "Come legalizzare un documento estero?",
    ],
  },
  {
    icon: "🌍",
    label: "Schengen / UE",
    questions: [
      "Cosa serve per il visto Schengen?",
      "Quali documenti servono per entrare in Europa?",
      "Quanto deve essere valido il passaporto per Schengen?",
      "Quanta assicurazione serve per il visto Schengen?",
    ],
  },
];

const DocumentAssistantPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const didAutoSend = useRef(false);

  const isWelcomeScreen = messages.length === 0;

  // Auto-send query when opened with navigation state (e.g. deep link)
  useEffect(() => {
    const state = location.state as { initialQuery?: string } | null;
    if (state?.initialQuery && !didAutoSend.current) {
      didAutoSend.current = true;
      sendMessage(state.initialQuery);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    let assistantSoFar = "";

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "Errore di rete");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantSoFar += content;
              const snapshot = assistantSoFar;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant" && prev.length > 1 && prev[prev.length - 2]?.role === "user") {
                  return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: snapshot } : m));
                }
                return [...prev, { role: "assistant", content: snapshot }];
              });
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Mi dispiace, si è verificato un errore. Riprova tra poco." },
      ]);
    }

    setIsLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const resetChat = () => {
    setMessages([]);
    setSelectedCategory(null);
    setInput("");
  };

  return (
    <div className="flex flex-col min-h-screen pb-16 pt-nav">
      {/* Header */}
      <div className="sticky top-nav z-30 bg-background/80 backdrop-blur-xl border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/")} className="-ml-2">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-foreground leading-tight">DOCBOT</p>
            <p className="text-[11px] text-muted-foreground truncate">Esperto in documenti e visti · 100+ paesi</p>
          </div>
        </div>
        {!isWelcomeScreen && (
          <Button variant="ghost" size="icon" onClick={resetChat} className="shrink-0">
            <RotateCcw className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Welcome screen */}
      {isWelcomeScreen ? (
        <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
          {/* Hero */}
          <div className="text-center space-y-3 py-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
              <Globe className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-xl font-bold text-foreground">DOCBOT</h1>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              Chiedi qualsiasi cosa su documenti, visti, permessi di soggiorno e pratiche burocratiche.
              Rispondo su <strong>oltre 100 paesi</strong>, 24 ore su 24.
            </p>
          </div>

          {/* Esempi rapidi */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-1">Domande frequenti</p>
            <div className="space-y-2">
              {[
                { q: "Cosa serve per il permesso di soggiorno?", icon: "📋" },
                { q: "Documenti per andare in Arabia Saudita?", icon: "🇸🇦" },
                { q: "Visto per gli USA: come funziona l'ESTA?", icon: "🇺🇸" },
                { q: "Apostille: cos'è e dove si richiede?", icon: "📜" },
              ].map(({ q, icon }) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="w-full flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3 text-left hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  <span className="text-lg shrink-0">{icon}</span>
                  <span className="text-sm text-foreground">{q}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Categorie */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-1">Categorie</p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat, i) => (
                <button
                  key={cat.label}
                  onClick={() => setSelectedCategory(selectedCategory === i ? null : i)}
                  className={`flex flex-col items-start gap-1.5 bg-card border rounded-xl p-3 text-left transition-colors ${
                    selectedCategory === i
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="text-xl">{cat.icon}</span>
                  <span className="text-xs font-medium text-foreground leading-tight">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Domande categoria selezionata */}
          {selectedCategory !== null && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
              <p className="text-xs font-medium text-muted-foreground px-1">
                {CATEGORIES[selectedCategory].icon} {CATEGORIES[selectedCategory].label}
              </p>
              {CATEGORIES[selectedCategory].questions.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="w-full flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3 text-left hover:border-primary/50 hover:bg-primary/5 transition-colors"
                >
                  <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-sm text-foreground">{q}</span>
                </button>
              ))}
            </div>
          )}

          <div className="text-center py-2">
            <p className="text-[11px] text-muted-foreground">
              Le informazioni sono basate su normative reali aggiornate. Verifica sempre con le fonti ufficiali prima di procedere.
            </p>
          </div>
        </div>
      ) : (
        /* Chat screen */
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-card border border-border text-foreground rounded-bl-md"
                }`}
              >
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none dark:prose-invert [&>p]:my-1 [&>ul]:my-1.5 [&>ol]:my-1.5 [&>ul>li]:my-0.5 [&>ol>li]:my-0.5 [&>h3]:text-sm [&>h3]:font-semibold [&>h3]:mt-2 [&>h3]:mb-1 [&>strong]:text-foreground">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  msg.content
                )}
              </div>
              {msg.role === "user" && (
                <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-muted-foreground" />
                </div>
              )}
            </div>
          ))}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-2.5">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-3.5 py-2.5">
                <div className="flex gap-1 items-center h-5">
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Input bar */}
      <div className="sticky bottom-16 bg-background/80 backdrop-blur-xl border-t border-border px-3 py-3">
        <form onSubmit={handleSubmit} className="flex gap-2 max-w-2xl mx-auto">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Chiedi un documento"
            className="text-sm h-10 flex-1"
            disabled={isLoading}
          />
          <Button
            type="submit"
            size="icon"
            className="h-10 w-10 shrink-0"
            disabled={!input.trim() || isLoading}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
        <p className="text-center text-[10px] text-muted-foreground mt-1.5">
          Verifica sempre le informazioni con le fonti ufficiali prima di procedere
        </p>
      </div>
    </div>
  );
};

export default DocumentAssistantPage;
