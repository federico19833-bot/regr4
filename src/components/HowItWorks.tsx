import { Download, PenTool, FileDown } from "lucide-react";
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
      icon: PenTool,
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
    <section className="py-12 sm:py-20 px-4">
      <div className="max-w-4xl mx-auto text-center space-y-3 sm:space-y-4 mb-8 sm:mb-14">
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground">{t("how.title")}</h2>
        <p className="text-muted-foreground text-sm sm:text-lg">
          {t("how.subtitle")}
        </p>
      </div>
      <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {steps.map((step, i) => (
          <div key={i} className="bg-card rounded-2xl border border-border p-6 sm:p-8 text-center space-y-3 sm:space-y-4 hover:shadow-lg transition-shadow">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto">
              <step.icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
            </div>
            <h3 className="text-base sm:text-lg font-semibold text-card-foreground">{step.title}</h3>
            <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">{step.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HowItWorks;
