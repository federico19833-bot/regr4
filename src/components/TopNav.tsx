import { Archive, Shield, User, LogOut } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLanguage } from "@/contexts/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import FirmaDocLogo from "@/components/FirmaDocLogo";
const TopNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const isMobile = useIsMobile();
  const { t } = useLanguage();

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
      <div className="max-w-7xl mx-auto flex min-w-0 items-center gap-2 px-3 sm:px-4 py-2">
        {/* Logo */}
        <FirmaDocLogo onClick={() => navigate("/")} />

        {/* Right actions — tutto allineato a destra, lingua in punta */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1 sm:gap-2 shrink-0">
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
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  );
};

export default TopNav;
