# BugSaathi: From Multilingual Player Chaos to Game QA Intelligence

**Subtitle:** An AI-powered early-warning, multimodal triage, and game-themed QA command deck that transforms English, Hindi, and Hinglish player complaints into structured bug reports, semantic issue clusters, and build-over-build release intelligence.

---

## Links

- **GitHub Repository:** https://github.com/Hakeem003/BugSaathi
- **Live Cloud Run App:** https://bugsaathi-185390200544.asia-south1.run.app
- **YouTube Demo Video (60–90s):** `[YOUTUBE_DEMO_VIDEO_URL — replace after recording]`
- **Event:** Gemini 4 Sprints — Hyderabad Edition (December 2026)

---

## Problem & Solution Overview

### The Problem
Modern video game studios—especially mobile, indie, and live-service teams across India and global markets—are buried under unstructured player complaints across Discord, Steam reviews, App Store reviews, Reddit, and support tickets. In practice, three bottlenecks slow QA teams down:

1. **Multilingual & slang noise:** Players frequently mix English, Hindi (Devanagari), and Hinglish (e.g., *"Bhai update 2.4 ke baad match jeet ke reward claim karta hoon, game freeze ho jaata hai aur coins add nahi hote"*), which generic keyword trackers miss.
2. **Incomplete, noisy bug reports:** Raw complaints lack repro steps, severity calibration, or structured visual findings from attached screenshots—and naive LLM wrappers often *hallucinate* missing device details or over-label every freeze as `Critical`.
3. **Blind spots after patches:** Studios struggle to tell whether a new build (`2.3 → 2.4`) coincided with a genuine emerging cluster (e.g., economy rollback or UI lockups) or isolated one-off complaints.

### Who It Is For
- **Game QA Leads & Testers** who want developer-ready tickets, explicit `Suggested` vs confirmed steps, visual screenshot findings, and checkable regression checklists.
- **Producers & Live-Service Directors** who need fast, honest build-over-build early-warning signals with clear report evidence IDs.
- **Indie & Regional Studios** needing zero-friction English/Hindi/Hinglish triage without complex enterprise infrastructure.

### What BugSaathi Does
**BugSaathi** (*"Bug Companion"*) is a single-server, zero-build-step **Game QA Command Deck** that turns messy player feedback into actionable studio intelligence:

- **Structured Bug Report Generation:** Converts English, Hindi, or Hinglish complaints + optional screenshots into clean professional English reports with calibrated severity (`Critical / Major / Minor / Unknown`), explicit `Suggested` tags on inferred steps, and `missingInformation` tracking.
- **Semantic Issue Clustering + Synthesis:** Groups related multilingual complaints deterministically, keeps isolated/vague complaints separate (*Unclustered / Isolated Reports*), and layers on live **Google Gemini** synthesis (common symptoms, differences, unconfirmed **Hypotheses**, uncertainty notes, confidence scores, and targeted QA test scenarios).
- **Release Showdown (`Build A vs Build B`):** Compares report volumes across builds with percentage deltas, low-sample safeguards, clickable supporting report IDs, and an explicit **Correlation ≠ Causation** warning.
- **Engaging Game-Themed Command Deck:** Built like an actual studio game tool—featuring **3 live HUD skins** (`Cyber Deck`, `Retro Arcade`, `Tactical Mech`), a zero-dependency **Web Audio API sound engine** (`Sci-Fi HUD` & `8-Bit Arcade` packs + 8-pad SFX soundboard), animated **Signal Radar**, particle bursts, checkable QA mission checklists, Operator XP/Ranks, 8 unlockable badges, keyboard controls (`1`–`7`, `M`, `T`, `N`, `B`, `?`), and a secret Konami Code Easter egg.

---

## Technical Breakdown

### How It Was Built
BugSaathi deliberately uses a fast, resilient, single-server architecture:
- **Backend:** Node.js (ES Modules) + Express 4 (`server.js`), Multer 2 (in-memory validated uploads: PNG/JPEG/WebP ≤ 5 MB saved with UUID filenames; CSV ≤ 2 MB), `dotenv` for backend-only secret management.
- **Frontend:** Zero-build Vanilla HTML5, CSS3 (themed via CSS custom properties), modular ES JavaScript (`app.js`, `api.js`, `utils.js`, `soundEngine.js`, `gameFx.js`), HTML5 Canvas FX, and pure Web Audio API synthesis.
- **Persistence & Safety:** Local JSON stores (`data/reports.json` seeded with 47 clearly labelled `DEMO` Project Nova/legacy reports + `data/intelligence.json` cached Gemini synthesis) with RFC-4180 CSV import, dry-run preview, SHA-256 duplicate protection, strict XSS escaping (`escapeHtml`), and a read-only Jira Cloud JSON payload preview.
- **Deployment:** Containerized with `node:22-slim` (`Dockerfile` + `.dockerignore`) targeting **Google Cloud Run** (`asia-south1`, `PORT=8080`, `HOST=0.0.0.0`).

### How Google Gemini Was Used
BugSaathi integrates the official **`@google/genai`** SDK strictly on the backend (`services/geminiService.js`) with **`gemini-3.5-flash-lite`** and strict JSON Schema enforcement (`responseSchema`):

1. **Individual Report Analysis (`POST /api/reports/analyze` & `/api/reports/:id/analyze`)**
   - Translates Hindi / Hinglish / gaming slang into neutral, developer-ready English while accurately tagging `detectedLanguage`.
   - Uses **multimodal vision** when a screenshot is attached to inspect visible error codes, HUD numbers (coins, FPS, ping), clipping, or broken layouts (`screenshotObservations`).
   - Enforces honesty in schema design: every reproduction step carries `{ step, isSuggested }` so QA engineers immediately distinguish player-stated facts from AI-suggested steps; missing details go to `missingInformation`.
   - Assigns calibrated `Critical / Major / Minor / Unknown` severity with concise evidence-based reasoning.

2. **Cluster Synthesis & QA Investigation Briefs (`POST /api/intelligence/analyze`)**
   - Takes deterministically grouped multilingual clusters produced by `analyticsService.js` and enriches each cluster with concise English titles, summaries, common symptoms, cross-report differences, strictly labelled unconfirmed **Hypotheses**, uncertainty disclosures, priority (`P1 / P2 / P3`), and targeted QA test scenarios.

3. **Core Engineering Guardrail — Math in Code, Language in Gemini**
   - All report counts, severity breakdowns, platform distributions, cluster sizes, and build-over-build percentages are computed **deterministically in JavaScript** (`analyticsService.js` & `intelligenceService.js`). Even when Gemini synthesis is cached, live counts are always recomputed from stored records so analytics are never stale or hallucinated.

### How Google Antigravity Was Used
**Google Antigravity** accelerated the end-to-end engineering lifecycle of BugSaathi:
- **Architecture & Modular Refactoring:** Planned and executed clean separation across `server.js`, `services/` (Gemini, deterministic analytics, CSV parser, intelligence merger, store), and `public/` ES modules while strictly preserving API contracts and AI honesty guardrails.
- **Game Command Deck & Audio Engineering:** Designed and implemented the 3-theme CSS HUD system (`Cyber Deck`, `Retro Arcade`, `Tactical Mech`), particle canvas (`gameFx.js`), and pure Web Audio API synthesizer (`soundEngine.js`) — including diagnosing and fixing browser `AudioContext` autoplay unlocking, ADSR envelope audibility, and synchronous click/navigation sound triggering.
- **Autonomous End-to-End Verification & Debugging:** Executed live API smoke tests (verifying health checks, zero leaked secrets, SHA-256 CSV deduplication, live Gemini Hinglish analysis, and cluster synthesis), diagnosed an IPv4/IPv6 port conflict on `localhost:3000`, and performed live browser inspection via Antigravity's browser subagent to confirm zero console errors, responsive layout, theme switching, interactive checklists, and `AudioContext: running`.
- **Cloud Run & Submission Readiness:** Audited the workspace for hardcoded secrets, hardened `.gitignore` and `.dockerignore`, authored the Cloud Run `Dockerfile`, and prepared documentation and demo materials.

---

## Architecture Diagram

```mermaid
flowchart LR
    subgraph Inputs["Player & Studio Inputs"]
        P1["Raw Feedback (EN / HI / Hinglish)"]
        P2["Optional Screenshot (PNG / JPG / WebP <= 5MB)"]
        P3["Bulk CSV Export (RFC-4180)"]
    end

    subgraph Backend["Express Backend (Node.js ESM · Cloud Run :8080)"]
        API["server.js REST API + Multer Validation"]
        CSV["csvParser.js + SHA-256 Dedup"]
        STORE["reportStore.js (data/reports.json & uploads/)"]
        ANALYTICS["analyticsService.js (Deterministic Math & Clustering)"]
        INTEL["intelligenceService.js (Live Counts + Cached Synthesis)"]
        GEMINI["geminiService.js (@google/genai · Server-Only .env)"]
        JIRA["Jira Cloud Preview (Read-Only JSON)"]
    end

    subgraph AI["Google Cloud AI"]
        MODEL["Gemini 3.5 Flash-Lite (Structured JSON + Vision)"]
    end

    subgraph UI["BugSaathi Game QA Command Deck (Vanilla SPA)"]
        OV["Overview + Live Signal Radar"]
        INBOX["Feedback Inbox + CSV Modal"]
        CL["Issue Intelligence Clusters"]
        REL["Release Showdown (2.3 vs 2.4)"]
        QA["QA Briefings (Checkable Scenarios)"]
        FX["Web Audio SFX + 3 Themes + Badges/XP"]
    end

    P1 --> API
    P2 --> API
    P3 --> CSV --> STORE
    API --> GEMINI
    GEMINI <-->|"Schema-Enforced JSON + Image"| MODEL
    GEMINI --> STORE
    STORE --> ANALYTICS
    ANALYTICS --> INTEL
    INTEL <-->|"Cluster Narrative Synthesis"| GEMINI
    STORE --> JIRA
    API --> UI
    INTEL --> CL
    INTEL --> QA
    ANALYTICS --> OV
    ANALYTICS --> REL
    STORE --> INBOX
    UI --- FX
```

---

## How to Test / Demo Instructions for Judges

1. **Open the App & Unlock Audio:** Visit the live Cloud Run URL (or `http://localhost:3000` locally). Click anywhere once to activate the Web Audio sound engine (`SFX ON`).
2. **Explore the Overview Bridge (`1`):** Check the 4 real KPI cards (`47+` stored records, clearly badged `DEMO` vs `LIVE`), the animated **Signal Radar**, **Emerging Issue Alerts** (`Rewards & Economy` `+267%`, `Freeze & Stability` `+300%`), and segmented category/platform charts.
3. **Switch Game Themes & Sound Packs:** Toggle **`CYBER` / `ARCADE` / `MECH`** in the top HUD bar (or press `T`), switch **`SCI-FI` / `8-BIT`**, or press `7` to open **Audio & Settings** and jam on the **8-pad SFX Soundboard** (click **`▶ Test Sound`** anytime).
4. **Test Live Hinglish + Multimodal Gemini Analysis (`N` or `+ Submit Feedback`):**
   - Click the **`Hinglish reward+freeze`** quick-load cartridge (or type your own English, Hindi, or Hinglish complaint and optionally attach a game screenshot).
   - Click **Generate Bug Report** and inspect the structured English dossier: translated description, `Suggested` badges on inferred steps, `missingInformation`, calibrated severity reasoning, and interactive test scenarios.
   - Change the report status to **`Resolved`** to hear the *Bug Squashed* fanfare, trigger particles, and earn Operator XP + badges!
5. **Inspect Release Showdown (`4`):** Compare **Project Nova Build `2.3` vs `2.4`**, inspect the `CORRELATION ≠ CAUSATION` banner, and click any report ID chip (`PN-2014`, etc.) to jump straight to source evidence.
6. **Check Issue Intelligence (`3`) & QA Briefings (`5`):** Review cross-language semantic clusters (`Rewards & Economy`, `Freeze & Stability`, etc.), verify isolated/vague complaints stay separated, and check off interactive QA verification scenarios to advance the progress bar.
7. **Test CSV Import Deduplication (`2` → `Import CSV`):** Download the sample CSV template, click **Preview Rows**, import once, then re-import the same CSV to confirm duplicate rows are skipped automatically via SHA-256 hashing.
8. **Preview Jira Escalation (`6`):** Select any report to inspect the read-only Jira Cloud JSON ticket payload preview.
9. **Bonus Easter Egg:** Click the `LVL` Operator Rank badge (`B`) to inspect achievements—or try the classic Konami Code (`↑ ↑ ↓ ↓ ← → ← → B A`)!
