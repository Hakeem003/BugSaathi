# BugSaathi Intelligence — Project Context

**Product Name:** BugSaathi Intelligence  
**Tagline:** *"From player feedback to game intelligence."*  
**Purpose:** An AI-powered early-warning and QA investigation platform for video game studios (mobile, PC, console, indie, and live-service). It converts raw English, Hindi, and Hinglish player complaints (plus optional screenshots) into structured bug reports, semantic issue clusters, build-over-build release comparisons, and evidence-backed QA investigation briefs.

---

## 1. Tech Stack & Architecture

Simple, single-server, zero-build-step architecture designed for fast iteration and hackathon reliability:

- **Runtime & Backend:** Node.js (ES modules) + Express (`server.js`) on `http://localhost:3000`
- **AI SDK:** Official Google GenAI SDK (`@google/genai`), configured via `.env`
  - **Model:** `gemini-3.5-flash-lite` *(note: `gemini-2.5-flash` returns 404 for new API keys)*
- **File Uploads:** `multer` 2.x (memory storage; screenshots validated to PNG/JPEG/WebP ≤ 5 MB, CSV ≤ 2 MB)
- **Storage:** Local JSON files in `data/` (`reports.json`, `intelligence.json`) + `uploads/` for attached screenshots
- **Frontend:** Vanilla HTML, CSS, and modular ES JavaScript (`public/index.html`, `public/styles.css`, `public/app.js`, `public/api.js`, `public/utils.js`) — dark studio SaaS UI with restrained cyan/blue accents

---

## 2. File Map

```text
bugsaathi-intelligence/
├── package.json                  # express, @google/genai, multer, dotenv; "npm start"
├── .env                          # Local secrets (GEMINI_API_KEY, GEMINI_MODEL, PORT) — Git-ignored
├── .env.example                  # Safe template without real secrets
├── .gitignore                    # Ignores node_modules/, .env, uploads/*
├── README.md                     # Quick-start guide
├── server.js                     # Express app, all REST endpoints, static SPA hosting
├── data/
│   ├── sampleReports.js          # 43 synthetic "Project Nova" reports (Builds 2.3 & 2.4) + 4 legacy demo reports
│   ├── reports.json              # Auto-created persistent report store
│   └── intelligence.json         # Cached Gemini semantic cluster synthesis (counts always recomputed live)
├── services/
│   ├── geminiService.js          # Individual report generation (text + multimodal screenshot) & cluster synthesis
│   ├── analyticsService.js       # Deterministic concept/token clustering, release comparison, overview metrics
│   ├── intelligenceService.js    # Merges live deterministic counts with cached Gemini narratives
│   ├── csvParser.js              # RFC-4180 CSV parser (feedback,date,game,platform,build,source)
│   └── reportStore.js            # CRUD, SHA-256 CSV duplicate prevention, safe demo-data reset
├── uploads/                      # Saved screenshots with random UUID filenames
└── public/
    ├── index.html                # 7-section SPA (Overview, Inbox, Intelligence, Releases, Investigations, Integrations, Settings) + Submit & Detail
    ├── styles.css                # Clean dark gaming-studio SaaS styling (desktop-first, responsive)
    ├── app.js                    # Hash router, rendering, filters, CSV modal, lightbox, form submission
    ├── api.js                    # Backend fetch client
    └── utils.js                  # HTML escaping (XSS-safe), date/size formatters, severity/status badges
```

---

## 3. REST API Endpoints

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Returns `{ status, geminiConfigured, model }` — never exposes the API key |
| `GET` | `/api/overview` | Real stored counts, emerging alerts, category/platform distributions, recent builds |
| `GET` | `/api/reports` | List all reports (newest first) + summary counts |
| `GET` | `/api/reports/:id` | Fetch single report by ID (`BS-*`, `PN-*`, `IMP-*`) |
| `POST` | `/api/reports/analyze` | Analyze new English/Hindi/Hinglish feedback + optional screenshot via Gemini |
| `POST` | `/api/reports/:id/analyze` | Run Gemini analysis on an unanalyzed CSV-imported report |
| `PATCH` | `/api/reports/:id/status` | Update status (`New`, `Open`, `Investigating`, `Resolved`) |
| `DELETE` | `/api/reports/:id` | Delete a report and its uploaded screenshot |
| `POST` | `/api/reports/import-csv` | Supports multipart `.csv` or JSON `{ csvText }`, `?dryRun=true` preview, and SHA-256 deduplication |
| `GET` | `/api/demo/csv-template` | Downloadable sample CSV template |
| `GET` | `/api/intelligence?game=...` | Deterministic clusters merged with cached Gemini synthesis |
| `POST` | `/api/intelligence/analyze` | Trigger live Gemini semantic synthesis & QA brief enrichment |
| `GET` | `/api/releases/compare` | Compare Build A vs Build B (`?game=&buildA=&buildB=`) with low-sample safeguards |
| `POST` | `/api/demo/reset` | Reload synthetic demo data without deleting genuine user/CSV reports |
| `GET` | `/api/integrations/jira-preview/:id` | Read-only Jira Cloud JSON payload preview (no external connection) |

---

## 4. Mandatory Product & Engineering Rules

1. **Security:** Never expose `GEMINI_API_KEY` or future Jira tokens in frontend code, browser responses, or Git.
2. **Analytics Honesty:** All counts, percentages, and charts must be computed deterministically from actual stored records—never use Gemini for math or invent fake numbers.
3. **Demo vs Live Separation:** Keep synthetic sample data (`isSample: true`) clearly badged as `DEMO` and separate from real user/CSV data (`isSample: false`).
4. **No Fabricated Facts:**
   - Mark inferred reproduction steps as `isSuggested: true` (`Suggested` badge).
   - List missing device/build/map/error details under `missingInformation`.
   - Frame shared root causes strictly as unconfirmed **Hypotheses**.
   - Never claim a release *caused* an issue solely because complaint counts rose (**Correlation ≠ Causation**).
5. **Calibrated Severity:** Use `Critical`, `Major`, `Minor`, and `Unknown` with evidence-based reasoning—do not label every freeze or gameplay complaint as `Critical`.
6. **Clean Clustering:** Never force unrelated or vague single reports into existing clusters; display them under *Unclustered / Isolated Reports*.
