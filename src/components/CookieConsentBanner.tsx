import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

type ConsentValue = "essential" | "all";

const STORAGE_KEY = "cookie_consent_v1";

const CookieConsentBanner = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) setVisible(true);
  }, []);

  const save = (value: ConsentValue) => {
    localStorage.setItem(STORAGE_KEY, value);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-[72px] sm:bottom-4 left-0 right-0 z-[60] px-3">
      <div className="max-w-3xl mx-auto bg-card border border-border rounded-xl shadow-lg p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="text-sm text-foreground">
            Usiamo cookie e storage tecnico per il login e il funzionamento del sito. Leggi la{" "}
            <Link to="/cookies" className="text-primary hover:underline">Cookie Policy</Link> e la{" "}
            <Link to="/privacy" className="text-primary hover:underline">Privacy</Link>.
          </p>
          <div className="flex gap-2 sm:justify-end sm:shrink-0">
            <Button variant="outline" onClick={() => save("essential")}>
              Solo necessari
            </Button>
            <Button onClick={() => save("all")}>Accetta</Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsentBanner;

