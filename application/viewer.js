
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

const _lazyStylePromises = Object.create(null);
function loadLazyStyle(href) {
  const cleanHref = String(href || "").trim();
  if (!cleanHref) return Promise.reject(new Error("Invalid stylesheet href"));
  if (_lazyStylePromises[cleanHref]) return _lazyStylePromises[cleanHref];
  if (typeof window !== "undefined" && window.__SW5E_LAZY_STYLES__ && typeof window.__SW5E_LAZY_STYLES__[cleanHref] === "string") {
    _lazyStylePromises[cleanHref] = Promise.resolve().then(() => {
      const st = document.createElement("style");
      st.setAttribute("data-lazy-href", cleanHref);
      st.textContent = window.__SW5E_LAZY_STYLES__[cleanHref];
      (document.head || document.body || document.documentElement).appendChild(st);
    });
    return _lazyStylePromises[cleanHref];
  }
  _lazyStylePromises[cleanHref] = new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = cleanHref;
    link.setAttribute("data-lazy-href", cleanHref);
    link.onload = () => resolve();
    link.onerror = () => {
      delete _lazyStylePromises[cleanHref];
      if (typeof link.remove === "function") link.remove();
      reject(new Error("Failed to load " + cleanHref));
    };
    (document.head || document.body || document.documentElement).appendChild(link);
  });
  return _lazyStylePromises[cleanHref];
}

const SW5E_LAZY_CATALOGS = {
  classOptions: { src: "catalogs/class-options.js", isLoaded: () => typeof SW5E_CLASS_OPTIONS !== "undefined" },
  archetypes: { src: "catalogs/archetypes.js", isLoaded: () => typeof SW5E_ARCHETYPES !== "undefined" },
  powers: { src: "catalogs/powers.js", isLoaded: () => typeof SW5E_POWERS !== "undefined" },
  species: { src: "catalogs/species.js", isLoaded: () => typeof SW5E_SPECIES !== "undefined" },
  speciesFlavor: { src: "catalogs/species-flavor.js", isLoaded: () => typeof SW5E_SPECIES_FLAVOR !== "undefined" },
  backgrounds: { src: "catalogs/backgrounds.js", isLoaded: () => typeof SW5E_BACKGROUNDS !== "undefined" },
  equipment: { src: "catalogs/equipment.js", isLoaded: () => typeof SW5E_EQUIPMENT !== "undefined" },
  feats: { src: "catalogs/feats.js", isLoaded: () => typeof SW5E_FEATS !== "undefined" },
  statblocks: { src: "catalogs/statblocks.js", isLoaded: () => typeof SW5E_STATBLOCKS !== "undefined" },
  sourcebooks: { src: "catalogs/sourcebooks.js", isLoaded: () => typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" },
  companionTraits: { src: "catalogs/companion-traits.js", isLoaded: () => typeof SW5E_COMPANION_TRAITS !== "undefined" },
  artworkIndex: { src: "catalogs/artwork-index.js", isLoaded: () => typeof SW5E_ARTWORK_INDEX !== "undefined" }
};
const _failedLazyCatalogs = new Set();

function registerLazyCatalog(key, spec) {
  const cleanKey = String(key || "").trim();
  if (!cleanKey || !spec || typeof spec !== "object") return false;
  const src = String(spec.src || "").trim();
  const isLoaded = typeof spec.isLoaded === "function" ? spec.isLoaded : null;
  if (!src || !isLoaded) return false;
  SW5E_LAZY_CATALOGS[cleanKey] = Object.freeze({ src, isLoaded });
  _failedLazyCatalogs.delete(cleanKey);
  return true;
}

function isLazyCatalogLoaded(key) {
  const entry = SW5E_LAZY_CATALOGS[key];
  return Boolean(entry && entry.isLoaded());
}

function ensureLazyCatalogs(keys) {
  const unique = [...new Set(Array.isArray(keys) ? keys : [keys])].filter(k => SW5E_LAZY_CATALOGS[k]);
  const pending = unique.filter(k => !SW5E_LAZY_CATALOGS[k].isLoaded());
  if (!pending.length) {
    if (typeof refreshCatalogCaches === "function") refreshCatalogCaches();
    if (typeof refreshConditionCatalogs === "function") refreshConditionCatalogs();
    if (typeof invalidateClassOptionCache === "function") invalidateClassOptionCache();
    return Promise.resolve();
  }
  return Promise.all(pending.map(k =>
    loadLazyScript(SW5E_LAZY_CATALOGS[k].src).then(() => {
      _failedLazyCatalogs.delete(k);
    }).catch(err => {
      _failedLazyCatalogs.add(k);
      throw err;
    })
  )).then(() => {
    if (typeof refreshCatalogCaches === "function") refreshCatalogCaches();
    if (typeof refreshConditionCatalogs === "function") refreshConditionCatalogs();
    if (typeof invalidateClassOptionCache === "function") invalidateClassOptionCache();
  });
}

function requiredCatalogsForCharacter(character) {
  if (!character || !character.profile) return [];
  const profile = character.profile;
  const session = character.session || {};
  const needed = [];
  if (!profile.isStatblock && String(profile.species || "").trim()) needed.push("species");
  if (!profile.isStatblock && String(profile.background || "").trim()) needed.push("backgrounds");
  const clsList = Array.isArray(profile.classes) ? profile.classes : [];
  const hasArchetype = Boolean(
    String(profile.archetype || "").trim() ||
    clsList.some(c => c && String(c.archetype || "").trim())
  );
  if (!profile.isStatblock && hasArchetype) needed.push("archetypes");
  const hasPowers = Boolean(
    (Array.isArray(session.forcePowers) && session.forcePowers.length) ||
    (Array.isArray(session.techPowers) && session.techPowers.length) ||
    (Array.isArray(profile.forcePowers) && profile.forcePowers.length) ||
    (Array.isArray(profile.techPowers) && profile.techPowers.length) ||
    clsList.some(c => c && ((Array.isArray(c.forcePowers) && c.forcePowers.length) || (Array.isArray(c.techPowers) && c.techPowers.length))) ||
    (Array.isArray(profile.statblock?.casting) && profile.statblock.casting.length) ||
    (Array.isArray(profile.statblock?.spellcasting) && profile.statblock.spellcasting.length) ||
    (Array.isArray(session.effects) && session.effects.some(e => e && (e.kind === "power" || String(e.id || "").startsWith("power:"))))
  );
  const isCastingClassName = name => {
    const clean = String(name || "").trim();
    if (!clean || typeof classRecord !== "function") return false;
    const rec = classRecord(clean);
    const ct = String(rec?.casterType || "").trim().toLowerCase();
    return Boolean((ct && ct !== "none") || Number(rec?.casterRatio) > 0);
  };
  const hasCastingClass = !profile.isStatblock && (
    isCastingClassName(profile.className) ||
    clsList.some(c => c && isCastingClassName(c.name))
  );
  if (hasPowers || hasCastingClass) needed.push("powers");
  const hasEquipment = Boolean(
    (Array.isArray(session.equipped) && session.equipped.length) ||
    (Array.isArray(profile.equipment) && profile.equipment.length)
  );
  if (hasEquipment) needed.push("equipment");
  const hasFeats = Boolean(
    (Array.isArray(session.feats) && session.feats.length) ||
    (Array.isArray(profile.feats) && profile.feats.length)
  );
  if (!profile.isStatblock && hasFeats) needed.push("feats");
  const _allFeatNames = [
    ...(Array.isArray(session.feats) ? session.feats : []),
    ...(Array.isArray(profile.feats) ? profile.feats : [])
  ].map(f => String(typeof f === "string" ? f : (f && f.name) || "").trim().toLowerCase());
  const hasImprovementFeat = _allFeatNames.some(n =>
    n === "class improvement" || n === "multiclass improvement" || n === "splashclass improvement"
  );
  const hasClassOptions = Boolean(
    (Array.isArray(session.classOptions) && session.classOptions.length) ||
    (Array.isArray(profile.classOptions) && profile.classOptions.length) ||
    clsList.some(c => c && Array.isArray(c.classOptions) && c.classOptions.length) ||
    session.classImprovementEnabled ||
    String(session.classImprovement || "").trim() ||
    (Array.isArray(session.classImprovements) && session.classImprovements.length) ||
    (Array.isArray(session.multiclassImprovements) && session.multiclassImprovements.length) ||
    (Array.isArray(session.splashclassImprovements) && session.splashclassImprovements.length) ||
    (Array.isArray(profile.classImprovements) && profile.classImprovements.length) ||
    (Array.isArray(profile.multiclassImprovements) && profile.multiclassImprovements.length) ||
    (Array.isArray(profile.splashclassImprovements) && profile.splashclassImprovements.length) ||
    hasImprovementFeat
  );
  if (!profile.isStatblock && hasClassOptions) needed.push("classOptions");
  return needed;
}

const _characterHydrationInFlightByKey = new Map();
function ensureCharacterCatalogs(character) {
  const needed = requiredCatalogsForCharacter(character).filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
  if (!needed.length) return Promise.resolve(false);
  const reqKey = needed.slice().sort().join(",");
  if (_characterHydrationInFlightByKey.has(reqKey)) return _characterHydrationInFlightByKey.get(reqKey);
  const p = ensureLazyCatalogs(needed)
    .then(() => true)
    .catch(() => false)
    .finally(() => { _characterHydrationInFlightByKey.delete(reqKey); });
  _characterHydrationInFlightByKey.set(reqKey, p);
  return p;
}

let _collectionsLoadPromise = null;
let _collectionsWired = false;
function ensureCollectionsLoaded() {
  if (typeof renderCollections === "function" && typeof wireCollections === "function") {
    if (!_collectionsWired) {
      _collectionsWired = true;
      wireCollections();
    }
    return Promise.resolve(true);
  }
  if (_collectionsLoadPromise) return _collectionsLoadPromise;
  _collectionsLoadPromise = loadLazyScript("application/collections.js")
    .then(() => {
      if (typeof wireCollections === "function" && !_collectionsWired) {
        _collectionsWired = true;
        wireCollections();
      }
      return typeof renderCollections === "function";
    })
    .catch(() => false)
    .finally(() => {
      _collectionsLoadPromise = null;
    });
  return _collectionsLoadPromise;
}

let _characterAuditLoadPromise = null;
let _failedCharacterAuditLoad = false;
function ensureCharacterAuditLoaded() {
  if (typeof auditCharacterCompleteness === "function" && typeof openCharacterAuditModal === "function") {
    return Promise.resolve(true);
  }
  if (_characterAuditLoadPromise) return _characterAuditLoadPromise;
  _characterAuditLoadPromise = loadLazyScript("application/character-audit.js")
    .then(() => {
      _failedCharacterAuditLoad = false;
      return typeof auditCharacterCompleteness === "function";
    })
    .catch(() => {
      _failedCharacterAuditLoad = true;
      return false;
    })
    .finally(() => {
      _characterAuditLoadPromise = null;
    });
  return _characterAuditLoadPromise;
}

function openCharacterAuditShell(trigger = null) {
  const trig = trigger || document.activeElement || null;
  if (typeof openCharacterAuditModal === "function" && typeof openFeatChoiceDialog === "function") {
    openCharacterAuditModal(trig);
    return Promise.resolve();
  }
  return Promise.all([ensureCharacterAuditLoaded(), ensureCollectionsLoaded()]).then(([loaded]) => {
    if (loaded && typeof openCharacterAuditModal === "function") {
      openCharacterAuditModal(trig);
    } else if (!loaded) {
      notice = "Could not load Setup Audit module.";
      render();
    }
  });
}

let _bgCharacterAuditScheduled = false;
function scheduleBackgroundCharacterAuditLoad(character) {
  if (!character || character.profile?.isStatblock || _appMode === "gm") return;
  if (typeof auditCharacterCompleteness === "function" || _failedCharacterAuditLoad || _bgCharacterAuditScheduled) return;
  _bgCharacterAuditScheduled = true;
  const run = () => {
    _bgCharacterAuditScheduled = false;
    const cur = app.character;
    if (!cur || cur.profile?.isStatblock || _appMode === "gm") return;
    if (typeof auditCharacterCompleteness === "function" || _failedCharacterAuditLoad) return;
    ensureCharacterAuditLoaded().then(loaded => {
      if (!loaded) return;
      const nowChar = app.character;
      const stillSame = nowChar === cur ||
        Boolean(cur.profile?.id && nowChar?.profile?.id === cur.profile.id);
      if (!stillSame || !nowChar || nowChar.profile?.isStatblock) return;
      if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
      _syncTopFeedbackUndoAndAudit(nowChar);
      if (getElementById("binderDetails")?.open) {
        _renderBinderNow(nowChar.profile, nowChar.session);
      }
    });
  };
  if (typeof setTimeout === "function") setTimeout(run, 0);
  else Promise.resolve().then(run);
}

function ensureWebsiteImporterLoaded() {
  const tasks = [
    ensureLazyCatalogs(["classOptions", "archetypes", "species", "backgrounds", "powers", "equipment", "feats"]),
    ensureCharacterAuditLoaded(),
    ensureCollectionsLoaded(),
    typeof readWebsiteExport === "function" ? Promise.resolve() : loadLazyScript("application/importers/sw5e-website.js"),
    typeof wireImportDialog === "function" ? Promise.resolve() : loadLazyScript("application/import-dialog.js")
  ];
  return Promise.all(tasks).then(() => {
    if (typeof wireImportDialog === "function") wireImportDialog();
  });
}

function wireImportDialogShell() {
  if (typeof wireImportDialog === "function") {
    wireImportDialog();
    return;
  }
  const impBtn = getElementById("importButton");
  const fileInput = getElementById("characterFile");
  if (impBtn && !impBtn._sw5eImportWired) {
    impBtn._sw5eImportWired = true;
    impBtn.addEventListener("click", () => getElementById("characterFile")?.click());
  }
  if (fileInput && !fileInput._sw5eLazyImportWired) {
    fileInput._sw5eLazyImportWired = true;
    const onFirstImport = event => {
      if (typeof onImportFile === "function") return;
      ensureWebsiteImporterLoaded()
        .then(() => {
          if (typeof onImportFile === "function") onImportFile(event);
        })
        .catch(() => {
          const err = getElementById("loadError");
          if (err) {
            err.textContent = "Could not load Character Importer module.";
            err.hidden = false;
          }
        });
    };
    fileInput.addEventListener("change", onFirstImport);
  }
}

function openGlobalSearch(trigger = null) {
  const trig = trigger || document.activeElement || null;
  const need = ["classOptions", "archetypes", "powers", "species", "backgrounds", "equipment", "feats"];
  if (typeof openGlobalSearchModal === "function" && need.every(isLazyCatalogLoaded)) {
    openGlobalSearchModal(trig);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(need),
    typeof openGlobalSearchModal === "function" ? Promise.resolve() : loadLazyScript("application/global-search.js")
  ])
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
  const need = ["classOptions", "species", "backgrounds", "archetypes", "powers", "equipment", "feats"];
  if (typeof openCharacterCreator === "function" && typeof auditCharacterCompleteness === "function" && typeof featAbilityOptions === "function" && need.every(isLazyCatalogLoaded) && typeof SW5E_SPECIES_FLAVOR !== "undefined") {
    openCharacterCreator(trig);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(need),
    ensureCharacterAuditLoaded(),
    ensureCollectionsLoaded(),
    typeof openCharacterCreator === "function" ? Promise.resolve() : loadLazyScript("application/creator.js"),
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
  if (typeof openStatblockImportModal === "function" && isLazyCatalogLoaded("powers")) {
    openStatblockImportModal(trig, opts);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(["powers"]),
    typeof openStatblockImportModal === "function" ? Promise.resolve() : loadLazyScript("application/importers/statblock-importer.js")
  ])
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
  if (typeof openStatblockBrowserModal === "function" && isLazyCatalogLoaded("statblocks") && isLazyCatalogLoaded("powers")) {
    openStatblockBrowserModal(trig, opts);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(["statblocks", "powers"]),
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
  const need = ["archetypes", "powers", "equipment"];
  if (typeof openCompanionsModal === "function" && need.every(isLazyCatalogLoaded)) {
    openCompanionsModal(trig, opts);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(need),
    typeof openCompanionsModal === "function" ? Promise.resolve() : loadLazyScript("application/companions.js")
  ])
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
  if (typeof openStatblockCreatorModal === "function" && isLazyCatalogLoaded("powers")) {
    openStatblockCreatorModal(trig, opts);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(["powers"]),
    typeof openStatblockCreatorModal === "function" ? Promise.resolve() : loadLazyScript("application/statblock-creator.js")
  ])
    .then(() => {
      if (typeof openStatblockCreatorModal === "function") openStatblockCreatorModal(trig, opts);
    })
    .catch(() => {
      notice = "Could not load Statblock Creator module.";
      render();
    });
}

let _appearanceLoadPromise = null;
function openPreferencesShell(trigger, opts = {}) {
  closeAllTopBarMenus();
  const trig = trigger || document.activeElement || null;
  if (typeof openPreferencesModal === "function") {
    openPreferencesModal(trig, opts);
    return Promise.resolve();
  }
  if (typeof openAppearanceModal === "function") {
    openAppearanceModal(trig, opts);
    return Promise.resolve();
  }
  if (_appearanceLoadPromise) return _appearanceLoadPromise;
  _appearanceLoadPromise = loadLazyScript("application/appearance.js")
    .then(() => {
      if (typeof openPreferencesModal === "function") openPreferencesModal(trig, opts);
      else if (typeof openAppearanceModal === "function") openAppearanceModal(trig, opts);
    })
    .catch(() => {
      notice = "Unable to load Preferences offline.";
      render();
    })
    .finally(() => { _appearanceLoadPromise = null; });
  return _appearanceLoadPromise;
}
function openAppearanceShell(trigger, opts = {}) {
  return openPreferencesShell(trigger, { tab: "theme", ...(opts || {}) });
}

let _aboutLoadPromise = null;
function openAboutShell(trigger) {
  closeAllTopBarMenus();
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
  closeAllTopBarMenus();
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

let _appMode = "player";
let _gmWorkspaceLoadPromise = null;

function getAppMode() {
  return _appMode;
}

function ensurePlaySurfaceLoaded() {
  return typeof renderPlayViewSurface === "function"
    ? Promise.resolve()
    : loadLazyScript("application/play-surface.js");
}

function ensureGmWorkspaceLoaded() {
  const loaded = typeof createGmEncounter === "function" &&
    typeof buildGmTurnOrder === "function" &&
    typeof mountGmWorkspace === "function" &&
    typeof renderGmRosterPane === "function" &&
    typeof renderGmStagePane === "function" &&
    typeof renderPlayViewSurface === "function" &&
    typeof renderStatblockActions === "function" &&
    typeof renderGmSoloTurnView === "function" &&
    Boolean(document.querySelector('[data-lazy-href="styles/gm.css"]'));
  if (loaded) return Promise.resolve();
  if (_gmWorkspaceLoadPromise) return _gmWorkspaceLoadPromise;
  const styleP = document.querySelector('[data-lazy-href="styles/gm.css"]')
    ? Promise.resolve()
    : loadLazyStyle("styles/gm.css");
  const scriptsP = (typeof createGmEncounter === "function"
    ? Promise.resolve()
    : loadLazyScript("application/gm-state.js"))
    .then(() => typeof buildGmTurnOrder === "function"
      ? Promise.resolve()
      : loadLazyScript("application/gm-engine.js"))
    .then(() => typeof mountGmWorkspace === "function"
      ? Promise.resolve()
      : loadLazyScript("application/gm-ui.js"))
    .then(() => typeof renderGmRosterPane === "function"
      ? Promise.resolve()
      : loadLazyScript("application/gm-roster.js"))
    .then(() => typeof renderGmStagePane === "function"
      ? Promise.resolve()
      : loadLazyScript("application/gm-overview.js"))
    .then(() => typeof renderPlayViewSurface === "function"
      ? Promise.resolve()
      : loadLazyScript("application/play-surface.js"))
    .then(() => typeof renderStatblockActions === "function"
      ? Promise.resolve()
      : loadLazyScript("application/statblock-sheet.js"))
    .then(() => typeof renderGmSoloTurnView === "function"
      ? Promise.resolve()
      : loadLazyScript("application/gm-detail.js"));
  _gmWorkspaceLoadPromise = Promise.all([styleP, scriptsP])
    .catch(err => {
      _gmWorkspaceLoadPromise = null;
      throw err;
    });
  return _gmWorkspaceLoadPromise;
}

function _syncModeSwitcherButtons() {
  const isGm = _appMode === "gm";
  const playerBtn = getElementById("modePlayerBtn");
  const gmBtn = getElementById("modeGmBtn");
  if (playerBtn) {
    playerBtn.classList.toggle("is-active", !isGm);
    playerBtn.setAttribute("aria-pressed", String(!isGm));
  }
  if (gmBtn) {
    gmBtn.classList.toggle("is-active", isGm);
    gmBtn.setAttribute("aria-pressed", String(isGm));
  }
  if (document.body) {
    document.body.dataset.appMode = _appMode;
  }
}

function syncTopBarForAppMode() {
  _syncModeSwitcherButtons();
  _syncTopFeedbackUndoAndAudit(app.character);
}

function showGmWorkspaceNotice(message) {
  notice = String(message || "");
  const noticeEl = getElementById("notice");
  const fbEl = getElementById("feedback");
  if (noticeEl) noticeEl.textContent = notice;
  if (fbEl) fbEl.hidden = !notice;
  _syncTopFeedbackUndoAndAudit(app.character);
}

function handleModeAwareUndo() {
  if (_appMode === "gm" && typeof undoGmEncounter === "function") {
    const restored = undoGmEncounter();
    if (restored) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      const msg = typeof getGmNotice === "function" ? getGmNotice() : "Undid encounter change";
      showGmWorkspaceNotice(msg);
    }
    return;
  }
  undo();
}

const GM_RETURN_BREADCRUMB_KEY = "sw5e-character-viewer:gm-return:v1";
let _gmReturnBreadcrumbMem = null;

function _normalizeGmReturnBreadcrumb(raw) {
  if (!raw || typeof raw !== "object") return null;
  const encounterId = String(raw.encounterId || "").trim();
  if (!encounterId) return null;
  return {
    encounterId,
    encounterName: String(raw.encounterName || "Encounter"),
    round: Number.isFinite(Number(raw.round)) ? Math.max(0, Math.trunc(Number(raw.round))) : 0,
    started: Boolean(raw.started),
    activeTurnKey: raw.activeTurnKey ? String(raw.activeTurnKey) : null,
    actingTurnName: String(raw.actingTurnName || ""),
    inspectedTurnKey: raw.inspectedTurnKey ? String(raw.inspectedTurnKey) : null,
    inspectedTurnName: String(raw.inspectedTurnName || ""),
    prepPreviewTurnKey: raw.prepPreviewTurnKey ? String(raw.prepPreviewTurnKey) : null,
    rosterDrawerOpen: Boolean(raw.rosterDrawerOpen),
    stageViewMode: raw.stageViewMode ? String(raw.stageViewMode) : null,
    combatantId: raw.combatantId ? String(raw.combatantId) : null,
    combatantName: String(raw.combatantName || "Combatant"),
    combatantKind: String(raw.combatantKind || ""),
    squadId: raw.squadId ? String(raw.squadId) : null,
    slotId: raw.slotId ? String(raw.slotId) : null,
    companionId: raw.companionId ? String(raw.companionId) : null,
    ephemeral: Boolean(raw.ephemeral),
    prevActiveSlotId: raw.prevActiveSlotId ? String(raw.prevActiveSlotId) : null,
    openedAt: Number.isFinite(Number(raw.openedAt)) ? Number(raw.openedAt) : Date.now()
  };
}

function getGmReturnBreadcrumb() {
  try {
    if (typeof sessionStorage !== "undefined" && typeof sessionStorage.getItem === "function") {
      const rawStr = sessionStorage.getItem(GM_RETURN_BREADCRUMB_KEY);
      if (rawStr) {
        const parsed = _normalizeGmReturnBreadcrumb(JSON.parse(rawStr));
        if (parsed) {
          _gmReturnBreadcrumbMem = parsed;
          return Object.assign({}, parsed);
        }
      }
    }
  } catch {}
  return _gmReturnBreadcrumbMem ? Object.assign({}, _gmReturnBreadcrumbMem) : null;
}

function setGmReturnBreadcrumb(ctx) {
  const clean = _normalizeGmReturnBreadcrumb(ctx);
  if (!clean) {
    clearGmReturnBreadcrumb();
    return null;
  }
  _gmReturnBreadcrumbMem = clean;
  try {
    if (typeof sessionStorage !== "undefined" && typeof sessionStorage.setItem === "function") {
      sessionStorage.setItem(GM_RETURN_BREADCRUMB_KEY, JSON.stringify(clean));
    }
  } catch {}
  return Object.assign({}, clean);
}

function clearGmReturnBreadcrumb() {
  _gmReturnBreadcrumbMem = null;
  try {
    if (typeof sessionStorage !== "undefined" && typeof sessionStorage.removeItem === "function") {
      sessionStorage.removeItem(GM_RETURN_BREADCRUMB_KEY);
    }
  } catch {}
}

function _gmBridgeCharKey(character) {
  if (!character || !character.profile) return "";
  const prof = character.profile;
  return String(prof.id || "") + "|" + String(prof.name || "") + "|" + (prof.isStatblock ? "sb" : "pc");
}

function getMountedFullSheetCharacterSnapshot() {
  if (typeof app === "undefined" || !app || !app.character) return null;
  return {
    character: app.character,
    charKey: _gmBridgeCharKey(app.character),
    activeSlotId: app.activeSlotId || null,
    mountedActorTarget: app.mountedActorTarget ? Object.assign({}, app.mountedActorTarget) : null
  };
}

function mountGmFullSheetCharacter(spec) {
  if (!spec || typeof app === "undefined" || !app) {
    return { ok: false, reason: "App state unavailable" };
  }
  const prevActiveSlotId = app.mountedActorTarget?.prevActiveSlotId ?? (app.activeSlotId || null);
  const prevHistory = Array.isArray(app.history) ? structuredClone(app.history) : [];

  if (spec.slotId) {
    const slot = Array.isArray(app.slots) ? app.slots.find(s => s && s.id === spec.slotId) : null;
    if (!slot) return { ok: false, reason: "Linked character slot not found" };
    if (typeof clearMountedActorTarget === "function") clearMountedActorTarget();
    else app.mountedActorTarget = null;
    if (typeof switchCharacterSlot === "function") {
      switchCharacterSlot(slot.id);
    } else {
      app.activeSlotId = slot.id;
      app.character = slot.character;
    }
    return {
      ok: true,
      ephemeral: false,
      prevActiveSlotId,
      openedCharKey: _gmBridgeCharKey(app.character)
    };
  }

  if (spec.character) {
    const target = Object.assign(
      { kind: "statblock" },
      spec.mountedActorTarget && typeof spec.mountedActorTarget === "object" ? spec.mountedActorTarget : {},
      { prevActiveSlotId }
    );
    if (typeof setMountedActorTarget === "function") setMountedActorTarget(target);
    else app.mountedActorTarget = target;
    app.activeSlotId = null;
    app.character = spec.character;
    app.history = [];
    return {
      ok: true,
      ephemeral: true,
      prevActiveSlotId,
      prevHistory,
      mountedActorTarget: Object.assign({}, target),
      openedCharKey: _gmBridgeCharKey(app.character)
    };
  }

  return { ok: false, reason: "Unable to mount full sheet" };
}

function restorePlayerSheetAfterGmBridge(bridgeCtx) {
  if (typeof app === "undefined" || !app) return;
  const activeMount = app.mountedActorTarget || null;
  if (!activeMount && !(bridgeCtx && bridgeCtx.ephemeral)) return;
  const prevSlotId = activeMount?.prevActiveSlotId ?? bridgeCtx?.prevActiveSlotId ?? null;
  if (typeof clearMountedActorTarget === "function") clearMountedActorTarget();
  else app.mountedActorTarget = null;
  const restoredSlot = prevSlotId && Array.isArray(app.slots)
    ? (app.slots.find(s => s && s.id === prevSlotId) || null)
    : null;
  app.activeSlotId = restoredSlot ? restoredSlot.id : null;
  app.character = restoredSlot ? restoredSlot.character : null;
  if (Array.isArray(bridgeCtx?.prevHistory)) app.history = structuredClone(bridgeCtx.prevHistory);
  if (typeof save === "function") save();
}

function _syncGmReturnToEncounterBar() {
  const playEl = getElementById("playSheet");
  const existing = getElementById("gmReturnToEncounterBar");
  const breadcrumb = (_appMode !== "gm") ? getGmReturnBreadcrumb() : null;
  if (!breadcrumb) {
    if (existing) existing.hidden = true;
    return;
  }

  if (typeof document !== "undefined" && !document.querySelector('[data-lazy-href="styles/gm.css"]')) {
    loadLazyStyle("styles/gm.css").catch(() => {});
  }

  let bar = existing;
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "gmReturnToEncounterBar";
    bar.className = "gmReturnBar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Active GM encounter");

    const info = document.createElement("div");
    info.className = "gmReturnBarInfo";

    const badge = document.createElement("span");
    badge.className = "gmReturnBarBadge";
    badge.textContent = "GM Encounter";

    const meta = document.createElement("span");
    meta.id = "gmReturnToEncounterMeta";
    meta.className = "gmReturnBarMeta";

    info.append(badge, meta);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "gmReturnToEncounterBtn";
    btn.className = "gmReturnBarBtn";
    btn.textContent = "← Return to Encounter";
    btn.addEventListener("click", () => {
      if (typeof returnToGmEncounterFromFullSheet === "function") {
        returnToGmEncounterFromFullSheet();
      } else {
        setAppMode("gm");
      }
    });

    bar.append(info, btn);
    if (playEl && playEl.parentNode) {
      playEl.parentNode.insertBefore(bar, playEl);
    } else if (playEl) {
      playEl.prepend(bar);
    }
  }

  const metaEl = bar.querySelector("#gmReturnToEncounterMeta");
  if (metaEl) {
    const parts = [breadcrumb.encounterName || "Encounter"];
    if (breadcrumb.started && breadcrumb.round > 0) {
      parts.push("Round " + breadcrumb.round);
    } else {
      parts.push("Pre-combat");
    }
    if (breadcrumb.actingTurnName && breadcrumb.started) {
      parts.push("Acting: " + breadcrumb.actingTurnName);
    }
    if (breadcrumb.combatantName && breadcrumb.combatantName !== breadcrumb.actingTurnName) {
      parts.push("Viewing: " + breadcrumb.combatantName);
    }
    metaEl.textContent = parts.join(" · ");
  }
  bar.hidden = false;
}

function setAppMode(mode) {
  const target = mode === "gm" ? "gm" : "player";
  closeAllTopBarMenus();
  const pendingBreadcrumb = target === "gm" && _appMode !== "gm" ? getGmReturnBreadcrumb() : null;
  if (pendingBreadcrumb && typeof returnToGmEncounterFromFullSheet === "function") {
    return returnToGmEncounterFromFullSheet();
  }
  if (_appMode === target) {
    _syncModeSwitcherButtons();
    if (target === "gm" && typeof renderGmWorkspace === "function") renderGmWorkspace();
    return Promise.resolve(_appMode);
  }
  _appMode = target;
  _syncModeSwitcherButtons();

  const gmHost = getElementById("gmWorkspace");
  if (target === "player") {
    if (gmHost) gmHost.hidden = true;
    render();
    return Promise.resolve("player");
  }

  // Switching to GM mode: hide Player surfaces, show GM host, lazy-load GM modules
  const emptyEl = getElementById("emptySheet");
  const playEl = getElementById("playSheet");
  const stickyEl = getElementById("stickyState");
  const mobileNav = document.querySelector(".mobileNav");
  if (emptyEl) emptyEl.hidden = true;
  if (playEl) playEl.hidden = true;
  _syncGmReturnToEncounterBar();
  if (stickyEl) stickyEl.hidden = true;
  if (mobileNav) mobileNav.hidden = true;
  if (gmHost) gmHost.hidden = false;
  applyThemeAttributes();
  _syncTopFeedbackUndoAndAudit(app.character);

  return ensureGmWorkspaceLoaded()
    .then(() => {
      if (_appMode !== "gm") return _appMode;
      if (pendingBreadcrumb && typeof applyGmReturnBreadcrumbOnGmLoad === "function") {
        applyGmReturnBreadcrumbOnGmLoad(pendingBreadcrumb);
      }
      if (typeof mountGmWorkspace === "function") mountGmWorkspace(gmHost);
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      applyThemeAttributes();
      _syncTopFeedbackUndoAndAudit(app.character);
      return "gm";
    })
    .catch(() => {
      if (_appMode === "gm") {
        notice = "Unable to load GM Combat Tracker offline.";
        if (gmHost) {
          gmHost.replaceChildren();
          const errP = document.createElement("p");
          errP.className = "danger";
          errP.textContent = "Unable to load GM Combat Tracker offline.";
          gmHost.appendChild(errP);
        }
        _syncTopFeedbackUndoAndAudit(app.character);
      }
      return _appMode;
    });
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

function isCharacterAppearanceTarget() {
  return Boolean(app.character && app.character.session && _appMode !== "gm");
}

function getEffectiveAppearance() {
  const useChar = isCharacterAppearanceTarget();
  const ga = typeof getGlobalAppearance === "function"
    ? getGlobalAppearance()
    : (app && app.globalAppearance ? app.globalAppearance : null);
  if (typeof resolveEffectiveAppearance === "function") {
    return resolveEffectiveAppearance(useChar ? app.character.session : null, ga);
  }
  const src = useChar ? app.character.session : (ga || {});
  return {
    faction: typeof normalizeFactionSkin === "function" ? normalizeFactionSkin(src?.faction) : "",
    customPalette: typeof normalizeCustomPalette === "function" ? normalizeCustomPalette(src?.customPalette) : { primary: "", trim: "", secondary: "" },
    factionSymbol: typeof normalizeFactionSymbol === "function" ? normalizeFactionSymbol(src?.factionSymbol) : "match",
    factionSymbolLayout: typeof normalizeFactionSymbolLayout === "function" ? normalizeFactionSymbolLayout(src?.factionSymbolLayout) : { position: "top-right", size: "md" },
    uiDecorators: typeof normalizeUiDecorators === "function" ? normalizeUiDecorators(src?.uiDecorators) : { headerAccents: [], panelFlairs: [], portraitFrames: [], headerAccent: "none", panelFlair: "none", portraitFrame: "none" },
    source: useChar ? "character" : "global"
  };
}

function setFactionSymbol(symbolId) {
  const nextSym = typeof normalizeFactionSymbol === "function"
    ? normalizeFactionSymbol(symbolId)
    : "match";
  const eff = getEffectiveAppearance();
  if (nextSym === eff.factionSymbol) return;
  const label = typeof getFactionSymbolById === "function"
    ? (getFactionSymbolById(nextSym)?.label || nextSym)
    : nextSym;
  if (isCharacterAppearanceTarget()) {
    update("Symbol: " + label, session => {
      session.factionSymbol = nextSym;
      if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
      session.appearanceOverrides.factionSymbol = true;
    });
  } else if (typeof updateGlobalAppearance === "function") {
    updateGlobalAppearance("Symbol: " + label, ga => {
      ga.factionSymbol = nextSym;
    });
  }
}

function setFactionSymbolLayout(patch) {
  const eff = getEffectiveAppearance();
  const cur = typeof normalizeFactionSymbolLayout === "function"
    ? normalizeFactionSymbolLayout(eff.factionSymbolLayout)
    : { position: "top-right", size: "md" };
  const next = typeof normalizeFactionSymbolLayout === "function"
    ? normalizeFactionSymbolLayout({ ...cur, ...(patch && typeof patch === "object" ? patch : {}) })
    : { ...cur };
  if (next.position === cur.position && next.size === cur.size) return;
  const posMeta = typeof SW5E_SYMBOL_POSITIONS !== "undefined"
    ? SW5E_SYMBOL_POSITIONS.find(p => p.id === next.position)
    : null;
  const sizeMeta = typeof SW5E_SYMBOL_SIZES !== "undefined"
    ? SW5E_SYMBOL_SIZES.find(s => s.id === next.size)
    : null;
  const changedLabel = next.position !== cur.position
    ? ("Crest position: " + (posMeta?.label || next.position))
    : ("Crest size: " + (sizeMeta?.label || next.size));
  if (isCharacterAppearanceTarget()) {
    update(changedLabel, session => {
      session.factionSymbolLayout = next;
      if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
      session.appearanceOverrides.factionSymbolLayout = true;
    });
  } else if (typeof updateGlobalAppearance === "function") {
    updateGlobalAppearance(changedLabel, ga => {
      ga.factionSymbolLayout = next;
    });
  }
}

const _CUSTOM_PALETTE_CSS_PROPS = Object.freeze([
  "--blue",
  "--blue-soft",
  "--theme-chrome-accent",
  "--faction-trim",
  "--faction-watermark-color",
  "--theme-chrome-secondary"
]);

function setCustomPaletteSlot(slotKey, hex) {
  if (slotKey !== "primary" && slotKey !== "trim" && slotKey !== "secondary") return;
  const normHex = typeof normalizeHexColor === "function" ? normalizeHexColor(hex) : "";
  const eff = getEffectiveAppearance();
  const cur = typeof normalizeCustomPalette === "function"
    ? normalizeCustomPalette(eff.customPalette)
    : { primary: "", trim: "", secondary: "" };
  if (cur[slotKey] === normHex) return;
  const slotMeta = typeof CUSTOM_PALETTE_SLOTS !== "undefined"
    ? CUSTOM_PALETTE_SLOTS.find(s => s.key === slotKey)
    : null;
  const label = slotMeta ? slotMeta.label : slotKey;
  const actionLabel = normHex ? ("Custom " + label + ": " + normHex.toUpperCase()) : ("Cleared custom " + label);
  if (isCharacterAppearanceTarget()) {
    update(actionLabel, session => {
      const next = typeof normalizeCustomPalette === "function"
        ? normalizeCustomPalette(cur)
        : { primary: "", trim: "", secondary: "" };
      next[slotKey] = normHex;
      session.customPalette = next;
      if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
      session.appearanceOverrides.customPalette = true;
    });
  } else if (typeof updateGlobalAppearance === "function") {
    updateGlobalAppearance(actionLabel, ga => {
      const next = typeof normalizeCustomPalette === "function"
        ? normalizeCustomPalette(ga.customPalette)
        : { primary: "", trim: "", secondary: "" };
      next[slotKey] = normHex;
      ga.customPalette = next;
    });
  }
}

function resetCustomPalette() {
  const eff = getEffectiveAppearance();
  if (typeof hasCustomPalette === "function" && !hasCustomPalette(eff.customPalette)) return;
  if (isCharacterAppearanceTarget()) {
    update("Reset custom palette slots", session => {
      session.customPalette = { primary: "", trim: "", secondary: "" };
      if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
      session.appearanceOverrides.customPalette = true;
    });
  } else if (typeof updateGlobalAppearance === "function") {
    updateGlobalAppearance("Reset custom palette slots", ga => {
      ga.customPalette = { primary: "", trim: "", secondary: "" };
    });
  }
}

function applyCustomPaletteTokens(customPalette, faction, isLight) {
  const targets = [document.documentElement?.style, document.body?.style].filter(Boolean);
  if (!targets.length) return;
  const clearProp = prop => {
    for (const st of targets) st.removeProperty(prop);
  };
  const setProp = (prop, val) => {
    for (const st of targets) st.setProperty(prop, val);
  };
  const cp = typeof normalizeCustomPalette === "function"
    ? normalizeCustomPalette(customPalette)
    : { primary: "", trim: "", secondary: "" };
  if (!(cp.primary || cp.trim || cp.secondary)) {
    for (const prop of _CUSTOM_PALETTE_CSS_PROPS) clearProp(prop);
    return;
  }
  const surfaces = typeof resolvePaletteSurfaceHexes === "function"
    ? resolvePaletteSurfaceHexes(faction, isLight)
    : (isLight ? ["#ffffff", "#f5f8fa"] : ["#141c23", "#19232c"]);

  if (cp.primary) {
    const guarded = typeof enforceWcagContrast === "function"
      ? enforceWcagContrast(cp.primary, surfaces, 4.5)
      : { hex: cp.primary };
    const rgb = typeof hexToRgb === "function" ? hexToRgb(guarded.hex) : null;
    setProp("--blue", guarded.hex);
    if (rgb) {
      setProp("--blue-soft", "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + (isLight ? "0.10" : "0.13") + ")");
    }
  } else {
    clearProp("--blue");
    clearProp("--blue-soft");
  }

  if (cp.trim) {
    const guarded = typeof enforceWcagContrast === "function"
      ? enforceWcagContrast(cp.trim, surfaces, 3.0)
      : { hex: cp.trim };
    setProp("--theme-chrome-accent", guarded.hex);
    setProp("--faction-trim", guarded.hex);
    setProp("--faction-watermark-color", guarded.hex);
  } else {
    clearProp("--theme-chrome-accent");
    clearProp("--faction-trim");
    clearProp("--faction-watermark-color");
  }

  if (cp.secondary) {
    const guarded = typeof enforceWcagContrast === "function"
      ? enforceWcagContrast(cp.secondary, surfaces, 3.0)
      : { hex: cp.secondary };
    setProp("--theme-chrome-secondary", guarded.hex);
  } else {
    clearProp("--theme-chrome-secondary");
  }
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
  const sheetWidth = typeof getSheetWidth === "function" ? getSheetWidth() : "standard";
  app.sheetWidth = sheetWidth;
  document.documentElement.setAttribute("data-sheet-width", sheetWidth);
  document.body.setAttribute("data-sheet-width", sheetWidth);
  const eff = getEffectiveAppearance();
  const faction = eff.faction || "";
  if (faction) {
    document.documentElement.setAttribute("data-faction", faction);
    document.body.setAttribute("data-faction", faction);
  } else {
    document.documentElement.removeAttribute("data-faction");
    document.body.removeAttribute("data-faction");
  }
  const factionSymbol = eff.factionSymbol || "match";
  const resolvedSymbol = typeof resolveFactionSymbol === "function"
    ? resolveFactionSymbol(faction, factionSymbol)
    : null;
  if (factionSymbol === "none") {
    document.documentElement.setAttribute("data-faction-symbol", "none");
    document.body.setAttribute("data-faction-symbol", "none");
  } else if (resolvedSymbol && resolvedSymbol.id && resolvedSymbol.url) {
    document.documentElement.setAttribute("data-faction-symbol", resolvedSymbol.id);
    document.body.setAttribute("data-faction-symbol", resolvedSymbol.id);
  } else {
    document.documentElement.removeAttribute("data-faction-symbol");
    document.body.removeAttribute("data-faction-symbol");
  }
  const uiDec = eff.uiDecorators || { headerAccents: [], panelFlairs: [], portraitFrames: [], headerAccent: "none", panelFlair: "none", portraitFrame: "none" };
  const headerTokens = Array.isArray(uiDec.headerAccents) ? uiDec.headerAccents : [];
  const panelTokens = Array.isArray(uiDec.panelFlairs) ? uiDec.panelFlairs : [];
  const portraitTokens = Array.isArray(uiDec.portraitFrames) ? uiDec.portraitFrames : [];
  if (headerTokens.length) {
    const val = headerTokens.join(" ");
    document.documentElement.setAttribute("data-header-decorators", val);
    document.body.setAttribute("data-header-decorators", val);
  } else {
    document.documentElement.removeAttribute("data-header-decorators");
    document.body.removeAttribute("data-header-decorators");
  }
  if (panelTokens.length) {
    const val = panelTokens.join(" ");
    document.documentElement.setAttribute("data-panel-decorators", val);
    document.body.setAttribute("data-panel-decorators", val);
  } else {
    document.documentElement.removeAttribute("data-panel-decorators");
    document.body.removeAttribute("data-panel-decorators");
  }
  if (portraitTokens.length) {
    const val = portraitTokens.join(" ");
    document.documentElement.setAttribute("data-portrait-decorators", val);
    document.body.setAttribute("data-portrait-decorators", val);
  } else {
    document.documentElement.removeAttribute("data-portrait-decorators");
    document.body.removeAttribute("data-portrait-decorators");
  }
  applyCustomPaletteTokens(eff.customPalette, faction, isLight);
  syncFactionWatermark(faction, factionSymbol);
  syncHeaderClassEmblem(headerTokens.includes("class-emblem") ? "class-emblem" : "none");
  syncHolopadPhaseSeed(baseTheme);
  syncStarfieldShell(baseTheme);
}

function _resolveWatermarkHost() {
  if (_appMode === "gm") {
    const gmHost = getElementById("gmWorkspace");
    if (gmHost && !gmHost.hidden) {
      return gmHost.querySelector(".gmHeader") || gmHost.querySelector(".gmEmptyCard") || gmHost;
    }
  }
  if (app.character) {
    const dash = getElementById("dashboard");
    if (dash) return dash;
  }
  return getElementById("emptySheet") || getElementById("dashboard");
}

function syncFactionWatermark(faction = undefined, factionSymbol = undefined, factionSymbolLayout = undefined) {
  const host = _resolveWatermarkHost();
  const dashboard = getElementById("dashboard");
  let stage = host ? host.querySelector(":scope > .factionWatermarkStage") : null;
  let el = getElementById("factionWatermark");
  const eff = getEffectiveAppearance();
  const effFaction = faction !== undefined ? faction : (eff.faction || "");
  const effSymbol = factionSymbol !== undefined ? factionSymbol : (eff.factionSymbol || "match");
  const rawLayout = factionSymbolLayout !== undefined
    ? factionSymbolLayout
    : eff.factionSymbolLayout;
  const layout = typeof normalizeFactionSymbolLayout === "function"
    ? normalizeFactionSymbolLayout(rawLayout)
    : { position: "top-right", size: "md" };
  let resolved = null;
  if (typeof resolveFactionSymbol === "function") {
    resolved = resolveFactionSymbol(effFaction, effSymbol);
  } else {
    const meta = effFaction && typeof getFactionSkinById === "function" ? getFactionSkinById(effFaction) : null;
    if (meta && meta.id && meta.ready && meta.crestUrl) {
      resolved = { mode: "match", id: meta.id, label: meta.label, url: meta.crestUrl, aurebeshDecode: Boolean(meta.aurebeshDecode) };
    }
  }
  // Hide any stale watermark stages on inactive hosts
  for (const stale of document.querySelectorAll(".factionWatermarkStage")) {
    if (!stage || stale !== stage) stale.hidden = true;
  }
  if (!host || !resolved || !resolved.id || !resolved.url) {
    if (el) {
      el.hidden = true;
      el.removeAttribute("data-faction-crest");
      el.dataset.symbolPos = layout.position;
      el.dataset.symbolSize = layout.size;
      if (typeof applySvgMaskIcon === "function") applySvgMaskIcon(el, "");
    }
    if (stage) stage.hidden = true;
    return;
  }
  if (host !== dashboard && host.style && !host.style.position && typeof getComputedStyle === "function" && getComputedStyle(host).position === "static") {
    host.style.position = "relative";
  }
  if (!stage) {
    stage = document.createElement("div");
    stage.className = "factionWatermarkStage";
    stage.setAttribute("aria-hidden", "true");
    host.insertBefore(stage, host.firstChild);
  } else if (stage !== host.firstChild) {
    host.insertBefore(stage, host.firstChild);
  }
  stage.hidden = false;
  if (!el) {
    el = document.createElement("span");
    el.id = "factionWatermark";
    el.className = "factionWatermark";
    el.setAttribute("aria-hidden", "true");
    stage.appendChild(el);
  } else if (el.parentElement !== stage) {
    stage.appendChild(el);
  }
  el.hidden = false;
  el.dataset.symbolPos = layout.position;
  el.dataset.symbolSize = layout.size;
  if (el.dataset.factionCrest !== resolved.id) {
    el.dataset.factionCrest = resolved.id;
    if (typeof applySvgMaskIcon === "function") {
      applySvgMaskIcon(el, "./" + resolved.url);
    }
    if (resolved.aurebeshDecode && typeof triggerAurebeshDecodeFlash === "function") {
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
  const hasClassEmblem = Array.isArray(headerAccent)
    ? headerAccent.includes("class-emblem")
    : headerAccent === "class-emblem";
  const preset = (hasClassEmblem && app.character && typeof resolveClassThemePreset === "function")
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
    if (cfg.hyperspace && switchedChar && typeof triggerStarfieldHyperspace === "function") triggerStarfieldHyperspace({ deferFrames: 2 });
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
          triggerStarfieldHyperspace({ deferFrames: 2 });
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
  const need = ["classOptions", "archetypes", "backgrounds", "powers", "equipment", "feats"];
  if (typeof openCharacterLeveler === "function" && typeof auditCharacterCompleteness === "function" && typeof featAbilityOptions === "function" && need.every(isLazyCatalogLoaded)) {
    openCharacterLeveler(trig);
    return Promise.resolve();
  }
  return Promise.all([
    ensureLazyCatalogs(need),
    ensureCharacterAuditLoaded(),
    ensureCollectionsLoaded(),
    typeof openCharacterLeveler === "function" ? Promise.resolve() : loadLazyScript("application/leveler.js")
  ])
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
        openBtn.className = "slotOpenBtn";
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

/* Pass 7.17j: Canonical Level 5 Han Solo & Chewbacca Landing Showcase — Reusing Player Play View (ephemeral in-memory state, zero storage writes) */
const _emptyShowcaseState = {
  actorId: "han",
  instances: Object.create(null),
  handle: null,
  loadPromise: null
};

function resolveEmptyPreviewPortraitUrl(actor) {
  if (typeof resolveShowcasePortraitUrl === "function") {
    return resolveShowcasePortraitUrl(actor);
  }
  return actor && typeof actor.portraitUrl === "string" ? actor.portraitUrl : "";
}

function ensureEmptyShowcaseLoaded() {
  if (_emptyShowcaseState.loadPromise) return _emptyShowcaseState.loadPromise;
  const tasks = [
    typeof renderPlayViewSurface === "function"
      ? Promise.resolve()
      : loadLazyScript("application/play-surface.js"),
    typeof createShowcaseCharacter === "function"
      ? Promise.resolve()
      : loadLazyScript("application/showcase-characters.js"),
    ensureLazyCatalogs(["classOptions", "archetypes", "species", "backgrounds", "equipment", "powers", "feats"])
  ];
  _emptyShowcaseState.loadPromise = Promise.all(tasks).catch(err => {
    _emptyShowcaseState.loadPromise = null;
    throw err;
  });
  return _emptyShowcaseState.loadPromise;
}

function _getShowcaseInstance(actorId, forceFresh = false) {
  const key = actorId === "chewie" ? "chewie" : "han";
  if (forceFresh || !_emptyShowcaseState.instances[key]) {
    if (typeof createShowcaseCharacter !== "function") return null;
    _emptyShowcaseState.instances[key] = createShowcaseCharacter(key);
  }
  return _emptyShowcaseState.instances[key];
}

function _bindShowcasePortraitFallback(handle, inst) {
  if (!handle || !handle.root || !inst || !inst.spec) return;
  const portraitWrap = handle.root.querySelector(".pcSheetPortrait .swPortrait");
  const img = portraitWrap ? portraitWrap.querySelector("img.swPortraitImg") : null;
  if (!portraitWrap || !img) return;
  const fallbackSvg = inst.spec.fallbackSvg || "assets/icons/fallbacks/humanoid.svg";
  const applySvgFallback = () => {
    if (portraitWrap.dataset.showcaseFallbackApplied === "1") return;
    portraitWrap.dataset.showcaseFallbackApplied = "1";
    portraitWrap.classList.remove("is-loading", "is-loaded");
    portraitWrap.classList.add("is-fallback", "is-svg-preset");
    portraitWrap.dataset.portraitFallback = "true";
    img.hidden = true;
    let svgEl = portraitWrap.querySelector(".swPortraitSvg");
    if (!svgEl) {
      svgEl = document.createElement("span");
      svgEl.className = "swPortraitSvg";
      svgEl.setAttribute("aria-hidden", "true");
      portraitWrap.append(svgEl);
    }
    svgEl.hidden = false;
    if (typeof applySvgMaskIcon === "function") {
      applySvgMaskIcon(svgEl, fallbackSvg);
    }
  };
  const resolvedUrl = resolveEmptyPreviewPortraitUrl(inst.spec);
  if (resolvedUrl && img.getAttribute("src") !== resolvedUrl) {
    portraitWrap.dataset.showcaseFallbackApplied = "0";
    portraitWrap.classList.remove("is-fallback", "is-svg-preset");
    img.hidden = false;
    const prevSvg = portraitWrap.querySelector(".swPortraitSvg");
    if (prevSvg) prevSvg.hidden = true;
    img.src = resolvedUrl;
  }
  img.addEventListener("error", applySvgFallback);
  if (img.complete && img.naturalWidth === 0) {
    applySvgFallback();
  }
}

function _createShowcaseCastAdapter(inst, rerenderFn) {
  return {
    getActor: () => ({ profile: inst.profile, session: inst.session }),
    update: (_label, changeFn) => {
      if (typeof changeFn === "function") changeFn(inst.session, inst.profile);
      if (typeof pruneStaleEffects === "function") pruneStaleEffects(inst.profile, inst.session);
      if (typeof rerenderFn === "function") rerenderFn();
    },
    undo: null,
    onEndConcentration: targetName => {
      if (typeof endConcentration === "function") {
        endConcentration(inst.session, targetName);
      }
      if (typeof pruneStaleEffects === "function") pruneStaleEffects(inst.profile, inst.session);
      if (typeof rerenderFn === "function") rerenderFn();
    }
  };
}

function renderEmptySheetPreview() {
  const root = getElementById("emptySheetPreview");
  const host = getElementById("emptyPreviewPlaySurface");
  if (!root || !host || root.hidden) return;
  const actorId = _emptyShowcaseState.actorId === "chewie" ? "chewie" : "han";
  const tabId = actorId === "chewie" ? "emptyPreviewTabChewie" : "emptyPreviewTabHan";

  const tabs = root.querySelectorAll('[role="tab"][data-preview-actor]');
  for (const tab of tabs) {
    const selected = tab.dataset.previewActor === actorId;
    tab.setAttribute("aria-selected", selected ? "true" : "false");
    tab.setAttribute("tabindex", selected ? "0" : "-1");
  }
  const panel = getElementById("emptyPreviewPanel");
  if (panel) panel.setAttribute("aria-labelledby", tabId);

  const mount = () => {
    if (root.hidden) return;
    const currentId = _emptyShowcaseState.actorId === "chewie" ? "chewie" : "han";
    const inst = _getShowcaseInstance(currentId, false);
    if (!inst || typeof renderPlayViewSurface !== "function") return;
    const adapter = {
      surfaceId: "empty-showcase",
      className: "emptyShowcasePlaySurface",
      compact: true,
      allowMutation: true,
      allowStatOverride: false,
      showPortrait: true,
      showIdentityHeader: true,
      showHealthControls: true,
      showActiveEffects: true,
      showAddEffectButton: false,
      showResources: true,
      showRests: false,
      showTabs: true,
      showSkillsTab: true,
      showAbilitiesTab: true,
      mutate(_label, changeFn, ctx) {
        if (typeof changeFn === "function") changeFn(inst.session, inst.profile);
        if (typeof pruneStaleEffects === "function") pruneStaleEffects(inst.profile, inst.session);
        if (typeof hitPointMaximum === "function") {
          inst.session.hp = Math.min(inst.session.hp, hitPointMaximum(inst.profile, inst.session));
        }
        if (typeof conditionState === "function" && conditionState(inst.session, inst.profile).dead) {
          if (typeof endRage === "function") endRage(inst.session);
          if (typeof endConcentration === "function") endConcentration(inst.session);
        }
        if (ctx && ctx.handle && typeof ctx.handle.rerender === "function") {
          ctx.handle.rerender();
        }
      },
      onCastPower(filterKey, triggerEl, ctx) {
        if (typeof openCastChooser !== "function") return;
        const castAdapter = _createShowcaseCastAdapter(inst, () => {
          if (ctx && ctx.handle && typeof ctx.handle.rerender === "function") ctx.handle.rerender();
        });
        openCastChooser(filterKey, triggerEl, "", { actorAdapter: castAdapter });
      },
      onAfterRender(handle) {
        if (handle && handle.slots && handle.slots.formTitle) {
          const approach = inst.session.approach || inst.profile.className || "";
          handle.slots.formTitle.textContent = approach
            ? (inst.profile.name + " · " + approach)
            : inst.profile.name;
        }
        _bindShowcasePortraitFallback(handle, inst);
      }
    };
    _emptyShowcaseState.handle = renderPlayViewSurface(host, inst.profile, inst.session, adapter);
  };

  if (typeof renderPlayViewSurface === "function"
    && typeof createShowcaseCharacter === "function"
    && isLazyCatalogLoaded("classOptions")
    && isLazyCatalogLoaded("archetypes")
    && isLazyCatalogLoaded("species")
    && isLazyCatalogLoaded("backgrounds")
    && isLazyCatalogLoaded("equipment")
    && isLazyCatalogLoaded("powers")
    && isLazyCatalogLoaded("feats")) {
    mount();
    return;
  }

  ensureEmptyShowcaseLoaded().then(mount).catch(() => {});
}

function wireEmptySheetPreview() {
  const root = getElementById("emptySheetPreview");
  if (!root || root.dataset.wired === "1") return;
  root.dataset.wired = "1";

  const selectActor = actorId => {
    const next = actorId === "chewie" ? "chewie" : "han";
    _emptyShowcaseState.actorId = next;
    renderEmptySheetPreview();
  };

  const tablist = getElementById("emptyPreviewTabs");
  if (tablist) {
    tablist.addEventListener("click", ev => {
      const btn = ev.target.closest('[role="tab"][data-preview-actor]');
      if (!btn) return;
      selectActor(btn.dataset.previewActor);
    });
    if (typeof wireRovingKeyNav === "function") {
      wireRovingKeyNav(tablist, {
        itemSelector: '[role="tab"][data-preview-actor]',
        orientation: "horizontal",
        wrap: true,
        isActiveTarget: active => Boolean(active && tablist.contains(active) && active.matches('[role="tab"][data-preview-actor]')),
        onSelect: target => {
          selectActor(target.dataset.previewActor);
          target.focus({ preventScroll: true });
        }
      });
    }
  }

  getElementById("emptyPreviewResetBtn")?.addEventListener("click", () => {
    const key = _emptyShowcaseState.actorId === "chewie" ? "chewie" : "han";
    delete _emptyShowcaseState.instances[key];
    renderEmptySheetPreview();
  });

  const hasSaved = typeof listCharacterSlots === "function" && listCharacterSlots().length > 0;
  if (!root.hidden && !hasSaved) renderEmptySheetPreview();
}

function renderEmptySavedCharacters() {
  const emptySheet = getElementById("emptySheet");
  const preview = getElementById("emptySheetPreview");
  const wrap = getElementById("emptySavedWrap");
  const list = getElementById("emptySavedList");
  const countEl = getElementById("emptySavedCount");
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  if (emptySheet) emptySheet.dataset.emptyMode = slots.length > 0 ? "returning" : "first-run";
  if (preview) {
    preview.hidden = slots.length > 0;
    if (!preview.hidden) renderEmptySheetPreview();
  }
  if (!wrap || !list) return;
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
    : "Characters are saved locally in your browser so you can switch between campaigns and builds anytime.";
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

let _lastRenderedCharacterKey = "";
let _lastEffectCount = 0;
const _renderStats = {
  fullRenders: 0,
  partialRenders: 0,
  panels: { healthBar: 0, health: 0, deathPips: 0, effects: 0, actions: 0, resources: 0, skills: 0, binder: 0, companions: 0 }
};

function getRenderStats() {
  return {
    fullRenders: _renderStats.fullRenders,
    partialRenders: _renderStats.partialRenders,
    panels: { ..._renderStats.panels }
  };
}

function resetRenderStats() {
  _renderStats.fullRenders = 0;
  _renderStats.partialRenders = 0;
  for (const k of Object.keys(_renderStats.panels)) _renderStats.panels[k] = 0;
}

function render(scope = null) {
  const run = () => _renderInner(scope);
  if (typeof withEffectCache === "function") return withEffectCache(run);
  return run();
}

function _syncTopFeedbackUndoAndAudit(character) {
  getElementById("loadError").hidden = true;
  getElementById("notice").textContent = notice;
  getElementById("feedback").hidden = !notice;
  if (getElementById("characterManagerModal")?.open) {
    renderCharacterManagerModal();
  }
  if (getElementById("companionModal")?.open && typeof _renderCompanionModal === "function") {
    _renderCompanionModal();
  }
  if (getElementById("compTraitPickerModal")?.open && typeof _renderCompanionTraitPicker === "function" && typeof _activeCompanionId !== "undefined" && _activeCompanionId) {
    _renderCompanionTraitPicker(_activeCompanionId);
  }
  if (getElementById("preferencesModal")?.open && typeof renderPreferencesModal === "function") {
    renderPreferencesModal();
  }
  const setupBtn = getElementById("setupAuditBtn");
  if (setupBtn) {
    const pending = character
      ? (typeof getCachedCharacterAuditPending === "function"
        ? getCachedCharacterAuditPending(character)
        : (typeof auditCharacterCompleteness === "function"
          ? auditCharacterCompleteness(character.profile, character.session).filter(it => it.severity !== "info")
          : []))
      : [];
    setupBtn.hidden = !pending.length;
    if (pending.length) {
      setupBtn.textContent = "Setup · " + pending.length;
      setupBtn.title = pending.length + " missing feature" + (pending.length === 1 ? "" : "s") + " or unresolved choice" + (pending.length === 1 ? "" : "s");
    } else if (character && !character.profile?.isStatblock && _appMode !== "gm" && typeof auditCharacterCompleteness !== "function") {
      scheduleBackgroundCharacterAuditLoad(character);
    }
  }
  if (_appMode === "gm") {
    if (setupBtn) setupBtn.hidden = true;
    const gmStack = typeof getGmUndoStack === "function" ? getGmUndoStack() : [];
    for (const id of ["undo", "feedbackUndo"]) {
      const button = getElementById(id);
      if (!button) continue;
      if (id === "undo") button.hidden = !gmStack.length;
      button.disabled = !gmStack.length;
      button.title = gmStack.length ? "Undo · " + gmStack.at(-1).label : "Undo";
    }
    return;
  }
  for (const id of ["undo", "feedbackUndo"]) {
    const button = getElementById(id);
    if (!button) continue;
    if (id === "undo") {
      button.hidden = !character && !app.history.length;
    }
    button.disabled = !app.history.length;
    button.title = app.history.length ? "Undo · " + app.history.at(-1).label : "Undo";
  }
}

function _renderPartialInner(character, scope) {
  _renderStats.partialRenders++;
  _syncTopFeedbackUndoAndAudit(character);
  const active = document.activeElement;
  const identity = active?.dataset?.skill ? ["data-skill", active.dataset.skill] :
    active?.ariaLabel ? ["aria-label", active.ariaLabel] : null;
  const { profile, session } = character;

  if (scope.companions) {
    renderCompanionBar(profile, session);
    _renderStats.panels.companions++;
  }
  let effectCount = _lastEffectCount;
  if (scope.effects) {
    effectCount = renderEffects(profile, session);
    _lastEffectCount = effectCount;
    _renderStats.panels.effects++;
  }
  if (scope.health) {
    renderHealth(profile, session, effectCount);
    _renderStats.panels.health++;
  } else if (scope.healthOnly && typeof renderHealthBarOnly === "function") {
    renderHealthBarOnly(profile, session);
    _renderStats.panels.healthBar++;
  }
  if (scope.actions) {
    renderActions(profile, session);
    _renderStats.panels.actions++;
  }
  if (scope.resources) {
    renderResources(profile, session);
    _renderStats.panels.resources++;
  } else if (scope.deathPips && typeof renderDeathPips === "function") {
    renderDeathPips(profile, session);
    _renderStats.panels.deathPips++;
  }
  if (scope.skills) {
    renderSkills(profile, session);
    _renderStats.panels.skills++;
  }
  if (scope.binder) {
    _binderDirty = true;
    const binderOpen = Boolean(getElementById("binderDetails")?.open);
    const anyCatalogOpen = Boolean(
      getElementById("itemCatalog")?.open || getElementById("featCatalog")?.open ||
      getElementById("powerCatalog")?.open || getElementById("optionCatalog")?.open
    );
    if (profile.isStatblock && typeof renderStatblockBinder === "function") {
      renderStatblockBinder(profile, session);
      _syncBinderTabBadges(profile, session);
    } else if (binderOpen || anyCatalogOpen) {
      _renderBinderNow(profile, session);
    } else {
      _syncBinderTabBadges(profile, session);
    }
    _renderStats.panels.binder++;
  }
  if (identity && active && !active.isConnected) {
    const [key, value] = identity;
    [...document.querySelectorAll("button[" + key + "]")].find(button =>
      button.getAttribute(key) === value && !button.disabled && button.getClientRects().length)?.focus({ preventScroll: true });
  }
}

function _renderTopBrand(character) {
  const nameEl = getElementById("characterName");
  if (!nameEl) return;
  const displayName = character?.profile?.name ? String(character.profile.name).trim() : "";
  if (character) {
    nameEl.classList.remove("is-brand-logo");
    nameEl.textContent = displayName || "Unnamed character";
    return;
  }
  nameEl.classList.add("is-brand-logo");
  let logo = getElementById("topBrandLogo");
  if (!logo || !nameEl.contains(logo)) {
    nameEl.replaceChildren();
    logo = document.createElement("span");
    logo.id = "topBrandLogo";
    logo.className = "swUiIcon swTopLogo";
    logo.dataset.uiIcon = "sw5eLogo";
    logo.setAttribute("aria-hidden", "true");
    nameEl.appendChild(logo);
    const sr = document.createElement("span");
    sr.className = "srOnly";
    sr.textContent = "SW5e Character Viewer";
    nameEl.appendChild(sr);
  }
  if (typeof applySvgMaskIcon === "function" && typeof resolveUiIconUrl === "function") {
    const url = resolveUiIconUrl("sw5eLogo");
    if (url) applySvgMaskIcon(logo, url);
  }
}

function _renderInner(scope = null) {
  const character = app.character;
  const charKey = character?.profile ? (String(character.profile.id || "") + "|" + String(character.profile.name || "") + "|" + (character.profile.isStatblock ? "sb" : "pc")) : "";
  if (scope && !scope.full && character && charKey && charKey === _lastRenderedCharacterKey && !getElementById("playSheet")?.hidden) {
    return _renderPartialInner(character, scope);
  }
  _renderStats.fullRenders++;
  _lastRenderedCharacterKey = charKey;
  getElementById("loadError").hidden = true;
  applyThemeAttributes();
  if (character) {
    const missingCatalogs = requiredCatalogsForCharacter(character).filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
    if (missingCatalogs.length) {
      ensureCharacterCatalogs(character).then(didLoad => {
        const stillSameChar = app.character === character ||
          Boolean(character.profile?.id && app.character?.profile?.id === character.profile.id);
        if (didLoad && stillSameChar) {
          if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
          render();
        }
      });
    }
  }
  const slots = typeof listCharacterSlots === "function" ? listCharacterSlots() : [];
  const _isGmMode = _appMode === "gm";
  const _gmHostEl = getElementById("gmWorkspace");
  if (_gmHostEl) _gmHostEl.hidden = !_isGmMode;
  _syncModeSwitcherButtons();
  getElementById("playSheet").hidden = _isGmMode || !character;
  _syncGmReturnToEncounterBar();
  getElementById("emptySheet").hidden = _isGmMode || Boolean(character);
  getElementById("stickyState").hidden = _isGmMode || !character;
  document.querySelector(".mobileNav").hidden = _isGmMode || !character;
  _renderTopBrand(character);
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
  const closeSheetBtn = getElementById("closeSheetBtn");
  if (closeSheetBtn) {
    closeSheetBtn.hidden = !hasChar;
    closeSheetBtn.disabled = !hasChar;
    closeSheetBtn.removeAttribute("title");
  }
  const slotsCountEl = getElementById("characterSlotsCount");
  if (slotsCountEl) slotsCountEl.textContent = String(slots.length);
  _syncTopFeedbackUndoAndAudit(character);
  if (_isGmMode) {
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    return;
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
  _renderStats.panels.companions++;
  const effects = renderEffects(profile, session);
  _lastEffectCount = effects;
  _renderStats.panels.effects++;
  renderHealth(profile, session, effects);
  _renderStats.panels.health++;
  renderActions(profile, session);
  _renderStats.panels.actions++;
  renderResources(profile, session);
  _renderStats.panels.resources++;
  renderSkills(profile, session);
  _renderStats.panels.skills++;
  _renderStats.panels.binder++;
  const binderHeaderMeta = getElementById("binderHeaderMeta");
  if (binderHeaderMeta) binderHeaderMeta.textContent = _formatBinderHeaderMeta(profile, session);
  const binderOpen = Boolean(getElementById("binderDetails")?.open);
  const anyCatalogOpen = Boolean(
    getElementById("itemCatalog")?.open || getElementById("featCatalog")?.open ||
    getElementById("powerCatalog")?.open || getElementById("optionCatalog")?.open
  );
  _binderDirty = true;
  if (profile.isStatblock && typeof renderStatblockBinder === "function") {
    _renderBinderPrereqBar(profile, session);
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
  if (typeof isPrerequisitesDisabled === "function" && isPrerequisitesDisabled(profile, session)) {
    parts.push("Prereqs bypassed");
  }
  return parts.join(" · ");
}

function _renderBinderPrereqBar(profile, session) {
  const body = getElementById("binderBody");
  if (!body) return;
  let bar = getElementById("binderPrereqBar");
  if (!profile || profile.isStatblock) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "binderPrereqBar";
    bar.className = "prereqOverrideBar";
    const layout = body.querySelector(".binderLayout");
    if (layout) body.insertBefore(bar, layout);
    else body.prepend(bar);
  }
  bar.hidden = false;
  const globalIgnore = typeof getGlobalRules === "function"
    ? Boolean(getGlobalRules()?.ignorePrerequisites)
    : Boolean(app?.globalRules?.ignorePrerequisites);
  const charOv = typeof normalizeIgnorePrerequisitesOverride === "function"
    ? normalizeIgnorePrerequisitesOverride(session?.ignorePrerequisites)
    : (typeof session?.ignorePrerequisites === "boolean" ? session.ignorePrerequisites : null);
  const selectedKey = charOv === true ? "true" : (charOv === false ? "false" : "inherit");
  const effectiveBypass = typeof isPrerequisitesDisabled === "function"
    ? isPrerequisitesDisabled(profile, session)
    : (charOv !== null ? charOv : globalIgnore);

  bar.replaceChildren();
  const lead = document.createElement("div");
  lead.className = "prereqOverrideLead";
  const lbl = document.createElement("span");
  lbl.id = "binderPrereqLabel";
  lbl.className = "prereqOverrideLabel";
  lbl.textContent = "Prerequisites";
  const status = document.createElement("span");
  status.id = "binderPrereqStatus";
  status.className = "prereqOverrideStatus" + (effectiveBypass ? " is-bypassed" : " muted");
  status.textContent = effectiveBypass ? "Bypassed" : "Enforce RAW";
  lead.append(lbl, status);

  const grp = document.createElement("div");
  grp.className = "abilityModeToggle prereqOverrideToggle";
  grp.setAttribute("role", "group");
  grp.setAttribute("aria-labelledby", "binderPrereqLabel");
  const opts = [
    { key: "inherit", label: "Use global (" + (globalIgnore ? "Bypass" : "RAW") + ")", val: null },
    { key: "true", label: "Bypass", val: true },
    { key: "false", label: "Enforce RAW", val: false }
  ];
  for (const o of opts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "abilityModeBtn" + (selectedKey === o.key ? " is-active" : "");
    btn.dataset.binderPrereq = o.key;
    btn.setAttribute("aria-pressed", String(selectedKey === o.key));
    btn.textContent = o.label;
    btn.addEventListener("click", () => {
      if (!app.character || !app.character.session) return;
      const cur = typeof normalizeIgnorePrerequisitesOverride === "function"
        ? normalizeIgnorePrerequisitesOverride(app.character.session.ignorePrerequisites)
        : (typeof app.character.session.ignorePrerequisites === "boolean" ? app.character.session.ignorePrerequisites : null);
      if (cur === o.val) return;
      const actionLbl = o.val === true
        ? "Bypassed prerequisites for this character"
        : (o.val === false ? "Enforced RAW prerequisites for this character" : "Set character prerequisites to follow global default");
      update(actionLbl, next => {
        next.ignorePrerequisites = o.val;
      });
      if (typeof renderPreferencesModal === "function" && getElementById("preferencesModal")?.open) {
        renderPreferencesModal();
      }
    });
    grp.append(btn);
  }
  bar.append(lead, grp);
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
  _renderBinderPrereqBar(profile, session);
  if (profile && !profile.isStatblock && !isLazyCatalogLoaded("classOptions") && !_failedLazyCatalogs.has("classOptions")) {
    ensureLazyCatalogs(["classOptions"]).then(() => {
      if (!app.character || app.character.profile?.isStatblock) return;
      _syncTopFeedbackUndoAndAudit(app.character);
      if (getElementById("binderDetails")?.open) { _renderBinderNow(app.character.profile, app.character.session); _syncBinderMobileSelect(); }
    }).catch(() => {});
  }
  if (typeof renderCollections !== "function") {
    ensureCollectionsLoaded().then(loaded => {
      if (loaded && app.character && !app.character.profile?.isStatblock && getElementById("binderDetails")?.open) {
        _renderBinderNow(app.character.profile, app.character.session);
        _syncBinderMobileSelect();
      }
    });
    return;
  }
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


const _topBarMenuControllers = [];

function closeAllTopBarMenus(exceptController = null) {
  for (const ctrl of _topBarMenuControllers) {
    if (ctrl !== exceptController && !ctrl.panel.hidden) ctrl.setOpen(false);
  }
}

function wireTopBarMenu(btnId, panelId, opts = {}) {
  const btn = getElementById(btnId);
  const panel = getElementById(panelId);
  if (!btn || !panel) return null;
  const maxRefWidth = opts.maxWidth || 440;
  const keepOpenIds = new Set(opts.keepOpenIds || []);
  const enabledMenuItems = () => [...panel.querySelectorAll("button")].filter(b => !b.disabled && !b.hidden && !b.closest("[hidden]"));
  const controller = { btn, panel, setOpen: null };
  const setOpen = (open, focusMode = null) => {
    if (open) closeAllTopBarMenus(controller);
    panel.style.transform = "";
    panel.style.left = "";
    panel.style.right = "";
    panel.style.maxHeight = "";
    if (open) {
      const rect = btn.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
      const alignLeft = rect.right < Math.min(maxRefWidth, vw - 24) && (vw - rect.left >= rect.right);
      panel.classList.toggle("align-left", alignLeft);
    }
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const pr = panel.getBoundingClientRect();
      const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
      const vh = document.documentElement.clientHeight || window.innerHeight || 900;
      const availH = Math.floor(vh - pr.top - 14);
      if (availH > 0) panel.style.maxHeight = Math.max(180, availH) + "px";
      let shiftX = 0;
      if (pr.right > vw - 12) shiftX = (vw - 12) - pr.right;
      else if (pr.left < 12) shiftX = 12 - pr.left;
      if (Math.abs(shiftX) >= 1) {
        if (panel.classList.contains("align-left")) {
          panel.style.left = Math.round(shiftX) + "px";
        } else {
          panel.style.right = Math.round(-shiftX) + "px";
        }
      }
      if (focusMode) {
        const items = enabledMenuItems();
        if (items.length) (focusMode === "last" ? items[items.length - 1] : items[0]).focus();
      }
    }
  };
  controller.setOpen = setOpen;
  _topBarMenuControllers.push(controller);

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
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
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
    if (item && !keepOpenIds.has(item.id) && item.getAttribute("role") !== "switch") setOpen(false);
  });
  document.addEventListener("click", event => {
    if (!panel.hidden && !panel.contains(event.target) && event.target !== btn && !btn.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) {
      setOpen(false);
      btn.focus();
    }
  });
  return controller;
}

function wireSheetMenu() {
  const sheetMenu = wireTopBarMenu("sheetMenuBtn", "sheetMenuPanel", { maxWidth: 440 });
  const btn = sheetMenu?.btn || getElementById("sheetMenuBtn");

  const footerVer = getElementById("appFooterVersion");
  if (footerVer && typeof SW5E_APP_VERSION !== "undefined" && SW5E_APP_VERSION) {
    footerVer.textContent = String(SW5E_APP_VERSION);
  }

  getElementById("emptyImportBtn")?.addEventListener("click", () => getElementById("importButton")?.click());
  getElementById("emptyBrowseStatblocksBtn")?.addEventListener("click", ev => openStatblockBrowserShell(ev.currentTarget));
  getElementById("emptyImportStatblockBtn")?.addEventListener("click", ev => openStatblockImportShell(ev.currentTarget));
  getElementById("emptyNewStatblockBtn")?.addEventListener("click", ev => openStatblockCreatorShell(ev.currentTarget));
  getElementById("emptyNewCharacterBtn")?.addEventListener("click", ev => openCharacterCreatorShell(ev.currentTarget));
  getElementById("emptyGlobalSearchBtn")?.addEventListener("click", ev => openGlobalSearch(ev.currentTarget));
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
  getElementById("closeSheetBtn")?.addEventListener("click", () => {
    if (typeof closeActiveCharacter === "function") closeActiveCharacter();
    getElementById("characterName")?.focus();
  });
  getElementById("sheetCompanionsBtn")?.addEventListener("click", () => openCompanionsShell(btn));
  getElementById("openCharacterManagerBtn")?.addEventListener("click", () => openCharacterManagerModal(btn));
  getElementById("appearanceBtn")?.addEventListener("click", ev => openPreferencesShell(ev.currentTarget));
  getElementById("aboutBtn")?.addEventListener("click", ev => openAboutShell(ev.currentTarget));
  getElementById("feedbackBtn")?.addEventListener("click", ev => openFeedbackShell(ev.currentTarget));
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

  if (typeof SW5E_COMPANION_TRAITS === "undefined" && typeof loadLazyScript === "function") {
    const needsTraitCatalog = companions.some(c =>
      Array.isArray(c?.selectedTraits) && c.selectedTraits.some(id => !c.selectedTraitSnapshots?.[id])
    );
    if (needsTraitCatalog && !renderCompanionBar._traitsLoading) {
      renderCompanionBar._traitsLoading = true;
      loadLazyScript("catalogs/companion-traits.js")
        .then(() => {
          renderCompanionBar._traitsLoading = false;
          if (app?.character?.profile && app?.character?.session) {
            renderCompanionBar(app.character.profile, app.character.session);
          }
        })
        .catch(() => { renderCompanionBar._traitsLoading = false; });
    }
  }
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
    if (typeof resolveCompanionArtwork === "function") {
      const compArt = resolveCompanionArtwork(c);
      const barVisual = (compArt && compArt.isPortraitConfigured && typeof createPortraitElement === "function")
        ? createPortraitElement(compArt, { variant: "companionBar", decorative: true })
        : (compArt && typeof createArtworkFigure === "function"
            ? createArtworkFigure(compArt, { variant: "companionBar", decorative: true })
            : null);
      if (barVisual) chip.append(barVisual);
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
    const actorType = dlg._actorType;
    dlg._trigger = null;
    dlg._actorType = null;
    let targetTrig = trig;
    if (targetTrig && !targetTrig.isConnected) {
      if (actorType === "companion") {
        targetTrig = getElementById("compSheetPortraitBtn") || getElementById("compIdentityTitleBtn") || null;
      } else if (actorType === "pc") {
        targetTrig = getElementById("pcSheetPortraitBtn") || null;
      }
    }
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(targetTrig);
    } else if (targetTrig && targetTrig.isConnected && typeof targetTrig.focus === "function") {
      targetTrig.focus({ preventScroll: true });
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
  getElementById("cmExportFullLibraryBtn")?.addEventListener("click", () => { dlg.close(); exportFullLibraryDownload(); });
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
  getElementById("infoOriginBack")?.addEventListener("click", () => { if (typeof returnToInfoOrigin === "function") returnToInfoOrigin(); });
  wireSheetMenu();
  wireEmptySheetPreview();
  wireCharacterManagerModal();
wirePortraitModal();
  wireMobileNav();
  wireImportDialogShell();
  getElementById("formTitle")?.addEventListener("click", showCharacterInfo);
  getElementById("setupAuditBtn")?.addEventListener("click", ev => { openCharacterAuditShell(ev.currentTarget); });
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
      ["Click any save", "Tap any saving throw to inspect its live formula and adjust its manual modifier"]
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
    if (ev.currentTarget.open && app.character && !app.character.profile?.isStatblock && typeof auditCharacterCompleteness !== "function") {
      ensureCharacterAuditLoaded().then(loaded => {
        if (loaded && app.character && !app.character.profile?.isStatblock && getElementById("binderDetails")?.open) {
          _renderBinderNow(app.character.profile, app.character.session);
          _syncTopFeedbackUndoAndAudit(app.character);
          _syncBinderMobileSelect();
        }
      });
    }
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
      hpTerms.push({ label: profile.level + "×Constitution", value: signed(conTotal), signed: true });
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
  getElementById("exportBackup")?.addEventListener("click", () => {
    const slug = (app.character?.profile?.name || "character").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "character";
    _downloadJsonFile(exportStateJSON(), slug + "-sw5e-backup.json", "Exported character JSON for " + (app.character?.profile?.name || "character") + ".");
  });
  getElementById("exportFullLibraryBtn")?.addEventListener("click", exportFullLibraryDownload);
  getElementById("undo").addEventListener("click", handleModeAwareUndo);
  getElementById("feedbackUndo").addEventListener("click", handleModeAwareUndo);
  getElementById("modePlayerBtn")?.addEventListener("click", () => setAppMode("player"));
  getElementById("modeGmBtn")?.addEventListener("click", () => setAppMode("gm"));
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
      if (typeof setSessionTempHp === "function") setSessionTempHp(session, amount, { profile });
      else if (amount > session.temp) { session.temp = amount; session.tempSource = ""; session.tempHpSource = null; }
    }],
    ["clearTemp", "Cleared temporary HP", (session, profile) => {
      if (typeof setSessionTempHp === "function") setSessionTempHp(session, 0, { force: true, profile });
      else { session.temp = 0; session.tempSource = ""; session.tempHpSource = null; }
    }]
  ]) {
    getElementById(id).addEventListener("click", event => {
      const amount = Math.max(0, Math.floor(Number(getElementById("amount").value) || 0));
      let zeroTrig = null;
      let zeroPrompt = null;
      let tempEndNote = "";
      update(label, (session, profile) => {
        delete session._lastTempHpEndedNotice;
        operation(session, profile, amount);
        if (session._lastTempHpEndedNotice) {
          tempEndNote = session._lastTempHpEndedNotice;
          delete session._lastTempHpEndedNotice;
        }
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
        notice = zeroTrig.name + " triggered — dropped to 1 HP instead" + (tempEndNote ? (" · " + tempEndNote) : "");
        render();
      } else if (tempEndNote) {
        notice = tempEndNote;
        render();
      }
      if (!zeroTrig && zeroPrompt && typeof openZeroHpStopperDialog === "function") {
        openZeroHpStopperDialog(zeroPrompt, event.currentTarget);
      }
    });
  }

  document.addEventListener("click", event => {
    const pip = event.target.closest("button[data-resource]");
    if (pip && !pip.closest("[data-play-surface-root]")) {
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
  const skillSortEl = getElementById("skillSort");
  if (skillSortEl && skillSortEl.tagName !== "SELECT") {
    const syncSkillSortUi = (next) => {
      const val = next === "ability" ? "ability" : "name";
      skillSortEl.dataset.sortValue = val;
      skillSortEl.querySelectorAll("[data-sort-option]").forEach(btn => {
        const active = btn.dataset.sortOption === val;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      return val;
    };
    Object.defineProperty(skillSortEl, "value", {
      configurable: true,
      get() { return skillSortEl.dataset.sortValue || "name"; },
      set(v) { syncSkillSortUi(v); }
    });
    syncSkillSortUi(skillSortEl.dataset.sortValue || "name");
    skillSortEl.querySelectorAll("[data-sort-option]").forEach(btn => {
      btn.addEventListener("click", () => {
        const next = btn.dataset.sortOption === "ability" ? "ability" : "name";
        if (skillSortEl.value === next) return;
        skillSortEl.value = next;
        if (app.character) withEffectCache(() => renderSkills(app.character.profile, app.character.session));
      });
    });
  }
  skillSortEl?.addEventListener("change", () => { if (app.character) withEffectCache(() => renderSkills(app.character.profile, app.character.session)); });
  wireEffects();
  wireCasting();
  if (typeof wireCombatOptions === "function") wireCombatOptions();
  if (typeof wireCollections === "function" && !_collectionsWired) { _collectionsWired = true; wireCollections(); }
  wireRests();
  render();
}

wireViewer();

function _downloadJsonFile(json, filename, msg) {
  if (!json) return;
  const url = URL.createObjectURL(new Blob([json], {type: "application/json"}));
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notice = msg; render();
}
function exportFullLibraryDownload() {
  if (typeof exportFullLibraryJSON !== "function") return;
  const fn = typeof buildFullLibraryExportFilename === "function" ? buildFullLibraryExportFilename() : "sw5e-library-backup.json";
  _downloadJsonFile(exportFullLibraryJSON(), fn, "Exported full library backup (" + fn + ").");
}
