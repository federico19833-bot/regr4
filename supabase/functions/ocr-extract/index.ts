import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64 || !mimeType) {
      return new Response(
        JSON.stringify({ error: "imageBase64 and mimeType are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const OCR_SPACE_API_KEY = Deno.env.get("OCR_SPACE_API_KEY");
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!OCR_SPACE_API_KEY && !LOVABLE_API_KEY && !GEMINI_API_KEY) {
      throw new Error("OCR key missing. Configure OCR_SPACE_API_KEY, GEMINI_API_KEY or LOVABLE_API_KEY.");
    }

    // 1. Try OCR.space if configured
    if (OCR_SPACE_API_KEY) {
      try {
        const formData = new FormData();
        formData.append("apikey", OCR_SPACE_API_KEY);
        
        const byteCharacters = atob(imageBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mimeType });
        
        formData.append("file", blob, "image.png");
        formData.append("language", "ita");
        formData.append("isOverlayRequired", "false");
        formData.append("detectOrientation", "true");
        formData.append("scale", "true");
        formData.append("OCREngine", "1");

        const ocrResponse = await fetch("https://api.ocr.space/parse/image", {
          method: "POST",
          body: formData,
        });

        if (ocrResponse.ok) {
          const ocrData = await ocrResponse.json();
          if (!ocrData?.IsErroredOnProcessing) {
            const parsedText = ocrData?.ParsedResults?.[0]?.ParsedText?.trim() ?? "";
            return new Response(
              JSON.stringify({ text: parsedText }),
              { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
        }
      } catch (e) {
        console.error("OCR.space error, falling back to AI:", e);
      }
    }

    // 2. Try Gemini directly if configured
    if (GEMINI_API_KEY) {
      const OCR_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite"];
      const ocrBody = JSON.stringify({
        contents: [{
          parts: [
            { text: "Estrai tutto il testo leggibile da questa immagine. Restituisci solo il testo estratto, mantenendo la formattazione originale se possibile." },
            { inline_data: { mime_type: mimeType, data: imageBase64 } }
          ]
        }]
      });

      for (const model of OCR_MODELS) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: ocrBody }
        );

        if (response.ok) {
          const data = await response.json();
          const extractedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          return new Response(
            JSON.stringify({ text: extractedText }),
            { headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const errText = await response.text();
        console.error(`Gemini OCR error (${model}):`, response.status, errText);
        if (response.status !== 429 && response.status !== 503) break;
      }
    }

    // 3. Fallback to Lovable Gateway (original logic)
    if (LOVABLE_API_KEY) {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: "Sei un sistema OCR. Estrai tutto il testo visibile dall'immagine fornita. Restituisci SOLO il testo estratto, senza commenti, spiegazioni o formattazione aggiuntiva.",
            },
            {
              role: "user",
              content: [
                { type: "image_url", image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
                { type: "text", text: "Estrai tutto il testo da questa immagine." },
              ],
            },
          ],
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const extractedText = data.choices?.[0]?.message?.content?.trim() || "";
        return new Response(
          JSON.stringify({ text: extractedText }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    throw new Error("All OCR methods failed or were not configured correctly.");

  } catch (e) {
    console.error("OCR error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
