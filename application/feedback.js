/* ============================================================================
   Pass 6T.32a: Offline Send Feedback Modal & Diagnostic Snapshot
   Lazy-loaded via loadLazyScript("application/feedback.js"); precached in sw.js.
   Offline-first feedback composer targeting sw5e.viewer.feedback@gmail.com with
   3 plain-English category chips, pure null-safe diagnostic snapshot helper,
   non-mutating personal-info stripping, collapsed preview disclosure, and
   1-step mailto: (~1,500-char cap) / 2-step download + email + copy actions.
   Zero external CDN dependencies; strict docs/ui-style-guide.md compliance.
   ============================================================================ */

const SW5E_FEEDBACK_EMAIL = "sw5e.viewer.feedback@gmail.com";
const SW5E_FEEDBACK_MAILTO_MAX = 1500;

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
    placeholder: "Example: A quick button to track temporary Force points separately during boss fights...",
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
    '  <div><h2 id="feedbackModalTitle" tabindex="-1">Send Feedback</h2><div id="feedbackModalSub" class="muted">Offline-friendly report composer — nothing is sent automatically</div></div>',
    '  <button type="button" id="closeFeedbackModal" class="dialogClose" aria-label="Close">×</button>',
    '</div>',
    '<div id="feedbackModalBody" class="dialogBody feedbackBody">',
    '  <div id="feedbackContextBanner" class="feedbackContextBanner" hidden></div>',
    '  <section class="feedbackSection" aria-labelledby="feedbackCategoryHeading">',
    '    <p id="feedbackCategoryHeading" class="feedbackFieldLabel">What kind of feedback is this?</p>',
    '    <div id="feedbackCategoryGroup" class="feedbackChipGroup" role="group" aria-labelledby="feedbackCategoryHeading"></div>',
    '  </section>',
    '  <section class="feedbackSection">',
    '    <label id="feedbackDescriptionLabel" class="feedbackFieldLabel" for="feedbackDescription">What happened, and what did you expect?</label>',
    '    <textarea id="feedbackDescription" class="feedbackTextarea" rows="4" spellcheck="true"></textarea>',
    '  </section>',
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
    '        <span class="feedbackCheckHint muted">Only affects the downloaded file — your saved sheet stays untouched.</span>',
    '      </span>',
    '    </label>',
    '  </section>',
    '  <details id="feedbackPreviewDetails" class="feedbackPreviewDetails">',
    '    <summary>Preview what\'s included</summary>',
    '    <div id="feedbackPreviewContent" class="feedbackPreviewContent"></div>',
    '  </details>',
    '  <div class="feedbackActionsBlock">',
    '    <div id="feedbackPrimaryActions" class="feedbackPrimaryActions">',
    '      <button type="button" id="feedbackDownloadBtn" class="feedbackBtn feedbackBtnPrimary" hidden>1. Download character file</button>',
    '      <a id="feedbackMailtoBtn" class="feedbackBtn feedbackBtnPrimary" href="mailto:sw5e.viewer.feedback@gmail.com">Open email draft</a>',
    '    </div>',
    '    <div class="feedbackSecondaryActions">',
    '      <button type="button" id="feedbackCopyMsgBtn" class="feedbackBtn">Copy message</button>',
    '      <button type="button" id="feedbackCopyEmailBtn" class="feedbackBtn">Copy email</button>',
    '    </div>',
    '    <p id="feedbackModalStatus" class="feedbackStatus muted" role="status" aria-live="polite"></p>',
    '  </div>',
    '</div>',
    '<footer class="row wrap dialogFooter">',
    '  <button type="button" id="closeFeedbackDone" class="feedbackDoneBtn">Done</button>',
    '</footer>'
  ].join("\n");
  document.body.appendChild(dlg);

  const closeDlg = () => {
    if (dlg.open) dlg.close();
  };
  dlg.querySelector("#closeFeedbackModal").addEventListener("click", closeDlg);
  dlg.querySelector("#closeFeedbackDone").addEventListener("click", closeDlg);
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) closeDlg();
  });
  dlg.addEventListener("close", () => {
    const trig = dlg._trigger || null;
    dlg._trigger = null;
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(trig, document.getElementById("feedbackBtn") || document.getElementById("sheetMenuBtn"));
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
      if (!st) return;
      st.categoryId = cat.id;
      if (!st.userToggledBuild) {
        st.includeBuild = Boolean(st.hasCharacter && cat.defaultIncludeBuild);
      }
      st.downloaded = false;
      _syncFeedbackModalUI(dlg);
    });
    chipGroup.appendChild(btn);
  }

  dlg.querySelector("#feedbackDescription").addEventListener("input", ev => {
    if (!dlg._feedbackState) return;
    dlg._feedbackState.description = ev.target.value;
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
    st.statusText = `Downloaded ${filename} — attach it to your email in Step 2.`;
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackCopyMsgBtn").addEventListener("click", async () => {
    const st = dlg._feedbackState;
    if (!st) return;
    const email = _computeCurrentFeedbackEmail(dlg);
    const fullText = `To: ${email.to}\nSubject: ${email.subject}\n\n${email.body}`;
    const ok = await _copyFeedbackText(fullText);
    st.statusText = ok ? "Copied full feedback message to clipboard." : "Could not access clipboard — copy from the preview above.";
    _syncFeedbackModalUI(dlg);
  });

  dlg.querySelector("#feedbackCopyEmailBtn").addEventListener("click", async () => {
    const st = dlg._feedbackState;
    if (!st) return;
    const ok = await _copyFeedbackText(SW5E_FEEDBACK_EMAIL);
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
    const ctx = st.contextOpts || {};
    const viewStr = String(ctx.activeView || "").trim();
    const itemStr = String(ctx.itemName || "").trim();
    const srcStr = String(ctx.sourcebook || "").trim();
    if (viewStr || itemStr) {
      const itemFull = itemStr ? (srcStr ? (itemStr + " (" + srcStr + ")") : itemStr) : "";
      if (viewStr && itemFull && itemStr.toLowerCase().startsWith(viewStr.toLowerCase())) {
        ctxBanner.textContent = "From " + itemFull;
      } else {
        const parts = [];
        if (viewStr) parts.push("From " + viewStr);
        if (itemFull) parts.push(itemFull);
        ctxBanner.textContent = parts.join(" — ");
      }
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

  // Adaptive description prompt
  const descLabel = dlg.querySelector("#feedbackDescriptionLabel");
  const descArea = dlg.querySelector("#feedbackDescription");
  if (descLabel) descLabel.textContent = cat.promptLabel;
  if (descArea) {
    descArea.placeholder = cat.placeholder;
    if (descArea.value !== st.description) descArea.value = st.description;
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
      ? `Downloads ${filename} so you can attach it to your email.`
      : "No character or statblock is currently loaded.";
  }
  const showStrip = Boolean(st.hasCharacter && st.includeBuild);
  if (stripRow) stripRow.hidden = !showStrip;
  if (stripBox) stripBox.checked = Boolean(st.stripPersonal);

  // 1-step vs 2-step primary action controls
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
      ["Subject", email.subject]
    ];
    if (showStrip) {
      rows.push([
        "Build file",
        `${filename} (${st.stripPersonal ? "personal notes, backstory & custom portrait stripped" : "full character JSON"})`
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
    if (st.statusText) {
      statusEl.textContent = st.statusText;
    } else if (email.truncated) {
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
  const initialCat = getFeedbackCategory(opts.category || "bug");
  dlg._feedbackState = {
    categoryId: initialCat.id,
    description: typeof opts.description === "string" ? opts.description : "",
    hasCharacter,
    includeBuild: Boolean(hasCharacter && initialCat.defaultIncludeBuild),
    userToggledBuild: false,
    stripPersonal: true,
    downloaded: false,
    statusText: "",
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
