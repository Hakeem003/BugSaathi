export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDate(iso, includeTime = true) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Unknown date";
  const opts = includeTime
    ? { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
    : { year: "numeric", month: "short", day: "numeric" };
  return date.toLocaleString(undefined, opts);
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Normalizes both new (Critical/Major/Minor/Unknown) and legacy (High/Medium/Low) severities for CSS classes
export function severityCssClass(severity) {
  const s = String(severity || "Unknown").toLowerCase();
  if (s === "critical") return "critical";
  if (s === "major" || s === "high") return "major";
  if (s === "minor" || s === "medium" || s === "low") return "minor";
  return "unknown";
}

export function severityBadgeHtml(severity) {
  const cls = severityCssClass(severity);
  return `<span class="sev-badge ${cls}"><i class="dot dot-${cls}"></i>${escapeHtml(severity || "Unknown")}</span>`;
}

export function sourceOriginBadgeHtml(report) {
  return report.isSample
    ? `<span class="badge badge-sample">DEMO</span>`
    : `<span class="badge badge-live">${report.aiAnalyzed === false ? "CSV RAW" : "LIVE"}</span>`;
}

export function languageBadgeHtml(lang) {
  const l = String(lang || "Unknown");
  const isNonEn = ["Hinglish", "Hindi", "Mixed"].includes(l);
  if (isNonEn) return `<span class="badge badge-lang">${escapeHtml(l.toUpperCase())} → EN</span>`;
  return `<span class="badge badge-lang-muted">${escapeHtml(l.toUpperCase())}</span>`;
}

export function statusBadgeHtml(status) {
  const s = String(status || "Open");
  const cls = s.toLowerCase().replace(/[^a-z]+/g, "-");
  return `<span class="status-pill status-${escapeHtml(cls)}">${escapeHtml(s)}</span>`;
}

export function showToast(message, type = "info") {
  const region = document.getElementById("toastRegion");
  if (!region) return;
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  region.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}
