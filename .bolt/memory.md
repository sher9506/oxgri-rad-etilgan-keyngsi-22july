# Project memory

## Product intent & audience

- FanFaster (fanfaster.uz): Uzbek-language legal education platform; primary users access via phone and Telegram (Mini App). (Stack and workflow details live in `.bolt/prompt`.)
- Key feature: "Savol–Javob" (Q&A) study system where teachers (ustozlar) add question/answer content, with file-upload-based import (Word/PDF).

## Brand personality & voice

- Teacher-facing panels should be forgiving: show parsed result counts and let the teacher review before saving; fallback to manual paste if format detection fails.

## Visual design & UX direction

- Preserve existing design language (colors, fonts, radii, navigation) when modifying panels; don't rewrite working UI.
- Q&A teacher panel flow: sections (bo'limlar) → chapters (boblar) → questions (savollar); manual paste entry point remains unchanged alongside file upload.
- File import UX: teacher picks Word or PDF via clearly visible per-chapter buttons → auto-parse → detected question count shown → teacher confirms → save; on parse failure, raw text loads into the manual field.
- Upload buttons must be explicitly visible in the chapter UI: separate **Word (.docx)** and **PDF (.pdf)** buttons under each Bob in "Yangi bo'lim", and in the paste/add-questions modal for existing chapters (a user had trouble finding them as hidden/generic buttons).

## Decisions, constraints & rationale

- Q&A DB schema: `sj_bolimlar` → `sj_boblar` → `sj_savollar`; questions were previously added only via manual paste (`N. Savol: ... Javob: ...`).
- File import is client-side using already-installed libs: `mammoth` (DOCX), `pdfjs-dist` (PDF), `xlsx` — no new dependencies.
- Parser handles numbered questions (`1. Savol: ...` + `Javob: ...`); seminar headers (`1-SEMINAR. ...`) and topic headings are skipped. Verified: 450 questions parsed from sample DOCX with 0 errors.
- Word vs PDF are offered as distinct buttons routing to the matching parser.
- Domain URLs not hardcoded (`url.origin` used) per global rules.

## Open questions & assumptions

- PDF parsing path (pdf.js) is UNVERIFIED in-browser — only DOCX sample tested; user should test with a real PDF.
- Parser tolerance for minor format variations (no numbering, multi-line answers) not yet confirmed against real files.