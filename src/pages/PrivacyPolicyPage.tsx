import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const PrivacyPolicyPage = () => {
  const navigate = useNavigate();
  const updatedAt = "2026-04-05";

  return (
    <div className="min-h-screen bg-background pb-24 pt-12 sm:pt-14">
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Informativa Privacy</h1>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-foreground">
          <p className="text-muted-foreground">Ultimo aggiornamento: {updatedAt}</p>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">1. Titolare del trattamento</h2>
            <p>
              Titolare del trattamento: <span className="font-medium">[Nome Azienda / Persona]</span>.
              Contatti: <span className="font-medium">[Email di contatto]</span>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">2. Dati trattati</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Dati di account: email, identificativi tecnici (es. ID utente), data di registrazione.</li>
              <li>Dati di profilo: nome visualizzato e bio (se inseriti).</li>
              <li>Documenti e immagini caricati dall’utente per la generazione/firma (se usi le funzioni di upload).</li>
              <li>Firme salvate: immagini della firma (se decidi di salvarle nel tuo account).</li>
              <li>Dati tecnici: log minimi e dati necessari al funzionamento e alla sicurezza del servizio.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">3. Finalità e basi giuridiche</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Erogazione del servizio (creazione, gestione account, firma documenti): esecuzione del contratto.</li>
              <li>Sicurezza, prevenzione abusi e manutenzione: legittimo interesse.</li>
              <li>Obblighi di legge (se applicabili): obbligo legale.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">4. Autorizzazioni (fotocamera e file)</h2>
            <p>
              Il sito richiede l’accesso alla fotocamera solo quando premi il pulsante “Foto” (o quando scegli di
              caricare un’immagine). I documenti rimangono sotto il tuo controllo: puoi caricarli, elaborarli e
              scaricare il risultato.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">5. Conservazione</h2>
            <p>
              I dati vengono conservati per il tempo necessario a fornire il servizio e per gli eventuali obblighi di
              legge. Puoi richiedere la cancellazione del tuo account e dei tuoi dati.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">6. Destinatari e fornitori</h2>
            <p>
              Per l’autenticazione e l’archiviazione dei dati il servizio utilizza Supabase.
              Eventuali provider di intelligenza artificiale possono essere utilizzati per generare o migliorare testi
              su richiesta dell’utente.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">7. Diritti dell’interessato</h2>
            <p>
              Hai diritto di accesso, rettifica, cancellazione, limitazione, portabilità e opposizione nei limiti
              previsti dalla normativa applicabile. Per esercitare i diritti contattaci a <span className="font-medium">[Email di contatto]</span>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold">8. Nota importante</h2>
            <p>
              Questo testo è un modello informativo e va personalizzato in base al tuo caso reale (titolare,
              finalità, tempi, trasferimenti, DPA, ecc.).
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;

