
const _lazyScriptPromises = Object.create(null);
function loadLazyScript(src) {
  if (_lazyScriptPromises[src]) return _lazyScriptPromises[src];
  if (typeof window !== "undefined" && window.__SW5E_LAZY_SCRIPTS__ && typeof window.__SW5E_LAZY_SCRIPTS__[src] === "string") {
    _lazyScriptPromises[src] = Promise.resolve().then(() => {
      const s = document.createElement("script");
      s.textContent = window.__SW5E_LAZY_SCRIPTS__[src];
      document.body.appendChild(s);
    });
    return _lazyScriptPromises[src];
  }
  _lazyScriptPromises[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      delete _lazyScriptPromises[src];
      reject(new Error("Failed to load " + src));
    };
    document.body.appendChild(s);
  });
  return _lazyScriptPromises[src];
}

function openGlobalSearch(trigger = null) {
  const trig = trigger || document.activeElement || null;
  if (typeof openGlobalSearchModal === "function") {
    openGlobalSearchModal(trig);
    return Promise.resolve();
  }
  return loadLazyScript("application/global-search.js")
    .then(() => {
      if (typeof openGlobalSearchModal === "function") openGlobalSearchModal(trig);
    })
    .catch(() => {
      notice = "Could not load Global Search module.";
      render();
    });
}

function loadSpeciesFlavorCatalog() {
  if (typeof SW5E_SPECIES_FLAVOR !== "undefined") return Promise.resolve();
  return loadLazyScript("catalogs/species-flavor.js").catch(() => {});
}

function openCharacterCreatorShell(trigger = null) {
  const trig = trigger || document.activeElement || null;
  if (typeof openCharacterCreator === "function") {
    if (typeof SW5E_SPECIES_FLAVOR === "undefined") {
      return loadSpeciesFlavorCatalog().then(() => openCharacterCreator(trig));
    }
    openCharacterCreator(trig);
    return Promise.resolve();
  }
  return Promise.all([
    loadLazyScript("application/creator.js"),
    loadSpeciesFlavorCatalog()
  ])
    .then(() => {
      if (typeof openCharacterCreator === "function") openCharacterCreator(trig);
    })
    .catch(() => {
      notice = "Could not load Character Creator module.";
      render();
    });
}

function openStatblockImportShell(trigger = null, opts = {}) {
  const trig = trigger || document.activeElement || null;
  if (typeof openStatblockImportModal === "function") {
    openStatblockImportModal(trig, opts);
    return Promise.resolve();
  }
  return loadLazyScript("application/importers/statblock-importer.js")
    .then(() => {
      if (typeof openStatblockImportModal === "function") openStatblockImportModal(trig, opts);
    })
    .catch(() => {
      notice = "Could not load Statblock Importer module.";
      render();
    });
}

function openStatblockBrowserShell(trigger = null, opts = {}) {
  const trig = trigger || document.activeElement || null;
  if (typeof openStatblockBrowserModal === "function" && typeof SW5E_STATBLOCKS !== "undefined") {
    openStatblockBrowserModal(trig, opts);
    return Promise.resolve();
  }
  return Promise.all([
    typeof SW5E_STATBLOCKS !== "undefined" ? Promise.resolve() : loadLazyScript("catalogs/statblocks.js"),
    typeof openStatblockBrowserModal === "function" ? Promise.resolve() : loadLazyScript("application/statblock-browser.js")
  ])
    .then(() => {
      if (typeof openStatblockBrowserModal === "function") openStatblockBrowserModal(trig, opts);
    })
    .catch(() => {
      notice = "Could not load Statblock Library module.";
      render();
    });
}

function openCompanionsShell(trigger = null, opts = {}) {
  if (!app.character || app.character.profile?.isStatblock) return Promise.resolve();
  const trig = trigger || document.activeElement || null;
  if (typeof openCompanionsModal === "function") {
    openCompanionsModal(trig, opts);
    return Promise.resolve();
  }
  return loadLazyScript("application/companions.js")
    .then(() => {
      if (typeof openCompanionsModal === "function") openCompanionsModal(trig, opts);
    })
    .catch(() => {
      notice = "Could not load Companions module.";
      render();
    });
}

function openStatblockCreatorShell(trigger = null, opts = {}) {
  const trig = trigger || document.activeElement || null;
  if (typeof openStatblockCreatorModal === "function") {
    openStatblockCreatorModal(trig, opts);
    return Promise.resolve();
  }
  return loadLazyScript("application/statblock-creator.js")
    .then(() => {
      if (typeof openStatblockCreatorModal === "function") openStatblockCreatorModal(trig, opts);
    })
    .catch(() => {
      notice = "Could not load Statblock Creator module.";
      render();
    });
}

let _appearanceLoadPromise = null;
function openAppearanceShell(trigger) {
  const trig = trigger || document.activeElement || null;
  if (typeof openAppearanceModal === "function") {
    openAppearanceModal(trig);
    return Promise.resolve();
  }
  if (_appearanceLoadPromise) return _appearanceLoadPromise;
  _appearanceLoadPromise = loadLazyScript("application/appearance.js")
    .then(() => {
      if (typeof openAppearanceModal === "function") openAppearanceModal(trig);
    })
    .catch(() => {
      notice = "Unable to load Appearance picker offline.";
      render();
    })
    .finally(() => { _appearanceLoadPromise = null; });
  return _appearanceLoadPromise;
}

let _aboutLoadPromise = null;
function openAboutShell(trigger) {
  const trig = trigger || document.activeElement || null;
  if (typeof openAboutModal === "function") {
    openAboutModal(trig);
    return Promise.resolve();
  }
  if (_aboutLoadPromise) return _aboutLoadPromise;
  _aboutLoadPromise = loadLazyScript("application/about.js")
    .then(() => {
      if (typeof openAboutModal === "function") openAboutModal(trig);
    })
    .catch(() => {
      notice = "Unable to load About & credits offline.";
      render();
    })
    .finally(() => { _aboutLoadPromise = null; });
  return _aboutLoadPromise;
}

let _feedbackLoadPromise = null;
function openFeedbackShell(trigger, opts = {}) {
  const trig = trigger || document.activeElement || null;
  if (typeof openFeedbackModal === "function") {
    openFeedbackModal(trig, opts);
    return Promise.resolve();
  }
  if (_feedbackLoadPromise) return _feedbackLoadPromise;
  _feedbackLoadPromise = loadLazyScript("application/feedback.js")
    .then(() => {
      if (typeof openFeedbackModal === "function") openFeedbackModal(trig, opts);
    })
    .catch(() => {
      notice = "Unable to load Send Feedback offline.";
      render();
    })
    .finally(() => { _feedbackLoadPromise = null; });
  return _feedbackLoadPromise;
}

function setBaseTheme(themeId) {
  const fallbackTheme = typeof DEFAULT_BASE_THEME === "string" ? DEFAULT_BASE_THEME : "starfield";
  const nextTheme = typeof normalizeBaseTheme === "function"
    ? normalizeBaseTheme(themeId, Boolean(app.light))
    : (themeId === "light" ? "light" : fallbackTheme);
  app.theme = nextTheme;
  app.light = nextTheme === "light";
  save();
  render();
}

let _holoPhaseSeed = null;
function syncHolopadPhaseSeed(baseTheme) {
  const rootStyle = document.documentElement && document.documentElement.style;
  if (!rootStyle) return;
  if (baseTheme === "holopad") {
    if (!_holoPhaseSeed) {
      _holoPhaseSeed = {
        drift: `-${(Math.random() * 37).toFixed(2)}s`,
        flicker: `-${(Math.random() * 23).toFixed(2)}s`
      };
    }
    rootStyle.setProperty("--holo-drift-delay", _holoPhaseSeed.drift);
    rootStyle.setProperty("--holo-flicker-delay", _holoPhaseSeed.flicker);
  } else {
    rootStyle.removeProperty("--holo-drift-delay");
    rootStyle.removeProperty("--holo-flicker-delay");
  }
}

function applyThemeAttributes() {
  const fallbackTheme = typeof DEFAULT_BASE_THEME === "string" ? DEFAULT_BASE_THEME : "starfield";
  const baseTheme = typeof normalizeBaseTheme === "function"
    ? normalizeBaseTheme(app.theme, Boolean(app.light))
    : (app.light ? "light" : fallbackTheme);
  const isLight = baseTheme === "light";
  app.theme = baseTheme;
  app.light = isLight;
  document.documentElement.setAttribute("data-theme", baseTheme);
  document.body.setAttribute("data-theme", baseTheme);
  document.body.classList.toggle("light", isLight);
  const faction = app.character && typeof normalizeFactionSkin === "function"
    ? normalizeFactionSkin(app.character.session?.faction)
    : "";
  if (faction) {
    document.documentElement.setAttribute("data-faction", faction);
    document.body.setAttribute("data-faction", faction);
  } else {
    document.documentElement.removeAttribute("data-faction");
    document.body.removeAttribute("data-faction");
  }
  const uiDec = app.character && typeof normalizeUiDecorators === "function"
    ? normalizeUiDecorators(app.character.session?.uiDecorators)
    : { headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  if (uiDec.headerAccent && uiDec.headerAccent !== "none") {
    document.documentElement.setAttribute("data-header-decorator", uiDec.headerAccent);
    document.body.setAttribute("data-header-decorator", uiDec.headerAccent);
  } else {
    document.documentElement.removeAttribute("data-header-decorator");
    document.body.removeAttribute("data-header-decorator");
  }
  if (uiDec.panelFlair && uiDec.panelFlair !== "none") {
    document.documentElement.setAttribute("data-panel-decorator", uiDec.panelFlair);
    document.body.setAttribute("data-panel-decorator", uiDec.panelFlair);
  } else {
    document.documentElement.removeAttribute("data-panel-decorator");
    document.body.removeAttribute("data-panel-decorator");
  }
  if (uiDec.portraitFrame && uiDec.portraitFrame !== "none") {
    document.documentElement.setAttribute("data-portrait-decorator", uiDec.portraitFrame);
    document.body.setAttribute("data-portrait-decorator", uiDec.portraitFrame);
  } else {
    document.documentElement.removeAttribute("data-portrait-decorator");
    document.body.removeAttribute("data-portrait-decorator");
  }
  syncFactionWatermark(faction);
  syncHeaderClassEmblem(uiDec.headerAccent);
  const themeBtn = getElementById("theme");
  const themeState = getElementById("themeState");
  if (themeBtn) themeBtn.setAttribute("aria-checked", String(!isLight));
  if (themeState) themeState.textContent = isLight ? "Off" : "On";
  syncHolopadPhaseSeed(baseTheme);
  syncStarfieldShell(baseTheme);
}

function syncFactionWatermark(faction) {
  const dashboard = getElementById("dashboard");
  let el = getElementById("factionWatermark");
  const meta = faction && typeof getFactionSkinById === "function"
    ? getFactionSkinById(faction)
    : null;
  if (!dashboard || !meta || !meta.id || !meta.ready || !meta.crestUrl) {
    if (el) {
      el.hidden = true;
      el.removeAttribute("data-faction-crest");
      if (typeof applySvgMaskIcon === "function") applySvgMaskIcon(el, "");
    }
    return;
  }
  if (!el) {
    el = document.createElement("span");
    el.id = "factionWatermark";
    el.className = "factionWatermark";
    el.setAttribute("aria-hidden", "true");
    dashboard.insertBefore(el, dashboard.firstChild);
  }
  el.hidden = false;
  if (el.dataset.factionCrest !== meta.id) {
    el.dataset.factionCrest = meta.id;
    if (typeof applySvgMaskIcon === "function") {
      applySvgMaskIcon(el, "./" + meta.crestUrl);
    }
    if (meta.aurebeshDecode && typeof triggerAurebeshDecodeFlash === "function") {
      const sub = getElementById("characterSubtitle");
      if (sub) triggerAurebeshDecodeFlash(sub, { cooldownMs: 0 });
    }
  }
}

const _CLASS_EMBLEM_SLOTS = Object.freeze([
  Object.freeze({ id: "topClassEmblem", cls: "swUiIcon topClassEmblem", anchorId: "characterName" }),
  Object.freeze({ id: "headerClassEmblem", cls: "swUiIcon headerClassEmblem", anchorId: "formTitle" }),
  Object.freeze({ id: "binderClassEmblem", cls: "swUiIcon binderClassEmblem", anchorId: "binderTitle" })
]);

function syncHeaderClassEmblem(headerAccent) {
  const preset = (headerAccent === "class-emblem" && app.character && typeof resolveClassThemePreset === "function")
    ? resolveClassThemePreset(app.character.profile, app.character.session)
    : null;
  for (const slot of _CLASS_EMBLEM_SLOTS) {
    const anchor = getElementById(slot.anchorId);
    const parent = anchor ? anchor.parentElement : null;
    let emblem = getElementById(slot.id);
    if (!parent || !preset || !preset.iconUrl) {
      if (emblem) {
        emblem.hidden = true;
        emblem.removeAttribute("data-class-emblem");
      }
      continue;
    }
    if (!emblem) {
      emblem = document.createElement("span");
      emblem.id = slot.id;
      emblem.className = slot.cls;
      emblem.setAttribute("aria-hidden", "true");
      parent.insertBefore(emblem, anchor);
    }
    emblem.hidden = false;
    if (emblem.dataset.classEmblem !== preset.id) {
      emblem.dataset.classEmblem = preset.id;
      if (typeof applySvgMaskIcon === "function") {
        applySvgMaskIcon(emblem, "./" + preset.iconUrl);
      }
    }
  }
}

const STARFIELD_BACKDROP_THEMES = Object.freeze({
  starfield: Object.freeze({ hyperspace: true }),
  holopad: Object.freeze({ hyperspace: false }),
  "ship-hud": Object.freeze({ hyperspace: true })
});

let _starfieldLoadPromise = null;
let _lastStarfieldSlotId = undefined;
function syncStarfieldShell(baseTheme) {
  const themeId = typeof baseTheme === "string" ? baseTheme : (baseTheme ? "starfield" : "");
  const cfg = STARFIELD_BACKDROP_THEMES[themeId] || null;
  const nextSlotId = app.activeSlotId || null;
  const switchedChar = _lastStarfieldSlotId !== undefined && nextSlotId && nextSlotId !== _lastStarfieldSlotId;
  _lastStarfieldSlotId = nextSlotId;
  if (!cfg) {
    if (typeof syncStarfieldTheme === "function") syncStarfieldTheme(false, { theme: themeId || "dark" });
    return Promise.resolve();
  }
  if (typeof syncStarfieldTheme === "function") {
    syncStarfieldTheme(true, { theme: themeId });
    if (cfg.hyperspace && switchedChar && typeof triggerStarfieldHyperspace === "function") triggerStarfieldHyperspace();
    return Promise.resolve();
  }
  if (_starfieldLoadPromise) return _starfieldLoadPromise;
  _starfieldLoadPromise = loadLazyScript("application/starfield.js")
    .then(() => {
      const liveTheme = document.documentElement.getAttribute("data-theme") || "";
      const liveCfg = STARFIELD_BACKDROP_THEMES[liveTheme] || null;
      if (typeof syncStarfieldTheme === "function") {
        syncStarfieldTheme(Boolean(liveCfg), { theme: liveTheme });
        if (liveCfg && liveCfg.hyperspace && switchedChar && typeof triggerStarfieldHyperspace === "function") {
          triggerStarfieldHyperspace();
        }
      }
    })
    .catch(() => {})
    .finally(() => { _starfieldLoadPromise = null; });
  return _starfieldLoadPromise;
}

function openLevelUpShell(trigger = null) {
  if (!app.character || app.character.profile?.isStatblock) return Promise.resolve();
  const trig = trigger || document.activeElement || null;
  if (typeof openCharacterLeveler === "function") {
    openCharacterLeveler(trig);
    return Promise.resolve();
  }
  return loadLazyScript("application/leveler.js")
    .then(() => {
      if (typeof openCharacterLeveler === "function") openCharacterLeveler(trig);
    })
    .catch(() => {
      notice = "Could not load Character Leveler module.";
      render();
    });
}

let _cmEditingSlotId = null;
let _cmConfirmDeleteId = null;

function _renderSlotRows(container, opts = {}) {
  if (!container) return;
  container.replaceChildren();
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  if (!slots.length) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted slotEmptyMsg";
    emptyMsg.textContent = "No saved local characters yet. Create a new character or import a JSON file to get started.";
    container.append(emptyMsg);
    return;
  }
  const inModal = Boolean(opts.inModal);
  for (const slot of slots) {
    const row = document.createElement("div");
    row.className = "item slotRow" + (slot.active ? " is-active-slot" : "");
    row.dataset.slotId = slot.id;

    if (_cmEditingSlotId === slot.id) {
      const form = document.createElement("form");
      form.className = "slotRenameForm";
      const input = document.createElement("input");
      input.type = "text";
      input.value = slot.name;
      input.maxLength = 100;
      input.setAttribute("aria-label", "New name for " + slot.name);
      input.required = true;
      const btnRow = document.createElement("div");
      btnRow.className = "rowActions";
      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "restPrimary";
      saveBtn.textContent = "Save";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.textContent = "Cancel";
      const cancelRename = () => {
        _cmEditingSlotId = null;
        if (inModal) renderCharacterManagerModal();
        else renderEmptySavedCharacters();
      };
      cancelBtn.addEventListener("click", cancelRename);
      input.addEventListener("keydown", ev => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          cancelRename();
        }
      });
      form.addEventListener("submit", ev => {
        ev.preventDefault();
        const nextName = input.value.trim();
        if (!nextName) return;
        _cmEditingSlotId = null;
        if (typeof renameCharacterSlot === "function") renameCharacterSlot(slot.id, nextName);
      });
      btnRow.append(saveBtn, cancelBtn);
      form.append(input, btnRow);
      row.append(form);
      container.append(row);
      queueMicrotask(() => { input.focus(); input.select(); });
      continue;
    }

    const leftBtn = document.createElement("button");
    leftBtn.type = "button";
    const portraitEl = (slot.portrait && typeof createPortraitElement === "function")
      ? createPortraitElement(slot.portrait, { variant: "slot", decorative: true })
      : null;
    leftBtn.className = "rowTrigger slotSelectTrigger" + (portraitEl ? " slotSelectTrigger--withPortrait" : "");
    leftBtn.addEventListener("click", () => {
      _cmEditingSlotId = null;
      _cmConfirmDeleteId = null;
      if (typeof switchCharacterSlot === "function") switchCharacterSlot(slot.id);
      if (inModal) getElementById("characterManagerModal")?.close();
    });
    const textWrap = document.createElement("span");
    textWrap.className = "slotTextWrap";
    const titleWrap = document.createElement("span");
    titleWrap.className = "slotTitleLine";
    const titleEl = document.createElement("strong");
    titleEl.textContent = slot.name;
    titleWrap.append(titleEl);
    if (slot.isStatblock) {
      const kindBadge = document.createElement("span");
      kindBadge.className = "slotKindPill";
      kindBadge.textContent = "Statblock";
      titleWrap.append(kindBadge);
    }
    if (slot.active) {
      const badge = document.createElement("span");
      badge.className = "slotActiveBadge";
      badge.textContent = "Active";
      titleWrap.append(badge);
    }
    const subEl = document.createElement("small");
    subEl.className = "muted";
    subEl.textContent = slot.subtitle || "Saved character";
    textWrap.append(titleWrap, subEl);
    if (portraitEl) leftBtn.append(portraitEl, textWrap);
    else leftBtn.append(textWrap);

    const actions = document.createElement("div");
    actions.className = "rowActions slotActions";

    if (_cmConfirmDeleteId === slot.id) {
      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "dangerBtn";
      confirmBtn.textContent = "Confirm delete";
      confirmBtn.addEventListener("click", () => {
        _cmConfirmDeleteId = null;
        if (typeof deleteCharacterSlot === "function") deleteCharacterSlot(slot.id);
      });
      const cancelDelBtn = document.createElement("button");
      cancelDelBtn.type = "button";
      cancelDelBtn.textContent = "Cancel";
      cancelDelBtn.addEventListener("click", () => {
        _cmConfirmDeleteId = null;
        if (inModal) renderCharacterManagerModal();
        else renderEmptySavedCharacters();
      });
      actions.append(confirmBtn, cancelDelBtn);
    } else {
      if (!slot.active) {
        const openBtn = document.createElement("button");
        openBtn.type = "button";
        openBtn.className = "restPrimary";
        openBtn.textContent = inModal ? "Switch" : "Open";
        openBtn.addEventListener("click", () => {
          _cmEditingSlotId = null;
          _cmConfirmDeleteId = null;
          if (typeof switchCharacterSlot === "function") switchCharacterSlot(slot.id);
          if (inModal) getElementById("characterManagerModal")?.close();
        });
        actions.append(openBtn);
      }
      const renameBtn = document.createElement("button");
      renameBtn.type = "button";
      renameBtn.textContent = "Rename";
      renameBtn.addEventListener("click", () => {
        _cmConfirmDeleteId = null;
        _cmEditingSlotId = slot.id;
        if (inModal) renderCharacterManagerModal();
        else renderEmptySavedCharacters();
      });
      const dupBtn = document.createElement("button");
      dupBtn.type = "button";
      dupBtn.textContent = "Duplicate";
      dupBtn.addEventListener("click", () => {
        _cmEditingSlotId = null;
        _cmConfirmDeleteId = null;
        if (typeof duplicateCharacterSlot === "function") duplicateCharacterSlot(slot.id, { activate: true });
      });
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "dangerBtn";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        _cmEditingSlotId = null;
        _cmConfirmDeleteId = slot.id;
        if (inModal) renderCharacterManagerModal();
        else renderEmptySavedCharacters();
      });
      actions.append(renameBtn, dupBtn, delBtn);
    }

    row.append(leftBtn, actions);
    container.append(row);
  }
}

function renderEmptySavedCharacters() {
  const wrap = getElementById("emptySavedWrap");
  const list = getElementById("emptySavedList");
  const countEl = getElementById("emptySavedCount");
  if (!wrap || !list) return;
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  wrap.hidden = slots.length === 0;
  if (countEl) countEl.textContent = slots.length + " saved locally";
  if (slots.length) _renderSlotRows(list, { inModal: false });
  else list.replaceChildren();
}

function renderCharacterManagerModal() {
  const body = getElementById("characterManagerBody");
  if (!body) return;
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  const intro = document.createElement("p");
  intro.className = "muted slotIntro";
  intro.textContent = slots.length
    ? ("Saved locally in this browser (" + slots.length + " character" + (slots.length === 1 ? "" : "s") + "). Switching characters preserves each slot’s HP, resources, and active effects.")
    : "Characters are saved locally in your browser so you can switch between campaigns and builds offline.";
  const listWrap = document.createElement("div");
  listWrap.className = "library slotList";
  body.replaceChildren(intro, listWrap);
  _renderSlotRows(listWrap, { inModal: true });
}

function openCharacterManagerModal(trigger = null) {
  const dlg = getElementById("characterManagerModal");
  if (!dlg) return;
  _cmEditingSlotId = null;
  _cmConfirmDeleteId = null;
  if (!dlg.open) dlg._trigger = trigger || document.activeElement || null;
  renderCharacterManagerModal();
  if (!dlg.open) dlg.showModal();
  getElementById("characterManagerTitle")?.focus();
}

function render() {
  const run = () => _renderInner();
  if (typeof withEffectCache === "function") return withEffectCache(run);
  return run();
}

function _renderInner() {
  getElementById("loadError").hidden = true;
  applyThemeAttributes();
  const character = app.character;
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  getElementById("playSheet").hidden = !character;
  getElementById("emptySheet").hidden = Boolean(character);
  getElementById("stickyState").hidden = !character;
  document.querySelector(".mobileNav").hidden = !character;
  getElementById("characterName").textContent = character?.profile.name || "SW5e Character Viewer";
  const _mcList = character && typeof characterClasses === "function" ? characterClasses(character.profile, character.session) : [];
  const _clsDisp = character && typeof formatClassSummary === "function" ? formatClassSummary(character.profile, character.session) : (character?.profile.className || "");
  getElementById("characterSubtitle").textContent = character
    ? (character.profile.isStatblock && character.profile.statblock
      ? (() => {
          const sb = character.profile.statblock;
          const baseType = String(sb.creatureType || "").trim();
          const typePart = baseType ? (baseType + (sb.subtype ? " (" + sb.subtype + ")" : "")) : (sb.subtype ? String(sb.subtype) : "");
          return [
            "CR " + (sb.cr ?? "0") + " (" + (sb.xp || 0).toLocaleString() + " XP)",
            [sb.size, typePart].filter(Boolean).join(" "),
            sb.alignment,
            sb.source
          ].filter(Boolean).join(" · ");
        })()
      : (_mcList.length > 1
        ? ([[character.profile.level ? "Level " + character.profile.level : "", character.profile.species || ""].filter(Boolean).join(" "), _clsDisp].filter(Boolean).join(" · "))
        : ([character.profile.level ? "Level " + character.profile.level : "", character.profile.species || "", character.profile.className || ""].filter(Boolean).join(" "))))
    : "";
  getElementById("notice").textContent = notice;
  getElementById("feedback").hidden = !notice;
  const hasChar = Boolean(app.character);
  const isSb = Boolean(app.character?.profile?.isStatblock);
  const isPc = hasChar && !isSb;
  const canEditSb = Boolean(isSb && app.character?.profile?.statblock);
  const activeGroup = getElementById("sheetMenuActiveGroup");
  if (activeGroup) activeGroup.hidden = !hasChar;
  const activeDivider = getElementById("sheetMenuActiveDivider");
  if (activeDivider) activeDivider.hidden = !hasChar;
  const expBtn = getElementById("exportBackup");
  if (expBtn) {
    expBtn.hidden = !hasChar;
    expBtn.disabled = !hasChar;
    if (!hasChar) expBtn.title = "Load a character to export";
    else expBtn.removeAttribute("title");
    const expLabel = expBtn.querySelector("span");
    if (expLabel) expLabel.textContent = isSb ? "Export statblock" : "Export character";
  }
  const levelUpBtn = getElementById("levelUpBtn");
  if (levelUpBtn) {
    levelUpBtn.hidden = !isPc;
    levelUpBtn.disabled = !isPc;
    if (isSb) levelUpBtn.title = "Not available for statblocks";
    else if (!hasChar) levelUpBtn.title = "Load a character to level up or edit build";
    else levelUpBtn.removeAttribute("title");
  }
  const compMenuBtn = getElementById("sheetCompanionsBtn");
  const compCountEl = getElementById("sheetCompanionsCount");
  if (compMenuBtn) {
    compMenuBtn.hidden = !isPc;
    compMenuBtn.disabled = !isPc;
    if (!isPc) compMenuBtn.title = "Available on PC character sheets";
    else compMenuBtn.removeAttribute("title");
    if (compCountEl) {
      const cnt = isPc && Array.isArray(app.character.session?.companions) ? app.character.session.companions.length : 0;
      compCountEl.textContent = String(cnt);
    }
  }
  const editSbBtn = getElementById("editStatblockBtn");
  if (editSbBtn) {
    editSbBtn.hidden = !canEditSb;
    editSbBtn.disabled = !canEditSb;
    if (!canEditSb) editSbBtn.title = "Load a statblock to edit";
    else editSbBtn.removeAttribute("title");
  }
  const slotsCountEl = getElementById("characterSlotsCount");
  if (slotsCountEl) slotsCountEl.textContent = String(slots.length);
  if (getElementById("characterManagerModal")?.open) {
    renderCharacterManagerModal();
  }
  if (getElementById("companionModal")?.open && typeof _renderCompanionModal === "function") {
    _renderCompanionModal();
  }
  const setupBtn = getElementById("setupAuditBtn");
  if (setupBtn) {
    const pending = (character && typeof auditCharacterCompleteness === "function")
      ? auditCharacterCompleteness(character.profile, character.session).filter(it => it.severity !== "info")
      : [];
    setupBtn.hidden = !pending.length;
    if (pending.length) {
      setupBtn.textContent = "Setup · " + pending.length;
      setupBtn.title = pending.length + " missing feature" + (pending.length === 1 ? "" : "s") + " or unresolved choice" + (pending.length === 1 ? "" : "s");
    }
  }
  for (const id of ["undo", "feedbackUndo"]) {
    const button = getElementById(id);
    button.disabled = !app.history.length;
    button.title = app.history.length ? "Undo · " + app.history.at(-1).label : "Undo";
  }
  if (!character) {
    renderEmptySavedCharacters();
    return;
  }
  const active = document.activeElement;
  const identity = active?.dataset.skill ? ["data-skill", active.dataset.skill] :
    active?.ariaLabel ? ["aria-label", active.ariaLabel] : null;
  const {profile, session} = character;
  if (profile.isStatblock && typeof renderStatblockSheet !== "function") {
    loadLazyScript("application/statblock-sheet.js").then(() => render()).catch(() => {});
  }
  renderCompanionBar(profile, session);
  const effects = renderEffects(profile, session);
  renderHealth(profile, session, effects);
  renderActions(profile, session);
  renderResources(profile, session);
  renderSkills(profile, session);
  const binderHeaderMeta = getElementById("binderHeaderMeta");
  if (binderHeaderMeta) binderHeaderMeta.textContent = _formatBinderHeaderMeta(profile, session);
  const binderOpen = Boolean(getElementById("binderDetails")?.open);
  const anyCatalogOpen = Boolean(
    getElementById("itemCatalog")?.open || getElementById("featCatalog")?.open ||
    getElementById("powerCatalog")?.open || getElementById("optionCatalog")?.open
  );
  _binderDirty = true;
  if (profile.isStatblock && typeof renderStatblockBinder === "function") {
    renderStatblockBinder(profile, session);
    _syncBinderTabBadges(profile, session);
  } else {
    if (typeof restorePcBinderChrome === "function") restorePcBinderChrome();
    if (binderOpen || anyCatalogOpen) {
      _renderBinderNow(profile, session);
    } else {
      _syncBinderTabBadges(profile, session);
    }
  }
  const powersGroup = getElementById("binderPowersGroup");
  if (powersGroup) {
    const anyPowerTab = [...powersGroup.querySelectorAll("button[role='tab']")].some(t => !t.hidden);
    powersGroup.hidden = !anyPowerTab;
  }
  if (binderTabs) binderTabs.sync();
  _syncBinderMobileSelect();
  if (identity && !active.isConnected) {
    const [key, value] = identity;
    [...document.querySelectorAll("button[" + key + "]")].find(button =>
      button.getAttribute(key) === value && !button.disabled && button.getClientRects().length)?.focus({preventScroll: true});
  }
}

let binderTabs = null;
let _binderDirty = true;

function _formatBinderHeaderMeta(profile, session) {
  if (!profile) return "";
  if (profile.isStatblock && profile.statblock) {
    const sb = profile.statblock;
    const parts = [];
    if (sb.cr !== undefined && sb.cr !== null && sb.cr !== "") parts.push("CR " + sb.cr);
    const kind = [sb.size, sb.creatureType].filter(Boolean).join(" ");
    if (kind) parts.push(kind);
    if (Array.isArray(sb.casting) && sb.casting.length) {
      const castKinds = [...new Set(sb.casting.map(b => b.kind === "tech" ? "Techcasting" : "Forcecasting"))];
      if (castKinds.length) parts.push(castKinds.join(" & "));
    }
    return parts.join(" · ");
  }
  const parts = [];
  const clsSummary = typeof formatClassSummary === "function" ? formatClassSummary(profile, session) : (profile.className || "");
  const lvl = Number(profile.level) || 1;
  const identity = [profile.species, clsSummary].filter(Boolean).join(" · ");
  parts.push(identity ? ("Level " + lvl + " " + identity) : ("Level " + lvl));
  const itemCount = (session?.equipped || []).length;
  const featCount = (session?.feats || []).length;
  parts.push(itemCount + (itemCount === 1 ? " item" : " items"));
  parts.push(featCount + (featCount === 1 ? " feat" : " feats"));
  return parts.join(" · ");
}

function setBinderOpen(open, opts = {}) {
  const details = getElementById("binderDetails");
  if (!details) return false;
  const next = Boolean(open);
  const prev = details.dataset.open === "true";
  details.dataset.open = next ? "true" : "false";
  const body = getElementById("binderBody");
  if (body) body.hidden = !next;
  const btn = getElementById("binderToggleBtn");
  if (btn) {
    btn.setAttribute("aria-expanded", String(next));
    const lbl = btn.querySelector(".binderToggleLabel");
    if (lbl) lbl.textContent = next ? "Collapse" : "Expand";
  }
  if (next && _binderDirty && app.character) {
    if (app.character.profile?.isStatblock) {
      if (typeof renderStatblockBinder === "function") {
        renderStatblockBinder(app.character.profile, app.character.session);
      }
      _binderDirty = false;
    } else {
      _renderBinderNow(app.character.profile, app.character.session);
    }
    _syncBinderMobileSelect();
  }
  if (!opts.silent && !opts.fromProp && next !== prev) {
    details.dispatchEvent(new Event("toggle"));
  }
  return next;
}

function _initBinderShell() {
  const details = getElementById("binderDetails");
  if (!details || details._binderShellInit) return;
  details._binderShellInit = true;
  if (details.tagName !== "DETAILS") {
    Object.defineProperty(details, "open", {
      configurable: true,
      get() { return details.dataset.open === "true"; },
      set(val) { setBinderOpen(Boolean(val), { fromProp: true }); }
    });
  }
  const btn = getElementById("binderToggleBtn");
  if (btn) {
    btn.addEventListener("click", () => setBinderOpen(!details.open));
  }
  const header = details.querySelector(".binderHeader");
  if (header) {
    header.addEventListener("click", ev => {
      if (ev.target.closest("button, a, input, select, summary")) return;
      setBinderOpen(!details.open);
    });
  }
  setBinderOpen(details.dataset.open === "true", { silent: true, fromProp: true });
}

function _syncBinderMobileSelect() {
  const select = getElementById("binderMobileSelect");
  const nav = getElementById("binderNav");
  if (!select || !nav) return;
  const groups = [...nav.querySelectorAll(".binderGroup")];
  select.replaceChildren();
  let selectedTabId = "";
  for (const grp of groups) {
    if (grp.hidden) continue;
    const visTabs = [...grp.querySelectorAll("button[role='tab']")].filter(t => !t.hidden);
    if (!visTabs.length) continue;
    const optgroup = document.createElement("optgroup");
    optgroup.label = grp.querySelector(".binderGroupLabel")?.textContent?.trim() || "Section";
    for (const tab of visTabs) {
      const opt = document.createElement("option");
      opt.value = tab.id;
      const labelSpan = tab.querySelector("span:not(.tabCount)");
      const countSpan = tab.querySelector(".tabCount");
      const labelTxt = (labelSpan?.textContent || tab.textContent || "").trim();
      const countTxt = (countSpan?.textContent || "").trim();
      opt.textContent = countTxt ? (labelTxt + " (" + countTxt + ")") : labelTxt;
      optgroup.append(opt);
      if (tab.getAttribute("aria-selected") === "true") selectedTabId = tab.id;
    }
    select.append(optgroup);
  }
  if (selectedTabId) select.value = selectedTabId;
  const mobilePicker = getElementById("binderMobilePicker");
  if (mobilePicker) mobilePicker.hidden = select.options.length === 0;
}

function _syncBinderTabBadges(profile, session) {
  const invCount = getElementById("inventoryTabCount");
  if (invCount) invCount.textContent = String((session.equipped || []).length);
  const featCount = getElementById("featTabCount");
  if (featCount) featCount.textContent = String((session.feats || []).length);
  if (typeof castingStats === "function" && typeof knownPowerRecords === "function") {
    const casting = castingStats(profile, session);
    const ft = getElementById("forcePowerTab");
    const tt = getElementById("techPowerTab");
    if (ft) ft.hidden = !casting.hasForce;
    if (tt) tt.hidden = !casting.hasTech;
    const fc = getElementById("forcePowerTabCount");
    if (fc) fc.textContent = String(knownPowerRecords(profile, "Force", session).length);
    const tc = getElementById("techPowerTabCount");
    if (tc) tc.textContent = String(knownPowerRecords(profile, "Tech", session).length);
  }
  if (typeof conditionalOptionVisibility === "function" && typeof combatOptionDefs !== "undefined") {
    const vis = conditionalOptionVisibility(profile, session);
    for (const def of combatOptionDefs) {
      const tab = getElementById(def.tabId);
      if (tab) tab.hidden = !vis[def.key];
      const badge = getElementById(def.tabId + "Count");
      if (badge) badge.textContent = String((session[def.key] || []).length);
    }
  }
}

function _renderBinderNow(profile, session) {
  const run = () => {
    renderCollections(profile, session);
    if (typeof renderPowerManager === "function") renderPowerManager(profile, session);
    if (typeof renderCombatOptionsManager === "function") renderCombatOptionsManager(profile, session);
    if (typeof renderBinderCharacterPages === "function") renderBinderCharacterPages(profile, session);
    _binderDirty = false;
  };
  if (typeof withEffectCache === "function") withEffectCache(run);
  else run();
}


const STAR_WARS_THEMES = new Set(["starfield", "holopad", "ship-hud"]);
const AUREBESH_GLYPH_POOL = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
const AUREBESH_FRAME_MS = 70;
const AUREBESH_FRAME_COUNT = 3;
const AUREBESH_HOVER_COOLDOWN_MS = 1500;
const _aurebeshLastHoverAt = new WeakMap();
const _aurebeshActiveFlashes = new WeakMap();

function isStarWarsThemeActive() {
  const theme = document.documentElement.getAttribute("data-theme") || "";
  return STAR_WARS_THEMES.has(theme);
}

function isAurebeshDecodeActive() {
  if (isStarWarsThemeActive()) return true;
  const faction = document.documentElement.getAttribute("data-faction") || "";
  const meta = faction && typeof getFactionSkinById === "function" ? getFactionSkinById(faction) : null;
  return Boolean(meta && meta.ready && meta.aurebeshDecode);
}

function prefersReducedMotionActive() {
  return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function _extractDecodeLabelText(el) {
  if (!el) return "";
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === 3) text += node.nodeValue || "";
    else if (node.nodeType === 1 && !node.classList.contains("tabCount") && !node.classList.contains("aurebeshDecodeOverlay")) {
      text += node.textContent || "";
    }
  }
  return text.replace(/\s+/g, " ").trim();
}

function _scrambleAurebeshFrame(sourceText, seedOffset) {
  let out = "";
  const poolLen = AUREBESH_GLYPH_POOL.length;
  for (let i = 0; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (/\s/.test(ch)) {
      out += " ";
    } else {
      const idx = (ch.charCodeAt(0) * 7 + i * 13 + seedOffset * 17) % poolLen;
      out += AUREBESH_GLYPH_POOL[idx];
    }
  }
  return out;
}

function _clearAurebeshDecodeFlash(el) {
  if (!el) return;
  const active = _aurebeshActiveFlashes.get(el);
  if (!active) return;
  for (const timer of active.timers) clearTimeout(timer);
  if (active.overlay && active.overlay.parentNode === el) active.overlay.remove();
  el.classList.remove("is-aurebesh-decoding");
  el.style.width = active.prevWidth;
  el.style.minWidth = active.prevMinWidth;
  _aurebeshActiveFlashes.delete(el);
}

function triggerAurebeshDecodeFlash(el, opts = {}) {
  if (!el || !el.isConnected) return false;
  if (!isAurebeshDecodeActive() || prefersReducedMotionActive()) return false;
  const label = _extractDecodeLabelText(el);
  if (!label) return false;
  const cooldownMs = Number.isFinite(opts.cooldownMs) ? opts.cooldownMs : 0;
  const now = Date.now();
  if (cooldownMs > 0) {
    const last = _aurebeshLastHoverAt.get(el) || 0;
    if (now - last < cooldownMs) return false;
    _aurebeshLastHoverAt.set(el, now);
  }
  _clearAurebeshDecodeFlash(el);

  const rect = el.getBoundingClientRect();
  const prevWidth = el.style.width;
  const prevMinWidth = el.style.minWidth;
  if (rect.width > 0) {
    const locked = `${Math.ceil(rect.width)}px`;
    el.style.minWidth = locked;
    el.style.width = locked;
  }

  const overlay = document.createElement("span");
  overlay.className = "aurebeshDecodeOverlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.dataset.aurebeshGlyphs = _scrambleAurebeshFrame(label, 1);

  el.classList.add("is-aurebesh-decoding");
  el.appendChild(overlay);

  const timers = [];
  for (let frame = 1; frame < AUREBESH_FRAME_COUNT; frame++) {
    timers.push(setTimeout(() => {
      if (!overlay.isConnected || !isAurebeshDecodeActive() || prefersReducedMotionActive()) {
        _clearAurebeshDecodeFlash(el);
        return;
      }
      overlay.dataset.aurebeshGlyphs = _scrambleAurebeshFrame(label, frame + 1);
    }, frame * AUREBESH_FRAME_MS));
  }
  timers.push(setTimeout(() => _clearAurebeshDecodeFlash(el), AUREBESH_FRAME_COUNT * AUREBESH_FRAME_MS));

  _aurebeshActiveFlashes.set(el, { timers, overlay, prevWidth, prevMinWidth });
  return true;
}

function createTabController(ids, onSelect = null) {
  const tabs = ids.map(getElementById).filter(Boolean);
  const visibleTabs = () => tabs.filter(t => !t.hidden);
  const select = (selected, fromUser = false) => {
    if (!selected || selected.hidden) return;
    const prevSelected = tabs.find(t => t.getAttribute("aria-selected") === "true") || null;
    for (const tab of tabs) {
      const active = tab === selected;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      const pane = getElementById(tab.getAttribute("aria-controls"));
      if (pane) pane.hidden = !active;
    }
    if (fromUser && selected !== prevSelected) {
      triggerAurebeshDecodeFlash(selected, { cooldownMs: 0 });
    }
    if (typeof onSelect === "function") onSelect(selected);
  };
  const sync = () => {
    const active = tabs.find(t => t.getAttribute("aria-selected") === "true" && !t.hidden);
    if (active) {
      select(active, false);
    } else {
      const first = visibleTabs()[0];
      if (first) select(first, false);
    }
  };
  tabs.forEach(tab => {
    tab.addEventListener("click", () => select(tab, true));
    tab.addEventListener("keydown", event => {
      const vis = visibleTabs();
      const idx = vis.indexOf(tab);
      if (idx < 0 || !vis.length) return;
      const map = {
        ArrowLeft: (idx + vis.length - 1) % vis.length,
        ArrowUp: (idx + vis.length - 1) % vis.length,
        ArrowRight: (idx + 1) % vis.length,
        ArrowDown: (idx + 1) % vis.length,
        Home: 0,
        End: vis.length - 1
      };
      const target = map[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(vis[target], true);
      vis[target].focus();
    });
  });
  sync();
  return {select, sync, tabs, visibleTabs};
}


function wireSheetMenu() {
  const btn = getElementById("sheetMenuBtn");
  const panel = getElementById("sheetMenuPanel");
  if (!btn || !panel) return;
  const enabledMenuItems = () => [...panel.querySelectorAll("button")].filter(b => !b.disabled && !b.hidden && !b.closest("[hidden]"));
  const setOpen = (open, focusMode = null) => {
    panel.style.transform = "";
    if (open) {
      const rect = btn.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
      const alignLeft = rect.right < Math.min(440, vw - 24) && (vw - rect.left >= rect.right);
      panel.classList.toggle("align-left", alignLeft);
    }
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const pr = panel.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
      let shiftX = 0;
      if (pr.right > vw - 12) shiftX = (vw - 12) - pr.right;
      else if (pr.left < 12) shiftX = 12 - pr.left;
      if (Math.abs(shiftX) >= 1) panel.style.transform = "translateX(" + Math.round(shiftX) + "px)";
      if (focusMode) {
        const items = enabledMenuItems();
        if (items.length) (focusMode === "last" ? items[items.length - 1] : items[0]).focus();
      }
    }
  };
  btn.addEventListener("click", event => {
    event.stopPropagation();
    setOpen(panel.hidden);
  });
  btn.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true, "first");
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true, "last");
    }
  });
  panel.addEventListener("keydown", event => {
    const items = enabledMenuItems();
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(idx + 1 + items.length) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  });
  panel.addEventListener("click", event => {
    const item = event.target.closest("button");
    if (item && item.id !== "theme") setOpen(false);
  });
  document.addEventListener("click", event => {
    if (!panel.hidden && !panel.contains(event.target) && event.target !== btn) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      btn.focus();
    }
  });
  getElementById("emptyImportBtn")?.addEventListener("click", () => getElementById("importButton")?.click());
  getElementById("emptyBrowseStatblocksBtn")?.addEventListener("click", ev => openStatblockBrowserShell(ev.currentTarget));
  getElementById("emptyImportStatblockBtn")?.addEventListener("click", ev => openStatblockImportShell(ev.currentTarget));
  getElementById("emptyNewStatblockBtn")?.addEventListener("click", ev => openStatblockCreatorShell(ev.currentTarget));
  getElementById("emptyNewCharacterBtn")?.addEventListener("click", ev => openCharacterCreatorShell(ev.currentTarget));
  getElementById("newCharacterBtn")?.addEventListener("click", () => openCharacterCreatorShell(btn));
  getElementById("levelUpBtn")?.addEventListener("click", () => openLevelUpShell(btn));
  getElementById("browseStatblocksBtn")?.addEventListener("click", () => openStatblockBrowserShell(btn));
  getElementById("importStatblockBtn")?.addEventListener("click", () => openStatblockImportShell(btn));
  getElementById("newStatblockBtn")?.addEventListener("click", () => openStatblockCreatorShell(btn));
  getElementById("editStatblockBtn")?.addEventListener("click", () => {
    if (app.character?.profile?.isStatblock && app.character?.profile?.statblock) {
      openStatblockCreatorShell(btn, { statblock: app.character.profile.statblock });
    }
  });
  getElementById("sheetCompanionsBtn")?.addEventListener("click", () => openCompanionsShell(btn));
  getElementById("openCharacterManagerBtn")?.addEventListener("click", () => openCharacterManagerModal(btn));
  getElementById("appearanceBtn")?.addEventListener("click", () => openAppearanceShell(btn));
  getElementById("aboutBtn")?.addEventListener("click", () => openAboutShell(btn));
  getElementById("feedbackBtn")?.addEventListener("click", () => openFeedbackShell(btn));
}

function renderCompanionBar(profile, session) {
  const bar = getElementById("companionBar");
  if (!bar) return;
  if (!profile || profile.isStatblock) {
    bar.hidden = true;
    bar.replaceChildren();
    return;
  }
  const companions = Array.isArray(session?.companions) ? session.companions : [];
  const grants = typeof resolveCombatEffects === "function"
    ? (resolveCombatEffects(profile, session)?.companionGrants || [])
    : [];
  if (!companions.length && !grants.length) {
    bar.hidden = true;
    bar.replaceChildren();
    return;
  }
  bar.hidden = false;
  bar.replaceChildren();

  const label = appendText(bar, "span", "Companions");
  label.className = "compBarLabel";

  const list = appendText(bar, "div", "");
  list.className = "compBarChips";

  for (const c of companions) {
    if (!c || typeof c !== "object") continue;
    const barStats = typeof computeCompanionBarStats === "function"
      ? computeCompanionBarStats(c, profile, session)
      : null;
    const effAc = barStats ? barStats.ac : (Number(c.statblock?.ac?.value) || 10);
    const maxHp = barStats ? barStats.maxHp : Math.max(1, Number(c.statblock?.hp?.average) || 1);
    const curHp = barStats ? barStats.hp : Math.max(0, Math.min(maxHp, Number.isFinite(Number(c.hp)) ? Number(c.hp) : maxHp));
    const temp = barStats ? barStats.temp : Math.max(0, Number(c.temp) || 0);
    const condCount = barStats ? barStats.condCount : (Array.isArray(c.conditions) ? c.conditions.length : 0);
    const conc = barStats ? barStats.concentration : "";

    const chip = appendText(list, "button", "");
    chip.type = "button";
    chip.className = "compBarChip" + (barStats?.isZeroHp ? " is-zero" : (barStats?.isLowHp ? " is-low" : ""));
    chip.dataset.companionId = c.id;
    chip.setAttribute("aria-haspopup", "dialog");
    if (typeof resolveCompanionArtwork === "function" && typeof createArtworkFigure === "function") {
      const compArt = resolveCompanionArtwork(c);
      const barFig = compArt ? createArtworkFigure(compArt, { variant: "companionBar", decorative: true }) : null;
      if (barFig) chip.append(barFig);
    }
    appendText(chip, "strong", c.name || "Companion");
    const statsTxt = `${curHp}/${maxHp} HP${temp > 0 ? " (+" + temp + ")" : ""} · AC ${effAc}` + (condCount ? ` · ${condCount} cond` : "");
    appendText(chip, "span", statsTxt).className = "compBarStats";
    if (conc) {
      const cTag = appendText(chip, "small", "C");
      cTag.className = "compBarConcTag";
      cTag.title = "Concentrating: " + conc;
    }
    chip.addEventListener("click", ev => openCompanionsShell(ev.currentTarget, { companionId: c.id }));
  }

  const manageBtn = appendText(bar, "button", companions.length ? "Manage" : "Attach companion");
  manageBtn.type = "button";
  manageBtn.id = "openCompanionBarBtn";
  manageBtn.className = companions.length ? "compBarActionBtn" : "compBarActionBtn restPrimary";
  manageBtn.setAttribute("aria-haspopup", "dialog");
  manageBtn.addEventListener("click", ev => openCompanionsShell(ev.currentTarget));
}

function wirePortraitModal() {
  const dlg = getElementById("portraitModal");
  if (!dlg) return;
  wireDialogDismissal(dlg, getElementById("closePortraitModal"));
  getElementById("portraitCancelBtn")?.addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const trig = dlg._trigger;
    dlg._trigger = null;
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(trig);
    } else if (trig && trig.isConnected && typeof trig.focus === "function") {
      trig.focus({ preventScroll: true });
    }
  });
}

function wireCharacterManagerModal() {
  const dlg = getElementById("characterManagerModal");
  if (!dlg) return;
  wireDialogDismissal(dlg, getElementById("closeCharacterManager"));
  getElementById("closeCharacterManagerDone")?.addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    _cmEditingSlotId = null;
    _cmConfirmDeleteId = null;
    const trig = dlg._trigger;
    dlg._trigger = null;
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(trig);
    } else if (trig && trig.isConnected && typeof trig.focus === "function") {
      trig.focus({ preventScroll: true });
    }
  });
  getElementById("cmNewCharacterBtn")?.addEventListener("click", () => {
    dlg.close();
    openCharacterCreatorShell(getElementById("sheetMenuBtn"));
  });
  getElementById("cmImportCharacterBtn")?.addEventListener("click", () => {
    dlg.close();
    getElementById("importButton")?.click();
  });
  getElementById("cmBrowseStatblocksBtn")?.addEventListener("click", () => {
    dlg.close();
    openStatblockBrowserShell(getElementById("sheetMenuBtn"));
  });
  getElementById("cmImportStatblockBtn")?.addEventListener("click", () => {
    dlg.close();
    openStatblockImportShell(getElementById("sheetMenuBtn"));
  });
  getElementById("cmNewStatblockBtn")?.addEventListener("click", () => {
    dlg.close();
    openStatblockCreatorShell(getElementById("sheetMenuBtn"));
  });
}

function wireMobileNav() {
  const links = [...document.querySelectorAll(".mobileNav a[href^='#']")];
  if (!links.length) return;
  const setCurrent = hash => {
    for (const a of links) {
      if (a.getAttribute("href") === hash) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  };
  setCurrent(links[0].getAttribute("href"));
  for (const a of links) {
    a.addEventListener("click", () => setCurrent(a.getAttribute("href")));
  }
  if (typeof IntersectionObserver === "function") {
    const sections = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]?.target?.id) setCurrent("#" + visible[0].target.id);
    }, {rootMargin: "-84px 0px -60% 0px", threshold: 0.01});
    for (const s of sections) observer.observe(s);
  }
}

function wireViewer() {
  wireDialogDismissal(getElementById("infoModal"), getElementById("closeInfo"));
  getElementById("closeInfoDone")?.addEventListener("click", () => getElementById("infoModal")?.close());
  getElementById("infoReportIssueBtn")?.addEventListener("click", ev => {
    const ctx = typeof getCurrentInfoModalFeedbackContext === "function"
      ? getCurrentInfoModalFeedbackContext()
      : { category: "bug", activeView: "Rule Inspect" };
    openFeedbackShell(ev.currentTarget, ctx);
  });
  getElementById("infoBack")?.addEventListener("click", () => { if (typeof popInfoModal === "function") popInfoModal(); });
  wireSheetMenu();
  wireCharacterManagerModal();
wirePortraitModal();
  wireMobileNav();
  wireImportDialog();
  getElementById("formTitle")?.addEventListener("click", showCharacterInfo);
  getElementById("setupAuditBtn")?.addEventListener("click", ev => { if (typeof openCharacterAuditModal === "function") openCharacterAuditModal(ev.currentTarget); });
  getElementById("openGlobalSearchBtn")?.addEventListener("click", ev => { openGlobalSearch(ev.currentTarget); });
  document.addEventListener("keydown", event => {
    const isModK = (event.ctrlKey || event.metaKey) && !event.altKey && String(event.key || "").toLowerCase() === "k";
    if (isModK) {
      event.preventDefault();
      openGlobalSearch(document.activeElement);
      return;
    }
    if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const ae = document.activeElement;
      const tag = ae?.tagName || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || ae?.isContentEditable) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      openGlobalSearch(ae);
    }
  });
  getElementById("openSavesInfo")?.addEventListener("click", ev => {
    showMathPopover(ev.currentTarget, "Saving Throws", [
      ["Formula", "1d20 + Ability modifier + Proficiency (if P) or 2× Proficiency (if E)"],
      ["P / E tags", "P = Proficient · E = Expertise"],
      ["Cover (Dexterity saves)", "One-quarter: +2 · Half: +3 · Three-quarters: +5"],
      ["Click any save", "Tap any saving throw to inspect its live formula and adjust its temporary modifier"]
    ], "SW5e Player's Handbook Ch. 7 & 9 · Natural 1/20 only auto-fail/succeed on attack rolls and death saves, not standard saving throws.");
  });
  getElementById("openResourcesInfo")?.addEventListener("click", ev => {
    showMathPopover(ev.currentTarget, "Resources & Rests", [
      ["SR tag", "Recharges on a Short Rest (1 hr) or Long Rest (8 hr) — includes Tech Points, Focus Points, and Superiority Dice"],
      ["LR tag", "Recharges on a Long Rest (8 hr) — includes Force Points and daily features"],
      ["Force & Tech casting", "Power cost = power level + 1 points (At-will = 0; Level 1 = 2 points; Level 2 = 3 points)"],
      ["Hit Dice", "Spent inside the Short Rest dialog to heal (1 Hit Die + Constitution modifier per die)"]
    ], "Tap any pip or +/− control to track spending; use Short Rest or Long Rest below to preview and recover pools.");
  });
  _initBinderShell();
  getElementById("binderDetails")?.addEventListener("toggle", ev => {
    if (ev.currentTarget.open && _binderDirty && app.character) {
      if (app.character.profile?.isStatblock) {
        if (typeof renderStatblockBinder === "function") {
          renderStatblockBinder(app.character.profile, app.character.session);
        }
        _binderDirty = false;
      } else {
        _renderBinderNow(app.character.profile, app.character.session);
      }
      _syncBinderMobileSelect();
    }
  });
  getElementById("binderMobileSelect")?.addEventListener("change", ev => {
    const targetTab = getElementById(ev.currentTarget.value);
    if (targetTab && binderTabs) binderTabs.select(targetTab);
  });
  getElementById("openStandardActions")?.addEventListener("click", ev => showStandardActionsDialog(ev.currentTarget));
  getElementById("openBonusActionInfo")?.addEventListener("click", ev => showBonusActionInfoDialog(ev.currentTarget));
  getElementById("openReactionInfo")?.addEventListener("click", ev => showReactionInfoDialog(ev.currentTarget));
  getElementById("hpMathTrigger")?.addEventListener("click", ev => {
    if (!app.character) return;
    const {profile, session} = app.character;
    const scores = effectiveScores(profile, session);
    const spHp = speciesHpBonus(profile, session);
    const ftHp = featHpBonus(profile, session);
    const maxHp = hitPointMaximum(profile, session);
    const manHp = Number(session?.statModifiers?.hpMax) || 0;
    const conMod = modifier(scores.Constitution);
    const conTotal = profile.level * conMod;
    const isSb = Boolean(profile.isStatblock && profile.statblock);
    const sbHpFormula = isSb ? String(profile.statblock.hp?.formula || profile.hpFormula || "").trim() : "";
    const hpTerms = [];
    if (isSb) {
      hpTerms.push({ label: sbHpFormula ? ("Statblock (" + sbHpFormula + ")") : "Statblock Base", value: String(baseMaxHP(profile, session)) });
    } else if (profile.hpOverride) {
      hpTerms.push({ label: "Override", value: String(profile.hpOverride) });
    } else {
      if (profile.hpDice) hpTerms.push({ label: "Hit Dice", value: String(profile.hpDice) });
      hpTerms.push({ label: profile.level + "×CON", value: signed(conTotal), signed: true });
      if (spHp) hpTerms.push({ label: profile.species || "Species", value: signed(spHp), signed: true, source: profile.species ? { kind: "species", name: profile.species } : null });
      const hpEffPop = typeof resolveHpEffects === "function" ? resolveHpEffects(profile, session) : null;
      const featHpSrcs = (hpEffPop?.sources || []).filter(s => s.kind === "feat").map(s => ({ label: s.name, source: s.sourceObj || { kind: "feat", name: s.name } }));
      if (ftHp) hpTerms.push({ label: "Feats", value: signed(ftHp), signed: true, ...(featHpSrcs.length ? { sources: featHpSrcs } : {}) });
      if (profile.extraHpBonus) hpTerms.push({ label: "Extra", value: signed(profile.extraHpBonus), signed: true });
      const effHp = maxHp - manHp - ((profile.hpDice || 0) + conTotal + spHp + ftHp + (profile.extraHpBonus || 0));
      const effHpSrcs = (hpEffPop?.sources || []).filter(s => s.kind !== "feat" && s.kind !== "species").map(s => ({ label: s.name, source: s.sourceObj || { kind: s.kind, name: s.name } }));
      if (effHp) hpTerms.push({ label: "Effects", value: signed(effHp), signed: true, ...(effHpSrcs.length ? { sources: effHpSrcs } : {}) });
    }
    if (manHp) hpTerms.push({ label: "Manual", value: signed(manHp), signed: true });
    const hpEffPop = typeof resolveHpEffects === "function" ? resolveHpEffects(profile, session) : null;
    let minHealVal = "";
    if (hpEffPop && hpEffPop.enhancedHealingMin > 0) {
      const wrap = document.createElement("span");
      wrap.append(
        document.createTextNode(hpEffPop.enhancedHealingMin + " HP minimum (capped at effect max · "),
        renderSourceLinks(hpEffPop.healingMods.map(h => ({ label: h.source, source: h.sourceObj || h.source }))),
        document.createTextNode(")")
      );
      minHealVal = wrap;
    }
    const trigBtn = ev.currentTarget;
    showMathPopover(trigBtn, "Hit Points", [
      ["Current HP", session.hp + " / " + maxHp],
      ["Hit Dice", sbHpFormula],
      ["Temporary HP", session.temp ? session.temp + (session.tempSource ? " (" + session.tempSource + ")" : "") : ""],
      ["Enhanced healing", minHealVal],
      ["Instant death", "Remaining damage ≥ " + maxHp + " at 0 HP"]
    ], "Temporary HP absorbs damage first and does not stack (keep the higher total).", [
      {
        label: (typeof hasAdjustedStat === "function" ? hasAdjustedStat(profile, session, "hpMax") : Boolean(manHp)) ? "Override *" : "Override",
        onClick: () => openStatModifierModal({
          title: "Maximum Hit Points",
          statKey: "hpMax",
          unit: " HP",
          step: 1,
          trigger: trigBtn,
          getFormula: () => {
            const p = app.character.profile;
            const s = app.character.session;
            const sc = effectiveScores(p, s);
            const mHp = Number(s.statModifiers?.hpMax) || 0;
            const hpTw = typeof resolveImportTweakStatDelta === "function" ? resolveImportTweakStatDelta(p, s, "hpMax") : { bonus: 0, override: null, hasActive: false };
            const curMax = hitPointMaximum(p, s);
            const isSbNow = Boolean(p.isStatblock && p.statblock);
            const sbForm = isSbNow ? String(p.statblock.hp?.formula || p.hpFormula || "").trim() : "";
            const cTot = p.level * modifier(sc.Constitution);
            const tList = isSbNow
              ? [{ label: sbForm ? ("Statblock (" + sbForm + ")") : "Statblock Base", value: String(baseMaxHP(p, s)) }]
              : (hpTw.override !== null && hpTw.override !== undefined)
                ? [{ label: "Imported override", value: String(hpTw.override) }]
                : p.hpOverride
                  ? [{ label: "Base", value: String(p.hpOverride) }]
                  : [{ label: "Hit Dice", value: String(p.hpDice || 0) }, { label: p.level + "×CON", value: signed(cTot), signed: true }];
            if (!isSbNow && hpTw.override === null && hpTw.bonus) tList.push({ label: "Imported tweak", value: signed(hpTw.bonus), signed: true });
            if (mHp) tList.push({ label: "Manual", value: signed(mHp), signed: true });
            const ruleTxt = isSbNow
              ? ("Statblock HP" + (sbForm ? " (" + sbForm + ")" : "") + (mHp ? " + Manual" : ""))
              : "Hit Dice + (Level × CON) + Bonuses + Manual";
            return { rule: ruleTxt, terms: tList, total: curMax + " HP" };
          },
          getFacts: () => [
            ["Current HP", app.character.session.hp + " / " + hitPointMaximum(app.character.profile, app.character.session)],
            ...(sbHpFormula ? [["Hit Dice", sbHpFormula]] : [])
          ],
          noteText: "Adjust maximum HP for house rules or import discrepancies."
        })
      }
    ], {
      rule: isSb
        ? ("Statblock HP" + (sbHpFormula ? " (" + sbHpFormula + ")" : "") + (manHp ? " + Manual" : ""))
        : "Hit Dice + (Level × Constitution modifier) + Bonuses",
      terms: hpTerms,
      total: maxHp + " Max HP"
    });
  });
  getElementById("openDeathSaveInfo")?.addEventListener("click", ev => {
    const hpEffD = app.character && typeof resolveHpEffects === "function" ? resolveHpEffects(app.character.profile, app.character.session) : null;
    let rollTxt = "1d20 (no ability modifier) · DC 10";
    if (hpEffD && hpEffD.deathSaveBonus) {
      const wrap = document.createElement("span");
      const dsItems = (hpEffD.deathSaveSourceObjs?.length ? hpEffD.deathSaveSourceObjs : hpEffD.deathSaveSources.map(s => ({ name: s })))
        .map(o => ({ label: o.name, source: o }));
      wrap.append(
        document.createTextNode("1d20 " + signed(hpEffD.deathSaveBonus) + " ("),
        renderSourceLinks(dsItems),
        document.createTextNode(") · DC 10")
      );
      rollTxt = wrap;
    }
    let advTxt = "";
    if (hpEffD && hpEffD.deathSaveAdvantage) {
      const wrapA = document.createElement("span");
      const daItems = (hpEffD.deathSaveAdvantageSourceObjs?.length ? hpEffD.deathSaveAdvantageSourceObjs : hpEffD.deathSaveAdvantageSources.map(s => ({ name: s })))
        .map(o => ({ label: o.name, source: o }));
      wrapA.append(document.createTextNode("Advantage ("), renderSourceLinks(daItems), document.createTextNode(")"));
      advTxt = wrapA;
    }
    showMathPopover(ev.currentTarget, "Death Saving Throws", [
      ["When", "Start of your turn while at 0 HP"],
      ["Roll", rollTxt],
      ["Roll mode", advTxt],
      ["3 Successes", "Stabilize at 0 HP (Unconscious)"],
      ["3 Failures", "Character dies"],
      ["Natural 20", "Immediately regain 1 HP"],
      ["Natural 1", "Counts as 2 failures"],
      ["Damage at 0 HP", "1 failure (2 failures on a critical hit)"]
    ], "SW5e Player's Handbook Ch. 9 · Any healing immediately resets death saves and wakes you up.");
  });
  getElementById("theme").addEventListener("click", () => { const fallbackTheme = typeof DEFAULT_BASE_THEME === "string" ? DEFAULT_BASE_THEME : "starfield"; const cur = typeof normalizeBaseTheme === "function" ? normalizeBaseTheme(app.theme, Boolean(app.light)) : (app.light ? "light" : fallbackTheme); setBaseTheme(cur === "light" ? "dark" : "light"); });
  getElementById("exportBackup")?.addEventListener("click", () => {
    const json = exportStateJSON();
    if (!json) return;
    const slug = (app.character?.profile?.name || "character").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "character";
    const blob = new Blob([json], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = slug + "-sw5e-backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notice = "Exported character JSON for " + (app.character?.profile?.name || "character") + ".";
    render();
  });
  getElementById("undo").addEventListener("click", undo);
  getElementById("feedbackUndo").addEventListener("click", undo);
  getElementById("dismissFeedback").addEventListener("click", () => { notice = ""; render(); });

  const damageResisted = getElementById("damageResisted");
  const damageCorroded = getElementById("damageCorroded");
  for (const toggle of [damageResisted, damageCorroded]) {
    toggle.addEventListener("click", () => {
      const pressed = toggle.getAttribute("aria-pressed") === "true";
      toggle.setAttribute("aria-pressed", String(!pressed));
    });
  }
  getElementById("fanaticTempBtn").addEventListener("click", event => openFanaticTempDialog(event.currentTarget));

  for (const [id, label, operation] of [
    ["damage", "Applied damage", (session, profile, amount) => {
      const resisted = damageResisted.getAttribute("aria-pressed") === "true";
      const corrodedWeapon = damageCorroded.getAttribute("aria-pressed") === "true";
      delete session._lastConcentrationPrompt;
      applyDamage(session, profile, amount, resisted, corrodedWeapon);
    }],
    ["heal", "Healed HP", (session, profile, amount) => recoverHP(session, amount, hitPointMaximum(profile, session))],
    ["addTemp", "Gained temporary HP", (session, profile, amount) => {
      if (amount > session.temp) { session.temp = amount; session.tempSource = ""; }
    }],
    ["setTemp", "Set temporary HP", (session, profile, amount) => { session.temp = amount; session.tempSource = ""; }],
    ["clearTemp", "Cleared temporary HP", session => { session.temp = 0; session.tempSource = ""; }]
  ]) {
    getElementById(id).addEventListener("click", event => {
      const amount = Math.max(0, Math.floor(Number(getElementById("amount").value) || 0));
      let zeroTrig = null;
      let zeroPrompt = null;
      update(label, (session, profile) => {
        operation(session, profile, amount);
        if (session._lastZeroHpTrigger) {
          zeroTrig = session._lastZeroHpTrigger;
          delete session._lastZeroHpTrigger;
        }
        if (session._lastZeroHpPrompt && (Array.isArray(session._lastZeroHpPrompt) ? session._lastZeroHpPrompt.length : session._lastZeroHpPrompt.stoppers?.length)) {
          zeroPrompt = session._lastZeroHpPrompt;
          delete session._lastZeroHpPrompt;
        }
      });
      if (zeroTrig) {
        notice = zeroTrig.name + " triggered — dropped to 1 HP instead";
        render();
      } else if (zeroPrompt && typeof openZeroHpStopperDialog === "function") {
        openZeroHpStopperDialog(zeroPrompt, event.currentTarget);
      }
    });
  }

  document.addEventListener("click", event => {
    const pip = event.target.closest("button[data-resource]");
    if (pip) {
      const resId = pip.dataset.resource;
      const isDiscretePip = pip.classList.contains("pip");
      changePip(resId, Number(pip.dataset.value));
      if (isDiscretePip && resId) {
        const escapedId = typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(resId)
          : String(resId).replace(/"/g, '\\"');
        const resLabel = document.querySelector(`#resources [data-resource-id="${escapedId}"] .resourceName`)
          || (resId.startsWith("death") ? getElementById("openDeathSaveInfo") : null);
        if (resLabel) triggerAurebeshDecodeFlash(resLabel, { cooldownMs: 0 });
      }
    }
  });

  document.addEventListener("mouseover", event => {
    if (!isAurebeshDecodeActive() || prefersReducedMotionActive()) return;
    const header = event.target && event.target.closest
      ? event.target.closest(".actionColHead .headingTrigger, #binderTitle, .binderCardHead h3, #activeStatus h3, #characterSubtitle")
      : null;
    if (!header) return;
    if (event.relatedTarget && header.contains(event.relatedTarget)) return;
    triggerAurebeshDecodeFlash(header, { cooldownMs: AUREBESH_HOVER_COOLDOWN_MS });
  });

  createTabController(["actionsTab", "skillsTab", "abilitiesTab"]);
  binderTabs = createTabController([
    "classTab", "archetypeTab", "backgroundTab",
    "forcePowerTab", "techPowerTab", "maneuversTab",
    "fightingStylesTab", "fightingMasteriesTab", "lightsaberFormsTab",
    "inventoryTab", "featTab"
  ], selected => {
    const sel = getElementById("binderMobileSelect");
    if (sel && selected && sel.value !== selected.id) sel.value = selected.id;
  });
  const onSkillSearch = typeof _debounceFn === "function"
    ? _debounceFn(() => { if (app.character) withEffectCache(() => renderSkills(app.character.profile, app.character.session)); }, 100)
    : () => { if (app.character) renderSkills(app.character.profile, app.character.session); };
  getElementById("skillSearch").addEventListener("input", onSkillSearch);
  getElementById("skillSort").addEventListener("change", () => { if (app.character) withEffectCache(() => renderSkills(app.character.profile, app.character.session)); });
  wireEffects();
  wireCasting();
  if (typeof wireCombatOptions === "function") wireCombatOptions();
  wireCollections();
  wireRests();
  render();
}

wireViewer();
