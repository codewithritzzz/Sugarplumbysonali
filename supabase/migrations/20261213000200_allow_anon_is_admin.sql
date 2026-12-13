-- Public read policies call is_admin(), so visitors must be able to run it (it returns false for them)
grant execute on function public.is_admin() to anon;
