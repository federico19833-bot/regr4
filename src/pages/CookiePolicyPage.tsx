import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const CookiePolicyPage = () => {
  const navigate = useNavigate();
  const updatedAt = "2026-04-05";

  return (
    <div className="min-h-screen bg-background pb-24 pt-12 sm:pt-14">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Cookie Policy</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-foreground">
          <p className="text-muted-foreground">Ultimo aggiornamento: {updatedAt}</p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">1. Cosa sono i cookie</h2>
            <p>
              I cookie sono piccoli file che il browser salva sul dispositivo per migliorare l’esperienza d’uso.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">2. Cookie e storage usati dal sito</h2>
            <p>
              Questo sito utilizza principalmente dati tecnici necessari al funzionamento (ad esempio per mantenere
              la sessione di login). In pratica possono essere usati cookie tecnici e/o localStorage.
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Autenticazione: sessione utente (gestita tramite Supabase).</li>
              <li>Preferenze: lingua selezionata.</li>
              <li>Consenso cookie: memorizziamo la tua scelta per non ripetere il banner.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">3. Cookie di terze parti</h2>
            <p>
              Se vengono attivati servizi esterni (es. analytics o provider AI), potrebbero essere usati cookie o
              identificativi di terze parti. In tal caso, questa pagina va aggiornata con l’elenco reale.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">4. Come gestire i cookie</h2>
            <p>
              Puoi gestire o eliminare i cookie dalle impostazioni del tuo browser.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">5. Nota importante</h2>
            <p>
              Questa Cookie Policy è un modello e va verificata in base ai cookie effettivamente utilizzati in
              produzione.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default CookiePolicyPage;

