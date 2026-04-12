import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { PenTool, Mail, Lock, User, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { authErrorTranslationKey } from "@/lib/auth-errors";

type LoginLocationState = { from?: string; forwardState?: unknown };

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const goAfterAuth = () => {
    const s = location.state as LoginLocationState | null;
    if (s?.from) {
      const path = s.from.startsWith("/") ? s.from : `/${s.from}`;
      const st = s.forwardState;
      if (st != null && typeof st === "object" && !Array.isArray(st) && Object.keys(st as object).length > 0) {
        navigate(path, { state: st });
      } else {
        navigate(path);
      }
    } else {
      navigate("/");
    }
  };
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: { display_name: displayName || undefined },
          },
        });
        if (error) throw error;
        if (data.session) {
          toast.success(t("login.success"));
          goAfterAuth();
        } else {
          toast.success(t("login.checkEmail"));
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(t("login.success"));
        goAfterAuth();
      }
    } catch (err: unknown) {
      const key = authErrorTranslationKey(err);
      const message = key
        ? t(key)
        : err instanceof Error
          ? err.message
          : t("common.unknownError");
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error(t("login.emailRequiredForResend"));
      return;
    }
    setResendLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: trimmed,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
        },
      });
      if (error) throw error;
      toast.success(t("login.resendConfirmationSuccess"));
    } catch (err: unknown) {
      const key = authErrorTranslationKey(err);
      toast.error(
        key ? t(key) : err instanceof Error ? err.message : t("login.resendConfirmationError"),
      );
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pb-24">
      <div className="w-full max-w-sm space-y-6 sm:space-y-8">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-3 sm:mb-4">
            <PenTool className="w-6 h-6 text-primary" />
            <span className="text-xl font-bold text-foreground">FirmaDoc</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">
            {isSignUp ? t("login.createAccount") : t("login.signIn")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isSignUp ? t("login.signUpSubtitle") : t("login.signInSubtitle")}
          </p>
          {(location.state as LoginLocationState | null)?.from && (
            <p className="text-sm text-primary font-medium pt-1">{t("login.redirectHint")}</p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div className="space-y-2">
              <Label htmlFor="displayName">{t("login.name")}</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="displayName"
                  type="text"
                  placeholder={t("login.yourName")}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="pl-9 h-11 sm:h-10 text-base sm:text-sm"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="email">{t("login.email")}</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="email"
                type="email"
                placeholder="email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="pl-9 h-11 sm:h-10 text-base sm:text-sm"
                autoComplete="email"
                inputMode="email"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">{t("login.password")}</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="pl-9 pr-10 h-11 sm:h-10 text-base sm:text-sm"
                autoComplete={isSignUp ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {!isSignUp && (
            <div className="text-right">
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                {t("login.forgotPassword")}
              </Link>
            </div>
          )}

          <Button type="submit" className="w-full h-11 sm:h-10 text-base sm:text-sm" disabled={loading}>
            {loading ? t("login.loading") : isSignUp ? t("login.register") : t("login.signIn")}
          </Button>
        </form>

        <div className="space-y-2 px-1">
          <p className="text-xs text-muted-foreground text-center leading-relaxed">
            {isSignUp ? t("login.signupConfirmHint") : t("login.troubleHint")}
          </p>
          <p className="text-xs text-muted-foreground text-center leading-relaxed">{t("login.noSmtpHint")}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={resendLoading || !email.trim()}
            onClick={handleResendConfirmation}
          >
            {resendLoading ? t("login.resendConfirmationSending") : t("login.resendConfirmation")}
          </Button>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          {isSignUp ? t("login.haveAccount") : t("login.noAccount")}{" "}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-primary hover:underline font-medium"
          >
            {isSignUp ? t("login.signIn") : t("login.register")}
          </button>
        </p>

        <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <Link to="/privacy" className="hover:text-foreground hover:underline">Privacy</Link>
          <Link to="/terms" className="hover:text-foreground hover:underline">Termini</Link>
          <Link to="/cookies" className="hover:text-foreground hover:underline">Cookie</Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
