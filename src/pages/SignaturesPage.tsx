import { useState, useEffect } from "react";
import { Plus, Trash2, Camera, PenTool, ArrowLeft, FileText, Bot, Clock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import SignatureCanvas from "@/components/SignatureCanvas";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDocumentHistory, type DocumentHistoryEntry } from "@/hooks/useDocumentHistory";

interface Signature {
  id: string;
  name: string;
  image_data: string;
  created_at: string;
}

type Tab = "firme" | "documenti";

const DOC_TYPE_LABEL: Record<string, { label: string; icon: React.ReactNode }> = {
  documento_firmato: { label: "Documento firmato", icon: <PenTool className="w-4 h-4 text-primary" /> },
  delega: { label: "Delega IA", icon: <Bot className="w-4 h-4 text-violet-500" /> },
};

const SignaturesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { fetchHistory, deleteEntry } = useDocumentHistory();

  const [activeTab, setActiveTab] = useState<Tab>("firme");
  const [signatures, setSignatures] = useState<Signature[]>([]);
  const [history, setHistory] = useState<DocumentHistoryEntry[]>([]);
  const [loadingSigs, setLoadingSigs] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [sigName, setSigName] = useState("Firma");
  const [sigData, setSigData] = useState<string | null>(null);
  const [isCameraImage, setIsCameraImage] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) { navigate("/login"); return; }
    loadSignatures();
    loadHistory();
  }, [user]);

  const loadSignatures = async () => {
    const { data, error } = await supabase
      .from("signatures")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setSignatures(data);
    setLoadingSigs(false);
  };

  const loadHistory = async () => {
    const data = await fetchHistory();
    setHistory(data);
    setLoadingHistory(false);
  };

  const handleSave = async () => {
    if (!sigData || !user) return;
    setSaving(true);
    const { error } = await supabase.from("signatures").insert({
      user_id: user.id,
      name: sigName || "Firma",
      image_data: sigData,
    });
    if (error) {
      toast.error(t("sig.saveError"));
    } else {
      toast.success(t("sig.saved"));
      setShowAdd(false);
      setSigData(null);
      setSigName("Firma");
      loadSignatures();
    }
    setSaving(false);
  };

  const handleDeleteSig = async (id: string) => {
    const { error } = await supabase.from("signatures").delete().eq("id", id);
    if (!error) {
      setSignatures((s) => s.filter((sig) => sig.id !== id));
      toast.success(t("sig.deleted"));
    }
  };

  const handleDeleteHistory = async (id: string) => {
    await deleteEntry(id);
    setHistory((h) => h.filter((e) => e.id !== id));
    toast.success("Voce eliminata");
  };

  const handleReuse = (entry: DocumentHistoryEntry) => {
    if (entry.doc_type === "delega") {
      navigate("/delega-ia");
    } else {
      navigate("/sign");
    }
  };

  const handleCameraCapture = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.capture = "environment";
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { setSigData(reader.result as string); setIsCameraImage(true); };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  if (!user) return null;

  return (
    <div className="min-h-screen pb-24 pt-nav">
      <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">{t("sig.title")}</h1>
        </div>

        {/* Tabs */}
        <div className="flex bg-muted rounded-xl p-1 gap-1">
          <button
            onClick={() => setActiveTab("firme")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "firme"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <PenTool className="w-4 h-4" />
            Firme salvate
            {signatures.length > 0 && (
              <span className="bg-primary/15 text-primary text-xs px-1.5 py-0.5 rounded-full font-semibold">
                {signatures.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("documenti")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "documenti"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Clock className="w-4 h-4" />
            Storico documenti
            {history.length > 0 && (
              <span className="bg-primary/15 text-primary text-xs px-1.5 py-0.5 rounded-full font-semibold">
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* ── Tab: Firme salvate ── */}
        {activeTab === "firme" && (
          <div className="space-y-4">
            {!showAdd && (
              <Button onClick={() => setShowAdd(true)} className="gap-2">
                <Plus className="w-4 h-4" /> {t("sig.new")}
              </Button>
            )}

            {showAdd && (
              <div className="bg-card border border-border rounded-xl p-5 space-y-4">
                <Input
                  placeholder={t("sig.namePlaceholder")}
                  value={sigName}
                  onChange={(e) => setSigName(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={handleCameraCapture}>
                    <Camera className="w-4 h-4" /> {t("sig.takePhoto")}
                  </Button>
                </div>
                {isCameraImage && sigData ? (
                  <div className="border border-border rounded-xl overflow-hidden bg-muted p-2 relative">
                    <img src={sigData} alt={t("sig.captured")} className="max-h-40 mx-auto" />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={() => { setSigData(null); setIsCameraImage(false); }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <SignatureCanvas onSignatureChange={(data) => { setSigData(data); setIsCameraImage(false); }} />
                )}
                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={!sigData || saving} className="gap-2">
                    <PenTool className="w-4 h-4" /> {saving ? t("sig.saving") : t("sig.save")}
                  </Button>
                  <Button variant="ghost" onClick={() => { setShowAdd(false); setSigData(null); setIsCameraImage(false); }}>
                    {t("sig.cancel")}
                  </Button>
                </div>
              </div>
            )}

            {loadingSigs ? (
              <p className="text-muted-foreground text-sm">{t("sig.loading")}</p>
            ) : signatures.length === 0 ? (
              <div className="text-center py-16">
                <PenTool className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">{t("sig.noSignatures")}</p>
                <p className="text-sm text-muted-foreground mt-1">{t("sig.addFirst")}</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {signatures.map((sig) => (
                  <div key={sig.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                    <div className="w-28 h-14 border border-border rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
                      <img src={sig.image_data} alt={sig.name} className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{sig.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(sig.created_at).toLocaleDateString("it-IT")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteSig(sig.id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Storico documenti ── */}
        {activeTab === "documenti" && (
          <div className="space-y-3">
            {loadingHistory ? (
              <p className="text-muted-foreground text-sm">Caricamento...</p>
            ) : history.length === 0 ? (
              <div className="text-center py-16 space-y-3">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto" />
                <p className="text-muted-foreground font-medium">Nessun documento nello storico</p>
                <p className="text-sm text-muted-foreground">
                  I documenti che firmi o scarichi appariranno qui automaticamente.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate("/sign")} className="gap-2 mt-2">
                  <PenTool className="w-4 h-4" /> Firma un documento
                </Button>
              </div>
            ) : (
              <>
                <p className="text-xs text-muted-foreground px-1">
                  {history.length} documento{history.length !== 1 ? "i" : ""} · clicca "Riusa" per tornare alla sezione corrispondente
                </p>
                <div className="grid gap-2">
                  {history.map((entry) => {
                    const typeInfo = DOC_TYPE_LABEL[entry.doc_type] ?? DOC_TYPE_LABEL.documento_firmato;
                    return (
                      <div
                        key={entry.id}
                        className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3"
                      >
                        {/* Icon */}
                        <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          {typeInfo.icon}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{entry.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{typeInfo.label}</span>
                            <span className="text-muted-foreground/40 text-xs">·</span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(entry.created_at).toLocaleDateString("it-IT", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5 text-xs h-8 px-2.5"
                            onClick={() => handleReuse(entry)}
                          >
                            <RotateCcw className="w-3 h-3" /> Riusa
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => handleDeleteHistory(entry.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SignaturesPage;
