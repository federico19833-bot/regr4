import { Upload, Type, Bot, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import pdfSignIcon from "@/assets/pdf-sign-icon.png";

/* sparkle particles: 3 on inner orbit, 3 on outer orbit */
const SPARKLES = [
  { track: "inner", delay: 0,      size: 5,   color: "#00ff99" },
  { track: "inner", delay: -2.67,  size: 4,   color: "#00d4ff" },
  { track: "inner", delay: -5.33,  size: 4,   color: "#a855f7" },
  { track: "outer", delay: -1.5,   size: 4.5, color: "#00ff99" },
  { track: "outer", delay: -5.8,   size: 3.5, color: "#00d4ff" },
  { track: "outer", delay: -10.2,  size: 3.5, color: "#a855f7" },
] as const;

const HeroSection = ({ onUploadClick }: { onUploadClick?: () => void }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <section className="relative min-h-[60dvh] sm:min-h-[70dvh] flex flex-col items-center justify-center px-4 pt-12 sm:pt-20 pb-10 sm:pb-16"
      style={{ background: "var(--hero-gradient)" }}>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] sm:w-[600px] h-[200px] sm:h-[300px] bg-primary/10 rounded-full blur-[80px] sm:blur-[100px] pointer-events-none" />
      
      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4 sm:space-y-6">
        {/* ── Animated hero icon ── */}
        <div className="hero-img-wrap w-32 h-32 sm:w-64 sm:h-64 md:w-72 md:h-72 mx-auto mb-4 sm:mb-6">

          {/* Outer spinning gradient ring */}
          <div className="hero-ring-outer" />
          {/* Inner spinning ring (opposite direction) */}
          <div className="hero-ring-inner" />
          {/* Pulsing glow disc */}
          <div className="hero-glow-disc" />

          {/* Orbiting sparkle particles */}
          {SPARKLES.map((s, i) => (
            <div
              key={i}
              className={`hero-orbit-arm-${s.track}`}
              style={{ animationDelay: `${s.delay}s` }}
            >
              <div
                className="hero-sparkle-dot"
                style={{
                  width:  s.size,
                  height: s.size,
                  top:   -s.size / 2,
                  left:  -s.size / 2,
                  background: s.color,
                  boxShadow: `0 0 ${s.size * 2}px ${s.color}, 0 0 ${s.size * 4}px ${s.color}55`,
                  animationDelay: `${s.delay * -1}s`,
                }}
              />
            </div>
          ))}

          {/* Icon */}
          <img
            src={pdfSignIcon}
            alt="FirmaDoc"
            className="hero-img-main animate-[fade-in_0.8s_ease-out]"
          />
        </div>
        <h1 className="text-2xl sm:text-4xl md:text-6xl font-bold tracking-tight text-foreground leading-tight px-2">
          {t("hero.title")}{" "}
          <span className="text-primary">{t("hero.titleHighlight")}</span>
        </h1>
        <p className="text-sm sm:text-lg text-muted-foreground max-w-xl mx-auto px-2">
          {t("hero.subtitle")}
        </p>

        <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-2.5 sm:gap-3 pt-3 sm:pt-4 px-2">
          <Button size="lg" className="gap-2 px-6 sm:px-8 text-sm sm:text-base w-full sm:w-auto" onClick={onUploadClick}>
            <Upload className="w-4 h-4" />
            {t("hero.upload")}
          </Button>
          <Button size="lg" variant="outline" className="gap-2 px-6 sm:px-8 text-sm sm:text-base bg-primary text-primary-foreground hover:bg-primary/90 border-primary w-full sm:w-auto" onClick={() => navigate("/signatures")}>
            <PenTool className="w-4 h-4" />
            {t("hero.mySignatures")}
          </Button>
          <Button size="lg" variant="secondary" className="gap-2 px-6 sm:px-8 text-sm sm:text-base w-full sm:w-auto" onClick={() => navigate("/create-text")}>
            <Type className="w-4 h-4" />
            {t("hero.createText")}
          </Button>
        </div>
        <div className="flex justify-center px-2">
          <Button size="lg" variant="outline" className="gap-2 px-6 sm:px-8 text-sm sm:text-base w-full sm:max-w-md" onClick={() => navigate("/delega-ia")}>
            <Bot className="w-4 h-4" />
            {t("hero.delegaIA")}
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
