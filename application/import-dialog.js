let importDraft;
let libraryImportDraft = null;
let importRequest = 0;

function _isGmCharacterImportMode() {
  return typeof getAppMode === "function" && getAppMode() === "gm";
}

function importCheckbox(parent, key, text, checked = true) {
  const label = appendText(parent, "label", "");
  const input = appendText(label, "input", "");
  input.type = "checkbox";
  input.name = key;
  input.checked = Boolean(checked);
  appendText(label, "span", text);
  return input;
}

function renderImport(draft) {
  libraryImportDraft = null;
  const importDialog = getElementById("importDialog");
  const {profile, session} = draft.character;
  const root = getElementById("importReview");
  root.replaceChildren();
  const gmMode = _isGmCharacterImportMode();
  const activeEnc = gmMode && typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  const hasCurrent = Boolean(app.character);
  getElementById("importTitle").textContent = gmMode ? "Import character" : (hasCurrent ? "Import character" : "Review character import");
  const current = app.character?.profile;
  let newSlotCheck = null;
  if (gmMode) {
    if (activeEnc) {
      const addEncCheck = importCheckbox(root, "addToEncounter", "Also add to active encounter (" + activeEnc.name + ")", true);
      addEncCheck.id = "importAddToEncounter";
      const gmNote = appendText(root, "p", "Saves to your local character library and stays in GM Mode.");
      gmNote.className = "muted";
      const syncGmBtn = () => {
        getElementById("confirmImport").textContent = addEncCheck.checked ? "Import & add to encounter" : "Import to library";
      };
      addEncCheck.addEventListener("change", syncGmBtn);
      syncGmBtn();
    } else {
      const gmNote = appendText(root, "p", "Saves to your local character library and stays in GM Mode.");
      gmNote.className = "muted";
      getElementById("confirmImport").textContent = "Import to library";
    }
  } else if (current) {
    const curSub = typeof formatCharacterSlotSubtitle === "function"
      ? formatCharacterSlotSubtitle(app.character)
      : (current.level ? "Level " + current.level : "");
    appendText(root, "p", "Currently open: " + (current.name || "Unnamed character") + (curSub ? " · " + curSub : ""));
    newSlotCheck = importCheckbox(root, "saveAsNewSlot", "Save as a new character slot (keep " + current.name + ")", true);
    const modeNote = appendText(root, "p", "");
    modeNote.className = "muted";
    const syncImportMode = () => {
      const asNew = Boolean(newSlotCheck?.checked);
      if (asNew) {
        modeNote.className = "muted";
        modeNote.textContent = "Adds this character as a separate local slot so you can switch between them anytime.";
        getElementById("confirmImport").textContent = "Import as new character";
      } else if (profile.level < current.level && (current.id === profile.id || current.name === profile.name)) {
        modeNote.className = "importWarning";
        modeNote.textContent = "This export is from an earlier level. Replacing the active slot loads the export’s HP, resources, equipment, and choices.";
        getElementById("confirmImport").textContent = "Replace active character";
      } else {
        modeNote.className = "muted";
        modeNote.textContent = "Replaces the active character slot with this export.";
        getElementById("confirmImport").textContent = "Replace active character";
      }
    };
    newSlotCheck.addEventListener("change", syncImportMode);
    syncImportMode();
  }
  const previewApproaches = {...(session.approaches || {}), ...(draft.suggestedApproaches || {})};
  const previewSessionForPowers = {...session, approach: draft.suggestedApproach || session.approach, approaches: previewApproaches};
  const csPreview = typeof castingStats === "function" ? castingStats(profile, previewSessionForPowers) : null;
  const fmtPowerCap = (used, cap, bonus, label) => {
    if (cap > 0) {
      const bonusTxt = bonus > 0 ? " (+" + bonus + " bonus)" : "";
      const diffTxt = used < cap ? " — add " + (cap - used) : (used > cap ? " — remove " + (used - cap) : "");
      return used + "/" + cap + " " + label + bonusTxt + diffTxt;
    }
    return used + bonus > 0 ? (used + bonus) + " " + label : "";
  };
  const powerFactParts = csPreview
    ? [
        fmtPowerCap(csPreview.forceKnownUsed || 0, csPreview.forceKnownCap || 0, csPreview.forceBonusKnown || 0, "Force"),
        fmtPowerCap(csPreview.techKnownUsed || 0, csPreview.techKnownCap || 0, csPreview.techBonusKnown || 0, "Tech")
      ].filter(Boolean)
    : [];
  const selections = session.feats.map(feat => feat.name);
  const hpText = session.hp + " / " + hitPointMaximum(profile, session) + " HP" +
    (session.temp ? " (+" + session.temp + " temp)" : "");
  const facts = [
    ["Character", profile.name],
    ["Class", Array.isArray(profile.classes) && profile.classes.length > 1
      ? profile.classes.map(c => c.name + " " + c.levels).join(" / ") + " (Level " + profile.level + ")"
      : ("Level " + profile.level + " " + profile.className)],
    ["Species", profile.species],
    ["Hit Points", hpText],
    ["Powers", powerFactParts.join(" · ") || "None"],
    ["Export", profile.filename + " (v" + profile.version + ")"],
    ["Feats", selections.length ? selections.join(" · ") : ""]
  ].filter(([, v]) => Boolean(v));
  const dl = appendText(root, "dl", "");
  dl.className = "infoFacts";
  for (const [k, v] of facts) {
    const pair = appendText(dl, "div", "");
    if (k === "Feats" || String(v).length > 34) pair.className = "is-wide";
    appendText(pair, "dt", k);
    appendText(pair, "dd", v);
  }
  if (profile.maneuvers?.length) appendText(root, "p", profile.maneuvers.length + " maneuver" + (profile.maneuvers.length === 1 ? "" : "s") + " imported").className = "muted";
  if (profile.dewback?.length) appendText(root, "p", "Dewback’s Instinct: " + profile.dewback.join(", ")).className = "muted";
  if (session.temp > 0) {
    const srcWrap = appendText(root, "label", "Temporary HP source ");
    const srcInput = document.createElement("input");
    srcInput.type = "text";
    srcInput.name = "tempSource";
    srcInput.maxLength = 60;
    srcInput.value = draft.suggestedTempSource || "";
    srcInput.placeholder = "Optional (e.g. Fanatic)";
    srcWrap.append(srcInput);
  }
  let approach;
  const suggestedArchEntries = Object.entries(draft.suggestedApproaches || {}).filter(([, v]) => Boolean(v));
  if (suggestedArchEntries.length > 1) {
    const summary = suggestedArchEntries.map(([c, a]) => a + " (" + c + ")").join(", ");
    approach = importCheckbox(root, "approach", "Use " + summary + " (detected archetypes)");
  } else if (draft.suggestedApproach || suggestedArchEntries.length === 1) {
    const labelArch = draft.suggestedApproach || suggestedArchEntries[0][1];
    approach = importCheckbox(root, "approach", "Use " + labelArch + " (detected from custom features)");
  }
  if (Object.keys(draft.suggestions || {}).length) {
    const group = appendText(root, "fieldset", "");
    appendText(group, "legend", "Carry over uses recorded in the notes");
    for (const [key, value] of Object.entries(draft.suggestions)) {
      const meta = draft.suggestionMeta && draft.suggestionMeta[key];
      const label = (meta && meta.label) || key;
      const carry = importCheckbox(group, key, label + " · " + value + " use" + (value === 1 ? "" : "s") + " spent");
      if ((meta?.requiresApproach || key === "frenzy") && approach) {
        carry.disabled = !approach.checked;
        approach.addEventListener("change", () => { carry.disabled = !approach.checked; });
      }
    }
  }
  const previewSession = {...session, approach: draft.suggestedApproach || session.approach, approaches: previewApproaches};
  const rawTweaks = Array.isArray(draft.importTweaks) ? draft.importTweaks : (Array.isArray(session.importTweaks) ? session.importTweaks : []);
  const analyzedTweaks = (rawTweaks.length && typeof analyzeImportTweaks === "function")
    ? analyzeImportTweaks(profile, previewSession, rawTweaks)
    : rawTweaks;
  if (analyzedTweaks.length) {
    const twGroup = appendText(root, "fieldset", "");
    twGroup.className = "importTweakSection";
    appendText(twGroup, "legend", "Imported website tweaks (" + analyzedTweaks.length + ")");
    appendText(twGroup, "p", "Choose Keep or Remove for each modifier, or leave on Later to review in Setup.").className = "muted importTweakIntro";
    for (const tw of analyzedTweaks) {
      const isWarn = tw.matchKind === "already_calculated" || tw.matchKind === "possible_rule_match";
      const card = appendText(twGroup, "div", "");
      card.className = "importTweakCard" + (isWarn ? " is-warn" : "");
      card.dataset.tweakId = tw.id;
      card.dataset.matchKind = tw.matchKind || "manual";
      const head = appendText(card, "div", "");
      head.className = "importTweakHead";
      appendText(head, "strong", tw.label || tw.target || tw.id);
      const badgeTxt = tw.matchKind === "already_calculated"
        ? "Already calculated"
        : tw.matchKind === "possible_rule_match"
          ? "Matches feature"
          : "Custom modifier";
      const badge = appendText(head, "span", badgeTxt);
      badge.className = "importTweakBadge " + (isWarn ? "is-warn" : "is-custom");
      appendText(card, "p", tw.matchSummary || ("Imported website modifier (" + (tw.label || tw.target || tw.id) + ").")).className = "muted importTweakSummary";
      const choicesWrap = appendText(card, "div", "");
      choicesWrap.className = "importTweakChoices";
      choicesWrap.setAttribute("role", "radiogroup");
      choicesWrap.setAttribute("aria-label", "Decision for " + (tw.label || tw.target || tw.id));
      const initialVal = (tw.status === "kept" || tw.status === "removed") ? tw.status : "pending";
      const opts = [
        ["kept", "Keep"],
        ["removed", "Remove"],
        ["pending", "Later"]
      ];
      for (const [val, lbl] of opts) {
        const optLbl = appendText(choicesWrap, "label", "");
        optLbl.className = "importTweakOption" + (val === "removed" ? " is-remove" : val === "kept" ? " is-keep" : "");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "tweakDecision:" + tw.id;
        radio.value = val;
        radio.checked = initialVal === val;
        optLbl.append(radio);
        appendText(optLbl, "span", lbl);
      }
    }
  }
  if (typeof auditCharacterCompleteness === "function") {
    const auditItems = auditCharacterCompleteness(profile, previewSession, {suggestedApproach: draft.suggestedApproach})
      .filter(it => it.severity !== "info" && it.kind !== "importTweak");
    if (auditItems.length) {
      const box = appendText(root, "div", "");
      box.className = "importAuditPreview";
      appendText(box, "strong", "Missing features & choices (" + auditItems.length + ")");
      const ul = appendText(box, "ul", "");
      for (const it of auditItems.slice(0, 6)) {
        appendText(ul, "li", it.title);
      }
      if (auditItems.length > 6) {
        appendText(ul, "li", "…and " + (auditItems.length - 6) + " more");
      }
      appendText(box, "p", "You can populate these right after importing.").className = "muted";
    }
  }
  for (const warning of profile.warnings || []) appendText(root, "p", warning).className = "importWarning";
  if (!gmMode && !hasCurrent) getElementById("confirmImport").textContent = "Import character";
  importDialog._submitted = false;
  importDialog._trigger = draft._gmTrigger || ((document.activeElement && document.activeElement !== document.body)
    ? document.activeElement
    : (gmMode
      ? (getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"))
      : (app.character ? getElementById("sheetMenuBtn") : getElementById("emptyImportBtn"))));
  importDialog.showModal();
  getElementById("cancelImport").focus();
}


function _formatLibPrefSummary(summary) {
  if (!summary?.hasPreferences) return "Not included";
  const themeObj = typeof BASE_THEMES !== "undefined" && Array.isArray(BASE_THEMES)
    ? BASE_THEMES.find(x => x && x.id === summary.preferenceTheme)
    : null;
  const t = themeObj?.label || summary.preferenceTheme || "Default";
  const rawFac = summary.preferenceFaction && summary.preferenceFaction !== "none" ? summary.preferenceFaction : "";
  const facObj = rawFac && typeof FACTION_SKINS !== "undefined" && Array.isArray(FACTION_SKINS)
    ? FACTION_SKINS.find(x => x && x.id === rawFac)
    : null;
  const facLabel = facObj?.label || rawFac;
  return facLabel ? (t + " theme · " + facLabel + " palette") : (t + " theme");
}

function _formatLibNamespacesSummary(summary) {
  const entries = Object.values(summary?.namespaces || {}).filter(ns => ns && ns.registered);
  if (!entries.length) return "None";
  return entries.map(ns => {
    if (ns.key === "gmEncounters" && Number.isFinite(Number(ns.encounterCount))) {
      return ns.label + " (" + ns.encounterCount + ")";
    }
    return ns.label;
  }).join(" · ");
}

function renderFullLibraryImport(libDraft) {
  const importDialog = getElementById("importDialog");
  const root = getElementById("importReview");
  const parsed = libDraft.parsed;
  const summary = parsed.summary || {};
  const gmMode = _isGmCharacterImportMode();
  root.replaceChildren();
  getElementById("importTitle").textContent = "Restore full library";

  const curSlots = Array.isArray(app.slots) ? app.slots.length : 0;
  const introText = curSlots > 0
    ? ("Review this full library backup before restoring. Current local library has " + curSlots + " saved slot" + (curSlots === 1 ? "" : "s") + ".")
    : "Review this full library backup before restoring to your local library.";
  const intro = appendText(root, "p", introText);
  intro.className = "muted importLibIntro";

  const exportMetaParts = [libDraft.filename || "Full library backup"];
  if (summary.appVersion) exportMetaParts.push(summary.appVersion);
  if (summary.exportedAt) exportMetaParts.push(String(summary.exportedAt).slice(0, 10));

  const facts = [
    ["Backup", exportMetaParts.join(" · ")],
    ["Characters (PCs)", String(summary.pcCount || 0)],
    ["Companions", String(summary.companionCount || 0)],
    ["Custom statblocks", String(summary.customStatblockCount || 0)],
    ["GM encounters", String(summary.encounterCount || 0)],
    ["Preferences", _formatLibPrefSummary(summary)],
    ["Namespaces", _formatLibNamespacesSummary(summary)]
  ];
  const dl = appendText(root, "dl", "");
  dl.className = "infoFacts";
  dl.id = "importLibSummaryFacts";
  for (const [k, v] of facts) {
    const pair = appendText(dl, "div", "");
    if (k === "Backup" || k === "Namespaces" || String(v).length > 34) pair.className = "is-wide";
    appendText(pair, "dt", k);
    appendText(pair, "dd", v);
  }

  if (summary.excludedCatalogCount > 0) {
    const exNote = appendText(root, "p", "Excluded " + summary.excludedCatalogCount + " read-only catalog statblock entr" + (summary.excludedCatalogCount === 1 ? "y" : "ies") + ".");
    exNote.className = "muted importLibMetaNote";
  }
  const skippedNs = Object.values(summary.namespaces || {}).filter(ns => ns && !ns.registered);
  if (skippedNs.length) {
    const skNote = appendText(root, "p", "Unregistered backup modules skipped: " + skippedNs.map(ns => ns.label || ns.key).join(", ") + ".");
    skNote.className = "muted importLibMetaNote";
  }

  const modeWrap = appendText(root, "div", "");
  modeWrap.className = "importLibModeWrap";
  const modeLbl = appendText(modeWrap, "p", "Restore mode");
  modeLbl.className = "importLibModeLabel";
  modeLbl.id = "importLibModeLabel";

  const modeInput = document.createElement("input");
  modeInput.type = "hidden";
  modeInput.name = "libraryMode";
  modeInput.id = "importLibraryModeInput";
  modeInput.value = "merge";
  modeWrap.append(modeInput);

  const modeGroup = appendText(modeWrap, "div", "");
  modeGroup.className = "importLibModeGroup";
  modeGroup.id = "importLibModeGroup";
  modeGroup.setAttribute("role", "radiogroup");
  modeGroup.setAttribute("aria-labelledby", "importLibModeLabel");

  const mergeBtn = appendText(modeGroup, "button", "Merge with current library");
  mergeBtn.type = "button";
  mergeBtn.id = "importLibModeMergeBtn";
  mergeBtn.className = "importLibModeBtn is-active";
  mergeBtn.dataset.libMode = "merge";
  mergeBtn.setAttribute("role", "radio");
  mergeBtn.setAttribute("aria-checked", "true");
  mergeBtn.tabIndex = 0;

  const replaceBtn = appendText(modeGroup, "button", "Replace current library");
  replaceBtn.type = "button";
  replaceBtn.id = "importLibModeReplaceBtn";
  replaceBtn.className = "importLibModeBtn";
  replaceBtn.dataset.libMode = "replace";
  replaceBtn.setAttribute("role", "radio");
  replaceBtn.setAttribute("aria-checked", "false");
  replaceBtn.tabIndex = -1;

  const modeDesc = appendText(modeWrap, "p", "");
  modeDesc.id = "importLibModeDesc";
  modeDesc.className = "muted importLibModeDesc";

  let prefsCheck = null;
  let prefsTouched = false;
  if (summary.hasPreferences) {
    prefsCheck = importCheckbox(root, "importPreferences", "Restore global theme & display preferences (" + _formatLibPrefSummary(summary) + ")", false);
    prefsCheck.id = "importLibPrefsCheck";
    prefsCheck.addEventListener("change", () => { prefsTouched = true; });
  }

  const syncMode = mode => {
    const isReplace = mode === "replace";
    modeInput.value = isReplace ? "replace" : "merge";
    mergeBtn.classList.toggle("is-active", !isReplace);
    mergeBtn.setAttribute("aria-checked", String(!isReplace));
    mergeBtn.tabIndex = isReplace ? -1 : 0;
    replaceBtn.classList.toggle("is-active", isReplace);
    replaceBtn.setAttribute("aria-checked", String(isReplace));
    replaceBtn.tabIndex = isReplace ? 0 : -1;
    if (isReplace) {
      modeDesc.className = "importWarning importLibModeDesc";
      modeDesc.textContent = "Replaces all current local characters, custom statblocks, and GM encounters with this backup. You can undo immediately after restoring.";
      getElementById("confirmImport").textContent = "Replace library";
    } else {
      modeDesc.className = "muted importLibModeDesc";
      modeDesc.textContent = "Keeps your existing characters, statblocks, and GM encounters, adding imported items with safe ID and name deduplication.";
      getElementById("confirmImport").textContent = "Merge library";
    }
    if (prefsCheck && !prefsTouched) prefsCheck.checked = isReplace;
  };

  const modeBtns = [mergeBtn, replaceBtn];
  for (const b of modeBtns) {
    b.addEventListener("click", () => syncMode(b.dataset.libMode));
    b.addEventListener("keydown", ev => {
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown" || ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        ev.preventDefault();
        const next = b === mergeBtn ? replaceBtn : mergeBtn;
        syncMode(next.dataset.libMode);
        next.focus();
      }
    });
  }
  syncMode("merge");

  importDialog._submitted = false;
  importDialog._trigger = libDraft._gmTrigger || ((document.activeElement && document.activeElement !== document.body)
    ? document.activeElement
    : (gmMode
      ? (getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"))
      : (app.character ? getElementById("sheetMenuBtn") : getElementById("emptyImportBtn"))));
  importDialog.showModal();
  getElementById("cancelImport").focus();
}

async function onImportFile(event) {
  const file = event.target.files[0];
  const gmTrigger = event.target?._gmImportTrigger || null;
  if (event.target) event.target._gmImportTrigger = null;
  event.target.value = "";
  if (!file) return;
  const request = ++importRequest;
  const error = getElementById("loadError");
  error.hidden = true;
  const gmMode = _isGmCharacterImportMode();
  try {
    if (file.size > 25_000_000) throw new Error("Choose a JSON file under 25 MB.");
    const value = await file.text();
    if (request !== importRequest) return;
    const parsedJson = JSON.parse(value.replace(/^\uFEFF/, ""));
    if (parsedJson?.format === "sw5e-character-viewer-library") {
      if (typeof parseFullLibraryBackupImport !== "function") throw new Error("Full library import is unavailable.");
      const parsedLib = parseFullLibraryBackupImport(parsedJson);
      if (!parsedLib.ok) throw new Error(parsedLib.error || "This full library backup could not be read.");
      libraryImportDraft = { parsed: parsedLib, filename: file.name, _gmTrigger: gmTrigger };
      importDraft = null;
      renderFullLibraryImport(libraryImportDraft);
      return;
    }
    if (parsedJson?.format === "sw5e-character-viewer-backup" && parsedJson.character?.profile && parsedJson.character?.session) {
      const restored = normalizeLoadedCharacter(parsedJson.character);
      if (!restored) throw new Error("This backup file could not be restored.");
      if (gmMode && typeof createCharacterSlot === "function") {
        const rec = createCharacterSlot(restored, { activate: false, render: false });
        let addRes = { added: null, encounterName: "" };
        if (rec && typeof addImportedCharacterSlotToGmEncounter === "function") {
          addRes = addImportedCharacterSlotToGmEncounter(rec);
        }
        const label = restored.profile.name || file.name;
        const msg = addRes.added
          ? ("Imported " + label + " and added to " + (addRes.encounterName || "encounter") + ".")
          : ("Imported " + label + " to library.");
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(msg);
        if (typeof restoreDialogFocus === "function") {
          restoreDialogFocus(gmTrigger, getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"));
        }
        return;
      }
      if (typeof createCharacterSlot === "function" && app.character) {
        createCharacterSlot(restored, { activate: true, notice: "Imported backup into new slot: " + (restored.profile.name || file.name) });
      } else if (typeof createCharacterSlot === "function") {
        createCharacterSlot(restored, { activate: true, notice: "Restored backup: " + (restored.profile.name || file.name) });
      } else {
        transact("Restored backup: " + (restored.profile.name || file.name), () => restored);
      }
      getElementById("characterName").focus();
      return;
    }
    importDraft = readWebsiteExport(parsedJson, file.name);
    if (gmTrigger) importDraft._gmTrigger = gmTrigger;
    renderImport(importDraft);
  } catch (failure) {
    if (request !== importRequest) return;
    error.textContent = failure instanceof SyntaxError ? "This file could not be read as JSON." : failure.message;
    error.hidden = false;
  }
}

function wireImportDialog() {
  if (wireImportDialog._wired) return;
  wireImportDialog._wired = true;
  const importDialog = getElementById("importDialog");
  wireDialogDismissal(importDialog, getElementById("closeImport"));
  importDialog.addEventListener("close", () => {
    const submitted = Boolean(importDialog._submitted);
    const trig = importDialog._trigger;
    importDialog._submitted = false;
    importDialog._trigger = null;
    if (!submitted) libraryImportDraft = null;
    if (!submitted && typeof restoreDialogFocus === "function") {
      const fallback = _isGmCharacterImportMode()
        ? (getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"))
        : (app.character ? getElementById("sheetMenuBtn") : getElementById("emptyImportBtn"));
      restoreDialogFocus(trig, fallback);
    }
  });
  getElementById("cancelImport")?.addEventListener("click", () => importDialog.close());
  const impBtn = getElementById("importButton");
  if (impBtn && !impBtn._sw5eImportWired) {
    impBtn._sw5eImportWired = true;
    impBtn.addEventListener("click", () => getElementById("characterFile").click());
  }
  getElementById("characterFile").addEventListener("change", onImportFile);
  getElementById("importForm").addEventListener("submit", event => {
    event.preventDefault();
    const choices = Object.fromEntries(new FormData(event.target));
    const gmMode = _isGmCharacterImportMode();
    const origTrig = importDialog._trigger || null;
    if (libraryImportDraft) {
      const activeLibDraft = libraryImportDraft;
      libraryImportDraft = null;
      const libMode = choices.libraryMode === "replace" ? "replace" : "merge";
      const importPreferences = Boolean(choices.importPreferences);
      importDialog._submitted = true;
      importDialog.close();
      const libSum = activeLibDraft.parsed.summary || {};
      const slotCnt = libSum.slotCount || 0;
      const encCnt = libSum.encounterCount || 0;
      const encPart = encCnt > 0 ? (", " + encCnt + " GM encounter" + (encCnt === 1 ? "" : "s")) : "";
      const libNotice = libMode === "replace"
        ? ("Replaced library (" + slotCnt + " slot" + (slotCnt === 1 ? "" : "s") + encPart + ").")
        : ("Merged " + slotCnt + " slot" + (slotCnt === 1 ? "" : "s") + " into library" + (encPart ? " (" + encPart.slice(2) + ")" : "") + ".");
      const res = typeof importFullLibraryJSON === "function"
        ? importFullLibraryJSON(activeLibDraft.parsed.payload, { mode: libMode, importPreferences, notice: libNotice })
        : { ok: false, error: "Full library import is unavailable." };
      if (!res || !res.ok) {
        const error = getElementById("loadError");
        if (error) {
          error.textContent = res?.error || "Could not restore full library backup.";
          error.hidden = false;
        }
        return;
      }
      if (gmMode) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof restoreDialogFocus === "function") {
          restoreDialogFocus(origTrig, getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"));
        }
        return;
      }
      if (app.character) {
        getElementById("characterName")?.focus();
      } else if (typeof restoreDialogFocus === "function") {
        restoreDialogFocus(origTrig, getElementById("emptyImportBtn"));
      }
      return;
    }
    const hasCurrent = Boolean(app.character);
    const asNewSlot = gmMode || !hasCurrent || Boolean(choices.saveAsNewSlot);
    importDialog._submitted = true;
    importDialog.close();
    const imported = confirmWebsiteImport(importDraft, choices);
    if (gmMode && typeof createCharacterSlot === "function") {
      const rec = createCharacterSlot(imported, { activate: false, render: false });
      let addRes = { added: null, encounterName: "" };
      if (choices.addToEncounter && rec && typeof addImportedCharacterSlotToGmEncounter === "function") {
        addRes = addImportedCharacterSlotToGmEncounter(rec);
      }
      const msg = addRes.added
        ? ("Imported " + imported.profile.name + " and added to " + (addRes.encounterName || "encounter") + ".")
        : ("Imported " + imported.profile.name + " to library.");
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(msg);
      if (typeof restoreDialogFocus === "function") {
        restoreDialogFocus(origTrig, getElementById("gmImportCharacterBtn") || getElementById("modeGmBtn"));
      }
      return;
    }
    if (asNewSlot && typeof createCharacterSlot === "function") {
      createCharacterSlot(imported, {
        activate: true,
        notice: "Imported " + imported.profile.name
      });
    } else {
      transact((hasCurrent ? "Replaced character with " : "Imported ") + imported.profile.name,
        () => imported);
    }
    const pendingAudit = typeof auditCharacterCompleteness === "function"
      ? auditCharacterCompleteness(app.character.profile, app.character.session).filter(it => it.severity !== "info")
      : [];
    if (pendingAudit.length && typeof openCharacterAuditModal === "function") {
      openCharacterAuditModal(getElementById("setupAuditBtn") || getElementById("characterName"));
    } else {
      getElementById("characterName").focus();
    }
  });
}
