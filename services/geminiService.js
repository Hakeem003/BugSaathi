import { GoogleGenAI, Type } from "@google/genai";
import { ISSUE_CATEGORIES } from "./analyticsService.js";

const ALLOWED_SEVERITIES = ["Critical", "Major", "Minor", "Unknown"];
const ALLOWED_LANGUAGES = ["English", "Hinglish", "Hindi", "Mixed"];

export function getGeminiModel() {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY?.trim() || "";
  return key.length > 10 && key !== "your_gemini_api_key_here";
}

const REPORT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: {
      type: Type.STRING,
      enum: ALLOWED_LANGUAGES,
      description: "Primary language style of the player's feedback."
    },
    category: {
      type: Type.STRING,
      enum: ISSUE_CATEGORIES,
      description: "Best-fitting studio issue category based strictly on the reported symptom."
    },
    title: {
      type: Type.STRING,
      description: "Concise, professional, developer-ready bug title in English (under 100 chars)."
    },
    description: {
      type: Type.STRING,
      description:
        "Clear technical summary of the issue in professional English. Briefly note if translated from Hindi/Hinglish. Incorporate verified screenshot details if provided."
    },
    stepsToReproduce: {
      type: Type.ARRAY,
      description:
        "Ordered reproduction steps. Mark isSuggested=false ONLY when explicitly stated by the player. Mark isSuggested=true for any inferred QA step filling in missing player detail.",
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING },
          isSuggested: { type: Type.BOOLEAN }
        },
        required: ["step", "isSuggested"]
      }
    },
    expectedBehaviour: {
      type: Type.STRING,
      description: "What should happen under normal working conditions."
    },
    actualBehaviour: {
      type: Type.STRING,
      description: "What actually happens based strictly on the player report and screenshot evidence."
    },
    severity: {
      type: Type.STRING,
      enum: ALLOWED_SEVERITIES,
      description:
        "Evidence-based severity: Critical, Major, Minor, or Unknown. Do NOT automatically mark every freeze or gameplay issue as Critical."
    },
    severityReasoning: {
      type: Type.STRING,
      description:
        "Concise evidence-based justification citing player impact, workaround availability, and any uncertainty."
    },
    recommendedTestScenarios: {
      type: Type.ARRAY,
      description: "3 to 5 targeted QA verification/regression test scenarios grounded in the feedback.",
      items: { type: Type.STRING }
    },
    missingInformation: {
      type: Type.ARRAY,
      description:
        "Key details the player did not provide (e.g., exact map, device specs, build, error code, frequency) that QA should confirm.",
      items: { type: Type.STRING }
    },
    screenshotObservations: {
      type: Type.STRING,
      description:
        "Objective description of visible evidence in the uploaded screenshot (error messages, FPS/ping HUD, glitches, clipping, broken layout). Return empty string if no screenshot was attached."
    }
  },
  required: [
    "detectedLanguage",
    "category",
    "title",
    "description",
    "stepsToReproduce",
    "expectedBehaviour",
    "actualBehaviour",
    "severity",
    "severityReasoning",
    "recommendedTestScenarios",
    "missingInformation",
    "screenshotObservations"
  ]
};

const SYSTEM_INSTRUCTION = `You are BugSaathi Intelligence, a senior game QA lead and early-warning triage analyst.
Convert raw player complaints (English, Hindi, Hinglish / Romanized Hindi + English, or gaming slang) into clear, accurate, developer-ready bug reports written strictly in professional English.

Rules you must follow:
1. Language & Hinglish/Hindi accuracy:
   - Fluently understand English, Hindi (Devanagari), and Hinglish (e.g., "bhai", "yaar", "atak gaya", "jam ho gaya", "crash ho jaata hai", "kaam nahi kar raha", "ping spike", "lobby", "ranked", "coins gayab", "add nahi hue", "progress save nahi hua", "disconnect hoke").
   - ALWAYS write the generated bug report in clear, neutral, professional English.
   - Set detectedLanguage accurately to "English", "Hinglish", "Hindi", or "Mixed".

2. Never invent facts (strict honesty rule):
   - Only treat details explicitly stated by the player or clearly visible in the screenshot as confirmed facts.
   - For stepsToReproduce:
     * Set isSuggested: false when directly grounded in the player's explicit description.
     * Set isSuggested: true whenever you infer or suggest a step because the player skipped details.
   - List omitted but useful QA context inside missingInformation.

3. Screenshot analysis:
   - When an image is attached, genuinely inspect it for error messages, codes, HUD numbers (FPS, ping, ammo, coins), broken textures, clipping, misaligned UI, or frozen/blank screens.
   - Summarize only what is genuinely visible in screenshotObservations. If no image is attached, return "".

4. Calibrated, evidence-based severity rubric (DO NOT inflate severity!):
   - Critical: Confirmed widespread/repeatable hard crash, data/account loss, or complete progression blocker with no workaround and strong evidence.
   - Major: Significant broken feature (e.g., currency missing, softlock/freeze requiring restart, party desync, blocked login) affecting core gameplay.
   - Minor: Non-blocking glitch, intermittent lag/stutter, visual/audio defect, or issue with an easy workaround.
   - Unknown: Vague/incomplete single report where frequency, impact, build, or trigger is too unclear to assign severity confidently.
   NEVER automatically label every freeze or gameplay complaint as Critical.

5. Output valid JSON strictly matching the schema.`;

const CLUSTER_ENRICH_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    clusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          commonSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
          differences: { type: Type.ARRAY, items: { type: Type.STRING } },
          hypotheses: {
            type: Type.ARRAY,
            description: "Possible shared causes explicitly written as hypotheses, never confirmed facts.",
            items: { type: Type.STRING }
          },
          uncertainty: { type: Type.STRING },
          qaTestScenarios: {
            type: Type.ARRAY,
            description: "3 to 5 specific QA investigation tests tied to the actual feedback excerpts.",
            items: { type: Type.STRING }
          },
          investigationPriority: { type: Type.STRING, enum: ["P1", "P2", "P3"] },
          investigationPriorityReasoning: { type: Type.STRING }
        },
        required: [
          "id",
          "title",
          "summary",
          "commonSymptoms",
          "differences",
          "hypotheses",
          "uncertainty",
          "qaTestScenarios",
          "investigationPriority",
          "investigationPriorityReasoning"
        ]
      }
    }
  },
  required: ["clusters"]
};

const CLUSTER_SYSTEM_INSTRUCTION = `You are a game studio QA Intelligence Analyst reviewing deterministically grouped player feedback clusters.
Your job is ONLY semantic synthesis and investigation guidance. Never invent numbers, counts, dates, builds, or confirmed root causes.

Rules:
- Keep every cluster's exact "id" unchanged.
- Write concise, studio-grade titles (no hype).
- commonSymptoms must cite only symptoms actually present in the provided player quotes.
- differences should highlight variations across platform, build, trigger action, or language/phrasing.
- hypotheses MUST start with "Hypothesis:" and be clearly framed as unconfirmed possibilities needing logs/repro.
- uncertainty must honestly call out missing logs, device info, sample size limits, or correlation-vs-causation.
- qaTestScenarios must be concrete and directly tied to the player excerpts (avoid generic "test the game" advice).
- Use English only even when player quotes are in Hinglish/Hindi.`;

function createFriendlyError(message, status = 500, code = "GEMINI_ERROR") {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function mapGeminiError(err, model) {
  const rawMsg = String(err?.message || "");
  const status = err?.status || err?.code;

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|invalid api key|permission denied|unauthenticated/i.test(rawMsg)
  ) {
    return createFriendlyError(
      "Gemini rejected the API key. Double-check GEMINI_API_KEY in your local .env file and restart the server.",
      401,
      "GEMINI_INVALID_KEY"
    );
  }
  if (status === 429 || /quota|rate limit|resource_exhausted/i.test(rawMsg)) {
    return createFriendlyError(
      "Gemini API rate limit or quota reached. Wait a few moments and try again.",
      429,
      "GEMINI_RATE_LIMIT"
    );
  }
  if (status === 404 || /not found|model.*does not exist|no longer available/i.test(rawMsg)) {
    return createFriendlyError(
      `Configured Gemini model "${model}" is unavailable for this API key. Try setting GEMINI_MODEL=gemini-3.5-flash-lite in your .env file and restarting the server.`,
      400,
      "GEMINI_MODEL_ERROR"
    );
  }
  if (status === 503 || /unavailable|high demand/i.test(rawMsg)) {
    return createFriendlyError(
      `Gemini model "${model}" is temporarily experiencing high demand. Wait a few seconds and try again.`,
      503,
      "GEMINI_BUSY"
    );
  }
  console.error("Gemini API error:", rawMsg);
  return createFriendlyError(
    "Could not reach Gemini right now. Please check your internet connection and try again.",
    502,
    "GEMINI_UPSTREAM_ERROR"
  );
}

function normalizeReport(raw, hasScreenshot) {
  const detectedLanguage = ALLOWED_LANGUAGES.includes(raw?.detectedLanguage)
    ? raw.detectedLanguage
    : "English";
  const category = ISSUE_CATEGORIES.includes(raw?.category)
    ? raw.category
    : "Other / Unclassified";
  const severity = ALLOWED_SEVERITIES.includes(raw?.severity) ? raw.severity : "Unknown";

  const steps = Array.isArray(raw?.stepsToReproduce)
    ? raw.stepsToReproduce
        .map((item) => {
          if (typeof item === "string") return { step: item.trim(), isSuggested: true };
          return { step: String(item?.step || "").trim(), isSuggested: Boolean(item?.isSuggested) };
        })
        .filter((s) => s.step.length > 0)
    : [];

  const testScenarios = Array.isArray(raw?.recommendedTestScenarios)
    ? raw.recommendedTestScenarios.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const missingInfo = Array.isArray(raw?.missingInformation)
    ? raw.missingInformation.map((m) => String(m).trim()).filter(Boolean)
    : [];

  const observations =
    hasScreenshot && typeof raw?.screenshotObservations === "string"
      ? raw.screenshotObservations.trim() || null
      : null;

  return {
    detectedLanguage,
    category,
    title: String(raw?.title || "Untitled Bug Report").trim(),
    description: String(raw?.description || "No description generated.").trim(),
    stepsToReproduce:
      steps.length > 0
        ? steps
        : [{ step: "Review original player feedback to confirm exact reproduction steps.", isSuggested: true }],
    expectedBehaviour: String(
      raw?.expectedBehaviour || "The feature should function cleanly without errors or disruption."
    ).trim(),
    actualBehaviour: String(
      raw?.actualBehaviour || "The player experienced unexpected behaviour as described in the report."
    ).trim(),
    severity,
    severityReasoning: String(
      raw?.severityReasoning || "Severity estimated from reported evidence and player impact."
    ).trim(),
    recommendedTestScenarios:
      testScenarios.length > 0
        ? testScenarios
        : ["Attempt to reproduce the reported issue with the player's platform and build configuration."],
    missingInformation: missingInfo,
    screenshotObservations: observations
  };
}

export async function analyzeFeedback({
  feedback,
  gameName,
  platform,
  buildVersion,
  source,
  imageBuffer,
  imageMimeType
}) {
  if (!isGeminiConfigured()) {
    throw createFriendlyError(
      "Gemini API key is not configured yet. Open your local .env file, replace your_gemini_api_key_here with your Google AI Studio key, and restart the server.",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  const model = getGeminiModel();

  const contextLines = [
    gameName ? `Game / Title: ${gameName}` : "Game / Title: Not specified",
    platform ? `Platform: ${platform}` : "Platform: Not specified",
    buildVersion ? `Build Version: ${buildVersion}` : "Build Version: Not specified",
    source ? `Feedback Source: ${source}` : "Feedback Source: Manual Submission",
    imageBuffer
      ? "Screenshot Attached: YES (inspect the attached image carefully and report visible evidence)"
      : "Screenshot Attached: NO"
  ];

  const userText = [
    "Analyze the following player feedback and return a structured, developer-ready bug report.",
    "",
    "Context provided by reporter:",
    ...contextLines,
    "",
    "Raw player feedback:",
    `"""${feedback.trim()}"""`
  ].join("\n");

  const parts = [{ text: userText }];
  if (imageBuffer && imageMimeType) {
    parts.push({
      inlineData: { data: imageBuffer.toString("base64"), mimeType: imageMimeType }
    });
  }

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: REPORT_RESPONSE_SCHEMA,
        temperature: 0.2
      }
    });
  } catch (err) {
    throw mapGeminiError(err, model);
  }

  const text = response?.text;
  if (!text) {
    throw createFriendlyError(
      "Gemini returned an empty response. Please try again with slightly more detail.",
      502,
      "GEMINI_EMPTY_RESPONSE"
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw createFriendlyError(
      "Gemini returned an unexpected format that could not be parsed. Please retry.",
      502,
      "GEMINI_PARSE_ERROR"
    );
  }

  return normalizeReport(parsed, Boolean(imageBuffer));
}

export async function enrichClustersWithGemini(clusters) {
  if (!isGeminiConfigured()) {
    throw createFriendlyError(
      "Gemini API key is not configured yet. Add GEMINI_API_KEY in .env and restart the server.",
      503,
      "GEMINI_NOT_CONFIGURED"
    );
  }
  if (!Array.isArray(clusters) || clusters.length === 0) return [];

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY.trim() });
  const model = getGeminiModel();

  const payload = clusters.map((c) => ({
    id: c.id,
    category: c.category,
    reportCount: c.reportCount,
    gamesAffected: c.gamesAffected,
    platformsAffected: c.platformsAffected,
    buildBreakdown: c.buildBreakdown,
    languagesDetected: c.languagesDetected,
    secondarySymptoms: c.secondarySymptoms,
    representativeExcerpts: c.representativeFeedback.map((r) => ({
      id: r.id,
      language: r.detectedLanguage,
      build: r.buildVersion || "unspecified",
      platform: r.platform,
      text: r.feedback
    }))
  }));

  let response;
  try {
    response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              text: [
                "Synthesize concise studio-ready cluster narratives and QA investigation briefs for these pre-grouped feedback clusters.",
                "Do not alter report counts or invent facts outside the provided excerpts.",
                "",
                JSON.stringify(payload, null, 2)
              ].join("\n")
            }
          ]
        }
      ],
      config: {
        systemInstruction: CLUSTER_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: CLUSTER_ENRICH_SCHEMA,
        temperature: 0.2
      }
    });
  } catch (err) {
    throw mapGeminiError(err, model);
  }

  const text = response?.text;
  if (!text) {
    throw createFriendlyError("Gemini returned an empty intelligence synthesis.", 502, "GEMINI_EMPTY_RESPONSE");
  }

  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed?.clusters) ? parsed.clusters : [];
  } catch {
    throw createFriendlyError("Could not parse Gemini cluster intelligence output.", 502, "GEMINI_PARSE_ERROR");
  }
}
