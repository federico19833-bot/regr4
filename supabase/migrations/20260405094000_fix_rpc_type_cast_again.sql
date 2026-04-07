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
  -- Nota: per evitare errori di cast, castiamo prima 'admin' a TEXT e poi cerchiamo se corrisponde in user_roles.
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role::text = 'admin'
  ) INTO is_admin;

  IF NOT is_admin AND caller_email NOT IN ('federico1983@hotmail.it', 'federico19833@gmail.com') THEN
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