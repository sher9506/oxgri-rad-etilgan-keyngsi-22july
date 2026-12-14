# Project memory

## Product intent & audience

- FanFaster (fanfaster.uz): Uzbek-language legal education platform; primary users access via phone and Telegram (Mini App). (Stack and workflow details live in `.bolt/prompt`.)
- Key feature: "Savol–Javob" (Q&A) study system where teachers (ustozlar) add question/answer content, with file-upload-based import (Word/PDF).
- Teacher (`ustoz` table) and student (`talabalar`) tables exist.
- Q&A content is gated: guests see only a "Tizimga kirish" button — no demo questions/access; gate also applies to deep links.
- "O'quv materiallar" (study materials) section stores files (docx/pdf/audio/video) in Supabase Storage, addressable via deep links like `?tab=oqmatlar/<ids...>`.

## Brand personality & voice

- Teacher-facing panels should be forgiving: show parsed result counts and let the teacher review before saving; fallback to manual paste if format detection fails.

## Visual design & UX direction

- Preserve existing design language (colors, fonts, radii, navigation); don't rewrite working UI.
- Q&A teacher panel flow: sections (bo'limlar) → chapters (boblar) → questions (savollar); manual paste entry point remains alongside file upload.
- File import UX: visible separate **Word (.docx)** and **PDF (.pdf)** buttons under each Bob and in the paste/add-questions modal (user had trouble finding hidden buttons) → auto-parse → detected question count shown → confirm → save; on parse failure, raw text loads into the manual field.
- Deep links (`?tab=oqmatlar/...`) must open the target material without relying on timing hacks: the materials page reads the URL itself and auto-opens after sections load.

## Decisions, constraints & rationale

- Q&A DB schema: `sj_bolimlar` → `sj_boblar` → `sj_savollar`.
- Client-side file import with existing libs: `mammoth` (DOCX), `pdfjs-dist` (PDF), `xlsx` — no new deps. Parser skips seminar headers/topic headings. Verified: 450 questions parsed from sample DOCX, 0 errors.
- Storage bucket `oq-materiallar` was missing (caused `Bucket not found`); created with 50 MB limit and Word/PDF/audio/video permissions. Credentials never hardcoded or exposed.
- 401 on `ustoz` login was missing table-level grants for `anon`/`authenticated` despite correct policy `ustoz_all`; fixed via migration with full CRUD. Lesson: when RLS looks right but queries 401, check **grants**, not just policies.
- `?tab=oqmatlar/...` deep link fix: old mechanism used a fixed 800ms event timer that fired before the lazy materials page mounted, losing the event; replaced with the page reading the URL directly. Build passes (TEKSHIRILDI).
- fanfaster.uz serving an old deployment was the recurring cause of "fixes not live"; cache purge doesn't help when a new build isn't published. Domain reconnection/publish is a user-side action.
- No `typecheck` script existed; added. Typecheck fails on pre-existing TS errors (build itself passes).

## Open questions & assumptions

- PDF parsing path (pdf.js) UNVERIFIED in-browser — only DOCX sample tested.
- Parser tolerance for minor format variations (no numbering, multi-line answers) unconfirmed.
- Pre-existing TypeScript errors need cleanup for typecheck to pass.
- Live site reflects deep-link fix, bucket fix, login gating, Word/PDF buttons only after user publishes and tests — UNVERIFIED.