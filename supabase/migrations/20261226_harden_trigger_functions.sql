-- Harden trigger functions against mutable search_path and public RPC exposure.

ALTER FUNCTION public.handle_new_user() SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
