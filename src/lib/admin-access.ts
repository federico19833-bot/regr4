/** Email amministratori (solo UI). Devono coincidere con il secret ADMIN_OWNER_EMAILS sulla Edge Function. */
export function parseAdminOwnerEmails(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isConfiguredAdminOwnerEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const set = parseAdminOwnerEmails(import.meta.env.VITE_ADMIN_OWNER_EMAILS);
  return set.has(email.trim().toLowerCase());
}
