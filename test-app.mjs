// Quick desktop test of the app using Playwright with installed Chrome
import { chromium } from "playwright";
import { mkdir } from "fs/promises";
import { existsSync } from "fs";

const BASE = "http://localhost:8080";
const SS = "./test-screenshots";

if (!existsSync(SS)) await mkdir(SS, { recursive: true });

const browser = await chromium.launch({
  channel: "chrome",
  headless: false, // visible window
  args: ["--start-maximized"],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();

const shot = async (name) => {
  await page.screenshot({ path: `${SS}/${name}.png`, fullPage: false });
  console.log(`📸 ${name}`);
};

const ok  = (msg) => console.log(`  ✅ ${msg}`);
const err = (msg) => console.log(`  ❌ ${msg}`);

try {
  // ── 1. Home ──────────────────────────────────────
  console.log("\n── HOME ─────────────────────────────────────────");
  await page.goto(BASE, { waitUntil: "networkidle" });
  await shot("01-home");
  ok("Home caricata");

  // ── 2. Login ─────────────────────────────────────
  console.log("\n── LOGIN ────────────────────────────────────────");
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await shot("02-login");
  ok("Pagina login caricata");

  // ── 3. Delega IA (senza login → redirect atteso) ─
  console.log("\n── DELEGA IA ────────────────────────────────────");
  await page.goto(`${BASE}/delega-ia`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const afterNav = page.url();
  await shot("03-delega-ia-or-redirect");
  if (afterNav.includes("login")) {
    ok("Redirect a /login corretto (utente non autenticato)");
  } else {
    ok("Pagina Delega IA caricata (utente già autenticato)");

    // Test template selection
    const cards = page.locator("button").filter({ hasText: /delega|ritiro|bancari/i });
    const count = await cards.count();
    if (count > 0) {
      ok(`${count} template visibili`);
      await cards.first().click();
      await page.waitForTimeout(800);
      await shot("04-template-selected");

      // Check CF fields + calculator button
      const calcBtns = page.locator('[title="Calcola codice fiscale"]');
      const calcCount = await calcBtns.count();
      if (calcCount > 0) {
        ok(`${calcCount} pulsante/i calcolatrice CF trovati`);
        await calcBtns.first().click();
        await page.waitForTimeout(400);
        await shot("05-cf-calculator-open");

        // Fill calculator
        await page.fill('input[placeholder="Rossi"]', "Rossi");
        await page.fill('input[placeholder="Mario"]', "Mario");
        await page.fill('input[placeholder="01"]', "01");
        await page.fill('input[placeholder="1980"]', "1980");

        // Comune search
        const comuneInput = page.locator('input[placeholder="Cerca comune..."]');
        await comuneInput.fill("Roma");
        await page.waitForTimeout(700);
        const suggestions = page.locator("button").filter({ hasText: "Roma" });
        if (await suggestions.count() > 0) {
          await suggestions.first().click();
          await page.waitForTimeout(300);
          ok("Comune Roma selezionato dall'autocomplete");
        } else {
          err("Nessun suggerimento comune trovato (potrebbe essere un problema di rete)");
        }

        await page.click('button:has-text("Calcola codice fiscale")');
        await page.waitForTimeout(500);
        await shot("06-cf-calculated");

        const risultato = page.locator("span.font-mono.font-bold.text-primary");
        if (await risultato.count() > 0) {
          const cf = await risultato.first().textContent();
          ok(`CF calcolato: ${cf}`);
        } else {
          err("CF non calcolato (dati insufficienti o comune non trovato)");
        }
      } else {
        err("Nessun pulsante calcolatrice CF trovato");
      }

      // Try generate
      const genBtn = page.locator('button:has-text("Genera delega")');
      if (await genBtn.count() > 0) {
        await genBtn.click();
        console.log("  ⏳ Generazione in corso (max 20s)...");
        await page.waitForTimeout(20000);
        await shot("07-after-generate");

        const preview = page.locator("#delega-preview-section");
        if (await preview.count() > 0) {
          ok("Sezione anteprima documento visibile");
        }
      }
    } else {
      err("Nessun template trovato");
    }
  }

  // ── 4. Pagine varie ───────────────────────────────
  console.log("\n── ALTRE PAGINE ─────────────────────────────────");
  for (const [route, name] of [
    ["/privacy-policy", "08-privacy"],
    ["/terms", "09-terms"],
    ["/cookie-policy", "10-cookie"],
  ]) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    await shot(name);
    const title = await page.title();
    ok(`${route} → "${title}"`);
  }

  console.log(`\n✅ Test completato. Screenshot salvati in ${SS}/`);
} catch (e) {
  console.error("\n❌ Errore durante il test:", e.message);
  await shot("error-state");
} finally {
  await page.waitForTimeout(3000);
  await browser.close();
}
