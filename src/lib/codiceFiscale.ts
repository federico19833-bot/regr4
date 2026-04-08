/** Italian Codice Fiscale – calculation and validation utilities */

const VOWELS = "AEIOU";
const MONTH_CODES = "ABCDEHLMPRST";

const ODD_MAP: Record<string, number> = {
  "0": 1,  "1": 0,  "2": 5,  "3": 7,  "4": 9,  "5": 13, "6": 15, "7": 17,
  "8": 19, "9": 21, A: 1,  B: 0,  C: 5,  D: 7,  E: 9,  F: 13, G: 15,
  H: 17, I: 19, J: 21, K: 2,  L: 4,  M: 18, N: 20, O: 11, P: 3,  Q: 6,
  R: 8,  S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23,
};

const EVEN_MAP: Record<string, number> = {
  "0": 0,  "1": 1,  "2": 2,  "3": 3,  "4": 4,  "5": 5,  "6": 6,  "7": 7,
  "8": 8,  "9": 9,  A: 0,  B: 1,  C: 2,  D: 3,  E: 4,  F: 5,  G: 6,
  H: 7,  I: 8,  J: 9,  K: 10, L: 11, M: 12, N: 13, O: 14, P: 15, Q: 16,
  R: 17, S: 18, T: 19, U: 20, V: 21, W: 22, X: 23, Y: 24, Z: 25,
};

function nameCode(s: string, isName = false): string {
  const upper = s.toUpperCase().replace(/[^A-Z]/g, "");
  const consonants = upper.split("").filter((c) => !VOWELS.includes(c));
  const vowels = upper.split("").filter((c) => VOWELS.includes(c));

  if (isName && consonants.length >= 4) {
    return (consonants[0] + consonants[2] + consonants[3]).substring(0, 3);
  }
  const combined = [...consonants, ...vowels, "X", "X", "X"];
  return combined.slice(0, 3).join("");
}

function controlChar(partial: string): string {
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    const ch = partial[i].toUpperCase();
    sum += i % 2 === 0 ? (ODD_MAP[ch] ?? 0) : (EVEN_MAP[ch] ?? 0);
  }
  return String.fromCharCode(65 + (sum % 26));
}

export interface CFInput {
  nome: string;
  cognome: string;
  dataNascita: string; // DD/MM/YYYY or YYYY-MM-DD
  sesso: "M" | "F";
  codiceCatastale: string; // Belfiore code e.g. "H501"
}

export function calculateCF(input: CFInput): string {
  const { nome, cognome, dataNascita, sesso, codiceCatastale } = input;

  const cogCode = nameCode(cognome, false);
  const nomCode = nameCode(nome, true);

  // Parse date
  const parts = dataNascita.includes("/")
    ? dataNascita.split("/")
    : dataNascita.split("-").reverse();
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2] ?? parts[0], 10);

  const yearCode = String(year).slice(-2);
  const monthCode = MONTH_CODES[month] ?? "A";
  const dayCode = String(sesso === "F" ? day + 40 : day).padStart(2, "0");
  const belfCode = codiceCatastale.toUpperCase().substring(0, 4);

  const partial = `${cogCode}${nomCode}${yearCode}${monthCode}${dayCode}${belfCode}`;
  return partial + controlChar(partial);
}

export function validateCF(cf: string): boolean {
  if (!cf) return false;
  const upper = cf.toUpperCase().trim();
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(upper)) {
    return false;
  }
  return controlChar(upper.slice(0, 15)) === upper[15];
}

export interface Comune {
  nome: string;
  codiceCatastale: string;
  provincia: string;
}

let comuniCache: Comune[] | null = null;

export async function searchComune(query: string): Promise<Comune[]> {
  if (query.length < 2) return [];
  try {
    const res = await fetch(
      `https://comuni.dev/api/comuni?nome=${encodeURIComponent(query)}`,
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data as { nome: string; codiceCatastale: string; provincia: { nome: string } }[])
      .slice(0, 8)
      .map((c) => ({
        nome: c.nome,
        codiceCatastale: c.codiceCatastale,
        provincia: c.provincia?.nome ?? "",
      }));
  } catch {
    return [];
  }
}
