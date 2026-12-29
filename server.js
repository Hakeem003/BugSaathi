import "dotenv/config";
import crypto from "crypto";
import express from "express";
import fs from "fs/promises";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import {
  compareReleases,
  computeOverviewMetrics,
  detectLanguageHeuristic,
  inferCategoryFromText
} from "./services/analyticsService.js";
import { parseFeedbackCsv } from "./services/csvParser.js";
import { analyzeFeedback, getGeminiModel, isGeminiConfigured } from "./services/geminiService.js";
import { getIntelligence, runIntelligenceAnalysis } from "./services/intelligenceService.js";
import {
  addImportedReports,
  addReport,
  buildSummary,
  deleteReport,
  ensureStore,
  getAllReports,
  getReportById,
  resetDemoData,
  updateReportById
} from "./services/reportStore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, "public");
const UPLOADS_DIR = path.join(__dirname, "uploads");

const PORT = Number(process.env.PORT) || 3000;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_STATUSES = ["New", "Open", "Investigating", "Resolved"];

const ALLOWED_IMAGE_TYPES = new Map([
  ["image/png", ".png"],
  ["image/jpeg", ".jpg"],
  ["image/webp", ".webp"]
]);

await ensureStore();
await fs.mkdir(UPLOADS_DIR, { recursive: true });

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));

app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    index: false,
    dotfiles: "ignore",
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=86400");
    }
  })
);

app.use(express.static(PUBLIC_DIR));

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      const err = new Error("Unsupported image format. Please upload a PNG, JPEG, or WebP screenshot.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const okMime = ["text/csv", "application/vnd.ms-excel", "text/plain"].includes(file.mimetype);
    if (ext !== ".csv" && !okMime) {
      const err = new Error("Please upload a valid .csv file.");
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
});

function cleanField(value, maxLen = 80) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

// Health check (exposes configuration status only—never the API key)
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    geminiConfigured: isGeminiConfigured(),
    model: getGeminiModel()
  });
});

// Intelligence Dashboard Overview (100% real stored counts)
app.get("/api/overview", async (_req, res) => {
  try {
    const reports = await getAllReports();
    const intelligence = await getIntelligence(reports, { game: "all" });
    // Default release highlight focuses on Project Nova when present, otherwise all games
    const hasNova = reports.some((r) => r.gameName === "Project Nova");
    const releaseComp = compareReleases(reports, { game: hasNova ? "Project Nova" : "all" });
    const metrics = computeOverviewMetrics(reports, intelligence, releaseComp);
    res.json({
      metrics,
      summary: buildSummary(reports),
      emergingAlerts: releaseComp.emergingAlerts,
      releaseHighlight: {
        game: releaseComp.game,
        buildA: releaseComp.buildA,
        buildB: releaseComp.buildB,
        totalA: releaseComp.totalA,
        totalB: releaseComp.totalB
      },
      topClusters: intelligence.clusters.slice(0, 4),
      intelligenceEnrichment: intelligence.enrichmentStatus,
      lastAnalyzedAt: intelligence.lastAnalyzedAt
    });
  } catch (err) {
    console.error("Failed to compute overview:", err);
    res.status(500).json({ error: "Unable to load dashboard overview." });
  }
});

// List all reports + summary stats (preserved route!)
app.get("/api/reports", async (_req, res) => {
  try {
    const reports = await getAllReports();
    res.json({
      reports,
      summary: buildSummary(reports)
    });
  } catch (err) {
    console.error("Failed to list reports:", err);
    res.status(500).json({ error: "Unable to load saved bug reports." });
  }
});

// Fetch a single report by ID (preserved route!)
app.get("/api/reports/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const report = await getReportById(id);
    if (!report) {
      return res.status(404).json({ error: `Bug report "${id}" was not found.` });
    }
    res.json({ report });
  } catch (err) {
    console.error("Failed to get report:", err);
    res.status(500).json({ error: "Unable to load the requested bug report." });
  }
});

// Analyze new feedback (English, Hindi, Hinglish) + optional screenshot via Gemini (preserved route!)
app.post("/api/reports/analyze", (req, res) => {
  imageUpload.single("screenshot")(req, res, async (uploadErr) => {
    if (uploadErr) {
      const isSizeError = uploadErr.code === "LIMIT_FILE_SIZE";
      return res.status(400).json({
        error: isSizeError
          ? "Screenshot is too large. Please upload an image smaller than 5 MB."
          : uploadErr.message || "Invalid screenshot upload."
      });
    }

    const feedback = cleanField(req.body?.feedback, 4000);
    const gameName = cleanField(req.body?.gameName, 80);
    const platform = cleanField(req.body?.platform, 60);
    const buildVersion = cleanField(req.body?.buildVersion, 40);
    const source = cleanField(req.body?.source, 60) || "Manual Submission";
    const file = req.file || null;

    if (feedback.length < 5) {
      return res.status(400).json({
        error: "Please describe the bug in at least a short sentence (5+ characters)."
      });
    }

    try {
      const aiResult = await analyzeFeedback({
        feedback,
        gameName,
        platform,
        buildVersion,
        source,
        imageBuffer: file ? file.buffer : null,
        imageMimeType: file ? file.mimetype : null
      });

      let screenshotUrl = null;
      let screenshotName = null;

      if (file) {
        const safeExt = ALLOWED_IMAGE_TYPES.get(file.mimetype);
        const filename = `${crypto.randomUUID()}${safeExt}`;
        await fs.writeFile(path.join(UPLOADS_DIR, filename), file.buffer);
        screenshotUrl = `/uploads/${filename}`;
        screenshotName = cleanField(file.originalname, 120) || `screenshot${safeExt}`;
      }

      const savedReport = await addReport({
        gameName: gameName || "Unspecified Game",
        platform: platform || "Unspecified Platform",
        buildVersion: buildVersion || "",
        source,
        originalFeedback: feedback,
        screenshotUrl,
        screenshotName,
        ...aiResult
      });

      const allReports = await getAllReports();
      return res.status(201).json({
        report: savedReport,
        summary: buildSummary(allReports)
      });
    } catch (err) {
      const status = Number(err?.status) || 500;
      return res.status(status).json({
        error: err?.message || "Something went wrong while analyzing feedback.",
        code: err?.code || "ANALYSIS_FAILED"
      });
    }
  });
});

// Run Gemini analysis on an existing (e.g., CSV-imported) unanalyzed report
app.post("/api/reports/:id/analyze", async (req, res) => {
  try {
    const existing = await getReportById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: `Bug report "${req.params.id}" was not found.` });
    }

    const aiResult = await analyzeFeedback({
      feedback: existing.originalFeedback,
      gameName: existing.gameName === "Unspecified Game" ? "" : existing.gameName,
      platform: existing.platform === "Unspecified Platform" ? "" : existing.platform,
      buildVersion: existing.buildVersion,
      source: existing.source
    });

    const updated = await updateReportById(existing.id, {
      ...aiResult,
      aiAnalyzed: true,
      status: existing.status === "New" ? "Open" : existing.status
    });

    const allReports = await getAllReports();
    res.json({ report: updated, summary: buildSummary(allReports) });
  } catch (err) {
    const status = Number(err?.status) || 500;
    res.status(status).json({
      error: err?.message || "Could not analyze this report with Gemini.",
      code: err?.code || "ANALYSIS_FAILED"
    });
  }
});

// Update report workflow status
app.patch("/api/reports/:id/status", async (req, res) => {
  try {
    const status = cleanField(req.body?.status, 30);
    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}` });
    }
    const updated = await updateReportById(req.params.id, { status });
    if (!updated) return res.status(404).json({ error: `Bug report "${req.params.id}" was not found.` });
    res.json({ report: updated });
  } catch (err) {
    console.error("Failed to update status:", err);
    res.status(500).json({ error: "Unable to update report status." });
  }
});

// CSV Import (supports multipart file upload OR JSON { csvText }, plus dryRun preview & duplicate protection!)
app.post("/api/reports/import-csv", (req, res) => {
  const handleCsv = async (csvText, dryRun) => {
    const parsed = parseFeedbackCsv(csvText);
    if (!parsed.headerValid) {
      return res.status(400).json({
        error: parsed.warnings[0] || "Invalid CSV format.",
        warnings: parsed.warnings
      });
    }

    const enrichedRows = parsed.rows.map((row) => ({
      ...row,
      category: inferCategoryFromText(row.feedback),
      detectedLanguage: detectLanguageHeuristic(row.feedback)
    }));

    if (dryRun) {
      return res.json({
        dryRun: true,
        totalDataRows: parsed.totalDataRows,
        validRows: enrichedRows.length,
        detectedColumns: parsed.detectedColumns,
        warnings: parsed.warnings,
        preview: enrichedRows.slice(0, 8)
      });
    }

    const result = await addImportedReports(enrichedRows);
    const allReports = await getAllReports();
    return res.status(201).json({
      dryRun: false,
      importedCount: result.inserted.length,
      duplicatesSkipped: result.duplicatesSkipped,
      warnings: parsed.warnings,
      importedIds: result.inserted.map((r) => r.id),
      summary: buildSummary(allReports)
    });
  };

  if (req.is("multipart/form-data")) {
    return csvUpload.single("file")(req, res, async (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || "Invalid CSV upload." });
      }
      if (!req.file) {
        return res.status(400).json({ error: "Please select a .csv file to upload." });
      }
      try {
        const dryRun = req.query.dryRun === "true" || req.body?.dryRun === "true";
        await handleCsv(req.file.buffer.toString("utf8"), dryRun);
      } catch (e) {
        console.error("CSV import error:", e);
        res.status(500).json({ error: "Failed to process CSV file." });
      }
    });
  }

  const csvText = typeof req.body?.csvText === "string" ? req.body.csvText : "";
  if (!csvText.trim()) {
    return res.status(400).json({ error: "Please provide CSV text or upload a .csv file." });
  }
  const dryRun = req.query.dryRun === "true" || req.body?.dryRun === true;
  handleCsv(csvText, dryRun).catch((e) => {
    console.error("CSV import error:", e);
    res.status(500).json({ error: "Failed to process CSV text." });
  });
});

// Downloadable sample CSV template
app.get("/api/demo/csv-template", (_req, res) => {
  const sampleCsv = [
    "feedback,date,game,platform,build,source",
    '"Match jeetne ke baad coins wallet mein add nahi hue",2026-12-27,Project Nova,Mobile (Android),2.4,Discord',
    '"Character got stuck in crouch pose right after reviving a teammate",2026-12-27,Project Nova,PC (Windows),2.4,Steam Review',
    '"Login OTP SMS never arrived when signing in on Wi-Fi",2026-12-26,Project Nova,Mobile (iOS),2.4,Support Ticket',
    '"",2026-12-26,Project Nova,PC (Windows),2.4,Reddit'
  ].join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="bugsaathi-import-template.csv"');
  res.send(sampleCsv);
});

// Delete a report (and its local screenshot if present) (preserved route!)
app.delete("/api/reports/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const removed = await deleteReport(id);
    if (!removed) {
      return res.status(404).json({ error: `Bug report "${id}" was not found.` });
    }

    if (removed.screenshotUrl && removed.screenshotUrl.startsWith("/uploads/")) {
      const safeName = path.basename(removed.screenshotUrl);
      await fs.unlink(path.join(UPLOADS_DIR, safeName)).catch(() => {});
    }

    const remaining = await getAllReports();
    res.json({ deleted: true, id, summary: buildSummary(remaining) });
  } catch (err) {
    console.error("Failed to delete report:", err);
    res.status(500).json({ error: "Unable to delete bug report." });
  }
});

// Issue Intelligence Engine (deterministic clusters + cached Gemini synthesis)
app.get("/api/intelligence", async (req, res) => {
  try {
    const game = cleanField(req.query.game, 80) || "all";
    const reports = await getAllReports();
    const intelligence = await getIntelligence(reports, { game });
    const games = [...new Set(reports.map((r) => r.gameName))].sort();
    res.json({ ...intelligence, availableGames: games });
  } catch (err) {
    console.error("Failed to load intelligence:", err);
    res.status(500).json({ error: "Unable to compute issue intelligence." });
  }
});

// Run Gemini semantic synthesis & QA investigation brief generation across clusters
app.post("/api/intelligence/analyze", async (req, res) => {
  try {
    const game = cleanField(req.body?.game, 80) || "all";
    const reports = await getAllReports();
    const intelligence = await runIntelligenceAnalysis(reports, { game });
    const games = [...new Set(reports.map((r) => r.gameName))].sort();
    res.json({ ...intelligence, availableGames: games });
  } catch (err) {
    const status = Number(err?.status) || 500;
    res.status(status).json({
      error: err?.message || "Failed to run Gemini intelligence analysis.",
      code: err?.code || "INTELLIGENCE_ERROR"
    });
  }
});

// Release Intelligence (Build A vs Build B real count comparison)
app.get("/api/releases/compare", async (req, res) => {
  try {
    const game = cleanField(req.query.game, 80) || "all";
    const buildA = cleanField(req.query.buildA, 40);
    const buildB = cleanField(req.query.buildB, 40);
    const reports = await getAllReports();
    const comparison = compareReleases(reports, { game, buildA, buildB });
    res.json(comparison);
  } catch (err) {
    console.error("Failed to compare releases:", err);
    res.status(500).json({ error: "Unable to compute release comparison." });
  }
});

// Safe demo reset: reloads Project Nova synthetic dataset while keeping ALL live user reports!
app.post("/api/demo/reset", async (_req, res) => {
  try {
    const result = await resetDemoData();
    const reports = await getAllReports();
    res.json({ ...result, summary: buildSummary(reports) });
  } catch (err) {
    console.error("Failed to reset demo data:", err);
    res.status(500).json({ error: "Unable to reset demonstration data." });
  }
});

// Read-only Jira issue field-mapping preview (NO external credentials or API calls)
app.get("/api/integrations/jira-preview/:id", async (req, res) => {
  try {
    const report = await getReportById(req.params.id);
    if (!report) return res.status(404).json({ error: "Report not found." });

    const priorityMap = {
      Critical: "Highest",
      Major: "High",
      High: "High",
      Medium: "Medium",
      Minor: "Low",
      Low: "Lowest",
      Unknown: "Medium (Needs Triage)"
    };

    const stepsText = (report.stepsToReproduce || [])
      .map((s, i) => `${i + 1}. ${s.step}${s.isSuggested ? " [Suggested]" : ""}`)
      .join("\n");

    res.json({
      connected: false,
      mode: "preview-only",
      payloadPreview: {
        project: { key: "STUDIO-QA" },
        issuetype: { name: "Bug" },
        summary: `[${report.id}] ${report.title}`,
        priority: { name: priorityMap[report.severity] || "Medium" },
        labels: [
          "bugsaathi-intelligence",
          `lang-${String(report.detectedLanguage || "english").toLowerCase()}`,
          report.category ? report.category.toLowerCase().replace(/[^a-z0-9]+/g, "-") : "unclassified",
          report.buildVersion ? `build-${report.buildVersion}` : "build-unspecified"
        ],
        environment: `Game: ${report.gameName} | Platform: ${report.platform} | Build: ${report.buildVersion || "Unspecified"} | Source: ${report.source}`,
        description: [
          `Summary:\n${report.description}`,
          `\nSteps to Reproduce:\n${stepsText}`,
          `\nExpected Behaviour:\n${report.expectedBehaviour}`,
          `\nActual Behaviour:\n${report.actualBehaviour}`,
          `\nSeverity Reasoning:\n${report.severityReasoning}`,
          `\nOriginal Player Feedback:\n"${report.originalFeedback}"`
        ].join("\n")
      }
    });
  } catch (err) {
    console.error("Jira preview error:", err);
    res.status(500).json({ error: "Unable to build Jira preview." });
  }
});

// SPA fallback
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/")) return next();
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({ error: "Internal server error." });
});

const HOST = process.env.HOST?.trim() || undefined;
const onListen = () => {
  const ready = isGeminiConfigured();
  console.log("");
  console.log("  ====================================================");
  console.log("   BugSaathi Intelligence is running");
  console.log(`   URL:    http://localhost:${PORT}`);
  console.log(`   Model:  ${getGeminiModel()}`);
  console.log(
    `   Gemini: ${
      ready
        ? "API key detected (LIVE mode)"
        : "API key missing — add GEMINI_API_KEY in .env"
    }`
  );
  console.log("  ====================================================");
  console.log("");
};
if (HOST) {
  app.listen(PORT, HOST, onListen);
} else {
  app.listen(PORT, onListen);
}
