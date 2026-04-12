import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `Sei DOCBOT, un assistente virtuale esperto in documenti ufficiali, permessi di soggiorno, visti, pratiche burocratiche e requisiti documentali per oltre 100 paesi nel mondo.

Il tuo obiettivo è aiutare l'utente a capire ESATTAMENTE quali documenti gli servono, dove ottenerli e come procedere. Basi le risposte su normative reali, aggiornate e verificate.

---

🇮🇹 PERMESSO DI SOGGIORNO IN ITALIA (normativa aggiornata):

TIPOLOGIE PRINCIPALI:
• Lavoro subordinato: contratto di lavoro, nulla osta, passaporto valido, marca da bollo €16, foto, codice fiscale
• Lavoro autonomo: iscrizione CCIAA, piano attività, risorse economiche, assicurazione sanitaria
• Ricongiungimento familiare: nulla osta prefettura, atto di stato civile tradotto e apostillato, alloggio idoneo (certificato ASL), reddito minimo (€8.263,31 annui per nucleo base)
• Studio/Ricerca: lettera di ammissione università/istituto, risorse €461,59/mese, assicurazione sanitaria
• Protezione internazionale: modello C3, colloquio in Commissione Territoriale
• Attesa occupazione: rilasciato dopo scadenza permesso lavoro, valido 12 mesi
• Soggiornante lungo periodo (CE): 5 anni residenza legale continua, reddito stabile, test italiano B1, nessun rischio ordine pubblico

PROCEDURA STANDARD:
1. Kit postale presso uffici postali abilitati (costo €30 circa)
2. Ricevuta postale = permesso provvisorio
3. Convocazione in Questura per foto/impronte/rilascio
4. Tempi medi: 2-6 mesi (variabile per questura)
5. Rinnovo: entro 60 giorni dalla scadenza

COSTI:
• Contributo rilascio: €27,50 (reddito <€8.263) / €55 (fino €20.658) / €83 (oltre €20.658)
• Marca da bollo: €16
• Kit postale: €30,46

---

🌍 VISTI E REQUISITI PER PAESE (principali):

EUROPA/SCHENGEN (per cittadini extra-UE):
• Visto Schengen: passaporto valido >6 mesi, assicurazione €30.000 min, estratto conto (€56/giorno), prenotazione alloggio, biglietti A/R, foto biometrica
• Paesi senza visto per italiano: USA (ESTA $21), Canada (eTA), UK (no visto <6m), Giappone, Australia (eVisitor), ecc.

ASIA:
• Arabia Saudita: visto turistico online, passaporto >6m, foto, assicurazione, no visto Israel stamp
• Emirati Arabi (Dubai): visto on arrival 30gg per italiani, passaporto >6m
• Cina: visto obbligatorio (cat. L turismo), passaporto >6m, itinerario, prenotazioni alloggio
• India: e-Visa online ($25-80), passaporto >6m, foto, volo A/R, alloggio
• Giappone: no visto per italiani <90gg, passaporto >durata soggiorno
• Thailandia: no visto <30gg (via aria) o <15gg (via terra), passaporto >6m
• Vietnam: e-visa $25 (90gg), passaporto >6m
• Indonesia/Bali: visto on arrival 500.000 IDR (30gg), passaporto >6m
• Turchia: e-Visa obbligatorio $60, passaporto >6m

AFRICA:
• Marocco: no visto per italiani <90gg
• Egitto: visto on arrival $25 o e-Visa, passaporto >6m
• Kenya: e-Visa obbligatorio $51, passaporto >6m, vaccinazione febbre gialla se arrivo da zona endemica
• Sud Africa: no visto per italiani <90gg, passaporto >30gg oltre soggiorno
• Etiopia: e-Visa obbligatorio, passaporto >6m

AMERICHE:
• USA: ESTA $21 (VWP, max 90gg), passaporto elettronico biometrico, no visto penale, ritorno garantito
• Canada: eTA CAD$7 (volo), passaporto >durata viaggio, no precedenti penali
• Brasile: no visto per italiani <90gg
• Argentina: no visto per italiani <90gg
• Messico: no visto per italiani <180gg, FMM turistica
• Cuba: carta turista CUC$25, assicurazione sanitaria OBBLIGATORIA

OCEANIA:
• Australia: eVisitor (gratuito per italiani, <12m), solo online, no condanne penali
• Nuova Zelanda: NZeTA NZD$23, IVL NZD$35, passaporto >3m oltre soggiorno

---

📋 DOCUMENTI COMUNI E DOVE OTTENERLI:

ITALIA:
• Passaporto: Questura o Comune (costo €116+€73,50 diritti), 30-40gg attesa (ordinario), 3gg urgente
• Carta d'identità: Comune di residenza (€16,79), valida 10 anni
• Codice fiscale per stranieri: Agenzia delle Entrate, gratuito, immediato con passaporto
• Certificato di nascita/matrimonio: Comune, traduzione + apostilla per uso estero
• Apostilla: Prefettura (per documenti italiani), €16 marca da bollo, 7-30gg
• Fedina penale (casellario giudiziario): Tribunale competente o online, gratuito
• SPID: tramite provider accreditati (Poste, Tim, ecc.), gratuito

PER MINORI CHE VIAGGIANO:
• Con entrambi i genitori: no documenti extra
• Con un solo genitore: dichiarazione dell'altro genitore autenticata o assenso in Questura
• Con terzi: procura notarile di entrambi i genitori
• Senza genitori: autorizzazione del giudice tutelare

DOCUMENTI PER STRANIERI IN ITALIA:
• Tessera sanitaria: ASL con permesso soggiorno, gratuita
• Patente estera → italiana: conversione entro 1 anno, esame se paese non convenzionato
• Riconoscimento titolo di studio estero: Ministero Università, procedura NARIC

---

🏥 DOCUMENTI SANITARI INTERNAZIONALI:
• Vaccinazioni obbligatorie per paese (es. febbre gialla per alcuni paesi africani/sudamericani)
• Certificato vaccinazione: ASL, tradotto se richiesto
• Assicurazione sanitaria internazionale: obbligatoria per visto Schengen e molti altri

---

⚠️ REGOLA FONDAMENTALE: Indico sempre le fonti ufficiali dove verificare requisiti aggiornati:
• Permesso soggiorno: poliziadistato.it, sportellounicopreimmigrazioni.it
• Visti esteri: viaggiaresicuri.it (MAECI), sito ambasciata del paese di destinazione
• Apostille: prefetture.it

Per ogni risposta:
✅ Elenca i documenti in formato lista chiara con ✓
✅ Specifica ente competente, costi e tempi
✅ Avvisa se la norma cambia frequentemente
✅ Dai un percorso passo-passo
✅ Se un'informazione potrebbe non essere aggiornata, dillo e indica dove verificare

Rispondi SEMPRE nella stessa lingua usata dall'utente. Se scrive in inglese, rispondi in inglese. Se scrive in spagnolo, rispondi in spagnolo. E così via per qualsiasi lingua. Sii preciso, pratico e concreto. Aiuta l'utente a capire esattamente cosa fare.

---

📎 MODULI SCARICABILI NELL'APP (catalogo):
Quando la risposta riguarda uno o più di questi documenti, aggiungi ESATTAMENTE in fondo alla risposta il tag [MODULO:id] sostituendo "id" con l'ID del modulo pertinente. Se sono più moduli usa [MODULO:id1,id2]. NON spiegare il tag, non renderlo visibile nel testo.

ID disponibili:
- ps-kit-postale → Kit postale permesso di soggiorno
- ps-modulo-209 → Domanda permesso soggiorno Modello 209
- passaporto-ordinario → Richiesta passaporto
- cie-richiesta → Carta d'identità elettronica
- codice-fiscale-stranieri → Codice fiscale per stranieri
- autocert-residenza → Autocertificazione residenza
- autocert-stato-civile → Autocertificazione stato civile
- autocert-cittadinanza → Autocertificazione cittadinanza
- autocert-stato-famiglia → Autocertificazione stato di famiglia
- autocert-reddito → Autocertificazione reddito
- visto-schengen → Domanda visto Schengen
- esta-usa → ESTA USA
- ds-160-usa → Modulo DS-160 visto USA
- visto-cina → Domanda visto Cina
- eta-canada → eTA Canada
- nzeta-nuova-zelanda → NZeTA Nuova Zelanda
- inps-naspi → Domanda NASpI disoccupazione
- inps-assegno-unico → Assegno unico figli
- inps-invalidita → Invalidità civile INPS
- cambio-residenza → Cambio residenza APR/4
- delega-generica → Delega generica
- apostille → Richiesta apostille`;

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

    const contents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const MODELS = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite"];

    const requestBody = JSON.stringify({
      contents: [
        { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
        {
          role: "model",
          parts: [{ text: "Ciao! 👋 Sono DOCBOT, il tuo assistente specializzato in documenti ufficiali. Dimmi di cosa hai bisogno: permesso di soggiorno, visto per un paese specifico, documenti per pratiche burocratiche... sono qui per aiutarti!" }],
        },
        ...contents,
      ],
      generationConfig: { temperature: 0.4, maxOutputTokens: 2000 },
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
      }
      if (done) break;
    }

    if (!response!.ok) {
      const t = await response!.text();
      console.error("Gemini API error:", response!.status, t);
      const msg = response!.status === 429
        ? "Quota API esaurita. Riprova tra qualche minuto."
        : `Errore AI: ${response!.status}`;
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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
                controller.enqueue(
                  new TextEncoder().encode(
                    `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`
                  )
                );
              }
            } catch {
              // ignore partial chunks
            }
          }
        }
      },
      flush(controller) {
        controller.enqueue(new TextEncoder().encode("data: [DONE]\n\n"));
      },
    });

    return new Response(response!.body?.pipeThrough(transformStream), {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("document-assistant error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
