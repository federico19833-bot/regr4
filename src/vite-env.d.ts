/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string;
  readonly VITE_SUPABASE_PROJECT_ID?: string;
  /** Email amministratore (solo tu): separate da virgola se più di una. Stesso elenco del secret ADMIN_OWNER_EMAILS sulla function admin-users. */
  readonly VITE_ADMIN_OWNER_EMAILS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
