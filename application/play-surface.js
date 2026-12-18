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
  const { isMainSheet, canMutate, onActionSurge, onSwitchMultiattackBranch, onOpenReadyAction, onTriggerReadied } = opts;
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

  // 6b. Ready Action & Trigger Readied controls (Pass M7p.49c — mirrors #gmReadyActionBtn / #gmEconTriggerReadiedBtn)
  const readied = econ?.readiedAction || null;
  if (readied) {
    if (canMutate && econ?.canReaction && typeof onTriggerReadied === "function") {
      const trigBtn = document.createElement("button");
      trigBtn.type = "button";
      setId(trigBtn, "playerEconTriggerReadiedBtn");
      trigBtn.className = "gmEconSlotBtn is-readied";
      trigBtn.dataset.playerEconReadiedTrigger = "true";
      trigBtn.textContent = "Trigger Readied (" + (readied.actionName || "Action") + ")";
      trigBtn.addEventListener("click", ev => onTriggerReadied(readied, ev.currentTarget));
      frag.append(trigBtn);
    } else {
      const rPill = document.createElement("span");
      setId(rPill, "playerEconTriggerReadiedBtn");
      rPill.className = "gmEconStatusPill is-spent";
      rPill.dataset.playerEconReadiedTrigger = "true";
      rPill.dataset.playerReadiedStatus = "true";
      rPill.textContent = "Readied: " + (readied.actionName || "Action");
      frag.append(rPill);
    }
  } else if (canMutate && econ?.canAction && typeof onOpenReadyAction === "function") {
    const readyBtn = document.createElement("button");
    readyBtn.type = "button";
    setId(readyBtn, "playerReadyActionBtn");
    readyBtn.className = "gmEconSlotBtn gmReadyBtn";
    readyBtn.dataset.playerReadyAction = "true";
    readyBtn.textContent = "Ready";
    readyBtn.addEventListener("click", ev => onOpenReadyAction(ev.currentTarget));
    frag.append(readyBtn);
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

function _playerInitApplyReadiedInTx(profile, nextSess, te, readied, turnStamp) {
  if (!readied) return;
  if (readied.kind === "standard") {
    const stdId = String(readied.standardActionId || "").trim().toLowerCase();
    if ((stdId === "dash" || stdId === "disengage" || stdId === "dodge") && typeof spendActorTurnSlotPure === "function") {
      spendActorTurnSlotPure(te, stdId, { mutateInPlace: true, turnStamp });
    }
    if (stdId === "dodge" && typeof resolveActorTurnEconomy === "function" && typeof conditionEntry === "function") {
      const eNow = resolveActorTurnEconomy(profile, nextSess, te, { turnStamp });
      if (!eNow.dodgeSuppressed) {
        nextSess.effects = Array.isArray(nextSess.effects) ? nextSess.effects : [];
        if (!nextSess.effects.some(e => e && normalizeName(e.name) === "dodging")) {
          nextSess.effects.push(conditionEntry("Dodging", 1, false, {
            id: typeof newID === "function" ? newID() : ("dodging-" + Date.now()),
            note: "Attacks against you have disadvantage; Dexterity saves have advantage until start of next turn.",
            persistent: false,
            durationSpec: { anchor: "startOfOwnNextTurn" },
            remainingRounds: 1
          }));
        }
      }
    }
  } else if (readied.kind === "actionGrant" && typeof resolveResourceEffects === "function") {
    const rEff = resolveResourceEffects(profile, nextSess);
    const grants = Array.isArray(rEff?.actionGrants) ? rEff.actionGrants : [];
    const targetKey = typeof normalizeName === "function"
      ? normalizeName(readied.actionGrantName || readied.actionName || "")
      : String(readied.actionGrantName || readied.actionName || "").trim().toLowerCase();
    const ag = grants.find(g => g && (
      (readied.actionGrantId && String(g.id || "") === String(readied.actionGrantId)) ||
      ((typeof normalizeName === "function" ? normalizeName(g.name) : String(g.name || "").toLowerCase()) === targetKey)
    ));
    if (ag) {
      const resId = String(ag.resourceId || ag.cost?.resourceId || "").trim();
      if (resId) {
        const amt = Math.max(1, Number(ag.cost?.amount) || 1);
        nextSess.spent = nextSess.spent || {};
        nextSess.spent[resId] = (Number(nextSess.spent[resId]) || 0) + amt;
      }
      if (ag.toggleEffect?.name && typeof applyToggleEffectGrant === "function") {
        applyToggleEffectGrant(nextSess, ag, { profile, fallbackTitle: ag.name });
      }
    }
  }
}

function _playerInitLaunchReadiedAction(readied, triggerBtn, liveProfile, liveSession, activeSurface, isComp = false) {
  if (!readied || !liveProfile || !liveSession) return;
  if (readied.kind === "weapon" && typeof openWeaponAttack === "function") {
    const raging = typeof isRaging === "function" ? isRaging(liveSession) : false;
    let item = null;
    let stats = null;
    if (readied.isUnarmed || readied.weaponId === "unarmed") {
      item = { id: "unarmed", name: "Unarmed strike", unarmed: true };
      stats = typeof unarmedWeaponStats === "function" ? unarmedWeaponStats(liveProfile, raging, liveSession) : null;
    } else if (readied.statblockActionName && Array.isArray(liveProfile.statblock?.actions)) {
      const sbAct = liveProfile.statblock.actions.find(a => a && a.name === readied.statblockActionName);
      if (sbAct && typeof buildStatblockWeaponAttackStats === "function") {
        item = { id: "sb:" + sbAct.name, name: sbAct.name, isStatblockAttack: true, statblockAction: sbAct };
        stats = buildStatblockWeaponAttackStats(sbAct, liveProfile, liveSession);
      }
    } else {
      const targetName = typeof normalizeName === "function" ? normalizeName(readied.weaponName || readied.actionName) : String(readied.weaponName || readied.actionName || "").toLowerCase();
      const eq = (liveSession.equipped || []).find(g => g && g.equipped && (
        (readied.weaponId && g.id === readied.weaponId) ||
        ((typeof normalizeName === "function" ? normalizeName(g.name) : String(g.name || "").toLowerCase()) === targetName)
      ));
      if (eq && typeof weaponStats === "function") {
        item = eq;
        stats = weaponStats(liveProfile, eq, raging, liveSession);
      } else if (typeof resolveConjuredWeapons === "function") {
        const cw = (resolveConjuredWeapons(liveProfile, liveSession) || []).find(c => c && (
          (readied.weaponId && c.id === readied.weaponId) ||
          ((typeof normalizeName === "function" ? normalizeName(c.name) : String(c.name || "").toLowerCase()) === targetName)
        ));
        if (cw?.item && cw?.stats) { item = cw.item; stats = cw.stats; }
      }
    }
    if (!item || !stats) {
      item = { id: "unarmed", name: "Unarmed strike", unarmed: true };
      stats = typeof unarmedWeaponStats === "function" ? unarmedWeaponStats(liveProfile, raging, liveSession) : null;
    }
    if (item && stats) {
      openWeaponAttack(triggerBtn || null, liveProfile, liveSession, item, stats, "reaction", false, {
        skipTurnSlotSpend: true,
        readiedRelease: true,
        readiedTrigger: String(readied.trigger || "").trim(),
        sourceLabel: "Readied · single attack"
      });
    }
    return;
  }
  if (readied.kind === "power" && typeof openCastChooser === "function") {
    const castOpts = {
      readiedRelease: true,
      lockedLevel: Math.max(0, Math.trunc(Number(readied.castLevel) || 0)),
      powerPreSpent: true,
      skipTurnSlotSpend: true,
      readiedTrigger: String(readied.trigger || "").trim()
    };
    if (isComp && activeSurface?.hostAdapter?.castActorAdapter) {
      castOpts.actorAdapter = activeSurface.hostAdapter.castActorAdapter;
    }
    openCastChooser("Reaction", triggerBtn || null, readied.powerName || readied.actionName || "", castOpts);
    return;
  }
  if (readied.kind === "standard") {
    const stdId = String(readied.standardActionId || "").trim().toLowerCase();
    if (stdId === "hide" && typeof openHideAttemptDialog === "function") {
      openHideAttemptDialog({
        trigger: triggerBtn || null,
        profile: liveProfile,
        session: liveSession,
        surfaceCtx: activeSurface || undefined,
        title: "Hide (Readied)",
        zoneLabel: "Reaction",
        zone: "reaction"
      });
    } else if (stdId === "use-object" && typeof openObjectInteractionDialog === "function") {
      openObjectInteractionDialog(triggerBtn || null, liveProfile, liveSession, { surfaceCtx: activeSurface || undefined });
    }
  }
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
      },
      onOpenReadyAction: triggerBtn => {
        if (typeof openReadyActionDialog !== "function" || typeof setActorReadiedActionPure !== "function") return;
        openReadyActionDialog({
          profile,
          session,
          turnEconomy: compEntry.turnEconomy,
          trigger: triggerBtn,
          surfaceCtx: activeSurface,
          onCommit: spec => {
            let readyRes = null;
            runCompUpdate("Companion readied " + (spec.actionName || "Action"), (prevTe, ownerNext) => {
              const cObj = Array.isArray(ownerNext.companions)
                ? ownerNext.companions.find(c => c && String(c.id) === ownerInfo.compId)
                : null;
              readyRes = setActorReadiedActionPure(profile, cObj || session, prevTe, spec, {
                mutateInPlace: true,
                syncPlayerCombat: false,
                round: ownerNext.playerCombat.round
              });
              return readyRes.ok ? readyRes.turnEconomy : null;
            });
            if (readyRes && !readyRes.ok && typeof notice !== "undefined") {
              notice = readyRes.blockedReason || "Could not ready companion action.";
              if (typeof renderFeedback === "function") renderFeedback();
            }
          }
        });
      },
      onTriggerReadied: (readiedObj, triggerBtn) => {
        if (typeof triggerActorReadiedActionPure !== "function") return;
        let trigRes = null;
        runCompUpdate("Companion triggered readied " + (readiedObj.actionName || "Action"), (prevTe, ownerNext) => {
          const cObj = Array.isArray(ownerNext.companions)
            ? ownerNext.companions.find(c => c && String(c.id) === ownerInfo.compId)
            : null;
          const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
          trigRes = triggerActorReadiedActionPure(profile, cObj || session, prevTe, {
            mutateInPlace: true,
            syncPlayerCombat: false,
            turnStamp: stamp
          });
          if (trigRes.ok && cObj) {
            _playerInitApplyReadiedInTx(profile, cObj, trigRes.turnEconomy, trigRes.readiedAction || readiedObj, stamp);
            return trigRes.turnEconomy;
          }
          if (trigRes.reason === "readied-power-concentration-lost") return trigRes.turnEconomy;
          return null;
        });
        if (trigRes && !trigRes.ok) {
          if (typeof notice !== "undefined") {
            notice = trigRes.blockedReason || "Could not trigger readied action.";
            if (typeof renderFeedback === "function") renderFeedback();
          }
          return;
        }
        if (trigRes && trigRes.ok) {
          const liveActor = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
          _playerInitLaunchReadiedAction(
            trigRes.readiedAction || readiedObj,
            triggerBtn,
            liveActor?.profile || profile,
            liveActor?.session || session,
            activeSurface,
            true
          );
        }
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
    },
    onOpenReadyAction: triggerBtn => {
      if (typeof openReadyActionDialog !== "function" || typeof setActorReadiedActionPure !== "function") return;
      openReadyActionDialog({
        profile,
        session,
        turnEconomy: pc.turnEconomy,
        trigger: triggerBtn,
        surfaceCtx: activeSurface,
        onCommit: spec => {
          let readyRes = null;
          update("Readied " + (spec.actionName || "Action"), (next, prof) => {
            if (!next.playerCombat?.active) return;
            readyRes = setActorReadiedActionPure(prof || profile, next, next.playerCombat.turnEconomy, spec, {
              mutateInPlace: true,
              round: next.playerCombat.round
            });
          });
          if (readyRes && !readyRes.ok && typeof notice !== "undefined") {
            notice = readyRes.blockedReason || "Could not ready action.";
            if (typeof renderFeedback === "function") renderFeedback();
          }
        }
      });
    },
    onTriggerReadied: (readiedObj, triggerBtn) => {
      if (typeof triggerActorReadiedActionPure !== "function") return;
      let trigRes = null;
      const actionLabel = readiedObj.actionName || "Action";
      update("Triggered Readied: " + actionLabel, (next, prof) => {
        if (!next.playerCombat?.active) return;
        const stamp = "pc:" + (Number(next.playerCombat.turnSeq) || 1);
        trigRes = triggerActorReadiedActionPure(prof || profile, next, next.playerCombat.turnEconomy, {
          mutateInPlace: true,
          turnStamp: stamp
        });
        if (trigRes.ok) {
          _playerInitApplyReadiedInTx(prof || profile, next, trigRes.turnEconomy, trigRes.readiedAction || readiedObj, stamp);
        }
      });
      if (trigRes && !trigRes.ok) {
        if (typeof notice !== "undefined") {
          notice = trigRes.blockedReason || "Could not trigger readied action.";
          if (typeof renderFeedback === "function") renderFeedback();
        }
        return;
      }
      if (trigRes && trigRes.ok) {
        const liveChar = typeof currentCharacter === "function" ? currentCharacter() : null;
        _playerInitLaunchReadiedAction(
          trigRes.readiedAction || readiedObj,
          triggerBtn,
          liveChar?.profile || profile,
          liveChar?.session || session,
          activeSurface,
          false
        );
      }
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
const skipSlotSpend = Boolean(execOpts.skipSlotSpend);
const spendZone = execOpts.zone === "bonus" ? "bonus" : "action";
const zoneLabel = skipSlotSpend ? "Reaction" : (spendZone === "bonus" ? "Bonus Action" : "Action");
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
    if (!skipSlotSpend) consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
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
    if (!skipSlotSpend) consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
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
    if (!skipSlotSpend) consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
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
    if (!skipSlotSpend) consumePlayerCombatSlotIfActive(next, prof || profile, spendZone);
  });
}
return { ok: true, actionId, zoneSpent: spendZone };
}
return null;
}
};
}


/* Shared Ready Action Dialog (#readyActionDialog — Pass M7p.49c / M7p.49d) */
function openReadyActionDialogImpl(opts = {}) {
  if (typeof document === "undefined" || typeof createModalFrame !== "function") return null;
  const existing = document.getElementById("readyActionDialog");
  if (existing && existing.open) return existing;
  if (existing) existing.remove();

  const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
  const liveActor = (typeof resolvePlaySurfaceActor === "function" && (!opts.profile || !opts.session))
    ? resolvePlaySurfaceActor(opts.profile || null, opts.session || null)
    : null;
  const profile = opts.profile || liveActor?.profile || (typeof currentCharacter === "function" ? currentCharacter()?.profile : null);
  const session = opts.session || liveActor?.session || (typeof currentCharacter === "function" ? currentCharacter()?.session : null);
  if (!profile || !session) return null;

  const trigger = opts.trigger || null;
  const { dialog, form, body, cancel, confirm } = createModalFrame("Ready an Action", trigger, { size: "reading" });
  dialog.id = "readyActionDialog";
  dialog.dataset.modalKind = "readyAction";
  if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
    bindDialogPlaySurfaceContext(dialog, activeSurf);
  }

  const mkEl = (parent, tag, cls = "", txt = "") => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt) el.textContent = txt;
    if (parent) parent.appendChild(el);
    return el;
  };

  // 1. Collect Weapons (equipped + conjured + statblock attacks + Unarmed strike)
  const weaponOptions = [];
  const isSb = Boolean(typeof isStatblockProfile === "function" && isStatblockProfile(profile));
  const raging = typeof isRaging === "function" ? isRaging(session) : false;
  if (isSb && Array.isArray(profile.statblock?.actions)) {
    for (const act of profile.statblock.actions) {
      if (!act || !act.name || !act.attack) continue;
      const toHit = Number.isFinite(Number(act.attack.toHit)) ? ("+" + Number(act.attack.toHit) + " to hit") : "";
      const dmg = Array.isArray(act.attack.hits) && act.attack.hits.length
        ? act.attack.hits.map(h => [h.formula, h.type].filter(Boolean).join(" ")).join(" + ")
        : "";
      weaponOptions.push({
        key: "weapon:sb:" + act.name,
        kind: "weapon",
        actionName: act.name,
        weaponName: act.name,
        statblockActionName: act.name,
        summary: [toHit, dmg].filter(Boolean).join(" · ") || "Single weapon attack",
        badge: "Single attack",
        disabled: false,
        disabledReason: ""
      });
    }
  } else {
    const seenWep = new Set();
    for (const it of (Array.isArray(session.equipped) ? session.equipped : [])) {
      if (!it || !it.equipped) continue;
      const rule = typeof itemRule === "function" ? itemRule(it.name, it) : null;
      if (typeof equipmentGroup === "function" && equipmentGroup(rule) !== "weapon") continue;
      const st = typeof weaponStats === "function" ? weaponStats(profile, it, raging, session) : null;
      if (!st) continue;
      const key = "weapon:" + (it.id || it.name);
      if (seenWep.has(key)) continue;
      seenWep.add(key);
      const hitStr = typeof _weaponToHitDisplay === "function" ? (_weaponToHitDisplay(st) + " to hit") : "";
      const dmgStr = typeof damageNotation === "function" ? damageNotation(st) : "";
      weaponOptions.push({
        key,
        kind: "weapon",
        actionName: it.name,
        weaponId: it.id || "",
        weaponName: it.name,
        itemRef: it,
        summary: [hitStr, dmgStr].filter(Boolean).join(" · ") || "Single weapon attack",
        badge: st.ranged ? "Ranged · 1 atk" : "Melee · 1 atk",
        disabled: false,
        disabledReason: ""
      });
    }
    if (typeof resolveConjuredWeapons === "function") {
      for (const cw of (resolveConjuredWeapons(profile, session) || [])) {
        if (!cw?.item || !cw?.stats) continue;
        const key = "weapon:conj:" + (cw.id || cw.name);
        if (seenWep.has(key)) continue;
        seenWep.add(key);
        const hitStr = typeof _weaponToHitDisplay === "function" ? (_weaponToHitDisplay(cw.stats) + " to hit") : "";
        const dmgStr = typeof damageNotation === "function" ? damageNotation(cw.stats) : "";
        weaponOptions.push({
          key,
          kind: "weapon",
          actionName: cw.name,
          weaponId: cw.id || "",
          weaponName: cw.name,
          itemRef: cw.item,
          summary: [hitStr, dmgStr].filter(Boolean).join(" · ") || "Single weapon attack",
          badge: "Conjured · 1 atk",
          disabled: false,
          disabledReason: ""
        });
      }
    }
  }
  const unarmedSt = typeof unarmedWeaponStats === "function" ? unarmedWeaponStats(profile, raging, session) : null;
  const unarmedHit = unarmedSt && typeof _weaponToHitDisplay === "function" ? (_weaponToHitDisplay(unarmedSt) + " to hit") : "";
  const unarmedDmg = unarmedSt && typeof damageNotation === "function" ? damageNotation(unarmedSt) : "1 + STR kinetic";
  weaponOptions.push({
    key: "weapon:unarmed",
    kind: "weapon",
    actionName: "Unarmed strike",
    weaponId: "unarmed",
    weaponName: "Unarmed strike",
    isUnarmed: true,
    summary: [unarmedHit, unarmedDmg].filter(Boolean).join(" · "),
    badge: "Melee · 1 atk",
    disabled: false,
    disabledReason: ""
  });

  // 2. Collect 1-Action Powers
  const powerOptions = [];
  if (typeof knownPowerRecords === "function") {
    const allPowers = knownPowerRecords(profile, "", session) || [];
    const oneActionPowers = allPowers.filter(pw => {
      if (!pw || !pw.name) return false;
      if (typeof isAttackActionRiderPower === "function" && isAttackActionRiderPower(pw)) return false;
      if (typeof isLongerCastingPeriod === "function" && isLongerCastingPeriod(pw)) return false;
      if (typeof powerMatchesCastingPeriod === "function") return powerMatchesCastingPeriod(pw, "Action");
      return String(pw.castingPeriod || "").trim().toLowerCase() === "action";
    });
    for (const pw of oneActionPowers) {
      const rawCastOpts = typeof powerCastOptions === "function" ? powerCastOptions(profile, session, pw) : [];
      const levelChoices = [];
      const seenLvls = new Set();
      for (const co of rawCastOpts) {
        if (!co || co.freeCastId) continue;
        const lvl = Math.max(0, Math.trunc(Number(co.level) || 0));
        if (seenLvls.has(lvl)) continue;
        seenLvls.add(lvl);
        levelChoices.push({
          level: lvl,
          cost: Math.max(0, Math.trunc(Number(co.cost) || 0)),
          disabled: Boolean(co.disabled),
          reason: String(co.reason || "")
        });
      }
      if (!levelChoices.length) {
        const baseLvl = Math.max(0, Math.trunc(Number(pw.level) || 0));
        levelChoices.push({
          level: baseLvl,
          cost: baseLvl > 0 ? (baseLvl + 1) : 0,
          disabled: false,
          reason: ""
        });
      }
      const firstUsable = levelChoices.find(c => !c.disabled) || levelChoices[0];
      const anyAffordable = levelChoices.some(c => !c.disabled);
      const compact = typeof formatPowerCompactSummary === "function" ? formatPowerCompactSummary(pw, null, profile, session) : "";
      powerOptions.push({
        key: "power:" + pw.name,
        kind: "power",
        isPower: true,
        actionName: pw.name,
        powerName: pw.name,
        powerRef: pw,
        powerType: String(pw.type || "Force"),
        castingPeriod: String(pw.castingPeriod || "Action"),
        powerRequiresConcentration: Boolean(pw.concentration),
        levelChoices,
        selectedLevel: firstUsable.level,
        selectedCost: firstUsable.cost,
        summary: compact || ((pw.type || "Power") + (pw.level ? (" · Level " + pw.level) : " · At-will")),
        badge: pw.concentration ? (pw.type + " · Conc.") : (pw.type || "Power"),
        disabled: !anyAffordable,
        disabledReason: anyAffordable ? "" : (firstUsable.reason || "Insufficient power points")
      });
    }
  }

  // 3. Collect usable 1-action feature actionGrants
  const grantOptions = [];
  if (typeof resolveResourceEffects === "function") {
    const rEff = resolveResourceEffects(profile, session);
    const grants = Array.isArray(rEff?.actionGrants) ? rEff.actionGrants : [];
    const resources = typeof characterResources === "function" ? characterResources(profile, session) : [];
    const seenGrants = new Set();
    for (const ag of grants) {
      if (!ag || !ag.name) continue;
      const zone = String(ag.zone || ag.actionZone || "action").trim().toLowerCase();
      if (zone !== "action") continue;
      const norm = typeof normalizeName === "function" ? normalizeName(ag.name) : ag.name.toLowerCase();
      if (seenGrants.has(norm)) continue;
      seenGrants.add(norm);
      const resId = String(ag.resourceId || ag.cost?.resourceId || "").trim();
      const linked = resId ? resources.find(r => r && r.id === resId) : null;
      const depleted = Boolean(linked && Number(linked.value) <= 0);
      grantOptions.push({
        key: "actionGrant:" + (ag.id || norm),
        kind: "actionGrant",
        actionName: ag.name,
        actionGrantId: String(ag.id || norm),
        actionGrantName: ag.name,
        grantRef: ag,
        summary: String(ag.summary || ag.selfNote || ag.note || "1-action feature").trim(),
        badge: linked ? (linked.value + "/" + linked.max + " left") : "Feature",
        disabled: depleted,
        disabledReason: depleted ? "No uses remaining" : ""
      });
    }
  }

  // 4. Standard Actions (SW5e Player's Handbook Ch. 9 — excluding Ready itself)
  const econNow = (opts.turnEconomy && typeof resolveActorTurnEconomy === "function")
    ? resolveActorTurnEconomy(profile, session, opts.turnEconomy)
    : null;
  const effWalkSpeed = Number.isFinite(Number(econNow?.movement?.walk))
    ? Math.max(0, Math.trunc(Number(econNow.movement.walk)))
    : (typeof effectiveSpeed === "function" ? Math.max(0, Math.trunc(Number(effectiveSpeed(profile, session)?.walk ?? 30))) : 30);
  const standardOptions = [
    { id: "dash", name: "Dash", summary: "Double your remaining movement speed when triggered.", fullRuleText: "When you take the Dash action, you gain extra movement for the current turn. The increase equals your speed, after applying any modifiers." },
    { id: "disengage", name: "Disengage", summary: "Your movement doesn't provoke opportunity attacks for the rest of the turn.", fullRuleText: "If you take the Disengage action, your movement doesn't provoke opportunity attacks for the rest of the turn." },
    { id: "dodge", name: "Dodge", summary: "Attacks against you have disadvantage; Dexterity saves have advantage until start of next turn.", fullRuleText: "Until the start of your next turn, any attack roll made against you has disadvantage if you can see the attacker, and you make Dexterity saving throws with advantage. You lose this benefit if you are incapacitated or if your speed drops to 0.", disabled: Boolean(econNow?.dodgeSuppressed), disabledReason: "Dodge suppressed (incapacitated or speed 0)" },
    { id: "guard", name: "Guard", summary: "Defend an ally within 5 ft: attacks against them have disadvantage, and you can intercept a hit (max damage).", fullRuleText: "You can defend an ally within 5 feet of you. Until the start of your next turn, any attack roll made against the guarded ally has disadvantage if you can see the attacker, as long as the ally is within 5 feet of you. Additionally, if an attack would hit the guarded ally, you can instead have it hit you (no action required). If you do so, the attacker chooses the maximum amount of damage instead of rolling." },
    { id: "help", name: "Help", summary: "Grant an ally advantage on their next ability check or attack roll against a target within 5 ft.", fullRuleText: "You can lend your aid to another creature in the completion of a task. The ally you aid gains advantage on the next ability check it makes to perform the task, or on the next attack roll against a target within 5 feet of you." },
    { id: "hide", name: "Hide", summary: "Make a Dexterity (Stealth) check to attempt to become Hidden.", fullRuleText: "When you take the Hide action, you make a Dexterity (Stealth) check in an attempt to hide, following the rules for hiding." },
    { id: "move", name: "Move (" + effWalkSpeed + " ft)", summary: "Move up to your speed (" + effWalkSpeed + " ft) in response to the trigger.", fullRuleText: "SW5e Player's Handbook Ch. 9 (Ready): Choose to move up to your speed in response to your perceivable trigger using your reaction.", disabled: effWalkSpeed <= 0, disabledReason: "Speed is 0 ft" },
    { id: "search", name: "Search", summary: "Devote attention to finding something (Perception or Investigation).", fullRuleText: "When you take the Search action, you devote your attention to finding something. Depending on the nature of your search, the GM might have you make a Wisdom (Perception) check or an Intelligence (Investigation) check." },
    { id: "use-object", name: "Use an Object", summary: "Interact with an object or use an item that requires an action.", fullRuleText: "When an object requires your action for its use, you take the Use an Object action. This action is also useful when you want to interact with more than one object on your turn." }
  ].map(st => ({
    fullRuleText: st.fullRuleText,
    key: "standard:" + st.id,
    kind: "standard",
    actionName: st.name,
    standardActionId: st.id,
    summary: st.summary,
    badge: "Standard",
    disabled: Boolean(st.disabled),
    disabledReason: String(st.disabledReason || "")
  }));

  const categories = [
    { id: "weapon", label: "Weapons", items: weaponOptions },
    { id: "power", label: "1-Action Powers", items: powerOptions },
    { id: "actionGrant", label: "Features", items: grantOptions },
    { id: "standard", label: "Standard Actions", items: standardOptions }
  ];

  const activeConcs = typeof activeConcentrations === "function"
    ? activeConcentrations(session)
    : (session.concentration ? [session.concentration] : []);

  let activeCat = categories.find(c => c.items.length > 0)?.id || "standard";
  let selectedOpt = (categories.find(c => c.id === activeCat)?.items || []).find(o => !o.disabled) || null;

  // Trigger section (accessible label + text input + quick-pick chips)
  const triggerField = mkEl(body, "label", "");
  triggerField.setAttribute("for", "readyActionTriggerInput");
  triggerField.textContent = "Perceivable Trigger (required)";
  const triggerInput = mkEl(triggerField, "input", "");
  triggerInput.type = "text";
  triggerInput.id = "readyActionTriggerInput";
  triggerInput.placeholder = "e.g., An enemy moves within range";
  triggerInput.autocomplete = "off";
  if (opts.defaultTrigger) triggerInput.value = String(opts.defaultTrigger);

  const presetWrap = mkEl(body, "div", "swPropChips");
  presetWrap.setAttribute("role", "group");
  presetWrap.setAttribute("aria-label", "Quick-pick triggers");
  const triggerPresets = ["Enemy enters range", "Enemy attacks an ally", "Target leaves cover", "Door opens"];
  for (const preset of triggerPresets) {
    const chip = mkEl(presetWrap, "button", "swPropChip", preset);
    chip.type = "button";
    chip.dataset.readyTriggerPreset = preset;
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", () => {
      triggerInput.value = preset;
      for (const b of presetWrap.querySelectorAll("button")) {
        b.setAttribute("aria-pressed", String(b.dataset.readyTriggerPreset === preset));
      }
      syncConfirmState();
    });
  }

  // Category pill bar
  const catBar = mkEl(body, "div", "swPropChips");
  catBar.id = "readyActionCategoryTabs";
  catBar.setAttribute("role", "group");
  catBar.setAttribute("aria-label", "Ready action category");

  // Category rule notice box
  const noticeBox = mkEl(body, "div", "auditCard");
  noticeBox.id = "readyActionRuleNotice";
  noticeBox.setAttribute("role", "status");

  // Option list container
  const listHost = mkEl(body, "div", "actionGroupOptionList");
  listHost.id = "readyActionOptionList";

  confirm.id = "readyActionConfirmBtn";
  confirm.type = "submit";

  const getSelectedLevelChoice = opt => {
    if (!opt || opt.kind !== "power") return null;
    return (opt.levelChoices || []).find(c => c.level === opt.selectedLevel) || opt.levelChoices?.[0] || null;
  };

  const syncConfirmState = () => {
    const trigText = triggerInput.value.trim();
    const lvlChoice = getSelectedLevelChoice(selectedOpt);
    const blocked = !selectedOpt || selectedOpt.disabled || (lvlChoice && lvlChoice.disabled) || !trigText;
    confirm.disabled = Boolean(blocked);
    if (selectedOpt && selectedOpt.kind === "power" && lvlChoice && lvlChoice.cost > 0) {
      confirm.textContent = "Ready Power (" + lvlChoice.cost + " pts · 1 Action)";
    } else if (selectedOpt) {
      confirm.textContent = "Ready " + selectedOpt.actionName + " (1 Action)";
    } else {
      confirm.textContent = "Ready Action (1 Action)";
    }
  };

  triggerInput.addEventListener("input", () => {
    const val = triggerInput.value.trim();
    for (const b of presetWrap.querySelectorAll("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.readyTriggerPreset === val));
    }
    syncConfirmState();
  });

  const renderCategoryContent = () => {
    catBar.replaceChildren();
    for (const cat of categories) {
      const btn = mkEl(catBar, "button", "swPropChip", cat.label + " (" + cat.items.length + ")");
      btn.type = "button";
      btn.dataset.readyCategory = cat.id;
      btn.setAttribute("aria-pressed", String(cat.id === activeCat));
      btn.addEventListener("click", () => {
        activeCat = cat.id;
        if (!selectedOpt || selectedOpt.kind !== activeCat) {
          selectedOpt = cat.items.find(o => !o.disabled) || null;
        }
        renderCategoryContent();
      });
    }

    // Rule notice per category
    noticeBox.replaceChildren();
    noticeBox.className = "auditCard";
    if (activeCat === "weapon") {
      mkEl(noticeBox, "span", "muted", "SW5e Player's Handbook Ch. 9: A readied Attack action makes a single weapon attack (no Extra Attack or Multiattack).");
    } else if (activeCat === "power") {
      noticeBox.className = "auditCard is-missing";
      mkEl(noticeBox, "div", "", "SW5e Player's Handbook Ch. 9: Readying a 1-action power casts it immediately (spending power points now) and holds its energy using Concentration until triggered or the start of your next turn.");
      if (activeConcs.length) {
        mkEl(noticeBox, "div", "importWarning", "Warning: Readying a power requires Concentration and will break your current concentration on " + activeConcs.join(" & ") + ".");
      }
    } else if (activeCat === "actionGrant") {
      mkEl(noticeBox, "span", "muted", "Select a usable 1-action class, species, or feat feature to release using your Reaction when the trigger occurs.");
    } else {
      mkEl(noticeBox, "span", "muted", "Standard 1-action options (excluding Ready) and Move up to your speed. Released using your Reaction when the trigger occurs.");
    }

    listHost.replaceChildren();
    const items = categories.find(c => c.id === activeCat)?.items || [];
    if (!items.length) {
      const empty = mkEl(listHost, "p", "muted", activeCat === "power" ? "No known 1-action powers available." : "No options available in this category.");
      empty.style.padding = "10px 4px";
      syncConfirmState();
      return;
    }

    for (const opt of items) {
      const isSelected = Boolean(selectedOpt && selectedOpt.key === opt.key);
      const card = mkEl(listHost, "div", "actionGroupOptionCard" + (isSelected ? " is-active" : "") + (opt.disabled ? " is-disabled" : ""));
      card.dataset.readyOptionKey = opt.key;
      const main = mkEl(card, "div", "actionGroupOptionMain");
      const head = mkEl(main, "div", "actionGroupOptionHead");
      const titleBtn = mkEl(head, "button", "ruleLink actionGroupOptionTitle", opt.actionName);
      titleBtn.type = "button";
      titleBtn.addEventListener("click", () => {
        if (opt.kind === "power" && opt.powerRef && typeof showPowerInfo === "function") {
          showPowerInfo(opt.powerRef, { trigger: titleBtn });
        } else if (opt.kind === "weapon" && !opt.isUnarmed && !opt.statblockActionName && typeof showItem === "function") {
          showItem(opt.weaponName || opt.actionName, opt.itemRef || null, { trigger: titleBtn });
        } else if (opt.kind === "actionGrant" && opt.grantRef?.source && typeof openRuleElement === "function") {
          openRuleElement(opt.grantRef.source, { trigger: titleBtn });
        } else if (typeof showInfo === "function") {
          const facts = [["Category", opt.badge || opt.kind]];
          if (opt.summary) facts.push(["Summary", opt.summary]);
          showInfo(opt.actionName, facts, opt.fullRuleText || opt.summary || "", { trigger: titleBtn });
        }
      });
      const badges = mkEl(head, "span", "actionGroupOptionBadges");
      if (opt.badge) mkEl(badges, "span", "gmEconStatusPill " + (opt.disabled ? "is-spent" : "is-ready"), opt.badge);
      if (opt.summary) mkEl(main, "div", "actionGroupOptionSummary", opt.summary);

      // Power level/upcast pills (zero <select>)
      if (opt.kind === "power" && Array.isArray(opt.levelChoices) && opt.levelChoices.length) {
        const lvlRow = mkEl(main, "div", "swPropChips");
        lvlRow.setAttribute("role", "group");
        lvlRow.setAttribute("aria-label", opt.actionName + " cast level");
        for (const lc of opt.levelChoices) {
          const lbl = lc.level === 0 ? "At-will (0 pts)" : ("Lv " + lc.level + " (" + lc.cost + " pts)");
          const pill = mkEl(lvlRow, "button", "swPropChip", lbl);
          pill.type = "button";
          pill.dataset.readyPowerLevel = String(lc.level);
          pill.disabled = Boolean(lc.disabled);
          pill.setAttribute("aria-pressed", String(isSelected && opt.selectedLevel === lc.level));
          if (lc.disabled && lc.reason) pill.setAttribute("aria-label", lbl + " — " + lc.reason);
          pill.addEventListener("click", () => {
            opt.selectedLevel = lc.level;
            opt.selectedCost = lc.cost;
            selectedOpt = opt;
            renderCategoryContent();
          });
        }
      }

      const right = mkEl(card, "div", "actionGroupOptionRight");
      const selBtn = mkEl(
        right,
        "button",
        "swActionUseBtn actionGroupOptionBtn" + (isSelected ? " is-primary-choice" : ""),
        isSelected ? "Selected" : "Select"
      );
      selBtn.type = "button";
      selBtn.disabled = Boolean(opt.disabled);
      selBtn.setAttribute("aria-pressed", String(isSelected));
      if (opt.disabled && opt.disabledReason) {
        selBtn.setAttribute("aria-label", opt.actionName + " — " + opt.disabledReason);
        mkEl(right, "span", "actionGroupOptionCue", opt.disabledReason);
      }
      selBtn.addEventListener("click", () => {
        selectedOpt = opt;
        renderCategoryContent();
      });
    }
    syncConfirmState();
  };

  renderCategoryContent();

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const trigText = triggerInput.value.trim();
    const lvlChoice = getSelectedLevelChoice(selectedOpt);
    if (!selectedOpt || selectedOpt.disabled || (lvlChoice && lvlChoice.disabled) || !trigText) return;

    const spec = {
      kind: selectedOpt.kind,
      actionName: selectedOpt.actionName,
      trigger: trigText
    };
    if (selectedOpt.kind === "weapon") {
      spec.weaponId = selectedOpt.weaponId || "";
      spec.weaponName = selectedOpt.weaponName || selectedOpt.actionName;
      if (selectedOpt.isUnarmed) spec.isUnarmed = true;
      if (selectedOpt.statblockActionName) spec.statblockActionName = selectedOpt.statblockActionName;
    } else if (selectedOpt.kind === "power") {
      spec.isPower = true;
      spec.powerName = selectedOpt.powerName;
      spec.powerType = selectedOpt.powerType;
      spec.castLevel = lvlChoice ? lvlChoice.level : 0;
      spec.pointCost = lvlChoice ? lvlChoice.cost : 0;
      spec.powerRequiresConcentration = Boolean(selectedOpt.powerRequiresConcentration);
      spec.castingPeriod = selectedOpt.castingPeriod || "Action";
      spec.spendPoints = spec.castLevel >= 1;
    } else if (selectedOpt.kind === "actionGrant") {
      spec.actionGrantId = selectedOpt.actionGrantId;
      spec.actionGrantName = selectedOpt.actionGrantName;
    } else if (selectedOpt.kind === "standard") {
      spec.standardActionId = selectedOpt.standardActionId;
    }

    dialog.close();
    if (typeof opts.onCommit === "function") {
      opts.onCommit(spec);
    } else if (typeof update === "function" && typeof setActorReadiedActionPure === "function") {
      update("Readied " + spec.actionName, (next, prof) => {
        if (!next.playerCombat?.active) return;
        setActorReadiedActionPure(prof || profile, next, next.playerCombat.turnEconomy, spec, {
          mutateInPlace: true,
          round: next.playerCombat.round
        });
      });
    }
  });

  dialog.showModal();
  triggerInput.focus();
  return dialog;
}

// --- Lazy-delegated combat dialogs (moved from combat.js for sync JS budget headroom) ---
function openSecondWindDialogImpl(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const swLvl = typeof multiclassScaledLevel === "function" ? multiclassScaledLevel(profile, session, "Fighter", "Second Wind") : (profile.level || 1);
const {dialog, form, body, note, confirm} = createModalFrame("Second Wind", trigger);
confirm.textContent = "Heal & spend use";
note("Bonus action (once per short rest): roll 1d10 and add your fighter level (+" + swLvl + ") to regain hit points.");
const maxHPNow = hitPointMaximum(profile, session);
const curHPNow = session.hp;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides: 10,
modifier: swLvl,
modifierLabel: "Level",
unit: "HP",
label: "Second Wind die (1d10)",
impactPreview: (raw, total) => total ? ("HP " + curHPNow + " → " + Math.min(maxHPNow, curHPNow + total) + " / " + maxHPNow) : ("Current HP " + curHPNow + " / " + maxHPNow),
onChange: (raw, total) => { confirm.textContent = total ? ("Heal +" + total + " HP") : "Heal & spend use"; }
});
form.addEventListener("submit", event => {
event.preventDefault();
const amount = dieField.getTotal();
if (!Number.isFinite(amount)) return;
dialog.close();
update("Second Wind · +" + amount + " HP", (next, prof) => {
next.spent.secondWind = (next.spent.secondWind || 0) + 1;
recoverHP(next, amount, hitPointMaximum(prof, next));
});
});
dialog.showModal();
dieField.input.focus();
}

function openSpendHitDieDialogImpl(title, timingLabel, trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const hdLeft = session.hitDice || 0;
if (hdLeft <= 0) return;
const dieSize = profile.hitDie || 8;
const conMod = modifier(effectiveScores(profile, session).Constitution);
const minFloor = typeof resolveHpEffects === "function" ? (resolveHpEffects(profile, session).hitDieMin || 0) : 0;
const durable = minFloor > 0;
const {dialog, form, body, note, confirm} = createModalFrame(title, trigger);
confirm.textContent = "Spend 1 Hit Die & Heal";
note(timingLabel + " · Spend 1 Hit Die (" + hdLeft + "/" + profile.level + " d" + dieSize + " left) to roll 1d" + dieSize + " and add your Constitution modifier (" + signed(conMod) + ")" + (durable ? " (Durable minimum " + minFloor + ")." : "."));
const maxHPNow = hitPointMaximum(profile, session);
const curHPNow = session.hp;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides: dieSize,
modifier: conMod,
modifierLabel: "Constitution",
minFloor,
unit: "HP",
label: "Hit Die roll (1d" + dieSize + ")",
impactPreview: (raw, total) => total ? ("HP " + curHPNow + " → " + Math.min(maxHPNow, curHPNow + total) + " / " + maxHPNow + " · HD " + hdLeft + " → " + (hdLeft - 1)) : ("Current HP " + curHPNow + "/" + maxHPNow + " · " + hdLeft + " HD left"),
onChange: (raw, total) => { confirm.textContent = total ? ("Heal +" + total + " HP (1 HD)") : "Spend 1 Hit Die & Heal"; }
});
form.addEventListener("submit", event => {
event.preventDefault();
const amount = dieField.getTotal();
if (!Number.isFinite(amount)) return;
dialog.close();
update(title + " · Spent 1 Hit Die (+" + amount + " HP)", (next, prof) => {
if (typeof spendAnyHitDie === "function") spendAnyHitDie(next, profile); else next.hitDice = Math.max(0, (next.hitDice || 0) - 1);
recoverHP(next, amount, hitPointMaximum(prof, next));
});
});
dialog.showModal();
dieField.input.focus();
}

function openArchetypeRollDialogImpl(title, timingLabel, dialogKind, formulaText, resourceKey, trigger) {
const {dialog, form, body, note, confirm} = createModalFrame(title, trigger);
confirm.textContent = dialogKind === "tempHP" ? "Apply temporary HP" : dialogKind === "heal" ? "Heal HP" : "Spend use";
note(timingLabel + (formulaText ? " · Roll " + formulaText + " and enter the die result:" : " · Enter the die result:"));
const m = String(formulaText || "").match(/(\d+)?d(\d+)(?:\s*([+-])\s*(\d+))?/i);
const diceCount = m ? (Number(m[1]) || 1) : 1;
const dieSides = m ? (Number(m[2]) || 6) : 6;
const flatSign = m && m[3] === "-" ? -1 : 1;
const flatAdd = m && m[4] ? flatSign * Number(m[4]) : 0;
const unit = dialogKind === "tempHP" ? "temporary HP" : dialogKind === "heal" ? "HP" : "";
const sNow = app.character.session;
const maxHPArch = hitPointMaximum(app.character.profile, sNow);
const dieField = createDieRollField(body, {
diceCount,
dieSides,
modifier: flatAdd,
unit,
label: "Die roll (" + diceCount + "d" + dieSides + ")",
impactPreview: (raw, total) => {
if (!total) return dialogKind === "heal" ? ("Current HP " + sNow.hp + "/" + maxHPArch) : dialogKind === "tempHP" ? ("Current temporary HP: " + (sNow.temp || 0)) : "";
if (dialogKind === "heal") return "HP " + sNow.hp + " → " + Math.min(maxHPArch, sNow.hp + total) + " / " + maxHPArch;
if (dialogKind === "tempHP") return "Temp HP " + (sNow.temp || 0) + " → " + Math.max(sNow.temp || 0, total);
return "";
},
onChange: (raw, total) => {
if (!total) confirm.textContent = dialogKind === "tempHP" ? "Apply temporary HP" : dialogKind === "heal" ? "Heal HP" : "Spend use";
else confirm.textContent = dialogKind === "tempHP" ? ("Apply +" + total + " temporary HP") : dialogKind === "heal" ? ("Heal +" + total + " HP") : ("Apply " + total);
}
});
form.addEventListener("submit", event => {
event.preventDefault();
const amt = dieField.getTotal();
if (!Number.isFinite(amt)) return;
dialog.close();
update(title + " (" + (dialogKind === "tempHP" ? "+" + amt + " temporary HP" : dialogKind === "heal" ? "+" + amt + " HP" : amt) + ")", (next, prof) => {
if (resourceKey) next.spent[resourceKey] = (next.spent[resourceKey] || 0) + 1;
if (dialogKind === "tempHP") {
if (typeof setSessionTempHp === "function") setSessionTempHp(next, amt, { name: title, effectName: title });
else if (amt > (next.temp || 0)) { next.temp = amt; next.tempSource = title; }
} else if (dialogKind === "heal") {
recoverHP(next, amt, hitPointMaximum(prof, next));
}
});
});
dialog.showModal();
dieField.input.focus();
}

function openZeroHpStopperDialogImpl(promptData, trigger = null) {
const stoppers = Array.isArray(promptData) ? promptData : promptData?.stoppers;
const preState = Array.isArray(promptData) ? null : promptData?.preState;
if (!Array.isArray(stoppers) || !stoppers.length) return;
const {dialog, form, note, confirm} = createModalFrame("Reduced to 0 HP", trigger);
note("You dropped to 0 HP. Activate a reduced-to-0 HP feature to drop to 1 HP instead, or stay at 0 HP.");
let selectedIdx = 0;
const list = appendText(form, "div", "");
list.className = "stack";
const radios = stoppers.map((s, idx) => {
const btn = appendText(list, "button", "");
btn.type = "button";
btn.className = "swPropChip";
btn.setAttribute("aria-pressed", String(idx === selectedIdx));
let costTag = "";
if (s.saveDCBase) costTag = " · DC " + s.currentSaveDC + " " + (s.saveAbility || "Constitution") + " save";
else if (s.pointPool) costTag = " · " + (s.pointCost === "all" ? ("All " + s.availablePoints) : s.pointCost) + " " + s.pointPool.charAt(0).toUpperCase() + s.pointPool.slice(1) + " pt" + (s.pointCost === 1 ? "" : "s");
else if (s.consumeEffect) costTag = " · Ends " + s.consumeEffect;
btn.textContent = s.name + costTag;
btn.addEventListener("click", () => {
selectedIdx = idx;
radios.forEach((b, i) => b.setAttribute("aria-pressed", String(i === selectedIdx)));
});
return btn;
});
const footer = form.querySelector("footer");
form.insertBefore(list, footer);
confirm.type = "submit";
confirm.textContent = "Drop to 1 HP";
form.addEventListener("submit", e => {
e.preventDefault();
const s = stoppers[selectedIdx];
dialog.close();
if (!s) return;
update("Used " + s.name + " (dropped to 1 HP)", next => {
next.hp = 1;
if (preState?.rage && !next.rage) next.rage = { ...preState.rage };
if (preState?.concentration && !next.concentration) next.concentration = preState.concentration;
next.spent = next.spent || {};
if (s.resourceId) next.spent[s.resourceId] = (next.spent[s.resourceId] || 0) + 1;
if (s.saveCountKey) next.spent[s.saveCountKey] = (next.spent[s.saveCountKey] || 0) + 1;
if (s.consumeEffect) {
next.effects = (next.effects || []).filter(ef => normalizeName(ef.name) !== normalizeName(s.consumeEffect));
_clearRemovedDurationBoundTempHp(next, s.consumeEffect);
}
if (s.pointPool) {
const spendAmt = s.pointCost === "all" ? (Number(s.availablePoints) || 0) : (Number(s.pointCost) || 1);
if (s.pointPool === "force") {
const fromTemp = Math.min(Math.max(0, next.tempForce || 0), spendAmt);
next.tempForce = Math.max(0, (next.tempForce || 0) - fromTemp);
next.forceUsed = (next.forceUsed || 0) + (spendAmt - fromTemp);
} else if (s.pointPool === "tech") {
const fromTemp = Math.min(Math.max(0, next.tempTech || 0), spendAmt);
next.tempTech = Math.max(0, (next.tempTech || 0) - fromTemp);
next.techUsed = (next.techUsed || 0) + (spendAmt - fromTemp);
}
else if (s.pointPool === "focus") next.spent.focus = (next.spent.focus || 0) + spendAmt;
}
});
});
dialog.showModal();
}
