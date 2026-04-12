import { Download, ScanText, FileDown } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const HowItWorks = () => {
  const { t } = useLanguage();

  const steps = [
    {
      icon: Download,
      title: t("how.step1Title"),
      description: t("how.step1Desc"),
    },
    {
      icon: ScanText,
      title: t("how.step2Title"),
      description: t("how.step2Desc"),
    },
    {
      icon: FileDown,
      title: t("how.step3Title"),
      description: t("how.step3Desc"),
    },
  ];

  return (
    <section className="py-16 sm:py-24 px-4 relative overflow-hidden">
      {/* Modern Background Blurs */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      
      <div className="max-w-4xl mx-auto text-center space-y-4 mb-12 sm:mb-20 relative z-10">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground">
          {t("how.title")}
        </h2>
        <p className="text-muted-foreground text-base sm:text-lg md:text-xl max-w-2xl mx-auto">
          {t("how.subtitle")}
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 lg:gap-12 relative z-10 items-stretch">
        {steps.map((step, i) => (
          <div 
            key={i} 
            className="group relative bg-card/50 backdrop-blur-sm rounded-3xl border border-border/50 p-8 sm:p-10 text-center shadow-sm hover:shadow-xl hover:shadow-primary/10 hover:-translate-y-2 transition-all duration-500 overflow-hidden"
          >
            {/* Background Number Indicator */}
            <div className="absolute -top-4 -right-4 text-9xl font-black text-foreground/[0.03] select-none pointer-events-none group-hover:-translate-y-2 group-hover:scale-110 transition-transform duration-500">
              {i + 1}
            </div>

            <div className="relative z-10">
              {/* Icon Container with modern styling */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-6 group-hover:scale-110 group-hover:bg-primary/20 transition-all duration-500 shadow-inner">
                <step.icon className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
              </div>
              
              <h3 className="text-xl sm:text-2xl font-bold text-card-foreground mb-3">{step.title}</h3>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{step.description}</p>
            </div>
            
            {/* Bottom gradient accent */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;
