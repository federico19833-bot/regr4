import { CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { validateCF } from "@/lib/codiceFiscale";

interface Props {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  label?: string;
}

export default function CodiceFiscaleInput({ value, onChange, placeholder, label }: Props) {
  const isValid = value.length === 16 && validateCF(value);
  const isInvalid = value.length === 16 && !validateCF(value);

  return (
    <div className="space-y-1">
      {label && <Label className="text-sm font-medium">{label}</Label>}

      <div className="relative">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder={placeholder ?? "Codice fiscale"}
          maxLength={16}
          className={`pr-8 font-mono tracking-wide ${
            isValid
              ? "border-green-500 focus-visible:ring-green-500"
              : isInvalid
                ? "border-red-500 focus-visible:ring-red-500"
                : ""
          }`}
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2">
          {isValid && <CheckCircle2 className="w-4 h-4 text-green-500" />}
          {isInvalid && <XCircle className="w-4 h-4 text-red-500" />}
        </span>
      </div>

      {isInvalid && (
        <p className="text-xs text-red-500">Codice fiscale non valido — controlla i dati.</p>
      )}
      {isValid && (
        <p className="text-xs text-green-600">Codice fiscale valido ✓</p>
      )}
    </div>
  );
}
