import { PenTool, User, Bot, Camera, Home, Globe } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import pdfSignIcon from "@/assets/pdf-sign-icon.png";

const BottomNav = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { t } = useLanguage();

  const isActive = (path: string) => location.pathname === path;

  const navBtn = (path: string, icon: React.ReactNode, label: string) => (
    <button
      onClick={() => navigate(path)}
      className={`flex flex-col items-center justify-center gap-0.5 min-w-[44px] min-h-[44px] py-2 px-1 text-xs transition-colors ${
        isActive(path) ? "text-primary font-semibold" : "text-muted-foreground active:text-foreground"
      }`}
    >
      {icon}
      <span className="truncate max-w-[3.5rem] text-[10px] leading-tight">{label}</span>
    </button>
  );

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      navigate("/sign", { state: { cameraFile: file } });
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-xl border-t border-border z-50 safe-bottom">
      <div className="max-w-lg mx-auto grid grid-cols-5 items-end px-1 pt-1 pb-[max(env(safe-area-inset-bottom,6px),6px)]">
        {/* Firma */}
        <div className="flex justify-center">
          {navBtn("/sign", <PenTool className="w-5 h-5" />, t("nav.sign"))}
        </div>

        {/* Assistente Documenti */}
        <div className="flex justify-center">
          {navBtn("/assistente-documenti", <Globe className="w-5 h-5" />, "Documenti")}
        </div>

        {/* Camera / Login – centro elevato */}
        <div className="flex justify-center items-end">
          {!user ? (
            <button
              onClick={() => navigate("/login")}
              className="flex flex-col items-center justify-center gap-1 min-w-[44px] min-h-[44px] py-2 px-2 text-primary font-semibold"
            >
              <User className="w-5 h-5" />
              <span className="text-[10px]">{t("nav.login")}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="relative -mt-4 flex flex-col items-center min-w-[44px]"
              aria-label={t("nav.photo")}
            >
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary shadow-lg ring-2 ring-primary/30 ring-offset-2 ring-offset-background flex items-center justify-center overflow-hidden active:scale-[0.97] active:bg-primary/90 transition-all">
                <img
                  src={pdfSignIcon}
                  alt=""
                  className="w-9 h-9 sm:w-10 sm:h-10 object-contain select-none pointer-events-none drop-shadow-sm"
                  draggable={false}
                />
                <span className="absolute bottom-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-background/95 text-primary shadow-sm border border-border/60">
                  <Camera className="w-3 h-3" strokeWidth={2.5} />
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5">{t("nav.photo")}</span>
            </button>
          )}
        </div>

        {/* Delega IA */}
        <div className="flex justify-center">
          {navBtn("/delega-ia", <Bot className="w-5 h-5" />, t("nav.delegaIA"))}
        </div>

        {/* Home */}
        <div className="flex justify-center">
          {navBtn("/", <Home className="w-5 h-5" />, "Home")}
        </div>
      </div>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleCameraCapture}
      />
    </nav>
  );
};

export default BottomNav;
