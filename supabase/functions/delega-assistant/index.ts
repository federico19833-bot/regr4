import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return new Response(JSON.stringify({ error: "messages array is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GEMINI_API_KEYS: string[] = [];
    const mainKey = Deno.env.get("GEMINI_API_KEY");
    if (mainKey) GEMINI_API_KEYS.push(mainKey);
    for (let i = 2; i <= 10; i++) {
      const k = Deno.env.get(`GEMINI_API_KEY_${i}`);
      if (k) GEMINI_API_KEYS.push(k);
    }
    if (GEMINI_API_KEYS.length === 0) throw new Error("GEMINI_API_KEY is not configured");

    const systemPrompt = `Sei un assistente legale italiano esperto in deleghe e documenti formali.
Il tuo compito è aiutare l'utente a compilare correttamente i campi di una delega.
Rispondi in modo chiaro, conciso e pratico. Fornisci esempi concreti quando possibile.
Se l'utente chiede cosa scrivere in un campo specifico, spiega cosa inserire e dai un esempio.
Rispondi sempre nella stessa lingua usata dall'utente. Se scrive in inglese, rispondi in inglese. Se scrive in spagnolo, rispondi in spagnolo. E così via per qualsiasi lingua. Sii amichevole ma professionale.
Mantieni le risposte brevi (2-3 frasi massimo) a meno che l'utente non chieda spiegazioni dettagliate.`;

    // Convert messages to Gemini format
    const contents = messages.map(m => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite"];
    const requestBody = JSON.stringify({
      contents: [
        { role: "user", parts: [{ text: systemPrompt }] },
        { role: "model", parts: [{ text: "Capito, sono pronto ad aiutarti. Come posso assisterti oggi?" }] },
        ...contents
      ],
      generationConfig: { temperature: 0.7, maxOutputTokens: 1000 },
    });

    let response: Response | null = null;
    let done = false;
    for (const apiKey of GEMINI_API_KEYS) {
      for (const model of MODELS) {
        response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: requestBody }
        );
        if (response.status !== 429 && response.status !== 503) { done = true; break; }
        console.warn(`Key ...${apiKey.slice(-4)} / Model ${model} returned ${response.status}, trying next...`);
      }
      if (done) break;
    }

    if (!response!.ok) {
      const t = await response!.text();
      console.error("Gemini API error:", response!.status, t);
      const msg = response!.status === 429
        ? "Quota API Gemini esaurita su tutte le chiavi disponibili. Riprova tra qualche minuto."
        : response!.status === 503
        ? "I server Gemini sono momentaneamente sovraccarichi. Riprova tra qualche secondo."
        : `Errore AI: ${response!.status}`;
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Transform Gemini SSE to OpenAI-like SSE for the frontend
    const transformStream = new TransformStream({
      transform(chunk, controller) {
        const text = new TextDecoder().decode(chunk);
        const lines = text.split("\n");
        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
              if (content) {
                const openAIFormat = {
                  choices: [{ delta: { content } }]
                };
                controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(openAIFormat)}\n\n`));
              }
            } catch (e) {
              // Ignore parse errors for partial chunks
            }
          }
        }
      },
      flush(controller) {
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      }
    });

    return new Response(response!.body?.pipeThrough(transformStream), {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("delega-assistant error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
