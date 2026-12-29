import { buildClusters } from "./analyticsService.js";
import { enrichClustersWithGemini } from "./geminiService.js";
import { loadIntelligenceSnapshot, saveIntelligenceSnapshot } from "./reportStore.js";

// Merges live deterministic counts with cached Gemini narratives so stats are NEVER stale!
export async function getIntelligence(reports, { game = "all" } = {}) {
  const fresh = buildClusters(reports, { game });
  const snapshot = await loadIntelligenceSnapshot();

  const cachedById = new Map();
  if (snapshot && snapshot.scopeGame === (game || "all") && Array.isArray(snapshot.enrichments)) {
    for (const item of snapshot.enrichments) {
      if (item && item.id) cachedById.set(item.id, item);
    }
  }

  const mergedClusters = fresh.clusters.map((cluster) => {
    const enriched = cachedById.get(cluster.id);
    if (!enriched) return cluster;
    return {
      ...cluster,
      title: enriched.title || cluster.title,
      summary: enriched.summary || cluster.summary,
      commonSymptoms:
        Array.isArray(enriched.commonSymptoms) && enriched.commonSymptoms.length > 0
          ? enriched.commonSymptoms
          : cluster.commonSymptoms,
      differences:
        Array.isArray(enriched.differences) && enriched.differences.length > 0
          ? enriched.differences
          : cluster.differences,
      hypotheses:
        Array.isArray(enriched.hypotheses) && enriched.hypotheses.length > 0
          ? enriched.hypotheses
          : cluster.hypotheses,
      uncertainty: enriched.uncertainty || cluster.uncertainty,
      qaTestScenarios:
        Array.isArray(enriched.qaTestScenarios) && enriched.qaTestScenarios.length > 0
          ? enriched.qaTestScenarios
          : cluster.qaTestScenarios,
      investigationPriority: ["P1", "P2", "P3"].includes(enriched.investigationPriority)
        ? enriched.investigationPriority
        : cluster.investigationPriority,
      investigationPriorityReasoning:
        enriched.investigationPriorityReasoning || cluster.investigationPriorityReasoning,
      enrichmentSource: "gemini"
    };
  });

  const geminiEnrichedCount = mergedClusters.filter((c) => c.enrichmentSource === "gemini").length;

  return {
    ...fresh,
    clusters: mergedClusters,
    lastAnalyzedAt: snapshot && snapshot.scopeGame === (game || "all") ? snapshot.analyzedAt : null,
    enrichmentStatus:
      geminiEnrichedCount === mergedClusters.length && mergedClusters.length > 0
        ? "gemini"
        : geminiEnrichedCount > 0
          ? "partial"
          : "deterministic"
  };
}

export async function runIntelligenceAnalysis(reports, { game = "all" } = {}) {
  const fresh = buildClusters(reports, { game });
  const enrichments = await enrichClustersWithGemini(fresh.clusters);

  const snapshot = {
    scopeGame: game || "all",
    analyzedAt: new Date().toISOString(),
    clusterCount: fresh.clusters.length,
    enrichments
  };

  await saveIntelligenceSnapshot(snapshot);
  return getIntelligence(reports, { game });
}
