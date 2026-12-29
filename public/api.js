async function requestJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code || "REQUEST_FAILED";
    err.warnings = data.warnings;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => requestJson("/api/health"),
  getOverview: () => requestJson("/api/overview"),
  getReports: () => requestJson("/api/reports"),
  getReport: (id) => requestJson(`/api/reports/${encodeURIComponent(id)}`),
  analyzeNewReport: (formData) =>
    requestJson("/api/reports/analyze", { method: "POST", body: formData }),
  analyzeExistingReport: (id) =>
    requestJson(`/api/reports/${encodeURIComponent(id)}/analyze`, { method: "POST" }),
  updateReportStatus: (id, status) =>
    requestJson(`/api/reports/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    }),
  deleteReport: (id) =>
    requestJson(`/api/reports/${encodeURIComponent(id)}`, { method: "DELETE" }),
  importCsvFile: (file, dryRun = false) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("dryRun", String(dryRun));
    return requestJson(`/api/reports/import-csv?dryRun=${dryRun}`, { method: "POST", body: fd });
  },
  importCsvText: (csvText, dryRun = false) =>
    requestJson(`/api/reports/import-csv?dryRun=${dryRun}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ csvText, dryRun })
    }),
  getIntelligence: (game = "all") =>
    requestJson(`/api/intelligence?game=${encodeURIComponent(game)}`),
  runIntelligenceAnalysis: (game = "all") =>
    requestJson("/api/intelligence/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game })
    }),
  compareReleases: (game = "all", buildA = "", buildB = "") => {
    const params = new URLSearchParams({ game });
    if (buildA) params.set("buildA", buildA);
    if (buildB) params.set("buildB", buildB);
    return requestJson(`/api/releases/compare?${params.toString()}`);
  },
  resetDemoData: () => requestJson("/api/demo/reset", { method: "POST" }),
  getJiraPreview: (id) => requestJson(`/api/integrations/jira-preview/${encodeURIComponent(id)}`)
};
