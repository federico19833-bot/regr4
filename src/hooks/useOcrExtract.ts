import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
};

export const useOcrExtract = () => {
  const [extracting, setExtracting] = useState(false);

  const extractTextFromFile = async (file: File): Promise<string | null> => {
    setExtracting(true);
    try {
      const buffer = await file.arrayBuffer();
      const base64 = arrayBufferToBase64(buffer);

      // Limite indicativo per le Edge Functions (6MB payload base64)
      if (base64.length > 6 * 1024 * 1024) {
        throw new Error("413: Immagine troppo grande. Prova a ridurla o usa un'altra foto.");
      }

      const { data, error } = await supabase.functions.invoke("ocr-extract", {
        body: { imageBase64: base64, mimeType: file.type },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const text = data?.text || "";
      if (!text) {
        toast.info("Nessun testo trovato nell'immagine");
        return null;
      }
      toast.success("Testo estratto con successo!");
      return text;
    } catch (err) {
      console.error("OCR error:", err);
      const message = err instanceof Error ? err.message : "Errore sconosciuto";
      if (message.includes("404")) {
        toast.error("OCR non disponibile: funzione Supabase 'ocr-extract' non trovata.");
      } else if (
        message.toLowerCase().includes("not configured") ||
        message.toLowerCase().includes("ocr key missing")
      ) {
        toast.error("OCR non configurato: imposta OCR_SPACE_API_KEY (o LOVABLE_API_KEY) su Supabase.");
      } else if (message.includes("413")) {
        toast.error("File troppo grande per OCR. Prova con un'immagine piu piccola.");
      } else {
        toast.error(`Errore OCR: ${message}`);
      }
      return null;
    } finally {
      setExtracting(false);
    }
  };

  return { extractTextFromFile, extracting };
};
