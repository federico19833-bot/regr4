import { createContext, useCallback, useContext, useRef, type ReactNode } from "react";

type AskFn = (text: string) => void;

type DocBotNavContextValue = {
  /** Registra la funzione ask di HomeDocBot (solo sulla home) */
  registerHomeAsk: (fn: AskFn | null) => void;
  /** Invia una domanda dalla barra in alto: risponde subito nella home se registrato */
  askFromNavBar: (text: string) => void;
};

const DocBotNavContext = createContext<DocBotNavContextValue | null>(null);

export function DocBotNavProvider({ children }: { children: ReactNode }) {
  const askRef = useRef<AskFn | null>(null);

  const registerHomeAsk = useCallback((fn: AskFn | null) => {
    askRef.current = fn;
  }, []);

  const askFromNavBar = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    askRef.current?.(t);
  }, []);

  return (
    <DocBotNavContext.Provider value={{ registerHomeAsk, askFromNavBar }}>
      {children}
    </DocBotNavContext.Provider>
  );
}

export function useDocBotNav(): DocBotNavContextValue {
  const ctx = useContext(DocBotNavContext);
  if (!ctx) {
    throw new Error("useDocBotNav must be used within DocBotNavProvider");
  }
  return ctx;
}
