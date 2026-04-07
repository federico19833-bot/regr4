import { PenTool, User, Bot, Camera, Home } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import { useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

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
      className={`flex flex-col items-center justify-center gap-0.5 min-w-0 min-h-0 py-1 text-[11px] transition-colors ${
        isActive(path) ? "text-primary font-semibold" : "text-muted-foreground active:text-foreground"
      }`}
    >
      {icon}
      <span className="truncate max-w-[4rem] text-[10px]">{label}</span>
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
      <div className="max-w-lg mx-auto grid grid-cols-3 items-end px-1 sm:px-2 pt-1.5 pb-[max(env(safe-area-inset-bottom,8px),8px)]">
        <div className="flex justify-center">
          {navBtn("/sign", <PenTool className="w-5 h-5" />, t("nav.sign"))}
        </div>

        <div className="flex justify-center items-end">
          {!user ? (
            <button
              onClick={() => navigate("/login")}
              className="flex flex-col items-center justify-center gap-0.5 min-w-0 min-h-0 py-1 text-primary font-semibold"
            >
              <User className="w-5 h-5" />
              <span className="text-[10px]">{t("nav.login")}</span>
            </button>
          ) : (
            <button
              onClick={() => cameraInputRef.current?.click()}
              className="relative -mt-4 flex flex-col items-center min-w-0 min-h-0"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg active:bg-primary/80 transition-colors">
                <Camera className="w-6 h-6" />
              </div>
              <span className="text-[10px] text-muted-foreground mt-0.5">{t("nav.photo")}</span>
            </button>
          )}
        </div>

        <div className="flex justify-center">
          {navBtn("/delega-ia", <Bot className="w-5 h-5" />, t("nav.delegaIA"))}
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
