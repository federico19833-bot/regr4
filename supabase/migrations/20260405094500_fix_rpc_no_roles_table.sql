CREATE OR REPLACE FUNCTION public.get_all_users_for_admin()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
  caller_email TEXT;
  is_admin BOOLEAN := false;
  has_roles_table BOOLEAN;
BEGIN
  -- Ottieni l'email del chiamante
  SELECT email INTO caller_email FROM auth.users WHERE id = auth.uid();
  
  -- Verifica prima se esiste la tabella user_roles (per evitare l'errore relation does not exist)
  SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'user_roles'
  ) INTO has_roles_table;

  IF has_roles_table THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = $1 AND role::text = ''admin'')'
    INTO is_admin
    USING auth.uid();
  END IF;

  -- Se l'email corrisponde a una di quelle hardcoded, è admin a prescindere
  IF caller_email IN ('federico1983@hotmail.it', 'federico19833@gmail.com') THEN
    is_admin := true;
  END IF;

  IF NOT is_admin THEN
    RAISE EXCEPTION 'Access Denied';
  END IF;

  -- Costruisci il JSON dinamicamente
  IF has_roles_table THEN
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
  ELSE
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
        'roles', '[]'::json
      )
    )
    INTO result
    FROM auth.users u;
  END IF;

  RETURN COALESCE(result, '[]'::json);
END;
$$;