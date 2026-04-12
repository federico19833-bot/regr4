export interface OfficialModule {
  id: string;
  name: string;
  description: string;
  category: string;
  country: string; // "IT", "EU", "US", "ALL"
  countryFlag: string;
  emoji: string;
  tags: string[];
  officialUrl: string;   // pagina ufficiale fonte
  pdfUrl?: string;       // link diretto al PDF se disponibile
  canSign: boolean;      // può essere aperto in app per la firma
}

export const OFFICIAL_MODULES: OfficialModule[] = [
  // ── PERMESSO DI SOGGIORNO ──────────────────────────────────────────────────
  {
    id: "ps-kit-postale",
    name: "Permesso di Soggiorno – Kit Postale",
    description: "Modulistica per richiedere o rinnovare il permesso di soggiorno tramite Ufficio Postale abilitato.",
    category: "Permesso di Soggiorno",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "📬",
    tags: ["permesso soggiorno", "stranieri", "rinnovo", "questura", "kit postale"],
    officialUrl: "https://www.poliziadistato.it/articolo/10643",
    canSign: false,
  },
  {
    id: "ps-modulo-209",
    name: "Domanda Permesso di Soggiorno (Modello 209)",
    description: "Modello ufficiale per la domanda di primo rilascio/rinnovo del permesso di soggiorno.",
    category: "Permesso di Soggiorno",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "📄",
    tags: ["permesso soggiorno", "modello 209", "questura", "stranieri"],
    officialUrl: "https://www.poliziadistato.it/articolo/10643",
    pdfUrl: "https://www.poliziadistato.it/statics/18/modulo-dati-per-permesso-di-soggiorno.pdf",
    canSign: true,
  },

  // ── DOCUMENTI D'IDENTITÀ ───────────────────────────────────────────────────
  {
    id: "passaporto-ordinario",
    name: "Richiesta Passaporto Ordinario",
    description: "Modulo per richiedere il passaporto ordinario italiano presso la Questura o il Comune.",
    category: "Documenti d'Identità",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "🛂",
    tags: ["passaporto", "questura", "identità", "viaggio"],
    officialUrl: "https://www.poliziadistato.it/articolo/10060",
    canSign: false,
  },
  {
    id: "cie-richiesta",
    name: "Carta d'Identità Elettronica (CIE)",
    description: "Prenotazione e richiesta della nuova Carta d'Identità Elettronica presso il Comune di residenza.",
    category: "Documenti d'Identità",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "🪪",
    tags: ["carta identità", "cie", "comune", "identità"],
    officialUrl: "https://www.cartaidentita.interno.gov.it/",
    canSign: false,
  },
  {
    id: "codice-fiscale-stranieri",
    name: "Codice Fiscale per Stranieri",
    description: "Modulo AA4/8 per richiedere l'attribuzione del codice fiscale all'Agenzia delle Entrate.",
    category: "Documenti d'Identità",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "🔢",
    tags: ["codice fiscale", "stranieri", "agenzia entrate", "fisco"],
    officialUrl: "https://www.agenziaentrate.gov.it/portale/web/guest/schede/istanze/richiesta-del-codice-fiscale",
    pdfUrl: "https://www.agenziaentrate.gov.it/portale/documents/20143/233439/AA4_8_Istr_Richiedenti_Codice_Fiscale.pdf",
    canSign: true,
  },

  // ── AUTOCERTIFICAZIONI ─────────────────────────────────────────────────────
  {
    id: "autocert-residenza",
    name: "Autocertificazione di Residenza",
    description: "Dichiarazione sostitutiva di certificazione della residenza (DPR 445/2000). Valida in luogo del certificato di residenza presso PA.",
    category: "Autocertificazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "🏠",
    tags: ["autocertificazione", "residenza", "comune", "dpr 445"],
    officialUrl: "https://www.governo.it/it/autocertificazioni",
    pdfUrl: "https://www.comune.roma.it/web-resources/cms/documents/autocertificazione_residenza.pdf",
    canSign: true,
  },
  {
    id: "autocert-stato-civile",
    name: "Autocertificazione Stato Civile",
    description: "Dichiarazione sostitutiva dello stato civile (celibe, coniugato, divorziato, vedovo). DPR 445/2000.",
    category: "Autocertificazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "💍",
    tags: ["autocertificazione", "stato civile", "matrimonio", "celibe", "dpr 445"],
    officialUrl: "https://www.governo.it/it/autocertificazioni",
    pdfUrl: "https://www.comune.roma.it/web-resources/cms/documents/autocertificazione_stato_civile.pdf",
    canSign: true,
  },
  {
    id: "autocert-cittadinanza",
    name: "Autocertificazione di Cittadinanza",
    description: "Dichiarazione sostitutiva della cittadinanza italiana. DPR 445/2000.",
    category: "Autocertificazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "🇮🇹",
    tags: ["autocertificazione", "cittadinanza", "italiana", "dpr 445"],
    officialUrl: "https://www.governo.it/it/autocertificazioni",
    canSign: true,
  },
  {
    id: "autocert-stato-famiglia",
    name: "Autocertificazione Stato di Famiglia",
    description: "Dichiarazione sostitutiva della composizione del nucleo familiare. DPR 445/2000.",
    category: "Autocertificazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "👨‍👩‍👧",
    tags: ["autocertificazione", "stato famiglia", "nucleo familiare", "dpr 445"],
    officialUrl: "https://www.governo.it/it/autocertificazioni",
    canSign: true,
  },
  {
    id: "autocert-reddito",
    name: "Autocertificazione di Reddito",
    description: "Dichiarazione sostitutiva del reddito ai fini di richieste di agevolazioni, bonus o prestazioni sociali.",
    category: "Autocertificazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "💰",
    tags: ["autocertificazione", "reddito", "isee", "agevolazioni"],
    officialUrl: "https://www.governo.it/it/autocertificazioni",
    canSign: true,
  },

  // ── VISTI ──────────────────────────────────────────────────────────────────
  {
    id: "visto-schengen",
    name: "Domanda Visto Schengen (Modulo Uniforme)",
    description: "Modulo ufficiale UE per richiedere il visto Schengen per soggiorni fino a 90 giorni nell'area Schengen.",
    category: "Visti",
    country: "EU",
    countryFlag: "🇪🇺",
    emoji: "🛂",
    tags: ["visto", "schengen", "europa", "turismo", "90 giorni"],
    officialUrl: "https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/visa-policy_en",
    pdfUrl: "https://home-affairs.ec.europa.eu/system/files/2019-12/annex_i_-_visa_application_form_en.pdf",
    canSign: true,
  },
  {
    id: "esta-usa",
    name: "ESTA – Autorizzazione Viaggio USA",
    description: "Electronic System for Travel Authorization per l'ingresso negli USA senza visto (max 90 giorni). Richiesta online.",
    category: "Visti",
    country: "US",
    countryFlag: "🇺🇸",
    emoji: "🗽",
    tags: ["esta", "usa", "stati uniti", "autorizzazione viaggio", "visto waiver"],
    officialUrl: "https://esta.cbp.dhs.gov/",
    canSign: false,
  },
  {
    id: "ds-160-usa",
    name: "Modulo DS-160 – Visto USA Non Immigrante",
    description: "Domanda online per visto non immigrante americano (turismo, lavoro, studio). Da compilare su portale consolato USA.",
    category: "Visti",
    country: "US",
    countryFlag: "🇺🇸",
    emoji: "🇺🇸",
    tags: ["ds-160", "visto usa", "consolato", "non immigrante", "b1 b2"],
    officialUrl: "https://ceac.state.gov/genniv/",
    canSign: false,
  },
  {
    id: "visto-cina",
    name: "Domanda Visto Cina",
    description: "Modulo ufficiale per richiedere il visto turistico (L), d'affari (M) o di studio (X) per la Cina.",
    category: "Visti",
    country: "CN",
    countryFlag: "🇨🇳",
    emoji: "🐉",
    tags: ["visto cina", "cina", "visaforchina", "turismo", "visto L"],
    officialUrl: "https://www.visaforchina.cn/",
    pdfUrl: "https://www.visaforchina.cn/MIL2_IT/generalinformation/news/201804/P020180410372526574958.pdf",
    canSign: true,
  },
  {
    id: "eta-canada",
    name: "eTA – Canada Electronic Travel Authorization",
    description: "Autorizzazione elettronica di viaggio per entrare in Canada in aereo senza visto.",
    category: "Visti",
    country: "CA",
    countryFlag: "🇨🇦",
    emoji: "🍁",
    tags: ["eta", "canada", "autorizzazione viaggio", "visto canada"],
    officialUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/eta.html",
    canSign: false,
  },
  {
    id: "nzeta-nuova-zelanda",
    name: "NZeTA – New Zealand Electronic Travel Authority",
    description: "Autorizzazione elettronica di viaggio per la Nuova Zelanda. Obbligatoria per italiani dal 2019.",
    category: "Visti",
    country: "NZ",
    countryFlag: "🇳🇿",
    emoji: "🥝",
    tags: ["nzeta", "nuova zelanda", "new zealand", "autorizzazione viaggio"],
    officialUrl: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta",
    canSign: false,
  },

  // ── INPS / PREVIDENZA ──────────────────────────────────────────────────────
  {
    id: "inps-naspi",
    name: "Domanda NASpI – Indennità di Disoccupazione",
    description: "Richiesta della Nuova Assicurazione Sociale per l'Impiego (NASpI) tramite portale INPS.",
    category: "INPS / Previdenza",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "💼",
    tags: ["naspi", "disoccupazione", "inps", "lavoro", "sussidio"],
    officialUrl: "https://www.inps.it/it/it/dettaglio-scheda.schede-servizio-e-prestazioni.50281.naspi-nuova-assicurazione-sociale-per-l-impiego.html",
    canSign: false,
  },
  {
    id: "inps-assegno-unico",
    name: "Domanda Assegno Unico Universale",
    description: "Richiesta dell'Assegno Unico per i figli a carico fino a 21 anni. Da presentare tramite INPS con SPID.",
    category: "INPS / Previdenza",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "👶",
    tags: ["assegno unico", "figli", "famiglia", "inps", "bonus bebè"],
    officialUrl: "https://www.inps.it/it/it/dettaglio-scheda.schede-servizio-e-prestazioni.50428.assegno-unico-e-universale-per-i-figli-a-carico.html",
    canSign: false,
  },
  {
    id: "inps-invalidita",
    name: "Domanda Accertamento Invalidità Civile",
    description: "Domanda per il riconoscimento dell'invalidità civile, cecità, sordità e legge 104 tramite INPS.",
    category: "INPS / Previdenza",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "♿",
    tags: ["invalidità", "legge 104", "disabilità", "inps", "handicap"],
    officialUrl: "https://www.inps.it/it/it/dettaglio-scheda.schede-servizio-e-prestazioni.50263.invalidita-civile--cecita-civile--sordita-civile-e-sordomutismo--handicap-e-disabilita.html",
    canSign: false,
  },

  // ── COMUNE ─────────────────────────────────────────────────────────────────
  {
    id: "cambio-residenza",
    name: "Cambio di Residenza (Mod. APR/4)",
    description: "Dichiarazione anagrafica per il cambio di residenza nel Comune di destinazione. Da presentare entro 20 giorni dal trasferimento.",
    category: "Comune",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "📦",
    tags: ["cambio residenza", "comune", "anagrafe", "trasloco", "apr4"],
    officialUrl: "https://www.interno.gov.it/it/temi/anagrafe-e-stato-civile/anagrafe",
    canSign: true,
  },
  {
    id: "delega-generica",
    name: "Delega Generica",
    description: "Modulo di delega per autorizzare una persona a compiere atti o ritirare documenti per conto del delegante.",
    category: "Deleghe",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "✍️",
    tags: ["delega", "procura", "rappresentanza", "autorizzazione"],
    officialUrl: "https://www.governo.it",
    canSign: true,
  },
  {
    id: "apostille",
    name: "Richiesta Apostille (Convenzione Aja)",
    description: "Domanda di apostille per legalizzare documenti italiani da usare all'estero in paesi firmatari della Convenzione dell'Aja.",
    category: "Legalizzazioni",
    country: "IT",
    countryFlag: "🇮🇹",
    emoji: "📜",
    tags: ["apostille", "legalizzazione", "prefettura", "aja", "estero"],
    officialUrl: "https://www.prefetture.it/",
    canSign: true,
  },
];

export const MODULE_CATEGORIES = [
  "Tutte",
  "Permesso di Soggiorno",
  "Documenti d'Identità",
  "Autocertificazioni",
  "Visti",
  "INPS / Previdenza",
  "Comune",
  "Deleghe",
  "Legalizzazioni",
];

export function searchModules(query: string, category: string): OfficialModule[] {
  const q = query.trim().toLowerCase();
  return OFFICIAL_MODULES.filter((m) => {
    const matchesCategory = category === "Tutte" || m.category === category;
    if (!q) return matchesCategory;
    const inText =
      m.name.toLowerCase().includes(q) ||
      m.description.toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q)) ||
      m.country.toLowerCase().includes(q);
    return matchesCategory && inText;
  });
}

/** Trova i moduli pertinenti a partire da una lista di ID */
export function getModulesById(ids: string[]): OfficialModule[] {
  return ids
    .map((id) => OFFICIAL_MODULES.find((m) => m.id === id))
    .filter(Boolean) as OfficialModule[];
}
