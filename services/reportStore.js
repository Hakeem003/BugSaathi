import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { allSeedSampleReports } from "../data/sampleReports.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "..", "data");
const REPORTS_FILE = path.join(DATA_DIR, "reports.json");
const INTELLIGENCE_FILE = path.join(DATA_DIR, "intelligence.json");

function normalizeReportDefaults(report) {
  return {
    ...report,
    source: report.source || (report.isSample ? "Demo Dataset" : "Manual Submission"),
    category: report.category || "Other / Unclassified",
    status: report.status || "Open",
    aiAnalyzed: report.aiAnalyzed !== undefined ? Boolean(report.aiAnalyzed) : true,
    buildVersion: report.buildVersion || "",
    gameName: report.gameName || "Unspecified Game",
    platform: report.platform || "Unspecified Platform"
  };
}

export function computeImportHash({ feedback, date, game, platform, build, source }) {
  const norm = [feedback, date, game, platform, build, source]
    .map((v) => String(v || "").trim().toLowerCase().replace(/\s+/g, " "))
    .join("|");
  return crypto.createHash("sha256").update(norm).digest("hex").slice(0, 24);
}

export async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(REPORTS_FILE);
    // Non-destructive seed: ensure Project Nova demo reports exist alongside user's real reports
    const raw = await fs.readFile(REPORTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const existingIds = new Set(parsed.map((r) => r.id));
      const hasNova = parsed.some((r) => typeof r.id === "string" && r.id.startsWith("PN-"));
      if (!hasNova) {
        const additions = allSeedSampleReports.filter((r) => !existingIds.has(r.id));
        const merged = [...parsed, ...additions];
        await fs.writeFile(REPORTS_FILE, JSON.stringify(merged, null, 2), "utf8");
      }
    }
  } catch {
    await fs.writeFile(REPORTS_FILE, JSON.stringify(allSeedSampleReports, null, 2), "utf8");
  }
}

export async function getAllReports() {
  await ensureStore();
  const raw = await fs.readFile(REPORTS_FILE, "utf8");
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeReportDefaults)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } catch {
    return [];
  }
}

export async function getReportById(id) {
  const reports = await getAllReports();
  return reports.find((r) => r.id === id) || null;
}

function nextIdForPrefix(reports, prefix, start = 1000) {
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  let maxNum = start;
  for (const r of reports) {
    const match = typeof r.id === "string" ? r.id.match(re) : null;
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export async function addReport(reportFields) {
  const reports = await getAllReports();
  const report = normalizeReportDefaults({
    id: nextIdForPrefix(reports, "BS", 1000),
    isSample: false,
    createdAt: new Date().toISOString(),
    source: reportFields.source || "Manual Submission",
    status: "Open",
    aiAnalyzed: true,
    ...reportFields
  });
  reports.unshift(report);
  await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2), "utf8");
  return report;
}

export async function updateReportById(id, patch) {
  const reports = await getAllReports();
  const idx = reports.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const updated = normalizeReportDefaults({ ...reports[idx], ...patch, id });
  reports[idx] = updated;
  await fs.writeFile(REPORTS_FILE, JSON.stringify(reports, null, 2), "utf8");
  return updated;
}

export async function addImportedReports(rows) {
  const reports = await getAllReports();
  const existingHashes = new Set();
  for (const r of reports) {
    if (r.importHash) existingHashes.add(r.importHash);
    // Also hash existing reports to guard against re-importing identical records
    existingHashes.add(
      computeImportHash({
        feedback: r.originalFeedback,
        date: r.createdAt ? r.createdAt.slice(0, 10) : "",
        game: r.gameName === "Unspecified Game" ? "" : r.gameName,
        platform: r.platform === "Unspecified Platform" ? "" : r.platform,
        build: r.buildVersion,
        source: r.source
      })
    );
  }

  const inserted = [];
  let duplicatesSkipped = 0;

  for (const row of rows) {
    const hash = computeImportHash(row);
    if (existingHashes.has(hash)) {
      duplicatesSkipped += 1;
      continue;
    }
    existingHashes.add(hash);

    const parsedDate = row.date ? new Date(row.date) : null;
    const validDate =
      parsedDate && !Number.isNaN(parsedDate.getTime())
        ? parsedDate.toISOString()
        : new Date().toISOString();

    const id = nextIdForPrefix([...reports, ...inserted], "IMP", 3000);
    const report = normalizeReportDefaults({
      id,
      isSample: false,
      createdAt: validDate,
      dateProvided: Boolean(parsedDate && !Number.isNaN(parsedDate.getTime())),
      gameName: row.game || "Unspecified Game",
      platform: row.platform || "Unspecified Platform",
      buildVersion: row.build || "",
      source: row.source || "CSV Import",
      category: row.category || "Other / Unclassified",
      status: "New",
      aiAnalyzed: false,
      importHash: hash,
      originalFeedback: row.feedback,
      detectedLanguage: row.detectedLanguage || "Unknown",
      title: row.title || row.feedback.slice(0, 92) + (row.feedback.length > 92 ? "…" : ""),
      description:
        "Imported from CSV. Click 'Analyze with Gemini' on this report to generate a full structured bug report and multimodal analysis.",
      stepsToReproduce: [
        { step: "Review original feedback and run AI analysis to draft reproduction steps.", isSuggested: true }
      ],
      expectedBehaviour: "Pending AI analysis or QA triage.",
      actualBehaviour: row.feedback,
      severity: "Unknown",
      severityReasoning: "Imported without AI triage; severity has not yet been assessed.",
      recommendedTestScenarios: [
        "Run Gemini analysis or review original feedback to derive specific QA test scenarios."
      ],
      missingInformation: [
        !row.game ? "Game / title not provided in CSV." : "",
        !row.platform ? "Platform not provided in CSV." : "",
        !row.build ? "Build version not provided in CSV." : "",
        !row.date ? "Original report date not provided in CSV (import time recorded)." : ""
      ].filter(Boolean),
      screenshotUrl: null,
      screenshotName: null,
      screenshotObservations: null
    });

    inserted.push(report);
  }

  if (inserted.length > 0) {
    const merged = [...inserted, ...reports];
    await fs.writeFile(REPORTS_FILE, JSON.stringify(merged, null, 2), "utf8");
  }

  return { inserted, duplicatesSkipped };
}

export async function deleteReport(id) {
  const reports = await getAllReports();
  const target = reports.find((r) => r.id === id);
  if (!target) return null;
  const remaining = reports.filter((r) => r.id !== id);
  await fs.writeFile(REPORTS_FILE, JSON.stringify(remaining, null, 2), "utf8");
  return target;
}

// Safely resets/reloads synthetic demo data while preserving ALL genuine user-submitted / CSV-imported reports!
export async function resetDemoData() {
  const reports = await getAllReports();
  const liveReports = reports.filter((r) => !r.isSample);
  const existingLiveIds = new Set(liveReports.map((r) => r.id));
  const freshSamples = allSeedSampleReports.filter((s) => !existingLiveIds.has(s.id));
  const combined = [...liveReports, ...freshSamples].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  await fs.writeFile(REPORTS_FILE, JSON.stringify(combined, null, 2), "utf8");
  await fs.unlink(INTELLIGENCE_FILE).catch(() => {});
  return {
    total: combined.length,
    livePreserved: liveReports.length,
    sampleLoaded: freshSamples.length
  };
}

export async function saveIntelligenceSnapshot(snapshot) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(INTELLIGENCE_FILE, JSON.stringify(snapshot, null, 2), "utf8");
  return snapshot;
}

export async function loadIntelligenceSnapshot() {
  try {
    const raw = await fs.readFile(INTELLIGENCE_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function buildSummary(reports) {
  const severityCounts = { Critical: 0, Major: 0, Minor: 0, Unknown: 0 };
  const rawSeverityCounts = {};
  let sampleCount = 0;
  let liveCount = 0;
  let hinglishCount = 0;
  let screenshotCount = 0;
  let unanalyzedCount = 0;

  for (const r of reports) {
    rawSeverityCounts[r.severity] = (rawSeverityCounts[r.severity] || 0) + 1;
    if (r.severity === "Critical") severityCounts.Critical += 1;
    else if (r.severity === "Major" || r.severity === "High") severityCounts.Major += 1;
    else if (r.severity === "Minor" || r.severity === "Medium" || r.severity === "Low") {
      severityCounts.Minor += 1;
    } else {
      severityCounts.Unknown += 1;
    }

    if (r.isSample) sampleCount += 1;
    else liveCount += 1;
    if (r.detectedLanguage === "Hinglish" || r.detectedLanguage === "Mixed" || r.detectedLanguage === "Hindi") {
      hinglishCount += 1;
    }
    if (r.screenshotUrl) screenshotCount += 1;
    if (r.aiAnalyzed === false) unanalyzedCount += 1;
  }

  return {
    total: reports.length,
    sampleCount,
    liveCount,
    hinglishCount,
    screenshotCount,
    unanalyzedCount,
    severityCounts,
    rawSeverityCounts
  };
}
