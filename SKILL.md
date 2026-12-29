---
name: bugsaathi-intelligence
description: Guide development, debugging, and extension of the BugSaathi Intelligence web app (Node.js, Express, Vanilla HTML/CSS/JS, Google Gemini API) while preserving data honesty, security, and existing functionality.
---

# BugSaathi Intelligence Development Skill

Use these rules whenever working on the **BugSaathi Intelligence** codebase.

## 1. Preserve Working Architecture
- Keep the stack simple: **Node.js (ES modules) + Express + Vanilla HTML/CSS/JS + local JSON storage (`data/reports.json`)** unless the user explicitly asks to migrate.
- Never break existing report IDs (`BS-*`, `PN-*`, `IMP-*`), existing routes (`/api/health`, `/api/reports`, `/api/reports/:id`, `/api/reports/analyze`, `/api/intelligence`, `/api/releases/compare`), or user-submitted reports (`isSample: false`).
- Keep clean separation between:
  - `server.js` (HTTP routing, validation, uploads)
  - `services/geminiService.js` (Gemini SDK calls & schemas)
  - `services/analyticsService.js` (deterministic clustering, release math, metrics)
  - `services/intelligenceService.js` (merging live counts with cached Gemini narratives)
  - `services/reportStore.js` (JSON persistence & deduplication)
  - `public/` (frontend SPA)

## 2. Gemini API & Security Rules
- Always use the official `@google/genai` SDK on the backend only.
- Load `GEMINI_API_KEY` and `GEMINI_MODEL` exclusively from `.env` via `dotenv`.
- Default model: `gemini-3.5-flash-lite` (avoid `gemini-2.5-flash`, which returns `404` on newer API keys).
- **Never** expose `GEMINI_API_KEY`, Jira tokens, or any secrets in `public/`, API responses, logs, or Git commits.
- Validate all uploads (`multer` 2.x): images limited to PNG/JPEG/WebP ≤ 5 MB saved with UUID filenames; CSV ≤ 2 MB.
- Escape all user-supplied and AI-generated strings before inserting into HTML (`escapeHtml` in `public/utils.js`).

## 3. Data Accuracy & AI Honesty Rules (Mandatory)
- **Math belongs in code, not the LLM**: Compute all report counts, severity totals, build deltas, and percentages deterministically in `analyticsService.js`.
- **Never fabricate missing metadata**: Do not invent timestamps, build numbers, devices, or platforms.
- **Label sample data clearly**: Keep `isSample: true` records visually badged as `DEMO` and ensure demo reset (`POST /api/demo/reset`) never deletes `isSample: false` user/CSV records.
- **Distinguish confirmed vs suggested**:
  - In `stepsToReproduce`, mark inferred steps with `isSuggested: true`.
  - Record missing details in `missingInformation`.
  - Frame cluster root causes strictly as unconfirmed **Hypotheses** (`"Hypothesis: ..."`).
  - Always communicate **Correlation ≠ Causation** on release comparisons and handle low-sample builds gracefully.
- **Calibrated severity**: Support `Critical`, `Major`, `Minor`, and `Unknown` (and render legacy `High`/`Medium`/`Low` safely). Do not auto-label every freeze or gameplay complaint as `Critical`.

## 4. Verification Checklist After Any Change
1. Start the server (`npm start`) and verify `GET /api/health` returns `200 OK` without leaking any key.
2. Verify existing saved reports load cleanly and Overview KPIs match stored record counts.
3. Confirm English/Hinglish feedback + optional screenshot analysis works end-to-end.
4. Confirm CSV preview, import, and duplicate-skipping work without creating duplicate records.
5. Confirm related feedback groups sensibly while unrelated/vague feedback stays separated.
6. Confirm zero browser console errors and responsive layout on desktop and mobile.
