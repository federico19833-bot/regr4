/**
 * Rimuove dall'inizio del testo delega le righe che dichiarano il tipo di documento
 * (es. "DELEGA PER…", "DELEGA - …", "Oggetto: …") così in cima resta il corpo del testo.
 */
export function stripDelegaLeadingHeadline(raw: string): string {
  if (!raw) return raw;
  let s = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");

  for (let guard = 0; guard < 8; guard++) {
    const trimmed = s.trimStart();
    if (!trimmed) return raw.trim();

    const oggetto = trimmed.match(/^OGGETTO\s*:[^\n]*(?:\n|$)/i);
    if (oggetto) {
      s = trimmed.slice(oggetto[0].length);
      continue;
    }

    const firstLine = (trimmed.split("\n")[0] ?? "").trim();
    const isTypeBanner = /^(DELEGA|LETTERA|DISDETTA)\b/i.test(firstLine);
    if (isTypeBanner) {
      const nl = trimmed.indexOf("\n");
      if (nl !== -1) {
        s = trimmed.slice(nl + 1);
        continue;
      }
      const cut = trimmed.search(
        /\b(Il sottoscritto|La sottoscritta|Con la presente|Io,|Egregio|Spett\.|Spettabile|Gentile)\b/i,
      );
      if (cut > 2 && cut < 280) {
        s = trimmed.slice(cut);
        continue;
      }
      break;
    }

    break;
  }

  const out = s.trimStart();
  return out.length > 0 ? out : raw.trim();
}
