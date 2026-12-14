# Project memory

## Product intent & audience

- FanFaster (fanfaster.uz): Uzbek-language legal education platform; primary users access via phone and Telegram (Mini App). (Stack and workflow details live in `.bolt/prompt`.)
- Key feature: "Savol–Javob" (Q&A) study system where teachers (ustozlar) add question/answer content, with file-upload-based import (Word/PDF).
- Teacher (ustoz) panel includes login (`ustoz` table); students table (`talabalar`) also exists.

## Brand personality & voice

- Teacher-facing panels should be forgiving: show parsed result counts and let the teacher review before saving; fallback to manual paste if format detection fails.

## Visual design & UX direction

- Preserve existing design language (colors, fonts, radii, navigation) when modifying panels; don't rewrite working UI.
- Q&A teacher panel flow: sections (bo'limlar) → chapters (boblar) → questions (savollar); manual paste entry point remains unchanged alongside file upload.
- File import UX: teacher picks Word or PDF via clearly visible per-chapter buttons → auto-parse → detected question count shown → teacher confirms → save; on parse failure, raw text loads into the manual field.
- Upload buttons must be explicitly visible in the chapter UI: separate **Word (.docx)** and **PDF (.pdf)** buttons under each Bob in "Yangi bo'lim", and in the paste/add-questions modal for existing chapters (user had trouble finding hidden/generic buttons).

## Decisions, constraints & rationale

- Q&A DB schema: `sj_bolimlar` → `sj_boblar` → `sj_savollar`; questions were previously added only via manual paste (`N. Savol: ... Javob: ...`).
- File import is client-side using already-installed libs: `mammoth` (DOCX), `pdfjs-dist` (PDF), `xlsx` — no new dependencies.
- Parser handles numbered questions; seminar headers (`1-SEMINAR. ...`) and topic headings are skipped. Verified: 450 questions parsed from sample DOCX, 0 errors.
- Word vs PDF offered as distinct buttons routing to the matching parser.
- Domain URLs not hardcoded (`url.origin` used).
- Auth/DB grants: a login failure (401) on the `ustoz` table was caused by missing SELECT grants for `anon`/`authenticated` (only DELETE was granted) despite a correct policy `ustoz_all`. Fixed via migration granting full CRUD to those roles; verified with `get_security_posture`. Lesson: when RLS policy looks right but queries 401, check table-level **grants**, not just policies.
- Live-site changes not appearing was diagnosed as **domain connected to an old deployment**, not cache — Cloudflare purge cache didn't help because the new build wasn't deployed to that domain. Reconnecting the domain / pressing Publish in Bolt is a user-side action outside the session.

## Open questions & assumptions

- PDF parsing path (pdf.js) is UNVERIFIED in-browser — only DOCX sample tested.
- Parser tolerance for minor format variations (no numbering, multi-line answers) not confirmed against real files.
- Live site login fix and Word/PDF buttons UNVERIFIED until user re-links the domain / publishes and tests.