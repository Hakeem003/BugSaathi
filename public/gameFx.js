// BugSaathi Intelligence — Game Canvas FX, Theme Engine, QA Checklist & Operator Badges
import { sound } from "./soundEngine.js";
import { escapeHtml } from "./utils.js";

const THEME_KEY = "bugsaathi_theme_v1";
const FX_KEY = "bugsaathi_fx_enabled_v1";
const CHECKLIST_KEY = "bugsaathi_qa_checks_v1";
const OPERATOR_KEY = "bugsaathi_operator_v1";

export const THEMES = [
  { id: "cyber", label: "Cyber Deck", short: "CYBER", desc: "Electric cyan & plasma violet sci-fi HUD" },
  { id: "arcade", label: "Retro Arcade", short: "ARCADE", desc: "Synthwave cabinet neon magenta & gold" },
  { id: "mech", label: "Tactical Mech", short: "MECH", desc: "Armored olive-slate, amber & phosphor green" }
];

export const RANKS = [
  { level: 1, title: "QA Scout", minXp: 0 },
  { level: 2, title: "Bug Tracker", minXp: 60 },
  { level: 3, title: "Signal Analyst", minXp: 150 },
  { level: 4, title: "Patch Sentinel", minXp: 280 },
  { level: 5, title: "QA Commander", minXp: 450 },
  { level: 6, title: "Studio Architect", minXp: 700 }
];

export const ACHIEVEMENTS = [
  { id: "first_scan", icon: "🎯", title: "Signal Locked", desc: "Inspect your first bug report dossier", xp: 25 },
  { id: "polyglot", icon: "🌐", title: "Hinglish Decoder", desc: "Inspect a Hindi or Hinglish translated report", xp: 35 },
  { id: "bug_squasher", icon: "⚡", title: "Bug Squasher", desc: "Mark any bug report as Resolved", xp: 50 },
  { id: "release_detective", icon: "📊", title: "Patch Detective", desc: "Compare two builds in Release Intelligence", xp: 30 },
  { id: "qa_checklist", icon: "✅", title: "Field Tester", desc: "Verify 3+ QA test scenario checkboxes", xp: 45 },
  { id: "ai_commander", icon: "🤖", title: "Neural Commander", desc: "Submit live feedback or run Gemini synthesis", xp: 60 },
  { id: "style_master", icon: "🎮", title: "HUD Customizer", desc: "Switch game theme skin or sound pack", xp: 20 },
  { id: "konami", icon: "👑", title: "Overdrive Legend", desc: "Unlock the secret Konami Code (↑↑↓↓←→←→BA)", xp: 100 }
];

// ---------- Theme & FX Preferences ----------
export function getSavedTheme() {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return THEMES.some((x) => x.id === t) ? t : "cyber";
  } catch {
    return "cyber";
  }
}

export function applyTheme(themeId, { silent = false, recordAchievement = true } = {}) {
  const valid = THEMES.some((x) => x.id === themeId) ? themeId : "cyber";
  document.documentElement.dataset.theme = valid;
  try {
    localStorage.setItem(THEME_KEY, valid);
  } catch {
    // ignore
  }
  if (!silent) {
    sound.play("themeSwitch");
    spawnBurst(window.innerWidth * 0.5, 56, "spark");
    if (recordAchievement) unlockAchievement("style_master");
  }
  return valid;
}

export function isFxEnabled() {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    const raw = localStorage.getItem(FX_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

export function setFxEnabled(on) {
  try {
    localStorage.setItem(FX_KEY, String(Boolean(on)));
  } catch {
    // ignore
  }
  document.documentElement.classList.toggle("fx-reduced", !on);
}

// ---------- Interactive QA Scenario Checklists ----------
function loadChecks() {
  try {
    return JSON.parse(localStorage.getItem(CHECKLIST_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveChecks(map) {
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function isScenarioChecked(key) {
  return Boolean(loadChecks()[key]);
}

export function toggleScenarioCheck(key) {
  const map = loadChecks();
  const next = !map[key];
  if (next) map[key] = true;
  else delete map[key];
  saveChecks(map);
  return { checked: next, totalChecked: Object.keys(map).length };
}

export function countCheckedInScope(prefix, total) {
  const map = loadChecks();
  let n = 0;
  for (let i = 0; i < total; i++) {
    if (map[`${prefix}::${i}`]) n++;
  }
  return n;
}

// ---------- Operator Progression & Achievements ----------
function loadOperator() {
  try {
    const raw = JSON.parse(localStorage.getItem(OPERATOR_KEY) || "{}");
    return {
      xp: Number(raw.xp) || 0,
      unlocked: Array.isArray(raw.unlocked) ? raw.unlocked : [],
      actions: {
        inspected: Number(raw.actions?.inspected) || 0,
        resolved: Number(raw.actions?.resolved) || 0,
        checks: Number(raw.actions?.checks) || 0,
        syntheses: Number(raw.actions?.syntheses) || 0
      }
    };
  } catch {
    return { xp: 0, unlocked: [], actions: { inspected: 0, resolved: 0, checks: 0, syntheses: 0 } };
  }
}

function saveOperator(op) {
  try {
    localStorage.setItem(OPERATOR_KEY, JSON.stringify(op));
  } catch {
    // ignore
  }
}

const operatorListeners = new Set();
let storedResolvedBonus = 0;

export function onOperatorUpdate(fn) {
  operatorListeners.add(fn);
  return () => operatorListeners.delete(fn);
}

function notifyOperator() {
  const snapshot = getOperatorSnapshot();
  for (const fn of operatorListeners) {
    try {
      fn(snapshot);
    } catch {
      // ignore
    }
  }
}

export function syncStoredResolvedCount(resolvedCount) {
  storedResolvedBonus = Math.max(0, Number(resolvedCount) || 0) * 15;
  notifyOperator();
}

export function getOperatorSnapshot() {
  const op = loadOperator();
  const totalXp = op.xp + storedResolvedBonus;
  let current = RANKS[0];
  let next = RANKS[1] || null;

  for (let i = 0; i < RANKS.length; i++) {
    if (totalXp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }

  const progressPct = next
    ? Math.min(100, Math.round(((totalXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;

  return {
    totalXp,
    level: current.level,
    title: current.title,
    nextXp: next ? next.minXp : null,
    progressPct,
    unlocked: op.unlocked,
    unlockedCount: op.unlocked.length,
    totalAchievements: ACHIEVEMENTS.length
  };
}

export function awardXp(amount, label = "", anchorEl = null) {
  const op = loadOperator();
  const before = getOperatorSnapshot().level;
  op.xp += Math.max(0, Number(amount) || 0);
  saveOperator(op);
  const afterSnap = getOperatorSnapshot();
  notifyOperator();

  if (label) {
    spawnFloatingCallout(anchorEl, `+${amount} XP · ${label}`);
  }
  if (afterSnap.level > before) {
    showAchievementBanner({
      icon: "⬆️",
      title: `RANK UP: LVL ${afterSnap.level} ${afterSnap.title.toUpperCase()}`,
      desc: `Total Operator XP reached ${afterSnap.totalXp}`
    });
    sound.play("achievement");
    spawnBurst(window.innerWidth * 0.5, 110, "achievement");
  }
}

export function unlockAchievement(id) {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return false;
  const op = loadOperator();
  if (op.unlocked.includes(id)) return false;

  op.unlocked.push(id);
  op.xp += def.xp;
  saveOperator(op);
  notifyOperator();

  sound.play("achievement");
  showAchievementBanner({
    icon: def.icon,
    title: `BADGE UNLOCKED · ${def.title}`,
    desc: `${def.desc} (+${def.xp} XP)`
  });
  spawnBurst(window.innerWidth - 180, 90, "achievement");
  return true;
}

export function showAchievementBanner({ icon, title, desc }) {
  const region = document.getElementById("achievementRegion");
  if (!region) return;
  const el = document.createElement("div");
  el.className = "achievement-toast";
  el.innerHTML = `
    <span class="ach-icon" aria-hidden="true">${icon}</span>
    <div class="ach-body">
      <div class="ach-title">${escapeHtml(title)}</div>
      <div class="ach-desc">${escapeHtml(desc)}</div>
    </div>
  `;
  region.appendChild(el);
  setTimeout(() => {
    el.classList.add("ach-exit");
    setTimeout(() => el.remove(), 320);
  }, 4200);
}

// ---------- Floating XP / Event Callouts ----------
export function spawnFloatingCallout(anchorEl, text, variant = "cyan") {
  if (!isFxEnabled()) return;
  let x = window.innerWidth * 0.5;
  let y = window.innerHeight * 0.28;
  if (anchorEl && typeof anchorEl.getBoundingClientRect === "function") {
    const r = anchorEl.getBoundingClientRect();
    x = Math.max(90, Math.min(window.innerWidth - 90, r.left + r.width / 2));
    y = Math.max(60, r.top - 6);
  }
  const el = document.createElement("div");
  el.className = `floating-callout callout-${variant}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

// ---------- Animated Arcade Number Rollup ----------
export function animateNumber(el, targetValue, durationMs = 420) {
  if (!el) return;
  const target = Number(targetValue) || 0;
  if (!isFxEnabled()) {
    el.textContent = String(target);
    return;
  }
  const startVal = Number(el.dataset.numVal ?? el.textContent) || 0;
  el.dataset.numVal = String(target);
  if (startVal === target) {
    el.textContent = String(target);
    return;
  }
  const startTime = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    const val = Math.round(startVal + (target - startVal) * eased);
    el.textContent = String(val);
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = String(target);
  };
  requestAnimationFrame(step);
}

// ---------- Interactive Background + Burst Particle Canvas ----------
let canvas = null;
let ctx2d = null;
let ambientDots = [];
let burstParticles = [];
let rafId = null;

function readThemeFxColors() {
  const cs = getComputedStyle(document.documentElement);
  return {
    primary: cs.getPropertyValue("--fx-primary").trim() || "#22d3ee",
    secondary: cs.getPropertyValue("--fx-secondary").trim() || "#a855f7",
    accent: cs.getPropertyValue("--fx-accent").trim() || "#34d399",
    gold: cs.getPropertyValue("--amber").trim() || "#fbbf24"
  };
}

export function spawnBurst(x, y, preset = "spark") {
  if (!isFxEnabled() || !canvas) return;
  const colors = readThemeFxColors();
  const palette =
    preset === "squash"
      ? [colors.accent, colors.primary, "#ffffff"]
      : preset === "achievement"
        ? [colors.gold, colors.primary, colors.secondary, "#ffffff"]
        : preset === "fireworks"
          ? [colors.primary, colors.secondary, colors.gold, colors.accent, "#fb7185"]
          : [colors.primary, colors.secondary];

  const count = preset === "fireworks" ? 44 : preset === "achievement" ? 30 : preset === "squash" ? 26 : 14;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = (preset === "fireworks" ? 3.4 : 2.1) + Math.random() * 3.8;
    burstParticles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (preset === "spark" ? 0.4 : 1.2),
      size: 2.2 + Math.random() * 3.4,
      color: palette[i % palette.length],
      alpha: 1,
      decay: 0.018 + Math.random() * 0.016,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.22
    });
  }
}

export function launchFireworks() {
  if (!isFxEnabled()) return;
  const points = [
    [window.innerWidth * 0.25, window.innerHeight * 0.3],
    [window.innerWidth * 0.75, window.innerHeight * 0.28],
    [window.innerWidth * 0.5, window.innerHeight * 0.22],
    [window.innerWidth * 0.35, window.innerHeight * 0.48],
    [window.innerWidth * 0.65, window.innerHeight * 0.45]
  ];
  points.forEach(([x, y], idx) => {
    setTimeout(() => spawnBurst(x, y, "fireworks"), idx * 170);
  });
}

export function initBackdropCanvas() {
  canvas = document.getElementById("gameFxCanvas");
  if (!canvas) return;
  ctx2d = canvas.getContext("2d");
  if (!ctx2d) return;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = Math.min(42, Math.max(18, Math.floor(window.innerWidth / 42)));
    ambientDots = Array.from({ length: targetCount }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.12 - Math.random() * 0.24,
      r: 1.2 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      secondary: Math.random() > 0.65
    }));
  };

  resize();
  window.addEventListener("resize", resize);

  const render = () => {
    rafId = requestAnimationFrame(render);
    if (document.hidden || !isFxEnabled()) {
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx2d.clearRect(0, 0, w, h);

    const colors = readThemeFxColors();

    // Subtle floating HUD particles
    for (const p of ambientDots) {
      p.x += p.vx;
      p.y += p.vy;
      p.phase += 0.02;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;

      const alpha = 0.14 + Math.sin(p.phase) * 0.09;
      ctx2d.globalAlpha = Math.max(0.04, alpha);
      ctx2d.fillStyle = p.secondary ? colors.secondary : colors.primary;
      ctx2d.save();
      ctx2d.translate(p.x, p.y);
      ctx2d.rotate(Math.PI / 4);
      ctx2d.fillRect(-p.r, -p.r, p.r * 2, p.r * 2);
      ctx2d.restore();
    }

    // Burst sparks
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const b = burstParticles[i];
      b.x += b.vx;
      b.y += b.vy;
      b.vy += 0.075; // gentle arcade gravity
      b.vx *= 0.985;
      b.rot += b.vrot;
      b.alpha -= b.decay;

      if (b.alpha <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }
      ctx2d.globalAlpha = b.alpha;
      ctx2d.fillStyle = b.color;
      ctx2d.save();
      ctx2d.translate(b.x, b.y);
      ctx2d.rotate(b.rot);
      ctx2d.fillRect(-b.size / 2, -b.size / 2, b.size, b.size);
      ctx2d.restore();
    }

    ctx2d.globalAlpha = 1;
  };

  if (rafId) cancelAnimationFrame(rafId);
  render();
}

// ---------- Secret Konami Code Listener ----------
const KONAMI_SEQ = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a"
];

export function initKonamiEasterEgg(onTrigger) {
  let idx = 0;
  document.addEventListener("keydown", (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const expected = KONAMI_SEQ[idx];
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === expected) {
      idx++;
      if (idx === KONAMI_SEQ.length) {
        idx = 0;
        sound.play("overdrive");
        launchFireworks();
        unlockAchievement("konami");
        document.body.classList.add("overdrive-flash");
        setTimeout(() => document.body.classList.remove("overdrive-flash"), 900);
        if (typeof onTrigger === "function") onTrigger();
      }
    } else {
      idx = key === KONAMI_SEQ[0] ? 1 : 0;
    }
  });
}
