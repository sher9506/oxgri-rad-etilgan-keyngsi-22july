/*
# Grant ustoz jadvalida SELECT/INSERT/UPDATE huquqlari (anon + authenticated)

1. Muammo (plain-English)
- Ustoz logini (`+998902686363` va boshqalar) brauzer `anon` key orqali
  `ustoz` jadvalidan o'qiydi (telefon/username bo'yicha qidiruv).
- Jadvalda RLS yoqilgan va `ustoz_all` policy'si mavjud (USING true), lekin
  grantlar bilan `anon`/`authenticated` rollarida faqat DELETE berilgan.
  Supabase Data API shu sababli har bir login so'rovini
  `42501 permission denied for table ustoz` (HTTP 401) bilan rad etadi.
- Demak policy to'g'ri, faqat privilege yetishmayapti.

2. O'zgarishlar
- `public.ustoz` jadvalida `anon` va `authenticated` rollariga:
  - SELECT — login so'rovi uchun (telefon/username + `parol_hash` solishtirish).
  - INSERT — ro'yxatdan o'tish / ustoz yaratish oqimlari uchun.
  - UPDATE — profil sozlamalari (blog_huquqi, ustoz_huquqi va h.k.) uchun.
- DELETE allaqachon berilgan, o'zgartirilmaydi.
- Schema o'zgarmaydi, hech qanday qator o'chmaydi yoki o'zgarmaydi — faqat
  GRANT qo'shiladi. Grantlar tabiiy idempotent (qayta ishga xavfsiz).

3. Xavfsizlik eslatmalari
- `parol_hash` ustuni maqsadli ochiq: parolni solishtirish mijoz tomonida
  (SHA-256 + salt) bajariladi, chunki loyihada Supabase Auth ishlatilmaydi.
  Policy `ustoz_all` (USING true) bilan barcha qatorlar o'qiladi — bu
  loyihaning atayin qilingan dizayni (loyihadagi boshqa `sj_*` jadvallar ham
  xuddi shunday ishlaydi).
- Yangi GRANTlar mavjud policy chegarasidan kengaytmaydi, faqat Data API'ga
  yopiq bo'lgan eshikni policy allaqachon ruxsat bergan darajada ochadi.
*/

GRANT SELECT, INSERT, UPDATE ON public.ustoz TO anon, authenticated;
