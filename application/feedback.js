/* ============================================================================
   Pass 6T.32a / Pass 8.F1: One-Click Anonymous In-App Feedback Modal (GAS)
   Lazy-loaded via loadLazyScript("application/feedback.js"); precached in sw.js.
   Offline-first feedback composer submitting anonymously via Google Apps Script
   Web App (CORS-simple POST, credentials: "omit"), with recursive data:image/
   wire scrubbing (180 KB cap), lightweight device-local offline/error draft
   persistence, collapsed preview disclosure, and non-<details> manual
   Download / mailto: / Copy fallbacks targeting sw5e.viewer.feedback@gmail.com.
   Zero external CDN dependencies; strict docs/ui-style-guide.md compliance.
   ============================================================================ */

const SW5E_FEEDBACK_EMAIL = "sw5e.viewer.feedback@gmail.com";
const SW5E_FEEDBACK_MAILTO_MAX = 1500;
const SW5E_FEEDBACK_ENDPOINT = "https://script.google.com/macros/s/AKfycbx0ZLErfH8Gl2l_LCrSg4fl2VeZpkDVy-0mycNJYOgV3I50SLYbBIniUZXG1fqY8MvbbQ/exec";
const SW5E_FEEDBACK_DRAFT_KEY = "sw5e.feedbackDraft.v1";
const SW5E_FEEDBACK_WIRE_JSON_MAX = 180000;
const SW5E_FEEDBACK_TIMEOUT_MS = 12000;

const SW5E_FEEDBACK_CATEGORIES = Object.freeze([
  Object.freeze({
    id: "bug",
    label: "Math / rule bug",
    subjectTag: "[SW5e Bug]",
    defaultSubject: "Math or rule issue",
    promptLabel: "What happened, and what did you expect?",
    placeholder: "Example: AC shows 16 instead of 17 when equipping a light physical shield with Soresu Form...",
    defaultIncludeBuild: true
  }),
  Object.freeze({
    id: "ui",
    label: "Look & feel",
    subjectTag: "[SW5e UI]",
    defaultSubject: "Layout or visual feedback",
    promptLabel: "What felt off or hard to use?",
    placeholder: "Example: On mobile, the casting dialog buttons feel cramped in Holopad theme...",
    defaultIncludeBuild: false
  }),
  Object.freeze({
    id: "idea",
    label: "Feature idea",
    subjectTag: "[SW5e Idea]",
    defaultSubject: "Feature suggestion",
    promptLabel: "What would make the sheet more useful?",
    placeholder: "Example: I wish I could import custom crests and move or resize them more precisely...",
    defaultIncludeBuild: false
  })
]);

function getFeedbackCategory(categoryId) {
  const id = String(categoryId || "").trim().toLowerCase();
  return SW5E_FEEDBACK_CATEGORIES.find(c => c.id === id) || SW5E_FEEDBACK_CATEGORIES[0];
}

function _feedbackSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function _feedbackDeepClone(val) {
  if (val === null || val === undefined) return val;
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(val);
    } catch {}
  }
  return JSON.parse(JSON.stringify(val));
}

function _feedbackFormatClasses(profile) {
  if (!profile || typeof profile !== "object") return "";
  const list = Array.isArray(profile.classes) && profile.classes.length
    ? profile.classes
    : (profile.className ? [{ name: profile.className, level: profile.level, archetype: profile.archetype }] : []);
  const parts = [];
  for (const cls of list) {
    if (!cls || typeof cls !== "object") continue;
    const nm = String(cls.name || "").trim();
    if (!nm) continue;
    const lvl = Number(cls.level ?? cls.levels);
    const arch = typeof cls.archetype === "string"
      ? cls.archetype.trim()
      : String(cls.archetype?.name || "").trim();
    let seg = Number.isFinite(lvl) && lvl > 0 ? `${nm} ${lvl}` : nm;
    if (arch) seg += ` (${arch})`;
    parts.push(seg);
  }
  return parts.join(" / ");
}

function _feedbackTotalLevel(profile) {
  if (!profile || typeof profile !== "object") return null;
  const direct = Number(profile.level);
  if (Number.isFinite(direct) && direct > 0) return direct;
  if (Array.isArray(profile.classes) && profile.classes.length) {
    const sum = profile.classes.reduce((acc, c) => acc + (Number(c?.level ?? c?.levels) || 0), 0);
    if (sum > 0) return sum;
  }
  return null;
}

function buildFeedbackFilename(profile) {
  if (!profile || typeof profile !== "object") return "sw5e-feedback-sheet.json";
  if (profile.isStatblock) {
    const sbSlug = _feedbackSlug(profile.name || profile.statblock?.name || "");
    return sbSlug ? `sw5e-feedback-statblock-${sbSlug}.json` : "sw5e-feedback-statblock.json";
  }
  const classList = Array.isArray(profile.classes) && profile.classes.length
    ? profile.classes.map(c => c?.name).filter(Boolean)
    : (profile.className ? [profile.className] : []);
  const classSlug = _feedbackSlug(classList.join("-"));
  const lvl = _feedbackTotalLevel(profile);
  if (classSlug && lvl) return `sw5e-feedback-${classSlug}-lvl${lvl}.json`;
  if (classSlug) return `sw5e-feedback-${classSlug}.json`;
  if (lvl) return `sw5e-feedback-character-lvl${lvl}.json`;
  return "sw5e-feedback-character.json";
}

function buildFeedbackDiagnosticSnapshot(profile, session, env = {}) {
  const safeEnv = env && typeof env === "object" ? env : {};
  const appVersion = String(
    safeEnv.appVersion || (typeof SW5E_APP_VERSION !== "undefined" ? SW5E_APP_VERSION : "")
  ).trim() || "unknown";
  const theme = String(safeEnv.theme || "").trim() || "starfield";
  const faction = String(safeEnv.faction || "").trim() || "none";
  const viewport = String(safeEnv.viewport || "").trim() || "unknown";
  const activeView = String(safeEnv.activeView || "").trim();
  const itemName = String(safeEnv.itemName || "").trim();
  const sourcebook = String(safeEnv.sourcebook || "").trim();

  const hasProfile = Boolean(profile && typeof profile === "object" && (
    profile.isStatblock || profile.name || profile.className ||
    (Array.isArray(profile.classes) && profile.classes.length) ||
    profile.species || profile.level
  ));

  const safeSession = session && typeof session === "object" ? session : {};
  const activeEffectsCount = Array.isArray(safeSession.effects) ? safeSession.effects.length : 0;
  const conditions = Array.isArray(safeSession.conditions)
    ? safeSession.conditions.map(c => (typeof c === "string" ? c : c?.name)).filter(Boolean)
    : [];
  const companionsCount = Array.isArray(safeSession.companions) ? safeSession.companions.length : 0;
  const statOverrideKeys = safeSession.overrides && typeof safeSession.overrides === "object"
    ? Object.keys(safeSession.overrides).length : 0;
  const elemOverrideKeys = safeSession.elementOverrides && typeof safeSession.elementOverrides === "object"
    ? Object.keys(safeSession.elementOverrides).length : 0;
  const overridesCount = statOverrideKeys + elemOverrideKeys;

  if (!hasProfile) {
    return {
      appVersion,
      theme,
      faction,
      viewport,
      sheetKind: "empty",
      summary: "No character or statblock loaded",
      classes: "",
      level: null,
      species: "",
      background: "",
      statblockName: "",
      cr: "",
      creatureType: "",
      source: "",
      activeEffectsCount,
      conditions,
      companionsCount,
      overridesCount,
      activeView,
      itemName,
      sourcebook
    };
  }

  if (profile.isStatblock) {
    const sb = profile.statblock && typeof profile.statblock === "object" ? profile.statblock : {};
    const statblockName = String(profile.name || sb.name || "Statblock").trim();
    const crRaw = profile.cr ?? sb.cr ?? "";
    const cr = crRaw !== "" && crRaw !== null && crRaw !== undefined ? String(crRaw).trim() : "";
    const creatureType = String(profile.creatureType || sb.type || "").trim();
    const source = String(profile.source || sb.source || "").trim();
    const metaParts = [];
    if (cr) metaParts.push(`CR ${cr}`);
    if (creatureType) metaParts.push(creatureType);
    if (source) metaParts.push(source);
    const summary = metaParts.length ? `Statblock: ${statblockName} (${metaParts.join(" · ")})` : `Statblock: ${statblockName}`;
    return {
      appVersion,
      theme,
      faction,
      viewport,
      sheetKind: "statblock",
      summary,
      classes: "",
      level: null,
      species: "",
      background: "",
      statblockName,
      cr,
      creatureType,
      source,
      activeEffectsCount,
      conditions,
      companionsCount: 0,
      overridesCount,
      activeView,
      itemName,
      sourcebook
    };
  }

  const classes = _feedbackFormatClasses(profile);
  const level = _feedbackTotalLevel(profile);
  const species = typeof profile.species === "string"
    ? profile.species.trim()
    : String(profile.species?.name || "").trim();
  const background = typeof profile.background === "string"
    ? profile.background.trim()
    : String(profile.background?.name || "").trim();
  const summaryParts = [];
  if (level) summaryParts.push(`Level ${level}`);
  if (species) summaryParts.push(species);
  if (classes) summaryParts.push(classes);
  if (background) summaryParts.push(`Background: ${background}`);
  const summary = summaryParts.length ? summaryParts.join(" · ") : "Partial character sheet";

  return {
    appVersion,
    theme,
    faction,
    viewport,
    sheetKind: "pc",
    summary,
    classes,
    level,
    species,
    background,
    statblockName: "",
    cr: "",
    creatureType: "",
    source: "",
    activeEffectsCount,
    conditions,
    companionsCount,
    overridesCount,
    activeView,
    itemName,
    sourcebook
  };
}

function formatFeedbackDiagnosticLines(snapshot) {
  const snap = snapshot && typeof snapshot === "object" ? snapshot : {};
  const lines = [
    `App version: ${snap.appVersion || "unknown"}`,
    `Theme: ${snap.theme || "starfield"} (faction: ${snap.faction || "none"})`,
    `Viewport: ${snap.viewport || "unknown"}`,
    `Sheet: ${snap.summary || "No character or statblock loaded"}`
  ];
  if (snap.activeView) lines.push(`View: ${snap.activeView}`);
  if (snap.itemName) {
    lines.push(snap.sourcebook ? `Item: ${snap.itemName} (${snap.sourcebook})` : `Item: ${snap.itemName}`);
  }
  const stateBits = [];
  if (snap.activeEffectsCount > 0) stateBits.push(`${snap.activeEffectsCount} active effect${snap.activeEffectsCount === 1 ? "" : "s"}`);
  if (Array.isArray(snap.conditions) && snap.conditions.length) stateBits.push(`Conditions: ${snap.conditions.join(", ")}`);
  if (snap.companionsCount > 0) stateBits.push(`${snap.companionsCount} companion${snap.companionsCount === 1 ? "" : "s"}`);
  if (snap.overridesCount > 0) stateBits.push(`${snap.overridesCount} manual override${snap.overridesCount === 1 ? "" : "s"}`);
  if (stateBits.length) lines.push(`Runtime state: ${stateBits.join(" · ")}`);
  return lines;
}

function _stripPortraitPersonalData(portrait) {
  if (!portrait || typeof portrait !== "object") return portrait;
  const hadCustom = portrait.source === "custom"
    || Boolean(portrait.customDataUrl)
    || Boolean(portrait.dataUrl)
    || (typeof portrait.url === "string" && portrait.url.startsWith("data:image/"));
  if ("customDataUrl" in portrait) portrait.customDataUrl = "";
  if ("dataUrl" in portrait) portrait.dataUrl = "";
  if (typeof portrait.url === "string" && portrait.url.startsWith("data:image/")) portrait.url = "";
  if (hadCustom) portrait.source = "auto";
  return portrait;
}

function buildFeedbackExportPayload(character, opts = {}) {
  if (!character || typeof character !== "object" || !character.profile) return null;
  const stripPersonal = opts.stripPersonal !== false;
  const clone = _feedbackDeepClone(character);

  if (stripPersonal) {
    const personalTextKeys = [
      "notes", "backstory", "bio", "personalityTraits", "ideals",
      "bonds", "flaws", "allies", "organizations", "appearance",
      "personalNotes", "journal"
    ];
    const clearPersonalObj = obj => {
      if (!obj || typeof obj !== "object") return;
      for (const k of personalTextKeys) {
        if (k in obj && typeof obj[k] === "string") obj[k] = "";
      }
      if (obj.characteristics && typeof obj.characteristics === "object") {
        for (const k of personalTextKeys) {
          if (k in obj.characteristics && typeof obj.characteristics[k] === "string") {
            obj.characteristics[k] = "";
          }
        }
      }
      if (obj.bio && typeof obj.bio === "object") {
        for (const k of Object.keys(obj.bio)) {
          if (typeof obj.bio[k] === "string") obj.bio[k] = "";
        }
      }
    };

    clearPersonalObj(clone.profile);
    if (clone.profile?.raw && typeof clone.profile.raw === "object") {
      clearPersonalObj(clone.profile.raw);
    }
    clearPersonalObj(clone.session);

    if (clone.session?.portrait) {
      _stripPortraitPersonalData(clone.session.portrait);
    }
    if (Array.isArray(clone.session?.companions)) {
      for (const comp of clone.session.companions) {
        if (!comp || typeof comp !== "object") continue;
        clearPersonalObj(comp);
        if (comp.portrait) _stripPortraitPersonalData(comp.portrait);
      }
    }
  }

  return {
    format: "sw5e-character-viewer-backup",
    schema: 1,
    exportedAt: new Date().toISOString(),
    feedbackExport: true,
    strippedPersonal: Boolean(stripPersonal),
    character: clone
  };
}

function _scrubImageDataUris(node, seen = new WeakSet()) {
  if (!node || typeof node !== "object") return;
  if (seen.has(node)) return;
  seen.add(node);
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i++) {
      const v = node[i];
      if (typeof v === "string") {
        if (v.startsWith("data:image/")) node[i] = "";
      } else if (v && typeof v === "object") {
        _scrubImageDataUris(v, seen);
      }
    }
    return;
  }
  for (const key of Object.keys(node)) {
    const v = node[key];
    if (typeof v === "string") {
      if (v.startsWith("data:image/")) node[key] = "";
    } else if (v && typeof v === "object") {
      _scrubImageDataUris(v, seen);
    }
  }
}

function buildFeedbackWirePayload(character, { stripPersonal = true } = {}) {
  const exported = buildFeedbackExportPayload(character, { stripPersonal });
  if (!exported) {
    return { json: "", filename: "", omittedReason: "" };
  }
  _scrubImageDataUris(exported);
  const filename = buildFeedbackFilename(character?.profile || null);
  const json = JSON.stringify(exported);
  if (json.length > SW5E_FEEDBACK_WIRE_JSON_MAX) {
    return {
      json: "",
      filename,
      omittedReason: `Build JSON omitted (${Math.ceil(json.length / 1024)} KB exceeded the 180 KB wire cap).`
    };
  }
  return { json, filename, omittedReason: "" };
}

async function submitFeedbackPayload(
  payload,
  {
    endpoint = SW5E_FEEDBACK_ENDPOINT,
    fetchImpl = globalThis.fetch,
    timeoutMs = SW5E_FEEDBACK_TIMEOUT_MS
  } = {}
) {
  if (typeof navigator !== "undefined" && navigator && navigator.onLine === false) {
    return { ok: false, error: "offline" };
  }
  if (typeof fetchImpl !== "function") {
    return { ok: false, error: "network" };
  }
  const hasAbort = typeof AbortController === "function";
  const controller = hasAbort ? new AbortController() : null;
  let timedOut = false;
  let timer = null;
  if (controller && Number.isFinite(timeoutMs) && timeoutMs > 0) {
    timer = setTimeout(() => {
      timedOut = true;
      try { controller.abort(); } catch {}
    }, timeoutMs);
  }
  try {
    const reqInit = {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    };
    if (controller) reqInit.signal = controller.signal;
    const res = await fetchImpl(endpoint, reqInit);
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (res && res.ok && data && data.ok === true) {
      return {
        ok: true,
        refId: String(data.refId || ""),
        duplicate: Boolean(data.duplicate)
      };
    }
    if (data && typeof data.error === "string" && data.error.trim()) {
      return { ok: false, error: data.error.trim() };
    }
    if (res && res.status === 429) return { ok: false, error: "rate_limited" };
    if (res && res.status === 413) return { ok: false, error: "payload_too_large" };
    return { ok: false, error: "invalid_response" };
  } catch (err) {
    if (timedOut || err?.name === "AbortError") {
      return { ok: false, error: "timeout" };
    }
    if (typeof navigator !== "undefined" && navigator && navigator.onLine === false) {
      return { ok: false, error: "offline" };
    }
    return { ok: false, error: "network" };
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function buildFeedbackEmailContent(params = {}) {
  const cat = getFeedbackCategory(params.categoryId);
  const rawDesc = String(params.description || "").trim();
  const snapshot = params.snapshot && typeof params.snapshot === "object" ? params.snapshot : {};
  const includeBuild = Boolean(params.includeBuild);
  const downloadFilename = String(params.downloadFilename || "sw5e-feedback-sheet.json");

  const firstLine = rawDesc.split(/\r?\n/).map(s => s.trim()).find(Boolean) || "";
  const contextLead = snapshot.itemName ? snapshot.itemName : "";
  const rawTopic = firstLine || contextLead || cat.defaultSubject;
  const compactTopic = rawTopic.length > 72 ? rawTopic.slice(0, 69).trimEnd() + "..." : rawTopic;
  const subject = `${cat.subjectTag} ${compactTopic}`;

  const bodyParts = [];
  if (rawDesc) {
    bodyParts.push(rawDesc);
  } else {
    bodyParts.push("[Describe what you noticed here]");
  }
  bodyParts.push("");
  bodyParts.push("--- Diagnostics ---");
  bodyParts.push(`Category: ${cat.label}`);
  for (const line of formatFeedbackDiagnosticLines(snapshot)) {
    bodyParts.push(line);
  }
  if (includeBuild) {
    bodyParts.push(`Build file: ${downloadFilename} (please attach the downloaded JSON file to this email)`);
  }
  const fullBody = bodyParts.join("\n");

  const buildUrl = b => `mailto:${SW5E_FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(b)}`;
  let mailtoUrl = buildUrl(fullBody);
  let truncated = false;

  if (mailtoUrl.length > SW5E_FEEDBACK_MAILTO_MAX) {
    truncated = true;
    const suffix = "\n\n[Trimmed for mailto limit — use Copy message in the app for full text]";
    let lo = 0;
    let hi = fullBody.length;
    let best = suffix.trim();
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const cand = fullBody.slice(0, mid).trimEnd() + suffix;
      if (buildUrl(cand).length <= SW5E_FEEDBACK_MAILTO_MAX) {
        best = cand;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    mailtoUrl = buildUrl(best);
  }

  return {
    to: SW5E_FEEDBACK_EMAIL,
    subject,
    body: fullBody,
    mailtoUrl,
    truncated
  };
}

function _getFeedbackOrigin() {
  try {
    if (typeof window !== "undefined" && window.location) {
      if (window.location.protocol === "file:") return "file://";
      const orig = String(window.location.origin || "").trim();
      if (orig && orig !== "null") return orig.slice(0, 200);
    }
  } catch {}
  return "file://";
}

function _formatFeedbackContextLabel(contextOpts) {
  const ctx = contextOpts && typeof contextOpts === "object" ? contextOpts : {};
  const viewStr = String(ctx.activeView || "").trim();
  const itemStr = String(ctx.itemName || "").trim();
  const srcStr = String(ctx.sourcebook || "").trim();
  if (!viewStr && !itemStr) return "";
  const itemFull = itemStr ? (srcStr ? `${itemStr} (${srcStr})` : itemStr) : "";
  if (viewStr && itemFull && itemStr.toLowerCase().startsWith(viewStr.toLowerCase())) {
    return `From ${itemFull}`;
  }
  const parts = [];
  if (viewStr) parts.push(`From ${viewStr}`);
  if (itemFull) parts.push(itemFull);
  return parts.join(" — ");
}

let _feedbackMemoryDraft = null;

function _saveFeedbackDraft(draft) {
  const payload = {
    categoryId: getFeedbackCategory(draft?.categoryId).id,
    description: String(draft?.description || "").slice(0, 4000),
    contact: String(draft?.contact || "").slice(0, 200)
  };
  const serialized = JSON.stringify(payload);
  if (serialized.length > 5120) return;
  _feedbackMemoryDraft = payload;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SW5E_FEEDBACK_DRAFT_KEY, serialized);
    }
  } catch {}
}

function _loadFeedbackDraft() {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(SW5E_FEEDBACK_DRAFT_KEY);
      if (raw && raw.length <= 5120) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            categoryId: getFeedbackCategory(parsed.categoryId).id,
            description: typeof parsed.description === "string" ? parsed.description.slice(0, 4000) : "",
            contact: typeof parsed.contact === "string" ? parsed.contact.slice(0, 200) : ""
          };
        }
      }
    }
  } catch {}
  return _feedbackMemoryDraft ? { ..._feedbackMemoryDraft } : null;
}

function _clearFeedbackDraft() {
  _feedbackMemoryDraft = null;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(SW5E_FEEDBACK_DRAFT_KEY);
    }
  } catch {}
}

function _hasFeedbackDraftContent(categoryId, description, contact) {
  return Boolean(
    getFeedbackCategory(categoryId).id !== "bug" ||
    String(description || "") !== "" ||
    String(contact || "") !== ""
  );
}

function _persistFeedbackModalDraft(dlg) {
  const st = dlg && dlg._feedbackState;
  if (!st || st.submitting) return;
  const descEl = dlg.querySelector("#feedbackDescription");
  const contactEl = dlg.querySelector("#feedbackContact");
  if (descEl && typeof descEl.value === "string") st.description = descEl.value;
  if (contactEl && typeof contactEl.value === "string") st.contact = contactEl.value;
  const catId = getFeedbackCategory(st.categoryId).id;
  const description = String(st.description || "");
  const contact = String(st.contact || "");
  if (_hasFeedbackDraftContent(catId, description, contact)) {
    st.draftDirty = true;
    _saveFeedbackDraft({ categoryId: catId, description, contact });
  } else if (st.draftDirty || _loadFeedbackDraft()) {
    st.draftDirty = false;
    _clearFeedbackDraft();
  }
}

function _formatFeedbackErrorMessage(errorCode) {
  switch (errorCode) {
    case "offline":
      return "You appear to be offline. Your draft is saved locally — use the manual Copy, Download, or Email options below.";
    case "timeout":
      return "Submission timed out. Your draft is saved locally — retry or use the manual Copy, Download, or Email options below.";
    case "rate_limited":
      return "Too many feedback requests right now. Your draft is saved locally — try again shortly or use the manual options below.";
    case "payload_too_large":
      return "Feedback payload was too large to send directly. Your draft is saved locally — use the manual Download and Email options below.";
    default:
      return "Could not reach the feedback service right now. Your draft is saved locally — use the manual Copy, Download, or Email options below.";
  }
}

function _readFeedbackRuntimeEnv(opts = {}) {
  const theme = document.body?.dataset?.theme
    || (document.body?.classList?.contains("light") ? "light" : "dark");
  const faction = document.body?.dataset?.faction || "none";
  const vw = window.innerWidth || document.documentElement?.clientWidth || 0;
  const vh = window.innerHeight || document.documentElement?.clientHeight || 0;
  return {
    appVersion: typeof SW5E_APP_VERSION !== "undefined" ? SW5E_APP_VERSION : "unknown",
    theme,
    faction,
    viewport: vw && vh ? `${vw}×${vh}` : "unknown",
    activeView: opts.activeView || "",
    itemName: opts.itemName || "",
    sourcebook: opts.sourcebook || ""
  };
}

async function _copyFeedbackText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {}
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

function _ensureFeedbackModal() {
  let dlg = document.getElementById("feedbackModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "feedbackModal";
  dlg.className = "sheetDialog modalReading";
  dlg.setAttribute("aria-labelledby", "feedbackModalTitle");
  dlg.innerHTML = [
    '<div class="dialogHeader">',
    '  <div><h2 id="feedbackModalTitle" tabindex="-1">Send Feedback</h2><div id="feedbackModalSub" class="muted">One-click anonymous feedback — offline &amp; email options below</div></div>',
    '  <button type="button" id="closeFeedbackModal" class="dialogClose" aria-label="Close"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>',
    '</div>',
    '<div id="feedbackModalBody" class="dialogBody feedbackBody">',
    '  <div id="feedbackContextBanner" class="feedbackContextBanner" hidden></div>',
    '  <section class="feedbackSection" aria-labelledby="feedbackCategoryHeading">',
    '    <p id="feedbackCategoryHeading" class="feedbackFieldLabel">What kind of feedback is this?</p>',
    '    <div id="feedbackCategoryGroup" class="feedbackChipGroup" role="group" aria-labelledby="feedbackCategoryHeading"></div>',
    '  </section>',
    '  <section class="feedbackSection">',
    '    <label id="feedbackDescriptionLabel" class="feedbackFieldLabel" for="feedbackDescription">What happened, and what did you expect?</label>',
    '    <textarea id="feedbackDescription" class="feedbackTextarea" rows="4" maxlength="4000" spellcheck="true"></textarea>',
    '  </section>',
    '  <section class="feedbackSection">',
    '    <label class="feedbackFieldLabel" for="feedbackContact">Want a reply? (optional — email, Discord, or GitHub)</label>',
    '    <input type="text" id="feedbackContact" class="feedbackInput" maxlength="200" autocomplete="off">',
    '    <span class="feedbackCheckHint muted">Leave blank to stay completely anonymous.</span>',
    '  </section>',
    '  <div class="feedbackHpField" aria-hidden="true">',
    '    <label for="feedbackWebsite">Website</label>',
    '    <input type="text" id="feedbackWebsite" name="website" tabindex="-1" autocomplete="off" value="">',
    '  </div>',
    '  <section class="feedbackSection feedbackOptionsBox" aria-label="Attachment and privacy options">',
    '    <label class="feedbackCheckRow">',
    '      <input type="checkbox" id="feedbackIncludeBuild">',
    '      <span class="feedbackCheckText">',
    '        <span class="feedbackCheckTitle">Include character build file</span>',
    '        <span id="feedbackIncludeBuildHint" class="feedbackCheckHint muted"></span>',
    '      </span>',
    '    </label>',
    '    <label id="feedbackStripRow" class="feedbackCheckRow feedbackCheckSub">',
    '      <input type="checkbox" id="feedbackStripPersonal" checked>',
    '      <span class="feedbackCheckText">',
    '        <span class="feedbackCheckTitle">Strip personal notes, backstory &amp; custom portrait</span>',
    '        <span class="feedbackCheckHint muted">Only affects the attached or downloaded file — your saved sheet stays untouched.</span>',
    '      </span>',
    '    </label>',
    '  </section>',
    '  <details id="feedbackPreviewDetails" class="feedbackPreviewDetails">',
    '    <summary>Preview what\'s included</summary>',
    '    <div id="feedbackPreviewContent" class="feedbackPreviewContent"></div>',
    '  </details>',
    '  <div class="feedbackActionsBlock">',
    '    <div class="feedbackSubmitRow">',
    '      <button type="button" id="feedbackSubmitBtn" class="feedbackBtn feedbackBtnPrimary" disabled>Send feedback</button>',
    '      <button type="button" id="feedbackClearBtn" class="feedbackBtn feedbackBtnSecondary" disabled>Clear</button>',
    '    </div>',
    '    <p id="feedbackModalStatus" class="feedbackStatus muted" role="status" aria-live="polite"></p>',
    '    <button type="button" id="feedbackFallbackToggle" class="feedbackFallbackToggle" aria-expanded="false" aria-controls="feedbackFallbackPanel">Offline or prefer email?</button>',
    '    <div id="feedbackFallbackPanel" class="feedbackFallbackPanel" hidden>',
    '      <div id="feedbackPrimaryActions" class="feedbackPrimaryActions">',
    '        <button type="button" id="feedbackDownloadBtn" class="feedbackBtn feedbackBtnPrimary" hidden>1. Download character file</button>',
    '        <a id="feedbackMailtoBtn" class="feedbackBtn feedbackBtnPrimary" href="mailto:sw5e.viewer.feedback@gmail.com">Open email draft</a>',
    '      </div>',
    '      <div class="feedbackSecondaryActions">',
    '        <button type="button" id="feedbackCopyMsgBtn" class="feedbackBtn">Copy message</button>',
    '        <button type="button" id="feedbackCopyEmailBtn" class="feedbackBtn">Copy email</button>',
    '      </div>',
    '    </div>',
    '  </div>',
    '</div>',
    '<footer class="row wrap dialogFooter">',
    '  <button type="button" id="closeFeedbackDone" class="feedbackDoneBtn">Done</button>',
    '</footer>'
  ].join("\n");
  document.body.appendChild(dlg);

  const persistIfDirty = () => {
    const st = dlg._feedbackState;
    if (!st) return;
    const descEl = dlg.querySelector("#feedbackDescription");
    const contactEl = dlg.querySelector("#feedbackContact");
    const hasAutofillEdit = Boolean(
      (descEl && typeof descEl.value === "string" && descEl.value !== st.initialDescription) ||
      (contactEl && typeof contactEl.value === "string" && contactEl.value !== st.initialContact)
    );
    if (hasAutofillEdit) {
      st.draftCleared = false;
      _persistFeedbackModalDraft(dlg);
    } else if (st.draftDirty && !st.draftCleared) {
      _persistFeedbackModalDraft(dlg);
    }
  };
  const closeDlg = () => {
    persistIfDirty();
    if (dlg.open) dlg.close();
  };
  dlg.querySelector("#closeFeedbackModal").addEventListener("click", closeDlg);
  dlg.querySelector("#closeFeedbackDone").addEventListener("click", closeDlg);
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) closeDlg();
  });
  dlg.addEventListener("cancel", () => {
    persistIfDirty();
  });
  dlg.addEventListener("close", () => {
    persistIfDirty();
    const trig = dlg._trigger || null;
    dlg._trigger = null;
    restoreDialogFocus(trig, document.getElementById("feedbackBtn") || document.getElementById("sheetMenuBtn"));
  });

  // Build category chips
  const chipGroup = dlg.querySelector("#feedbackCategoryGroup");
  for (const cat of SW5E_FEEDBACK_CATEGORIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "feedbackCatChip";
    btn.dataset.category = cat.id;
    btn.setAttribute("aria-pressed", "false");
    btn.textContent = cat.label;
    btn.addEventListener("click", () => {
      const st = dlg._feedbackState;
      if (!st || st.submitting) return;
      st.categoryId = cat.id;
      st.draftCleared = false;
      if (!st.userToggledBuild) {
        st.includeBuild = Boolean(st.hasCharacter && cat.defaultIncludeBuild);
      }
      st.downloaded = false;
      _persistFeedbackModalDraft(dlg);
      _syncFeedbackModalUI(dlg);
    });
    chipGroup.appendChild(btn);
  }

  const handleDescEdit = ev => {
    const st = dlg._feedbackState;
    if (!st) return;
    st.description = ev.target.value;
    st.draftCleared = false;
    _persistFeedbackModalDraft(dlg);
    _syncFeedbackModalUI(dlg);
  };
  const descField = dlg.querySelector("#feedbackDescription");
  descField.addEventListener("input", handleDescEdit);
  descField.addEventListener("change", handleDescEdit);

  const handleContactEdit = ev => {
    const st = dlg._feedbackState;
    if (!st) return;
    st.contact = ev.target.value;
    st.draftCleared = false;
    _persistFeedbackModalDraft(dlg);
    _syncFeedbackModalUI(dlg);
  };
  const contactField = dlg.querySelector("#feedbackContact");
  contactField.addEventListener("input", handleContactEdit);
  contactField.addEventListener("change", handleContactEdit);

  dlg.querySelector("#feedbackClearBtn").addEventListener("click", () => {
    const st = dlg._feedbackState;
    if (!st || st.submitting) return;
    _clearFeedbackDraft();
    st.categoryId = "bug";
    st.description = "";
    st.contact = "";
    st.initialDescription = "";
    st.initialContact = "";
    st.userToggledBuild = false;
    st.includeBuild = Boolean(st.hasCharacter && getFeedbackCategory("bug").defaultIncludeBuild);
    st.downloaded = false;
    st.draftDirty = false;
    st.draftCleared = true;
    st.statusTone = "";
    st.statusText = "Draft cleared.";
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackIncludeBuild").addEventListener("change", ev => {
    if (!dlg._feedbackState) return;
    dlg._feedbackState.userToggledBuild = true;
    dlg._feedbackState.includeBuild = Boolean(ev.target.checked);
    dlg._feedbackState.downloaded = false;
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackStripPersonal").addEventListener("change", ev => {
    if (!dlg._feedbackState) return;
    dlg._feedbackState.stripPersonal = Boolean(ev.target.checked);
    dlg._feedbackState.downloaded = false;
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackFallbackToggle").addEventListener("click", () => {
    const st = dlg._feedbackState;
    if (!st) return;
    st.fallbackOpen = !st.fallbackOpen;
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackSubmitBtn").addEventListener("click", async () => {
    const st = dlg._feedbackState;
    if (!st || st.submitting) return;
    const message = String(st.description || "").trim().slice(0, 4000);
    if (!message) return;

    st.submitting = true;
    st.statusTone = "";
    st.statusText = "";
    _syncFeedbackModalUI(dlg);

    const ch = typeof app !== "undefined" ? app.character : null;
    const email = _computeCurrentFeedbackEmail(dlg);
    const includeBuild = Boolean(st.hasCharacter && st.includeBuild);
    const wire = includeBuild
      ? buildFeedbackWirePayload(ch, { stripPersonal: st.stripPersonal })
      : { json: "", filename: "", omittedReason: "" };

    const diagLines = formatFeedbackDiagnosticLines(email.snapshot);
    if (wire.omittedReason) diagLines.push(wire.omittedReason);
    const diagnosticText = diagLines.join("\n").slice(0, 8000);
    const contextLabel = _formatFeedbackContextLabel(st.contextOpts).slice(0, 200);
    const hpInput = dlg.querySelector("#feedbackWebsite");

    const wireBody = {
      category: getFeedbackCategory(st.categoryId).id,
      message,
      contact: String(st.contact || "").trim().slice(0, 200),
      contextLabel,
      origin: _getFeedbackOrigin(),
      appVersion: String(typeof SW5E_APP_VERSION !== "undefined" ? SW5E_APP_VERSION : "unknown").slice(0, 40),
      diagnosticText,
      buildJson: wire.json || "",
      buildFilename: wire.json ? wire.filename : "",
      dwellMs: Math.max(0, Date.now() - (Number(st.openedAt) || Date.now())),
      website: hpInput ? String(hpInput.value || "") : ""
    };

    const result = await submitFeedbackPayload(wireBody);
    st.submitting = false;

    if (result.ok) {
      _clearFeedbackDraft();
      st.description = "";
      st.contact = "";
      st.initialDescription = "";
      st.initialContact = "";
      st.draftDirty = false;
      st.draftCleared = true;
      st.statusTone = "success";
      st.statusText = result.duplicate
        ? `Already received (Reference: ${result.refId})`
        : `Feedback sent! Reference: ${result.refId}`;
    } else {
      st.draftCleared = false;
      st.draftDirty = true;
      _saveFeedbackDraft({
        categoryId: st.categoryId,
        description: st.description,
        contact: st.contact
      });
      st.fallbackOpen = true;
      st.statusTone = "warn";
      st.statusText = _formatFeedbackErrorMessage(result.error);
    }
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackDownloadBtn").addEventListener("click", () => {
    const st = dlg._feedbackState;
    if (!st || !st.hasCharacter) return;
    const ch = typeof app !== "undefined" ? app.character : null;
    const payload = buildFeedbackExportPayload(ch, { stripPersonal: st.stripPersonal });
    if (!payload) return;
    const filename = buildFeedbackFilename(ch?.profile);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    st.downloaded = true;
    st.statusTone = "";
    st.statusText = `Downloaded ${filename} — attach it to your email in Step 2.`;
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackCopyMsgBtn").addEventListener("click", async () => {
    const st = dlg._feedbackState;
    if (!st) return;
    const email = _computeCurrentFeedbackEmail(dlg);
    const fullText = `To: ${email.to}\nSubject: ${email.subject}\n\n${email.body}`;
    const ok = await _copyFeedbackText(fullText);
    st.statusTone = "";
    st.statusText = ok ? "Copied full feedback message to clipboard." : "Could not access clipboard — copy from the preview above.";
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackCopyEmailBtn").addEventListener("click", async () => {
    const st = dlg._feedbackState;
    if (!st) return;
    const ok = await _copyFeedbackText(SW5E_FEEDBACK_EMAIL);
    st.statusTone = "";
    st.statusText = ok ? `Copied ${SW5E_FEEDBACK_EMAIL} to clipboard.` : `Email address: ${SW5E_FEEDBACK_EMAIL}`;
    _syncFeedbackModalUI(dlg);
  });

  return dlg;
}

function _computeCurrentFeedbackEmail(dlg) {
  const st = dlg._feedbackState || {};
  const ch = typeof app !== "undefined" ? app.character : null;
  const snapshot = buildFeedbackDiagnosticSnapshot(ch?.profile || null, ch?.session || null, _readFeedbackRuntimeEnv(st.contextOpts));
  const downloadFilename = buildFeedbackFilename(ch?.profile || null);
  return {
    snapshot,
    downloadFilename,
    ...buildFeedbackEmailContent({
      categoryId: st.categoryId,
      description: st.description,
      snapshot,
      includeBuild: Boolean(st.hasCharacter && st.includeBuild),
      downloadFilename
    })
  };
}

function _syncFeedbackModalUI(dlg) {
  const st = dlg._feedbackState;
  if (!st) return;
  const cat = getFeedbackCategory(st.categoryId);

  // Contextual origin banner (shown when opened from #infoModal or Setup Audit)
  const ctxBanner = dlg.querySelector("#feedbackContextBanner");
  if (ctxBanner) {
    const label = _formatFeedbackContextLabel(st.contextOpts);
    if (label) {
      ctxBanner.textContent = label;
      ctxBanner.hidden = false;
    } else {
      ctxBanner.textContent = "";
      ctxBanner.hidden = true;
    }
  }

  // Category chips
  for (const btn of dlg.querySelectorAll(".feedbackCatChip")) {
    const active = btn.dataset.category === cat.id;
    btn.setAttribute("aria-pressed", String(active));
    btn.classList.toggle("is-selected", active);
  }

  // Adaptive description prompt & optional contact input
  const descLabel = dlg.querySelector("#feedbackDescriptionLabel");
  const descArea = dlg.querySelector("#feedbackDescription");
  if (descLabel) descLabel.textContent = cat.promptLabel;
  if (descArea) {
    descArea.placeholder = cat.placeholder;
    if (descArea.value !== st.description) descArea.value = st.description;
  }
  const contactInput = dlg.querySelector("#feedbackContact");
  if (contactInput && contactInput.value !== st.contact) {
    contactInput.value = st.contact;
  }

  // Attachment & privacy checkboxes
  const incBox = dlg.querySelector("#feedbackIncludeBuild");
  const incHint = dlg.querySelector("#feedbackIncludeBuildHint");
  const stripRow = dlg.querySelector("#feedbackStripRow");
  const stripBox = dlg.querySelector("#feedbackStripPersonal");
  const ch = typeof app !== "undefined" ? app.character : null;
  const filename = buildFeedbackFilename(ch?.profile || null);

  if (incBox) {
    incBox.disabled = !st.hasCharacter;
    incBox.checked = Boolean(st.hasCharacter && st.includeBuild);
  }
  if (incHint) {
    incHint.textContent = st.hasCharacter
      ? `Includes ${filename} (up to 180 KB; image data URIs always stripped).`
      : "No character or statblock is currently loaded.";
  }
  const showStrip = Boolean(st.hasCharacter && st.includeBuild);
  if (stripRow) stripRow.hidden = !showStrip;
  if (stripBox) stripBox.checked = Boolean(st.stripPersonal);

  // Primary one-click submit & explicit clear buttons
  const submitBtn = dlg.querySelector("#feedbackSubmitBtn");
  if (submitBtn) {
    const hasMessage = Boolean(String(st.description || "").trim());
    submitBtn.disabled = !hasMessage || Boolean(st.submitting);
    submitBtn.textContent = st.submitting ? "Sending…" : "Send feedback";
  }
  const clearBtn = dlg.querySelector("#feedbackClearBtn");
  if (clearBtn) {
    const hasClearableDraft = !st.draftCleared && Boolean(
      _hasFeedbackDraftContent(st.categoryId, st.description, st.contact) ||
      _loadFeedbackDraft()
    );
    clearBtn.disabled = Boolean(st.submitting) || !hasClearableDraft;
  }

  // Non-<details> manual fallback toggle & panel
  const fallbackToggle = dlg.querySelector("#feedbackFallbackToggle");
  const fallbackPanel = dlg.querySelector("#feedbackFallbackPanel");
  if (fallbackToggle) {
    fallbackToggle.setAttribute("aria-expanded", String(Boolean(st.fallbackOpen)));
  }
  if (fallbackPanel) {
    fallbackPanel.hidden = !st.fallbackOpen;
  }

  // 1-step vs 2-step manual fallback controls (mailto always synced)
  const email = _computeCurrentFeedbackEmail(dlg);
  const dlBtn = dlg.querySelector("#feedbackDownloadBtn");
  const mailtoBtn = dlg.querySelector("#feedbackMailtoBtn");
  if (dlBtn) {
    dlBtn.hidden = !showStrip;
    dlBtn.textContent = st.downloaded ? "1. Downloaded character file ✓" : "1. Download character file";
    dlBtn.classList.toggle("is-done", Boolean(st.downloaded));
  }
  if (mailtoBtn) {
    mailtoBtn.href = email.mailtoUrl;
    mailtoBtn.textContent = showStrip ? "2. Open email draft" : "Open email draft";
    mailtoBtn.classList.toggle("feedbackBtnPrimary", !showStrip || Boolean(st.downloaded));
    mailtoBtn.classList.toggle("feedbackBtnSecondary", showStrip && !st.downloaded);
  }

  // Collapsed preview content
  const prev = dlg.querySelector("#feedbackPreviewContent");
  if (prev) {
    prev.textContent = "";
    const metaDl = document.createElement("dl");
    metaDl.className = "feedbackPreviewMeta";
    const rows = [
      ["To", email.to],
      ["Subject", email.subject],
      ["Reply", String(st.contact || "").trim() || "Anonymous (none provided)"]
    ];
    if (showStrip) {
      rows.push([
        "Build file",
        `${filename} (${st.stripPersonal ? "personal notes, backstory & custom portrait stripped" : "full character JSON; image data URIs stripped over wire"})`
      ]);
    }
    for (const [k, v] of rows) {
      const row = document.createElement("div");
      row.className = "feedbackPreviewRow";
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      row.append(dt, dd);
      metaDl.appendChild(row);
    }
    const pre = document.createElement("pre");
    pre.className = "feedbackPreviewPre";
    pre.textContent = formatFeedbackDiagnosticLines(email.snapshot).join("\n");
    prev.append(metaDl, pre);
  }

  // Live status text
  const statusEl = dlg.querySelector("#feedbackModalStatus");
  if (statusEl) {
    statusEl.classList.toggle("is-success", st.statusTone === "success");
    statusEl.classList.toggle("is-warn", st.statusTone === "warn");
    if (st.statusText) {
      statusEl.textContent = st.statusText;
    } else if (st.fallbackOpen && email.truncated) {
      statusEl.textContent = "Long message will be trimmed in the mailto draft — use Copy message for the full text.";
    } else {
      statusEl.textContent = "";
    }
  }
}

function openFeedbackModal(trigger, opts = {}) {
  const dlg = _ensureFeedbackModal();
  dlg._trigger = trigger || document.activeElement || null;
  const ch = typeof app !== "undefined" ? app.character : null;
  const hasCharacter = Boolean(ch && ch.profile);
  const draft = _loadFeedbackDraft();
  const explicitCat = typeof opts.category === "string" && opts.category.trim() ? opts.category : "";
  const initialCat = getFeedbackCategory(explicitCat || draft?.categoryId || "bug");
  const initialDesc = typeof opts.description === "string" && opts.description
    ? opts.description
    : (draft?.description || "");
  const initialContact = draft?.contact || "";
  const isOffline = typeof navigator !== "undefined" && navigator && navigator.onLine === false;

  if (isOffline && (initialDesc || initialContact)) {
    _saveFeedbackDraft({ categoryId: initialCat.id, description: initialDesc, contact: initialContact });
  }

  const hpInput = dlg.querySelector("#feedbackWebsite");
  if (hpInput) hpInput.value = "";

  dlg._feedbackState = {
    categoryId: initialCat.id,
    description: initialDesc,
    contact: initialContact,
    initialDescription: initialDesc,
    initialContact: initialContact,
    hasCharacter,
    includeBuild: Boolean(hasCharacter && initialCat.defaultIncludeBuild),
    userToggledBuild: false,
    stripPersonal: true,
    downloaded: false,
    submitting: false,
    draftDirty: Boolean(draft && _hasFeedbackDraftContent(draft.categoryId, draft.description, draft.contact)),
    draftCleared: false,
    openedAt: Date.now(),
    fallbackOpen: Boolean(isOffline),
    statusTone: isOffline ? "warn" : "",
    statusText: isOffline
      ? "You appear to be offline. Any draft is saved locally — manual Copy, Download, and Email options are ready below."
      : "",
    contextOpts: {
      activeView: opts.activeView || "",
      itemName: opts.itemName || "",
      sourcebook: opts.sourcebook || ""
    }
  };
  const detailsEl = dlg.querySelector("#feedbackPreviewDetails");
  if (detailsEl) detailsEl.open = false;

  _syncFeedbackModalUI(dlg);
  if (!dlg.open) dlg.showModal();
  const titleEl = dlg.querySelector("#feedbackModalTitle");
  if (titleEl) titleEl.focus();
}
