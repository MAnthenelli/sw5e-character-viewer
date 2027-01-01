
const _lazyScriptPromises = Object.create(null);
function loadLazyScript(src) {
 if (src === "application/gm-engine.js" && typeof resolveActorTurnEconomy !== "function") return ensureTurnEconomyLoaded().then(() => loadLazyScript(src));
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
 classes: { src: "catalogs/classes.js", isLoaded: () => typeof SW5E_CLASSES !== "undefined" },
 classOptions: { src: "catalogs/class-options.js", isLoaded: () => typeof SW5E_CLASS_OPTIONS !== "undefined" },
 combatOptions: { src: "catalogs/combat-options.js", isLoaded: () => typeof SW5E_MANEUVERS !== "undefined" },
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
 const profile = character.profile, session = character.session || {}, needed = [];
 const _hasArr = v => Array.isArray(v) && v.length > 0;
 const _hasCast = c => Array.isArray(c) ? c.length > 0 : Boolean(c && typeof c === "object" && Object.keys(c).length > 0);
 if (!profile.isStatblock && String(profile.species || "").trim()) needed.push("species");
 if (!profile.isStatblock && String(profile.background || "").trim()) needed.push("backgrounds");
 const clsList = Array.isArray(profile.classes) ? profile.classes : [];
 if (!profile.isStatblock && (String(profile.className || "").trim() || clsList.some(c => c && String(c.name || "").trim()))) needed.push("classes");
 if (!profile.isStatblock && (String(profile.archetype || "").trim() || clsList.some(c => c && String(c.archetype || "").trim()))) needed.push("archetypes");
 const hasPowers = _hasArr(session.forcePowers) || _hasArr(session.techPowers) || _hasArr(profile.forcePowers) || _hasArr(profile.techPowers) ||
  clsList.some(c => c && (_hasArr(c.forcePowers) || _hasArr(c.techPowers))) ||
  _hasCast(profile.statblock?.casting) || _hasArr(profile.statblock?.spellcasting) ||
  (Array.isArray(session.effects) && session.effects.some(e => e && (e.kind === "power" || String(e.id || "").startsWith("power:"))));
 const isCastingClassName = name => {
  const clean = String(name || "").trim();
  if (!clean || typeof classRecord !== "function") return false;
  const rec = classRecord(clean), ct = String(rec?.casterType || "").trim().toLowerCase();
  return Boolean((ct && ct !== "none") || Number(rec?.casterRatio) > 0);
 };
 if (hasPowers || (!profile.isStatblock && (isCastingClassName(profile.className) || clsList.some(c => c && isCastingClassName(c.name))))) needed.push("powers");
 if (_hasArr(session.equipped) || _hasArr(profile.equipment)) needed.push("equipment");
 const hasFeats = _hasArr(session.feats) || _hasArr(profile.feats);
 if (!profile.isStatblock && hasFeats) needed.push("feats");
 const _allFeatNames = [...(Array.isArray(session.feats) ? session.feats : []), ...(Array.isArray(profile.feats) ? profile.feats : [])]
  .map(f => String(typeof f === "string" ? f : (f && f.name) || "").trim().toLowerCase());
 const hasClassOptions = _hasArr(session.classOptions) || _hasArr(profile.classOptions) ||
  clsList.some(c => c && _hasArr(c.classOptions)) || Boolean(session.classImprovementEnabled) ||
  Boolean(String(session.classImprovement || "").trim()) ||
  _hasArr(session.classImprovements) || _hasArr(session.multiclassImprovements) || _hasArr(session.splashclassImprovements) ||
  _hasArr(profile.classImprovements) || _hasArr(profile.multiclassImprovements) || _hasArr(profile.splashclassImprovements) ||
  _allFeatNames.some(n => n === "class improvement" || n === "multiclass improvement" || n === "splashclass improvement");
 if (!profile.isStatblock && hasClassOptions) needed.push("classOptions");
 const hasCombatOptions = _hasArr(session.maneuvers) || _hasArr(profile.maneuvers) ||
  _hasArr(session.fightingStyles) || _hasArr(profile.fightingStyles) ||
  _hasArr(session.fightingMasteries) || _hasArr(profile.fightingMasteries) ||
  _hasArr(session.lightsaberForms) || _hasArr(profile.lightsaberForms) ||
  clsList.some(c => c && (_hasArr(c.maneuvers) || _hasArr(c.fightingStyles) || _hasArr(c.fightingMasteries) || _hasArr(c.lightsaberForms))) ||
  Boolean(session.combatOptionChoices && typeof session.combatOptionChoices === "object" && Object.keys(session.combatOptionChoices).length) ||
  (Array.isArray(session.effects) && session.effects.some(e => {
   const k = String(e?.source?.kind || "").trim();
   return k === "maneuver" || k === "fightingStyle" || k === "fightingMastery" || k === "lightsaberForm";
  }));
 if (!profile.isStatblock && hasCombatOptions) needed.push("combatOptions");
 const comps = Array.isArray(session.companions) ? session.companions : [];
 if (profile.isCompanion || String(profile.companionKind || session.companionKind || "").trim() || comps.length || _hasArr(profile.companionTraits) || _hasArr(session.companionTraits)) needed.push("companionTraits");
 if (String(profile.statblockId || character.statblockId || profile.statblock?.catalogId || "").trim() || comps.some(c => c && String(c.statblockId || c.statblock?.catalogId || "").trim())) needed.push("statblocks");
 if (comps.length) {
  if (!needed.includes("powers") && comps.some(c => c && (_hasCast(c.statblock?.casting) || _hasArr(c.forcePowers) || _hasArr(c.techPowers)))) needed.push("powers");
  if (!needed.includes("equipment") && comps.some(c => c && _hasArr(c.equipped))) needed.push("equipment");
 }
 return needed;
}
const _characterHydrationInFlightByKey = new Map();
function ensureCharacterCatalogs(character) {
 const needed = requiredCatalogsForCharacter(character).filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
 if (!needed.length) return Promise.resolve(false);
 const reqKey = needed.slice().sort().join(",");
 if (_characterHydrationInFlightByKey.has(reqKey)) return _characterHydrationInFlightByKey.get(reqKey);
 const p = ensureLazyCatalogs(needed)
  .then(() => {
   const followUp = requiredCatalogsForCharacter(character).filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
   return followUp.length ? ensureLazyCatalogs(followUp).then(() => true) : true;
  })
  .catch(() => false)
  .finally(() => { _characterHydrationInFlightByKey.delete(reqKey); });
 _characterHydrationInFlightByKey.set(reqKey, p);
 return p;
}
let _collectionsLoadPromise = null;
let _collectionsWired = false;
function ensureCollectionsLoaded() {
 if (
  typeof renderCollections === "function" &&
  typeof wireCollections === "function" &&
  typeof renderCombatOptionsManager === "function" &&
  typeof consumableSpec === "function"
 ) {
  if (!_collectionsWired) { _collectionsWired = true; wireCollections(); }
  return Promise.all([ensureCombatOptionsLoaded(), ensureConsumablesLoaded()]).then(res => res.every(Boolean));
 }
 if (_collectionsLoadPromise) return _collectionsLoadPromise;
 _collectionsLoadPromise = Promise.all([
  typeof renderCollections === "function" ? Promise.resolve() : loadLazyScript("application/collections.js"),
  ensureCombatOptionsLoaded(),
  ensureConsumablesLoaded()
 ]).then(() => {
  if (typeof wireCollections === "function" && !_collectionsWired) { _collectionsWired = true; wireCollections(); }
  return typeof renderCollections === "function" && typeof renderCombatOptionsManager === "function" && typeof consumableSpec === "function";
 }).catch(() => false).finally(() => { _collectionsLoadPromise = null; });
 return _collectionsLoadPromise;
}
let _combatOptionsLoadPromise = null;
let _combatOptionsWired = false;
function ensureCombatOptionsLoaded() {
 if (typeof renderCombatOptionsManager === "function" && typeof wireCombatOptions === "function") {
  if (!_combatOptionsWired) { _combatOptionsWired = true; wireCombatOptions(); }
  return Promise.resolve(true);
 }
 if (_combatOptionsLoadPromise) return _combatOptionsLoadPromise;
 _combatOptionsLoadPromise = Promise.all([
  typeof buildLibraryTaxonomyTree === "function" ? Promise.resolve() : loadLazyScript("application/library-shell.js"),
  loadLazyScript("application/combat-options.js")
 ]).then(() => {
  if (typeof wireCombatOptions === "function" && !_combatOptionsWired) { _combatOptionsWired = true; wireCombatOptions(); }
  return typeof renderCombatOptionsManager === "function";
 }).catch(() => false).finally(() => { _combatOptionsLoadPromise = null; });
 return _combatOptionsLoadPromise;
}
let _restsLoadPromise = null;
let _restsWired = false;
function ensureRestsLoaded() {
 if (typeof openRest === "function" && typeof shortRestOutcome === "function" && typeof longRestOutcome === "function") {
  if (typeof wireRests === "function" && !_restsWired) {
   _restsWired = true;
   wireRests();
  }
  return Promise.resolve(true);
 }
 if (_restsLoadPromise) return _restsLoadPromise;
 _restsLoadPromise = loadLazyScript("application/rests.js")
  .then(() => {
   if (typeof wireRests === "function" && !_restsWired) {
    _restsWired = true;
    wireRests();
   }
   return typeof openRest === "function" && typeof shortRestOutcome === "function" && typeof longRestOutcome === "function";
  })
  .catch(() => false)
  .finally(() => {
   _restsLoadPromise = null;
  });
 return _restsLoadPromise;
}
let _consumablesLoadPromise = null;
let _failedConsumablesLoad = false;
function ensureConsumablesLoaded() {
 if (
  typeof consumableSpec === "function" &&
  typeof openConsumableDialog === "function" &&
  typeof openPoisonApplyDialog === "function"
 ) {
  _failedConsumablesLoad = false;
  return Promise.resolve(true);
 }
 if (_consumablesLoadPromise) return _consumablesLoadPromise;
 _consumablesLoadPromise = loadLazyScript("application/consumables.js")
  .then(() => {
   const ok =
    typeof consumableSpec === "function" &&
    typeof openConsumableDialog === "function" &&
    typeof openPoisonApplyDialog === "function";
   _failedConsumablesLoad = !ok;
   return ok;
  })
  .catch(() => {
   _failedConsumablesLoad = true;
   return false;
  })
  .finally(() => {
   _consumablesLoadPromise = null;
  });
 return _consumablesLoadPromise;
}
function openRestShell(kind, trigger = null) {
 const trig = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
 if (typeof openRest === "function") {
  if (typeof wireRests === "function" && !_restsWired) {
   _restsWired = true;
   wireRests();
  }
  openRest(kind, trig);
  return Promise.resolve(true);
 }
 return ensureRestsLoaded().then(loaded => {
  if (loaded && typeof openRest === "function") {
   openRest(kind, trig);
   return true;
  }
  notice = "Could not load Rests module.";
  render();
  return false;
 });
}
let _failedRestsLoad = false;
let _bgRestsScheduled = false;
function scheduleBackgroundRestsLoad(character) {
 if (!character || character.profile?.isStatblock || _appMode === "gm") return;
 if (typeof openRest === "function" || _failedRestsLoad || _bgRestsScheduled) return;
 _bgRestsScheduled = true;
 const run = () => {
  _bgRestsScheduled = false;
  const cur = app.character;
  if (!cur || cur.profile?.isStatblock || _appMode === "gm") return;
  if (typeof openRest === "function" || _failedRestsLoad) return;
  ensureRestsLoaded().then(loaded => {
   if (!loaded) _failedRestsLoad = true;
  });
 };
 if (typeof setTimeout === "function") setTimeout(run, 0);
 else run();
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
function _applyReadOnlyAuditGuard() {
 if (!isActorBuildLocked()) return;
 const dlg = getElementById("setupAuditModal");
 if (!dlg) return;
 for (const card of dlg.querySelectorAll(".auditCard.is-actionable")) {
  card.classList.remove("is-actionable");
  card.classList.add("is-info");
 }
 for (const badge of dlg.querySelectorAll(".auditBadge.is-actionable")) {
  badge.classList.remove("is-actionable");
  badge.classList.add("is-info");
 }
 for (const btn of dlg.querySelectorAll("button")) {
  if (btn.id === "closeSetupAudit" || btn.id === "closeSetupAuditDone" || btn.closest(".dialogHeader, .dialogFooter")) continue;
  btn.disabled = true;
  btn.hidden = true;
 }
}
function openCharacterAuditShell(trigger = null) {
 const trig = trigger || document.activeElement || null;
 if (typeof openCharacterAuditModal === "function" && typeof openFeatChoiceDialog === "function") {
  openCharacterAuditModal(trig);
  _applyReadOnlyAuditGuard();
  return Promise.resolve();
 }
 return Promise.all([ensureCharacterAuditLoaded(), ensureCollectionsLoaded()]).then(([loaded]) => {
  if (loaded && typeof openCharacterAuditModal === "function") {
   openCharacterAuditModal(trig);
   _applyReadOnlyAuditGuard();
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
  ensureLazyCatalogs(["classes", "classOptions", "combatOptions", "archetypes", "species", "backgrounds", "powers", "equipment", "feats"]),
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
 const need = ["classes", "classOptions", "combatOptions", "archetypes", "powers", "species", "backgrounds", "equipment", "feats"];
 if (typeof openGlobalSearchModal === "function" && typeof createLibraryRow === "function" && need.every(isLazyCatalogLoaded)) {
  openGlobalSearchModal(trig);
  return Promise.resolve();
 }
 return Promise.all([
  ensureLazyCatalogs(need),
  typeof createLibraryRow === "function" ? Promise.resolve() : loadLazyScript("application/library-shell.js"),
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
 const need = ["classes", "classOptions", "combatOptions", "species", "backgrounds", "archetypes", "powers", "equipment", "feats"];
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
  typeof buildLibraryTaxonomyTree === "function" ? Promise.resolve() : loadLazyScript("application/library-shell.js"),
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
 if (!opts?.ephemeralOwner && (!app.character || app.character.profile?.isStatblock)) return Promise.resolve();
 const trig = trigger || document.activeElement || null;
 const need = ["archetypes", "powers", "equipment"];
 if (
  typeof openCompanionsModal === "function" &&
  typeof renderPlayViewSurface === "function" &&
  typeof renderStatblockActions === "function" &&
  typeof shortRestCompanion === "function" &&
  typeof longRestCompanion === "function" &&
  typeof consumableSpec === "function" &&
  typeof renderEffects === "function" &&
  need.every(isLazyCatalogLoaded)
 ) {
  openCompanionsModal(trig, opts);
  return Promise.resolve();
 }
 return Promise.all([
  ensureLazyCatalogs(need),
  ensurePlaySurfaceLoaded(),
  ensureRestsLoaded(),
  ensureConsumablesLoaded(),
  ensureActiveEffectsLoaded(),
  typeof renderStatblockActions === "function" ? Promise.resolve() : loadLazyScript("application/statblock-sheet.js"),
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
 return Promise.all([
  ensureActiveEffectsLoaded(),
  ensureSkillsLoaded(),
  typeof renderPlayViewSurface === "function"
   ? Promise.resolve()
   : loadLazyScript("application/play-surface.js")
 ]);
}
function ensureTurnEconomyLoaded() { return typeof resolveActorTurnEconomy === "function" ? Promise.resolve() : loadLazyScript("application/turn-economy.js"); }
function ensureQrTransferLoaded() { return typeof encodeCharacterToQrBytes === "function" ? Promise.resolve() : loadLazyScript("application/qr-transfer.js"); }
function ensureDeployablesLoaded() { return typeof deployBattlefieldObject === "function" ? Promise.resolve() : loadLazyScript("application/deployables.js"); }
function ensureItemUsageLoaded() { return ensureTurnEconomyLoaded().then(() => (typeof openItemUsageModal === "function" ? Promise.resolve() : loadLazyScript("application/item-usage.js"))); }
let _skillsLoadPromise = null;
let _failedSkillsLoad = false;
function ensureSkillsLoaded() {
 const loaded = typeof renderSkills === "function" &&
  typeof _openSkillSourcebookSection === "function" &&
  typeof openSkillRuleModal === "function";
 if (loaded) {
  _failedSkillsLoad = false;
  return Promise.resolve(true);
 }
 if (_skillsLoadPromise) return _skillsLoadPromise;
 _skillsLoadPromise = loadLazyScript("application/skills.js")
  .then(() => {
   const ok = typeof renderSkills === "function" &&
    typeof _openSkillSourcebookSection === "function" &&
    typeof openSkillRuleModal === "function";
   _failedSkillsLoad = !ok;
   return ok;
  })
  .catch(() => {
   _failedSkillsLoad = true;
   return false;
  })
  .finally(() => {
   _skillsLoadPromise = null;
  });
 return _skillsLoadPromise;
}
let _activeEffectsLoadPromise = null;
let _activeEffectsWired = false;
let _failedActiveEffectsLoad = false;
function ensureActiveEffectsLoaded() {
 const loaded = typeof renderEffects === "function" &&
  typeof wireEffects === "function" &&
  typeof applyToggleEffectGrant === "function" &&
  typeof promptToggleEffectChoiceFallback === "function";
 if (loaded) {
  if (!_activeEffectsWired) {
   _activeEffectsWired = true;
   wireEffects();
  }
  _failedActiveEffectsLoad = false;
  return Promise.resolve(true);
 }
 if (_activeEffectsLoadPromise) return _activeEffectsLoadPromise;
 _activeEffectsLoadPromise = loadLazyScript("application/active-effects.js")
  .then(() => {
   if (typeof wireEffects === "function" && !_activeEffectsWired) {
    _activeEffectsWired = true;
    wireEffects();
   }
   const ok = typeof renderEffects === "function" &&
    typeof applyToggleEffectGrant === "function" &&
    typeof promptToggleEffectChoiceFallback === "function";
   _failedActiveEffectsLoad = !ok;
   return ok;
  })
  .catch(() => {
   _failedActiveEffectsLoad = true;
   return false;
  })
  .finally(() => {
   _activeEffectsLoadPromise = null;
  });
 return _activeEffectsLoadPromise;
}
function openEffectsShell(trigger = null) {
 const trig = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
 if (typeof openConditionEditorDefault === "function") {
  if (typeof wireEffects === "function" && !_activeEffectsWired) {
   _activeEffectsWired = true;
   wireEffects();
  }
  openConditionEditorDefault(trig);
  return Promise.resolve(true);
 }
 return ensureActiveEffectsLoaded().then(loaded => {
  if (loaded && typeof openConditionEditorDefault === "function") {
   openConditionEditorDefault(trig);
   return true;
  }
  notice = "Could not load Active Effects module.";
  render();
  return false;
 });
}
function ensureGmWorkspaceLoaded() {
 const loaded = typeof resolveActorTurnEconomy === "function" && typeof createGmEncounter === "function" &&
  typeof buildGmTurnOrder === "function" &&
  typeof mountGmWorkspace === "function" &&
  typeof renderGmRosterPane === "function" &&
  typeof renderGmStagePane === "function" &&
  typeof renderPlayViewSurface === "function" &&
  typeof renderStatblockActions === "function" &&
  typeof renderGmSoloTurnView === "function" &&
  typeof shortRestOutcome === "function" &&
  typeof longRestOutcome === "function" &&
  typeof consumableSpec === "function" &&
  typeof renderEffects === "function" &&
  typeof renderSkills === "function" &&
  Boolean(document.querySelector('[data-lazy-href="styles/gm.css"]'));
 if (loaded) return Promise.resolve();
 if (_gmWorkspaceLoadPromise) return _gmWorkspaceLoadPromise;
 const styleP = document.querySelector('[data-lazy-href="styles/gm.css"]')
  ? Promise.resolve()
  : loadLazyStyle("styles/gm.css");
 const scriptsP = ensureTurnEconomyLoaded()
  .then(() => typeof createGmEncounter === "function"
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
 _gmWorkspaceLoadPromise = Promise.all([styleP, scriptsP, ensureRestsLoaded(), ensureConsumablesLoaded(), ensureActiveEffectsLoaded(), ensureSkillsLoaded()])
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
let _fbTimer = null, _fbLast = "", _fbPaused = false, _fbWired = false, _fbEl = null, _fbHomeParent = null, _fbTopDialog = null, _fbDialogObserver = null, _fbResizeObserver = null, _fbObservedDialog = null, _fbRafId = 0;
const FEEDBACK_AUTO_DISMISS_MS = 4000;
function _getFeedbackEl() {
 const live = getElementById("feedback");
 if (live) {
  _fbEl = live;
  if (!_fbHomeParent && live.parentNode && live.parentNode.tagName !== "DIALOG") {
   _fbHomeParent = live.parentNode;
  }
  return live;
 }
 if (_fbEl && _fbHomeParent && !_fbEl.isConnected) {
  _fbHomeParent.appendChild(_fbEl);
 }
 return _fbEl;
}
function _getOpenModalDialogs() {
 if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return [];
 const openDialogs = Array.from(document.querySelectorAll("dialog[open]"));
 return openDialogs.filter(d => {
  try {
   return typeof d.matches === "function" ? d.matches(":modal") : true;
  } catch {
   return true;
  }
 });
}
function _clearFeedbackModalClearance(dlg) {
 if (!dlg) return;
 if (dlg.dataset) delete dlg.dataset.feedbackOpen;
 if (dlg.style && typeof dlg.style.removeProperty === "function") {
  dlg.style.removeProperty("--feedback-modal-clearance");
 }
}
function _syncFeedbackModalClearance(topDialog, f) {
 if (!topDialog || topDialog.id === "preferencesModal" || !f || f.hidden || typeof window === "undefined") {
  _clearFeedbackModalClearance(topDialog);
  return 0;
 }
 const vh = window.innerHeight || 0;
 if (vh <= 0) return 0;
 const fbRect = typeof f.getBoundingClientRect === "function" ? f.getBoundingClientRect() : null;
 const rawClearance = fbRect && fbRect.height > 0 ? Math.ceil(vh - fbRect.top + 12) : 76;
 const clearance = Math.min(Math.max(76, rawClearance), Math.max(84, Math.floor(vh * 0.4)));
 const dlgRect = typeof topDialog.getBoundingClientRect === "function" ? topDialog.getBoundingClientRect() : null;
 const horizOverlap = !dlgRect || !fbRect || fbRect.width <= 0 || !(dlgRect.right <= fbRect.left - 4 || dlgRect.left >= fbRect.right + 4);
 const needsClearance = !dlgRect || (horizOverlap && (dlgRect.bottom > vh - clearance || dlgRect.height > vh - 2 * clearance));
 if (!needsClearance) {
  _clearFeedbackModalClearance(topDialog);
  return 0;
 }
 const nextVal = clearance + "px";
 if (topDialog.dataset && topDialog.dataset.feedbackOpen !== "true") {
  topDialog.dataset.feedbackOpen = "true";
 }
 if (topDialog.style && typeof topDialog.style.setProperty === "function") {
  if (topDialog.style.getPropertyValue("--feedback-modal-clearance") !== nextVal) {
   topDialog.style.setProperty("--feedback-modal-clearance", nextVal);
  }
 }
 return clearance;
}
function _computeFeedbackModalBottomOffset(topDialog, f) {
 if (!topDialog || topDialog.id === "preferencesModal" || typeof window === "undefined") return "";
 const vh = window.innerHeight || 0;
 if (vh <= 0) return "";
 const footer = typeof topDialog.querySelector === "function"
  ? (topDialog.querySelector(".dialogFooter, .dialogFoot") || null)
  : null;
 if (!footer || typeof footer.getBoundingClientRect !== "function") return "";
 const r = footer.getBoundingClientRect();
 if (!r || r.height <= 0 || r.width <= 0) return "";
 const fbRect = f && typeof f.getBoundingClientRect === "function" ? f.getBoundingClientRect() : null;
 if (fbRect && fbRect.height > 0 && fbRect.width > 0) {
  const horizClear = r.right <= fbRect.left - 4 || r.left >= fbRect.right + 4;
  if (horizClear || r.bottom <= fbRect.top - 4) return "";
 } else if (topDialog.dataset && topDialog.dataset.feedbackOpen === "true") {
  return "";
 }
 const spaceBelowFooter = vh - r.bottom;
 if (spaceBelowFooter >= 76) return "";
 const needed = Math.ceil(vh - r.top + 10);
 const clamped = Math.min(Math.max(76, needed), Math.max(84, Math.floor(vh * 0.45)));
 return clamped + "px";
}
function _clearFeedbackNonModalClearance(f) {
 if (typeof document !== "undefined" && document.body) {
  if (document.body.dataset) {
   delete document.body.dataset.feedbackNonmodal;
   delete document.body.dataset.feedbackTopDock;
  }
  if (document.body.style && typeof document.body.style.removeProperty === "function") {
   document.body.style.removeProperty("--feedback-nonmodal-bottom-clearance");
   document.body.style.removeProperty("--feedback-nonmodal-top-clearance");
  }
 }
 if (!f) return;
 if (f.dataset) delete f.dataset.feedbackPlacement;
 if (f.style && typeof f.style.removeProperty === "function") {
  f.style.removeProperty("--feedback-nonmodal-top");
  f.style.removeProperty("--feedback-nonmodal-bottom");
  f.style.removeProperty("--feedback-nonmodal-left");
  f.style.removeProperty("--feedback-nonmodal-right");
 }
}
function _applyFeedbackNonModalPos(f, x, y) {
 if (!f) return;
 if (f.dataset) f.dataset.feedbackPlacement = "custom";
 if (f.style && typeof f.style.setProperty === "function") {
  f.style.setProperty("--feedback-nonmodal-top", y + "px");
  f.style.setProperty("--feedback-nonmodal-left", x + "px");
  f.style.setProperty("--feedback-nonmodal-bottom", "auto");
  f.style.setProperty("--feedback-nonmodal-right", "auto");
 }
}
function _syncFeedbackNonModalClearance(f) {
 if (!f || f.hidden || typeof window === "undefined" || typeof document === "undefined" || !document.body) {
  _clearFeedbackNonModalClearance(f);
  return 0;
 }
 const vw = window.innerWidth || 0, vh = window.innerHeight || 0;
 if (vw <= 0 || vh <= 0) return 0;
 const cs = typeof getComputedStyle === "function" ? getComputedStyle(f) : null;
 if (cs && cs.display === "none") {
  _clearFeedbackNonModalClearance(f);
  return 0;
 }
 const fbRect = typeof f.getBoundingClientRect === "function" ? f.getBoundingClientRect() : null;
 if (!fbRect || fbRect.width <= 0 || fbRect.height <= 0) {
  _clearFeedbackNonModalClearance(f);
  return 0;
 }
 const alreadyTopDock = Boolean(document.body.dataset && document.body.dataset.feedbackTopDock === "true");
 const bottomClear = Math.ceil(fbRect.height) + 28;
 if (document.body.dataset) document.body.dataset.feedbackNonmodal = "true";
 if (document.body.style && typeof document.body.style.setProperty === "function") {
  document.body.style.setProperty("--feedback-nonmodal-bottom-clearance", bottomClear + "px");
 }
 let topChromeBottom = 0;
 for (const nav of document.querySelectorAll('#sheetJumpNav, #stickyState[data-sticky-revealed="true"]')) {
  const r = nav.getBoundingClientRect();
  if (r.height > 0 && r.top >= -2 && r.top <= topChromeBottom + 8 && r.bottom > 0 && r.bottom < vh * 0.4) {
   topChromeBottom = Math.max(topChromeBottom, r.bottom);
  }
 }
 const safeTop = Math.max(8, Math.ceil(topChromeBottom) + 6);
 const safeBottom = vh - 10;
 const isDesktop = vw >= 900;
 const prefOpen = Boolean(document.body.classList && document.body.classList.contains("has-pref-drawer-open"));
 const rightEdge = isDesktop ? (prefOpen ? vw - Math.min(440, Math.floor(vw * 0.38)) - 16 : vw - 16) : Math.floor((vw + fbRect.width) / 2);
 const defaultX = Math.max(8, Math.round(rightEdge - fbRect.width));
 const defaultY = Math.max(8, Math.round(vh - 14 - fbRect.height));
 const obstacles = [];
 const sel = 'button, input, select, textarea, a[href], [role="button"], .mobileNav, #stickyState[data-sticky-revealed="true"], #sheetMenuPanel:not([hidden]), .mathPopover:not([hidden]), #gmDefeatedTray:not([hidden])';
 for (const el of document.querySelectorAll(sel)) {
  if (f.contains(el)) continue;
  const closedDlg = typeof el.closest === "function" ? el.closest("dialog:not([open])") : null;
  if (closedDlg) continue;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
  if (typeof getComputedStyle === "function" && getComputedStyle(el).visibility === "hidden") continue;
  obstacles.push({ top: r.top - 2, bottom: r.bottom + 2, left: r.left - 2, right: r.right + 2 });
 }
 const overlapArea = (x, y) => {
  const r = x + fbRect.width, b = y + fbRect.height;
  let total = 0;
  for (const o of obstacles) {
   const dx = Math.min(r, o.right) - Math.max(x, o.left);
   const dy = Math.min(b, o.bottom) - Math.max(y, o.top);
   if (dx > 0 && dy > 0) total += dx * dy;
  }
  return total;
 };
 const clearTopDock = () => {
  if (document.body.dataset) delete document.body.dataset.feedbackTopDock;
  if (document.body.style && typeof document.body.style.removeProperty === "function") {
   document.body.style.removeProperty("--feedback-nonmodal-top-clearance");
  }
 };
 if (overlapArea(defaultX, defaultY) === 0 && (!alreadyTopDock || (window.scrollY || 0) > 8)) {
  clearTopDock();
  if (f.dataset) delete f.dataset.feedbackPlacement;
  if (f.style && typeof f.style.removeProperty === "function") {
   f.style.removeProperty("--feedback-nonmodal-top");
   f.style.removeProperty("--feedback-nonmodal-bottom");
   f.style.removeProperty("--feedback-nonmodal-left");
   f.style.removeProperty("--feedback-nonmodal-right");
  }
  return 0;
 }
 if (alreadyTopDock && (window.scrollY || 0) <= 8 && overlapArea(defaultX, safeTop) === 0) {
  _applyFeedbackNonModalPos(f, defaultX, safeTop);
  return safeTop;
 }
 const xSet = new Set([defaultX]);
 if (isDesktop) { xSet.add(16); }
 else if (fbRect.width < vw - 40) { xSet.add(8); xSet.add(Math.max(8, Math.round(vw - fbRect.width - 8))); }
 const xList = [...xSet].filter(x => x >= 4 && x + fbRect.width <= vw - 4);
 const ySet = new Set([defaultY, safeTop]);
 for (const o of obstacles) {
  ySet.add(Math.floor(o.top - 4 - fbRect.height));
  ySet.add(Math.ceil(o.bottom + 4));
 }
 const yList = [...ySet].filter(y => y >= safeTop && y + fbRect.height <= safeBottom).sort((a, b) => Math.abs(a - defaultY) - Math.abs(b - defaultY));
 let best = { x: defaultX, y: defaultY, area: Infinity };
 for (const y of yList) {
  for (const x of xList) {
   const area = overlapArea(x, y);
   if (area === 0) {
    if (!alreadyTopDock || y >= safeTop + fbRect.height + 16 || (window.scrollY || 0) > 8) {
     clearTopDock();
     _applyFeedbackNonModalPos(f, x, y);
     return y;
    }
   }
   if (area < best.area) best = { x, y, area };
  }
 }
 if ((window.scrollY || 0) <= 8) {
  const topClear = Math.ceil(topChromeBottom) + Math.ceil(fbRect.height) + 14;
  if (document.body.dataset) document.body.dataset.feedbackTopDock = "true";
  if (document.body.style && typeof document.body.style.setProperty === "function") {
   document.body.style.setProperty("--feedback-nonmodal-top-clearance", topClear + "px");
  }
  _applyFeedbackNonModalPos(f, defaultX, safeTop);
  return safeTop;
 }
 clearTopDock();
 _applyFeedbackNonModalPos(f, best.x, best.y);
 return best.y;
}
function _demoteFeedbackTopLayer(f, keepNonModal) {
 if (_fbRafId && typeof cancelAnimationFrame === "function") {
  cancelAnimationFrame(_fbRafId);
  _fbRafId = 0;
 }
 if (_fbResizeObserver && _fbObservedDialog) {
  try { _fbResizeObserver.unobserve(_fbObservedDialog); } catch {}
  _fbObservedDialog = null;
 }
 _clearFeedbackModalClearance(_fbTopDialog);
 if (!keepNonModal) _clearFeedbackNonModalClearance(f);
 if (!f) return;
 try {
  if (typeof f.hidePopover === "function" && typeof f.matches === "function" && f.matches(":popover-open")) {
   f.hidePopover();
  }
 } catch {}
 if (typeof f.removeAttribute === "function" && f.hasAttribute("popover")) {
  f.removeAttribute("popover");
 }
 if (_fbHomeParent && f.parentNode !== _fbHomeParent) {
  _fbHomeParent.appendChild(f);
 }
 if (f.dataset) delete f.dataset.topLayer;
 if (f.style && typeof f.style.removeProperty === "function") {
  f.style.removeProperty("--feedback-bottom-offset");
 }
 _fbTopDialog = null;
}
function _syncFeedbackTopLayer(f) {
 if (!f) return;
 if (!_fbHomeParent && f.parentNode && f.parentNode.tagName !== "DIALOG") {
  _fbHomeParent = f.parentNode;
 }
 const openModals = !f.hidden ? _getOpenModalDialogs() : [];
 if (f.hidden) {
  _demoteFeedbackTopLayer(f, false);
  return;
 }
 if (openModals.length === 0) {
  _demoteFeedbackTopLayer(f, true);
  _syncFeedbackNonModalClearance(f);
  return;
 }
 _clearFeedbackNonModalClearance(f);
 const topDialog = openModals[openModals.length - 1];
 if (_fbTopDialog && _fbTopDialog !== topDialog) {
  _clearFeedbackModalClearance(_fbTopDialog);
 }
 if (f.style && typeof f.style.removeProperty === "function") {
  f.style.removeProperty("--feedback-bottom-offset");
 }
 // Reparent inside the topmost open modal <dialog> so modal inertness never blocks #feedbackUndo / #dismissFeedback,
 // and promote via popover="manual" so the toast renders in the top layer above ::backdrop without dialog clipping.
 if (f.parentNode !== topDialog && typeof topDialog.appendChild === "function") {
  try {
   if (typeof f.hidePopover === "function" && typeof f.matches === "function" && f.matches(":popover-open")) {
    f.hidePopover();
   }
  } catch {}
  topDialog.appendChild(f);
  if (typeof topDialog.addEventListener === "function") {
   topDialog.addEventListener("close", () => {
    const fb = _getFeedbackEl();
    if (fb) _syncFeedbackTopLayer(fb);
   }, { once: true });
  }
 }
 if (typeof f.showPopover === "function") {
  if (typeof f.getAttribute === "function" && f.getAttribute("popover") !== "manual") {
   f.setAttribute("popover", "manual");
  }
  let isOpen = false;
  try { isOpen = typeof f.matches === "function" && f.matches(":popover-open"); } catch {}
  if (!isOpen || _fbTopDialog !== topDialog) {
   try {
    if (isOpen && typeof f.hidePopover === "function") f.hidePopover();
    f.showPopover();
   } catch {}
  }
  if (f.dataset) f.dataset.topLayer = "true";
  _fbTopDialog = topDialog;
 }
 // Synchronously reserve bottom clearance on the open .sheetDialog so .dialogFooter & interior controls sit >= 12px above #feedback.
 _syncFeedbackModalClearance(topDialog, f);
 if (_fbResizeObserver && _fbObservedDialog !== topDialog) {
  if (_fbObservedDialog) {
   try { _fbResizeObserver.unobserve(_fbObservedDialog); } catch {}
  }
  _fbObservedDialog = topDialog;
  try { _fbResizeObserver.observe(topDialog); } catch {}
 }
 const offset = _computeFeedbackModalBottomOffset(topDialog, f);
 if (f.style) {
  if (offset) f.style.setProperty("--feedback-bottom-offset", offset);
  else f.style.removeProperty("--feedback-bottom-offset");
 }
}
function _scheduleFeedbackReflow() {
 if (typeof requestAnimationFrame !== "function") {
  const fb = _getFeedbackEl();
  if (fb && !fb.hidden) _syncFeedbackTopLayer(fb);
  return;
 }
 if (_fbRafId) return;
 _fbRafId = requestAnimationFrame(() => {
  _fbRafId = 0;
  const fb = _getFeedbackEl();
  if (fb && !fb.hidden) _syncFeedbackTopLayer(fb);
 });
}
function _ensureFeedbackTopLayerObservers(f) {
 if (_fbDialogObserver || typeof document === "undefined") return;
 if (typeof MutationObserver === "function" && document.body) {
  _fbDialogObserver = new MutationObserver(mutations => {
   let relevant = false;
   for (const m of mutations) {
    if (m.type === "attributes" && (m.target === f || m.target?.tagName === "DIALOG" || m.target?.id === "stickyState")) {
     relevant = true;
     break;
    }
    if (m.type === "childList") {
     for (const node of [...m.addedNodes, ...m.removedNodes]) {
      if (node && node.nodeType === 1 && (node.tagName === "DIALOG" || node === _fbEl || (typeof node.querySelector === "function" && node.querySelector("dialog")))) {
       relevant = true;
       break;
      }
     }
     if (relevant) break;
    }
   }
   if (relevant) {
    const fb = _getFeedbackEl();
    if (fb && (!fb.hidden || fb.dataset?.topLayer === "true" || fb.hasAttribute("popover") || (_fbHomeParent && fb.parentNode !== _fbHomeParent))) {
     _syncFeedbackTopLayer(fb);
    }
   }
  });
  _fbDialogObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "hidden", "data-sticky-revealed"] });
 }
 if (typeof ResizeObserver === "function" && !_fbResizeObserver) {
  _fbResizeObserver = new ResizeObserver(() => {
   _scheduleFeedbackReflow();
  });
  try { _fbResizeObserver.observe(f); } catch {}
 }
 if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("resize", () => {
   _scheduleFeedbackReflow();
  });
  window.addEventListener("scroll", () => {
   if (_fbTopDialog === null) _scheduleFeedbackReflow();
  }, { passive: true });
 }
}
function _clearFeedbackAutoDismiss() {
 if (_fbTimer !== null && typeof clearTimeout === "function") { clearTimeout(_fbTimer); _fbTimer = null; }
}
function _scheduleFeedbackAutoDismiss(text) {
 _clearFeedbackAutoDismiss();
 if (_fbPaused || !text || /restricted|unavailable|failed|error/i.test(text) || typeof setTimeout !== "function") return;
 _fbTimer = setTimeout(() => {
  _fbTimer = null;
  if (notice === text && !_fbPaused) {
   notice = ""; _fbLast = "";
   const f = _getFeedbackEl(), n = getElementById("notice");
   if (n) n.textContent = "";
   if (f) {
    f.hidden = true;
    _demoteFeedbackTopLayer(f, false);
   }
  }
 }, FEEDBACK_AUTO_DISMISS_MS);
}
function _syncFeedbackToast(text) {
 const s = String(text || ""), f = _getFeedbackEl(), n = getElementById("notice");
 if (n) n.textContent = s;
 if (f) {
  f.hidden = !s;
  if (!_fbWired) {
   _fbWired = true;
   const p = () => { _fbPaused = true; _clearFeedbackAutoDismiss(); };
   const r = () => { _fbPaused = false; if (notice) _scheduleFeedbackAutoDismiss(notice); };
   ["mouseenter", "focusin"].forEach(e => f.addEventListener(e, p));
   ["mouseleave", "focusout"].forEach(e => f.addEventListener(e, r));
   _ensureFeedbackTopLayerObservers(f);
  }
  _syncFeedbackTopLayer(f);
 }
 if (!s) { _fbLast = ""; _clearFeedbackAutoDismiss(); }
 else if (s !== _fbLast) { _fbLast = s; _scheduleFeedbackAutoDismiss(s); }
}
function showGmWorkspaceNotice(message) {
 notice = String(message || "");
 _syncFeedbackToast(notice);
 _syncTopFeedbackUndoAndAudit(app.character);
}
function handleModeAwareUndo() {
 if (_appMode === "gm" && typeof undoGmEncounter === "function") {
  const restored = undoGmEncounter();
  if (restored) {
   const slotsCountEl = getElementById("characterSlotsCount");
   if (slotsCountEl) {
    try { slotsCountEl.textContent = String(listCharacterSlots().length); } catch {}
   }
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
  isDemoEphemeral: Boolean(raw.isDemoEphemeral),
  prevActiveSlotId: raw.prevActiveSlotId ? String(raw.prevActiveSlotId) : null,
  openedAt: Number.isFinite(Number(raw.openedAt)) ? Number(raw.openedAt) : Date.now()
 };
}
function getGmReturnBreadcrumb() {
 if (_gmReturnBreadcrumbMem && _gmReturnBreadcrumbMem.isDemoEphemeral) {
  return Object.assign({}, _gmReturnBreadcrumbMem);
 }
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
 const skipStorage = Boolean(clean.isDemoEphemeral || (typeof isGmDemoActive === "function" && isGmDemoActive()));
 if (!skipStorage) {
  try {
   if (typeof sessionStorage !== "undefined" && typeof sessionStorage.setItem === "function") {
    sessionStorage.setItem(GM_RETURN_BREADCRUMB_KEY, JSON.stringify(clean));
   }
  } catch {}
 }
 return Object.assign({}, clean);
}
function clearGmReturnBreadcrumb() {
 const wasDemo = Boolean((_gmReturnBreadcrumbMem && _gmReturnBreadcrumbMem.isDemoEphemeral) || (typeof isGmDemoActive === "function" && isGmDemoActive()));
 _gmReturnBreadcrumbMem = null;
 if (!wasDemo) {
  try {
   if (typeof sessionStorage !== "undefined" && typeof sessionStorage.removeItem === "function") {
    sessionStorage.removeItem(GM_RETURN_BREADCRUMB_KEY);
   }
  } catch {}
 }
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
  clearMountedActorTarget();
  switchCharacterSlot(slot.id);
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
  setMountedActorTarget(target);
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
 const wasDemoEphemeral = Boolean(
  activeMount?.isDemoEphemeral ||
  bridgeCtx?.mountedActorTarget?.isDemoEphemeral ||
  (typeof isGmDemoActive === "function" && isGmDemoActive())
 );
 const prevSlotId = activeMount?.prevActiveSlotId ?? bridgeCtx?.prevActiveSlotId ?? null;
 clearMountedActorTarget();
 const restoredSlot = prevSlotId && Array.isArray(app.slots)
  ? (app.slots.find(s => s && s.id === prevSlotId) || null)
  : null;
 app.activeSlotId = restoredSlot ? restoredSlot.id : null;
 app.character = restoredSlot ? restoredSlot.character : null;
 if (Array.isArray(bridgeCtx?.prevHistory)) app.history = structuredClone(bridgeCtx.prevHistory);
 if (!wasDemoEphemeral) save();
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
 if (target === "gm" && isShowcaseDemoMounted()) {
  _exitShowcaseDemoAndRestore({ render: false, clearReentry: true });
 }
 const _wasReentryOpen = _showcaseReentryState.active;
 if (_showcaseReentryState.active) {
  _showcaseReentryState.active = false;
  _showcaseReentryState.origCharacter = null;
  _showcaseReentryState.triggerEl = null;
  _syncShowcaseReentryBar();
 }
 const pendingBreadcrumb = target === "gm" && _appMode !== "gm" ? getGmReturnBreadcrumb() : null;
 if (pendingBreadcrumb && typeof returnToGmEncounterFromFullSheet === "function") {
  return returnToGmEncounterFromFullSheet();
 }
 if (_appMode === target) {
  _syncModeSwitcherButtons();
  if (_wasReentryOpen) render();
  else if (target === "gm" && typeof renderGmWorkspace === "function") renderGmWorkspace();
  return Promise.resolve(_appMode);
 }
 _appMode = target;
 _syncModeSwitcherButtons();
 const gmHost = getElementById("gmWorkspace");
 if (target === "player") {
  if (!getGmReturnBreadcrumb() && typeof isGmDemoActive === "function" && isGmDemoActive()) {
   if (typeof exitGmDemoEncounter === "function") exitGmDemoEncounter();
   _restoreShowcasePriorAppearance();
  }
  if (gmHost) gmHost.hidden = true;
  render();
  return Promise.resolve("player");
 }
 // Switching to GM mode: hide Player surfaces, show GM host, lazy-load GM modules
 const emptyEl = getElementById("emptySheet");
 const playEl = getElementById("playSheet");
 if (emptyEl) emptyEl.hidden = true;
 if (playEl) playEl.hidden = true;
 _syncGmReturnToEncounterBar();
 _syncShowcaseDemoBar();
 _syncSheetJumpNav(app.character, true);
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
function getActiveBaseTheme() {
 if (isEphemeralDemoMounted() && _showcaseEphemeralTheme) {
  return normalizeBaseTheme(_showcaseEphemeralTheme.theme, Boolean(_showcaseEphemeralTheme.light));
 }
 return normalizeBaseTheme(app.theme, Boolean(app.light));
}
function setBaseTheme(themeId) {
 const nextTheme = normalizeBaseTheme(themeId, Boolean(app.light));
 if (isEphemeralDemoMounted() && _showcaseEphemeralTheme) {
  _showcaseEphemeralTheme.theme = nextTheme;
  _showcaseEphemeralTheme.light = nextTheme === "light";
  applyThemeAttributes();
  if (isShowcaseDemoMounted()) _syncShowcaseDemoBar();
  if (typeof renderPreferencesModal === "function" && getElementById("preferencesModal")?.open) {
   renderPreferencesModal();
  }
  return;
 }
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
 const ga = (isEphemeralDemoMounted() && _showcaseEphemeralTheme)
  ? _showcaseEphemeralTheme
  : getGlobalAppearance();
 return resolveEffectiveAppearance(useChar ? app.character.session : null, ga);
}
function setFactionSymbol(symbolId) {
 const nextSym = normalizeFactionSymbol(symbolId);
 const eff = getEffectiveAppearance();
 if (nextSym === eff.factionSymbol) return;
 const label = getFactionSymbolById(nextSym)?.label || nextSym;
 if (isCharacterAppearanceTarget()) {
  update("Symbol: " + label, session => {
   session.factionSymbol = nextSym;
   if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
   session.appearanceOverrides.factionSymbol = true;
  });
 } else {
  updateGlobalAppearance("Symbol: " + label, ga => {
   ga.factionSymbol = nextSym;
  });
 }
}
function setFactionSymbolLayout(patch) {
 const eff = getEffectiveAppearance();
 const cur = normalizeFactionSymbolLayout(eff.factionSymbolLayout);
 const next = normalizeFactionSymbolLayout({ ...cur, ...(patch && typeof patch === "object" ? patch : {}) });
 const posChanged = next.position !== cur.position;
 const sizeChanged = next.size !== cur.size;
 const offsetChanged = next.offsetX !== cur.offsetX || next.offsetY !== cur.offsetY;
 const scaleChanged = next.scale !== cur.scale;
 const opacityChanged = next.opacity !== cur.opacity;
 if (!posChanged && !sizeChanged && !offsetChanged && !scaleChanged && !opacityChanged) return;
 const changedCount = (posChanged ? 1 : 0) + (sizeChanged ? 1 : 0) + (offsetChanged ? 1 : 0) + (scaleChanged ? 1 : 0) + (opacityChanged ? 1 : 0);
 const isDefault = next.position === DEFAULT_FACTION_SYMBOL_LAYOUT.position &&
  next.size === DEFAULT_FACTION_SYMBOL_LAYOUT.size &&
  next.offsetX === DEFAULT_FACTION_SYMBOL_LAYOUT.offsetX &&
  next.offsetY === DEFAULT_FACTION_SYMBOL_LAYOUT.offsetY &&
  next.scale === DEFAULT_FACTION_SYMBOL_LAYOUT.scale &&
  next.opacity === DEFAULT_FACTION_SYMBOL_LAYOUT.opacity;
 const posMeta = SW5E_SYMBOL_POSITIONS.find(p => p.id === next.position) || null;
 const sizeMeta = SW5E_SYMBOL_SIZES.find(s => s.id === next.size) || null;
 let changedLabel = "Crest layout";
 if (isDefault && changedCount > 1) {
  changedLabel = "Crest layout reset";
 } else if (posChanged && changedCount === 1) {
  changedLabel = "Crest position: " + (posMeta ? posMeta.label : next.position);
 } else if (sizeChanged && changedCount === 1) {
  changedLabel = "Crest size: " + (sizeMeta ? sizeMeta.label : next.size);
 } else if (offsetChanged && changedCount === 1) {
  changedLabel = "Crest offset";
 } else if (scaleChanged && changedCount === 1) {
  changedLabel = "Crest scale: " + next.scale + "%";
 } else if (opacityChanged && changedCount === 1) {
  changedLabel = "Crest opacity: " + (next.opacity === null ? "Auto" : (next.opacity + "%"));
 }
 if (isCharacterAppearanceTarget()) {
  update(changedLabel, session => {
   session.factionSymbolLayout = next;
   if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
   session.appearanceOverrides.factionSymbolLayout = true;
  });
 } else {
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
 const normHex = normalizeHexColor(hex);
 const eff = getEffectiveAppearance();
 const cur = normalizeCustomPalette(eff.customPalette);
 if (cur[slotKey] === normHex) return;
 const slotMeta = typeof CUSTOM_PALETTE_SLOTS !== "undefined"
  ? CUSTOM_PALETTE_SLOTS.find(s => s.key === slotKey)
  : null;
 const label = slotMeta ? slotMeta.label : slotKey;
 const actionLabel = normHex ? ("Custom " + label + ": " + normHex.toUpperCase()) : ("Cleared custom " + label);
 if (isCharacterAppearanceTarget()) {
  update(actionLabel, session => {
   const next = normalizeCustomPalette(cur);
   next[slotKey] = normHex;
   session.customPalette = next;
   if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
   session.appearanceOverrides.customPalette = true;
  });
 } else if (typeof updateGlobalAppearance === "function") {
  updateGlobalAppearance(actionLabel, ga => {
   const next = normalizeCustomPalette(ga.customPalette);
   next[slotKey] = normHex;
   ga.customPalette = next;
  });
 }
}
function resetCustomPalette() {
 const eff = getEffectiveAppearance();
 if (!hasCustomPalette(eff.customPalette)) return;
 if (isCharacterAppearanceTarget()) {
  update("Reset custom palette slots", session => {
   session.customPalette = { primary: "", trim: "", secondary: "" };
   if (!session.appearanceOverrides || typeof session.appearanceOverrides !== "object") session.appearanceOverrides = {};
   session.appearanceOverrides.customPalette = true;
  });
 } else {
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
 const cp = normalizeCustomPalette(customPalette);
 if (!(cp.primary || cp.trim || cp.secondary)) {
  for (const prop of _CUSTOM_PALETTE_CSS_PROPS) clearProp(prop);
  return;
 }
 const surfaces = resolvePaletteSurfaceHexes(faction, isLight);
 if (cp.primary) {
  const guarded = enforceWcagContrast(cp.primary, surfaces, 4.5);
  const rgb = hexToRgb(guarded.hex);
  setProp("--blue", guarded.hex);
  if (rgb) {
   setProp("--blue-soft", "rgba(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ", " + (isLight ? "0.10" : "0.13") + ")");
  }
 } else {
  clearProp("--blue");
  clearProp("--blue-soft");
 }
 if (cp.trim) {
  const guarded = enforceWcagContrast(cp.trim, surfaces, 3.0);
  setProp("--theme-chrome-accent", guarded.hex);
  setProp("--faction-trim", guarded.hex);
  setProp("--faction-watermark-color", guarded.hex);
 } else {
  clearProp("--theme-chrome-accent");
  clearProp("--faction-trim");
  clearProp("--faction-watermark-color");
 }
 if (cp.secondary) {
  const guarded = enforceWcagContrast(cp.secondary, surfaces, 3.0);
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
 const useEphemeral = Boolean(isShowcaseDemoMounted() && _showcaseEphemeralTheme);
 const baseTheme = getActiveBaseTheme();
 const isLight = baseTheme === "light";
 if (!useEphemeral) {
  app.theme = baseTheme;
  app.light = isLight;
 }
 document.documentElement.setAttribute("data-theme", baseTheme);
 document.body.setAttribute("data-theme", baseTheme);
 document.body.classList.toggle("light", isLight);
 const sheetWidth = getSheetWidth();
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
 const resolvedSymbol = resolveFactionSymbol(faction, factionSymbol);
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
 const reduceAnimations = getReduceAnimations();
 if (reduceAnimations) {
  document.documentElement.setAttribute("data-reduce-motion", "true");
  document.body.setAttribute("data-reduce-motion", "true");
 } else {
  document.documentElement.removeAttribute("data-reduce-motion");
  document.body.removeAttribute("data-reduce-motion");
 }
 applyCustomPaletteTokens(eff.customPalette, faction, isLight);
 syncFactionWatermark(faction, factionSymbol);
 syncAppearanceBtnCue({ baseTheme, isLight, faction, factionSymbol, resolvedSymbol, customPalette: eff.customPalette });
 syncHeaderClassEmblem(headerTokens.includes("class-emblem") ? "class-emblem" : "none");
 syncHolopadPhaseSeed(baseTheme);
 syncStarfieldShell(baseTheme);
}
function syncAppearanceBtnCue(opts = {}) {
 const btn = getElementById("appearanceBtn");
 if (!btn) return;
 const eff = getEffectiveAppearance();
 const faction = opts.faction !== undefined ? (opts.faction || "") : (eff.faction || "");
 const factionSymbol = opts.factionSymbol !== undefined ? (opts.factionSymbol || "match") : (eff.factionSymbol || "match");
 const customPalette = opts.customPalette !== undefined ? opts.customPalette : eff.customPalette;
 const hasCustom = hasCustomPalette(customPalette);
 let resolvedSymbol = opts.resolvedSymbol !== undefined ? opts.resolvedSymbol : null;
 if (opts.resolvedSymbol === undefined) {
  if (typeof resolveFactionSymbol === "function") {
   resolvedSymbol = resolveFactionSymbol(faction, factionSymbol);
  } else if (faction && factionSymbol !== "none") {
   const meta = getFactionSkinById(faction);
   if (meta && meta.id && meta.ready && meta.crestUrl) {
    resolvedSymbol = { mode: "match", id: meta.id, label: meta.label, url: meta.crestUrl };
   }
  }
 }
 const hasEmblem = Boolean(factionSymbol !== "none" && resolvedSymbol && resolvedSymbol.id && resolvedSymbol.url);
 const emblemEl = getElementById("appearanceBtnEmblem");
 if (emblemEl) {
  if (hasEmblem) {
   emblemEl.hidden = false;
   if (emblemEl.dataset.factionCrest !== resolvedSymbol.id) {
    emblemEl.dataset.factionCrest = resolvedSymbol.id;
    applySvgMaskIcon(emblemEl, "./" + resolvedSymbol.url);
   }
  } else {
   emblemEl.hidden = true;
   emblemEl.removeAttribute("data-faction-crest");
   applySvgMaskIcon(emblemEl, "");
  }
 }
 if (faction) btn.setAttribute("data-palette-id", faction);
 else btn.removeAttribute("data-palette-id");
 if (hasEmblem) btn.setAttribute("data-symbol-id", resolvedSymbol.id);
 else btn.removeAttribute("data-symbol-id");
 btn.setAttribute("data-has-emblem", hasEmblem ? "true" : "false");
 btn.setAttribute("data-customized", (faction || hasCustom || hasEmblem) ? "true" : "false");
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
 const layout = normalizeFactionSymbolLayout(rawLayout);
 let resolved = null;
 if (typeof resolveFactionSymbol === "function") {
  resolved = resolveFactionSymbol(effFaction, effSymbol);
 } else {
  const meta = effFaction ? getFactionSkinById(effFaction) : null;
  if (meta && meta.id && meta.ready && meta.crestUrl) {
   resolved = { mode: "match", id: meta.id, label: meta.label, url: meta.crestUrl, aurebeshDecode: Boolean(meta.aurebeshDecode) };
  }
 }
 // Hide any stale watermark stages on inactive hosts
 for (const stale of document.querySelectorAll(".factionWatermarkStage")) {
  if (!stage || stale !== stage) stale.hidden = true;
 }
 const applyLayoutVars = target => {
  target.dataset.symbolPos = layout.position;
  target.dataset.symbolSize = layout.size;
  target.style.setProperty("--watermark-offset-x", layout.offsetX + "px");
  target.style.setProperty("--watermark-offset-y", layout.offsetY + "px");
  target.style.setProperty("--watermark-scale", String(layout.scale / 100));
  if (layout.opacity !== null) {
   target.dataset.symbolCustomOpacity = "true";
   target.style.setProperty("--watermark-opacity", (layout.opacity / 100).toFixed(2));
  } else {
   target.removeAttribute("data-symbol-custom-opacity");
   target.style.removeProperty("--watermark-opacity");
  }
 };
 if (!host || !resolved || !resolved.id || !resolved.url) {
  if (el) {
   el.hidden = true;
   el.removeAttribute("data-faction-crest");
   applyLayoutVars(el);
   applySvgMaskIcon(el, "");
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
 applyLayoutVars(el);
 if (el.dataset.factionCrest !== resolved.id) {
  el.dataset.factionCrest = resolved.id;
  applySvgMaskIcon(el, "./" + resolved.url);
  if (resolved.aurebeshDecode) {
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
 const preset = (hasClassEmblem && app.character)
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
   applySvgMaskIcon(emblem, "./" + preset.iconUrl);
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
 if (!app.character || app.character.profile?.isStatblock || isActorBuildLocked()) return Promise.resolve();
 const trig = trigger || document.activeElement || null;
 const need = ["classes", "classOptions", "combatOptions", "archetypes", "backgrounds", "powers", "equipment", "feats"];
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
 const slots = listCharacterSlots();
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
    renameCharacterSlot(slot.id, nextName);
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
  const portraitEl = (slot.portrait)
   ? createPortraitElement(slot.portrait, { variant: "slot", decorative: true })
   : null;
  leftBtn.className = "rowTrigger slotSelectTrigger" + (portraitEl ? " slotSelectTrigger--withPortrait" : "");
  leftBtn.addEventListener("click", () => {
   _cmEditingSlotId = null;
   _cmConfirmDeleteId = null;
   if (isShowcaseDemoMounted()) _exitShowcaseDemoAndRestore({ render: false });
   switchCharacterSlot(slot.id);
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
    deleteCharacterSlot(slot.id);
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
     if (isShowcaseDemoMounted()) _exitShowcaseDemoAndRestore({ render: false });
     switchCharacterSlot(slot.id);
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
    duplicateCharacterSlot(slot.id, { activate: true });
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
/* Pass 8S.5b: Build-Locked Full-Capability Showcase Demo Lifecycle, Ephemeral Theme/Skin Pairing & Clean Return */
let _showcasePriorAppearance = null;
let _showcaseEphemeralTheme = null;
let _showcaseDemoTriggerEl = null;
let _showcaseDemoLaunchSeq = 0;
/* Pass 8S.7: Showcase Demo Re-Entry state (zero storage writes) */
const _showcaseReentryState = {
 active: false,
 returnMode: "player",
 origCharacter: null,
 triggerEl: null
};

function _captureShowcasePriorAppearanceOnce() {
 if (_showcasePriorAppearance) return;
 _showcasePriorAppearance = structuredClone({
  theme: app.theme,
  light: Boolean(app.light),
  globalAppearance: getGlobalAppearance()
 });
}
function _applyShowcaseThemePairing(pairing) {
 const p = pairing && typeof pairing === "object" ? pairing : {};
 const prior = _showcasePriorAppearance || { theme: app.theme, light: Boolean(app.light), globalAppearance: getGlobalAppearance() };
 const baseTheme = normalizeBaseTheme(p.theme || prior.theme, p.theme ? p.theme === "light" : prior.light);
 const ga = prior.globalAppearance || getGlobalAppearance();
 const uiDec = p.uiDecorators && typeof p.uiDecorators === "object"
  ? structuredClone(p.uiDecorators)
  : { headerAccents: [], panelFlairs: [], portraitFrames: [] };
 _showcaseEphemeralTheme = {
  theme: baseTheme,
  light: baseTheme === "light",
  faction: String(p.faction || ""),
  factionSymbol: "match",
  factionSymbolLayout: ga.factionSymbolLayout ? structuredClone(ga.factionSymbolLayout) : undefined,
  uiDecorators: uiDec,
  customPalette: { primary: "", trim: "", secondary: "" },
  reduceAnimations: Boolean(ga.reduceAnimations)
 };
 applyThemeAttributes();
}
function _applyGmDemoThemePairing(pairing) {
 const p = pairing && typeof pairing === "object" ? pairing : {};
 _captureShowcasePriorAppearanceOnce();
 const prior = _showcasePriorAppearance || { theme: app.theme, light: Boolean(app.light), globalAppearance: getGlobalAppearance() };
 const baseTheme = normalizeBaseTheme(p.theme || prior.theme, p.theme ? p.theme === "light" : prior.light);
 const ga = prior.globalAppearance || getGlobalAppearance();
 const uiDec = p.uiDecorators && typeof p.uiDecorators === "object"
  ? structuredClone(p.uiDecorators)
  : { headerAccents: [], panelFlairs: [], portraitFrames: [] };
 _showcaseEphemeralTheme = {
  theme: baseTheme,
  light: baseTheme === "light",
  faction: String(p.faction || ""),
  factionSymbol: "match",
  factionSymbolLayout: ga.factionSymbolLayout ? structuredClone(ga.factionSymbolLayout) : undefined,
  uiDecorators: structuredClone(uiDec),
  customPalette: { primary: "", trim: "", secondary: "" },
  reduceAnimations: Boolean(ga.reduceAnimations)
 };
 app.globalAppearance = Object.assign(structuredClone(ga), {
  faction: String(p.faction || ""),
  factionSymbol: "match",
  uiDecorators: structuredClone(uiDec),
  customPalette: { primary: "", trim: "", secondary: "" }
 });
 applyThemeAttributes();
}
function _restoreShowcasePriorAppearance() {
 const snap = _showcasePriorAppearance;
 _showcasePriorAppearance = null;
 _showcaseEphemeralTheme = null;
 if (snap) {
  app.theme = snap.theme;
  app.light = Boolean(snap.light);
  app.globalAppearance = structuredClone(snap.globalAppearance);
 }
 applyThemeAttributes();
}
let _gmDemoReturnContext = null;
function launchGmDemoEncounter(demoId = "petranaki-arena", opts = {}) {
 const seq = ++_showcaseDemoLaunchSeq;
 const launchedFrom = String(opts && opts.launchedFrom ? opts.launchedFrom : "gm-empty");
 const reentrySnapshot = _showcaseReentryState.active
  ? {
     active: true,
     returnMode: _showcaseReentryState.returnMode === "gm" ? "gm" : "player",
     origCharacter: _showcaseReentryState.origCharacter || null,
     triggerEl: _showcaseReentryState.triggerEl || null
    }
  : null;
 const returnMode = reentrySnapshot
  ? reentrySnapshot.returnMode
  : ((launchedFrom === "showcase" || _appMode === "player") ? "player" : "gm");
 _gmDemoReturnContext = { returnMode, reentrySnapshot, triggerEl: (opts && opts.triggerEl) || null };
 _captureShowcasePriorAppearanceOnce();
 if (isShowcaseDemoMounted()) {
  exitShowcaseDemo();
  _syncShowcaseDemoBar();
 }
 return ensureGmWorkspaceLoaded()
  .then(() => typeof ensureGmDemoEncounterModuleLoaded === "function" ? ensureGmDemoEncounterModuleLoaded() : Promise.resolve())
  .then(() => {
   if (seq !== _showcaseDemoLaunchSeq) return { ok: false, reason: "Superseded" };
   if (typeof buildGmDemoEncounter !== "function" || typeof enterGmDemoEncounter !== "function") {
    return { ok: false, reason: "GM Demo Encounter module unavailable" };
   }
   const encounter = buildGmDemoEncounter(demoId);
   if (!encounter) return { ok: false, reason: "Unknown demo encounter" };
   const descriptor = typeof getGmDemoEncounterDescriptor === "function"
    ? getGmDemoEncounterDescriptor(demoId)
    : (typeof resolveShowcaseEncounterSpec === "function" ? resolveShowcaseEncounterSpec(demoId) : null);
   enterGmDemoEncounter(encounter, { demoId, launchedFrom });
   _applyGmDemoThemePairing(descriptor && descriptor.themePairing ? descriptor.themePairing : null);
   if (_appMode !== "gm") {
    return Promise.resolve(setAppMode("gm")).then(() => ({ ok: true, encounterId: encounter.id, demoId }));
   }
   if (typeof mountGmWorkspace === "function") mountGmWorkspace(getElementById("gmWorkspace"));
   else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
   applyThemeAttributes();
   _syncTopFeedbackUndoAndAudit(app.character);
   return { ok: true, encounterId: encounter.id, demoId };
  })
  .catch(() => {
   if (seq === _showcaseDemoLaunchSeq) {
    _gmDemoReturnContext = null;
    notice = "Unable to load GM demo encounter offline.";
    render();
   }
   return { ok: false, reason: "Load failed" };
  });
}
function resetActiveGmDemoEncounter() {
 if (typeof isGmDemoActive !== "function" || !isGmDemoActive()) return { ok: false, reason: "Not in GM demo" };
 const meta = typeof getGmDemoMeta === "function" ? getGmDemoMeta() : null;
 const demoId = (meta && meta.demoId) || "petranaki-arena";
 if (typeof buildGmDemoEncounter !== "function" || typeof resetGmDemoEncounter !== "function") {
  return { ok: false, reason: "GM Demo Encounter module unavailable" };
 }
 const fresh = buildGmDemoEncounter(demoId);
 if (!fresh) return { ok: false, reason: "Unknown demo encounter" };
 const descriptor = typeof getGmDemoEncounterDescriptor === "function"
  ? getGmDemoEncounterDescriptor(demoId)
  : (typeof resolveShowcaseEncounterSpec === "function" ? resolveShowcaseEncounterSpec(demoId) : null);
 resetGmDemoEncounter(fresh, { demoId, launchedFrom: meta ? meta.launchedFrom : "gm-empty" });
 _applyGmDemoThemePairing(descriptor && descriptor.themePairing ? descriptor.themePairing : null);
 if (typeof renderGmWorkspace === "function") renderGmWorkspace();
 applyThemeAttributes();
 _syncTopFeedbackUndoAndAudit(app.character);
 return { ok: true, encounterId: fresh.id, demoId };
}
function exitActiveGmDemoEncounter(opts = {}) {
 const returnToShowcase = Boolean(opts && opts.returnToShowcase);
 const retCtx = _gmDemoReturnContext;
 _gmDemoReturnContext = null;
 _closeShowcaseDialogs();
 if (app.mountedActorTarget && app.mountedActorTarget.isDemoEphemeral) {
  restorePlayerSheetAfterGmBridge({ ephemeral: true, mountedActorTarget: app.mountedActorTarget });
 }
 clearGmReturnBreadcrumb();
 const exited = typeof exitGmDemoEncounter === "function" ? exitGmDemoEncounter() : { exited: false };
 _restoreShowcasePriorAppearance();
 const gmHost = getElementById("gmWorkspace");
 if (returnToShowcase) {
  if (retCtx && retCtx.reentrySnapshot) {
   _showcaseReentryState.active = true;
   _showcaseReentryState.returnMode = retCtx.reentrySnapshot.returnMode;
   _showcaseReentryState.origCharacter = retCtx.reentrySnapshot.origCharacter;
   _showcaseReentryState.triggerEl = retCtx.reentrySnapshot.triggerEl;
  } else if (retCtx && retCtx.returnMode === "gm") {
   _showcaseReentryState.active = true;
   _showcaseReentryState.returnMode = "gm";
   _showcaseReentryState.origCharacter = app.character || null;
   _showcaseReentryState.triggerEl = retCtx.triggerEl || null;
  }
  _appMode = "player";
  _syncModeSwitcherButtons();
  if (gmHost) gmHost.hidden = true;
  _emptyShowcaseState.returningExpanded = true;
  renderEmptyShowcaseGalleryView();
  render();
  const encTab = getElementById("emptyShowcaseTabEncounters");
  if (_emptyShowcaseState.galleryTabs && typeof _emptyShowcaseState.galleryTabs.activate === "function" && encTab) {
   _emptyShowcaseState.galleryTabs.activate("emptyShowcaseTabEncounters");
  }
  if (encTab && typeof encTab.focus === "function") {
   try { encTab.focus({ preventScroll: true }); } catch {}
  }
  return Object.assign({ ok: true, returnedToShowcase: true }, exited);
 }
 _showcaseReentryState.active = false;
 _showcaseReentryState.returnMode = "player";
 _showcaseReentryState.origCharacter = null;
 _showcaseReentryState.triggerEl = null;
 _syncShowcaseReentryBar();
 const targetMode = retCtx ? retCtx.returnMode : _appMode;
 _appMode = targetMode;
 _syncModeSwitcherButtons();
 if (targetMode === "gm") {
  if (gmHost) gmHost.hidden = false;
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  applyThemeAttributes();
  _syncTopFeedbackUndoAndAudit(app.character);
 } else {
  if (gmHost) gmHost.hidden = true;
  render();
 }
 return Object.assign({ ok: true, returnedToShowcase: false }, exited);
}
function _closeShowcaseDialogs() {
 if (typeof document === "undefined") return;
 for (const dlg of document.querySelectorAll("dialog[open]")) {
  try {
   dlg._skipTriggerFocus = true;
   dlg.close();
  } catch {}
 }
}
registerShowcaseDemoClearedListener(() => {
 if (_showcasePriorAppearance || _showcaseEphemeralTheme) {
  _showcaseDemoLaunchSeq++;
  _showcaseDemoTriggerEl = null;
  _restoreShowcasePriorAppearance();
  _syncShowcaseDemoBar();
 }
});
function _formatActiveShowcaseThemeCue() {
 const eff = getEffectiveAppearance();
 const themeId = getActiveBaseTheme();
 const faction = eff && eff.faction ? eff.faction : "";
 if (typeof formatShowcaseThemeCue === "function") {
  return formatShowcaseThemeCue({ theme: themeId, faction });
 }
 return [themeId, faction].filter(Boolean).join(" · ");
}
function _syncShowcaseDemoBar() {
 const playEl = getElementById("playSheet");
 const existing = getElementById("showcaseDemoBar");
 const active = _appMode !== "gm" && isShowcaseDemoMounted();
 if (!active) {
  if (existing) existing.hidden = true;
  return;
 }
 let bar = existing;
 if (!bar) {
  bar = document.createElement("div");
  bar.id = "showcaseDemoBar";
  bar.className = "showcaseDemoBar";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Showcase demo mode");

  const info = document.createElement("div");
  info.className = "showcaseDemoBarInfo";
  const label = document.createElement("span");
  label.className = "showcaseDemoBarLabel";
  label.textContent = "Demo · Build locked — changes are not saved";
  const badge = document.createElement("span");
  badge.id = "showcaseDemoThemeBadge";
  badge.className = "showcaseDemoThemeBadge";
  info.append(label, badge);

  const actions = document.createElement("div");
  actions.className = "showcaseDemoBarActions";

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.id = "emptyPreviewBackBtn";
  backBtn.className = "showcaseDemoBarBtn showcaseDemoBarBtn--primary";
  backBtn.textContent = "← Back to Showcase";
  backBtn.addEventListener("click", () => {
   _exitShowcaseDemoAndRestore({ restoreFocus: true });
  });

  actions.append(backBtn);
  bar.append(info, actions);
  if (playEl && playEl.parentNode) {
   playEl.parentNode.insertBefore(bar, playEl);
  } else if (playEl) {
   playEl.prepend(bar);
  }
 }
 const badgeEl = bar.querySelector("#showcaseDemoThemeBadge");
 if (badgeEl) {
  const cue = _formatActiveShowcaseThemeCue();
  badgeEl.textContent = cue;
  badgeEl.hidden = !cue;
 }
 bar.hidden = false;
}
function _syncShowcaseReentryBar() {
 const emptyEl = getElementById("emptySheet");
 const galleryEl = getElementById("emptyShowcaseGallery");
 const existing = getElementById("showcaseReentryBar");
 const active = Boolean(_showcaseReentryState.active && !isShowcaseDemoMounted());
 if (!active) {
  if (existing) existing.hidden = true;
  return;
 }
 let bar = existing;
 if (!bar) {
  bar = document.createElement("div");
  bar.id = "showcaseReentryBar";
  bar.className = "showcaseDemoBar";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Return from showcase roster");

  const info = document.createElement("div");
  info.className = "showcaseDemoBarInfo";
  const label = document.createElement("span");
  label.id = "showcaseReentryBarLabel";
  label.className = "showcaseDemoBarLabel";
  info.append(label);

  const actions = document.createElement("div");
  actions.className = "showcaseDemoBarActions";
  const returnBtn = document.createElement("button");
  returnBtn.type = "button";
  returnBtn.id = "showcaseReentryReturnBtn";
  returnBtn.className = "showcaseDemoBarBtn showcaseDemoBarBtn--primary";
  returnBtn.addEventListener("click", () => {
   _exitShowcaseReentryAndRestore({ restoreFocus: true });
  });
  actions.append(returnBtn);
  bar.append(info, actions);
  if (galleryEl && galleryEl.parentNode) {
   galleryEl.parentNode.insertBefore(bar, galleryEl);
  } else if (emptyEl) {
   emptyEl.prepend(bar);
  }
 }
 const ctx = {
  returnMode: _showcaseReentryState.returnMode,
  characterName: app.character?.profile?.name || ""
 };
 const copy = typeof formatShowcaseReentryLabel === "function"
  ? formatShowcaseReentryLabel(ctx)
  : {
     statusLabel: ctx.returnMode === "gm"
      ? "Showcase Roster — your GM session is untouched"
      : "Showcase Roster — your active sheet is untouched",
     returnLabel: ctx.returnMode === "gm"
      ? "← Return to GM Mode"
      : (ctx.characterName ? "← Return to " + ctx.characterName : "← Return to Sheet")
    };
 const labelEl = bar.querySelector("#showcaseReentryBarLabel");
 if (labelEl) labelEl.textContent = copy.statusLabel;
 const retBtnEl = bar.querySelector("#showcaseReentryReturnBtn");
 if (retBtnEl) retBtnEl.textContent = copy.returnLabel;
 bar.hidden = false;
}
function _exitShowcaseReentryAndRestore(opts = {}) {
 if (!_showcaseReentryState.active) return false;
 const trig = _showcaseReentryState.triggerEl;
 const returnMode = _showcaseReentryState.returnMode === "gm" ? "gm" : "player";
 _showcaseReentryState.active = false;
 _showcaseReentryState.returnMode = "player";
 _showcaseReentryState.origCharacter = null;
 _showcaseReentryState.triggerEl = null;
 _emptyShowcaseState.returningExpanded = false;
 if (returnMode === "gm") _appMode = "gm";
 _syncShowcaseReentryBar();
 if (opts.render !== false) render();
 if (opts.restoreFocus && trig && trig.isConnected) {
  try { trig.focus({ preventScroll: true }); } catch {}
 }
 return true;
}
function openShowcaseDemosFromMenu(triggerEl = null) {
 closeAllTopBarMenus();
 const trig = triggerEl || getElementById("sheetMenuBtn");
 const gallery = getElementById("emptyShowcaseGallery");
 // Case B2: Currently inside a GM Demo Encounter -> exit GM demo back to the gallery.
 if (typeof isGmDemoActive === "function" && isGmDemoActive()) {
  exitActiveGmDemoEncounter({ returnToShowcase: true });
  return;
 }
 // Case B: Currently inside a showcase demo -> exit demo back to the gallery (preserving any re-entry origin).
 if (isShowcaseDemoMounted()) {
  _emptyShowcaseState.returningExpanded = true;
  _exitShowcaseDemoAndRestore({ render: false, clearReentry: false });
  if (gallery) gallery.hidden = false;
  renderEmptyShowcaseGalleryView();
  render();
  const focusTarget = getElementById("emptyShowcaseTabHeroes") || gallery;
  if (focusTarget) {
   try { focusTarget.focus({ preventScroll: false }); } catch {}
  }
  return;
 }
 // Case C: Active real sheet or GM mode -> open gallery in-memory with zero storage writes.
 if (app.character || _appMode === "gm") {
  if (!_showcaseReentryState.active) {
   _showcaseReentryState.active = true;
   _showcaseReentryState.returnMode = _appMode;
   _showcaseReentryState.origCharacter = app.character || null;
   _showcaseReentryState.triggerEl = trig;
  }
  if (_appMode === "gm") _appMode = "player";
  _emptyShowcaseState.returningExpanded = true;
  if (gallery) gallery.hidden = false;
  renderEmptyShowcaseGalleryView();
  render();
  const focusTarget = getElementById("showcaseReentryReturnBtn") || getElementById("emptyShowcaseTabHeroes") || gallery;
  if (focusTarget) {
   try { focusTarget.focus({ preventScroll: false }); } catch {}
  }
  return;
 }
 // Case A: Already on empty state -> ensure gallery is expanded and scrolled into view.
 _emptyShowcaseState.returningExpanded = true;
 if (gallery) gallery.hidden = false;
 const toggleBtn = getElementById("emptyShowcaseToggleBtn");
 if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "true");
 renderEmptyShowcaseGalleryView();
 render();
 if (gallery && typeof gallery.scrollIntoView === "function") {
  try { gallery.scrollIntoView({ behavior: "auto", block: "nearest" }); } catch {}
 }
 const focusTarget = getElementById("emptyShowcaseTabHeroes") || gallery;
 if (focusTarget) {
  try { focusTarget.focus({ preventScroll: true }); } catch {}
 }
}
function _buildShowcaseCompanionOwner() {
 return {
  get profile() { return app.character?.profile; },
  get session() { return app.character?.session; },
  playOnly: true,
  hostMutate: (label, changeFn) => {
   if (typeof changeFn === "function" && app.character?.session) {
    const prev = structuredClone(app.character);
    changeFn(app.character.session, app.character.profile);
    if (!Array.isArray(app.history)) app.history = [];
    app.history.push({ label: label || "Companion update", character: prev });
    if (app.history.length > historyLimit) app.history.shift();
    render();
   }
  },
  undo: () => {
   if (typeof undo === "function") undo();
  },
  canUndo: () => Array.isArray(app.history) && app.history.length > 0,
  onAfterChange: () => render()
 };
}
function _ensureShowcaseHeroDeps(actorId) {
 const needCats = ["classes", "classOptions", "combatOptions", "archetypes", "species", "backgrounds", "equipment", "powers", "feats"];
 const hasCompanionSeed = Boolean(
  typeof SW5E_SHOWCASE_CHARACTER_SPECS !== "undefined"
  && SW5E_SHOWCASE_CHARACTER_SPECS[actorId]?.companionSeed
 );
 if (hasCompanionSeed) needCats.push("statblocks", "companionTraits");
 const tasks = [
  ensureShowcaseGalleryLoaded(),
  typeof renderPlayViewSurface === "function" ? Promise.resolve() : loadLazyScript("application/play-surface.js"),
  ensureLazyCatalogs(needCats),
  ensureConsumablesLoaded(),
  ensureActiveEffectsLoaded(),
  ensureSkillsLoaded(),
  ensureRestsLoaded()
 ];
 if (hasCompanionSeed && typeof createCompanionRecord !== "function") {
  tasks.push(loadLazyScript("application/companions.js"));
 }
 return Promise.all(tasks).then(() => {
  if (typeof SW5E_SHOWCASE_CHARACTER_SPECS !== "undefined" && SW5E_SHOWCASE_CHARACTER_SPECS[actorId]?.companionSeed) {
   const extra = [];
   if (!isLazyCatalogLoaded("statblocks") || !isLazyCatalogLoaded("companionTraits")) {
    extra.push(ensureLazyCatalogs(["statblocks", "companionTraits"]));
   }
   if (typeof createCompanionRecord !== "function") {
    extra.push(loadLazyScript("application/companions.js"));
   }
   if (extra.length) return Promise.all(extra);
  }
 });
}
function _ensureShowcaseVillainDeps() {
 const tasks = [
  ensureShowcaseGalleryLoaded(),
  ensureLazyCatalogs(["statblocks", "powers"]),
  typeof renderStatblockSheet === "function" ? Promise.resolve() : loadLazyScript("application/statblock-sheet.js"),
  typeof statblockToCharacter === "function" ? Promise.resolve() : loadLazyScript("application/importers/statblock-importer.js"),
  ensureConsumablesLoaded(),
  ensureActiveEffectsLoaded(),
  ensureSkillsLoaded()
 ];
 return Promise.all(tasks);
}
function _buildFreshShowcaseCharacter(kind, id) {
 if (kind === "villain") {
  if (typeof createShowcaseVillain !== "function" || typeof statblockToCharacter !== "function") return null;
  const v = createShowcaseVillain(id);
  if (!v || !v.statblock) return null;
  const charObj = statblockToCharacter(v.statblock, { filename: (v.statblock.id || id) + ".statblock" });
  if (!charObj || !charObj.profile || !charObj.session) return null;
  charObj.profile.isStatblock = true;
  charObj.profile.statblock = v.statblock;
  const maxHp = Math.max(1, Number(v.statblock.hp?.average) || Number(charObj.session.hp) || 1);
  charObj.session.hp = maxHp;
  if (v.portrait) charObj.session.portrait = structuredClone(v.portrait);
  return { character: charObj, themePairing: v.spec?.themePairing || null };
 }
 if (typeof createShowcaseCharacter !== "function") return null;
 const inst = createShowcaseCharacter(id);
 if (!inst || !inst.profile || !inst.session) return null;
 return {
  character: { profile: inst.profile, session: inst.session },
  themePairing: inst.spec?.themePairing || null
 };
}
function launchShowcaseDemo(kind, id, triggerEl = null) {
 const seq = ++_showcaseDemoLaunchSeq;
 const normKind = kind === "villain" ? "villain" : "hero";
 const loader = normKind === "villain" ? _ensureShowcaseVillainDeps() : _ensureShowcaseHeroDeps(id);
 return loader.then(() => {
  if (seq !== _showcaseDemoLaunchSeq) return false;
  const built = _buildFreshShowcaseCharacter(normKind, id);
  if (!built) return false;
  _captureShowcasePriorAppearanceOnce();
  if (triggerEl && typeof triggerEl.focus === "function") {
   _showcaseDemoTriggerEl = triggerEl;
  }
  mountShowcaseDemo(built.character, {
   showcaseId: id,
   showcaseKind: normKind,
   themePairing: built.themePairing ? structuredClone(built.themePairing) : null
  });
  _applyShowcaseThemePairing(built.themePairing);
  _syncShowcaseDemoBar();
  render();
  return true;
 }).catch(() => {
  if (seq === _showcaseDemoLaunchSeq) {
   notice = "Unable to load showcase demo offline.";
   render();
  }
  return false;
 });
}
function _exitShowcaseDemoAndRestore(opts = {}) {
 if (!isShowcaseDemoMounted() && !_showcasePriorAppearance) return { exited: false };
 _showcaseDemoLaunchSeq++;
 _closeShowcaseDialogs();
 const clearReentry = Boolean(opts.clearReentry);
 const trig = clearReentry && _showcaseReentryState.triggerEl
  ? _showcaseReentryState.triggerEl
  : _showcaseDemoTriggerEl;
 _showcaseDemoTriggerEl = null;
 const res = exitShowcaseDemo();
 _restoreShowcasePriorAppearance();
 if (clearReentry) {
  const returnMode = _showcaseReentryState.returnMode === "gm" ? "gm" : "player";
  _showcaseReentryState.active = false;
  _showcaseReentryState.returnMode = "player";
  _showcaseReentryState.origCharacter = null;
  _showcaseReentryState.triggerEl = null;
  _emptyShowcaseState.returningExpanded = false;
  if (returnMode === "gm") _appMode = "gm";
 } else if (_showcaseReentryState.active) {
  _emptyShowcaseState.returningExpanded = true;
 }
 const compBar = getElementById("companionBar");
 if (compBar) {
  compBar.hidden = true;
  compBar.replaceChildren();
 }
 _syncShowcaseDemoBar();
 _syncShowcaseReentryBar();
 if (opts.render !== false) render();
 if (opts.restoreFocus && trig && trig.isConnected) {
  try { trig.focus({ preventScroll: true }); } catch {}
 }
 return res;
}
/* Pass 7.17j: Canonical Level 5 Han Solo & Chewbacca Landing Showcase — Reusing Player Play View (ephemeral in-memory state, zero storage writes) */
const _emptyShowcaseState = {
 actorId: "han",
 instances: Object.create(null),
 handle: null,
 loadPromise: null,
 galleryLoadPromise: null,
 galleryRendered: false,
 returningExpanded: false,
 previewOpen: false,
 galleryTabs: null
};
function resolveEmptyPreviewPortraitUrl(actor) {
 if (typeof resolveShowcasePortraitUrl === "function") {
  return resolveShowcasePortraitUrl(actor);
 }
 return actor && typeof actor.portraitUrl === "string" ? actor.portraitUrl : "";
}
function ensureShowcaseGalleryLoaded() {
 if (typeof renderEmptyShowcaseGallery === "function") return Promise.resolve();
 if (_emptyShowcaseState.galleryLoadPromise) return _emptyShowcaseState.galleryLoadPromise;
 _emptyShowcaseState.galleryLoadPromise = loadLazyScript("application/showcase-characters.js").catch(err => {
  _emptyShowcaseState.galleryLoadPromise = null;
  throw err;
 });
 return _emptyShowcaseState.galleryLoadPromise;
}
function _ensureEmptyShowcaseEncountersTab() {
 const gallery = getElementById("emptyShowcaseGallery");
 const tabsEl = getElementById("emptyShowcaseTabs");
 if (!gallery || !tabsEl) return null;
 if (!getElementById("emptyShowcaseTabEncounters")) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "emptyShowcaseTabEncounters";
  btn.setAttribute("role", "tab");
  btn.setAttribute("aria-selected", "false");
  btn.setAttribute("aria-controls", "emptyShowcasePanelEncounters");
  btn.tabIndex = -1;
  btn.textContent = "Encounters";
  tabsEl.append(btn);
 }
 let grid = getElementById("emptyShowcaseEncounterGrid");
 if (!getElementById("emptyShowcasePanelEncounters")) {
  const panel = document.createElement("div");
  panel.id = "emptyShowcasePanelEncounters";
  panel.className = "emptyShowcasePanel";
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", "emptyShowcaseTabEncounters");
  panel.hidden = true;
  grid = document.createElement("div");
  grid.id = "emptyShowcaseEncounterGrid";
  grid.className = "showcaseCardGrid";
  panel.append(grid);
  gallery.append(panel);
 }
 return grid;
}
function renderEmptyShowcaseGalleryView(force = false) {
 const gallery = getElementById("emptyShowcaseGallery");
 const heroGrid = getElementById("emptyShowcaseHeroGrid");
 const villainGrid = getElementById("emptyShowcaseVillainGrid");
 if (!gallery || !heroGrid || !villainGrid) return;
 const encounterGrid = _ensureEmptyShowcaseEncountersTab();
 if (_emptyShowcaseState.galleryRendered && !force) return;
 const mountGallery = () => {
  if (typeof renderEmptyShowcaseGallery !== "function") return;
  renderEmptyShowcaseGallery({ heroGrid, villainGrid, encounterGrid }, {
   onSelect: (kind, id, triggerEl) => {
    if (kind === "encounter") {
     launchGmDemoEncounter(id, { launchedFrom: "showcase", triggerEl });
     return;
    }
    launchShowcaseDemo(kind, id, triggerEl);
   }
  });
  _emptyShowcaseState.galleryRendered = true;
 };
 if (typeof renderEmptyShowcaseGallery === "function") {
  mountGallery();
  return;
 }
 ensureShowcaseGalleryLoaded().then(mountGallery).catch(() => {});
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
  ensureLazyCatalogs(["classes", "classOptions", "combatOptions", "archetypes", "species", "backgrounds", "equipment", "powers", "feats"]),
  ensureConsumablesLoaded()
 ];
 _emptyShowcaseState.loadPromise = Promise.all(tasks).catch(err => {
  _emptyShowcaseState.loadPromise = null;
  throw err;
 });
 return _emptyShowcaseState.loadPromise;
}
function _getShowcaseInstance(actorId, forceFresh = false) {
 const key = (typeof SW5E_SHOWCASE_CHARACTER_SPECS !== "undefined" && SW5E_SHOWCASE_CHARACTER_SPECS[actorId])
  ? actorId
  : (actorId === "chewie" ? "chewie" : "han");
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
  applyPortraitCropStyles(img, null, true);
  img.hidden = true;
  let svgEl = portraitWrap.querySelector(".swPortraitSvg");
  if (!svgEl) {
   svgEl = document.createElement("span");
   svgEl.className = "swPortraitSvg";
   svgEl.setAttribute("aria-hidden", "true");
   portraitWrap.append(svgEl);
  }
  svgEl.hidden = false;
  applySvgMaskIcon(svgEl, fallbackSvg);
 };
 const resolvedUrl = resolveEmptyPreviewPortraitUrl(inst.spec);
 if (resolvedUrl && img.getAttribute("src") !== resolvedUrl) {
  portraitWrap.dataset.showcaseFallbackApplied = "0";
  portraitWrap.classList.remove("is-fallback", "is-svg-preset");
  applyPortraitCropStyles(img, {
   focalX: inst.spec.portraitFocalX,
   focalY: inst.spec.portraitFocalY,
   zoom: inst.spec.portraitZoom
  }, false);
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
   pruneStaleEffects(inst.profile, inst.session);
   if (typeof rerenderFn === "function") rerenderFn();
  },
  undo: null,
  onEndConcentration: targetName => {
   endConcentration(inst.session, targetName);
   pruneStaleEffects(inst.profile, inst.session);
   if (typeof rerenderFn === "function") rerenderFn();
  }
 };
}
function renderEmptySheetPreview() {
 const root = getElementById("emptySheetPreview");
 const host = getElementById("emptyPreviewPlaySurface");
 if (!root || !host || root.hidden) return;
 const actorId = _emptyShowcaseState.actorId || "han";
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
  const currentId = _emptyShowcaseState.actorId || "han";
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
    pruneStaleEffects(inst.profile, inst.session);
    inst.session.hp = Math.min(inst.session.hp, hitPointMaximum(inst.profile, inst.session));
    if (conditionState(inst.session, inst.profile).dead) {
     endRage(inst.session);
     endConcentration(inst.session);
    }
    if (ctx && ctx.handle && typeof ctx.handle.rerender === "function") {
     ctx.handle.rerender();
    }
   },
   onCastPower(filterKey, triggerEl, ctx) {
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
  && isLazyCatalogLoaded("classes")
  && isLazyCatalogLoaded("classOptions")
  && isLazyCatalogLoaded("combatOptions")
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
 const tablist = getElementById("emptyPreviewTabs");
 const selectActor = (actorId, flashTab = null) => {
  const next = actorId === "chewie" ? "chewie" : "han";
  const changed = _emptyShowcaseState.actorId !== next;
  _emptyShowcaseState.actorId = next;
  renderEmptySheetPreview();
  if (changed) {
   const targetTab = flashTab || tablist?.querySelector(`[role="tab"][data-preview-actor="${next}"]`);
   if (targetTab) triggerAurebeshDecodeFlash(targetTab, { cooldownMs: 0 });
  }
 };
 if (tablist) {
  tablist.addEventListener("click", ev => {
   const btn = ev.target.closest('[role="tab"][data-preview-actor]');
   if (!btn) return;
   selectActor(btn.dataset.previewActor, btn);
  });
  wireRovingKeyNav(tablist, {
    itemSelector: '[role="tab"][data-preview-actor]',
    orientation: "horizontal",
    wrap: true,
    isActiveTarget: active => Boolean(active && tablist.contains(active) && active.matches('[role="tab"][data-preview-actor]')),
    onSelect: target => {
     selectActor(target.dataset.previewActor, target);
     target.focus({ preventScroll: true });
    }
   });
 }
 getElementById("emptyPreviewResetBtn")?.addEventListener("click", () => {
  const key = _emptyShowcaseState.actorId || "han";
  delete _emptyShowcaseState.instances[key];
  renderEmptySheetPreview();
 });
 _ensureEmptyShowcaseEncountersTab();
 _emptyShowcaseState.galleryTabs = createTabController(["emptyShowcaseTabHeroes", "emptyShowcaseTabVillains", "emptyShowcaseTabEncounters"]);
 const toggleBtn = getElementById("emptyShowcaseToggleBtn");
 toggleBtn?.addEventListener("click", () => {
  const gallery = getElementById("emptyShowcaseGallery");
  if (!gallery) return;
  _emptyShowcaseState.returningExpanded = !_emptyShowcaseState.returningExpanded;
  gallery.hidden = !_emptyShowcaseState.returningExpanded;
  toggleBtn.setAttribute("aria-expanded", _emptyShowcaseState.returningExpanded ? "true" : "false");
  if (!gallery.hidden) renderEmptyShowcaseGalleryView();
 });
 const hasSaved = listCharacterSlots().length > 0;
 root.hidden = true;
 if (!hasSaved) renderEmptyShowcaseGalleryView();
}
function renderEmptySavedCharacters() {
 const emptySheet = getElementById("emptySheet");
 const preview = getElementById("emptySheetPreview");
 const gallery = getElementById("emptyShowcaseGallery");
 const toggleWrap = getElementById("emptyShowcaseToggleWrap");
 const toggleBtn = getElementById("emptyShowcaseToggleBtn");
 const wrap = getElementById("emptySavedWrap");
 const list = getElementById("emptySavedList");
 const countEl = getElementById("emptySavedCount");
 const slots = listCharacterSlots();
 const isReturning = slots.length > 0;
 const isReentryOpen = Boolean(_showcaseReentryState.active && !isShowcaseDemoMounted());
 if (emptySheet) emptySheet.dataset.emptyMode = slots.length > 0 ? "returning" : "first-run";
 if (preview) {
  if (isReturning || isReentryOpen) _emptyShowcaseState.previewOpen = false;
  preview.hidden = isReturning || !_emptyShowcaseState.previewOpen;
  if (isReentryOpen) preview.hidden = true;
 }
 if (toggleWrap) toggleWrap.hidden = !isReturning || isReentryOpen;
 if (toggleBtn) toggleBtn.setAttribute("aria-expanded", (isReentryOpen || (isReturning && _emptyShowcaseState.returningExpanded)) ? "true" : "false");
 if (gallery) {
  if (isReentryOpen) {
   gallery.hidden = false;
   renderEmptyShowcaseGalleryView();
  } else if (isReturning) {
   gallery.hidden = !_emptyShowcaseState.returningExpanded;
  } else {
   _emptyShowcaseState.returningExpanded = false;
   gallery.hidden = false;
   renderEmptyShowcaseGalleryView();
  }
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
 const slots = listCharacterSlots();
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
 return withEffectCache(run);
}
function _syncTopFeedbackUndoAndAudit(character) {
 const _reentryOverlay = Boolean(_showcaseReentryState.active && !isShowcaseDemoMounted());
 if (_reentryOverlay) character = null;
 getElementById("loadError").hidden = true;
 _syncFeedbackToast(notice);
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
   setupBtn.removeAttribute("title");
   setupBtn.setAttribute("aria-label", "Setup: " + pending.length + " missing feature" + (pending.length === 1 ? "" : "s") + " or unresolved choice" + (pending.length === 1 ? "" : "s"));
  } else if (character && !character.profile?.isStatblock && _appMode !== "gm" && typeof auditCharacterCompleteness !== "function") {
   scheduleBackgroundCharacterAuditLoad(character);
  }
  if (character && !character.profile?.isStatblock && _appMode !== "gm" && typeof openRest !== "function") {
   scheduleBackgroundRestsLoad(character);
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
   button.removeAttribute("title");
   button.setAttribute("aria-label", gmStack.length ? "Undo: " + gmStack.at(-1).label : "Undo last action");
  }
  return;
 }
 for (const id of ["undo", "feedbackUndo"]) {
  const button = getElementById(id);
  if (!button) continue;
  if (id === "undo") {
   button.hidden = !character && !app.history.length;
   if (_reentryOverlay) button.hidden = true;
  }
  button.disabled = _reentryOverlay || !app.history.length;
  button.removeAttribute("title");
  button.setAttribute("aria-label", app.history.length ? "Undo: " + app.history.at(-1).label : "Undo last action");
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
  effectCount = typeof renderEffects === "function" ? renderEffects(profile, session) : 0;
  _lastEffectCount = effectCount;
  _renderStats.panels.effects++;
 }
 if (scope.health) {
  renderHealth(profile, session, effectCount);
  _renderStats.panels.health++;
 } else if (scope.healthOnly) {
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
 } else if (scope.deathPips) {
  renderDeathPips(profile, session);
  _renderStats.panels.deathPips++;
 }
 if (scope.skills) {
  if (typeof renderSkills === "function") {
   renderSkills(profile, session);
  } else if (!_failedSkillsLoad) {
   ensureSkillsLoaded().then(didLoad => {
    if (didLoad && app.character?.profile === profile) withEffectCache(() => renderSkills(profile, session));
   });
  }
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
 if (!logo || !nameEl.contains(logo) || logo.tagName !== "IMG") {
  nameEl.replaceChildren();
  logo = document.createElement("img");
  logo.id = "topBrandLogo";
  logo.className = "swTopLogo";
  logo.src = "./assets/icons/sw5e-ui/sw5e-datapad-logo.svg";
  logo.alt = "";
  logo.width = 40;
  logo.height = 40;
  logo.decoding = "async";
  logo.draggable = false;
  logo.setAttribute("aria-hidden", "true");
  nameEl.appendChild(logo);
  const sr = document.createElement("span");
  sr.className = "srOnly";
  sr.textContent = "SW5e Datapad";
  nameEl.appendChild(sr);
 } else if (logo.getAttribute("src") !== "./assets/icons/sw5e-ui/sw5e-datapad-logo.svg") {
  logo.src = "./assets/icons/sw5e-ui/sw5e-datapad-logo.svg";
 }
}
function _renderInner(scope = null) {
 const character = app.character;
 const charKey = character?.profile ? (String(character.profile.id || "") + "|" + String(character.profile.name || "") + "|" + (character.profile.isStatblock ? "sb" : "pc")) : "";
 if (scope && !scope.full && character && charKey && charKey === _lastRenderedCharacterKey && !getElementById("playSheet")?.hidden) {
  return _renderPartialInner(character, scope);
 }
 const characterChanged = charKey !== _lastRenderedCharacterKey;
 _renderStats.fullRenders++;
 _lastRenderedCharacterKey = charKey;
 if (characterChanged) {
  const resSec = getElementById("resources");
  if (resSec) resSec.dataset.resourceTab = "features";
  if (typeof resetItemCatalogPropertyFilters === "function") resetItemCatalogPropertyFilters();
 }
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
  if (typeof consumableSpec !== "function" && !_failedConsumablesLoad) {
   ensureConsumablesLoaded().then(didLoad => {
    const stillSameChar = app.character === character ||
     Boolean(character.profile?.id && app.character?.profile?.id === character.profile.id);
    if (didLoad && stillSameChar) render();
   });
  }
  if (typeof renderEffects !== "function" && !_failedActiveEffectsLoad) {
   ensureActiveEffectsLoaded().then(didLoad => {
    const stillSameChar = app.character === character ||
     Boolean(character.profile?.id && app.character?.profile?.id === character.profile.id);
    if (didLoad && stillSameChar) render();
   });
  }
  if (typeof renderSkills !== "function" && !_failedSkillsLoad) {
   ensureSkillsLoaded().then(didLoad => {
    const stillSameChar = app.character === character ||
     Boolean(character.profile?.id && app.character?.profile?.id === character.profile.id);
    if (didLoad && stillSameChar) render();
   });
  }
 }
 const slots = listCharacterSlots();
 if (_showcaseReentryState.active && !isShowcaseDemoMounted() && character !== _showcaseReentryState.origCharacter) {
  _showcaseReentryState.active = false;
  _showcaseReentryState.origCharacter = null;
  _showcaseReentryState.triggerEl = null;
 }
 const _reentryOpen = Boolean(_showcaseReentryState.active && !isShowcaseDemoMounted());
 const _isGmMode = _appMode === "gm" && !_reentryOpen;
 const _gmHostEl = getElementById("gmWorkspace");
 if (_gmHostEl) _gmHostEl.hidden = !_isGmMode;
 _syncModeSwitcherButtons();
 getElementById("playSheet").hidden = _isGmMode || _reentryOpen || !character;
 _syncGmReturnToEncounterBar();
 _syncShowcaseDemoBar();
 _syncShowcaseReentryBar();
 getElementById("emptySheet").hidden = _isGmMode || (!_reentryOpen && Boolean(character));
 _syncSheetJumpNav(_reentryOpen ? null : character, _isGmMode);
 _renderTopBrand(_reentryOpen ? null : character);
 const _mcList = character ? characterClasses(character.profile, character.session) : [];
 const _clsDisp = character ? formatClassSummary(character.profile, character.session) : (character?.profile.className || "");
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
 _syncFeedbackToast(notice);
 const hasChar = Boolean(app.character) && !_reentryOpen;
 const isSb = Boolean(app.character?.profile?.isStatblock);
 const isPc = hasChar && !isSb;
 const _buildLocked = isActorBuildLocked();
 const canEditSb = Boolean(isSb && app.character?.profile?.statblock && !_buildLocked);
 const activeGroup = getElementById("sheetMenuActiveGroup");
 if (activeGroup) activeGroup.hidden = !hasChar;
 const activeDivider = getElementById("sheetMenuActiveDivider");
 if (activeDivider) activeDivider.hidden = !hasChar;
 const expBtn = getElementById("exportBackup");
 if (expBtn) {
  expBtn.hidden = !hasChar;
  expBtn.disabled = !hasChar;
  const expLabel = expBtn.querySelector("span");
  if (expLabel) expLabel.textContent = isSb ? "Export statblock" : "Export character";
 }
 const expQrBtn = getElementById("exportQrBtn");
 if (expQrBtn) {
  expQrBtn.hidden = !isPc;
  expQrBtn.disabled = !isPc;
 }
 const levelUpBtn = getElementById("levelUpBtn");
 if (levelUpBtn) {
  levelUpBtn.hidden = !isPc || _buildLocked;
  levelUpBtn.disabled = !isPc || _buildLocked;
 }
 const compMenuBtn = getElementById("sheetCompanionsBtn");
 const compCountEl = getElementById("sheetCompanionsCount");
 if (compMenuBtn) {
  compMenuBtn.hidden = !isPc;
  compMenuBtn.disabled = !isPc;
  if (compCountEl) {
   const cnt = isPc && Array.isArray(app.character.session?.companions) ? app.character.session.companions.length : 0;
   compCountEl.textContent = String(cnt);
  }
 }
 const editSbBtn = getElementById("editStatblockBtn");
 if (editSbBtn) {
  editSbBtn.hidden = !canEditSb;
  editSbBtn.disabled = !canEditSb;
 }
 const closeSheetBtn = getElementById("closeSheetBtn");
 if (closeSheetBtn) {
  closeSheetBtn.hidden = !hasChar;
  closeSheetBtn.disabled = !hasChar;
 }
 const slotsCountEl = getElementById("characterSlotsCount");
 if (slotsCountEl) slotsCountEl.textContent = String(slots.length);
 _syncTopFeedbackUndoAndAudit(character);
 if (_isGmMode) {
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  return;
 }
 if (_reentryOpen || !character) {
  getElementById("characterSubtitle").textContent = "";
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
 const effects = typeof renderEffects === "function" ? renderEffects(profile, session) : 0;
 _lastEffectCount = effects;
 _renderStats.panels.effects++;
 renderHealth(profile, session, effects);
 _renderStats.panels.health++;
 renderActions(profile, session);
 _renderStats.panels.actions++;
 renderResources(profile, session);
 _renderStats.panels.resources++;
 if (typeof renderSkills === "function") {
  renderSkills(profile, session);
 }
 _renderStats.panels.skills++;
 _renderStats.panels.binder++;
 const binderHeaderMeta = getElementById("binderHeaderMeta");
 if (binderHeaderMeta) binderHeaderMeta.textContent = _formatBinderHeaderMeta(profile, session);
 _renderBinderPrereqHeaderLink(profile, isPrerequisitesDisabled(profile, session));
 const anyCatalogOpen = Boolean(
  getElementById("itemCatalog")?.open || getElementById("featCatalog")?.open ||
  getElementById("powerCatalog")?.open || getElementById("optionCatalog")?.open
 );
 _binderDirty = true;
 const powersGroup = getElementById("binderPowersGroup");
 if (profile.isStatblock && typeof renderStatblockBinder === "function") {
  if (characterChanged) {
   setBinderOpen(false, { silent: true, skipPersist: true, skipRender: true });
  }
  renderStatblockBinder(profile, session);
  _syncBinderTabBadges(profile, session);
  if (powersGroup) {
   const anyPowerTab = [...powersGroup.querySelectorAll("button[role='tab']")].some(t => !t.hidden);
   powersGroup.hidden = !anyPowerTab;
  }
 } else {
  if (typeof restorePcBinderChrome === "function") restorePcBinderChrome();
  _syncBinderTabBadges(profile, session);
  if (powersGroup) {
   const anyPowerTab = [...powersGroup.querySelectorAll("button[role='tab']")].some(t => !t.hidden);
   powersGroup.hidden = !anyPowerTab;
  }
  if (characterChanged) {
   setBinderOpen(Boolean(session?.binderOpen), { silent: true, skipPersist: true, skipRender: true });
   if (binderTabs) {
    const savedTab = _resolveBinderTabElement(session?.binderTab || "class");
    const fallbackTab = (savedTab && !savedTab.hidden)
     ? savedTab
     : (_resolveBinderTabElement("class") || binderTabs.visibleTabs()[0]);
    if (fallbackTab && !fallbackTab.hidden) {
     binderTabs.select(fallbackTab, false);
    }
   }
  }
  const binderOpen = Boolean(getElementById("binderDetails")?.open);
  if (binderOpen || anyCatalogOpen) {
   _renderBinderNow(profile, session);
  }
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
 const clsSummary = formatClassSummary(profile, session);
 const lvl = Number(profile.level) || 1;
 const identity = [profile.species, clsSummary].filter(Boolean).join(" · ");
 parts.push(identity ? ("Level " + lvl + " " + identity) : ("Level " + lvl));
 const itemCount = (session?.equipped || []).length;
 const featCount = (session?.feats || []).length;
 parts.push(itemCount + (itemCount === 1 ? " item" : " items"));
 parts.push(featCount + (featCount === 1 ? " feat" : " feats"));
 return parts.join(" · ");
}
function _renderBinderPrereqHeaderLink(profile, bypass) {
 const lead = document.querySelector("#binderDetails .binderHeaderLead");
 let link = getElementById("binderPrereqHeaderLink");
 if (!lead) return;
 if (!profile || profile.isStatblock) { if (link) link.hidden = true; return; }
 if (!link) {
  link = document.createElement("button");
  link.type = "button";
  link.id = "binderPrereqHeaderLink";
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", ev => { ev.stopPropagation(); openPreferencesShell(ev.currentTarget, { tab: "inventory" }); });
  const meta = getElementById("binderHeaderMeta");
  if (meta && meta.parentElement === lead) {
   let row = lead.querySelector(".binderHeaderMetaRow");
   if (!row) { row = document.createElement("div"); row.className = "binderHeaderMetaRow"; lead.insertBefore(row, meta); row.append(meta); }
   row.append(link);
  } else lead.append(link);
 }
 link.hidden = false;
 link.className = "headingTrigger binderPrereqHeaderLink" + (bypass ? " is-bypassed" : "");
 link.textContent = bypass ? "Prereqs: Bypassed" : "Prereqs: RAW";
}
let _binderHighlightTimer = null;
function _persistBinderState(patch) {
 if (!patch || !app?.character || app.character.profile?.isStatblock || app.mountedActorTarget || !app.character.session) return;
 let changed = false;
 if (typeof patch.binderOpen === "boolean" && app.character.session.binderOpen !== patch.binderOpen) {
  app.character.session.binderOpen = patch.binderOpen;
  changed = true;
 }
 if (typeof patch.binderTab === "string") {
  const norm = normalizeBinderTab(patch.binderTab);
  if (app.character.session.binderTab !== norm) {
   app.character.session.binderTab = norm;
   changed = true;
  }
 }
 if (!changed) return;
 syncActiveSlot();
 save();
}
function _resolveBinderTabElement(tabKey) {
 if (!tabKey) return null;
 if (typeof tabKey === "object" && tabKey.nodeType === 1) return tabKey;
 const raw = String(tabKey).trim();
 if (!raw) return null;
 const direct = getElementById(raw);
 if (direct && direct.getAttribute("role") === "tab") return direct;
 const normKey = normalizeBinderTab(raw);
 const map = typeof BINDER_TAB_KEY_TO_ID !== "undefined" ? BINDER_TAB_KEY_TO_ID : null;
 const tabId = map && map[normKey] ? map[normKey] : null;
 return tabId ? getElementById(tabId) : null;
}
function _applyJumpRowHighlight(el, durationMs = 1800) {
 if (!el || !el.classList) return;
 document.querySelectorAll(".is-jump-highlight").forEach(node => node.classList.remove("is-jump-highlight"));
 if (_binderHighlightTimer) {
  clearTimeout(_binderHighlightTimer);
  _binderHighlightTimer = null;
 }
 el.classList.add("is-jump-highlight");
 if (typeof setTimeout === "function") {
  _binderHighlightTimer = setTimeout(() => {
   el.classList.remove("is-jump-highlight");
   _binderHighlightTimer = null;
  }, durationMs);
 }
}
function _normalizeJumpMatchTitle(raw) {
 const cleaned = String(raw || "")
  .replace(/\s*\*\s*$/, "")
  .replace(/\s*[×x]\d+\s*$/i, "")
  .trim();
 return typeof normalizeName === "function"
  ? normalizeName(cleaned)
  : cleaned.toLowerCase().replace(/\s+/g, " ");
}
function _findRowByRuleName(container, ruleName) {
 if (!container || !ruleName) return null;
 const want = _normalizeJumpMatchTitle(ruleName);
 if (!want) return null;
 const matchIn = (selector, titleSelector) => {
  const candidates = [...container.querySelectorAll(selector)];
  let prefixMatch = null;
  for (const row of candidates) {
   if (!row || row.hidden || row.closest("[hidden]")) continue;
   const rawTitle = row.dataset?.ruleName
    || row.dataset?.itemName
    || row.dataset?.actionBaseKey
    || row.dataset?.actionKey
    || row.querySelector(titleSelector)?.textContent
    || "";
   const normTitle = _normalizeJumpMatchTitle(rawTitle);
   if (!normTitle) continue;
   if (normTitle === want) return row;
   if (!prefixMatch && (normTitle.startsWith(want + " (") || normTitle.startsWith(want + " ·") || normTitle.startsWith(want + ":"))) {
    prefixMatch = row;
   }
  }
  return prefixMatch;
 };
 return matchIn(
  ".swAction, .item, .binderFeatureCard, .activeEffectCard, .profRow",
  ".rowTriggerTitle, .rowStaticTitle, .rowTrigger b, .rowTrigger strong, .rowStatic b, .binderFeatureTitle, h3, h4, b, strong"
 ) || matchIn(
  ".binderCard",
  ".binderCardHead h3, .binderArtHead h3, h3"
 );
}
function _findBinderTargetRow(details, opts, selectedTab = null) {
 if (!details || !opts) return null;
 if (opts.highlightEl && opts.highlightEl.nodeType === 1) return opts.highlightEl;
 if (opts.highlightSelector) {
  try { return details.querySelector(opts.highlightSelector) || document.querySelector(opts.highlightSelector); } catch { return null; }
 }
 if (opts.highlightItemId) {
  const idVal = String(opts.highlightItemId);
  const pane = getElementById("inventoryManager") || details;
  return [...pane.querySelectorAll("[data-item-id]")].find(n => n.dataset.itemId === idVal) || null;
 }
 if (opts.highlightName) {
  const panelId = selectedTab ? selectedTab.getAttribute("aria-controls") : "";
  const activePane = (panelId && getElementById(panelId)) || details;
  return _findRowByRuleName(activePane, opts.highlightName) || _findRowByRuleName(details, opts.highlightName);
 }
 return null;
}
function openAndFocusBinderTab(tabKey = null, opts = {}) {
 const details = getElementById("binderDetails");
 const infoSection = getElementById("info");
 if (!details) return { opened: false, tabId: "", tabKey: "", highlighted: false };
 const skipPersist = Boolean(opts.skipPersist);
 if (!details.open) {
  setBinderOpen(true, { skipPersist: true });
 } else if (_binderDirty && app.character) {
  setBinderOpen(true, { silent: true, skipPersist: true });
 }
 let selectedTab = null;
 const requestedTab = _resolveBinderTabElement(tabKey);
 if (requestedTab && !requestedTab.hidden && binderTabs) {
  binderTabs.select(requestedTab, false);
  selectedTab = requestedTab;
 } else if (binderTabs) {
  binderTabs.sync();
  selectedTab = binderTabs.tabs.find(t => t.getAttribute("aria-selected") === "true" && !t.hidden) || null;
 }
 _syncBinderMobileSelect();
 const resolvedKey = selectedTab && typeof BINDER_TAB_ID_TO_KEY !== "undefined"
  ? (BINDER_TAB_ID_TO_KEY[selectedTab.id] || "")
  : "";
 if (!skipPersist) {
  const patch = { binderOpen: true };
  if (resolvedKey) patch.binderTab = resolvedKey;
  _persistBinderState(patch);
 }
 const scrollBehavior = opts.scrollBehavior || (prefersReducedMotionActive() ? "auto" : "smooth");
 const applyTargetScrollAndHighlight = (row) => {
  const scrollEl = row || (opts.scrollTarget === "tab" && selectedTab ? selectedTab : (infoSection || details));
  if (scrollEl && typeof scrollEl.scrollIntoView === "function" && opts.scroll !== false) {
   scrollEl.scrollIntoView({ behavior: scrollBehavior, block: row ? "center" : (opts.block || "start") });
  }
  let didHighlight = false;
  if (row && opts.highlight !== false) {
   _applyJumpRowHighlight(row, Number(opts.highlightDurationMs) || 1800);
   didHighlight = true;
  }
  if (opts.focusTarget) {
   const focusEl = row ? (row.querySelector?.(".rowTrigger, button") || row) : selectedTab;
   if (focusEl && typeof focusEl.focus === "function") {
    try { focusEl.focus({ preventScroll: true }); } catch { /* ignore */ }
   }
  }
  return didHighlight;
 };
 let targetRow = _findBinderTargetRow(details, opts, selectedTab);
 if (!targetRow && opts.highlightItemId && resolvedKey === "inventory" && app.character?.session && Array.isArray(app.character.session.equipped)) {
  const ownedMatch = app.character.session.equipped.find(e => e && String(e.id || "") === String(opts.highlightItemId));
  if (ownedMatch && typeof renderCollections === "function") {
   let clearedFilter = false;
   const invSearch = getElementById("inventorySearch");
   if (invSearch && invSearch.value) {
    invSearch.value = "";
    clearedFilter = true;
   }
   const eqOnlyBtn = getElementById("inventoryEquippedOnly");
   if (eqOnlyBtn && eqOnlyBtn.getAttribute("aria-pressed") === "true" && !ownedMatch.equipped) {
    eqOnlyBtn.setAttribute("aria-pressed", "false");
    eqOnlyBtn.classList.remove("is-active");
    clearedFilter = true;
   }
   if (clearedFilter) {
    renderCollections(app.character.profile, app.character.session);
    targetRow = _findBinderTargetRow(details, opts, selectedTab);
   }
  }
 }
 const highlighted = applyTargetScrollAndHighlight(targetRow);
 if (!targetRow && (opts.highlightSelector || opts.highlightItemId || opts.highlightName) && (typeof renderCollections !== "function" || typeof renderCombatOptionsManager !== "function")) {
  ensureCollectionsLoaded().then(loaded => {
   if (!loaded || !getElementById("binderDetails")?.open) return;
   const deferredRow = _findBinderTargetRow(getElementById("binderDetails"), opts, selectedTab);
   if (deferredRow) applyTargetScrollAndHighlight(deferredRow);
  }).catch(() => {});
 }
 return {
  opened: Boolean(details.open),
  tabId: selectedTab ? selectedTab.id : "",
  tabKey: resolvedKey,
  highlighted
 };
}
function jumpToSheetRuleElement(target = null, opts = {}) {
 if (!target || typeof app === "undefined" || !app?.character || app.character.profile?.isStatblock) {
  return { jumped: false, surface: "", tabKey: "", highlighted: false };
 }
 if (typeof document !== "undefined" && document.body?.dataset?.appMode === "gm") {
  return { jumped: false, surface: "", tabKey: "", highlighted: false };
 }
 const emptySheetEl = getElementById("emptySheet");
 if (emptySheetEl && !emptySheetEl.hidden) {
  return { jumped: false, surface: "", tabKey: "", highlighted: false };
 }
 const compDlg = getElementById("companionModal");
 if (compDlg && compDlg.open) {
  return { jumped: false, surface: "", tabKey: "", highlighted: false };
 }
 const surface = String(target.surface || "binder").trim();
 const name = String(target.name || "").trim();
 const tabKey = String(target.tabKey || "").trim();
 const itemId = String(target.itemId || "").trim();
 const scrollBehavior = opts.scrollBehavior || (prefersReducedMotionActive() ? "auto" : "smooth");
 const focusAndHighlight = (row) => {
  if (!row) return false;
  if (typeof row.scrollIntoView === "function" && opts.scroll !== false) {
   row.scrollIntoView({ behavior: scrollBehavior, block: "center" });
  }
  _applyJumpRowHighlight(row, Number(opts.highlightDurationMs) || 1800);
  const focusEl = row.querySelector?.(".rowTrigger, button") || row;
  if (focusEl && typeof focusEl.focus === "function") {
   try { focusEl.focus({ preventScroll: true }); } catch { /* ignore */ }
  }
  return true;
 };
 if (surface === "actions") {
  const actionsTab = getElementById("actionsTab");
  const actionsPane = getElementById("actionsPane");
  if (actionsTab && actionsPane && actionsPane.hidden) {
   actionsTab.click();
  }
  const actionRow = _findRowByRuleName(actionsPane, name);
  if (actionRow) {
   return { jumped: true, surface: "actions", tabKey: "", highlighted: focusAndHighlight(actionRow) };
  }
  if (!tabKey) {
   const econ = getElementById("action-economy") || actionsPane;
   if (econ && typeof econ.scrollIntoView === "function" && opts.scroll !== false) {
    econ.scrollIntoView({ behavior: scrollBehavior, block: "start" });
   }
   return { jumped: Boolean(econ), surface: "actions", tabKey: "", highlighted: false };
  }
 }
 if (surface === "status") {
  const statusHost = getElementById("activeStatus");
  const statusRow = _findRowByRuleName(statusHost, name);
  if (statusRow) {
   return { jumped: true, surface: "status", tabKey: "", highlighted: focusAndHighlight(statusRow) };
  }
  const defenseHost = getElementById("defense");
  if (defenseHost && name) {
   const want = _normalizeJumpMatchTitle(name);
   const pill = [...defenseHost.querySelectorAll("button")].find(btn => _normalizeJumpMatchTitle(btn.textContent).includes(want));
   if (pill) {
    return { jumped: true, surface: "status", tabKey: "", highlighted: focusAndHighlight(pill) };
   }
  }
  const dash = getElementById("dashboard");
  if (dash && typeof dash.scrollIntoView === "function" && opts.scroll !== false) {
   dash.scrollIntoView({ behavior: scrollBehavior, block: "start" });
  }
  return { jumped: Boolean(dash), surface: "status", tabKey: "", highlighted: false };
 }
 const binderRes = openAndFocusBinderTab(tabKey || "class", {
  highlightName: name,
  highlightItemId: itemId,
  focusTarget: true,
  scrollBehavior
 });
 return {
  jumped: Boolean(binderRes.opened),
  surface: "binder",
  tabKey: binderRes.tabKey || tabKey,
  highlighted: Boolean(binderRes.highlighted)
 };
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
 if (!opts.skipRender && next && _binderDirty && app.character) {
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
 if (!opts.skipPersist) {
  _persistBinderState({ binderOpen: next });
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
 setBinderOpen(details.dataset.open === "true", { silent: true, fromProp: true, skipPersist: true, skipRender: true });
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
 const casting = castingStats(profile, session);
 const ft = getElementById("forcePowerTab");
 const tt = getElementById("techPowerTab");
 if (ft) ft.hidden = !casting.hasForce;
 if (tt) tt.hidden = !casting.hasTech;
 const fc = getElementById("forcePowerTabCount");
 if (fc) fc.textContent = String(knownPowerRecords(profile, "Force", session).length);
 const tc = getElementById("techPowerTabCount");
 if (tc) tc.textContent = String(knownPowerRecords(profile, "Tech", session).length);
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
 _renderBinderPrereqHeaderLink(profile, isPrerequisitesDisabled(profile, session));
 const _missingBinderCats = ["classes", "classOptions", "combatOptions"].filter(k => !isLazyCatalogLoaded(k) && !_failedLazyCatalogs.has(k));
 if (profile && !profile.isStatblock && _missingBinderCats.length) {
  ensureLazyCatalogs(_missingBinderCats).then(() => {
   if (!app.character || app.character.profile?.isStatblock) return;
   _syncTopFeedbackUndoAndAudit(app.character);
   if (getElementById("binderDetails")?.open) { _renderBinderNow(app.character.profile, app.character.session); _syncBinderMobileSelect(); }
  }).catch(() => {});
 }
 if (typeof renderCollections !== "function" || typeof renderCombatOptionsManager !== "function") {
  ensureCollectionsLoaded().then(loaded => {
   if (loaded && app.character && !app.character.profile?.isStatblock && getElementById("binderDetails")?.open) {
    _syncBinderTabBadges(app.character.profile, app.character.session);
    _renderBinderNow(app.character.profile, app.character.session);
    _syncBinderMobileSelect();
   }
  });
  return;
 }
 const run = () => {
  renderCollections(profile, session);
  renderPowerManager(profile, session);
  if (typeof renderCombatOptionsManager === "function") renderCombatOptionsManager(profile, session);
  renderBinderCharacterPages(profile, session);
  _binderDirty = false;
 };
 withEffectCache(run);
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
 const meta = faction ? getFactionSkinById(faction) : null;
 return Boolean(meta && meta.ready && meta.aurebeshDecode);
}
function prefersReducedMotionActive() {
 if (typeof document !== "undefined" && document.documentElement && document.documentElement.getAttribute("data-reduce-motion") === "true") {
  return true;
 }
 if (getReduceAnimations()) return true;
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
 const cs = typeof window !== "undefined" && typeof window.getComputedStyle === "function"
  ? window.getComputedStyle(el)
  : null;
 const prevWidth = el.style.width;
 const prevMinWidth = el.style.minWidth;
 if (rect.width > 0) {
  const locked = `${rect.width.toFixed(2)}px`;
  el.style.minWidth = locked;
  el.style.width = locked;
 }
 const overlay = document.createElement("span");
 overlay.className = "aurebeshDecodeOverlay";
 overlay.setAttribute("aria-hidden", "true");
 if (cs) {
  if (cs.fontSize) overlay.style.fontSize = cs.fontSize;
  if (cs.lineHeight) overlay.style.lineHeight = cs.lineHeight;
  overlay.style.paddingTop = cs.paddingTop;
  overlay.style.paddingRight = cs.paddingRight;
  overlay.style.paddingBottom = cs.paddingBottom;
  overlay.style.paddingLeft = cs.paddingLeft;
  const isFlex = cs.display === "flex" || cs.display === "inline-flex";
  let jc = "flex-start";
  if (isFlex && cs.justifyContent && cs.justifyContent !== "normal") {
   jc = cs.justifyContent;
  } else if (cs.textAlign === "center") {
   jc = "center";
  } else if (cs.textAlign === "right" || cs.textAlign === "end") {
   jc = "flex-end";
  }
  overlay.style.justifyContent = jc;
 }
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
  if (typeof onSelect === "function") onSelect(selected, { fromUser });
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
 const clearPos = () => { panel.style.transform = panel.style.left = panel.style.right = panel.style.maxHeight = ""; };
 const positionPanel = () => {
  clearPos();
  const r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth || window.innerWidth || 1280, vh = document.documentElement.clientHeight || window.innerHeight || 900;
  const alignLeft = r.right < Math.min(maxRefWidth, vw - 24) && (vw - r.left >= r.right);
  panel.classList.toggle("align-left", alignLeft);
  const pr = panel.getBoundingClientRect(), availH = Math.floor(vh - pr.top - 14);
  if (availH > 0) panel.style.maxHeight = Math.max(180, availH) + "px";
  let sx = pr.right > vw - 8 ? (vw - 8) - pr.right : 0;
  if (pr.left + sx < 8) sx = 8 - pr.left;
  if (Math.abs(sx) >= 1) panel.style[alignLeft ? "left" : "right"] = Math.round(alignLeft ? sx : -sx) + "px";
 };
 const setOpen = (open, focusMode = null) => {
  if (open) closeAllTopBarMenus(controller);
  panel.hidden = !open;
  btn.setAttribute("aria-expanded", String(open));
  if (open) {
   positionPanel();
   if (focusMode) {
    const items = enabledMenuItems();
    if (items.length) (focusMode === "last" ? items[items.length - 1] : items[0]).focus();
   }
  } else { clearPos(); }
 };
 const onViewportResize = () => {
  if (!panel.hidden) positionPanel();
 };
 window.addEventListener("resize", onViewportResize, { passive: true });
 if (window.visualViewport && typeof window.visualViewport.addEventListener === "function") {
  window.visualViewport.addEventListener("resize", onViewportResize, { passive: true });
 }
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
  if (isActorBuildLocked()) return;
  if (app.character?.profile?.isStatblock && app.character?.profile?.statblock) {
   openStatblockCreatorShell(btn, { statblock: app.character.profile.statblock });
  }
 });
 getElementById("openShowcaseDemosBtn")?.addEventListener("click", () => openShowcaseDemosFromMenu(btn));
 getElementById("closeSheetBtn")?.addEventListener("click", () => {
  if (isShowcaseDemoMounted()) {
   _exitShowcaseDemoAndRestore({ restoreFocus: true });
   if (_showcaseReentryState.active) _exitShowcaseReentryAndRestore({ restoreFocus: true });
   return;
  }
  closeActiveCharacter();
  getElementById("characterName")?.focus();
 });
 getElementById("sheetCompanionsBtn")?.addEventListener("click", () => {
  if (isShowcaseDemoMounted()) {
   openCompanionsShell(btn, { mode: "play", ephemeralOwner: _buildShowcaseCompanionOwner() });
   return;
  }
  openCompanionsShell(btn);
 });
 getElementById("openCharacterManagerBtn")?.addEventListener("click", () => openCharacterManagerModal(btn));
 getElementById("appearanceBtn")?.addEventListener("click", ev => openPreferencesShell(ev.currentTarget));
 getElementById("aboutBtn")?.addEventListener("click", ev => openAboutShell(ev.currentTarget));
 getElementById("feedbackBtn")?.addEventListener("click", ev => openFeedbackShell(ev.currentTarget));
}
function renderCompanionBar(profile, session) {
 const bar = getElementById("companionBar");
 if (!bar) return;
 if (!profile || profile.isStatblock) { bar.hidden = true; bar.replaceChildren(); return; }
 const companions = Array.isArray(session?.companions) ? session.companions : [];
 const grants = resolveCombatEffects(profile, session)?.companionGrants || [];
 const deployables = Array.isArray(session?.deployables) ? session.deployables.filter(d => d && typeof d === "object") : [];
 const hasManageCta = !isActorBuildLocked() && (companions.length > 0 || grants.length > 0);
 const hasCompanionSection = companions.length > 0 || hasManageCta;
 const hasDeployableSection = deployables.length > 0;
 if (!hasCompanionSection && !hasDeployableSection) { bar.hidden = true; bar.replaceChildren(); return; }
 bar.hidden = false;
 bar.replaceChildren();
 const labelText = (hasCompanionSection && hasDeployableSection) ? "Field Assets" : (hasDeployableSection ? "Deployables" : "Companions");
 bar.setAttribute("aria-label", labelText);
 appendText(bar, "span", labelText).className = "compBarLabel";
 if (hasCompanionSection) {
  const group = appendText(bar, "div", ""); group.className = "compBarGroup"; group.dataset.assetGroup = "companions";
  const list = appendText(group, "div", ""); list.className = "compBarChips";
  if (typeof SW5E_COMPANION_TRAITS === "undefined") {
   const needsTraitCatalog = companions.some(c => Array.isArray(c?.selectedTraits) && c.selectedTraits.some(id => !c.selectedTraitSnapshots?.[id]));
   if (needsTraitCatalog && !renderCompanionBar._traitsLoading) {
    renderCompanionBar._traitsLoading = true;
    loadLazyScript("catalogs/companion-traits.js").then(() => { renderCompanionBar._traitsLoading = false; if (app?.character?.profile && app?.character?.session) renderCompanionBar(app.character.profile, app.character.session); }).catch(() => { renderCompanionBar._traitsLoading = false; });
   }
  }
  for (const c of companions) {
   if (!c || typeof c !== "object") continue;
   const barStats = computeCompanionBarStats(c, profile, session);
   const effAc = barStats ? barStats.ac : (Number(c.statblock?.ac?.value) || 10);
   const maxHp = barStats ? barStats.maxHp : Math.max(1, Number(c.statblock?.hp?.average) || 1);
   const curHp = barStats ? barStats.hp : Math.max(0, Math.min(maxHp, Number.isFinite(Number(c.hp)) ? Number(c.hp) : maxHp));
   const temp = barStats ? barStats.temp : Math.max(0, Number(c.temp) || 0);
   const condCount = barStats ? barStats.condCount : (Array.isArray(c.conditions) ? c.conditions.length : 0);
   const conc = barStats ? barStats.concentration : "";
   const chip = appendText(list, "button", ""); chip.type = "button";
   const isMidHp = Boolean(barStats && !barStats.isZeroHp && !barStats.isLowHp && Number(barStats.hpPct) <= 50);
   chip.className = "compBarChip" + (barStats?.isZeroHp ? " is-zero" : (barStats?.isLowHp ? " is-low" : (isMidHp ? " is-mid" : "")));
   chip.dataset.companionId = c.id; chip.setAttribute("aria-haspopup", "dialog");
   if (typeof resolveCompanionArtwork === "function") {
    const compArt = resolveCompanionArtwork(c);
    const barVisual = (compArt && compArt.isPortraitConfigured) ? createPortraitElement(compArt, { variant: "companionBar", decorative: true }) : (compArt ? createArtworkFigure(compArt, { variant: "companionBar", decorative: true }) : null);
    if (barVisual) chip.append(barVisual);
   }
   appendText(chip, "strong", c.name || "Companion");
   appendText(chip, "span", `${curHp}/${maxHp} HP${temp > 0 ? " (+" + temp + ")" : ""} · AC ${effAc}` + (condCount ? ` · ${condCount} cond` : "")).className = "compBarStats";
   if (conc) {
    const cTag = appendText(chip, "small", "C");
    cTag.className = "compBarConcTag";
    cTag.title = "Concentrating: " + conc;
   }
   chip.addEventListener("click", ev => {
    if (isShowcaseDemoMounted()) { openCompanionsShell(ev.currentTarget, { companionId: c.id, mode: "play", ephemeralOwner: _buildShowcaseCompanionOwner() }); return; }
    openCompanionsShell(ev.currentTarget, { companionId: c.id, mode: "play" });
   });
  }
 }
 if (hasDeployableSection) {
  const g = appendText(bar, "div", ""), l = appendText(g, "div", ""); g.className = "compBarGroup"; g.dataset.assetGroup = "deployables"; l.className = "compBarChips";
  if (typeof renderDeployableChips === "function") renderDeployableChips(l, deployables);
  else if (!renderCompanionBar._dl) { renderCompanionBar._dl = 1; ensureDeployablesLoaded().then(() => { renderCompanionBar._dl = 0; app?.character?.profile && renderCompanionBar(app.character.profile, app.character.session); }, () => { renderCompanionBar._dl = 0; }); }
 }
 if (!isActorBuildLocked()) {
  if (hasManageCta) {
   const manageBtn = appendText(bar, "button", companions.length ? "Manage" : "Attach companion");
   manageBtn.type = "button"; manageBtn.id = "openCompanionBarBtn";
   manageBtn.className = companions.length ? "compBarActionBtn" : "compBarActionBtn restPrimary";
   manageBtn.setAttribute("aria-haspopup", "dialog");
   manageBtn.addEventListener("click", ev => openCompanionsShell(ev.currentTarget, { mode: "manage" }));
  }
 }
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
    targetTrig = (trig?.id ? getElementById(trig.id) : null) || getElementById("compSheetPortraitBtn") || getElementById("compCustomizePortraitBtn") || getElementById("compIdentityTitleBtn") || null;
   } else if (actorType === "pc") {
    targetTrig = getElementById("pcSheetPortraitBtn") || null;
   }
  }
  restoreDialogFocus(targetTrig);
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
  restoreDialogFocus(trig);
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
let _syncMobileNavCurrent = null;
let _syncStickyStateReveal = null;
function _syncSheetJumpNavViewport(navEl) {
 const mob = typeof window !== "undefined" && window.innerWidth <= 720;
 if (!navEl) return mob;
 const c = navEl.querySelector("a[href='#action-economy']");
 if (c) {
  const lbl = mob ? (c.dataset.mobileLabel || "Actions") : (c.dataset.desktopLabel || "Combat & Resources");
  if (c.textContent !== lbl) c.textContent = lbl;
 }
 const r = navEl.querySelector("a[href='#resources']");
 if (r) { r.hidden = !mob; if (!mob) r.removeAttribute("aria-current"); }
 return mob;
}
function _syncSheetJumpNav(character, isGmMode) {
 const hideNav = Boolean(isGmMode) || !character;
 const stickyEl = getElementById("stickyState");
 const navEl = getElementById("sheetJumpNav") || document.querySelector(".mobileNav");
 if (stickyEl) {
  stickyEl.hidden = hideNav;
  if (hideNav) stickyEl.dataset.stickyRevealed = "false";
 }
 if (navEl) {
  navEl.hidden = hideNav;
  _syncSheetJumpNavViewport(navEl);
  const binderEl = getElementById("binderDetails");
  const infoSec = getElementById("info");
  const showManage = Boolean(!hideNav && character && binderEl && !binderEl.hidden && (!infoSec || !infoSec.hidden));
  const manageLink = navEl.querySelector("a[href='#info']");
  if (manageLink) {
   manageLink.hidden = !showManage;
   if (showManage) manageLink.textContent = character.profile?.isStatblock ? "Details" : "Manage";
   else manageLink.removeAttribute("aria-current");
  }
 }
 if (!hideNav && typeof _syncMobileNavCurrent === "function") {
  _syncMobileNavCurrent();
 }
 if (!hideNav && typeof _syncStickyStateReveal === "function") {
  _syncStickyStateReveal();
 }
}
function wireMobileNav() {
 const navEl = getElementById("sheetJumpNav") || document.querySelector(".mobileNav");
 const links = [...(navEl ? navEl.querySelectorAll("a[href^='#']") : document.querySelectorAll(".mobileNav a[href^='#']"))];
 if (!links.length) return;
 const visibleLinks = () => links.filter(a => !a.hidden);
 const setCurrent = hash => {
  const vis = visibleLinks();
  const target = vis.some(a => a.getAttribute("href") === hash)
   ? hash
   : (vis[0]?.getAttribute("href") || links[0].getAttribute("href"));
  for (const a of links) {
   if (!a.hidden && a.getAttribute("href") === target) a.setAttribute("aria-current", "location");
   else a.removeAttribute("aria-current");
  }
 };
 let clickLockUntil = 0;
 const syncFromScroll = (force = false) => {
  const isMobile = _syncSheetJumpNavViewport(navEl);
  if (navEl && navEl.hidden) return;
  if (!force && Date.now() < clickLockUntil) return;
  const vis = visibleLinks();
  if (!vis.length) return;
  const items = vis
   .map(a => ({ hash: a.getAttribute("href"), el: document.querySelector(a.getAttribute("href")) }))
   .filter(it => it.el && !it.el.hidden);
  if (!items.length) return;
  const anchorOffset = isMobile ? 96 : 64;
  const docEl = document.documentElement;
  const atBottom = typeof window !== "undefined" && docEl && window.scrollY > 40 && (window.scrollY + window.innerHeight >= docEl.scrollHeight - 4);
  let activeHash = items[0].hash;
  if (atBottom) {
   activeHash = items[items.length - 1].hash;
  } else {
   for (const it of items) {
    if (it.el.getBoundingClientRect().top <= anchorOffset) activeHash = it.hash;
   }
  }
  setCurrent(activeHash);
 };
 const stickyEl = getElementById("stickyState");
 const dashTarget = getElementById("formData") || getElementById("dashboard");
 const syncStickyReveal = () => {
  if (!stickyEl || stickyEl.hidden) return;
  const ok = typeof window !== "undefined" && window.innerWidth <= 720 && dashTarget && !dashTarget.hidden
   && window.scrollY > 24 && dashTarget.getBoundingClientRect().bottom <= 48;
  stickyEl.dataset.stickyRevealed = ok ? "true" : "false";
 };
 _syncStickyStateReveal = syncStickyReveal;
 if (typeof IntersectionObserver === "function" && dashTarget) {
  new IntersectionObserver(entries => {
   if (!stickyEl || stickyEl.hidden || window.innerWidth > 720) { if (stickyEl) stickyEl.dataset.stickyRevealed = "false"; return; }
   const e = entries[entries.length - 1];
   stickyEl.dataset.stickyRevealed = (e && !e.isIntersecting && e.boundingClientRect.bottom <= 48 && window.scrollY > 24) ? "true" : "false";
  }, { root: null, rootMargin: "-48px 0px 0px 0px", threshold: 0 }).observe(dashTarget);
 }
 window.addEventListener("scroll", syncStickyReveal, { passive: true });
 window.addEventListener("resize", syncStickyReveal, { passive: true });
 _syncMobileNavCurrent = () => { syncFromScroll(true); syncStickyReveal(); };
 _syncSheetJumpNavViewport(navEl);
 setCurrent(links[0].getAttribute("href"));
 for (const a of links) {
  a.addEventListener("click", ev => {
   const href = a.getAttribute("href");
   clickLockUntil = Date.now() + 120;
   setCurrent(href);
   if (href === "#info" && typeof openAndFocusBinderTab === "function") {
    ev.preventDefault();
    openAndFocusBinderTab(null, { scrollTarget: "section" });
   }
  });
 }
 let scrollRaf = 0;
 const scheduleSync = () => {
  if (scrollRaf) return;
  if (typeof requestAnimationFrame === "function") {
   scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0;
    syncFromScroll();
   });
  } else {
   syncFromScroll();
  }
 };
 if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("scroll", scheduleSync, { passive: true });
  window.addEventListener("resize", () => syncFromScroll(true), { passive: true });
 }
 if (typeof IntersectionObserver === "function") {
  const sections = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const observer = new IntersectionObserver(() => {
   scheduleSync();
  }, { rootMargin: "-52px 0px -60% 0px", threshold: 0.01 });
  for (const s of sections) observer.observe(s);
 }
}
function wireViewer() {
 wireDialogDismissal(getElementById("infoModal"), getElementById("closeInfo"));
 getElementById("closeInfoDone")?.addEventListener("click", () => getElementById("infoModal")?.close());
 getElementById("infoReportIssueBtn")?.addEventListener("click", ev => {
  const ctx = getCurrentInfoModalFeedbackContext();
  openFeedbackShell(ev.currentTarget, ctx);
 });
 getElementById("infoBack")?.addEventListener("click", () => { popInfoModal(); });
 getElementById("infoOriginBack")?.addEventListener("click", () => { returnToInfoOrigin(); });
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
   ["Short Rest", "Recharges on a Short Rest (1 hr) or Long Rest (8 hr) — includes Tech Points, Focus Points, and Superiority Dice"],
   ["Long Rest", "Recharges on a Long Rest (8 hr) — includes Force Points and daily features"],
   ["Other", "Non-rest pools labeled per row (Timed or Trigger, such as effect-generated charges)"],
   ["Force & Tech casting", "Power cost = power level + 1 points (At-will = 0; Level 1 = 2 points; Level 2 = 3 points)"],
   ["Hit Dice", "Spent inside the Short Rest dialog to heal (1 Hit Die + Constitution modifier per die)"]
  ], "Features are grouped into Short Rest, Long Rest, and Other (empty sections stay hidden). Tap any pip or +/− control to track spending; use Short Rest or Long Rest below to preview and recover pools.");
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
  if (targetTab && binderTabs) binderTabs.select(targetTab, true);
 });
 getElementById("openStandardActions")?.addEventListener("click", ev => showStandardActionsDialog(ev.currentTarget));
 getElementById("openBonusActionInfo")?.addEventListener("click", ev => showBonusActionInfoDialog(ev.currentTarget));
 getElementById("openReactionInfo")?.addEventListener("click", ev => showReactionInfoDialog(ev.currentTarget));
 getElementById("hpMathTrigger")?.addEventListener("click", ev => {
  if (!app.character) return;
  const {profile, session} = app.character;
  const hpBd = hitPointBreakdown(profile, session);
  const maxHp = hpBd.maxHp;
  const isSb = hpBd.isStatblock;
  const sbHpFormula = isSb ? String(profile.statblock?.hp?.formula || profile.hpFormula || "").trim() : "";
  const hpEffPop = resolveHpEffects(profile, session);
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
    label: (hasAdjustedStat(profile, session, "hpMax")) ? "Override *" : "Override",
    onClick: () => openStatModifierModal({
     title: "Maximum Hit Points",
     statKey: "hpMax",
     unit: " HP",
     step: 1,
     trigger: trigBtn,
     getFormula: () => hitPointBreakdown(app.character.profile, app.character.session).formulaSpec,
     getFacts: () => {
      const pNow = app.character.profile;
      const sNow = app.character.session;
      const sbNow = Boolean(pNow.isStatblock && pNow.statblock);
      const sbFormNow = sbNow ? String(pNow.statblock.hp?.formula || pNow.hpFormula || "").trim() : "";
      return [
       ["Current HP", sNow.hp + " / " + hitPointMaximum(pNow, sNow)],
       ...(sbFormNow ? [["Hit Dice", sbFormNow]] : [])
      ];
     },
     noteText: "Adjust maximum HP for house rules or import discrepancies."
    })
   }
  ], hpBd.formulaSpec);
 });
 getElementById("openDeathSaveInfo")?.addEventListener("click", ev => {
  const hpEffD = app.character ? resolveHpEffects(app.character.profile, app.character.session) : null;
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
 getElementById("exportQrBtn")?.addEventListener("click", ev => {
  const trigger = ev.currentTarget || getElementById("sheetMenuBtn");
  ensureQrTransferLoaded()
   .then(() => {
    if (typeof openQrExportDialog === "function") openQrExportDialog(trigger);
   })
   .catch(() => {
    notice = "Unable to load QR export module offline.";
    render();
   });
 });
 getElementById("importQrBtn")?.addEventListener("click", ev => {
  const trigger = ev.currentTarget || getElementById("sheetMenuBtn");
  ensureQrTransferLoaded()
   .then(() => {
    if (typeof openQrImportDialog === "function") openQrImportDialog(trigger);
   })
   .catch(() => {
    notice = "Unable to load QR import module offline.";
    render();
   });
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
   delete session._lastConcentrationPromptSpec;
   applyDamage(session, profile, amount, resisted, corrodedWeapon);
  }],
  ["heal", "Healed HP", (session, profile, amount) => recoverHP(session, amount, hitPointMaximum(profile, session))],
  ["addTemp", "Gained temporary HP", (session, profile, amount) => {
   setSessionTempHp(session, amount, { profile });
  }],
  ["clearTemp", "Cleared temporary HP", (session, profile) => {
   setSessionTempHp(session, 0, { force: true, profile });
  }]
 ]) {
  getElementById(id).addEventListener("click", event => {
   const amount = Math.max(0, Math.floor(Number(getElementById("amount").value) || 0));
   let zeroTrig = null;
   let zeroPrompt = null;
   let zeroTransitionSpec = null;
   let instantDeath = null;
   let concPromptSpec = null;
   let tempEndNote = "";
   update(label, (session, profile) => {
    delete session._lastTempHpEndedNotice;
    delete session._lastZeroHpTransitionSpec;
    operation(session, profile, amount);
    if (session._lastTempHpEndedNotice) {
     tempEndNote = session._lastTempHpEndedNotice;
     delete session._lastTempHpEndedNotice;
    }
    if (session._lastZeroHpTrigger) {
     zeroTrig = session._lastZeroHpTrigger;
     delete session._lastZeroHpTrigger;
    }
    if (id === "damage" && session._lastInstantDeath) instantDeath = session._lastInstantDeath;
    if (id === "damage" && session._lastConcentrationPromptSpec) {
     concPromptSpec = session._lastConcentrationPromptSpec;
     delete session._lastConcentrationPromptSpec;
     delete session._lastConcentrationPrompt;
    }
    if (id === "damage" && session._lastZeroHpTransitionSpec) {
     zeroTransitionSpec = session._lastZeroHpTransitionSpec;
     delete session._lastZeroHpTransitionSpec;
    }
    const zhp = session._lastZeroHpPrompt;
    if (zhp && (Array.isArray(zhp) ? zhp.length : zhp.stoppers?.length)) {
     zeroPrompt = Array.isArray(zhp) ? { stoppers: zhp, spec: zeroTransitionSpec } : { ...zhp, spec: zeroTransitionSpec };
     delete session._lastZeroHpPrompt;
    }
   });
   if (zeroTrig) {
    notice = zeroTrig.name + " triggered — dropped to 1 HP instead" + (tempEndNote ? (" · " + tempEndNote) : "");
    render();
   } else if (instantDeath && !zeroPrompt) {
    notice = "Instant death — massive damage" + (instantDeath.atZeroHp ? " at 0 HP" : "") + " (" + instantDeath.excessDamage + " >= " + instantDeath.maxHp + " max HP)" + (tempEndNote ? (" · " + tempEndNote) : "");
    render();
   } else if (tempEndNote) {
    notice = tempEndNote;
    render();
   }
   if (!zeroTrig && zeroPrompt) {
    openZeroHpStopperDialog(zeroPrompt, event.currentTarget);
   } else if (concPromptSpec && !instantDeath) {
    openSaveRollModal("Constitution", { trigger: event.currentTarget, isConcentration: true, damageTaken: concPromptSpec.damage, concentrationDc: concPromptSpec.dc, secondaryCheckSpec: concPromptSpec });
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
 ], (selected, meta) => {
  const sel = getElementById("binderMobileSelect");
  if (sel && selected && sel.value !== selected.id) sel.value = selected.id;
  if (meta?.fromUser && selected) {
   const tabKey = typeof BINDER_TAB_ID_TO_KEY !== "undefined" ? BINDER_TAB_ID_TO_KEY[selected.id] : "";
   if (tabKey) _persistBinderState({ binderTab: tabKey });
  }
 });
 const _rerenderSkillsSafe = () => {
  if (!app.character) return;
  if (typeof renderSkills === "function") {
   withEffectCache(() => renderSkills(app.character.profile, app.character.session));
  } else {
   ensureSkillsLoaded().then(didLoad => {
    if (didLoad && app.character) withEffectCache(() => renderSkills(app.character.profile, app.character.session));
   });
  }
 };
 const onSkillSearch = _debounceFn(_rerenderSkillsSafe, 100);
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
    _rerenderSkillsSafe();
   });
  });
 }
 skillSortEl?.addEventListener("change", _rerenderSkillsSafe);
 const openEffectsBtn = getElementById("openEffects");
 if (openEffectsBtn && !openEffectsBtn.dataset.effectsShellWired) {
  openEffectsBtn.dataset.effectsShellWired = "1";
  openEffectsBtn.addEventListener("click", ev => { openEffectsShell(ev.currentTarget); });
 }
 if (typeof wireEffects === "function" && !_activeEffectsWired) { _activeEffectsWired = true; wireEffects(); }
 wireCasting();
 if (typeof wireCombatOptions === "function") wireCombatOptions();
 if (typeof wireCollections === "function" && !_collectionsWired) { _collectionsWired = true; wireCollections(); }
 const shortRestBtn = getElementById("shortRest");
 const longRestBtn = getElementById("longRest");
 if (shortRestBtn && !shortRestBtn.dataset.restShellWired) {
  shortRestBtn.dataset.restShellWired = "1";
  shortRestBtn.addEventListener("click", ev => { openRestShell("short", ev.currentTarget); });
 }
 if (longRestBtn && !longRestBtn.dataset.restShellWired) {
  longRestBtn.dataset.restShellWired = "1";
  longRestBtn.addEventListener("click", ev => { openRestShell("long", ev.currentTarget); });
 }
 if (typeof wireRests === "function" && !_restsWired) { _restsWired = true; wireRests(); }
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
 const fn = buildFullLibraryExportFilename();
 _downloadJsonFile(exportFullLibraryJSON(), fn, "Exported full library backup (" + fn + ").");
}
