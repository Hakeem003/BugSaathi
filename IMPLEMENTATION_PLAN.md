# BugSaathi Intelligence — Implementation Plan & Roadmap

## Phase 1: Core MVP (Completed)
- [x] **Express + Vanilla JS Foundation**: Single-server setup serving static UI and REST APIs on port `3000`.
- [x] **Secure Gemini Integration**: Backend-only `@google/genai` service (`gemini-3.5-flash-lite`) with strict JSON schema output and multimodal screenshot inspection.
- [x] **Multilingual Support**: Understands English, Hindi, and Hinglish player complaints and produces clean professional English bug reports.
- [x] **Honest Report Generation**: Explicit `Suggested` tags on inferred reproduction steps, `missingInformation` tracking, and calibrated `Critical / Major / Minor / Unknown` severity scoring.

## Phase 2: Intelligence Platform Evolution (Completed)
- [x] **Overview Dashboard**: Real KPI cards, emerging issue alerts, category & platform bar charts, recent builds, and top clusters.
- [x] **Feedback Inbox & CSV Import**: Multi-filter search (game, platform, build, category, status, date, live/demo), status management, CSV preview (`dryRun`), and SHA-256 duplicate protection.
- [x] **Issue Intelligence Engine**: Multilingual deterministic concept/token clustering + live Gemini semantic synthesis (common symptoms, differences, labelled hypotheses, confidence score & basis, unclustered isolation).
- [x] **Release Intelligence**: Build-over-build comparison (e.g., Project Nova `2.3` vs `2.4`) with percentage deltas, emerging vs stable indicators, low-sample warnings, and correlation-vs-causation disclaimer.
- [x] **QA Investigation Centre**: Evidence-backed briefs with affected builds/platforms, missing info, hypotheses, targeted QA test scenarios, and clickable report IDs.
- [x] **Integrations & Settings**: Planned Jira Cloud review-before-create workflow, field mapping table, read-only JSON payload preview, and non-destructive demo reset.
- [x] **Synthetic Demo Dataset**: 43 clearly labelled Project Nova reports across Builds `2.3` and `2.4` demonstrating reward spikes, multilingual freeze clustering, and isolated login/vague complaints.

---

## Phase 3: Setup on New Account (Immediate Next Steps)
1. Open `bugsaathi-intelligence` as your active workspace.
2. Generate a new Gemini API key in Google AI Studio under your new account.
3. Paste it into `.env` (`GEMINI_API_KEY=...`, `GEMINI_MODEL=gemini-3.5-flash-lite`).
4. Run `npm start` and open `http://localhost:3000`.
5. Run quick verification:
   - Submit 1 Hinglish complaint + 1 screenshot on `#submit`.
   - Click **Run Gemini Synthesis** on `#intelligence`.
   - Compare **Project Nova `2.3` vs `2.4`** on `#releases`.
   - Test **Import CSV → Preview → Import → Re-import** (confirm duplicate skipping).

---

## Phase 4: Startup / Production Roadmap (Post-Hackathon)
1. **Database & Vector Search**: Migrate `data/reports.json` to PostgreSQL/Supabase + `pgvector` with Gemini embeddings (`gemini-embedding-001`) for semantic clustering at 10,000+ reports.
2. **Automated Channel Ingestion**: Add background connectors for Discord support channels, Steam reviews, Google Play / App Store reviews, and Zendesk.
3. **Live Jira Cloud / Linear Integration**: Add backend OAuth2/API-token escalation with mandatory human approval before ticket creation.
4. **Multi-Tenant Studio Auth**: Add team accounts, role-based access (QA Lead, Producer, Community Manager), and per-game workspaces.
5. **Telemetry Correlation**: Link crash-dump IDs / build symbols (Sentry, Backtrace, Unreal Crash Reporter) to player complaint clusters.
