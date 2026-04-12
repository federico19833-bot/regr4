import HeroSection from "@/components/HeroSection";
import HomeDocBot from "@/components/HomeDocBot";
import HowItWorks from "@/components/HowItWorks";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const { user } = useAuth();
  const { isAdmin } = useIsAdmin();
  const [adminNote, setAdminNote] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin && user?.id) {
      supabase
        .from("admin_notes")
        .select("content")
        .eq("user_id", user.id)
        .maybeSingle()
        .then(({ data, error }) => {
          if (!error && data?.content) {
            setAdminNote(data.content);
          }
        });
    }
  }, [isAdmin, user?.id]);

  return (
    <div className="min-h-screen pt-nav pb-24 sm:pb-28">
      <HeroSection onUploadClick={() => (window.location.href = "/sign")} />

      <HomeDocBot />
      
      {isAdmin && adminNote && (
        <div className="max-w-4xl mx-auto px-4 mt-8 mb-12">
          <div className="bg-card border border-border rounded-xl p-4 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
                <span className="text-red-600">Admin:</span> Aggiornamenti e Note
              </h3>
              <Link to="/admin" className="text-xs text-red-600 hover:underline">
                Modifica
              </Link>
            </div>
            <div className="text-sm text-muted-foreground whitespace-pre-wrap bg-muted/50 p-4 rounded-lg border border-border/50">
              {adminNote}
            </div>
          </div>
        </div>
      )}

      <HowItWorks />

      <footer className="mt-10 border-t border-border/60">
        <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} FirmaDoc</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            <Link to="/privacy" className="text-muted-foreground hover:text-foreground hover:underline">
              Privacy
            </Link>
            <Link to="/terms" className="text-muted-foreground hover:text-foreground hover:underline">
              Termini
            </Link>
            <Link to="/cookies" className="text-muted-foreground hover:text-foreground hover:underline">
              Cookie
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
