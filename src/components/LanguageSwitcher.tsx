import { useLanguage, LANG_FLAGS, type Lang } from "@/contexts/LanguageContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const langs: Lang[] = ["it", "en", "fr", "es", "de"];

const LanguageSwitcher = () => {
  const { lang, setLang } = useLanguage();

  return (
    <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
      <SelectTrigger
        aria-label="Lingua"
        className="w-auto gap-1 h-8 px-2 text-xs border-border bg-card/60 backdrop-blur shrink-0"
      >
        <SelectValue>
          <span>{LANG_FLAGS[lang]}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end" sideOffset={4}>
        {langs.map((l) => (
          <SelectItem key={l} value={l}>
            <span className="flex items-center gap-2">
              <span>{LANG_FLAGS[l]}</span>
              <span className="text-xs">{l.toUpperCase()}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default LanguageSwitcher;
