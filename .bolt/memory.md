# Project memory

## Product intent & audience

- FanFaster (fanfaster.uz): Uzbek-language legal education platform; primary users access via phone and Telegram (Mini App). (Details of stack/workflow live in `.bolt/prompt`.)
- Key feature: "Savol–Javob" (Q&A) study system where teachers (ustozlar) add question/answer content; recent work added file-upload-based Q&A import.

## Brand personality & voice

- Teacher-facing panels should be forgiving: show parsed result counts and let the teacher review before saving; fallback to manual paste if format detection fails.

## Visual design & UX direction

- Preserve existing design language (colors, fonts, radii, navigation) when modifying panels; don't rewrite working UI.
- Q&A teacher panel flow: sections (bo'limlar) → chapters (boblar) → questions (savollar); manual paste entry point must remain unchanged alongside file upload.
- File upload UX pattern: pick file → auto-parse → show number of detected questions → teacher confirms → save; on parse failure, load raw text into manual field.

## Decisions, constraints & rationale

- Q&A DB schema: tables `sj_bolimlar` → `sj_boblar` → `sj_savollar`; questions were previously added only via manual paste using format `N. Savol: ... Javob: ...`.
- File import implemented client-side using already-installed libs: `mammoth` (DOCX), `pdfjs-dist` (PDF), `xlsx` — no new dependencies added.
- Parser handles sample file format: numbered questions (`1. Savol: ...`) followed by `Javob: ...`; seminar headers (`1-SEMINAR. ...`) and topic headings are skipped. Verified: 450 questions parsed from sample DOCX with 0 errors.
- Upload entry points: "Fayldan yuklash" button per chapter in "Yangi bo'lim" creation, and "Fayl tanlash" in the add-questions modal for existing chapters.
- Domain URLs not hardcoded (`url.origin` used) per global rules.

## Open questions & assumptions

- PDF parsing path (pdf.js) is UNVERIFIED in browser — only DOCX sample was available; user should test with a PDF.
- Assumed parser tolerance for minor format variations is sufficient; edge cases (no numbering, multi-line answers) not yet confirmed against real files.