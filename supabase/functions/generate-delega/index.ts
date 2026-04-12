const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => null);

    if (!body || !body.templateType || !body.fields) {
      return new Response(
        JSON.stringify({ error: "Parametri mancanti: templateType e fields sono obbligatori" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { templateType, fields } = body;

    // Collect all available API keys (GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3, …)
    const GEMINI_API_KEYS: string[] = [];
    const mainKey = Deno.env.get("GEMINI_API_KEY");
    if (mainKey) GEMINI_API_KEYS.push(mainKey);
    for (let i = 2; i <= 10; i++) {
      const k = Deno.env.get(`GEMINI_API_KEY_${i}`);
      if (k) GEMINI_API_KEYS.push(k);
    }
    if (GEMINI_API_KEYS.length === 0) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY non configurata nel progetto Supabase" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Keep only non-empty fields
    const filledFields = Object.entries(fields as Record<string, string>).filter(
      ([_k, v]) => String(v ?? "").trim() !== "",
    );

    const prompt = `Sei un avvocato italiano esperto in diritto civile e redazione di atti legali. Redigi un documento formale di tipo "${templateType}" in italiano giuridico corretto.

${
  filledFields.length > 0
    ? `Dati forniti dal cliente (usa SOLO questi, ignora tutto il resto):\n${filledFields.map(([k, v]) => `- ${k}: ${v}`).join("\n")}`
    : "Nessun dato fornito: redigi il documento omettendo completamente i riferimenti a dati personali."
}

ISTRUZIONI OBBLIGATORIE:
1. DATI MANCANTI — REGOLA ASSOLUTA: Se un'informazione non è stata fornita nell'elenco sopra, NON inserirla nel documento in nessuna forma. Non usare trattini, spazi vuoti, puntini, parentesi o qualsiasi altro segnaposto. Costruisci le frasi in modo da non richiedere quel dato (es. se manca la data di nascita, scrivi solo "Mario Rossi, codice fiscale XYZ, residente in…" senza menzionare la nascita).
2. STRUTTURA: Segui la struttura tipica di un atto legale italiano:
   - Apertura con identificazione delle parti usando SOLO i dati disponibili
   - Corpo con oggetto e poteri conferiti
   - Clausola di ratifica
   - Chiusura con luogo/data (se forniti) e spazio per firma
3. LINGUAGGIO: Usa il registro formale giuridico italiano ("il/la sottoscritto/a", "con la presente scrittura privata", "delega e conferisce ogni e più ampio mandato", "ratificando fin d'ora quanto operato").
4. GENERE: Deduci maschile/femminile dal nome e usa la concordanza corretta in modo naturale, senza simboli.
5. DIVIETI ASSOLUTI: NON usare [ ] né ( ) come segnaposto. NON inserire trattini o righe vuote per dati mancanti. NON aggiungere titoli prima del corpo. NON usare markdown. NON aggiungere commenti o note.
6. OUTPUT: Restituisci SOLO il testo del documento, pronto per essere stampato e firmato.`;

    // Try each key × each model in order; move on when 429 or 503
    const MODELS = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-2.0-flash-lite",
    ];

    const requestBody = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 2048 },
    });

    let rawBody = "";
    let geminiRes: Response | null = null;
    let done = false;

    for (const apiKey of GEMINI_API_KEYS) {
      for (const model of MODELS) {
        geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: requestBody },
        );
        rawBody = await geminiRes.text();

        if (geminiRes.status !== 429 && geminiRes.status !== 503) {
          done = true;
          break;
        }

        console.warn(`Key ...${apiKey.slice(-4)} / Model ${model} returned ${geminiRes.status}, trying next...`);
      }
      if (done) break;
    }

    if (!geminiRes!.ok) {
      console.error(`Gemini ${geminiRes!.status}:`, rawBody);
      const isQuota = geminiRes!.status === 429;
      const isOverload = geminiRes!.status === 503;
      return new Response(
        JSON.stringify({
          error: isQuota
            ? "Quota API Gemini esaurita. Attendi qualche minuto oppure attiva la fatturazione su https://aistudio.google.com"
            : isOverload
            ? "I server Gemini sono momentaneamente sovraccarichi. Riprova tra qualche secondo."
            : `Gemini API errore ${geminiRes!.status}: ${rawBody.slice(0, 300)}`,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let parsed: { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      return new Response(
        JSON.stringify({ error: `Risposta Gemini non valida: ${rawBody.slice(0, 200)}` }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    if (!text) {
      return new Response(
        JSON.stringify({ error: `Gemini ha restituito risposta vuota. Raw: ${rawBody.slice(0, 200)}` }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ text }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("generate-delega unhandled error:", msg);
    return new Response(
      JSON.stringify({ error: `Errore interno: ${msg}` }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
