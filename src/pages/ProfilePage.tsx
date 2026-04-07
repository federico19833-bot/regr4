import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Save, Shield, ScanText, Loader2 } from "lucide-react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useNavigate } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { useOcrExtract } from "@/hooks/useOcrExtract";

const ProfilePage = () => {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { extractTextFromFile, extracting } = useOcrExtract();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login");
      return;
    }
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name, bio")
        .eq("user_id", user.id)
        .single();
      if (!error && data) {
        setDisplayName(data.display_name || "");
        setBio(data.bio || "");
      }
      setLoading(false);
    };
    fetchProfile();
  }, [user, authLoading, navigate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: displayName, bio })
        .eq("user_id", user.id);
      if (error) throw error;
      toast.success(t("profile.updated"));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t("common.error");
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading || authLoading || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">{t("profile.loading")}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-lg mx-auto px-4 py-10 space-y-8">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold text-foreground">{t("profile.title")}</h1>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <form onSubmit={handleSave} className="space-y-5">
            <div className="space-y-2">
              <Label>{t("login.email")}</Label>
              <Input value={user?.email || ""} disabled className="bg-muted" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayName">{t("profile.displayName")}</Label>
              <Input
                id="displayName"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("profile.yourName")}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="bio">{t("profile.bio")}</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-[10px] gap-1"
                  disabled={extracting}
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/*,application/pdf";
                    input.onchange = async (e: any) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const text = await extractTextFromFile(file);
                        if (text) setBio(text);
                      }
                    };
                    input.click();
                  }}
                >
                  {extracting ? <Loader2 className="w-3 h-3 animate-spin" /> : <ScanText className="w-3 h-3" />}
                  {extracting ? "Estrazione..." : "Estrai da foto"}
                </Button>
              </div>
              <Input
                id="bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={t("profile.bioPlaceholder")}
              />
            </div>

            <Button type="submit" className="w-full gap-2" disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? t("profile.saving") : t("profile.save")}
            </Button>
          </form>

          {!adminLoading && isAdmin && (
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2 mt-4"
              onClick={() => navigate("/admin")}
            >
              <Shield className="w-4 h-4" />
              {t("profile.adminArea")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
