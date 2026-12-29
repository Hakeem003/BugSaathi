import { api } from "./api.js";
import {
  ACHIEVEMENTS,
  THEMES,
  animateNumber,
  applyTheme,
  awardXp,
  countCheckedInScope,
  getOperatorSnapshot,
  getSavedTheme,
  initBackdropCanvas,
  initKonamiEasterEgg,
  isFxEnabled,
  isScenarioChecked,
  onOperatorUpdate,
  setFxEnabled,
  spawnBurst,
  spawnFloatingCallout,
  syncStoredResolvedCount,
  toggleScenarioCheck,
  unlockAchievement
} from "./gameFx.js";
import { sound } from "./soundEngine.js";
import {
  escapeHtml,
  formatBytes,
  formatDate,
  languageBadgeHtml,
  severityBadgeHtml,
  severityCssClass,
  showToast,
  sourceOriginBadgeHtml,
  statusBadgeHtml
} from "./utils.js";

const state = {
  health: { geminiConfigured: false, model: "gemini-3.5-flash-lite" },
  reports: [],
  summary: null,
  overview: null,
  intelligence: null,
  intelGame: "all",
  releaseGame: "",
  releaseBuildA: "",
  releaseBuildB: "",
  releaseData: null,
  selectedReport: null,
  selectedFile: null,
  previewObjectUrl: null,
  currentView: null,
  currentTheme: getSavedTheme(),
  scenarioCombo: 0,
  sfxPadCombo: 0
};

const SECTOR_META = {
  overview: "SECTOR 01 // OVERVIEW BRIDGE",
  inbox: "SECTOR 02 // FEEDBACK INBOX",
  intelligence: "SECTOR 03 // ISSUE INTELLIGENCE",
  releases: "SECTOR 04 // RELEASE SHOWDOWN",
  investigations: "SECTOR 05 // QA BRIEFINGS",
  integrations: "SECTOR 06 // STUDIO UPLINKS",
  settings: "SECTOR 07 // AUDIO & SETTINGS",
  submit: "TERMINAL // SUBMIT FEEDBACK",
  detail: "DOSSIER // REPORT DETAIL"
};

const EXAMPLE_PROMPTS = {
  hinglish: {
    gameName: "Project Nova",
    platform: "Mobile (Android)",
    buildVersion: "2.4",
    source: "Discord",
    feedback:
      "Bhai update 2.4 ke baad match jeet ke jab reward claim karta hoon, game freeze ho jaata hai aur coins bhi wallet mein add nahi hote."
  },
  english: {
    gameName: "Project Nova",
    platform: "PC (Windows)",
    buildVersion: "2.4",
    source: "Steam Review",
    feedback:
      "In the loadout screen, switching from Ultra to Low graphics and opening the camo menu causes text to overlap the Confirm button so I cannot click it."
  },
  vague: {
    gameName: "",
    platform: "",
    buildVersion: "",
    source: "In-Game Feedback",
    feedback: "Yaar game bahut atak raha hai aajkal, rewards bhi sahi se nahi aa rahe."
  }
};

const $ = (id) => document.getElementById(id);

const NAV_VIEWS = [
  "overview",
  "inbox",
  "intelligence",
  "releases",
  "investigations",
  "integrations",
  "settings",
  "submit",
  "detail"
];

function closeMobileMenu() {
  $("sidebar").classList.remove("open");
  $("sidebarBackdrop").classList.remove("open");
}

function showView(name, customSectorText = null) {
  const changed = state.currentView !== null && state.currentView !== name;
  state.currentView = name;

  for (const v of NAV_VIEWS) {
    const el = $(`view${v.charAt(0).toUpperCase()}${v.slice(1)}`);
    if (el) el.classList.toggle("active", v === name);
  }
  const activeNav = name === "detail" || name === "submit" ? "inbox" : name;
  document.querySelectorAll(".nav-item[data-nav]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.nav === activeNav);
  });

  const sectorLabel = $("hudSectorLabel");
  if (sectorLabel) {
    sectorLabel.textContent = customSectorText || SECTOR_META[name] || "COMMAND DECK";
  }

  if (changed) {
    sound.play("navigate");
  }

  closeMobileMenu();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigateTo(hash) {
  if (window.location.hash !== hash) window.location.hash = hash;
  else handleRoute();
}

async function handleRoute() {
  const raw = window.location.hash || "#overview";
  const hash = raw === "#dashboard" ? "#overview" : raw;

  if (hash.startsWith("#report/")) {
    const id = decodeURIComponent(hash.slice("#report/".length));
    resetDeleteConfirm();
    let report = state.reports.find((r) => r.id === id);
    if (!report) {
      try {
        const res = await api.getReport(id);
        report = res.report;
      } catch {
        sound.play("error");
        showToast(`Report "${id}" was not found.`, "error");
        return navigateTo("#inbox");
      }
    }
    state.selectedReport = report;
    renderDetail(report);
    showView("detail", `DOSSIER // ${report.id}`);
    unlockAchievement("first_scan");
    if (["Hinglish", "Hindi", "Mixed"].includes(report.detectedLanguage)) {
      unlockAchievement("polyglot");
    }
    return;
  }

  if (hash === "#inbox") {
    showView("inbox");
    renderInbox();
    return;
  }
  if (hash === "#intelligence") {
    showView("intelligence");
    await loadIntelligence();
    return;
  }
  if (hash === "#releases") {
    showView("releases");
    await loadReleaseComparison();
    return;
  }
  if (hash === "#investigations") {
    showView("investigations");
    await loadIntelligence();
    renderInvestigations();
    return;
  }
  if (hash === "#integrations") {
    showView("integrations");
    renderIntegrations();
    return;
  }
  if (hash === "#settings") {
    showView("settings");
    renderSettings();
    return;
  }
  if (hash === "#submit") {
    showView("submit");
    return;
  }

  showView("overview");
  await loadOverview();
}

// ---------- HUD Sync Helpers ----------
function syncThemeUi() {
  document.querySelectorAll("[data-theme-pick]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.themePick === state.currentTheme);
  });
}

function syncAudioUi() {
  const prefs = sound.getPrefs();
  const audioState = sound.getAudioState();
  const hudBtn = $("hudSoundToggle");
  if (hudBtn) {
    hudBtn.classList.toggle("muted", !prefs.enabled);
    $("hudSoundLabel").textContent = !prefs.enabled
      ? "MUTED"
      : audioState === "running"
        ? "SFX ON"
        : "SFX READY";
  }
  const packBtn = $("hudPackToggle");
  if (packBtn) {
    packBtn.textContent = prefs.pack === "arcade" ? "8-BIT" : "SCI-FI";
  }

  const sState = $("settingsAudioState");
  if (sState) {
    sState.textContent =
      audioState === "running"
        ? "Running ✓"
        : audioState === "suspended"
          ? "Paused (click to unlock)"
          : audioState === "unsupported"
            ? "Unsupported"
            : "Standby (click any pad)";
  }

  const sSound = $("settingsSoundToggle");
  if (sSound) {
    sSound.textContent = prefs.enabled ? "Enabled" : "Muted";
    sSound.classList.toggle("btn-primary", prefs.enabled);
    sSound.classList.toggle("btn-secondary", !prefs.enabled);
  }

  document.querySelectorAll("[data-sound-pack]").forEach((btn) => {
    const isAct = btn.dataset.soundPack === prefs.pack;
    btn.classList.toggle("btn-primary", isAct);
    btn.classList.toggle("btn-secondary", !isAct);
  });

  const slider = $("settingsVolumeSlider");
  const volLabel = $("settingsVolLabel");
  if (slider && volLabel) {
    const pct = Math.round(prefs.volume * 100);
    slider.value = String(pct);
    volLabel.textContent = `${pct}%`;
  }

  const ambBtn = $("settingsAmbientToggle");
  if (ambBtn) {
    ambBtn.textContent = prefs.ambient ? "On (Subtle)" : "Off";
    ambBtn.classList.toggle("btn-primary", prefs.ambient);
    ambBtn.classList.toggle("btn-secondary", !prefs.ambient);
  }

  const fxBtn = $("settingsFxToggle");
  if (fxBtn) {
    const fxOn = isFxEnabled();
    fxBtn.textContent = fxOn ? "Enabled" : "Reduced";
    fxBtn.classList.toggle("btn-primary", fxOn);
    fxBtn.classList.toggle("btn-secondary", !fxOn);
  }
}

function syncOperatorUi(snap = getOperatorSnapshot()) {
  if ($("hudOpLevel")) $("hudOpLevel").textContent = `LVL ${snap.level}`;
  if ($("hudOpTitle")) $("hudOpTitle").textContent = snap.title.toUpperCase();
  if ($("hudOpXpFill")) $("hudOpXpFill").style.width = `${Math.max(8, snap.progressPct)}%`;
  if ($("hudTrophyCount")) $("hudTrophyCount").textContent = `🏆 ${snap.unlockedCount}/${snap.totalAchievements}`;
}

function renderTrophyModal() {
  const snap = getOperatorSnapshot();
  const body = $("trophyModalBody");
  if (!body) return;
  body.innerHTML = `
    <div class="trophy-summary">
      <div>
        <div class="eyebrow">ACTIVE OPERATOR RANK</div>
        <h3 style="margin:0;font-family:var(--font-display);font-size:1.3rem">LVL ${snap.level} · ${escapeHtml(snap.title)}</h3>
        <p class="panel-sub">${snap.nextXp ? `${snap.totalXp} / ${snap.nextXp} XP to next rank` : `${snap.totalXp} XP · MAX STUDIO RANK REACHED`}</p>
      </div>
      <div style="text-align:right">
        <div class="mono text-cyan" style="font-size:1.35rem;font-weight:700">${snap.unlockedCount} / ${snap.totalAchievements}</div>
        <div class="panel-sub">Badges Unlocked</div>
      </div>
    </div>
    <div class="trophy-grid">
      ${ACHIEVEMENTS.map((a) => {
        const isOpen = snap.unlocked.includes(a.id);
        return `
          <div class="trophy-card ${isOpen ? "unlocked" : ""}">
            <span class="trophy-icon">${isOpen ? a.icon : "🔒"}</span>
            <div>
              <div class="trophy-name">${escapeHtml(a.title)}</div>
              <div class="trophy-desc">${escapeHtml(a.desc)}</div>
              <div class="trophy-xp">${isOpen ? `UNLOCKED · +${a.xp} XP` : `LOCKED · +${a.xp} XP`}</div>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

// Pulse mini equalizer whenever any UI sound plays
let eqTimer = null;
sound.onActivity((name) => {
  if (name === "stateChange") {
    syncAudioUi();
    return;
  }
  const hudBtn = $("hudSoundToggle");
  if (!hudBtn || name === "hover") return;
  hudBtn.classList.remove("sfx-pulse");
  void hudBtn.offsetWidth;
  hudBtn.classList.add("sfx-pulse");
  clearTimeout(eqTimer);
  eqTimer = setTimeout(() => hudBtn.classList.remove("sfx-pulse"), 360);
});

// ---------- Loaders ----------
async function loadHealth() {
  try {
    state.health = await api.getHealth();
    const ok = Boolean(state.health.geminiConfigured);
    $("engineStatusDot").className = `status-dot ${ok ? "online" : "warn"}`;
    $("engineStatusTitle").textContent = ok ? "Gemini Core Online" : "API Key Needed";
    $("engineStatusSub").textContent = `${state.health.model} · .env`;
    $("apiSetupBanner").classList.toggle("hidden", ok);
  } catch {
    $("engineStatusDot").className = "status-dot warn";
    $("engineStatusTitle").textContent = "Server Offline";
  }
}

async function loadReports() {
  try {
    const data = await api.getReports();
    state.reports = data.reports || [];
    state.summary = data.summary || null;
    $("navInboxCount").textContent = state.reports.length;
    const resolvedCount = state.reports.filter((r) => r.status === "Resolved").length;
    syncStoredResolvedCount(resolvedCount);
    populateInboxFilterOptions();
    renderInbox();
    renderOverviewRadar();
  } catch (err) {
    sound.play("error");
    showToast(err.message || "Failed to load reports.", "error");
  }
}

async function loadOverview() {
  try {
    const data = await api.getOverview();
    state.overview = data;
    renderOverview(data);
  } catch (err) {
    sound.play("error");
    showToast(err.message || "Failed to load overview.", "error");
  }
}

async function loadIntelligence() {
  try {
    const data = await api.getIntelligence(state.intelGame);
    state.intelligence = data;
    populateGameDropdown($("intelGameSelect"), data.availableGames || [], state.intelGame, true);
    $("navClusterCount").textContent = (data.clusters || []).length;
    renderIntelligence(data);
    renderInvestigations();
  } catch (err) {
    sound.play("error");
    showToast(err.message || "Failed to load issue intelligence.", "error");
  }
}

async function loadReleaseComparison() {
  try {
    if (!state.releaseGame) {
      const hasNova = state.reports.some((r) => r.gameName === "Project Nova");
      state.releaseGame = hasNova ? "Project Nova" : "all";
    }
    const data = await api.compareReleases(
      state.releaseGame,
      state.releaseBuildA,
      state.releaseBuildB
    );
    state.releaseData = data;
    state.releaseBuildA = data.buildA || "";
    state.releaseBuildB = data.buildB || "";
    renderReleases(data);
    if (data.buildA && data.buildB && data.buildA !== data.buildB) {
      unlockAchievement("release_detective");
    }
  } catch (err) {
    sound.play("error");
    showToast(err.message || "Failed to compare releases.", "error");
  }
}

async function refreshAllData() {
  await Promise.all([loadReports(), loadOverview()]);
}

// ---------- Helpers ----------
function populateGameDropdown(selectEl, games, selected, includeAll = true) {
  if (!selectEl) return;
  const opts = [];
  if (includeAll) opts.push(`<option value="all"${selected === "all" ? " selected" : ""}>All Games</option>`);
  for (const g of games) {
    opts.push(`<option value="${escapeHtml(g)}"${selected === g ? " selected" : ""}>${escapeHtml(g)}</option>`);
  }
  selectEl.innerHTML = opts.join("");
}

function renderHbarChart(container, items, colorClass = "") {
  if (!items || items.length === 0) {
    container.innerHTML = `<p class="muted-text">No data available yet.</p>`;
    return;
  }
  const max = Math.max(1, ...items.map((i) => i.count));
  container.innerHTML = items
    .slice(0, 7)
    .map(
      (item) => `
      <div class="hbar-row">
        <span class="hbar-label" title="${escapeHtml(item.label)}">${escapeHtml(item.label)}</span>
        <div class="hbar-track">
          <div class="hbar-fill ${colorClass}" style="width: ${Math.max(4, Math.round((item.count / max) * 100))}%"></div>
        </div>
        <span class="hbar-val mono">${item.count}</span>
      </div>
    `
    )
    .join("");
}

function renderScenarioChecklistHtml(scopeId, scenarios = []) {
  if (!scenarios || scenarios.length === 0) {
    return `<p class="muted-text">No test scenarios listed yet.</p>`;
  }
  const checkedCount = countCheckedInScope(scopeId, scenarios.length);
  const pct = Math.round((checkedCount / scenarios.length) * 100);
  return `
    <div class="scenario-checklist-wrap" data-scope-id="${escapeHtml(scopeId)}" data-total="${scenarios.length}">
      <div class="scenario-progress-row">
        <span>QA VERIFICATION PROGRESS</span>
        <span class="scenario-progress-label">${checkedCount} / ${scenarios.length} VERIFIED (${pct}%)</span>
      </div>
      <div class="scenario-progress-track">
        <div class="scenario-progress-fill" style="width:${pct}%"></div>
      </div>
      <ul class="scenario-check-list">
        ${scenarios
          .map((t, i) => {
            const key = `${scopeId}::${i}`;
            const checked = isScenarioChecked(key);
            return `
              <li>
                <button type="button" class="scenario-check-item ${checked ? "checked" : ""}" data-scenario-key="${escapeHtml(key)}">
                  <span class="scenario-check-box" aria-hidden="true">${checked ? "✓" : ""}</span>
                  <span class="scenario-text">${escapeHtml(t)}</span>
                </button>
              </li>
            `;
          })
          .join("")}
      </ul>
    </div>
  `;
}

// Deterministic hash for stable radar blip placement based on real stored reports
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function renderOverviewRadar() {
  const blipsEl = $("radarBlips");
  const readoutEl = $("radarReadout");
  if (!blipsEl || !readoutEl) return;

  let crit = 0;
  let maj = 0;
  let other = 0;

  for (const r of state.reports) {
    const cls = severityCssClass(r.severity);
    if (cls === "critical") crit++;
    else if (cls === "major") maj++;
    else other++;
  }

  // Plot up to 16 real stored report blips (prioritizing Critical, then Major, then Minor/Unknown)
  const sorted = [...state.reports].sort((a, b) => {
    const rank = { critical: 0, major: 1, minor: 2, unknown: 3 };
    return (rank[severityCssClass(a.severity)] ?? 3) - (rank[severityCssClass(b.severity)] ?? 3);
  });

  blipsEl.innerHTML = sorted
    .slice(0, 16)
    .map((r, idx) => {
      const cls = severityCssClass(r.severity);
      const h = hashString(r.id || String(idx));
      const angle = ((h % 360) * Math.PI) / 180;
      const dist = cls === "critical" ? 14 + (h % 18) : cls === "major" ? 26 + (h % 16) : 34 + (h % 12);
      const x = 50 + Math.cos(angle) * dist;
      const y = 50 + Math.sin(angle) * dist;
      const delay = ((idx * 0.23) % 2).toFixed(2);
      return `<span class="radar-blip ${cls}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;animation-delay:${delay}s" title="${escapeHtml(r.id)}: ${escapeHtml(r.severity)}"></span>`;
    })
    .join("");

  readoutEl.innerHTML = `<strong>${crit}</strong> Crit · <strong>${maj}</strong> Major · <strong>${other}</strong> Other`;
}

// ---------- 1. Render Overview ----------
function renderOverview(data) {
  const m = data.metrics;
  const s = data.summary || {};

  animateNumber($("ovTotal"), m.totalReports);
  $("ovTotalMeta").textContent = `${m.liveReports} live/imported · ${m.sampleReports} demo`;
  animateNumber($("ovClusters"), m.clusterCount);
  $("ovClustersMeta").textContent =
    data.intelligenceEnrichment === "gemini"
      ? "Enriched with Gemini synthesis"
      : "Deterministic grouping ready";
  animateNumber($("ovAlerts"), m.emergingAlertCount);
  $("ovAlertsMeta").textContent =
    data.releaseHighlight?.buildA && data.releaseHighlight?.buildB
      ? `${data.releaseHighlight.game === "all" ? "All games" : data.releaseHighlight.game}: ${data.releaseHighlight.buildA} → ${data.releaseHighlight.buildB}`
      : "Requires 2+ builds";
  animateNumber($("ovMultilingual"), s.hinglishCount || 0);

  $("navClusterCount").textContent = m.clusterCount;
  const alertBadge = $("navAlertCount");
  alertBadge.textContent = m.emergingAlertCount;
  alertBadge.classList.toggle("hidden", m.emergingAlertCount === 0);

  $("overviewDataBreakdown").textContent =
    `Currently showing ${m.totalReports} real stored record(s): ${m.liveReports} user-submitted/CSV report(s) and ${m.sampleReports} clearly labelled synthetic demo report(s).`;

  renderOverviewRadar();

  // Emerging alerts
  const alerts = data.emergingAlerts || [];
  if (alerts.length === 0) {
    $("ovAlertsList").innerHTML = `<p class="muted-text">No emerging issue alerts exceed the minimum volume threshold for the latest release comparison.</p>`;
  } else {
    $("ovAlertsList").innerHTML = alerts
      .map(
        (a) => `
        <article class="alert-card">
          <div class="alert-card-top">
            <span class="badge badge-emerging">EMERGING SIGNAL</span>
            <span class="mono" style="font-size:0.78rem;color:#fecdd3">${a.countA} → ${a.countB}${
              a.percentChange !== null ? ` (+${a.percentChange}%)` : " (New)"
            }</span>
          </div>
          <h3>${escapeHtml(a.category)}</h3>
          <p>${escapeHtml(a.note)}</p>
          <div class="id-chip-row">
            ${a.supportingReportIds
              .slice(0, 6)
              .map((id) => `<button type="button" class="id-chip" data-report-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`)
              .join("")}
            ${a.supportingReportIds.length > 6 ? `<span class="panel-sub-inline">+${a.supportingReportIds.length - 6} more</span>` : ""}
          </div>
        </article>
      `
      )
      .join("");
  }

  renderHbarChart($("ovCategoryChart"), m.topCategories, "cyan");
  renderHbarChart($("ovPlatformChart"), m.platformDistribution, "");

  $("ovRecentBuilds").innerHTML =
    (m.recentBuilds || []).length === 0
      ? `<p class="muted-text">No build versions recorded yet.</p>`
      : m.recentBuilds
          .map(
            (b) => `
            <div class="compact-row">
              <div class="compact-row-main">
                <div class="compact-row-title">${escapeHtml(b.game)} <span class="mono text-cyan">${escapeHtml(b.build)}</span></div>
                <div class="compact-row-sub">Latest report: ${escapeHtml(formatDate(b.latestAt, false))}${b.sampleCount === b.count ? " · Demo data" : ""}</div>
              </div>
              <span class="mono" style="font-weight:700">${b.count} report${b.count === 1 ? "" : "s"}</span>
            </div>
          `
          )
          .join("");

  $("ovTopClusters").innerHTML =
    (data.topClusters || []).length === 0
      ? `<p class="muted-text">No multi-report clusters detected yet.</p>`
      : data.topClusters
          .map(
            (c) => `
            <div class="compact-row" style="cursor:pointer" data-nav="intelligence">
              <div class="compact-row-main">
                <div class="compact-row-title">${escapeHtml(c.title)}</div>
                <div class="compact-row-sub">${c.platformsAffected.length} platform(s) · Confidence: ${escapeHtml(c.confidence)} (${c.confidenceScore}%)</div>
              </div>
              <span class="priority-pill priority-${escapeHtml(c.investigationPriority.toLowerCase())}">${escapeHtml(c.investigationPriority)}</span>
            </div>
          `
          )
          .join("");
}

// ---------- 2. Feedback Inbox ----------
function populateInboxFilterOptions() {
  const fill = (id, label, values) => {
    const el = $(id);
    if (!el) return;
    const prev = el.value;
    el.innerHTML =
      `<option value="">${label}</option>` +
      values.map((v) => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
    if (values.includes(prev)) el.value = prev;
  };
  const uniq = (fn) => [...new Set(state.reports.map(fn).filter(Boolean))].sort();
  fill("filterGame", "All Games", uniq((r) => r.gameName));
  fill("filterPlatform", "All Platforms", uniq((r) => r.platform));
  fill("filterBuild", "All Builds", uniq((r) => r.buildVersion));
  fill("filterCategory", "All Categories", uniq((r) => r.category));
  fill("filterStatus", "All Statuses", uniq((r) => r.status));
}

function getFilteredInboxReports() {
  const q = $("inboxSearch").value.trim().toLowerCase();
  const game = $("filterGame").value;
  const platform = $("filterPlatform").value;
  const build = $("filterBuild").value;
  const category = $("filterCategory").value;
  const status = $("filterStatus").value;
  const origin = $("filterSourceOrigin").value;
  const dateFrom = $("filterDateFrom").value;
  const dateTo = $("filterDateTo").value;

  return state.reports.filter((r) => {
    if (game && r.gameName !== game) return false;
    if (platform && r.platform !== platform) return false;
    if (build && r.buildVersion !== build) return false;
    if (category && r.category !== category) return false;
    if (status && r.status !== status) return false;
    if (origin === "live" && r.isSample) return false;
    if (origin === "sample" && !r.isSample) return false;
    if (dateFrom && r.createdAt.slice(0, 10) < dateFrom) return false;
    if (dateTo && r.createdAt.slice(0, 10) > dateTo) return false;
    if (q) {
      const hay = [
        r.id, r.title, r.originalFeedback, r.gameName, r.platform, r.buildVersion, r.source, r.category
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderInbox() {
  const rows = getFilteredInboxReports();
  $("inboxCountLabel").textContent = `Showing ${rows.length} of ${state.reports.length} report(s)`;

  if (rows.length === 0) {
    $("inboxTableBody").innerHTML = "";
    $("inboxEmptyState").classList.remove("hidden");
    return;
  }

  $("inboxEmptyState").classList.add("hidden");
  $("inboxTableBody").innerHTML = rows
    .map(
      (r) => `
      <tr class="clickable" data-report-id="${escapeHtml(r.id)}">
        <td class="report-id">${escapeHtml(r.id)}</td>
        <td style="min-width:280px">
          <div class="cell-title">${escapeHtml(r.title)}</div>
          <div class="cell-sub">
            ${sourceOriginBadgeHtml(r)}
            ${languageBadgeHtml(r.detectedLanguage)}
            <span>${escapeHtml(r.source || "Manual")}</span>
            ${r.screenshotUrl ? `<span class="badge badge-stable">Screenshot</span>` : ""}
          </div>
        </td>
        <td>
          <div>${escapeHtml(r.gameName)}</div>
          <div class="cell-sub mono">${r.buildVersion ? escapeHtml(r.buildVersion) : "Unspecified"}</div>
        </td>
        <td>${escapeHtml(r.platform)}</td>
        <td>${escapeHtml(r.category || "Other / Unclassified")}</td>
        <td>${severityBadgeHtml(r.severity)}</td>
        <td>${statusBadgeHtml(r.status)}</td>
        <td class="mono" style="font-size:0.75rem;color:var(--text-muted);white-space:nowrap">${escapeHtml(formatDate(r.createdAt, false))}</td>
      </tr>
    `
    )
    .join("");
}

// ---------- 3. Issue Intelligence ----------
function renderIntelligence(data) {
  const clusters = data.clusters || [];
  const statusText =
    data.enrichmentStatus === "gemini"
      ? `Gemini semantic synthesis active (last run: ${formatDate(data.lastAnalyzedAt)})`
      : data.enrichmentStatus === "partial"
        ? `Partial Gemini synthesis (some clusters updated since last run)`
        : `Deterministic concept clustering active — click "Run Gemini Synthesis" for deeper AI symptom/hypothesis analysis`;

  $("intelMetaStrip").innerHTML = `
    <span class="badge ${data.enrichmentStatus === "gemini" ? "badge-live" : "badge-lang-muted"}">${data.enrichmentStatus === "gemini" ? "GEMINI ENRICHED" : "DETERMINISTIC"}</span>
    <span>Evaluated <strong>${data.totalReportsEvaluated}</strong> report(s) · <strong>${data.clusteredCount}</strong> grouped into <strong>${clusters.length}</strong> cluster(s) · <strong>${(data.unclusteredReports || []).length}</strong> left unclustered</span>
    <span style="margin-left:auto;font-size:0.76rem;color:var(--text-muted)">${escapeHtml(statusText)}</span>
  `;

  if (clusters.length === 0) {
    $("clustersContainer").innerHTML = `<div class="panel empty-state"><h3>No multi-report clusters found</h3><p>Submit more feedback or broaden the game filter.</p></div>`;
  } else {
    $("clustersContainer").innerHTML = clusters
      .map(
        (c) => `
        <article class="panel cluster-card">
          <div class="cluster-top">
            <div>
              <div class="cluster-badges">
                <span class="priority-pill priority-${escapeHtml(c.investigationPriority.toLowerCase())}">${escapeHtml(c.investigationPriority)}</span>
                <span class="badge badge-lang">${escapeHtml(c.category)}</span>
                <span class="badge ${c.enrichmentSource === "gemini" ? "badge-live" : "badge-lang-muted"}">${c.enrichmentSource === "gemini" ? "GEMINI SYNTHESIS" : "BASELINE GROUP"}</span>
                ${c.sampleCount > 0 ? `<span class="badge badge-sample">${c.sampleCount} DEMO</span>` : ""}
                ${c.liveCount > 0 ? `<span class="badge badge-live">${c.liveCount} LIVE</span>` : ""}
              </div>
              <h3>${escapeHtml(c.title)}</h3>
              <p class="muted-text">${escapeHtml(c.summary)}</p>
            </div>
            <div style="text-align:right">
              <div class="mono" style="font-size:1.6rem;font-weight:700;color:var(--cyan);line-height:1">${c.reportCount}</div>
              <div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px">reports · ${escapeHtml(c.confidence)} (${c.confidenceScore}%)</div>
              <div class="conf-meter"><div class="conf-meter-fill" style="width:${Math.max(8, Math.min(100, Number(c.confidenceScore) || 0))}%"></div></div>
            </div>
          </div>

          <div class="cluster-stats-strip">
            <span><strong>Builds:</strong> ${escapeHtml(Object.entries(c.buildBreakdown).map(([k, v]) => `${k} (${v})`).join(", "))}</span>
            <span><strong>Platforms:</strong> ${escapeHtml(c.platformsAffected.join(", "))}</span>
            <span><strong>Languages:</strong> ${escapeHtml(c.languagesDetected.join(", "))}</span>
            <span><strong>Basis:</strong> ${escapeHtml(c.confidenceBasis)}</span>
          </div>

          <div class="cluster-cols">
            <div>
              <h4 class="mini-heading">Common Symptoms</h4>
              <ul class="bullet-list">${c.commonSymptoms.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
            </div>
            <div>
              <h4 class="mini-heading">Differences Across Complaints</h4>
              <ul class="bullet-list">${c.differences.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>
            </div>
          </div>

          <div class="hypothesis-box">
            <h4 class="mini-heading amber">Possible Shared Causes (Unconfirmed Hypotheses)</h4>
            <ul>${c.hypotheses.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
          </div>

          <p class="uncertainty-note"><strong>Uncertainty:</strong> ${escapeHtml(c.uncertainty)}</p>

          <div style="margin-top:12px">
            <h4 class="mini-heading">Representative Player Complaints</h4>
            <div class="quotes-grid">
              ${c.representativeFeedback
                .map(
                  (q) => `
                  <div class="rep-quote">
                    <div>"${escapeHtml(q.feedback)}"</div>
                    <div class="rep-quote-meta">
                      <button type="button" class="id-chip" data-report-id="${escapeHtml(q.id)}">${escapeHtml(q.id)}</button>
                      <span>${escapeHtml(q.detectedLanguage)} · ${escapeHtml(q.buildVersion || "no build")}</span>
                    </div>
                  </div>
                `
                )
                .join("")}
            </div>
          </div>

          <div style="margin-top:12px">
            <h4 class="mini-heading">All Supporting Report IDs (${c.reportIds.length})</h4>
            <div class="id-chip-row">
              ${c.reportIds.map((id) => `<button type="button" class="id-chip" data-report-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`).join("")}
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  const unclustered = data.unclusteredReports || [];
  $("unclusteredPanel").classList.toggle("hidden", unclustered.length === 0);
  $("unclusteredList").innerHTML = unclustered
    .map(
      (u) => `
      <div class="compact-row">
        <div>
          <button type="button" class="id-chip" data-report-id="${escapeHtml(u.id)}">${escapeHtml(u.id)}</button>
          <span style="margin-left:8px;color:var(--text-secondary);font-size:0.83rem">${escapeHtml(u.reason)}</span>
        </div>
      </div>
    `
    )
    .join("");
}

// ---------- 4. Release Intelligence ----------
function renderReleases(data) {
  populateGameDropdown($("relGameSelect"), data.availableGames || [], data.game || "all", true);
  const fillBuild = (el, val) => {
    el.innerHTML = (data.availableBuilds || [])
      .map((b) => `<option value="${escapeHtml(b)}"${b === val ? " selected" : ""}>Build ${escapeHtml(b)}</option>`)
      .join("");
  };
  fillBuild($("relBuildASelect"), data.buildA);
  fillBuild($("relBuildBSelect"), data.buildB);

  const container = $("releaseContent");
  if (!data.buildA || !data.buildB || data.buildA === data.buildB) {
    container.innerHTML = `
      <div class="panel section-block empty-state">
        <h3>Insufficient build history</h3>
        <p>${escapeHtml(data.reason || "Select two different builds to compare.")}</p>
      </div>`;
    return;
  }

  const maxCat = Math.max(1, ...data.categories.flatMap((c) => [c.countA, c.countB]));
  const statusBadge = (st) => {
    if (st === "Emerging") return `<span class="badge badge-emerging">EMERGING</span>`;
    if (st === "Decreasing") return `<span class="badge badge-stable">DECREASING</span>`;
    if (st === "Insufficient data") return `<span class="badge badge-insufficient">INSUFFICIENT DATA</span>`;
    return `<span class="badge badge-lang-muted">${escapeHtml(st.toUpperCase())}</span>`;
  };

  container.innerHTML = `
    <div class="vs-showdown-banner">
      <div class="vs-fighter">
        <span class="vs-fighter-tag">BASELINE RELEASE · ${escapeHtml(data.game === "all" ? "ALL GAMES" : data.game)}</span>
        <span class="vs-fighter-name">BUILD ${escapeHtml(data.buildA)}</span>
        <span class="panel-sub-inline">${data.totalA} stored report(s)</span>
      </div>
      <div class="vs-emblem" aria-hidden="true">VS</div>
      <div class="vs-fighter right">
        <span class="vs-fighter-tag">TARGET RELEASE · ${escapeHtml(data.game === "all" ? "ALL GAMES" : data.game)}</span>
        <span class="vs-fighter-name">BUILD ${escapeHtml(data.buildB)}</span>
        <span class="panel-sub-inline">${data.totalB} stored report(s)</span>
      </div>
    </div>

    <div class="data-disclaimer-bar">
      <span class="badge badge-sample">CORRELATION ≠ CAUSATION</span>
      <span>${escapeHtml(data.disclaimer)}</span>
    </div>

    ${
      data.insufficientData
        ? `<div class="setup-banner"><strong>Low sample notice:</strong> ${escapeHtml(data.reason)}</div>`
        : ""
    }

    <div class="kpi-grid">
      <article class="kpi-card">
        <div class="kpi-label"><span>Build ${escapeHtml(data.buildA)} Reports</span></div>
        <div class="kpi-value mono">${data.totalA}</div>
        <p class="kpi-meta">${data.sampleA} demo · ${data.totalA - data.sampleA} live</p>
      </article>
      <article class="kpi-card">
        <div class="kpi-label"><span>Build ${escapeHtml(data.buildB)} Reports</span></div>
        <div class="kpi-value mono text-cyan">${data.totalB}</div>
        <p class="kpi-meta">${data.sampleB} demo · ${data.totalB - data.sampleB} live</p>
      </article>
      <article class="kpi-card">
        <div class="kpi-label"><span>Net Report Change</span></div>
        <div class="kpi-value mono">${data.totalB - data.totalA >= 0 ? "+" : ""}${data.totalB - data.totalA}</div>
        <p class="kpi-meta">${data.totalA > 0 ? `${Math.round(((data.totalB - data.totalA) / data.totalA) * 100)}% vs ${escapeHtml(data.buildA)}` : "No baseline"}</p>
      </article>
      <article class="kpi-card kpi-alert">
        <div class="kpi-label"><span>Emerging Issue Alerts</span></div>
        <div class="kpi-value mono text-rose">${(data.emergingAlerts || []).length}</div>
        <p class="kpi-meta">Requires ≥4 reports in ${escapeHtml(data.buildB)}</p>
      </article>
    </div>

    <section class="panel section-block">
      <div class="panel-header-row">
        <h2>Category Comparison: Build ${escapeHtml(data.buildA)} vs Build ${escapeHtml(data.buildB)}</h2>
        <span class="panel-sub-inline">Slate = ${escapeHtml(data.buildA)} · Accent/Rose = ${escapeHtml(data.buildB)}</span>
      </div>
      <div>
        ${data.categories
          .map(
            (c) => `
            <div class="dual-bar-row">
              <div>
                <div style="font-weight:600;margin-bottom:4px">${escapeHtml(c.category)}</div>
                ${statusBadge(c.status)}
              </div>
              <div class="dual-bars">
                <div class="dbar-line">
                  <span class="mono">${escapeHtml(data.buildA)}</span>
                  <div class="hbar-track"><div class="dbar-fill-a" style="width:${c.countA ? Math.max(4, Math.round((c.countA / maxCat) * 100)) : 0}%"></div></div>
                  <span class="mono" style="text-align:right">${c.countA}</span>
                </div>
                <div class="dbar-line">
                  <span class="mono">${escapeHtml(data.buildB)}</span>
                  <div class="hbar-track"><div class="dbar-fill-b ${c.status === "Emerging" ? "emerging" : ""}" style="width:${c.countB ? Math.max(4, Math.round((c.countB / maxCat) * 100)) : 0}%"></div></div>
                  <span class="mono" style="text-align:right;color:var(--text-primary)">${c.countB}</span>
                </div>
              </div>
              <div style="text-align:right">
                <div class="mono" style="font-weight:700;color:${c.status === "Emerging" ? "var(--rose)" : "var(--text-primary)"}">
                  ${c.delta >= 0 ? "+" : ""}${c.delta}
                  ${c.percentChange !== null ? ` (${c.percentChange >= 0 ? "+" : ""}${c.percentChange}%)` : " (New)"}
                </div>
                <div class="id-chip-row" style="justify-content:flex-end;margin-top:5px">
                  ${c.reportIdsB.slice(0, 3).map((id) => `<button type="button" class="id-chip" data-report-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`).join("")}
                  ${c.reportIdsB.length > 3 ? `<span class="panel-sub-inline">+${c.reportIdsB.length - 3}</span>` : ""}
                </div>
              </div>
            </div>
          `
          )
          .join("")}
      </div>
    </section>

    <div class="two-col-grid">
      <section class="panel section-block">
        <h2>Platforms · Build ${escapeHtml(data.buildA)}</h2>
        <div class="hbar-chart" id="relPlatA" style="margin-top:12px"></div>
      </section>
      <section class="panel section-block">
        <h2>Platforms · Build ${escapeHtml(data.buildB)}</h2>
        <div class="hbar-chart" id="relPlatB" style="margin-top:12px"></div>
      </section>
    </div>
  `;

  const toPairs = (obj) =>
    Object.entries(obj || {})
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  renderHbarChart($("relPlatA"), toPairs(data.platformBreakdown.buildA), "");
  renderHbarChart($("relPlatB"), toPairs(data.platformBreakdown.buildB), "cyan");
}

// ---------- 5. QA Investigation Centre ----------
function renderInvestigations() {
  const clusters = state.intelligence?.clusters || [];
  if (clusters.length === 0) {
    $("investigationsList").innerHTML = `<div class="panel empty-state"><h3>No investigation briefs yet</h3><p>Clusters require at least 2 related reports.</p></div>`;
    return;
  }

  $("investigationsList").innerHTML = clusters
    .map(
      (c) => `
      <article class="panel inv-card">
        <div class="cluster-top">
          <div>
            <div class="cluster-badges">
              <span class="priority-pill priority-${escapeHtml(c.investigationPriority.toLowerCase())}">${escapeHtml(c.investigationPriority)} PRIORITY</span>
              <span class="badge badge-lang">${escapeHtml(c.category)}</span>
              <span class="badge ${c.confidence === "High" ? "badge-live" : "badge-lang-muted"}">${escapeHtml(c.confidence)} CONFIDENCE (${c.confidenceScore}%)</span>
            </div>
            <h3>${escapeHtml(c.title)}</h3>
            <p class="muted-text">${escapeHtml(c.summary)}</p>
          </div>
        </div>

        <div class="cluster-stats-strip">
          <span><strong>Supporting Reports:</strong> ${c.reportCount} (${c.liveCount} live / ${c.sampleCount} demo)</span>
          <span><strong>Affected Builds:</strong> ${escapeHtml(c.buildsAffected.length ? c.buildsAffected.join(", ") : "Unspecified")}</span>
          <span><strong>Affected Platforms:</strong> ${escapeHtml(c.platformsAffected.join(", "))}</span>
          <span><strong>Priority Rationale:</strong> ${escapeHtml(c.investigationPriorityReasoning || "")}</span>
        </div>

        <div class="cluster-cols">
          <div>
            <h4 class="mini-heading">Common Symptoms</h4>
            <ul class="bullet-list">${c.commonSymptoms.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>

            <h4 class="mini-heading amber" style="margin-top:14px">Missing Information to Collect</h4>
            <ul class="bullet-list">
              ${(c.missingInformation.length ? c.missingInformation : ["No major gaps flagged."])
                .map((m) => `<li>${escapeHtml(m)}</li>`)
                .join("")}
            </ul>
          </div>

          <div>
            <h4 class="mini-heading">Recommended QA Test Scenarios</h4>
            ${renderScenarioChecklistHtml(`cluster-${c.id || c.title}`, c.qaTestScenarios || [])}
          </div>
        </div>

        <div class="hypothesis-box">
          <h4 class="mini-heading amber">Possible Explanations (Labelled Hypotheses — Not Confirmed Root Causes)</h4>
          <ul>${c.hypotheses.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>
        </div>

        <div style="margin-top:12px">
          <h4 class="mini-heading">Evidence Links (${c.reportIds.length} Supporting Reports)</h4>
          <div class="id-chip-row">
            ${c.reportIds.map((id) => `<button type="button" class="id-chip" data-report-id="${escapeHtml(id)}">${escapeHtml(id)}</button>`).join("")}
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

// ---------- 6. Integrations (Jira preview) ----------
async function renderIntegrations() {
  const select = $("jiraPreviewSelect");
  const prev = select.value;
  select.innerHTML = state.reports
    .slice(0, 30)
    .map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(r.id)} — ${escapeHtml(r.title.slice(0, 48))}</option>`)
    .join("");
  if (prev && state.reports.some((r) => r.id === prev)) select.value = prev;
  if (select.value) await loadJiraPreview(select.value);
}

async function loadJiraPreview(id) {
  try {
    const data = await api.getJiraPreview(id);
    $("jiraPayloadPreview").textContent = JSON.stringify(data.payloadPreview, null, 2);
  } catch (err) {
    $("jiraPayloadPreview").textContent = err.message || "Preview unavailable.";
  }
}

// ---------- 7. Settings ----------
function renderSettings() {
  $("settingsGeminiStatus").textContent = state.health.geminiConfigured
    ? "Connected (LIVE mode)"
    : "API key missing";
  $("settingsGeminiModel").textContent = state.health.model || "—";
  $("settingsLiveCount").textContent = state.reports.filter((r) => !r.isSample).length;
  $("settingsSampleCount").textContent = state.reports.filter((r) => r.isSample).length;
  syncThemeUi();
  syncAudioUi();
}

// ---------- Report Detail ----------
function renderDetail(r) {
  const sevCls = severityCssClass(r.severity);
  $("detailStatusSelect").value = r.status || "Open";
  $("analyzeExistingBtn").classList.toggle("hidden", r.aiAnalyzed !== false);

  const stepsHtml = (r.stepsToReproduce || [])
    .map((item, i) => {
      const text = typeof item === "string" ? item : item.step;
      const suggested = typeof item === "object" && Boolean(item.isSuggested);
      return `
        <li class="step-item ${suggested ? "suggested" : ""}">
          <span class="step-index">${i + 1}</span>
          <div>
            ${suggested ? `<span class="badge badge-suggested" style="margin-right:6px">Suggested</span>` : ""}
            ${escapeHtml(text)}
          </div>
        </li>
      `;
    })
    .join("");

  const missingHtml =
    Array.isArray(r.missingInformation) && r.missingInformation.length > 0
      ? `<div class="missing-box"><strong>Missing Information to Verify</strong><ul>${r.missingInformation.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}</ul></div>`
      : "";

  const shotHtml = r.screenshotUrl
    ? `<div class="panel section-card"><h3>Screenshot Evidence</h3>
        <button type="button" class="screenshot-thumb-btn" data-zoom-src="${escapeHtml(r.screenshotUrl)}">
          <img src="${escapeHtml(r.screenshotUrl)}" alt="Bug screenshot" />
        </button>
        ${r.screenshotObservations ? `<div class="obs-box"><strong>Gemini Visual Findings:</strong> ${escapeHtml(r.screenshotObservations)}</div>` : ""}
      </div>`
    : `<div class="panel section-card"><h3>Screenshot Evidence</h3><p class="muted-text">No screenshot attached.</p></div>`;

  $("detailContent").innerHTML = `
    <div class="panel detail-hero sev-${sevCls}">
      <div class="detail-badges">
        <span class="report-id">${escapeHtml(r.id)}</span>
        ${sourceOriginBadgeHtml(r)}
        ${languageBadgeHtml(r.detectedLanguage)}
        <span class="badge badge-lang-muted">${escapeHtml(r.category || "Other / Unclassified")}</span>
        ${severityBadgeHtml(r.severity)}
        ${statusBadgeHtml(r.status)}
      </div>
      <h2>${escapeHtml(r.title)}</h2>
      <div class="detail-hero-meta">
        <span><strong>Game:</strong> ${escapeHtml(r.gameName)}</span>
        <span><strong>Platform:</strong> ${escapeHtml(r.platform)}</span>
        <span><strong>Build:</strong> <span class="mono">${escapeHtml(r.buildVersion || "Unspecified")}</span></span>
        <span><strong>Source:</strong> ${escapeHtml(r.source || "Manual Submission")}</span>
        <span><strong>Created:</strong> ${escapeHtml(formatDate(r.createdAt))}</span>
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-main">
        <div class="panel section-card"><h3>Description</h3><p>${escapeHtml(r.description)}</p></div>
        <div class="panel section-card"><h3>Steps to Reproduce</h3><ol class="steps-list">${stepsHtml}</ol>${missingHtml}</div>
        <div class="compare-grid">
          <div class="panel section-card compare-card"><h3>Expected Behaviour</h3><p>${escapeHtml(r.expectedBehaviour)}</p></div>
          <div class="panel section-card compare-card actual"><h3>Actual Behaviour</h3><p>${escapeHtml(r.actualBehaviour)}</p></div>
        </div>
        <div class="panel section-card">
          <h3>Recommended Test Scenarios</h3>
          ${renderScenarioChecklistHtml(`report-${r.id}`, r.recommendedTestScenarios || [])}
        </div>
      </div>
      <div class="detail-side">
        <div class="panel section-card">
          <h3>Severity &amp; Reasoning</h3>
          <div style="margin-bottom:8px">${severityBadgeHtml(r.severity)}</div>
          <p class="muted-text">${escapeHtml(r.severityReasoning)}</p>
        </div>
        ${shotHtml}
        <div class="panel section-card">
          <h3>Original Player Feedback</h3>
          <blockquote class="quote-box">${escapeHtml(r.originalFeedback)}</blockquote>
        </div>
      </div>
    </div>
  `;
}

function buildMarkdown(r) {
  const steps = (r.stepsToReproduce || [])
    .map((s, i) => `${i + 1}. ${typeof s === "string" ? s : s.step}${typeof s === "object" && s.isSuggested ? " *(Suggested)*" : ""}`)
    .join("\n");
  return [
    `## [${r.id}] ${r.title}`,
    `**Severity:** ${r.severity} | **Category:** ${r.category} | **Game:** ${r.gameName} | **Platform:** ${r.platform} | **Build:** ${r.buildVersion || "Unspecified"} | **Source:** ${r.source}`,
    r.isSample ? "> *Synthetic demo data*" : "",
    "",
    "### Description", r.description,
    "",
    "### Steps to Reproduce", steps,
    "",
    "### Expected Behaviour", r.expectedBehaviour,
    "",
    "### Actual Behaviour", r.actualBehaviour,
    "",
    "### Severity Reasoning", r.severityReasoning,
    "",
    "### Recommended Test Scenarios", (r.recommendedTestScenarios || []).map((t) => `- [ ] ${t}`).join("\n"),
    "",
    "### Original Feedback", `> ${r.originalFeedback}`
  ].join("\n");
}

// ---------- Upload Helpers ----------
function clearScreenshot() {
  state.selectedFile = null;
  $("screenshotInput").value = "";
  if (state.previewObjectUrl) {
    URL.revokeObjectURL(state.previewObjectUrl);
    state.previewObjectUrl = null;
  }
  $("previewImage").src = "";
  $("dropzoneEmpty").classList.remove("hidden");
  $("dropzonePreview").classList.add("hidden");
}

function handleSelectedFile(file) {
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    sound.play("error");
    $("formError").textContent = "Please upload a PNG, JPEG, or WebP screenshot.";
    $("formError").classList.remove("hidden");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    sound.play("error");
    $("formError").textContent = "Screenshot must be smaller than 5 MB.";
    $("formError").classList.remove("hidden");
    return;
  }
  $("formError").classList.add("hidden");
  if (state.previewObjectUrl) URL.revokeObjectURL(state.previewObjectUrl);
  state.selectedFile = file;
  state.previewObjectUrl = URL.createObjectURL(file);
  $("previewImage").src = state.previewObjectUrl;
  $("previewName").textContent = file.name;
  $("previewSize").textContent = formatBytes(file.size);
  $("dropzoneEmpty").classList.add("hidden");
  $("dropzonePreview").classList.remove("hidden");
  sound.play("click");
}

function resetDeleteConfirm() {
  $("deletePromptBtn").classList.remove("hidden");
  $("deleteConfirm").classList.add("hidden");
}

// ---------- Modals ----------
function openModal(id) {
  $(id)?.classList.remove("hidden");
  sound.play("modalOpen");
}

function closeModal(id, silent = false) {
  const el = $(id);
  if (!el || el.classList.contains("hidden")) return;
  el.classList.add("hidden");
  if (!silent) sound.play("modalClose");
}

function closeCsvModal(silent = false) {
  closeModal("csvModal", silent);
  $("csvError").classList.add("hidden");
  $("csvPreviewBox").classList.add("hidden");
}

async function runCsvAction(dryRun) {
  $("csvError").classList.add("hidden");
  const file = $("csvFileInput").files?.[0];
  const text = $("csvTextInput").value.trim();

  if (!file && !text) {
    sound.play("error");
    $("csvError").textContent = "Upload a .csv file or paste CSV text first.";
    $("csvError").classList.remove("hidden");
    return;
  }

  sound.play(dryRun ? "click" : "scanStart");

  try {
    const res = file
      ? await api.importCsvFile(file, dryRun)
      : await api.importCsvText(text, dryRun);

    if (dryRun) {
      $("csvPreviewBox").classList.remove("hidden");
      $("csvPreviewBox").innerHTML = `
        <strong>Preview:</strong> ${res.validRows} valid row(s) from ${res.totalDataRows} row(s).
        Columns detected: <span class="mono">${escapeHtml((res.detectedColumns || []).join(", "))}</span>
        ${res.warnings?.length ? `<ul style="margin:6px 0;color:var(--amber)">${res.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>` : ""}
        <div style="margin-top:8px">
          ${(res.preview || []).map((p) => `<div style="padding:5px 0;border-top:1px solid var(--border-subtle)"><strong>[${escapeHtml(p.detectedLanguage)} · ${escapeHtml(p.category)}]</strong> ${escapeHtml(p.feedback.slice(0, 100))} <span class="muted-text">(${escapeHtml(p.game || "no game")} / ${escapeHtml(p.build || "no build")} / ${escapeHtml(p.platform || "no platform")})</span></div>`).join("")}
        </div>
      `;
      return;
    }

    sound.play("success");
    spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, "spark");
    showToast(`Imported ${res.importedCount} row(s). Duplicates skipped: ${res.duplicatesSkipped}.`);
    if (res.importedCount > 0) {
      awardXp(25, "CSV IMPORTED");
    }
    $("csvFileInput").value = "";
    $("csvTextInput").value = "";
    closeCsvModal(true);
    await refreshAllData();
  } catch (err) {
    sound.play("error");
    $("csvError").textContent = err.message || "CSV import failed.";
    $("csvError").classList.remove("hidden");
  }
}

// ---------- Wire Events ----------
function wireEvents() {
  // Subtle hover micro-tick across interactive elements (throttled & non-spammy)
  let lastHovered = null;
  const HOVER_SELECTOR =
    ".nav-item, .btn, .id-chip, .theme-chip, .theme-card-btn, .sfx-pad, .example-chip, .operator-pill, .scenario-check-item, .sound-toggle-btn, .pack-btn, .hud-icon-btn, tr.clickable";
  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest?.(HOVER_SELECTOR);
    if (!target || target === lastHovered || target.disabled) return;
    lastHovered = target;
    sound.play("hover");
  });
  document.addEventListener("pointerout", (e) => {
    if (lastHovered && !lastHovered.contains(e.relatedTarget)) {
      lastHovered = null;
    }
  });

  // Main click delegation (plays synchronous game SFX inside the user's click gesture!)
  document.addEventListener("click", (e) => {
    const navEl = e.target.closest("[data-nav]");
    if (navEl) {
      e.preventDefault();
      sound.play("navigate");
      navigateTo(`#${navEl.dataset.nav}`);
      return;
    }

    const repEl = e.target.closest("[data-report-id]");
    if (repEl) {
      sound.play("navigate");
      navigateTo(`#report/${encodeURIComponent(repEl.dataset.reportId)}`);
      return;
    }

    const zoomEl = e.target.closest("[data-zoom-src]");
    if (zoomEl) {
      $("lightboxImg").src = zoomEl.dataset.zoomSrc;
      $("lightbox").classList.remove("hidden");
      sound.play("modalOpen");
      return;
    }

    const themeEl = e.target.closest("[data-theme-pick]");
    if (themeEl) {
      state.currentTheme = applyTheme(themeEl.dataset.themePick);
      syncThemeUi();
      return;
    }

    const packEl = e.target.closest("[data-sound-pack]");
    if (packEl) {
      sound.setPack(packEl.dataset.soundPack);
      if (!sound.isEnabled()) sound.setEnabled(true);
      sound.play("themeSwitch");
      unlockAchievement("style_master");
      syncAudioUi();
      return;
    }

    const padEl = e.target.closest("[data-test-sfx]");
    if (padEl) {
      const sfx = padEl.dataset.testSfx;
      if (!sound.isEnabled()) {
        sound.setEnabled(true);
        showToast("Sound effects enabled.");
      }
      if (sfx === "checkStep") {
        sound.play("checkStep", { combo: state.sfxPadCombo });
        state.sfxPadCombo = (state.sfxPadCombo + 1) % 9;
      } else {
        sound.play(sfx);
      }
      const rect = padEl.getBoundingClientRect();
      spawnBurst(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        sfx === "bugSquashed" ? "squash" : sfx === "achievement" ? "achievement" : "spark"
      );
      return;
    }

    // Interactive QA Test Scenario Checkbox
    const scBtn = e.target.closest("[data-scenario-key]");
    if (scBtn) {
      const key = scBtn.dataset.scenarioKey;
      const { checked, totalChecked } = toggleScenarioCheck(key);
      scBtn.classList.toggle("checked", checked);
      const box = scBtn.querySelector(".scenario-check-box");
      if (box) box.textContent = checked ? "✓" : "";

      // Update parent progress bar
      const wrap = scBtn.closest(".scenario-checklist-wrap");
      if (wrap) {
        const scopeId = wrap.dataset.scopeId;
        const total = Number(wrap.dataset.total) || 1;
        const done = countCheckedInScope(scopeId, total);
        const pct = Math.round((done / total) * 100);
        const lbl = wrap.querySelector(".scenario-progress-label");
        const fill = wrap.querySelector(".scenario-progress-fill");
        if (lbl) lbl.textContent = `${done} / ${total} VERIFIED (${pct}%)`;
        if (fill) fill.style.width = `${pct}%`;

        if (checked && done === total) {
          sound.play("success");
          const r = scBtn.getBoundingClientRect();
          spawnBurst(r.left + 40, r.top + 10, "squash");
          spawnFloatingCallout(scBtn, "ALL SCENARIOS VERIFIED!", "gold");
        }
      }

      if (checked) {
        sound.play("checkStep", { combo: state.scenarioCombo });
        state.scenarioCombo = Math.min(8, state.scenarioCombo + 1);
        const r = scBtn.getBoundingClientRect();
        spawnBurst(r.left + 16, r.top + r.height / 2, "spark");
        awardXp(10, "SCENARIO CHECKED", scBtn);
        if (totalChecked >= 3) unlockAchievement("qa_checklist");
      } else {
        state.scenarioCombo = 0;
        sound.play("toggle", { on: false });
      }
      return;
    }

    // Universal tactile click SFX for buttons, links & dropdown options without custom SFX
    const genericInteractive = e.target.closest(
      "button:not(#hudSoundToggle):not(#hudPackToggle):not(#settingsSoundToggle):not(#settingsAmbientToggle):not(#settingsFxToggle):not(#settingsTestSoundBtn):not(#copyMarkdownBtn):not(#copyJiraPayloadBtn):not(#deletePromptBtn):not(#confirmDeleteBtn):not(#runIntelBtn):not(#refreshInvestigationsBtn):not(#analyzeExistingBtn):not(#resetDemoBtn):not(#openCsvModalBtn):not(#closeCsvModalBtn):not(#openTrophyModalBtn):not(#closeTrophyModalBtn):not(#openShortcutsBtn):not(#closeShortcutsModalBtn):not(#lightboxClose):not(#mobileMenuBtn):not(#removeScreenshotBtn), .compact-row"
    );
    if (genericInteractive && !genericInteractive.disabled) {
      sound.play("click");
    }
  });

  // Subtle tactile click when opening any <select> dropdown
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("select")) {
      sound.play("click");
    }
  });

  // Top HUD Audio & Modal buttons
  $("hudSoundToggle").addEventListener("click", () => {
    if (sound.isEnabled() && sound.getAudioState() !== "running") {
      // First click unlocks browser audio cleanly and plays an audible confirmation chime
      sound.setEnabled(true);
      sound.play("success");
      showToast("Game Audio Activated!");
      syncAudioUi();
      return;
    }
    const next = !sound.isEnabled();
    sound.setEnabled(next);
    if (next) sound.play("toggle", { on: true });
    syncAudioUi();
  });

  $("settingsTestSoundBtn").addEventListener("click", () => {
    if (!sound.isEnabled()) sound.setEnabled(true);
    sound.play("bugSquashed", { force: true });
    const r = $("settingsTestSoundBtn").getBoundingClientRect();
    spawnBurst(r.left + r.width / 2, r.top + r.height / 2, "squash");
    showToast("Playing test sound — Audio Engine: " + sound.getAudioState());
    syncAudioUi();
  });

  $("hudPackToggle").addEventListener("click", () => {
    const next = sound.getPrefs().pack === "scifi" ? "arcade" : "scifi";
    sound.setPack(next);
    if (!sound.isEnabled()) sound.setEnabled(true);
    sound.play("themeSwitch");
    unlockAchievement("style_master");
    showToast(`Sound Pack: ${next === "arcade" ? "8-Bit Arcade" : "Sci-Fi HUD"}`);
    syncAudioUi();
  });

  $("openTrophyModalBtn").addEventListener("click", () => {
    renderTrophyModal();
    openModal("trophyModal");
  });
  $("closeTrophyModalBtn").addEventListener("click", () => closeModal("trophyModal"));
  $("trophyModal").addEventListener("click", (e) => {
    if (e.target === $("trophyModal")) closeModal("trophyModal");
  });

  $("openShortcutsBtn").addEventListener("click", () => openModal("shortcutsModal"));
  $("closeShortcutsModalBtn").addEventListener("click", () => closeModal("shortcutsModal"));
  $("shortcutsModal").addEventListener("click", (e) => {
    if (e.target === $("shortcutsModal")) closeModal("shortcutsModal");
  });

  // Settings audio/FX toggles
  $("settingsSoundToggle").addEventListener("click", () => {
    const next = !sound.isEnabled();
    sound.setEnabled(next);
    if (next) sound.play("toggle", { on: true });
    syncAudioUi();
  });

  $("settingsVolumeSlider").addEventListener("input", (e) => {
    const val = Number(e.target.value) / 100;
    sound.setVolume(val);
    $("settingsVolLabel").textContent = `${Math.round(val * 100)}%`;
  });
  $("settingsVolumeSlider").addEventListener("change", () => sound.play("click"));

  $("settingsAmbientToggle").addEventListener("click", () => {
    const next = !sound.getPrefs().ambient;
    if (next && !sound.isEnabled()) sound.setEnabled(true);
    sound.setAmbient(next);
    sound.play("toggle", { on: next });
    syncAudioUi();
  });

  $("settingsFxToggle").addEventListener("click", () => {
    const next = !isFxEnabled();
    setFxEnabled(next);
    sound.play("toggle", { on: next });
    syncAudioUi();
  });

  // Mobile Menu
  $("mobileMenuBtn").addEventListener("click", () => {
    const isOpen = $("sidebar").classList.toggle("open");
    $("sidebarBackdrop").classList.toggle("open", isOpen);
    sound.play(isOpen ? "modalOpen" : "modalClose");
  });
  $("sidebarBackdrop").addEventListener("click", () => {
    closeMobileMenu();
    sound.play("modalClose");
  });

  // Inbox filters
  [
    "inboxSearch", "filterGame", "filterPlatform", "filterBuild",
    "filterCategory", "filterStatus", "filterSourceOrigin", "filterDateFrom", "filterDateTo"
  ].forEach((id) => {
    $(id).addEventListener("input", renderInbox);
    $(id).addEventListener("change", () => {
      sound.play("filter");
      renderInbox();
    });
  });

  $("resetInboxFiltersBtn").addEventListener("click", () => {
    ["inboxSearch", "filterGame", "filterPlatform", "filterBuild", "filterCategory", "filterStatus", "filterDateFrom", "filterDateTo"]
      .forEach((id) => { $(id).value = ""; });
    $("filterSourceOrigin").value = "all";
    sound.play("click");
    renderInbox();
  });

  // Intelligence
  $("intelGameSelect").addEventListener("change", async (e) => {
    sound.play("filter");
    state.intelGame = e.target.value;
    await loadIntelligence();
  });

  const triggerGeminiSynthesis = async (btn) => {
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Synthesizing with Gemini…";
    sound.play("scanStart");
    try {
      const data = await api.runIntelligenceAnalysis(state.intelGame);
      state.intelligence = data;
      renderIntelligence(data);
      renderInvestigations();
      sound.play("success");
      spawnBurst(window.innerWidth * 0.5, 160, "achievement");
      awardXp(40, "AI SYNTHESIS COMPLETE", btn);
      unlockAchievement("ai_commander");
      showToast("Issue clusters & QA investigation briefs enriched with Gemini.");
      loadOverview();
    } catch (err) {
      sound.play("error");
      showToast(err.message || "Gemini intelligence analysis failed.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  };

  $("runIntelBtn").addEventListener("click", () => triggerGeminiSynthesis($("runIntelBtnLabel")));
  $("refreshInvestigationsBtn").addEventListener("click", () => triggerGeminiSynthesis($("refreshInvestigationsBtn")));

  // Releases
  $("relGameSelect").addEventListener("change", async (e) => {
    sound.play("filter");
    state.releaseGame = e.target.value;
    state.releaseBuildA = "";
    state.releaseBuildB = "";
    await loadReleaseComparison();
  });
  $("relBuildASelect").addEventListener("change", async (e) => {
    sound.play("filter");
    state.releaseBuildA = e.target.value;
    await loadReleaseComparison();
  });
  $("relBuildBSelect").addEventListener("change", async (e) => {
    sound.play("filter");
    state.releaseBuildB = e.target.value;
    await loadReleaseComparison();
  });

  // Integrations
  $("jiraPreviewSelect").addEventListener("change", (e) => {
    sound.play("filter");
    loadJiraPreview(e.target.value);
  });
  $("copyJiraPayloadBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("jiraPayloadPreview").textContent || "");
      sound.play("copy");
      showToast("Jira JSON payload copied.");
    } catch {
      sound.play("error");
      showToast("Clipboard permission denied.", "error");
    }
  });

  // Settings: safe demo reset
  $("resetDemoBtn").addEventListener("click", async () => {
    const btn = $("resetDemoBtn");
    btn.disabled = true;
    sound.play("scanStart");
    try {
      const res = await api.resetDemoData();
      sound.play("success");
      const r = btn.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top, "spark");
      showToast(`Reloaded ${res.sampleLoaded} demo report(s). Preserved ${res.livePreserved} live report(s).`);
      await refreshAllData();
      renderSettings();
    } catch (err) {
      sound.play("error");
      showToast(err.message || "Failed to reload demo data.", "error");
    } finally {
      btn.disabled = false;
    }
  });

  // CSV Modal
  $("openCsvModalBtn").addEventListener("click", () => openModal("csvModal"));
  $("closeCsvModalBtn").addEventListener("click", () => closeCsvModal());
  $("csvModal").addEventListener("click", (e) => { if (e.target === $("csvModal")) closeCsvModal(); });
  $("csvPreviewBtn").addEventListener("click", () => runCsvAction(true));
  $("csvConfirmImportBtn").addEventListener("click", () => runCsvAction(false));

  // Feedback form
  $("feedbackInput").addEventListener("input", () => {
    $("charCounter").textContent = `${$("feedbackInput").value.length} / 4000`;
    $("formError").classList.add("hidden");
  });

  document.querySelectorAll("[data-example]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = EXAMPLE_PROMPTS[btn.dataset.example];
      if (!ex) return;
      sound.play("click");
      const r = btn.getBoundingClientRect();
      spawnBurst(r.left + r.width / 2, r.top + r.height / 2, "spark");
      $("feedbackInput").value = ex.feedback;
      $("gameNameInput").value = ex.gameName;
      $("platformInput").value = ex.platform;
      $("buildVersionInput").value = ex.buildVersion;
      $("sourceInput").value = ex.source;
      $("charCounter").textContent = `${ex.feedback.length} / 4000`;
      $("formError").classList.add("hidden");
    });
  });

  $("dropzone").addEventListener("click", (e) => {
    if (e.target.closest("#removeScreenshotBtn")) return;
    sound.play("click");
    $("screenshotInput").click();
  });
  $("screenshotInput").addEventListener("change", () => handleSelectedFile($("screenshotInput").files?.[0]));
  ["dragenter", "dragover"].forEach((ev) => $("dropzone").addEventListener(ev, (e) => {
    e.preventDefault(); $("dropzone").classList.add("drag-active");
  }));
  ["dragleave", "drop"].forEach((ev) => $("dropzone").addEventListener(ev, (e) => {
    e.preventDefault(); $("dropzone").classList.remove("drag-active");
  }));
  $("dropzone").addEventListener("drop", (e) => handleSelectedFile(e.dataTransfer?.files?.[0]));
  $("removeScreenshotBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    sound.play("delete");
    clearScreenshot();
  });

  $("feedbackForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const feedback = $("feedbackInput").value.trim();
    if (feedback.length < 5) {
      sound.play("error");
      $("formError").textContent = "Please describe the bug in at least 5 characters.";
      $("formError").classList.remove("hidden");
      return;
    }

    const fd = new FormData();
    fd.append("feedback", feedback);
    fd.append("gameName", $("gameNameInput").value.trim());
    fd.append("platform", $("platformInput").value);
    fd.append("buildVersion", $("buildVersionInput").value.trim());
    fd.append("source", $("sourceInput").value);
    if (state.selectedFile) fd.append("screenshot", state.selectedFile);

    $("submitBtn").disabled = true;
    $("analyzingOverlay").classList.remove("hidden");
    sound.play("scanStart");
    try {
      const data = await api.analyzeNewReport(fd);
      state.reports.unshift(data.report);
      state.summary = data.summary;
      $("navInboxCount").textContent = state.reports.length;
      $("feedbackForm").reset();
      $("charCounter").textContent = "0 / 4000";
      clearScreenshot();
      sound.play("success");
      spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, "achievement");
      awardXp(35, "ANOMALY LOGGED");
      unlockAchievement("ai_commander");
      showToast(`Generated ${data.report.id}.`);
      await refreshAllData();
      navigateTo(`#report/${encodeURIComponent(data.report.id)}`);
    } catch (err) {
      sound.play("error");
      $("formError").textContent = err.message || "Failed to generate report.";
      $("formError").classList.remove("hidden");
    } finally {
      $("submitBtn").disabled = false;
      $("analyzingOverlay").classList.add("hidden");
    }
  });

  // Report Detail actions
  $("detailStatusSelect").addEventListener("change", async (e) => {
    if (!state.selectedReport) return;
    const prevStatus = state.selectedReport.status;
    try {
      const data = await api.updateReportStatus(state.selectedReport.id, e.target.value);
      state.selectedReport = data.report;
      const idx = state.reports.findIndex((r) => r.id === data.report.id);
      if (idx !== -1) state.reports[idx] = data.report;
      renderDetail(data.report);
      const resolvedCount = state.reports.filter((r) => r.status === "Resolved").length;
      syncStoredResolvedCount(resolvedCount);

      if (data.report.status === "Resolved" && prevStatus !== "Resolved") {
        sound.play("bugSquashed");
        const rect = e.target.getBoundingClientRect();
        spawnBurst(rect.left + rect.width / 2, rect.top + 12, "squash");
        spawnFloatingCallout(e.target, "BUG SQUASHED! +25 XP", "gold");
        awardXp(25);
        unlockAchievement("bug_squasher");
      } else {
        sound.play("toggle", { on: true });
      }
      showToast(`Status updated to ${data.report.status}.`);
    } catch (err) {
      sound.play("error");
      showToast(err.message || "Failed to update status.", "error");
    }
  });

  $("analyzeExistingBtn").addEventListener("click", async () => {
    if (!state.selectedReport) return;
    const btn = $("analyzeExistingBtn");
    btn.disabled = true;
    btn.textContent = "Analyzing…";
    sound.play("scanStart");
    try {
      const data = await api.analyzeExistingReport(state.selectedReport.id);
      state.selectedReport = data.report;
      const idx = state.reports.findIndex((r) => r.id === data.report.id);
      if (idx !== -1) state.reports[idx] = data.report;
      renderDetail(data.report);
      await refreshAllData();
      sound.play("success");
      spawnBurst(window.innerWidth * 0.5, 180, "spark");
      awardXp(30, "REPORT ANALYZED", btn);
      unlockAchievement("ai_commander");
      showToast(`Analyzed ${data.report.id} with Gemini.`);
    } catch (err) {
      sound.play("error");
      showToast(err.message || "Analysis failed.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Analyze with Gemini";
    }
  });

  $("copyMarkdownBtn").addEventListener("click", async () => {
    if (!state.selectedReport) return;
    try {
      await navigator.clipboard.writeText(buildMarkdown(state.selectedReport));
      sound.play("copy");
      $("copyMarkdownLabel").textContent = "Copied!";
      showToast("Copied as Markdown.");
      setTimeout(() => { $("copyMarkdownLabel").textContent = "Copy Markdown"; }, 1800);
    } catch {
      sound.play("error");
      showToast("Clipboard permission denied.", "error");
    }
  });

  $("deletePromptBtn").addEventListener("click", () => {
    sound.play("alert");
    $("deletePromptBtn").classList.add("hidden");
    $("deleteConfirm").classList.remove("hidden");
  });
  $("cancelDeleteBtn").addEventListener("click", () => {
    sound.play("click");
    resetDeleteConfirm();
  });
  $("confirmDeleteBtn").addEventListener("click", async () => {
    if (!state.selectedReport) return;
    try {
      const id = state.selectedReport.id;
      await api.deleteReport(id);
      sound.play("delete");
      state.selectedReport = null;
      await refreshAllData();
      showToast(`Deleted ${id}.`);
      navigateTo("#inbox");
    } catch (err) {
      sound.play("error");
      showToast(err.message || "Delete failed.", "error");
    }
  });

  $("lightboxClose").addEventListener("click", () => closeModal("lightbox"));
  $("lightbox").addEventListener("click", (e) => { if (e.target === $("lightbox")) closeModal("lightbox"); });

  // Game-style Keyboard Navigation & Shortcuts
  const KEY_ROUTES = {
    "1": "#overview",
    "2": "#inbox",
    "3": "#intelligence",
    "4": "#releases",
    "5": "#investigations",
    "6": "#integrations",
    "7": "#settings",
    n: "#submit"
  };

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal("lightbox");
      closeCsvModal();
      closeModal("trophyModal");
      closeModal("shortcutsModal");
      closeMobileMenu();
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const k = e.key.toLowerCase();
    if (KEY_ROUTES[k]) {
      e.preventDefault();
      navigateTo(KEY_ROUTES[k]);
      return;
    }
    if (k === "m") {
      e.preventDefault();
      const next = !sound.isEnabled();
      sound.setEnabled(next);
      if (next) sound.play("toggle", { on: true });
      showToast(next ? "Sound Effects ON" : "Sound Effects Muted");
      syncAudioUi();
      return;
    }
    if (k === "t") {
      e.preventDefault();
      const idx = THEMES.findIndex((t) => t.id === state.currentTheme);
      const nextTheme = THEMES[(idx + 1) % THEMES.length];
      state.currentTheme = applyTheme(nextTheme.id);
      syncThemeUi();
      showToast(`HUD Theme: ${nextTheme.label}`);
      return;
    }
    if (k === "b") {
      e.preventDefault();
      if ($("trophyModal").classList.contains("hidden")) {
        renderTrophyModal();
        openModal("trophyModal");
      } else {
        closeModal("trophyModal");
      }
      return;
    }
    if (e.key === "?") {
      e.preventDefault();
      if ($("shortcutsModal").classList.contains("hidden")) {
        openModal("shortcutsModal");
      } else {
        closeModal("shortcutsModal");
      }
    }
  });

  window.addEventListener("hashchange", handleRoute);
}

async function init() {
  // Apply saved theme & FX preference before first paint settles
  state.currentTheme = applyTheme(getSavedTheme(), { silent: true, recordAchievement: false });
  setFxEnabled(isFxEnabled());
  syncThemeUi();
  syncAudioUi();
  syncOperatorUi();
  onOperatorUpdate(syncOperatorUi);

  initBackdropCanvas();
  initKonamiEasterEgg(() => {
    showToast("OVERDRIVE MODE ACTIVATED! Secret arcade badge unlocked!");
  });

  wireEvents();
  await Promise.all([loadHealth(), loadReports()]);
  handleRoute();
}

init();
