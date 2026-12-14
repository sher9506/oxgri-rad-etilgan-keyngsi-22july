/*
# Lock down parol_reset_kodlar (server-side password reset)

1. Modified Tables
- `parol_reset_kodlar`: no data changes. Privileges only.

2. Security changes
- Previously anon/authenticated had full CRUD (open policies "anon_*_reset_kodlar"),
  so any browser could insert and read OTP reset codes directly — a security hole.
- This migration REVOKES all table privileges from anon and authenticated and drops
  those four open policies. RLS stays enabled.
- OTP creation, validation and claiming now happen only inside the
  `ustoz-parol-tiklash` edge function, which uses service_role (keeps its grants).
- Frontend no longer reads or writes this table directly.
*/

REVOKE ALL ON public.parol_reset_kodlar FROM anon, authenticated;

DROP POLICY IF EXISTS "anon_delete_reset_kodlar" ON public.parol_reset_kodlar;
DROP POLICY IF EXISTS "anon_insert_reset_kodlar" ON public.parol_reset_kodlar;
DROP POLICY IF EXISTS "anon_select_reset_kodlar" ON public.parol_reset_kodlar;
DROP POLICY IF EXISTS "anon_update_reset_kodlar" ON public.parol_reset_kodlar;