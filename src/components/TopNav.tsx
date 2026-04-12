import { Home, Archive, Shield, User, LogOut, Globe, Search, BookOpen } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import FirmaDocLogo from "@/components/FirmaDocLogo";
import { useState, useRef } from "react";

const TopNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const isMobile = useIsMobile();
  const { t } = useLanguage();

  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const goToAssistant = (q?: string) => {
    navigate("/assistente-documenti", { state: { initialQuery: q?.trim() || "" } });
    setSearchQuery("");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) goToAssistant(searchQuery);
    else goToAssistant();
  };

  const navButton = (path: string, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => navigate(path)}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors ${
        location.pathname === path
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
      }`}
      title={label}
    >
      {icon}
      {!isMobile && <span>{label}</span>}
    </button>
  );

  return (
    <header className="fixed top-0 left-0 right-0 bg-card/80 backdrop-blur-lg border-b border-border z-50 safe-top">
      <div className="max-w-7xl mx-auto flex items-center gap-2 px-3 sm:px-4 py-2">
        {/* Logo */}
        <FirmaDocLogo onClick={() => navigate("/")} />

        {/* Search bar – centro */}
        {isMobile ? (
          /* Mobile: icona Globe che va alla pagina */
          <button
            onClick={() => goToAssistant()}
            className={`flex items-center justify-center w-9 h-9 rounded-xl transition-colors ml-1 shrink-0 ${
              location.pathname === "/assistente-documenti"
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-primary hover:bg-primary/10"
            }`}
            title="Chiedi a DOCBOT"
          >
            <Globe className="w-4 h-4" />
          </button>
        ) : (
          /* Desktop: barra di ricerca espansa */
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 max-w-sm mx-auto"
          >
            <div className="relative flex items-center">
              <Globe className="absolute left-3 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => { if (!searchQuery) goToAssistant(); }}
                placeholder="Chiedi un documento o visto..."
                className="w-full h-9 pl-8 pr-9 bg-muted/60 hover:bg-muted border border-transparent focus:border-primary/40 focus:bg-background rounded-xl text-sm text-foreground placeholder:text-muted-foreground outline-none transition-all"
              />
              <button
                type="submit"
                className="absolute right-2 text-muted-foreground hover:text-primary transition-colors"
                tabIndex={-1}
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        {/* Right actions */}
        <div className="ml-auto flex items-center gap-1 sm:gap-2 shrink-0">
          <LanguageSwitcher />
          {navButton("/", <Home className="w-4 h-4" />, t("nav.home"))}
          {navButton("/moduli", <BookOpen className="w-4 h-4" />, "Moduli")}
          {user && navButton("/signatures", <Archive className="w-4 h-4" />, t("nav.mySignatures"))}
          {user && navButton("/profile", <User className="w-4 h-4" />, t("nav.profile"))}
          {user && !adminLoading && isAdmin && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors shrink-0 ${
                location.pathname === "/admin"
                  ? "bg-red-600 text-white"
                  : "text-red-500 hover:text-red-600 hover:bg-red-50"
              }`}
              title={t("profile.adminArea")}
            >
              <Shield className="w-4 h-4" />
              {!isMobile && <span>{t("nav.admin")}</span>}
            </button>
          )}
          {user && (
            <button
              type="button"
              onClick={async (e) => {
                e.preventDefault();
                await signOut();
                navigate("/");
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors text-muted-foreground hover:text-destructive hover:bg-muted shrink-0"
              title={t("nav.logout")}
            >
              <LogOut className="w-4 h-4" />
              {!isMobile && <span>{t("nav.logout")}</span>}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopNav;
