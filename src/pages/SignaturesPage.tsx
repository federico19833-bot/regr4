import { useState, useEffect } from "react";
import { Plus, Trash2, Camera, PenTool, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import SignatureCanvas from "@/components/SignatureCanvas";
import { useLanguage } from "@/contexts/LanguageContext";

interface Signature {
  id: string;
  name: string;
  image_data: string;
  created_at: string;
}

const SignaturesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [signatures, setSignatures] = useState<Signature[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [sigName, setSigName] = useState("Firma");
  const [sigData, setSigData] = useState<string | null>(null);
  const [isCameraImage, setIsCameraImage] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    fetchSignatures();
  }, [user]);

  const fetchSignatures = async () => {
    const { data, error } = await supabase
      .from("signatures")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setSignatures(data);
    setLoading(false);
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
      fetchSignatures();
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("signatures").delete().eq("id", id);
    if (!error) {
      setSignatures((s) => s.filter((sig) => sig.id !== id));
      toast.success(t("sig.deleted"));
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
      reader.onload = () => {
        setSigData(reader.result as string);
        setIsCameraImage(true);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background pb-24 pt-20 sm:pt-24">
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">{t("sig.title")}</h1>
        </div>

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
              <div className="border border-border rounded-xl overflow-hidden bg-muted p-2 relative group">
                <img src={sigData} alt={t("sig.captured")} className="max-h-40 mx-auto" />
                <Button 
                  variant="destructive" 
                  size="icon" 
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => { setSigData(null); setIsCameraImage(false); }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <SignatureCanvas onSignatureChange={(data) => {
                setSigData(data);
                setIsCameraImage(false);
              }} />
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

        {loading ? (
          <p className="text-muted-foreground text-sm">{t("sig.loading")}</p>
        ) : signatures.length === 0 ? (
          <div className="text-center py-16">
            <PenTool className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">{t("sig.noSignatures")}</p>
            <p className="text-sm text-muted-foreground mt-1">{t("sig.addFirst")}</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {signatures.map((sig) => (
              <div key={sig.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                <div className="w-32 h-16 border border-border rounded-lg overflow-hidden bg-muted flex items-center justify-center">
                  <img src={sig.image_data} alt={sig.name} className="max-w-full max-h-full object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{sig.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(sig.created_at).toLocaleDateString("it-IT")}
                  </p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(sig.id)} className="text-muted-foreground hover:text-destructive">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SignaturesPage;
