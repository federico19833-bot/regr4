import { Upload, Type, Bot, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import pdfSignIcon from "@/assets/pdf-sign-icon.png";

const HeroSection = ({ onUploadClick }: { onUploadClick?: () => void }) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <section className="relative min-h-[60vh] sm:min-h-[70vh] flex flex-col items-center justify-center px-4 pt-12 sm:pt-20 pb-10 sm:pb-16"
      style={{ background: "var(--hero-gradient)" }}>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] sm:w-[600px] h-[200px] sm:h-[300px] bg-primary/10 rounded-full blur-[80px] sm:blur-[100px] pointer-events-none" />
      
      <div className="relative z-10 max-w-3xl mx-auto text-center space-y-4 sm:space-y-6">
        <img src={pdfSignIcon} alt="FirmaDoc" className="w-32 h-32 sm:w-64 sm:h-64 md:w-72 md:h-72 mx-auto mb-4 sm:mb-6 animate-[fade-in_0.8s_ease-out,scale-in_0.6s_ease-out] hover:scale-110 hover:rotate-3 transition-all duration-500 drop-shadow-2xl" />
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
