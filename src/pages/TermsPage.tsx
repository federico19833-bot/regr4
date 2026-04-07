import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const TermsPage = () => {
  const navigate = useNavigate();
  const updatedAt = "2026-04-05";

  return (
    <div className="min-h-screen bg-background pb-24 pt-12 sm:pt-14">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Termini e Condizioni</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-foreground">
          <p className="text-muted-foreground">Ultimo aggiornamento: {updatedAt}</p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">1. Servizio</h2>
            <p>
              Il sito consente di caricare documenti, apporre firme e generare testi (incluse bozze di deleghe,
              disdette, lettere) con supporto di intelligenza artificiale.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">2. Account</h2>
            <p>
              Sei responsabile delle credenziali e delle attività svolte tramite il tuo account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">3. Uso corretto</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Non caricare contenuti illeciti o che violino diritti di terzi.</li>
              <li>Non tentare di compromettere la sicurezza del servizio.</li>
              <li>Non usare il servizio per attività fraudolente.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">4. AI e contenuti generati</h2>
            <p>
              I testi generati dall’IA sono suggerimenti e potrebbero contenere errori. Prima di utilizzare o
              inviare documenti (es. disdetta o curriculum), verifica sempre i contenuti.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">5. Firma e valore legale</h2>
            <p>
              L’app permette di inserire un’immagine di firma su un documento. Il valore legale dipende dal
              contesto, dalla normativa e dagli accordi tra le parti. Se ti serve una firma con valore legale
              qualificato, potresti aver bisogno di strumenti dedicati (es. firma digitale qualificata).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">6. Limitazione di responsabilità</h2>
            <p>
              Nei limiti consentiti dalla legge, il servizio non è responsabile per danni indiretti o per l’uso
              improprio dei documenti generati.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">7. Contatti</h2>
            <p>
              Per assistenza o segnalazioni: <span className="font-medium">[Email di contatto]</span>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">8. Nota importante</h2>
            <p>
              Questo testo è un modello e va personalizzato (legge applicabile, foro competente, info del
              titolare/azienda, ecc.).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsPage;

