# Project memory

## Product intent & audience

- FanFaster (fanfaster.uz): Uzbek-language legal education platform; primary users access via phone and Telegram (Mini App). (Stack and workflow details live in `.bolt/prompt`.)
- "Savol–Javob" (Q&A) study system: teachers (ustozlar) add question/answer content via file upload (Word/PDF) or manual paste.
- Teacher (`ustoz` table) and student (`talabalar`) tables exist.
- Q&A content is gated: guests see only a "Tizimga kirish" button (no demo access), including on deep links.
- "O'quv materiallar" section stores files (docx/pdf/audio/video) in Supabase Storage, addressable via deep links like `?tab=oqmatlar/<ids...>`.

## Brand personality & voice

- Teacher-facing panels should be forgiving: show parsed result counts, allow review before saving, fall back to manual paste on parse failure.

## Visual design & UX direction

- Preserve existing design language (colors, fonts, radii, navigation); don't rewrite working UI.
- Q&A teacher flow: sections (bo'limlar) → chapters (boblar) → questions (savollar); manual paste entry alongside file upload.
- File import UX: separate visible **Word (.docx)** and **PDF (.pdf)** buttons under each Bob and in the paste/add-questions modal → auto-parse → detected count shown → confirm → save; on failure, raw text loads into the manual field.
- Deep links (`?tab=oqmatlar/...`) open targets without timing hacks: the materials page reads the URL itself and auto-opens after sections load.

## Decisions, constraints & rationale

- Q&A DB schema: `sj_bolimlar` → `sj_boblar` → `sj_savollar`.
- Client-side file import with existing libs: `mammoth` (DOCX), `pdfjs-dist` (PDF), `xlsx` — no new deps. Parser skips seminar/topic headings; verified 450 questions parsed from sample DOCX, 0 errors.
- Storage bucket `oq-materiallar` created (50 MB, Word/PDF/audio/video).
- Teacher login: account has **two password columns** — legacy plain SHA-256 in `password_hash` and bcrypt (Telegram bot–written) in `parol_hash`. Login now checks both columns (with a `sha256` helper built on `parolHashla`); legacy passwords (e.g. old phone-registered accounts) work again. Verify column names against the real schema before use.
- RLS lesson: 401 on `ustoz` login despite correct policy `ustoz_all` was missing table-level grants for `anon`/`authenticated`; fixed via full-CRUD migration. Check **grants**, not just policies.
- Deep link fix: old fixed 800ms event timer fired before the lazy materials page mounted; replaced with URL reading by the page. Build passes (TEKSHIRILDI).
- "Fixes not live" on fanfaster.uz usually means an old deployment — cache purge doesn't help without a new publish (user-side action).
- No `typecheck` script existed; added. It fails on pre-existing TS errors; the build itself passes.

## Open questions & assumptions

- PDF parsing path (pdf.js) UNVERIFIED in-browser — only DOCX sample tested.
- Parser tolerance for format variations (no numbering, multi-line answers) unconfirmed.
- Pre-existing TypeScript errors need cleanup for typecheck to pass.
- Live behavior of dual-column login fix and other fixes (deep links, bucket, gating, Word/PDF buttons) UNVERIFIED until the user publishes and tests.