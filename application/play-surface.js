// Shared Context-Parameterized Player Play View Component (Pass 7.17f)
// Mounts the canonical Player Play View (Dashboard, Defense pills, Health, Saving Throws,
// Action Economy [Action / Bonus / Reaction / No Action], Active Effects, Resources, and
// optional Skills/Abilities tabs) for any (profile, session, hostAdapter) into a target
// container without touching global app.character and without rendering #binderDetails.

const PLAY_SURFACE_SLOT_KEYS = Object.freeze([
  "dashboard",
  "formTitle",
  "formRole",
  "formData",
  "defense",
  "hp",
  "maximumHP",
  "hpMathTrigger",
  "temp",
  "tempSource",
  "hpbar",
  "tempbar",
  "amount",
  "damage",
  "damageResisted",
  "damageCorroded",
  "heal",
  "addTemp",
  "clearTemp",
  "fanaticTempBtn",
  "death",
  "deathPips",
  "openDeathSaveInfo",
  "openSavesInfo",
  "saves",
  "saveSituationalStrip",
  "activeStatus",
  "effectsCount",
  "openEffects",
  "effects",
  "conditionList",
  "effectsEmpty",
  "action-economy",
  "actionsTab",
  "skillsTab",
  "abilitiesTab",
  "actionsPane",
  "skillsPane",
  "abilitiesPane",
  "playerInitBar",
  "playerTurnPromptBanner",
  "actionRestriction",
  "openStandardActions",
  "openBonusActionInfo",
  "openReactionInfo",
  "actions",
  "bonus",
  "reaction",
  "freeTriggersWrap",
  "freeTriggers",
  "skillSearch",
  "skillSort",
  "skillSituationalStrip",
  "skillList",
  "skillUtilityNotesWrap",
  "skillUtilityNotes",
  "abilityModeModBtn",
  "abilityModeScoreBtn",
  "abilityScores",
  "resources",
  "openResourcesInfo",
  "resourceTabs",
  "resourceRows",
  "shortRest",
  "longRest"
]);

const _playSurfaceContextStack = [];
let _playSurfaceIdSeq = 0;
const _playSurfaceCacheMetrics = { buildCount: 0, reuseCount: 0 };

function getPlaySurfaceCacheMetrics() {
  return Object.assign({}, _playSurfaceCacheMetrics);
}

function resetPlaySurfaceCacheMetrics() {
  _playSurfaceCacheMetrics.buildCount = 0;
  _playSurfaceCacheMetrics.reuseCount = 0;
}

function getActivePlaySurface() {
  return _playSurfaceContextStack.length
    ? _playSurfaceContextStack[_playSurfaceContextStack.length - 1]
    : null;
}

function capturePlaySurfaceContext(fallbackSurfaceCtx = null) {
  return getActivePlaySurface() || fallbackSurfaceCtx || null;
}

function bindDialogPlaySurfaceContext(dialog, surfaceCtx = null) {
  if (!dialog || typeof dialog !== "object") return null;
  const ctx = surfaceCtx || capturePlaySurfaceContext();
  dialog.__sw5ePlaySurfaceCtx = ctx || null;
  if (!dialog.__sw5ePlaySurfaceBound && typeof dialog.addEventListener === "function") {
    dialog.__sw5ePlaySurfaceBound = true;
    const pushBound = () => {
      const active = dialog.__sw5ePlaySurfaceCtx || null;
      if (!active) return null;
      _playSurfaceContextStack.push(active);
      let popped = false;
      const pop = () => {
        if (popped) return;
        popped = true;
        const idx = _playSurfaceContextStack.lastIndexOf(active);
        if (idx >= 0) _playSurfaceContextStack.splice(idx, 1);
      };
      queueMicrotask(pop);
      return pop;
    };
    for (const evtName of ["click", "submit", "change"]) {
      let pendingPop = null;
      dialog.addEventListener(evtName, () => {
        if (pendingPop) { pendingPop(); pendingPop = null; }
        pendingPop = pushBound();
      }, true);
      dialog.addEventListener(evtName, () => {
        if (pendingPop) { pendingPop(); pendingPop = null; }
      }, false);
    }
    dialog.addEventListener("close", () => {
      const closingCtx = dialog.__sw5ePlaySurfaceCtx || null;
      queueMicrotask(() => {
        if (!dialog.open && dialog.__sw5ePlaySurfaceCtx === closingCtx) {
          dialog.__sw5ePlaySurfaceCtx = null;
        }
      });
    });
  }
  return ctx;
}

function resolvePlaySurfaceNode(id) {
  if (!id || !_playSurfaceContextStack.length) return null;
  const active = _playSurfaceContextStack[_playSurfaceContextStack.length - 1];
  if (!active || !active.slots) return null;
  return active.slots[id] || null;
}

function resolvePlaySurfaceActor(fallbackProfile = null, fallbackSession = null) {
  const active = getActivePlaySurface();
  if (active && active.profile && active.session) {
    return { profile: active.profile, session: active.session, surface: active };
  }
  if (typeof app !== "undefined" && app && app.character && app.character.profile && app.character.session) {
    return { profile: app.character.profile, session: app.character.session, surface: null };
  }
  if (fallbackProfile && fallbackSession) {
    return { profile: fallbackProfile, session: fallbackSession, surface: null };
  }
  return null;
}

function withPlaySurfaceContext(surfaceCtx, fn) {
  if (!surfaceCtx) return fn();
  _playSurfaceContextStack.push(surfaceCtx);
  try {
    return fn();
  } finally {
    const idx = _playSurfaceContextStack.lastIndexOf(surfaceCtx);
    if (idx >= 0) _playSurfaceContextStack.splice(idx, 1);
  }
}

function withoutPlaySurfaceContext(fn) {
  if (!_playSurfaceContextStack.length) return fn();
  const saved = _playSurfaceContextStack.splice(0, _playSurfaceContextStack.length);
  try {
    return fn();
  } finally {
    _playSurfaceContextStack.push(...saved);
  }
}

function createPlaySurfaceHostAdapter(options = {}) {
  const opts = options && typeof options === "object" ? options : {};
  const allowMutation = opts.allowMutation !== false;
  return {
    surfaceId: String(opts.surfaceId || ("play-surface-" + (++_playSurfaceIdSeq))),
    allowMutation,
    allowStatOverride: Boolean(opts.allowStatOverride),
    showTabs: opts.showTabs !== false,
    showSkillsTab: opts.showSkillsTab !== false,
    showAbilitiesTab: opts.showAbilitiesTab !== false,
    showHealthControls: opts.showHealthControls !== false,
    showActiveEffects: opts.showActiveEffects !== false,
    showAddEffectButton: typeof opts.showAddEffectButton === "boolean"
      ? opts.showAddEffectButton
      : typeof opts.onOpenEffects === "function",
    showResources: opts.showResources !== false,
    showRests: typeof opts.showRests === "boolean"
      ? opts.showRests
      : typeof opts.onRest === "function",
    showPortrait: opts.showPortrait !== false,
    showIdentityHeader: opts.showIdentityHeader !== false,
    showInitiativeBar: typeof opts.showInitiativeBar === "boolean"
      ? opts.showInitiativeBar
      : (allowMutation && !opts.gmExecuteContext && String(opts.surfaceId || "") !== "empty-showcase"),
    compact: Boolean(opts.compact),
    className: String(opts.className || "").trim(),
    mutate: typeof opts.mutate === "function" ? opts.mutate : null,
    undo: typeof opts.undo === "function" ? opts.undo : null,
    onDamage: typeof opts.onDamage === "function" ? opts.onDamage : null,
    onHeal: typeof opts.onHeal === "function" ? opts.onHeal : null,
    onAddTemp: typeof opts.onAddTemp === "function" ? opts.onAddTemp : null,
    onClearTemp: typeof opts.onClearTemp === "function" ? opts.onClearTemp : null,
    onResourceChange: typeof opts.onResourceChange === "function" ? opts.onResourceChange : null,
    onRest: typeof opts.onRest === "function" ? opts.onRest : null,
    onCastPower: typeof opts.onCastPower === "function" ? opts.onCastPower : null,
    onOpenEffects: typeof opts.onOpenEffects === "function" ? opts.onOpenEffects : null,
    onPortraitClick: typeof opts.onPortraitClick === "function" ? opts.onPortraitClick : null,
    onIdentityClick: typeof opts.onIdentityClick === "function" ? opts.onIdentityClick : null,
    onInspectRule: typeof opts.onInspectRule === "function" ? opts.onInspectRule : null,
    onAfterRender: typeof opts.onAfterRender === "function" ? opts.onAfterRender : null,
    gmExecuteContext: opts.gmExecuteContext || null
  };
}

function _applyDefaultSurfaceMutation(surfaceCtx, label, changeFn) {
  if (!surfaceCtx || !surfaceCtx.profile || !surfaceCtx.session) return;
  if (!surfaceCtx.hostAdapter.allowMutation) return;
  const profile = surfaceCtx.profile;
  const session = surfaceCtx.session;
  if (typeof changeFn === "function") {
    changeFn(session, profile);
  }
  if (typeof pruneStaleEffects === "function") pruneStaleEffects(profile, session);
  if (typeof hitPointMaximum === "function") {
    session.hp = Math.min(session.hp, hitPointMaximum(profile, session));
  }
  if (typeof conditionState === "function" && conditionState(session, profile).dead) {
    if (typeof endRage === "function") endRage(session, { profile, reason: "end" });
    if (typeof endConcentration === "function") endConcentration(session, "", { reason: "concentrationBreak", profile });
  }
  if (surfaceCtx.handle && typeof surfaceCtx.handle.rerender === "function") {
    surfaceCtx.handle.rerender();
  }
}

function _createPlaySurfaceEl(tag, className, slotKey, slots) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (slotKey) {
    el.dataset.surfaceSlot = slotKey;
    if (slots) slots[slotKey] = el;
  }
  return el;
}

function _buildPlaySurfaceStructure(container, adapter) {
  const sid = adapter.surfaceId;
  const slots = {};
  const root = document.createElement("div");
  root.className = ["playSurface", adapter.compact ? "is-compact" : "", adapter.className].filter(Boolean).join(" ");
  root.dataset.playSurfaceRoot = sid;

  // --- Dashboard Section ---
  const dashboard = _createPlaySurfaceEl("section", "panel sectionAnchor playSurfaceDashboard", "dashboard", slots);
  const dashGrid = _createPlaySurfaceEl("div", "dashboardGrid", "", null);
  dashboard.append(dashGrid);

  const dashMain = _createPlaySurfaceEl("div", "dashboardMain", "", null);
  dashGrid.append(dashMain);

  const formHead = _createPlaySurfaceEl("div", "dashboardFormHead", "", null);
  const formHeadText = document.createElement("div");
  const formH2 = document.createElement("h2");
  const formTitle = _createPlaySurfaceEl("button", "headingTrigger", "formTitle", slots);
  formTitle.type = "button";
  formTitle.setAttribute("aria-haspopup", "dialog");
  formTitle.setAttribute("aria-label", "Character details");
  formH2.append(formTitle);
  const formRole = _createPlaySurfaceEl("div", "muted", "formRole", slots);
  formHeadText.append(formH2, formRole);
  formHead.append(formHeadText);
  if (!adapter.showIdentityHeader) formHead.hidden = true;
  dashMain.append(formHead);

  const formData = _createPlaySurfaceEl("div", "playSurfaceFormData", "formData", slots);
  const defense = _createPlaySurfaceEl("div", "defenses playSurfaceDefenses", "defense", slots);
  dashMain.append(formData, defense);

  // Health block
  const dashHealth = _createPlaySurfaceEl("div", "dashboardHealth", "", null);
  const hpLine = _createPlaySurfaceEl("div", "healthLine", "", null);
  const hpInline = _createPlaySurfaceEl("div", "statRowInline", "", null);
  const hpMathBtn = _createPlaySurfaceEl("button", "detailName hpReadoutBtn", "hpMathTrigger", slots);
  hpMathBtn.type = "button";
  hpMathBtn.setAttribute("aria-label", "View HP breakdown");
  const hpSpan = _createPlaySurfaceEl("span", "big", "hp", slots);
  const maxHpSpan = _createPlaySurfaceEl("span", "", "maximumHP", slots);
  maxHpSpan.dataset.characterLimit = "maximumHitPoints";
  hpMathBtn.append(hpSpan, document.createTextNode(" / "), maxHpSpan, document.createTextNode(" HP"));
  hpInline.append(hpMathBtn);
  const hpBars = _createPlaySurfaceEl("div", "bars", "", null);
  const hpBarTrack = _createPlaySurfaceEl("div", "bar", "", null);
  const hpBarFill = _createPlaySurfaceEl("i", "", "hpbar", slots);
  hpBarTrack.append(hpBarFill);
  hpBars.append(hpBarTrack);
  hpLine.append(hpInline, hpBars);
  dashHealth.append(hpLine);

  const tempLine = _createPlaySurfaceEl("div", "healthLine tempLine", "", null);
  const tempInfo = document.createElement("div");
  tempInfo.append(document.createTextNode("Temporary HP "));
  const tempVal = _createPlaySurfaceEl("b", "", "temp", slots);
  const tempSrc = _createPlaySurfaceEl("small", "muted playSurfaceTempSource", "tempSource", slots);
  tempInfo.append(tempVal, document.createTextNode(" "), tempSrc);
  const tempBars = _createPlaySurfaceEl("div", "bars", "", null);
  const tempBarTrack = _createPlaySurfaceEl("div", "bar temp", "", null);
  const tempBarFill = _createPlaySurfaceEl("i", "", "tempbar", slots);
  tempBarTrack.append(tempBarFill);
  tempBars.append(tempBarTrack);
  tempLine.append(tempInfo, tempBars);
  dashHealth.append(tempLine);

  const healthControls = _createPlaySurfaceEl("div", "row wrap healthControls", "", null);
  const amountLabel = _createPlaySurfaceEl("label", "hpAmount", "", null);
  amountLabel.append(document.createTextNode("HP amount"));
  const amountInput = _createPlaySurfaceEl("input", "", "amount", slots);
  amountInput.type = "number";
  amountInput.min = "0";
  amountInput.value = "1";
  amountLabel.append(amountInput);
  const dmgBtn = _createPlaySurfaceEl("button", "hpDamage", "damage", slots);
  dmgBtn.type = "button";
  dmgBtn.textContent = "Damage";
  const resBtn = _createPlaySurfaceEl("button", "pillToggle", "damageResisted", slots);
  resBtn.type = "button";
  resBtn.setAttribute("aria-pressed", "false");
  resBtn.hidden = true;
  resBtn.textContent = "Resisted (½)";
  const corrBtn = _createPlaySurfaceEl("button", "pillToggle", "damageCorroded", slots);
  corrBtn.type = "button";
  corrBtn.setAttribute("aria-pressed", "false");
  corrBtn.hidden = true;
  corrBtn.textContent = "Weapon (+Corroded)";
  const healBtn = _createPlaySurfaceEl("button", "hpHeal", "heal", slots);
  healBtn.type = "button";
  healBtn.textContent = "Heal";
  const addTempBtn = _createPlaySurfaceEl("button", "", "addTemp", slots);
  addTempBtn.type = "button";
  addTempBtn.textContent = "+ Temp HP";
  const clearTempBtn = _createPlaySurfaceEl("button", "", "clearTemp", slots);
  clearTempBtn.type = "button";
  clearTempBtn.hidden = true;
  clearTempBtn.textContent = "Clear temp";
  const fanaticBtn = _createPlaySurfaceEl("button", "", "fanaticTempBtn", slots);
  fanaticBtn.type = "button";
  fanaticBtn.hidden = true;
  fanaticBtn.setAttribute("aria-haspopup", "dialog");
  fanaticBtn.textContent = "Fanatic temporary HP";
  healthControls.append(amountLabel, dmgBtn, resBtn, corrBtn, healBtn, addTempBtn, clearTempBtn, fanaticBtn);
  if (!adapter.showHealthControls) healthControls.hidden = true;
  dashHealth.append(healthControls);

  const deathWrap = _createPlaySurfaceEl("div", "hidden playSurfaceDeath", "death", slots);
  const deathHead = _createPlaySurfaceEl("div", "actionColHead", "", null);
  const deathBold = _createPlaySurfaceEl("b", "danger", "", null);
  const deathBtn = _createPlaySurfaceEl("button", "headingTrigger is-danger", "openDeathSaveInfo", slots);
  deathBtn.type = "button";
  deathBtn.setAttribute("aria-label", "Death saving throw rules");
  deathBtn.textContent = "Death Saves";
  deathBold.append(deathBtn);
  deathHead.append(deathBold);
  const deathPips = _createPlaySurfaceEl("div", "", "deathPips", slots);
  deathWrap.append(deathHead, deathPips);
  dashHealth.append(deathWrap);
  dashMain.append(dashHealth);

  // Saving Throws column
  const dashSaves = _createPlaySurfaceEl("div", "dashboardSaves", "", null);
  const savesHead = _createPlaySurfaceEl("div", "actionColHead", "", null);
  const savesH2 = document.createElement("h2");
  const savesInfoBtn = _createPlaySurfaceEl("button", "headingTrigger", "openSavesInfo", slots);
  savesInfoBtn.type = "button";
  savesInfoBtn.setAttribute("aria-label", "Saving throw rules and proficiency tags");
  savesInfoBtn.textContent = "Saving throws";
  savesH2.append(savesInfoBtn);
  savesHead.append(savesH2);
  const savesGrid = _createPlaySurfaceEl("div", "saveGrid", "saves", slots);
  const saveStrip = _createPlaySurfaceEl("div", "situationalStrip", "saveSituationalStrip", slots);
  saveStrip.hidden = true;
  dashSaves.append(savesHead, savesGrid, saveStrip);
  dashGrid.append(dashSaves);

  // Active Effects section
  const activeStatus = _createPlaySurfaceEl("section", "playSurfaceActiveStatus", "activeStatus", slots);
  activeStatus.setAttribute("aria-label", "Active effects");
  const effToolbar = _createPlaySurfaceEl("div", "effectsToolbar", "", null);
  const effTitleRow = _createPlaySurfaceEl("div", "row", "", null);
  const effH3 = document.createElement("h3");
  effH3.textContent = "Active effects";
  const effCount = _createPlaySurfaceEl("span", "muted playSurfaceEffectsCount", "effectsCount", slots);
  effTitleRow.append(effH3, effCount);
  const openEffBtn = _createPlaySurfaceEl("button", "playSurfaceOpenEffects", "openEffects", slots);
  openEffBtn.type = "button";
  openEffBtn.setAttribute("aria-haspopup", "dialog");
  openEffBtn.textContent = "+ Effect";
  if (!adapter.showAddEffectButton) openEffBtn.hidden = true;
  effToolbar.append(effTitleRow, openEffBtn);
  const effEntries = _createPlaySurfaceEl("div", "effectEntries", "", null);
  const effectsList = _createPlaySurfaceEl("div", "playSurfaceEffectsList", "effects", slots);
  const condList = _createPlaySurfaceEl("div", "playSurfaceConditionList", "conditionList", slots);
  const effEmpty = _createPlaySurfaceEl("span", "muted playSurfaceEffectsEmpty", "effectsEmpty", slots);
  effEmpty.hidden = true;
  effEmpty.textContent = "None active";
  effEntries.append(effectsList, condList, effEmpty);
  activeStatus.append(effToolbar, effEntries);
  if (!adapter.showActiveEffects) activeStatus.hidden = true;
  dashGrid.append(activeStatus);

  root.append(dashboard);

  // --- Combat Layout (Action Economy + Resources) ---
  const combatLayout = _createPlaySurfaceEl("div", adapter.showResources ? "combatLayout" : "combatLayout playSurfaceNoResources", "", null);

  const actionEco = _createPlaySurfaceEl("section", "panel sectionAnchor playSurfaceActionEconomy", "action-economy", slots);
  const actionsTabId = sid + "-actionsTab";
  const skillsTabId = sid + "-skillsTab";
  const abilitiesTabId = sid + "-abilitiesTab";
  const actionsPaneId = sid + "-actionsPane";
  const skillsPaneId = sid + "-skillsPane";
  const abilitiesPaneId = sid + "-abilitiesPane";

  const tablist = _createPlaySurfaceEl("div", "combatTabs", "", null);
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Combat view");

  const actionsTab = _createPlaySurfaceEl("button", "", "actionsTab", slots);
  actionsTab.type = "button";
  actionsTab.id = actionsTabId;
  actionsTab.setAttribute("role", "tab");
  actionsTab.setAttribute("aria-controls", actionsPaneId);
  actionsTab.setAttribute("aria-selected", "true");
  const swordsSpan = _createPlaySurfaceEl("span", "swordsIcon", "", null);
  swordsSpan.setAttribute("aria-hidden", "true");
  swordsSpan.textContent = "\u2694\uFE0E";
  actionsTab.append(swordsSpan, document.createTextNode(" Actions"));

  const skillsTab = _createPlaySurfaceEl("button", "", "skillsTab", slots);
  skillsTab.type = "button";
  skillsTab.id = skillsTabId;
  skillsTab.setAttribute("role", "tab");
  skillsTab.setAttribute("aria-controls", skillsPaneId);
  skillsTab.setAttribute("aria-selected", "false");
  skillsTab.tabIndex = -1;
  skillsTab.textContent = "Skills";
  if (!adapter.showSkillsTab) skillsTab.hidden = true;

  const abilitiesTab = _createPlaySurfaceEl("button", "", "abilitiesTab", slots);
  abilitiesTab.type = "button";
  abilitiesTab.id = abilitiesTabId;
  abilitiesTab.setAttribute("role", "tab");
  abilitiesTab.setAttribute("aria-controls", abilitiesPaneId);
  abilitiesTab.setAttribute("aria-selected", "false");
  abilitiesTab.tabIndex = -1;
  abilitiesTab.textContent = "Abilities";
  if (!adapter.showAbilitiesTab) abilitiesTab.hidden = true;

  tablist.append(actionsTab, skillsTab, abilitiesTab);
  if (!adapter.showTabs) tablist.hidden = true;
  actionEco.append(tablist);

  // Actions pane
  const actionsPane = _createPlaySurfaceEl("div", "", "actionsPane", slots);
  actionsPane.id = actionsPaneId;
  actionsPane.setAttribute("role", "tabpanel");
  actionsPane.setAttribute("aria-labelledby", actionsTabId);
  if (adapter.showInitiativeBar) {
    const playerInitBar = _createPlaySurfaceEl("section", "gmTurnControlBar", "playerInitBar", slots);
    playerInitBar.setAttribute("aria-label", "Combat initiative turn controls");
    playerInitBar.hidden = true;
    const playerTurnPromptBanner = _createPlaySurfaceEl("section", "gmTurnControlBar", "playerTurnPromptBanner", slots);
    playerTurnPromptBanner.setAttribute("aria-label", "Turn triggers and prompts");
    playerTurnPromptBanner.hidden = true;
    actionsPane.append(playerInitBar, playerTurnPromptBanner);
  }
  const actionRestriction = _createPlaySurfaceEl("small", "conditionHint playSurfaceActionRestriction", "actionRestriction", slots);
  actionsPane.append(actionRestriction);

  const g3 = _createPlaySurfaceEl("div", "g3", "", null);
  const colDefs = [
    ["openStandardActions", "Standard combat actions reference", "Action", "actions"],
    ["openBonusActionInfo", "How bonus actions work", "Bonus action", "bonus"],
    ["openReactionInfo", "How reactions work", "Reaction", "reaction"]
  ];
  for (const [btnSlot, ariaLabel, text, listSlot] of colDefs) {
    const col = _createPlaySurfaceEl("div", "actionColumn", "", null);
    const colHead = _createPlaySurfaceEl("div", "actionColHead", "", null);
    const bold = document.createElement("b");
    const trig = _createPlaySurfaceEl("button", "headingTrigger", btnSlot, slots);
    trig.type = "button";
    trig.setAttribute("aria-haspopup", "dialog");
    trig.setAttribute("aria-label", ariaLabel);
    trig.textContent = text;
    bold.append(trig);
    colHead.append(bold);
    const listDiv = _createPlaySurfaceEl("div", "", listSlot, slots);
    col.append(colHead, listDiv);
    g3.append(col);
  }
  actionsPane.append(g3);

  const freeWrap = _createPlaySurfaceEl("div", "freeTriggers", "freeTriggersWrap", slots);
  freeWrap.hidden = true;
  const freeBold = document.createElement("b");
  freeBold.textContent = "Free Action";
  const freeGrid = _createPlaySurfaceEl("div", "freeTriggersGrid", "freeTriggers", slots);
  freeWrap.append(freeBold, freeGrid);
  actionsPane.append(freeWrap);
  actionEco.append(actionsPane);

  // Skills pane
  const skillsPane = _createPlaySurfaceEl("div", "skillPanel", "skillsPane", slots);
  skillsPane.id = skillsPaneId;
  skillsPane.setAttribute("role", "tabpanel");
  skillsPane.setAttribute("aria-labelledby", skillsTabId);
  skillsPane.hidden = true;
  const skillFilters = _createPlaySurfaceEl("div", "row wrap skillFilters", "", null);
  const skillSearchLbl = _createPlaySurfaceEl("label", "skillSearchField", "", null);
  const searchIcon = _createPlaySurfaceEl("span", "searchIcon", "", null);
  searchIcon.setAttribute("aria-hidden", "true");
  const searchSr = _createPlaySurfaceEl("span", "srOnly", "", null);
  searchSr.textContent = "Search skills";
  const skillSearch = _createPlaySurfaceEl("input", "", "skillSearch", slots);
  skillSearch.type = "search";
  skillSearch.placeholder = "Search skills";
  skillSearch.autocomplete = "off";
  skillSearchLbl.append(searchIcon, searchSr, skillSearch);
  const skillSort = _createPlaySurfaceEl("div", "abilityModeToggle playSurfaceSkillSort", "skillSort", slots);
  skillSort.setAttribute("role", "group");
  skillSort.setAttribute("aria-label", "Sort skills");
  skillSort.dataset.sortValue = "name";
  const optName = document.createElement("button");
  optName.type = "button";
  optName.className = "abilityModeBtn is-active";
  optName.dataset.sortOption = "name";
  optName.setAttribute("aria-pressed", "true");
  optName.textContent = "A–Z";
  const optAb = document.createElement("button");
  optAb.type = "button";
  optAb.className = "abilityModeBtn";
  optAb.dataset.sortOption = "ability";
  optAb.setAttribute("aria-pressed", "false");
  optAb.textContent = "By ability";
  skillSort.append(optName, optAb);
  Object.defineProperty(skillSort, "value", {
    configurable: true,
    get() { return skillSort.dataset.sortValue || "name"; },
    set(v) {
      const next = v === "ability" ? "ability" : "name";
      skillSort.dataset.sortValue = next;
      optName.classList.toggle("is-active", next === "name");
      optName.setAttribute("aria-pressed", String(next === "name"));
      optAb.classList.toggle("is-active", next === "ability");
      optAb.setAttribute("aria-pressed", String(next === "ability"));
    }
  });
  const skillLegend = _createPlaySurfaceEl("span", "muted skillLegend", "", null);
  skillLegend.setAttribute("aria-label", "Proficiency key");
  skillLegend.innerHTML = "<b>P</b> Proficient · <b>E</b> Expertise · <b>½</b> Half";
  skillFilters.append(skillSearchLbl, skillSort, skillLegend);
  const skillStrip = _createPlaySurfaceEl("div", "situationalStrip playSurfaceSkillSituationalStrip", "skillSituationalStrip", slots);
  skillStrip.hidden = true;
  const skillList = _createPlaySurfaceEl("div", "playSurfaceSkillList", "skillList", slots);
  const skillNotesWrap = _createPlaySurfaceEl("div", "skillUtilityNotes", "skillUtilityNotesWrap", slots);
  skillNotesWrap.hidden = true;
  const skillNotesBold = document.createElement("b");
  skillNotesBold.textContent = "Skill & Exploration Notes";
  const skillNotes = _createPlaySurfaceEl("div", "", "skillUtilityNotes", slots);
  skillNotesWrap.append(skillNotesBold, skillNotes);
  skillsPane.append(skillFilters, skillStrip, skillList, skillNotesWrap);
  actionEco.append(skillsPane);

  // Abilities pane
  const abilitiesPane = _createPlaySurfaceEl("div", "abilitiesPanel", "abilitiesPane", slots);
  abilitiesPane.id = abilitiesPaneId;
  abilitiesPane.setAttribute("role", "tabpanel");
  abilitiesPane.setAttribute("aria-labelledby", abilitiesTabId);
  abilitiesPane.hidden = true;
  const abToolbar = _createPlaySurfaceEl("div", "abilityPaneToolbar", "", null);
  const abLabelId = sid + "-abilityModeLabel";
  const abLabel = _createPlaySurfaceEl("span", "abilityModeLabel", "", null);
  abLabel.id = abLabelId;
  abLabel.textContent = "Show large";
  const abGroup = _createPlaySurfaceEl("div", "abilityModeToggle", "", null);
  abGroup.setAttribute("role", "group");
  abGroup.setAttribute("aria-labelledby", abLabelId);
  const abModBtn = _createPlaySurfaceEl("button", "abilityModeBtn is-active", "abilityModeModBtn", slots);
  abModBtn.type = "button";
  abModBtn.dataset.abilityMode = "mod-first";
  abModBtn.setAttribute("aria-pressed", "true");
  abModBtn.textContent = "Modifier";
  const abScoreBtn = _createPlaySurfaceEl("button", "abilityModeBtn", "abilityModeScoreBtn", slots);
  abScoreBtn.type = "button";
  abScoreBtn.dataset.abilityMode = "score-first";
  abScoreBtn.setAttribute("aria-pressed", "false");
  abScoreBtn.textContent = "Score";
  abGroup.append(abModBtn, abScoreBtn);
  abToolbar.append(abLabel, abGroup);
  const abGrid = _createPlaySurfaceEl("div", "abilityTabGrid", "abilityScores", slots);
  abGrid.dataset.displayMode = "mod-first";
  abilitiesPane.append(abToolbar, abGrid);
  actionEco.append(abilitiesPane);

  combatLayout.append(actionEco);

  // Resources section
  const resources = _createPlaySurfaceEl("section", "panel sectionAnchor playSurfaceResources", "resources", slots);
  const resHead = _createPlaySurfaceEl("div", "actionColHead", "", null);
  const resH2 = document.createElement("h2");
  const resInfoBtn = _createPlaySurfaceEl("button", "headingTrigger", "openResourcesInfo", slots);
  resInfoBtn.type = "button";
  resInfoBtn.setAttribute("aria-label", "Resource recharge and rest rules");
  resInfoBtn.textContent = "Resources";
  resH2.append(resInfoBtn);
  resHead.append(resH2);
  const resTabs = _createPlaySurfaceEl("div", "combatTabs resourceTabs", "resourceTabs", slots);
  resTabs.setAttribute("role", "tablist");
  resTabs.setAttribute("aria-label", "Resource categories");
  resTabs.hidden = true;
  const resRows = _createPlaySurfaceEl("div", "playSurfaceResourceRows", "resourceRows", slots);
  const restRow = _createPlaySurfaceEl("div", "restRow", "", null);
  const shortRestBtn = _createPlaySurfaceEl("button", "", "shortRest", slots);
  shortRestBtn.type = "button";
  shortRestBtn.setAttribute("aria-haspopup", "dialog");
  shortRestBtn.textContent = "Short rest";
  const longRestBtn = _createPlaySurfaceEl("button", "", "longRest", slots);
  longRestBtn.type = "button";
  longRestBtn.setAttribute("aria-haspopup", "dialog");
  longRestBtn.textContent = "Long rest";
  restRow.append(shortRestBtn, longRestBtn);
  if (!adapter.showRests) restRow.hidden = true;
  resources.append(resHead, resTabs, resRows, restRow);
  if (!adapter.showResources) resources.hidden = true;
  combatLayout.append(resources);

  root.append(combatLayout);
  container.replaceChildren(root);
  return { root, slots };
}

function _wirePlaySurfaceEvents(surfaceCtx) {
  const { root, slots } = surfaceCtx;
  const runScoped = fn => withPlaySurfaceContext(surfaceCtx, fn);

  // Capturing listener activates surface context around any click on rendered child controls
  // (actions, active effects, defense pills, stat tiles, saves, skills) so update() and
  // resolvePlaySurfaceActor() route cleanly to this surface's (profile, session, hostAdapter).
  let _capturedClickActive = false;
  const popCapturedClick = () => {
    if (!_capturedClickActive) return;
    _capturedClickActive = false;
    const idx = _playSurfaceContextStack.lastIndexOf(surfaceCtx);
    if (idx >= 0) _playSurfaceContextStack.splice(idx, 1);
  };
  root.addEventListener("click", () => {
    if (_capturedClickActive) return;
    _capturedClickActive = true;
    _playSurfaceContextStack.push(surfaceCtx);
    queueMicrotask(popCapturedClick);
  }, true);
  root.addEventListener("click", popCapturedClick, false);

  // Delegated resource pip clicks (stopPropagation prevents viewer.js global handler from mutating app.character)
  root.addEventListener("click", event => {
    const pip = event.target && event.target.closest ? event.target.closest("button[data-resource]") : null;
    if (!pip || !root.contains(pip)) return;
    event.stopPropagation();
    const resId = pip.dataset.resource;
    const nextVal = Number(pip.dataset.value);
    if (!resId || !Number.isFinite(nextVal)) return;
    const adapter = surfaceCtx.hostAdapter;
    if (typeof adapter.onResourceChange === "function") {
      adapter.onResourceChange(resId, nextVal, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        trigger: pip,
        handle: surfaceCtx.handle
      });
      return;
    }
    if (!adapter.allowMutation) return;
    const label = (typeof resourceLabels !== "undefined" && resourceLabels[resId]) ? resourceLabels[resId] : resId;
    surfaceCtx.mutate("Updated " + label, (session, profile) => {
      if (typeof applyResourcePipChange === "function") {
        applyResourcePipChange(profile, session, resId, nextVal);
      }
    });
  });

  // Health toggle pills
  for (const key of ["damageResisted", "damageCorroded"]) {
    const toggle = slots[key];
    if (!toggle) continue;
    toggle.addEventListener("click", () => {
      const pressed = toggle.getAttribute("aria-pressed") === "true";
      toggle.setAttribute("aria-pressed", String(!pressed));
    });
  }

  // Health action buttons
  const getAmount = () => Math.max(0, Math.floor(Number(slots.amount?.value) || 0));
  slots.damage?.addEventListener("click", ev => {
    const amount = getAmount();
    const resisted = slots.damageResisted?.getAttribute("aria-pressed") === "true";
    const corrodedWeapon = slots.damageCorroded?.getAttribute("aria-pressed") === "true";
    if (typeof surfaceCtx.hostAdapter.onDamage === "function") {
      surfaceCtx.hostAdapter.onDamage(amount, {
        resisted,
        corrodedWeapon,
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        trigger: ev.currentTarget,
        handle: surfaceCtx.handle
      });
      return;
    }
    let tempEndNote = "";
    surfaceCtx.mutate("Applied damage", (session, profile) => {
      delete session._lastConcentrationPrompt;
      delete session._lastTempHpEndedNotice;
      if (typeof applyDamage === "function") applyDamage(session, profile, amount, resisted, corrodedWeapon);
      if (session._lastTempHpEndedNotice) {
        tempEndNote = session._lastTempHpEndedNotice;
        delete session._lastTempHpEndedNotice;
      }
    });
    if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
  });

  slots.heal?.addEventListener("click", ev => {
    const amount = getAmount();
    if (typeof surfaceCtx.hostAdapter.onHeal === "function") {
      surfaceCtx.hostAdapter.onHeal(amount, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        trigger: ev.currentTarget,
        handle: surfaceCtx.handle
      });
      return;
    }
    surfaceCtx.mutate("Healed HP", (session, profile) => {
      if (typeof recoverHP === "function" && typeof hitPointMaximum === "function") {
        recoverHP(session, amount, hitPointMaximum(profile, session));
      }
    });
  });

  slots.addTemp?.addEventListener("click", ev => {
    const amount = getAmount();
    if (typeof surfaceCtx.hostAdapter.onAddTemp === "function") {
      surfaceCtx.hostAdapter.onAddTemp(amount, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        trigger: ev.currentTarget,
        handle: surfaceCtx.handle
      });
      return;
    }
    let tempEndNote = "";
    surfaceCtx.mutate("Gained temporary HP", (session, profile) => {
      delete session._lastTempHpEndedNotice;
      if (typeof setSessionTempHp === "function") setSessionTempHp(session, amount, { profile });
      else if (amount > (Number(session.temp) || 0)) { session.temp = amount; session.tempSource = ""; session.tempHpSource = null; }
      if (session._lastTempHpEndedNotice) {
        tempEndNote = session._lastTempHpEndedNotice;
        delete session._lastTempHpEndedNotice;
      }
    });
    if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
  });

  slots.clearTemp?.addEventListener("click", ev => {
    if (typeof surfaceCtx.hostAdapter.onClearTemp === "function") {
      surfaceCtx.hostAdapter.onClearTemp({
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        trigger: ev.currentTarget,
        handle: surfaceCtx.handle
      });
      return;
    }
    let tempEndNote = "";
    surfaceCtx.mutate("Cleared temporary HP", (session, profile) => {
      delete session._lastTempHpEndedNotice;
      if (typeof setSessionTempHp === "function") setSessionTempHp(session, 0, { force: true, profile });
      else { session.temp = 0; session.tempSource = ""; session.tempHpSource = null; }
      if (session._lastTempHpEndedNotice) {
        tempEndNote = session._lastTempHpEndedNotice;
        delete session._lastTempHpEndedNotice;
      }
    });
    if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
    if (slots.clearTemp?.hidden && slots.addTemp && (!document.activeElement || document.activeElement === document.body || document.activeElement === slots.clearTemp)) {
      if (typeof focusVisibleElement === "function") focusVisibleElement(slots.addTemp, { preventScroll: true });
      else slots.addTemp.focus({ preventScroll: true });
    }
  });

  // HP formula breakdown popover
  slots.hpMathTrigger?.addEventListener("click", ev => {
    const p = surfaceCtx.profile;
    const s = surfaceCtx.session;
    if (!p || !s || typeof showMathPopover !== "function") return;
    const maxHp = typeof hitPointMaximum === "function" ? hitPointMaximum(p, s) : (Number(p.maxHP) || 1);
    const conMod = typeof effectiveModifier === "function" ? effectiveModifier(p, s, "Constitution") : 0;
    const lvl = p.level || 1;
    showMathPopover(ev.currentTarget, "Hit Points", [
      ["Current / Max HP", s.hp + " / " + maxHp],
      ["Temporary HP", s.temp ? (s.temp + (s.tempSource ? " (" + s.tempSource + ")" : "")) : "0"],
      ["Level & Constitution", "Level " + lvl + " · Constitution " + (typeof signed === "function" ? signed(conMod) : conMod)]
    ], "Temporary HP absorbs damage first and does not stack (keep the higher total).");
  });

  // Identity header click
  slots.formTitle?.addEventListener("click", ev => {
    if (typeof surfaceCtx.hostAdapter.onIdentityClick === "function") {
      surfaceCtx.hostAdapter.onIdentityClick(ev.currentTarget, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        handle: surfaceCtx.handle
      });
      return;
    }
    const p = surfaceCtx.profile;
    const s = surfaceCtx.session;
    if (!p || typeof showInfo !== "function") return;
    const clsSummary = typeof formatClassSummary === "function" ? formatClassSummary(p, s) : (p.className || "");
    const facts = [
      ["Name", p.name || "Unnamed"],
      ["Class", clsSummary || (p.isStatblock ? "Statblock" : "—")],
      ["Species", p.species || (p.statblock?.creatureType || "—")],
      ["Background", p.background || "—"]
    ].filter(f => f[1] && f[1] !== "—");
    showInfo(p.name || "Character details", facts, p.statblock?.description || "", { trigger: ev.currentTarget });
  });

  // Clickable headings (Action Economy, Saves, Resources, Death Saves)
  slots.openStandardActions?.addEventListener("click", ev => {
    if (typeof showStandardActionsDialog === "function") {
      const gmExec = typeof surfaceCtx.hostAdapter.gmExecuteContext === "function"
        ? surfaceCtx.hostAdapter.gmExecuteContext()
        : (surfaceCtx.hostAdapter.gmExecuteContext || null);
      showStandardActionsDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session, gmExec);
    }
  });
  slots.openBonusActionInfo?.addEventListener("click", ev => {
    if (typeof showBonusActionInfoDialog === "function") {
      const gmExec = typeof surfaceCtx.hostAdapter.gmExecuteContext === "function"
        ? surfaceCtx.hostAdapter.gmExecuteContext()
        : (surfaceCtx.hostAdapter.gmExecuteContext || null);
      showBonusActionInfoDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session, gmExec);
    }
  });
  slots.openReactionInfo?.addEventListener("click", ev => {
    if (typeof showReactionInfoDialog === "function") {
      showReactionInfoDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session);
    }
  });
  slots.openSavesInfo?.addEventListener("click", ev => {
    if (typeof showMathPopover === "function") {
      showMathPopover(ev.currentTarget, "Saving throws", [
        ["Formula", "1d20 + ability modifier + proficiency (if proficient)"],
        ["P", "Proficient (+Proficiency bonus)"],
        ["E", "Expertise (+2 × Proficiency bonus)"]
      ], "Click any saving throw to roll, apply save triggers, or adjust modifiers.");
    }
  });
  slots.openResourcesInfo?.addEventListener("click", ev => {
    if (typeof showMathPopover === "function") {
      showMathPopover(ev.currentTarget, "Resources", [
        ["SR", "Recharges on a Short or Long Rest"],
        ["LR", "Recharges on a Long Rest"],
        ["Trigger", "Triggered or effect-generated pool"]
      ], "Click pips or pool steppers to adjust tracked uses.");
    }
  });
  slots.openDeathSaveInfo?.addEventListener("click", ev => {
    if (typeof showMathPopover === "function") {
      showMathPopover(ev.currentTarget, "Death Saving Throws", [
        ["Success (10+)", "3 successes stabilize you at 0 HP"],
        ["Failure (9 or less)", "3 failures result in death"],
        ["Natural 20 / 1", "20 regains 1 HP; 1 counts as 2 failures"]
      ], "SW5e Player's Handbook Ch. 9 · Any healing immediately resets death saves.");
    }
  });

  // + Effect & Rest buttons (delegated strictly to hostAdapter)
  slots.openEffects?.addEventListener("click", ev => {
    if (typeof surfaceCtx.hostAdapter.onOpenEffects === "function") {
      surfaceCtx.hostAdapter.onOpenEffects(ev.currentTarget, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        handle: surfaceCtx.handle
      });
    }
  });
  slots.shortRest?.addEventListener("click", ev => {
    if (typeof surfaceCtx.hostAdapter.onRest === "function") {
      surfaceCtx.hostAdapter.onRest("short", ev.currentTarget, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        handle: surfaceCtx.handle
      });
    }
  });
  slots.longRest?.addEventListener("click", ev => {
    if (typeof surfaceCtx.hostAdapter.onRest === "function") {
      surfaceCtx.hostAdapter.onRest("long", ev.currentTarget, {
        profile: surfaceCtx.profile,
        session: surfaceCtx.session,
        handle: surfaceCtx.handle
      });
    }
  });

  // Combat Tabs (Actions / Skills / Abilities)
  const tabs = [slots.actionsTab, slots.skillsTab, slots.abilitiesTab].filter(Boolean);
  const panes = [slots.actionsPane, slots.skillsPane, slots.abilitiesPane];
  const selectTab = (targetTab, focusIt = false) => {
    const visibleTabs = tabs.filter(t => !t.hidden);
    if (!visibleTabs.includes(targetTab)) return;
    for (let i = 0; i < tabs.length; i++) {
      const isSelected = tabs[i] === targetTab;
      tabs[i].setAttribute("aria-selected", String(isSelected));
      tabs[i].tabIndex = isSelected ? 0 : -1;
      if (panes[i]) panes[i].hidden = !isSelected;
    }
    if (focusIt) targetTab.focus();
  };
  for (const tab of tabs) {
    tab.addEventListener("click", () => selectTab(tab, false));
    tab.addEventListener("keydown", ev => {
      const visibleTabs = tabs.filter(t => !t.hidden);
      const idx = visibleTabs.indexOf(tab);
      if (idx < 0) return;
      if (ev.key === "ArrowRight") {
        ev.preventDefault();
        selectTab(visibleTabs[(idx + 1) % visibleTabs.length], true);
      } else if (ev.key === "ArrowLeft") {
        ev.preventDefault();
        selectTab(visibleTabs[(idx - 1 + visibleTabs.length) % visibleTabs.length], true);
      } else if (ev.key === "Home") {
        ev.preventDefault();
        selectTab(visibleTabs[0], true);
      } else if (ev.key === "End") {
        ev.preventDefault();
        selectTab(visibleTabs[visibleTabs.length - 1], true);
      }
    });
  }

  // Skill search & sort (scoped to this surface)
  const rerenderSkills = () => runScoped(() => {
    if (typeof renderSkills === "function") {
      if (typeof withEffectCache === "function") {
        withEffectCache(() => renderSkills(surfaceCtx.profile, surfaceCtx.session));
      } else {
        renderSkills(surfaceCtx.profile, surfaceCtx.session);
      }
    }
  });
  slots.skillSearch?.addEventListener("input", rerenderSkills);
  slots.skillSort?.addEventListener("change", rerenderSkills);
  slots.skillSort?.querySelectorAll("[data-sort-option]").forEach(btn => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.sortOption === "ability" ? "ability" : "name";
      if (slots.skillSort.value === next) return;
      slots.skillSort.value = next;
      rerenderSkills();
    });
  });

  // Abilities tab prominence toggle (Modifier vs Score)
  for (const modeBtn of [slots.abilityModeModBtn, slots.abilityModeScoreBtn]) {
    if (!modeBtn) continue;
    modeBtn.addEventListener("click", () => {
      const nextMode = modeBtn.dataset.abilityMode === "score-first" ? "score-first" : "mod-first";
      if (typeof setAbilityDisplayMode === "function") {
        setAbilityDisplayMode(nextMode);
      }
      if (surfaceCtx.handle && typeof surfaceCtx.handle.rerender === "function") {
        surfaceCtx.handle.rerender();
      }
    });
  }
}

function _renderPlaySurfaceContents(surfaceCtx) {
  const { profile, session, hostAdapter } = surfaceCtx;
  const runRender = () => withPlaySurfaceContext(surfaceCtx, () => {
    let effectCount = 0;
    if (typeof renderEffects === "function") {
      effectCount = renderEffects(profile, session);
    }
    if (typeof renderHealth === "function") {
      renderHealth(profile, session, effectCount);
    }
    if (typeof renderActions === "function") {
      renderActions(profile, session);
    }
    if (typeof renderResources === "function") {
      renderResources(profile, session);
    }
    if (hostAdapter.showSkillsTab && typeof renderSkills === "function") {
      renderSkills(profile, session);
    }
    if (surfaceCtx.slots.shortRest && typeof prependUiIcon === "function" && !surfaceCtx.slots.shortRest.querySelector(".swUiIcon")) {
      prependUiIcon(surfaceCtx.slots.shortRest, "shortRest", { className: "swUiIcon--btn" });
    }
    if (surfaceCtx.slots.longRest && typeof prependUiIcon === "function" && !surfaceCtx.slots.longRest.querySelector(".swUiIcon")) {
      prependUiIcon(surfaceCtx.slots.longRest, "longRest", { className: "swUiIcon--btn" });
    }
  });
  if (typeof withEffectCache === "function") {
    withEffectCache(runRender);
  } else {
    runRender();
  }
}

function renderPlayViewSurface(container, profile, session, hostAdapter = {}) {
  if (!container || !profile || !session) return null;
  const adapter = createPlaySurfaceHostAdapter(hostAdapter);
  const existing = container.__sw5ePlaySurfaceCtx || null;

  let surfaceCtx = existing;
  if (!surfaceCtx || !surfaceCtx.root || !container.contains(surfaceCtx.root)) {
    _playSurfaceCacheMetrics.buildCount++;
    const built = _buildPlaySurfaceStructure(container, adapter);
    surfaceCtx = {
      root: built.root,
      slots: built.slots,
      profile,
      session,
      hostAdapter: adapter,
      mutate(label, changeFn, meta = null) {
        if (typeof surfaceCtx.hostAdapter.mutate === "function") {
          return surfaceCtx.hostAdapter.mutate(label, changeFn, Object.assign({
            profile: surfaceCtx.profile,
            session: surfaceCtx.session,
            handle: surfaceCtx.handle
          }, meta && typeof meta === "object" ? meta : null));
        }
        return _applyDefaultSurfaceMutation(surfaceCtx, label, changeFn);
      },
      handle: null
    };
    _wirePlaySurfaceEvents(surfaceCtx);
    container.__sw5ePlaySurfaceCtx = surfaceCtx;
  } else {
    _playSurfaceCacheMetrics.reuseCount++;
    const prevSurfaceId = surfaceCtx.hostAdapter?.surfaceId || "";
    const actorChanged = Boolean(prevSurfaceId && adapter.surfaceId && prevSurfaceId !== adapter.surfaceId);
    surfaceCtx.profile = profile;
    surfaceCtx.session = session;
    surfaceCtx.hostAdapter = adapter;
    surfaceCtx.root.dataset.playSurfaceId = adapter.surfaceId;
    surfaceCtx.root.className = ["playSurface", adapter.compact ? "is-compact" : "", adapter.className].filter(Boolean).join(" ");
    if (actorChanged) {
      if (surfaceCtx.slots.resources) surfaceCtx.slots.resources.dataset.resourceTab = "features";
      if (surfaceCtx.slots.skillSearch) surfaceCtx.slots.skillSearch.value = "";
      if (surfaceCtx.slots.amount) surfaceCtx.slots.amount.value = "";
      if (surfaceCtx.slots.damageResisted) surfaceCtx.slots.damageResisted.setAttribute("aria-pressed", "false");
      if (surfaceCtx.slots.damageCorroded) surfaceCtx.slots.damageCorroded.setAttribute("aria-pressed", "false");
    }
    if (surfaceCtx.slots.openEffects) surfaceCtx.slots.openEffects.hidden = !adapter.showAddEffectButton;
    if (surfaceCtx.slots.shortRest?.parentElement) surfaceCtx.slots.shortRest.parentElement.hidden = !adapter.showRests;
    if (surfaceCtx.slots.activeStatus) surfaceCtx.slots.activeStatus.hidden = !adapter.showActiveEffects;
    if (surfaceCtx.slots.resources) surfaceCtx.slots.resources.hidden = !adapter.showResources;
    if (surfaceCtx.slots.skillsTab) surfaceCtx.slots.skillsTab.hidden = !adapter.showSkillsTab;
    if (surfaceCtx.slots.abilitiesTab) surfaceCtx.slots.abilitiesTab.hidden = !adapter.showAbilitiesTab;
    const tablistEl = surfaceCtx.slots.actionsTab?.parentElement;
    if (tablistEl) tablistEl.hidden = !adapter.showTabs;
    const activeTabHidden = (
      (surfaceCtx.slots.skillsTab?.getAttribute("aria-selected") === "true" && surfaceCtx.slots.skillsTab.hidden) ||
      (surfaceCtx.slots.abilitiesTab?.getAttribute("aria-selected") === "true" && surfaceCtx.slots.abilitiesTab.hidden)
    );
    if (activeTabHidden && surfaceCtx.slots.actionsTab) {
      surfaceCtx.slots.actionsTab.setAttribute("aria-selected", "true");
      surfaceCtx.slots.actionsTab.tabIndex = 0;
      if (surfaceCtx.slots.actionsPane) surfaceCtx.slots.actionsPane.hidden = false;
      if (surfaceCtx.slots.skillsTab) { surfaceCtx.slots.skillsTab.setAttribute("aria-selected", "false"); surfaceCtx.slots.skillsTab.tabIndex = -1; }
      if (surfaceCtx.slots.skillsPane) surfaceCtx.slots.skillsPane.hidden = true;
      if (surfaceCtx.slots.abilitiesTab) { surfaceCtx.slots.abilitiesTab.setAttribute("aria-selected", "false"); surfaceCtx.slots.abilitiesTab.tabIndex = -1; }
      if (surfaceCtx.slots.abilitiesPane) surfaceCtx.slots.abilitiesPane.hidden = true;
    }
    const healthControlsEl = surfaceCtx.slots.damage?.parentElement;
    if (healthControlsEl) healthControlsEl.hidden = !adapter.showHealthControls;
    const formHeadEl = surfaceCtx.slots.dashboard?.querySelector(".dashboardFormHead");
    if (formHeadEl) formHeadEl.hidden = !adapter.showIdentityHeader;
    const combatLayoutEl = surfaceCtx.slots["action-economy"]?.parentElement;
    if (combatLayoutEl) combatLayoutEl.classList.toggle("playSurfaceNoResources", !adapter.showResources);
    if (!adapter.showInitiativeBar) {
      if (surfaceCtx.slots.playerInitBar) {
        surfaceCtx.slots.playerInitBar.remove();
        delete surfaceCtx.slots.playerInitBar;
      }
      if (surfaceCtx.slots.playerTurnPromptBanner) {
        surfaceCtx.slots.playerTurnPromptBanner.remove();
        delete surfaceCtx.slots.playerTurnPromptBanner;
      }
    } else if (!surfaceCtx.slots.playerInitBar && surfaceCtx.slots.actionsPane) {
      const playerInitBar = _createPlaySurfaceEl("section", "gmTurnControlBar", "playerInitBar", surfaceCtx.slots);
      playerInitBar.setAttribute("aria-label", "Combat initiative turn controls");
      playerInitBar.hidden = true;
      const playerTurnPromptBanner = _createPlaySurfaceEl("section", "gmTurnControlBar", "playerTurnPromptBanner", surfaceCtx.slots);
      playerTurnPromptBanner.setAttribute("aria-label", "Turn triggers and prompts");
      playerTurnPromptBanner.hidden = true;
      const refNode = surfaceCtx.slots.actionRestriction || surfaceCtx.slots.actionsPane.firstChild;
      surfaceCtx.slots.actionsPane.insertBefore(playerInitBar, refNode);
      surfaceCtx.slots.actionsPane.insertBefore(playerTurnPromptBanner, refNode);
    }
  }

  const handle = {
    root: surfaceCtx.root,
    slots: surfaceCtx.slots,
    get profile() { return surfaceCtx.profile; },
    get session() { return surfaceCtx.session; },
    get hostAdapter() { return surfaceCtx.hostAdapter; },
    rerender(nextProfile = null, nextSession = null) {
      if (nextProfile) surfaceCtx.profile = nextProfile;
      if (nextSession) surfaceCtx.session = nextSession;
      _renderPlaySurfaceContents(surfaceCtx);
      if (typeof surfaceCtx.hostAdapter.onAfterRender === "function") {
        surfaceCtx.hostAdapter.onAfterRender(handle);
      }
      return handle;
    },
    destroy() {
      if (container.__sw5ePlaySurfaceCtx === surfaceCtx) {
        delete container.__sw5ePlaySurfaceCtx;
      }
      if (surfaceCtx.root && surfaceCtx.root.parentNode === container) {
        container.removeChild(surfaceCtx.root);
      }
    }
  };
  surfaceCtx.handle = handle;

  _renderPlaySurfaceContents(surfaceCtx);
  if (typeof adapter.onAfterRender === "function") {
    adapter.onAfterRender(handle);
  }
  return handle;
}

/* ---------- Pass M7p.47c: Player Sheet In-Place Initiative Bar & Inline Turn-Prompt Banner ---------- */
const _playerInitBoundaryCache = new Map();
let _playerInitLazyLoading = false;

function _playerInitActorKey(profile, activeSurface) {
  if (activeSurface?.hostAdapter?.surfaceId) return String(activeSurface.hostAdapter.surfaceId);
  if (profile?.isCompanion && profile.companionId) return "companion:" + profile.companionId;
  if (typeof app !== "undefined" && app?.activeSlotId) return "slot:" + app.activeSlotId;
  return "actor:" + String(profile?.name || "sheet");
}

function _playerInitFindCompanionOwner(profile, session) {
  if (!profile?.isCompanion) return null;
  const owner = typeof app !== "undefined" && app?.character ? app.character : null;
  if (!owner?.session || !Array.isArray(owner.session.companions)) return null;
  const cid = String(profile.companionId || session?.id || "");
  const matched = owner.session.companions.find(c => c && (c === session || (cid && String(c.id) === cid)));
  if (!matched) return null;
  return { profile: owner.profile, session: owner.session, compId: String(matched.id || cid) };
}

function _playerInitMakeGlyph(kind) {
  const sp = document.createElement("span");
  const clsMap = { action: "gmEconGlyph is-action", bonus: "gmEconGlyph is-bonus", reaction: "gmEconGlyph is-reaction", move: "gmEconGlyph is-move", legendary: "gmEconGlyph is-legendary" };
  sp.className = clsMap[kind] || ("gmEconGlyph is-" + kind);
  sp.setAttribute("aria-hidden", "true");
  return sp;
}

function _playerInitFormatSpecialPoolLabel(sp) {
  const base = String(sp?.label || sp?.name || "Special Reaction").trim();
  const rem = Math.max(0, Number(sp?.remaining) || 0);
  const max = Math.max(1, Number(sp?.max) || 1);
  return base + " " + rem + "/" + max;
}

function _playerInitEnsureLoadedThen(fn) {
  if (typeof resolvePlayerInitiativeTransitions === "function" && typeof resolveActorTurnEconomy === "function") {
    fn();
    return;
  }
  if (typeof ensureTurnEconomyLoaded === "function") {
    ensureTurnEconomyLoaded().then(fn).catch(() => {});
  }
}

let _playerOverridesOpenEntry = null;
let _playerOverridesGlobalWired = false;

function _playerInitCloseOverridesMenu(opts = {}) {
  const entry = _playerOverridesOpenEntry;
  if (!entry) return false;
  _playerOverridesOpenEntry = null;
  if (entry.panel) {
    entry.panel.hidden = true;
    entry.panel.style.left = "";
    entry.panel.style.right = "";
    entry.panel.classList.remove("align-left");
  }
  if (entry.btn) {
    entry.btn.setAttribute("aria-expanded", "false");
    if (opts.restoreFocus && entry.btn.isConnected) entry.btn.focus();
  }
  return true;
}

function _playerInitSetOverridesMenuOpen(btn, panel, open, opts = {}) {
  if (!btn || !panel) return false;
  const next = Boolean(open);
  if (!next) {
    if (_playerOverridesOpenEntry && _playerOverridesOpenEntry.panel === panel) {
      return _playerInitCloseOverridesMenu(opts);
    }
    panel.hidden = true;
    panel.style.left = "";
    panel.style.right = "";
    panel.classList.remove("align-left");
    btn.setAttribute("aria-expanded", "false");
    if (opts.restoreFocus && btn.isConnected) btn.focus();
    return false;
  }
  if (_playerOverridesOpenEntry && _playerOverridesOpenEntry.panel !== panel) {
    _playerInitCloseOverridesMenu();
  }
  panel.style.left = "";
  panel.style.right = "";
  panel.classList.remove("align-left");
  panel.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  _playerOverridesOpenEntry = { btn, panel };

  const pr = panel.getBoundingClientRect();
  const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
  if (pr.left < 12) {
    panel.classList.add("align-left");
    const prLeft = panel.getBoundingClientRect();
    if (prLeft.right > vw - 12) {
      panel.style.left = Math.round((vw - 12) - prLeft.right) + "px";
    }
  } else if (pr.right > vw - 12) {
    panel.style.right = Math.round(pr.right - (vw - 12)) + "px";
  }

  if (opts.focusMode) {
    const items = Array.from(panel.querySelectorAll('[role="menuitem"]')).filter(el => !el.disabled && !el.hidden && !el.closest("[hidden]"));
    if (items.length) {
      (opts.focusMode === "last" ? items[items.length - 1] : items[0]).focus();
    }
  }
  return true;
}

function _playerInitEnsureOverridesGlobalListeners() {
  if (_playerOverridesGlobalWired || typeof document === "undefined") return;
  _playerOverridesGlobalWired = true;
  document.addEventListener("click", event => {
    const entry = _playerOverridesOpenEntry;
    if (!entry) return;
    if (!entry.panel || entry.panel.hidden || !entry.panel.isConnected) {
      _playerOverridesOpenEntry = null;
      return;
    }
    if (!entry.panel.contains(event.target) && event.target !== entry.btn && !(entry.btn && entry.btn.contains(event.target))) {
      _playerInitCloseOverridesMenu();
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && _playerOverridesOpenEntry) {
      event.preventDefault();
      _playerInitCloseOverridesMenu({ restoreFocus: true });
    }
  });
}

function _playerInitStripMultiattackQtyPrefix(label) {
  return String(label || "").replace(/^\s*\d+\s*[×x]\s*/i, "").trim() || String(label || "Step");
}

function _playerInitBuildOverridesMenu(econ, opts) {
  const { isMainSheet, onOverrideSlot, onOverrideSpecialPool, onOverrideMaQuota, onResetEconomy } = opts;
  const wrap = document.createElement("div");
  wrap.className = "gmOverridesMenuWrap";

  const btn = document.createElement("button");
  btn.type = "button";
  if (isMainSheet) btn.id = "playerOverridesBtn";
  btn.className = "gmOverridesMenuBtn";
  btn.dataset.playerOverridesBtn = "true";
  btn.setAttribute("aria-haspopup", "menu");
  btn.setAttribute("aria-expanded", "false");
  if (isMainSheet) btn.setAttribute("aria-controls", "playerOverridesMenu");
  const btnLbl = document.createElement("span");
  btnLbl.textContent = "Overrides";
  const chev = document.createElement("span");
  chev.className = "gmMenuChevron";
  chev.setAttribute("aria-hidden", "true");
  chev.textContent = "▾";
  btn.append(btnLbl, chev);

  const panel = document.createElement("div");
  if (isMainSheet) panel.id = "playerOverridesMenu";
  panel.className = "gmOverridesMenuPanel";
  panel.dataset.playerOverridesMenu = "true";
  panel.setAttribute("role", "menu");
  if (isMainSheet) panel.setAttribute("aria-labelledby", "playerOverridesBtn");
  panel.hidden = true;

  const mkItem = (labelText, metaText, disabled, attrs, onClick, extraClass = "") => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "gmMenuItem" + (extraClass ? (" " + extraClass) : "");
    item.setAttribute("role", "menuitem");
    if (disabled) item.disabled = true;
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v != null) item.setAttribute(k, String(v));
    }
    const left = document.createElement("span");
    left.textContent = labelText;
    item.append(left);
    if (metaText != null && metaText !== "") {
      const meta = document.createElement("span");
      meta.className = "gmOverridesItemMeta";
      meta.textContent = String(metaText);
      item.append(meta);
    }
    item.addEventListener("click", () => {
      if (item.disabled) return;
      _playerInitCloseOverridesMenu();
      onClick();
    });
    return item;
  };

  const econGroup = document.createElement("div");
  econGroup.className = "gmMenuGroup";
  econGroup.dataset.playerOverridesGroup = "economy";
  const econSecLbl = document.createElement("span");
  econSecLbl.className = "gmOverridesSectionLabel";
  econSecLbl.textContent = "Action Economy";
  econGroup.append(econSecLbl);

  // 1. Action override
  const actionBlocked = Boolean(econ && (econ.lockedOut || econ.actionBlockedByShocked));
  const actionReady = Boolean(econ ? (econ.actionsRemaining > 0 || econ.canContinueAttackAction) : true);
  const actionMeta = actionBlocked
    ? (econ.lockReason || "Blocked")
    : (econ ? (econ.actionsRemaining + "/" + econ.actionsMax) : "1/1");
  econGroup.append(mkItem(
    actionReady ? "Spend Action" : "Refund Action",
    actionMeta,
    actionBlocked,
    { "data-player-override-slot": "action" },
    () => onOverrideSlot("action", actionReady)
  ));

  // 1b. Multiattack step quota overrides (when active)
  const maState = econ?.multiattackState || null;
  if (onOverrideMaQuota && maState && maState.hasStructuredSpec && maState.activeMode && Array.isArray(maState.quotas) && maState.quotas.length) {
    for (const q of maState.quotas) {
      const stepBaseName = _playerInitStripMultiattackQtyPrefix(q.label || q.actionName || "Step");
      const canSpendStep = q.remaining > 0;
      econGroup.append(mkItem(
        (canSpendStep ? "Spend " : "Refund ") + stepBaseName,
        actionBlocked ? (econ.lockReason || "Blocked") : (q.remaining + "/" + q.count),
        actionBlocked,
        { "data-player-override-ma-quota": q.key },
        () => onOverrideMaQuota(q.key, stepBaseName, canSpendStep),
        "gmOverridesSubItem"
      ));
    }
  }

  // 2. Bonus Action override
  const bonusBlocked = Boolean(econ && (econ.lockedOut || econ.bonusBlockedByShocked));
  const bonusReady = Boolean(econ ? econ.bonusActionsRemaining > 0 : true);
  const bonusMeta = bonusBlocked
    ? (econ.lockReason || "Blocked")
    : (econ ? (econ.bonusActionsRemaining + "/" + econ.bonusActionsMax) : "1/1");
  econGroup.append(mkItem(
    bonusReady ? "Spend Bonus Action" : "Refund Bonus Action",
    bonusMeta,
    bonusBlocked,
    { "data-player-override-slot": "bonus" },
    () => onOverrideSlot("bonus", bonusReady)
  ));

  // 3. Reaction override (+ multi-reaction +1 refund)
  const reactBlocked = Boolean(econ && (econ.lockedOut || econ.noReactions));
  const rxPerRound = Math.max(1, Number(econ?.reactionsPerRound) || 1);
  const rxRemaining = econ ? Math.max(0, Number(econ.reactionsRemainingThisRound ?? (econ.reactionUsed ? 0 : 1))) : 1;
  const rxSpent = econ ? Math.max(0, Number(econ.reactionsSpentThisRound ?? (econ.reactionUsed ? 1 : 0))) : 0;
  const rxTurnLocked = Boolean(econ && econ.reactionBlockedThisTurn);
  const reactUsed = rxPerRound > 1 ? (rxRemaining <= 0) : Boolean(econ?.reactionUsed);
  const shouldRefundRx = rxPerRound > 1 ? (rxRemaining <= 0 || (rxTurnLocked && rxSpent > 0)) : reactUsed;
  const rxMeta = reactBlocked
    ? (econ.lockReason || "Blocked")
    : (rxPerRound > 1 ? (rxRemaining + "/" + rxPerRound) : (reactUsed ? "Used" : "Ready"));
  econGroup.append(mkItem(
    shouldRefundRx ? "Refund Reaction" : "Spend Reaction",
    rxMeta,
    reactBlocked,
    { "data-player-override-slot": "reaction" },
    () => onOverrideSlot("reaction", !shouldRefundRx)
  ));
  if (rxPerRound > 1 && rxSpent > 0 && rxRemaining > 0 && !reactBlocked) {
    econGroup.append(mkItem(
      "Refund +1 Reaction",
      "+1",
      false,
      { "data-player-override-reaction-refund": "true" },
      () => onOverrideSlot("reaction", false),
      "gmOverridesSubItem"
    ));
  }

  // 4. Special Reaction pools override (when present)
  const specialPools = Array.isArray(econ?.specialReactionPools) ? econ.specialReactionPools : [];
  if (onOverrideSpecialPool) {
    for (const spPool of specialPools) {
      if (!spPool || !spPool.id) continue;
      const spBlocked = Boolean(reactBlocked);
      const spSpentAll = spPool.cadence === "everyOtherTurn" ? !spPool.available : spPool.remaining <= 0;
      const shouldRefundSp = spSpentAll || (rxTurnLocked && spPool.spent > 0);
      econGroup.append(mkItem(
        (shouldRefundSp ? "Refund " : "Spend ") + (spPool.label || "Special Reaction"),
        spBlocked ? "Blocked" : (spPool.remaining + "/" + spPool.max),
        spBlocked,
        { "data-player-override-special-pool": spPool.id },
        () => onOverrideSpecialPool(spPool, !shouldRefundSp)
      ));
      if (spPool.spent > 0 && spPool.remaining > 0 && !spBlocked) {
        econGroup.append(mkItem(
          "Refund +1 " + (spPool.label || "Special Reaction"),
          "+1",
          false,
          { "data-player-override-special-refund": spPool.id },
          () => onOverrideSpecialPool(spPool, false),
          "gmOverridesSubItem"
        ));
      }
    }
  }

  // 5. Object Interaction override
  const oiBlocked = Boolean(econ && econ.lockedOut);
  const oiCount = Math.max(0, Number(econ?.objectInteractionCount) || 0);
  const oiUsed = Boolean(econ && (econ.objectInteractionUsed || oiCount > 0));
  econGroup.append(mkItem(
    oiUsed ? "Refund Object Interaction" : "Spend Object Interaction",
    oiBlocked ? (econ.lockReason || "Blocked") : (oiUsed ? "Used" : "Ready"),
    oiBlocked,
    { "data-player-override-slot": "objectInteraction" },
    () => onOverrideSlot("objectInteraction", !oiUsed)
  ));

  panel.append(econGroup);

  if (onResetEconomy) {
    const div = document.createElement("div");
    div.className = "gmMenuDivider";
    div.setAttribute("role", "separator");
    const resetGroup = document.createElement("div");
    resetGroup.className = "gmMenuGroup";
    resetGroup.dataset.playerOverridesGroup = "reset";
    resetGroup.append(mkItem(
      "Reset Turn Economy",
      "Full",
      false,
      { "data-player-override-slot": "reset" },
      () => onResetEconomy()
    ));
    panel.append(div, resetGroup);
  }

  _playerInitEnsureOverridesGlobalListeners();
  btn.addEventListener("click", () => {
    _playerInitSetOverridesMenuOpen(btn, panel, panel.hidden);
  });
  btn.addEventListener("keydown", ev => {
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      _playerInitSetOverridesMenuOpen(btn, panel, true, { focusMode: "first" });
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      _playerInitSetOverridesMenuOpen(btn, panel, true, { focusMode: "last" });
    }
  });
  panel.addEventListener("keydown", ev => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp" || ev.key === "Home" || ev.key === "End") {
      const items = Array.from(panel.querySelectorAll('[role="menuitem"]')).filter(el => !el.disabled && !el.hidden && !el.closest("[hidden]"));
      if (!items.length) return;
      ev.preventDefault();
      const idx = items.indexOf(document.activeElement);
      if (ev.key === "Home") items[0].focus();
      else if (ev.key === "End") items[items.length - 1].focus();
      else if (ev.key === "ArrowDown") items[(idx + 1 + items.length) % items.length].focus();
      else if (ev.key === "ArrowUp") items[(idx - 1 + items.length) % items.length].focus();
    }
  });

  wrap.append(btn, panel);
  return wrap;
}

function _playerInitBuildEconPills(econ, opts) {
  const { isMainSheet, canMutate, onActionSurge, onSwitchMultiattackBranch } = opts;
  const frag = document.createDocumentFragment();
  const setId = (el, id) => { if (isMainSheet && id) el.id = id; };

  // 1. Action / Attack status pill (strictly non-interactive <span> matching #gmTurnControlBar; manual overrides live in Overrides ▾)
  const actionBlocked = Boolean(econ && (econ.lockedOut || econ.actionBlockedByShocked));
  const actionReady = Boolean(econ ? (econ.actionsRemaining > 0 || econ.canContinueAttackAction) : true);
  const actionLabel = econ
    ? (econ.attackActionActive && econ.attacksPerAction > 1
      ? ((econ.hasMultiattack ? "Multiattack " : "Attack ") + econ.attacksRemainingInAction + "/" + econ.attacksPerAction)
      : ("Action " + econ.actionsRemaining + "/" + econ.actionsMax))
    : "Action 1/1";
  const actPill = document.createElement("span");
  setId(actPill, "playerEconSlotAction");
  actPill.className = "gmEconStatusPill is-slot-action " + (actionBlocked ? "is-blocked" : (actionReady ? "is-ready" : "is-spent"));
  actPill.dataset.playerEconSlot = "action";
  actPill.dataset.playerEconState = actionBlocked ? "blocked" : (actionReady ? "ready" : "spent");
  actPill.append(_playerInitMakeGlyph("action"), document.createTextNode(actionLabel));
  frag.append(actPill);

  // 1b. Statblock / Companion Multiattack active branch & per-step quota status chips
  const maState = econ?.multiattackState || null;
  const maDisplayMode = maState?.activeMode || (maState?.hasStructuredSpec && Array.isArray(maState.modes) ? maState.modes[0] : null);
  const maDisplayQuotas = (maState?.activeMode && Array.isArray(maState.quotas) && maState.quotas.length)
    ? maState.quotas
    : (maDisplayMode && Array.isArray(maDisplayMode.steps)
      ? maDisplayMode.steps.map(st => ({ key: st.key, label: st.label, actionName: st.actionName, count: st.count, remaining: st.count, spent: 0, optional: Boolean(st.optional) }))
      : []);
  if (maState && maState.hasStructuredSpec && maDisplayMode && maDisplayQuotas.length) {
    const strip = document.createElement("div");
    setId(strip, "playerEconMultiattackStrip");
    strip.className = "gmEconMultiattackStrip";
    strip.setAttribute("role", "group");
    strip.setAttribute("aria-label", "Multiattack routine quotas");
    if (maState.modes.length >= 2 && !actionBlocked && canMutate && typeof onSwitchMultiattackBranch === "function") {
      const activeId = maState.activeBranchId || maDisplayMode.id || "1";
      const branchBtn = document.createElement("button");
      branchBtn.type = "button";
      setId(branchBtn, "playerEconMaBranchBtn");
      branchBtn.className = "gmEconSlotBtn gmEconMaBranchBtn is-active";
      branchBtn.dataset.playerEconMaBranchSwitch = activeId;
      branchBtn.textContent = "Branch: " + maDisplayMode.label;
      branchBtn.addEventListener("click", () => {
        const curIdx = maState.modes.findIndex(m => m.id === activeId);
        const nextMode = maState.modes[(curIdx + 1) % maState.modes.length] || maState.modes[0];
        if (nextMode) onSwitchMultiattackBranch(nextMode.id, nextMode.label);
      });
      strip.append(branchBtn);
    }
    for (const q of maDisplayQuotas) {
      const stepBaseName = _playerInitStripMultiattackQtyPrefix(q.label || q.actionName || "Step");
      const isReady = q.remaining > 0;
      const chip = document.createElement("span");
      chip.className = "gmEconStatusPill " + (actionBlocked ? "is-blocked" : (isReady ? "is-ready" : "is-spent")) + (q.optional ? " is-optional" : "");
      chip.dataset.playerEconMaQuota = q.key;
      chip.dataset.playerEconMaRemaining = String(q.remaining);
      chip.dataset.playerEconMaMax = String(q.count);
      chip.textContent = stepBaseName + " " + q.remaining + "/" + q.count;
      strip.append(chip);
    }
    frag.append(strip);
  }

  // 2. Bonus Action status pill (strictly non-interactive <span>)
  const bonusBlocked = Boolean(econ && (econ.lockedOut || econ.bonusBlockedByShocked));
  const bonusReady = Boolean(econ ? econ.bonusActionsRemaining > 0 : true);
  const bonusLabel = econ ? ("Bonus " + econ.bonusActionsRemaining + "/" + econ.bonusActionsMax) : "Bonus 1/1";
  const bonusPill = document.createElement("span");
  setId(bonusPill, "playerEconSlotBonus");
  bonusPill.className = "gmEconStatusPill is-slot-bonus " + (bonusBlocked ? "is-blocked" : (bonusReady ? "is-ready" : "is-spent"));
  bonusPill.dataset.playerEconSlot = "bonus";
  bonusPill.dataset.playerEconState = bonusBlocked ? "blocked" : (bonusReady ? "ready" : "spent");
  bonusPill.append(_playerInitMakeGlyph("bonus"), document.createTextNode(bonusLabel));
  frag.append(bonusPill);

  // 3. Reaction status pill (strictly non-interactive <span>) + 1/turn lock + special reaction pools
  const reactBlocked = Boolean(econ && (econ.lockedOut || econ.noReactions));
  const rxPerRound = Math.max(1, Number(econ?.reactionsPerRound) || 1);
  const rxRemaining = econ ? Math.max(0, Number(econ.reactionsRemainingThisRound ?? (econ.reactionUsed ? 0 : 1))) : 1;
  const rxTurnLocked = Boolean(econ && econ.reactionBlockedThisTurn);
  const reactUsed = rxPerRound > 1 ? (rxRemaining <= 0) : Boolean(econ?.reactionUsed);
  const reactLabel = reactBlocked
    ? "Reaction: Blocked"
    : (rxPerRound > 1 ? ("Reaction " + rxRemaining + "/" + rxPerRound) : ("Reaction: " + (reactUsed ? "Used" : "Ready")));
  const reactPill = document.createElement("span");
  setId(reactPill, "playerEconSlotReaction");
  reactPill.className = "gmEconStatusPill is-slot-reaction " + (reactBlocked ? "is-blocked" : (reactUsed ? "is-spent" : "is-ready"));
  reactPill.dataset.playerEconSlot = "reaction";
  reactPill.dataset.playerEconState = reactBlocked ? "blocked" : (reactUsed ? "used" : "ready");
  reactPill.append(_playerInitMakeGlyph("reaction"), document.createTextNode(reactLabel));
  frag.append(reactPill);

  if (rxTurnLocked && !reactBlocked) {
    const lockBadge = document.createElement("span");
    setId(lockBadge, "playerEconReactionTurnLock");
    lockBadge.className = "gmEconTurnLockBadge";
    lockBadge.setAttribute("role", "status");
    lockBadge.textContent = "1/turn used";
    frag.append(lockBadge);
  }

  for (const spPool of (Array.isArray(econ?.specialReactionPools) ? econ.specialReactionPools : [])) {
    if (!spPool || !spPool.id) continue;
    const spReady = !reactBlocked && Boolean(spPool.available);
    const spEl = document.createElement("span");
    spEl.className = "gmEconStatusPill gmEconSpecialReactionBtn " + (reactBlocked ? "is-blocked" : (spReady ? "is-ready" : "is-spent"));
    spEl.dataset.playerEconSpecialPool = spPool.id;
    spEl.textContent = _playerInitFormatSpecialPoolLabel(spPool);
    frag.append(spEl);
  }

  // 4. Object Interaction status pill (strictly non-interactive <span>)
  const oiBlocked = Boolean(econ && econ.lockedOut);
  const oiCount = Math.max(0, Number(econ?.objectInteractionCount) || 0);
  const oiUsed = Boolean(econ && (econ.objectInteractionUsed || oiCount > 0));
  const oiLabel = oiBlocked ? "OI: Blocked" : (oiUsed ? (oiCount > 1 ? ("OI: Used (" + oiCount + ")") : "OI: Used") : "OI: Ready");
  const oiPill = document.createElement("span");
  setId(oiPill, "playerEconSlotOi");
  oiPill.className = "gmEconStatusPill is-slot-oi " + (oiBlocked ? "is-blocked" : (oiUsed ? "is-spent" : "is-ready"));
  oiPill.dataset.playerEconSlot = "objectInteraction";
  oiPill.dataset.playerEconState = oiBlocked ? "blocked" : (oiUsed ? "used" : "ready");
  oiPill.textContent = oiLabel;
  frag.append(oiPill);

  // 5. Movement chip
  const mv = econ?.movement || null;
  if (mv) {
    const moveTone = mv.immobilized ? " is-blocked" : (mv.dashed ? " is-ready" : ((mv.prone || mv.slowedLevel > 0) ? " is-gold" : ""));
    const moveChip = document.createElement("span");
    setId(moveChip, "playerEconMoveChip");
    moveChip.className = "gmEconStatusPill is-slot-move gmEconMoveChip" + moveTone;
    moveChip.dataset.playerEconMove = String(mv.effective);
    moveChip.append(_playerInitMakeGlyph("move"), document.createTextNode(mv.effective + " ft"));
    frag.append(moveChip);
  }

  // 6. Conditional Action Surge button
  if (canMutate && onActionSurge && econ?.hasExtraActionFeature && econ.canGrantExtraActionThisTurn) {
    const surgeBtn = document.createElement("button");
    surgeBtn.type = "button";
    setId(surgeBtn, "playerEconActionSurgeBtn");
    surgeBtn.className = "gmEconSlotBtn is-gold";
    surgeBtn.dataset.playerEconSlot = "extraAction";
    surgeBtn.textContent = "Action Surge (+1 Action · " + econ.extraActionUsesRemaining + "/" + econ.extraActionUsesMax + ")";
    surgeBtn.addEventListener("click", () => onActionSurge(econ));
    frag.append(surgeBtn);
  }

  // 6b. Non-breaking read-only Readied status pill when present in state (full Ready Action dialog & trigger wired in M7p.49c)
  if (econ?.readiedAction) {
    const rPill = document.createElement("span");
    rPill.className = "gmEconStatusPill is-spent";
    rPill.dataset.playerReadiedStatus = "true";
    rPill.textContent = "Readied: " + (econ.readiedAction.actionName || "Action");
    frag.append(rPill);
  }

  // 7. Live Turn-State Badges (Disengaged, Dodging) & Lockout / Shocked status notice
  if (econ?.disengaged) {
    const disBadge = document.createElement("span");
    setId(disBadge, "playerEconDisengagedBadge");
    disBadge.className = "gmEconTurnStatusBadge is-gold";
    disBadge.setAttribute("role", "status");
    disBadge.dataset.playerDisengagedBadge = "true";
    disBadge.textContent = "Disengaged";
    frag.append(disBadge);
  }
  if (econ?.dodging && !econ?.dodgeSuppressed) {
    const dodgeBadge = document.createElement("span");
    setId(dodgeBadge, "playerEconDodgingBadge");
    dodgeBadge.className = "gmEconTurnStatusBadge is-gold";
    dodgeBadge.setAttribute("role", "status");
    dodgeBadge.dataset.playerDodgingBadge = "true";
    dodgeBadge.textContent = "Dodging";
    frag.append(dodgeBadge);
  }
  if (econ?.lockedOut) {
    const notice = document.createElement("span");
    notice.className = "gmEconLockNotice is-locked";
    notice.setAttribute("role", "status");
    notice.textContent = (econ.lockCondition || "Incapacitated") + " — Actions locked";
    frag.append(notice);
  } else if (econ?.shocked) {
    const notice = document.createElement("span");
    notice.className = "gmEconLockNotice is-shocked";
    notice.setAttribute("role", "status");
    notice.textContent = "Shocked — Action or Bonus, no Reaction";
    frag.append(notice);
  }

  return frag;
}

function _playerInitRenderPromptBanner(banner, profile, session, pc, actorKey, isMainSheet, econ = null, activeSurface = null) {
  if (!banner) return;
  const bKey = actorKey + "|" + pc.turnSeq + "|" + pc.phase;
  let state = _playerInitBoundaryCache.get(bKey) || null;
  if (!state && pc.round === 1 && pc.phase === "onTurn" && !pc.hasActedInCombat && typeof collectActorInitiativeTriggers === "function") {
    state = {
      prompts: collectActorInitiativeTriggers(profile, session, { round: 1, hasActedInCombat: false, includeFirstTurn: true }),
      expiredEffects: [],
      expiredConditions: [],
      rechargedPools: [],
      seededEffects: [],
      summaryDismissed: false
    };
    _playerInitBoundaryCache.set(bKey, state);
  }
  const dismissed = new Set(Array.isArray(pc.dismissedPromptIds) ? pc.dismissedPromptIds : []);
  const activePrompts = state ? (state.prompts || []).filter(p => p && p.id && !dismissed.has(p.id)) : [];
  const showSummary = Boolean(state && !state.summaryDismissed && (
    (state.expiredEffects && state.expiredEffects.length) ||
    (state.expiredConditions && state.expiredConditions.length) ||
    (state.rechargedPools && state.rechargedPools.length) ||
    (state.seededEffects && state.seededEffects.length)
  ));

  if (!activePrompts.length && !showSummary) {
    banner.hidden = true;
    banner.replaceChildren();
    return;
  }

  banner.hidden = false;
  banner.replaceChildren();

  const head = document.createElement("div");
  head.className = "gmTurnStatusLine";
  const heading = document.createElement("span");
  heading.className = "gmTurnStatusTitle";
  heading.textContent = pc.round === 1 && pc.phase === "onTurn" && !pc.hasActedInCombat
    ? "Initiative & Round 1 Triggers"
    : ("Round " + pc.round + (pc.phase === "betweenTurns" ? " · End-of-Turn Triggers" : " · Start-of-Turn Triggers"));
  const dismissAllBtn = document.createElement("button");
  dismissAllBtn.type = "button";
  if (isMainSheet) dismissAllBtn.id = "playerTurnPromptDismissAllBtn";
  dismissAllBtn.textContent = "Dismiss all";
  dismissAllBtn.addEventListener("click", () => {
    const ids = activePrompts.map(p => p.id);
    if (state) state.summaryDismissed = true;
    if (ids.length) {
      update("Dismissed turn triggers", next => {
        if (!next.playerCombat) return;
        const cur = new Set(Array.isArray(next.playerCombat.dismissedPromptIds) ? next.playerCombat.dismissedPromptIds : []);
        for (const id of ids) cur.add(id);
        next.playerCombat.dismissedPromptIds = [...cur];
      });
    } else {
      banner.hidden = true;
      banner.replaceChildren();
    }
  });
  head.append(heading, dismissAllBtn);
  banner.append(head);

  if (showSummary && state) {
    const parts = [];
    const expNames = [...(state.expiredEffects || []), ...(state.expiredConditions || [])]
      .map(e => (e.companionName ? (e.companionName + ": ") : "") + (e.name || ""))
      .filter(Boolean);
    if (expNames.length) parts.push("Expired: " + expNames.join(", "));
    const rchNames = (state.rechargedPools || []).map(r => r.label || r.name || r.id).filter(Boolean);
    if (rchNames.length) parts.push("Recharged: " + rchNames.join(", "));
    const seedNames = (state.seededEffects || []).map(e => e.name || "").filter(Boolean);
    if (seedNames.length) parts.push("Active at combat start: " + seedNames.join(", "));
    if (parts.length) {
      const sumEl = document.createElement("div");
      sumEl.className = "muted";
      sumEl.textContent = parts.join(" · ");
      banner.append(sumEl);
    }
  }

  const dismissOne = (promptId, label) => {
    update(label || "Dismissed turn trigger", next => {
      if (!next.playerCombat) return;
      const cur = new Set(Array.isArray(next.playerCombat.dismissedPromptIds) ? next.playerCombat.dismissedPromptIds : []);
      cur.add(promptId);
      next.playerCombat.dismissedPromptIds = [...cur];
    });
  };

  for (const pr of activePrompts) {
    const row = document.createElement("div");
    row.className = "swAction";
    row.dataset.playerPromptId = pr.id;

    const left = document.createElement("div");
    left.className = "rowTrigger";
    const titleWrap = document.createElement("div");
    titleWrap.className = "rowTriggerTitle";
    const titleText = String(pr.name || pr.effectName || "Turn Trigger").trim();
    if (typeof createRuleLink === "function" && pr.source) {
      titleWrap.append(createRuleLink(titleText, pr.source));
    } else {
      titleWrap.textContent = titleText;
    }
    const sub = document.createElement("small");
    sub.className = "muted";
    const subParts = [];
    if (pr.costLabel) subParts.push(pr.costLabel);
    if (pr.blockedReason) subParts.push(pr.blockedReason);
    const bodyText = String(pr.summary || pr.note || "").trim();
    if (bodyText) subParts.push(bodyText);
    sub.textContent = subParts.join(" · ");
    left.append(titleWrap, sub);

    const right = document.createElement("div");
    right.className = "swActionRight";

    if (pr.kind === "reactionPower") {
      const castBtn = document.createElement("button");
      castBtn.type = "button";
      castBtn.className = "swActionUseBtn";
      castBtn.textContent = "Cast";
      castBtn.disabled = pr.canAfford === false;
      castBtn.addEventListener("click", ev => {
        if (typeof openCastChooser === "function") {
          openCastChooser("reaction", ev.currentTarget, pr.powerName || pr.name);
        }
      });
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Skip";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Skipped " + titleText));
      right.append(castBtn, skipBtn);
    } else if (pr.kind === "actionGrant") {
      const isActionable = Boolean(pr.isReaction || pr.resourceId || pr.pointPool || pr.grant?.toggleEffect);
      if (isActionable) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "swActionUseBtn";
        useBtn.textContent = pr.grant?.toggleEffect ? "Activate" : "Use";
        useBtn.disabled = pr.canAfford === false;
        useBtn.addEventListener("click", () => {
          update((pr.grant?.toggleEffect ? "Activated " : "Used ") + titleText, (next, prof) => {
            if (pr.isReaction && next.playerCombat?.turnEconomy && typeof spendActorTurnSlotPure === "function") {
              const spentRx = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "reaction", {
                turnStamp: "pc:" + next.playerCombat.turnSeq,
                reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1)
              });
              next.playerCombat.turnEconomy = spentRx.turnEconomy;
              next.reactionUsed = Boolean(spentRx.turnEconomy.reactionUsed);
            }
            if (pr.pointPool && pr.pointCost > 0) {
              const poolKind = String(pr.pointPool).toLowerCase();
              const amt = Math.max(1, Number(pr.pointCost) || 1);
              if (poolKind === "force" && typeof spendForcePoints === "function") {
                spendForcePoints(next, amt, 0, prof);
              } else if (poolKind === "tech" && typeof spendTechPoints === "function") {
                spendTechPoints(next, amt, 0, prof);
              } else if (poolKind === "superiority") {
                next.superiorityUsed = (Number(next.superiorityUsed) || 0) + amt;
              } else {
                next.spent = next.spent || {};
                next.spent[poolKind] = (Number(next.spent[poolKind]) || 0) + amt;
              }
            } else if (pr.resourceId) {
              const amt = Math.max(1, Number(pr.costAmount ?? pr.grant?.cost?.amount) || 1);
              next.spent = next.spent || {};
              next.spent[pr.resourceId] = (Number(next.spent[pr.resourceId]) || 0) + amt;
            }
            if (pr.grant?.toggleEffect && typeof applyToggleEffectGrant === "function") {
              applyToggleEffectGrant(prof, next, pr.grant, { source: pr.source });
            }
            if (next.playerCombat) {
              const cur = new Set(Array.isArray(next.playerCombat.dismissedPromptIds) ? next.playerCombat.dismissedPromptIds : []);
              cur.add(pr.id);
              next.playerCombat.dismissedPromptIds = [...cur];
            }
          });
        });
        right.append(useBtn);
      }
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = isActionable ? "Skip" : "Dismiss";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Dismissed " + titleText));
      right.append(skipBtn);
    } else if (pr.kind === "resourceRecharge" && pr.resourceId) {
      const rchBtn = document.createElement("button");
      rchBtn.type = "button";
      rchBtn.className = "swActionUseBtn";
      rchBtn.textContent = "Recharge";
      rchBtn.addEventListener("click", () => {
        update("Recharged " + titleText, next => {
          if (next.spent && pr.resourceId in next.spent) next.spent[pr.resourceId] = 0;
          if (next.playerCombat) {
            const cur = new Set(Array.isArray(next.playerCombat.dismissedPromptIds) ? next.playerCombat.dismissedPromptIds : []);
            cur.add(pr.id);
            next.playerCombat.dismissedPromptIds = [...cur];
          }
        });
      });
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Skip";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Skipped " + titleText));
      right.append(rchBtn, skipBtn);
    } else if (pr.kind === "repeatSave" && pr.save?.ability && typeof openSaveRollModal === "function") {
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "swActionUseBtn";
      saveBtn.textContent = "Roll save";
      saveBtn.addEventListener("click", ev => {
        openSaveRollModal(pr.save.ability, {
          trigger: ev.currentTarget,
          profile,
          session,
          surfaceCtx: activeSurface || undefined
        });
      });
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Dismiss";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Dismissed " + titleText));
      right.append(saveBtn, skipBtn);
    } else if (pr.kind === "tempHP" && /^\d+$/.test(String(pr.formula || "").trim())) {
      const amt = Math.max(1, Number(pr.formula));
      const tmpBtn = document.createElement("button");
      tmpBtn.type = "button";
      tmpBtn.className = "swActionUseBtn";
      tmpBtn.textContent = "+" + amt + " temp HP";
      tmpBtn.addEventListener("click", () => {
        update("Gained +" + amt + " temp HP (" + titleText + ")", (next, prof) => {
          if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { profile: prof, sourceName: titleText });
          else if (amt > (Number(next.temp) || 0)) { next.temp = amt; next.tempSource = titleText; }
          if (next.playerCombat) {
            const cur = new Set(Array.isArray(next.playerCombat.dismissedPromptIds) ? next.playerCombat.dismissedPromptIds : []);
            cur.add(pr.id);
            next.playerCombat.dismissedPromptIds = [...cur];
          }
        });
      });
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Dismiss";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Dismissed " + titleText));
      right.append(tmpBtn, skipBtn);
    } else {
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Dismiss";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Dismissed " + titleText));
      right.append(skipBtn);
    }

    row.append(left, right);
    banner.append(row);
  }
}

function _playerInitTriggerEnter(profile, session, activeSurface) {
  const actorKey = _playerInitActorKey(profile, activeSurface);
  _playerInitEnsureLoadedThen(() => {
    let transitionRes = null;
    update("Enter Initiative", (next, prof) => {
      transitionRes = resolvePlayerInitiativeTransitions(prof, next, "enter", { mutateInPlace: true });
    });
    if (transitionRes && transitionRes.ok && transitionRes.nextSession?.playerCombat) {
      const nextPc = transitionRes.nextSession.playerCombat;
      _playerInitBoundaryCache.set(actorKey + "|" + nextPc.turnSeq + "|" + nextPc.phase, {
        prompts: transitionRes.prompts || [],
        expiredEffects: transitionRes.expiredEffects || [],
        expiredConditions: transitionRes.expiredConditions || [],
        rechargedPools: transitionRes.rechargedPools || [],
        seededEffects: transitionRes.seededEffects || [],
        summaryDismissed: false
      });
      if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
      else if (typeof render === "function") render();
    }
  });
}

function renderPlayerInitiativeBarImpl(profile, session) {
  if (typeof document === "undefined") return;
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if (activeSurface && !activeSurface.hostAdapter?.showInitiativeBar) return;

  let bar = null;
  let banner = null;
  const isMainSheet = !activeSurface;

  if (activeSurface) {
    bar = activeSurface.slots?.playerInitBar || null;
    banner = activeSurface.slots?.playerTurnPromptBanner || null;
  } else {
    const actionsPane = document.getElementById("actionsPane");
    if (!actionsPane) return;
    bar = document.getElementById("playerInitBar");
    banner = document.getElementById("playerTurnPromptBanner");
    const refNode = document.getElementById("actionRestriction") || actionsPane.firstChild;
    if (!bar) {
      bar = document.createElement("section");
      bar.id = "playerInitBar";
      bar.className = "gmTurnControlBar";
      bar.setAttribute("aria-label", "Combat initiative turn controls");
      actionsPane.insertBefore(bar, refNode);
    }
    if (!banner) {
      banner = document.createElement("section");
      banner.id = "playerTurnPromptBanner";
      banner.className = "gmTurnControlBar";
      banner.setAttribute("aria-label", "Turn triggers and prompts");
      banner.hidden = true;
      actionsPane.insertBefore(banner, refNode);
    }
  }
  if (!bar) return;

  if (!profile || !session) {
    bar.hidden = true;
    bar.replaceChildren();
    if (banner) { banner.hidden = true; banner.replaceChildren(); }
    return;
  }

  // Companion Play View: render synced read-only round badge + companion's own economy pills when owner is in initiative
  if (profile.isCompanion) {
    if (banner) { banner.hidden = true; banner.replaceChildren(); }
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (!ownerInfo || !ownerPc || !ownerPc.active) {
      bar.hidden = true;
      bar.replaceChildren();
      return;
    }
    if (typeof resolveActorTurnEconomy !== "function") {
      if (!_playerInitLazyLoading && typeof ensureTurnEconomyLoaded === "function") {
        _playerInitLazyLoading = true;
        ensureTurnEconomyLoaded().finally(() => {
          _playerInitLazyLoading = false;
          if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
        });
      }
      bar.hidden = true;
      return;
    }

    const compEntry = (ownerPc.companions && ownerPc.companions[ownerInfo.compId]) || {
      hasActedInCombat: false,
      turnEconomy: typeof createDefaultTurnEconomy === "function" ? createDefaultTurnEconomy(Boolean(session.reactionUsed)) : null
    };
    const econ = resolveActorTurnEconomy(profile, session, compEntry.turnEconomy, { turnStamp: "pc:" + ownerPc.turnSeq });

    bar.hidden = false;
    bar.dataset.initState = "synced";
    bar.replaceChildren();

    const canCompMutate = Boolean(activeSurface?.hostAdapter?.allowMutation && typeof spendActorTurnSlotPure === "function");
    const runCompUpdate = (label, mutator) => {
      const fn = () => update(label, ownerNext => {
        if (!ownerNext.playerCombat || !ownerNext.playerCombat.active) return;
        ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
        const prev = ownerNext.playerCombat.companions[ownerInfo.compId] || {
          hasActedInCombat: false,
          turnEconomy: createDefaultTurnEconomy(false)
        };
        const nextTe = mutator(prev.turnEconomy, ownerNext);
        if (!nextTe) return;
        ownerNext.playerCombat.companions[ownerInfo.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
        if (Array.isArray(ownerNext.companions)) {
          const cObj = ownerNext.companions.find(c => c && String(c.id) === ownerInfo.compId);
          if (cObj) cObj.reactionUsed = Boolean(nextTe.reactionUsed);
        }
      });
      if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
      else fn();
      if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
    };

    const row1 = document.createElement("div");
    row1.className = "gmTurnStatusLine";
    const statusBadge = document.createElement("span");
    statusBadge.className = "gmTurnStatusTitle gmEconStatusPill " + (ownerPc.phase === "onTurn" ? "is-gold" : "is-spent");
    statusBadge.dataset.playerInitRole = "companion-sync-status";
    statusBadge.textContent = "Round " + ownerPc.round + " · Synced with " + (ownerInfo.profile?.name || "Owner");
    row1.append(statusBadge);

    if (canCompMutate) {
      row1.append(_playerInitBuildOverridesMenu(econ, {
        isMainSheet: false,
        onOverrideSlot: (slot, shouldSpend) => {
          const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot.charAt(0).toUpperCase() + slot.slice(1));
          runCompUpdate((shouldSpend ? "Marked companion " : "Restored companion ") + slotLabel + (shouldSpend ? " spent" : " ready"), (prevTe, ownerNext) => (
            shouldSpend
              ? spendActorTurnSlotPure(prevTe, slot, {
                turnStamp: "pc:" + ownerNext.playerCombat.turnSeq,
                reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1)
              })
              : refundActorTurnSlotPure(prevTe, slot)
          ).turnEconomy);
        },
        onOverrideSpecialPool: (spPool, shouldSpend) => {
          runCompUpdate((shouldSpend ? "Spent companion " : "Refunded companion ") + (spPool.label || "Special Reaction"), (prevTe, ownerNext) => (
            shouldSpend
              ? spendActorTurnSlotPure(prevTe, "specialReaction", { poolId: spPool.id, turnStamp: "pc:" + ownerNext.playerCombat.turnSeq })
              : refundActorTurnSlotPure(prevTe, "specialReaction", { poolId: spPool.id })
          ).turnEconomy);
        },
        onOverrideMaQuota: (stepKey, stepName, shouldSpend) => {
          runCompUpdate((shouldSpend ? "Spent companion " : "Refunded companion ") + stepName, prevTe => {
            if (shouldSpend && typeof spendActorMultiattackQuotaStepPure === "function") {
              return spendActorMultiattackQuotaStepPure(profile, prevTe, stepKey, { force: true }).turnEconomy;
            }
            if (!shouldSpend && typeof refundActorMultiattackQuotaStepPure === "function") {
              return refundActorMultiattackQuotaStepPure(profile, prevTe, stepKey).turnEconomy;
            }
            return prevTe;
          });
        },
        onResetEconomy: () => {
          runCompUpdate("Reset companion turn economy", (prevTe, ownerNext) => {
            if (Array.isArray(ownerNext.companions)) {
              const cObj = ownerNext.companions.find(c => c && String(c.id) === ownerInfo.compId);
              if (cObj && Array.isArray(cObj.effects)) {
                cObj.effects = cObj.effects.filter(e => !e || String(e.name || "").trim().toLowerCase() !== "dodging");
              }
            }
            return refundActorTurnSlotPure(prevTe, "all").turnEconomy;
          });
        }
      }));
    }

    const row2 = document.createElement("div");
    row2.className = "gmEconBar";
    row2.setAttribute("role", "group");
    row2.setAttribute("aria-label", "Companion turn action economy");
    row2.append(_playerInitBuildEconPills(econ, {
      isMainSheet: false,
      canMutate: canCompMutate,
      onSwitchMultiattackBranch: (branchId, branchLabel) => {
        if (typeof selectActorMultiattackBranchPure !== "function") return;
        runCompUpdate("Switched companion Multiattack: " + branchLabel, prevTe => {
          const res = selectActorMultiattackBranchPure(profile, prevTe, branchId, { spendAction: false });
          return res.ok ? res.turnEconomy : prevTe;
        });
      }
    }));

    bar.append(row1, row2);
    return;
  }

  const pc = session.playerCombat;
  const actorKey = _playerInitActorKey(profile, activeSurface);

  // Idle (out of initiative) state
  if (!pc || !pc.active) {
    bar.hidden = false;
    bar.dataset.initState = "idle";
    bar.replaceChildren();
    if (banner) { banner.hidden = true; banner.replaceChildren(); }

    const row = document.createElement("div");
    row.className = "gmTurnStatusLine";
    const lbl = document.createElement("span");
    lbl.className = "muted";
    lbl.textContent = "Combat Turn";
    const enterBtn = document.createElement("button");
    enterBtn.type = "button";
    if (isMainSheet) enterBtn.id = "playerEnterInitBtn";
    enterBtn.textContent = "Enter Initiative";
    enterBtn.addEventListener("click", () => {
      _playerInitTriggerEnter(profile, session, activeSurface);
    });
    row.append(lbl, enterBtn);
    bar.append(row);
    return;
  }

  // Active (in initiative) state
  if (typeof resolveActorTurnEconomy !== "function") {
    if (!_playerInitLazyLoading && typeof ensureTurnEconomyLoaded === "function") {
      _playerInitLazyLoading = true;
      ensureTurnEconomyLoaded().finally(() => {
        _playerInitLazyLoading = false;
        if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
        else if (typeof render === "function") render();
      });
    }
  }

  const econ = typeof resolveActorTurnEconomy === "function"
    ? resolveActorTurnEconomy(profile, session, pc.turnEconomy, { turnStamp: "pc:" + pc.turnSeq })
    : null;
  const isOnTurn = pc.phase !== "betweenTurns";

  bar.hidden = false;
  bar.dataset.initState = "active";
  bar.dataset.initPhase = isOnTurn ? "onTurn" : "betweenTurns";
  bar.replaceChildren();

  // Row 1: Round/Phase status + Primary Turn CTA + Show unavailable + Exit Combat
  const row1 = document.createElement("div");
  row1.className = "gmTurnStatusLine";

  const identity = document.createElement("div");
  identity.className = "gmTurnStatusIdentity";
  const roundStatus = document.createElement("span");
  if (isMainSheet) roundStatus.id = "playerInitRoundStatus";
  roundStatus.className = "gmTurnStatusTitle gmEconStatusPill " + (isOnTurn ? "is-gold" : "is-spent");
  roundStatus.setAttribute("role", "status");
  roundStatus.textContent = "Round " + pc.round + (isOnTurn ? " · Your Turn" : " · Between Turns");
  identity.append(roundStatus);

  const controls = document.createElement("div");
  controls.className = "row wrap";

  const stepBtn = document.createElement("button");
  stepBtn.type = "button";
  if (isMainSheet) stepBtn.id = "playerTurnStepBtn";
  stepBtn.className = "gmEconSlotBtn is-ready";
  stepBtn.textContent = isOnTurn ? "End Turn" : "Start Turn";
  stepBtn.addEventListener("click", () => {
    const actionKind = isOnTurn ? "endTurn" : "startTurn";
    _playerInitEnsureLoadedThen(() => {
      let transitionRes = null;
      const undoLabel = isOnTurn
        ? ("End Turn · Round " + pc.round)
        : (pc.extraFirstRoundTurnPending && pc.round === 1 ? "Start Turn · Round 1 (Extra Turn)" : ("Start Turn · Round " + (pc.round + 1)));
      update(undoLabel, (next, prof) => {
        transitionRes = resolvePlayerInitiativeTransitions(prof, next, actionKind, { mutateInPlace: true });
      });
      if (transitionRes && transitionRes.ok && transitionRes.nextSession?.playerCombat) {
        const nextPc = transitionRes.nextSession.playerCombat;
        _playerInitBoundaryCache.set(actorKey + "|" + nextPc.turnSeq + "|" + nextPc.phase, {
          prompts: transitionRes.prompts || [],
          expiredEffects: transitionRes.expiredEffects || [],
          expiredConditions: transitionRes.expiredConditions || [],
          rechargedPools: transitionRes.rechargedPools || [],
          seededEffects: transitionRes.seededEffects || [],
          summaryDismissed: false
        });
        if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
        else if (typeof render === "function") render();
      }
    });
  });

  const showUnavailBtn = document.createElement("button");
  showUnavailBtn.type = "button";
  if (isMainSheet) showUnavailBtn.id = "playerShowUnavailableBtn";
  showUnavailBtn.className = "pillToggle";
  showUnavailBtn.setAttribute("aria-pressed", String(Boolean(pc.showUnavailable)));
  showUnavailBtn.textContent = "Show unavailable";
  showUnavailBtn.addEventListener("click", () => {
    const nextVal = !Boolean(pc.showUnavailable);
    update(nextVal ? "Show unavailable actions" : "Hide unavailable actions", next => {
      if (next.playerCombat) next.playerCombat.showUnavailable = nextVal;
    });
  });

  const exitBtn = document.createElement("button");
  exitBtn.type = "button";
  if (isMainSheet) exitBtn.id = "playerExitInitBtn";
  exitBtn.textContent = "Exit Combat";
  exitBtn.addEventListener("click", () => {
    _playerInitEnsureLoadedThen(() => {
      update("Exit Combat", (next, prof) => {
        resolvePlayerInitiativeTransitions(prof, next, "exit", { mutateInPlace: true });
      });
    });
  });

  const canMutate = typeof spendActorTurnSlotPure === "function";
  if (canMutate) {
    const overridesWrap = _playerInitBuildOverridesMenu(econ, {
      isMainSheet,
      onOverrideSlot: (slot, shouldSpend) => {
        const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot.charAt(0).toUpperCase() + slot.slice(1));
        update((shouldSpend ? "Marked " : "Restored ") + slotLabel + (shouldSpend ? " spent" : " ready"), next => {
          if (!next.playerCombat?.active) return;
          const nextTe = (shouldSpend
            ? spendActorTurnSlotPure(next.playerCombat.turnEconomy, slot, {
              turnStamp: "pc:" + next.playerCombat.turnSeq,
              reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1)
            })
            : refundActorTurnSlotPure(next.playerCombat.turnEconomy, slot)).turnEconomy;
          next.playerCombat.turnEconomy = nextTe;
          if (slot === "reaction") next.reactionUsed = Boolean(nextTe.reactionUsed);
        });
      },
      onOverrideSpecialPool: (spPool, shouldSpend) => {
        update((shouldSpend ? "Spent " : "Refunded ") + (spPool.label || "Special Reaction"), next => {
          if (!next.playerCombat?.active) return;
          next.playerCombat.turnEconomy = (shouldSpend
            ? spendActorTurnSlotPure(next.playerCombat.turnEconomy, "specialReaction", { poolId: spPool.id, turnStamp: "pc:" + next.playerCombat.turnSeq })
            : refundActorTurnSlotPure(next.playerCombat.turnEconomy, "specialReaction", { poolId: spPool.id })).turnEconomy;
        });
      },
      onOverrideMaQuota: (stepKey, stepName, shouldSpend) => {
        update((shouldSpend ? "Spent " : "Refunded ") + stepName, (next, prof) => {
          if (!next.playerCombat?.active) return;
          if (shouldSpend && typeof spendActorMultiattackQuotaStepPure === "function") {
            next.playerCombat.turnEconomy = spendActorMultiattackQuotaStepPure(prof || profile, next.playerCombat.turnEconomy, stepKey, { force: true }).turnEconomy;
          } else if (!shouldSpend && typeof refundActorMultiattackQuotaStepPure === "function") {
            next.playerCombat.turnEconomy = refundActorMultiattackQuotaStepPure(prof || profile, next.playerCombat.turnEconomy, stepKey).turnEconomy;
          }
        });
      },
      onResetEconomy: () => {
        update("Reset Turn Economy", next => {
          if (!next.playerCombat?.active) return;
          next.playerCombat.turnEconomy = refundActorTurnSlotPure(next.playerCombat.turnEconomy, "all").turnEconomy;
          next.reactionUsed = false;
          if (Array.isArray(next.effects)) {
            next.effects = next.effects.filter(e => !e || String(e.name || "").trim().toLowerCase() !== "dodging");
          }
        });
      }
    });
    controls.append(stepBtn, overridesWrap, showUnavailBtn, exitBtn);
  } else {
    controls.append(stepBtn, showUnavailBtn, exitBtn);
  }
  row1.append(identity, controls);

  // Row 2: Shared .gmEconBar Economy Strip
  const row2 = document.createElement("div");
  row2.className = "gmEconBar";
  row2.setAttribute("role", "group");
  row2.setAttribute("aria-label", "Turn action economy");
  row2.append(_playerInitBuildEconPills(econ, {
    isMainSheet,
    canMutate,
    onActionSurge: econObj => {
      update("Action Surge (+1 Action)", next => {
        if (!next.playerCombat?.active) return;
        if (econObj.extraActionPoolId) {
          next.spent = next.spent || {};
          next.spent[econObj.extraActionPoolId] = (Number(next.spent[econObj.extraActionPoolId]) || 0) + 1;
        }
        next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "extraAction").turnEconomy;
      });
    },
    onSwitchMultiattackBranch: (branchId, branchLabel) => {
      if (typeof selectActorMultiattackBranchPure !== "function") return;
      update("Switched Multiattack: " + branchLabel, (next, prof) => {
        if (!next.playerCombat?.active) return;
        const res = selectActorMultiattackBranchPure(prof || profile, next.playerCombat.turnEconomy, branchId, { spendAction: false });
        if (res.ok) next.playerCombat.turnEconomy = res.turnEconomy;
      });
    }
  }));

  bar.append(row1, row2);

  // Inline Dismissible Turn-Prompt Banner
  _playerInitRenderPromptBanner(banner, profile, session, pc, actorKey, isMainSheet, econ, activeSurface);
}

function _playerInitRowTitleText(row) {
  const titleEl = row.querySelector(".rowTriggerTitle, .swActionTitle, .rowTrigger");
  return titleEl ? String(titleEl.textContent || "").trim() : "";
}

function _playerInitRowHasAlwaysVisibleControl(row) {
  if (!row) return false;
  if (row.classList.contains("is-active") || row.dataset.actionGroupActive === "true") return true;
  const rightBtns = row.querySelectorAll(".swActionRight button, .rowActions button");
  for (const btn of rightBtns) {
    if (btn.getAttribute("aria-pressed") === "true") return true;
    const label = String(btn.textContent || "").trim();
    if (/^(End|Drop|Switch)$/i.test(label)) return true;
  }
  return false;
}

function _playerInitIsWeaponOrAttackRow(row, econ = null) {
  if (!row) return false;
  const title = _playerInitRowTitleText(row);
  if (/^Multiattack\b/i.test(title)) return true;
  const maState = econ?.multiattackState;
  if (maState?.hasStructuredSpec && maState.activeMode && Array.isArray(maState.quotas)) {
    const remQuotas = maState.quotas.filter(q => q && Number(q.remaining) > 0);
    if (!remQuotas.length) return false;
    const normTitle = typeof normalizeName === "function" ? normalizeName(title) : title.toLowerCase();
    const sbBtnName = row.querySelector("[data-sb-attack-btn]")?.getAttribute("data-sb-attack-btn") || "";
    const normBtn = typeof normalizeName === "function" ? normalizeName(sbBtnName) : sbBtnName.toLowerCase();
    const isSbAtk = Boolean(sbBtnName || row.querySelector(".actionCalcBtn"));
    for (const q of remQuotas) {
      const qName = typeof normalizeName === "function"
        ? normalizeName(q.actionName || _playerInitStripMultiattackQtyPrefix(q.label || ""))
        : String(q.actionName || _playerInitStripMultiattackQtyPrefix(q.label || "")).trim().toLowerCase();
      if (qName && (normTitle === qName || normBtn === qName)) return true;
      if ((q.anyAttack || (q.isAttack && !qName)) && isSbAtk) return true;
    }
    return false;
  }
  if (row.querySelector(".actionCalcBtn") || row.querySelector("[data-sb-attack-btn]")) return true;
  const ak = String(row.dataset.actionKey || "");
  if (ak.startsWith("weapon:") || ak.startsWith("sb-attack:")) return true;
  return /^Unarmed strike\b/i.test(title);
}

function _playerInitIsObjectInteractionRow(row) {
  if (!row) return false;
  if (row.dataset.actionId === "object-interaction") return true;
  return _playerInitRowTitleText(row) === "Object Interaction";
}

function _playerInitIsPowerCastRow(row) {
  if (!row) return false;
  const title = _playerInitRowTitleText(row);
  if (/^Cast a (power|force power|tech power)/i.test(title)) return true;
  const btns = row.querySelectorAll(".swActionRight button, .rowActions button");
  for (const btn of btns) {
    if (/^Cast$/i.test(String(btn.textContent || "").trim())) return true;
  }
  return false;
}

function _playerInitHasOnlyLeveledActionPowers(profile, session) {
  if (typeof knownPowerRecords !== "function") return false;
  const allPowers = knownPowerRecords(profile, "", session);
  const actionPowers = allPowers.filter(p => (typeof powerMatchesCastingPeriod === "function"
    ? powerMatchesCastingPeriod(p, "Action")
    : p.castingPeriod === "Action"));
  return actionPowers.length > 0 && actionPowers.every(p => (Number(p.level) || 0) > 0);
}

function _playerInitAppendReqPill(row, text) {
  const host = row.querySelector(".rowTrigger, .rowStatic, .swActionLeft, .swActionMain") || row.firstElementChild || row;
  const pill = document.createElement("span");
  pill.className = "actionReqPill is-turn-unavailable";
  pill.dataset.playerInitReq = "true";
  pill.textContent = text;
  host.append(pill);
}

function _playerInitActionZoneRows(container) {
  if (!container) return [];
  return Array.from(container.children).filter(el =>
    el && el.nodeType === 1 && !el.dataset.playerInitEmptyCue &&
    (el.classList.contains("swAction") || el.classList.contains("swActionRow") || el.tagName === "DIV")
  );
}

function applyPlayerInitiativeActionFilter(profile, session, containers) {
  if (typeof document === "undefined" || !containers) return;
  const { action, bonus, reaction, free, freeWrap } = containers;

  // Clean up any stale filter artifacts first
  for (const zone of [action, bonus, reaction, free]) {
    if (!zone) continue;
    zone.querySelectorAll("[data-player-init-empty-cue]").forEach(el => el.remove());
    zone.querySelectorAll("[data-player-init-req]").forEach(el => el.remove());
    zone.querySelectorAll(".is-turn-unavailable").forEach(el => {
      el.classList.remove("is-turn-unavailable");
      el.hidden = false;
      delete el.dataset.turnUnavailableReason;
    });
  }

  // Strictly omit in GM Mode and Landing Showcase
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if (activeSurface && !activeSurface.hostAdapter?.showInitiativeBar) return;
  if (!profile || !session) return;
  if (typeof resolveActorTurnEconomy !== "function") return;

  let econ = null;
  let isOnTurn = true;
  let showUnavailable = false;
  let activeTurnEconomy = null;

  if (profile.isCompanion) {
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (!ownerInfo || !ownerPc || !ownerPc.active) return;
    const compEntry = (ownerPc.companions && ownerPc.companions[ownerInfo.compId]) || {
      turnEconomy: typeof createDefaultTurnEconomy === "function" ? createDefaultTurnEconomy(Boolean(session.reactionUsed)) : null
    };
    activeTurnEconomy = compEntry.turnEconomy;
    econ = resolveActorTurnEconomy(profile, session, compEntry.turnEconomy, { turnStamp: "pc:" + ownerPc.turnSeq });
    isOnTurn = ownerPc.phase !== "betweenTurns";
    showUnavailable = Boolean(ownerPc.showUnavailable);
  } else {
    const pc = session.playerCombat;
    if (!pc || !pc.active) return;
    activeTurnEconomy = pc.turnEconomy;
    econ = resolveActorTurnEconomy(profile, session, pc.turnEconomy, { turnStamp: "pc:" + pc.turnSeq });
    isOnTurn = pc.phase !== "betweenTurns";
    showUnavailable = Boolean(pc.showUnavailable);
  }
  if (!econ) return;

  const onlyLeveledActionPowers = Boolean(econ.bonusPowerCast && _playerInitHasOnlyLeveledActionPowers(profile, session));
  const anySpecialRx = Boolean(econ.anySpecialReactionAvailable || (Array.isArray(econ.specialReactionPools) && econ.specialReactionPools.some(p => p.available)));
  let oiHasFreeRule = false;
  if (typeof resolveObjectInteractions === "function" && activeTurnEconomy) {
    try {
      const oi = resolveObjectInteractions(profile, session, activeTurnEconomy);
      oiHasFreeRule = Boolean(oi && (oi.freeRuleAvailable || (Array.isArray(oi.options) && oi.options.some(o => o.free && !o.used))));
    } catch (_) { oiHasFreeRule = false; }
  }
  const oiFullySpent = Boolean(econ.objectInteractionUsed && !econ.canAction && !econ.canBonus && !oiHasFreeRule);

  const applyZone = (zone, evaluateRow, emptyCueText) => {
    if (!zone) return;
    const rows = _playerInitActionZoneRows(zone);
    if (!rows.length) return;
    let visibleCount = 0;
    for (const row of rows) {
      if (_playerInitRowHasAlwaysVisibleControl(row)) {
        row.hidden = false;
        visibleCount++;
        continue;
      }
      const res = evaluateRow(row);
      const reason = typeof res === "string" ? res : "";
      if (!reason) {
        row.hidden = false;
        visibleCount++;
        if (res && res.pill) _playerInitAppendReqPill(row, res.pill);
        continue;
      }
      row.dataset.turnUnavailableReason = reason;
      if (showUnavailable) {
        row.hidden = false;
        row.classList.add("is-turn-unavailable");
        _playerInitAppendReqPill(row, reason);
        visibleCount++;
      } else {
        row.hidden = true;
      }
    }
    if (!showUnavailable && visibleCount === 0 && emptyCueText) {
      const cue = document.createElement("div");
      cue.className = "muted";
      cue.dataset.playerInitEmptyCue = "true";
      cue.textContent = emptyCueText;
      zone.append(cue);
    }
  };

  applyZone(action, row => {
    if (!isOnTurn) return "Off-turn";
    if (!econ.canAction && !econ.canContinueAttackAction) return "Action spent";
    if (!econ.canAction && econ.canContinueAttackAction) {
      return _playerInitIsWeaponOrAttackRow(row, econ) ? "" : "Action spent";
    }
    if (econ.bonusPowerCast && _playerInitIsPowerCastRow(row)) {
      return onlyLeveledActionPowers ? "Bonus power cast" : { pill: "At-will only" };
    }
    return "";
  }, isOnTurn ? "Action spent" : "Off-turn");

  applyZone(bonus, () => {
    if (!isOnTurn) return "Off-turn";
    if (!econ.canBonus) return "Bonus spent";
    return "";
  }, isOnTurn ? "Bonus spent" : "Off-turn");

  applyZone(reaction, () => {
    if (!econ.canReaction && !anySpecialRx) return "Reaction used";
    return "";
  }, "Reaction used");

  applyZone(free, row => {
    if (_playerInitIsObjectInteractionRow(row)) {
      if (!isOnTurn) return "Off-turn";
      if (oiFullySpent) return "OI used";
    }
    return "";
  }, "");

  if (freeWrap && free) {
    freeWrap.hidden = !Array.from(free.children).some(el => !el.hidden);
  }
}

function createPlayerStandardActionExecuteContext(profile, session) {
if (!profile || !session) return null;
if (typeof resolveActorTurnEconomy !== "function" || typeof spendActorTurnSlotPure !== "function") return null;
const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
const isComp = Boolean(profile.isCompanion);
const compOwner = isComp ? _playerInitFindCompanionOwner(profile, session) : null;
const initPc = isComp ? compOwner?.session?.playerCombat : session?.playerCombat;
if (!initPc?.active) return null;
const runCompStdAction = (label, spendZone, stdSlot, addDodging = false) => {
  const fn = () => update(label, ownerNext => {
    if (!ownerNext.playerCombat?.active) return;
    ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
    const prev = ownerNext.playerCombat.companions[compOwner.compId] || {
      hasActedInCombat: false,
      turnEconomy: createDefaultTurnEconomy(false)
    };
    const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
    const r0 = resolveActorTurnEconomy(profile, session, prev.turnEconomy, { turnStamp: stamp });
    let nextTe = spendActorTurnSlotPure(prev.turnEconomy, spendZone, {
      attacksPerAction: r0?.attacksPerAction || 1,
      reactionsPerRound: r0?.reactionsPerRound || 1,
      turnStamp: stamp
    }).turnEconomy;
    if (stdSlot) nextTe = spendActorTurnSlotPure(nextTe, stdSlot, { turnStamp: stamp }).turnEconomy;
    ownerNext.playerCombat.companions[compOwner.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
    if (addDodging && Array.isArray(ownerNext.companions)) {
      const cObj = ownerNext.companions.find(c => c && String(c.id) === compOwner.compId);
      if (cObj) {
        const eNow = resolveActorTurnEconomy(profile, cObj, nextTe, { turnStamp: stamp });
        if (!eNow.dodgeSuppressed) {
          cObj.effects = Array.isArray(cObj.effects) ? cObj.effects : [];
          if (!cObj.effects.some(e => e && normalizeName(e.name) === "dodging")) {
            cObj.effects.push(conditionEntry("Dodging", 1, false, {
              id: newID(),
              note: "Attacks against you have disadvantage; Dexterity saves have advantage until start of next turn.",
              persistent: false,
              durationSpec: { anchor: "startOfOwnNextTurn" },
              remainingRounds: 1
            }));
          }
        }
      }
    }
  });
  if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
  else fn();
  if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
};
return {
isGmMode: false,
isPlayerInitiative: true,
getActorName() { return String(profile?.name || ""); },
getActions(zone = "action") {
const liveOwner = isComp ? _playerInitFindCompanionOwner(profile, session) : null;
const pc = isComp ? liveOwner?.session?.playerCombat : session?.playerCombat;
if (!pc?.active) return [];
const isOnTurn = pc.phase !== "betweenTurns";
const activeTe = isComp
  ? ((pc.companions && pc.companions[liveOwner.compId]?.turnEconomy) || createDefaultTurnEconomy(Boolean(session.reactionUsed)))
  : pc.turnEconomy;
const econ = resolveActorTurnEconomy(profile, session, activeTe, { turnStamp: "pc:" + (Number(pc.turnSeq) || 1) });
const info = typeof resolveActionEconomyInfo === "function" ? resolveActionEconomyInfo(profile, session) : null;
const bonusUpgrades = new Set();
for (const bi of (Array.isArray(info?.bonus) ? info.bonus : [])) {
if (bi && bi.upgradedZone) {
const k = String(bi.id || bi.name || "").trim().toLowerCase();
if (k) bonusUpgrades.add(k);
}
}
for (const bu of (Array.isArray(info?.bonusUpgrades) ? info.bonusUpgrades : [])) {
const k = String(bu?.id || bu?.action || bu?.name || bu || "").trim().toLowerCase();
if (k) bonusUpgrades.add(k);
}
const isHiddenNow = (session.effects || []).some(e => e && normalizeName(e.name) === "hidden");
const baseDefs = [
{ id: "dash", name: "Dash", active: Boolean(econ.dashed), activeLabel: "Dashed" },
{ id: "disengage", name: "Disengage", active: Boolean(econ.disengaged), activeLabel: "Disengaged" },
{ id: "dodge", name: "Dodge", active: Boolean(econ.dodging && !econ.dodgeSuppressed), activeLabel: "Dodging", suppressed: Boolean(econ.dodgeSuppressed), suppressedReason: "Dodge suppressed (incapacitated or speed 0)" },
{ id: "help", name: "Help", active: false },
{ id: "hide", name: "Hide", active: isHiddenNow, activeLabel: "Hidden" },
{ id: "search", name: "Search", active: false }
];
const list = zone === "bonus" ? baseDefs.filter(d => bonusUpgrades.has(d.id)) : baseDefs;
return list.map(d => {
let allowed = true;
let tooltip = "";
if (!isOnTurn) {
allowed = false;
tooltip = "Not your turn";
} else if (econ.lockedOut) {
allowed = false;
tooltip = (econ.lockCondition || "Incapacitated") + " — actions locked";
} else if (zone === "bonus" && !econ.canBonus) {
allowed = false;
tooltip = econ.bonusBlockedByShocked ? "Shocked — Action already spent" : "Bonus action already spent";
} else if (zone === "action" && !econ.canAction) {
allowed = false;
tooltip = econ.actionBlockedByShocked ? "Shocked — Bonus action already spent" : "Action already spent";
} else if (d.suppressed) {
allowed = false;
tooltip = d.suppressedReason || "Unavailable";
}
return {
...d,
effectiveZone: zone,
allowed,
tooltip,
upgradeBadge: (zone === "action" && bonusUpgrades.has(d.id)) ? "Bonus" : ""
};
});
},
executeAction(actionId, execOpts = {}) {
const spendZone = execOpts.zone === "bonus" ? "bonus" : "action";
const zoneLabel = spendZone === "bonus" ? "Bonus Action" : "Action";
if (actionId === "hide") {
openHideAttemptDialog({
trigger: execOpts.trigger || null,
profile,
session,
surfaceCtx: activeSurface || undefined,
title: "Hide",
zoneLabel: spendZone === "bonus" ? "Bonus action" : "Action",
zone: spendZone
});
return { ok: true, delegated: "hide" };
}
if (actionId === "dash") {
if (isComp) {
  runCompStdAction("Companion Dash (" + zoneLabel + " — movement doubled)", spendZone, "dash", false);
} else {
  update("Dash (" + zoneLabel + " — movement doubled)", (next, prof) => {
    if (!next.playerCombat?.active) return;
    consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
    next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "dash").turnEconomy;
  });
}
return { ok: true, actionId: "dash", zoneSpent: spendZone };
}
if (actionId === "disengage") {
if (isComp) {
  runCompStdAction("Companion Disengage (" + zoneLabel + ")", spendZone, "disengage", false);
} else {
  update("Disengage (" + zoneLabel + ")", (next, prof) => {
    if (!next.playerCombat?.active) return;
    consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
    next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "disengage").turnEconomy;
  });
}
return { ok: true, actionId: "disengage", zoneSpent: spendZone };
}
if (actionId === "dodge") {
if (isComp) {
  runCompStdAction("Companion Dodge (" + zoneLabel + ")", spendZone, "dodge", true);
} else {
  update("Dodge (" + zoneLabel + ")", (next, prof) => {
    if (!next.playerCombat?.active) return;
    consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
    next.playerCombat.turnEconomy = spendActorTurnSlotPure(next.playerCombat.turnEconomy, "dodge").turnEconomy;
    const eNow = resolveActorTurnEconomy(prof || profile, next, next.playerCombat.turnEconomy, { turnStamp: "pc:" + (Number(next.playerCombat.turnSeq) || 1) });
    if (!eNow.dodgeSuppressed) {
      next.effects = Array.isArray(next.effects) ? next.effects : [];
      if (!next.effects.some(e => e && normalizeName(e.name) === "dodging")) {
        next.effects.push(conditionEntry("Dodging", 1, false, {
          id: newID(),
          note: "Attacks against you have disadvantage; Dexterity saves have advantage until start of next turn.",
          persistent: false,
          durationSpec: { anchor: "startOfOwnNextTurn" },
          remainingRounds: 1
        }));
      }
    }
  });
}
return { ok: true, actionId: "dodge", zoneSpent: spendZone };
}
if (actionId === "help" || actionId === "search") {
const label = actionId === "help" ? "Help" : "Search";
if (isComp) {
  runCompStdAction("Companion " + label + " (" + zoneLabel + ")", spendZone, "", false);
} else {
  update(label + " (" + zoneLabel + ")", (next, prof) => {
    if (!next.playerCombat?.active) return;
    consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
  });
}
return { ok: true, actionId, zoneSpent: spendZone };
}
return null;
}
};
}

