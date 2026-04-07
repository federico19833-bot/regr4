/** Mappa errori Supabase Auth → chiavi i18n (login.*) */
export function authErrorTranslationKey(err: unknown): string | null {
  const e = err as { message?: string; code?: string };
  const code = (e?.code ?? "").toLowerCase();
  const msg = (e?.message ?? "").toLowerCase();

  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) {
    return "login.errorEmailNotConfirmed";
  }
  if (
    code === "invalid_credentials" ||
    msg.includes("invalid login credentials") ||
    msg.includes("invalid_credentials")
  ) {
    return "login.errorInvalidCredentials";
  }
  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered") ||
    code === "signup_disabled"
  ) {
    return "login.errorUserAlreadyRegistered";
  }
  if (msg.includes("password") && (msg.includes("least") || msg.includes("6"))) {
    return "login.errorWeakPassword";
  }
  return null;
}
