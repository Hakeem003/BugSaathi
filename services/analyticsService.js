export const ISSUE_CATEGORIES = [
  "Rewards & Economy",
  "Freeze & Stability",
  "Login & Auth",
  "Multiplayer Sync",
  "Progression Loss",
  "Performance",
  "Crash & Exit",
  "Collision & Map",
  "Audio",
  "UI & Settings",
  "Other / Unclassified"
];

// Multilingual (English + Hinglish / Romanized Hindi) domain concept rules
const CATEGORY_RULES = [
  {
    category: "Rewards & Economy",
    strong: [
      "coin", "coins", "gold", "gem", "gems", "currency", "reward", "rewards",
      "inaam", "wallet", "claim", "claimed", "battle pass", "chest", "bonus coins"
    ],
    supporting: [
      "disappear", "disappeared", "vanish", "vanished", "gayab", "missing",
      "not received", "nahi mile", "nahi mil", "add nahi", "collect", "collecting",
      "credit", "credited", "inbox", "balance"
    ]
  },
  {
    category: "Login & Auth",
    strong: [
      "login", "log in", "sign in", "signin", "logout", "logged out", "otp",
      "password", "oauth", "auth", "invalid code", "google sign", "verification sms"
    ],
    supporting: ["account", "session", "token", "sms", "khul nahi", "signin"]
  },
  {
    category: "Freeze & Stability",
    strong: [
      "freeze", "froze", "freezed", "frozen", "softlock", "unresponsive",
      "atak", "atka", "jam ho", "hil nahi", "move nahi", "stuck", "hang", "hangs",
      "locks up", "lock up", "locked mid"
    ],
    supporting: ["screen", "character", "avatar", "controls", "joystick", "respawn", "interact"]
  },
  {
    category: "Crash & Exit",
    strong: [
      "crash", "crashes", "crashed", "desktop", "ctd", "force close", "band ho", "closes unexpectedly"
    ],
    supporting: ["rejoin", "lobby", "error prompt", "exit"]
  },
  {
    category: "Multiplayer Sync",
    strong: [
      "desync", "rubber-band", "rubberband", "rubber banding", "teleport",
      "hit reg", "matchmaking", "ping spike", "999", "voice chat", "packet loss",
      "160ms", "140ms", "reload animation"
    ],
    supporting: ["ping", "server", "squad", "party", "disconnect", "lag", "shots", "eu servers"]
  },
  {
    category: "Progression Loss",
    strong: [
      "progress", "progression", "rolled back", "rollback", "level-up", "level 18",
      "xp", "daily quest", "attachment", "unlocked", "save nahi"
    ],
    supporting: ["reset", "lost", "reverted", "reopen", "locked", "rank", "rp"]
  },
  {
    category: "Performance",
    strong: [
      "fps", "frame drop", "frame drops", "stutter", "micro-stutter", "stutters",
      "thermal", "heating", "warm", "smoke grenade", "overdraw", "laggy"
    ],
    supporting: ["30 minutes", "graphics", "mid-range", "20 pe gir", "slow"]
  },
  {
    category: "Collision & Map",
    strong: ["clip", "clips", "clipping", "collision", "through the floor", "under the map", "out of bounds"],
    supporting: ["stairs", "wall corner", "slide-cancel", "geometry"]
  },
  {
    category: "Audio",
    strong: ["audio", "sound", "volume", "muffled", "headphones", "mute", "awaz"],
    supporting: ["slider", "speakers", "bluetooth", "sfx"]
  },
  {
    category: "UI & Settings",
    strong: ["overlap", "overlaps", "camo menu", "buy button", "settings", "hud", "layout"],
    supporting: ["slider", "menu", "tab", "restart"]
  }
];

const HINGLISH_MARKERS = [
  "bhai", "yaar", "ho raha", "ho jaata", "ho jata", "ho gaya", "ho gayi",
  "nahi", "nhi", "karta hoon", "kar raha", "karte hi", "ke baad", "pe hi",
  "mein", "mera", "mere", "meri", "jab", "kabhi", "baar baar", "seedha",
  "wapas", "dubara", "atak", "atka", "gayab", "mile", "hil nahi", "jam ho",
  "ajeeb", "pehle", "dikha", "raha hai", "rha hai", "gaya", "gayi", "kiye"
];

const STOPWORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "have", "was", "were",
  "are", "but", "not", "you", "your", "when", "after", "into", "just", "they",
  "then", "been", "also", "very", "even", "only", "still", "back", "game",
  "bhai", "yaar", "mein", "nahi", "hai", "hoon", "ho", "ke", "ki", "ka", "se",
  "pe", "aur", "bhi", "jab", "toh", "hi", "kar", "raha", "gaya", "gayi", "jata",
  "jaata", "player", "report", "issue", "build", "update", "patch"
]);

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text) {
  const norm = normalizeText(text);
  const tokens = norm.split(" ").filter((t) => t.length >= 3 && !STOPWORDS.has(t));
  return new Set(tokens);
}

function countPhraseHits(normText, phrases) {
  let count = 0;
  for (const phrase of phrases) {
    if (normText.includes(phrase)) count += 1;
  }
  return count;
}

export function detectLanguageHeuristic(text) {
  const raw = String(text || "");
  if (/[\u0900-\u097F]/.test(raw)) {
    return /[a-zA-Z]{3,}/.test(raw) ? "Mixed" : "Hindi";
  }
  const norm = ` ${normalizeText(raw)} `;
  let hits = 0;
  for (const marker of HINGLISH_MARKERS) {
    if (norm.includes(` ${marker} `) || norm.includes(marker)) hits += 1;
  }
  if (hits >= 2) return "Hinglish";
  if (hits === 1) return "Mixed";
  return "English";
}

export function inferCategoryFromText(text) {
  const norm = normalizeText(text);
  if (!norm) return "Other / Unclassified";

  let bestCategory = "Other / Unclassified";
  let bestScore = 0;
  const matchedSignals = [];

  for (const rule of CATEGORY_RULES) {
    const strongHits = countPhraseHits(norm, rule.strong);
    const supportHits = countPhraseHits(norm, rule.supporting);
    const score = strongHits * 2 + supportHits * 0.6;
    if (score > 0) matchedSignals.push({ category: rule.category, score, strongHits });
    if (score > bestScore && strongHits >= 1) {
      bestScore = score;
      bestCategory = rule.category;
    }
  }

  return bestCategory;
}

export function getEffectiveCategory(report) {
  if (report.category && ISSUE_CATEGORIES.includes(report.category) && report.category !== "Other / Unclassified") {
    return report.category;
  }
  return inferCategoryFromText(`${report.title || ""} ${report.originalFeedback || ""}`);
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function computeSecondarySymptoms(reports, primaryCategory) {
  const counts = {};
  for (const r of reports) {
    const norm = normalizeText(`${r.title || ""} ${r.originalFeedback || ""}`);
    for (const rule of CATEGORY_RULES) {
      if (rule.category === primaryCategory) continue;
      if (countPhraseHits(norm, rule.strong) >= 1) {
        counts[rule.category] = (counts[rule.category] || 0) + 1;
      }
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .filter(([, c]) => c >= 1)
    .map(([category, count]) => ({ category, count }));
}

function pickRepresentatives(reports, limit = 4) {
  const picked = [];
  const usedIds = new Set();
  // Prefer a Hinglish example first so cross-language clustering is immediately visible
  const hinglish = reports.find(
    (r) => r.detectedLanguage === "Hinglish" || r.detectedLanguage === "Hindi" || r.detectedLanguage === "Mixed"
  );
  if (hinglish) {
    picked.push(hinglish);
    usedIds.add(hinglish.id);
  }
  // Prefer a live user-submitted report if present
  const live = reports.find((r) => !r.isSample && !usedIds.has(r.id));
  if (live) {
    picked.push(live);
    usedIds.add(live.id);
  }
  for (const r of reports) {
    if (picked.length >= limit) break;
    if (usedIds.has(r.id)) continue;
    picked.push(r);
    usedIds.add(r.id);
  }
  return picked.map((r) => ({
    id: r.id,
    feedback: r.originalFeedback,
    detectedLanguage: r.detectedLanguage,
    buildVersion: r.buildVersion || "",
    platform: r.platform || "Unspecified Platform",
    isSample: Boolean(r.isSample)
  }));
}

function uniqueSorted(values) {
  return [...new Set(values.filter((v) => v && String(v).trim().length > 0))].sort();
}

function countBy(items, keyFn) {
  const map = {};
  for (const item of items) {
    const k = keyFn(item);
    map[k] = (map[k] || 0) + 1;
  }
  return map;
}

function defaultPriority(reportCount, severityBreakdown, buildsCount) {
  const hasCritical = (severityBreakdown.Critical || 0) > 0;
  const hasMajor = (severityBreakdown.Major || 0) + (severityBreakdown.High || 0) > 0;
  if (reportCount >= 6 && (hasCritical || hasMajor)) return "P1";
  if (reportCount >= 3 || (hasCritical && buildsCount >= 1)) return "P2";
  return "P3";
}

function slugify(str) {
  return String(str || "cluster")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function buildDeterministicNarrative(category, reports, secondarySymptoms, buildBreakdown, platforms, missingList) {
  const count = reports.length;
  const builds = Object.keys(buildBreakdown).filter((b) => b !== "Unspecified");
  const buildNote = builds.length > 0 ? `across build(s) ${builds.join(", ")}` : "without specified build versions";
  const overlapNote =
    secondarySymptoms.length > 0
      ? ` ${secondarySymptoms[0].count} report(s) also mention ${secondarySymptoms[0].category} symptoms.`
      : "";

  const symptoms = [
    `Players report recurring "${category}" issues (${count} grouped reports ${buildNote}).`,
    ...secondarySymptoms.slice(0, 2).map(
      (s) => `${s.count} of ${count} report(s) also overlap with ${s.category} symptoms.`
    )
  ];

  const differences = [];
  if (platforms.length > 1) {
    differences.push(`Reported across multiple platforms: ${platforms.join(", ")}.`);
  }
  const langs = uniqueSorted(reports.map((r) => r.detectedLanguage));
  if (langs.length > 1) {
    differences.push(`Described in multiple languages/styles: ${langs.join(", ")}.`);
  }
  if (builds.length > 1) {
    differences.push(
      `Volume varies across builds: ${builds.map((b) => `${b} (${buildBreakdown[b]})`).join(" vs ")}.`
    );
  }
  if (differences.length === 0) {
    differences.push("Reports are concentrated in a single platform or build slice.");
  }

  const hypotheses = [
    `Hypothesis: A shared ${category.toLowerCase()} client/server workflow may be contributing to these symptoms — requires log and build verification.`
  ];
  if (secondarySymptoms.length > 0) {
    hypotheses.push(
      `Hypothesis: ${category} and ${secondarySymptoms[0].category} reports may interact during the same UI/API transaction (e.g., blocking call or timeout). Not confirmed.`
    );
  }

  const scenarios = uniqueSorted(
    reports.flatMap((r) => (Array.isArray(r.recommendedTestScenarios) ? r.recommendedTestScenarios : []))
  ).slice(0, 5);

  const uncertaintyReasons = [];
  if (count < 4) uncertaintyReasons.push(`Small sample size (${count} reports) limits confidence.`);
  if (missingList.length > 0) uncertaintyReasons.push("Several reports lack device, build, or error-code details.");
  uncertaintyReasons.push("Correlation across player text does not confirm a single shared root cause.");

  return {
    title: `${category} cluster (${count} reports)`,
    summary: `${count} reports grouped under ${category} ${buildNote}.${overlapNote} Click "Run Intelligence Analysis" to enrich with Gemini semantic synthesis.`,
    commonSymptoms: symptoms,
    differences,
    hypotheses,
    qaTestScenarios:
      scenarios.length > 0
        ? scenarios
        : [`Reproduce the most frequent ${category} flow across affected platforms and inspect backend logs.`],
    uncertainty: uncertaintyReasons.join(" "),
    investigationPriorityReasoning: `Ranked from ${count} grouped report(s), severity mix, and affected platform breadth (${platforms.length}).`
  };
}

// Deterministic semantic-concept + token clustering (keeps unrelated/vague feedback separated!)
export function buildClusters(reports, { game = "all", minClusterSize = 2 } = {}) {
  const scoped =
    game && game !== "all"
      ? reports.filter((r) => r.gameName === game)
      : reports;

  const groups = new Map();
  const unclustered = [];

  for (const r of scoped) {
    const category = getEffectiveCategory(r);
    if (category === "Other / Unclassified") {
      unclustered.push({ id: r.id, reason: "Insufficient symptom detail to group reliably." });
      continue;
    }
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(r);
  }

  const clusters = [];

  for (const [category, members] of groups.entries()) {
    if (members.length < minClusterSize) {
      for (const m of members) {
        unclustered.push({
          id: m.id,
          reason: `Only ${members.length} report in "${category}" — not forced into another cluster.`
        });
      }
      continue;
    }

    // Compute pairwise token cohesion (deterministic 0..1)
    const tokenSets = members.map((m) => tokenize(`${m.title || ""} ${m.originalFeedback || ""}`));
    let pairSum = 0;
    let pairCount = 0;
    for (let i = 0; i < tokenSets.length; i += 1) {
      for (let j = i + 1; j < tokenSets.length; j += 1) {
        pairSum += jaccardSimilarity(tokenSets[i], tokenSets[j]);
        pairCount += 1;
      }
    }
    const cohesion = pairCount > 0 ? Number((pairSum / pairCount).toFixed(3)) : 0;

    const dates = members
      .map((m) => new Date(m.createdAt).getTime())
      .filter((t) => !Number.isNaN(t))
      .sort((a, b) => a - b);

    const buildBreakdown = countBy(members, (m) => m.buildVersion || "Unspecified");
    const platformBreakdown = countBy(members, (m) => m.platform || "Unspecified Platform");
    const severityBreakdown = countBy(members, (m) => m.severity || "Unknown");
    const gamesAffected = uniqueSorted(members.map((m) => m.gameName));
    const platformsAffected = uniqueSorted(members.map((m) => m.platform));
    const buildsAffected = uniqueSorted(members.map((m) => m.buildVersion));
    const languagesDetected = uniqueSorted(members.map((m) => m.detectedLanguage));
    const sources = uniqueSorted(members.map((m) => m.source));
    const secondarySymptoms = computeSecondarySymptoms(members, category);

    const sampleCount = members.filter((m) => m.isSample).length;
    const liveCount = members.length - sampleCount;

    const missingSet = new Set();
    for (const m of members) {
      if (m.platform === "Unspecified Platform") missingSet.add("Platform missing in some reports");
      if (!m.buildVersion) missingSet.add("Build version missing in some reports");
      for (const item of Array.isArray(m.missingInformation) ? m.missingInformation : []) {
        if (item && missingSet.size < 6) missingSet.add(item);
      }
    }
    const missingInformation = [...missingSet];

    // Honest deterministic confidence score (volume + metadata completeness + cohesion)
    const completeMetaRatio =
      members.filter((m) => m.platform !== "Unspecified Platform" && m.buildVersion).length / members.length;
    const volumeComponent = Math.min(1, members.length / 8); // caps at 8 reports
    const score = Math.round((volumeComponent * 0.55 + completeMetaRatio * 0.25 + Math.min(1, cohesion * 2.5) * 0.2) * 100);
    const confidence = members.length >= 6 && score >= 62 ? "High" : members.length >= 3 && score >= 40 ? "Medium" : "Low";

    const confidenceBasis = `Computed from ${members.length} reports, ${Math.round(completeMetaRatio * 100)}% metadata completeness, and ${(cohesion * 100).toFixed(0)}% keyword overlap.`;

    const narrative = buildDeterministicNarrative(
      category,
      members,
      secondarySymptoms,
      buildBreakdown,
      platformsAffected,
      missingInformation
    );

    const priority = defaultPriority(members.length, severityBreakdown, buildsAffected.length);

    clusters.push({
      id: `CL-${slugify(category)}`,
      category,
      reportCount: members.length,
      reportIds: members.map((m) => m.id),
      sampleCount,
      liveCount,
      gamesAffected,
      buildsAffected,
      platformsAffected,
      languagesDetected,
      sources,
      buildBreakdown,
      platformBreakdown,
      severityBreakdown,
      secondarySymptoms,
      dateRange:
        dates.length > 0
          ? { earliest: new Date(dates[0]).toISOString(), latest: new Date(dates[dates.length - 1]).toISOString() }
          : null,
      cohesionScore: cohesion,
      confidence,
      confidenceScore: score,
      confidenceBasis,
      missingInformation,
      representativeFeedback: pickRepresentatives(members, 4),
      investigationPriority: priority,
      enrichmentSource: "deterministic",
      ...narrative
    });
  }

  clusters.sort((a, b) => b.reportCount - a.reportCount);

  return {
    scopeGame: game || "all",
    totalReportsEvaluated: scoped.length,
    clusteredCount: scoped.length - unclustered.length,
    unclusteredReports: unclustered,
    clusters
  };
}

// Release / Build comparison using 100% real stored counts
export function compareReleases(reports, { game = "all", buildA = "", buildB = "" } = {}) {
  const gameList = uniqueSorted(reports.map((r) => r.gameName));
  const scoped = game && game !== "all" ? reports.filter((r) => r.gameName === game) : reports;

  const availableBuilds = uniqueSorted(scoped.map((r) => r.buildVersion));
  const chosenA = buildA || (availableBuilds.length >= 2 ? availableBuilds[availableBuilds.length - 2] : availableBuilds[0] || "");
  const chosenB = buildB || (availableBuilds.length >= 2 ? availableBuilds[availableBuilds.length - 1] : "");

  if (!chosenA || !chosenB || chosenA === chosenB) {
    return {
      game: game || "all",
      availableGames: gameList,
      availableBuilds,
      buildA: chosenA,
      buildB: chosenB,
      insufficientData: true,
      reason: "At least two distinct builds with recorded reports are required to run a release comparison.",
      totalA: 0,
      totalB: 0,
      categories: [],
      platformBreakdown: { buildA: {}, buildB: {} },
      emergingAlerts: []
    };
  }

  const reportsA = scoped.filter((r) => r.buildVersion === chosenA);
  const reportsB = scoped.filter((r) => r.buildVersion === chosenB);
  const insufficientData = reportsA.length < 2 || reportsB.length < 2;

  const categoriesSet = new Set();
  const mapA = new Map();
  const mapB = new Map();

  for (const r of reportsA) {
    const c = getEffectiveCategory(r);
    categoriesSet.add(c);
    if (!mapA.has(c)) mapA.set(c, []);
    mapA.get(c).push(r.id);
  }
  for (const r of reportsB) {
    const c = getEffectiveCategory(r);
    categoriesSet.add(c);
    if (!mapB.has(c)) mapB.set(c, []);
    mapB.get(c).push(r.id);
  }

  const categories = [...categoriesSet].map((category) => {
    const idsA = mapA.get(category) || [];
    const idsB = mapB.get(category) || [];
    const countA = idsA.length;
    const countB = idsB.length;
    const delta = countB - countA;
    const percentChange = countA > 0 ? Math.round((delta / countA) * 100) : null;

    let status = "Stable";
    if (countA === 0 && countB === 0) status = "No reports";
    else if (countB < 3 && countA < 3) status = "Insufficient data";
    else if (countB >= 4 && (delta >= 3 || (percentChange !== null && percentChange >= 50))) {
      status = "Emerging";
    } else if (delta <= -3 || (percentChange !== null && percentChange <= -40 && countA >= 3)) {
      status = "Decreasing";
    }

    return {
      category,
      countA,
      countB,
      delta,
      percentChange,
      status,
      reportIdsA: idsA,
      reportIdsB: idsB
    };
  });

  categories.sort((a, b) => {
    const order = { Emerging: 0, Stable: 1, "Insufficient data": 2, Decreasing: 3, "No reports": 4 };
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    return b.delta - a.delta || b.countB - a.countB;
  });

  const emergingAlerts = categories
    .filter((c) => c.status === "Emerging")
    .map((c) => ({
      category: c.category,
      buildA: chosenA,
      buildB: chosenB,
      countA: c.countA,
      countB: c.countB,
      delta: c.delta,
      percentChange: c.percentChange,
      supportingReportIds: c.reportIdsB,
      note: `Reports increased from ${c.countA} (${chosenA}) to ${c.countB} (${chosenB})${
        c.percentChange !== null ? ` (+${c.percentChange}%)` : " (new category)"
      }. Correlation indicates a pattern to investigate—not confirmed causation.`
    }));

  return {
    game: game || "all",
    availableGames: gameList,
    availableBuilds,
    buildA: chosenA,
    buildB: chosenB,
    insufficientData,
    reason: insufficientData
      ? "One or both selected builds have fewer than 2 reports. Interpret comparisons cautiously."
      : null,
    totalA: reportsA.length,
    totalB: reportsB.length,
    sampleA: reportsA.filter((r) => r.isSample).length,
    sampleB: reportsB.filter((r) => r.isSample).length,
    categories,
    platformBreakdown: {
      buildA: countBy(reportsA, (r) => r.platform || "Unspecified Platform"),
      buildB: countBy(reportsB, (r) => r.platform || "Unspecified Platform")
    },
    emergingAlerts,
    disclaimer:
      "Volume increases after a release highlight correlations worth investigating—they do not confirm the release caused the issue."
  };
}

export function computeOverviewMetrics(reports, clusterResult, releaseComp) {
  const byCategory = countBy(reports, (r) => getEffectiveCategory(r));
  const byPlatform = countBy(reports, (r) => r.platform || "Unspecified Platform");
  const byGame = countBy(reports, (r) => r.gameName || "Unspecified Game");
  const bySource = countBy(reports, (r) => r.source || "Unspecified");
  const byBuildMap = {};
  for (const r of reports) {
    if (!r.buildVersion) continue;
    const key = `${r.gameName} · ${r.buildVersion}`;
    if (!byBuildMap[key]) {
      byBuildMap[key] = { game: r.gameName, build: r.buildVersion, count: 0, latestAt: r.createdAt, sampleCount: 0 };
    }
    byBuildMap[key].count += 1;
    if (r.isSample) byBuildMap[key].sampleCount += 1;
    if (new Date(r.createdAt) > new Date(byBuildMap[key].latestAt)) {
      byBuildMap[key].latestAt = r.createdAt;
    }
  }

  const recentBuilds = Object.values(byBuildMap)
    .sort((a, b) => new Date(b.latestAt) - new Date(a.latestAt))
    .slice(0, 6);

  const toSortedPairs = (obj) =>
    Object.entries(obj)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);

  return {
    totalReports: reports.length,
    liveReports: reports.filter((r) => !r.isSample).length,
    sampleReports: reports.filter((r) => r.isSample).length,
    clusterCount: clusterResult.clusters.length,
    emergingAlertCount: releaseComp.emergingAlerts.length,
    recentBuilds,
    topCategories: toSortedPairs(byCategory),
    platformDistribution: toSortedPairs(byPlatform),
    games: toSortedPairs(byGame),
    sources: toSortedPairs(bySource),
    filterOptions: {
      games: uniqueSorted(reports.map((r) => r.gameName)),
      platforms: uniqueSorted(reports.map((r) => r.platform)),
      builds: uniqueSorted(reports.map((r) => r.buildVersion)),
      categories: uniqueSorted(reports.map((r) => getEffectiveCategory(r))),
      statuses: uniqueSorted(reports.map((r) => r.status)),
      sources: uniqueSorted(reports.map((r) => r.source))
    }
  };
}
