-- ============================================================================
-- AWUTUMAN PREPARATORY SCHOOL - DATABASE (Supabase)
-- SCRIPT 5 OF 5: MAKE YOURSELF THE FIRST ADMINISTRATOR
--
-- 1) Change the two values in the first lines below (email + name).
-- 2) Run it. It works in either order:
--      - if you have ALREADY signed up on the website, it promotes you now;
--      - if you have NOT signed up yet, it reserves the admin role, and you
--        become admin the moment you sign up with this exact email.
-- 3) Log in on the website at /login. Use "Add teacher" / "Staff invitations"
--    in the dashboard for everyone else.
-- ============================================================================

do $$
declare
  v_email text := lower(btrim('PUT_YOUR_EMAIL_HERE@gmail.com'));   -- <-- CHANGE
  v_name  text := 'PUT YOUR FULL NAME HERE';                        -- <-- CHANGE
begin
  if v_email like 'put_your_email_here%' then
    raise exception 'Please edit the email and name at the top of this script first.';
  end if;

  -- already registered? promote now
  update public.profiles set role = 'admin' where email = v_email;

  -- not registered yet? reserve the admin role for sign-up
  insert into public.staff_invitations (email, role, full_name, used, expires_at)
  select v_email, 'admin', v_name, false, now() + interval '30 days'
  where not exists (select 1 from public.profiles where email = v_email)
  on conflict (email) do update
    set role = 'admin', full_name = excluded.full_name, used = false,
        expires_at = excluded.expires_at;
end $$;

-- Check the result (you should see your email with role = admin, or an invitation):
select 'profile' as kind, email, role from public.profiles where role = 'admin'
union all
select 'invitation', email, role from public.staff_invitations where used = false;
