-- NaSher Mini App bosh ekrani uchun ochiq statistika: faqat ikki umumiy son, shaxsiy ma'lumot yo'q.
-- foydalanuvchi = Telegram orqali ro'yxatdan o'tganlar; savollar = barcha suhbatlardagi savollar yig'indisi.
create or replace function public.nasher_ochiq_statistika()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'foydalanuvchi', (select count(*) from talabalar where telegram_id is not null),
    'savollar', (select coalesce(sum(turns), 0) from nexus_chat_notebooks)
  );
$$;
revoke all on function public.nasher_ochiq_statistika() from public;
grant execute on function public.nasher_ochiq_statistika() to anon, authenticated;
