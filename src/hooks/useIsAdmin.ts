import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { isConfiguredAdminOwnerEmail } from "@/lib/admin-access";

/**
 * Admin se: email è in VITE_ADMIN_OWNER_EMAILS oppure ruolo `admin` in DB (has_role).
 * Resti connesso con il solito account; non serve un secondo login.
 */
export function useIsAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [roleAdmin, setRoleAdmin] = useState<boolean | null>(null);

  const isOwnerEmail = Boolean(user?.email && isConfiguredAdminOwnerEmail(user.email));

  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      setRoleAdmin(false);
      return;
    }

    if (isConfiguredAdminOwnerEmail(user.email)) {
      setRoleAdmin(null);
      return;
    }

    let cancelled = false;
    setRoleAdmin(null);
    supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }).then(({ data, error }) => {
      if (cancelled) return;
      setRoleAdmin(Boolean(data) && !error);
    });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, user?.id, user?.email]);

  const isAdmin = isOwnerEmail || roleAdmin === true;
  const loading = authLoading || (Boolean(user) && !isOwnerEmail && roleAdmin === null);

  return { isAdmin, loading };
}
