# BugSaathi Intelligence

**From player feedback to game intelligence.**

An AI-powered early-warning, QA investigation, and game-themed command deck for video game studios—built for the **Gemini 4 Sprints Hyderabad Edition** hackathon. BugSaathi converts raw English, Hindi, and Hinglish player complaints (plus optional screenshots) into developer-ready bug reports, semantic issue clusters, build-over-build release comparisons, and actionable QA test briefs.

> **Live Demo:** https://bugsaathi-185390200544.asia-south1.run.app  
> **Demo Video:** `[YouTube Demo Video URL — add after recording]`  
> **Repository:** https://github.com/Hakeem003/BugSaathi

---

## Problem Statement & Target Audience

Game studios receive thousands of messy, fragmented player complaints across Discord, Steam reviews, App Store/Play Store reviews, Reddit, and support tickets—often written in informal slang or code-mixed **Hindi / Hinglish**. QA teams spend hours manually translating, deduplicating, reproducing missing details, and spotting post-patch spikes before damage spreads across live-service builds.

**Who it is for:**
- **Game QA Leads & Testers** — Need structured, evidence-backed bug reports with calibrated severity and ready-to-verify test scenarios.
- **Live-Service Producers & Studio Leads** — Need build-over-build early-warning signals (`Build 2.3 vs 2.4`) without confusing correlation with causation.
- **Indie & Mobile Studios (India & Global)** — Need native understanding of English, Hindi (Devanagari), and Hinglish player feedback out of the box.

---

## Key Features

1. **Multilingual & Multimodal Bug Report Generation (`#submit`)**
   - Converts raw **English, Hindi, and Hinglish** complaints into structured, professional English bug reports via Google Gemini (`@google/genai`).
   - Supports optional **screenshot uploads** (PNG, JPEG, WebP ≤ 5 MB) for visual inspection of error codes, HUD metrics, clipping, and broken UI.
   - Strict **AI Honesty Guarantees**: inferred reproduction steps are badged `Suggested` (`isSuggested: true`), missing details appear under `missingInformation`, and severity (`Critical / Major / Minor / Unknown`) is calibrated by evidence rather than inflated.

2. **Issue Intelligence & Semantic Clustering (`#intelligence`)**
   - Deterministically groups related complaints across English and Hinglish while keeping vague or singleton reports isolated under *Unclustered / Isolated Reports*.
   - **Live Gemini Synthesis** enriches clusters with common symptoms, cross-report differences, unconfirmed **Hypotheses**, confidence scores, uncertainty notes, and supporting report IDs.
   - Live deterministic counts are always recomputed in code and merged with cached Gemini narratives (`data/intelligence.json`).

3. **Release Showdown — Build-over-Build Intelligence (`#releases`)**
   - Head-to-head comparison between builds (e.g., **Project Nova Build `2.3` vs `2.4`**) with category deltas, percentage shifts, platform breakdowns, emerging-signal alerts, low-sample warnings, and explicit **Correlation ≠ Causation** disclaimers.

4. **Interactive QA Briefings & Feedback Inbox (`#investigations`, `#inbox`)**
   - Multi-filter inbox (game, platform, build, category, status, date, `LIVE` vs `DEMO` origin).
   - **RFC-4180 CSV Import** with dry-run preview, downloadable template, and **SHA-256 duplicate prevention**.
   - Interactive QA verification scenario checklists with live progress bars and Markdown export.

5. **Integrations & Data Safety (`#integrations`, `#settings`)**
   - Read-only **Jira Cloud** field-mapping and JSON ticket payload preview (human-review-before-create architecture; zero external secrets exposed).
   - Non-destructive **Reload Project Nova Demo Data** button that restores synthetic demo reports (`isSample: true`, badged `DEMO`) without deleting genuine `LIVE` user or CSV submissions.

6. **Game-Themed QA Command Deck UX**
   - **3 Live HUD Theme Skins:** `Cyber Deck` (cyan/violet), `Retro Arcade` (synthwave magenta/gold + scanlines), and `Tactical Mech` (amber/phosphor green).
   - **Synthesized Web Audio Sound Engine:** Zero external audio files required; live **Sci-Fi HUD** & **8-Bit Arcade** sound packs, navigation/hover/click/scan/combo/bug-squashed SFX, optional subtle ambient hum, and an **8-pad SFX Soundboard** in Settings.
   - **Animated Signal Radar & Canvas FX:** Live severity radar plotting stored records, particle bursts, **QA Operator Rank/XP**, **8 unlockable badges**, keyboard shortcuts (`1`–`7`, `N`, `M`, `T`, `B`, `?`), and a secret Konami Code (`↑↑↓↓←→←→BA`) overdrive Easter egg.

---

## Tech Stack

- **AI & Developer Platform:** **Google Gemini API** via official `@google/genai` SDK (`gemini-3.5-flash-lite` with structured JSON schemas + multimodal vision) & **Google Antigravity** (agentic engineering workflow)
- **Backend:** Node.js (ES Modules), Express 4, Multer 2 (memory storage, strict MIME/size validation), `dotenv`
- **Frontend:** Vanilla HTML5, CSS3 (multi-theme CSS custom properties), modular ES JavaScript, HTML5 Canvas FX, Web Audio API synthesizer
- **Storage:** Lightweight local JSON persistence (`data/reports.json`, `data/intelligence.json`) + `uploads/` for validated UUID-named screenshots
- **Deployment:** Docker (`node:22-slim`) + **Google Cloud Run** (`asia-south1`)

> **Note on Cloud Run persistence:** The current hackathon build uses local JSON files baked with the 47-report Project Nova demo dataset so judges can explore everything immediately. New writes on Cloud Run are ephemeral across container restarts/scale-to-zero; migrating persistence to Firestore / Cloud SQL (`pgvector`) + Cloud Storage is planned for production.

---

## Project Structure

```text
bugsaathi-intelligence/
├── Dockerfile                    # Cloud Run container (Node 22-slim, PORT 8080)
├── .dockerignore                 # Excludes .env, node_modules, .git, uploads/*
├── .env.example                  # Safe placeholder template (no secrets)
├── .gitignore                    # Blocks .env, secrets, node_modules, caches, uploads
├── package.json                  # express, @google/genai, multer, dotenv
├── server.js                     # Express API, validation, static SPA host
├── README.md                     # Project overview & setup guide
├── SUBMISSION_WRITEUP.md         # Kaggle Writeup for Gemini 4 Sprints
├── data/
│   ├── sampleReports.js          # 43 synthetic Project Nova reports (Builds 2.3 & 2.4) + 4 legacy demo reports
│   ├── reports.json              # Persistent report store (demo + live records)
│   └── intelligence.json         # Cached Gemini cluster synthesis narratives
├── services/
│   ├── geminiService.js          # Structured JSON + multimodal Gemini calls
│   ├── analyticsService.js       # Deterministic clustering, release math, KPIs
│   ├── intelligenceService.js    # Live deterministic counts + cached Gemini merge
│   ├── csvParser.js              # RFC-4180 CSV parser with validation warnings
│   └── reportStore.js            # CRUD, SHA-256 CSV dedup, safe demo reset
├── uploads/
│   └── .gitkeep                  # Runtime screenshot uploads (UUID filenames, gitignored)
└── public/
    ├── index.html                # 7-sector SPA Command Deck + Submit & Detail views
    ├── styles.css                # 3-theme game HUD styling (Cyber / Arcade / Mech)
    ├── app.js                    # Router, views, filters, CSV modal, shortcuts, SFX wiring
    ├── soundEngine.js            # Web Audio API synthesizer (Sci-Fi & 8-Bit Arcade)
    ├── gameFx.js                 # Canvas particles, themes, QA checklists, badges
    ├── api.js                    # Backend REST client
    └── utils.js                  # XSS-safe escaping, formatters, badges, toasts
```

---

## Local Setup & Run

### Prerequisites
- Node.js 20+ (22 LTS recommended)
- A Google AI Studio API key (free or billing-enabled)

### 1. Clone & install
```bash
git clone https://github.com/Hakeem003/BugSaathi.git
cd BugSaathi
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and insert your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3000
```

> **Security:** Never commit `.env` or expose `GEMINI_API_KEY` in `public/`. All Gemini calls happen strictly inside the Express backend.

### 3. Start the server
```bash
npm start
```

Open **http://localhost:3000**. Even without an API key, judges can browse the synthetic dataset, deterministic clustering, release showdown, CSV preview, and sound effects immediately; adding `GEMINI_API_KEY` enables live report generation and semantic cluster synthesis.

---

## Deploy to Google Cloud Run

The repository includes a production-ready `Dockerfile` and `.dockerignore` configured for `PORT=8080` and `HOST=0.0.0.0`.

```bash
# 1. Authenticate and target your GCP project
gcloud auth login
gcloud config set project gen-lang-client-0087909653

# 2. Enable required services (first time only)
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# 3. Build & deploy from source to Cloud Run (Mumbai: asia-south1)
gcloud run deploy bugsaathi \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_MODEL=gemini-3.5-flash-lite" \
  --set-env-vars "GEMINI_API_KEY=YOUR_GEMINI_API_KEY"
```

> **Production hardening tip:** For long-term production deployments, store `GEMINI_API_KEY` in **Google Secret Manager** and pass `--set-secrets "GEMINI_API_KEY=GEMINI_API_KEY:latest"` instead of `--set-env-vars`.

---

## License & Honesty Principles
- **Math belongs in code, not the LLM** — all counts, severity totals, deltas, and percentages are computed deterministically in `services/analyticsService.js`.
- **Demo vs Live Separation** — synthetic Project Nova records are always clearly badged `DEMO`.
- **No Fabricated Facts** — inferred steps are tagged `Suggested`, missing context is listed explicitly, shared causes are framed as unconfirmed `Hypotheses`, and release comparisons always disclose `Correlation ≠ Causation`.
