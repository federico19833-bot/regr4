CREATE OR REPLACE FUNCTION public.get_all_users_for_admin()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
  caller_email TEXT;
  is_admin BOOLEAN;
BEGIN
  -- Ottieni l'email del chiamante
  SELECT email INTO caller_email FROM auth.users WHERE id = auth.uid();
  
  -- Verifica i permessi (aggiungiamo anche la seconda email che ho visto nell'immagine)
  is_admin := public.has_role(auth.uid(), 'admin') OR caller_email IN ('federico1983@hotmail.it', 'federico19833@gmail.com');
  
  IF NOT is_admin THEN
    RAISE EXCEPTION 'Access Denied';
  END IF;

  SELECT json_agg(
    json_build_object(
      'id', u.id,
      'email', u.email,
      'created_at', u.created_at,
      'last_sign_in_at', u.last_sign_in_at,
      'profile', (
         SELECT json_build_object('display_name', p.display_name, 'bio', p.bio)
         FROM public.profiles p WHERE p.user_id = u.id
      ),
      'roles', COALESCE((
         SELECT json_agg(r.role)
         FROM public.user_roles r WHERE r.user_id = u.id
      ), '[]'::json)
    )
  )
  INTO result
  FROM auth.users u;

  RETURN COALESCE(result, '[]'::json);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_all_users_for_admin() TO authenticated;
