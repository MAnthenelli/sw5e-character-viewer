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
  const appChar = (typeof app !== "undefined" && app && app.character && app.character.profile && app.character.session)
    ? app.character
    : null;
  if (fallbackProfile && fallbackSession) {
    if (appChar) {
      const ap = appChar.profile;
      const sameActor =
        fallbackProfile === ap ||
        fallbackSession === appChar.session ||
        (
          Boolean(fallbackProfile.isCompanion) === Boolean(ap.isCompanion) &&
          Boolean(fallbackProfile.isStatblock) === Boolean(ap.isStatblock) &&
          (fallbackProfile.companionId || "") === (ap.companionId || "") &&
          (fallbackProfile.statblockId || "") === (ap.statblockId || "") &&
          ((fallbackProfile.id || ap.id)
            ? fallbackProfile.id === ap.id
            : Boolean(fallbackProfile.name && ap.name && fallbackProfile.name === ap.name))
        );
      if (sameActor) {
        return { profile: appChar.profile, session: appChar.session, surface: null };
      }
    }
    return { profile: fallbackProfile, session: fallbackSession, surface: null };
  }
  if (appChar) {
    return { profile: appChar.profile, session: appChar.session, surface: null };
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
      : (allowMutation && !(typeof resolveGmExecuteContext === "function"
        ? resolveGmExecuteContext(opts.gmExecuteContext)
        : (typeof opts.gmExecuteContext === "function" ? opts.gmExecuteContext() : opts.gmExecuteContext))),
    compact: Boolean(opts.compact),
    className: String(opts.className || "").trim(),
    getActor: typeof opts.getActor === "function" ? opts.getActor : null,
    getTurnEconomy: typeof opts.getTurnEconomy === "function" ? opts.getTurnEconomy : null,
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
  pruneStaleEffects(profile, session);
  session.hp = Math.min(session.hp, hitPointMaximum(profile, session));
  if (conditionState(session, profile).dead) {
    endRage(session, { profile, reason: "end" });
    endConcentration(session, "", { reason: "concentrationBreak", profile });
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
      applyResourcePipChange(profile, session, resId, nextVal);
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
    let instantDeath = null;
    surfaceCtx.mutate("Applied damage", (session, profile) => {
      delete session._lastConcentrationPrompt;
      delete session._lastTempHpEndedNotice;
      applyDamage(session, profile, amount, resisted, corrodedWeapon);
      if (session._lastTempHpEndedNotice) {
        tempEndNote = session._lastTempHpEndedNotice;
        delete session._lastTempHpEndedNotice;
      }
      if (session._lastInstantDeath) {
        instantDeath = session._lastInstantDeath;
      }
    });
    if (instantDeath && typeof notice !== "undefined") {
      const idPrefix = instantDeath.atZeroHp ? "Instant death — massive damage at 0 HP" : "Instant death — massive damage";
      notice = idPrefix + " (" + instantDeath.excessDamage + " >= " + instantDeath.maxHp + " max HP)" + (tempEndNote ? (" · " + tempEndNote) : "");
      if (typeof render === "function") render();
    } else if (tempEndNote && typeof notice !== "undefined") {
      notice = tempEndNote;
    }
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
      recoverHP(session, amount, hitPointMaximum(profile, session));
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
      setSessionTempHp(session, amount, { profile });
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
      setSessionTempHp(session, 0, { force: true, profile });
      if (session._lastTempHpEndedNotice) {
        tempEndNote = session._lastTempHpEndedNotice;
        delete session._lastTempHpEndedNotice;
      }
    });
    if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
    if (slots.clearTemp?.hidden && slots.addTemp && (!document.activeElement || document.activeElement === document.body || document.activeElement === slots.clearTemp)) {
      focusVisibleElement(slots.addTemp, { preventScroll: true });
    }
  });

  // HP formula breakdown popover
  slots.hpMathTrigger?.addEventListener("click", ev => {
    const p = surfaceCtx.profile;
    const s = surfaceCtx.session;
    if (!p || !s) return;
    const maxHp = hitPointMaximum(p, s);
    const conMod = effectiveModifier(p, s, "Constitution");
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
    if (!p) return;
    const clsSummary = formatClassSummary(p, s);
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
    const gmExec = resolveGmExecuteContext(surfaceCtx.hostAdapter.gmExecuteContext);
    const openFn = () => showStandardActionsDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session, gmExec);
    if (typeof withPlaySurfaceContext === "function") withPlaySurfaceContext(surfaceCtx, openFn);
    else openFn();
  });
  slots.openBonusActionInfo?.addEventListener("click", ev => {
    const gmExec = resolveGmExecuteContext(surfaceCtx.hostAdapter.gmExecuteContext);
    showBonusActionInfoDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session, gmExec);
  });
  slots.openReactionInfo?.addEventListener("click", ev => {
    showReactionInfoDialog(ev.currentTarget, surfaceCtx.profile, surfaceCtx.session);
  });
  slots.openSavesInfo?.addEventListener("click", ev => {
    showMathPopover(ev.currentTarget, "Saving throws", [
      ["Formula", "1d20 + ability modifier + proficiency (if proficient)"],
      ["P", "Proficient (+Proficiency bonus)"],
      ["E", "Expertise (+2 × Proficiency bonus)"]
    ], "Click any saving throw to roll, apply save triggers, or adjust modifiers.");
  });
  slots.openResourcesInfo?.addEventListener("click", ev => {
    showMathPopover(ev.currentTarget, "Resources", [
      ["Short Rest", "Recharges on a Short or Long Rest"],
      ["Long Rest", "Recharges on a Long Rest"],
      ["Trigger", "Triggered or effect-generated pool"]
    ], "Click pips or pool steppers to adjust tracked uses.");
  });
  slots.openDeathSaveInfo?.addEventListener("click", ev => {
    showMathPopover(ev.currentTarget, "Death Saving Throws", [
      ["Success (10+)", "3 successes stabilize you at 0 HP"],
      ["Failure (9 or less)", "3 failures result in death"],
      ["Natural 20 / 1", "20 regains 1 HP; 1 counts as 2 failures"]
    ], "SW5e Player's Handbook Ch. 9 · Any healing immediately resets death saves.");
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
  const rerenderSkills = () => {
    if (typeof renderSkills === "function") {
      runScoped(() => {
        withEffectCache(() => renderSkills(surfaceCtx.profile, surfaceCtx.session));
      });
    } else if (typeof ensureSkillsLoaded === "function") {
      ensureSkillsLoaded().then(didLoad => {
        if (didLoad) {
          runScoped(() => {
            withEffectCache(() => renderSkills(surfaceCtx.profile, surfaceCtx.session));
          });
        }
      });
    }
  };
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
      setAbilityDisplayMode(nextMode);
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
    renderHealth(profile, session, effectCount);
    renderActions(profile, session);
    renderResources(profile, session);
    if (hostAdapter.showSkillsTab) {
      if (typeof renderSkills === "function") {
        renderSkills(profile, session);
      } else if (typeof ensureSkillsLoaded === "function") {
        ensureSkillsLoaded().then(didLoad => {
          if (didLoad) {
            withPlaySurfaceContext(surfaceCtx, () => withEffectCache(() => renderSkills(profile, session)));
          }
        });
      }
    }
    if (surfaceCtx.slots.shortRest && !surfaceCtx.slots.shortRest.querySelector(".swUiIcon")) {
      prependUiIcon(surfaceCtx.slots.shortRest, "shortRest", { className: "swUiIcon--btn" });
    }
    if (surfaceCtx.slots.longRest && !surfaceCtx.slots.longRest.querySelector(".swUiIcon")) {
      prependUiIcon(surfaceCtx.slots.longRest, "longRest", { className: "swUiIcon--btn" });
    }
  });
  withEffectCache(runRender);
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
  ensureTurnEconomyLoaded().then(fn).catch(() => {});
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
  const { isMainSheet, onOverrideSlot } = opts;

  const items = [];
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

  // Non-pip overrides only (pip-tracked slots are toggled directly via their .pip.is-turn-pip buttons)
  const actionBlocked = Boolean(econ && (econ.lockedOut || econ.actionBlockedByShocked));
  // 1. Refund forgone attack override (when attackForgo was used this turn)
  if (econ && econ.forgoneAttacks > 0 && !actionBlocked) {
    items.push(mkItem(
      "Refund forgone attack",
      econ.forgoneAttacks + " forgone",
      false,
      { "data-player-override-slot": "attackForgo" },
      () => onOverrideSlot("attackForgo", false),
      "gmOverridesSubItem"
    ));
  }

  // 2. Stackable Dash refund (Pass M7p.49g)
  const dashCount = Math.max(0, Number(econ?.dashCount ?? econ?.movement?.dashCount) || (econ?.dashed ? 1 : 0));
  if (dashCount > 0) {
    items.push(mkItem(
      "Refund Dash",
      "Dash " + (1 + dashCount) + "×",
      false,
      { "data-player-override-slot": "dash" },
      () => onOverrideSlot("dash", false)
    ));
  }

  // 3. Reset Movement override (Pass M8p.0g4)
  const mvUsed = Math.max(0, Number(econ?.movement?.usedFeet) || 0);
  if (mvUsed > 0) {
    items.push(mkItem(
      "Reset Movement",
      mvUsed + " ft used",
      false,
      { "data-player-override-slot": "movement" },
      () => onOverrideSlot("movement", false)
    ));
  }

  if (!items.length) return null;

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

  const econGroup = document.createElement("div");
  econGroup.className = "gmMenuGroup";
  econGroup.dataset.playerOverridesGroup = "economy";
  const econSecLbl = document.createElement("span");
  econSecLbl.className = "gmOverridesSectionLabel";
  econSecLbl.textContent = "Turn Overrides";
  econGroup.append(econSecLbl, ...items);
  panel.append(econGroup);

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
      const menuItems = Array.from(panel.querySelectorAll('[role="menuitem"]')).filter(el => !el.disabled && !el.hidden && !el.closest("[hidden]"));
      if (!menuItems.length) return;
      ev.preventDefault();
      const idx = menuItems.indexOf(document.activeElement);
      if (ev.key === "Home") menuItems[0].focus();
      else if (ev.key === "End") menuItems[menuItems.length - 1].focus();
      else if (ev.key === "ArrowDown") menuItems[(idx + 1 + menuItems.length) % menuItems.length].focus();
      else if (ev.key === "ArrowUp") menuItems[(idx - 1 + menuItems.length) % menuItems.length].focus();
    }
  });

  wrap.append(btn, panel);
  return wrap;
}

function _playerInitAppendTurnPips(container, {
  max = 1,
  remaining = 0,
  blocked = false,
  subMax = 0,
  subRemaining = 0,
  slotKey = "action",
  slotLabel = "Action",
  subSlotKey = "attack",
  subSlotLabel = "Attack",
  pipKind = "",
  canMutate = false,
  onSet = null,
  onSetSub = null
} = {}) {
  const kind = pipKind || slotKey;
  const safeMax = Math.max(1, Math.min(8, Math.trunc(Number(max) || 1)));
  const safeRem = blocked ? 0 : Math.max(0, Math.min(safeMax, Math.trunc(Number(remaining) || 0)));
  const interactive = typeof onSet === "function";
  const grp = document.createElement("span");
  grp.className = "pipGroup";
  if (interactive) {
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", slotLabel + " (" + safeRem + " of " + safeMax + ")");
  } else {
    grp.setAttribute("aria-hidden", "true");
  }
  for (let index = 1; index <= safeMax; index++) {
    const isFilled = index <= safeRem;
    const next = index === safeRem ? index - 1 : index;
    const label = (isFilled ? "Ready · " : "Spent · ") + "Set " + slotLabel + " to " + next + " of " + safeMax;
    const pip = document.createElement(interactive ? "button" : "span");
    pip.dataset.turnPipSlot = slotKey;
    if (interactive) {
      pip.type = "button";
      pip.setAttribute("aria-pressed", String(isFilled));
      pip.setAttribute("aria-label", label);
      pip.dataset.value = String(next);
      pip.disabled = Boolean(blocked || !canMutate);
      pip.addEventListener("click", () => {
        if (pip.disabled) return;
        onSet(next, safeRem, safeMax);
      });
    }
    pip.className = "pip is-turn-pip" + (isFilled ? " is-filled" : "") + (blocked ? " is-blocked" : "");
    pip.append(makeTurnPipSvg(kind));
    grp.append(pip);
  }
  container.append(grp);
  const safeSubMax = Math.max(0, Math.min(8, Math.trunc(Number(subMax) || 0)));
  if (safeSubMax > 1) {
    const safeSubRem = blocked ? 0 : Math.max(0, Math.min(safeSubMax, Math.trunc(Number(subRemaining) || 0)));
    const subInteractive = typeof onSetSub === "function";
    const subGrp = document.createElement("span");
    subGrp.className = "pipSubGroup";
    if (subInteractive) {
      subGrp.setAttribute("role", "group");
      subGrp.setAttribute("aria-label", subSlotLabel + " (" + safeSubRem + " of " + safeSubMax + ")");
    } else {
      subGrp.setAttribute("aria-hidden", "true");
    }
    for (let index = 1; index <= safeSubMax; index++) {
      const isFilled = index <= safeSubRem;
      const next = index === safeSubRem ? index - 1 : index;
      const label = (isFilled ? "Ready · " : "Spent · ") + "Set " + subSlotLabel + " to " + next + " of " + safeSubMax;
      const subPip = document.createElement(subInteractive ? "button" : "span");
      subPip.dataset.turnPipSlot = subSlotKey;
      if (subInteractive) {
        subPip.type = "button";
        subPip.setAttribute("aria-pressed", String(isFilled));
        subPip.setAttribute("aria-label", label);
        subPip.dataset.value = String(next);
        subPip.disabled = Boolean(blocked || !canMutate);
        subPip.addEventListener("click", () => {
          if (subPip.disabled) return;
          onSetSub(next, safeSubRem, safeSubMax);
        });
      }
      subPip.className = "pip is-sub" + (isFilled ? " is-filled" : "") + (blocked ? " is-blocked" : "");
      subPip.append(makeTurnPipSvg(subSlotKey));
      subGrp.append(subPip);
    }
    container.append(subGrp);
  }
}

function _playerInitMakeSituationalPill({ id, isMainSheet, className, label, dataset, popoverTitle, popoverFacts, popoverNote }) {
  const btn = document.createElement("button");
  btn.type = "button";
  if (isMainSheet && id) btn.id = id;
  btn.className = "situationalPill " + className;
  btn.setAttribute("aria-haspopup", "dialog");
  if (dataset && typeof dataset === "object") {
    for (const [k, v] of Object.entries(dataset)) btn.dataset[k] = String(v);
  }
  btn.textContent = label;
  btn.addEventListener("click", () => {
    const m = String(popoverNote || "").match(/^([^:]{2,48}):\s+(.*)$/);
    const ruleTerm = m ? m[1].trim() : "";
    const extra = pop => {
      if (!ruleTerm || pop.querySelector(".ruleLink")) return;
      const ref = document.createElement("div");
      ref.className = "mathPopoverNote";
      ref.append(document.createTextNode("Rule: "), createRuleLink(ruleTerm, { kind: "sourcebook", name: ruleTerm }));
      pop.append(ref);
    };
    showMathPopover(btn, popoverTitle, popoverFacts, popoverNote || "", [], null, extra);
  });
  return btn;
}

function _playerInitBuildEconPills(econ, opts) {
  const {
    isMainSheet,
    canMutate,
    onSwitchMultiattackBranch,
    onAdjustMovement,
    onSetSlot,
    onSetMaQuota,
    onSetSpecialPool
  } = opts;
  const frag = document.createDocumentFragment();
  const setId = (el, id) => { if (isMainSheet && id) el.id = id; };

  // 1. Action / Attack status slot (unboxed wrapper with interactive .pip.is-turn-pip + conditional .pipSubGroup)
  const actionBlocked = Boolean(econ && (econ.lockedOut || econ.actionBlockedByShocked));
  const actionReady = Boolean(econ ? (econ.actionsRemaining > 0 || econ.canContinueAttackAction) : true);
  const attackSubActive = Boolean(econ && econ.attackActionActive && econ.attacksPerAction > 1);
  const actionLabel = econ
    ? (attackSubActive
      ? ((econ.hasMultiattack ? "Multiattack " : "Attack ") + econ.attacksRemainingInAction + "/" + econ.attacksPerAction)
      : ("Action " + econ.actionsRemaining + "/" + econ.actionsMax))
    : "Action 1/1";
  const actPill = document.createElement("span");
  setId(actPill, "playerEconSlotAction");
  actPill.className = "gmEconStatusPill is-slot-action " + (actionBlocked ? "is-blocked" : (actionReady ? "is-ready" : "is-spent"));
  actPill.dataset.playerEconSlot = "action";
  actPill.dataset.playerEconState = actionBlocked ? "blocked" : (actionReady ? "ready" : "spent");
  actPill.append(document.createTextNode(actionLabel));
  _playerInitAppendTurnPips(actPill, {
    max: econ ? econ.actionsMax : 1,
    remaining: econ ? econ.actionsRemaining : 1,
    blocked: actionBlocked,
    subMax: attackSubActive ? econ.attacksPerAction : 0,
    subRemaining: attackSubActive ? econ.attacksRemainingInAction : 0,
    slotKey: "action",
    slotLabel: "Action",
    subSlotKey: "attack",
    subSlotLabel: econ?.hasMultiattack ? "Multiattack" : "Attack",
    pipKind: "action",
    canMutate,
    onSet: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("action", next, cur, max) : null,
    onSetSub: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("attack", next, cur, max) : null
  });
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
      _playerInitAppendTurnPips(chip, {
        max: q.count,
        remaining: q.remaining,
        blocked: actionBlocked,
        slotKey: "maQuota",
        slotLabel: stepBaseName,
        pipKind: "action",
        canMutate,
        onSet: typeof onSetMaQuota === "function" ? (next, cur, max) => onSetMaQuota(q.key, stepBaseName, next, cur, max) : null
      });
      strip.append(chip);
    }
    frag.append(strip);
  }

  // 2. Bonus Action status slot (unboxed wrapper with interactive .pip.is-turn-pip + conditional .pipSubGroup)
  const bonusBlocked = Boolean(econ && (econ.lockedOut || econ.bonusBlockedByShocked));
  const bonusContinuing = Boolean(econ && !bonusBlocked && econ.canContinueBonusAttack && econ.offhandAttacksPerBonusAction > 1);
  const bonusReady = Boolean(econ ? (econ.bonusActionsRemaining > 0 || bonusContinuing) : true);
  const bonusLabel = econ
    ? (bonusContinuing
      ? ("Bonus Attack " + econ.bonusAttacksRemaining + "/" + econ.offhandAttacksPerBonusAction)
      : ("Bonus " + econ.bonusActionsRemaining + "/" + econ.bonusActionsMax))
    : "Bonus 1/1";
  const bonusPill = document.createElement("span");
  setId(bonusPill, "playerEconSlotBonus");
  bonusPill.className = "gmEconStatusPill is-slot-bonus " + (bonusBlocked ? "is-blocked" : (bonusReady ? "is-ready" : "is-spent"));
  bonusPill.dataset.playerEconSlot = "bonus";
  bonusPill.dataset.playerEconState = bonusBlocked ? "blocked" : (bonusReady ? "ready" : "spent");
  if (econ) {
    bonusPill.dataset.playerEconBonusAttacksRemaining = String(Math.max(0, Number(econ.bonusAttacksRemaining) || 0));
    bonusPill.dataset.playerEconOffhandMax = String(Math.max(1, Number(econ.offhandAttacksPerBonusAction) || 1));
  }
  bonusPill.append(document.createTextNode(bonusLabel));
  _playerInitAppendTurnPips(bonusPill, {
    max: econ ? econ.bonusActionsMax : 1,
    remaining: econ ? econ.bonusActionsRemaining : 1,
    blocked: bonusBlocked,
    subMax: bonusContinuing ? econ.offhandAttacksPerBonusAction : 0,
    subRemaining: bonusContinuing ? econ.bonusAttacksRemaining : 0,
    slotKey: "bonus",
    slotLabel: "Bonus Action",
    subSlotKey: "bonusAttack",
    subSlotLabel: "Bonus Attack",
    pipKind: "bonus",
    canMutate,
    onSet: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("bonus", next, cur, max) : null,
    onSetSub: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("bonusAttack", next, cur, max) : null
  });
  frag.append(bonusPill);

  // 3. Reaction status slot (unboxed wrapper with interactive .pip.is-turn-pip) + clickable 1/turn lock + special reaction pools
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
  reactPill.append(document.createTextNode(reactLabel));
  _playerInitAppendTurnPips(reactPill, {
    max: rxPerRound,
    remaining: rxRemaining,
    blocked: reactBlocked,
    slotKey: "reaction",
    slotLabel: "Reaction",
    pipKind: "reaction",
    canMutate,
    onSet: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("reaction", next, cur, max) : null
  });
  frag.append(reactPill);

  if (rxTurnLocked && !reactBlocked) {
    frag.append(_playerInitMakeSituationalPill({
      id: "playerEconReactionTurnLock",
      isMainSheet,
      className: "gmEconTurnLockBadge is-gold",
      label: "1/turn used",
      popoverTitle: "Reaction (1/turn limit)",
      popoverFacts: [
        ["Reactions remaining", rxRemaining + "/" + rxPerRound + " this round"],
        ["Turn limit", "1 reaction per turn"]
      ],
      popoverNote: "Reaction: Even with multiple reactions per round, you can take at most one reaction on any single turn."
    }));
  }

  for (const spPool of (Array.isArray(econ?.specialReactionPools) ? econ.specialReactionPools : [])) {
    if (!spPool || !spPool.id) continue;
    const spReady = !reactBlocked && Boolean(spPool.available);
    const spMax = Math.max(1, Number(spPool.max) || 1);
    const spRem = Math.max(0, Number(spPool.remaining) || 0);
    const spEl = document.createElement("span");
    spEl.className = "gmEconStatusPill gmEconSpecialReactionBtn " + (reactBlocked ? "is-blocked" : (spReady ? "is-ready" : "is-spent"));
    spEl.dataset.playerEconSpecialPool = spPool.id;
    spEl.textContent = _playerInitFormatSpecialPoolLabel(spPool);
    _playerInitAppendTurnPips(spEl, {
      max: spMax,
      remaining: spRem,
      blocked: reactBlocked,
      slotKey: "specialReaction",
      slotLabel: spPool.label || "Special Reaction",
      pipKind: "specialReaction",
      canMutate,
      onSet: typeof onSetSpecialPool === "function" ? (next, cur, max) => onSetSpecialPool(spPool, next, cur, max) : null
    });
    frag.append(spEl);
  }

  // 4. Object Interaction status slot (unboxed wrapper with interactive .pip.is-turn-pip)
  const oiBlocked = Boolean(econ && econ.lockedOut);
  const oiCount = Math.max(0, Number(econ?.objectInteractionCount) || 0);
  const oiUsed = Boolean(econ && (econ.objectInteractionUsed || oiCount > 0));
  const oiLabel = oiBlocked ? "Object Interaction: Blocked" : (oiUsed ? (oiCount > 1 ? ("Object Interaction: Used (" + oiCount + ")") : "Object Interaction: Used") : "Object Interaction: Ready");
  const oiPill = document.createElement("span");
  setId(oiPill, "playerEconSlotOi");
  oiPill.className = "gmEconStatusPill is-slot-oi " + (oiBlocked ? "is-blocked" : (oiUsed ? "is-spent" : "is-ready"));
  oiPill.dataset.playerEconSlot = "objectInteraction";
  oiPill.dataset.playerEconState = oiBlocked ? "blocked" : (oiUsed ? "used" : "ready");
  oiPill.textContent = oiLabel;
  _playerInitAppendTurnPips(oiPill, {
    max: 1,
    remaining: oiUsed ? 0 : 1,
    blocked: oiBlocked,
    slotKey: "objectInteraction",
    slotLabel: "Object Interaction",
    pipKind: "oi",
    canMutate,
    onSet: typeof onSetSlot === "function" ? (next, cur, max) => onSetSlot("objectInteraction", next, cur, max) : null
  });
  frag.append(oiPill);

  // 5. Movement Stepper (.moveStepper) + clickable situational modifier provenance pill
  const mv = econ?.movement || null;
  if (mv) {
    const dashCount = Math.max(0, Number(mv.dashCount) || (mv.dashed ? 1 : 0));
    const dashMult = 1 + dashCount;
    const bonusMoveFt = Math.max(0, Number(mv.bonusMoveFeet ?? econ?.bonusMoveFeet) || 0);
    const noOaMoveFt = Math.max(0, Number(mv.noOpportunityAttacksMoveFeet ?? econ?.noOpportunityAttacksMoveFeet) || 0);
    const maxFt = Math.max(0, Number(mv.maxFeet ?? mv.effective) || 0);
    const usedFt = Math.max(0, Number(mv.usedFeet) || 0);
    const remFt = mv.immobilized ? 0 : Math.max(0, Number(mv.remainingFeet ?? (maxFt - usedFt)) || 0);
    const moveTone = mv.immobilized ? " is-blocked" : ((dashCount > 0 || bonusMoveFt > 0) ? " is-ready" : ((mv.prone || mv.slowedLevel > 0) ? " is-gold" : ""));
    const moveChip = document.createElement("span");
    setId(moveChip, "playerEconMoveChip");
    moveChip.className = "gmEconStatusPill is-slot-move gmEconMoveChip" + moveTone;
    moveChip.dataset.playerEconMove = String(mv.effective);
    moveChip.dataset.playerEconMoveRemaining = String(remFt);
    moveChip.dataset.playerEconMoveUsed = String(usedFt);
    moveChip.dataset.playerEconDashCount = String(dashCount);
    moveChip.dataset.playerEconBonusMove = String(bonusMoveFt);
    moveChip.dataset.playerEconNoOaMove = String(noOaMoveFt);

    const stepper = document.createElement("span");
    stepper.className = "moveStepper";
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label", "Movement remaining");

    const val = document.createElement("span");
    val.className = "moveStepperVal" + (remFt <= 0 ? " is-exhausted" : ((dashCount > 0 || bonusMoveFt > 0) ? " is-boosted" : ""));
    val.textContent = usedFt > 0 ? (remFt + "/" + maxFt + " ft") : (maxFt + " ft");

    if (canMutate && typeof onAdjustMovement === "function") {
      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "moveStepperBtn";
      minusBtn.dataset.moveStep = "spend";
      minusBtn.setAttribute("aria-label", "Spend 5 ft of movement");
      minusBtn.textContent = "−";
      minusBtn.disabled = Boolean(mv.immobilized || remFt <= 0);
      minusBtn.addEventListener("click", () => onAdjustMovement(5));

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "moveStepperBtn";
      plusBtn.dataset.moveStep = "refund";
      plusBtn.setAttribute("aria-label", "Restore 5 ft of movement");
      plusBtn.textContent = "+";
      plusBtn.disabled = Boolean(mv.immobilized || usedFt <= 0);
      plusBtn.addEventListener("click", () => onAdjustMovement(-5));

      stepper.append(minusBtn, val, plusBtn);
    } else {
      stepper.append(val);
    }

    moveChip.append(makeMoveSpeedSvg("walk"), stepper);
    frag.append(moveChip);

    const modParts = [];
    if (dashCount > 0 && !mv.immobilized) modParts.push("Dash " + dashMult + "×");
    if (bonusMoveFt > 0 && !mv.immobilized) modParts.push("+" + bonusMoveFt + " ft");
    if (noOaMoveFt > 0 && !mv.immobilized) modParts.push("No opportunity attacks");
    if (modParts.length) {
      const mvFacts = [
        ["Effective speed", maxFt + " ft"],
        ["Remaining", remFt + " ft" + (usedFt > 0 ? (" (" + usedFt + " ft used)") : "")]
      ];
      if (dashCount > 0) mvFacts.push(["Dash", dashMult + "× (" + dashCount + " active)"]);
      if (bonusMoveFt > 0) mvFacts.push(["Bonus movement", "+" + bonusMoveFt + " ft"]);
      if (noOaMoveFt > 0) mvFacts.push(["Opportunity attacks", "No opportunity attacks for " + noOaMoveFt + " ft"]);
      frag.append(_playerInitMakeSituationalPill({
        id: "playerEconMoveModPill",
        isMainSheet,
        className: "is-ready",
        label: modParts.join(" · "),
        dataset: { playerMoveModPill: "true" },
        popoverTitle: "Movement Modifiers",
        popoverFacts: mvFacts,
        popoverNote: dashCount > 0
          ? "Dash: Gain extra movement for the current turn equal to your speed after applying modifiers."
          : "Movement: Temporary movement modifiers active for this turn."
      }));
    }
  }

  // 6b. Readied Action clickable situational provenance pill (opens showMathPopover; Trigger remains in #reaction)
  const readied = econ?.readiedAction || null;
  if (readied) {
    const rTitle = "Readied: " + (readied.actionName || "Action");
    const rFacts = [
      ["Action", readied.actionName || "Action"],
      ["Trigger", String(readied.trigger || "Declared trigger")],
      ["Reaction", econ?.canReaction ? "Ready to trigger in Reactions" : "Reaction spent/blocked"]
    ];
    frag.append(_playerInitMakeSituationalPill({
      id: "playerEconTriggerReadiedBtn",
      isMainSheet,
      className: econ?.canReaction ? "is-gold" : "is-spent",
      label: rTitle,
      dataset: { playerEconReadiedTrigger: "true", playerReadiedStatus: "true" },
      popoverTitle: rTitle,
      popoverFacts: rFacts,
      popoverNote: "Ready: Trigger from the Reactions section when the declared trigger occurs (consumes your Reaction)."
    }));
  }

  // 7. Live Turn-State Situational Provenance Pills (Disengaged, Dodging, Ambushing, Lockout / Shocked)
  if (econ?.disengaged) {
    frag.append(_playerInitMakeSituationalPill({
      id: "playerEconDisengagedBadge",
      isMainSheet,
      className: "gmEconTurnStatusBadge is-gold",
      label: "Disengaged",
      dataset: { playerDisengagedBadge: "true" },
      popoverTitle: "Disengaged",
      popoverFacts: [["Duration", "Until the end of your current turn"]],
      popoverNote: "Disengage: Your movement doesn't provoke opportunity attacks for the rest of the turn."
    }));
  }
  if (econ?.dodging && !econ?.dodgeSuppressed) {
    frag.append(_playerInitMakeSituationalPill({
      id: "playerEconDodgingBadge",
      isMainSheet,
      className: "gmEconTurnStatusBadge is-gold",
      label: "Dodging",
      dataset: { playerDodgingBadge: "true" },
      popoverTitle: "Dodging",
      popoverFacts: [
        ["Attack rolls against you", "Disadvantage (if you can see the attacker)"],
        ["Dexterity saves", "Advantage"],
        ["Duration", "Until the start of your next turn"]
      ],
      popoverNote: "Dodge: Ends early if you become incapacitated or your speed drops to 0."
    }));
  }
  if (econ?.ambushing && !econ?.lockedOut) {
    frag.append(_playerInitMakeSituationalPill({
      id: "playerEconAmbushingBadge",
      isMainSheet,
      className: "gmEconTurnStatusBadge is-gold",
      label: "Ambushing",
      dataset: { playerAmbushingBadge: "true" },
      popoverTitle: "Ambushing",
      popoverFacts: [["Duration", "Active for this turn"]],
      popoverNote: "Ambush: Situational ambush state is active on this turn."
    }));
  }
  if (econ?.lockedOut) {
    const condName = econ.lockCondition || "Incapacitated";
    frag.append(_playerInitMakeSituationalPill({
      id: "",
      isMainSheet,
      className: "gmEconLockNotice is-locked",
      label: condName + " — Actions locked",
      popoverTitle: condName,
      popoverFacts: [["Action economy", "Cannot take actions, bonus actions, or reactions"]],
      popoverNote: condName + ": While this condition is active, your action economy is locked out."
    }));
  } else if (econ?.shocked) {
    frag.append(_playerInitMakeSituationalPill({
      id: "",
      isMainSheet,
      className: "gmEconLockNotice is-shocked",
      label: "Shocked — Action or Bonus, no Reaction",
      popoverTitle: "Shocked",
      popoverFacts: [
        ["Turn choice", "Take an Action OR a Bonus Action (not both)"],
        ["Reactions", "Blocked"]
      ],
      popoverNote: "Shocked: You can't take reactions, and on your turn you can take either an action or a bonus action, not both."
    }));
  }

  return frag;
}
function _playerInitRenderPromptBanner(banner, profile, session, pc, actorKey, isMainSheet, econ = null, activeSurface = null) {
  if (!banner) return;
  const bKey = actorKey + "|" + pc.turnSeq + "|" + pc.phase + "|" + (pc.surprised ? "s" : "") + (pc.ambushing ? "a" : "");
  let state = _playerInitBoundaryCache.get(bKey) || null;
  if (!state && pc.round === 1 && pc.phase === "onTurn" && !pc.hasActedInCombat && typeof collectActorInitiativeTriggers === "function") {
    state = {
      prompts: collectActorInitiativeTriggers(profile, session, {
        round: 1,
        hasActedInCombat: false,
        initialPhase: pc.phase,
        includeFirstTurn: true,
        surprised: Boolean(pc.surprised),
        ambushing: Boolean(pc.ambushing)
      }),
      expiredEffects: [],
      expiredConditions: [],
      rechargedPools: [],
      seededEffects: [],
      summaryDismissed: false
    };
    _playerInitBoundaryCache.set(bKey, state);
  }
  const dismissed = new Set(Array.isArray(pc.dismissedPromptIds) ? pc.dismissedPromptIds : []);
  const activePrompts = state ? (state.prompts || []).filter(p => p && p.id && p.applicable !== false && !dismissed.has(p.id)) : [];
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
    if (pr.source) {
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
        openCastChooser("reaction", ev.currentTarget, pr.powerName || pr.name, {
          onCastComplete: () => dismissOne(pr.id, "Cast " + titleText)
        });
      });
      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.textContent = "Skip";
      skipBtn.addEventListener("click", () => dismissOne(pr.id, "Skipped " + titleText));
      right.append(castBtn, skipBtn);
    } else if (pr.kind === "actionGrant") {
      const isDelegated = Boolean(pr.grant?.resolutionKind === "delegated" && pr.grant?.delegateActionName);
      const isActionable = Boolean(pr.isReaction || pr.resourceId || pr.pointPool || pr.grant?.toggleEffect || isDelegated);
      const tScope = String(pr.targetScope || pr.grant?.targetScope || "self").trim();
      const isAllyScoped = tScope === "selfOrAllies" || tScope === "allies" || tScope === "selfAndAllies";
      const comps = Array.isArray(session.companions) ? session.companions.filter(c => c && c.id) : [];
      const selectedTargetIds = new Set(tScope === "allies" && comps.length ? [String(comps[0].id)] : []);
      let includeSelf = tScope !== "allies" || !comps.length;
      if (isActionable && isAllyScoped && comps.length) {
        const chipBar = document.createElement("div");
        chipBar.className = "swPropChips";
        if (tScope !== "allies") {
          const selfChip = document.createElement("button");
          selfChip.type = "button";
          selfChip.className = "allyTargetChip";
          selfChip.setAttribute("aria-pressed", String(includeSelf));
          selfChip.textContent = "Self";
          selfChip.addEventListener("click", () => {
            includeSelf = !includeSelf;
            if (!includeSelf && !selectedTargetIds.size) includeSelf = true;
            selfChip.setAttribute("aria-pressed", String(includeSelf));
          });
          chipBar.append(selfChip);
        }
        for (const comp of comps) {
          const cChip = document.createElement("button");
          cChip.type = "button";
          cChip.className = "allyTargetChip";
          const cid = String(comp.id);
          cChip.setAttribute("aria-pressed", String(selectedTargetIds.has(cid)));
          cChip.textContent = String(comp.name || "Companion");
          cChip.addEventListener("click", () => {
            if (selectedTargetIds.has(cid)) selectedTargetIds.delete(cid);
            else selectedTargetIds.add(cid);
            cChip.setAttribute("aria-pressed", String(selectedTargetIds.has(cid)));
          });
          chipBar.append(cChip);
        }
        left.append(chipBar);
      }
      if (isActionable) {
        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "swActionUseBtn";
        useBtn.textContent = pr.grant?.toggleEffect ? "Activate" : "Use";
        useBtn.disabled = pr.canAfford === false;
        useBtn.addEventListener("click", () => {
          update((pr.grant?.toggleEffect ? "Activated " : "Used ") + titleText, (next, prof) => {
            if (typeof executeActorInitiativeTriggerPure === "function") {
              executeActorInitiativeTriggerPure(prof, next, pr, {
                mutateInPlace: true,
                reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1),
                includesSelf: includeSelf,
                targetCompanionIds: [...selectedTargetIds]
              });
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
    } else if (pr.kind === "repeatSave" && pr.save?.ability) {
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
          setSessionTempHp(next, amt, { profile: prof, sourceName: titleText });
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

function _playerInitBuildInspirationPip(session, { isMainSheet = true } = {}) {
  const hasInsp = Boolean(session?.inspiration);
  const btn = document.createElement("button");
  btn.type = "button";
  if (isMainSheet) btn.id = "playerEconInspirationPip";
  btn.className = "gmEconStatusPill is-slot-inspiration " + (hasInsp ? "is-gold" : "is-spent");
  btn.dataset.playerEconSlot = "inspiration";
  btn.dataset.playerEconState = hasInsp ? "ready" : "spent";
  btn.setAttribute("aria-pressed", String(hasInsp));
  btn.setAttribute("aria-label", hasInsp ? "Inspiration: Ready (click to spend)" : "Inspiration: Empty (click to gain)");
  const lbl = document.createElement("span");
  lbl.textContent = "Inspiration";
  const pip = document.createElement("span");
  pip.className = "pip is-turn-pip" + (hasInsp ? " is-filled" : "");
  pip.dataset.turnPipSlot = "inspiration";
  pip.setAttribute("aria-hidden", "true");
  pip.append(makeTurnPipSvg("inspiration"));
  btn.append(lbl, pip);
  btn.addEventListener("click", () => {
    const nextVal = !hasInsp;
    update(nextVal ? "Gained Inspiration" : "Spent Inspiration", next => {
      next.inspiration = nextVal;
    });
  });
  return btn;
}

function _playerInitTriggerEnter(profile, session, activeSurface, enterOpts = null) {
  const actorKey = _playerInitActorKey(profile, activeSurface);
  _playerInitEnsureLoadedThen(() => {
    let transitionRes = null;
    const txOpts = Object.assign({ mutateInPlace: true }, enterOpts && typeof enterOpts === "object" ? enterOpts : {});
    update("Enter Initiative", (next, prof) => {
      transitionRes = resolvePlayerInitiativeTransitions(prof, next, "enter", txOpts);
    });
    if (transitionRes && transitionRes.ok && transitionRes.nextSession?.playerCombat) {
      const nextPc = transitionRes.nextSession.playerCombat;
      _playerInitBoundaryCache.set(actorKey + "|" + nextPc.turnSeq + "|" + nextPc.phase + "|" + (nextPc.surprised ? "s" : "") + (nextPc.ambushing ? "a" : ""), {
        prompts: transitionRes.prompts || [],
        expiredEffects: transitionRes.expiredEffects || [],
        expiredConditions: transitionRes.expiredConditions || [],
        rechargedPools: transitionRes.rechargedPools || [],
        seededEffects: transitionRes.seededEffects || [],
        consumedConsumableBonuses: transitionRes.consumedConsumableBonuses || [],
        summaryDismissed: false
      });
      if (Array.isArray(transitionRes.consumedConsumableBonuses) && transitionRes.consumedConsumableBonuses.length && typeof activeSurface?.hostAdapter?.notify === "function") {
        activeSurface.hostAdapter.notify(transitionRes.summary || "Entered Initiative");
      }
      if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
      else render();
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
    if (stdId === "dodge" && typeof resolveActorTurnEconomy === "function") {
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
  } else if (readied.kind === "actionGrant") {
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

function _selectedChoiceLabelsForTrigger(trig, pNow, sNow, triggerChoiceSelections) {
 const tcOpts = Array.isArray(trig?.triggerChoices?.options) ? trig.triggerChoices.options.filter(o => o && o.id) : [];
 if (!tcOpts.length) return [];
 const tcMode = String(trig.triggerChoices.mode || "single").trim().toLowerCase() === "multi" ? "multi" : "single";
 const selIds = triggerChoiceSelections?.get?.(trig.id) || (tcMode === "single" ? [String(tcOpts[0].id)] : []);
 return selIds.map(id => {
  const found = tcOpts.find(o => String(o.id) === String(id));
  if (!found) return "";
  return typeof resolveTriggerChoiceDisplayText === "function"
   ? resolveTriggerChoiceDisplayText(found.label || found.id, pNow, sNow)
   : String(found.label || found.id);
 }).filter(Boolean);
}

function _playerInitLaunchReadiedAction(readied, triggerBtn, liveProfile, liveSession, activeSurface, isComp = false) {
  if (!readied || !liveProfile || !liveSession) return;
  if (readied.kind === "weapon") {
    const raging = Boolean(liveSession?.rage);
    let item = null;
    let stats = null;
    if (readied.isUnarmed || readied.weaponId === "unarmed") {
      item = { id: "unarmed", name: "Unarmed strike", unarmed: true };
      stats = unarmedWeaponStats(liveProfile, raging, liveSession);
    } else if (readied.statblockActionName && Array.isArray(liveProfile.statblock?.actions)) {
      const sbAct = liveProfile.statblock.actions.find(a => a && a.name === readied.statblockActionName);
      if (sbAct) {
        item = { id: "sb:" + sbAct.name, name: sbAct.name, isStatblockAttack: true, statblockAction: sbAct };
        stats = buildStatblockWeaponAttackStats(sbAct, liveProfile, liveSession);
      }
    } else {
      const targetName = typeof normalizeName === "function" ? normalizeName(readied.weaponName || readied.actionName) : String(readied.weaponName || readied.actionName || "").toLowerCase();
      const eq = (liveSession.equipped || []).find(g => g && g.equipped && (
        (readied.weaponId && g.id === readied.weaponId) ||
        ((typeof normalizeName === "function" ? normalizeName(g.name) : String(g.name || "").toLowerCase()) === targetName)
      ));
      if (eq) {
        item = eq;
        stats = weaponStats(liveProfile, eq, raging, liveSession);
      } else {
        const cw = (resolveConjuredWeapons(liveProfile, liveSession) || []).find(c => c && (
          (readied.weaponId && c.id === readied.weaponId) ||
          ((typeof normalizeName === "function" ? normalizeName(c.name) : String(c.name || "").toLowerCase()) === targetName)
        ));
        if (cw?.item && cw?.stats) { item = cw.item; stats = cw.stats; }
      }
    }
    if (!item || !stats) {
      item = { id: "unarmed", name: "Unarmed strike", unarmed: true };
      stats = unarmedWeaponStats(liveProfile, raging, liveSession);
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
  if (readied.kind === "power") {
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
    if (stdId === "hide") {
      openHideAttemptDialog({
        trigger: triggerBtn || null,
        profile: liveProfile,
        session: liveSession,
        surfaceCtx: activeSurface || undefined,
        title: "Hide (Readied)",
        zoneLabel: "Reaction",
        zone: "reaction"
      });
    } else if (stdId === "use-object" || stdId === "useobject") {
      openObjectInteractionDialog(liveProfile, liveSession, { trigger: triggerBtn || null, surfaceCtx: activeSurface || undefined });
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
      if (!_playerInitLazyLoading) {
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
      const compOverridesWrap = _playerInitBuildOverridesMenu(econ, {
        isMainSheet: false,
        onOverrideSlot: (slot, shouldSpend) => {
          if (slot === "movement") {
            runCompUpdate("Reset companion Movement", prevTe => setActorMovementUsedPure(prevTe, 0).turnEconomy);
            return;
          }
          const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot.charAt(0).toUpperCase() + slot.slice(1));
          const undoLabel = slot === "dash" && !shouldSpend
            ? "Refunded companion Dash"
            : ((shouldSpend ? "Marked companion " : "Restored companion ") + slotLabel + (shouldSpend ? " spent" : " ready"));
          runCompUpdate(undoLabel, (prevTe, ownerNext) => (
            shouldSpend
              ? spendActorTurnSlotPure(prevTe, slot, {
                turnStamp: "pc:" + ownerNext.playerCombat.turnSeq,
                reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1)
              })
              : refundActorTurnSlotPure(prevTe, slot)
          ).turnEconomy);
        }
      });
      if (compOverridesWrap) row1.append(compOverridesWrap);
    }

    const row2 = document.createElement("div");
    row2.className = "gmEconBar";
    row2.setAttribute("role", "group");
    row2.setAttribute("aria-label", "Companion turn action economy");
    row2.append(_playerInitBuildEconPills(econ, {
      isMainSheet: false,
      canMutate: canCompMutate,
      onAdjustMovement: deltaFeet => {
        const label = deltaFeet > 0 ? ("Spent " + deltaFeet + " ft companion movement") : ("Restored " + Math.abs(deltaFeet) + " ft companion movement");
        runCompUpdate(label, prevTe => adjustActorMovementUsedPure(prevTe, deltaFeet, { maxFeet: econ?.movement?.maxFeet }).turnEconomy);
      },
      onSwitchMultiattackBranch: (branchId, branchLabel) => {
        runCompUpdate("Switched companion Multiattack: " + branchLabel, prevTe => {
          const res = selectActorMultiattackBranchPure(profile, prevTe, branchId, { spendAction: false });
          return res.ok ? res.turnEconomy : prevTe;
        });
      },
      onSetSlot: (slot, nextRem, curRem, maxRem) => {
        const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot === "bonusAttack" ? "Bonus Attack" : (slot.charAt(0).toUpperCase() + slot.slice(1)));
        runCompUpdate("Set companion " + slotLabel + " to " + nextRem + " of " + maxRem, (prevTe, ownerNext) => (
          setActorTurnSlotRemainingPure(prevTe, slot, nextRem, {
            currentRemaining: curRem,
            maxRemaining: maxRem,
            turnStamp: "pc:" + ownerNext.playerCombat.turnSeq,
            reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1),
            attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
            offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
          }).turnEconomy
        ));
      },
      onSetMaQuota: (stepKey, stepName, nextRem, curRem) => {
        const delta = nextRem - curRem;
        if (delta === 0) return;
        runCompUpdate((delta < 0 ? "Spent companion " : "Refunded companion ") + stepName, prevTe => {
          let cur = prevTe;
          for (let i = 0; i < Math.abs(delta); i++) {
            const res = delta < 0
              ? spendActorMultiattackQuotaStepPure(profile, cur, stepKey, { force: true })
              : refundActorMultiattackQuotaStepPure(profile, cur, stepKey);
            if (!res.ok) break;
            cur = res.turnEconomy;
          }
          return cur;
        });
      },
      onSetSpecialPool: (spPool, nextRem, curRem, maxRem) => {
        runCompUpdate("Set companion " + (spPool.label || "Special Reaction") + " to " + nextRem + " of " + maxRem, (prevTe, ownerNext) => (
          setActorTurnSlotRemainingPure(prevTe, "specialReaction", nextRem, {
            currentRemaining: curRem,
            maxRemaining: maxRem,
            poolId: spPool.id,
            turnStamp: "pc:" + ownerNext.playerCombat.turnSeq
          }).turnEconomy
        ));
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
    enterBtn.addEventListener("click", ev => {
      _playerInitEnsureLoadedThen(() => {
        if (typeof openEnterInitiativeDialogImpl === "function") {
          openEnterInitiativeDialogImpl({
            profile,
            session,
            trigger: ev.currentTarget || enterBtn,
            surfaceCtx: activeSurface
          });
        } else {
          _playerInitTriggerEnter(profile, session, activeSurface);
        }
      });
    });
    row.append(lbl, enterBtn);
    bar.append(row);
    return;
  }

  // Active (in initiative) state
  if (typeof resolveActorTurnEconomy !== "function") {
    if (!_playerInitLazyLoading) {
      _playerInitLazyLoading = true;
      ensureTurnEconomyLoaded().finally(() => {
        _playerInitLazyLoading = false;
        if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
        else render();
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
        : (pc.firstTurnStarted === false
          ? ("Start Turn · Round " + pc.round)
          : (pc.extraFirstRoundTurnPending && pc.round === 1 ? "Start Turn · Round 1 (Extra Turn)" : ("Start Turn · Round " + (pc.round + 1))));
      update(undoLabel, (next, prof) => {
        transitionRes = resolvePlayerInitiativeTransitions(prof, next, actionKind, { mutateInPlace: true });
      });
      if (transitionRes && transitionRes.ok && transitionRes.nextSession?.playerCombat) {
        const nextPc = transitionRes.nextSession.playerCombat;
        _playerInitBoundaryCache.set(actorKey + "|" + nextPc.turnSeq + "|" + nextPc.phase + "|" + (nextPc.surprised ? "s" : "") + (nextPc.ambushing ? "a" : ""), {
          prompts: transitionRes.prompts || [],
          expiredEffects: transitionRes.expiredEffects || [],
          expiredConditions: transitionRes.expiredConditions || [],
          rechargedPools: transitionRes.rechargedPools || [],
          seededEffects: transitionRes.seededEffects || [],
          summaryDismissed: false
        });
        if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
        else render();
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
  const attackForgoGrants = typeof resolveActorAttackForgoGrants === "function" ? resolveActorAttackForgoGrants(profile, session) : [];
  if (canMutate) {
    const overridesWrap = _playerInitBuildOverridesMenu(econ, {
      isMainSheet,
      onOverrideSlot: (slot, shouldSpend) => {
        if (slot === "movement") {
          update("Reset Movement", next => {
            if (!next.playerCombat?.active) return;
            next.playerCombat.turnEconomy = setActorMovementUsedPure(next.playerCombat.turnEconomy, 0).turnEconomy;
          });
          return;
        }
        const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot === "attackForgo" ? "Forgone Attack" : (slot.charAt(0).toUpperCase() + slot.slice(1)));
        const undoLabel = slot === "dash" && !shouldSpend
          ? "Refunded Dash"
          : (slot === "attackForgo" && !shouldSpend
            ? "Refunded forgone attack"
            : ((shouldSpend ? "Marked " : "Restored ") + slotLabel + (shouldSpend ? " spent" : " ready")));
        const afRefundSpec = attackForgoGrants[0]?.attackForgo || null;
        update(undoLabel, next => {
          if (!next.playerCombat?.active) return;
          const nextTe = (shouldSpend
            ? spendActorTurnSlotPure(next.playerCombat.turnEconomy, slot, {
              turnStamp: "pc:" + next.playerCombat.turnSeq,
              reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1)
            })
            : refundActorTurnSlotPure(next.playerCombat.turnEconomy, slot, slot === "attackForgo" ? {
              count: 1,
              attackForgo: afRefundSpec,
              movePerAttackFeet: afRefundSpec ? afRefundSpec.movePerAttackFeet : 10,
              noOpportunityAttacks: afRefundSpec ? afRefundSpec.noOpportunityAttacks : Boolean(econ?.noOpportunityAttacksMoveFeet > 0)
            } : {})).turnEconomy;
          next.playerCombat.turnEconomy = nextTe;
          if (slot === "reaction") next.reactionUsed = Boolean(nextTe.reactionUsed);
        });
      }
    });
    if (overridesWrap) controls.append(stepBtn, overridesWrap, showUnavailBtn, exitBtn);
    else controls.append(stepBtn, showUnavailBtn, exitBtn);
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
    onAdjustMovement: deltaFeet => {
      const label = deltaFeet > 0 ? ("Spent " + deltaFeet + " ft movement") : ("Restored " + Math.abs(deltaFeet) + " ft movement");
      update(label, next => {
        if (!next.playerCombat?.active) return;
        next.playerCombat.turnEconomy = adjustActorMovementUsedPure(next.playerCombat.turnEconomy, deltaFeet, { maxFeet: econ?.movement?.maxFeet }).turnEconomy;
      });
    },
    onSwitchMultiattackBranch: (branchId, branchLabel) => {
      update("Switched Multiattack: " + branchLabel, (next, prof) => {
        if (!next.playerCombat?.active) return;
        const res = selectActorMultiattackBranchPure(prof || profile, next.playerCombat.turnEconomy, branchId, { spendAction: false });
        if (res.ok) next.playerCombat.turnEconomy = res.turnEconomy;
      });
    },
    onSetSlot: (slot, nextRem, curRem, maxRem) => {
      const slotLabel = slot === "objectInteraction" ? "Object Interaction" : (slot === "bonusAttack" ? "Bonus Attack" : (slot.charAt(0).toUpperCase() + slot.slice(1)));
      update("Set " + slotLabel + " to " + nextRem + " of " + maxRem, next => {
        if (!next.playerCombat?.active) return;
        const res = setActorTurnSlotRemainingPure(next.playerCombat.turnEconomy, slot, nextRem, {
          currentRemaining: curRem,
          maxRemaining: maxRem,
          turnStamp: "pc:" + next.playerCombat.turnSeq,
          reactionsPerRound: Math.max(1, Number(econ?.reactionsPerRound) || 1),
          attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
          offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
        });
        next.playerCombat.turnEconomy = res.turnEconomy;
        if (slot === "reaction") next.reactionUsed = Boolean(res.turnEconomy.reactionUsed);
      });
    },
    onSetMaQuota: (stepKey, stepName, nextRem, curRem) => {
      const delta = nextRem - curRem;
      if (delta === 0) return;
      update((delta < 0 ? "Spent " : "Refunded ") + stepName, (next, prof) => {
        if (!next.playerCombat?.active) return;
        let cur = next.playerCombat.turnEconomy;
        for (let i = 0; i < Math.abs(delta); i++) {
          const res = delta < 0
            ? spendActorMultiattackQuotaStepPure(prof || profile, cur, stepKey, { force: true })
            : refundActorMultiattackQuotaStepPure(prof || profile, cur, stepKey);
          if (!res.ok) break;
          cur = res.turnEconomy;
        }
        next.playerCombat.turnEconomy = cur;
      });
    },
    onSetSpecialPool: (spPool, nextRem, curRem, maxRem) => {
      update("Set " + (spPool.label || "Special Reaction") + " to " + nextRem + " of " + maxRem, next => {
        if (!next.playerCombat?.active) return;
        next.playerCombat.turnEconomy = setActorTurnSlotRemainingPure(next.playerCombat.turnEconomy, "specialReaction", nextRem, {
          currentRemaining: curRem,
          maxRemaining: maxRem,
          poolId: spPool.id,
          turnStamp: "pc:" + next.playerCombat.turnSeq
        }).turnEconomy;
      });
    }
  }));
  if (!profile.isCompanion && !profile.isStatblock) {
    row2.append(_playerInitBuildInspirationPip(session, { isMainSheet }));
  }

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
  if (row.dataset?.attackForgo === "true") return true;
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
  const allPowers = knownPowerRecords(profile, "", session);
  const actionPowers = allPowers.filter(p => (powerMatchesCastingPeriod(p, "Action")));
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
  const rows = [];
  for (const el of Array.from(container.children)) {
    if (!el || el.nodeType !== 1 || el.dataset?.playerInitEmptyCue) continue;
    if (el.classList.contains("sbTraitsBox")) {
      for (const ch of Array.from(el.children)) {
        if (ch && ch.nodeType === 1 && !ch.dataset?.playerInitEmptyCue &&
            (ch.classList.contains("swAction") || ch.classList.contains("swActionRow"))) {
          rows.push(ch);
        }
      }
      continue;
    }
    if (el.classList.contains("swAction") || el.classList.contains("swActionRow") || el.tagName === "DIV") {
      rows.push(el);
    }
  }
  return rows;
}

function applyInitiativeActionFilterToContainers(containers, opts = {}) {
  if (typeof document === "undefined" || !containers) return;
  const { action, bonus, reaction, free, freeWrap } = containers;

  // Clean up any stale filter artifacts first
  for (const zone of [action, bonus, reaction, free]) {
    if (!zone) continue;
    zone.querySelectorAll("[data-player-init-empty-cue]").forEach(el => el.remove());
    zone.querySelectorAll("[data-player-init-req]").forEach(el => el.remove());
    zone.querySelectorAll(".is-turn-unavailable, [data-turn-unavailable-reason]").forEach(el => {
      el.classList.remove("is-turn-unavailable");
      if (el.getAttribute("data-gm-cap-hidden") !== "true") el.hidden = false;
      delete el.dataset.turnUnavailableReason;
      el.querySelectorAll(".swActionUseBtn[data-tc-prev-disabled]").forEach(btn => {
        btn.disabled = btn.dataset.tcPrevDisabled === "true";
        delete btn.dataset.tcPrevDisabled;
      });
    });
    for (const ch of Array.from(zone.children)) {
      if (ch && ch.nodeType === 1 && ch.classList.contains("sbTraitsBox")) {
        ch.hidden = !Array.from(ch.children).some(sub => !sub.hidden);
      }
    }
  }
  if (freeWrap && free) {
    freeWrap.hidden = !Array.from(free.children).some(el => !el.hidden);
  }

  if (!opts || !opts.active) return;
  const econ = opts.econ || null;
  if (!econ) return;

  const timingOnly = Boolean(opts.timingOnly);
  const isOnTurn = opts.isOnTurn !== undefined ? Boolean(opts.isOnTurn) : (opts.phase !== "betweenTurns");
  const showUnavailable = Boolean(opts.showUnavailable);
  const showEmptyCues = timingOnly ? Boolean(opts.showEmptyCues) : (opts.showEmptyCues !== false);
  const round = Math.max(1, Number(opts.round) || 1);
  const hasActedInCombat = Boolean(opts.hasActedInCombat);
  const surprised = Boolean(opts.surprised);
  const onlyLeveledActionPowers = Boolean(opts.onlyLeveledActionPowers);
  const oiFullySpent = Boolean(opts.oiFullySpent);
  const anySpecialRx = Boolean(
    econ.anySpecialReactionAvailable ||
    (Array.isArray(econ.specialReactionPools) && econ.specialReactionPools.some(p => p.available))
  );
  const evalCtx = opts.evalCtx || {
    inCombat: true,
    playerCombat: opts.playerCombat || null,
    phase: isOnTurn ? "onTurn" : "betweenTurns",
    round,
    hasActedInCombat,
    surprised,
    econ,
    turnEconomy: opts.turnEconomy || null,
    onlyLeveledActionPowers,
    oiFullySpent
  };
  const hasPureEval = typeof evaluateGrantInitiativeApplicability === "function";

  const _evalRowForZone = (row, zoneName) => {
    const ds = row.dataset || {};
    let reactionPoolId = String(ds.reactionPoolId || "").trim();
    if (!reactionPoolId && zoneName === "reaction" && !econ.canReaction && anySpecialRx && typeof econ.canUseSpecialReaction === "function") {
      const spRes = econ.canUseSpecialReaction({
        actionName: _playerInitRowTitleText(row),
        name: ds.actionBaseKey || ds.actionKey || "",
        isOpportunityAttack: ds.actionId === "opportunity-attack" || ds.actionKey === "opportunity attack",
        triggerEvent: String(ds.triggerEvents || "").split(",")[0] || ""
      });
      if (spRes?.allowed && spRes.pool?.id) reactionPoolId = spRes.pool.id;
    }
    const grantMeta = {
      zone: timingOnly ? "" : zoneName,
      isAlwaysVisible: false,
      outOfCombatOnly: ds.outOfCombatOnly === "true",
      requiresNotSurprised: ds.requiresNotSurprised === "true",
      triggerEvents: ds.triggerEvents || "",
      firstTurnOnly: ds.firstTurnOnly === "true",
      firstRoundOnly: ds.firstRoundOnly === "true",
      cadence: ds.cadence || "",
      grantKey: ds.grantKey || ds.actionId || ds.actionKey || "",
      reactionPoolId,
      isWeaponOrAttack: (!timingOnly && zoneName === "action") ? _playerInitIsWeaponOrAttackRow(row, econ) : false,
      isPowerCast: (!timingOnly && zoneName === "action") ? _playerInitIsPowerCastRow(row) : false,
      isObjectInteraction: (!timingOnly && zoneName === "special") ? _playerInitIsObjectInteractionRow(row) : false,
      isOffhandAttack: ds.offhandAttack === "true"
    };
    return evaluateGrantInitiativeApplicability(grantMeta, evalCtx);
  };

  const applyZone = (zone, evaluateRow, emptyCueText) => {
    if (!zone) return;
    const rows = _playerInitActionZoneRows(zone);
    if (!rows.length) return;
    let visibleCount = 0;
    for (const row of rows) {
      if (row.getAttribute("data-gm-cap-hidden") === "true") continue;
      if (_playerInitRowHasAlwaysVisibleControl(row)) {
        row.hidden = false;
        visibleCount++;
        continue;
      }
      const res = evaluateRow(row);
      const reason = typeof res === "string"
        ? res
        : (res && res.applicable === false ? (res.reason || "Unavailable") : "");
      if (!reason) {
        row.hidden = false;
        visibleCount++;
        if (res && res.pill) _playerInitAppendReqPill(row, res.pill);
        continue;
      }
      row.dataset.turnUnavailableReason = reason;
      const revealCondUnmet = Boolean(res && res.isTurnConditionUnmet && !getHideUnavailableConditionalActions());
      if (showUnavailable || revealCondUnmet) {
        row.hidden = false;
        row.classList.add("is-turn-unavailable");
        _playerInitAppendReqPill(row, reason);
        if (res && res.isTurnConditionUnmet) {
          row.querySelectorAll(".swActionUseBtn").forEach(btn => {
            if (btn.dataset.tcPrevDisabled === undefined) btn.dataset.tcPrevDisabled = String(Boolean(btn.disabled));
            btn.disabled = true;
          });
        }
        visibleCount++;
      } else {
        row.hidden = true;
      }
    }
    if (showEmptyCues && !showUnavailable && visibleCount === 0 && emptyCueText) {
      const cue = document.createElement("div");
      cue.className = "muted";
      cue.dataset.playerInitEmptyCue = "true";
      cue.textContent = emptyCueText;
      zone.append(cue);
    }
  };

  const actionEmptyCue = isOnTurn
    ? (econ.lockedOut ? (econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out")) : "Action spent")
    : "Off-turn";
  applyZone(action, row => {
    if (hasPureEval) return _evalRowForZone(row, "action");
    if (timingOnly) return "";
    if (!isOnTurn) return "Off-turn";
    if (!econ.canAction && !econ.canContinueAttackAction) return "Action spent";
    if (!econ.canAction && econ.canContinueAttackAction) {
      return _playerInitIsWeaponOrAttackRow(row, econ) ? "" : "Action spent";
    }
    if (econ.bonusPowerCast && _playerInitIsPowerCastRow(row)) {
      return onlyLeveledActionPowers ? "Bonus power cast" : { pill: "At-will only" };
    }
    return "";
  }, actionEmptyCue);

  const bonusEmptyCue = isOnTurn
    ? (econ.lockedOut ? (econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out")) : "Bonus spent")
    : "Off-turn";
  applyZone(bonus, row => {
    const baseRes = hasPureEval
      ? _evalRowForZone(row, "bonus")
      : (timingOnly ? "" : (!isOnTurn ? "Off-turn" : (!econ.canBonus ? ((econ.canContinueBonusAttack && row.dataset?.offhandAttack === "true") ? "" : "Bonus spent") : "")));
    const baseBlocked = typeof baseRes === "string" ? Boolean(baseRes) : (baseRes && baseRes.applicable === false);
    if (baseBlocked) return baseRes;
    const rawTc = row.dataset?.turnCondition;
    if (!timingOnly && rawTc && !(econ.canContinueBonusAttack && row.dataset?.offhandAttack === "true")) {
      let parsedTc = null;
      try { parsedTc = JSON.parse(rawTc); } catch (_) { parsedTc = null; }
      if (parsedTc) {
        const tcRes = evaluateTurnCondition(parsedTc, econ, {
          profile: opts.profile || null,
          session: opts.session || null,
          turnEconomy: opts.turnEconomy || null
        });
        if (tcRes && !tcRes.met) {
          return { applicable: false, reason: tcRes.reason || "Condition unmet", isTurnConditionUnmet: true };
        }
      }
    }
    return baseRes;
  }, bonusEmptyCue);

  const rxBlockedLabel = econ.lockedOut
    ? ((econ.lockCondition || "Incapacitated") + " — reactions locked")
    : ((econ.reactionBlockedThisTurn && !econ.reactionUsed && (econ.reactionsRemainingThisRound === undefined || Number(econ.reactionsRemainingThisRound) > 0)) ? "1 reaction/turn" : "Reaction used");
  applyZone(reaction, row => {
    if (row.dataset?.readiedActionRow === "true") {
      if (timingOnly) return "";
      return !econ.canReaction ? rxBlockedLabel : "";
    }
    if (hasPureEval) return _evalRowForZone(row, "reaction");
    if (timingOnly) return "";
    if (!econ.canReaction && !anySpecialRx) return rxBlockedLabel;
    return "";
  }, rxBlockedLabel);

  applyZone(free, row => {
    if (!timingOnly && row.dataset?.extraActionRow === "true") {
      if (!isOnTurn) return "Off-turn";
      if (econ.lockedOut) return econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out");
      if (Number(econ.extraActionsGranted) >= 1) return "Used this turn";
      if (econ.hasExtraActionFeature && Number(econ.extraActionUsesRemaining) <= 0) return "0 uses left";
    }
    if (hasPureEval) return _evalRowForZone(row, "special");
    if (timingOnly) return "";
    if (_playerInitIsObjectInteractionRow(row)) {
      if (!isOnTurn) return "Off-turn";
      if (oiFullySpent) return "Object Interaction used";
    }
    return "";
  }, "");

  if (free) {
    for (const ch of Array.from(free.children)) {
      if (ch && ch.nodeType === 1 && ch.classList.contains("sbTraitsBox")) {
        ch.hidden = !Array.from(ch.children).some(sub => !sub.hidden);
      }
    }
  }
  if (freeWrap && free) {
    freeWrap.hidden = !Array.from(free.children).some(el => !el.hidden);
  }
}

function isStdActionOnlyGrant(ga) {
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  const hasGmExec = Boolean(activeSurface && resolveGmExecuteContext(activeSurface.hostAdapter?.gmExecuteContext));
  if (activeSurface && !activeSurface.hostAdapter?.showInitiativeBar && !hasGmExec) return false;
  if (!ga || typeof ga !== "object") return false;
  const zone = String(ga.zone || "").trim().toLowerCase();
  if (zone !== "bonus" && zone !== "reaction") return false;
  const rawIds = [ga.standardActionId, ...(Array.isArray(ga.standardActionIds) ? ga.standardActionIds : [])].filter(Boolean);
  if (!rawIds.length) return false;
  const allWired = rawIds.every(raw => {
    const key = String(raw).trim().toLowerCase().replace(/\s+/g, " ");
    if (key === "grapple & shove" || key === "grapple/shove") return true;
    return isWiredStandardActionId(raw);
  });
  if (!allWired) return false;
  if (ga.linkedRes || ga.secondaryRes) return false;
  if (ga.cost?.resourceId || ga.cost?.pointPool || Number(ga.cost?.amount) > 0) return false;
  const ag = ga.grant || {};
  if (ag.toggleEffect?.name || ag.toggleMode || ag.damage || ag.rollHeal || ag.clearConditions?.length) return false;
  const eff = String(ag.effect || "").trim();
  if (eff && eff !== "standardAction") return false;
  return true;
}

function renderStandardActionMenuRows(profile, session, containers) {
  if (typeof document === "undefined" || typeof actionEntry !== "function" || !containers || !profile || !session) return;
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  const gmExec = activeSurface ? resolveGmExecuteContext(activeSurface.hostAdapter?.gmExecuteContext) : null;
  // Strictly omit in Landing Showcase (neither initiative bar nor GM execute context)
  if (activeSurface && !activeSurface.hostAdapter?.showInitiativeBar && !gmExec) {
    for (const z of ["action", "bonus", "reaction"]) {
      containers[z]?.querySelectorAll("[data-std-actions-menu]").forEach(el => el.remove());
    }
    return;
  }
  const zoneMeta = {
    action: { title: "Standard Actions", fallback: "Dash, Disengage, Dodge, Help, Hide, Ready, Search, Stabilize" },
    bonus: { title: "Bonus Actions" },
    reaction: { title: "Reactions" }
  };
  for (const zone of ["action", "bonus", "reaction"]) {
    const host = containers[zone];
    if (!host) continue;
    host.querySelectorAll("[data-std-actions-menu]").forEach(el => el.remove());
    const items = typeof resolveConsolidatedStandardActions === "function"
      ? resolveConsolidatedStandardActions(profile, session, { zone })
      : [];
    if ((zone === "bonus" || zone === "reaction") && !items.length) continue;
    const upgraded = items.filter(a => Array.isArray(a?.sources) && a.sources.length > 0);
    const modified = items.filter(a => !upgraded.includes(a) && Array.isArray(a?.modifiers) && a.modifiers.length > 0);
    const rest = items.filter(a => !upgraded.includes(a) && !modified.includes(a));
    const ordered = [...upgraded, ...modified, ...rest];
    const previewNames = ordered.slice(0, 4).map(a => a.name).filter(Boolean);
    const summary = previewNames.length
      ? (ordered.length > previewNames.length
        ? previewNames.join(", ") + " (+" + (ordered.length - previewNames.length) + " more)"
        : previewNames.join(", "))
      : zoneMeta[zone].fallback;
    const openMenu = ev => openStandardActionsModal({
      trigger: ev?.currentTarget || null,
      profile,
      session,
      surfaceCtx: activeSurface || null,
      gmExecuteContext: gmExec || null,
      zone
    });
    const row = actionEntry(host, zoneMeta[zone].title, summary, {
      actionId: "std-actions-menu-" + zone,
      useLabel: "Open",
      details: openMenu,
      use: openMenu
    });
    row.dataset.stdActionsMenu = zone;
  }
}

function applyPlayerInitiativeActionFilter(profile, session, containers) {
  if (typeof document === "undefined" || !containers) return;

  // Render bottom-of-column Standard Actions menu rows before filtering (omitted in GM Mode / Showcase)
  renderStandardActionMenuRows(profile, session, containers);

  // Strictly omit in GM Mode and Landing Showcase (still clean up stale filter state)
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if ((activeSurface && !activeSurface.hostAdapter?.showInitiativeBar) || !profile || !session || typeof resolveActorTurnEconomy !== "function") {
    applyInitiativeActionFilterToContainers(containers, { active: false });
    return;
  }

  let econ = null;
  let isOnTurn = true;
  let showUnavailable = false;
  let activeTurnEconomy = null;
  let activePc = null;
  let round = 1;
  let hasActedInCombat = false;
  let surprised = false;

  if (profile.isCompanion) {
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (!ownerInfo || !ownerPc || !ownerPc.active) {
      applyInitiativeActionFilterToContainers(containers, { active: false });
      return;
    }
    const compEntry = (ownerPc.companions && ownerPc.companions[ownerInfo.compId]) || {
      turnEconomy: typeof createDefaultTurnEconomy === "function" ? createDefaultTurnEconomy(Boolean(session.reactionUsed)) : null
    };
    activePc = ownerPc;
    activeTurnEconomy = compEntry.turnEconomy;
    econ = resolveActorTurnEconomy(profile, session, compEntry.turnEconomy, { turnStamp: "pc:" + ownerPc.turnSeq });
    isOnTurn = ownerPc.phase !== "betweenTurns";
    showUnavailable = Boolean(ownerPc.showUnavailable);
    round = Math.max(1, Number(ownerPc.round) || 1);
    hasActedInCombat = Boolean(compEntry.hasActedInCombat);
    surprised = Boolean(econ?.surprised);
  } else {
    const pc = session.playerCombat;
    if (!pc || !pc.active) {
      applyInitiativeActionFilterToContainers(containers, { active: false });
      return;
    }
    activePc = pc;
    activeTurnEconomy = pc.turnEconomy;
    econ = resolveActorTurnEconomy(profile, session, pc.turnEconomy, { turnStamp: "pc:" + pc.turnSeq });
    isOnTurn = pc.phase !== "betweenTurns";
    showUnavailable = Boolean(pc.showUnavailable);
    round = Math.max(1, Number(pc.round) || 1);
    hasActedInCombat = Boolean(pc.hasActedInCombat);
    surprised = Boolean(econ?.surprised || (pc.active && round === 1 && !hasActedInCombat && pc.surprised));
  }
  if (!econ) {
    applyInitiativeActionFilterToContainers(containers, { active: false });
    return;
  }

  const onlyLeveledActionPowers = Boolean(econ.bonusPowerCast && _playerInitHasOnlyLeveledActionPowers(profile, session));
  let oiHasFreeRule = false;
  if (activeTurnEconomy) {
    try {
      const oi = resolveObjectInteractions(profile, session, activeTurnEconomy);
      oiHasFreeRule = Boolean(oi && (oi.freeRuleAvailable || (Array.isArray(oi.options) && oi.options.some(o => o.free && !o.used))));
    } catch (_) { oiHasFreeRule = false; }
  }
  const oiFullySpent = Boolean(econ.objectInteractionUsed && !econ.canAction && !econ.canBonus && !oiHasFreeRule);

  applyInitiativeActionFilterToContainers(containers, {
    active: true,
    profile,
    session,
    playerCombat: activePc,
    isOnTurn,
    round,
    hasActedInCombat,
    surprised,
    econ,
    turnEconomy: activeTurnEconomy,
    showUnavailable,
    onlyLeveledActionPowers,
    oiFullySpent
  });
}

function _playerInitOpenReadyAction(profile, session, activeSurface, triggerBtn = null) {
  if ((!profile || !session) || typeof setActorReadiedActionPure !== "function") return;
  const isComp = Boolean(profile.isCompanion);
  const ensureDeps = () => (typeof SW5E_POWERS === "undefined")
    ? ensureLazyCatalogs(["powers"])
    : Promise.resolve();
  ensureDeps().then(() => {
    if (isComp) {
      const ownerInfo = _playerInitFindCompanionOwner(profile, session);
      const ownerPc = ownerInfo?.session?.playerCombat;
      if (!ownerInfo || !ownerPc?.active) return;
      const compEntry = (ownerPc.companions && ownerPc.companions[ownerInfo.compId]) || {
        hasActedInCombat: false,
        turnEconomy: createDefaultTurnEconomy(Boolean(session.reactionUsed))
      };
      const runCompUpdate = (label, mutateTe) => {
        const fn = () => update(label, ownerNext => {
          if (!ownerNext.playerCombat?.active) return;
          ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
          const prev = ownerNext.playerCombat.companions[ownerInfo.compId] || {
            hasActedInCombat: false,
            turnEconomy: createDefaultTurnEconomy(false)
          };
          const nextTe = mutateTe(prev.turnEconomy, ownerNext);
          if (nextTe) {
            ownerNext.playerCombat.companions[ownerInfo.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
          }
        });
        if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
        else fn();
        if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
      };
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
            _syncFeedbackToast(notice);
          }
        }
      });
      return;
    }
    const pc = session.playerCombat;
    if (!pc?.active) return;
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
          _syncFeedbackToast(notice);
        }
      }
    });
  });
}

function _playerInitTriggerReadiedAction(profile, session, activeSurface, readiedObj, triggerBtn = null) {
  if (!profile || !session || !readiedObj || typeof triggerActorReadiedActionPure !== "function") return;
  const isComp = Boolean(profile.isCompanion);
  if (isComp) {
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (!ownerInfo || !ownerPc?.active) return;
    let trigRes = null;
    const fn = () => update("Companion triggered readied " + (readiedObj.actionName || "Action"), ownerNext => {
      if (!ownerNext.playerCombat?.active) return;
      ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
      const prev = ownerNext.playerCombat.companions[ownerInfo.compId] || {
        hasActedInCombat: false,
        turnEconomy: createDefaultTurnEconomy(false)
      };
      const cObj = Array.isArray(ownerNext.companions)
        ? ownerNext.companions.find(c => c && String(c.id) === ownerInfo.compId)
        : null;
      const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
      trigRes = triggerActorReadiedActionPure(profile, cObj || session, prev.turnEconomy, {
        mutateInPlace: true,
        syncPlayerCombat: false,
        turnStamp: stamp
      });
      if (trigRes.ok && cObj) {
        _playerInitApplyReadiedInTx(profile, cObj, trigRes.turnEconomy, trigRes.readiedAction || readiedObj, stamp);
        ownerNext.playerCombat.companions[ownerInfo.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: trigRes.turnEconomy };
      } else if (trigRes.reason === "readied-power-concentration-lost") {
        ownerNext.playerCombat.companions[ownerInfo.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: trigRes.turnEconomy };
      }
    });
    if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
    else fn();
    if (activeSurface?.handle?.rerender) activeSurface.handle.rerender();
    if (trigRes && !trigRes.ok) {
      if (typeof notice !== "undefined") {
        notice = trigRes.blockedReason || "Could not trigger readied action.";
        _syncFeedbackToast(notice);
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
    return;
  }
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
      _syncFeedbackToast(notice);
    }
    return;
  }
  if (trigRes && trigRes.ok) {
    const liveChar = resolvePlaySurfaceActor(profile, session);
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

function renderReadiedActionReactionRow(profile, session, containers) {
  if (typeof document === "undefined" || !containers?.reaction || !profile || !session) return;
  const reaction = containers.reaction;
  const activeSurface = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;

  const gmExec = resolveGmExecuteContext(activeSurface?.hostAdapter?.gmExecuteContext);

  let readied = null;
  let canReaction = false;
  let blockedReason = "Reaction already used";
  let isGm = false;
  let canMutate = !activeSurface || activeSurface.allowMutation !== false;

  if (gmExec && typeof gmExec.getReadiedAction === "function") {
    const gmState = gmExec.getReadiedAction();
    if (!gmState || !gmState.readied) return;
    readied = gmState.readied;
    canReaction = Boolean(gmState.canReaction);
    blockedReason = gmState.reactionBlockedReason || "Reaction already used";
    isGm = true;
    canMutate = true;
  } else if (profile.isCompanion) {
    const ownerInfo = _playerInitFindCompanionOwner(profile, session);
    const ownerPc = ownerInfo?.session?.playerCombat;
    if (!ownerInfo || !ownerPc?.active || typeof resolveActorTurnEconomy !== "function") return;
    const compEntry = (ownerPc.companions && ownerPc.companions[ownerInfo.compId]) || {
      turnEconomy: typeof createDefaultTurnEconomy === "function" ? createDefaultTurnEconomy(Boolean(session.reactionUsed)) : null
    };
    const econ = resolveActorTurnEconomy(profile, session, compEntry.turnEconomy, { turnStamp: "pc:" + (Number(ownerPc.turnSeq) || 1) });
    readied = econ?.readiedAction || null;
    canReaction = Boolean(econ?.canReaction);
    if (!canReaction && econ?.lockedOut) blockedReason = (econ.lockCondition || "Incapacitated") + " — reactions locked";
  } else {
    const pc = session.playerCombat;
    if (!pc?.active || typeof resolveActorTurnEconomy !== "function") return;
    const econ = resolveActorTurnEconomy(profile, session, pc.turnEconomy, { turnStamp: "pc:" + (Number(pc.turnSeq) || 1) });
    readied = econ?.readiedAction || null;
    canReaction = Boolean(econ?.canReaction);
    if (!canReaction && econ?.lockedOut) blockedReason = (econ.lockCondition || "Incapacitated") + " — reactions locked";
  }

  if (!readied) return;

  const actionName = String(readied.actionName || "Action").trim();
  const title = "Readied: " + actionName;
  const summaryParts = [];
  if (readied.trigger) summaryParts.push("Trigger: " + String(readied.trigger).trim());
  if (readied.kind === "weapon") {
    summaryParts.push("Reaction · Single attack");
  } else if (readied.kind === "power") {
    summaryParts.push(readied.powerPreSpent && readied.concentrationId ? "Reaction · Holding concentration" : "Reaction · Pre-spent power");
  } else {
    summaryParts.push("Reaction");
  }

  const canTrigger = Boolean(canMutate && canReaction);
  const openDetails = () => {
    if (readied.kind === "power") {
      const pName = readied.powerName || actionName;
      const pRec = (typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS))
        ? SW5E_POWERS.find(p => p && normalizeName(p.name) === normalizeName(pName))
        : null;
      if (pRec) {
        showPowerInfo(pRec, profile, session);
        return;
      }
    }
    if (readied.kind === "weapon" && typeof showItem === "function") {
      const targetName = typeof normalizeName === "function" ? normalizeName(readied.weaponName || actionName) : String(readied.weaponName || actionName).toLowerCase();
      const eq = (session.equipped || []).find(g => g && (
        (readied.weaponId && g.id === readied.weaponId) ||
        ((typeof normalizeName === "function" ? normalizeName(g.name) : String(g.name || "").toLowerCase()) === targetName)
      ));
      if (eq) {
        showItem(eq.name || readied.weaponName || actionName, eq, { profile, session });
        return;
      }
    }
    const meta = [
      ["Trigger", String(readied.trigger || "Perceivable trigger")],
      ["Timing", "Reaction (expires at the start of your next turn)"],
      ["Rules", "Player's Handbook · Chapter 9: Combat — Ready"]
    ];
    if (readied.kind === "weapon") meta.push(["Attack", "Single weapon attack (no Extra Attack / Multiattack)"]);
    else if (readied.kind === "power") meta.push(["Concentration", "Holding readied power (points already spent)"]);
    showInfo(title, meta, "When your perceivable trigger occurs, you can use your reaction to execute this readied action right after the trigger finishes, or ignore the trigger.");
  };

  const row = actionEntry(reaction, title, summaryParts.join(" · "), {
    actionId: "readied-action",
    useLabel: "Trigger",
    disabled: !canTrigger,
    disabledTitle: (isGm && !canTrigger) ? blockedReason : "",
    details: openDetails,
    use: ev => {
      if (!canTrigger) return;
      const btnEl = ev?.currentTarget || null;
      if (isGm) {
        gmExec.triggerReadiedAction(btnEl);
      } else {
        _playerInitTriggerReadiedAction(profile, session, activeSurface, readied, btnEl);
      }
    }
  });
  if (!row) return;
  if (row.parentElement === reaction && reaction.firstChild !== row) {
    reaction.prepend(row);
  }
  row.dataset.readiedActionRow = "true";
  const trigBtn = row.querySelector(".swActionUseBtn");
  if (trigBtn) {
    trigBtn.dataset.readiedTriggerBtn = "true";
    if (!canTrigger) {
      trigBtn.setAttribute("aria-label", "Trigger " + title + " (" + blockedReason + ")");
    }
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
const info = resolveActionEconomyInfo(profile, session);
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
const dashCount = Math.max(0, Number(econ.dashCount) || (econ.dashed ? 1 : 0));
const dashMult = 1 + dashCount;
const baseDefs = [
{ id: "dash", name: "Dash", dashCount, active: dashCount > 0, activeLabel: dashCount > 0 ? ("Dash " + dashMult + "×") : "" },
{ id: "disengage", name: "Disengage", active: Boolean(econ.disengaged), activeLabel: "Disengaged" },
{ id: "dodge", name: "Dodge", active: Boolean(econ.dodging && !econ.dodgeSuppressed), activeLabel: "Dodging", suppressed: Boolean(econ.dodgeSuppressed), suppressedReason: "Dodge suppressed (incapacitated or speed 0)" },
{ id: "guard", name: "Guard", active: false },
{ id: "help", name: "Help", active: false },
{ id: "hide", name: "Hide", active: isHiddenNow, activeLabel: "Hidden" },
{ id: "ready", name: "Ready", active: Boolean(econ.readiedAction), activeLabel: "Readied" },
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
const spendZone = execOpts.zone === "bonus" ? "bonus" : (execOpts.zone === "reaction" ? "reaction" : "action");
const zoneLabel = (skipSlotSpend || spendZone === "reaction") ? "Reaction" : (spendZone === "bonus" ? "Bonus Action" : "Action");
if (actionId === "ready") {
  _playerInitOpenReadyAction(profile, session, activeSurface, execOpts.trigger || null);
  return { ok: true, delegated: "ready" };
}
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
const liveOwnerForDash = isComp ? _playerInitFindCompanionOwner(profile, session) : null;
const curDashTe = isComp
  ? (liveOwnerForDash?.session?.playerCombat?.companions?.[liveOwnerForDash.compId]?.turnEconomy)
  : session?.playerCombat?.turnEconomy;
const prevDashCount = Math.max(0, Number(curDashTe?.dashCount) || (curDashTe?.dashed ? 1 : 0));
const nextMult = 2 + prevDashCount;
if (isComp) {
  runCompStdAction("Companion Dash (" + zoneLabel + " — " + nextMult + "× movement)", spendZone, "dash", false);
} else {
  update("Dash (" + zoneLabel + " — " + nextMult + "× movement)", (next, prof) => {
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
if (actionId === "guard" || actionId === "help" || actionId === "search") {
const label = actionId === "guard" ? "Guard" : (actionId === "help" ? "Help" : "Search");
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


/* Phased Enter Initiative Dialog (#enterInitiativeDialog — Pass M7p.49d2) */
function openEnterInitiativeDialogImpl(opts = {}) {
  if (typeof document === "undefined") return null;
  const existing = document.getElementById("enterInitiativeDialog");
  if (existing && existing.open) return existing;
  if (existing) existing.remove();

  const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
  const liveActor = (typeof resolvePlaySurfaceActor === "function" && (!opts.profile || !opts.session))
    ? resolvePlaySurfaceActor(opts.profile || null, opts.session || null)
    : null;
  const profile = opts.profile || liveActor?.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const session = opts.session || liveActor?.session || (typeof app !== "undefined" ? app?.character?.session : null);
  if (!profile || !session) return null;

  const trigger = opts.trigger || null;
  const actorKey = _playerInitActorKey(profile, activeSurf);
  const { dialog, form, body, cancel, confirm } = createModalFrame("Enter Initiative", trigger, { size: "reading" });
  dialog.id = "enterInitiativeDialog";
  dialog.dataset.modalKind = "enterInitiative";
  if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
    bindDialogPlaySurfaceContext(dialog, activeSurf);
  }
  confirm.id = "enterInitiativeConfirmBtn";
  confirm.textContent = "Enter Initiative";

  const state = {
    initialPhase: "onTurn",
    surprised: false,
    ambushing: false,
    spendInspiration: false,
    stagedConsumableBonusIds: new Set(),
    stagedTriggerIds: new Set(),
    targetSelections: new Map(),
    castCompletedIds: new Set(),
    dismissedPromptIds: new Set()
  };

  const companions = Array.isArray(session.companions) ? session.companions.filter(c => c && c.id) : [];

  const getTargetSel = (trigId, scope) => {
    if (!state.targetSelections.has(trigId)) {
      const defComps = new Set(scope === "allies" && companions.length ? [String(companions[0].id)] : []);
      state.targetSelections.set(trigId, {
        includesSelf: scope !== "allies" || !companions.length,
        companionIds: defComps
      });
    }
    return state.targetSelections.get(trigId);
  };

  const renderModalBody = () => {
    body.replaceChildren();
    const liveChar = !opts.profile ? resolvePlaySurfaceActor(profile, session) : null;
    const curProf = liveChar?.profile || profile;
    const curSess = liveChar?.session || session;

    const math = typeof projectInitiativeRollMath === "function"
      ? projectInitiativeRollMath(curProf, curSess, {
          surprised: state.surprised,
          ambushing: state.ambushing,
          spendInspiration: state.spendInspiration,
          selectedConsumableBonusIds: [...state.stagedConsumableBonusIds]
        })
      : {
          ability: "Dexterity",
          flatBonus: 0,
          totalDisplay: "+0",
          formulaRule: "Dexterity",
          formulaEq: "+0",
          rollMode: "normal",
          rollModeLabel: "Normal roll",
          canSpendInspiration: false,
          spendInspiration: false,
          noSurprise: false,
          noSurpriseSources: [],
          surprised: false,
          ambushing: false,
          notes: []
        };

    // 1. Live Formula Banner + Roll Mode Badge
    const formulaSection = document.createElement("div");
    formulaSection.className = "enterInitSection";
    renderFormulaBanner(formulaSection, {
      label: "Initiative",
      rule: math.formulaRule,
      equation: math.formulaEq,
      total: math.totalDisplay
    });
    const modeRow = document.createElement("div");
    modeRow.className = "row wrap";
    const modeTag = document.createElement("span");
    modeTag.id = "enterInitRollModeTag";
    modeTag.className = "weaponRollModeTag" + (
      math.rollMode === "advantage" ? " is-advantage" :
      (math.rollMode === "disadvantage" ? " is-disadvantage" :
      (math.rollMode === "straight" ? " is-straight" : ""))
    );
    modeTag.dataset.rollMode = math.rollMode;
    modeTag.textContent = math.rollModeLabel;
    modeRow.append(modeTag);
    formulaSection.append(modeRow);
    body.append(formulaSection);

    // 2. Combat Entry State Toggles (Surprised / Ambushing / Conditional Spend Inspiration)
    const togglesSection = document.createElement("div");
    togglesSection.className = "enterInitSection";
    const togglesBar = document.createElement("div");
    togglesBar.className = "swPropChips";
    togglesBar.setAttribute("role", "group");
    togglesBar.setAttribute("aria-label", "Initiative state options");

    const surpBtn = document.createElement("button");
    surpBtn.type = "button";
    surpBtn.className = "swPropChip";
    surpBtn.dataset.initToggle = "surprised";
    if (math.noSurprise) {
      state.surprised = false;
      surpBtn.disabled = true;
      surpBtn.setAttribute("aria-pressed", "false");
      surpBtn.setAttribute("aria-label", "Surprised (immune to surprise)");
      surpBtn.textContent = "Immune to surprise";
    } else {
      surpBtn.setAttribute("aria-pressed", String(state.surprised));
      surpBtn.textContent = "Surprised";
      surpBtn.addEventListener("click", () => {
        state.surprised = !state.surprised;
        if (state.surprised) state.ambushing = false;
        renderModalBody();
      });
    }
    togglesBar.append(surpBtn);

    const ambBtn = document.createElement("button");
    ambBtn.type = "button";
    ambBtn.className = "swPropChip";
    ambBtn.dataset.initToggle = "ambushing";
    ambBtn.setAttribute("aria-pressed", String(state.ambushing));
    ambBtn.textContent = "Ambushing";
    ambBtn.addEventListener("click", () => {
      state.ambushing = !state.ambushing;
      if (state.ambushing) state.surprised = false;
      renderModalBody();
    });
    togglesBar.append(ambBtn);

    if (math.canSpendInspiration) {
      const inspBtn = document.createElement("button");
      inspBtn.type = "button";
      inspBtn.className = "swPropChip";
      inspBtn.dataset.initSpendInspiration = "true";
      inspBtn.setAttribute("aria-pressed", String(state.spendInspiration));
      inspBtn.textContent = state.spendInspiration ? "Spending Inspiration (Advantage)" : "Spend Inspiration (Advantage)";
      inspBtn.addEventListener("click", () => {
        state.spendInspiration = !state.spendInspiration;
        renderModalBody();
      });
      togglesBar.append(inspBtn);
    }

    togglesSection.append(togglesBar);

    const stateNoteParts = [];
    if (math.noSurprise) {
      stateNoteParts.push("Cannot be surprised (" + (math.noSurpriseSources.join(", ") || "Trait") + ").");
    } else if (state.surprised) {
      stateNoteParts.push("SW5e RAW: Surprised — cannot move, take an Action or Bonus Action, or take a Reaction until your Round 1 turn ends.");
    } else if (state.ambushing) {
      stateNoteParts.push("Ambushing — Surprised targets cannot act or take Reactions during Round 1.");
    }
    if (Array.isArray(math.notes) && math.notes.length) {
      stateNoteParts.push(...math.notes);
    }
    if (stateNoteParts.length) {
      const noteEl = document.createElement("small");
      noteEl.className = "muted";
      noteEl.textContent = stateNoteParts.join(" ");
      togglesSection.append(noteEl);
    }
    body.append(togglesSection);

    // 2b. Starting Turn State (Start my turn now vs Wait for my turn — Pass M7p.49g)
    const phaseSection = document.createElement("div");
    phaseSection.className = "enterInitSection";
    const phaseHeading = document.createElement("div");
    phaseHeading.className = "oiSectionHeading";
    phaseHeading.textContent = "Starting Turn State";
    phaseSection.append(phaseHeading);
    const phaseBar = document.createElement("div");
    phaseBar.className = "swPropChips";
    phaseBar.setAttribute("role", "group");
    phaseBar.setAttribute("aria-label", "Starting turn state");
    for (const opt of [
      { id: "onTurn", label: "Start my turn now" },
      { id: "betweenTurns", label: "Wait for my turn" }
    ]) {
      const pBtn = document.createElement("button");
      pBtn.type = "button";
      pBtn.className = "swPropChip";
      pBtn.dataset.initPhase = opt.id;
      pBtn.setAttribute("aria-pressed", String(state.initialPhase === opt.id));
      pBtn.textContent = opt.label;
      pBtn.addEventListener("click", () => {
        if (state.initialPhase === opt.id) return;
        state.initialPhase = opt.id;
        renderModalBody();
      });
      phaseBar.append(pBtn);
    }
    phaseSection.append(phaseBar);
    if (state.initialPhase === "betweenTurns") {
      const phaseNote = document.createElement("small");
      phaseNote.className = "muted";
      phaseNote.dataset.initPhaseNote = "betweenTurns";
      phaseNote.textContent = state.surprised
        ? "Entering between turns while Surprised — your Reaction is unavailable until your Round 1 turn ends, and start-of-first-turn triggers will fire when you click Start Turn."
        : "Entering between turns — your Reaction is ready and start-of-first-turn triggers will fire when you click Start Turn.";
      phaseSection.append(phaseNote);
    }
    body.append(phaseSection);

    // 2c. Consumable Roll Bonuses (M8p.31d — mirrors #checkRollConsumableBonuses)
    const crbItems = Array.isArray(math.consumableRollBonuses) ? math.consumableRollBonuses : [];
    if (state.stagedConsumableBonusIds.size) {
      const validCrbIds = new Set(crbItems.map(it => String(it?.id || "")).filter(Boolean));
      for (const cid of [...state.stagedConsumableBonusIds]) {
        if (!validCrbIds.has(cid)) state.stagedConsumableBonusIds.delete(cid);
      }
    }
    if (crbItems.length > 0) {
      const sec = document.createElement("section");
      sec.className = "weaponRiderSection";
      sec.id = "enterInitConsumableBonuses";
      sec.setAttribute("aria-label", "Consumable roll bonuses");
      const grp = document.createElement("div");
      grp.className = "weaponRiderGroup";
      grp.dataset.riderGroup = "consumableRollBonuses";
      const subhead = document.createElement("div");
      subhead.className = "weaponRiderSubhead";
      subhead.textContent = "Consumable Roll Bonuses";
      grp.append(subhead);
      const listEl = document.createElement("div");
      listEl.className = "weaponRiderList";
      for (const item of crbItems) {
        const itemId = String(item.id || "");
        const isIncluded = state.stagedConsumableBonusIds.has(itemId);
        const row = document.createElement("div");
        row.className = "weaponRiderRow" + (isIncluded ? " is-included" : "");
        row.dataset.initConsumableBonusRow = itemId;
        const main = document.createElement("div");
        main.className = "weaponRiderMain";
        const head = document.createElement("div");
        head.className = "weaponRiderHead";
        const titleText = item.label || item.effectName || "Bonus";
        const titleBtn = document.createElement("button");
        titleBtn.type = "button";
        titleBtn.className = "ruleLink weaponRiderTitle";
        titleBtn.textContent = titleText;
        titleBtn.addEventListener("click", ev => {
          const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
          if (openRuleElement(src, ev.currentTarget, { profile: curProf, session: curSess })) return;
          showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
        });
        head.append(titleBtn);
        if (isIncluded) {
          const pill = document.createElement("span");
          pill.className = "weaponRiderStatePill is-included";
          pill.textContent = "Included";
          head.append(pill);
        }
        if (item.bonusDisplay) {
          const cost = document.createElement("span");
          cost.className = "weaponRiderCost";
          cost.textContent = item.bonusDisplay;
          head.append(cost);
        }
        main.append(head);
        const cues = [];
        if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
        if (item.condition) cues.push(item.condition);
        if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
        const sumEl = document.createElement("div");
        sumEl.className = "weaponRiderSummary";
        sumEl.textContent = cues.join(" \u00b7 ");
        main.append(sumEl);
        const actWrap = document.createElement("div");
        actWrap.className = "weaponRiderActions";
        const lbl = isIncluded ? "Included" : "Include";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : "");
        btn.dataset.initConsumableBonusId = itemId;
        btn.setAttribute("aria-pressed", String(isIncluded));
        btn.setAttribute("aria-label", lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : ""));
        btn.textContent = lbl;
        btn.addEventListener("click", () => {
          if (state.stagedConsumableBonusIds.has(itemId)) state.stagedConsumableBonusIds.delete(itemId);
          else state.stagedConsumableBonusIds.add(itemId);
          renderModalBody();
        });
        actWrap.append(btn);
        row.append(main, actWrap);
        listEl.append(row);
      }
      grp.append(listEl);
      sec.append(grp);
      body.append(sec);
    }

    // 3. Executable Initiative / Combat-Start / First-Turn Triggers
    const includeFirstTurnNow = state.initialPhase === "onTurn";
    const triggers = typeof collectActorInitiativeTriggers === "function"
      ? collectActorInitiativeTriggers(curProf, curSess, {
          round: 1,
          hasActedInCombat: false,
          initialPhase: state.initialPhase,
          includeFirstTurn: includeFirstTurnNow,
          surprised: state.surprised,
          ambushing: state.ambushing
        })
      : [];
    const visibleTriggers = triggers.filter(t => t && t.applicable !== false);
    if (state.stagedTriggerIds.size) {
      const visibleIds = new Set(visibleTriggers.map(t => t.id).filter(Boolean));
      for (const sid of [...state.stagedTriggerIds]) {
        if (!visibleIds.has(sid)) state.stagedTriggerIds.delete(sid);
      }
    }

    if (visibleTriggers.length) {
      const trigSection = document.createElement("div");
      trigSection.className = "enterInitSection";
      const trigHeading = document.createElement("div");
      trigHeading.className = "oiSectionHeading";
      trigHeading.textContent = "Initiative & Round 1 Triggers";
      trigSection.append(trigHeading);

      for (const pr of visibleTriggers) {
        const row = document.createElement("div");
        row.className = "swAction";
        row.dataset.initTriggerId = pr.id;

        const left = document.createElement("div");
        left.className = "rowTrigger";
        const titleWrap = document.createElement("div");
        titleWrap.className = "rowTriggerTitle";
        const titleText = String(pr.name || "Initiative Trigger").trim();
        if (pr.source) {
          const link = createRuleLink(titleText, pr.source);
          link.classList.add("actionGroupOptionTitle");
          titleWrap.append(link);
        } else {
          titleWrap.textContent = titleText;
        }

        const sub = document.createElement("small");
        sub.className = "muted";
        const subParts = [];
        if (pr.costLabel) subParts.push(pr.costLabel);
        if (pr.blockedReason) subParts.push(pr.blockedReason);
        if (pr.summary) subParts.push(pr.summary);
        sub.textContent = subParts.join(" · ");
        left.append(titleWrap, sub);

        const right = document.createElement("div");
        right.className = "swActionRight";

        if (pr.kind === "reactionPower") {
          const alreadyCast = state.castCompletedIds.has(pr.id);
          const castBtn = document.createElement("button");
          castBtn.type = "button";
          castBtn.className = "swActionUseBtn";
          castBtn.textContent = alreadyCast ? "Cast ✓" : "Cast";
          castBtn.disabled = alreadyCast || pr.canAfford === false;
          castBtn.addEventListener("click", ev => {
            openCastChooser("reaction", ev.currentTarget, pr.powerName || pr.name, {
              onCastComplete: () => {
                state.castCompletedIds.add(pr.id);
                state.dismissedPromptIds.add(pr.id);
                renderModalBody();
              }
            });
          });
          right.append(castBtn);
        } else if (pr.kind === "actionGrant") {
          const isDelegated = Boolean(pr.grant?.resolutionKind === "delegated" && pr.grant?.delegateActionName);
          const isSelfToggle = Boolean(pr.grant?.toggleEffect || pr.grant?.resolutionKind === "selfToggle");
          const isActionable = Boolean(pr.isReaction || pr.resourceId || pr.pointPool || isSelfToggle || isDelegated);
          const tScope = String(pr.targetScope || pr.grant?.targetScope || "self").trim();
          const isAllyScoped = tScope === "selfOrAllies" || tScope === "allies" || tScope === "selfAndAllies";

          if (isActionable && isAllyScoped && companions.length) {
            const sel = getTargetSel(pr.id, tScope);
            const chipBar = document.createElement("div");
            chipBar.className = "swPropChips";
            if (tScope !== "allies") {
              const selfChip = document.createElement("button");
              selfChip.type = "button";
              selfChip.className = "allyTargetChip";
              selfChip.dataset.initAllyTarget = "self";
              selfChip.setAttribute("aria-pressed", String(sel.includesSelf));
              selfChip.textContent = "Self";
              selfChip.addEventListener("click", () => {
                sel.includesSelf = !sel.includesSelf;
                if (!sel.includesSelf && !sel.companionIds.size) sel.includesSelf = true;
                renderModalBody();
              });
              chipBar.append(selfChip);
            }
            for (const comp of companions) {
              const cid = String(comp.id);
              const cChip = document.createElement("button");
              cChip.type = "button";
              cChip.className = "allyTargetChip";
              cChip.dataset.initAllyTarget = cid;
              cChip.setAttribute("aria-pressed", String(sel.companionIds.has(cid)));
              cChip.textContent = String(comp.name || "Companion");
              cChip.addEventListener("click", () => {
                if (sel.companionIds.has(cid)) sel.companionIds.delete(cid);
                else sel.companionIds.add(cid);
                renderModalBody();
              });
              chipBar.append(cChip);
            }
            left.append(chipBar);
          }

          if (isActionable) {
            const isQueued = state.stagedTriggerIds.has(pr.id);
            const useBtn = document.createElement("button");
            useBtn.type = "button";
            useBtn.className = "swActionUseBtn" + (isQueued ? " is-primary-choice" : "");
            useBtn.setAttribute("aria-pressed", String(isQueued));
            useBtn.disabled = pr.canAfford === false;
            useBtn.textContent = isQueued ? "Queued" : (isSelfToggle ? "Activate" : "Use");
            useBtn.addEventListener("click", () => {
              if (state.stagedTriggerIds.has(pr.id)) state.stagedTriggerIds.delete(pr.id);
              else state.stagedTriggerIds.add(pr.id);
              renderModalBody();
            });
            right.append(useBtn);
          }
        }

        row.append(left, right);
        trigSection.append(row);
      }
      body.append(trigSection);
    }
  };

  renderModalBody();

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const liveChar = !opts.profile ? resolvePlaySurfaceActor(profile, session) : null;
    const curProf = liveChar?.profile || profile;
    const curSess = liveChar?.session || session;
    const allTrigs = typeof collectActorInitiativeTriggers === "function"
      ? collectActorInitiativeTriggers(curProf, curSess, {
          round: 1,
          hasActedInCombat: false,
          initialPhase: state.initialPhase,
          includeFirstTurn: state.initialPhase === "onTurn",
          surprised: state.surprised,
          ambushing: state.ambushing
        })
      : [];
    const executeTriggers = [];
    for (const trig of allTrigs) {
      if (!trig || trig.applicable === false || !state.stagedTriggerIds.has(trig.id)) continue;
      const tScope = String(trig.targetScope || trig.grant?.targetScope || "self").trim();
      const sel = state.targetSelections.get(trig.id);
      executeTriggers.push({
        trigger: trig,
        includesSelf: sel ? sel.includesSelf : (tScope !== "allies"),
        targetCompanionIds: sel ? [...sel.companionIds] : []
      });
    }
    const dismissedIds = [...state.dismissedPromptIds, ...executeTriggers.map(x => x.trigger.id)];

    dialog.close();
    _playerInitTriggerEnter(curProf, curSess, activeSurf, {
      initialPhase: state.initialPhase,
      surprised: state.surprised,
      ambushing: state.ambushing,
      spendInspiration: state.spendInspiration,
      selectedConsumableBonusIds: [...state.stagedConsumableBonusIds],
      preserveInitiativeReaction: state.castCompletedIds.size > 0,
      executeTriggers,
      dismissedPromptIds: dismissedIds
    });
  });

  dialog.showModal();
  return dialog;
}

/* Atomic formula/clause summary helper (prevents mid-term wrapping at 360px — Pass M8p.17d) */
function _appendAtomicFormulaSummary(container, text) {
  if (!container) return;
  const raw = String(text || "").replace(/\*\*([^*]+)\*\*/g, "$1").trim();
  if (!raw) return;
  const clauses = raw.split(/\s*·\s*/);
  for (let i = 0; i < clauses.length; i++) {
    if (i > 0) container.append(document.createTextNode(" \u00b7 "));
    const clause = clauses[i];
    const tokenRe = /([+\-\u2212]\d+(?:\s*to\s*hit)?|\d+d\d+(?:\s*[+\-\u2212]\s*\d+)?(?:\s+[A-Za-z]+)?|DC\s+\d+|\d+\u00d7\s+movement|\d+\s*ft)/g;
    let last = 0;
    let m;
    while ((m = tokenRe.exec(clause)) !== null) {
      if (m.index > last) container.append(document.createTextNode(clause.slice(last, m.index)));
      const sp = document.createElement("span");
      sp.style.whiteSpace = "nowrap";
      sp.textContent = m[0];
      container.append(sp);
      last = tokenRe.lastIndex;
    }
    if (last < clause.length) container.append(document.createTextNode(clause.slice(last)));
  }
}

/* Shared Ready Action Step Core (used by both #readyActionDialog and inline #actionsInCombatDialog — Pass M8p.17d) */
function _renderReadyActionStepCore(opts = {}) {
  const { profile, session, body, confirm, turnEconomy, defaultTrigger, onCommit } = opts;
  const mkEl = (parent, tag, cls = "", txt = "") => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (txt) el.textContent = txt;
    if (parent) parent.appendChild(el);
    return el;
  };

  // 1. Collect Weapons (equipped + conjured + statblock attacks + Unarmed strike)
  const weaponOptions = [];
  const isSb = Boolean(isStatblockProfile(profile));
  const raging = Boolean(session?.rage);
  if (isSb && Array.isArray(profile.statblock?.actions)) {
    for (const act of profile.statblock.actions) {
      if (!act || !act.name || !act.attack) continue;
      const toHit = Number.isFinite(Number(act.attack.toHit)) ? (formatToHitDisplay(Number(act.attack.toHit)) + " to hit") : "";
      const dmg = Array.isArray(act.attack.hits) && act.attack.hits.length
        ? act.attack.hits.map(h => [h.formula, h.type].filter(Boolean).join(" ")).join(" + ")
        : "";
      weaponOptions.push({
        key: "weapon:sb:" + act.name,
        kind: "weapon",
        actionName: act.name,
        weaponName: act.name,
        statblockActionName: act.name,
        summary: [toHit, dmg].filter(Boolean).join(" \u00b7 ") || "Single weapon attack",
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
      if (equipmentGroup(rule) !== "weapon") continue;
      const st = weaponStats(profile, it, raging, session);
      if (!st) continue;
      const key = "weapon:" + (it.id || it.name);
      if (seenWep.has(key)) continue;
      seenWep.add(key);
      const hitStr = _weaponToHitDisplay(st) + " to hit";
      const dmgStr = damageNotation(st);
      weaponOptions.push({
        key,
        kind: "weapon",
        actionName: it.name,
        weaponId: it.id || "",
        weaponName: it.name,
        itemRef: it,
        summary: [hitStr, dmgStr].filter(Boolean).join(" \u00b7 ") || "Single weapon attack",
        badge: st.ranged ? "Ranged \u00b7 1 atk" : "Melee \u00b7 1 atk",
        disabled: false,
        disabledReason: ""
      });
    }
    for (const cw of (resolveConjuredWeapons(profile, session) || [])) {
      if (!cw?.item || !cw?.stats) continue;
      const key = "weapon:conj:" + (cw.id || cw.name);
      if (seenWep.has(key)) continue;
      seenWep.add(key);
      const hitStr = _weaponToHitDisplay(cw.stats) + " to hit";
      const dmgStr = damageNotation(cw.stats);
      weaponOptions.push({
        key,
        kind: "weapon",
        actionName: cw.name,
        weaponId: cw.id || "",
        weaponName: cw.name,
        itemRef: cw.item,
        summary: [hitStr, dmgStr].filter(Boolean).join(" \u00b7 ") || "Single weapon attack",
        badge: "Conjured \u00b7 1 atk",
        disabled: false,
        disabledReason: ""
      });
    }
  }
  const unarmedSt = unarmedWeaponStats(profile, raging, session);
  const unarmedHit = unarmedSt ? (_weaponToHitDisplay(unarmedSt) + " to hit") : "";
  const unarmedDmg = unarmedSt ? damageNotation(unarmedSt) : "1 + Strength kinetic";
  weaponOptions.push({
    key: "weapon:unarmed",
    kind: "weapon",
    actionName: "Unarmed strike",
    weaponId: "unarmed",
    weaponName: "Unarmed strike",
    isUnarmed: true,
    summary: [unarmedHit, unarmedDmg].filter(Boolean).join(" \u00b7 "),
    badge: "Melee \u00b7 1 atk",
    disabled: false,
    disabledReason: ""
  });

  // 2. Collect 1-Action Powers
  const powerOptions = [];
  const allPowers = knownPowerRecords(profile, "", session) || [];
  const oneActionPowers = allPowers.filter(pw => {
    if (!pw || !pw.name) return false;
    if (isAttackActionRiderPower(pw)) return false;
    if (isLongerCastingPeriod(pw)) return false;
    return powerMatchesCastingPeriod(pw, "Action");
  });
  for (const pw of oneActionPowers) {
    const rawCastOpts = powerCastOptions(profile, session, pw);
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
    const compact = formatPowerCompactSummary(pw, null, profile, session);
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
      summary: compact || ((pw.type || "Power") + (pw.level ? (" \u00b7 Level " + pw.level) : " \u00b7 At-will")),
      badge: pw.concentration ? (pw.type + " \u00b7 Conc.") : (pw.type || "Power"),
      disabled: !anyAffordable,
      disabledReason: anyAffordable ? "" : (firstUsable.reason || "Insufficient power points")
    });
  }

  // 3. Collect usable 1-action feature actionGrants
  const grantOptions = [];
  const rEff = resolveResourceEffects(profile, session);
  const grants = Array.isArray(rEff?.actionGrants) ? rEff.actionGrants : [];
  const resources = characterResources(profile, session);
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

  // 4. Standard Actions (SW5e Player's Handbook Ch. 9 — excluding Ready itself)
  const econNow = (turnEconomy && typeof resolveActorTurnEconomy === "function")
    ? resolveActorTurnEconomy(profile, session, turnEconomy)
    : null;
  const effWalkSpeed = Number.isFinite(Number(econNow?.movement?.walk))
    ? Math.max(0, Math.trunc(Number(econNow.movement.walk)))
    : (Math.max(0, Math.trunc(Number(speedBreakdown(profile, session)?.live ?? 30))));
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

  const activeConcs = activeConcentrations(session);
  let activeCat = categories.find(c => c.items.length > 0)?.id || "standard";
  let selectedOpt = (categories.find(c => c.id === activeCat)?.items || []).find(o => !o.disabled) || null;

  const triggerField = mkEl(body, "label", "");
  triggerField.setAttribute("for", "readyActionTriggerInput");
  triggerField.textContent = "Perceivable Trigger (required)";
  const triggerInput = mkEl(triggerField, "input", "");
  triggerInput.type = "text";
  triggerInput.id = "readyActionTriggerInput";
  triggerInput.placeholder = "e.g., An enemy moves within range";
  triggerInput.autocomplete = "off";
  if (defaultTrigger) triggerInput.value = String(defaultTrigger);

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

  const catBar = mkEl(body, "div", "swPropChips");
  catBar.id = "readyActionCategoryTabs";
  catBar.setAttribute("role", "group");
  catBar.setAttribute("aria-label", "Ready action category");

  const noticeBox = mkEl(body, "div", "auditCard");
  noticeBox.id = "readyActionRuleNotice";
  noticeBox.setAttribute("role", "status");

  const listHost = mkEl(body, "div", "actionGroupOptionList");
  listHost.id = "readyActionOptionList";

  if (confirm) {
    confirm.id = "readyActionConfirmBtn";
    confirm.type = "submit";
    confirm.hidden = false;
  }

  const getSelectedLevelChoice = opt => {
    if (!opt || opt.kind !== "power") return null;
    return (opt.levelChoices || []).find(c => c.level === opt.selectedLevel) || opt.levelChoices?.[0] || null;
  };

  const syncConfirmState = () => {
    const trigText = triggerInput.value.trim();
    const lvlChoice = getSelectedLevelChoice(selectedOpt);
    const blocked = !selectedOpt || selectedOpt.disabled || (lvlChoice && lvlChoice.disabled) || !trigText;
    if (confirm) {
      confirm.disabled = Boolean(blocked);
      if (selectedOpt && selectedOpt.kind === "power" && lvlChoice && lvlChoice.cost > 0) {
        confirm.textContent = "Ready Power (" + lvlChoice.cost + " pts \u00b7 1 Action)";
      } else if (selectedOpt) {
        confirm.textContent = "Ready " + selectedOpt.actionName + " (1 Action)";
      } else {
        confirm.textContent = "Ready Action (1 Action)";
      }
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
        if (opt.kind === "power" && opt.powerRef) {
          showPowerInfo(opt.powerRef, { trigger: titleBtn });
        } else if (opt.kind === "weapon" && !opt.isUnarmed && !opt.statblockActionName && typeof showItem === "function") {
          showItem(opt.weaponName || opt.actionName, opt.itemRef || null, { trigger: titleBtn });
        } else if (opt.kind === "actionGrant" && opt.grantRef?.source) {
          openRuleElement(opt.grantRef.source, { trigger: titleBtn });
        } else {
          const facts = [["Category", opt.badge || opt.kind]];
          if (opt.summary) facts.push(["Summary", opt.summary]);
          showInfo(opt.actionName, facts, opt.fullRuleText || opt.summary || "", { trigger: titleBtn });
        }
      });
      const badges = mkEl(head, "span", "actionGroupOptionBadges");
      if (opt.badge) mkEl(badges, "span", "gmEconStatusPill " + (opt.disabled ? "is-spent" : "is-ready"), opt.badge);
      if (opt.summary) {
        const sumEl = mkEl(main, "div", "actionGroupOptionSummary");
        _appendAtomicFormulaSummary(sumEl, opt.summary);
      }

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
          if (lc.disabled && lc.reason) pill.setAttribute("aria-label", lbl + " \u2014 " + lc.reason);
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
        selBtn.setAttribute("aria-label", opt.actionName + " \u2014 " + opt.disabledReason);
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

  const buildSpec = () => {
    const trigText = triggerInput.value.trim();
    const lvlChoice = getSelectedLevelChoice(selectedOpt);
    if (!selectedOpt || selectedOpt.disabled || (lvlChoice && lvlChoice.disabled) || !trigText) return null;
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
    return spec;
  };

  const commitReady = () => {
    const spec = buildSpec();
    if (!spec) return false;
    if (typeof onCommit === "function") {
      onCommit(spec);
    } else if (typeof setActorReadiedActionPure === "function") {
      update("Readied " + spec.actionName, (next, prof) => {
        if (!next.playerCombat?.active) return;
        setActorReadiedActionPure(prof || profile, next, next.playerCombat.turnEconomy, spec, {
          mutateInPlace: true,
          round: next.playerCombat.round
        });
      });
    }
    return true;
  };

  return { triggerInput, commitReady, syncConfirmState };
}

/* Shared Ready Action Dialog (#readyActionDialog — Pass M7p.49c / M7p.49d / M8p.17d) */
function openReadyActionDialogImpl(opts = {}) {
  if (typeof document === "undefined") return null;
  const existing = document.getElementById("readyActionDialog");
  if (existing && existing.open) return existing;
  if (existing) existing.remove();

  const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
  const liveActor = (typeof resolvePlaySurfaceActor === "function" && (!opts.profile || !opts.session))
    ? resolvePlaySurfaceActor(opts.profile || null, opts.session || null)
    : null;
  const profile = opts.profile || liveActor?.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const session = opts.session || liveActor?.session || (typeof app !== "undefined" ? app?.character?.session : null);
  if (!profile || !session) return null;

  const trigger = opts.trigger || null;
  const { dialog, form, body, confirm } = createModalFrame("Ready an Action", trigger, { size: "reading" });
  dialog.id = "readyActionDialog";
  dialog.dataset.modalKind = "readyAction";
  if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
    bindDialogPlaySurfaceContext(dialog, activeSurf);
  }

  const core = _renderReadyActionStepCore({
    profile,
    session,
    body,
    confirm,
    turnEconomy: opts.turnEconomy,
    defaultTrigger: opts.defaultTrigger,
    onCommit: spec => {
      dialog.close();
      if (typeof opts.onCommit === "function") {
        opts.onCommit(spec);
      } else if (typeof setActorReadiedActionPure === "function") {
        update("Readied " + spec.actionName, (next, prof) => {
          if (!next.playerCombat?.active) return;
          setActorReadiedActionPure(prof || profile, next, next.playerCombat.turnEconomy, spec, {
            mutateInPlace: true,
            round: next.playerCombat.round
          });
        });
      }
    }
  });

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    core.commitReady();
  });

  dialog.showModal();
  core.triggerInput.focus();
  return dialog;
}

function _buildSpeedJumpFactRows(sp2, p, s) {
  const j = sp2 && sp2.jump;
  const rows = [];
  if (j) {
    const abTxt = j.ability + " " + j.abilityScore;
    rows.push(["Long jump", j.runningStartFeet === 0
      ? (j.longRunning + " ft (no running start needed \u00b7 " + abTxt + ")")
      : (j.longRunning + " ft running (" + j.runningStartFeet + " ft start) \u00b7 " + j.longStanding + " ft standing (" + abTxt + ")")]);
    const modPart = (j.highJumpModMultiplier > 1 ? (j.highJumpModMultiplier + " \u00d7 ") : "") + j.ability + " " + signed(j.abilityMod);
    const formulaTxt = "3 + " + modPart;
    rows.push(["High jump", j.runningStartFeet === 0
      ? (j.highRunning + " ft (no running start needed \u00b7 " + formulaTxt + ")")
      : (j.highRunning + " ft running (" + j.runningStartFeet + " ft start) \u00b7 " + j.highStanding + " ft standing (" + formulaTxt + ")")]);
    if (Array.isArray(j.sources) && j.sources.length) {
      const wrap = document.createElement("span");
      j.sources.forEach((src, idx) => {
        if (idx > 0) wrap.append(document.createTextNode(" \u00b7 "));
        const label = src.label || "Effect";
        wrap.append(
          src.sourceObj ? createRuleLink(label, src.sourceObj, { profile: p, session: s }) : document.createTextNode(label),
          src.detail ? document.createTextNode(" (" + src.detail + ")") : document.createTextNode("")
        );
      });
      rows.push(["Jump modifiers", wrap]);
    }
  }
  if (sp2 && sp2.live > 0) {
    const costFt = sp2.standFromProneFeet > 0 ? Math.min(Math.floor(sp2.live / 2), sp2.standFromProneFeet) : Math.floor(sp2.live / 2);
    rows.push(["Stand from Prone", costFt + " ft"]);
  }
  const movToggles = (p && s && typeof resolveGrantedActions === "function")
    ? resolveGrantedActions(p, s).filter(ga => ga && ga.movementOnlyGrant && ga.grant?.toggleEffect?.name)
    : [];
  if (movToggles.length) {
    const wrap = document.createElement("span");
    movToggles.forEach((ga, idx) => {
      if (idx > 0) wrap.append(document.createTextNode(" · "));
      const label = ga.source?.name || ga.name || "Movement";
      const sumTxt = interpolateRuleTokens(ga.summary || ga.grant.toggleEffect.note || "", p, s);
      wrap.append(
        ga.source ? createRuleLink(label, ga.source, { profile: p, session: s }) : document.createTextNode(label),
        sumTxt ? document.createTextNode(": " + sumTxt) : document.createTextNode("")
      );
    });
    rows.push(["Movement actions", wrap]);
  }
  return rows;
}

function _renderSpeedDropProneAction(host, sync, getLiveSession, getLiveProfile) {
  const sNow = getLiveSession();
  if (!sNow) return;
  const pNow = typeof getLiveProfile === "function" ? getLiveProfile() : app?.character?.profile;
  const isProne = (sNow.effects || []).some(e => e && normalizeName(e.name) === "prone");
  const movToggles = (pNow && typeof resolveGrantedActions === "function")
    ? resolveGrantedActions(pNow, sNow).filter(ga => ga && ga.movementOnlyGrant && ga.grant?.toggleEffect?.name)
    : [];
  if (isProne && !movToggles.length) return;
  const row = appendText(host, "div", "");
  row.className = "row wrap";
  if (!isProne) {
    const dropBtn = appendText(row, "button", "Drop Prone (0 ft)");
    dropBtn.type = "button";
    dropBtn.addEventListener("click", () => {
      update("Dropped Prone (0 ft)", next => {
        next.effects = Array.isArray(next.effects) ? next.effects : [];
        if (!next.effects.some(e => e && normalizeName(e.name) === "prone")) {
          next.effects.push(conditionEntry("Prone"));
        }
      });
      sync();
    });
  }
  for (const ga of movToggles) {
    const tName = ga.grant.toggleEffect.name;
    const tKey = normalizeName(tName);
    const isActive = (sNow.effects || []).some(e => e && normalizeName(e.name) === tKey);
    const zoneSuffix = ga.zone === "bonus" ? " (Bonus Action)" : "";
    const btn = appendText(row, "button", isActive ? ("End " + tName) : (tName + zoneSuffix));
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(isActive));
    btn.addEventListener("click", () => {
      if (isActive) {
        update("Ended " + tName, next => {
          next.effects = (next.effects || []).filter(e => normalizeName(e?.name) !== tKey);
        });
      } else {
        const tNote = interpolateRuleTokens(ga.grant.toggleEffect.note || ga.summary || "", pNow, sNow);
        update("Activated " + tName, next => {
          next.effects = Array.isArray(next.effects) ? next.effects : [];
          if (!next.effects.some(e => e && normalizeName(e.name) === tKey)) {
            next.effects.push({
              id: "eff_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
              name: tName,
              kind: "effect",
              note: tNote,
              source: ga.source || { kind: "feat", name: tName },
              durationSpec: ga.grant.durationSpec || undefined
            });
          }
          if (ga.zone === "bonus" && next.playerCombat?.active && next.playerCombat.turnEconomy && !next.playerCombat.turnEconomy.bonusUsed) {
            next.playerCombat.turnEconomy.bonusUsed = true;
          }
        });
      }
      sync();
    });
  }
}

/* Phased Actions in Combat Modal (#actionsInCombatDialog — Pass M8p.17d) */
function openStandardActionsModalImpl(opts = {}) {
  if (typeof document === "undefined") return null;
  const existing = document.getElementById("actionsInCombatDialog");
  if (existing && existing.open) existing.close();
  if (existing) existing.remove();

  const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
  const getLiveActor = () => {
    const resolved = (typeof resolvePlaySurfaceActor === "function" && (!opts.profile || !opts.session))
      ? resolvePlaySurfaceActor(opts.profile || null, opts.session || null)
      : null;
    const p = opts.profile || resolved?.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
    const s = opts.session || resolved?.session || (typeof app !== "undefined" ? app?.character?.session : null);
    return (p && s) ? { profile: p, session: s } : null;
  };
  const initActor = getLiveActor();
  if (!initActor) return null;

  const trigger = opts.trigger || null;
  const rawZone = String(opts.zone || "").trim().toLowerCase();
  const filterZone = (rawZone === "action" || rawZone === "bonus" || rawZone === "reaction") ? rawZone : "";
  const modalTitle = filterZone === "action"
    ? "Standard Actions"
    : (filterZone === "bonus" ? "Bonus Actions" : (filterZone === "reaction" ? "Reactions" : "Actions in Combat"));
  const { dialog, form, body, cancel, confirm } = createModalFrame(modalTitle, trigger, { size: "reading" });
  dialog.id = "actionsInCombatDialog";
  dialog.dataset.modalKind = "actionsInCombat";
  dialog.dataset.stdActionsZone = filterZone || "all";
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

  const zoneDisplayLabel = z => z === "bonus" ? "Bonus Action" : (z === "reaction" ? "Reaction" : (z === "free" ? "0 ft \u00b7 Free" : "Action"));

  const state = {
    step: "choose",
    helpZone: "action",
    helpKind: "weaponAttack",
    helpTarget: "",
    stabilizeZone: "action",
    stabilizeKind: "organic",
    stabilizeOutcome: "",
    readyCore: null
  };

  const STABILIZE_ENTRY = {
    id: "stabilize",
    name: "Stabilize",
    zones: ["action"],
    sources: [],
    modifiers: [],
    text: "Use your action to administer first aid to an unconscious creature at 0 HP and attempt to stabilize it. Organic creatures require a DC 10 Wisdom (Medicine) check; droids and constructs require a DC 10 Intelligence (Technology) check."
  };

  const DROP_PRONE_ENTRY = {
    id: "drop-prone",
    name: "Drop Prone",
    zones: ["free"],
    costLabel: "0 ft \u00b7 Free",
    sources: [],
    modifiers: [],
    text: "Drop prone without using any of your speed (SW5e Player's Handbook Ch. 9). Standing up later costs half your speed."
  };

  const renderStep = () => {
    const live = getLiveActor();
    if (!live) return;
    const { profile: pNow, session: sNow } = live;
    body.replaceChildren();
    state.readyCore = null;
    dialog.dataset.stdActionsStep = state.step;

    if (state.step !== "choose") {
      const step2Label = state.step === "ready"
        ? "Ready Action"
        : (state.step === "help" ? "Configure Help" : (state.step === "stabilize" ? "Stabilize" : "Resolve"));
      const crumbSteps = [
        { id: "choose", label: "Choose Action", status: "completed", clickable: true },
        { id: state.step, label: step2Label, status: "active" }
      ];
      body.append(createStepBreadcrumbs(crumbSteps, {
        id: "actionsInCombatBreadcrumbs",
        ariaLabel: "Actions in Combat steps",
        showBack: true,
        onBack: () => {
          state.step = "choose";
          renderStep();
        },
        onSelect: stepId => {
          if (stepId === "choose") {
            state.step = "choose";
            renderStep();
          }
        }
      }));
    }

    const gmExec = resolveGmExecuteContext(opts.gmExecuteContext ?? activeSurf?.hostAdapter?.gmExecuteContext);
    const isComp = !gmExec && Boolean(pNow.isCompanion);
    const compOwner = isComp ? _playerInitFindCompanionOwner(pNow, sNow) : null;
    const pc = (!gmExec) ? (isComp ? compOwner?.session?.playerCombat : sNow?.playerCombat) : null;
    const inInit = Boolean(gmExec) || Boolean(pc?.active);
    const isOnTurn = gmExec ? true : (!inInit || pc.phase !== "betweenTurns");
    const activeTe = gmExec
      ? (typeof gmExec.getTurnEconomy === "function" ? gmExec.getTurnEconomy() : null)
      : (inInit
        ? (isComp
          ? ((pc.companions && pc.companions[compOwner.compId]?.turnEconomy) || createDefaultTurnEconomy(Boolean(sNow.reactionUsed)))
          : pc.turnEconomy)
        : null);
    const econ = gmExec
      ? (typeof gmExec.getResolvedTurnEconomy === "function" ? gmExec.getResolvedTurnEconomy() : null)
      : ((inInit && typeof resolveActorTurnEconomy === "function")
        ? resolveActorTurnEconomy(pNow, sNow, activeTe, { turnStamp: "pc:" + (Number(pc.turnSeq) || 1) })
        : null);
    const playerExec = (!gmExec && inInit) ? createPlayerStandardActionExecuteContext(pNow, sNow) : null;
    const helpAdvNow = gmExec
      ? (activeTe?.helpAdvantage || null)
      : (isComp && activeTe ? (activeTe.helpAdvantage || null) : (typeof resolveSessionHelpAdvantage === "function" ? resolveSessionHelpAdvantage(sNow) : null));

    if (state.step === "choose") {
      if (confirm) {
        confirm.hidden = true;
        confirm.disabled = false;
        confirm.removeAttribute("id");
      }
      if (cancel) cancel.textContent = "Close";

      const introText = inInit
        ? (filterZone === "reaction"
          ? ("Turn economy active \u2014 " + (econ?.canReaction ? "Reaction ready" : "Reaction used") + ".")
          : filterZone === "bonus"
            ? (isOnTurn
              ? ("Turn economy active \u2014 " + (econ?.canBonus ? "Bonus Action ready" : "Bonus Action spent") + ".")
              : "Between turns \u2014 Bonus Actions require your turn.")
            : filterZone === "action"
              ? (isOnTurn
                ? ("Turn economy active \u2014 " + (econ?.canAction ? "Action ready" : "Action spent") + ".")
                : "Between turns \u2014 standard actions require your turn.")
              : (isOnTurn
                ? ("Turn economy active \u2014 " + (econ?.canAction ? "Action ready" : "Action spent") + " \u00b7 " + (econ?.canBonus ? "Bonus ready" : "Bonus spent") + ".")
                : "Between turns \u2014 standard actions require your turn."))
        : (filterZone === "action"
          ? "SW5e Player's Handbook Ch. 9 standard actions (excluding Attack and Cast a Power, listed directly above)."
          : filterZone === "bonus"
            ? "SW5e Bonus Actions, consolidated with your active species, class, and feat upgrades."
            : filterZone === "reaction"
              ? "SW5e Reactions, consolidated with your active species, class, and feat upgrades."
              : "SW5e Player's Handbook Ch. 9 combat actions, consolidated with your active species, class, and feat upgrades.");
      mkEl(body, "p", "muted", introText);

      const consolidated = typeof resolveConsolidatedStandardActions === "function"
        ? resolveConsolidatedStandardActions(pNow, sNow, filterZone ? { zone: filterZone } : null)
        : [];
      const baseRows = (!filterZone || filterZone === "action")
        ? (consolidated.some(a => a && a.id === "stabilize") ? consolidated : [...consolidated, STABILIZE_ENTRY])
        : consolidated;
      const isProneNow = gmExec && typeof gmExec.isProne === "function"
        ? Boolean(gmExec.isProne())
        : (sNow.effects || []).some(e => e && normalizeName(e.name) === "prone");
      const rows = (!filterZone || filterZone === "action") && !isProneNow
        ? (baseRows.some(a => a && a.id === "drop-prone") ? baseRows : [...baseRows, DROP_PRONE_ENTRY])
        : baseRows;
      const isHiddenNow = (sNow.effects || []).some(e => e && normalizeName(e.name) === "hidden");
      const dashCount = Math.max(0, Number(econ?.dashCount) || (econ?.dashed ? 1 : 0));

      const listHost = mkEl(body, "div", "actionGroupOptionList");
      listHost.id = "actionsInCombatList";
      if (!rows.length) {
        mkEl(listHost, "p", "muted", filterZone === "bonus"
          ? "No wired Bonus Actions currently qualify."
          : (filterZone === "reaction"
            ? "No wired Reactions currently qualify."
            : "No standard actions currently qualify."));
        return;
      }

      for (const act of rows) {
        const zones = Array.isArray(act.zones) && act.zones.length ? act.zones : ["action"];
        const hasBonus = zones.includes("bonus");
        const isDropProne = act.id === "drop-prone";
        const isDodgeSuppressed = act.id === "dodge" && Boolean(econ?.dodgeSuppressed);
        const isCastNoPowers = (act.id === "castPower" || act.id === "cast a power") && !(typeof knownPowerRecords === "function" && knownPowerRecords(pNow, "", sNow).length > 0);

        const zoneAllowed = z => {
          if (isDropProne) return !isProneNow;
          if (isCastNoPowers) return false;
          if (act.id === "ready" && !inInit) return false;
          if (!inInit) return !isDodgeSuppressed;
          if (z === "reaction") return !econ?.lockedOut && Boolean(econ?.canReaction);
          if (!isOnTurn) return false;
          if (econ?.lockedOut) return false;
          if (isDodgeSuppressed) return false;
          return z === "bonus" ? Boolean(econ?.canBonus) : Boolean(econ?.canAction);
        };
        const zoneReason = z => {
          if (isDropProne) return isProneNow ? "Already Prone" : "";
          if (isCastNoPowers) return "No powers known";
          if (act.id === "ready" && !inInit) return "Requires active initiative";
          if (isDodgeSuppressed) return "Dodge suppressed (incapacitated or speed 0)";
          if (!inInit) return "";
          if (z === "reaction") {
            if (econ?.lockedOut) return (econ.lockCondition || "Incapacitated") + " \u2014 reactions locked";
            if (!econ?.canReaction) return "Reaction already used";
            return "";
          }
          if (!isOnTurn) return "Not your turn";
          if (econ?.lockedOut) return (econ.lockCondition || "Incapacitated") + " \u2014 actions locked";
          if (z === "bonus" && !econ?.canBonus) return econ?.bonusBlockedByShocked ? "Shocked \u2014 Action already spent" : "Bonus Action already spent";
          if (z === "action" && !econ?.canAction) return econ?.actionBlockedByShocked ? "Shocked \u2014 Bonus Action already spent" : "Action already spent";
          return "";
        };

        const displayZones = isDropProne ? ["free"] : (filterZone ? [filterZone] : zones);
        const anyAllowed = displayZones.some(zoneAllowed);
        let activeBadge = "";
        if (act.id === "dash" && dashCount > 0) activeBadge = "Dash " + (1 + dashCount) + "\u00d7";
        else if (act.id === "disengage" && econ?.disengaged) activeBadge = "Disengaged";
        else if (act.id === "dodge" && econ?.dodging && !econ?.dodgeSuppressed) activeBadge = "Dodging";
        else if (act.id === "hide" && isHiddenNow) activeBadge = "Hidden";
        else if (act.id === "ready" && econ?.readiedAction) activeBadge = "Readied";
        else if (act.id === "help" && helpAdvNow && !helpAdvNow.consumed) activeBadge = "Help Ready";

        const openActInfo = trigBtn => {
          const facts = [["Cost", isDropProne ? "0 ft \u00b7 Free" : zones.map(zoneDisplayLabel).join(" or ")]];
          if (Array.isArray(act.sources) && act.sources.length) {
            facts.push(["Upgraded by", act.sources.map(s => s.label || s.name).filter(Boolean).join(", ")]);
          }
          if (Array.isArray(act.modifiers) && act.modifiers.length) {
            facts.push(["Modifiers", act.modifiers.map(m => (m.label ? (m.label + ": ") : "") + (m.text || "")).filter(Boolean).join(" \u00b7 ")]);
          }
          showInfo(act.name, facts, act.text || "", { trigger: trigBtn });
        };

        const card = mkEl(listHost, "div", "actionGroupOptionCard" + (activeBadge ? " is-active" : "") + (!anyAllowed ? " is-disabled" : ""));
        card.dataset.stdActionRow = act.id;
        card.dataset.stdActionZones = zones.join(",");

        const main = mkEl(card, "div", "actionGroupOptionMain");
        const head = mkEl(main, "div", "actionGroupOptionHead");
        const titleBtn = mkEl(head, "button", "ruleLink actionGroupOptionTitle", act.name);
        titleBtn.type = "button";
        titleBtn.addEventListener("click", () => openActInfo(titleBtn));

        // Unboxed Tier 0 zone tag (omitted when modal title already filters to that single zone) + active status pill
        const isRedundantZoneTag = Boolean(filterZone) && !isDropProne && displayZones.length === 1 && displayZones[0] === filterZone;
        if (!isRedundantZoneTag) {
          const zoneLabelText = isDropProne ? (act.costLabel || "0 ft \u00b7 Free") : displayZones.map(zoneDisplayLabel).join(" \u00b7 ");
          mkEl(head, "span", "actionGroupOptionCue", zoneLabelText);
        }
        if (activeBadge) {
          const badges = mkEl(head, "span", "actionGroupOptionBadges");
          mkEl(badges, "span", "gmEconStatusPill is-ready", activeBadge);
        }

        // Clickable provenance links (merged sources — e.g., Nimble Escape + Cunning Action)
        if (Array.isArray(act.sources) && act.sources.length) {
          const filteredSources = filterZone
            ? act.sources.filter(s => !s.zone || s.zone === filterZone)
            : act.sources;
          const shownSources = filteredSources.length ? filteredSources : act.sources;
          const srcZones = [...new Set(shownSources.map(s => s.zone).filter(Boolean))];
          const provPrefix = (filterZone === "bonus" || (srcZones.length === 1 && srcZones[0] === "bonus"))
            ? "Bonus via "
            : (filterZone === "reaction" || (srcZones.length === 1 && srcZones[0] === "reaction"))
              ? "Reaction via "
              : "Via ";
          const provRow = mkEl(main, "div", "actionGroupOptionCue");
          provRow.dataset.stdActionProvenance = act.id;
          provRow.append(document.createTextNode(provPrefix));
          shownSources.forEach((src, idx) => {
            if (idx > 0) provRow.append(document.createTextNode(" \u00b7 "));
            const srcLabel = src.label || src.name || "Feature";
            const srcRule = src.source || src;
            const pBtn = mkEl(provRow, "button", "ruleLink", srcLabel);
            pBtn.type = "button";
            pBtn.dataset.stdActionSource = srcLabel;
            pBtn.addEventListener("click", ev => {
              if (openRuleElement(srcRule, ev.currentTarget, { profile: pNow, session: sNow })) return;
              showInfo(srcLabel, [["Applies to", act.name]], src.summary || act.text || "", { trigger: pBtn });
            });
          });
        }

        if (act.text) {
          const sumEl = mkEl(main, "div", "actionGroupOptionSummary");
          _appendAtomicFormulaSummary(sumEl, act.text);
        }

        // Active modifiers[] from resolveConsolidatedStandardActions() with clickable .ruleLink provenance
        if (Array.isArray(act.modifiers) && act.modifiers.length) {
          const dedupedMods = [];
          const bySrcLabel = new Map();
          const seenRaw = new Set();
          for (const mod of act.modifiers) {
            if (!mod || (!mod.text && !mod.label)) continue;
            const mLblKey = String(mod.label || "").trim().toLowerCase();
            const mTxtKey = String(mod.text || "").trim().toLowerCase().replace(/\s+/g, " ");
            const rawKey = mLblKey + "::" + mTxtKey;
            if (seenRaw.has(rawKey)) continue;
            seenRaw.add(rawKey);
            if (!mLblKey) { dedupedMods.push(mod); continue; }
            if (!bySrcLabel.has(mLblKey)) {
              bySrcLabel.set(mLblKey, dedupedMods.length);
              dedupedMods.push(mod);
            } else {
              const prevIdx = bySrcLabel.get(mLblKey);
              const prevTxt = String(dedupedMods[prevIdx]?.text || "").trim().toLowerCase();
              const prevBroad = /\bor\b/.test(prevTxt);
              const curBroad = /\bor\b/.test(mTxtKey);
              if (prevBroad && !curBroad && mTxtKey) dedupedMods[prevIdx] = mod;
            }
          }
          const modWrap = mkEl(main, "div", "actionGroupOptionSummary");
          modWrap.dataset.stdActionModifiers = act.id;
          dedupedMods.forEach((mod, idx) => {
            if (idx > 0) modWrap.append(document.createTextNode(" \u00b7 "));
            const mLabel = String(mod.label || "").trim();
            const mRawText = String(mod.text || "").trim();
            const mText = typeof interpolateRuleTokens === "function"
              ? interpolateRuleTokens(mRawText, pNow, sNow)
              : mRawText;
            if (mLabel && mod.source) {
              const mBtn = mkEl(modWrap, "button", "ruleLink", mLabel);
              mBtn.type = "button";
              mBtn.dataset.stdActionModSource = mLabel;
              mBtn.addEventListener("click", ev => {
                if (openRuleElement(mod.source, ev.currentTarget, { profile: pNow, session: sNow })) return;
                showInfo(mLabel, [["Applies to", act.name]], mText, { trigger: mBtn });
              });
              if (mText) {
                modWrap.append(document.createTextNode(": "));
                _appendAtomicFormulaSummary(modWrap, mText);
              }
            } else {
              const combined = mLabel && mText ? (mLabel + ": " + mText) : (mLabel || mText);
              _appendAtomicFormulaSummary(modWrap, combined);
            }
          });
        }

        const right = mkEl(card, "div", "actionGroupOptionRight");
        const runForZone = chosenZone => {
          if (act.id === "drop-prone") {
            if (gmExec) {
              dialog.close();
              gmExec.executeAction("drop-prone", { zone: "free", trigger });
              return;
            }
            update("Dropped Prone (0 ft)", next => {
              next.effects = Array.isArray(next.effects) ? next.effects : [];
              if (!next.effects.some(e => e && normalizeName(e.name) === "prone")) {
                next.effects.push(conditionEntry("Prone"));
              }
            });
            dialog.close();
            return;
          }
          if (act.id === "ready") {
            state.step = "ready";
            renderStep();
            return;
          }
          if (act.id === "help") {
            state.helpZone = chosenZone;
            state.step = "help";
            renderStep();
            return;
          }
          if (act.id === "stabilize") {
            if (gmExec) {
              dialog.close();
              gmExec.executeAction("stabilize", { zone: chosenZone, trigger });
              return;
            }
            state.stabilizeZone = chosenZone;
            state.stabilizeOutcome = "";
            state.step = "stabilize";
            renderStep();
            return;
          }
          if (act.id === "hide") {
            dialog.close();
            if (gmExec) {
              gmExec.executeAction("hide", { zone: chosenZone, trigger });
              return;
            }
            openHideAttemptDialog({
              trigger,
              profile: pNow,
              session: sNow,
              surfaceCtx: activeSurf || undefined,
              title: "Hide",
              zoneLabel: zoneDisplayLabel(chosenZone),
              zone: chosenZone
            });
            return;
          }
          if (act.id === "useObject" || act.id === "use-object") {
            dialog.close();
            openObjectInteractionDialog(pNow, sNow, {
              trigger,
              surfaceCtx: activeSurf || undefined,
              gmExecuteContext: gmExec || undefined
            });
            return;
          }
          if (act.id === "attack") {
            dialog.close();
            if (gmExec) {
              gmExec.executeAction("attack", { zone: chosenZone, trigger });
              return;
            }
            const raging = Boolean(sNow?.rage);
            let atkItem = null;
            let atkStats = null;
            if (pNow.isStatblock && Array.isArray(pNow.statblock?.actions)) {
              const sbAct = pNow.statblock.actions.find(a => a && a.attack);
              if (sbAct) {
                atkItem = { id: "sb:" + sbAct.name, name: sbAct.name, statblockAction: sbAct };
                atkStats = buildStatblockWeaponAttackStats(sbAct, pNow, sNow);
              }
            } else {
              const eqWep = (sNow.equipped || []).find(g => g && g.equipped && weaponStats(pNow, g, raging, sNow));
              if (eqWep) {
                atkItem = eqWep;
                atkStats = weaponStats(pNow, eqWep, raging, sNow);
              } else {
                const cw = (resolveConjuredWeapons(pNow, sNow) || []).find(c => c && c.item && c.stats);
                if (cw) { atkItem = cw.item; atkStats = cw.stats; }
              }
            }
            if (!atkItem || !atkStats) {
              atkItem = { id: "unarmed", name: "Unarmed strike", unarmed: true };
              atkStats = unarmedWeaponStats(pNow, raging, sNow);
            }
            if (atkItem && atkStats) {
              openWeaponAttack(trigger, pNow, sNow, atkItem, atkStats, chosenZone === "bonus" ? "bonus" : "action", false);
            }
            return;
          }
          if (act.id === "castPower" || act.id === "cast a power") {
            dialog.close();
            if (gmExec) {
              gmExec.executeAction("castPower", { zone: chosenZone, trigger });
              return;
            }
            const castOpts = (isComp && activeSurf?.hostAdapter?.castActorAdapter)
              ? { actorAdapter: activeSurf.hostAdapter.castActorAdapter }
              : {};
            openCastChooser(zoneDisplayLabel(chosenZone), trigger, "", castOpts);
            return;
          }
          if (act.id === "grapple" || act.id === "shove") {
            dialog.close();
            if (gmExec) {
              gmExec.executeAction(act.id, { zone: chosenZone, trigger });
              return;
            }
            openCheckRollModal({ kind: "skill", skill: "Athletics" }, {
              trigger,
              profile: pNow,
              session: sNow,
              surfaceCtx: activeSurf || undefined
            });
            return;
          }
          if (act.id === "search") {
            dialog.close();
            if (gmExec) {
              gmExec.executeAction("search", { zone: chosenZone, trigger });
              return;
            }
            openCheckRollModal({ kind: "skill", skill: "Perception" }, {
              trigger,
              profile: pNow,
              session: sNow,
              surfaceCtx: activeSurf || undefined,
              title: "Search",
              skillChoices: ["Perception", "Investigation"],
              zone: chosenZone
            });
            return;
          }
          if (gmExec) {
            gmExec.executeAction(act.id, { zone: chosenZone, trigger });
            dialog.close();
            return;
          }
          if (playerExec) {
            playerExec.executeAction(act.id, { zone: chosenZone, trigger });
            dialog.close();
            return;
          }
          // Out-of-initiative direct standard action (or reaction-zone upgraded standard action)
          if (act.id === "dodge") {
            update("Dodge (" + zoneDisplayLabel(chosenZone) + ")", next => {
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
              if (chosenZone === "reaction" && next.playerCombat?.active) {
                next.reactionUsed = true;
                if (next.playerCombat.turnEconomy) next.playerCombat.turnEconomy.reactionUsed = true;
              }
            });
          } else if (isWiredStandardActionId(act.id)) {
            const zLbl = zoneDisplayLabel(chosenZone);
            if (act.id === "dash") {
              const spRaw = typeof speedBreakdown === "function" ? speedBreakdown(pNow, sNow)?.live : null;
              const sp = Number.isFinite(Number(spRaw)) ? Number(spRaw) : 30;
              const dashMsg = sp <= 0
                ? ("Dash (" + zLbl + "): Speed is 0 ft (no extra movement).")
                : ("Dash (" + zLbl + "): +" + sp + " ft extra movement this turn (" + (sp * 2) + " ft total).");
              _syncFeedbackToast(dashMsg);
            } else if (act.id === "disengage") {
              _syncFeedbackToast("Disengage (" + zLbl + "): Movement doesn't provoke opportunity attacks for the rest of the turn.");
            } else if (act.id === "guard") {
              _syncFeedbackToast("Guard (" + zLbl + "): Attacks against a guarded ally within 5 ft have disadvantage until your next turn.");
            } else {
              _syncFeedbackToast(act.name + " (" + zLbl + ")");
            }
          } else {
            openActInfo(right.querySelector("button") || titleBtn);
            return;
          }
          dialog.close();
        };

        const renderActionBtn = (z, lbl) => {
          const ok = zoneAllowed(z);
          const why = zoneReason(z);
          const btn = mkEl(right, "button", "swActionUseBtn actionGroupOptionBtn", lbl);
          btn.type = "button";
          btn.dataset.stdActionExec = act.id;
          btn.dataset.stdActionZone = z;
          btn.disabled = !ok;
          if (!ok && why) btn.setAttribute("aria-label", act.name + " (" + lbl + ") \u2014 " + why);
          btn.addEventListener("click", () => runForZone(z));
        };

        const stepped = act.id === "ready" || act.id === "help" || act.id === "stabilize";
        const opensModal = act.id === "useObject" || act.id === "use-object" || act.id === "attack" || act.id === "castPower" || act.id === "cast a power" || act.id === "grapple" || act.id === "shove" || act.id === "search";
        if (isDropProne) {
          renderActionBtn("free", "Drop Prone (0 ft)");
        } else if (filterZone) {
          renderActionBtn(filterZone, stepped ? "Configure" : (opensModal ? "Open" : "Use"));
        } else if (hasBonus) {
          renderActionBtn("bonus", "Bonus");
          renderActionBtn("action", "Action");
        } else {
          renderActionBtn("action", stepped ? "Configure" : (opensModal ? "Open" : "Use"));
        }

        if (!anyAllowed) {
          const reason = zoneReason(filterZone || (hasBonus ? "bonus" : "action")) || zoneReason("action");
          if (reason) mkEl(right, "span", "actionGroupOptionCue", reason);
        }
      }
      return;
    }

    if (state.step === "ready") {
      if (cancel) cancel.textContent = "Cancel";
      state.readyCore = _renderReadyActionStepCore({
        profile: pNow,
        session: sNow,
        body,
        confirm,
        turnEconomy: activeTe,
        onCommit: spec => {
          dialog.close();
          if (gmExec && typeof gmExec.commitReadyAction === "function") {
            gmExec.commitReadyAction(spec);
            return;
          }
          if (typeof setActorReadiedActionPure === "function") {
            if (isComp && compOwner) {
              const fn = () => update("Companion Readied " + spec.actionName, ownerNext => {
                if (!ownerNext.playerCombat?.active) return;
                const cObj = (ownerNext.companions || []).find(c => c && String(c.id) === compOwner.compId);
                if (!cObj) return;
                ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
                const prev = ownerNext.playerCombat.companions[compOwner.compId] || { hasActedInCombat: false, turnEconomy: createDefaultTurnEconomy(false) };
                setActorReadiedActionPure(pNow, cObj, prev.turnEconomy, spec, {
                  mutateInPlace: true,
                  round: ownerNext.playerCombat.round
                });
                ownerNext.playerCombat.companions[compOwner.compId] = prev;
              });
              if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
              else fn();
              if (activeSurf?.handle?.rerender) activeSurf.handle.rerender();
            } else {
              update("Readied " + spec.actionName, (next, prof) => {
                if (!next.playerCombat?.active) return;
                setActorReadiedActionPure(prof || pNow, next, next.playerCombat.turnEconomy, spec, {
                  mutateInPlace: true,
                  round: next.playerCombat.round
                });
              });
            }
          }
        }
      });
      state.readyCore.triggerInput.focus();
      return;
    }

    if (state.step === "help") {
      if (cancel) cancel.textContent = "Cancel";
      if (confirm) {
        confirm.hidden = false;
        confirm.id = "helpActionConfirmBtn";
        confirm.type = "submit";
        confirm.disabled = false;
      }

      const zoneLbl = zoneDisplayLabel(state.helpZone);
      const bannerHost = mkEl(body, "div", "weaponAttackFormula");
      bannerHost.id = "helpActionFormula";

      const updateHelpBanner = () => {
        bannerHost.replaceChildren();
        const isAtk = state.helpKind === "weaponAttack";
        const tgt = state.helpTarget.trim();
        renderFormulaBanner(bannerHost, {
          rule: "Help (" + zoneLbl + ")",
          terms: [
            { label: isAtk ? "Attack Roll (within 5 ft)" : "Ability Check", value: "Advantage", signed: false },
            ...(tgt ? [{ label: "Target", value: tgt, signed: false }] : [])
          ],
          total: isAtk ? "Next Attack: Advantage" : "Next Check: Advantage"
        });
        if (confirm) {
          confirm.textContent = "Grant Help Advantage (" + zoneLbl + ")";
        }
      };

      const modeSec = mkEl(body, "div", "weaponRiderSection");
      mkEl(modeSec, "div", "weaponRiderSubhead", "Help Mode");
      const helpLabels = { weaponAttack: "Attack Roll (within 5 ft)", abilityCheck: "Ability Check" };
      const helpChips = createChoiceChipGroup({
        options: ["weaponAttack", "abilityCheck"],
        selected: [state.helpKind],
        getLabel: v => helpLabels[v] || v,
        onToggle: val => {
          state.helpKind = val;
          helpChips.sync([val]);
          updateHelpBanner();
        }
      });
      helpChips.chips.setAttribute("role", "group");
      helpChips.chips.setAttribute("aria-label", "Help action mode");
      modeSec.append(helpChips.element);

      mkEl(body, "p", "muted", "Grants advantage on the next matching check or attack roll before your next turn; toggleable inside Attack or Check modals.");

      const fieldWrap = mkEl(body, "div", "modalFormFields");
      const tgtLbl = mkEl(fieldWrap, "label", "");
      tgtLbl.setAttribute("for", "helpTargetInput");
      tgtLbl.textContent = "Ally or Target Name (optional)";
      const tgtInput = mkEl(tgtLbl, "input", "");
      tgtInput.type = "text";
      tgtInput.id = "helpTargetInput";
      tgtInput.placeholder = "e.g., Stormtrooper or Ally";
      tgtInput.autocomplete = "off";
      tgtInput.value = state.helpTarget;
      tgtInput.addEventListener("input", () => {
        state.helpTarget = tgtInput.value;
        updateHelpBanner();
      });

      updateHelpBanner();
      return;
    }

    if (state.step === "stabilize") {
      if (cancel) cancel.textContent = "Cancel";
      if (confirm) {
        confirm.hidden = false;
        confirm.id = "stabilizeConfirmBtn";
        confirm.type = "submit";
      }

      const zoneLbl = zoneDisplayLabel(state.stabilizeZone);
      const bannerHost = mkEl(body, "div", "weaponAttackFormula");
      bannerHost.id = "stabilizeFormula";

      const targetSec = mkEl(body, "div", "weaponRiderSection");
      mkEl(targetSec, "div", "weaponRiderSubhead", "Creature Type");
      const orgAbility = (typeof projectCheckRollMath === "function" ? projectCheckRollMath(pNow, sNow, { kind: "skill", skill: "Medicine" }, { dc: 10 })?.ability : null) || "Wisdom";
      const droidAbility = (typeof projectCheckRollMath === "function" ? projectCheckRollMath(pNow, sNow, { kind: "skill", skill: "Technology" }, { dc: 10 })?.ability : null) || "Intelligence";
      const stabLabels = { organic: "Organic \u2014 DC 10 " + orgAbility + " (Medicine)", droid: "Droid / Construct \u2014 DC 10 " + droidAbility + " (Technology)" };

      const resSec = mkEl(body, "div", "weaponRiderSection");
      mkEl(resSec, "div", "weaponRiderSubhead", "Check Outcome");

      const outcomeNote = mkEl(body, "div", "auditCard");
      outcomeNote.id = "stabilizeOutcomeNote";
      outcomeNote.setAttribute("role", "status");

      const updateStabilizeView = () => {
        const isDroid = state.stabilizeKind === "droid";
        const skillName = isDroid ? "Technology" : "Medicine";
        const skillAbility = isDroid ? "Intelligence" : "Wisdom";
        const proj = typeof projectCheckRollMath === "function"
          ? projectCheckRollMath(pNow, sNow, { kind: "skill", skill: skillName }, { dc: 10 })
          : null;
        const abilityName = proj?.ability || skillAbility;
        const modDisp = proj?.totalDisplay || formatToHitDisplay(0, []);
        const needLabel = proj?.needLabel || "Needs 10+ on d20";
        const terms = Array.isArray(proj?.formulaSpec?.terms) && proj.formulaSpec.terms.length
          ? proj.formulaSpec.terms.map(t => ({ ...t, signed: t.signed !== false }))
          : [{ label: abilityName + " (" + skillName + ")", value: modDisp, signed: true }];
        const totalDisplay = needLabel ? (modDisp + " \u2014 " + needLabel) : modDisp;

        bannerHost.replaceChildren();
        renderFormulaBanner(bannerHost, {
          rule: "Stabilize (" + (isDroid ? "Droid / Construct" : "Organic") + ") \u2014 DC 10 " + abilityName + " (" + skillName + ")",
          terms,
          total: totalDisplay
        });

        outcomeNote.replaceChildren();
        if (state.stabilizeOutcome === "succeeded") {
          mkEl(outcomeNote, "span", "", "Succeeded: The target becomes stable at 0 HP and no longer makes death saving throws.");
        } else if (state.stabilizeOutcome === "failed") {
          mkEl(outcomeNote, "span", "", "Failed: The target remains dying and continues making death saving throws.");
        } else {
          mkEl(outcomeNote, "span", "muted", "Roll a DC 10 " + abilityName + " (" + skillName + ") check (" + modDisp + ") and select Succeeded or Failed.");
        }

        if (confirm) {
          confirm.disabled = !state.stabilizeOutcome;
          confirm.textContent = state.stabilizeOutcome
            ? ("Confirm Stabilize \u2014 " + (state.stabilizeOutcome === "succeeded" ? "Succeeded" : "Failed") + " (" + zoneLbl + ")")
            : "Select Succeeded or Failed";
        }
      };

      const stabChips = createChoiceChipGroup({
        options: ["organic", "droid"],
        selected: [state.stabilizeKind],
        getLabel: v => stabLabels[v] || v,
        onToggle: val => {
          state.stabilizeKind = val;
          stabChips.sync([val]);
          updateStabilizeView();
        }
      });
      stabChips.chips.setAttribute("role", "group");
      stabChips.chips.setAttribute("aria-label", "Stabilize target type");
      targetSec.append(stabChips.element);

      const outChips = createChoiceChipGroup({
        options: ["succeeded", "failed"],
        selected: state.stabilizeOutcome ? [state.stabilizeOutcome] : [],
        getLabel: v => v === "succeeded" ? "Succeeded" : "Failed",
        onToggle: val => {
          state.stabilizeOutcome = val;
          outChips.sync([val]);
          updateStabilizeView();
        }
      });
      outChips.chips.setAttribute("role", "group");
      outChips.chips.setAttribute("aria-label", "Stabilize check outcome");
      for (const b of outChips.chips.querySelectorAll("button")) {
        b.dataset.stabilizeOutcome = b.dataset.opt || "";
      }
      resSec.append(outChips.element);

      updateStabilizeView();
    }
  };

  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const live = getLiveActor();
    if (!live) return;
    const { profile: pNow, session: sNow } = live;

    if (state.step === "ready" && state.readyCore) {
      state.readyCore.commitReady();
      return;
    }
    const gmExecSubmit = resolveGmExecuteContext(opts.gmExecuteContext ?? activeSurf?.hostAdapter?.gmExecuteContext);
    const isCompSubmit = !gmExecSubmit && Boolean(pNow.isCompanion);
    const compOwnerSubmit = isCompSubmit ? _playerInitFindCompanionOwner(pNow, sNow) : null;
    if (state.step === "help") {
      const zoneLbl = zoneDisplayLabel(state.helpZone);
      const modeLbl = state.helpKind === "weaponAttack" ? "Attack Roll" : "Ability Check";
      const tgt = state.helpTarget.trim();
      const label = (isCompSubmit ? "Companion " : "") + "Help \u2014 " + modeLbl + (tgt ? (" (" + tgt + ")") : "") + " (" + zoneLbl + ")";
      if (gmExecSubmit && typeof gmExecSubmit.grantHelpAdvantage === "function") {
        gmExecSubmit.grantHelpAdvantage({
          zone: state.helpZone,
          kind: state.helpKind,
          targetName: tgt,
          label
        });
        dialog.close();
        return;
      }
      if (isCompSubmit && compOwnerSubmit) {
        const fn = () => update(label, ownerNext => {
          const cObj = (ownerNext.companions || []).find(c => c && String(c.id) === compOwnerSubmit.compId);
          if (ownerNext.playerCombat?.active) {
            ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
            const prev = ownerNext.playerCombat.companions[compOwnerSubmit.compId] || { hasActedInCombat: false, turnEconomy: createDefaultTurnEconomy(false) };
            const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
            const r0 = resolveActorTurnEconomy(pNow, cObj || sNow, prev.turnEconomy, { turnStamp: stamp });
            let nextTe = spendActorTurnSlotPure(prev.turnEconomy, state.helpZone, {
              attacksPerAction: r0?.attacksPerAction || 1,
              reactionsPerRound: r0?.reactionsPerRound || 1,
              turnStamp: stamp
            }).turnEconomy;
            if (typeof grantSessionHelpAdvantagePure === "function") {
              const g = grantSessionHelpAdvantagePure({ playerCombat: { active: true, round: ownerNext.playerCombat.round || 1, turnEconomy: nextTe } }, {
                kind: state.helpKind,
                targetName: tgt,
                source: "Help",
                grantedRound: ownerNext.playerCombat.round || 1
              });
              if (g?.ok && g.session?.playerCombat?.turnEconomy) nextTe = g.session.playerCombat.turnEconomy;
            }
            ownerNext.playerCombat.companions[compOwnerSubmit.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
          } else if (cObj && typeof grantSessionHelpAdvantagePure === "function") {
            const g = grantSessionHelpAdvantagePure(cObj, { kind: state.helpKind, targetName: tgt, source: "Help", grantedRound: 1 });
            if (g?.ok) cObj.tempHelpAdvantage = g.session.tempHelpAdvantage;
          }
        });
        if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
        else fn();
        if (activeSurf?.handle?.rerender) activeSurf.handle.rerender();
      } else {
        update(label, (next, prof) => {
          if (next.playerCombat?.active) {
            consumePlayerCombatSlotIfActive(next, prof || pNow, state.helpZone);
          }
          if (typeof grantSessionHelpAdvantagePure === "function") {
            const g = grantSessionHelpAdvantagePure(next, {
              kind: state.helpKind,
              targetName: tgt,
              source: "Help",
              grantedRound: next.playerCombat?.round || 1
            });
            if (g?.ok) {
              if (next.playerCombat?.active) next.playerCombat.turnEconomy = g.session.playerCombat.turnEconomy;
              else next.tempHelpAdvantage = g.session.tempHelpAdvantage;
            }
          }
        });
      }
      dialog.close();
      return;
    }
    if (state.step === "stabilize") {
      if (!state.stabilizeOutcome) return;
      const tgtLbl = state.stabilizeKind === "droid" ? "Droid / Construct" : "Organic";
      const outLbl = state.stabilizeOutcome === "succeeded" ? "Succeeded" : "Failed";
      const label = (isCompSubmit ? "Companion " : "") + "Stabilize (" + tgtLbl + " \u2014 " + outLbl + ")";
      if (gmExecSubmit) {
        gmExecSubmit.executeAction("stabilize", { zone: state.stabilizeZone, trigger });
        dialog.close();
        return;
      }
      if (isCompSubmit && compOwnerSubmit) {
        const fn = () => update(label, ownerNext => {
          if (!ownerNext.playerCombat?.active) return;
          const cObj = (ownerNext.companions || []).find(c => c && String(c.id) === compOwnerSubmit.compId);
          ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
          const prev = ownerNext.playerCombat.companions[compOwnerSubmit.compId] || { hasActedInCombat: false, turnEconomy: createDefaultTurnEconomy(false) };
          const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
          const r0 = resolveActorTurnEconomy(pNow, cObj || sNow, prev.turnEconomy, { turnStamp: stamp });
          const nextTe = spendActorTurnSlotPure(prev.turnEconomy, state.stabilizeZone, {
            attacksPerAction: r0?.attacksPerAction || 1,
            reactionsPerRound: r0?.reactionsPerRound || 1,
            turnStamp: stamp
          }).turnEconomy;
          ownerNext.playerCombat.companions[compOwnerSubmit.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
        });
        if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(fn);
        else fn();
        if (activeSurf?.handle?.rerender) activeSurf.handle.rerender();
      } else {
        update(label, (next, prof) => {
          if (next.playerCombat?.active) {
            consumePlayerCombatSlotIfActive(next, prof || pNow, state.stabilizeZone);
          }
        });
      }
      dialog.close();
    }
  });

  renderStep();
  dialog.showModal();
  return dialog;
}

// --- Lazy-delegated combat dialogs (moved from combat.js for sync JS budget headroom) ---
function openSecondWindDialogImpl(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const swLvl = multiclassScaledLevel(profile, session, "Fighter", "Second Wind");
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
const minFloor = resolveHpEffects(profile, session).hitDieMin || 0;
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
impactPreview: (raw, total) => total ? ("HP " + curHPNow + " → " + Math.min(maxHPNow, curHPNow + total) + " / " + maxHPNow + " · Hit Dice " + hdLeft + " → " + (hdLeft - 1)) : ("Current HP " + curHPNow + "/" + maxHPNow + " · " + hdLeft + (hdLeft === 1 ? " Hit Die left" : " Hit Dice left")),
onChange: (raw, total) => { confirm.textContent = total ? ("Heal +" + total + " HP (1 Hit Die)") : "Spend 1 Hit Die & Heal"; }
});
form.addEventListener("submit", event => {
event.preventDefault();
const amount = dieField.getTotal();
if (!Number.isFinite(amount)) return;
dialog.close();
update(title + " · Spent 1 Hit Die (+" + amount + " HP)", (next, prof) => {
spendAnyHitDie(next, profile);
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
setSessionTempHp(next, amt, { name: title, effectName: title });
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
next.death = { successes: 0, failures: 0 };
next.knockedOut = false;
delete next._lastInstantDeath;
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


function _formatSaveTriggerCostLabel(trig) {
 if (!trig || typeof trig !== "object") return "";
 const cost = trig.cost || null;
 const amt = Math.max(1, Number(cost?.amount) || 1);
 const pool = String(cost?.pointPool || cost?.pool || "").toLowerCase();
 const needsReaction = Boolean(trig.requiresReaction || trig.zone === "reaction");
 let costPart = "";
 if (pool === "force") costPart = amt + " Force " + (amt === 1 ? "Point" : "Points");
 else if (pool === "tech") costPart = amt + " Tech " + (amt === 1 ? "Point" : "Points");
 else if (pool === "focus") costPart = amt + " Focus " + (amt === 1 ? "Point" : "Points");
 else if (pool === "superiority") costPart = amt + " Superiority " + (amt === 1 ? "Die" : "Dice");
 else if (pool === "hitdice") costPart = amt + " Hit " + (amt === 1 ? "Die" : "Dice");
 else if (trig.maxUses != null && trig.remainingUses != null) {
  costPart = trig.remainingUses + "/" + trig.maxUses + " uses";
 }
 if (needsReaction && costPart) return "Reaction · " + costPart;
 if (needsReaction) return "Reaction";
 return costPart;
}

function _applySaveTriggerSpend(next, profile, trig) {
 if (!next || !trig) return;
 next.spent = next.spent || {};
 const cost = trig.cost || null;
 const amt = Math.max(1, Number(cost?.amount) || 1);
 const pool = String(cost?.pointPool || cost?.pool || "").toLowerCase();
 let resId = trig.resourceId || cost?.resourceId || null;
 if ((!resId && profile) && trig.id) {
  const liveGa = resolveGrantedActions(profile, next).find(g => g && g.id === trig.id);
  if (liveGa?.linkedRes?.id) resId = liveGa.linkedRes.id;
 }
 if ((!resId && profile) && trig.name) {
  const normTrig = typeof normalizeName === "function" ? normalizeName(trig.name) : String(trig.name).toLowerCase();
  const matchedRes = characterResources(profile, next).find(r => r && r.id && (typeof normalizeName === "function" ? normalizeName(r.label) : String(r.label || "").toLowerCase()) === normTrig);
  if (matchedRes?.id) resId = matchedRes.id;
 }
 if (resId) {
  if (resId === "calmAndCollected" || resId === "calm_and_collected") {
   const prevCc = next.spent.calm_and_collected !== undefined ? next.spent.calm_and_collected : (next.spent.calmAndCollected || 0);
   next.spent.calmAndCollected = prevCc + amt;
   next.spent.calm_and_collected = prevCc + amt;
  } else {
   next.spent[resId] = (Number(next.spent[resId]) || 0) + amt;
  }
 } else if (pool === "force") {
  spendForcePoints(next, amt, 0, profile);
 } else if (pool === "tech") {
  spendTechPoints(next, amt, 0, profile);
 } else if (pool === "focus") {
  next.spent.focus = (Number(next.spent.focus) || 0) + amt;
 } else if (pool === "superiority") {
  next.superiorityUsed = (Number(next.superiorityUsed) || 0) + amt;
 }
 if (trig.requiresReaction || trig.zone === "reaction") {
  if (next.playerCombat?.active && typeof spendPlayerCombatTurnSlotPure === "function") {
   spendPlayerCombatTurnSlotPure(profile, next, "reaction");
  } else {
   next.reactionUsed = true;
   if (next.turnEconomy && typeof next.turnEconomy === "object") {
    if (typeof spendActorTurnSlotPure === "function") {
     const rxRes = spendActorTurnSlotPure(next.turnEconomy, "reaction", { mutateInPlace: true });
     if (rxRes?.turnEconomy) next.reactionUsed = Boolean(rxRes.turnEconomy.reactionUsed);
    } else {
     next.turnEconomy.reactionUsed = true;
    }
   }
  }
 }
}

function openSaveRollModalImpl(ability, opts = {}) {
 const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
 const getLiveActor = () => {
  if (activeSurf && activeSurf.profile && activeSurf.session) {
   return { profile: activeSurf.profile, session: activeSurf.session, surface: activeSurf };
  }
  const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(opts.profile, opts.session) : null;
  if (live && live.profile && live.session) return live;
  if (opts.profile && opts.session) return { profile: opts.profile, session: opts.session, surface: activeSurf };
  return null;
 };
 const initialActor = getLiveActor();
 if (!initialActor) return;

 const allowOverride = !activeSurf || Boolean(activeSurf.hostAdapter?.allowStatOverride);
 const allowMutation = !activeSurf || activeSurf.hostAdapter?.allowMutation !== false;
 const mutateSurface = (label, fn, meta = null) => {
  if (activeSurf && typeof activeSurf.mutate === "function") {
   return activeSurf.mutate(label, fn, meta);
  }
  if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") {
   return activeSurf.hostAdapter.mutate(label, fn, meta);
  }
  return update(label, fn, meta);
 };
 const canUndoSurface = !activeSurf
  ? typeof undo === "function"
  : typeof activeSurf.hostAdapter?.undo === "function";
 const undoSurface = () => {
  if (activeSurf) {
   return typeof activeSurf.hostAdapter?.undo === "function" ? activeSurf.hostAdapter.undo() : null;
  }
  return undo();
 };

 const readActiveConcentrations = sNow => {
  const out = [];
  if (!sNow || typeof sNow !== "object") return out;
  for (const k of ["concentration", "concentration2"]) {
   const v = typeof sNow[k] === "string" ? sNow[k].trim() : "";
   if (v && !out.some(n => n.toLowerCase() === v.toLowerCase())) out.push(v);
  }
  return out;
 };

 const statKey = "save:" + ability;
 const modalTitle = ability + " saving throw";
 const prevSaveDlg = document.getElementById("saveRollDialog");
 if (prevSaveDlg) {
  if (prevSaveDlg.open) prevSaveDlg.close();
  prevSaveDlg.remove();
 }
 const { dialog, form, body, actions } = createModalFrame(modalTitle, opts.trigger || null, { size: "reading" });
 dialog.id = "saveRollDialog";
 dialog.dataset.modalKind = "saveRoll";
 dialog.dataset.saveAbility = ability;
 if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
  bindDialogPlaySurfaceContext(dialog, activeSurf);
 }

 const initConcs = readActiveConcentrations(initialActor.session);
 const initConcOn = ability === "Constitution" && (
  opts.isConcentration === false
   ? false
   : Boolean(opts.isConcentration === true || initConcs.length > 0)
 );

  const flowState = {
  step: "prepare",
  isConcentration: initConcOn,
  spendInspiration: false,
  includedSaveModIds: new Set(),
  includedConcModIds: new Set(),
  stagedPreTriggerIds: new Set(),
  committedPreTriggerIds: new Set(),
  committedPreTriggerNames: [],
  stagedConsumableBonusIds: new Set(),
  committedConsumableBonuses: [],
  committedInspiration: false,
  appliedPostTriggerIds: new Set(),
  appliedPostTriggerLabels: [],
  triggerChoiceSelections: new Map(),
  autoSucceedApplied: false,
  droppedConcentrationNames: [],
  damageTaken: (opts.damageTaken !== null && opts.damageTaken !== undefined && opts.damageTaken !== "") ? String(opts.damageTaken) : "",
  dc: (opts.dc !== null && opts.dc !== undefined && opts.dc !== "") ? String(opts.dc) : "",
  showAdjustDetails: false,
  outcome: "",
  closingConfirmed: false,
  undoCount: 0,
  undoStack: []
 };

 const mk = (parent, tag, cls, txt = "") => {
  const n = appendText(parent, tag, txt);
  if (cls) n.className = cls;
  return n;
 };

 const buildProjOpts = () => {
  const dmgNum = flowState.damageTaken !== "" ? Number(flowState.damageTaken) : NaN;
  const dcNum = flowState.dc !== "" ? Number(flowState.dc) : NaN;
  return {
   isConcentration: ability === "Constitution" ? flowState.isConcentration : false,
   selectedSaveModIds: [...flowState.includedSaveModIds],
   selectedConcentrationModIds: [...flowState.includedConcModIds],
   selectedPreRollTriggerIds: [...flowState.stagedPreTriggerIds, ...flowState.committedPreTriggerIds, ...flowState.appliedPostTriggerIds],
   selectedConsumableBonusIds: [...flowState.stagedConsumableBonusIds],
   committedConsumableBonuses: flowState.committedConsumableBonuses,
   useInspiration: Boolean(flowState.spendInspiration || flowState.committedInspiration),
   damageTaken: (Number.isFinite(dmgNum) && dmgNum >= 0) ? dmgNum : null,
   dc: (Number.isFinite(dcNum) && dcNum > 0) ? dcNum : null
  };
 };

 const computeProjection = (pNow, sNow) => {
  const pOpts = buildProjOpts();
  if (typeof projectSaveRollMath === "function") {
   const proj = projectSaveRollMath(pNow, sNow, ability, pOpts);
   if (proj) {
    if (flowState.committedInspiration && !(proj.advSources || []).includes("Inspiration")) {
     proj.advSources = [...(proj.advSources || []), "Inspiration"];
     proj.useInspiration = true;
     if ((proj.disSources || []).length > 0) {
      proj.cancelledByBoth = true;
      proj.rollMode = "normal";
     } else {
      proj.cancelledByBoth = false;
      proj.rollMode = "advantage";
     }
    }
    return proj;
   }
  }
  const ctx = resolveSaveModalContext(pNow, sNow, ability, pOpts);
  const baseTotal = Number(ctx?.baseTotal) || 0;
  const baseDice = Array.isArray(ctx?.baseBonusDice) ? ctx.baseBonusDice : [];
  const totalDisplay = formatToHitDisplay(baseTotal, baseDice);
  const fallbackTerms = typeof opts.getFormula === "function"
   ? (opts.getFormula()?.terms || [])
   : [{ label: ability, value: baseTotal, signed: true }];
  const hasActiveConc = Boolean(ctx?.hasActiveConcentration);
  const hasPreRollRx = (ctx?.reactionTriggers || []).some(t => !t.autoSucceedSave && (t.isPreRoll || t.triggerEvent === "onSave" || (Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onSave"))) && t.canAfford && t.canReact);
  const autoSkip = !(
   Boolean(ctx?.inspiration?.canSpend) ||
   (ctx?.saveMods || []).some(m => !m.isUnconditional || m.mode === "swap") ||
   (ctx?.preRollTriggers || []).some(t => t.canAfford || t.swapAbility) ||
   hasPreRollRx ||
   (hasActiveConc && ability === "Constitution")
  );
  return {
   ability,
   baseTotal,
   projectedFlatTotal: baseTotal,
   bonusDice: baseDice,
   totalDisplay,
   rollMode: pOpts.useInspiration ? "advantage" : "normal",
   advSources: pOpts.useInspiration ? ["Inspiration"] : [],
   disSources: [],
   cancelledByBoth: false,
   autoFail: false,
   autoFailSources: [],
   isConcentration: Boolean(ctx?.isConcentration),
   hasActiveConcentration: hasActiveConc,
   activeConcentrations: ctx?.activeConcentrations || readActiveConcentrations(sNow),
   dc: ctx?.dc ?? null,
   damageTaken: pOpts.damageTaken,
   concentrationDc: ctx?.concentrationDc ?? null,
   effectiveDc: ctx?.dc ?? ctx?.concentrationDc ?? null,
   needLabel: (() => {
    const effDc = (Number.isFinite(ctx?.dc) && ctx.dc > 0) ? Math.trunc(ctx.dc) : ((ctx?.isConcentration && Number.isFinite(ctx?.concentrationDc) && ctx.concentrationDc > 0) ? Math.trunc(ctx.concentrationDc) : null);
    if (effDc === null) return "";
    const need = effDc - baseTotal;
    if (need <= 1) return "Auto-succeeds (DC met)";
    if (need > 20) return "Impossible (needs " + need + "+)";
    return "Needs " + need + "+ on d20";
   })(),
   inspirationAvailable: Boolean(ctx?.inspiration?.canSpend),
   useInspiration: pOpts.useInspiration,
   rollFloors: ctx?.rollFloors || [],
   rerollRules: ctx?.rerollRules || [],
   formulaSpec: {
    rule: ability + " Save" + (pOpts.isConcentration ? " (Concentration)" : ""),
    terms: fallbackTerms,
    total: totalDisplay
   },
   autoSkipPrepare: autoSkip,
   context: ctx
  };
 };

 const resolveRollModeView = proj => {
  if (!proj) return { label: "Normal roll", tone: "straight" };
  if (proj.autoFail) {
   return { label: proj.needLabel || "Automatically fails", tone: "disadvantage" };
  }
  if (proj.cancelledByBoth) {
   return { label: "Straight roll (Advantage & Disadvantage cancel)", tone: "straight" };
  }
  if (proj.rollMode === "advantage") {
   return {
    label: "Advantage" + (proj.advSources?.length ? (" (" + proj.advSources.join(", ") + ")") : ""),
    tone: "advantage"
   };
  }
  if (proj.rollMode === "disadvantage") {
   return {
    label: "Disadvantage" + (proj.disSources?.length ? (" (" + proj.disSources.join(", ") + ")") : ""),
    tone: "disadvantage"
   };
  }
  return { label: "Normal roll", tone: "straight" };
 };

 const renderSaveFormulaInto = (hostEl, proj) => {
  if (!hostEl || !proj?.formulaSpec) return;
  hostEl.replaceChildren();
  const fs = proj.formulaSpec;
  renderFormulaBanner(hostEl, {
   rule: fs.rule,
   terms: Array.isArray(fs.terms) && fs.terms.length ? fs.terms : [{ label: proj.ability || ability, value: proj.projectedFlatTotal || 0, signed: true }],
   total: fs.total || proj.totalDisplay
  });
 };

 // _selectedChoiceLabelsForTrigger hoisted to top-level

 const renderTriggerRow = (listEl, trig, pNow, sNow, rowOpts = {}) => {
  const mode = rowOpts.mode || "execute";
  const isStaged = Boolean(rowOpts.isStaged);
  const isApplied = Boolean(rowOpts.isApplied);
  const reactionBlocked = Boolean((trig.requiresReaction || trig.zone === "reaction") && !trig.canReact);
  const resourceBlocked = !trig.canAfford;
  const isBlocked = !isApplied && (!allowMutation || reactionBlocked || resourceBlocked);
  const blockReason = !allowMutation ? "Read-only surface" : (reactionBlocked ? "Reaction already used" : (resourceBlocked ? "No uses or points remaining" : ""));
  const costLabel = _formatSaveTriggerCostLabel(trig);

  const row = mk(listEl, "div", "weaponRiderRow" + (isStaged || isApplied ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
  row.dataset.saveTriggerId = trig.id || "";
  row.dataset.saveTriggerKind = rowOpts.kind || "trigger";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", trig.name || "Save Trigger");
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = trig.source || { kind: "feature", name: trig.name };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(trig.name || "Save Trigger", [["Timing", rowOpts.phaseLabel || "Saving throw"]], trig.summary || "");
  });
  if (isApplied) mk(head, "span", "weaponRiderStatePill is-included", "Applied");
  else if (isStaged) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  if (costLabel) mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), costLabel);
  if (trig.summary) mk(main, "div", "weaponRiderSummary", trig.summary);
  if (isBlocked && blockReason) mk(main, "div", "weaponRiderReason", blockReason);

  const actWrap = mk(row, "div", "weaponRiderActions");
  if (mode === "include") {
   const lbl = isStaged ? "Included" : "Include";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isStaged ? " is-included" : ""), lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-pressed", String(isStaged));
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onToggle === "function") rowOpts.onToggle(trig);
   });
  } else if (isApplied) {
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle is-included", "Applied");
   btn.type = "button";
   btn.disabled = true;
   btn.setAttribute("aria-pressed", "true");
   btn.setAttribute("aria-label", trig.name + " already applied");
  } else {
   const lbl = rowOpts.actionLabel || "Use";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn", lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onExecute === "function") rowOpts.onExecute(trig);
   });
  }
  return row;
 };

 const renderSaveModToggleRow = (listEl, item, pNow, sNow, isIncluded, onToggle) => {
  const titleText = item.source?.name || item.featureName || item.title || "Modifier";
  const row = mk(listEl, "div", "weaponRiderRow" + (isIncluded ? " is-included" : ""));
  row.dataset.saveModId = item.id || "";
  row.dataset.saveModKind = item.isConcentrationOnly ? "concentrationMod" : "saveMod";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: "feature", name: titleText };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(titleText, [["Context", item.isConcentrationOnly ? "Concentration save modifier" : "Saving throw modifier"]], item.condition || item.pillLabel || "");
  });
  if (isIncluded) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  const pillStr = String(item.pillLabel || "").trim();
  if (pillStr && pillStr.length <= 32) mk(head, "span", "weaponRiderCost", pillStr);
  const detail = item.condition || (pillStr.length > 32 ? pillStr : "");
  if (detail) mk(main, "div", "weaponRiderSummary", detail);

  const actWrap = mk(row, "div", "weaponRiderActions");
  const lbl = isIncluded ? "Included" : "Include";
  const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
  btn.type = "button";
  btn.dataset.saveModToggle = item.id || "";
  btn.setAttribute("aria-pressed", String(isIncluded));
  btn.setAttribute("aria-label", lbl + " " + titleText);
  btn.addEventListener("click", () => onToggle(item));
  return row;
 };

 const renderPassiveCueRow = (listEl, item, pNow, sNow, phaseLabel, isAlwaysActive = false) => {
  const row = mk(listEl, "div", "weaponRiderRow" + (isAlwaysActive ? " is-included" : ""));
  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleText = item.featureName || item.title || item.source?.name || "Modifier";
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: "feature", name: titleText };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(titleText, [["Context", phaseLabel]], item.condition || item.text || item.pillLabel || "");
  });
  if (isAlwaysActive) mk(head, "span", "weaponRiderStatePill is-included", "Active");
  const pillStr = String(item.pillLabel || "").trim();
  const isShortPill = pillStr && pillStr.length <= 32;
  if (isShortPill) mk(head, "span", "weaponRiderCost", pillStr);
  const detail = item.condition || item.text || (!isShortPill ? pillStr : "");
  if (detail) mk(main, "div", "weaponRiderSummary", detail);
  return row;
 };

 const renderAdjustDisclosure = (pane, pNow, sNow) => {
  const hasFacts = typeof opts.getFacts === "function";
  if (!allowOverride && !hasFacts) return;

  const toggleBar = mk(pane, "div", "weaponQuickToggles row wrap");
  const toggleBtn = mk(toggleBar, "button", "swPropChip", flowState.showAdjustDetails ? "Hide Adjust / Details" : "Adjust / Details");
  toggleBtn.type = "button";
  toggleBtn.dataset.saveAdjustToggle = "true";
  toggleBtn.setAttribute("aria-expanded", String(flowState.showAdjustDetails));
  toggleBtn.setAttribute("aria-controls", "saveRollAdjustPanel");
  toggleBtn.addEventListener("click", () => {
   flowState.showAdjustDetails = !flowState.showAdjustDetails;
   renderStep();
  });

  if (!flowState.showAdjustDetails) return;

  const panel = mk(pane, "section", "weaponRiderSection");
  panel.id = "saveRollAdjustPanel";
  panel.setAttribute("aria-label", "Manual adjustments and save details");

  if (allowOverride) {
   const importTweaksWrap = mk(panel, "div", "");
   renderStatImportTweaksSection(importTweaksWrap, statKey, renderStep);
   const modWrap = mk(panel, "div", "");
   const modCtrl = renderStatModifierControls(modWrap, {
     title: modalTitle,
     statKey,
     step: 1,
     getMod: () => {
      const liveNow = getLiveActor();
      return Number(liveNow?.session?.statModifiers?.[statKey]) || 0;
     },
     onAdjust: delta => {
      mutateSurface("Adjusted " + modalTitle + " (" + signed(delta) + ")", next => {
       next.statModifiers = next.statModifiers || {};
       next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
       if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
      });
     },
     onReset: () => {
      mutateSurface("Reset " + modalTitle + " modifier", next => {
       if (next.statModifiers) delete next.statModifiers[statKey];
      });
     },
     onAfterChange: renderStep
    });
    if (modCtrl) modCtrl.sync();
  }

  if (hasFacts) {
   const factsWrap = mk(panel, "div", "");
   renderFactGrid(factsWrap, opts.getFacts(), { compact: true });
  }
 };

 const revertPoppedUndo = popped => {
  if (!popped) return;
  if (popped.kind === "postTrigger" && popped.id) {
   flowState.appliedPostTriggerIds.delete(popped.id);
   if (Array.isArray(popped.prevPostLabels)) flowState.appliedPostTriggerLabels = popped.prevPostLabels;
   if (popped.isAutoSucceed) flowState.autoSucceedApplied = false;
  } else if (popped.kind === "commit") {
   flowState.committedInspiration = Boolean(popped.prevInspiration);
   flowState.committedPreTriggerIds = new Set(Array.isArray(popped.prevPreTriggerIds) ? popped.prevPreTriggerIds : []);
   flowState.committedPreTriggerNames = Array.isArray(popped.prevPreTriggerNames) ? popped.prevPreTriggerNames : [];
   flowState.committedConsumableBonuses = Array.isArray(popped.prevCommittedConsumableBonuses) ? popped.prevCommittedConsumableBonuses : [];
  } else if (popped.kind === "concentration") {
   flowState.droppedConcentrationNames = [];
  }
 };

 const rollbackToStep = targetStep => {
  const rank = targetStep === "prepare" ? 0 : (targetStep === "outcome" ? 1 : 2);
  while (flowState.undoStack.length > 0 && canUndoSurface) {
   const top = flowState.undoStack[flowState.undoStack.length - 1];
   const topRank = top.kind === "commit" ? 0 : 1;
   if (topRank < rank) break;
   undoSurface();
   flowState.undoCount = Math.max(0, flowState.undoCount - 1);
   revertPoppedUndo(flowState.undoStack.pop());
  }
  if (rank <= 1) flowState.outcome = "";
  flowState.step = targetStep;
 };

 const buildSaveStateChanges = () => {
  const out = [];
  if (flowState.committedInspiration) {
   out.push({ kind: "inspiration", label: "Inspiration", detail: "Spent for Advantage", delta: -1, amount: 1 });
  }
  for (const name of flowState.committedPreTriggerNames) {
   out.push({ kind: "trigger", label: name, detail: "Pre-roll save trigger" });
  }
  for (const cb of flowState.committedConsumableBonuses) {
   out.push({
    kind: "effect",
    label: cb.label || cb.effectName,
    detail: "Consumed (" + (cb.bonusDisplay || "") + ")" + (cb.endedConcentration ? " \u00b7 Concentration ended" : "")
   });
  }
  if (flowState.autoSucceedApplied) {
   out.push({ kind: "override", label: "Save override", detail: flowState.isConcentration ? "Auto-succeeded — Concentration kept" : "Auto-succeeded" });
  } else if (flowState.droppedConcentrationNames.length > 0) {
   out.push({ kind: "concentration", label: "Concentration", detail: "Ended (" + flowState.droppedConcentrationNames.join(", ") + ")" });
  }
  for (const name of flowState.appliedPostTriggerLabels) {
   out.push({ kind: "trigger", label: name, detail: "Post-roll save trigger" });
  }
  return out;
 };

 const dropConcentrationAtomic = (pNow, sNow, activeNames) => {
  if (!allowMutation || !activeNames.length) return false;
  const label = "Lost concentration (" + activeNames.join(", ") + ")";
  mutateSurface(label, next => {
   endConcentration(next, "", { reason: "failedSave", profile: pNow });
  });
  flowState.droppedConcentrationNames = activeNames.slice();
  flowState.undoCount += 1;
  flowState.undoStack.push({ kind: "concentration", step: "result", prevNames: activeNames.slice() });
  return true;
 };

 const commitPreRoll = (pNow, sNow, ctx, proj = null) => {
  const preCandidates = [
   ...(ctx?.preRollTriggers || []),
   ...((ctx?.reactionTriggers || []).filter(t => !t.autoSucceedSave && t.isPreRoll && t.canReact))
  ];
  const seen = new Set();
  const staged = preCandidates.filter(t => {
   if (!t?.id || seen.has(t.id)) return false;
   seen.add(t.id);
   return flowState.stagedPreTriggerIds.has(t.id) && t.canAfford && (!t.requiresReaction || t.canReact);
  });
  const crbCandidates = Array.isArray(proj?.consumableRollBonuses)
   ? proj.consumableRollBonuses
   : resolveConsumableRollBonuses(pNow, sNow, { domain: "save" }).eligible;
  const stagedCrb = crbCandidates.filter(it => it?.id && flowState.stagedConsumableBonusIds.has(String(it.id)));
  const spendInsp = Boolean(flowState.spendInspiration && ctx?.inspiration?.canSpend);
  if (allowMutation && (staged.length > 0 || stagedCrb.length > 0 || spendInsp)) {
   const bits = [];
   if (spendInsp) bits.push("Inspiration");
   const stagedLabels = staged.map(t => {
    const chLabels = _selectedChoiceLabelsForTrigger(t, pNow, sNow, flowState.triggerChoiceSelections);
    return chLabels.length ? (t.name + " [" + chLabels.join(", ") + "]") : t.name;
   });
   for (const lbl of stagedLabels) bits.push(lbl);
   for (const it of stagedCrb) bits.push((it.label || it.effectName) + (it.bonusDisplay ? " (" + it.bonusDisplay + ")" : ""));
   const prevCommittedConsumableBonuses = flowState.committedConsumableBonuses.slice();
   const endedConcKeys = new Set();
   mutateSurface(modalTitle + " (" + bits.join(", ") + ")", next => {
    if (spendInsp && (canSpendInspiration(pNow, next))) {
     next.inspiration = false;
    }
    for (const t of staged) _applySaveTriggerSpend(next, pNow, t);
    if (stagedCrb.length > 0) {
     const cRes = consumeConsumableRollBonusesPure(next, stagedCrb, { profile: pNow });
     for (const ec of (cRes?.receipt?.endedConcentrations || [])) {
      if (ec?.powerName) endedConcKeys.add(normalizeName(ec.powerName));
     }
    }
   });
   flowState.undoCount += 1;
   flowState.undoStack.push({
    kind: "commit",
    step: "outcome",
    prevInspiration: flowState.committedInspiration,
    prevPreTriggerIds: [...flowState.committedPreTriggerIds],
    prevPreTriggerNames: flowState.committedPreTriggerNames.slice(),
    prevCommittedConsumableBonuses
   });
   if (spendInsp) flowState.committedInspiration = true;
   for (let i = 0; i < staged.length; i++) {
    const t = staged[i];
    const lbl = stagedLabels[i];
    flowState.committedPreTriggerIds.add(t.id);
    if (lbl && !flowState.committedPreTriggerNames.includes(lbl)) {
     flowState.committedPreTriggerNames.push(lbl);
    }
   }
   for (const it of stagedCrb) {
    if (!flowState.committedConsumableBonuses.some(x => x.id === it.id)) {
     const pKey = normalizeName(it.specEffectName || it.effectName || "");
     flowState.committedConsumableBonuses.push({ ...it, endedConcentration: endedConcKeys.has(pKey) });
    }
   }
   flowState.spendInspiration = false;
   flowState.stagedPreTriggerIds.clear();
   flowState.stagedConsumableBonusIds.clear();
  }
 };

 const initProj = computeProjection(initialActor.profile, initialActor.session);
 if (initProj?.autoSkipPrepare && !opts.forcePrepare) {
  flowState.step = "outcome";
 }

 const renderStep = () => {
  const actor = getLiveActor();
  if (!actor) return;
  const { profile: pNow, session: sNow } = actor;
  const proj = computeProjection(pNow, sNow);
  const ctx = proj?.context || null;
  if (!ctx?.inspiration?.canSpend) flowState.spendInspiration = false;

  body.replaceChildren();
  actions.replaceChildren();
  dialog.dataset.saveStep = flowState.step;

  const steps = [
   {
    id: "prepare",
    label: "Prepare",
    status: flowState.step === "prepare" ? "active" : "completed",
    clickable: flowState.step !== "prepare"
   },
   {
    id: "outcome",
    label: "Roll & Outcome",
    status: flowState.step === "outcome" ? "active" : (flowState.step === "result" ? "completed" : "upcoming"),
    clickable: flowState.step === "result"
   },
   {
    id: "result",
    label: "Resolve Result",
    status: flowState.step === "result" ? "active" : "upcoming",
    clickable: false
   }
  ];
  body.append(createStepBreadcrumbs(steps, {
   id: "saveRollBreadcrumbs",
   ariaLabel: "Saving throw steps",
   showBack: flowState.step !== "prepare",
   onBack: () => {
    const prevStep = flowState.step === "result" ? "outcome" : "prepare";
    rollbackToStep(prevStep);
    renderStep();
   },
   onSelect: stepId => {
    if (stepId === "prepare" || (stepId === "outcome" && flowState.step === "result")) {
     rollbackToStep(stepId);
     renderStep();
    }
   }
  }));

  const rollView = resolveRollModeView(proj);

  // Step 1: Prepare
  if (flowState.step === "prepare") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.saveStepPane = "prepare";

   const formulaHost = mk(pane, "div", "weaponAttackFormula");
   formulaHost.id = "saveRollFormula";
   formulaHost.dataset.saveFormula = "true";
   renderSaveFormulaInto(formulaHost, proj);

   const modeBar = mk(pane, "div", "weaponQuickToggles row wrap");
   const modeTag = mk(modeBar, "span", "weaponRollModeTag" + (rollView.tone ? (" is-" + rollView.tone) : ""), rollView.label);
   modeTag.dataset.saveRollMode = rollView.tone || "straight";

   const needPill = mk(modeBar, "span", "actionReqPill", proj?.needLabel || "");
   needPill.dataset.saveNeedLabel = "true";
   needPill.hidden = !proj?.needLabel;
   if (proj?.autoFail || /^Impossible/i.test(proj?.needLabel || "")) {
    needPill.classList.add("is-weapon-unusable");
   }

   if (ability === "Constitution") {
    const activeConcs = proj?.activeConcentrations || [];
    const concLabel = activeConcs.length ? ("Concentration (" + activeConcs.join(", ") + ")") : "Concentration";
    const concBtn = mk(modeBar, "button", "swPropChip", concLabel);
    concBtn.type = "button";
    concBtn.dataset.saveConcentrationToggle = "true";
    concBtn.setAttribute("aria-pressed", String(flowState.isConcentration));
    concBtn.addEventListener("click", () => {
     flowState.isConcentration = !flowState.isConcentration;
     renderStep();
    });
   }

   if (allowMutation && ctx?.inspiration?.canSpend) {
    const inspBtn = mk(modeBar, "button", "swPropChip", "Spend Inspiration (Advantage)");
    inspBtn.type = "button";
    inspBtn.dataset.saveSpendInspiration = "true";
    inspBtn.setAttribute("aria-pressed", String(flowState.spendInspiration));
    inspBtn.addEventListener("click", () => {
     flowState.spendInspiration = !flowState.spendInspiration;
     renderStep();
    });
   }

   // Optional Damage taken (Concentration) & Save DC live inputs
   const dcBar = mk(pane, "div", "weaponStatusRow");
   dcBar.dataset.saveDcBar = "true";
   let concDcPill = null;

   const syncLiveReadouts = () => {
    const liveActor = getLiveActor();
    if (!liveActor) return;
    const liveProj = computeProjection(liveActor.profile, liveActor.session);
    renderSaveFormulaInto(formulaHost, liveProj);
    const rv = resolveRollModeView(liveProj);
    modeTag.className = "weaponRollModeTag" + (rv.tone ? (" is-" + rv.tone) : "");
    modeTag.dataset.saveRollMode = rv.tone || "straight";
    modeTag.textContent = rv.label;
    needPill.textContent = liveProj?.needLabel || "";
    needPill.hidden = !liveProj?.needLabel;
    needPill.classList.toggle("is-weapon-unusable", Boolean(liveProj?.autoFail || /^Impossible/i.test(liveProj?.needLabel || "")));
    if (concDcPill) {
     const cdc = liveProj?.concentrationDc;
     concDcPill.textContent = cdc ? ("Concentration DC " + cdc) : "";
     concDcPill.hidden = !cdc;
    }
   };

   if (flowState.isConcentration) {
    const dmgRow = mk(dcBar, "div", "dieInputRow");
    const dmgLbl = mk(dmgRow, "label", "muted", "Damage taken");
    dmgLbl.htmlFor = "saveRollDamageInput";
    const dmgInput = document.createElement("input");
    dmgInput.type = "number";
    dmgInput.id = "saveRollDamageInput";
    dmgInput.min = "0";
    dmgInput.step = "1";
    dmgInput.inputMode = "numeric";
    dmgInput.placeholder = "0";
    dmgInput.value = flowState.damageTaken;
    dmgInput.setAttribute("aria-label", "Damage taken for concentration DC");
    dmgInput.addEventListener("input", () => {
     flowState.damageTaken = dmgInput.value.trim();
     syncLiveReadouts();
    });
    dmgRow.append(dmgInput);

    concDcPill = mk(dmgRow, "span", "actionReqPill", proj?.concentrationDc ? ("Concentration DC " + proj.concentrationDc) : "");
    concDcPill.dataset.saveConcDc = "true";
    concDcPill.hidden = !proj?.concentrationDc;
   }

   const dcRow = mk(dcBar, "div", "dieInputRow");
   const dcLbl = mk(dcRow, "label", "muted", "Save DC");
   dcLbl.htmlFor = "saveRollDcInput";
   const dcInput = document.createElement("input");
   dcInput.type = "number";
   dcInput.id = "saveRollDcInput";
   dcInput.min = "1";
   dcInput.max = "50";
   dcInput.step = "1";
   dcInput.inputMode = "numeric";
   dcInput.placeholder = "—";
   dcInput.value = flowState.dc;
   dcInput.setAttribute("aria-label", "Saving throw DC");
   dcInput.addEventListener("input", () => {
    flowState.dc = dcInput.value.trim();
    syncLiveReadouts();
   });
   dcRow.append(dcInput);

   // Pre-Roll Save Triggers & Pre-Roll Reactions
   const preTriggers = ctx?.preRollTriggers || [];
   const preReactions = (ctx?.reactionTriggers || []).filter(t => !t.autoSucceedSave && t.isPreRoll);
   const allPreTriggers = [];
   const seenPre = new Set();
   for (const t of [...preTriggers, ...preReactions]) {
    if (!t?.id || seenPre.has(t.id)) continue;
    seenPre.add(t.id);
    allPreTriggers.push(t);
   }
   if (allPreTriggers.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "saveRollPreTriggers";
    sec.setAttribute("aria-label", "Pre-roll save triggers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "preRoll";
    mk(grp, "div", "weaponRiderSubhead", "Pre-Roll Save Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of allPreTriggers) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "include",
      kind: "preRoll",
      phaseLabel: "Pre-roll save trigger",
      isStaged: flowState.stagedPreTriggerIds.has(trig.id),
      onToggle: t => {
       if (flowState.stagedPreTriggerIds.has(t.id)) flowState.stagedPreTriggerIds.delete(t.id);
       else flowState.stagedPreTriggerIds.add(t.id);
       renderStep();
      }
     });
    }
   }

   // Consumable Held Roll Bonuses (e.g., Guidance/Resistance/Potent Aptitude/Critical Analysis)
   const crbItems = Array.isArray(proj?.consumableRollBonuses) ? proj.consumableRollBonuses : [];
   if (allowMutation && crbItems.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "saveRollConsumableBonuses";
    sec.setAttribute("aria-label", "Consumable roll bonuses");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "consumableRollBonuses";
    mk(grp, "div", "weaponRiderSubhead", "Consumable Roll Bonuses");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const item of crbItems) {
     const itemId = String(item.id || "");
     const isIncluded = flowState.stagedConsumableBonusIds.has(itemId);
     const row = mk(listEl, "div", "weaponRiderRow" + (isIncluded ? " is-included" : ""));
     row.dataset.saveConsumableBonusRow = itemId;
     const main = mk(row, "div", "weaponRiderMain");
     const head = mk(main, "div", "weaponRiderHead");
     const titleText = item.label || item.effectName || "Bonus";
     const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
     titleBtn.type = "button";
     titleBtn.addEventListener("click", ev => {
      const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
      if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
      showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
     });
     if (isIncluded) mk(head, "span", "weaponRiderStatePill is-included", "Included");
     if (item.bonusDisplay) mk(head, "span", "weaponRiderCost", item.bonusDisplay);
     const cues = [];
     if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
     if (item.condition) cues.push(item.condition);
     if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
     mk(main, "div", "weaponRiderSummary", cues.join(" \u00b7 "));
     const actWrap = mk(row, "div", "weaponRiderActions");
     const lbl = isIncluded ? "Included" : "Include";
     const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
     btn.type = "button";
     btn.dataset.saveConsumableBonusId = itemId;
     btn.setAttribute("aria-pressed", String(isIncluded));
     btn.setAttribute("aria-label", lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : ""));
     btn.addEventListener("click", () => {
      if (flowState.stagedConsumableBonusIds.has(itemId)) flowState.stagedConsumableBonusIds.delete(itemId);
      else flowState.stagedConsumableBonusIds.add(itemId);
      renderStep();
     });
    }
   }

   // Interactive Save & Concentration Modifiers + Passive Floors / Notes
   const saveMods = ctx?.saveMods || [];
   const toggleableMods = saveMods.filter(m => (!m.isUnconditional || m.mode === "swap") && m.mode !== "note");
   const alwaysActiveMods = saveMods.filter(m => !toggleableMods.includes(m));
   const passiveItems = [...(ctx?.rollFloors || []), ...(ctx?.contextualNotes || [])];
   if (toggleableMods.length > 0 || alwaysActiveMods.length > 0 || passiveItems.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "saveRollModifiers";
    sec.setAttribute("aria-label", "Contextual save modifiers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "saveMods";
    mk(grp, "div", "weaponRiderSubhead", flowState.isConcentration ? "Save & Concentration Modifiers" : "Situational Save Modifiers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const item of toggleableMods) {
     const setRef = item.isConcentrationOnly ? flowState.includedConcModIds : flowState.includedSaveModIds;
     renderSaveModToggleRow(listEl, item, pNow, sNow, setRef.has(item.id), m => {
      const targetSet = m.isConcentrationOnly ? flowState.includedConcModIds : flowState.includedSaveModIds;
      if (targetSet.has(m.id)) targetSet.delete(m.id);
      else targetSet.add(m.id);
      renderStep();
     });
    }
    for (const item of alwaysActiveMods) {
     const isActive = Boolean((item.isConcentrationOnly && item.isUnconditional && flowState.isConcentration) || (item.mode === "noDisadvantage" && item.isUnconditional));
     renderPassiveCueRow(listEl, item, pNow, sNow, "Saving throw modifier", isActive);
    }
    for (const item of passiveItems) {
     renderPassiveCueRow(listEl, item, pNow, sNow, "Saving throw note", false);
    }
   }

   renderAdjustDisclosure(pane, pNow, sNow);

   const cancelBtn = mk(actions, "button", "", "Cancel");
   cancelBtn.type = "button";
   cancelBtn.addEventListener("click", () => dialog.close());

   const rollBtn = mk(actions, "button", "restPrimary", flowState.isConcentration ? "Roll Concentration Save" : "Roll Save");
   rollBtn.type = "submit";
   rollBtn.id = "saveRollCommitBtn";
   return;
  }

  // Step 2: Roll & Outcome (Pre-Outcome Adjusters + Succeeded / Failed + Gated Done)
  if (flowState.step === "outcome") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.saveStepPane = "outcome";

   const formulaHost = mk(pane, "div", "weaponAttackFormula");
   formulaHost.id = "saveRollResultFormula";
   formulaHost.dataset.saveFormula = "true";
   renderSaveFormulaInto(formulaHost, proj);

   const summaryBar = mk(pane, "div", "weaponQuickToggles row wrap");
   const modeTag = mk(summaryBar, "span", "weaponRollModeTag" + (rollView.tone ? (" is-" + rollView.tone) : ""), rollView.label);
   modeTag.dataset.saveRollMode = rollView.tone || "straight";
   if (proj?.needLabel) {
    const np = mk(summaryBar, "span", "actionReqPill" + (proj.autoFail || /^Impossible/i.test(proj.needLabel) ? " is-weapon-unusable" : ""), proj.needLabel);
    np.dataset.saveNeedLabel = "true";
   }
   if (flowState.isConcentration) {
    const activeConcs = proj?.activeConcentrations || [];
    const cText = activeConcs.length ? ("Concentration: " + activeConcs.join(", ")) : "Concentration";
    mk(summaryBar, "span", "actionReqPill", cText);
   }
   for (const name of flowState.committedPreTriggerNames) {
    mk(summaryBar, "span", "weaponRiderStatePill is-included", name);
   }
   for (const cb of flowState.committedConsumableBonuses) {
    const labelTxt = (cb.label || cb.effectName) + (cb.bonusDisplay ? (" " + cb.bonusDisplay) : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : "");
    mk(summaryBar, "span", "weaponRiderStatePill is-included", labelTxt);
   }

   const outSection = mk(pane, "div", "weaponOutcomeSection");
   mk(outSection, "span", "weaponModeLabel", "Saving throw result");
   const outGroup = mk(outSection, "div", "weaponOutcomeGroup");
   outGroup.setAttribute("role", "group");
   outGroup.setAttribute("aria-label", "Saving throw result");
   for (const choice of [{ id: "passed", label: "Succeeded", cls: "weaponOutcomeBtn" }, { id: "failed", label: "Failed", cls: "weaponOutcomeBtn is-miss" }]) {
    const btn = mk(outGroup, "button", choice.cls, choice.label);
    btn.type = "button";
    btn.dataset.saveOutcome = choice.id;
    btn.setAttribute("aria-pressed", String(flowState.outcome === choice.id));
    btn.addEventListener("click", () => {
     flowState.outcome = choice.id;
     if (choice.id === "failed" && flowState.isConcentration && allowMutation && !flowState.autoSucceedApplied && !flowState.droppedConcentrationNames.length) {
      const liveActor = getLiveActor();
      const liveConcs = readActiveConcentrations(liveActor?.session);
      const hasUsableAuto = (ctx?.autoSucceedTriggers || []).some(t => t.canAfford && (!t.requiresReaction || t.canReact));
      const hasUsablePost = (ctx?.postRollTriggers || []).some(t => t.canAfford && (!t.requiresReaction || t.canReact));
      const hasUsableFailRx = (ctx?.reactionTriggers || []).some(t => !t.autoSucceedSave && (!t.isPreRoll || (Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onFailedSave"))) && t.canAfford && t.canReact);
      const hasRecovery = Boolean(hasUsableAuto || hasUsablePost || hasUsableFailRx || (ctx?.rerollRules?.length || 0) > 0);
      if (liveConcs.length > 0 && !hasRecovery) {
       dropConcentrationAtomic(liveActor.profile, liveActor.session, liveConcs);
      }
     }
     flowState.step = "result";
     renderStep();
    });
   }

   const postWrap = mk(pane, "section", "weaponRiderSection");
   postWrap.id = "saveRollPostTriggers";
   postWrap.setAttribute("aria-label", "Post-roll save triggers");
   mk(postWrap, "p", "muted weaponResultHint", "Select Succeeded or Failed above to resolve concentration, rerolls, auto-succeeds, and reactions.");

   const reqCue = mk(pane, "p", "muted weaponResultHint", "Choose an outcome to record");
   reqCue.dataset.outcomeRequiredCue = "true";

   renderAdjustDisclosure(pane, pNow, sNow);

   if (canUndoSurface && flowState.undoCount > 0) {
    const undoBtn = mk(actions, "button", "", "Undo");
    undoBtn.type = "button";
    undoBtn.id = "saveRollUndoBtn";
    undoBtn.addEventListener("click", () => {
     undoSurface();
     flowState.undoCount = Math.max(0, flowState.undoCount - 1);
     const popped = flowState.undoStack.pop();
     revertPoppedUndo(popped);
     if (popped?.kind === "commit") flowState.step = "prepare";
     renderStep();
    });
   }

   const doneBtn = mk(actions, "button", "restPrimary", "Done");
   doneBtn.type = "button";
   doneBtn.id = "saveRollDoneBtn";
   doneBtn.disabled = true;
   doneBtn.setAttribute("aria-label", "Done (choose an outcome to record)");
   doneBtn.addEventListener("click", () => {
    flowState.closingConfirmed = true;
    dialog.close();
   });
   return;
  }

  // Step 3: Resolve Result (Post-Outcome Page Isolation — outcome buttons & Adjust/Details hidden)
  const pane = mk(body, "div", "weaponStepPane");
  pane.dataset.saveStepPane = "result";

  const effectiveOutcome = flowState.autoSucceedApplied ? "passed" : flowState.outcome;
  const model = buildSaveResolutionResultModel(pNow, sNow, {
   perspective: "defender",
   ability,
   outcome: effectiveOutcome,
   saveMath: proj,
   isConcentration: flowState.isConcentration,
   activeConcentrations: (proj?.activeConcentrations?.length ? proj.activeConcentrations : (readActiveConcentrations(sNow).length ? readActiveConcentrations(sNow) : flowState.droppedConcentrationNames)),
   concentrationDc: proj?.concentrationDc ?? null,
   incomingDamage: opts.incomingDamage || null,
   damageComponents: opts.damageComponents || null,
   incomingDamageAmount: opts.incomingDamageAmount !== undefined ? opts.incomingDamageAmount : null,
   saveEffect: opts.saveEffect || null,
   halfOnSuccess: opts.halfOnSuccess,
   onSuccessMultiplier: opts.onSuccessMultiplier,
   onFailMultiplier: opts.onFailMultiplier,
   riders: opts.riders || null,
   conditions: opts.conditions || null,
   speedPenalties: opts.speedPenalties || null,
   secondaryTargets: opts.secondaryTargets || null,
   stateChanges: buildSaveStateChanges()
  });

  if (flowState.committedPreTriggerNames.length > 0 || flowState.committedConsumableBonuses.length > 0 || flowState.committedInspiration) {
   const commitBanner = mk(pane, "div", "weaponCommitBanner");
   commitBanner.setAttribute("role", "status");
   const bits = [];
   if (flowState.committedInspiration) bits.push("Inspiration");
   for (const name of flowState.committedPreTriggerNames) bits.push(name);
   for (const cb of flowState.committedConsumableBonuses) {
    bits.push((cb.label || cb.effectName) + (cb.bonusDisplay ? (" (" + cb.bonusDisplay + ")") : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : ""));
   }
   mk(commitBanner, "span", "weaponCommitText", "Committed \u00b7 " + bits.join(" \u00b7 "));
  }

  const refStrip = mk(pane, "div", "weaponResultSummary");
  refStrip.id = "saveRollResultSummary";
  refStrip.setAttribute("aria-live", "polite");
  const addCell = (key, label, value, valCls = "weaponResultValue", tag = "strong") => {
   const c = mk(refStrip, "div", "weaponResultCell");
   c.dataset.resultCell = key;
   mk(c, "span", "weaponResultLabel", label);
   mk(c, tag, valCls, value);
  };

  addCell("outcome", "Outcome", model.outcomeLabel, "weaponResultValue" + (model.outcome === "fail" ? " is-miss" : ""));

  const dcParts = [];
  if (model.saveMath.effectiveDc !== null) dcParts.push("DC " + model.saveMath.effectiveDc);
  if (model.saveMath.displayTotal) dcParts.push(ability + " " + model.saveMath.displayTotal);
  if (model.saveMath.needLabel) dcParts.push(model.saveMath.needLabel);
  if (dcParts.length > 0) {
   addCell("saveMath", model.saveMath.effectiveDc !== null ? "Save DC & Math" : "Save Math", dcParts.join(" \u00b7 "));
  }

  if (model.damage.hasDamage) {
   const dmgParts = [];
   if (model.damage.effectiveAmount !== null) {
    dmgParts.push(String(model.damage.effectiveAmount) + " damage");
   } else if (model.damage.effectiveNotation) {
    dmgParts.push(model.damage.effectiveNotation);
   }
   if (model.damage.baseNotation && model.damage.baseNotation !== model.damage.effectiveNotation) {
    dmgParts.push("of " + model.damage.baseNotation);
   }
   if (model.damage.multiplierLabel) dmgParts.push(model.damage.multiplierLabel);
   if (model.damage.evasion?.applied && model.damage.evasion.note) dmgParts.push(model.damage.evasion.note);
   addCell("damage", "Incoming Damage", dmgParts.join(" \u00b7 "), "weaponResultValue" + (model.damage.multiplier === 0 ? "" : " is-miss"));
  }

  if (model.concentration.tracked) {
   const concLabel = (model.concentration.status === "ended" && flowState.droppedConcentrationNames.length > 0 && !model.concentration.label.includes(flowState.droppedConcentrationNames[0]))
    ? ("Concentration ended (" + flowState.droppedConcentrationNames.join(", ") + ")")
    : model.concentration.label;
   addCell("concentration", "Concentration", concLabel, "weaponResultValue" + (model.concentration.status === "ended" ? " is-miss" : ""));
  }

  if (rollView.label && rollView.tone !== "straight") {
   addCell("rollMode", "Roll", rollView.label, "weaponRollModeTag is-" + rollView.tone, "span");
  }

  const postWrap = mk(pane, "section", "weaponRiderSection");
  postWrap.id = "saveRollPostTriggers";
  postWrap.setAttribute("aria-label", "Post-roll save triggers");

  const executePostTrigger = (trig, kind) => {
   if (!allowMutation) return;
   const chLabels = _selectedChoiceLabelsForTrigger(trig, pNow, sNow, flowState.triggerChoiceSelections);
   const displayName = chLabels.length ? (trig.name + " [" + chLabels.join(", ") + "]") : trig.name;
   mutateSurface("Used " + displayName + " (" + modalTitle + ")", next => {
    _applySaveTriggerSpend(next, pNow, trig);
   });
   flowState.appliedPostTriggerIds.add(trig.id);
   const prevPostLabels = flowState.appliedPostTriggerLabels.slice();
   if (displayName && !flowState.appliedPostTriggerLabels.includes(displayName)) {
    flowState.appliedPostTriggerLabels.push(displayName);
   }
   if (kind === "autoSucceed") flowState.autoSucceedApplied = true;
   flowState.undoCount += 1;
   flowState.undoStack.push({ kind: "postTrigger", step: "result", id: trig.id, isAutoSucceed: kind === "autoSucceed", prevPostLabels });
   renderStep();
  };

  let renderedAny = false;
  const renderedGrantNames = new Set();
  const _normKey = s => normalizeName(s || "");

  if (effectiveOutcome === "passed") {
   renderedAny = true;
   const msg = flowState.autoSucceedApplied
    ? (flowState.isConcentration ? "Save overridden to Succeeded \u2014 Concentration maintained." : "Save overridden to Succeeded.")
    : (flowState.isConcentration ? "Concentration maintained \u2014 no recovery triggers needed." : "Saving throw succeeded \u2014 no recovery triggers needed.");
   mk(postWrap, "p", "muted weaponResultHint", msg);
  } else {
   // Atomic Concentration drop status or 1-click Drop Concentration when recovery triggers exist
   const liveConcsNow = readActiveConcentrations(sNow);
   if (flowState.isConcentration && flowState.droppedConcentrationNames.length > 0) {
    renderedAny = true;
    const concNotice = mk(postWrap, "p", "muted weaponResultHint", "Concentration ended: " + flowState.droppedConcentrationNames.join(", ") + ".");
    concNotice.dataset.saveConcEnded = "true";
   } else if (flowState.isConcentration && liveConcsNow.length > 0 && !flowState.autoSucceedApplied && allowMutation) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "concentration";
    mk(grp, "div", "weaponRiderSubhead", "Concentration");
    const listEl = mk(grp, "div", "weaponRiderList");
    const row = mk(listEl, "div", "weaponRiderRow");
    const main = mk(row, "div", "weaponRiderMain");
    const head = mk(main, "div", "weaponRiderHead");
    mk(head, "span", "weaponRiderTitle", "Concentrating on " + liveConcsNow.join(", "));
    mk(main, "div", "weaponRiderSummary", "Drop concentration now, or use a recovery trigger below to keep concentrating.");
    const actWrap = mk(row, "div", "weaponRiderActions");
    const dropBtn = mk(actWrap, "button", "weaponRiderActionBtn", "Drop Concentration");
    dropBtn.type = "button";
    dropBtn.dataset.saveDropConcentration = "true";
    dropBtn.setAttribute("aria-label", "Drop concentration on " + liveConcsNow.join(", "));
    dropBtn.addEventListener("click", () => {
     const liveActor = getLiveActor();
     const curConcs = readActiveConcentrations(liveActor?.session);
     if (curConcs.length > 0) {
      dropConcentrationAtomic(liveActor.profile, liveActor.session, curConcs);
      renderStep();
     }
    });
   }

   const autoList = ctx?.autoSucceedTriggers || [];
   const autoIds = new Set(autoList.map(t => t.id));
   if (autoList.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "autoSucceed";
    mk(grp, "div", "weaponRiderSubhead", "Auto-Succeed & Save Overrides");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of autoList) {
     renderedGrantNames.add(_normKey(trig?.name));
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "autoSucceed",
      phaseLabel: "Auto-succeed save override",
      actionLabel: "Succeed",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: t => executePostTrigger(t, "autoSucceed")
     });
    }
   }

   const postList = ctx?.postRollTriggers || [];
   const renderedTrigNames = new Set([...autoList, ...postList].map(t => _normKey(t?.name)).filter(Boolean));
   const rerolls = (ctx?.rerollRules || []).filter(rr => !renderedTrigNames.has(_normKey(rr?.featureName)));
   if (postList.length > 0 || rerolls.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "postRoll";
    mk(grp, "div", "weaponRiderSubhead", "Rerolls & Failed-Save Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of postList) {
     renderedGrantNames.add(_normKey(trig?.name));
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "postRoll",
      phaseLabel: "Failed-save trigger",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: t => executePostTrigger(t, "postRoll")
     });
    }
    for (const rr of rerolls) {
     renderedGrantNames.add(_normKey(rr?.featureName || rr?.title));
     renderPassiveCueRow(listEl, rr, pNow, sNow, "Save reroll rule");
    }
   }

   const rxList = (ctx?.reactionTriggers || []).filter(t => {
    if (autoIds.has(t.id)) return false;
    const isPreOnly = Boolean(t.isPreRoll && !(Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onFailedSave")));
    return !isPreOnly;
   });
   if (rxList.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "reaction";
    mk(grp, "div", "weaponRiderSubhead", "Save Reactions");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of rxList) {
     renderedGrantNames.add(_normKey(trig?.name));
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "reaction",
      phaseLabel: "Save reaction",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id) || flowState.committedPreTriggerIds.has(trig.id),
      onExecute: t => executePostTrigger(t, "reaction")
     });
    }
   }
  }

  // Applicable grants from buildSaveResolutionResultModel() not already rendered above
  const extraGrants = (model.grants?.all || []).filter(g => {
   const k = _normKey(g?.name || g?.featureName || g?.title);
   return k && !renderedGrantNames.has(k);
  });
  if (extraGrants.length > 0) {
   renderedAny = true;
   const grp = mk(postWrap, "div", "weaponRiderGroup");
   grp.dataset.riderGroup = "applicableGrants";
   mk(grp, "div", "weaponRiderSubhead", "Applicable Grants");
   const listEl = mk(grp, "div", "weaponRiderList");
   for (const g of extraGrants) {
    renderPassiveCueRow(listEl, {
     featureName: g.name || g.featureName || g.title || "Grant",
     summary: g.summary || "",
     text: g.summary || "",
     source: g.source || { kind: "feature", name: g.name || "" }
    }, pNow, sNow, "Save outcome grant");
   }
  }

  // Matched riders, conditions, speed penalties, secondary targets from buildSaveResolutionResultModel()
  const riderLines = [
   ...model.riders.conditions.map(c => "Condition: " + c),
   ...model.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
   ...model.riders.secondaryTargets.map(st => "Secondary target: " + (typeof st === "string" ? st : (st.label || st.summary || String(st)))),
   ...model.riders.notes
  ];
  if (riderLines.length > 0) {
   renderedAny = true;
   const remWrap = mk(postWrap, "div", "weaponResultReminders");
   mk(remWrap, "div", "weaponRiderSubhead", "Save Effects");
   for (const line of riderLines) mk(remWrap, "p", "weaponRiderSummary", line);
  }

  if (!renderedAny) {
   mk(postWrap, "p", "muted weaponResultHint", "No failed-save triggers, rerolls, or reactions available for this saving throw.");
  }

  if (model.stateChanges.length > 0) {
   const chSec = mk(pane, "section", "weaponRiderSection");
   chSec.id = "saveRollStateChanges";
   chSec.setAttribute("aria-label", "Itemized state changes");
   const chWrap = mk(chSec, "div", "weaponResultReminders");
   mk(chWrap, "div", "weaponRiderSubhead", "State Changes");
   for (const sc of model.stateChanges) {
    const txt = sc.detail ? (sc.label + ": " + sc.detail) : sc.label;
    mk(chWrap, "p", "weaponRiderSummary", txt);
   }
  }

  if (canUndoSurface && flowState.undoCount > 0) {
   const undoBtn = mk(actions, "button", "", "Undo");
   undoBtn.type = "button";
   undoBtn.id = "saveRollUndoBtn";
   undoBtn.addEventListener("click", () => {
    undoSurface();
    flowState.undoCount = Math.max(0, flowState.undoCount - 1);
    const popped = flowState.undoStack.pop();
    revertPoppedUndo(popped);
    if (popped?.kind === "commit") {
     flowState.outcome = "";
     flowState.step = "prepare";
    }
    renderStep();
   });
  }

  const againBtn = mk(actions, "button", "", "Roll again");
  againBtn.type = "button";
  againBtn.id = "saveRollAgainBtn";
  againBtn.addEventListener("click", () => {
   flowState.step = "prepare";
   flowState.outcome = "";
   flowState.spendInspiration = false;
   flowState.includedSaveModIds.clear();
   flowState.includedConcModIds.clear();
   flowState.stagedPreTriggerIds.clear();
   flowState.committedPreTriggerIds.clear();
   flowState.committedPreTriggerNames = [];
   flowState.stagedConsumableBonusIds.clear();
   flowState.committedConsumableBonuses = [];
   flowState.committedInspiration = false;
   flowState.appliedPostTriggerIds.clear();
   flowState.appliedPostTriggerLabels = [];
   flowState.triggerChoiceSelections.clear();
   flowState.autoSucceedApplied = false;
   flowState.droppedConcentrationNames = [];
   flowState.showAdjustDetails = false;
   flowState.closingConfirmed = false;
   flowState.undoCount = 0;
   flowState.undoStack = [];
   renderStep();
  });

  const doneBtn = mk(actions, "button", "restPrimary", "Done");
  doneBtn.type = "button";
  doneBtn.id = "saveRollDoneBtn";
  doneBtn.addEventListener("click", () => {
   flowState.closingConfirmed = true;
   dialog.close();
  });
 };

 dialog.addEventListener("close", () => {
  if (!flowState.closingConfirmed && flowState.step !== "result" && flowState.undoStack.length > 0 && canUndoSurface) {
   rollbackToStep("prepare");
  }
 });

 form.addEventListener("submit", event => {
  event.preventDefault();
  if (flowState.step === "outcome") return;
  if (flowState.step === "result") {
   flowState.closingConfirmed = true;
   dialog.close();
   return;
  }
  const actor = getLiveActor();
  if (!actor) return;
  const proj = computeProjection(actor.profile, actor.session);
  commitPreRoll(actor.profile, actor.session, proj?.context || null, proj);
  flowState.step = "outcome";
  flowState.outcome = "";
  renderStep();
 });

 renderStep();
 dialog.showModal();
 if (typeof projectSaveRollMath !== "function") {
  ensureTurnEconomyLoaded().then(() => {
   if (dialog.open) renderStep();
  }).catch(() => {});
 }
}

function openCheckRollModalImpl(target, opts = {}) {
 const _cc0 = opts?.contestedGrant?.contestedCheck || null;
 const _ccSk0 = String(_cc0?.actorSkill || _cc0?.actorSkillChoices?.[0] || "").trim();
 const rawTarget = (target && typeof target === "object")
  ? target
  : (target ? { kind: "ability", ability: String(target) } : (_ccSk0 ? { kind: "skill", skill: _ccSk0 } : { kind: "ability", ability: String(_cc0?.actorAbility || "Strength") }));
 const kind = rawTarget.kind === "skill" ? "skill" : "ability";
 const canonSkill = kind === "skill" ? String(rawTarget.skill || "").trim() : "";
 const defaultAbility = kind === "skill"
  ? String((typeof skills === "object" && skills && skills[canonSkill]) || rawTarget.ability || "Strength")
  : String(rawTarget.ability || "Strength");
 const normTarget = kind === "skill" ? { kind: "skill", skill: canonSkill } : { kind: "ability", ability: defaultAbility };

 const activeSurf = opts.surfaceCtx || (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null);
 const getLiveActor = () => {
  if (typeof activeSurf?.hostAdapter?.getActor === "function") {
   const liveAdapt = activeSurf.hostAdapter.getActor();
   if (liveAdapt && liveAdapt.profile && liveAdapt.session) {
    return { profile: liveAdapt.profile, session: liveAdapt.session, surface: activeSurf };
   }
  }
  if (activeSurf && activeSurf.profile && activeSurf.session) {
   return { profile: activeSurf.profile, session: activeSurf.session, surface: activeSurf };
  }
  const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(opts.profile, opts.session) : null;
  if (live && live.profile && live.session) return live;
  if (opts.profile && opts.session) return { profile: opts.profile, session: opts.session, surface: activeSurf };
  return null;
 };
 const initialActor = getLiveActor();
 if (!initialActor) return;

 const allowOverride = !activeSurf || Boolean(activeSurf.hostAdapter?.allowStatOverride);
 const allowMutation = !activeSurf || activeSurf.hostAdapter?.allowMutation !== false;
 const mutateSurface = (label, fn, meta = null) => {
  if (activeSurf && typeof activeSurf.mutate === "function") return activeSurf.mutate(label, fn, meta);
  if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") return activeSurf.hostAdapter.mutate(label, fn, meta);
  return update(label, fn, meta);
 };
 const canUndoSurface = !activeSurf ? typeof undo === "function" : typeof activeSurf.hostAdapter?.undo === "function";
 const undoSurface = () => {
  if (activeSurf) return typeof activeSurf.hostAdapter?.undo === "function" ? activeSurf.hostAdapter.undo() : null;
  return undo();
 };

 const _rawCg = (opts.contestedGrant && typeof opts.contestedGrant === "object" && opts.contestedGrant.contestedCheck) ? opts.contestedGrant : null;
 const contestedGrant = _rawCg ? (() => {
  const g = { ..._rawCg };
  if (opts.name) g.name = opts.name;
  if (opts.source && !g.source) g.source = opts.source;
  if (opts.linkedRes) { g.linkedRes = opts.linkedRes; if (opts.linkedRes.id && !g.resourceId) g.resourceId = opts.linkedRes.id; }
  if (opts.cost && !g.cost) g.cost = opts.cost;
  if (opts.rule?.durationSpec && !g.durationSpec) g.durationSpec = opts.rule.durationSpec;
  if (Array.isArray(opts.rule?.turnTriggers) && opts.rule.turnTriggers.length && !g.turnTriggers) g.turnTriggers = opts.rule.turnTriggers;
  if (opts.freeD4Fallback) {
   const cId = opts.freeD4Source === "superiorityMastery" ? "superiority_mastery_d4" : (opts.freeD4Source === "splashFighter" ? "splash_fighter_superiority" : "");
   g.cost = cId ? { pool: "resource", resourceId: cId, amount: 1 } : null;
   g.bonusDie = "1d4";
  } else if (opts.source?.kind === "maneuver") {
   if (!g.cost) g.cost = { pool: "superiority", amount: 1 };
   if (!g.bonusDie) g.bonusDie = "{supDie}";
  }
  return g;
 })() : null;
 const isContested = Boolean(contestedGrant);
 const contestedZone = String(opts.zone || contestedGrant?.zone || "").trim().toLowerCase();
 const _derivedResMax = opts.freeD4Fallback
  ? (opts.freeD4Source === "superiorityMastery" ? opts.sup?.freeD4Max : (opts.freeD4Source === "splashFighter" ? opts.sup?.splashFighterD4Max : null))
  : (opts.sup?.qty ?? opts.linkedRes?.max ?? null);
 const _rawResMax = (opts.resourceMax !== null && opts.resourceMax !== undefined) ? opts.resourceMax : _derivedResMax;
 const contestedResourceMax = (_rawResMax !== null && _rawResMax !== undefined && Number.isFinite(Number(_rawResMax))) ? Number(_rawResMax) : null;
 const initContestedPlan = (isContested && typeof resolveStandaloneContestedCheckPlan === "function")
  ? resolveStandaloneContestedCheckPlan(initialActor.profile, initialActor.session, contestedGrant, { requireOutcome: false, ...(contestedResourceMax !== null ? { resourceMax: contestedResourceMax } : {}) })
  : null;
 const statKey = opts.statKey || (kind === "skill" ? ("skill:" + canonSkill) : ("ability:" + defaultAbility));
 const rawSkillChoices = Array.isArray(opts.skillChoices)
  ? opts.skillChoices.map(s => String(s || "").trim()).filter(Boolean)
  : [];
 const customSkillChoices = [...new Set(rawSkillChoices)];
 const hasCustomSkillChoices = customSkillChoices.length > 1;
 const requestedZone = String(opts.zone || "").trim().toLowerCase();
 const commitZone = (requestedZone === "action" || requestedZone === "bonus" || requestedZone === "reaction") ? requestedZone : "";
 const modalTitle = opts.title
  ? String(opts.title).trim()
  : (isContested
    ? String(contestedGrant.name || contestedGrant.title || contestedGrant.source?.name || (kind === "skill" ? canonSkill : (defaultAbility + " check"))).trim()
    : (kind === "skill" ? canonSkill : (defaultAbility + " check")));
 const adjustTitle = opts.adjustTitle || (kind === "skill" ? canonSkill : (defaultAbility + " score"));

 const prevDlg = document.getElementById("checkRollDialog");
 if (prevDlg) {
  if (prevDlg.open) prevDlg.close();
  prevDlg.remove();
 }
 const { dialog, form, body, actions } = createModalFrame(modalTitle, opts.trigger || null, { size: "reading" });
 dialog.id = "checkRollDialog";
 dialog.dataset.modalKind = "checkRoll";
 dialog.dataset.checkKind = kind;
 if (kind === "skill") dialog.dataset.checkSkill = canonSkill;
 dialog.dataset.checkAbility = defaultAbility;
 if (isContested) {
  dialog.dataset.checkContested = "true";
  dialog.dataset.checkContestedName = modalTitle;
 }
 if (activeSurf && typeof bindDialogPlaySurfaceContext === "function") {
  bindDialogPlaySurfaceContext(dialog, activeSurf);
 }

 const flowState = {
  step: "prepare",
  selectedActorSkill: isContested
   ? String(initContestedPlan?.selectedActorSkill || canonSkill || "").trim()
   : (hasCustomSkillChoices ? (customSkillChoices.includes(canonSkill) ? canonSkill : customSkillChoices[0]) : canonSkill),
  abilityOverride: opts.abilityOverride ? String(opts.abilityOverride) : "",
  spendInspiration: false,
  useHelpAdvantage: false,
  committedHelpAdvantage: false,
  committedTurnSlot: false,
  includedCheckModIds: new Set(),
  stagedPreTriggerIds: new Set(),
  committedPreTriggerIds: new Set(),
  committedPreTriggerNames: [],
  stagedCastablePowerIds: new Set(),
  castablePowerChoices: new Map(),
  committedCastablePowerNames: [],
  stagedCheckGrantIds: new Set(),
  committedCheckGrantNames: [],
  stagedConsumableBonusIds: new Set(),
  committedConsumableBonuses: [],
  committedInspiration: false,
  appliedPostTriggerIds: new Set(),
  appliedPostTriggerLabels: [],
  triggerChoiceSelections: new Map(),
  dc: (opts.dc !== null && opts.dc !== undefined && opts.dc !== "") ? String(opts.dc) : "",
  showAdjustDetails: Boolean(opts.openDetails),
  outcome: "",
  contestedOutcome: "",
  contestedCommitted: false,
  contestedResult: null,
  undoCount: 0,
  undoStack: []
 };

 const getActiveCheckTarget = () => {
  if ((isContested || hasCustomSkillChoices) && flowState.selectedActorSkill) {
   const sk = flowState.selectedActorSkill;
   const ab = String((typeof skills === "object" && skills && skills[sk]) || defaultAbility);
   return { kind: "skill", skill: sk, ability: ab, normTarget: { kind: "skill", skill: sk } };
  }
  return { kind, skill: canonSkill, ability: defaultAbility, normTarget };
 };

 const resolveContestedBonusDie = (pNow, sNow) => {
  if (!isContested) return "";
  const raw = opts.freeD4Fallback ? "1d4" : String(contestedGrant.bonusDie ?? contestedGrant.contestedCheck?.bonusDie ?? "").trim();
  if (!raw) return "";
  const interpVal = raw.includes("{") ? String(interpolateRuleTokens(raw, pNow, sNow) || "").trim() : raw;
  if (!interpVal || interpVal.includes("{")) return "";
  return /^d\d+$/i.test(interpVal) ? ("1" + interpVal) : interpVal;
 };

 const resolveContestedRangeFeet = () => {
  if (!isContested) return null;
  const rf = Number(contestedGrant.rangeFeet ?? contestedGrant.contestedCheck?.rangeFeet);
  return (Number.isFinite(rf) && rf > 0) ? rf : null;
 };

 const computeContestedPlan = (pNow, sNow, extraOpts = {}) => {
  if (!isContested || typeof resolveStandaloneContestedCheckPlan !== "function") return null;
  return resolveStandaloneContestedCheckPlan(pNow, sNow, contestedGrant, {
   requireOutcome: false,
   ...(flowState.selectedActorSkill ? { actorSkill: flowState.selectedActorSkill } : {}),
   ...(contestedResourceMax !== null ? { resourceMax: contestedResourceMax } : {}),
   ...extraOpts
  });
 };

 const mk = (parent, tag, cls, txt = "") => {
  const n = appendText(parent, tag, txt);
  if (cls) n.className = cls;
  return n;
 };

 const buildProjOpts = () => {
  const dcNum = flowState.dc !== "" ? Number(flowState.dc) : NaN;
  return {
   selectedCheckModIds: [...flowState.includedCheckModIds],
   selectedPreRollTriggerIds: [...flowState.stagedPreTriggerIds, ...flowState.committedPreTriggerIds, ...flowState.appliedPostTriggerIds],
   selectedConsumableBonusIds: [...flowState.stagedConsumableBonusIds],
   committedConsumableBonuses: flowState.committedConsumableBonuses,
   selectedCastablePowers: [...flowState.stagedCastablePowerIds].map(id => ({
    id,
    choice: flowState.castablePowerChoices.get(id) || "",
    castLevel: null
   })),
   selectedCheckGrantIds: [...flowState.stagedCheckGrantIds],
   turnEconomy: (typeof activeSurf?.hostAdapter?.getTurnEconomy === "function" ? activeSurf.hostAdapter.getTurnEconomy() : null),
   abilityOverride: flowState.abilityOverride || null,
   useInspiration: Boolean(flowState.spendInspiration || flowState.committedInspiration),
   dc: (Number.isFinite(dcNum) && dcNum > 0) ? dcNum : null
  };
 };

 const computeProjection = (pNow, sNow) => {
  const activeTarget = getActiveCheckTarget();
  const pOpts = buildProjOpts();
  const applyContestedBonusDie = projObj => {
   if (!projObj || !isContested) return projObj;
   projObj.autoSkipPrepare = false;
   const bDie = resolveContestedBonusDie(pNow, sNow);
   if (bDie) {
    const dice = Array.isArray(projObj.bonusDice) ? [...projObj.bonusDice] : [];
    if (!dice.includes(bDie)) {
     dice.push(bDie);
     projObj.bonusDice = dice;
     projObj.totalDisplay = formatToHitDisplay(projObj.projectedFlatTotal, dice);
     if (projObj.formulaSpec) {
      const baseTerms = Array.isArray(projObj.formulaSpec.terms) ? [...projObj.formulaSpec.terms] : [];
      baseTerms.push({ label: "Bonus die", value: bDie });
      projObj.formulaSpec = { ...projObj.formulaSpec, terms: baseTerms, total: projObj.totalDisplay };
     }
    }
   }
   return projObj;
  };
  if (typeof projectCheckRollMath === "function") {
   const proj = projectCheckRollMath(pNow, sNow, activeTarget.normTarget, pOpts);
   if (proj) {
    if (flowState.committedInspiration && !(proj.advSources || []).includes("Inspiration")) {
     proj.advSources = [...(proj.advSources || []), "Inspiration"];
     proj.useInspiration = true;
     if ((proj.disSources || []).length > 0) {
      proj.cancelledByBoth = true;
      proj.rollMode = "normal";
     } else {
      proj.cancelledByBoth = false;
      proj.rollMode = "advantage";
     }
    }
    const helpAdvNow = typeof resolveSessionHelpAdvantage === "function" ? resolveSessionHelpAdvantage(sNow) : null;
    const canUseHelpAdv = Boolean(allowMutation && helpAdvNow && !helpAdvNow.consumed && (!helpAdvNow.kind || helpAdvNow.kind === "abilityCheck" || helpAdvNow.kind === "any"));
    proj.canUseHelpAdvantage = canUseHelpAdv;
    proj.helpAdvantage = helpAdvNow;
    if (canUseHelpAdv) proj.autoSkipPrepare = false;
    if ((flowState.useHelpAdvantage && canUseHelpAdv) || flowState.committedHelpAdvantage) {
     const helpLabel = helpAdvNow?.targetName ? ("Help (" + helpAdvNow.targetName + ")") : "Help";
     if (!(proj.advSources || []).includes(helpLabel)) {
      proj.advSources = [...(proj.advSources || []), helpLabel];
     }
     if ((proj.disSources || []).length > 0) {
      proj.cancelledByBoth = true;
      proj.rollMode = "normal";
     } else {
      proj.cancelledByBoth = false;
      proj.rollMode = "advantage";
     }
    }
    return applyContestedBonusDie(proj);
   }
  }
  const ctx = typeof resolveCheckModalContext === "function" ? resolveCheckModalContext(pNow, sNow, activeTarget.normTarget, pOpts) : null;
  const baseTotal = Number(ctx?.baseTotal) || 0;
  const baseDice = Array.isArray(ctx?.baseBonusDice) ? ctx.baseBonusDice : [];
  const totalDisplay = formatToHitDisplay(baseTotal, baseDice);
  const fallbackTerms = typeof opts.getFormula === "function"
   ? (opts.getFormula()?.terms || [])
   : [{ label: defaultAbility, value: baseTotal, signed: true }];
  const effDc = (Number.isFinite(pOpts.dc) && pOpts.dc > 0) ? Math.trunc(pOpts.dc) : null;
  const needLabel = (() => {
   if (effDc === null) return "";
   const need = effDc - baseTotal;
   if (need <= 1) return "Auto-succeeds (DC met)";
   if (need > 20) return "Impossible (needs " + need + "+)";
   return "Needs " + need + "+ on d20";
  })();
  return {
   kind,
   skill: canonSkill,
   ability: ctx?.ability || defaultAbility,
   baseTotal,
   projectedFlatTotal: baseTotal,
   bonusDice: baseDice,
   totalDisplay,
   rollMode: pOpts.useInspiration ? "advantage" : "normal",
   advSources: pOpts.useInspiration ? ["Inspiration"] : [],
   disSources: [],
   cancelledByBoth: false,
   effectiveDc: effDc,
   needLabel,
   inspirationAvailable: Boolean(ctx?.inspiration?.canSpend),
   useInspiration: pOpts.useInspiration,
   rollFloors: ctx?.rollFloors || [],
   activeRollFloor: null,
   rerollRules: ctx?.rerollRules || [],
   formulaSpec: {
    rule: ctx?.label || modalTitle,
    terms: fallbackTerms,
    total: totalDisplay
   },
   autoSkipPrepare: !isContested && !(Boolean(ctx?.inspiration?.canSpend) || (ctx?.checkMods || []).some(m => !m.isUnconditional || m.mode === "expertise") || (ctx?.preRollTriggers || []).some(t => t.canAfford) || (ctx?.castablePowers && ctx.castablePowers.length > 0) || (ctx?.checkActionGrants && ctx.checkActionGrants.length > 0) || (ctx?.abilityOverrides?.length || 0) > 1),
   context: ctx
  };
 };

 const resolveRollModeView = proj => {
  if (!proj) return { label: "Normal roll", tone: "straight" };
  if (proj.cancelledByBoth) return { label: "Straight roll (Advantage & Disadvantage cancel)", tone: "straight" };
  if (proj.rollMode === "advantage") {
   return { label: "Advantage" + (proj.advSources?.length ? (" (" + proj.advSources.join(", ") + ")") : ""), tone: "advantage" };
  }
  if (proj.rollMode === "disadvantage") {
   return { label: "Disadvantage" + (proj.disSources?.length ? (" (" + proj.disSources.join(", ") + ")") : ""), tone: "disadvantage" };
  }
  return { label: "Normal roll", tone: "straight" };
 };

 const renderCheckFormulaInto = (hostEl, proj) => {
  if (!hostEl || !proj?.formulaSpec) return;
  hostEl.replaceChildren();
  const fs = proj.formulaSpec;
  renderFormulaBanner(hostEl, {
   rule: fs.rule,
   terms: Array.isArray(fs.terms) && fs.terms.length ? fs.terms : [{ label: proj.ability || defaultAbility, value: proj.projectedFlatTotal || 0, signed: true }],
   total: fs.total || proj.totalDisplay
  });
 };

 const renderTriggerRow = (listEl, trig, pNow, sNow, rowOpts = {}) => {
  const mode = rowOpts.mode || "execute";
  const isStaged = Boolean(rowOpts.isStaged);
  const isApplied = Boolean(rowOpts.isApplied);
  const reactionBlocked = Boolean((trig.requiresReaction || trig.zone === "reaction") && !trig.canReact);
  const resourceBlocked = !trig.canAfford;
  const isBlocked = !isApplied && (!allowMutation || reactionBlocked || resourceBlocked);
  const blockReason = !allowMutation ? "Read-only surface" : (reactionBlocked ? "Reaction already used" : (resourceBlocked ? "No uses or points remaining" : ""));
  const costLabel = _formatSaveTriggerCostLabel(trig);

  const row = mk(listEl, "div", "weaponRiderRow" + (isStaged || isApplied ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
  row.dataset.checkTriggerId = trig.id || "";
  row.dataset.checkTriggerKind = rowOpts.kind || "trigger";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", trig.name || "Check Trigger");
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = trig.source || { kind: "feature", name: trig.name };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(trig.name || "Check Trigger", [["Timing", rowOpts.phaseLabel || "Ability check"]], trig.summary || "");
  });
  if (isApplied) mk(head, "span", "weaponRiderStatePill is-included", "Applied");
  else if (isStaged) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  if (costLabel) mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), costLabel);
  if (trig.summary) mk(main, "div", "weaponRiderSummary", trig.summary);

  const tcOpts = Array.isArray(trig.triggerChoices?.options) ? trig.triggerChoices.options.filter(o => o && o.id) : [];
  if (tcOpts.length > 0) {
   const tcMode = String(trig.triggerChoices.mode || "single").trim().toLowerCase() === "multi" ? "multi" : "single";
   const curSel = flowState.triggerChoiceSelections.get(trig.id) || (tcMode === "single" ? [String(tcOpts[0].id)] : []);
   if (!flowState.triggerChoiceSelections.has(trig.id) && curSel.length) flowState.triggerChoiceSelections.set(trig.id, curSel);
   const chipBar = mk(main, "div", "weaponQuickToggles row wrap");
   chipBar.dataset.checkTriggerChoices = trig.id || "";
   for (const ch of tcOpts) {
    const chId = String(ch.id);
    const chLabel = typeof resolveTriggerChoiceDisplayText === "function" ? resolveTriggerChoiceDisplayText(ch.label || chId, pNow, sNow) : String(ch.label || chId);
    const selected = curSel.includes(chId);
    const chip = mk(chipBar, "button", "swPropChip", chLabel);
    chip.type = "button";
    chip.disabled = isBlocked || isApplied;
    chip.dataset.checkTriggerChoiceId = chId;
    chip.setAttribute("aria-pressed", String(selected));
    chip.addEventListener("click", () => {
     const prev = flowState.triggerChoiceSelections.get(trig.id) || [];
     let nextSel;
     if (tcMode === "multi") {
      nextSel = prev.includes(chId) ? prev.filter(x => x !== chId) : [...prev, chId];
     } else {
      nextSel = [chId];
     }
     flowState.triggerChoiceSelections.set(trig.id, nextSel);
     renderStep();
    });
   }
  }

  if (isBlocked && blockReason) mk(main, "div", "weaponRiderReason", blockReason);

  const actWrap = mk(row, "div", "weaponRiderActions");
  if (mode === "include") {
   const lbl = isStaged ? "Included" : "Include";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isStaged ? " is-included" : ""), lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-pressed", String(isStaged));
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onToggle === "function") rowOpts.onToggle(trig);
   });
  } else if (isApplied) {
   const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle is-included", "Applied");
   btn.type = "button";
   btn.disabled = true;
   btn.setAttribute("aria-pressed", "true");
   btn.setAttribute("aria-label", trig.name + " already applied");
  } else {
   const lbl = rowOpts.actionLabel || "Use";
   const btn = mk(actWrap, "button", "weaponRiderActionBtn", lbl);
   btn.type = "button";
   btn.disabled = isBlocked;
   btn.setAttribute("aria-label", isBlocked ? (lbl + " " + trig.name + " (" + blockReason + ")") : (lbl + " " + trig.name));
   btn.addEventListener("click", () => {
    if (typeof rowOpts.onExecute === "function") rowOpts.onExecute(trig);
   });
  }
  return row;
 };

 const _formatCastablePowerCostLabel = cp => {
  const parts = [];
  const cpText = String(cp?.castingPeriodText || cp?.castingPeriod || "").trim();
  if (cpText) parts.push(cpText);
  if (cp?.freeCastId) parts.push("Free cast");
  else if (cp?.isInnateAtWill || ((Number(cp?.level) || 0) === 0 && !(Number(cp?.pointCost) > 0))) parts.push("At-Will");
  else if ((Number(cp?.pointCost) || 0) > 0) {
   const pts = Number(cp.pointCost);
   parts.push(pts + " " + (cp.powerType || "Force") + " " + (pts === 1 ? "pt" : "pts"));
  }
  if (cp?.requiresConcentration) parts.push("Concentration");
  return parts.join(" \u00b7 ");
 };

 const _formatCheckGrantCostLabel = cg => {
  const parts = [];
  const zone = String(cg?.zone || "").trim().toLowerCase();
  const baseCost = _formatSaveTriggerCostLabel(cg);
  if (zone === "action") parts.push("1 action");
  else if (zone === "bonus" || zone === "bonusaction") parts.push("1 bonus action");
  else if (zone === "reaction" && !/^Reaction/i.test(baseCost)) parts.push("Reaction");
  if (baseCost) parts.push(baseCost);
  if (cg?.requiresConcentration) parts.push("Concentration");
  return parts.join(" \u00b7 ");
 };

 const renderCastablePowerRow = (listEl, cp, pNow, sNow) => {
  const isStaged = flowState.stagedCastablePowerIds.has(cp.id);
  const isBlocked = !allowMutation;
  const blockReason = isBlocked ? "Read-only surface" : "";
  const costLabel = _formatCastablePowerCostLabel(cp);

  const row = mk(listEl, "div", "weaponRiderRow" + (isStaged ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
  row.dataset.checkCastablePowerId = cp.id || "";
  row.dataset.checkPowerName = cp.name || "";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", cp.name || "Power");
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = cp.source || { kind: "power", name: cp.name };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(cp.name || "Power", [["Casting Time", cp.castingPeriodText || cp.castingPeriod || "1 action"]], cp.effectSummary || "");
  });
  if (isStaged) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  if (costLabel) mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), costLabel);
  if (cp.willReplaceConcentration) {
   const warn = mk(head, "span", "actionReqPill is-weapon-unusable", "Replaces Concentration: " + (cp.replacedConcentration || "active power"));
   warn.dataset.checkConcReplace = "true";
  }
  if (cp.effectSummary) mk(main, "div", "weaponRiderSummary", cp.effectSummary);

  const cOpts = Array.isArray(cp.choiceOptions) ? cp.choiceOptions.filter(Boolean) : [];
  if (cOpts.length > 0) {
   const curChoice = flowState.castablePowerChoices.get(cp.id) || cp.defaultChoice || String(cOpts[0]);
   if (!flowState.castablePowerChoices.has(cp.id) && curChoice) flowState.castablePowerChoices.set(cp.id, curChoice);
   const chipBar = mk(main, "div", "weaponQuickToggles row wrap");
   chipBar.dataset.checkPowerChoices = cp.id || "";
   if (cp.choiceLabel) mk(chipBar, "span", "weaponModeLabel", cp.choiceLabel);
   for (const opt of cOpts) {
    const optStr = String(opt);
    const chip = mk(chipBar, "button", "swPropChip", optStr);
    chip.type = "button";
    chip.disabled = isBlocked;
    chip.dataset.checkPowerChoice = optStr;
    chip.setAttribute("aria-pressed", String(curChoice === optStr));
    chip.addEventListener("click", () => {
     flowState.castablePowerChoices.set(cp.id, optStr);
     renderStep();
    });
   }
  }

  if (isBlocked && blockReason) mk(main, "div", "weaponRiderReason", blockReason);

  const actWrap = mk(row, "div", "weaponRiderActions");
  const lbl = isStaged ? "Included" : "Include";
  const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isStaged ? " is-included" : ""), lbl);
  btn.type = "button";
  btn.disabled = isBlocked;
  btn.dataset.checkCastablePowerToggle = cp.id || "";
  btn.setAttribute("aria-pressed", String(isStaged));
  btn.setAttribute("aria-label", isBlocked ? (lbl + " " + cp.name + " (" + blockReason + ")") : (lbl + " " + cp.name));
  btn.addEventListener("click", () => {
   if (flowState.stagedCastablePowerIds.has(cp.id)) flowState.stagedCastablePowerIds.delete(cp.id);
   else flowState.stagedCastablePowerIds.add(cp.id);
   renderStep();
  });
  return row;
 };

 const renderCheckActionGrantRow = (listEl, cg, pNow, sNow) => {
  const isStaged = flowState.stagedCheckGrantIds.has(cg.id);
  const isBlocked = !allowMutation;
  const blockReason = isBlocked ? "Read-only surface" : "";
  const costLabel = _formatCheckGrantCostLabel(cg);

  const row = mk(listEl, "div", "weaponRiderRow" + (isStaged ? " is-included" : "") + (isBlocked ? " is-unavailable" : ""));
  row.dataset.checkActionGrantId = cg.id || "";
  row.dataset.checkGrantId = cg.grantId || "";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", cg.name || "Check Feature");
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = cg.source || { kind: "feature", name: cg.name };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(cg.name || "Check Feature", [["Timing", cg.zone || "Free"]], cg.effectSummary || cg.summary || "");
  });
  if (isStaged) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  if (costLabel) mk(head, "span", "weaponRiderCost" + (isBlocked ? " is-empty" : ""), costLabel);
  if (cg.willReplaceConcentration) {
   const warn = mk(head, "span", "actionReqPill is-weapon-unusable", "Replaces Concentration: " + (cg.replacedConcentration || "active power"));
   warn.dataset.checkConcReplace = "true";
  }
  const detail = cg.effectSummary || cg.summary || "";
  if (detail) mk(main, "div", "weaponRiderSummary", detail);
  if (isBlocked && blockReason) mk(main, "div", "weaponRiderReason", blockReason);

  const actWrap = mk(row, "div", "weaponRiderActions");
  const lbl = isStaged ? "Included" : "Include";
  const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isStaged ? " is-included" : ""), lbl);
  btn.type = "button";
  btn.disabled = isBlocked;
  btn.dataset.checkActionGrantToggle = cg.id || "";
  btn.setAttribute("aria-pressed", String(isStaged));
  btn.setAttribute("aria-label", isBlocked ? (lbl + " " + cg.name + " (" + blockReason + ")") : (lbl + " " + cg.name));
  btn.addEventListener("click", () => {
   if (flowState.stagedCheckGrantIds.has(cg.id)) flowState.stagedCheckGrantIds.delete(cg.id);
   else flowState.stagedCheckGrantIds.add(cg.id);
   renderStep();
  });
  return row;
 };

 const renderCheckModToggleRow = (listEl, item, pNow, sNow, isIncluded, onToggle) => {
  const titleText = item.source?.name || item.featureName || item.title || "Modifier";
  const row = mk(listEl, "div", "weaponRiderRow" + (isIncluded ? " is-included" : ""));
  row.dataset.checkModId = item.id || "";

  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: "feature", name: titleText };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(titleText, [["Context", "Ability check modifier"]], item.condition || item.pillLabel || "");
  });
  if (isIncluded) mk(head, "span", "weaponRiderStatePill is-included", "Included");
  const pillStr = String(item.pillLabel || "").trim();
  if (pillStr && pillStr.length <= 32) mk(head, "span", "weaponRiderCost", pillStr);
  const detail = item.condition || (pillStr.length > 32 ? pillStr : "");
  if (detail) mk(main, "div", "weaponRiderSummary", detail);

  const actWrap = mk(row, "div", "weaponRiderActions");
  const lbl = isIncluded ? "Included" : "Include";
  const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
  btn.type = "button";
  btn.dataset.checkModToggle = item.id || "";
  btn.setAttribute("aria-pressed", String(isIncluded));
  btn.setAttribute("aria-label", lbl + " " + titleText);
  btn.addEventListener("click", () => onToggle(item));
  return row;
 };

 const renderPassiveCueRow = (listEl, item, pNow, sNow, phaseLabel, isAlwaysActive = false) => {
  const row = mk(listEl, "div", "weaponRiderRow" + (isAlwaysActive ? " is-included" : ""));
  const main = mk(row, "div", "weaponRiderMain");
  const head = mk(main, "div", "weaponRiderHead");
  const titleText = item.featureName || item.title || item.source?.name || "Modifier";
  const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
  titleBtn.type = "button";
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: "feature", name: titleText };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(titleText, [["Context", phaseLabel]], item.condition || item.text || item.pillLabel || "");
  });
  if (isAlwaysActive) mk(head, "span", "weaponRiderStatePill is-included", "Active");
  const pillStr = String(item.pillLabel || "").trim();
  const isShortPill = pillStr && pillStr.length <= 32;
  if (isShortPill) mk(head, "span", "weaponRiderCost", pillStr);
  const detail = item.condition || item.text || (!isShortPill ? pillStr : "");
  if (detail) mk(main, "div", "weaponRiderSummary", detail);
  return row;
 };

 const renderAdjustDisclosure = (pane, pNow, sNow) => {
  const hasFacts = typeof opts.getFacts === "function";
  const skillMeta = kind === "skill"
   ? (opts.skillMeta || (skillRuleEntry(canonSkill)))
   : null;
  if (!allowOverride && !hasFacts && !skillMeta) return;

  const toggleBar = mk(pane, "div", "weaponQuickToggles row wrap");
  const toggleBtn = mk(toggleBar, "button", "swPropChip", flowState.showAdjustDetails ? "Hide Adjust / Details" : "Adjust / Details");
  toggleBtn.type = "button";
  toggleBtn.dataset.checkAdjustToggle = "true";
  toggleBtn.setAttribute("aria-expanded", String(flowState.showAdjustDetails));
  toggleBtn.setAttribute("aria-controls", "checkRollAdjustPanel");
  toggleBtn.addEventListener("click", () => {
   flowState.showAdjustDetails = !flowState.showAdjustDetails;
   renderStep();
  });

  if (!flowState.showAdjustDetails) return;

  const panel = mk(pane, "section", "weaponRiderSection");
  panel.id = "checkRollAdjustPanel";
  panel.setAttribute("aria-label", "Manual adjustments and check details");

  if (allowOverride) {
   const importTweaksWrap = mk(panel, "div", "");
   renderStatImportTweaksSection(importTweaksWrap, statKey, renderStep);
   const modWrap = mk(panel, "section", "skillModSection");
   const modCtrl = renderStatModifierControls(modWrap, {
     title: adjustTitle,
     statKey,
     step: 1,
     getMod: () => {
      const liveNow = getLiveActor();
      return Number(liveNow?.session?.statModifiers?.[statKey]) || 0;
     },
     onAdjust: delta => {
      mutateSurface("Adjusted " + adjustTitle + " (" + signed(delta) + ")", next => {
       next.statModifiers = next.statModifiers || {};
       next.statModifiers[statKey] = (Number(next.statModifiers[statKey]) || 0) + delta;
       if (next.statModifiers[statKey] === 0) delete next.statModifiers[statKey];
      });
     },
     onReset: () => {
      mutateSurface("Reset " + adjustTitle + " modifier", next => {
       if (next.statModifiers) delete next.statModifiers[statKey];
      });
     },
     onAfterChange: renderStep
    });
    if (modCtrl) modCtrl.sync();
   if (kind === "ability") {
    const checkStatKey = "check:" + defaultAbility;
    const checkAdjustTitle = defaultAbility + " check";
    const checkTweaksWrap = mk(panel, "div", "");
    renderStatImportTweaksSection(checkTweaksWrap, checkStatKey, renderStep);
    const checkModWrap = mk(panel, "section", "skillModSection");
    checkModWrap.dataset.checkModStatKey = checkStatKey;
    mk(checkModWrap, "div", "weaponRiderSubhead", checkAdjustTitle + " modifier");
    const checkModCtrl = renderStatModifierControls(checkModWrap, {
      title: checkAdjustTitle,
      statKey: checkStatKey,
      step: 1,
      getMod: () => {
       const liveNow = getLiveActor();
       return Number(liveNow?.session?.statModifiers?.[checkStatKey]) || 0;
      },
      onAdjust: delta => {
       mutateSurface("Adjusted " + checkAdjustTitle + " (" + signed(delta) + ")", next => {
        next.statModifiers = next.statModifiers || {};
        next.statModifiers[checkStatKey] = (Number(next.statModifiers[checkStatKey]) || 0) + delta;
        if (next.statModifiers[checkStatKey] === 0) delete next.statModifiers[checkStatKey];
       });
      },
      onReset: () => {
       mutateSurface("Reset " + checkAdjustTitle + " modifier", next => {
        if (next.statModifiers) delete next.statModifiers[checkStatKey];
       });
      },
      onAfterChange: renderStep
     });
     if (checkModCtrl) checkModCtrl.sync();
   }
  }

  if (hasFacts) {
   const factsWrap = mk(panel, "div", "");
   renderFactGrid(factsWrap, opts.getFacts(), { compact: true });
  }

  if (kind === "skill" && skillMeta) {
   const fullMeta = skillRuleEntry(canonSkill) || skillMeta;
   const rulesWrap = mk(panel, "section", "skillRuleSection");
   const headingText = (fullMeta?.source || "Player's Handbook") + " \u00b7 " + (fullMeta?.chapter || "Chapter 7: Using Ability Scores");
   mk(rulesWrap, "h4", "skillRuleHeading", headingText);
   if (fullMeta?.rules) {
    renderRules(rulesWrap, fullMeta.rules);
   } else if (fullMeta?.summary) {
    mk(rulesWrap, "p", "", fullMeta.summary);
   }
   if (fullMeta?.sourcebookId) {
    const srcAct = mk(rulesWrap, "div", "skillRuleSourceAction");
    const srcBtn = mk(srcAct, "button", "ruleLink", "Read full Chapter 7: " + (defaultAbility || fullMeta.ability) + " rules");
    srcBtn.type = "button";
    srcBtn.dataset.skillSourcebookId = fullMeta.sourcebookId;
    srcBtn.addEventListener("click", ev => {
     const triggerEl = ev.currentTarget;
     if (typeof _openSkillSourcebookSection === "function") {
      _openSkillSourcebookSection(fullMeta.sourcebookId, triggerEl);
     } else if (typeof ensureSkillsLoaded === "function") {
      ensureSkillsLoaded().then(didLoad => {
       if (didLoad && typeof _openSkillSourcebookSection === "function") {
        _openSkillSourcebookSection(fullMeta.sourcebookId, triggerEl);
       }
      });
     }
    });
   }
  }
 };

 const commitPreRoll = (pNow, sNow, ctx, proj = null) => {
  const preCandidates = [
   ...(ctx?.preRollTriggers || []),
   ...((ctx?.reactionTriggers || []).filter(t => t.isPreRoll && t.canReact))
  ];
  const seen = new Set();
  const staged = preCandidates.filter(t => {
   if (!t?.id || seen.has(t.id)) return false;
   seen.add(t.id);
   return flowState.stagedPreTriggerIds.has(t.id) && t.canAfford && (!t.requiresReaction || t.canReact);
  });
  const stagedCastPowers = (ctx?.castablePowers || []).filter(cp => cp && cp.id && flowState.stagedCastablePowerIds.has(cp.id));
  const stagedCheckGrants = (ctx?.checkActionGrants || []).filter(cg => cg && cg.id && flowState.stagedCheckGrantIds.has(cg.id));
  const crbCandidates = Array.isArray(proj?.consumableRollBonuses)
   ? proj.consumableRollBonuses
   : resolveConsumableRollBonuses(pNow, sNow, { domain: "check" }).eligible;
  const stagedCrb = crbCandidates.filter(it => it?.id && flowState.stagedConsumableBonusIds.has(String(it.id)));
  const spendInsp = Boolean(flowState.spendInspiration && ctx?.inspiration?.canSpend);
  const helpAdvNow = typeof resolveSessionHelpAdvantage === "function" ? resolveSessionHelpAdvantage(sNow) : null;
  const spendHelpAdv = Boolean(flowState.useHelpAdvantage && helpAdvNow && !helpAdvNow.consumed && (!helpAdvNow.kind || helpAdvNow.kind === "abilityCheck" || helpAdvNow.kind === "any"));
  const _normGrantTurnSlot = zRaw => {
   const z = String(zRaw || "").trim().toLowerCase();
   if (z === "action" || z === "reaction") return z;
   if (z === "bonus" || z === "bonusaction") return "bonus";
   return null;
  };
  const isCompCommit = !activeSurf?.hostAdapter?.gmExecuteContext && Boolean(pNow?.isCompanion);
  const compOwnerCommit = isCompCommit ? _playerInitFindCompanionOwner(pNow, sNow) : null;
  const compInInitCommit = Boolean(compOwnerCommit?.session?.playerCombat?.active);
  const shouldSpendCommitZone = Boolean(!isContested && commitZone && (isCompCommit ? compInInitCommit : sNow?.playerCombat?.active) && !flowState.committedTurnSlot);
  const shouldSpendCompCommitZone = Boolean(shouldSpendCommitZone && isCompCommit && compOwnerCommit && !stagedCheckGrants.some(cg => _normGrantTurnSlot(cg.zone) === commitZone));
  const hasActorBatchMutation = staged.length > 0 || stagedCrb.length > 0 || spendInsp || spendHelpAdv || stagedCheckGrants.length > 0 || (shouldSpendCommitZone && !isCompCommit);
  if (!allowMutation || (!hasActorBatchMutation && !shouldSpendCompCommitZone && stagedCastPowers.length === 0)) {
   return;
  }
  const prevInspiration = flowState.committedInspiration;
  const prevHelpAdv = flowState.committedHelpAdvantage;
  const prevCommittedTurnSlot = flowState.committedTurnSlot;
  const prevPreTriggerIds = [...flowState.committedPreTriggerIds];
  const prevPreTriggerNames = flowState.committedPreTriggerNames.slice();
  const prevCastNames = flowState.committedCastablePowerNames.slice();
  const prevGrantNames = flowState.committedCheckGrantNames.slice();
  const prevCommittedConsumableBonuses = flowState.committedConsumableBonuses.slice();
  const endedConcKeys = new Set();
  let undoStepsPushed = 0;

  let batchCommitted = false;
  if (hasActorBatchMutation) {
   const bits = [];
   if (shouldSpendCommitZone && !isCompCommit) bits.push(commitZone === "bonus" ? "Bonus Action" : (commitZone === "reaction" ? "Reaction" : "Action"));
   if (spendInsp) bits.push("Inspiration");
   if (spendHelpAdv) bits.push("Help Advantage");
   for (const t of staged) bits.push(t.name);
   for (const cg of stagedCheckGrants) bits.push(cg.name);
   for (const it of stagedCrb) bits.push((it.label || it.effectName) + (it.bonusDisplay ? (" (" + it.bonusDisplay + ")") : ""));
   const firstGrantSlot = stagedCheckGrants.map(cg => _normGrantTurnSlot(cg.zone)).find(Boolean) || ((shouldSpendCommitZone && !isCompCommit) ? commitZone : null);
   const mutMeta = firstGrantSlot ? { turnSlot: firstGrantSlot } : null;
   const mutRes = mutateSurface(modalTitle + " (" + bits.join(", ") + ")", next => {
    if (shouldSpendCommitZone && !isCompCommit && next.playerCombat?.active && !stagedCheckGrants.some(cg => _normGrantTurnSlot(cg.zone) === commitZone)) {
     consumePlayerCombatSlotIfActive(next, pNow, commitZone);
    }
    if (spendInsp && (canSpendInspiration(pNow, next))) {
     next.inspiration = false;
    }
    if (spendHelpAdv && typeof consumeSessionHelpAdvantagePure === "function") {
     const hc = consumeSessionHelpAdvantagePure(next, "abilityCheck");
     if (hc?.ok) {
      if (next.playerCombat?.active) next.playerCombat.turnEconomy = hc.session.playerCombat.turnEconomy;
      else next.tempHelpAdvantage = hc.session.tempHelpAdvantage;
     }
    }
    for (const t of staged) _applySaveTriggerSpend(next, pNow, t);
    if (stagedCrb.length > 0) {
     const cRes = consumeConsumableRollBonusesPure(next, stagedCrb, { profile: pNow });
     for (const ec of (cRes?.receipt?.endedConcentrations || [])) {
      if (ec?.powerName) endedConcKeys.add(normalizeName(ec.powerName));
     }
    }
    for (const cg of stagedCheckGrants) {
     _applySaveTriggerSpend(next, pNow, cg);
     const effName = String(cg.toggleEffectName || "").trim();
     const rawTog = cg.toggleEffect && typeof cg.toggleEffect === "object" ? cg.toggleEffect : null;
     if (cg.requiresConcentration && effName) {
      const castEffConc = resolveCastingEffects(pNow, next);
      const maxConc = Math.max(1, Number(castEffConc?.maxConcurrentConcentration) || 1);
      const curList = activeConcentrations(next);
      if (maxConc >= 2 && curList.length === 1 && normalizeName(curList[0]) !== normalizeName(effName)) {
       next.concentration2 = effName;
      } else if (!(maxConc >= 2 && curList.some(n => normalizeName(n) === normalizeName(effName)))) {
       if (normalizeName(next.concentration) !== normalizeName(effName)) {
        endConcentration(next, "", { reason: "concentrationBreak", profile: pNow });
       }
       next.concentration = effName;
      }
     }
     if (effName) {
      next.effects = (next.effects || []).filter(e => normalizeName(e?.name) !== normalizeName(effName));
      const effEntry = {
       id: newID(),
       name: effName,
       active: true,
       targetScope: "self",
       fromConcentration: Boolean(cg.requiresConcentration),
       source: cg.source || { kind: "feature", name: cg.name || effName }
      };
      if (rawTog?.note) effEntry.note = String(rawTog.note);
      if (rawTog?.durationSpec && typeof rawTog.durationSpec === "object") effEntry.durationSpec = { ...rawTog.durationSpec };
      if (Array.isArray(rawTog?.turnTriggers) && rawTog.turnTriggers.length) effEntry.turnTriggers = rawTog.turnTriggers.map(tt => ({ ...tt }));
      next.effects.push(effEntry);
     }
     if (next.playerCombat?.active) {
      const slot = _normGrantTurnSlot(cg.zone);
      if (slot) consumePlayerCombatSlotIfActive(next, pNow, slot);
     }
    }
   }, mutMeta);
   if (!mutRes || mutRes.ok !== false) {
    undoStepsPushed += 1;
    batchCommitted = true;
   }
  }
  if (shouldSpendCompCommitZone) {
   const zLbl = commitZone === "bonus" ? "Bonus Action" : (commitZone === "reaction" ? "Reaction" : "Action");
   const compSpendFn = () => update("Companion " + modalTitle + " (" + zLbl + ")", ownerNext => {
    if (!ownerNext.playerCombat?.active) return;
    const cObj = (ownerNext.companions || []).find(c => c && String(c.id) === compOwnerCommit.compId);
    ownerNext.playerCombat.companions = ownerNext.playerCombat.companions || {};
    const prev = ownerNext.playerCombat.companions[compOwnerCommit.compId] || { hasActedInCombat: false, turnEconomy: createDefaultTurnEconomy(false) };
    const stamp = "pc:" + (Number(ownerNext.playerCombat.turnSeq) || 1);
    const r0 = resolveActorTurnEconomy(pNow, cObj || sNow, prev.turnEconomy, { turnStamp: stamp });
    const nextTe = spendActorTurnSlotPure(prev.turnEconomy, commitZone, {
     attacksPerAction: r0?.attacksPerAction || 1,
     reactionsPerRound: r0?.reactionsPerRound || 1,
     turnStamp: stamp
    }).turnEconomy;
    ownerNext.playerCombat.companions[compOwnerCommit.compId] = { hasActedInCombat: Boolean(prev.hasActedInCombat), turnEconomy: nextTe };
   });
   if (typeof withoutPlaySurfaceContext === "function") withoutPlaySurfaceContext(compSpendFn);
   else compSpendFn();
   undoStepsPushed += 1;
   batchCommitted = true;
   if (activeSurf?.handle?.rerender) activeSurf.handle.rerender();
  }

  for (const cp of stagedCastPowers) {
   const selectedChoice = flowState.castablePowerChoices.get(cp.id) || cp.defaultChoice || "";
   let didCastUpdate = false;
   const castAdapter = {
    getActor: getLiveActor,
    update: (lbl, fn, meta) => {
     const res = mutateSurface(lbl, fn, meta);
     if (!res || res.ok !== false) didCastUpdate = true;
     return res;
    },
    undo: undoSurface,
    isGmEmbedded: Boolean(activeSurf?.hostAdapter?.gmExecuteContext)
   };
   castPower(cp.name, cp.castLevel, true, selectedChoice, null, {
    actorAdapter: castAdapter,
    freeCastId: cp.freeCastId || "",
    freeMax: cp.defaultCastOption?.freeMax || 0,
    costOverride: cp.pointCost,
    isInnateAtWill: Boolean(cp.isInnateAtWill),
    targetScope: cp.targetScope || "self",
    effectiveCastingPeriod: cp.castingPeriod || "Action"
   });
   if (didCastUpdate) {
    undoStepsPushed += 1;
    if (cp.name && !flowState.committedCastablePowerNames.includes(cp.name)) {
     flowState.committedCastablePowerNames.push(cp.name);
    }
   }
  }

  if (batchCommitted) {
   for (const cg of stagedCheckGrants) {
    if (cg.name && !flowState.committedCheckGrantNames.includes(cg.name)) {
     flowState.committedCheckGrantNames.push(cg.name);
    }
   }
   for (const it of stagedCrb) {
    if (!flowState.committedConsumableBonuses.some(x => x.id === it.id)) {
     const pKey = normalizeName(it.specEffectName || it.effectName || "");
     flowState.committedConsumableBonuses.push({ ...it, endedConcentration: endedConcKeys.has(pKey) });
    }
   }
   if (spendInsp) flowState.committedInspiration = true;
   if (spendHelpAdv) flowState.committedHelpAdvantage = true;
   if (shouldSpendCommitZone) flowState.committedTurnSlot = true;
   for (const t of staged) {
    flowState.committedPreTriggerIds.add(t.id);
    if (t.name && !flowState.committedPreTriggerNames.includes(t.name)) {
     flowState.committedPreTriggerNames.push(t.name);
    }
   }
  }
  if (undoStepsPushed > 0) {
   flowState.undoCount += undoStepsPushed;
   flowState.undoStack.push({
    kind: "commit",
    undoSteps: undoStepsPushed,
    prevInspiration,
    prevHelpAdv,
    prevCommittedTurnSlot,
    prevPreTriggerIds,
    prevPreTriggerNames,
    prevCastNames,
    prevGrantNames,
    prevCommittedConsumableBonuses
   });
  }
  flowState.spendInspiration = false;
  flowState.useHelpAdvantage = false;
  flowState.stagedPreTriggerIds.clear();
  flowState.stagedCastablePowerIds.clear();
  flowState.stagedCheckGrantIds.clear();
  flowState.stagedConsumableBonusIds.clear();
 };

 const popUndoEntry = () => {
  const popped = flowState.undoStack.pop();
  if (!popped) return null;
  const steps = Math.max(1, Number(popped.undoSteps) || 1);
  for (let i = 0; i < steps; i++) undoSurface();
  flowState.undoCount = Math.max(0, flowState.undoCount - steps);
  if (popped.kind === "postTrigger" && popped.id) {
   flowState.appliedPostTriggerIds.delete(popped.id);
   if (Array.isArray(popped.prevPostLabels)) flowState.appliedPostTriggerLabels = popped.prevPostLabels;
  } else if (popped.kind === "contestedOutcome") {
   flowState.contestedCommitted = false;
   flowState.contestedOutcome = "";
   flowState.contestedResult = null;
   flowState.outcome = "";
  } else if (popped.kind === "commit") {
   flowState.committedInspiration = Boolean(popped.prevInspiration);
   flowState.committedHelpAdvantage = Boolean(popped.prevHelpAdv);
   flowState.committedTurnSlot = Boolean(popped.prevCommittedTurnSlot);
   flowState.committedPreTriggerIds = new Set(Array.isArray(popped.prevPreTriggerIds) ? popped.prevPreTriggerIds : []);
   flowState.committedPreTriggerNames = Array.isArray(popped.prevPreTriggerNames) ? popped.prevPreTriggerNames : [];
   flowState.committedCastablePowerNames = Array.isArray(popped.prevCastNames) ? popped.prevCastNames : [];
   flowState.committedCheckGrantNames = Array.isArray(popped.prevGrantNames) ? popped.prevGrantNames : [];
   flowState.committedConsumableBonuses = Array.isArray(popped.prevCommittedConsumableBonuses) ? popped.prevCommittedConsumableBonuses : [];
  }
  return popped;
 };

 const refundAllAndGoBack = () => {
  while (canUndoSurface && flowState.undoStack.length > 0) {
   popUndoEntry();
  }
  flowState.step = "prepare";
  flowState.outcome = "";
  flowState.contestedOutcome = "";
  flowState.contestedCommitted = false;
  flowState.contestedResult = null;
  renderStep();
 };

 const refundContestedOutcomeToRoll = () => {
  while (canUndoSurface && flowState.undoStack.length > 0) {
   const top = flowState.undoStack[flowState.undoStack.length - 1];
   if (!top || (top.kind !== "postTrigger" && top.kind !== "contestedOutcome")) break;
   const popped = popUndoEntry();
   if (popped?.kind === "contestedOutcome") break;
  }
  flowState.step = "roll";
  flowState.outcome = "";
  flowState.contestedOutcome = "";
  flowState.contestedCommitted = false;
  flowState.contestedResult = null;
  renderStep();
 };

 const commitContestedOutcome = (outcomeKey, isSkipped = false) => {
  if (!isContested || !allowMutation) return;
  const actor = getLiveActor();
  if (!actor) return;
  const { profile: pNow, session: sNow } = actor;
  const effectiveOutcome = isSkipped ? "failed" : outcomeKey;
  let applyRes = null;
  const lblSuffix = isSkipped ? "Contest Skipped" : (outcomeKey === "succeeded" ? "Succeeded" : "Failed");
  const mutMeta = (contestedZone === "action" || contestedZone === "bonus" || contestedZone === "reaction") ? { turnSlot: contestedZone } : null;
  const mutRes = mutateSurface(modalTitle + " (" + lblSuffix + ")", (next, prof) => {
   const pUse = prof || pNow;
   if (typeof applyStandaloneContestedCheckPure === "function") {
    applyRes = applyStandaloneContestedCheckPure(pUse, next, contestedGrant, {
     outcome: effectiveOutcome,
     ...(flowState.selectedActorSkill ? { actorSkill: flowState.selectedActorSkill } : {}),
     ...(contestedResourceMax !== null ? { resourceMax: contestedResourceMax } : {})
    });
   }
   if (opts.freeD4Fallback && opts.freeD4Source === "superiorityMastery" && next.spent && next.spent.superiority_mastery_d4 !== undefined) {
    next.spent.superiorityMasteryD4 = next.spent.superiority_mastery_d4;
   }
   if (applyRes?.applied && next.playerCombat?.active && (contestedZone === "action" || contestedZone === "bonus" || contestedZone === "reaction")) {
    consumePlayerCombatSlotIfActive(next, pUse, contestedZone);
   }
  }, mutMeta);
  if ((!mutRes || mutRes.ok !== false) && applyRes?.applied) {
   flowState.undoCount += 1;
   flowState.undoStack.push({ kind: "contestedOutcome", undoSteps: 1, skipped: isSkipped });
   flowState.contestedCommitted = true;
   flowState.contestedOutcome = isSkipped ? "skipped" : outcomeKey;
   flowState.outcome = isSkipped ? "succeeded" : outcomeKey;
   flowState.contestedResult = applyRes;
   flowState.step = "resolved";
   renderStep();
  }
 };

 dialog.addEventListener("close", () => {
  if (isContested && !flowState.contestedCommitted && canUndoSurface && flowState.undoStack.length > 0) {
   while (flowState.undoStack.length > 0) popUndoEntry();
  }
  if (opts.trigger && opts.trigger.isConnected) return;
  const liveBtn = kind === "skill"
   ? [...document.querySelectorAll("#skillList button.skillCell")].find(b => b.dataset.skill === canonSkill)
   : [...document.querySelectorAll("#abilitiesPane button.abilityRow")].find(b => (b.querySelector(".abilityRowName")?.textContent || "").trim() === defaultAbility);
  if (liveBtn && typeof liveBtn.focus === "function") liveBtn.focus({ preventScroll: true });
 });

 const initProj = computeProjection(initialActor.profile, initialActor.session);
 if (!isContested && !hasCustomSkillChoices && !commitZone && initProj?.autoSkipPrepare && !opts.forcePrepare) {
  flowState.step = "result";
 }

 const renderStep = () => {
  const actor = getLiveActor();
  if (!actor) return;
  const { profile: pNow, session: sNow } = actor;
  const proj = computeProjection(pNow, sNow);
  const ctx = proj?.context || null;
  if (!ctx?.inspiration?.canSpend) flowState.spendInspiration = false;

  body.replaceChildren();
  actions.replaceChildren();
  dialog.dataset.checkStep = flowState.step;

  const contestedPlan = isContested ? computeContestedPlan(pNow, sNow) : null;
  const contestedBonusDie = isContested ? resolveContestedBonusDie(pNow, sNow) : "";
  const contestedRangeFeet = isContested ? resolveContestedRangeFeet() : null;
  const canAffordContested = !isContested || !contestedPlan || !(contestedPlan.resourceCost > 0 && contestedPlan.resourceRemaining !== null && contestedPlan.resourceRemaining < contestedPlan.resourceCost);
  if (isContested || hasCustomSkillChoices) {
   const activeTargetNow = getActiveCheckTarget();
   if (activeTargetNow.kind === "skill" && activeTargetNow.skill) dialog.dataset.checkSkill = activeTargetNow.skill;
   if (activeTargetNow.ability) dialog.dataset.checkAbility = activeTargetNow.ability;
  }

  const steps = isContested
   ? [
     { id: "prepare", label: "Prepare", status: flowState.step === "prepare" ? "active" : "completed", clickable: flowState.step !== "prepare" },
     { id: "roll", label: "Roll & Outcome", status: flowState.step === "roll" ? "active" : (flowState.step === "resolved" ? "completed" : "upcoming"), clickable: flowState.step === "resolved" },
     { id: "resolved", label: "Resolve Result", status: flowState.step === "resolved" ? "active" : "upcoming", clickable: false }
    ]
   : [
     { id: "prepare", label: "Prepare", status: flowState.step === "prepare" ? "active" : "completed", clickable: flowState.step !== "prepare" },
     { id: "result", label: "Resolve", status: flowState.step === "result" ? "active" : "upcoming", clickable: false }
    ];
  body.append(createStepBreadcrumbs(steps, {
   id: "checkRollBreadcrumbs",
   ariaLabel: isContested ? "Contested check steps" : "Ability check steps",
   showBack: isContested ? (flowState.step !== "prepare") : (flowState.step === "result"),
   onBack: () => {
    if (isContested && flowState.step === "resolved") {
     const top = flowState.undoStack[flowState.undoStack.length - 1];
     if (top?.kind === "contestedOutcome" && top.skipped) { refundAllAndGoBack(); return; }
     refundContestedOutcomeToRoll();
     return;
    }
    refundAllAndGoBack();
   },
   onSelect: stepId => {
    if (stepId === "prepare" && flowState.step !== "prepare") { refundAllAndGoBack(); return; }
    if (isContested && stepId === "roll" && flowState.step === "resolved") { refundContestedOutcomeToRoll(); return; }
    flowState.step = stepId;
    renderStep();
   }
  }));

  const rollView = resolveRollModeView(proj);

  if (flowState.step === "prepare") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.checkStepPane = "prepare";

   const formulaHost = mk(pane, "div", "weaponAttackFormula");
   formulaHost.id = "checkRollFormula";
   formulaHost.dataset.checkFormula = "true";
   renderCheckFormulaInto(formulaHost, proj);

   const modeBar = mk(pane, "div", "weaponQuickToggles row wrap");
   const modeTag = mk(modeBar, "span", "weaponRollModeTag" + (rollView.tone ? (" is-" + rollView.tone) : ""), rollView.label);
   modeTag.dataset.checkRollMode = rollView.tone || "straight";

   const needPill = mk(modeBar, "span", "actionReqPill", proj?.needLabel || "");
   needPill.dataset.checkNeedLabel = "true";
   needPill.hidden = !proj?.needLabel;
   if (/^Impossible/i.test(proj?.needLabel || "")) needPill.classList.add("is-weapon-unusable");

   const floorPill = mk(modeBar, "span", "actionReqPill", proj?.activeRollFloor?.pillLabel || "");
   floorPill.dataset.checkRollFloor = "true";
   floorPill.hidden = !proj?.activeRollFloor?.pillLabel;

   if (allowMutation && ctx?.inspiration?.canSpend) {
    const inspBtn = mk(modeBar, "button", "swPropChip", "Spend Inspiration (Advantage)");
    inspBtn.type = "button";
    inspBtn.dataset.checkSpendInspiration = "true";
    inspBtn.setAttribute("aria-pressed", String(flowState.spendInspiration));
    inspBtn.addEventListener("click", () => {
     flowState.spendInspiration = !flowState.spendInspiration;
     renderStep();
    });
   }
   if (allowMutation && proj?.canUseHelpAdvantage) {
    const helpBtn = mk(modeBar, "button", "swPropChip", flowState.useHelpAdvantage ? "Using Help Advantage" : "Use Help Advantage");
    helpBtn.type = "button";
    helpBtn.dataset.checkUseHelpAdv = "true";
    helpBtn.setAttribute("aria-pressed", String(flowState.useHelpAdvantage));
    helpBtn.addEventListener("click", () => {
     flowState.useHelpAdvantage = !flowState.useHelpAdvantage;
     renderStep();
    });
   }

   if (Array.isArray(ctx?.abilityOverrides) && ctx.abilityOverrides.length > 1) {
    const ovBar = mk(pane, "div", "weaponQuickToggles row wrap");
    ovBar.dataset.checkAbilityOverrides = "true";
    mk(ovBar, "span", "weaponModeLabel", "Ability");
    for (const ov of ctx.abilityOverrides) {
     const modStr = ov.mod < 0 ? ("\u2212" + Math.abs(ov.mod)) : ("+" + ov.mod);
     const btn = mk(ovBar, "button", "swPropChip", ov.ability + " (" + modStr + ")");
     btn.type = "button";
     btn.dataset.checkAbilityOverride = ov.ability;
     btn.setAttribute("aria-pressed", String(Boolean(ov.isSelected)));
     btn.addEventListener("click", () => {
      flowState.abilityOverride = ov.ability;
      renderStep();
     });
    }
   }

   if (!isContested && hasCustomSkillChoices) {
    const skBar = mk(pane, "div", "weaponQuickToggles row wrap");
    skBar.dataset.checkSkillChoices = "true";
    mk(skBar, "span", "weaponModeLabel", "Skill");
    for (const skName of customSkillChoices) {
     const skProj = typeof projectCheckRollMath === "function"
      ? projectCheckRollMath(pNow, sNow, { kind: "skill", skill: skName }, { ...buildProjOpts(), abilityOverride: null })
      : null;
     const disp = skProj?.totalDisplay ? (" (" + skProj.totalDisplay + ")") : "";
     const btn = mk(skBar, "button", "swPropChip", skName + disp);
     btn.type = "button";
     btn.dataset.checkSkillChoice = skName;
     btn.setAttribute("aria-pressed", String(normalizeName(flowState.selectedActorSkill) === normalizeName(skName)));
     btn.addEventListener("click", () => {
      flowState.selectedActorSkill = skName;
      flowState.abilityOverride = "";
      renderStep();
     });
    }
   }

   if (isContested && contestedPlan) {
    const skOpts = Array.isArray(contestedPlan.contestedCheck?.actorSkillOptions) ? contestedPlan.contestedCheck.actorSkillOptions : [];
    if (skOpts.length > 1) {
     const skBar = mk(pane, "div", "weaponQuickToggles row wrap");
     skBar.dataset.checkContestedSkillChoices = "true";
     mk(skBar, "span", "weaponModeLabel", "Skill");
     for (const optSk of skOpts) {
      const skName = String(optSk.skill || "").trim();
      if (!skName) continue;
      const disp = optSk.display ? (" (" + optSk.display + ")") : "";
      const btn = mk(skBar, "button", "swPropChip", skName + disp);
      btn.type = "button";
      btn.dataset.checkContestedSkill = skName;
      btn.setAttribute("aria-pressed", String(normalizeName(flowState.selectedActorSkill) === normalizeName(skName)));
      btn.addEventListener("click", () => {
       flowState.selectedActorSkill = skName;
       renderStep();
      });
     }
    }

    const cSec = mk(pane, "section", "weaponRiderSection");
    cSec.id = "checkRollContestContext";
    cSec.dataset.checkContestedContext = "true";
    cSec.setAttribute("aria-label", "Contested check details");
    const cGrp = mk(cSec, "div", "weaponRiderGroup");
    mk(cGrp, "div", "weaponRiderSubhead", "Contested Check Details");
    const cList = mk(cGrp, "div", "weaponRiderList");

    const mRow = mk(cList, "div", "weaponRiderRow is-included");
    const mMain = mk(mRow, "div", "weaponRiderMain");
    const mHead = mk(mMain, "div", "weaponRiderHead");
    mk(mHead, "span", "weaponRiderTitle", "Opposing Check");
    if (contestedPlan.opponentLabel) mk(mHead, "span", "weaponRiderCost", "vs " + contestedPlan.opponentLabel);
    if (contestedRangeFeet) mk(mHead, "span", "weaponRiderCost", contestedRangeFeet + " ft.");
    if (contestedBonusDie) mk(mHead, "span", "weaponRiderCost", "+" + contestedBonusDie);
    if (contestedPlan.resourceCost > 0) {
     const costRemTxt = contestedPlan.resourceRemaining !== null
      ? (" (" + contestedPlan.resourceRemaining + " left)")
      : "";
     const costUnit = contestedPlan.costPool === "superiority"
      ? (contestedPlan.resourceCost === 1 ? "Superiority die" : "Superiority dice")
      : (contestedPlan.resourceCost === 1 ? "use" : "uses");
     mk(mHead, "span", "weaponRiderCost" + (!canAffordContested ? " is-empty" : ""), contestedPlan.resourceCost + " " + costUnit + costRemTxt);
    }
    if (contestedPlan.contestLine) mk(mMain, "div", "weaponRiderSummary", contestedPlan.contestLine);

    const succParts = [];
    if (contestedPlan.onSuccess.toggleEffect?.name) {
     const teNote = contestedPlan.onSuccess.toggleEffect.note ? interpolateRuleTokens(String(contestedPlan.onSuccess.toggleEffect.note), pNow, sNow) : "";
     succParts.push("Applies " + contestedPlan.onSuccess.toggleEffect.name + (teNote ? (" \u2014 " + teNote) : ""));
    }
    if (contestedPlan.onSuccess.targetDebuff?.note) {
     const tdNote = interpolateRuleTokens(String(contestedPlan.onSuccess.targetDebuff.note), pNow, sNow);
     if (!succParts.some(p => p.includes(tdNote))) succParts.push(tdNote);
    }
    if (contestedPlan.onSuccess.condition) succParts.push("Applies " + contestedPlan.onSuccess.condition);
    if (!succParts.length && contestedPlan.onSuccess.summary) {
     succParts.push(interpolateRuleTokens(contestedPlan.onSuccess.summary, pNow, sNow));
    }
    if (succParts.length) {
     const sRow = mk(cList, "div", "weaponRiderRow");
     const sMain = mk(sRow, "div", "weaponRiderMain");
     const sHead = mk(sMain, "div", "weaponRiderHead");
     mk(sHead, "span", "weaponRiderTitle", "On Success");
     mk(sMain, "div", "weaponRiderSummary", succParts.join(" \u00b7 "));
    }

    const failRow = mk(cList, "div", "weaponRiderRow");
    const failMain = mk(failRow, "div", "weaponRiderMain");
    const failHead = mk(failMain, "div", "weaponRiderHead");
    mk(failHead, "span", "weaponRiderTitle", "On Failure");
    const failTxt = contestedPlan.optional
     ? ("Optional contest \u2014 " + (contestedPlan.onSuccess.toggleEffect?.name ? ("still activates " + contestedPlan.onSuccess.toggleEffect.name) : "action still resolves") + " without the contested bonus.")
     : (contestedPlan.onFail.preview || ("No effect applied" + (contestedPlan.resourceCost > 0 && contestedPlan.spendOnFail ? " \u00b7 Resource cost is still spent" : "")));
    mk(failMain, "div", "weaponRiderSummary", failTxt);
   } else {
    const dcBar = mk(pane, "div", "weaponStatusRow");
    dcBar.dataset.checkDcBar = "true";

    const syncLiveReadouts = () => {
     const liveActor = getLiveActor();
     if (!liveActor) return;
     const liveProj = computeProjection(liveActor.profile, liveActor.session);
     renderCheckFormulaInto(formulaHost, liveProj);
     const rv = resolveRollModeView(liveProj);
     modeTag.className = "weaponRollModeTag" + (rv.tone ? (" is-" + rv.tone) : "");
     modeTag.dataset.checkRollMode = rv.tone || "straight";
     modeTag.textContent = rv.label;
     needPill.textContent = liveProj?.needLabel || "";
     needPill.hidden = !liveProj?.needLabel;
     needPill.classList.toggle("is-weapon-unusable", Boolean(/^Impossible/i.test(liveProj?.needLabel || "")));
     floorPill.textContent = liveProj?.activeRollFloor?.pillLabel || "";
     floorPill.hidden = !liveProj?.activeRollFloor?.pillLabel;
    };

    const dcRow = mk(dcBar, "div", "dieInputRow");
    const dcLbl = mk(dcRow, "label", "muted", "Check DC");
    dcLbl.htmlFor = "checkRollDcInput";
    const dcInput = document.createElement("input");
    dcInput.type = "number";
    dcInput.id = "checkRollDcInput";
    dcInput.min = "1";
    dcInput.max = "50";
    dcInput.step = "1";
    dcInput.inputMode = "numeric";
    dcInput.placeholder = "\u2014";
    dcInput.value = flowState.dc;
    dcInput.setAttribute("aria-label", "Ability check DC");
    dcInput.addEventListener("input", () => {
     flowState.dc = dcInput.value.trim();
     syncLiveReadouts();
    });
    dcRow.append(dcInput);
   }

   const preTriggers = ctx?.preRollTriggers || [];
   const preReactions = (ctx?.reactionTriggers || []).filter(t => t.isPreRoll);
   const allPreTriggers = [];
   const seenPre = new Set();
   for (const t of [...preTriggers, ...preReactions]) {
    if (!t?.id || seenPre.has(t.id)) continue;
    seenPre.add(t.id);
    allPreTriggers.push(t);
   }
   if (allPreTriggers.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "checkRollPreTriggers";
    sec.setAttribute("aria-label", "Pre-roll check triggers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "preRoll";
    mk(grp, "div", "weaponRiderSubhead", "Pre-Roll Check Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of allPreTriggers) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "include",
      kind: "preRoll",
      phaseLabel: "Pre-roll check trigger",
      isStaged: flowState.stagedPreTriggerIds.has(trig.id),
      onToggle: t => {
       if (flowState.stagedPreTriggerIds.has(t.id)) flowState.stagedPreTriggerIds.delete(t.id);
       else flowState.stagedPreTriggerIds.add(t.id);
       renderStep();
      }
     });
    }
   }

   const crbItems = Array.isArray(proj?.consumableRollBonuses) ? proj.consumableRollBonuses : [];
   if (allowMutation && crbItems.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "checkRollConsumableBonuses";
    sec.setAttribute("aria-label", "Consumable roll bonuses");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "consumableRollBonuses";
    mk(grp, "div", "weaponRiderSubhead", "Consumable Roll Bonuses");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const item of crbItems) {
     const itemId = String(item.id || "");
     const isIncluded = flowState.stagedConsumableBonusIds.has(itemId);
     const row = mk(listEl, "div", "weaponRiderRow" + (isIncluded ? " is-included" : ""));
     row.dataset.checkConsumableBonusRow = itemId;
     const main = mk(row, "div", "weaponRiderMain");
     const head = mk(main, "div", "weaponRiderHead");
     const titleText = item.label || item.effectName || "Bonus";
     const titleBtn = mk(head, "button", "ruleLink weaponRiderTitle", titleText);
     titleBtn.type = "button";
     titleBtn.addEventListener("click", ev => {
      const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
      if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
      showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
     });
     if (isIncluded) mk(head, "span", "weaponRiderStatePill is-included", "Included");
     if (item.bonusDisplay) mk(head, "span", "weaponRiderCost", item.bonusDisplay);
     const cues = [];
     if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
     if (item.condition) cues.push(item.condition);
     if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
     mk(main, "div", "weaponRiderSummary", cues.join(" \u00b7 "));
     const actWrap = mk(row, "div", "weaponRiderActions");
     const lbl = isIncluded ? "Included" : "Include";
     const btn = mk(actWrap, "button", "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""), lbl);
     btn.type = "button";
     btn.dataset.checkConsumableBonusId = itemId;
     btn.setAttribute("aria-pressed", String(isIncluded));
     btn.setAttribute("aria-label", lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : ""));
     btn.addEventListener("click", () => {
      if (flowState.stagedConsumableBonusIds.has(itemId)) flowState.stagedConsumableBonusIds.delete(itemId);
      else flowState.stagedConsumableBonusIds.add(itemId);
      renderStep();
     });
    }
   }

   const castablePowers = ctx?.castablePowers || [];
   if (castablePowers.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "checkRollCastablePowers";
    sec.setAttribute("aria-label", "Castable check powers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "castablePowers";
    mk(grp, "div", "weaponRiderSubhead", "Castable Check Powers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const cp of castablePowers) {
     renderCastablePowerRow(listEl, cp, pNow, sNow);
    }
   }

   const checkActionGrants = ctx?.checkActionGrants || [];
   if (checkActionGrants.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "checkRollActionGrants";
    sec.setAttribute("aria-label", "Check action grants");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "checkActionGrants";
    mk(grp, "div", "weaponRiderSubhead", "Check Action Grants");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const cg of checkActionGrants) {
     renderCheckActionGrantRow(listEl, cg, pNow, sNow);
    }
   }

   const checkMods = ctx?.checkMods || [];
   const toggleableMods = checkMods.filter(m => (!m.isUnconditional || m.mode === "expertise") && m.mode !== "note");
   const alwaysActiveMods = checkMods.filter(m => !toggleableMods.includes(m));
   const passiveItems = [...(ctx?.rollFloors || []), ...(ctx?.contextualNotes || [])];
   if (toggleableMods.length > 0 || alwaysActiveMods.length > 0 || passiveItems.length > 0) {
    const sec = mk(pane, "section", "weaponRiderSection");
    sec.id = "checkRollModifiers";
    sec.setAttribute("aria-label", "Contextual check modifiers");
    const grp = mk(sec, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "checkMods";
    mk(grp, "div", "weaponRiderSubhead", "Situational Check Modifiers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const item of toggleableMods) {
     renderCheckModToggleRow(listEl, item, pNow, sNow, flowState.includedCheckModIds.has(item.id), m => {
      if (flowState.includedCheckModIds.has(m.id)) flowState.includedCheckModIds.delete(m.id);
      else flowState.includedCheckModIds.add(m.id);
      renderStep();
     });
    }
    for (const item of alwaysActiveMods) {
     const isActive = Boolean(item.mode === "noDisadvantage" && item.isUnconditional);
     renderPassiveCueRow(listEl, item, pNow, sNow, "Ability check modifier", isActive);
    }
    for (const item of passiveItems) {
     renderPassiveCueRow(listEl, item, pNow, sNow, "Ability check note", false);
    }
   }

   renderAdjustDisclosure(pane, pNow, sNow);

   const cancelBtn = mk(actions, "button", "", "Cancel");
   cancelBtn.type = "button";
   cancelBtn.addEventListener("click", () => dialog.close());

   if (isContested && contestedPlan?.optional && allowMutation) {
    const skipBtn = mk(actions, "button", "", contestedPlan.onSuccess.toggleEffect?.name ? "Skip Contest & Activate" : "Skip Contest");
    skipBtn.type = "button";
    skipBtn.id = "checkRollSkipContestBtn";
    skipBtn.dataset.checkContestedSkip = "true";
    skipBtn.disabled = !canAffordContested;
    skipBtn.addEventListener("click", () => commitContestedOutcome("failed", true));
   }

   const rollBtn = mk(actions, "button", "restPrimary", isContested ? "Roll Contested Check" : "Roll Check");
   rollBtn.type = "submit";
   rollBtn.id = "checkRollCommitBtn";
   if (isContested && !canAffordContested) rollBtn.disabled = true;
   return;
  }

  if (isContested && flowState.step === "roll") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.checkStepPane = "roll";

   const formulaHost = mk(pane, "div", "weaponAttackFormula");
   formulaHost.id = "checkRollResultFormula";
   formulaHost.dataset.checkFormula = "true";
   renderCheckFormulaInto(formulaHost, proj);

   const summaryBar = mk(pane, "div", "weaponQuickToggles row wrap");
   const modeTag = mk(summaryBar, "span", "weaponRollModeTag" + (rollView.tone ? (" is-" + rollView.tone) : ""), rollView.label);
   modeTag.dataset.checkRollMode = rollView.tone || "straight";
   if (contestedPlan?.opponentLabel) {
    mk(summaryBar, "span", "actionReqPill", "vs " + contestedPlan.opponentLabel);
   }
   if (contestedRangeFeet) {
    mk(summaryBar, "span", "actionReqPill", contestedRangeFeet + " ft.");
   }
   if (proj?.activeRollFloor?.pillLabel) {
    const fp = mk(summaryBar, "span", "actionReqPill", proj.activeRollFloor.pillLabel);
    fp.dataset.checkRollFloor = "true";
   }
   for (const name of [...flowState.committedPreTriggerNames, ...flowState.committedCastablePowerNames, ...flowState.committedCheckGrantNames]) {
    mk(summaryBar, "span", "weaponRiderStatePill is-included", name);
   }
   for (const cb of flowState.committedConsumableBonuses) {
    const labelTxt = (cb.label || cb.effectName) + (cb.bonusDisplay ? (" " + cb.bonusDisplay) : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : "");
    mk(summaryBar, "span", "weaponRiderStatePill is-included", labelTxt);
   }
   if (contestedPlan?.opponentAdvantageCondition) {
    mk(pane, "p", "muted weaponResultHint", "Target has advantage \u2014 " + contestedPlan.opponentAdvantageCondition);
   }

   const outSection = mk(pane, "div", "weaponOutcomeSection");
   mk(outSection, "span", "weaponModeLabel", "Contested check outcome");
   const outGroup = mk(outSection, "div", "weaponOutcomeGroup");
   outGroup.setAttribute("role", "group");
   outGroup.setAttribute("aria-label", "Contested check outcome");
   for (const choice of [{ id: "succeeded", label: "Succeeded", cls: "weaponOutcomeBtn" }, { id: "failed", label: "Failed", cls: "weaponOutcomeBtn is-miss" }]) {
    const btn = mk(outGroup, "button", choice.cls, choice.label);
    btn.type = "button";
    btn.dataset.checkContestedOutcome = choice.id;
    btn.dataset.checkOutcome = choice.id;
    btn.disabled = !allowMutation || !canAffordContested;
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => commitContestedOutcome(choice.id, false));
   }

   mk(pane, "p", "muted weaponResultHint", "Choose Succeeded or Failed to apply the contested check result.");

   const cancelBtn = mk(actions, "button", "", "Cancel");
   cancelBtn.type = "button";
   cancelBtn.addEventListener("click", () => dialog.close());
   return;
  }

  if (isContested && flowState.step === "resolved") {
   const pane = mk(body, "div", "weaponStepPane");
   pane.dataset.checkStepPane = "resolved";
   const res = flowState.contestedResult || null;
   const outKind = flowState.contestedOutcome || "succeeded";

   const resSec = mk(pane, "section", "weaponRiderSection");
   resSec.id = "checkRollContestedResult";
   resSec.dataset.checkContestedResult = outKind;
   resSec.setAttribute("aria-label", "Contested check resolution");
   const resGrp = mk(resSec, "div", "weaponRiderGroup");
   mk(resGrp, "div", "weaponRiderSubhead", "Contested Check Result");

   const badgeBar = mk(resGrp, "div", "weaponQuickToggles row wrap");
   const outcomeLabel = outKind === "skipped" ? "Contest Skipped" : (outKind === "succeeded" ? "Succeeded" : "Failed");
   mk(badgeBar, "span", outKind === "failed" ? "actionReqPill is-weapon-unusable" : "weaponRiderStatePill is-included", outcomeLabel);
   for (const name of [...flowState.committedPreTriggerNames, ...flowState.committedCastablePowerNames, ...flowState.committedCheckGrantNames]) {
    mk(badgeBar, "span", "weaponRiderStatePill is-included", name);
   }
   for (const cb of flowState.committedConsumableBonuses) {
    const labelTxt = (cb.label || cb.effectName) + (cb.bonusDisplay ? (" " + cb.bonusDisplay) : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : "");
    mk(badgeBar, "span", "weaponRiderStatePill is-included", labelTxt);
   }

   const resList = mk(resGrp, "div", "weaponRiderList");
   const addResultRow = (rowTitle, rowSummary, pillText = "", isWarn = false) => {
    const r = mk(resList, "div", "weaponRiderRow" + (!isWarn ? " is-included" : ""));
    const rm = mk(r, "div", "weaponRiderMain");
    const rh = mk(rm, "div", "weaponRiderHead");
    mk(rh, "span", "weaponRiderTitle", rowTitle);
    if (pillText) mk(rh, "span", isWarn ? "actionReqPill is-weapon-unusable" : "weaponRiderCost", pillText);
    if (rowSummary) mk(rm, "div", "weaponRiderSummary", rowSummary);
   };

   if (res?.resourceSpent) {
    const rs = res.resourceSpent;
    const uLbl = contestedPlan?.costPool === "superiority"
     ? (rs.cost === 1 ? "1 Superiority die" : (rs.cost + " Superiority dice"))
     : (rs.cost === 1 ? "1 use" : (rs.cost + " uses"));
    addResultRow("Resource Spent", "Expended " + uLbl + ".", "\u2212" + rs.cost);
   }
   for (const effName of (res?.effectsAdded || [])) {
    const liveEff = (sNow.effects || []).find(e => normalizeName(e?.name) === normalizeName(effName));
    addResultRow("Active Effect Applied", liveEff?.note || (effName + " is now active."), effName);
   }
   for (const condName of (res?.conditionsAdded || [])) {
    addResultRow("Condition Applied", condName + " applied to self.", condName, true);
   }
   for (const remName of (res?.effectsRemoved || [])) {
    addResultRow("Effect Ended", remName + " ended due to failed contested check.", "Ended " + remName, true);
   }
   if (outKind === "succeeded") {
    const tdNote = res?.plan?.onSuccess?.targetDebuff?.note ? interpolateRuleTokens(String(res.plan.onSuccess.targetDebuff.note), pNow, sNow) : "";
    const sumNote = res?.plan?.onSuccess?.summary ? interpolateRuleTokens(String(res.plan.onSuccess.summary), pNow, sNow) : "";
    if (tdNote) {
     addResultRow("Target Effect", tdNote);
    } else if (!(res?.effectsAdded || []).length && sumNote) {
     addResultRow("Effect Resolved", sumNote);
    }
    if (res?.plan?.onSuccess?.delegateTo === "weaponAttack") {
     addResultRow("Weapon Attack Ready", "Proceed with your melee weapon attack (with advantage from winning the contest).");
    }
   } else if (outKind === "skipped") {
    if (res?.plan?.onSuccess?.delegateTo === "weaponAttack") {
     addResultRow("Weapon Attack Ready", "Proceed with your melee weapon attack (normal roll without contested bonus).");
    } else if (!(res?.effectsAdded || []).length) {
     addResultRow("Action Activated", "Activated without rolling the optional contested check.");
    }
   } else if (outKind === "failed") {
    if (res?.cooldownNote) {
     addResultRow("Target Cooldown", res.cooldownNote, "Cooldown", true);
    }
    if (!(res?.effectsAdded || []).length && !(res?.conditionsAdded || []).length && !(res?.effectsRemoved || []).length && !res?.cooldownNote) {
     addResultRow("No Effect Applied", "The contested check failed.");
    }
   }

   if (outKind === "failed") {
    const postList = ctx?.postRollTriggers || [];
    const rxList = (ctx?.reactionTriggers || []).filter(t => !(t.isPreRoll && !(Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onFailedCheck"))));
    if (postList.length > 0 || rxList.length > 0) {
     const postWrap = mk(pane, "section", "weaponRiderSection");
     postWrap.id = "checkRollPostTriggers";
     postWrap.setAttribute("aria-label", "Post-roll check triggers");
     const executePostTrigger = trig => {
      if (!allowMutation) return;
      const chLabels = _selectedChoiceLabelsForTrigger(trig, pNow, sNow, flowState.triggerChoiceSelections);
      const displayName = chLabels.length ? (trig.name + " [" + chLabels.join(", ") + "]") : trig.name;
      mutateSurface("Used " + displayName + " (" + modalTitle + ")", next => {
       _applySaveTriggerSpend(next, pNow, trig);
      });
      flowState.appliedPostTriggerIds.add(trig.id);
      const prevPostLabels = flowState.appliedPostTriggerLabels.slice();
      if (displayName && !flowState.appliedPostTriggerLabels.includes(displayName)) {
       flowState.appliedPostTriggerLabels.push(displayName);
      }
      flowState.undoCount += 1;
      flowState.undoStack.push({ kind: "postTrigger", id: trig.id, prevPostLabels });
      renderStep();
     };
     if (postList.length > 0) {
      const grp = mk(postWrap, "div", "weaponRiderGroup");
      grp.dataset.riderGroup = "postRoll";
      mk(grp, "div", "weaponRiderSubhead", "Rerolls & Failed-Check Triggers");
      const listEl = mk(grp, "div", "weaponRiderList");
      for (const trig of postList) {
       renderTriggerRow(listEl, trig, pNow, sNow, {
        mode: "execute",
        kind: "postRoll",
        phaseLabel: "Failed-check trigger",
        actionLabel: "Use",
        isApplied: flowState.appliedPostTriggerIds.has(trig.id),
        onExecute: executePostTrigger
       });
      }
     }
     if (rxList.length > 0) {
      const grp = mk(postWrap, "div", "weaponRiderGroup");
      grp.dataset.riderGroup = "reaction";
      mk(grp, "div", "weaponRiderSubhead", "Check Reactions");
      const listEl = mk(grp, "div", "weaponRiderList");
      for (const trig of rxList) {
       renderTriggerRow(listEl, trig, pNow, sNow, {
        mode: "execute",
        kind: "reaction",
        phaseLabel: "Check reaction",
        actionLabel: "Use",
        isApplied: flowState.appliedPostTriggerIds.has(trig.id) || flowState.committedPreTriggerIds.has(trig.id),
        onExecute: executePostTrigger
       });
      }
     }
    }
   }

   if (canUndoSurface && flowState.undoCount > 0) {
    const undoBtn = mk(actions, "button", "", "Undo");
    undoBtn.type = "button";
    undoBtn.id = "checkRollUndoBtn";
    undoBtn.addEventListener("click", () => {
     const popped = popUndoEntry();
     if (popped?.kind === "contestedOutcome") {
      flowState.step = popped.skipped ? "prepare" : "roll";
     }
     renderStep();
    });
   }

   const againBtn = mk(actions, "button", "", "Roll again");
   againBtn.type = "button";
   againBtn.id = "checkRollAgainBtn";
   againBtn.addEventListener("click", () => {
    flowState.step = "prepare";
    flowState.outcome = "";
    flowState.contestedOutcome = "";
    flowState.contestedCommitted = false;
    flowState.contestedResult = null;
    flowState.stagedPreTriggerIds.clear();
    flowState.committedPreTriggerIds.clear();
    flowState.committedPreTriggerNames = [];
    flowState.stagedCastablePowerIds.clear();
    flowState.castablePowerChoices.clear();
    flowState.committedCastablePowerNames = [];
    flowState.stagedCheckGrantIds.clear();
    flowState.committedCheckGrantNames = [];
    flowState.stagedConsumableBonusIds.clear();
    flowState.committedConsumableBonuses = [];
    flowState.committedInspiration = false;
    flowState.appliedPostTriggerIds.clear();
    flowState.appliedPostTriggerLabels = [];
    flowState.undoCount = 0;
    flowState.undoStack = [];
    renderStep();
   });

   const doneBtn = mk(actions, "button", "restPrimary", "Done");
   doneBtn.type = "button";
   doneBtn.id = "checkRollDoneBtn";
   doneBtn.addEventListener("click", () => dialog.close());
   return;
  }

  // Step 2: Resolve (Succeeded / Failed + Post-Roll Triggers + Undo)
  const pane = mk(body, "div", "weaponStepPane");
  pane.dataset.checkStepPane = "result";

  const formulaHost = mk(pane, "div", "weaponAttackFormula");
  formulaHost.id = "checkRollResultFormula";
  formulaHost.dataset.checkFormula = "true";
  renderCheckFormulaInto(formulaHost, proj);

  const summaryBar = mk(pane, "div", "weaponQuickToggles row wrap");
  const modeTag = mk(summaryBar, "span", "weaponRollModeTag" + (rollView.tone ? (" is-" + rollView.tone) : ""), rollView.label);
  modeTag.dataset.checkRollMode = rollView.tone || "straight";
  if (proj?.needLabel) {
   const np = mk(summaryBar, "span", "actionReqPill" + (/^Impossible/i.test(proj.needLabel) ? " is-weapon-unusable" : ""), proj.needLabel);
   np.dataset.checkNeedLabel = "true";
  }
  if (proj?.activeRollFloor?.pillLabel) {
   const fp = mk(summaryBar, "span", "actionReqPill", proj.activeRollFloor.pillLabel);
   fp.dataset.checkRollFloor = "true";
  }
  for (const name of [...flowState.committedPreTriggerNames, ...flowState.committedCastablePowerNames, ...flowState.committedCheckGrantNames]) {
   mk(summaryBar, "span", "weaponRiderStatePill is-included", name);
  }
  for (const cb of flowState.committedConsumableBonuses) {
   const labelTxt = (cb.label || cb.effectName) + (cb.bonusDisplay ? (" " + cb.bonusDisplay) : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : "");
   mk(summaryBar, "span", "weaponRiderStatePill is-included", labelTxt);
  }

  const outSection = mk(pane, "div", "weaponOutcomeSection");
  mk(outSection, "span", "weaponModeLabel", "Ability check result");
  const outGroup = mk(outSection, "div", "weaponOutcomeGroup");
  outGroup.setAttribute("role", "group");
  outGroup.setAttribute("aria-label", "Ability check result");
  for (const choice of [{ id: "succeeded", label: "Succeeded", cls: "weaponOutcomeBtn" }, { id: "failed", label: "Failed", cls: "weaponOutcomeBtn is-miss" }]) {
   const btn = mk(outGroup, "button", choice.cls, choice.label);
   btn.type = "button";
   btn.dataset.checkOutcome = choice.id;
   btn.setAttribute("aria-pressed", String(flowState.outcome === choice.id));
   btn.addEventListener("click", () => {
    flowState.outcome = choice.id;
    renderStep();
   });
  }

  const postWrap = mk(pane, "section", "weaponRiderSection");
  postWrap.id = "checkRollPostTriggers";
  postWrap.setAttribute("aria-label", "Post-roll check triggers");

  if (!flowState.outcome) {
   mk(postWrap, "p", "muted weaponResultHint", "Select Succeeded or Failed above to resolve rerolls, failed-check triggers, and reactions.");
  } else if (flowState.outcome === "succeeded") {
   mk(postWrap, "p", "muted weaponResultHint", "Check succeeded \u2014 no recovery triggers needed.");
  } else {
   const executePostTrigger = trig => {
    if (!allowMutation) return;
    const chLabels = _selectedChoiceLabelsForTrigger(trig, pNow, sNow, flowState.triggerChoiceSelections);
    const displayName = chLabels.length ? (trig.name + " [" + chLabels.join(", ") + "]") : trig.name;
    mutateSurface("Used " + displayName + " (" + modalTitle + ")", next => {
     _applySaveTriggerSpend(next, pNow, trig);
    });
    flowState.appliedPostTriggerIds.add(trig.id);
    const prevPostLabels = flowState.appliedPostTriggerLabels.slice();
    if (displayName && !flowState.appliedPostTriggerLabels.includes(displayName)) {
     flowState.appliedPostTriggerLabels.push(displayName);
    }
    flowState.undoCount += 1;
    flowState.undoStack.push({ kind: "postTrigger", id: trig.id, prevPostLabels });
    renderStep();
   };

   let renderedAny = false;
   const postList = ctx?.postRollTriggers || [];
   const _normKey = s => (typeof normalizeName === "function" ? normalizeName(s || "") : String(s || "").trim().toLowerCase());
   const renderedTrigNames = new Set(postList.map(t => _normKey(t?.name)).filter(Boolean));
   const rerolls = (ctx?.rerollRules || []).filter(rr => !renderedTrigNames.has(_normKey(rr?.featureName)));
   if (postList.length > 0 || rerolls.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "postRoll";
    mk(grp, "div", "weaponRiderSubhead", "Rerolls & Failed-Check Triggers");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of postList) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "postRoll",
      phaseLabel: "Failed-check trigger",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id),
      onExecute: executePostTrigger
     });
    }
    for (const rr of rerolls) {
     renderPassiveCueRow(listEl, rr, pNow, sNow, "Check reroll rule");
    }
   }

   const rxList = (ctx?.reactionTriggers || []).filter(t => {
    const isPreOnly = Boolean(t.isPreRoll && !(Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onFailedCheck")));
    return !isPreOnly;
   });
   if (rxList.length > 0) {
    renderedAny = true;
    const grp = mk(postWrap, "div", "weaponRiderGroup");
    grp.dataset.riderGroup = "reaction";
    mk(grp, "div", "weaponRiderSubhead", "Check Reactions");
    const listEl = mk(grp, "div", "weaponRiderList");
    for (const trig of rxList) {
     renderTriggerRow(listEl, trig, pNow, sNow, {
      mode: "execute",
      kind: "reaction",
      phaseLabel: "Check reaction",
      actionLabel: "Use",
      isApplied: flowState.appliedPostTriggerIds.has(trig.id) || flowState.committedPreTriggerIds.has(trig.id),
      onExecute: executePostTrigger
     });
    }
   }

   if (!renderedAny) {
    mk(postWrap, "p", "muted weaponResultHint", "No failed-check triggers, rerolls, or reactions available for this check.");
   }
  }

  renderAdjustDisclosure(pane, pNow, sNow);

  if (canUndoSurface && flowState.undoCount > 0) {
   const undoBtn = mk(actions, "button", "", "Undo");
   undoBtn.type = "button";
   undoBtn.id = "checkRollUndoBtn";
   undoBtn.addEventListener("click", () => {
    popUndoEntry();
    renderStep();
   });
  }

  const againBtn = mk(actions, "button", "", "Roll again");
  againBtn.type = "button";
  againBtn.id = "checkRollAgainBtn";
  againBtn.addEventListener("click", () => {
   flowState.step = "prepare";
   flowState.outcome = "";
   flowState.stagedPreTriggerIds.clear();
   flowState.committedPreTriggerIds.clear();
   flowState.committedPreTriggerNames = [];
   flowState.stagedCastablePowerIds.clear();
   flowState.castablePowerChoices.clear();
   flowState.committedCastablePowerNames = [];
   flowState.stagedCheckGrantIds.clear();
   flowState.committedCheckGrantNames = [];
   flowState.stagedConsumableBonusIds.clear();
   flowState.committedConsumableBonuses = [];
   flowState.committedInspiration = false;
   flowState.committedTurnSlot = false;
   flowState.appliedPostTriggerIds.clear();
   flowState.appliedPostTriggerLabels = [];
   flowState.undoCount = 0;
   flowState.undoStack = [];
   renderStep();
  });

  const doneBtn = mk(actions, "button", "restPrimary", "Done");
  doneBtn.type = "button";
  doneBtn.id = "checkRollDoneBtn";
  doneBtn.addEventListener("click", () => dialog.close());
 };

 form.addEventListener("submit", event => {
  event.preventDefault();
  if (flowState.step !== "prepare") {
   dialog.close();
   return;
  }
  const actor = getLiveActor();
  if (!actor) return;
  const proj = computeProjection(actor.profile, actor.session);
  commitPreRoll(actor.profile, actor.session, proj?.context || null, proj);
  flowState.step = isContested ? "roll" : "result";
  flowState.outcome = "";
  renderStep();
 });

 renderStep();
 dialog.showModal();
 if (typeof projectCheckRollMath !== "function") {
  ensureTurnEconomyLoaded().then(() => {
   if (dialog.open) renderStep();
  }).catch(() => {});
 }
}


/* ---------- Pass M7p.60c2: Play Surface triggerChoices & secondaryTarget Choice-Dialog Parity ---------- */

function resolveTriggerChoiceDisplayText(rawText, profile, session) {
 const s = String(rawText ?? "");
 if (!s || !s.includes("{")) return s;
 try {
   const out = interpolateRuleTokens(s, profile || null, session || null);
   if (typeof out === "string") return out;
  } catch {}
 return s;
}

function _formatTriggerSecondaryTargetCue(secSpec, profile, session) {
 if (!secSpec || typeof secSpec !== "object") return "";
 const count = Math.max(1, Number(secSpec.count) || 1);
 const different = secSpec.differentTarget !== false;
 const targetPhrase = count > 1
  ? ("Up to " + count + (different ? " different creatures" : " creatures"))
  : ("1" + (different ? " different creature" : " creature"));
 const parts = [targetPhrase];
 if (Number(secSpec.rangeFeet) > 0) parts.push("within " + Number(secSpec.rangeFeet) + " ft");
 const rawFormula = secSpec.damageFormula != null ? String(secSpec.damageFormula).trim() : "";
 if (rawFormula) {
  const resolvedFormula = resolveTriggerChoiceDisplayText(rawFormula, profile, session).trim();
  const dmgType = String(secSpec.damageType || "").trim();
  if (resolvedFormula) {
   parts.push(resolvedFormula + (dmgType ? (" " + dmgType + " damage") : " damage"));
  }
 } else if (secSpec.repeatWeaponAttack) {
  parts.push("repeat weapon attack");
 } else if (secSpec.sameEffects) {
  parts.push("same effects");
 }
 if (secSpec.canTargetOriginal) {
  parts.push("can target original");
 }
 return parts.join(" · ");
}

function _formatTriggerSpeedPenaltyCue(rider) {
 const pen = Number(rider?.speedPenalty) || 0;
 if (pen <= 0) return "";
 const anchor = String(rider?.durationSpec?.anchor || "").trim();
 const durLabel = anchor === "startOfSourceNextTurn"
  ? " until start of your next turn"
  : (anchor === "endOfSourceNextTurn" ? " until end of your next turn" : "");
 return "\u2212" + pen + " ft speed" + durLabel;
}

function buildTriggerChoiceExecutionModel(grant, opts = {}) {
 const g = (grant && typeof grant === "object") ? grant : {};
 const ag = (g.grant && typeof g.grant === "object") ? g.grant : g;
 const profile = opts.profile || null;
 const session = opts.session || null;
 const title = String(opts.title || g.title || ag.name || g.name || "Trigger").trim();
 const tc = (ag.triggerChoices && typeof ag.triggerChoices === "object")
  ? ag.triggerChoices
  : ((g.triggerChoices && typeof g.triggerChoices === "object") ? g.triggerChoices : null);
 const rawOptions = Array.isArray(tc?.options) ? tc.options.filter(o => o && o.id) : [];
 const hasChoices = rawOptions.length > 0;
 const mode = String(tc?.mode || "single").trim().toLowerCase() === "multi" ? "multi" : "single";

 const options = rawOptions.map(opt => {
  const id = String(opt.id).trim();
  const label = resolveTriggerChoiceDisplayText(opt.label || id, profile, session);
  const summary = resolveTriggerChoiceDisplayText(opt.summary || "", profile, session);
  const secSpec = (opt.secondaryTarget && typeof opt.secondaryTarget === "object") ? opt.secondaryTarget : null;
  const riders = Array.isArray(opt.riders) ? opt.riders.filter(r => r && typeof r === "object") : [];
  const secondaryCue = secSpec ? _formatTriggerSecondaryTargetCue(secSpec, profile, session) : "";
  const speedCues = riders.map(_formatTriggerSpeedPenaltyCue).filter(Boolean);
  const cannotRetrigger = Boolean(secSpec?.cannotRetrigger);
  return {
   id,
   label,
   summary,
   secondaryTarget: secSpec,
   secondaryCue,
   riders,
   speedCues,
   cannotRetrigger,
   save: (opt.save && typeof opt.save === "object") ? opt.save : null,
   damage: opt.damage || null,
   toggleEffect: opt.toggleEffect || null,
   activeEffect: opt.activeEffect || null
  };
 });

 const validIds = new Set(options.map(o => o.id));
 const rawSelected = Array.isArray(opts.selectedIds) ? opts.selectedIds : [];
 const selectedIds = [];
 for (const id of rawSelected) {
  const clean = String(id || "").trim();
  if (clean && validIds.has(clean) && !selectedIds.includes(clean)) {
   selectedIds.push(clean);
   if (mode === "single") break;
  }
 }
 const selectedOptions = selectedIds.map(id => options.find(o => o.id === id)).filter(Boolean);

 const standaloneSec = (!hasChoices && ag.secondaryTarget && typeof ag.secondaryTarget === "object")
  ? ag.secondaryTarget
  : ((!hasChoices && g.secondaryTarget && typeof g.secondaryTarget === "object") ? g.secondaryTarget : null);

 const activeSecondarySpecs = [];
 const activeRiders = [];
 if (selectedOptions.length) {
  for (const opt of selectedOptions) {
   if (opt.secondaryTarget) activeSecondarySpecs.push(opt.secondaryTarget);
   if (opt.riders.length) activeRiders.push(...opt.riders);
  }
 } else if (!hasChoices) {
  if (standaloneSec) activeSecondarySpecs.push(standaloneSec);
  if (Array.isArray(ag.riders) && ag.riders.length) activeRiders.push(...ag.riders);
 }

 const rawSaveSpec = (selectedOptions.find(o => o.save && typeof o.save === "object")?.save)
  || (activeRiders.find(r => r?.save && typeof r.save === "object")?.save)
  || (ag.save && typeof ag.save === "object" ? ag.save : null)
  || (g.save && typeof g.save === "object" ? g.save : null);
 let saveSpec = null;
 if (rawSaveSpec) {
  const rawAb = String(rawSaveSpec.ability || "").trim();
  const abMap = {
   strength: "Strength", dexterity: "Dexterity", constitution: "Constitution",
   intelligence: "Intelligence", wisdom: "Wisdom", charisma: "Charisma"
  };
  const abLower = rawAb.toLowerCase();
  const canonAb = abMap[abLower] || Object.values(abMap).find(v => v.toLowerCase().startsWith(abLower) && abLower.length >= 3) || rawAb;
  let resolvedDc = Number.isFinite(Number(rawSaveSpec.dc)) && Number(rawSaveSpec.dc) > 0
   ? Math.trunc(Number(rawSaveSpec.dc))
   : null;
  if (resolvedDc === null) {
   const dcSrc = rawSaveSpec.dcFormula != null ? String(rawSaveSpec.dcFormula) : (typeof rawSaveSpec.dc === "string" ? rawSaveSpec.dc : "");
   if (dcSrc) {
    const dcInterp = resolveTriggerChoiceDisplayText(dcSrc, profile, session).trim();
    const dcNum = Number(dcInterp.replace(/^DC\s*/i, ""));
    if (Number.isFinite(dcNum) && dcNum > 0) resolvedDc = Math.trunc(dcNum);
   }
  }
  const seNorm = String(rawSaveSpec.saveEffect || "").trim().toLowerCase();
  saveSpec = {
   ability: canonAb,
   dc: resolvedDc,
   saveEffect: seNorm,
   halfOnSuccess: Boolean(rawSaveSpec.halfOnSuccess === true || seNorm === "half")
  };
 }

 const damageComponents = [];
 const _pushDmgSpec = dmg => {
  if (!dmg) return;
  let fTxt = "";
  let dType = "";
  if (typeof dmg === "string") {
   fTxt = resolveTriggerChoiceDisplayText(dmg, profile, session).trim();
  } else if (typeof dmg === "object") {
   dType = String(dmg.type || dmg.damageType || "").trim().toLowerCase();
   const rawF = dmg.formula ?? dmg.dice ?? dmg.damageFormula ?? "";
   const sCount = Number(dmg.count ?? dmg.diceCount);
   const sDie = Number(dmg.die ?? dmg.dieSize);
   const sBonus = Number(dmg.bonus ?? dmg.flat ?? 0);
   const hasStructDice = Number.isFinite(sCount) && sCount > 0 && Number.isFinite(sDie) && sDie > 0;
   const hasStructBonus = Number.isFinite(sBonus) && sBonus !== 0;
   if (rawF === "" && (hasStructDice || hasStructBonus)) {
    const c = hasStructDice ? Math.trunc(sCount) : 0;
    const d = hasStructDice ? Math.trunc(sDie) : 0;
    const b = Number.isFinite(sBonus) ? Math.trunc(sBonus) : 0;
    damageComponents.push({
     count: c,
     die: d,
     bonus: b,
     terms: (c > 0 && d > 0) ? [{ count: c, die: d }] : [],
     damageType: dType
    });
    return;
   }
   fTxt = rawF !== "" ? resolveTriggerChoiceDisplayText(String(rawF), profile, session).trim() : "";
  }
  if (!fTxt) return;
  try {
   const parsed = parseDiceFormula(fTxt, { allowSuffix: true });
   const finalType = dType || String(parsed.suffix || "").replace(/\bdamage\b/i, "").trim().toLowerCase();
   if (parsed.terms.length || parsed.bonus !== 0) {
    damageComponents.push({
     count: parsed.count,
     die: parsed.die,
     bonus: parsed.bonus,
     terms: parsed.terms,
     damageType: finalType
    });
   }
  } catch { /* ignore non-dice prose formulas */ }
 };
 if (selectedOptions.length) {
  for (const opt of selectedOptions) {
   if (opt.damage) _pushDmgSpec(opt.damage);
  }
 } else if (!hasChoices) {
  if (ag.damage) _pushDmgSpec(ag.damage);
  else if (g.damage) _pushDmgSpec(g.damage);
 }
 if (!damageComponents.length && ag.damage && !ag.damage.secondaryTargetOnly && selectedOptions.length) {
  _pushDmgSpec(ag.damage);
 }
 if (!damageComponents.length) {
  for (const sec of activeSecondarySpecs) {
   if (sec && sec.damageFormula) {
    _pushDmgSpec({ formula: sec.damageFormula, damageType: sec.damageType || "" });
   }
  }
 }

 const needsSaveOutcome = Boolean(
  activeRiders.some(r => {
   const t = String(r?.timing || "").trim().toLowerCase();
   return t === "onsave" || t === "onfailedsave";
  }) || (saveSpec && (saveSpec.ability || saveSpec.dc !== null))
 );
 const rawSaveOutcome = String(opts.saveOutcome || "").trim().toLowerCase();
 const saveOutcome = (rawSaveOutcome === "saved" || rawSaveOutcome === "failed") ? rawSaveOutcome : "";

 let disableReason = "";
 if (hasChoices && selectedIds.length === 0) {
  disableReason = "select an option first";
 } else if (needsSaveOutcome && !saveOutcome) {
  disableReason = "select Failed Save or Saved first";
 }

 const rawDmgTypes = Array.isArray(opts.context?.damageTypes) && opts.context.damageTypes.length
  ? opts.context.damageTypes
  : (Array.isArray(ag.triggerDamageTypes) && ag.triggerDamageTypes.length
   ? ag.triggerDamageTypes
   : (Array.isArray(g.triggerDamageTypes) ? g.triggerDamageTypes : []));
 const damageTypes = [...new Set(rawDmgTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean))];
 const cannotRetrigger = Boolean(
  opts.context?.cannotRetrigger ||
  activeSecondarySpecs.some(s => s && s.cannotRetrigger === true)
 );
 const cannotRetriggerNote = cannotRetrigger ? ("Cannot re-trigger " + title) : "";

 const secondaryCues = activeSecondarySpecs.map(s => _formatTriggerSecondaryTargetCue(s, profile, session)).filter(Boolean);
 const speedCues = activeRiders.map(_formatTriggerSpeedPenaltyCue).filter(Boolean);
 const matchedRiders = needsSaveOutcome && saveOutcome
  ? activeRiders.filter(r => {
   const t = String(r?.timing || "").trim().toLowerCase();
   if (t === "onsave") return saveOutcome === "saved";
   if (t === "onfailedsave") return saveOutcome === "failed";
   return true;
  })
  : activeRiders;

 const cadence = String(opts.cadence || g.cost?.cadence || ag.cost?.cadence || ag.cadence || g.cadence || "").trim();
 const grantKey = String(opts.grantKey || g.id || ag.id || normalizeName(ag.name || title)).trim();

 const detailParts = [];
 if (selectedOptions.length) {
  detailParts.push(selectedOptions.map(o => o.label).join(" + "));
 } else if (secondaryCues.length) {
  detailParts.push(secondaryCues[0]);
 }
 if (needsSaveOutcome && saveOutcome) {
  detailParts.push(saveOutcome === "saved" ? "Saved" : "Failed Save");
 }
 const toastSummary = detailParts.length ? (title + " · " + detailParts.join(" · ")) : ("Used " + title);

 const appliedEffects = [];
 for (const opt of selectedOptions) {
  const effSpec = opt.activeEffect || opt.toggleEffect;
  if (effSpec && effSpec.name) {
   appliedEffects.push({
    name: resolveTriggerChoiceDisplayText(effSpec.name, profile, session),
    note: resolveTriggerChoiceDisplayText(effSpec.note || opt.summary || opt.label, profile, session),
    durationSpec: effSpec.durationSpec || ag.durationSpec || null
   });
  }
 }

 return {
  title,
  hasChoices,
  mode,
  options,
  selectedIds,
  selectedOptions,
  standaloneSecondary: standaloneSec,
  activeSecondarySpecs,
  secondaryCues,
  speedCues,
  activeRiders,
  matchedRiders,
  saveSpec,
  damageComponents,
  needsSaveOutcome,
  saveOutcome,
  canConfirm: !disableReason,
  disableReason,
  damageTypes,
  cannotRetrigger,
  cannotRetriggerNote,
  cadence,
  grantKey,
  toastSummary,
  appliedEffects,
  executionContext: {
   damageTypes,
   cannotRetrigger
  }
 };
}

function applyTriggerChoiceCadenceAndEffectsPure(session, model, opts = {}) {
 if (!session || typeof session !== "object" || !model) return session;
 const normCad = String(model.cadence || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
 const gKey = String(model.grantKey || "").trim();
 if (session.playerCombat && session.playerCombat.active === true && gKey && normCad) {
  const te = session.playerCombat.turnEconomy || (session.playerCombat.turnEconomy = {});
  if (normCad === "onceperturn" || normCad === "1/turn" || normCad === "turn") {
   te.freeInterruptsUsedTurn = (te.freeInterruptsUsedTurn && typeof te.freeInterruptsUsedTurn === "object") ? te.freeInterruptsUsedTurn : {};
   te.freeInterruptsUsedTurn[gKey] = (Number(te.freeInterruptsUsedTurn[gKey]) || 0) + 1;
  } else if (normCad === "onceperround" || normCad === "1/round" || normCad === "round") {
   te.freeInterruptsUsedRound = (te.freeInterruptsUsedRound && typeof te.freeInterruptsUsedRound === "object") ? te.freeInterruptsUsedRound : {};
   te.freeInterruptsUsedRound[gKey] = (Number(te.freeInterruptsUsedRound[gKey]) || 0) + 1;
  }
 }
 const zone = String(opts.zone || "").trim().toLowerCase();
 if (session.playerCombat && session.playerCombat.active === true && (zone === "bonus" || zone === "reaction") && typeof spendPlayerCombatTurnSlotPure === "function") {
  try {
   spendPlayerCombatTurnSlotPure(session, opts.profile || null, zone === "bonus" ? "bonus" : "reaction");
  } catch {}
 }
 if (Array.isArray(model.appliedEffects) && model.appliedEffects.length) {
  session.effects = Array.isArray(session.effects) ? session.effects : [];
  for (const eff of model.appliedEffects) {
   if (!eff || !eff.name) continue;
   const normN = normalizeName(eff.name);
   if (!session.effects.some(e => normalizeName(e.name || "") === normN)) {
    session.effects.push(conditionEntry(eff.name, 1, false, {
     id: typeof newID === "function" ? newID() : ("tc_" + Date.now()),
     note: eff.note || model.title,
     persistent: false,
     ...(opts.agEffectMeta || {}),
     ...(eff.durationSpec ? { durationSpec: eff.durationSpec } : {})
    }));
   }
  }
 }
 return session;
}

function buildTriggerChoiceSaveResultModel(profile, session, model, opts = {}) {
 if (!model || typeof model !== "object") return null;
 const saveSpec = model.saveSpec || null;
 const zone = String(opts.zone || "").trim().toLowerCase();
 const stateChanges = [];
 if (Array.isArray(model.selectedOptions) && model.selectedOptions.length) {
  stateChanges.push({
   label: "Selected option",
   detail: model.selectedOptions.map(o => o.label).join(" + ")
  });
 }
 if (model.cadence) {
  const cadNorm = String(model.cadence).trim().toLowerCase().replace(/[\s_-]+/g, "");
  const cadLbl = formatCadenceLabel(model.cadence)
   || (cadNorm === "1/turn" || cadNorm === "turn" ? "Once per turn"
    : (cadNorm === "1/round" || cadNorm === "round" ? "Once per round" : String(model.cadence).trim()));
  if (cadLbl) stateChanges.push({ label: "Cadence", detail: cadLbl + " used" });
 }
 if (session?.playerCombat?.active === true && (zone === "bonus" || zone === "reaction")) {
  stateChanges.push({
   label: "Turn slot",
   detail: zone === "bonus" ? "Bonus Action spent" : "Reaction spent"
  });
 }
 const costLbl = String(opts.costLabel || "").trim();
 if (costLbl && costLbl.toLowerCase() !== "free") {
  stateChanges.push({ label: "Resource", detail: costLbl + " spent" });
 }
 if (Array.isArray(model.appliedEffects) && model.appliedEffects.length) {
  stateChanges.push({
   label: "Active effect",
   detail: model.appliedEffects.map(e => e.name).join(", ")
  });
 }
 if (model.cannotRetriggerNote) {
  stateChanges.push({ label: "Restriction", detail: model.cannotRetriggerNote });
 }
 if (Array.isArray(opts.extraStateChanges)) {
  for (const sc of opts.extraStateChanges) {
   if (sc && sc.label) stateChanges.push(sc);
  }
 }
 const ridersForModel = (model.activeRiders || []).map(r => {
  const noteTxt = r?.note ? resolveTriggerChoiceDisplayText(r.note, profile, session) : "";
  const speedCue = _formatTriggerSpeedPenaltyCue(r);
  return {
   timing: r?.timing || "",
   condition: r?.condition || "",
   speedPenalty: speedCue || "",
   note: noteTxt
  };
 });
 return buildSaveResolutionResultModel(profile, session, {
  perspective: "source",
  ability: saveSpec?.ability || "",
  dc: saveSpec?.dc ?? null,
  saveEffect: saveSpec?.saveEffect || "",
  halfOnSuccess: Boolean(saveSpec?.halfOnSuccess),
  outcome: model.saveOutcome || "failed",
  damageComponents: (Array.isArray(model.damageComponents) && model.damageComponents.length) ? model.damageComponents : null,
  riders: ridersForModel,
  secondaryTargets: Array.isArray(model.secondaryCues) ? model.secondaryCues : [],
  targetName: model.title,
  featureName: model.title,
  targetProfile: opts.targetProfile || null,
  targetSession: opts.targetSession || null,
  stateChanges
 });
}

function openAttackForgoDialogImpl(opts = {}) {
 const activeSurf = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
 const profile = opts.profile || activeSurf?.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
 const session = opts.session || activeSurf?.session || (typeof app !== "undefined" ? app?.character?.session : null);
 const afSpec = opts.attackForgo || null;
 const rawCounts = Array.isArray(opts.counts)
  ? opts.counts.map(n => Math.max(1, Math.trunc(Number(n) || 0))).filter(n => n >= 1)
  : [];
 const counts = Array.from(new Set(rawCounts)).sort((a, b) => a - b);
 if (!afSpec || !counts.length) return null;

 const title = String(opts.title || "Attack Sacrifice").trim();
 const movePer = Math.max(0, Number(opts.movePerAttackFeet ?? afSpec.movePerAttackFeet) || 10);
 const noOa = Boolean(opts.noOpportunityAttacks ?? afSpec.noOpportunityAttacks);
 const availAttacks = Math.max(counts[counts.length - 1], Math.trunc(Number(opts.availAttacks) || counts[counts.length - 1]));
 const gmExec = resolveGmExecuteContext(opts.gmExecuteContext ?? activeSurf?.hostAdapter?.gmExecuteContext);

 const { dialog, form, body, note, confirm } = createModalFrame(title, opts.trigger || null, { size: "reading" });
 confirm.type = "submit";
 if (typeof bindDialogPlaySurfaceContext === "function") {
  bindDialogPlaySurfaceContext(dialog, activeSurf);
 }
 dialog.dataset.attackForgoDialog = "true";

 const introParts = [
  "Choose how many attacks to forgo from your Attack action (" + availAttacks + " available)."
 ];
 if (noOa) introParts.push("Movement does not provoke opportunity attacks.");
 note(introParts.join(" "));

 const optionItems = counts.map(n => {
  const gain = n * movePer;
  const atkWord = n === 1 ? "attack" : "attacks";
  return {
   count: n,
   gain,
   label: "Forgo " + n + " " + atkWord + " (+" + gain + " ft)",
   summary: "−" + n + " " + atkWord + " · +" + gain + " ft" + (noOa ? " · No opportunity attacks" : ""),
   preview: "Forgo " + n + " " + atkWord + " during your Attack action to gain +" + gain + " ft of movement this turn" + (noOa ? " without provoking opportunity attacks." : ".")
  };
 });
 const byLabel = new Map(optionItems.map(it => [it.label, it]));
 let selectedCount = optionItems[0].count;

 const banner = appendText(body, "div", "");
 banner.className = "formulaBanner";
 banner.dataset.attackForgoBanner = "true";
 const bannerRule = appendText(banner, "span", "");
 bannerRule.className = "formulaRule";
 const bannerEq = appendText(banner, "span", "");
 bannerEq.className = "formulaEq";

 const chipGroup = createChoiceChipGroup({
  options: optionItems.map(it => it.label),
  selected: [optionItems[0].label],
  multi: false,
  getLabel: lbl => lbl,
  getSummary: lbl => byLabel.get(lbl)?.summary || "",
  getPreview: lbl => byLabel.get(lbl)?.preview || "",
  onToggle: lbl => {
   const it = byLabel.get(lbl);
   if (!it) return;
   selectedCount = it.count;
   syncDialog();
  },
  profile,
  session
 });
 for (const btn of (chipGroup.buttons || [])) {
  const it = byLabel.get(btn.dataset.opt || "");
  if (it) btn.dataset.attackForgoCount = String(it.count);
 }
 body.append(chipGroup.element);

 const syncDialog = () => {
  const cur = optionItems.find(it => it.count === selectedCount) || optionItems[0];
  selectedCount = cur.count;
  chipGroup.sync([cur.label]);
  const atkWord = cur.count === 1 ? "Attack" : "Attacks";
  bannerRule.textContent = "−" + cur.count + " " + atkWord + (noOa ? " · No opportunity attacks" : "");
  bannerEq.textContent = "+" + cur.gain + " ft";
  confirm.textContent = "Forgo " + cur.count + " " + atkWord + " (+" + cur.gain + " ft)";
  confirm.disabled = false;
 };

 form.addEventListener("submit", ev => {
  ev.preventDefault();
  const cur = optionItems.find(it => it.count === selectedCount) || optionItems[0];
  dialog.close();
  if (gmExec && typeof gmExec.executeAttackForgo === "function") {
   gmExec.executeAttackForgo({
    attackForgo: afSpec,
    count: cur.count,
    movePerAttackFeet: movePer,
    noOpportunityAttacks: noOa,
    useBonusUpgrade: false,
    title
   });
   return;
  }
  const toast = title + " (−" + cur.count + " Atk · +" + cur.gain + " ft" + (noOa ? " · No opportunity attacks" : "") + ")";
  const runUpdate = typeof opts.update === "function" ? opts.update : (typeof update === "function" ? update : null);
  if (runUpdate) {
   runUpdate(toast, (next, prof) => {
    if (!next.playerCombat?.active) return;
    consumePlayerCombatSlotIfActive(next, prof || profile, "attackForgo", {
     attackForgo: afSpec,
     count: cur.count,
     movePerAttackFeet: movePer,
     noOpportunityAttacks: noOa,
     useBonusUpgrade: false
    });
   });
  }
 });

 syncDialog();
 dialog.showModal();
 return dialog;
}

function openTriggerChoiceDialogImpl(opts = {}) {
 const activeSurf = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
 const getLiveActor = () => {
  if (typeof activeSurf?.hostAdapter?.getActor === "function") {
   const liveAdapt = activeSurf.hostAdapter.getActor();
   if (liveAdapt && liveAdapt.profile && liveAdapt.session) {
    return { profile: liveAdapt.profile, session: liveAdapt.session };
   }
  }
  if (activeSurf && activeSurf.profile && activeSurf.session) {
   return { profile: activeSurf.profile, session: activeSurf.session };
  }
  const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(opts.profile, opts.session) : null;
  if (live && live.profile && live.session) return live;
  const p = opts.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const s = opts.session || (typeof app !== "undefined" ? app?.character?.session : null);
  return { profile: p, session: s };
 };
 const initialActor = getLiveActor();
 const profile = initialActor.profile;
 const session = initialActor.session;
 const grant = opts.grant || opts.ag || null;
 if (!grant) return null;

 const baseModel = buildTriggerChoiceExecutionModel(grant, {
  profile,
  session,
  title: opts.title,
  cadence: opts.cadence,
  grantKey: opts.grantKey,
  context: opts.context
 });

 const { dialog, form, body, actions, cancel, confirm } = createModalFrame(baseModel.title, opts.trigger || null, { size: "reading" });
 confirm.type = "submit";
 if (typeof bindDialogPlaySurfaceContext === "function") {
  bindDialogPlaySurfaceContext(dialog, activeSurf);
 }
 dialog.dataset.triggerChoiceDialog = "true";
 dialog.dataset.triggerChoiceMode = baseModel.hasChoices ? baseModel.mode : "secondary";

 const canUndoSurface = typeof opts.undo === "function"
  ? true
  : (!activeSurf ? typeof undo === "function" : typeof activeSurf.hostAdapter?.undo === "function");
 const undoSurface = () => {
  if (typeof opts.undo === "function") return opts.undo();
  if (activeSurf) {
   return typeof activeSurf.hostAdapter?.undo === "function" ? activeSurf.hostAdapter.undo() : null;
  }
  return undo();
 };

 const mk = (parent, tag, cls, txt = "") => {
  const n = appendText(parent, tag, txt);
  if (cls) n.className = cls;
  return n;
 };

 const stepHost = mk(body, "div", "");
 stepHost.dataset.triggerStepHost = "true";
 stepHost.hidden = true;

 const choosePane = mk(body, "div", "weaponStepPane");
 choosePane.dataset.triggerStepPane = "choose";

 const introParts = [];
 if (baseModel.damageTypes.length) {
  introParts.push("Triggers on " + baseModel.damageTypes.join(" or ") + " damage");
 }
 if (baseModel.hasChoices) {
  introParts.push(baseModel.mode === "multi" ? "Select one or more options" : "Select one option");
 } else if (baseModel.standaloneSecondary) {
  introParts.push("Secondary target effect");
 }
 if (baseModel.cadence) {
  const cadLbl = formatCadenceLabel(baseModel.cadence);
  if (cadLbl) introParts.push(cadLbl);
 }
 if (introParts.length) {
  mk(choosePane, "p", "muted", introParts.join(" \u00b7 ") + ".");
 }

 const state = {
  step: "choose",
  selectedIds: [],
  saveOutcome: "",
  committedModel: null,
  committed: false
 };

 const optionById = new Map(baseModel.options.map(o => [o.id, o]));
 const optionByLabel = new Map(baseModel.options.map(o => [o.label, o]));
 let chipGroup = null;
 if (baseModel.hasChoices) {
  chipGroup = createChoiceChipGroup({
   options: baseModel.options.map(o => o.label),
   selected: state.selectedIds.map(id => optionById.get(id)?.label).filter(Boolean),
   multi: baseModel.mode === "multi",
   getLabel: lbl => lbl,
   getSummary: lbl => {
    const o = optionByLabel.get(lbl);
    if (!o) return "";
    return o.summary || o.secondaryCue || (o.speedCues && o.speedCues[0]) || "";
   },
   getPreview: lbl => {
    const o = optionByLabel.get(lbl);
    if (!o) return "";
    const lines = [];
    if (o.summary) lines.push(o.summary);
    if (o.secondaryCue) lines.push("Secondary target: " + o.secondaryCue + ".");
    if (o.speedCues.length) lines.push("Target penalty: " + o.speedCues.join("; ") + ".");
    if (o.cannotRetrigger) lines.push("Cannot re-trigger " + baseModel.title + ".");
    return lines.join("\n\n");
   },
   onToggle: lbl => {
    const o = optionByLabel.get(lbl);
    const id = o ? o.id : lbl;
    if (baseModel.mode === "multi") {
     const idx = state.selectedIds.indexOf(id);
     if (idx >= 0) state.selectedIds.splice(idx, 1);
     else state.selectedIds.push(id);
    } else {
     state.selectedIds = (state.selectedIds[0] === id) ? [] : [id];
    }
    state.saveOutcome = "";
    syncDialog();
   },
   profile,
   session
  });
  for (const btn of (chipGroup.buttons || [])) {
   const o = optionByLabel.get(btn.dataset.opt || "");
   if (o) btn.dataset.choiceId = o.id;
  }
  choosePane.append(chipGroup.element);
 }

 const cueStrip = mk(choosePane, "div", "weaponQuickToggles row wrap");
 cueStrip.dataset.triggerChoiceCues = "true";

 const saveOutcomeWrap = mk(choosePane, "div", "weaponQuickToggles row wrap");
 saveOutcomeWrap.dataset.triggerSaveOutcomeWrap = "true";
 saveOutcomeWrap.hidden = true;

 const resultPane = mk(body, "div", "weaponStepPane");
 resultPane.dataset.triggerStepPane = "result";
 resultPane.hidden = true;

 const handleUndoToChoose = () => {
  if (!state.committed || !canUndoSurface) return;
  undoSurface();
  state.committed = false;
  state.committedModel = null;
  state.step = "choose";
  syncDialog();
 };

 const _resolveTriggerCostLabel = () => {
  const direct = String(opts.costLabel || opts.grant?.costLabel || opts.ag?.costLabel || "").trim();
  if (direct) return direct;
  const cObj = opts.ag?.cost || opts.grant?.cost || null;
  if (cObj && typeof cObj === "object") {
   const amt = Math.max(1, Number(cObj.amount) || 1);
   const pool = String(cObj.pool || "").trim().toLowerCase();
   if (pool === "force") return amt + (amt === 1 ? " Force Point" : " Force Points");
   if (pool === "tech") return amt + (amt === 1 ? " Tech Point" : " Tech Points");
   if (pool === "focus") return amt + (amt === 1 ? " Focus Point" : " Focus Points");
   if (cObj.resourceId) return amt + (amt === 1 ? " Use" : " Uses");
  }
  return "";
 };

 const renderResultPane = (pNow, sNow, committedModel) => {
  resultPane.replaceChildren();
  const resModel = buildTriggerChoiceSaveResultModel(pNow, sNow, committedModel, {
   zone: opts.zone,
   costLabel: _resolveTriggerCostLabel(),
   targetProfile: opts.targetProfile || null,
   targetSession: opts.targetSession || null
  });
  if (!resModel) return;

  const refStrip = mk(resultPane, "div", "weaponResultSummary");
  refStrip.id = "triggerChoiceResultSummary";
  refStrip.dataset.triggerResultSummary = "true";
  refStrip.setAttribute("aria-live", "polite");
  const addCell = (key, label, value, valCls = "weaponResultValue") => {
   const c = mk(refStrip, "div", "weaponResultCell");
   c.dataset.resultCell = key;
   mk(c, "span", "weaponResultLabel", label);
   mk(c, "strong", valCls, value);
  };

  addCell("outcome", "Outcome", resModel.outcomeLabel, "weaponResultValue" + (resModel.outcome === "success" ? " is-miss" : ""));

  const dcParts = [];
  if (resModel.saveMath.effectiveDc !== null) dcParts.push("DC " + resModel.saveMath.effectiveDc);
  if (resModel.ability) dcParts.push(resModel.ability);
  if (resModel.saveMath.displayTotal) dcParts.push(resModel.saveMath.displayTotal);
  if (resModel.saveMath.needLabel) dcParts.push(resModel.saveMath.needLabel);
  if (dcParts.length > 0) {
   addCell("saveMath", resModel.saveMath.effectiveDc !== null ? "Save DC & Math" : "Save Math", dcParts.join(" \u00b7 "));
  }

  if (resModel.damage.hasDamage) {
   const dmgParts = [];
   if (resModel.damage.effectiveAmount !== null) {
    dmgParts.push(String(resModel.damage.effectiveAmount) + " damage");
   } else if (resModel.damage.effectiveNotation) {
    dmgParts.push(resModel.damage.effectiveNotation);
   }
   if (resModel.damage.baseNotation && resModel.damage.baseNotation !== resModel.damage.effectiveNotation && !String(resModel.damage.effectiveNotation || "").includes(resModel.damage.baseNotation)) {
    dmgParts.push("of " + resModel.damage.baseNotation);
   }
   if (resModel.damage.multiplierLabel) dmgParts.push(resModel.damage.multiplierLabel);
   if (resModel.damage.evasion?.applied && resModel.damage.evasion.note) dmgParts.push(resModel.damage.evasion.note);
   addCell("damage", "Damage", dmgParts.join(" \u00b7 "), "weaponResultValue" + (resModel.damage.multiplier === 0 ? " is-miss" : ""));
  }

  const effectsSec = mk(resultPane, "section", "weaponRiderSection");
  effectsSec.id = "triggerChoiceEffects";
  effectsSec.setAttribute("aria-label", "Save resolution effects");
  let renderedAny = false;

  const riderLines = [
   ...resModel.riders.conditions.map(c => "Condition: " + c),
   ...resModel.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
   ...resModel.riders.secondaryTargets.map(st => "Secondary target: " + (typeof st === "string" ? st : (st.label || st.summary || String(st)))),
   ...resModel.riders.notes
  ];
  if (riderLines.length > 0) {
   renderedAny = true;
   const remWrap = mk(effectsSec, "div", "weaponRiderGroup");
   mk(remWrap, "div", "weaponRiderSubhead", "Save Effects");
   for (const line of riderLines) mk(remWrap, "p", "weaponRiderSummary", line);
  }

  const extraGrants = (resModel.grants?.all || []).filter(g => g && (g.name || g.featureName || g.title));
  if (extraGrants.length > 0) {
   renderedAny = true;
   const grp = mk(effectsSec, "div", "weaponRiderGroup");
   grp.dataset.riderGroup = "applicableGrants";
   mk(grp, "div", "weaponRiderSubhead", "Applicable Grants");
   const listEl = mk(grp, "div", "weaponRiderList");
   for (const g of extraGrants) {
    const row = mk(listEl, "div", "weaponRiderRow");
    const main = mk(row, "div", "weaponRiderMain");
    const head = mk(main, "div", "weaponRiderHead");
    const gTitle = g.name || g.featureName || g.title || "Grant";
    const tBtn = mk(head, "button", "ruleLink weaponRiderTitle", gTitle);
    tBtn.type = "button";
    tBtn.addEventListener("click", ev => {
     const src = g.source || { kind: "feature", name: gTitle };
     if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
     showInfo(gTitle, [["Context", "Save outcome grant"]], g.summary || "");
    });
    if (g.summary) {
     mk(main, "div", "weaponRiderSummary", resolveTriggerChoiceDisplayText(g.summary, pNow, sNow));
    }
   }
  }

  if (!renderedAny) {
   mk(effectsSec, "p", "muted weaponResultHint", "No additional save effects or downstream grants apply for this outcome.");
  }

  if (resModel.stateChanges.length > 0) {
   const chSec = mk(resultPane, "section", "weaponRiderSection");
   chSec.id = "triggerChoiceStateChanges";
   chSec.dataset.triggerStateChanges = "true";
   chSec.setAttribute("aria-label", "Itemized state changes");
   const chWrap = mk(chSec, "div", "weaponRiderGroup");
   mk(chWrap, "div", "weaponRiderSubhead", "State Changes");
   for (const sc of resModel.stateChanges) {
    const txt = sc.detail ? (sc.label + ": " + sc.detail) : sc.label;
    mk(chWrap, "p", "weaponRiderSummary", txt);
   }
  }
 };

 const syncDialog = () => {
  const actorNow = getLiveActor();
  const pNow = actorNow.profile || profile;
  const sNow = actorNow.session || session;

  if (state.step === "result" && state.committedModel) {
   dialog.dataset.triggerStep = "result";
   stepHost.replaceChildren();
   stepHost.hidden = false;
   stepHost.append(createStepBreadcrumbs([
    { id: "choose", label: "Choose & Outcome", status: "completed" },
    { id: "result", label: "Resolve Result", status: "active" }
   ], {
    onBack: canUndoSurface ? handleUndoToChoose : null,
    onSelect: stepId => {
     if (stepId === "choose" && canUndoSurface) handleUndoToChoose();
    }
   }));

   choosePane.hidden = true;
   resultPane.hidden = false;
   renderResultPane(pNow, sNow, state.committedModel);

   actions.replaceChildren();
   if (canUndoSurface && state.committed) {
    const undoBtn = mk(actions, "button", "", "Undo");
    undoBtn.type = "button";
    undoBtn.id = "triggerChoiceUndoBtn";
    undoBtn.addEventListener("click", handleUndoToChoose);
   }
   const doneBtn = mk(actions, "button", "restPrimary", "Done");
   doneBtn.type = "button";
   doneBtn.id = "triggerChoiceDoneBtn";
   doneBtn.addEventListener("click", () => dialog.close());
   return state.committedModel;
  }

  dialog.dataset.triggerStep = "choose";
  const model = buildTriggerChoiceExecutionModel(grant, {
   profile: pNow,
   session: sNow,
   title: opts.title,
   selectedIds: state.selectedIds,
   saveOutcome: state.saveOutcome,
   cadence: opts.cadence,
   grantKey: opts.grantKey,
   context: opts.context
  });

  stepHost.replaceChildren();
  if (model.needsSaveOutcome) {
   stepHost.hidden = false;
   stepHost.append(createStepBreadcrumbs([
    { id: "choose", label: "Choose & Outcome", status: "active" },
    { id: "result", label: "Resolve Result", status: "upcoming" }
   ]));
  } else {
   stepHost.hidden = true;
  }

  choosePane.hidden = false;
  resultPane.hidden = true;

  if (chipGroup) chipGroup.sync(model.selectedIds.map(id => optionById.get(id)?.label).filter(Boolean));

  cueStrip.replaceChildren();
  const addCue = (text, extraClass = "") => {
   const pill = appendText(cueStrip, "span", text);
   pill.className = "actionReqPill" + (extraClass ? (" " + extraClass) : "");
   return pill;
  };
  for (const sc of model.secondaryCues) {
   const p = addCue(sc);
   p.dataset.triggerSecondaryCue = "true";
  }
  for (const sp of model.speedCues) {
   const p = addCue(sp);
   p.dataset.triggerSpeedCue = "true";
  }
  if (model.cannotRetriggerNote) {
   const p = addCue(model.cannotRetriggerNote);
   p.dataset.triggerCannotRetrigger = "true";
  }
  if (!cueStrip.childNodes.length && !model.hasChoices && baseModel.title) {
   const sumTxt = resolveTriggerChoiceDisplayText(opts.ag?.summary || grant?.summary || "", pNow, sNow);
   if (sumTxt) appendText(cueStrip, "p", sumTxt).className = "muted";
  }
  cueStrip.hidden = cueStrip.childNodes.length === 0;

  saveOutcomeWrap.replaceChildren();
  if (model.needsSaveOutcome) {
   saveOutcomeWrap.hidden = false;
   const lbl = appendText(saveOutcomeWrap, "span", "Target save:");
   lbl.className = "muted";
   for (const [val, txt] of [["failed", "Failed Save"], ["saved", "Saved"]]) {
    const b = appendText(saveOutcomeWrap, "button", txt);
    b.type = "button";
    b.className = "swPropChip";
    b.dataset.triggerSaveOutcome = val;
    b.setAttribute("aria-pressed", String(state.saveOutcome === val));
    b.addEventListener("click", () => {
     state.saveOutcome = (state.saveOutcome === val) ? "" : val;
     syncDialog();
    });
   }
  } else {
   saveOutcomeWrap.hidden = true;
  }

  actions.replaceChildren(cancel, confirm);
  confirm.textContent = "Use " + model.title;
  confirm.disabled = !model.canConfirm;
  if (!model.canConfirm && model.disableReason) {
   confirm.setAttribute("aria-label", "Use " + model.title + " (" + model.disableReason + ")");
  } else {
   confirm.removeAttribute("aria-label");
  }
  return model;
 };

 form.addEventListener("submit", ev => {
  ev.preventDefault();
  if (state.step === "result") {
   dialog.close();
   return;
  }
  const actorNow = getLiveActor();
  const pNow = actorNow.profile || profile;
  const sNow = actorNow.session || session;
  const model = buildTriggerChoiceExecutionModel(grant, {
   profile: pNow,
   session: sNow,
   title: opts.title,
   selectedIds: state.selectedIds,
   saveOutcome: state.saveOutcome,
   cadence: opts.cadence,
   grantKey: opts.grantKey,
   context: opts.context
  });
  if (!model.canConfirm) return;

  const mutateFn = (label, fn) => {
   if (typeof opts.update === "function") return opts.update(label, fn);
   if (activeSurf && typeof activeSurf.mutate === "function") return activeSurf.mutate(label, fn);
   return update(label, fn);
  };

  mutateFn(model.toastSummary, (next, prof) => {
   if (typeof opts.spendFn === "function") {
    opts.spendFn(next, prof || pNow);
   }
   applyTriggerChoiceCadenceAndEffectsPure(next, model, {
    zone: opts.zone,
    profile: prof || pNow,
    agEffectMeta: opts.agEffectMeta
   });
  });

  if (typeof opts.onExecute === "function") {
   opts.onExecute({ model, context: model.executionContext });
  }
  if (!model.executionContext.cannotRetrigger) {
   runCrossFeatureTriggers(model.title, opts.trigger || null, model.executionContext);
  }

  if (model.needsSaveOutcome) {
   state.committed = true;
   state.committedModel = model;
   state.step = "result";
   syncDialog();
   return;
  }
  dialog.close();
 });

 syncDialog();
 dialog.showModal();
 return dialog;
}
// Pass M7p.51d: Lazy-delegated combat dialog implementations (preserving >= 700 KiB sync JS headroom)
function _agRefs() { const d = getElementById("actionGroupDialog"), bEl = getElementById("actionGroupBody"); return d && bEl ? { d, tEl: getElementById("actionGroupTitle"), bEl, cb: getElementById("actionGroupClose") } : null; }
function _agCard(headTitle, badges, summary, right, extraCls, data) {
const card = _agEl("div", "actionGroupOptionCard" + (extraCls ? " " + extraCls : ""));
if (data) {
for (const [k, v] of Object.entries(data)) if (v != null) card.dataset[k] = String(v);
}
card.appendChild(_agEl("div", "actionGroupOptionMain", null, [
_agEl("div", "actionGroupOptionHead", null, [headTitle, _agEl("div", "actionGroupOptionBadges", null, badges)]),
_agEl("div", "actionGroupOptionSummary", summary || "")
]));
if (right) card.appendChild(_agEl("div", "actionGroupOptionRight", null, Array.isArray(right) ? right : [right]));
return card;
}

function _agLive(fp, fs) {
const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(fp, fs) : null;
return { profile: live?.profile || fp || app.character?.profile || null, session: live?.session || fs || app.character?.session || null };
}

function _agRule(label, src, profile, session) {
if (src) {
const link = createRuleLink(label, src, { profile, session });
link.classList.add("actionGroupOptionTitle");
return link;
}
return _agEl("span", "actionGroupOptionTitle", label);
}

function _agTrigs(arr, profile, session, tag, rerender, dataKey) {
const list = _agEl("div", "actionGroupOptionList");
for (const tr of arr) {
const rem = Number(tr.linkedRes?.value) || 0;
const useBtn = tr.linkedRes?.id
? _agBtn("swActionUseBtn actionGroupOptionBtn", "Use", () => {
update((tr.sourceName || tr.label || "Trigger") + " used", n => {
n.spent[tr.linkedRes.id] = (n.spent[tr.linkedRes.id] || 0) + 1;
});
rerender();
}, rem <= 0)
: null;
list.appendChild(_agCard(
_agRule(tr.sourceName || tr.label || "Trigger", tr.source, profile, session),
[_agEl("span", "actionGroupSubPill", tag), tr.linkedRes ? _agEl("span", "actionCostPill" + (rem <= 0 ? " is-empty" : ""), tr.linkedRes.value + "/" + tr.linkedRes.max) : null],
tr.note || tr.prompt || "",
useBtn,
"",
{ [dataKey]: tr.sourceName || tr.label || "trigger" }
));
}
return list;
}

function _agShow(dialog, titleEl) {
if (!dialog.open && typeof dialog.showModal === "function") dialog.showModal();
if (titleEl && typeof titleEl.focus === "function") titleEl.focus({ preventScroll: true });
}

function _agRunWithTurnSlot(boundCtx, zone, fn) {
const spend = boundCtx?.hostAdapter?.setPendingTurnSlot && (zone === "action" || zone === "bonus" || zone === "reaction");
if (spend) boundCtx.hostAdapter.setPendingTurnSlot(zone);
try {
fn();
} finally {
if (spend && boundCtx.hostAdapter.clearPendingTurnSlot) {
Promise.resolve().then(() => boundCtx.hostAdapter.clearPendingTurnSlot());
}
}
}

function _agZoneKeyFromLabel(label) {
const s = String(label || "").toLowerCase();
if (s.includes("bonus")) return "bonus";
if (s.includes("reaction")) return "reaction";
if (s.includes("action")) return "action";
return "";
}

function openActionGroupDialogImpl(group, optionSpecs, opts = {}) {
const r = _agRefs(); if (!r) return; const { d, tEl, bEl, cb } = r;
const boundCtx = _agSetup(d, cb, opts.trigger, opts.surfaceCtx);
const slotExh = _agSlotExh(opts.trigger);
if (tEl) tEl.textContent = group.label || "Choose action";
bEl.replaceChildren();
const activeSpecs = (Array.isArray(group.activeGrants) ? group.activeGrants : (group.activeGrant ? [group.activeGrant] : [])).map(g => optionSpecs.find(s => s.ga.id === g.id)).filter(Boolean);
const activeSpec = activeSpecs[0] || null;
const stripKids = [_agEl("span", "actionGroupMetaPill", (opts.zoneLabel || "Action") + " · " + optionSpecs.length + " options" + (group.exclusive ? " · 1 active" : ""))];
if (group.sharedResource) {
const r = group.sharedResource, rem = Math.max(0, Number(r.value) || 0), max = Math.max(0, Number(r.max) || 0);
stripKids.push(_agEl("span", "actionCostPill actionGroupResPill" + (rem <= 0 ? " is-empty" : ""), (r.label || r.name || "Uses") + ": " + rem + "/" + max));
if (rem <= 0) {
const fb = optionSpecs.find(s => s.ga.usingFallbackCost && s.ga.fallbackCost);
if (fb) stripKids.push(_agEl("span", "actionCostPill actionGroupResPill is-fallback" + (!fb.ga.fallbackAffordable ? " is-empty" : ""), "Fallback: " + _formatFallbackCostBadge(fb.ga.fallbackCost) + " · " + fb.ga.fallbackPoolRem + "/" + fb.ga.fallbackPoolMax + " left"));
}
} else if (group.sharedPointCost) {
const sp = group.sharedPointCost, pl = sp.pool === "force" ? "Force" : (sp.pool === "tech" ? "Tech" : "Focus");
stripKids.push(_agEl("span", "actionCostPill actionGroupResPill" + (sp.remaining < sp.amount ? " is-empty" : ""), pl + ": " + sp.remaining + "/" + sp.max + " · Costs " + (sp.variable ? (sp.amount + "–" + sp.maxAmount) : sp.amount)));
}
if (activeSpecs.length === 1) {
stripKids.push(_agEl("div", "actionGroupActiveBar", null, [_agEl("span", "actionGroupActiveBarText", "Active: " + activeSpec.shortLabel), activeSpec.useHandler ? _agBtn("swActionUseBtn actionGroupEndBtn", "End", ev => { d.close(); activeSpec.useHandler(ev); }, false, "End " + activeSpec.title) : null]));
} else if (activeSpecs.length > 1) {
stripKids.push(_agEl("div", "actionGroupActiveBar", null, [_agEl("span", "actionGroupActiveBarText", "Active (" + activeSpecs.length + "): " + activeSpecs.map(s => s.shortLabel).join(", "))]));
}
bEl.appendChild(_agEl("div", "castStatusStrip actionGroupStatusStrip", null, stripKids));
const list = _agEl("div", "actionGroupOptionList");
for (const s of optionSpecs) {
const isA = Boolean(s.ga.active), dis = Boolean(s.disabled || (!isA && slotExh)), disT = s.disabled ? (s.disabledTitle || "") : (!isA ? slotExh : "");
const tb = _agBtn("ruleLink actionGroupOptionTitle", s.shortLabel || s.title, () => { if (typeof s.details === "function") s.details(); });
const bg = [
isA ? _agEl("span", "actionGroupActivePill", "Active") : null,
s.agDur ? _agEl("span", "actionGroupSubPill", s.agDur) : null,
!isA && s.ga.usingFallbackCost && s.ga.fallbackCost && Number(s.ga.fallbackCost.reducesMaxAmount) > 0 ? _agEl("span", "actionGroupSubPill is-fallback", "−" + s.ga.fallbackCost.reducesMaxAmount + " max " + _formatFallbackPoolShort(s.ga.fallbackCost.pool, s.ga.fallbackCost.reducesMaxAmount) + (s.ga.fallbackCost.reducesMaxUntil === "short" ? " (Short Rest)" : " (Long Rest)")) : null,
!group.sharedResource && s.linkedRes ? _agEl("span", "actionCostPill" + ((Number(s.linkedRes.value) || 0) <= 0 ? " is-empty" : ""), s.linkedRes.value + "/" + s.linkedRes.max) : (!group.sharedPointCost && s.hasPointCost ? _agEl("span", "actionCostPill" + (s.pointPoolRem < s.agCostAmt ? " is-empty" : ""), (s.hasVariablePointCost ? (s.agCostAmt + "–" + s.agCostMaxAmt) : s.agCostAmt) + (s.agCostPool === "force" ? " FP" : s.agCostPool === "tech" ? " TP" : " Focus")) : null)
];
const rt = [];
if (s.useHandler) {
const bl = isA ? "End" : (s.ga.usingFallbackCost && s.ga.fallbackCost ? _formatFallbackCostButtonLabel(s.ga.fallbackCost, s.isToggle ? "Activate" : "Use") : (group.exclusive && activeSpec ? "Switch" : (s.isToggle ? "Activate" : (s.useLabel || "Use"))));
const ab = _agBtn("swActionUseBtn actionGroupOptionBtn" + (isA ? " is-active-end" : " is-primary-choice"), bl, ev => {
if (dis) return;
d.close();
if (isA) s.useHandler(ev); else _agRunWithTurnSlot(boundCtx, group.zone, () => s.useHandler(ev));
}, dis, bl + " " + s.title);
if (s.isToggle) ab.setAttribute("aria-pressed", String(isA));
rt.push(ab);
}
if (dis && disT) rt.push(_agEl("span", "actionGroupOptionCue", disT));
list.appendChild(_agCard(tb, bg, s.displaySub || s.cleanSub || "", rt, (isA ? "is-active" : "") + (dis ? " is-disabled" : ""), { actionId: s.ga.id }));
}
bEl.appendChild(list);
_agShow(d, tEl);
}

function openSelfOrAllyActionPromptImpl({ title, ag, auraRad, linkedRes, hasPointCost, agCostPool, agCostAmt, interp, trigger, agEffectMeta, profile: optProfile, session: optSession }) {
const activeProfile = optProfile || app.character?.profile || null;
const activeSession = optSession || app.character?.session || null;
const { dialog, form, body, note, confirm } = createModalFrame(title, trigger || null);
const selfDesc = interp(ag.selfNote || ag.summary || ("Apply " + title + " to yourself."));
const allyDesc = interp(ag.allyNote || ag.summary || ("Apply " + title + " to an ally within " + auraRad + "."));
note("Choose target for " + title + ":");

const recModel = (activeProfile && activeSession && typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(activeProfile, activeSession, {
targetScope: ag.targetScope || "selfOrAllies"
})
: null;
const hasFlatHeal = ag.damage?.kind === "healing" && Number(ag.damage.flat) > 0 && !Number(ag.damage.diceCount);
const hasFlatTemp = ag.damage?.kind === "tempHP" && Number(ag.damage.flat) > 0 && !Number(ag.damage.diceCount);
const hasNonInstantDuration = Boolean(ag.durationSpec && ag.durationSpec.anchor && ag.durationSpec.anchor !== "instant" && ag.durationSpec.anchor !== "onUse");

if (recModel && recModel.hasCompanions && typeof renderAllyRecipientPicker === "function") {
let picker = null;
const descEl = _agEl("p", "muted");
descEl.style.marginTop = "8px";
const syncUi = () => {
const recs = picker ? picker.getSelectedRecipients() : [];
const onlySelf = recs.length === 1 && recs[0].kind === "self";
descEl.textContent = onlySelf ? selfDesc : allyDesc;
const lbl = recs.length && typeof formatAllyRecipientSelectionSummary === "function"
? formatAllyRecipientSelectionSummary(recs)
: "Target";
confirm.textContent = "Use (" + lbl + ")";
};
picker = renderAllyRecipientPicker(body, recModel, {
label: recModel.multiSelect ? "Recipients" : "Recipient",
externalLabel: "Other ally (" + auraRad + ")",
onChange: syncUi
});
body.append(descEl);
syncUi();
form.addEventListener("submit", ev => {
ev.preventDefault();
const selectedIds = picker.getSelectedIds();
const selectedRecs = picker.getSelectedRecipients();
dialog.close();
const targetTag = selectedRecs.length && typeof formatAllyRecipientSelectionSummary === "function"
? formatAllyRecipientSelectionSummary(selectedRecs)
: ("Ally · " + auraRad);
update("Used " + title + " (" + targetTag + ")", (next, prof) => {
if (linkedRes && linkedRes.id) {
next.spent = next.spent || {};
next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
}
if (hasPointCost && agCostAmt > 0) {
if (agCostPool === "force") spendForcePoints(next, agCostAmt);
else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
else if (agCostPool === "focus") { next.spent = next.spent || {}; next.spent.focus = (next.spent.focus || 0) + agCostAmt; }
}
const doSelf = selectedIds.includes("self");
const compIds = selectedIds.filter(id => id && id !== "self" && id !== "external");
let pcEf = null;
if (doSelf) {
if (hasFlatHeal) recoverHP(next, Number(ag.damage.flat), hitPointMaximum(prof || activeProfile, next));
if (hasFlatTemp) setSessionTempHp(next, Number(ag.damage.flat), { name: title, effectName: title });
if (ag.activeEffect?.name || hasNonInstantDuration) {
const eName = ag.activeEffect?.name || title;
pcEf = next.effects.find(e => normalizeName(e.name) === normalizeName(eName)) || null;
if (!pcEf) {
pcEf = conditionEntry(eName, 1, false, {
id: newID(),
note: selfDesc,
persistent: false,
...(agEffectMeta || {})
});
next.effects.push(pcEf);
}
pcEf.includesExternalAlly = selectedIds.includes("external");
}
}
if (compIds.length && Array.isArray(next.companions) && typeof applyAllyTargetedOutcomeToCompanion === "function") {
for (const cid of compIds) {
const comp = next.companions.find(c => String(c?.id) === String(cid));
if (!comp) continue;
const outcome = { ...(pcEf?.id ? { ownerEffectId: pcEf.id } : {}) };
if (hasFlatHeal) outcome.healAmount = Number(ag.damage.flat);
if (hasFlatTemp) {
outcome.tempHpAmount = Number(ag.damage.flat);
outcome.tempHpName = title;
outcome.tempHpEffectName = title;
}
if (ag.activeEffect?.name || hasNonInstantDuration) {
const eName = ag.activeEffect?.name || title;
outcome.effectEntry = conditionEntry(eName, 1, false, {
id: newID(),
note: allyDesc,
persistent: false,
...(agEffectMeta || {})
});
}
if (outcome.healAmount || outcome.tempHpAmount || outcome.effectEntry) {
applyAllyTargetedOutcomeToCompanion(comp, prof || activeProfile, next, outcome);
}
}
}
});
runCrossFeatureTriggers(title, trigger || null);
});
dialog.showModal();
return;
}

let chosenTarget = "self";
const targetRow = appendText(body, "div", "");
targetRow.className = "row wrap";
targetRow.style.marginTop = "8px";
const descEl = appendText(body, "p", selfDesc);
descEl.className = "muted";
descEl.style.marginTop = "8px";
const btns = [
["self", "Self"],
["allies", "Ally (" + auraRad + ")"]
].map(([val, lbl]) => {
const b = appendText(targetRow, "button", lbl);
b.type = "button";
b.className = "swPropChip";
b.setAttribute("aria-pressed", String(val === chosenTarget));
b.addEventListener("click", () => {
chosenTarget = val;
btns.forEach(([v, el]) => el.setAttribute("aria-pressed", String(v === chosenTarget)));
descEl.textContent = val === "allies" ? allyDesc : selfDesc;
confirm.textContent = "Use (" + (val === "allies" ? "Ally" : "Self") + ")";
});
return [val, b];
});
confirm.textContent = "Use (Self)";
form.addEventListener("submit", ev => {
ev.preventDefault();
dialog.close();
const targetTag = chosenTarget === "allies" ? ("Ally · " + auraRad) : "Self";
update("Used " + title + " (" + targetTag + ")", next => {
if (linkedRes && linkedRes.id) {
next.spent = next.spent || {};
next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + 1;
}
if (hasPointCost && agCostAmt > 0) {
if (agCostPool === "force") spendForcePoints(next, agCostAmt);
else if (agCostPool === "tech") spendTechPoints(next, agCostAmt);
else if (agCostPool === "focus") { next.spent = next.spent || {}; next.spent.focus = (next.spent.focus || 0) + agCostAmt; }
}
});
runCrossFeatureTriggers(title, trigger || null);
});
dialog.showModal();
}

// Shared WAP_TRIGGER_LABELS & formatWapSecondaryRollSummary live in application/turn-economy.js

function _formatFollowUpAttackCue(fuCtx) {
 if (!fuCtx) return "";
 const bits = ["Follow-up \u00b7 " + (fuCtx.sourceRiderName || "Attack")];
 if (fuCtx.kind === "rerollNewTarget") {
  bits.push("Different target" + (fuCtx.rangeFeet ? (" within " + fuCtx.rangeFeet + " ft") : ""));
 } else if (fuCtx.kind === "rerollSameTarget") {
  bits.push("Same target");
 } else if (fuCtx.targetConstraint) {
  bits.push(String(fuCtx.targetConstraint));
 }
 if (fuCtx.rollMode === "advantage") bits.push("Advantage");
 else if (fuCtx.rollMode === "disadvantage") bits.push("Disadvantage");
 if (fuCtx.attackBonusMod) bits.push((fuCtx.attackBonusMod > 0 ? "+" : "\u2212") + Math.abs(fuCtx.attackBonusMod) + " to hit");
 if (fuCtx.consumesBonusAction) bits.push("Bonus Action");
 if (fuCtx.consumesWeaponAmmo) bits.push("1 ammunition");
 return bits.join(" \u00b7 ");
}

function _applyFollowUpSpendInTx(next, prof, rider, spend, liveItem, curStats) {
 const ga = rider?.action || null;
 if (rider?.sourceKind === "maneuver") {
  const baseName = rider.source?.name || rider.name;
  const f4 = resolveManeuverFreeD4State(prof, next, baseName);
  const freeArg = f4.freeD4Fallback ? (f4.freeD4Source || true) : false;
  applyManeuverState(next, prof, baseName, 1, true, freeArg);
 } else {
  const linkedRes = ga?.linkedRes || null;
  const spends = Array.isArray(spend?.resourceSpends) ? spend.resourceSpends : [];
  if (linkedRes?.id && spends.length) {
   const amt = Math.max(1, Number(spends[0].amount) || 1);
   next.spent[linkedRes.id] = (next.spent[linkedRes.id] || 0) + amt;
  } else {
   for (const sp of spends) {
    const pool = String(sp?.pool || "").toLowerCase();
    const amt = Math.max(0, Number(sp?.amount) || 0);
    if (!amt) continue;
    if (pool === "force") spendForcePoints(next, amt);
    else if (pool === "tech") spendTechPoints(next, amt);
    else if (pool === "focus") next.spent.focus = (next.spent.focus || 0) + amt;
    else if (pool === "superiority") next.superiorityUsed = (next.superiorityUsed || 0) + amt;
    else if (pool === "hitdice") {
     for (let i = 0; i < amt; i++) spendAnyHitDie(next, prof);
    } else if (sp.resourceId) {
     next.spent[sp.resourceId] = (next.spent[sp.resourceId] || 0) + amt;
    }
   }
  }
 }
 if (spend?.bonusAction) _spendBonusActionForRider(next, rider);
 const cadenceGroup = String(spend?.sharedCadenceGroup || "").trim();
 if (cadenceGroup && next?.playerCombat?.active === true) {
  const teCad = next.playerCombat.turnEconomy || (next.playerCombat.turnEconomy = {});
  if (!Array.isArray(teCad.usedCadenceGroupsThisTurn)) teCad.usedCadenceGroupsThisTurn = [];
  if (!teCad.usedCadenceGroupsThisTurn.includes(cadenceGroup)) teCad.usedCadenceGroupsThisTurn.push(cadenceGroup);
 }
 const ammoCost = Number(spend?.ammoCost) || 0;
 if (ammoCost > 0 && liveItem && !liveItem.unarmed && !liveItem.conjured && !liveItem.isStatblockAttack) {
  const w = (next.equipped || []).find(g => g && g.id === liveItem.id && g.equipped);
  if (w && curStats?.reloadCap > 0) {
   const loaded = weaponLoadedShots(w, curStats.reloadCap, curStats.modalModeName);
   if (loaded != null && loaded > 0) {
    setWeaponLoadedShots(w, curStats.modalModeName, Math.max(0, loaded - ammoCost));
   }
  }
 }
}

function _clearFollowUpFlowState(target) {
 if (!target || typeof target !== "object") return;
 target.isFollowUpAttack = false;
 target.followUpDepth = 0;
 target.followUpContext = null;
 target.followUpOrigin = null;
 target.followUpSpend = null;
 target.rollMode = undefined;
 target.attackBonusMod = 0;
 target.isEnhancedShot = false;
}

function _copyFollowUpFlowState(target, srcState) {
 const scalarKeys = [
  "isFollowUpAttack", "followUpDepth", "followUpContext", "followUpOrigin", "followUpSpend",
  "step", "committed", "outcome", "includeKill", "postRiderSpent", "riderSpendAmounts",
  "deductPerShotAmmo", "tradeoffs", "isEnhancedShot", "spendInspiration", "contestOutcomes",
  "selectedActionUpgradeDamageType", "rollMode", "attackBonusMod"
 ];
 for (const k of scalarKeys) {
  if (k in srcState) target[k] = srcState[k];
 }
 for (const sk of WEAPON_ATTACK_FLOW_SET_KEYS) {
  if (srcState[sk] instanceof Set) target[sk] = new Set(srcState[sk]);
 }
}

function _renderFollowUpContextBanner(parent, fuCtx) {
 if (!fuCtx) return null;
 const banner = appendText(parent, "div", "");
 banner.className = "weaponCommitBanner";
 banner.setAttribute("role", "status");
 banner.dataset.followUpBanner = "true";
 banner.dataset.followUpKind = fuCtx.kind || "";
 appendText(banner, "span", _formatFollowUpAttackCue(fuCtx)).className = "weaponCommitText";
 return banner;
}

function _resolveDamageRidersForScopes(profile, session, scopes, baseCtx = {}) {
 if (typeof resolveDamageRiders !== "function") return { eligible: [], all: [] };
 const scopeList = Array.isArray(scopes) && scopes.length ? scopes : ["any"];
 const eligible = [];
 const all = [];
 const seenEligible = new Set();
 const seenAll = new Set();
 for (const scope of scopeList) {
  const res = resolveDamageRiders(profile, session, { ...baseCtx, scope });
  for (const r of (res?.all || [])) {
   const k = r?.canonicalKey || r?.id || normalizeName(r?.name || "");
   if (!k || seenAll.has(k)) continue;
   seenAll.add(k);
   all.push(r);
  }
  for (const r of (res?.eligible || [])) {
   const k = r?.canonicalKey || r?.id || normalizeName(r?.name || "");
   if (!k || seenEligible.has(k)) continue;
   seenEligible.add(k);
   eligible.push(r);
  }
 }
 return { eligible, all };
}

function _renderDamageRiderRows(parentEl, eligibleDrs, opts = {}) {
 if (!parentEl || !Array.isArray(eligibleDrs) || !eligibleDrs.length) return null;
 const {
  id = "",
  profile: pNow,
  session: sNow,
  selectedMap,
  optionsMap,
  isCrit = false,
  primaryDamageType = "",
  onToggleInclude,
  onToggleRemove,
  onAdjustPoints,
  onOptionChange,
  onError
 } = opts;
 const mkEl = (parent, tag, cls, txt) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt !== undefined && txt !== null) el.textContent = String(txt);
  parent.appendChild(el);
  return el;
 };
 const g = mkEl(parentEl, "div", "weaponRiderGroup");
 if (id) g.id = id;
 g.dataset.riderGroup = "damageTrigger";
 mkEl(g, "div", "weaponRiderSubhead", "Triggered on Damage");
 const l = mkEl(g, "div", "weaponRiderList");
 for (const dr of eligibleDrs) {
  const rKey = String(dr.canonicalKey || dr.id || normalizeName(dr.name || "")).trim();
  const tTitle = dr.title || dr.name || "Damage Rider";
  const selEntry = selectedMap.get(rKey) || null;
  const isIncluded = Boolean(selEntry);
  if (!optionsMap.has(rKey)) {
   optionsMap.set(rKey, {
    pointsSpent: Math.max(1, Math.trunc(Number(dr.cost?.amount) || 1)),
    chosenDamageType: Array.isArray(dr.damageTypeChoices) && dr.damageTypeChoices.length ? dr.damageTypeChoices[0] : "",
    extraFlatAmount: 0
   });
  }
  const optState = optionsMap.get(rKey);
  const isDisabled = !isIncluded && dr.available === false;
  const row = mkEl(l, "div", "weaponRiderRow" + (isIncluded ? " is-included" : (isDisabled ? " is-unavailable" : "")));
  row.dataset.damageRiderKey = rKey;
  row.dataset.damageTriggerKey = rKey;
  const m = mkEl(row, "div", "weaponRiderMain");
  const h = mkEl(m, "div", "weaponRiderHead");
  const tb = mkEl(h, "button", "ruleLink weaponRiderTitle", tTitle);
  tb.type = "button";
  tb.onclick = ev => {
   const src = dr.source || { kind: "feature", name: tTitle };
   if (openRuleElement(src, ev.currentTarget, { profile: pNow, session: sNow })) return;
   showInfo(tTitle, [["Trigger", "On damage"]], dr.summary || "");
  };
  const costParts = [];
  if (dr.cost?.pool) {
   const pName = String(dr.cost.pool).toLowerCase();
   const amt = optState.pointsSpent || Math.max(1, Math.trunc(Number(dr.cost.amount) || 1));
   if (pName === "force" || pName === "forcepoints") costParts.push(amt + " Force " + (amt === 1 ? "point" : "points"));
   else if (pName === "tech" || pName === "techpoints") costParts.push(amt + " Tech " + (amt === 1 ? "point" : "points"));
   else if (pName === "focus" || pName === "focuspoints") costParts.push(amt + " Focus " + (amt === 1 ? "point" : "points"));
   else if (pName === "superiority" || pName === "superioritydice") costParts.push(amt + " Superiority " + (amt === 1 ? "die" : "dice"));
   else if (dr.remaining != null && dr.max != null) costParts.push(amt + " use (" + dr.remaining + "/" + dr.max + " left)");
   else costParts.push(amt + " use");
  }
  if (dr.cadence === "oncePerTurn") costParts.push("1/turn");
  else if (dr.cadence === "oncePerRound") costParts.push("1/round");
  if (costParts.length) mkEl(h, "span", "weaponRiderCost" + (isDisabled ? " is-empty" : ""), costParts.join(" \u00b7 "));
  let drPreviewTxt = "";
  if (typeof computeSelectedDamageRiderModifiers === "function") {
   const pMod = computeSelectedDamageRiderModifiers(pNow, sNow, [{ rider: dr, pointsSpent: optState.pointsSpent, chosenDamageType: optState.chosenDamageType, extraFlatAmount: optState.extraFlatAmount }], { isCrit, primaryDamageType });
   if (pMod?.riderSummaries?.[0]?.notation) drPreviewTxt = "+" + pMod.riderSummaries[0].notation + (dr.doublesOnCrit ? " (doubles on critical hit)" : "");
  }
  const sumTxt = [drPreviewTxt, dr.summary || ""].filter(Boolean).join(" \u2014 ");
  if (sumTxt) mkEl(m, "div", "weaponRiderSummary", sumTxt);
  if (isDisabled) mkEl(m, "div", "weaponRiderReason", dr.disabledReason || "Unavailable");
  else if (dr.requirementCue) mkEl(m, "div", "muted", dr.requirementCue);
  if (Array.isArray(dr.damageTypeChoices) && dr.damageTypeChoices.length > 1) {
   const dtWrap = mkEl(m, "div", "weaponQuickToggles row wrap");
   dtWrap.setAttribute("role", "group");
   dtWrap.setAttribute("aria-label", tTitle + " damage type");
   dtWrap.dataset.damageRiderTypeGroup = rKey;
   for (const dtChoice of dr.damageTypeChoices) {
    const isChosen = String(optState.chosenDamageType || "").toLowerCase() === String(dtChoice).toLowerCase();
    const cBtn = mkEl(dtWrap, "button", "swPropChip", dtChoice.charAt(0).toUpperCase() + dtChoice.slice(1));
    cBtn.type = "button";
    cBtn.dataset.damageRiderTypeChoice = dtChoice;
    cBtn.setAttribute("aria-pressed", String(isChosen));
    cBtn.onclick = () => {
     optState.chosenDamageType = dtChoice;
     if (selEntry) selEntry.chosenDamageType = dtChoice;
     if (onOptionChange) onOptionChange(rKey, optState);
    };
   }
  }
  const isVarSpend = Boolean(dr.cost && ((dr.cost.maxAmount !== undefined && dr.cost.maxAmount !== null && dr.cost.maxAmount !== "") || dr.damage?.scaling?.mode === "perPointSpent"));
  if (isVarSpend) {
   let maxPts = Math.max(1, Math.trunc(Number(dr.cost.amount) || 1));
   if (dr.cost.maxAmount !== undefined && dr.cost.maxAmount !== null && dr.cost.maxAmount !== "") {
    const rawMax = (typeof dr.cost.maxAmount === "string" && /\{[^}]+\}/.test(dr.cost.maxAmount)) ? interpolateRuleTokens(dr.cost.maxAmount, pNow, sNow) : dr.cost.maxAmount;
    const parsedMax = Number(rawMax);
    if (Number.isFinite(parsedMax) && parsedMax >= 1) maxPts = Math.trunc(parsedMax);
   }
   if (maxPts > 1) {
    const spWrap = mkEl(m, "div", "weaponQuickToggles row wrap");
    spWrap.setAttribute("role", "group");
    spWrap.setAttribute("aria-label", tTitle + " spend amount");
    spWrap.dataset.damageRiderSpendGroup = rKey;
    for (let pts = 1; pts <= Math.min(maxPts, 6); pts++) {
     const isSelPts = optState.pointsSpent === pts;
     const pBtn = mkEl(spWrap, "button", "swPropChip", pts + (pts === 1 ? " point" : " points"));
     pBtn.type = "button";
     pBtn.dataset.damageRiderPoints = String(pts);
     pBtn.setAttribute("aria-pressed", String(isSelPts));
     pBtn.onclick = () => {
      if (optState.pointsSpent === pts) return;
      if (isIncluded && selEntry?.mutated && selEntry.receipt && onAdjustPoints) {
       onAdjustPoints(dr, rKey, tTitle, selEntry, optState, pts);
      } else {
       optState.pointsSpent = pts;
       if (selEntry) selEntry.pointsSpent = pts;
       if (onOptionChange) onOptionChange(rKey, optState);
      }
     };
    }
   }
  }
  if (dr.extraFlatPrompt) {
   const efWrap = mkEl(m, "div", "weaponQuickToggles row wrap");
   const efIn = mkEl(efWrap, "input", "searchInput");
   efIn.type = "number";
   efIn.min = "0";
   efIn.step = "1";
   efIn.placeholder = "Extra flat damage";
   efIn.setAttribute("aria-label", tTitle + " extra flat damage");
   efIn.dataset.damageRiderExtraFlat = rKey;
   efIn.value = optState.extraFlatAmount > 0 ? String(optState.extraFlatAmount) : "";
   efIn.onchange = () => {
    const v = Math.max(0, Math.trunc(Number(efIn.value) || 0));
    optState.extraFlatAmount = v;
    if (selEntry) selEntry.extraFlatAmount = v;
    if (onOptionChange) onOptionChange(rKey, optState);
   };
  }
  const b = mkEl(mkEl(row, "div", "weaponRiderActions"), "button", "weaponRiderActionBtn" + (isIncluded ? " is-included" : ""), isIncluded ? "Included" : "Include");
  b.type = "button";
  b.disabled = isDisabled;
  b.setAttribute("aria-pressed", String(isIncluded));
  b.setAttribute("aria-label", (isIncluded ? "Remove " : "Include ") + tTitle);
  b.onclick = () => {
   if (!isIncluded) {
    if (onToggleInclude) onToggleInclude(dr, rKey, tTitle, optState);
   } else {
    if (onToggleRemove) onToggleRemove(dr, rKey, tTitle, selEntry);
   }
  };
 }
 return g;
}

function _formatConsumedCrbSummaryItems(consumedList) {
 return (Array.isArray(consumedList) ? consumedList : []).map(item => {
  if (!item) return "";
  const lbl = item.label || item.effectName || "Bonus";
  const base = item.bonusDisplay ? (lbl + " (" + item.bonusDisplay + ")") : lbl;
  return item.endedConcentration ? (base + " · Concentration ended") : base;
 }).filter(Boolean);
}

function _renderConsumableRollBonusesSection(parent, crbItems, selectedIdSet, profile, session, opts = {}) {
 if (!parent || !Array.isArray(crbItems) || !crbItems.length) return null;
 const sec = document.createElement("section");
 sec.className = opts.sectionClass || "weaponRiderSection";
 if (opts.id) sec.id = opts.id;
 sec.setAttribute("aria-label", "Consumable roll bonuses");
 const grp = document.createElement("div");
 grp.className = "weaponRiderGroup";
 grp.dataset.riderGroup = "consumableRollBonuses";
 const sub = document.createElement("div");
 sub.className = "weaponRiderSubhead";
 sub.textContent = "Consumable Roll Bonuses";
 const listEl = document.createElement("div");
 listEl.className = "weaponRiderList";
 grp.append(sub, listEl);
 sec.append(grp);
 const rowAttr = opts.rowAttr || "consumableBonusRow";
 const btnAttr = opts.btnAttr || "consumableBonusId";
 for (const item of crbItems) {
  const itemId = String(item.id || "");
  const isIncluded = Boolean(selectedIdSet && selectedIdSet.has(itemId));
  const row = document.createElement("div");
  row.className = "weaponRiderRow" + (isIncluded ? " is-included" : "");
  row.dataset[rowAttr] = itemId;
  const main = document.createElement("div");
  main.className = "weaponRiderMain";
  const head = document.createElement("div");
  head.className = "weaponRiderHead";
  const titleText = item.label || item.effectName || "Bonus";
  const titleBtn = document.createElement("button");
  titleBtn.type = "button";
  titleBtn.className = "ruleLink weaponRiderTitle";
  titleBtn.textContent = titleText;
  titleBtn.addEventListener("click", ev => {
   const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
   if (openRuleElement(src, ev.currentTarget, { profile, session })) return;
   showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
  });
  head.append(titleBtn);
  if (isIncluded) {
   const stPill = document.createElement("span");
   stPill.className = "weaponRiderStatePill is-included";
   stPill.textContent = "Included";
   head.append(stPill);
  }
  if (item.bonusDisplay) {
   const costEl = document.createElement("span");
   costEl.className = "weaponRiderCost";
   costEl.textContent = item.bonusDisplay;
   head.append(costEl);
  }
  const cues = [];
  if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
  if (item.condition) cues.push(item.condition);
  if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
  const sumEl = document.createElement("div");
  sumEl.className = "weaponRiderSummary";
  sumEl.textContent = cues.join(" · ");
  main.append(head, sumEl);
  const actWrap = document.createElement("div");
  actWrap.className = "weaponRiderActions";
  const lbl = isIncluded ? "Included" : "Include";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : "");
  btn.textContent = lbl;
  btn.dataset[btnAttr] = itemId;
  btn.setAttribute("aria-pressed", String(isIncluded));
  btn.setAttribute("aria-label", lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : ""));
  btn.addEventListener("click", () => {
   if (typeof opts.onToggle === "function") opts.onToggle(itemId, item);
  });
  actWrap.append(btn);
  row.append(main, actWrap);
  listEl.append(row);
 }
 if (opts.beforeNode && opts.beforeNode.parentNode === parent) parent.insertBefore(sec, opts.beforeNode);
 else parent.append(sec);
 return sec;
}

function renderWeaponAttackCastFlowImpl(ctx) {
 const { adapter, profile, session, power, title, body, dialogEl, kind, powerType, role, stage, mountCastBreadcrumbs } = ctx;
 if (!castDraft) return;
 const makeFreshTxState = () => (typeof createWeaponAttackTransactionState === "function"
  ? createWeaponAttackTransactionState()
  : {
   committed: false, activeStep: "prepare", step1Snapshot: null, step2Snapshot: null, step3Snapshot: null,
   step1Mutations: 0, step2Mutations: 0, step3Mutations: 0, undoCount: 0, committedAttackCount: 0
  });
 if (!castDraft.weaponFlow || castDraft.weaponFlow.powerName !== power.name) {
  const baseFlow = createWeaponAttackModalFlowState({
   name: power.name, phase: "action", isCastFlow: true, threeStepFlow: true
  });
  castDraft.weaponFlow = {
   ...baseFlow,
   powerName: power.name,
   selectedWeaponKey: "",
   activeSecondaryTriggers: new Set(),
   selectedFec: new Set(),
   selectedOnCastModIds: new Set(),
   selectedCompanionBoostIds: new Set(),
   stagedConsumableBonusIds: new Set(),
   committedConsumableBonuses: [],
   bypassCastingFocus: false,
   usePowerSurge: false,
   castResult: null,
   onHitSaveOutcome: "",
   closingConfirmed: false,
   txState: makeFreshTxState(),
   step: "prepare"
  };
 }
 const st = castDraft.weaponFlow;
 if (!(st.postRollAdjustKeys instanceof Set)) st.postRollAdjustKeys = new Set();
 if (!(st.activeDamageGrantKeys instanceof Set)) st.activeDamageGrantKeys = new Set();
 if (!(st.selectedPostRollKeys instanceof Set)) st.selectedPostRollKeys = new Set();
 if (!(st.appliedPostRollKeys instanceof Set)) st.appliedPostRollKeys = new Set();
 if (!(st.stagedPreAttackKeys instanceof Set)) st.stagedPreAttackKeys = new Set();
 if (!(st.committedPreAttackKeys instanceof Set)) st.committedPreAttackKeys = new Set();
 if (!(st.selectedTradeoffKeys instanceof Set)) st.selectedTradeoffKeys = new Set();
 if (!(st.stagedConsumableBonusIds instanceof Set)) st.stagedConsumableBonusIds = new Set();
 if (!Array.isArray(st.committedConsumableBonuses)) st.committedConsumableBonuses = [];
 if (!(st.selectedDamageRiders instanceof Map)) st.selectedDamageRiders = new Map();
 if (!(st.damageRiderOptions instanceof Map)) st.damageRiderOptions = new Map();
 if (!st.riderSpendAmounts || typeof st.riderSpendAmounts !== "object") st.riderSpendAmounts = {};
 if (!st.txState) st.txState = makeFreshTxState();
 const isResolved = stage === "resolved" && Boolean(st.castResult);
 let activeStep = "prepare";
 if (isResolved) {
  if (st.step === "result" && st.outcome) activeStep = "result";
  else if (st.step === "outcome") activeStep = "outcome";
  else activeStep = st.outcome ? "result" : "outcome";
  st.step = activeStep;
  st.committed = true;
 } else {
  st.step = "prepare";
  st.committed = false;
 }
 if (dialogEl) {
  dialogEl.dataset.stage = isResolved ? "resolved" : "options";
  dialogEl.dataset.weaponAttackPower = "true";
  dialogEl.dataset.weaponStep = activeStep;
  delete dialogEl.dataset.autoSkipped;
 }
 title.textContent = power.name;
 body.replaceChildren();

 const getLiveSession = () => (adapter.getActor() || { session }).session;
 const casting = castingStats(profile, session);
 const isReadiedRelease = Boolean(castDraft?.readiedRelease);
 const isPowerPreSpent = Boolean(castDraft?.powerPreSpent || isReadiedRelease);
 const lockedLevel = (castDraft && Number.isFinite(Number(castDraft.lockedLevel))) ? Math.max(0, Math.trunc(Number(castDraft.lockedLevel))) : null;
 const rawOpts = powerCastOptions(profile, session, power);
 const opts = (isReadiedRelease && lockedLevel !== null)
  ? [{
   ...(rawOpts.find(o => o.level === lockedLevel && !o.freeCastId) || { level: lockedLevel }),
   level: lockedLevel,
   cost: 0,
   disabled: false,
   reason: "",
   preSpent: true,
   labelOverride: lockedLevel === 0 ? "Release readied (At-will)" : ("Release readied \u00b7 Level " + lockedLevel)
  }]
  : rawOpts;
 const baseLevel = Math.max(0, Math.trunc(Number(power.level) || 0));
 const rawPreviewLevel = isResolved ? (st.castResult?.effLvl ?? baseLevel) : (opts[0]?.level ?? baseLevel);
 const selFecList = () => [...st.selectedFec];
 const fecOptions = applicableForceEmpoweredOptions(profile, session, power);
 const bonusCastOpt = kind === "BonusAction" && power.castingPeriod === "Action"
  ? fecOptions.find(o => o.spec?.enablesBonusActionCast)
  : null;
 if (bonusCastOpt && !isResolved && !st._autoBonusFec) {
  st.selectedFec.add(bonusCastOpt.name);
  st._autoBonusFec = true;
 }
 const extraFecCostForLevel = lvl => fecOptions.reduce((sum, o) => sum + (st.selectedFec.has(o.name) ? o.spec.cost(lvl) : 0), 0);
 const basePowerStats = resolvePowerCombatStats(power, rawPreviewLevel, casting, profile, session);
 const companionBoosts = _collectCastDialogCompanionBoosts(profile, session, power, basePowerStats, rawPreviewLevel, adapter);
 const _cbResKeys1 = new Set(companionBoosts.map(b => b.resourceId || b.resourceKey).filter(Boolean));
 const onCastMods = applicableOnCastModifiers(profile, session, power, basePowerStats, rawPreviewLevel).filter(m => !(m && (m.resourceId || m.resourceKey) && _cbResKeys1.has(m.resourceId || m.resourceKey)));
 const getSelectedOnCastMods = () => onCastMods.filter(m => st.selectedOnCastModIds.has(m.id));
 const getSelectedCompanionBoosts = () => companionBoosts.filter(b => st.selectedCompanionBoostIds.has(b.id));
 const previewLevel = isResolved
  ? (st.castResult?.effLvl ?? baseLevel)
  : resolveOnCastEffectiveLevel(rawPreviewLevel, [...getSelectedOnCastMods(), ...getSelectedCompanionBoosts()], power, casting);
 const extraOnCastPointCostForLevel = lvl => getSelectedOnCastMods().reduce((sum, m) => sum + resolveOnCastModifierFpCost(m, lvl), 0);
 const fecCap = splashFecCapStats(profile, session);

 const resolveRiderKey = r => String(r?.key || r?.canonicalKey || r?.id || r?.name || "").trim();
 const computeWf = (outcomeOverride = "", stepOverride = activeStep) => {
  const effectivePreKeys = (stepOverride === "outcome" || stepOverride === "result" || Boolean(st.castResult))
   ? Array.from(new Set([...st.committedPreAttackKeys, ...st.postRollAdjustKeys, ...st.stagedPreAttackKeys]))
   : [...st.stagedPreAttackKeys];
   const wfState = {
    threeStepFlow: true,
    isCastFlow: true,
    step: stepOverride,
    committed: Boolean(st.castResult),
    outcome: outcomeOverride || "",
    stagedPreAttackKeys: effectivePreKeys,
    selectedTradeoffKeys: [...st.selectedTradeoffKeys],
    contestOutcomes: { ...st.contestOutcomes },
    selectedActionUpgradeDamageType: st.selectedActionUpgradeDamageType || "",
    selectedPostRollKeys: [...st.selectedPostRollKeys],
    riderSpendAmounts: { ...(st.riderSpendAmounts || {}) },
    activeDamageGrantKeys: [...(st.activeDamageGrantKeys || [])],
    spendInspiration: Boolean(st.spendInspiration),
    includeKill: Boolean(st.includeKill),
    deductPerShotAmmo: st.deductPerShotAmmo,
    deductThrownWeapon: st.deductThrownWeapon,
    isFollowUpAttack: Boolean(st.isFollowUpAttack),
    followUpDepth: Number(st.followUpDepth) || 0,
    followUpContext: st.followUpContext || null,
    isEnhancedShot: st.isEnhancedShot,
    ...(st.rollMode !== undefined ? { rollMode: st.rollMode } : {}),
    ...(st.isFollowUpAttack ? { attackBonusMod: Number(st.attackBonusMod) || 0 } : {})
   };
   return buildWeaponAttackPowerFlowModel(profile, session, power, null, {
    castLevel: previewLevel,
    casting,
    selectedWeaponKey: st.selectedWeaponKey,
    activeSecondaryTriggers: [...st.activeSecondaryTriggers],
    selectedOutcome: outcomeOverride || "",
    weaponFlowState: wfState
   });
  };

 const buildCombinedRollMode = (wf, inspActive) => {
  const baseRm = wf?.weaponFlow?.breakdown?.rollMode || wf?.weaponFlow?.preparePreview?.rollMode || null;
  let adv = baseRm?.tone === "advantage" || baseRm?.mode === "advantage";
  let dis = baseRm?.tone === "disadvantage" || baseRm?.mode === "disadvantage";
  const advSrcs = Array.isArray(baseRm?.advSources) ? [...baseRm.advSources] : [];
  if (inspActive && !advSrcs.includes("Inspiration")) {
   adv = true;
   advSrcs.push("Inspiration");
  }
  if (adv && dis) return { mode: "normal", tone: "", summary: "Normal (Advantage & Disadvantage cancel)" };
  if (adv) return { mode: "advantage", tone: "advantage", summary: advSrcs.length ? ("Advantage (" + advSrcs.join(", ") + ")") : "Advantage" };
  if (dis) return { mode: "disadvantage", tone: "disadvantage", summary: baseRm?.summary || "Disadvantage" };
  return baseRm || { mode: "normal", tone: "", summary: "Normal" };
 };

 const rollbackToStep = (targetStep) => {
  if (targetStep === "followUpOrigin") {
   let pops = 0;
   while (st.undoStack.length > 0) {
    const top = st.undoStack[st.undoStack.length - 1];
    if (top?.kind === "followUp") {
     st.undoStack.pop();
     if (adapter.undo) { adapter.undo(); pops += 1; }
     break;
    }
    if (top?.kind === "postRollAdjust" || top?.kind === "postRoll" || top?.step === "result") {
     st.undoStack.pop();
     if (adapter.undo) { adapter.undo(); pops += 1; }
    } else break;
   }
   if (pops > 0 && adapter.onAfterUndo) adapter.onAfterUndo();
   const refRes = refundWeaponAttackFollowUpPure(st);
   if (refRes.ok && refRes.flowState) {
    _copyFollowUpFlowState(st, refRes.flowState);
   }
   st.onHitSaveOutcome = "";
   st.selectedDamageRiders.clear();
   st.undoCount = st.undoStack.length;
   castDraft.stage = "resolved";
   return pops;
  }
  if (targetStep === "outcome") {
   let pops = 0;
   while (st.undoStack.length > 0) {
    const top = st.undoStack[st.undoStack.length - 1];
    if (top?.kind === "followUp") break;
    if (top?.step === "result" || top?.kind === "postRoll" || top?.kind === "hitOngoing" || top?.kind === "missRemoveOngoing" || top?.kind === "untoggleOngoing" || top?.kind === "damageTrigger" || top?.kind === "damageRider") {
     st.undoStack.pop();
     if (adapter.undo) { adapter.undo(); pops += 1; }
    } else break;
   }
   if (pops > 0 && adapter.onAfterUndo) adapter.onAfterUndo();
   if (typeof rollbackWeaponAttackToStepPure === "function") {
    rollbackWeaponAttackToStepPure(getLiveSession(), st.txState, "outcome", { mutateInPlace: true });
   }
   if (st.castResult && !st.isFollowUpAttack) st.castResult.appliedEffectId = null;
   st.appliedPostRollKeys.clear();
   st.selectedPostRollKeys.clear();
   st.selectedDamageRiders.clear();
   st.riderSpendAmounts = {};
   st.activeDamageGrantKeys.clear();
   st.includeKill = false;
   st.outcome = "";
   st.onHitSaveOutcome = "";
   st.undoCount = st.undoStack.length;
   transitionWeaponAttackStepPure(st, "outcome", { mutateInPlace: true });
   castDraft.stage = "resolved";
   return pops;
  }
  let pops = 0;
  while (st.undoStack.length > 0) {
   st.undoStack.pop();
   if (adapter.undo) { adapter.undo(); pops += 1; }
  }
  if (pops > 0 && adapter.onAfterUndo) adapter.onAfterUndo();
  if (typeof rollbackWeaponAttackToStepPure === "function") {
   rollbackWeaponAttackToStepPure(getLiveSession(), st.txState, "prepare", { mutateInPlace: true });
  }
  st.castResult = null;
  st.committed = false;
  st.committedConsumableBonuses = [];
  st.outcome = "";
  st.onHitSaveOutcome = "";
  st.undoCount = 0;
  st.undoStack = [];
  st.committedPreAttackKeys.clear();
  st.postRollAdjustKeys.clear();
  st.appliedPostRollKeys.clear();
  st.selectedPostRollKeys.clear();
  st.selectedDamageRiders.clear();
  st.riderSpendAmounts = {};
  st.activeDamageGrantKeys.clear();
  st.includeKill = false;
  _clearFollowUpFlowState(st);
  transitionWeaponAttackStepPure(st, "prepare", { mutateInPlace: true });
  if (targetStep === "list") {
   castDraft.stage = "list";
   castDraft.disableAutoSkip = false;
  } else {
   castDraft.stage = "options";
   castDraft.disableAutoSkip = true;
  }
  return pops;
 };
 st.rollbackUnresolvedOnDismiss = () => {
  if (st.isFollowUpAttack) rollbackToStep("followUpOrigin");
  else if (st.committed || st.undoStack.length > 0 || st.txState?.committed) rollbackToStep("prepare");
 };

 const wfHeader = computeWf(isResolved ? st.outcome : "", activeStep);
 const wfVerbs = wfHeader?.weaponFlow?.verbs || resolveWeaponAttackVerbs(wfHeader?.selectedWeapon?.stats || null, { isCastFlow: true });

 const buildBreadcrumbs = (curStep) => {
  const hasRole = Boolean(role);
  const wLabel = st.castResult?.weaponName || "";
  const prepSum = wLabel || (previewLevel > 0 ? ("Level " + previewLevel) : "At-Will");
  const outSum = curStep === "result"
   ? (st.outcome === "crit" ? "Critical Hit" : (st.outcome === "hit" ? "Hit" : (st.outcome === "miss" ? "Miss" : "")))
   : "";
  const crumbs = [];
  let idx = 1;
  if (hasRole) {
   crumbs.push({ id: "list", index: idx++, label: "Power", summary: power.name, status: "completed", clickable: true });
  }
  crumbs.push({
   id: "prepare",
   index: idx++,
   label: wfVerbs.step1Heading || "Prepare & Cast",
   summary: curStep !== "prepare" ? prepSum : "",
   status: curStep === "prepare" ? "active" : "completed",
   clickable: curStep !== "prepare"
  });
  crumbs.push({
   id: "outcome",
   index: idx++,
   label: "Roll & Outcome",
   summary: outSum,
   status: curStep === "outcome" ? "active" : (curStep === "result" ? "completed" : "upcoming"),
   clickable: curStep === "result"
  });
  crumbs.push({
   id: "result",
   index: idx++,
   label: "Resolve Result",
   summary: "",
   status: curStep === "result" ? "active" : "upcoming",
   clickable: false
  });
  const backTarget = resolveWeaponAttackBackTarget({ activeStep: curStep }, curStep) || (curStep === "prepare" && hasRole ? "list" : "");
  return {
   breadcrumbs: crumbs,
   showBack: Boolean(backTarget),
   backTarget
  };
 };

 const breadcrumbsHost = appendText(body, "div", "");
 breadcrumbsHost.className = "castBreadcrumbsHost";
 const bcFlow = buildBreadcrumbs(activeStep);
 breadcrumbsHost.append(createStepBreadcrumbs(bcFlow.breadcrumbs, {
  id: "castBreadcrumbs",
  className: "castBreadcrumbs",
  ariaLabel: "Cast weapon-attack power steps",
  showBack: bcFlow.showBack,
  onBack: () => {
   if (activeStep === "result" && st.onHitSaveOutcome) {
    st.onHitSaveOutcome = "";
    renderCastChooser();
    return;
   }
   if (activeStep === "outcome" && st.isFollowUpAttack) {
    rollbackToStep("followUpOrigin");
    renderCastChooser();
    return;
   }
   if (bcFlow.backTarget) {
    rollbackToStep(bcFlow.backTarget);
    renderCastChooser();
   }
  },
  onSelect: stepId => {
   if (!stepId || stepId === activeStep) return;
   if (stepId === "list" || stepId === "prepare" || stepId === "outcome") {
    rollbackToStep(stepId);
    renderCastChooser();
   }
  }
 }));

 const rerender = () => renderCastChooserImpl();

 const isInnateOnlyCast = opts.length > 0 && opts.every(o => Boolean(o.isInnateAtWill));
 const focusStatus = castingFocusStatus(profile, session, power, { isInnateOnly: isInnateOnlyCast });
 const canCastInspire = Boolean(activeStep === "prepare" && canSpendInspiration(profile, session));
 const isDebuff = Boolean(power.effects?.targetDebuff);

 const metaLine = [
  power.type + (power.alignment ? " \u00b7 " + power.alignment : ""),
  power.castingPeriodText,
  power.range,
  (power.concentration ? "Concentration, " : "") + power.duration
 ].filter(Boolean).join(" \u00b7 ");
 const metaEl = appendText(body, "p", metaLine);
 metaEl.className = "muted castMetaLine";
 const selSchoolKey = resolvePowerSchoolIconKey(power);
 if (selSchoolKey) {
  prependUiIcon(metaEl, selSchoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
 }

 const renderCommitBanner = (pane, cr) => {
  const banner = appendText(pane, "div", "");
  banner.className = "castResolvedBanner";
  banner.setAttribute("role", "status");
  const head = appendText(banner, "div", "");
  head.className = "castResolvedHead";
  const lvlSuffix = cr.opt.level > 0
   ? (cr.effLvl > cr.opt.level ? (" at Level " + cr.opt.level + " (as Level " + cr.effLvl + ")") : (" at Level " + cr.opt.level))
   : " (At-Will)";
  appendText(head, "span", "Cast " + power.name + lvlSuffix + " \u00b7 " + cr.weaponName).className = "castResolvedTitle";
  const costTxt = (cr.totalSpent > 0 ? ("\u2212" + cr.totalSpent + " " + cr.pType + " " + (cr.totalSpent === 1 ? "point" : "points") + " \u00b7 ") : "Free cast \u00b7 ") + cr.remStr;
  appendText(head, "span", costTxt).className = "castResolvedPool";
  if (cr.commitSummary && cr.commitSummary.length) {
   appendText(banner, "small", cr.commitSummary.join(" \u00b7 ")).className = "muted";
  }
 };

 const renderUndoButton = (actRow) => {
  if (!adapter.undo || st.undoStack.length === 0) return;
  const undoBtn = appendText(actRow, "button", "Undo");
  undoBtn.type = "button";
  undoBtn.dataset.wapUndoBtn = "true";
  undoBtn.addEventListener("click", () => {
   const top = st.undoStack.pop();
   adapter.undo();
   if (adapter.onAfterUndo) adapter.onAfterUndo();
   st.undoCount = st.undoStack.length;
   if (top?.kind === "followUp") {
    const refRes = refundWeaponAttackFollowUpPure(st);
    if (refRes.ok && refRes.flowState) _copyFollowUpFlowState(st, refRes.flowState);
    st.onHitSaveOutcome = "";
    castDraft.stage = "resolved";
    renderCastChooser();
    return;
   }
   if (top?.kind === "postRoll" && top.key && !st.undoStack.some(u => u.kind === "postRoll" && u.key === top.key)) {
    st.selectedPostRollKeys.delete(top.key);
    st.appliedPostRollKeys.delete(top.key);
    if (st.riderSpendAmounts && typeof st.riderSpendAmounts === "object") delete st.riderSpendAmounts[top.key];
   } else if (top?.kind === "damageRider" && top.key) {
    if (top.action === "include") st.selectedDamageRiders.delete(top.key);
    else if ((top.action === "remove" || top.action === "adjust") && top.prevEntry) {
     st.selectedDamageRiders.set(top.key, top.prevEntry);
     if (st.damageRiderOptions.has(top.key)) {
      const opt = st.damageRiderOptions.get(top.key);
      opt.pointsSpent = top.prevEntry.pointsSpent;
      opt.chosenDamageType = top.prevEntry.chosenDamageType;
      opt.extraFlatAmount = top.prevEntry.extraFlatAmount;
     }
    }
   } else if (top?.kind === "postRollAdjust" && top.key && !st.undoStack.some(u => u.kind === "postRollAdjust" && u.key === top.key)) {
    st.postRollAdjustKeys.delete(top.key);
   } else if ((top?.kind === "hitOngoing" || top?.kind === "untoggleOngoing") && st.castResult) {
    st.castResult.appliedEffectId = null;
   }
   if (top?.kind === "commit" || st.undoStack.length === 0) {
    if (typeof rollbackWeaponAttackToStepPure === "function") {
     rollbackWeaponAttackToStepPure(getLiveSession(), st.txState, "prepare", { mutateInPlace: true });
    }
    st.castResult = null;
    st.committed = false;
    st.committedConsumableBonuses = [];
    if (Array.isArray(top?.prevStagedCrbIds)) st.stagedConsumableBonusIds = new Set(top.prevStagedCrbIds);
    st.outcome = "";
    st.committedPreAttackKeys.clear();
    st.postRollAdjustKeys.clear();
    st.appliedPostRollKeys.clear();
    st.selectedPostRollKeys.clear();
    st.selectedDamageRiders.clear();
    st.riderSpendAmounts = {};
    st.activeDamageGrantKeys.clear();
    st.includeKill = false;
    transitionWeaponAttackStepPure(st, "prepare", { mutateInPlace: true });
    castDraft.stage = "options";
    castDraft.disableAutoSkip = true;
   }
   renderCastChooser();
  });
 };

 if (activeStep === "prepare") {
  const wf = wfHeader;
  const commitVerb = wf.weaponFlow?.verbs?.commitVerb || wfVerbs.commitVerb || "Attack";
  const pane = appendText(body, "div", "");
  pane.className = "weaponStepPane";
  pane.dataset.weaponStepPane = "prepare";

  if (isReadiedRelease) {
   const rrNotice = appendText(pane, "div", "Readied release \u00b7 pre-spent" + (castDraft.readiedTrigger ? (" \u2014 Trigger: " + castDraft.readiedTrigger) : "") + " (Reaction spent; no additional Action or power points deducted)");
   rrNotice.id = "castReadiedReleaseNotice";
   rrNotice.className = "auditCard is-missing castPreControl";
   rrNotice.setAttribute("role", "status");
  }

  // Weapon selector (only show group when > 1 eligible weapon)
  const eligible = wf.eligibleWeapons || [];
  if (eligible.length > 1) {
   const modeSection = appendText(pane, "div", "");
   modeSection.className = "weaponModeField";
   appendText(modeSection, "span", "Weapon").className = "weaponModeLabel";
   const modeGroup = appendText(modeSection, "div", "");
   modeGroup.className = "weaponModeGroup";
   modeGroup.setAttribute("role", "group");
   modeGroup.setAttribute("aria-label", "Weapon");
   for (const cand of eligible) {
    const isSel = wf.selectedWeapon && wf.selectedWeapon.key === cand.key;
    const btn = appendText(modeGroup, "button", "");
    btn.type = "button";
    btn.className = "weaponModeBtn";
    btn.dataset.wapWeaponKey = cand.key;
    btn.setAttribute("aria-pressed", String(Boolean(isSel)));
    const head = appendText(btn, "span", "");
    head.className = "weaponModeHead";
    const wTitle = cand.name + (cand.isThrownMode ? " (Thrown)" : "");
    appendText(head, "span", wTitle).className = "weaponModeTitle";
    const metaStr = [cand.toHitDisplay, cand.damageNotation].filter(Boolean).join(" \u00b7 ");
    if (metaStr) appendText(head, "span", metaStr).className = "weaponModeCost";
    btn.addEventListener("click", () => {
     if (st.selectedWeaponKey === cand.key) return;
     st.selectedWeaponKey = cand.key;
     st.stagedPreAttackKeys.clear();
     st.selectedTradeoffKeys.clear();
     st.contestOutcomes = {};
     st.selectedActionUpgradeDamageType = "";
     st.activeDamageGrantKeys.clear();
     rerender();
    });
   }
  } else if (eligible.length === 1 && wf.selectedWeapon) {
   const c0 = wf.selectedWeapon;
   const singleLine = appendText(pane, "p", "Weapon: " + c0.name + (c0.isThrownMode ? " (Thrown)" : "") + (c0.toHitDisplay ? (" \u00b7 " + c0.toHitDisplay) : "") + (c0.damageNotation ? (" \u00b7 " + c0.damageNotation) : ""));
   singleLine.className = "muted";
   singleLine.dataset.wapSingleWeapon = c0.key;
  } else if (wf.noEligibleWeapon) {
   const blk = appendText(pane, "p", "No eligible " + (wf.attackMode || "") + " weapon equipped.");
   blk.className = "weaponAttackAmmo is-blocked";
   blk.id = "castWeaponBlockedNotice";
   blk.setAttribute("role", "status");
  }

  const wapCrbResolved = resolveConsumableRollBonuses(profile, session, { domain: "attack" });
  const wapEligibleCrbs = wapCrbResolved?.eligible || [];
  const wapValidCrbIds = new Set(wapEligibleCrbs.map(c => String(c.id || "")));
  for (const id of Array.from(st.stagedConsumableBonusIds)) {
   if (!wapValidCrbIds.has(id)) st.stagedConsumableBonusIds.delete(id);
  }
  const wapSelectedCrbs = wapEligibleCrbs.filter(c => st.stagedConsumableBonusIds.has(String(c.id || "")));
  const wapCrbCalc = computeSelectedConsumableRollBonuses(wapSelectedCrbs);

  // Live combined .formulaBanner
  const formulaHost = appendText(pane, "div", "");
  formulaHost.id = "castWeaponFormula";
  formulaHost.className = "weaponAttackFormula";
  const rollModeObj = buildCombinedRollMode(wf, Boolean(canCastInspire && st.spendInspiration));
  let atkLabel = wf.weaponFlow?.preparePreview?.attackLabel || wf.toHitDisplay || "\u2014";
  if (wapCrbCalc.flatBonus !== 0 || wapCrbCalc.bonusDice.length > 0) {
   const wStatsNow = wf.selectedWeapon?.stats || null;
   const rMods = wf.weaponFlow?.preparePreview?.riderModifiers || null;
   const basePen = (Number(wf.weaponFlow?.extraPenalty) || 0) - (Number(rMods?.attackBonusFlat) || 0);
   const baseDice = Array.isArray(rMods?.attackBonusDice) ? rMods.attackBonusDice : [];
   if (wStatsNow) {
    atkLabel = formatWeaponToHitDisplay(wStatsNow, basePen - wapCrbCalc.flatBonus, [...baseDice, ...wapCrbCalc.bonusDice]);
   } else if (Number.isFinite(Number(wf.toHit))) {
    atkLabel = formatToHitDisplay(Number(wf.toHit) + wapCrbCalc.flatBonus, [...baseDice, ...wapCrbCalc.bonusDice]);
   }
  }
  const activeOnCastBonusMods = getSelectedOnCastMods().filter(m => m?.castModifier?.kind === "bonusDamage");
  const extraFlatDmg = ((st.usePowerSurge && basePowerStats?.powerSurge) ? basePowerStats.powerSurge.bonus : 0)
   + activeOnCastBonusMods.reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, profile, session), 0);
  const fmtDmgWithExtra = (comps, baseNot, extraFlat) => {
   if (extraFlat > 0 && Array.isArray(comps) && comps.length) {
    return formatGroupedDamageNotation([...comps, { count: 0, die: 0, bonus: extraFlat, damageType: wf.primaryDamageType || "" }]);
   }
   if (!baseNot) return extraFlat > 0 ? String(extraFlat) : "\u2014";
   return baseNot;
  };
  const hitNot = fmtDmgWithExtra(wf.hitDamageComponents, wf.hitDamageNotation, extraFlatDmg);
  const critNot = fmtDmgWithExtra(wf.critDamageComponents, wf.critDamageNotation, extraFlatDmg);
  const attackLabelFull = (wf.attackMode === "ranged" ? "Ranged weapon attack" : "Melee weapon attack");
  const rawWAbil = wf.selectedWeapon?.stats?.ability || wf.selectedWeapon?.ability || "";
  const wAbilFull = _normalizeCastingAbilityName(rawWAbil) || rawWAbil;
  const wProficient = wf.selectedWeapon?.stats ? (wf.selectedWeapon.stats.proficient !== false) : (wf.selectedWeapon?.proficient !== false);
  const crbRuleSuffix = wapCrbCalc.summaryLabel ? (" + " + wapCrbCalc.summaryLabel) : "";
  const attackRuleStr = wAbilFull
   ? ("1d20 + " + wAbilFull + (wProficient ? " + proficiency bonus" : "") + (wf.activeRiderAttackSummary ? (" + " + wf.activeRiderAttackSummary) : "") + crbRuleSuffix)
   : ("1d20 + attack modifier" + crbRuleSuffix);
  const damageRuleStr = wAbilFull
   ? ("Weapon damage + " + wAbilFull + " + power & rider dice")
   : "Weapon damage + power & rider dice";
  renderFormulaBanner(formulaHost, [
   { label: attackLabelFull, rule: attackRuleStr, equation: atkLabel },
   { label: "Damage (Hit)", rule: damageRuleStr, equation: hitNot + (wf.critDamageNotation ? ("  \u00b7  Crit: " + critNot) : "") }
  ]);
  if (rollModeObj) {
   const rmTag = appendText(formulaHost, "span", rollModeObj.summary || "Normal");
   rmTag.className = "weaponRollModeTag" + (rollModeObj.tone ? (" is-" + rollModeObj.tone) : "");
   rmTag.dataset.castRollMode = rollModeObj.mode || "normal";
  }

  // Non-pill Enhanced Shot / Amplified Shots pre-fire status cue (mirroring openWeaponAttack)
  const enhActive = Boolean(wf.weaponFlow?.enhancedShotStatus?.active);
  const enhCueEl = appendText(pane, "p", enhActive ? (wf.weaponFlow.enhancedShotStatus.label || "Enhanced Shot active") : "");
  enhCueEl.className = "weaponEnhancedShotCue";
  enhCueEl.id = "castWeaponEnhancedShotCue";
  enhCueEl.setAttribute("role", "status");
  enhCueEl.hidden = !enhActive;
  if (enhActive) enhCueEl.dataset.weaponEnhancedShotCue = "true";

  // Secondary / triggered cues (never lumped into headline hit damage unless toggled!)
  if (Array.isArray(wf.secondaryRolls) && wf.secondaryRolls.length) {
   const secWrap = appendText(pane, "div", "");
   secWrap.className = "weaponQuickToggles row wrap";
   secWrap.dataset.wapSecondaryRolls = "true";
   for (const sr of wf.secondaryRolls) {
    const trig = String(sr.trigger || "").trim();
    const trigLabel = WAP_TRIGGER_LABELS[trig] || trig || "Secondary trigger";
    const amtTxt = formatWapSecondaryRollSummary(sr);
    if (trig === "attackerHidden") {
     const isActive = st.activeSecondaryTriggers.has("attackerHidden");
     const chip = appendText(secWrap, "button", trigLabel + (amtTxt ? (" (+" + amtTxt + ")") : ""));
     chip.type = "button";
     chip.className = "swPropChip";
     chip.dataset.wapSecondaryTrigger = "attackerHidden";
     chip.setAttribute("aria-pressed", String(isActive));
     chip.addEventListener("click", () => {
      if (st.activeSecondaryTriggers.has("attackerHidden")) st.activeSecondaryTriggers.delete("attackerHidden");
      else st.activeSecondaryTriggers.add("attackerHidden");
      rerender();
     });
    } else {
     const cue = appendText(secWrap, "span", trigLabel + (amtTxt ? (": " + amtTxt) : ""));
     cue.className = "actionCostPill";
     cue.dataset.wapSecondaryCue = trig || "secondary";
    }
   }
  }

  // On-hit save cue (e.g. Saber Strike, Vortex Shot)
  if (wf.onHitSave) {
   const abilFull = _normalizeCastingAbilityName(wf.onHitSave.ability) || wf.onHitSave.ability;
   const saveCue = appendText(pane, "p", "On hit: " + abilFull + " save" + (wf.onHitSave.dc != null ? (" DC " + wf.onHitSave.dc) : ""));
   saveCue.className = "muted";
   saveCue.dataset.wapOnHitSaveCue = "true";
  }

  // Weapon quick toggles (1H regrip, 2H/1H grip, STR/DEX) for PC / Companion weapons
  const selW = wf.selectedWeapon;
  const liveItem = (selW && selW.sourceKind !== "statblock" && !selW.isUnarmed) ? selW.item : null;
  const curStats = selW?.stats || null;
  if (liveItem) {
   const regripState = resolveWeaponHoldingOneHandState(liveItem, profile, session);
   if (regripState?.holdingOneHand) {
    const rb = appendText(pane, "div", "");
    rb.className = "weaponQuickToggles row wrap";
    rb.dataset.weaponQuickRegripBar = "true";
    appendText(rb, "span", "Held in 1 hand").className = "actionReqPill is-weapon-unusable";
    const b = appendText(rb, "button", "Grip with 2 hands");
    b.type = "button";
    b.className = "swActionUseBtn is-primary-choice";
    b.dataset.weaponQuickRegrip = "true";
    if (!regripState.canGripTwoHands) {
     b.disabled = true;
     b.setAttribute("aria-label", "Grip " + liveItem.name + " with 2 hands (" + regripState.blockedReason + ")");
     appendText(rb, "span", regripState.blockedReason).className = "actionGroupOptionCue";
    } else {
     b.addEventListener("click", () => {
      adapter.update("Gripped " + liveItem.name + " with 2 hands", nx => {
       const t = (nx.equipped || []).find(e => e && (liveItem.id != null ? e.id === liveItem.id : e.name === liveItem.name));
       if (t) t.holdingOneHand = false;
      });
      rerender();
     });
    }
   }
  }
  if (liveItem?.id && curStats && !profile?.isStatblock && (curStats.canGripTwoHands || curStats.canChooseStrDex || curStats.finesse)) {
   const qr = appendText(pane, "div", "");
   qr.className = "weaponQuickToggles row wrap";
   const mEq = (msg, fn) => adapter.update(msg, nx => { const t = (nx.equipped || []).find(e => e.id === liveItem.id); if (t) fn(t); });
   if (curStats.canGripTwoHands) {
    const b = appendText(qr, "button", "Grip: " + (curStats.useTwoHands ? "2H" : "1H"));
    b.type = "button";
    b.className = "swPropChip";
    b.dataset.weaponGripToggle = "true";
    b.addEventListener("click", () => {
     const next2H = !curStats.useTwoHands;
     st.selectedTradeoffKeys.clear();
     mEq("Switched " + liveItem.name + " grip", t => { t.twoHanded = next2H; });
     rerender();
    });
   }
   if (curStats.canChooseStrDex || curStats.finesse) {
    const b = appendText(qr, "button", "Ability: " + curStats.ability);
    b.type = "button";
    b.className = "swPropChip";
    b.dataset.weaponAbilityToggle = "true";
    b.addEventListener("click", () => {
     const nextAbil = curStats.ability === "Strength" ? "Dexterity" : "Strength";
     mEq("Switched " + liveItem.name + " ability", t => { t.useAbility = nextAbil; });
     rerender();
    });
   }
  }

  // Inspiration toggle (M7p.44)
  if (canCastInspire) {
   const inspBar = appendText(pane, "div", "");
   inspBar.id = "castInspirationBar";
   inspBar.className = "weaponQuickToggles row wrap castPreControl";
   inspBar.dataset.castInspirationBar = "true";
   const inspBtn = appendText(inspBar, "button", "Spend Inspiration (Advantage)");
   inspBtn.type = "button";
   inspBtn.className = "swPropChip";
   inspBtn.dataset.castSpendInspiration = "true";
   inspBtn.setAttribute("aria-pressed", String(Boolean(st.spendInspiration)));
   inspBtn.addEventListener("click", () => {
    st.spendInspiration = !st.spendInspiration;
    rerender();
   });
  }

  if (wapEligibleCrbs.length > 0) {
   _renderConsumableRollBonusesSection(pane, wapEligibleCrbs, st.stagedConsumableBonusIds, profile, session, {
    id: "castWeaponConsumableBonuses",
    sectionClass: "weaponRiderSection castPreControl",
    rowAttr: "castConsumableBonusRow",
    btnAttr: "castConsumableBonusId",
    onToggle: itemId => {
     if (st.stagedConsumableBonusIds.has(itemId)) st.stagedConsumableBonusIds.delete(itemId);
     else st.stagedConsumableBonusIds.add(itemId);
     rerender();
    }
   });
  }

  // Overrideable Tech Casting Focus bar (M7p.42)
  if (focusStatus.blocked) {
   const focusBar = appendText(pane, "div", "");
   focusBar.id = "castFocusNotice";
   focusBar.className = "weaponQuickToggles row wrap castPreControl";
   focusBar.setAttribute("role", "status");
   focusBar.dataset.castFocusBlocked = String(!st.bypassCastingFocus);
   appendText(focusBar, "span", focusStatus.reason).className = "actionReqPill is-weapon-unusable";
   if (focusStatus.carriedFocus && typeof adapter.update === "function") {
    const cf = focusStatus.carriedFocus;
    const eqBtn = appendText(focusBar, "button", "Equip " + cf.name);
    eqBtn.type = "button";
    eqBtn.className = "swActionUseBtn is-primary-choice";
    eqBtn.dataset.castQuickEquipFocus = "true";
    eqBtn.setAttribute("aria-label", "Equip " + cf.name + " as tech focus");
    const doEquipFocus = () => {
     adapter.update("Equipped " + cf.name, next => {
      if (!next || !Array.isArray(next.equipped)) return;
      const target = next.equipped.find(e => e && !e.stored && (cf.id != null ? e.id === cf.id : (normalizeName(e.name) === normalizeName(cf.name) && itemEquippedQty(e) <= 0)));
      if (!target) return;
      for (const other of next.equipped) {
       if (!other || other === target || other.stored) continue;
       if (itemEquippedQty(other) <= 0) continue;
       const otherRule = itemRule(other.name, other);
       if (equipmentGroup(otherRule) === "focus") setItemEquippedQty(other, 0);
      }
      setItemEquippedQty(target, 1);
      normalizeEquippedQuantities(next);
     }, { spendTurnSlot: false });
     rerender();
    };
    eqBtn.addEventListener("click", () => {
     const cfRule = itemRule(cf.name, cf.item);
     if (focusStatus.swapConflict && typeof confirmEquipWithSwaps === "function") {
      confirmEquipWithSwaps({
       session,
       itemName: cf.name,
       rule: cfRule || { name: cf.name, castingFocus: { domain: "tech", mount: cf.mount || "forearm" } },
       excludeItemId: cf.id,
       trigger: eqBtn,
       confirmLabel: "Equip & unequip",
       onConfirm: () => doEquipFocus()
      });
     } else {
      doEquipFocus();
     }
    });
   }
   const bypassBtn = appendText(focusBar, "button", "Cast without focus (override)");
   bypassBtn.type = "button";
   bypassBtn.className = "swPropChip";
   bypassBtn.dataset.castFocusBypass = "true";
   bypassBtn.setAttribute("aria-pressed", String(Boolean(st.bypassCastingFocus)));
   bypassBtn.addEventListener("click", () => {
    st.bypassCastingFocus = !st.bypassCastingFocus;
    rerender();
   });
  }

  // Eligible pre-attack weaponRiders + modalAttackOptions
  const preRiders = wf.weaponFlow?.riderBuckets?.preAttack || [];
  const modalOpts = wf.weaponFlow?.modalAttackOptions || [];
  if (preRiders.length || modalOpts.length) {
   const rSec = appendText(pane, "section", "");
   rSec.id = "castWeaponPreRiders";
   rSec.className = "weaponRiderSection";
   rSec.setAttribute("aria-label", "Pre-attack riders and options");
   const grp = appendText(rSec, "div", "");
   grp.className = "weaponRiderGroup";
   grp.dataset.riderGroup = "preAttack";
   appendText(grp, "div", "Pre-Attack Riders").className = "weaponRiderSubhead";
   const listEl = appendText(grp, "div", "");
   listEl.className = "weaponRiderList";
   for (const rider of preRiders) {
    const rKey = resolveRiderKey(rider);
    if (!rKey) continue;
    _renderWeaponRiderRow(listEl, rider, profile, session, null, dialogEl, {
     mode: "include",
     phaseLabel: "Pre-Attack Riders",
     isIncluded: st.stagedPreAttackKeys.has(rKey),
     contestOutcome: st.contestOutcomes[rKey] || "",
     selectedDamageTypeOption: st.selectedActionUpgradeDamageType,
     onSelectDamageTypeOption: (_r, val) => { st.selectedActionUpgradeDamageType = val || ""; rerender(); },
     onToggleInclude: () => {
      if (st.stagedPreAttackKeys.has(rKey)) {
       st.stagedPreAttackKeys.delete(rKey);
       delete st.contestOutcomes[rKey];
      } else {
       st.stagedPreAttackKeys.add(rKey);
      }
      rerender();
     },
     onSelectContestOutcome: (_r, val) => {
      if (val) st.contestOutcomes[rKey] = val;
      else delete st.contestOutcomes[rKey];
      rerender();
     },
     onExecuted: () => rerender()
    });
   }
   for (const opt of modalOpts) {
    const oKey = resolveRiderKey(opt);
    if (!oKey) continue;
    const tradeoffBaRiders = _matchingTradeoffBaRiders(wf.weaponFlow?.riderBuckets, opt);
    const optForRow = tradeoffBaRiders.length ? { ...opt, consumesBonusAction: true } : opt;
    const optRow = _renderWeaponRiderRow(listEl, optForRow, profile, session, null, dialogEl, {
     mode: "include",
     phaseLabel: "Pre-Attack Options",
     isIncluded: st.selectedTradeoffKeys.has(oKey),
     onToggleInclude: () => {
      if (st.selectedTradeoffKeys.has(oKey)) st.selectedTradeoffKeys.delete(oKey);
      else st.selectedTradeoffKeys.add(oKey);
      rerender();
     }
    });
    if (optRow) {
     optRow.dataset.modalAttackOption = oKey;
     optRow.dataset.optionKind = opt.kind || "tradeoff";
     if (tradeoffBaRiders.length) {
      const mainEl = optRow.querySelector(".weaponRiderMain");
      if (mainEl) {
       const baCue = appendText(mainEl, "div", "Unlocks Bonus Action follow-up (requires Bonus Action)");
       baCue.className = "weaponRiderSummary";
       baCue.dataset.tradeoffBonusCue = "true";
      }
     }
    }
   }
  }

  // FEC options
  if (fecOptions.length) {
   const fecWrap = appendText(pane, "div", "");
   fecWrap.className = "castPreControl";
   const fecCapLabel = fecCap.active ? (" \u00b7 " + fecCap.remaining + "/" + fecCap.max + " Force points left") : "";
   appendText(fecWrap, "small", "Force-Empowered Casting (optional" + fecCapLabel + ")").className = "muted";
   const fecPills = appendText(fecWrap, "div", "");
   fecPills.className = "row wrap";
   for (const opt of fecOptions) {
    const costLbl = formatFecOptionCostLabel(opt, previewLevel);
    const pill = appendText(fecPills, "button", opt.name + " (" + costLbl + ")");
    pill.type = "button";
    pill.className = "swPropChip";
    pill.dataset.fecOption = opt.name;
    pill.setAttribute("aria-pressed", String(st.selectedFec.has(opt.name)));
    pill.addEventListener("click", () => {
     if (st.selectedFec.has(opt.name)) st.selectedFec.delete(opt.name);
     else {
      if (!opt.spec?.stackable) {
       for (const ex of [...st.selectedFec]) {
        const exOpt = fecOptions.find(o => o.name === ex);
        if (!exOpt?.spec?.stackable) st.selectedFec.delete(ex);
       }
      }
      st.selectedFec.add(opt.name);
     }
     rerender();
    });
   }
  }

  // On-cast modifiers
  if (onCastMods.length) {
   const ocmWrap = appendText(pane, "div", "");
   ocmWrap.id = "castOnCastModsWrap";
   ocmWrap.className = "castPreControl";
   appendText(ocmWrap, "small", "On-cast modifiers (optional)").className = "muted";
   const ocmPills = appendText(ocmWrap, "div", "");
   ocmPills.className = "row wrap";
   const bypassOnCastRes = _powerHasRestrictionBypass(session, power, "resources");
   for (const mod of onCastMods) {
    let useTag = "";
    if (mod.resourceId && typeof mod.max === "number" && mod.max > 0) useTag = mod.remaining + "/" + mod.max + " left";
    else if (mod.pointPool) useTag = "+" + resolveOnCastModifierFpCost(mod, previewLevel) + " " + (String(mod.pointPool).toLowerCase() === "tech" ? "TP" : "FP");
    const metaParts = [useTag, mod.shortEffect].filter(Boolean).join(" \u00b7 ");
    const pill = appendText(ocmPills, "button", mod.name + (metaParts ? (" (" + metaParts + ")") : ""));
    pill.type = "button";
    pill.className = "swPropChip";
    pill.dataset.onCastMod = mod.id;
    const isDis = Boolean(mod.exhausted && !bypassOnCastRes);
    pill.disabled = isDis;
    if (isDis) st.selectedOnCastModIds.delete(mod.id);
    pill.setAttribute("aria-pressed", String(st.selectedOnCastModIds.has(mod.id)));
    pill.addEventListener("click", () => {
     if (pill.disabled) return;
     if (st.selectedOnCastModIds.has(mod.id)) st.selectedOnCastModIds.delete(mod.id);
     else st.selectedOnCastModIds.add(mod.id);
     rerender();
    });
   }
  }

  // Companion reaction boosts
  if (companionBoosts.length) {
   _mountCastCompanionBoostsSection(pane, companionBoosts, st.selectedCompanionBoostIds, () => rerender(), { marginTop: "" });
  }

  // Ammo / Poison / Thrown deduction controls
  const plan = wf.weaponFlow?.resourcePlan || null;
  if (plan) {
   const addDeductRow = (id, checked, label, onChange) => {
    const row = appendText(pane, "label", "");
    row.className = "row";
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.id = id;
    inp.checked = checked;
    inp.addEventListener("change", () => { onChange(inp.checked); });
    row.append(inp);
    appendText(row, "span", label);
   };
   if (plan.perShotAmmoName && plan.consumesWeaponAmmo && plan.perShotCarried > 0) {
    addDeductRow("castWeaponDeductAmmo", st.deductPerShotAmmo != null ? Boolean(st.deductPerShotAmmo) : plan.inventoryAmmoSpend > 0, "Deduct " + plan.perShotAmmoName + " from inventory (" + plan.perShotCarried + " carried)", v => { st.deductPerShotAmmo = v; });
   }
   if (plan.isConsumableThrow && plan.thrownEquippedQty > 0 && liveItem) {
    addDeductRow("castWeaponDeductThrown", st.deductThrownWeapon != null ? Boolean(st.deductThrownWeapon) : plan.thrownWeaponSpend > 0, "Deduct 1 thrown " + liveItem.name + " (" + plan.thrownEquippedQty + " equipped \u00b7 " + Math.max(1, Number(liveItem.quantity) || 1) + " carried)", v => { st.deductThrownWeapon = v; });
   }
   const ammoPoisonItems = (plan.summaryItems || []).filter(s => !/inspiration/i.test(String(s || "")));
   if (ammoPoisonItems.length) {
    appendText(pane, "small", "Ammo/Poison: " + ammoPoisonItems.join(" \u00b7 ")).className = "muted";
   }
  }

  // Disabled hint
  const disabledHint = appendText(pane, "small", "");
  disabledHint.id = "castDisabledHint";
  disabledHint.className = "castDisabledHint";
  disabledHint.hidden = true;

  // Cast level & atomic Commit buttons (weapon-kind-aware verb)
  const actionRow = appendText(pane, "div", "");
  actionRow.className = "row wrap castActionRow";
  const pState = castingPoolState(profile, session, power, casting);
  const reasons = [];
  const hintReasons = [];
  if (wf.noEligibleWeapon) {
   const m = "No eligible " + wf.attackMode + " weapon equipped.";
   reasons.push(m);
   hintReasons.push(m);
  }
  if (focusStatus.blocked && !st.bypassCastingFocus) {
   reasons.push(focusStatus.reason || "Tech focus required.");
  }
  const pendingContest = (wf.weaponFlow?.stagedPreAttackRiders || []).some(r => {
   const k = resolveRiderKey(r);
   return k && st.stagedPreAttackKeys.has(k) && r.contestedCheck && !st.contestOutcomes[k];
  });
  if (pendingContest) {
   const m = "Select Succeeded or Failed for the contested rider above.";
   reasons.push(m);
   hintReasons.push(m);
  }
  const bypassCastRes = _powerHasRestrictionBypass(session, power, "resources");

  const selAllCastMods = [...getSelectedOnCastMods(), ...getSelectedCompanionBoosts()];
  for (const opt of opts) {
   const extraFecC = extraFecCostForLevel(opt.level);
   const extraOnCastC = extraOnCastPointCostForLevel(opt.level);
   const extraC = extraFecC + extraOnCastC;
   const baseOptCost = (opt.preSpent || isPowerPreSpent) ? 0 : opt.cost;
   const totalCost = baseOptCost + extraC;
   const optEffLvl = resolveOnCastEffectiveLevel(opt.level, selAllCastMods, power, casting);
   const boostedTag = optEffLvl > opt.level ? (" \u2192 Level " + optEffLvl) : "";
   const lackTotal = !bypassCastRes && totalCost > 0 && pState.poolMax > 0 && totalCost > pState.remaining;
   const lackFecCap = !bypassCastRes && pState.poolType !== "Tech" && fecCap.active && extraFecC > fecCap.remaining;
   const verbSuffix = " & " + commitVerb;
   const btnLbl = (opt.preSpent || isPowerPreSpent)
    ? ((opt.labelOverride || (opt.level === 0 ? "Release readied" : ("Release readied \u00b7 Level " + opt.level))) + boostedTag + verbSuffix)
    : opt.freeCastId
    ? ((opt.labelOverride || "Cast free") + " (" + opt.freeLeft + "/" + opt.freeMax + " left" + boostedTag + ")" + verbSuffix)
    : opt.level === 0
    ? (totalCost > 0 ? ("Cast at-will (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + ")" + verbSuffix) : ("Cast at-will" + boostedTag + verbSuffix))
    : ((opt.labelOverride || ("Cast Level " + opt.level)) + " (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + ")" + verbSuffix);
   const btn = appendText(actionRow, "button", btnLbl);
   btn.type = "button";
   btn.className = "restPrimary castExecBtn";
   btn.dataset.castLevel = String(opt.level);
   btn.dataset.wapCommitBtn = "true";
   const optReason = opt.reason || (lackFecCap ? "Exceeds Force-Empowered Casting cap." : (lackTotal ? ("Needs " + totalCost + " " + pState.poolType + " points (" + pState.remaining + " left)") : ""));
   const allReason = reasons[0] || optReason;
   btn.disabled = Boolean(allReason);
   if (allReason) {
    btn.setAttribute("aria-label", btnLbl + " (" + allReason + ")");
    if (optReason && !hintReasons.includes(optReason)) hintReasons.push(optReason);
    btn.setAttribute("aria-describedby", (focusStatus.blocked && !st.bypassCastingFocus) ? "castFocusNotice" : "castDisabledHint");
   }
   btn.addEventListener("click", () => {
    if (btn.disabled) return;
    const wfNow = computeWf("", "prepare");
    const selWNow = wfNow.selectedWeapon;
    const liveItemNow = (selWNow && selWNow.sourceKind !== "statblock" && !selWNow.isUnarmed) ? selWNow.item : null;
    const curStatsNow = selWNow?.stats || null;
    const resPlan = wfNow.weaponFlow?.resourcePlan || null;
    const stagedList = (wfNow.weaponFlow?.stagedPreAttackRiders || []).filter(r => {
     const k = resolveRiderKey(r);
     return k && st.stagedPreAttackKeys.has(k);
    });
    const usedOnCastMods = getSelectedOnCastMods();
    const usedCompanionBoosts = getSelectedCompanionBoosts();
    const effLvl = resolveOnCastEffectiveLevel(opt.level, [...usedOnCastMods, ...usedCompanionBoosts], power, casting);
    const usedFec = selFecList();
    const spentInsp = Boolean(canCastInspire && st.spendInspiration);
    const liveSessBefore = getLiveSession();
    const stagedCrbsNow = (resolveConsumableRollBonuses(profile, liveSessBefore, { domain: "attack" })?.eligible || [])
     .filter(c => st.stagedConsumableBonusIds.has(String(c.id || "")));
    const prevStagedCrbIds = Array.from(st.stagedConsumableBonusIds);
    const endedCrbConcKeys = new Set();
    if (typeof beginWeaponAttackStepCommitPure === "function") {
     beginWeaponAttackStepCommitPure(liveSessBefore, st.txState, "prepare", { mutateInPlace: true, nextStep: "outcome" });
    }
    const extraOnBeforeCommit = (next, activeProf) => {
     if (liveItemNow && resPlan) {
      const weapon = (next.equipped || []).find(g => g && g.id === liveItemNow.id && g.equipped);
      if (weapon) {
       if (resPlan.loadedShots != null && resPlan.loadedAmmoSpend > 0) {
        setWeaponLoadedShots(weapon, curStatsNow?.modalModeName, Math.max(0, resPlan.loadedShots - resPlan.loadedAmmoSpend));
       }
       if (resPlan.poisonShotSpend > 0 && Array.isArray(next.consumableEffects)) {
        next.consumableEffects = next.consumableEffects.filter(ce => {
         if (!ce?.poison || ce.targetItemId !== weapon.id || !(ce.poison.shotsMax > 0)) return true;
         const rem = Math.max(0, Number(ce.poison.shotsRemaining ?? ce.poison.shotsMax) - resPlan.poisonShotSpend);
         ce.poison.shotsRemaining = rem;
         return rem > 0;
        });
       }
       if (resPlan.inventoryAmmoSpend > 0 && resPlan.perShotAmmoName) {
        consumeInventoryItem(next, resPlan.perShotAmmoName, resPlan.inventoryAmmoSpend);
       }
       if (resPlan.thrownWeaponSpend > 0) {
        const curQty = Math.max(1, Number(weapon.quantity) || 1);
        const curEq = itemEquippedQty(weapon);
        if (curQty > 1) {
         weapon.quantity = curQty - 1;
         setItemEquippedQty(weapon, Math.max(0, Math.min(weapon.quantity, curEq - 1)));
        } else {
         next.equipped = next.equipped.filter(g => g.id !== weapon.id);
        }
       }
       recordWeaponAttack(next, weapon);
      }
     }
     for (const sr of stagedList) {
      const sk = resolveRiderKey(sr);
      _applyWeaponRiderInTransaction(sr, next, activeProf || profile, { contestOutcome: sk ? (st.contestOutcomes[sk] || "") : "" });
     }
     if (stagedCrbsNow.length > 0) {
      const cRes = consumeConsumableRollBonusesPure(next, stagedCrbsNow, { profile: activeProf || profile });
      for (const ec of (cRes?.receipt?.endedConcentrations || [])) {
       if (ec?.powerName) endedCrbConcKeys.add(normalizeName(ec.powerName));
      }
     }
    };
    const hasQuickenedBonusNow = fecOptions.some(o => st.selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
    const effectiveCastingPeriod = (hasQuickenedBonusNow && power.castingPeriod === "Action") ? "BonusAction" : power.castingPeriod;
    castPower(power.name, opt.level, false, "", null, {
     actorAdapter: adapter.isCustom ? (adapter.raw || adapter) : null,
     effectiveCastingPeriod,
     freeCastId: opt.freeCastId || "",
     freeMax: opt.freeMax || 0,
     costOverride: opt.cost,
     isInnateAtWill: Boolean(opt.isInnateAtWill),
     readiedRelease: isReadiedRelease,
     powerPreSpent: isPowerPreSpent,
     skipTurnSlotSpend: Boolean(castDraft?.skipTurnSlotSpend || isReadiedRelease),
     fecCost: extraFecC,
     fecNames: usedFec,
     onCastModifiers: usedOnCastMods,
     companionBoosts: usedCompanionBoosts,
     onCastPointCost: extraOnCastC,
     effectiveCastLevel: effLvl,
     spendInspiration: spentInsp,
     onBeforeCommit: extraOnBeforeCommit
    });
    if (typeof recordWeaponAttackStepMutationPure === "function") {
     recordWeaponAttackStepMutationPure(st.txState, "prepare", { mutateInPlace: true });
    }
    const postActor = adapter.getActor() || { profile, session };
    const postPool = castingPoolState(postActor.profile, postActor.session, power, castingStats(postActor.profile, postActor.session));
    const remStr = postPool.poolMax > 0
     ? (postPool.baseRemaining + "/" + postPool.poolMax + " " + postPool.poolType + " Points left")
     : "Innate casting";
    const companionBoostNotes = usedCompanionBoosts.map(b => {
     const lbl = (b.companionName ? (b.companionName + ": ") : "") + (b.grantName || b.name || "Boost");
     return b.shortEffect ? (lbl + " (" + b.shortEffect + ")") : lbl;
    });
    const committedCrbsNow = stagedCrbsNow.map(c => ({
     ...c,
     endedConcentration: Boolean(c.endsPowerOnUse && endedCrbConcKeys.has(normalizeName(c.specEffectName || c.effectName || c.label || "")))
    }));
    const crbSummaryNotes = _formatConsumedCrbSummaryItems(committedCrbsNow);
    const crbCalcNow = computeSelectedConsumableRollBonuses(committedCrbsNow);
    let committedAtkLabel = wfNow.weaponFlow?.preparePreview?.attackLabel || wfNow.toHitDisplay || "\u2014";
    if (crbCalcNow.flatBonus !== 0 || crbCalcNow.bonusDice.length > 0) {
     const rModsNow = wfNow.weaponFlow?.preparePreview?.riderModifiers || null;
     const basePenNow = (Number(wfNow.weaponFlow?.extraPenalty) || 0) - (Number(rModsNow?.attackBonusFlat) || 0);
     const baseDiceNow = Array.isArray(rModsNow?.attackBonusDice) ? rModsNow.attackBonusDice : [];
     if (curStatsNow) {
      committedAtkLabel = formatWeaponToHitDisplay(curStatsNow, basePenNow - crbCalcNow.flatBonus, [...baseDiceNow, ...crbCalcNow.bonusDice]);
     } else if (Number.isFinite(Number(wfNow.toHit))) {
      committedAtkLabel = formatToHitDisplay(Number(wfNow.toHit) + crbCalcNow.flatBonus, [...baseDiceNow, ...crbCalcNow.bonusDice]);
     }
    }
    st.committedConsumableBonuses = committedCrbsNow;
    st.castResult = {
     opt,
     effLvl,
     totalSpent: totalCost,
     pType: postPool.poolType,
     remStr,
     weaponName: selWNow?.name || "Weapon",
     attackLabel: committedAtkLabel,
     commitSummary: [...(resPlan?.summaryItems || []).filter(s => !/inspiration/i.test(String(s || ""))), ...companionBoostNotes, ...crbSummaryNotes, ...(spentInsp ? ["Spent Inspiration (Advantage)"] : [])],
     extraFlatDmg,
     appliedEffectId: null,
     usedInspiration: spentInsp,
     usedFec,
     usedOnCastMods,
     usedCompanionBoosts,
     committedConsumableBonuses: committedCrbsNow
    };
    st.undoStack.push({ kind: "commit", step: "prepare", prevStagedCrbIds });
    st.undoCount = st.undoStack.length;
    st.committed = true;
    for (const k of st.stagedPreAttackKeys) st.committedPreAttackKeys.add(k);
    st.stagedPreAttackKeys.clear();
    st.stagedConsumableBonusIds.clear();
    st.spendInspiration = false;
    st.step = "outcome";
    st.outcome = "";
    castDraft.stage = "resolved";
    rerender();
   });
  }
  if (hintReasons.length) {
   disabledHint.textContent = hintReasons.join(" \u00b7 ");
   disabledHint.hidden = false;
  }
 } else if (activeStep === "outcome") {
  // Step 2 — Roll & Outcome (strictly post-roll before outcome adjusters + Hit / Critical Hit / Miss picker)
  const cr = st.castResult;
  const wf = computeWf("", "outcome");
  const pane = appendText(body, "div", "");
  pane.className = "weaponStepPane";
  pane.dataset.weaponStepPane = "outcome";

  renderCommitBanner(pane, cr);
  if (st.isFollowUpAttack && st.followUpContext) _renderFollowUpContextBanner(pane, st.followUpContext);

  const refStrip = appendText(pane, "div", "");
  refStrip.id = "castWeaponOutcomeSummary";
  refStrip.className = "weaponResultSummary";
  refStrip.setAttribute("aria-live", "polite");
  const addOutcomeCell = (key, label, value, valCls = "weaponResultValue", tag = "strong") => {
   const c = appendText(refStrip, "div", "");
   c.className = "weaponResultCell";
   c.dataset.resultCell = key;
   appendText(c, "span", label).className = "weaponResultLabel";
   appendText(c, tag, value).className = valCls;
  };
  const atkLabel = cr?.attackLabel || wf.weaponFlow?.preparePreview?.attackLabel || wf.toHitDisplay || "\u2014";
  addOutcomeCell("attack", "Attack", atkLabel);
  const rm = buildCombinedRollMode(wf, Boolean(cr.usedInspiration));
  if (rm) addOutcomeCell("rollMode", "Roll", rm.summary || "Normal", "weaponRollModeTag" + (rm.tone ? (" is-" + rm.tone) : ""), "span");
  if (wf.weaponFlow?.preparePreview?.ignoresShieldAC || (wf.weaponFlow?.preparePreview?.coverReduction || 0) > 0) {
   addOutcomeCell("targetModifiers", "Target Modifiers", [
    wf.weaponFlow.preparePreview.ignoresShieldAC ? "Ignores shield AC" : "",
    wf.weaponFlow.preparePreview.coverReduction > 0 ? ("\u2212" + wf.weaponFlow.preparePreview.coverReduction + " cover") : ""
   ].filter(Boolean).join(" \u00b7 "));
  }

  // Strictly allowPostRollBeforeOutcome adjusters (e.g., Precision Attack)
  const postRollAdjustRiders = (wf.weaponFlow?.riderBuckets?.preAttack || []).filter(r => r?.allowPostRollBeforeOutcome && !st.committedPreAttackKeys.has(resolveRiderKey(r)));
  if (postRollAdjustRiders.length > 0) {
   const rSec = appendText(pane, "section", "");
   rSec.id = "weaponAttackPostRollAdjust";
   rSec.className = "weaponRiderSection weaponPostRollAdjust";
   rSec.setAttribute("aria-label", "Adjust roll before outcome");
   const grp = appendText(rSec, "div", "");
   grp.className = "weaponRiderGroup";
   grp.dataset.riderGroup = "postRollAdjust";
   appendText(grp, "div", "Adjust roll before outcome").className = "weaponRiderSubhead";
   const listEl = appendText(grp, "div", "");
   listEl.className = "weaponRiderList";
   for (const rider of postRollAdjustRiders) {
    const rKey = resolveRiderKey(rider);
    const alreadyApplied = st.postRollAdjustKeys.has(rKey);
    _renderWeaponRiderRow(listEl, rider, profile, session, null, dialogEl, {
     mode: "execute",
     phaseLabel: "Adjust roll before outcome",
     isIncluded: alreadyApplied,
     disableAfterApplied: alreadyApplied,
     beforeExecute: () => {
      if (typeof beginWeaponAttackStepCommitPure === "function") {
       beginWeaponAttackStepCommitPure(getLiveSession(), st.txState, "outcome", { mutateInPlace: true });
      }
     },
     onExecuted: (_r, didMutate) => {
      st.postRollAdjustKeys.add(rKey);
      if (didMutate !== false) {
       if (typeof recordWeaponAttackStepMutationPure === "function") {
        recordWeaponAttackStepMutationPure(st.txState, "outcome", { mutateInPlace: true });
       }
       st.undoStack.push({ kind: "postRollAdjust", key: rKey, step: "outcome" });
       st.undoCount = st.undoStack.length;
      }
      rerender();
     }
    });
   }
  }

  // Helper to apply/remove hit-gated ongoing effect
  const syncOngoingForOutcome = (nextOutcome) => {
   if (!power.ongoing) return;
   const shouldApply = (nextOutcome === "hit" || nextOutcome === "crit") && !isDebuff;
   if (shouldApply && !cr.appliedEffectId && typeof adapter.update === "function") {
    if (typeof beginWeaponAttackStepCommitPure === "function") {
     beginWeaponAttackStepCommitPure(getLiveSession(), st.txState, "result", { mutateInPlace: true });
    }
    const newEffId = newID();
    adapter.update("Applied " + power.name + " (hit)", (next, prof) => {
     next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== normalizeName(power.name));
     const entry = buildPowerEffectEntry(power, cr.effLvl, "", null, Boolean(power.concentration), prof || profile, next, {});
     entry.id = newEffId;
     next.effects.push(entry);
    }, { spendTurnSlot: false });
    if (typeof recordWeaponAttackStepMutationPure === "function") {
     recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
    }
    cr.appliedEffectId = newEffId;
    st.undoStack.push({ kind: "hitOngoing", effectId: newEffId, step: "result" });
    st.undoCount = st.undoStack.length;
   } else if (nextOutcome === "miss" && cr.appliedEffectId && typeof adapter.update === "function") {
    if (typeof beginWeaponAttackStepCommitPure === "function") {
     beginWeaponAttackStepCommitPure(getLiveSession(), st.txState, "result", { mutateInPlace: true });
    }
    const remId = cr.appliedEffectId;
    adapter.update("Removed " + power.name + " (miss)", next => {
     next.effects = (next.effects || []).filter(e => e && e.id !== remId && normalizeName(e.name) !== normalizeName(power.name));
    }, { spendTurnSlot: false });
    if (typeof recordWeaponAttackStepMutationPure === "function") {
     recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
    }
    cr.appliedEffectId = null;
    st.undoStack.push({ kind: "missRemoveOngoing", effectId: remId, step: "result" });
    st.undoCount = st.undoStack.length;
   }
  };

  // Equal-column SW5e RAW Outcome Decision Bar (mirroring openWeaponAttack)
  const outSection = appendText(pane, "div", "");
  outSection.className = "weaponOutcomeSection";
  appendText(outSection, "span", "Attack roll result").className = "weaponModeLabel";
  const outGroup = appendText(outSection, "div", "");
  outGroup.className = "weaponOutcomeGroup";
  outGroup.setAttribute("role", "group");
  outGroup.setAttribute("aria-label", "Attack roll result");
  for (const [id, lbl, cls] of [["hit", "Hit", ""], ["crit", "Critical Hit", " is-crit"], ["miss", "Miss", " is-miss"]]) {
   const btn = appendText(outGroup, "button", lbl);
   btn.type = "button";
   btn.className = "weaponOutcomeBtn" + cls;
   btn.dataset.outcome = id;
   btn.setAttribute("aria-pressed", String(st.outcome === id));
   btn.addEventListener("click", () => {
    if (id === "miss") {
     st.activeDamageGrantKeys.clear();
     st.includeKill = false;
    }
    syncOngoingForOutcome(id);
    const outEvents = _collectWeaponOutcomeTurnEvents(id, wf.weaponFlow || wf, wf.weaponStats || wf.stats || null, wf.weaponItem || wf.item || null, st);
    const liveSessNow = getLiveSession();
    if (outEvents.length && !adapter?.isGmEmbedded && liveSessNow?.playerCombat?.active && typeof adapter.update === "function") {
     if (typeof beginWeaponAttackStepCommitPure === "function") {
      beginWeaponAttackStepCommitPure(liveSessNow, st.txState, "result", { mutateInPlace: true });
     }
     adapter.update(power.name + " · " + lbl, next => {
      if (!next.playerCombat?.active) return;
      if (!next.playerCombat.turnEconomy) next.playerCombat.turnEconomy = createDefaultTurnEconomy(Boolean(next.reactionUsed));
      recordTurnEventPure(next.playerCombat.turnEconomy, outEvents, { mutateInPlace: true });
     }, { spendTurnSlot: false });
     if (typeof recordWeaponAttackStepMutationPure === "function") {
      recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
     }
     st.undoStack.push({ kind: "postRoll", step: "result" });
     st.undoCount = st.undoStack.length;
    }
    transitionWeaponAttackStepPure(st, "result", { mutateInPlace: true, outcome: id });
    rerender();
   });
  }

  if (!st.outcome) {
   const reqCue = appendText(pane, "p", "Choose an outcome to record");
   reqCue.className = "muted weaponResultHint";
   reqCue.dataset.outcomeRequiredCue = "true";
  }
  // Footer Actions: Undo / Done (no Cast again in Step 2)
  const actRow = appendText(pane, "div", "");
  actRow.className = "castResolvedActions";
  renderUndoButton(actRow);
  const doneBtn = appendText(actRow, "button", "Done");
  doneBtn.type = "button";
  doneBtn.id = "castWeaponDoneBtn";
  doneBtn.className = !st.outcome ? "ghost" : "primaryBtn";
  if (!st.outcome) {
   doneBtn.disabled = true;
   doneBtn.setAttribute("aria-label", "Done (choose an outcome to record)");
  }
  doneBtn.addEventListener("click", () => {
   st.closingConfirmed = true;
   getElementById("castDialog")?.close();
  });
 } else {
  // Step 3 — Resolve Result (strictly hides #weaponAttackPostRollAdjust and .weaponOutcomeSection)
  const cr = st.castResult;
  const wf = computeWf(st.outcome, "result");
  const pane = appendText(body, "div", "");
  pane.className = "weaponStepPane";
  pane.dataset.weaponStepPane = "result";

  renderCommitBanner(pane, cr);
  if (st.isFollowUpAttack && st.followUpContext) _renderFollowUpContextBanner(pane, st.followUpContext);

  // Live reference summary strip
  const refStrip = appendText(pane, "div", "");
  refStrip.id = "castWeaponResultSummary";
  refStrip.className = "weaponResultSummary";
  refStrip.setAttribute("aria-live", "polite");
  const addCell = (key, label, value, valCls = "weaponResultValue", tag = "strong") => {
   const c = appendText(refStrip, "div", "");
   c.className = "weaponResultCell";
   c.dataset.resultCell = key;
   appendText(c, "span", label).className = "weaponResultLabel";
   appendText(c, tag, value).className = valCls;
  };
  const atkLabel = wf.weaponFlow?.preparePreview?.attackLabel || wf.toHitDisplay || "\u2014";
  addCell("attack", "Attack", atkLabel);
  const dmgTitle = st.outcome === "crit" ? "Critical Damage" : (st.outcome === "miss" ? "Result" : "Damage");
  const isDamagingOutcome = st.outcome === "hit" || st.outcome === "crit";
  const _wapLiveProf = adapter.getActor()?.profile || profile;
  const _wapLiveSess = getLiveSession();
  const _wapDmgTypes = (wf.weaponFlow?.resultStep?.damageTypes || []).map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
  const _wapPrimaryType = _wapDmgTypes[0] || String(wf.primaryDamageType || "").trim().toLowerCase();
  const _wapIsOwnTurn = _wapLiveSess?.playerCombat?.active ? _wapLiveSess.playerCombat.phase !== "offTurn" : true;
  const _wapPowerTypeLow = String(power.type || "").trim().toLowerCase();
  const _wapPowerScope = _wapPowerTypeLow.includes("tech") ? "techPower" : (_wapPowerTypeLow.includes("force") ? "forcePower" : "power");
  const _wapWeaponScope = wf.selectedWeapon?.stats?.isRanged ? "rangedWeapon" : "meleeWeapon";
  const _wapScopes = ["weapon", _wapWeaponScope, _wapPowerScope, "power"];
  if (_wapPowerScope === "techPower") _wapScopes.push("techPowerOrFeature");
  if (_wapPowerScope === "forcePower") _wapScopes.push("forcePowerOrFeature");
  const _wapDrResolved = isDamagingOutcome
   ? _resolveDamageRidersForScopes(_wapLiveProf, _wapLiveSess, _wapScopes, {
    primaryDamageType: _wapPrimaryType,
    damageTypes: _wapDmgTypes.length ? _wapDmgTypes : (_wapPrimaryType ? [_wapPrimaryType] : []),
    powerTier: (Number(power.level) || 0) > 0 ? "leveled" : "atWill",
    powerDelivery: "weapon_attack",
    isOwnTurn: _wapIsOwnTurn
   })
   : { eligible: [], all: [] };
  const _wapDrMods = (isDamagingOutcome && st.selectedDamageRiders.size > 0 && typeof computeSelectedDamageRiderModifiers === "function")
   ? computeSelectedDamageRiderModifiers(_wapLiveProf, _wapLiveSess, Array.from(st.selectedDamageRiders.values()), { isCrit: st.outcome === "crit", primaryDamageType: _wapPrimaryType })
   : null;
  const dpg = wf.weaponFlow?.resultStep?.damagePhaseGrants || wf.weaponFlow?.damagePhaseGrants || null;
  const applyCondMinRoll = Boolean(isDamagingOutcome && dpg?.minRoll?.conditional && dpg.minRoll.active && dpg.minRoll.perDie > 0);
  const step3ExtraFlat = Math.max(0, Math.trunc(Number(cr.extraFlatDmg) || 0));
  const step3RiderMods = isDamagingOutcome ? (wf.weaponFlow?.resultStep?.riderModifiers || null) : null;
  const step3RiderExtraTerms = Array.isArray(step3RiderMods?.extraDamageTerms) ? step3RiderMods.extraDamageTerms : [];
  const step3RiderBonus = Math.trunc(Number(step3RiderMods?.damageBonus) || 0);
  const fmtStep3Dmg = (comps, baseNot, isCritOut = false) => {
   const hasRiderAdd = step3RiderExtraTerms.length > 0 || step3RiderBonus !== 0;
   const hasDrAdd = Boolean(_wapDrMods && Array.isArray(_wapDrMods.components) && _wapDrMods.components.length);
   if ((step3ExtraFlat > 0 || applyCondMinRoll || hasRiderAdd || hasDrAdd) && Array.isArray(comps) && comps.length) {
    const adj = comps.map(c => {
     if (applyCondMinRoll && c && !String(c.sourceKind || "").startsWith("power")) {
      return { ...c, minRollPerDie: dpg.minRoll.perDie, minRollCondition: "" };
     }
     return c;
    });
    for (const ex of step3RiderExtraTerms) {
     const rawF = String(ex?.formula || "").trim();
     const parsed = rawF ? parseDiceFormula(rawF, { allowSuffix: true }) : null;
     if (parsed && Array.isArray(parsed.terms) && parsed.terms.length) {
      const mult = (isCritOut && ex.doublesOnCrit !== false) ? 2 : 1;
      const terms = parsed.terms.map(t => ({ count: Math.trunc(Number(t.count) || 0) * mult, die: Math.trunc(Number(t.die) || 0) })).filter(t => t.count > 0 && t.die > 0);
      const bonus = Math.trunc(Number(parsed.bonus) || 0);
      if (terms.length || bonus !== 0) {
       adj.push({
        terms,
        bonus,
        damageType: String(ex.damageType || wf.primaryDamageType || "").trim().toLowerCase(),
        sourceKind: "rider",
        ...(ex.sourceName ? { label: ex.sourceName } : {})
       });
      }
     }
    }
    const totFlat = step3ExtraFlat + step3RiderBonus;
    if (totFlat !== 0) adj.push({ terms: [], count: 0, die: 0, bonus: totFlat, damageType: wf.primaryDamageType || "" });
    if (hasDrAdd && typeof formatDamageRiderAdjustedDamage === "function") {
     return formatDamageRiderAdjustedDamage(adj, _wapDrMods);
    }
    return formatGroupedDamageNotation(adj);
   }
   if (hasDrAdd && baseNot && typeof formatDamageRiderAdjustedDamage === "function") {
    return formatDamageRiderAdjustedDamage(baseNot, _wapDrMods);
   }
   return baseNot || "\u2014";
  };
  const dmgVal = st.outcome === "miss"
   ? "Miss \u2014 no weapon or power damage"
   : (st.outcome === "crit" ? fmtStep3Dmg(wf.critDamageComponents, wf.critDamageNotation, true) : fmtStep3Dmg(wf.hitDamageComponents, wf.hitDamageNotation, false));
  addCell("damage", dmgTitle, dmgVal, "weaponResultValue" + (st.outcome === "crit" ? " is-crit" : (st.outcome === "miss" ? " is-miss" : "")));
  const rm = buildCombinedRollMode(wf, Boolean(cr.usedInspiration));
  if (rm) addCell("rollMode", "Roll", rm.summary || "Normal", "weaponRollModeTag" + (rm.tone ? (" is-" + rm.tone) : ""), "span");
  if (isDamagingOutcome && dpg?.minRoll && dpg.minRoll.active) {
   addCell("minRoll", "Minimum Roll", dpg.minRoll.summary);
  }
  if (isDamagingOutcome && Array.isArray(dpg?.rerollRules) && dpg.rerollRules.length) {
   const activeRerolls = dpg.rerollRules.filter(r => r.active);
   if (activeRerolls.length) addCell("damageRerolls", "Damage Rerolls", activeRerolls.map(r => r.summary).join(" \u00b7 "));
  }
  if (isDamagingOutcome && dpg?.damageRollMode === "pmax") {
   const pmaxSrc = (dpg.damageRollModeSources || []).filter(Boolean).join(", ");
   addCell("damageRollMode", "Damage Roll", "Advantage \u2014 roll twice, take higher" + (pmaxSrc ? (" (" + pmaxSrc + ")") : ""));
  }
  const castMaxCue = isDamagingOutcome ? formatWeaponMaximizeCue(dpg?.maximizeDamage) : "";
  if (castMaxCue) addCell("damageRule", "Damage Rule", castMaxCue);
  const castSecTargetCue = isDamagingOutcome ? formatWeaponSecondaryTargetCue(dpg?.secondaryTargetTerms) : "";
  if (castSecTargetCue) addCell("secondaryTarget", "Secondary Target", castSecTargetCue);
  if (isDamagingOutcome && st.outcome === "crit" && dpg?.critBonus?.summary) {
   addCell("critBonus", "Crit Bonus", dpg.critBonus.summary);
  }
  let onHitSaveResModel = null;
  if (isDamagingOutcome && wf.onHitSave) {
   const liveActor = (typeof adapter?.getActor === "function" ? adapter.getActor() : null) || { profile, session };
   const abilFull = _normalizeCastingAbilityName(wf.onHitSave.ability) || wf.onHitSave.ability;
   const saveDcVal = wf.onHitSave.dc != null ? Math.trunc(Number(wf.onHitSave.dc)) : null;
   if (st.onHitSaveOutcome === "fail" || st.onHitSaveOutcome === "success") {
    const saveRiders = [];
    for (const r of (Array.isArray(wf.onHitRolls) ? wf.onHitRolls : [])) {
     if (!r?.label) continue;
     const lbl = interpolateRuleTokens(String(r.label), liveActor.profile, liveActor.session, { power, alignment: power.alignment || "" }).trim();
     if (lbl) saveRiders.push({ timing: "onFailedSave", note: lbl });
    }
    for (const cond of (Array.isArray(wf.onHitConditions) ? wf.onHitConditions : [])) {
     if (cond) saveRiders.push({ timing: "onFailedSave", condition: String(cond) });
    }
    const saveStateChanges = [];
    const spentPts = Math.max(0, Math.trunc(Number(cr.totalSpent) || 0));
    const pTypeLabel = cr.poolType || (power.type === "Tech" ? "Tech" : "Force");
    if (spentPts > 0) {
     saveStateChanges.push({ kind: "resource", label: pTypeLabel + " Points", detail: "−" + spentPts + " " + pTypeLabel + " " + (spentPts === 1 ? "point" : "points") + (cr.remStr ? (" · " + cr.remStr) : "") });
    } else if (cr.remStr) {
     saveStateChanges.push({ kind: "resource", label: "Cast Cost", detail: "Free cast · " + cr.remStr });
    }
    if (cr.weaponName) saveStateChanges.push({ kind: "weapon", label: "Weapon", detail: cr.weaponName + (cr.ammoSpent ? " (ammo spent)" : "") + (cr.thrownSpent ? " (thrown)" : "") });
    if (power.concentration) saveStateChanges.push({ kind: "concentration", label: "Concentration", detail: "Concentrating on " + power.name });
    if (cr.usedInspiration) saveStateChanges.push({ kind: "inspiration", label: "Inspiration", detail: "Spent Inspiration (Advantage)" });
    if (cr.usedSurge) saveStateChanges.push({ kind: "powerSurge", label: "Power Surge", detail: "Applied" });
    onHitSaveResModel = buildSaveResolutionResultModel(liveActor.profile, liveActor.session, {
     perspective: "source",
     outcome: st.onHitSaveOutcome,
     ability: abilFull,
     dc: saveDcVal,
     saveEffect: wf.onHitSave.effect || "none",
     halfOnSuccess: wf.onHitSave.effect === "half",
     riders: saveRiders,
     targetName: power.name,
     featureName: power.name,
     stateChanges: saveStateChanges
    });
    addCell("onHitSaveOutcome", "On-Hit Save Outcome", onHitSaveResModel.outcomeLabel, "weaponResultValue" + (onHitSaveResModel.outcome === "success" ? " is-miss" : ""));
    const sParts = [];
    if (onHitSaveResModel.saveMath.effectiveDc !== null) sParts.push("DC " + onHitSaveResModel.saveMath.effectiveDc);
    if (onHitSaveResModel.ability) sParts.push(onHitSaveResModel.ability);
    addCell("onHitSave", "On-Hit Save", sParts.join(" · ") || (abilFull + " save"));
   } else {
    addCell("onHitSave", "On-Hit Save", abilFull + " save" + (saveDcVal != null ? (" DC " + saveDcVal) : ""));
   }
  }
  if (isDamagingOutcome && !onHitSaveResModel && Array.isArray(wf.onHitConditions) && wf.onHitConditions.length) {
   addCell("conditions", "On-Hit Conditions", wf.onHitConditions.join(", "));
  }
  if (isDamagingOutcome && Array.isArray(wf.secondaryRolls) && wf.secondaryRolls.length) {
   const sText = wf.secondaryRolls.map(r => {
    const base = (WAP_TRIGGER_LABELS[r.trigger] || r.trigger || "Secondary") + ": " + formatWapSecondaryRollSummary(r);
    return (r.trigger === "attackerHidden" && st.activeSecondaryTriggers.has("attackerHidden")) ? (base + " (included above)") : base;
   }).join(" \u00b7 ");
   addCell("secondary", "Secondary / Triggered", sText);
  }
  if (isDamagingOutcome && Array.isArray(wf.secondaryTriggerEffects) && wf.secondaryTriggerEffects.length) {
   const secCondNames = [];
   for (const ef of wf.secondaryTriggerEffects) {
    if (ef?.condition) {
     const list = Array.isArray(ef.condition) ? ef.condition : [ef.condition];
     for (const cn of list) if (cn) secCondNames.push(cn + " (on secondary trigger)");
    }
   }
   if (secCondNames.length) addCell("secondaryConditions", "Secondary Condition", secCondNames.join(", "));
  }
  if (isDamagingOutcome && wf.onHitSave && !onHitSaveResModel) {
   const abilFull = _normalizeCastingAbilityName(wf.onHitSave.ability) || wf.onHitSave.ability;
   const saveDcVal = wf.onHitSave.dc != null ? Math.trunc(Number(wf.onHitSave.dc)) : null;
   const outSec = appendText(pane, "section", "");
   outSec.id = "castWeaponOnHitSavePicker";
   outSec.className = "weaponOutcomeSection";
   outSec.dataset.onHitSavePicker = "true";
   outSec.setAttribute("aria-label", "On-hit saving throw outcome");
   appendText(outSec, "div", "On-Hit Save · " + abilFull + " saving throw" + (saveDcVal != null ? (" · DC " + saveDcVal) : "")).className = "weaponRiderSubhead";
   const grp = appendText(outSec, "div", "");
   grp.className = "weaponOutcomeGroup";
   grp.setAttribute("role", "group");
   grp.setAttribute("aria-label", "Choose on-hit save outcome");
   const failBtn = appendText(grp, "button", "Failed Save");
   failBtn.type = "button";
   failBtn.className = "weaponOutcomeBtn";
   failBtn.dataset.onHitSaveOutcome = "fail";
   failBtn.addEventListener("click", () => {
    st.onHitSaveOutcome = "fail";
    rerender();
   });
   const saveBtn = appendText(grp, "button", "Saved");
   saveBtn.type = "button";
   saveBtn.className = "weaponOutcomeBtn";
   saveBtn.dataset.onHitSaveOutcome = "success";
   saveBtn.addEventListener("click", () => {
    st.onHitSaveOutcome = "success";
    rerender();
   });
  } else if (onHitSaveResModel) {
   const sEffSec = appendText(pane, "section", "");
   sEffSec.id = "castWeaponOnHitSaveEffects";
   sEffSec.className = "weaponRiderSection";
   sEffSec.setAttribute("aria-label", "On-hit save resolution effects");
   let sRendered = false;
   const sRiderLines = [
    ...onHitSaveResModel.riders.conditions.map(c => "Condition: " + c),
    ...onHitSaveResModel.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
    ...onHitSaveResModel.riders.secondaryTargets.map(stItem => "Secondary target: " + (typeof stItem === "string" ? stItem : (stItem.label || stItem.summary || String(stItem)))),
    ...onHitSaveResModel.riders.notes
   ];
   if (sRiderLines.length) {
    sRendered = true;
    const remWrap = appendText(sEffSec, "div", "");
    remWrap.className = "weaponRiderGroup";
    appendText(remWrap, "div", "On-Hit Save Effects").className = "weaponRiderSubhead";
    for (const line of sRiderLines) appendText(remWrap, "p", line).className = "weaponRiderSummary";
   }
   const sGrants = (onHitSaveResModel.grants?.all || []).filter(g => g && (g.name || g.featureName || g.title));
   if (sGrants.length) {
    sRendered = true;
    const grp = appendText(sEffSec, "div", "");
    grp.className = "weaponRiderGroup";
    grp.dataset.riderGroup = "applicableGrants";
    appendText(grp, "div", "Applicable Grants").className = "weaponRiderSubhead";
    const listEl = appendText(grp, "div", "");
    listEl.className = "weaponRiderList";
    for (const g of sGrants) {
     const rowEl = appendText(listEl, "div", "");
     rowEl.className = "weaponRiderRow";
     const main = appendText(rowEl, "div", "");
     main.className = "weaponRiderMain";
     const gHead = appendText(main, "div", "");
     gHead.className = "weaponRiderHead";
     const gTitle = g.name || g.featureName || g.title || "Grant";
     const tBtn = appendText(gHead, "button", gTitle);
     tBtn.type = "button";
     tBtn.className = "ruleLink weaponRiderTitle";
     tBtn.addEventListener("click", ev => {
      const src = g.source || { kind: "feature", name: gTitle };
      if (openRuleElement(src, ev.currentTarget, { profile, session })) return;
      showInfo(gTitle, [["Context", "Save outcome grant"]], g.note || g.summary || "");
     });
     const gSummary = g.summary || g.note || "";
     if (gSummary) appendText(main, "div", gSummary).className = "weaponRiderSummary";
    }
   }
   if (!sRendered) {
    appendText(sEffSec, "p", "No additional on-hit save effects or downstream grants apply for this outcome.").className = "muted weaponResultHint";
   }
   if (onHitSaveResModel.stateChanges.length) {
    const chSec = appendText(pane, "section", "");
    chSec.id = "castWeaponOnHitSaveStateChanges";
    chSec.className = "weaponRiderSection";
    chSec.dataset.onHitSaveStateChanges = "true";
    chSec.setAttribute("aria-label", "Itemized state changes");
    const chWrap = appendText(chSec, "div", "");
    chWrap.className = "weaponRiderGroup";
    appendText(chWrap, "div", "State Changes").className = "weaponRiderSubhead";
    for (const sc of onHitSaveResModel.stateChanges) {
     appendText(chWrap, "p", sc.detail ? (sc.label + ": " + sc.detail) : sc.label).className = "weaponRiderSummary";
    }
   }
  }
  if (isDamagingOutcome && Array.isArray(dpg?.conditionalGrants) && dpg.conditionalGrants.length > 0) {
   const cgWrap = appendText(pane, "div", "");
   cgWrap.className = "weaponQuickToggles row wrap";
   cgWrap.dataset.damageGrantToggles = "true";
   for (const grant of dpg.conditionalGrants) {
    const active = Boolean(st.activeDamageGrantKeys && st.activeDamageGrantKeys.has(grant.key));
    const btnLabel = (active ? "Included \u00b7 " : "Include \u00b7 ") + grant.sourceName + (grant.condition ? (" (" + grant.condition + ")") : "") + (grant.shortLabel ? (" \u2014 " + grant.shortLabel) : "");
    const gBtn = appendText(cgWrap, "button", btnLabel);
    gBtn.type = "button";
    gBtn.className = "swPropChip";
    gBtn.dataset.damageGrantKey = grant.key;
    gBtn.setAttribute("aria-pressed", String(active));
    gBtn.addEventListener("click", () => {
     if (st.activeDamageGrantKeys.has(grant.key)) st.activeDamageGrantKeys.delete(grant.key);
     else st.activeDamageGrantKeys.add(grant.key);
     rerender();
    });
   }
  }

  if (isDamagingOutcome && (wf.weaponFlow?.riderBuckets?.onKill || []).length > 0) {
   const killWrap = appendText(pane, "div", "");
   killWrap.className = "weaponQuickToggles row wrap";
   killWrap.dataset.weaponKillToggleWrap = "true";
   const killBtn = appendText(killWrap, "button", st.includeKill ? "Target reduced to 0 HP \u00b7 Included" : "Target reduced to 0 HP");
   killBtn.type = "button";
   killBtn.className = "swPropChip";
   killBtn.dataset.weaponIncludeKill = "true";
   killBtn.setAttribute("aria-pressed", String(Boolean(st.includeKill)));
   killBtn.addEventListener("click", () => {
    st.includeKill = !st.includeKill;
    rerender();
   });
  }

  // Hit-gated ongoing debuff opt-in toggle (for targetDebuff powers on Hit/Crit only)
  if (power.ongoing && isDebuff && isDamagingOutcome) {
   const debWrap = appendText(pane, "div", "");
   debWrap.className = "weaponQuickToggles row wrap";
   const debBtn = appendText(debWrap, "button", cr.appliedEffectId ? "Tracking debuff on my sheet" : "Track debuff on my sheet");
   debBtn.type = "button";
   debBtn.className = "swPropChip";
   debBtn.dataset.wapTrackDebuff = "true";
   debBtn.setAttribute("aria-pressed", String(Boolean(cr.appliedEffectId)));
   debBtn.addEventListener("click", () => {
    if (typeof beginWeaponAttackStepCommitPure === "function") {
     beginWeaponAttackStepCommitPure(getLiveSession(), st.txState, "result", { mutateInPlace: true });
    }
    if (cr.appliedEffectId) {
     const remId = cr.appliedEffectId;
     adapter.update("Removed " + power.name, next => {
      next.effects = (next.effects || []).filter(e => e && e.id !== remId && normalizeName(e.name) !== normalizeName(power.name));
     }, { spendTurnSlot: false });
     cr.appliedEffectId = null;
     st.undoStack.push({ kind: "untoggleOngoing", effectId: remId, step: "result" });
    } else {
     const newEffId = newID();
     adapter.update("Tracked " + power.name + " (hit)", (next, prof) => {
      next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== normalizeName(power.name));
      const entry = buildPowerEffectEntry(power, cr.effLvl, "", null, Boolean(power.concentration), prof || profile, next, {});
      entry.id = newEffId;
      next.effects.push(entry);
     }, { spendTurnSlot: false });
     cr.appliedEffectId = newEffId;
     st.undoStack.push({ kind: "hitOngoing", effectId: newEffId, step: "result" });
    }
    if (typeof recordWeaponAttackStepMutationPure === "function") {
     recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
    }
    st.undoCount = st.undoStack.length;
    rerender();
   });
  }

  // Post-roll riders section
  const postWrap = appendText(pane, "section", "");
  postWrap.id = "castWeaponPostRiders";
  postWrap.className = "weaponRiderSection";
  postWrap.setAttribute("aria-label", "Post-roll riders");
  const _wapDrAllKeySet = new Set((_wapDrResolved?.eligible || []).flatMap(r => [normalizeName(r?.canonicalKey || ""), normalizeName(r?.id || ""), normalizeName(r?.name || "")]).filter(Boolean));
  const legal = (wf.weaponFlow?.resultStep?.legalPostRollRiders || []).filter(r => {
   if (!r) return false;
   if (r.action?.routedDamageRider || r.routedDamageRider) return false;
   const rk = normalizeName(r.canonicalKey || r.id || r.name || ""), rn = normalizeName(r.name || "");
   return !_wapDrAllKeySet.has(rk) && !_wapDrAllKeySet.has(rn);
  });
  if (st.outcome === "miss") {
   appendText(postWrap, "p", "Miss \u2014 no weapon damage, power damage, ongoing effect, or on-hit save applies.").className = "muted weaponResultHint";
  }
  if (legal.length) {
   const subLabel = st.outcome === "crit" ? "Critical Hit Riders" : (st.outcome === "miss" ? "On-Miss Riders" : "On-Hit Riders");
   const grp = appendText(postWrap, "div", "");
   grp.className = "weaponRiderGroup";
   appendText(grp, "div", subLabel).className = "weaponRiderSubhead";
   const listEl = appendText(grp, "div", "");
   listEl.className = "weaponRiderList";
   for (const rider of legal) {
    const rKey = resolveRiderKey(rider);
    _renderWeaponRiderRow(listEl, rider, profile, session, null, dialogEl, {
     mode: "execute",
     phaseLabel: subLabel,
     isIncluded: st.appliedPostRollKeys.has(rKey),
     onFollowUp: (fuRider) => {
      const res = beginWeaponAttackFollowUpPure(st, fuRider);
      if (!res.ok) return;
      const selWeaponItem = wf.selectedWeapon?.item || null;
      const selWeaponStats = wf.selectedWeapon?.stats || null;
      const fuLabel = "Follow-up \u00b7 " + (fuRider.title || fuRider.name || "Attack") + (res.spend?.bonusAction ? " (Bonus Action)" : "");
      adapter.update(fuLabel, (next, prof) => {
       _applyFollowUpSpendInTx(next, prof || profile, fuRider, res.spend, selWeaponItem, selWeaponStats);
      }, { spendTurnSlot: false });
      _copyFollowUpFlowState(st, res.flowState);
      st.onHitSaveOutcome = "";
      st.undoStack.push({ kind: "followUp", key: rKey, step: "outcome" });
      st.undoCount = st.undoStack.length;
      castDraft.stage = "resolved";
      rerender();
     },
     beforeExecute: () => {
      if (typeof beginWeaponAttackStepCommitPure === "function") {
       beginWeaponAttackStepCommitPure(getLiveSession(), st.txState, "result", { mutateInPlace: true });
      }
     },
     onExecuted: (_r, didMutate, spendAmount) => {
      st.selectedPostRollKeys.add(rKey);
      st.appliedPostRollKeys.add(rKey);
      if (Number.isFinite(spendAmount) && spendAmount > 0) {
       if (!st.riderSpendAmounts || typeof st.riderSpendAmounts !== "object") st.riderSpendAmounts = {};
       st.riderSpendAmounts[rKey] = Math.trunc(spendAmount);
      }
      if (didMutate !== false) {
       if (typeof recordWeaponAttackStepMutationPure === "function") {
        recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
       }
       st.undoStack.push({ kind: "postRoll", key: rKey, step: "result" });
       st.undoCount = st.undoStack.length;
      }
      rerender();
     }
    });
   }
  }
  if (isDamagingOutcome && _wapDrResolved.eligible.length) {
   const legK = new Set((legal || []).map(r => normalizeName(r?.canonicalKey || r?.id || r?.name || "")).filter(Boolean));
   const eligibleDrs = _wapDrResolved.eligible.filter(r => r && !legK.has(normalizeName(r.canonicalKey || r.id || r.name || "")) && !legK.has(normalizeName(r.name || "")));
   _renderDamageRiderRows(postWrap, eligibleDrs, {
    id: "castWeaponDamageTriggers",
    profile: _wapLiveProf,
    session: _wapLiveSess,
    selectedMap: st.selectedDamageRiders,
    optionsMap: st.damageRiderOptions,
    isCrit: st.outcome === "crit",
    primaryDamageType: _wapPrimaryType,
    onOptionChange: () => rerender(),
    onAdjustPoints: (dr, rKey, tTitle, selEntry, optState, pts) => {
     if (typeof refundDamageRiderSpendPure !== "function" || typeof applyDamageRiderSpendPure !== "function") return;
     const prevEntry = { ...selEntry };
     const simRef = refundDamageRiderSpendPure(_wapLiveSess, prevEntry.receipt, { mutateInPlace: false });
     const simApp = simRef.ok ? applyDamageRiderSpendPure(_wapLiveProf, simRef.session, dr, { mutateInPlace: false, pointsSpent: pts }) : { ok: false, reason: simRef.reason };
     if (!simApp.ok) {
      if (adapter.notify) adapter.notify(simApp.reason || "Insufficient resources");
      return;
     }
     if (typeof beginWeaponAttackStepCommitPure === "function") beginWeaponAttackStepCommitPure(_wapLiveSess, st.txState, "result", { mutateInPlace: true });
     let newReceipt = null;
     const r = adapter.update("Adjust " + tTitle + " (" + pts + ")", (nx, prof) => {
      refundDamageRiderSpendPure(nx, prevEntry.receipt, { mutateInPlace: true });
      const res = applyDamageRiderSpendPure(prof || _wapLiveProf, nx, dr, { mutateInPlace: true, pointsSpent: pts });
      if (res.ok) newReceipt = res.receipt;
     }, { spendTurnSlot: false });
     if (r !== false && newReceipt) {
      if (typeof recordWeaponAttackStepMutationPure === "function") recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
      optState.pointsSpent = pts;
      st.selectedDamageRiders.set(rKey, { ...selEntry, pointsSpent: pts, receipt: newReceipt });
      st.undoStack.push({ kind: "damageRider", action: "adjust", key: rKey, step: "result", prevEntry });
      st.undoCount = st.undoStack.length;
     }
     rerender();
    },
    onToggleInclude: (dr, rKey, tTitle, optState) => {
     const needsSpend = Boolean(dr.cost?.pool || dr.dualResource?.resourceId || dr.cadence === "oncePerTurn" || dr.cadence === "oncePerRound");
     if (needsSpend && typeof applyDamageRiderSpendPure === "function") {
      const check = applyDamageRiderSpendPure(_wapLiveProf, _wapLiveSess, dr, { mutateInPlace: false, pointsSpent: optState.pointsSpent });
      if (!check.ok) {
       if (adapter.notify) adapter.notify(check.reason || ("Cannot include " + tTitle));
       return;
      }
      if (typeof beginWeaponAttackStepCommitPure === "function") beginWeaponAttackStepCommitPure(_wapLiveSess, st.txState, "result", { mutateInPlace: true });
      let receipt = null;
      const r = adapter.update("Include " + tTitle, (nx, prof) => {
       const res = applyDamageRiderSpendPure(prof || _wapLiveProf, nx, dr, { mutateInPlace: true, pointsSpent: optState.pointsSpent });
       if (res.ok) receipt = res.receipt;
      }, { spendTurnSlot: false });
      if (r !== false && receipt) {
       if (typeof recordWeaponAttackStepMutationPure === "function") recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
       st.selectedDamageRiders.set(rKey, { rider: dr, pointsSpent: optState.pointsSpent, chosenDamageType: optState.chosenDamageType, extraFlatAmount: optState.extraFlatAmount, receipt, mutated: true });
       st.undoStack.push({ kind: "damageRider", action: "include", key: rKey, step: "result", receipt });
       st.undoCount = st.undoStack.length;
      }
     } else {
      st.selectedDamageRiders.set(rKey, { rider: dr, pointsSpent: optState.pointsSpent, chosenDamageType: optState.chosenDamageType, extraFlatAmount: optState.extraFlatAmount, receipt: null, mutated: false });
     }
     rerender();
    },
    onToggleRemove: (_dr, rKey, tTitle, selEntry) => {
     if (selEntry?.mutated && selEntry.receipt && typeof refundDamageRiderSpendPure === "function") {
      if (typeof beginWeaponAttackStepCommitPure === "function") beginWeaponAttackStepCommitPure(_wapLiveSess, st.txState, "result", { mutateInPlace: true });
      const r = adapter.update("Remove " + tTitle, nx => {
       refundDamageRiderSpendPure(nx, selEntry.receipt, { mutateInPlace: true });
      }, { spendTurnSlot: false });
      if (r !== false) {
       if (typeof recordWeaponAttackStepMutationPure === "function") recordWeaponAttackStepMutationPure(st.txState, "result", { mutateInPlace: true });
       st.selectedDamageRiders.delete(rKey);
       st.undoStack.push({ kind: "damageRider", action: "remove", key: rKey, step: "result", prevEntry: selEntry });
       st.undoCount = st.undoStack.length;
      }
     } else {
      st.selectedDamageRiders.delete(rKey);
     }
     rerender();
    }
   });
  }

  // Footer Actions: Undo / Cast again / Done
  const actRow = appendText(pane, "div", "");
  actRow.className = "castResolvedActions";
  renderUndoButton(actRow);
  const againBtn = appendText(actRow, "button", wfVerbs.repeatVerb || "Cast again");
  againBtn.type = "button";
  againBtn.dataset.wapAgainBtn = "true";
  againBtn.addEventListener("click", () => {
   if (castDraft) {
    resetWeaponAttackModalFlowStateForRepeat(st);
    if (typeof resetWeaponAttackTransactionForRepeatPure === "function") {
     resetWeaponAttackTransactionForRepeatPure(st.txState, { mutateInPlace: true });
    } else {
     st.txState.committed = false;
     st.txState.activeStep = "prepare";
    }
    st.castResult = null;
    st.onHitSaveOutcome = "";
    st.closingConfirmed = false;
    st.selectedFec = new Set();
    st.selectedOnCastModIds = new Set();
    st.selectedCompanionBoostIds = new Set();
    st.stagedConsumableBonusIds = new Set();
    st.committedConsumableBonuses = [];
    st.activeSecondaryTriggers = new Set();
    st.selectedDamageRiders.clear();
    st.damageRiderOptions.clear();
    st.bypassCastingFocus = false;
    st.usePowerSurge = false;
    castDraft.stage = "options";
    castDraft.disableAutoSkip = true;
    renderCastChooser();
   }
  });
  const doneBtn = appendText(actRow, "button", "Done");
  doneBtn.type = "button";
  doneBtn.id = "castWeaponDoneBtn";
  doneBtn.className = "primaryBtn";
  doneBtn.addEventListener("click", () => {
   st.closingConfirmed = true;
   getElementById("castDialog")?.close();
  });
 }

 // Full rules text below
 const desc = appendText(body, "div", "");
 desc.className = "infoRules castDescVisible";
 appendRules(desc, power.description + (power.higherLevel ? "\n\nAt Higher Levels: " + power.higherLevel : ""));
}

function openManeuverRollDialogImpl(displayName, baseName, trigger, forceFreeD4 = false, summaryOverride = "", freeD4Source = "", onDone = null) {
const {profile, session} = app.character;
const sup = superiorityStats(profile, session);
const traits = characterTraits(profile, session);
const hasKU = Boolean(classLevelOf(profile, "Scholar") >= 20);
const masteryFreeLeft = Math.max(0, (sup.freeD4Max || 0) - (session.spent?.superiority_mastery_d4 !== undefined ? session.spent.superiority_mastery_d4 : (session.spent?.superiorityMasteryD4 || 0)));
const masteryPicks = Array.isArray(session.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"])
? session.combatOptionChoices["Superiority Mastery: Free d4 Maneuver"]
: (Array.isArray(session.combatOptionChoices?.["Superiority Mastery"]) ? session.combatOptionChoices["Superiority Mastery"] : []);
const hasMasteryFree = Boolean(masteryFreeLeft > 0 && masteryPicks.some(p => normalizeName(p) === normalizeName(baseName)));
const splashFighterLeft = Math.max(0, (sup.splashFighterD4Max || 0) - (session.spent?.splash_fighter_superiority || 0));
const hasSplashFighterD4 = Boolean(splashFighterLeft > 0);
const resolvedSource = freeD4Source || (hasKU ? "knowledgeUnbound" : (hasMasteryFree ? "superiorityMastery" : (hasSplashFighterD4 ? "splashFighter" : "")));
const freeOnly = Boolean(forceFreeD4 || (resolvedSource && sup.remaining <= 0));
const freeLabel = resolvedSource === "superiorityMastery" ? "Superiority Mastery" : (resolvedSource === "splashFighter" ? "Splashclass Superiority" : "Knowledge Unbound");
const spec = SELF_STATE_MANEUVERS[normalizeName(baseName)];
const baseSides = parseNumericStat(String(sup.size || "d4").replace(/^d/i, "")) || 4;
let useFreeD4 = freeOnly ? (resolvedSource || true) : false;
const activeSides = () => useFreeD4 ? 4 : baseSides;
const {dialog, form, body, field, note, confirm} = createModalFrame(displayName, trigger);
confirm.textContent = freeOnly ? ("Use Free d4 (" + freeLabel + ")") : "Spend 1 Superiority Die";
const rule = maneuverRule(baseName);
const rawSummary = summaryOverride || rule?.mechanics?.summary || "Roll your superiority die (" + (sup.size || "d4") + ").";
note(interpolateRuleTokens(rawSummary, profile, session));
let kuCheck = null;
if (resolvedSource && !freeOnly) {
const kuWrap = _agEl("label", "row");
kuCheck = document.createElement("input");
kuCheck.type = "checkbox";
kuCheck.checked = false;
kuWrap.append(kuCheck, document.createTextNode(" Use " + freeLabel + " (roll d4 without spending a superiority die" + (resolvedSource === "superiorityMastery" ? " · " + masteryFreeLeft + "/" + sup.freeD4Max + " left" : "") + ")"));
body.append(kuWrap);
}
const activeMinFloor = () => sup.minRollThreshold > 0
? (useFreeD4 ? (sw5eMinRollThreshold(4)) : sup.minRollThreshold)
: 0;
const initMinFloor = activeMinFloor();
const initSides = freeOnly ? 4 : baseSides;
const initDieStr = formatDiceWithMin(1, initSides, initMinFloor);
const previewModVal = (() => {
if (!spec || (spec.kind !== "rolledEffectPlusMod" && spec.kind !== "rolledTempHP" && spec.kind !== "rolledHeal")) return 0;
if (spec.healDieOnly) return 0;
const ownedManSet = new Set((Array.isArray(session?.maneuvers) ? session.maneuvers : []).map(normalizeName));
const versatileList = generalManeuverOverrides(profile, session);
const baseKey = normalizeName(baseName);
const isGen = (baseKey === "parry" && ownedManSet.has("parry (improved)")) || versatileList.some(v => normalizeName(v) === baseKey);
const effType = (isGen && (spec.modType === "Physical" || spec.modType === "Mental")) ? "General" : spec.modType;
if (effType === "Force") {
const cast = castingStats(profile, session);
const sc = effectiveScores(profile, session);
return (cast?.hasForce && Number.isFinite(cast.forceMod)) ? cast.forceMod : Math.max(modifier(sc.Wisdom), modifier(sc.Charisma));
}
return effType === "Mental" ? sup.mentalMod : effType === "Physical" ? sup.physicalMod : effType === "General" ? sup.generalMod : 0;
})();
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides: initSides,
minFloor: initMinFloor,
label: freeOnly ? (freeLabel + " die (" + initDieStr + " · free)") : ("Superiority die (" + initDieStr + ")"),
impactPreview: () => useFreeD4 === "splashFighter"
? ("Splashclass Superiority dice: " + splashFighterLeft + " → " + Math.max(0, splashFighterLeft - 1) + " d4")
: (useFreeD4
? (freeLabel + " · 0 superiority dice spent (" + sup.remaining + "/" + sup.qty + " remain)")
: ("Superiority dice: " + sup.remaining + " → " + Math.max(0, sup.remaining - 1))),
onChange: (raw, total) => {
const scaled = (spec?.kind === "rolledEffectPlusMod" && total)
? ("−" + Math.max(1, total + previewModVal) + " dmg")
: (spec?.kind === "rolledTempHP" && total)
? ("+" + Math.max(1, total + previewModVal) + " temp HP")
: (spec?.kind === "rolledHeal" && total)
? ("+" + Math.max(1, total + previewModVal) + " HP")
: ((spec?.scale && total) ? ("+" + (total * spec.scale) + (spec.scale === 5 ? " ft" : "")) : (total ? ("+" + total) : ""));
if (useFreeD4) confirm.textContent = scaled ? ("Use Free d4 (" + scaled + ")") : ("Use Free d4 (" + freeLabel + ")");
else confirm.textContent = scaled ? ("Spend 1 Die (" + scaled + ")") : "Spend 1 Superiority Die";
}
});
const input = dieField.input;
if (kuCheck) {
kuCheck.addEventListener("change", () => {
useFreeD4 = kuCheck.checked ? resolvedSource : false;
input.max = String(activeSides());
if (Number(input.value) > activeSides()) input.value = String(activeSides());
input.dispatchEvent(new Event("input"));
});
}

let selfCheck = null;
let recipientPicker = null;
if (spec?.canTargetAlly) {
const recModel = (typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(profile, session, {
targetScope: "selfOrAllies",
cleanseConditions: spec.cureToxin ? ["Poisoned", "Diseased"] : [],
defaultRecipientId: spec.selfDefault
? "self"
: ((Array.isArray(session.companions) && session.companions[0]?.id) ? String(session.companions[0].id) : "external")
})
: null;
if (recModel && recModel.hasCompanions && typeof renderAllyRecipientPicker === "function") {
recipientPicker = renderAllyRecipientPicker(body, recModel, {
label: "Recipient",
externalLabel: "Other ally (external)"
});
} else {
const wrap = _agEl("label", "row");
selfCheck = document.createElement("input");
selfCheck.type = "checkbox";
selfCheck.checked = Boolean(spec.selfDefault);
const selfLbl = spec.kind === "rolledHeal" || spec.kind === "rolledTempHP"
? " Apply healing / temporary HP to myself"
: " Apply effect to myself";
wrap.append(selfCheck, document.createTextNode(selfLbl));
body.append(wrap);
}
}
form.addEventListener("submit", event => {
event.preventDefault();
const rolled = clamp(Math.max(activeMinFloor() || 1, Math.floor(Number(input.value) || 1)), 1, activeSides());
const selectedIds = recipientPicker ? recipientPicker.getSelectedIds() : null;
const selectedRecs = recipientPicker ? recipientPicker.getSelectedRecipients() : [];
const toSelf = recipientPicker ? recipientPicker.isSelfSelected() : (selfCheck ? selfCheck.checked : true);
const isFree = useFreeD4;
dialog.close();
const announceSuffix = (spec?.kind === "rolledAnnounce") ? (" (+" + (rolled * (spec.scale || 1)) + (spec.scale === 5 ? " ft" : "") + ")") : "";
const targetSuffix = (recipientPicker && selectedRecs.length)
? (" → " + (typeof formatAllyRecipientSelectionSummary === "function" ? formatAllyRecipientSelectionSummary(selectedRecs) : selectedRecs[0].label))
: "";
const prefix = isFree === "superiorityMastery" ? "Used maneuver (Superiority Mastery d4) · "
: isFree === "splashFighter" ? "Used maneuver (Splashclass d4) · "
: isFree ? "Used maneuver (Knowledge Unbound d4) · " : "Used maneuver · ";
update(prefix + displayName + announceSuffix + targetSuffix, (next, prof) => {
applyManeuverState(next, prof, baseName, rolled, toSelf, isFree, selectedIds);
});
if (typeof onDone === "function") onDone();
});
dialog.showModal();
input.focus();
}

function _openAllyToggleRecipientModalImpl(title, targetScope, profile, session, trigger, opts, onConfirm) {
const recModel = (typeof resolveAllyTargetingRecipients === "function")
? resolveAllyTargetingRecipients(profile, session, {
targetScope: targetScope || "selfAndAllies",
...(typeof opts?.multiSelect === "boolean" ? { multiSelect: opts.multiSelect } : {})
})
: null;
if (!recModel || !recModel.hasCompanions || typeof renderAllyRecipientPicker !== "function") {
onConfirm(null, []);
return;
}
const { dialog, form, body, note, confirm } = createModalFrame(title, trigger || null);
const summaryText = opts?.summary || ("Choose recipients for " + title + ".");
note(summaryText);
const extLbl = opts?.auraRad ? ("Other ally (" + opts.auraRad + ")") : "Other ally (external)";
let picker = null;
const syncConfirm = () => {
const recs = picker ? picker.getSelectedRecipients() : [];
const lbl = recs.length && typeof formatAllyRecipientSelectionSummary === "function"
? formatAllyRecipientSelectionSummary(recs)
: "Target";
confirm.textContent = "Activate (" + lbl + ")";
};
picker = renderAllyRecipientPicker(body, recModel, {
label: recModel.multiSelect ? "Recipients" : "Recipient",
externalLabel: extLbl,
onChange: syncConfirm
});
syncConfirm();
form.addEventListener("submit", ev => {
ev.preventDefault();
const ids = picker.getSelectedIds();
const recs = picker.getSelectedRecipients();
dialog.close();
onConfirm(ids, recs);
});
dialog.showModal();
}

function _openFallbackCostConfirmDialogImpl(ga, title, triggerEl, onConfirm) {
const fc = ga?.fallbackCost;
if (!fc) {
if (typeof onConfirm === "function") onConfirm();
return;
}
const surfaceCtx = typeof capturePlaySurfaceContext === "function" ? capturePlaySurfaceContext() : null;
const { dialog, form, note, confirm } = createModalFrame(title, triggerEl || null);
if (typeof bindDialogPlaySurfaceContext === "function") bindDialogPlaySurfaceContext(dialog, surfaceCtx);
const primLabel = ga.linkedRes?.label || ga.linkedRes?.name || "feature";
const poolFull = _formatFallbackPoolFull(fc.pool, fc.amount || fc.reducesMaxAmount || 1);
const poolShort = _formatFallbackPoolShort(fc.pool, fc.amount || fc.reducesMaxAmount || 1);
const curMax = Number(ga.fallbackPoolMax) || 0;
const nextMax = Math.max(0, curMax - (Number(fc.reducesMaxAmount) || 0));
const restPhrase = fc.reducesMaxUntil === "short" ? "short or long rest" : "long rest";
const parts = ["No " + primLabel + " uses remaining."];
if (Number(fc.amount) > 0) {
parts.push("Spend " + fc.amount + " " + poolFull + " to use " + title + "?");
}
if (Number(fc.reducesMaxAmount) > 0) {
parts.push("Your maximum " + _formatFallbackPoolFull(fc.pool, 2) + " will be reduced by " + fc.reducesMaxAmount + " (" + curMax + " → " + nextMax + ") until you complete a " + restPhrase + ".");
}
note(parts.join(" "));
confirm.textContent = Number(fc.amount) > 0
? ("Spend " + fc.amount + " " + poolShort + (Number(fc.reducesMaxAmount) > 0 ? (" (−" + fc.reducesMaxAmount + " max)") : ""))
: ("Reduce max by " + fc.reducesMaxAmount);
form.addEventListener("submit", e => {
e.preventDefault();
dialog.close();
if (typeof onConfirm === "function") onConfirm();
});
dialog.showModal();
}

function runCrossFeatureTriggersImpl(targetName, triggerEl = null, execCtx = null) {
const actor = (execCtx && execCtx.profile && execCtx.session) ? execCtx : app?.character;
if (!actor?.profile || !actor?.session) return false;
const { profile, session } = actor;
const triggers = resolveCrossFeatureTriggers(profile, session, targetName);
if (!triggers.length) return false;
const interp = text => interpolateRuleTokens(text || "", profile, session);
const { dialog, form, body, confirm } = createModalFrame(targetName + " — Triggers", triggerEl);
confirm.textContent = "Done";
for (const trig of triggers) {
const card = appendText(body, "div", "");
card.className = "castTriggerCard";
const head = appendText(card, "div", "");
head.className = "castTriggerHead";
if (trig.source) {
head.append(createRuleLink(trig.label || trig.sourceName, trig.source, { profile, session }));
} else {
appendText(head, "strong", trig.label || trig.sourceName || "Trigger");
}
const desc = interp(trig.prompt || trig.note || "");
if (desc) appendText(card, "p", desc).className = "muted";
if (trig.kind === "gainResource" && trig.resourceId) {
const amt = Math.max(1, Number(trig.amount) || 1);
const resBtn = appendText(card, "button", "");
resBtn.type = "button";
resBtn.className = "primaryBtn";
const syncBtn = () => {
const curProf = app.character.profile;
const curSess = app.character.session;
const res = characterResources(curProf, curSess).find(r => r.id === trig.resourceId);
const curVal = res ? res.value : 0;
const maxVal = res ? res.max : 1;
const atMax = curVal >= maxVal;
resBtn.textContent = atMax
? ((trig.label || res?.label || "Resource") + " at max (" + curVal + "/" + maxVal + ")")
: ("Gain +" + amt + " " + (trig.label || res?.label || "Resource") + " (" + curVal + "/" + maxVal + ")");
resBtn.disabled = atMax;
};
syncBtn();
resBtn.addEventListener("click", () => {
update("Gained +" + amt + " " + (trig.label || trig.resourceId) + " (" + targetName + ")", (next, prof) => {
executeCrossFeatureTrigger(prof, next, trig);
});
syncBtn();
});
} else if (trig.kind === "applyEffect") {
const effName = String(trig.toggleEffect?.name || trig.effectName || trig.label || trig.sourceName || "").trim();
if (effName) {
const effBtn = appendText(card, "button", "");
effBtn.type = "button";
effBtn.className = "primaryBtn";
const syncEffBtn = () => {
const curSess = app.character.session;
const active = (curSess?.effects || []).some(ef => normalizeName(ef?.name) === normalizeName(effName));
effBtn.textContent = active ? (effName + " active") : ("Apply " + effName);
effBtn.disabled = active;
};
syncEffBtn();
effBtn.addEventListener("click", () => {
update("Applied " + effName + " (" + targetName + ")", (next, prof) => {
executeCrossFeatureTrigger(prof, next, trig);
});
syncEffBtn();
});
}
}
}
form.addEventListener("submit", ev => { ev.preventDefault(); dialog.close(); });
dialog.showModal();
return true;
}

// --- Pass M8p.17f2a: Lazy-loaded cold combat dialogs (offloaded from application/combat.js) ---
function openDeflectionDialogImpl(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const casting = castingStats(profile, session);
const step = classLevelStep(profile);
const kcLvl = multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat");
const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
const dieText = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
const dieSides = parseNumericStat(dieText.replace(/^1?d/i, "")) || 4;
const deflectBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Deflection", "resources");
if (!deflectBypassRes && casting.forceTotalRemaining < 1) return;
const {dialog, form, body, note, confirm} = createModalFrame("Force-Empowered Self: Deflection", trigger);
confirm.textContent = "Spend 1 Force Point";
note("No action required (when targeted by an attack): spend 1 Force Point and roll your Kinetic Combat die (" + dieText + ") to add to your AC.");
const isSentinel20 = classLevelOf(profile, "Sentinel") >= 20;
if (isSentinel20) note("Center of the Force (once per turn): you can choose the maximum value (" + dieSides + ") instead of rolling.");
for (const up of actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Deflection"])) note("Upgrade: " + up);
const curAC = armorStats(profile, session).value;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
unit: "AC",
label: "Kinetic Combat die (" + dieText + ")",
impactPreview: (raw, total) => total ? ("AC " + curAC + " → " + (curAC + total) + " · FP " + casting.forceTotalRemaining + " → " + (casting.forceTotalRemaining - 1)) : ("Current AC " + curAC + " · Costs 1 FP"),
onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " AC (1 FP)") : "Spend 1 Force Point"; }
});
if (isSentinel20) {
const maxBtn = appendText(body, "button", "Center of the Force: Choose max (" + dieSides + ")");
maxBtn.type = "button";
maxBtn.addEventListener("click", () => {
dieField.input.value = String(dieSides);
dieField.input.dispatchEvent(new Event("input", { bubbles: true }));
});
}
form.addEventListener("submit", event => {
event.preventDefault();
const bonus = dieField.getRaw();
if (!Number.isFinite(bonus)) return;
dialog.close();
update("Force-Empowered Self: Deflection (+" + bonus + " AC)", next => {
spendForcePoints(next, 1);
next.effects = next.effects.filter(e => normalizeName(e.name) !== "force-empowered self: deflection");
next.effects.push(conditionEntry("Force-Empowered Self: Deflection", bonus, false, {id: newID(), note: "+" + bonus + " AC", persistent: false, durationSpec: { anchor: "startOfOwnNextTurn" }, source: { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }}));
});
});
dialog.showModal();
dieField.input.focus();
}
function openSlowTimeDialogImpl(trigger) {
const {profile,session}=_ca()||{};if(!profile)return;
const casting = castingStats(profile, session);
const step = classLevelStep(profile);
const kcLvl = multiclassScaledLevel(profile, session, "Sentinel", "Kinetic Combat");
const kcStep = kcLvl > 0 ? (classRecord("Sentinel")?.levelChanges?.[String(Math.min(20, kcLvl))] || step) : step;
const dieText = kcStep["Kinetic Combat"] || step["Kinetic Combat"] || "1d4";
const dieSides = parseNumericStat(dieText.replace(/^1?d/i, "")) || 4;
const slowTimeBypassRes = _combatActionBypass(session, "classFeature", "Force-Empowered Self", "Slow Time", "resources");
if (!slowTimeBypassRes && casting.forceTotalRemaining < 1) return;
const {dialog, form, body, note, confirm} = createModalFrame("Force-Empowered Self: Slow Time", trigger);
confirm.textContent = "Spend 1 Force Point";
note("No action required (when you move on your turn): spend 1 Force Point and roll your Kinetic Combat die (" + dieText + ") to increase your speed by 5 × the amount rolled until the end of your turn.");
const isSentinel20 = classLevelOf(profile, "Sentinel") >= 20;
if (isSentinel20) note("Center of the Force (once per turn): you can choose the maximum value (" + dieSides + ", +" + (dieSides * 5) + " ft) instead of rolling.");
for (const up of actionUpgradeNotes(profile, session, ["Force-Empowered Self", "Force-Empowered Self: Slow Time"])) note("Upgrade: " + up);
const curSpd = speedBreakdown(profile, session, conditionState(session, profile)).walk;
const dieField = createDieRollField(body, {
diceCount: 1,
dieSides,
multiplier: 5,
unit: "ft",
label: "Kinetic Combat die (" + dieText + ")",
impactPreview: (raw, total) => total ? ("Speed " + curSpd + " → " + (curSpd + total) + " ft · FP " + casting.forceTotalRemaining + " → " + (casting.forceTotalRemaining - 1)) : ("Current speed " + curSpd + " ft · Costs 1 FP"),
onChange: (raw, total) => { confirm.textContent = total ? ("Apply +" + total + " ft (1 FP)") : "Spend 1 Force Point"; }
});
if (isSentinel20) {
const maxBtn = appendText(body, "button", "Center of the Force: Choose max (" + dieSides + ")");
maxBtn.type = "button";
maxBtn.addEventListener("click", () => {
dieField.input.value = String(dieSides);
dieField.input.dispatchEvent(new Event("input", { bubbles: true }));
});
}
form.addEventListener("submit", event => {
event.preventDefault();
const feet = dieField.getTotal();
if (!Number.isFinite(feet)) return;
dialog.close();
update("Force-Empowered Self: Slow Time (+" + feet + " ft)", next => {
spendForcePoints(next, 1);
next.effects = next.effects.filter(e => normalizeName(e.name) !== "force-empowered self: slow time");
next.effects.push(conditionEntry("Force-Empowered Self: Slow Time", feet, false, {id: newID(), note: "+" + feet + " ft speed", persistent: false, durationSpec: { anchor: "endOfOwnTurn" }, source: { kind: "classFeature", name: "Force-Empowered Self", className: "Sentinel" }}));
});
});
dialog.showModal();
dieField.input.focus();
}

function openCunningActionDialogImpl(opts = {}) {
const r = _agRefs(); if (!r) return; const { d, tEl, bEl, cb } = r;

const boundCtx = _agSetup(d, cb, opts.trigger, opts.surfaceCtx);
const slotExh = _agSlotExh(opts.trigger);

const renderMenu = () => {
const { profile: p, session: s } = _agLive(opts.profile, opts.session);
const cg = opts.containerGrant || {};
const ct = cg.title || cg.name || "Cunning Action";
const zl = opts.zoneLabel || "Bonus action";
const zoneKey = cg.zone || _agZoneKeyFromLabel(zl);
const cr = resolveCunningActionOptions(p, s, { containerName: cg.name || "", containerGroupId: cg.actionGroup?.id || "" });
const options = cr.options || [];
const triggers = cr.triggers || [];

if (tEl) tEl.textContent = ct;
bEl.replaceChildren();
if (bEl.dataset) bEl.dataset.dialogView = "cunning-action-menu";

const actEx = options.filter(o => o.active && (o.toggleEffect?.name || o.grant?.toggleEffect?.name || o.grant?.grant?.toggleEffect?.name));
bEl.appendChild(_agEl("div", "castStatusStrip actionGroupStatusStrip", null, [
_agEl("span", "actionGroupMetaPill", zl + " · " + options.length + " options"),
actEx.length ? _agEl("div", "actionGroupActiveBar", null, [_agEl("span", "actionGroupActiveBarText", "Active: " + actEx.map(o => o.label).join(", "))]) : null
]));

const list = _agEl("div", "actionGroupOptionList");
for (const o of options) {
const isH = o.standardActionId === "hide";
const teObj = o.toggleEffect || o.grant?.toggleEffect || o.grant?.grant?.toggleEffect || null;
const isT = Boolean(teObj?.name);
const isA = Boolean(isT && o.active);
const dis = Boolean((o.blocked || slotExh) && !isA);
const disReason = o.blocked ? (o.disabledReason || "") : (!isA ? slotExh : "");
const tb = _agBtn("ruleLink actionGroupOptionTitle", o.label, () => {
if (o.source && openRuleElement(o.source, { profile: p, session: s })) return;
showInfo(o.label, [["Timing", zl], ...(o.sourceName ? [["Source", o.sourceName]] : [])], o.summary || _STD_ACT_SUM[o.standardActionId] || "");
});
const bg = [
isA ? _agEl("span", "actionGroupActivePill", "Active") : null,
o.isExtension && o.sourceName && normalizeName(o.sourceName) !== normalizeName(o.label) ? _agEl("span", "actionGroupSubPill", o.sourceName) : null,
o.linkedRes ? _agEl("span", "actionCostPill" + ((Number(o.linkedRes.value) || 0) <= 0 ? " is-empty" : ""), o.linkedRes.value + "/" + o.linkedRes.max) : null,
o.requirementCue ? _agEl("span", "actionReqPill" + (o.conditionalUnavailable ? " is-blocked" : ""), o.requirementCue) : null
];
const bl = isH ? "Hide" : (isA ? "End" : (isT ? "Activate" : "Use"));
const btn = _agBtn("swActionUseBtn actionGroupOptionBtn" + (isA ? " is-active-end" : " is-primary-choice"), bl, ev => {
if (dis) return;
if (isH) {
_renderHideAttemptIntoActionGroupDialog({
dialog: d, titleEl: tEl, bodyEl: bEl, profile: p, session: s,
title: ct, zoneLabel: zl, zone: zoneKey, boundCtx,
source: o.source || cg.source || null, onBack: renderMenu
});
return;
}
d.close();
if (isT) {
const te = teObj;
const fn = () => toggleNamedEffect(te.name, te.note || o.summary || o.label, {
...(o.source ? { source: o.source } : {}),
...(te.durationSpec || o.grant?.durationSpec || o.grant?.grant?.durationSpec ? { durationSpec: te.durationSpec || o.grant?.durationSpec || o.grant?.grant?.durationSpec } : {}),
...(!isA && zoneKey ? { turnSlot: zoneKey } : {})
});
if (isA) fn(); else _agRunWithTurnSlot(boundCtx, zoneKey, fn);
return;
}
if (o.standardActionId === "dodge") {
_agRunWithTurnSlot(boundCtx, zoneKey, () => toggleNamedEffect("Dodging", ct + " · " + o.label, {
...(o.source ? { source: o.source } : {}),
durationSpec: { anchor: "startOfOwnNextTurn" },
...(zoneKey ? { turnSlot: zoneKey } : {})
}));
return;
}
if (o.grant && typeof opts.buildGrantSpec === "function") {
const sp = opts.buildGrantSpec(o.grant);
if (sp?.useHandler) {
_agRunWithTurnSlot(boundCtx, zoneKey, () => sp.useHandler(ev));
return;
}
}
if (o.grant?.delegateTo === "weaponAttack") {
const scope = o.delegateWeaponScope || o.grant.delegateWeaponScope || "any";
const cands = resolveDelegatedBonusWeaponCandidates(p, s, scope);
const cand = cands.find(c => c.usable) || cands[0] || null;
if (cand) openWeaponAttack(opts.trigger || null, p, s, cand.item || { name: "Unarmed strike", unarmed: true }, cand.stats, "bonus", false, { sourceLabel: o.label });
return;
}
if (o.standardActionId === "useObject") {
openObjectInteractionDialog(p, s, { trigger: opts.trigger || null, surfaceCtx: boundCtx });
return;
}
_agRunWithTurnSlot(boundCtx, zoneKey, () => update(ct + " · " + o.label, (n, prof) => {
if (o.linkedRes?.id) n.spent[o.linkedRes.id] = (n.spent[o.linkedRes.id] || 0) + 1;
if (zoneKey) consumePlayerCombatSlotIfActive(n, prof || p, zoneKey);
if (o.standardActionId === "dash" || o.standardActionId === "disengage") {
consumePlayerCombatSlotIfActive(n, prof || p, o.standardActionId);
}
}));
}, dis, bl + " " + o.label);
if (isT) btn.setAttribute("aria-pressed", String(isA));
list.appendChild(_agCard(
tb, bg, o.summary || _STD_ACT_SUM[o.standardActionId] || "",
[btn, dis && disReason ? _agEl("span", "actionGroupOptionCue", disReason) : null],
(isA ? "is-active" : "") + (dis ? " is-disabled" : ""),
{ cunningOptionId: o.id, standardActionId: o.standardActionId || null }
));
}
bEl.appendChild(list);
if (triggers.length) bEl.appendChild(_agTrigs(triggers, p, s, "On Use Trigger", renderMenu, "cunningTrigger"));
};
renderMenu();
_agShow(d, tEl);
}

function _renderHideAttemptIntoActionGroupDialog(opts = {}) {
const { dialog: d, titleEl: tEl, bodyEl: bEl, zoneLabel: zl = "Action", title = "Hide", source = null, onBack = null, boundCtx = null } = opts;
if (!d || !bEl) return;
const zoneKey = opts.zone || _agZoneKeyFromLabel(zl);
const sel = new Set(Array.isArray(opts.selectedOptInIds) ? opts.selectedOptInIds : []);
const kL = { obscurementEligibility: "Obscurement", observerPenalty: "Observer Penalty", stealthCheckMod: "Stealth Check", stayHidden: "Stay Hidden", onHideTrigger: "On-Hide Trigger" };

const renderHide = () => {
const { profile: p, session: s } = _agLive(opts.profile, opts.session);
const hp = resolveHideAttemptProfile(p, s, { selectedOptInIds: [...sel] });
if (!hp) return;

if (tEl) tEl.textContent = (title && normalizeName(title) !== "hide") ? (title + " · Hide") : "Hide Attempt";
bEl.replaceChildren();
if (bEl.dataset) bEl.dataset.dialogView = "hide-attempt";

if (typeof onBack === "function") {
bEl.appendChild(createStepBreadcrumbs([
{ id: "menu", label: title || "Cunning Action", status: "completed", clickable: true },
{ id: "hide", label: "Hide Attempt", status: "active" }
], { onBack, onSelect: id => { if (id === "menu") onBack(); } }));
}

bEl.appendChild(_agEl("div", "castStatusStrip actionGroupStatusStrip", null, [
_agEl("span", "actionGroupMetaPill", zl + " · " + hp.ability + " (" + hp.skill + ")"),
hp.isHiddenNow ? _agEl("span", "actionGroupActivePill", "Currently Hidden") : null,
hp.rollMode.advantage && !hp.rollMode.disadvantage ? _agEl("span", "actionGroupSubPill", "Advantage")
: (hp.rollMode.disadvantage && !hp.rollMode.advantage ? _agEl("span", "actionReqPill is-blocked", "Disadvantage")
: (hp.rollMode.advantage && hp.rollMode.disadvantage ? _agEl("span", "actionGroupSubPill", "Normal (Adv + Disadv)") : null)),
hp.rollFloor ? _agEl("span", "actionGroupSubPill", "Min d20: " + hp.rollFloor) : null,
hp.activeObserverPenalty ? _agEl("span", "actionGroupActivePill", signed(hp.activeObserverPenalty) + " enemy Perception") : null,
hp.hasObserverDisadvantage ? _agEl("span", "actionGroupSubPill", "Observer Perception disadv") : null
]));

const hideEqLhs = hp.formulaEqTerms || String(hp.formulaEq || "").replace(/\s*=\s*[^=]+$/, "").trim();
renderFormulaBanner(bEl, { label: hp.ability + " (" + hp.skill + ")", rule: hp.formulaRule, equation: hideEqLhs, total: hp.stealthModDisplay });

if (hp.optInToggles.length) {
const ol = _agEl("div", "actionGroupOptionList");
for (const t of hp.optInToggles) {
const on = sel.has(t.id);
const b = _agBtn("swActionUseBtn actionGroupOptionBtn" + (on ? " is-primary-choice" : ""), on ? "Included" : "Include", () => {
if (sel.has(t.id)) sel.delete(t.id); else sel.add(t.id);
renderHide();
});
b.setAttribute("aria-pressed", String(on));
ol.appendChild(_agCard(
_agRule(t.sourceName, t.source, p, s),
[
_agEl("span", "actionReqPill", t.requiresZeroMove && t.requiresProne ? "0 ft move · Prone" : (t.requiresZeroMove ? "0 ft move" : "Prone")),
t.perceptionPenalty ? _agEl("span", "actionGroupSubPill", signed(t.perceptionPenalty) + " Perception") : null
],
t.note || t.condition || "", b, on ? "is-active" : "", { hideOptInId: t.id }
));
}
bEl.appendChild(ol);
}

const optKeys = new Set(hp.optInToggles.map(t => normalizeName(t.sourceName) + "|" + normalizeName(t.note)));
const passiveRules = [...hp.obscurementRules, ...hp.observerPenalties, ...hp.stealthCheckMods, ...hp.stayHiddenRules]
.filter(r => !optKeys.has(normalizeName(r.sourceName) + "|" + normalizeName(r.note)));
if (passiveRules.length) {
const rl = _agEl("div", "actionGroupOptionList");
for (const r of passiveRules) {
rl.appendChild(_agCard(_agRule(r.sourceName, r.source, p, s), [_agEl("span", "actionGroupSubPill", kL[r.kind] || "Hide Rule")], r.note || r.condition || "", null, "", { hideRuleKind: r.kind }));
}
bEl.appendChild(rl);
}

if (hp.onHideTriggers.length) bEl.appendChild(_agTrigs(hp.onHideTriggers, p, s, "On-Hide Trigger", renderHide, "hideTrigger"));

const st = hp.optInToggles.filter(t => sel.has(t.id));
const cta = _agBtn("swActionUseBtn actionGroupOptionBtn " + (hp.isHiddenNow ? "is-active-end" : "is-primary-choice"), hp.isHiddenNow ? "Clear Hidden" : "Mark Hidden", () => {
d.close();
if (hp.isHiddenNow) {
toggleNamedEffect("Hidden", title || "Hide");
return;
}
const dur = st.find(t => t.durationSpec)?.durationSpec || null;
_agRunWithTurnSlot(boundCtx, zoneKey, () => toggleNamedEffect("Hidden", [title && normalizeName(title) !== "hide" ? title : "Hide", ...st.map(t => t.label)].join(" · "), {
...(source ? { source } : {}),
...(dur ? { durationSpec: dur } : {}),
...(zoneKey ? { turnSlot: zoneKey } : {})
}));
});
bEl.appendChild(_agCard(
_agEl("span", "actionGroupOptionTitle", hp.isHiddenNow ? "Hidden condition is active" : "Roll Stealth at the table, then confirm"),
[],
hp.isHiddenNow
? "Clear Hidden if you are detected or reveal your position."
: ("Stealth " + hp.stealthModDisplay + (st.length ? (" · " + st.map(t => t.label).join("; ")) : "") + " — mark Hidden if your check beats observers’ Passive Perception."),
cta, hp.isHiddenNow ? "is-active" : ""
));
};
renderHide();
}

function openHideAttemptDialogImpl(opts = {}) {
const r = _agRefs(); if (!r) return; const { d, tEl, bEl, cb } = r;
const boundCtx = _agSetup(d, cb, opts.trigger, opts.surfaceCtx);
_renderHideAttemptIntoActionGroupDialog({
dialog: d, titleEl: tEl, bodyEl: bEl, profile: opts.profile, session: opts.session,
title: opts.title || "Hide", zoneLabel: opts.zoneLabel || "Action", zone: opts.zone || "",
boundCtx, source: opts.source || null, onBack: opts.onBack || null
});
_agShow(d, tEl);
}

function openObjectInteractionDialogImpl(profile, session, opts = {}) {
if(typeof document==="undefined")return null;
const existing=document.getElementById("objectInteractionDialog");
if(existing&&typeof existing.close==="function")existing.close();
const boundSurfaceCtx=opts.surfaceCtx||(typeof capturePlaySurfaceContext==="function"?capturePlaySurfaceContext():null);
const gmExec=resolveGmExecuteContext(opts.gmExecuteContext??boundSurfaceCtx?.hostAdapter?.gmExecuteContext);
const fallbackFocus =(getElementById("combatCard"))||document.body;
const{dialog,form,body,cancel,confirm}= createModalFrame("Object Interaction",opts.trigger||null,{
size:"reading",
fallbackFocus
});
dialog.id = "objectInteractionDialog";
dialog.dataset.dialogKind="objectInteraction";
if(typeof bindDialogPlaySurfaceContext==="function"){
bindDialogPlaySurfaceContext(dialog, boundSurfaceCtx);
}
body.className="dialogBody";
if(cancel)cancel.hidden=true;
if(confirm){
confirm.type="button";
confirm.textContent="Done";
confirm.className="";
confirm.addEventListener("click",()=>dialog.close());
}
form.addEventListener("submit",ev=>{
ev.preventDefault();
dialog.close();
});
const getLiveActor = () => {
 const live = typeof resolvePlaySurfaceActor === "function" ? resolvePlaySurfaceActor(profile, session) : null;
 const liveProf = live?.profile || profile, liveSess = live?.session || session;
 const pcTe = (!gmExec && liveSess?.playerCombat?.active && liveSess.playerCombat.turnEconomy) ? liveSess.playerCombat.turnEconomy : null;
 return { liveProf, liveSess, liveTe: typeof gmExec?.getTurnEconomy === "function" ? gmExec.getTurnEconomy() : pcTe };
};
const applyStandaloneOiMark = (next, act) => {
 if (gmExec && typeof gmExec.recordObjectInteraction === "function") return;
 const cKind = String(act?.costKind || "");
 let spent = null;
 if (cKind === "free" && act?.ruleKey) {
  spent = consumePlayerCombatSlotIfActive(next, profile, "freeOi", { ruleKey: act.ruleKey });
 } else if (_pcZone(cKind) || cKind === "objectInteraction") {
  spent = consumePlayerCombatSlotIfActive(next, profile, cKind);
 }
 if (!spent) applyStandaloneOiUsage(next, act);
};
const makeGmOiMeta = (act, itemName) => (gmExec ? buildGmOiActionMeta(act, itemName) : null);
const renderBody =()=>{
const{liveProf,liveSess,liveTe}= getLiveActor();
const oi=resolveObjectInteractions(liveProf,liveSess,liveTe);
body.replaceChildren();

const statusStrip = _agEl("div", "castStatusStrip actionGroupStatusStrip");
const oiStatePill = _agEl("span", `actionCostPill actionGroupResPill ${oi.oiUsed ? "is-fallback" : "is-oi-primary"}`, oi.oiUsed ? "Free Object Interaction: Used (extra uses Action/Bonus)" : "Free Object Interaction: Ready (1/turn)");
oiStatePill.dataset.oiStatus = oi.oiUsed ? "used" : "ready";
statusStrip.appendChild(oiStatePill);
const handsPillText = oi.handLimitsBypassed
 ? `Hands: ${oi.handsUsed} (Bypassed)*`
 : (oi.handCapacityOverridden ? `Hands: ${oi.handsUsed}/${oi.handCapacity}*` : `Hands: ${oi.handsUsed}/${oi.handCapacity}`);
const handsPill = _agEl("span", oi.handCapacityOverridden ? "actionGroupMetaPill is-adjusted" : "actionGroupMetaPill", handsPillText);
handsPill.dataset.oiHands = `${oi.handsUsed}/${oi.handCapacity}`;
if (oi.handCapacityOverridden) handsPill.dataset.oiHandsOverridden = "true";
if (oi.handLimitsBypassed) handsPill.dataset.oiHandsBypassed = "true";
statusStrip.appendChild(handsPill);
if (oi.canDrawTwo) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", "Draw/Stow 2"));
if (oi.noFreeHandToReload) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", "No free hand to reload"));
if (oi.freeRulesRemaining > 0) statusStrip.appendChild(_agEl("span", "actionGroupMetaPill", `${oi.freeRulesRemaining} free rule${oi.freeRulesRemaining === 1 ? "" : "s"} ready`));
const mutateOi = (l, f, m) => boundSurfaceCtx?.hostAdapter?.mutate ? boundSurfaceCtx.hostAdapter.mutate(l, f, m) : (boundSurfaceCtx?.mutate ? boundSurfaceCtx.mutate(l, f, m) : update(l, f, m));
const _pcOiUsed = Boolean(liveTe && !gmExec && (liveTe.objectInteractionUsed || Object.keys(liveTe.freeObjectInteractionsUsed || {}).length > 0));
if (!gmExec && _pcOiUsed) {
 const resetBtn = _agBtn("swActionUseBtn", "Reset turn");
 resetBtn.dataset.oiResetTurn = "true";
 resetBtn.addEventListener("click", () => {
  mutateOi("Reset turn object interaction", next => {
   if (next.playerCombat?.active && next.playerCombat.turnEconomy) {
    next.playerCombat.turnEconomy.objectInteractionUsed = false;
    next.playerCombat.turnEconomy.objectInteractionCount = 0;
    next.playerCombat.turnEconomy.freeObjectInteractionsUsed = {};
   }
  });
  renderBody();
 });
 statusStrip.appendChild(resetBtn);
}
body.appendChild(statusStrip);
const eqList=Array.isArray(liveSess?.equipped)?liveSess.equipped:[];
const appendSection =(headingText,rows,sectionKey)=>{
if(!rows.length)return;
body.appendChild(_agEl("h3", "oiSectionHeading", headingText));
const list = _agEl("div", "actionGroupOptionList");
list.dataset.oiSection = sectionKey;
for (const row of rows) {
 const entry = eqList[row.entryIndex] || eqList.find(e => e && row.entryId != null && e.id === row.entryId) || null;
 const itemRuleObj = entry ? itemRule(entry.name, entry) : null;
 const card = _agEl("div", "actionGroupOptionCard oiRowCard");
 card.dataset.oiItem = row.name;
 const main = _agEl("div", "actionGroupOptionMain");
 const head = _agEl("div", "actionGroupOptionHead");
 const titleBtn = _agBtn("ruleLink actionGroupOptionTitle", row.name + (row.quantity > 1 ? ` (${row.equippedQty}/${row.quantity} eq)` : ""));
 titleBtn.addEventListener("click", () => _openItemInfoLazy(row.name, entry || { name: row.name }));
 head.appendChild(titleBtn);
 const badges = _agEl("span", "actionGroupOptionBadges");
 if (row.handsPerUnit > 0) badges.appendChild(_agEl("span", "actionGroupSubPill", row.holdingOneHand ? "1H (held)" : `${row.handsPerUnit}H`));
 else if (row.shieldTier) badges.appendChild(_agEl("span", "actionGroupSubPill", `${row.shieldTier} shield`));
 const primaryAct = row.actions[0];
 if (primaryAct) badges.appendChild(_agEl("span", `actionCostPill ${_oiCostToneClass(primaryAct.costKind)}`, primaryAct.costLabel + (primaryAct.altCostKind === "reaction" ? " / Reaction" : "")));
head.appendChild(badges);
main.appendChild(head);
const notes = row.actions.map(a => a.grantedBy?.name ? { act: a } : (a.operation === "reload" && Number.isFinite(a.loaded) && Number.isFinite(a.reloadCap) ? { text: `Loaded: ${a.loaded}/${a.reloadCap} (${a.costLabel})` } : null)).filter(Boolean);
if (notes.length) {
 const sum = _agEl("div", "actionGroupOptionSummary");
 notes.forEach((n, idx) => {
  if (idx > 0) sum.appendChild(document.createTextNode(" · "));
  if (n.text) sum.appendChild(document.createTextNode(n.text));
  else if (n.act) {
   sum.appendChild(createRuleLink(n.act.grantedBy.name, n.act.grantedBy, { profile: liveProf, session: liveSess }));
   if (n.act.note) sum.appendChild(document.createTextNode(": " + n.act.note));
  }
 });
 main.appendChild(sum);
}
card.appendChild(main);
const right = _agEl("div", "actionGroupOptionRight oiRowActions");
for (const act of row.actions) {
 const isPrimary = act.operation === "draw" || act.operation === "reload" || (act.operation === "regrip" && act.subOperation === "gripTwoHands");
 const btn = _agBtn(`swActionUseBtn actionGroupOptionBtn${isPrimary ? " is-primary-choice" : ""}`, act.label);
 btn.dataset.oiOp = act.operation;
 if (act.subOperation) btn.dataset.oiSubop = act.subOperation;
 btn.dataset.oiCost = act.costKind;
 btn.setAttribute("aria-label", `${act.label} ${row.name} (${act.costLabel})`);
 let disabledReason = "";
 if (act.operation === "draw" || (act.operation === "donOrDoff" && act.subOperation === "don")) {
  const swapConflicts = entry && typeof resolveEquipSwapConflicts === "function" ? resolveEquipSwapConflicts(liveSess, itemRuleObj || entry, { excludeItemId: entry.id }) : [];
  const swapFreed = swapConflicts.reduce((n, c) => n + (itemHandsPerUnit(c, liveProf, liveSess)), 0);
  if (!oi.handLimitsBypassed && act.handsNeeded > 0 && (oi.handsFree + swapFreed) < act.handsNeeded) disabledReason = oi.handsUsed >= oi.handCapacity ? `Hands full (${oi.handsUsed}/${oi.handCapacity})` : `Needs ${act.handsNeeded}H (${oi.handsFree} free)`;
 } else if (act.operation === "reload" && entry) {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const noFreeHand = act.requiresFreeHand !== false && !oi.noFreeHandToReload && ws && !ws.noFreeHandReload && !weaponHasFreeHand(liveSess, entry, liveProf);
  const stdAmmo = ws && !ws.loadedAmmo ? ws.standardAmmo : null;
  const trackEq = isEquipmentConsumptionTracked(liveSess);
  const ammoCarried = stdAmmo && trackEq ? carriedInventoryCount(liveSess, stdAmmo.ammoName) : 0;
  if (noFreeHand) disabledReason = "Requires a free hand";
  else if (stdAmmo && trackEq && ammoCarried <= 0) disabledReason = `0 ${stdAmmo.ammoName}`;
 } else if (!oi.handLimitsBypassed && act.operation === "regrip" && act.subOperation === "gripTwoHands" && act.canFitInHands === false) {
  disabledReason = (entry ? resolveWeaponHoldingOneHandState(entry, liveProf, liveSess).blockedReason : "") || `Hands full (${oi.handsUsed}/${oi.handCapacity})`;
 }
 if (disabledReason) {
  btn.disabled = true;
  btn.setAttribute("aria-label", `${act.label} ${row.name} (${disabledReason})`);
  right.appendChild(_agEl("span", "actionGroupOptionCue", disabledReason));
 }
btn.addEventListener("click", () => {
 if (btn.disabled || !entry) return;
 const runOiTx = (label, fn) => {
  if (gmExec && gmExec.isSquad && typeof gmExec.recordObjectInteraction === "function") {
   const oiMeta = makeGmOiMeta(act, row.name);
   const sqRes = gmExec.recordObjectInteraction(oiMeta?.objectInteraction || {});
   if (sqRes && sqRes.ok === false) return;
   renderBody();
   return;
  }
  const res = mutateOi(label, next => {
   const t = next.equipped.find(e => e && (entry.id != null ? e.id === entry.id : e.name === entry.name));
   if (fn(t, next) === false) return;
   applyStandaloneOiMark(next, act);
  }, makeGmOiMeta(act, row.name));
  if (res && res.ok === false) return;
  renderBody();
 };
 if (act.operation === "stow" || act.operation === "drop" || (act.operation === "donOrDoff" && act.subOperation === "doff")) {
  const verb = act.operation === "drop" ? "Dropped " : (act.subOperation === "doff" ? "Doffed " : "Stowed ");
  return runOiTx(verb + row.name + (act.operation === "drop" ? " (free)" : ""), t => {
   if (t) setItemEquippedQty(t, act.subOperation === "doff" ? 0 : Math.max(0, (itemEquippedQty(t)) - 1));
  });
 }
 if (act.operation === "draw" || (act.operation === "donOrDoff" && act.subOperation === "don")) {
  const finishDraw = conflicts => {
   const swapped = (conflicts || []).map(c => c.name).filter(Boolean), verb = act.subOperation === "don" ? "Donned " : "Drew ";
   runOiTx(swapped.length ? `${verb}${row.name} (unequipped ${swapped.join(", ")})` : (verb + row.name), (t, next) => {
    if (!t) return false;
    const curEq = itemEquippedQty(t);
    const totalQ = itemStackQuantity(t);
    if (totalQ > 1 && curEq > 0) setItemEquippedQty(t, Math.min(totalQ, curEq + 1));
    else if (typeof equipEquipmentEntry === "function") equipEquipmentEntry(next, t, itemRuleObj);
    else { t.equipped = true; t.equippedQty = Math.max(1, curEq + 1); }
   });
  };
  if (typeof confirmEquipWithSwaps === "function") confirmEquipWithSwaps({ session: liveSess, itemName: row.name, rule: itemRuleObj, excludeItemId: entry.id, trigger: btn, onConfirm: finishDraw });
  else finishDraw([]);
  return;
 }
 if (act.operation === "switchMode") {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const ts = ws?.switchSpec?.types || [];
  return runOiTx(`Switched ${row.name} damage mode`, t => {
   if (t && ts.length) { const i = ts.indexOf(ws?.switchActiveType); t.switchMode = !ws?.switchActive ? ts[0] : (i >= 0 && i + 1 < ts.length ? ts[i + 1] : false); }
  });
 }
 if (act.operation === "modalSwitch") {
  const modesLen = Array.isArray(act.modes) ? act.modes.length : 0;
  return runOiTx(`Switched ${row.name} mode`, t => { if (t && modesLen > 1) t.modalIndex = ((Number(t.modalIndex) || 0) + 1) % modesLen; });
 }
 if (act.operation === "interlockingToggle") {
  const wasDetached = Boolean(entry.detached || entry.interlockingDetached);
  return runOiTx((wasDetached ? "Reattached " : "Detached ") + row.name, t => { if (t) { t.detached = !wasDetached; delete t.interlockingDetached; } });
 }
 if (act.operation === "regrip") {
  if (typeof act.targetHoldingOneHand === "boolean") {
   const h1 = act.targetHoldingOneHand;
   return runOiTx(h1 ? `Held ${row.name} in 1 hand` : `Gripped ${row.name} with 2 hands`, t => { if (t) t.holdingOneHand = h1; });
  }
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const nextTwoH = !(ws ? ws.useTwoHands : Boolean(entry.twoHanded));
  return runOiTx(`Switched ${row.name} grip (${nextTwoH ? "2H" : "1H"})`, t => { if (t) t.twoHanded = nextTwoH; });
 }
 if (act.operation === "reload") {
  const ws = weaponStats(liveProf, entry, Boolean(liveSess?.rage), liveSess);
  const cap = Number(act.reloadCap) || Number(ws?.effectiveReload) || 0, loadedNow = Number.isFinite(act.loaded) ? act.loaded : 0;
  const stdAmmo = ws && !ws.loadedAmmo ? ws.standardAmmo : null;
  const trackEq = isEquipmentConsumptionTracked(liveSess);
  const ammoNeed = stdAmmo ? (stdAmmo.perShot ? Math.max(1, cap - loadedNow) : 1) : 0;
  const ammoCarried = stdAmmo && trackEq ? carriedInventoryCount(liveSess, stdAmmo.ammoName) : 0;
  const ammoSpend = stdAmmo && trackEq && ammoCarried > 0 ? Math.min(ammoNeed, ammoCarried) : 0;
  const loadTarget = stdAmmo && trackEq && stdAmmo.perShot && ammoSpend > 0 ? Math.min(cap, loadedNow + ammoSpend) : cap;
  return runOiTx(`Reloaded ${row.name}${ammoSpend > 0 ? ` (−${ammoSpend} ${stdAmmo.ammoName})` : ""}`, (t, next) => {
   if (t) { setWeaponLoadedShots(t, ws?.modalModeName || "", loadTarget); if (t.loaded !== undefined) t.loaded = loadTarget; }
   if (ammoSpend > 0) consumeInventoryItem(next, stdAmmo.ammoName, ammoSpend);
  });
 }
});
right.appendChild(btn);
}
card.appendChild(right);
list.appendChild(card);
}
body.appendChild(list);
};
appendSection("Equipped Gear",oi.sections.equipped||[],"equipped");
appendSection("Carried Inventory",oi.sections.carried||[],"carried");
let hasUseObj = false;
if (typeof renderOiUseAnObjectSection === "function") hasUseObj = Boolean(renderOiUseAnObjectSection(body, { liveProf, liveSess, liveTe, boundSurfaceCtx, gmExec, dialog, trigger: opts.trigger || null }));
else ensureConsumablesLoaded().then(ok => { if (ok && dialog.open) renderBody(); });
if (oi.sections.features?.length) {
 body.appendChild(_agEl("h3", "oiSectionHeading", "Interaction Rules & Triggers"));
 const fList = _agEl("div", "actionGroupOptionList");
 fList.dataset.oiSection = "features";
 for (const fRow of oi.sections.features) {
  const card = _agEl("div", "actionGroupOptionCard"), main = _agEl("div", "actionGroupOptionMain"), head = _agEl("div", "actionGroupOptionHead");
  head.appendChild(fRow.source ? createRuleLink(fRow.name, fRow.source, { className: "actionGroupOptionTitle", profile: liveProf, session: liveSess }) : _agEl("span", "actionGroupOptionTitle", fRow.name));
  head.appendChild(_agEl("span", `actionCostPill ${_oiCostToneClass(fRow.costKind)}`, fRow.costLabel + (fRow.maxUses != null ? ` · ${fRow.remainingUses}/${fRow.maxUses}` : "")));
  main.appendChild(head);
  if (fRow.note) main.appendChild(_agEl("div", "actionGroupOptionSummary", fRow.note));
  card.appendChild(main);
  fList.appendChild(card);
 }
 body.appendChild(fList);
}
if (oi.totalCount === 0 && !hasUseObj) body.appendChild(_agEl("p", "muted", "No equipped or carried gear available for object interactions."));
};
renderBody();
dialog.showModal();
return dialog;
}

function _collectCastDialogCompanionBoosts(profile, session, power, baseStats, castLevel, adapter) {
 if (!profile || !session || !power || !Array.isArray(session.companions) || !session.companions.length) return [];
 if (typeof collectCompanionOnPowerCastBoosts !== "function") {
  if (typeof ensureTurnEconomyLoaded === "function") {
   ensureTurnEconomyLoaded().then(() => {
    if (castDraft && getElementById("castDialog")?.open) renderCastChooserImpl();
   }, () => {});
  }
  return [];
 }
 const compTeMap = typeof adapter?.getCompanionTurnEconomyById === "function"
  ? adapter.getCompanionTurnEconomyById()
  : null;
 return collectCompanionOnPowerCastBoosts(profile, session, power, {
  castLevel,
  stats: baseStats,
  ...(compTeMap ? { companionTurnEconomyById: compTeMap } : {})
 });
}
function _formatCompanionBoostChipLabel(boost) {
 const cleanShort = String(boost?.shortEffect || "").replace(/\s*\(companion reaction\)\s*/i, "").trim();
 const parts = ["Companion Reaction"];
 if (typeof boost?.max === "number" && boost.max > 0 && typeof boost?.remaining === "number") {
  parts.push(boost.remaining + "/" + boost.max + " left");
 }
 if (cleanShort) parts.push(cleanShort);
 if (boost?.noExtraPoints) parts.push("0 extra points");
 return (boost?.companionName || "Companion") + ": " + (boost?.grantName || "Boost") + " (" + parts.join(" · ") + ")";
}
function _mountCastCompanionBoostsSection(parentEl, companionBoosts, selectedSet, onToggle, opts = {}) {
 const wrap = appendText(parentEl, "div", "");
 wrap.id = "castCompanionBoostsWrap";
 wrap.className = "castPreControl";
 if (opts.marginTop !== "") wrap.style.marginTop = opts.marginTop || "10px";
 appendText(wrap, "small", "Companion reaction boosts (optional)").className = "muted";
 const pills = appendText(wrap, "div", "");
 pills.className = "row wrap";
 pills.style.marginTop = "6px";
 const hint = appendText(wrap, "small", "");
 hint.id = "castCompanionBoostsHint";
 hint.className = "modalDisabledHint";
 hint.hidden = true;
 const renderPills = () => {
  pills.replaceChildren();
  const disabledNotes = [];
  for (const boost of companionBoosts) {
   const pill = appendText(pills, "button", _formatCompanionBoostChipLabel(boost));
   pill.type = "button";
   pill.className = "swPropChip";
   pill.dataset.companionBoost = boost.id;
   pill.dataset.companionId = boost.companionId;
   const isDisabled = !boost.available;
   if (isDisabled) {
    selectedSet.delete(boost.id);
    pill.disabled = true;
    pill.setAttribute("aria-describedby", "castCompanionBoostsHint");
    const note = (boost.companionName || "Companion") + ": " + (boost.blockedReason || "Unavailable");
    if (!disabledNotes.includes(note)) disabledNotes.push(note);
   } else {
    pill.disabled = false;
    pill.removeAttribute("aria-describedby");
   }
   pill.setAttribute("aria-pressed", String(selectedSet.has(boost.id)));
   pill.addEventListener("click", () => {
    if (pill.disabled) return;
    if (selectedSet.has(boost.id)) selectedSet.delete(boost.id);
    else selectedSet.add(boost.id);
    pill.setAttribute("aria-pressed", String(selectedSet.has(boost.id)));
    if (typeof onToggle === "function") onToggle();
   });
  }
  hint.textContent = disabledNotes.join(" · ");
  hint.hidden = !disabledNotes.length;
 };
 renderPills();
 return renderPills;
}
function openFocusUpgradeModalImpl(title, trigger, opts, focusLeft) {
  const { dialog, form, body, note, confirm } = createModalFrame(title, trigger);
  let picked = opts[0];
  confirm.textContent = "Spend " + picked.cost + " Focus Point" + (picked.cost === 1 ? "" : "s");
  note("Choose standard (1 Focus Point) or 11th-level upgraded (2 Focus Points) effect.");
  const pills = appendText(body, "div", "");
  pills.className = "row wrap";
  for (const opt of opts) {
    const p = appendText(pills, "button", opt.label);
    p.type = "button";
    p.className = "swPropChip";
    p.disabled = focusLeft < opt.cost;
    p.setAttribute("aria-pressed", String(opt === picked));
    p.addEventListener("click", () => {
      picked = opt;
      for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b === p));
      confirm.textContent = "Spend " + opt.cost + " Focus Point" + (opt.cost === 1 ? "" : "s");
    });
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    dialog.close();
    picked.apply();
  });
  dialog.showModal();
}

function _collectWeaponOutcomeTurnEvents(outcome, flow, curStats, item, state) {
  const events = [];
  if (outcome === "crit") events.push("critScored");
  if (outcome === "miss") {
    events.push("missedAttack");
    const props = curStats?.weaponProperties || {};
    const isEnhanced = Boolean(
      state?.isEnhancedShot === true ||
      flow?.isEnhancedShot === true ||
      curStats?.enhanced === true ||
      item?.enhanced === true ||
      item?.isEnhanced === true ||
      (Number(curStats?.enhancementBonus) || 0) > 0
    );
    if (isEnhanced) events.push("missedEnhancedShot");
    const modeKey = String(state?.selectedModeKey || flow?.selectedModeKey || "").toLowerCase();
    const isThrown = Boolean(state?.deductThrownWeapon || props.thrown || modeKey.includes("thrown"));
    if (isThrown) events.push("missedThrownAttack");
    const is2H = Boolean(curStats?.useTwoHands || curStats?.twoHanded || item?.twoHanded || modeKey.includes("two"));
    if (props.versatile && is2H) events.push("missedVersatileTwoHanded");
    if (props.heavy || props.twoHanded || props["two-handed"] || is2H) events.push("missedHeavyOrTwoHanded");
  }
  return events;
}

function openWeaponAttackImpl(trigger,profile,session,item,stats,phase,trackFirstAttack,extraOpts=null) {
const isOpportunityAttack=Boolean(extraOpts?.isOpportunityAttack||phase==="opportunityAttack");
const extraDisadvSrc=String(extraOpts?.extraDisadvantageSource||"").trim();
const weaponName=(item?.unarmed&&stats?.naturalWeaponName)?stats.naturalWeaponName:(item?.name||"Unarmed strike");
const mk=(parent,tag,cls,txt="")=>{ const n=appendText(parent,tag,txt); if (cls) n.className=cls; return n; };
const activeSurf=typeof getActivePlaySurface==="function"?getActivePlaySurface() :null;
const getLiveActor=()=>{
 if (activeSurf) {
  const liveSurf=activeSurf.hostAdapter?.getActor?.();
  if (liveSurf?.profile&&liveSurf?.session) return{profile:liveSurf.profile,session:liveSurf.session};
  if (activeSurf.profile&&activeSurf.session) return{profile:activeSurf.profile,session:activeSurf.session};
 }
 const live=typeof resolvePlaySurfaceActor==="function"?resolvePlaySurfaceActor(profile,session):null;
 return{profile:live?.profile||profile,session:live?.session||session};
};
const mutateSurface = (label, fn, meta = null) => {
 if (activeSurf?.hostAdapter && typeof activeSurf.hostAdapter.mutate === "function") {
  return activeSurf.hostAdapter.mutate(label, fn, meta);
 } else if (typeof update === "function") {
  return update(label, fn, meta);
 }
 return null;
};
const getLiveStats=(pNow,sNow)=>{
if (!pNow||!sNow||phase==="offhand"||item?.conjured) return stats;
if (item?.isStatblockAttack&&item.statblockAction) {
return buildStatblockWeaponAttackStats(item.statblockAction,pNow,sNow)||stats;
}
const raging=Boolean(sNow?.rage);
if (item?.unarmed) return unarmedWeaponStats(pNow,raging,sNow)||stats;
if (item?.id) {
const liveItem=(sNow.equipped||[]).find(eq=>eq&&eq.id===item.id&&eq.equipped);
if (liveItem) return weaponStats(pNow,liveItem,raging,sNow)||stats;
}
return stats;
};

const{dialog,form,body,actions }=createModalFrame(weaponName + " attack",trigger,{ size:"reading" });
dialog.dataset.modalKind="weaponAttack";
if (activeSurf&&typeof bindDialogPlaySurfaceContext==="function") {
bindDialogPlaySurfaceContext(dialog, activeSurf);
}

const flowState=createWeaponAttackModalFlowState({
name:weaponName,phase:phase||"action",isOpportunityAttack,trackFirstAttack:Boolean(trackFirstAttack),
hasExternalCommit:typeof extraOpts?.onCommit==="function",threeStepFlow:true,grantedBy:extraOpts?.grantedBy||null
});
flowState.useHelpAdvantage=false;
flowState.stagedConsumableBonusIds=new Set();
flowState.committedConsumableBonuses=[];
flowState.onHitSaveOutcome="";
flowState.closingConfirmed=false;
flowState.selectedDamageRiders=new Map();
flowState.damageRiderOptions=new Map();
if (extraOpts?.isFollowUpAttack) {
flowState.isFollowUpAttack=true;
flowState.followUpDepth=Math.max(1,Number(extraOpts.followUpDepth)||1);
flowState.followUpFromBonusRow=Boolean(extraOpts.followUpFromBonusRow);
}
const txState=typeof createWeaponAttackTransactionState==="function"?createWeaponAttackTransactionState():{
committed:false,activeStep:"prepare",step1Snapshot:null,step2Snapshot:null,step3Snapshot:null,
step1Mutations:0,step2Mutations:0,step3Mutations:0,undoCount:0,committedAttackCount:0
};
const popOneUndo=()=>{
if (activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.undo==="function") activeSurf.hostAdapter.undo();
else undo();
};
const rollbackToStep=(targetStep)=>{
if (targetStep==="followUpOrigin") {
let pops=0;
while (flowState.undoStack.length > 0) {
const top=flowState.undoStack[flowState.undoStack.length - 1];
if (top?.kind==="followUp") {
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
break;
}
if (top?.kind==="postRollAdjust"||top?.kind==="postRoll"||top?.kind==="damageTrigger"||top?.kind==="damageRider"||top?.step==="result") {
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
} else break;
}
const refRes=refundWeaponAttackFollowUpPure(flowState);
if (refRes.ok&&refRes.flowState) _copyFollowUpFlowState(flowState,refRes.flowState);
flowState.onHitSaveOutcome="";
flowState.selectedDamageRiders.clear();
return pops;
}
if (targetStep==="outcome") {
let pops=0;
while (flowState.undoStack.length > 0) {
const top=flowState.undoStack[flowState.undoStack.length - 1];
if (top?.kind==="followUp") break;
if (top?.kind==="postRoll"||top?.kind==="damageTrigger"||top?.kind==="damageRider"||top?.step==="result") {
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
} else break;
}
if (typeof rollbackWeaponAttackToStepPure==="function") {
const{session:sAfter}=getLiveActor();
rollbackWeaponAttackToStepPure(sAfter,txState,"outcome",{ mutateInPlace:true });
}
flowState.onHitSaveOutcome="";
flowState.selectedDamageRiders.clear();
transitionWeaponAttackStepPure(flowState,"outcome",{ mutateInPlace:true });
if (flowState.selectedActionUpgradeDamageType) {
const{flow:curFlow}=computeFlow();
const kept=[...(curFlow.riderBuckets?.preAttack||[]).filter(r=>flowState.stagedPreAttackKeys.has(riderKeyOf(r))||flowState.committedPreAttackKeys.has(riderKeyOf(r)))];
if (!kept.some(r=>_extractRiderDamageTypeOptions(r).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))) flowState.selectedActionUpgradeDamageType="";
}
return pops;
}
let pops=0;
let restoredStagedCrbIds=null;
while (flowState.undoStack.length > 0) {
const topEntry=flowState.undoStack[flowState.undoStack.length - 1];
if (topEntry?.kind==="commit"&&Array.isArray(topEntry.prevStagedCrbIds)) restoredStagedCrbIds=topEntry.prevStagedCrbIds;
popOneUndo();
flowState.undoStack.pop();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
pops += 1;
}
if (typeof rollbackWeaponAttackToStepPure==="function") {
const{session:sAfter}=getLiveActor();
rollbackWeaponAttackToStepPure(sAfter,txState,"prepare",{ mutateInPlace:true });
}
flowState.undoCount=0; flowState.undoStack=[];
flowState.selectedActionUpgradeDamageType="";
flowState.useHelpAdvantage=false;
flowState.committedConsumableBonuses=[];
if (Array.isArray(restoredStagedCrbIds)) flowState.stagedConsumableBonusIds=new Set(restoredStagedCrbIds);
flowState.onHitSaveOutcome="";
flowState.selectedDamageRiders.clear();
_clearFollowUpFlowState(flowState);
if (extraOpts?.isFollowUpAttack&&extraOpts?.followUpFromBonusRow) {
flowState.isFollowUpAttack=true;
flowState.followUpDepth=Math.max(1,Number(extraOpts.followUpDepth)||1);
flowState.followUpFromBonusRow=true;
}
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
return pops;
};

const hasLiveRiderMods=rm=>Boolean(rm&&(rm.attackBonusFlat!==0||(rm.attackBonusDice?.length||0) > 0||(rm.extraDamageTerms?.length||0) > 0||rm.replaceDamage||rm.damageMultiplier!=null||rm.ignoresShieldAC||(rm.coverReduction||0) > 0));
const coverText=n=>n > 0?("Reduces cover by " + n + (n===1?" step" :" steps")) :"";
const riderKeyOf=r=>r?.canonicalKey||r?.id||r?.name;

const computeEffectiveRollMode=(pNow,sNow,curStats)=>{
if (!flowState.stagedPreAttackKeys.size||!sNow) return attackMode(sNow,curStats,phase,pNow);
const wDesc={ ...curStats,...(item?{ id:item.id,name:item.name,unarmed:Boolean(item.unarmed)}:{}) };
const pcNow=sNow.playerCombat&&typeof sNow.playerCombat==="object"&&sNow.playerCombat.active===true
? { inCombat:true,round:Number(sNow.playerCombat.round)||1,phase:String(sNow.playerCombat.phase||"onTurn"),hasActedInCombat:Boolean(sNow.playerCombat.hasActedInCombat),surprised:Boolean(sNow.playerCombat.surprised&&(Number(sNow.playerCombat.round)||1)===1&&!sNow.playerCombat.hasActedInCombat) }
: null;
const rawRiders=resolveWeaponAttackRiders(pNow,sNow,wDesc,{ ...(pcNow?{ combatTiming:pcNow }:{}),phase:flowState.phase,isOpportunityAttack:Boolean(flowState.isOpportunityAttack) });
const stagedEffects=[],existingNames=new Set((sNow.effects||[]).map(e=>normalizeName(e?.name)));
for (const r of (rawRiders.preAttack||[])) {
if (!r) continue;
const keys=[r.canonicalKey,r.id,r.name].filter(Boolean).map(String);
if (!keys.some(k=>flowState.stagedPreAttackKeys.has(k))) continue;
if (r.contestedCheck||r.grant?.contestedCheck||r.action?.contestedCheck) {
const cOut=keys.map(k=>flowState.contestOutcomes[k]).find(Boolean)||"";
if (cOut!=="succeeded") continue;
}
const tName=r.grant?.toggleEffect?.name||r.action?.grant?.toggleEffect?.name||"";
if (tName&&!existingNames.has(normalizeName(tName))) {
stagedEffects.push(conditionEntry(tName,1,false,{ id:"staged-preview-" + normalizeName(tName),fromActionGrant:true,...(r.source?{ source:r.source}:{}) }));
}
}
if (!stagedEffects.length) return attackMode(sNow,curStats,phase,pNow);
return attackMode({ ...sNow,effects:[...(sNow.effects||[]),...stagedEffects] },curStats,phase,pNow);
};

const computeFlow=()=>{
const{profile:pNow,session:sNow }=getLiveActor(),curStats=getLiveStats(pNow,sNow);
const liveItem=(item?.id&&!item.unarmed&&!item.conjured&&!item.isStatblockAttack)
? ((sNow?.equipped||[]).find(eq=>eq&&eq.id===item.id&&eq.equipped)||item)
:item;
const held1H=Boolean(liveItem&&!liveItem.unarmed&&!liveItem.conjured&&!liveItem.isStatblockAttack&&isWeaponHoldingOneHand(liveItem,pNow,sNow));
const rollMode=computeEffectiveRollMode(pNow,sNow,curStats);
const effectivePreKeys=(flowState.step==="outcome"||flowState.step==="result"||flowState.committed)
? Array.from(new Set([...flowState.committedPreAttackKeys,...flowState.postRollAdjustKeys,...flowState.stagedPreAttackKeys]))
:Array.from(flowState.stagedPreAttackKeys);
const isSpecialSelected=String(flowState.selectedModeKey||"").startsWith("special:");
const helpAdvNow=typeof resolveSessionHelpAdvantage==="function"?resolveSessionHelpAdvantage(sNow):null;
const expectedHelpKind=isSpecialSelected?"abilityCheck":"weaponAttack";
const canUseHelpAdvRaw=Boolean(helpAdvNow&&!helpAdvNow.consumed&&helpAdvNow.kind===expectedHelpKind);
const helpAdvLabel=helpAdvNow?.targetName?("Help (" + helpAdvNow.targetName + ")"):"Help";
let effectiveRollMode=(flowState.isFollowUpAttack&&flowState.rollMode)
? { ...(rollMode||{}),...(flowState.rollMode==="advantage"?{ advantage:[rollMode?.advantage,flowState.followUpContext?.sourceRiderName||"Follow-up"].filter(Boolean).join(", ") }:{ disadvantage:[rollMode?.disadvantage,flowState.followUpContext?.sourceRiderName||"Follow-up"].filter(Boolean).join(", ") }) }
: ((flowState.useHelpAdvantage&&canUseHelpAdvRaw)
? { ...(rollMode||{}),advantage:[rollMode?.advantage,helpAdvLabel].filter(Boolean).join(", ") }
: rollMode);
if (extraDisadvSrc) {
effectiveRollMode={ ...(effectiveRollMode||{}),disadvantage:[effectiveRollMode?.disadvantage,extraDisadvSrc].filter(Boolean).join(", ") };
}
const flow=buildWeaponAttackFlowModel(pNow,sNow,liveItem,curStats,{
name:weaponName,phase:flowState.phase,isOpportunityAttack:Boolean(flowState.isOpportunityAttack),rollMode:effectiveRollMode,selectedModeKey:flowState.selectedModeKey,
stagedPreAttackKeys:effectivePreKeys,selectedPostRollKeys:Array.from(flowState.selectedPostRollKeys),
riderSpendAmounts:{ ...(flowState.riderSpendAmounts||{}) },
selectedTradeoffKeys:Array.from(flowState.selectedTradeoffKeys),
selectedDoubleRollKeys:Array.from(flowState.selectedDoubleRollKeys),
activeDamageGrantKeys:Array.from(flowState.activeDamageGrantKeys),
contestOutcomes:{ ...flowState.contestOutcomes },
selectedActionUpgradeDamageType:flowState.selectedActionUpgradeDamageType||"",
tradeoffs:flowState.tradeoffs,deductPerShotAmmo:flowState.deductPerShotAmmo,deductThrownWeapon:flowState.deductThrownWeapon,
trackFirstAttack:flowState.trackFirstAttack,hasExternalCommit:flowState.hasExternalCommit,
spendInspiration:Boolean(flowState.spendInspiration),
helpAdvLabel:(flowState.useHelpAdvantage&&canUseHelpAdvRaw)?helpAdvLabel:"",
includeKill:Boolean(flowState.includeKill),
threeStepFlow:true,hasRegripBlock:held1H&&!isSpecialSelected,
isFollowUpAttack:Boolean(flowState.isFollowUpAttack),
followUpDepth:Number(flowState.followUpDepth)||0,
followUpContext:flowState.followUpContext||null,
isEnhancedShot:flowState.isEnhancedShot,
...(flowState.isFollowUpAttack?{ attackBonusMod:Number(flowState.attackBonusMod)||0 }:{}),
step:flowState.step,committed:flowState.committed,outcome:flowState.outcome,grantedBy:flowState.grantedBy
});
if (!flowState.selectedModeKey&&flow.selectedModeKey) flowState.selectedModeKey=flow.selectedModeKey;
flow.canUseHelpAdvantage=Boolean(canUseHelpAdvRaw&&(flow.rollsAttack||flow.isSpecialMeleeMode));
flow.helpAdvantage=helpAdvNow;
const crbEligibleRaw=(flow.rollsAttack&&!flow.isSpecialMeleeMode)?(resolveConsumableRollBonuses(pNow,sNow,{ domain:"attack" })?.eligible||[]):[];
if (!flowState.committed&&flow.rollsAttack&&!flow.isSpecialMeleeMode) {
 const validCrbIds=new Set(crbEligibleRaw.map(c=>String(c.id||"")));
 for (const id of Array.from(flowState.stagedConsumableBonusIds)) {
  if (!validCrbIds.has(id)) flowState.stagedConsumableBonusIds.delete(id);
 }
}
const activeCrbs=flowState.committed
 ? (flow.rollsAttack&&!flow.isSpecialMeleeMode?(flowState.committedConsumableBonuses||[]):[])
 : crbEligibleRaw.filter(c=>flowState.stagedConsumableBonusIds.has(String(c.id||"")));
const crbCalc=computeSelectedConsumableRollBonuses(activeCrbs);
flow.consumableRollBonuses=crbEligibleRaw;
flow.selectedConsumableRollBonuses=activeCrbs;
flow.crbCalc=crbCalc;
if (flow.rollsAttack&&!flow.isSpecialMeleeMode&&(crbCalc.flatBonus!==0||crbCalc.bonusDice.length > 0)) {
 const rMods=flow.preparePreview?.riderModifiers||null;
 const baseAtkFlat=(Number(rMods?.attackBonusFlat)||0)+(flowState.isFollowUpAttack?(Number(flowState.attackBonusMod)||0):0);
 const baseAtkDice=Array.isArray(rMods?.attackBonusDice)?rMods.attackBonusDice:[];
 const boostedAtk=formatWeaponToHitDisplay(curStats,(flow.extraPenalty||0) - baseAtkFlat - crbCalc.flatBonus,[...baseAtkDice,...crbCalc.bonusDice]);
 if (flow.preparePreview) flow.preparePreview.attackLabel=boostedAtk;
 if (Array.isArray(flow.breakdown?.formulas)&&flow.breakdown.formulas.length) {
  const atkF=flow.breakdown.formulas.find(f=>f&&/attack/i.test(String(f.label||"")))||flow.breakdown.formulas[0];
  if (atkF) {
   atkF.total=boostedAtk;
   if (Array.isArray(atkF.terms)) {
    for (const c of activeCrbs) {
     if (!c) continue;
     const parts=[];
     if (c.dieSize) parts.push("+1" + String(c.dieSize).replace(/^1/i,""));
     const fb=Number(c.flatBonus)||0;
     if (fb!==0) parts.push(fb < 0 ? ("−" + Math.abs(fb)) : ("+" + fb));
     if (parts.length) atkF.terms.push({ label:c.label||c.effectName||c.name||"Roll bonus",value:parts.join(" "),signed:true });
    }
   } else if (atkF.equation&&crbCalc.summaryLabel) {
    atkF.equation=atkF.equation + " + " + crbCalc.summaryLabel;
   }
  }
 }
}
if ((flow.canUseHelpAdvantage||crbEligibleRaw.length > 0)&&!flowState.step&&!flowState.committed) {
 flow.activeStep="prepare";
 flow.skipPrepareStep=false;
 flow.backTarget="";
 if (Array.isArray(flow.breadcrumbs)) {
  for (const b of flow.breadcrumbs) {
   if (!b) continue;
   if (b.id==="prepare") { b.status="active"; b.clickable=false; b.summary=""; }
   else { b.status="upcoming"; b.clickable=false; b.summary=""; }
  }
 }
}
return{pNow,sNow,liveItem,curStats,rollMode:effectiveRollMode,flow };
};

const buildAttackNotice=(flow,curStats,rollMode)=>{
const src=extraOpts?.sourceLabel?(" (" + extraOpts.sourceLabel + ")") :"";
if (flow.isSpecialMeleeMode&&flow.specialMelee?.selected) {
const sm=flow.specialMelee;
const rmTag=sm.rollMode&&sm.rollMode.mode!=="normal"?(" · " + sm.rollMode.summary):"";
return sm.selected.label + src + " · " + sm.skillLabel + " " + sm.checkDisplay + rmTag;
}
const pp=flow.preparePreview||{};
const atkSummaryLabel=(flow.rollsAttack&&pp.attackLabel)?(pp.attackLabel + " to hit") :pp.attackLabel;
const modeSummary=flow.selectedReplaceRider
? [flow.selectedReplaceRider.name,atkSummaryLabel,pp.damageNotation].filter(Boolean).join(" · ")
:(hasLiveRiderMods(pp.riderModifiers)
? [flow.selectedOption?.label,atkSummaryLabel,pp.damageNotation].filter(Boolean).join(" · ")
:(flow.selectedOption?weaponAttackSummary(flow.selectedOption,curStats,rollMode,flow.extraPenalty,flow.damageChange) :atkSummaryLabel));
const modeTag=flow.rollsAttack&&flow.breakdown?.rollMode?(" · " + flow.breakdown.rollMode.summary) :"";
const def=flow.tradeoffs.defensive,rec=flow.tradeoffs.reckless;
return weaponName + src + " · " + modeSummary + modeTag
+ (def?" · +" + def + " AC until the start of your next turn" :"")
+ (rec?" · −" + rec + " AC until the start of your next turn" :"");
};

const commitAttack=(flow,pNow,sNow,curStats,rollMode,extraTurnEvents=null)=>{
if (flow.selectedReplaceRider?.kind==="power") {
_executeWeaponAttackRider(flow.selectedReplaceRider,pNow,sNow,trigger,dialog);
return{delegatedPower:true,mutated:false };
}
const plan=flow.resourcePlan,props=curStats.weaponProperties||{};
const onCommit=typeof extraOpts?.onCommit==="function"?extraOpts.onCommit :null;
const toastTitle=buildAttackNotice(flow,curStats,rollMode);
const stagedList=(flow.stagedPreAttackRiders||[]).filter(r=>{ const k=riderKeyOf(r); return k&&flowState.stagedPreAttackKeys.has(k); });
const replaceRider=flow.selectedReplaceRider||null;
const spendingInsp=Boolean(flow.spendInspiration&&canSpendInspiration(pNow,sNow));
const usingHelpAdv=Boolean(flowState.useHelpAdvantage&&flow.canUseHelpAdvantage);
const stagedCrbs=(flow.rollsAttack&&!flow.isSpecialMeleeMode)?(flow.consumableRollBonuses||[]).filter(c=>flowState.stagedConsumableBonusIds.has(String(c.id||""))):[];
const prevStagedCrbIds=Array.from(flowState.stagedConsumableBonusIds);
const endedCrbConcKeys=new Set();
const pcTurnActive=Boolean((!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&sNow?.playerCombat?.active));
const pcSlot=flowState.phase==="offhand"?"bonusAttack":(flowState.phase==="bonus"?"bonus":(flowState.phase==="reaction"?"reaction":"attack"));
const failedContestList = Array.isArray(flow.preparePreview?.riderModifiers?.failedContests) ? flow.preparePreview.riderModifiers.failedContests : [];
const hasContestFailMutation = failedContestList.some(fc => fc && (fc.onFailCondition || fc.onFailEndEffect));
const hasCommitWork=Boolean(onCommit||plan.hasStateMutation||spendingInsp||usingHelpAdv||stagedCrbs.length > 0||pcTurnActive||hasContestFailMutation);

if (hasCommitWork) {
if (typeof beginWeaponAttackStepCommitPure==="function") {
beginWeaponAttackStepCommitPure(sNow,txState,"prepare",{ mutateInPlace:true,nextStep:flow.skipOutcomeStep?"result":"outcome" });
}
mutateSurface(toastTitle,(next,prof)=>{
if (!flow.isSpecialMeleeMode) {
const weapon=(item&&!item.unarmed)?(next.equipped||[]).find(g=>g.id===item.id&&g.equipped) :null;
if (weapon) {
if (plan.loadedShots!=null&&plan.loadedAmmoSpend > 0) setWeaponLoadedShots(weapon,curStats.modalModeName,Math.max(0,plan.loadedShots - plan.loadedAmmoSpend));
if (plan.poisonShotSpend > 0&&Array.isArray(next.consumableEffects)) {
next.consumableEffects=next.consumableEffects.filter(ce=>{
if (!ce?.poison||ce.targetItemId!==weapon.id||!(ce.poison.shotsMax > 0)) return true;
const rem=Math.max(0,Number(ce.poison.shotsRemaining ?? ce.poison.shotsMax) - plan.poisonShotSpend);
ce.poison.shotsRemaining=rem;
return rem > 0;
});
}
if (plan.inventoryAmmoSpend > 0&&plan.perShotAmmoName) consumeInventoryItem(next,plan.perShotAmmoName,plan.inventoryAmmoSpend);
if (plan.thrownWeaponSpend > 0) {
const curQty=Math.max(1,Number(weapon.quantity)||1),curEq=itemEquippedQty(weapon);
if (curQty > 1){weapon.quantity=curQty - 1; setItemEquippedQty(weapon,Math.max(0,Math.min(weapon.quantity,curEq - 1))); }
else next.equipped=next.equipped.filter(g=>g.id!==weapon.id);
}
if (flowState.trackFirstAttack) recordWeaponAttack(next,weapon,props.defensive,flow.tradeoffs.defensive,flowState.phase==="reaction"?"reaction" :"ownTurn",props.reckless,flow.tradeoffs.reckless);
} else if (flowState.trackFirstAttack) {
recordWeaponAttack(next);
}
if (replaceRider) {
const rk = riderKeyOf(replaceRider);
_applyWeaponRiderInTransaction(replaceRider,next,prof||pNow,{ contestOutcome: rk ? (flowState.contestOutcomes[rk] || "") : "" });
}
for (const sr of stagedList) {
const sk = riderKeyOf(sr);
_applyWeaponRiderInTransaction(sr,next,prof||pNow,{ contestOutcome: sk ? (flowState.contestOutcomes[sk] || "") : "" });
}
}
if (spendingInsp&&canSpendInspiration(prof||pNow,next)) next.inspiration=false;
if (stagedCrbs.length > 0) {
 const cRes=consumeConsumableRollBonusesPure(next,stagedCrbs,{ profile:prof||pNow });
 for (const ec of (cRes?.receipt?.endedConcentrations||[])) {
  if (ec?.powerName) endedCrbConcKeys.add(normalizeName(ec.powerName));
 }
}
if (usingHelpAdv&&typeof consumeSessionHelpAdvantagePure==="function") {
const hc=consumeSessionHelpAdvantagePure(next,flow.isSpecialMeleeMode?"abilityCheck":"weaponAttack");
if (hc.ok) {
if (next.playerCombat?.active&&hc.session?.playerCombat?.turnEconomy) next.playerCombat.turnEconomy=hc.session.playerCombat.turnEconomy;
else next.tempHelpAdvantage=hc.session.tempHelpAdvantage;
}
}
if (pcTurnActive) {
  const an = item?.statblockAction?.name || item?.name || "";
  const slotOpts = pcSlot === "attack"
    ? { attackCandidate: { name: an, actionName: an, isAttack: true, zone: "action" } }
    : (pcSlot === "reaction" ? { isOpportunityAttack: Boolean(flowState.isOpportunityAttack), phase: flowState.phase } : {});
  consumePlayerCombatSlotIfActive(next, prof || pNow, pcSlot, slotOpts);
  const modalOpts = Array.isArray(flow.modalAttackOptions) ? flow.modalAttackOptions : [];
  const tradeoffEvents = [];
  for (const opt of modalOpts) {
    const oKey = String(opt?.key || opt?.canonicalKey || opt?.id || "").trim();
    if (!oKey || !flowState.selectedTradeoffKeys.has(oKey)) continue;
    if (opt.tradeoffKind === "forgoProficiency") tradeoffEvents.push("attackTradeoffForgoProficiency");
    if (opt.tradeoffKind === "forgoAdvantage") tradeoffEvents.push("attackTradeoffForgoAdvantage");
  }
  const allCommitTurnEvents = Array.isArray(extraTurnEvents) && extraTurnEvents.length ? tradeoffEvents.concat(extraTurnEvents) : tradeoffEvents;
  if (allCommitTurnEvents.length && next.playerCombat?.active) {
    if (!next.playerCombat.turnEconomy) next.playerCombat.turnEconomy = createDefaultTurnEconomy(Boolean(next.reactionUsed));
    recordTurnEventPure(next.playerCombat.turnEconomy, allCommitTurnEvents, { mutateInPlace: true });
  }
}
if (onCommit) onCommit(next,prof||pNow);
});
if (typeof recordWeaponAttackStepMutationPure==="function") {
recordWeaponAttackStepMutationPure(txState,"prepare",{ mutateInPlace:true });
}
} else if (activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.notify==="function") {
activeSurf.hostAdapter.notify(toastTitle);
} else if (activeSurf&&typeof withoutPlaySurfaceContext==="function") {
withoutPlaySurfaceContext(()=>{ notice=toastTitle; render(); });
} else {
notice=toastTitle;
render();
}

flowState.committed=true; flowState.commitMutated=hasCommitWork;
txState.committed=true;
const committedCrbsNow=stagedCrbs.map(c=>({ ...c, endedConcentration:Boolean(c.endsPowerOnUse&&endedCrbConcKeys.has(normalizeName(c.specEffectName||c.effectName||c.label||""))) }));
flowState.committedConsumableBonuses=committedCrbsNow;
if (hasCommitWork){flowState.undoCount += 1; flowState.undoStack.push({ kind:"commit",step:"prepare",prevStagedCrbIds }); }
const contestNotes = failedContestList.map(fc => {
const parts = [fc.onFailEndEffect ? ("Ended " + fc.onFailEndEffect) : "", fc.onFailCondition ? ("Applied " + fc.onFailCondition) : "", fc.cooldownNote ? ("Cooldown: " + fc.cooldownNote) : ""].filter(Boolean);
return fc.name + " failed" + (parts.length ? (" (" + parts.join(", ") + ")") : "");
});
const smSummary=flow.isSpecialMeleeMode&&flow.specialMelee?.selected?[flow.specialMelee.selected.label,...(pcTurnActive?["1 attack used"]:[])]:[];
const crbSummary=_formatConsumedCrbSummaryItems(committedCrbsNow);
flowState.commitSummary=[...smSummary,...(plan.summaryItems||[]),...crbSummary,...contestNotes];
for (const k of flowState.stagedPreAttackKeys) flowState.committedPreAttackKeys.add(k);
flowState.stagedPreAttackKeys.clear();
flowState.stagedConsumableBonusIds.clear();
flowState.spendInspiration=false;
flowState.useHelpAdvantage=false;
return{delegatedPower:false,mutated:hasCommitWork };
};

let prepareLiveRefs=null,lastPropsSignature="";

const updatePrepareLive=()=>{
if (!prepareLiveRefs) return;
const{pNow,sNow,liveItem,curStats,rollMode,flow }=computeFlow();
const{formulaHost,profCueEl,enhCueEl,specialMeleeHost,inspBar,inspBtn,helpAdvBar,helpAdvBtn,crbHost,modeButtons,tradeoffInputs,previewEl,ammoEl,breakdownWrap,breakdownFactsHost,breakdownNotesHost,breakdownDoubleRollHost,breakdownPropsHost,primaryBtn }=prepareLiveRefs;
if (inspBar&&inspBtn) {
if (!flow.canSpendInspiration) flowState.spendInspiration=false;
inspBar.hidden=!flow.canSpendInspiration;
inspBtn.setAttribute("aria-pressed",String(Boolean(flow.canSpendInspiration&&flowState.spendInspiration)));
}
if (helpAdvBar&&helpAdvBtn) {
if (!flow.canUseHelpAdvantage) flowState.useHelpAdvantage=false;
helpAdvBar.hidden=!flow.canUseHelpAdvantage;
const hLbl=flow.helpAdvantage?.targetName?("Use Help Advantage (" + flow.helpAdvantage.targetName + ")"):"Use Help Advantage";
helpAdvBtn.textContent=hLbl;
helpAdvBtn.setAttribute("aria-pressed",String(Boolean(flow.canUseHelpAdvantage&&flowState.useHelpAdvantage)));
}
if (crbHost) {
crbHost.textContent="";
const showCrb=Boolean(flow.rollsAttack&&!flow.isSpecialMeleeMode&&(flow.consumableRollBonuses||[]).length > 0);
crbHost.hidden=!showCrb;
if (showCrb) {
_renderConsumableRollBonusesSection(crbHost,flow.consumableRollBonuses,flowState.stagedConsumableBonusIds,pNow,sNow,{
 id:"weaponAttackConsumableBonuses",
 rowAttr:"weaponConsumableBonusRow",
 btnAttr:"weaponConsumableBonusId",
 onToggle:itemId=>{
  if (flowState.stagedConsumableBonusIds.has(itemId)) flowState.stagedConsumableBonusIds.delete(itemId);
  else flowState.stagedConsumableBonusIds.add(itemId);
  updatePrepareLive();
 }
});
}
}

for (const inp of tradeoffInputs) inp.disabled=!flow.rollsAttack;
for (const entry of modeButtons) {
entry.btn.setAttribute("aria-pressed",String(entry.choice.key===flow.selectedModeKey));
if (entry.choice.kind==="option"&&entry.desc) {
const optRolls=!entry.choice.option.saveAbility&&!entry.choice.option.noAttackRoll&&!curStats.noAttackRoll;
entry.desc.textContent=weaponAttackModeBrief(entry.choice.option,curStats,rollMode,optRolls?flow.extraPenalty :0,optRolls?flow.damageChange :0);
}
}

formulaHost.textContent="";
if (flow.breakdown?.formulas?.length) {
renderFormulaBanner(formulaHost,flow.breakdown.formulas);
formulaHost.hidden=false;
} else formulaHost.hidden=true;
const profCueText=String(flow.breakdown?.facts?.proficiency||"").trim();
if (profCueEl) {
profCueEl.textContent=profCueText;
profCueEl.hidden=!profCueText;
}
if (enhCueEl) {
const enhActive=Boolean(!flow.isSpecialMeleeMode&&flow.enhancedShotStatus?.active);
enhCueEl.textContent=enhActive?(flow.enhancedShotStatus.label||"Enhanced Shot active"):"";
enhCueEl.hidden=!enhActive;
if (enhActive) enhCueEl.dataset.weaponEnhancedShotCue="true";
else delete enhCueEl.dataset.weaponEnhancedShotCue;
}
if (specialMeleeHost) {
specialMeleeHost.textContent="";
const sm=flow.isSpecialMeleeMode?flow.specialMelee:null;
specialMeleeHost.hidden=!sm;
if (sm) {
mk(specialMeleeHost,"p","weaponInlineProfCue","Contested by target’s Strength (Athletics) or Dexterity (Acrobatics)").dataset.specialMeleeContestCue="true";
if (sm.rollMode?.mode&&sm.rollMode.mode!=="normal") mk(mk(specialMeleeHost,"div","weaponQuickToggles row wrap"),"span","weaponRollModeTag" + (sm.rollMode.tone?" is-" + sm.rollMode.tone:""),sm.rollMode.summary).dataset.specialMeleeRollMode=sm.rollMode.mode;
mk(specialMeleeHost,"p","weaponInlineProfCue","Target: " + sm.maxTargetSize + " or smaller, within reach").dataset.specialMeleeSizeCue="true";
if (sm.selected?.requiresFreeHand) {
if (!sm.hasFreeHand) mk(mk(specialMeleeHost,"div","weaponQuickToggles row wrap"),"span","actionReqPill is-weapon-unusable","Requires 1 free hand — hands full (" + sm.handsUsed + "/" + sm.handCap + ")").dataset.specialMeleeHandWarning="true";
else if (!sm.freeHandBypassed) mk(specialMeleeHost,"p","weaponInlineProfCue","Requires 1 free hand (" + Math.max(0,sm.handCap - sm.handsUsed) + " free)").dataset.specialMeleeHandCue="true";
}
}
}

breakdownFactsHost.textContent=""; breakdownNotesHost.textContent=""; breakdownDoubleRollHost.textContent="";
let hasFacts=false,hasNotes=false,hasDoubleRoll=false;
const pp=flow.preparePreview||{},rm=pp.riderModifiers||null;
if (flow.breakdown&&!flow.isSpecialMeleeMode) {
const step1DamageFactKeys=new Set(["Proficiency","Minimum roll","Crit bonus","Crit damage","Secondary target","Damage rule"]);
const factRows=_buildWeaponBreakdownFactRows(flow.breakdown,pNow,sNow).filter(([k,v])=>!step1DamageFactKeys.has(k)&&v!==null&&v!==undefined&&v!==false&&v!=="");
if (pp.ignoresShieldAC) factRows.push(["Shields","Ignores shield AC"]);
if (pp.coverReduction > 0) factRows.push(["Cover",coverText(pp.coverReduction)]);

if (factRows.length){renderFactGrid(breakdownFactsHost,factRows,{ compact:true }); hasFacts=true; }
const step1MinRollNotes=new Set(Array.isArray(curStats?.minRollNotes)?curStats.minRollNotes :[]);
const step1Notes=(Array.isArray(flow.breakdown.notes)?flow.breakdown.notes :[]).filter(n=>!step1MinRollNotes.has(n));
hasNotes=_renderWeaponBreakdownNotes(breakdownNotesHost,step1Notes,pNow,sNow);
hasDoubleRoll=_renderWeaponDoubleRollTriggers(breakdownDoubleRollHost,curStats,pNow,sNow,{ excludeDamageOnly:true });
const propSig=JSON.stringify({ list:flow.breakdown.properties?.list||[],illumination:flow.breakdown.properties?.illumination||null,luminousSuppressed:Boolean(flow.breakdown.properties?.luminousSuppressed),outcomes:(flow.breakdown.properties?.outcomes||[]).map(o=>o?.property||""),toHit:curStats.toHit });
if (propSig!==lastPropsSignature) {
lastPropsSignature=propSig;
breakdownPropsHost.textContent="";
_renderWeaponPropertiesSection(breakdownPropsHost,flow.breakdown,curStats);
}
}
const hasProps=breakdownPropsHost.childElementCount > 0;
breakdownFactsHost.hidden=!hasFacts; breakdownNotesHost.hidden=!hasNotes; breakdownDoubleRollHost.hidden=!hasDoubleRoll; breakdownPropsHost.hidden=!hasProps;
breakdownWrap.hidden=!hasFacts&&!hasNotes&&!hasDoubleRoll&&!hasProps;

let previewText="";
if (flow.isSpecialMeleeMode&&flow.specialMelee?.selected) {
previewText=flow.specialMelee.selected.resultNote||"";
} else if (flow.selectedReplaceRider) {
previewText=flow.selectedReplaceRider.summary||"";
} else if (flow.selectedOption) {
const defTxt=flow.tradeoffs.defensive?("+" + flow.tradeoffs.defensive + " AC until the start of your next turn") :"";
const recTxt=flow.tradeoffs.reckless?("−" + flow.tradeoffs.reckless + " AC until the start of your next turn") :"";
const extraBits=[defTxt,recTxt].filter(Boolean);
if (!flow.breakdown?.formulas?.length) {
const rmSummary=flow.rollsAttack&&flow.breakdown?.rollMode?flow.breakdown.rollMode.summary :"";
extraBits.unshift(weaponAttackSummary(flow.selectedOption,curStats,rollMode,flow.extraPenalty,flow.damageChange),rmSummary);
}
previewText=extraBits.filter(Boolean).join(" · ");
} else previewText="This weapon has no available firing mode.";
previewEl.textContent=previewText;
previewEl.hidden=!previewText;

const held1H=Boolean(liveItem&&!liveItem.unarmed&&!liveItem.conjured&&!liveItem.isStatblockAttack&&isWeaponHoldingOneHand(liveItem,pNow,sNow));
const plan=flow.resourcePlan;
const pendingContests = Array.isArray(rm?.pendingContests) ? rm.pendingContests : [];
const hasPendingContest = pendingContests.length > 0;
if (held1H){ammoEl.textContent="Held in 1 hand — regrip with 2 hands to attack"; ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (hasPendingContest){ammoEl.textContent="Choose Succeeded or Failed for " + pendingContests.map(p=>p.name).join(", ") + " before attacking"; ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (plan.blockers.length > 0){ammoEl.textContent=plan.blockers.map(b=>b.message).join(" · "); ammoEl.className="weaponAttackAmmo is-blocked"; ammoEl.hidden=false; }
else if (plan.manualAmmoCost){ammoEl.textContent="Ammunition cost unspecified. Track this use manually."; ammoEl.className="weaponAttackAmmo muted"; ammoEl.hidden=false; }
else if (plan.loadedAmmoSpend > 0 && plan.loadedShots != null) { ammoEl.textContent = plan.loadedAmmoSpend + " ammunition · " + plan.loadedShots + "/" + plan.reloadCap + " loaded"; ammoEl.className = "weaponAttackAmmo muted"; ammoEl.hidden = false; }
else if (flow.selectedReplaceRider && plan.consumesWeaponAmmo === false && plan.reloadCap > 0) { ammoEl.textContent = "Uses 0 weapon ammunition (" + (plan.loadedShots != null ? (plan.loadedShots + "/" + plan.reloadCap + " loaded") : "no clip spend") + ")"; ammoEl.className = "weaponAttackAmmo muted"; ammoEl.hidden = false; }
else{ammoEl.textContent=""; ammoEl.hidden=true; }

primaryBtn.textContent=flow.selectedReplaceRider?.kind==="power"?("Cast " + flow.selectedReplaceRider.name) :(flow.isNoAttackRoll?"Use" :(flow.verbs?.commitVerb||(curStats.ranged?"Fire" :"Attack")));
primaryBtn.disabled=held1H||hasPendingContest||!flow.valid||!form.checkValidity()||!plan.canCommit;
if (held1H) primaryBtn.setAttribute("aria-label",primaryBtn.textContent + " (disabled: held in 1 hand)");
else if (hasPendingContest) primaryBtn.setAttribute("aria-label",primaryBtn.textContent + " (disabled: choose Succeeded or Failed for " + pendingContests.map(p=>p.name).join(", ") + ")");
else primaryBtn.removeAttribute("aria-label");
};

const renderStep=()=>{
const{pNow,sNow,liveItem,curStats,rollMode,flow }=computeFlow();
body.textContent=""; actions.textContent=""; prepareLiveRefs=null; lastPropsSignature="";
dialog.dataset.weaponStep = flow.activeStep;

const backTarget=flow.backTarget||resolveWeaponAttackBackTarget(flow,flow.activeStep);
if (flow.breadcrumbs.length > 1||flow.activeStep!=="prepare") {
body.append(createStepBreadcrumbs(flow.breadcrumbs,{
id:"weaponAttackBreadcrumbs",ariaLabel:"Weapon attack steps",showBack:Boolean(backTarget),
onBack:()=>{
if (flow.activeStep==="result"&&flowState.onHitSaveOutcome) { flowState.onHitSaveOutcome=""; renderStep(); return; }
if (flow.activeStep==="outcome"&&flowState.isFollowUpAttack&&!flowState.followUpFromBonusRow) { rollbackToStep("followUpOrigin"); renderStep(); return; }
if (backTarget){rollbackToStep(backTarget); renderStep();}
},
onSelect:stepId=>{
if (!stepId||stepId===flow.activeStep) return;
if (stepId==="prepare"||stepId==="outcome"){rollbackToStep(stepId); renderStep();}
}
}));
}

const mkRiderSection=(parent,id,cls,ariaLabel,groupKey,subLabel)=>{
const sec=mk(parent,"section",cls);
if (id) sec.id=id;
sec.setAttribute("aria-label",ariaLabel);
const grp=mk(sec,"div","weaponRiderGroup");
grp.dataset.riderGroup=groupKey;
mk(grp,"div","weaponRiderSubhead",subLabel);
return{sec,listEl:mk(grp,"div","weaponRiderList") };
};

if (flow.activeStep==="prepare") {
const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="prepare";
if (extraOpts?.readiedRelease) {
const rrBanner=mk(pane,"div","auditCard is-missing","Readied Attack release: Reaction spent — single weapon attack only (no Extra Attack or Multiattack; no additional action slot deducted)." + (extraOpts.readiedTrigger?(" Trigger: " + extraOpts.readiedTrigger):""));
rrBanner.setAttribute("role","status");
rrBanner.dataset.weaponReadiedRelease="true";
}
const formulaHost=mk(pane,"div","weaponAttackFormula");
formulaHost.id="weaponAttackFormula";
const profCueEl=mk(pane,"p","weaponInlineProfCue");
profCueEl.id="weaponAttackProfCue";
profCueEl.hidden=true;
const enhCueEl=mk(pane,"p","weaponEnhancedShotCue");
enhCueEl.id="weaponAttackEnhancedShotCue";
enhCueEl.setAttribute("role","status");
enhCueEl.hidden=true;
const specialMeleeHost=mk(pane,"div","");
specialMeleeHost.id="weaponSpecialMeleeGuardrails";
specialMeleeHost.dataset.specialMeleeGuardrails="true";
specialMeleeHost.hidden=true;
const regripState = liveItem && !liveItem.unarmed && !liveItem.conjured && !liveItem.isStatblockAttack ? resolveWeaponHoldingOneHandState(liveItem, pNow, sNow) : null;
if (regripState?.holdingOneHand) {
 const rb = mk(pane, "div", "weaponQuickToggles row wrap");
 rb.dataset.weaponQuickRegripBar = "true";
 mk(rb, "span", "actionReqPill is-weapon-unusable", "Held in 1 hand");
 const b = mk(rb, "button", "swActionUseBtn is-primary-choice", "Grip with 2 hands");
 b.type = "button"; b.dataset.weaponQuickRegrip = "true";
 if (!regripState.canGripTwoHands) {
  b.disabled = true; b.setAttribute("aria-label", `Grip ${weaponName} with 2 hands (${regripState.blockedReason})`);
  mk(rb, "span", "actionGroupOptionCue", regripState.blockedReason);
 } else {
  b.setAttribute("aria-label", `Grip ${weaponName} with 2 hands`);
  b.onclick = () => {
   const isGm = Boolean(activeSurf?.hostAdapter?.mutate);
   const oi = resolveWeaponRegripOiMeta(pNow, sNow, liveItem, false, activeSurf?.turnEconomy || null);
   const res = mutateSurface(`Gripped ${weaponName} with 2 hands`, nx => {
    const t = (nx.equipped || []).find(e => e && (liveItem.id != null ? e.id === liveItem.id : e.name === liveItem.name));
    if (t) t.holdingOneHand = false;
    if (!isGm && oi.act) applyStandaloneOiUsage(nx, oi.act);
   }, isGm ? oi.gmMeta : null);
   if (res && res.ok === false) return;
   renderStep();
  };
 }
}
if (item?.id&&!item.conjured&&!item.unarmed&&!item.isStatblockAttack&&!pNow?.isStatblock&&(curStats.canGripTwoHands||curStats.canChooseStrDex||curStats.finesse)) {
const qr=mk(pane,"div","weaponQuickToggles row wrap"),mEq=(m,fn)=>mutateSurface(m,nx=>{ const t=(nx.equipped||[]).find(e=>e.id===item.id); if (t) fn(t); });
if (curStats.canGripTwoHands){const b=mk(qr,"button","swPropChip","Grip: " + (curStats.useTwoHands?"2H" :"1H")); b.type="button"; b.dataset.weaponGripToggle="true"; b.onclick=()=>{ const n=!computeFlow().curStats.useTwoHands; flowState.selectedTradeoffKeys.clear(); mEq("Switched " + item.name + " grip",t=>{ t.twoHanded=n; }); renderStep(); }; }
if (curStats.canChooseStrDex||curStats.finesse){const b=mk(qr,"button","swPropChip","Ability: " + curStats.ability); b.type="button"; b.dataset.weaponAbilityToggle="true"; b.onclick=()=>{ const n=computeFlow().curStats.ability==="Strength"?"Dexterity" :"Strength"; mEq("Switched " + item.name + " ability",t=>{ t.useAbility=n; }); renderStep(); }; }
}
const inspBar=mk(pane,"div","weaponQuickToggles row wrap");
inspBar.id="weaponInspirationBar";
inspBar.dataset.weaponInspirationBar="true";
const inspBtn=mk(inspBar,"button","swPropChip","Spend Inspiration (Advantage)");
inspBtn.type="button";
inspBtn.dataset.weaponSpendInspiration="true";
inspBtn.setAttribute("aria-pressed",String(Boolean(flow.canSpendInspiration&&flowState.spendInspiration)));
inspBar.hidden=!flow.canSpendInspiration;
inspBtn.addEventListener("click",()=>{ flowState.spendInspiration=!flowState.spendInspiration; updatePrepareLive(); });
const helpAdvBar=mk(pane,"div","weaponQuickToggles row wrap");
helpAdvBar.id="weaponHelpAdvBar";
helpAdvBar.dataset.weaponHelpAdvBar="true";
const helpAdvBtn=mk(helpAdvBar,"button","swPropChip",flow.helpAdvantage?.targetName?("Use Help Advantage (" + flow.helpAdvantage.targetName + ")"):"Use Help Advantage");
helpAdvBtn.type="button";
helpAdvBtn.dataset.weaponUseHelpAdv="true";
helpAdvBtn.setAttribute("aria-pressed",String(Boolean(flow.canUseHelpAdvantage&&flowState.useHelpAdvantage)));
helpAdvBar.hidden=!flow.canUseHelpAdvantage;
helpAdvBtn.addEventListener("click",()=>{ flowState.useHelpAdvantage=!flowState.useHelpAdvantage; updatePrepareLive(); });
const crbHost=mk(pane,"div","");
crbHost.id="weaponAttackConsumableBonusesHost";
crbHost.hidden=true;

const modeButtons=[];
if (flow.modeChoices.length > 1) {
const modeSection=mk(pane,"div","weaponModeField");
mk(modeSection,"span","weaponModeLabel","Attack mode");
const modeGroup=mk(modeSection,"div","weaponModeGroup");
modeGroup.setAttribute("role","group"); modeGroup.setAttribute("aria-label","Attack mode");
for (const choice of flow.modeChoices) {
const isSelected=choice.key===flow.selectedModeKey,isBlocked=choice.kind==="replaceAttack"&&choice.available===false;
const btn=mk(modeGroup,"button","weaponModeBtn" + (choice.kind==="replaceAttack"?" is-replace-rider" :"") + (isBlocked?" is-unavailable" :""));
btn.type="button"; btn.dataset.mode=choice.key; btn.dataset.modeKind=choice.kind;
if (choice.kind==="replaceAttack"&&choice.rider?.canonicalKey) btn.dataset.riderKey=choice.rider.canonicalKey;
if (choice.kind==="specialMelee"&&choice.id) btn.dataset.specialMeleeMode=choice.id;
btn.setAttribute("aria-pressed",String(isSelected)); btn.disabled=isBlocked;
const head=mk(btn,"span","weaponModeHead");
mk(head,"span","weaponModeTitle",choice.label);
const pillsWrap=mk(head,"span","weaponModePills");
if (choice.kind==="specialMelee") {
mk(pillsWrap,"span","weaponModeCost",choice.costLabel||"1 attack");
} else if (choice.kind==="replaceAttack") {
if (choice.costLabel&&choice.costLabel!=="Free") mk(pillsWrap,"span","weaponModeCost" + (isBlocked?" is-short" :""),choice.costLabel);
if (flow.resourcePlan.reloadCap > 0) {
const isShort=Boolean(choice.consumesWeaponAmmo&&flow.resourcePlan.loadedShots!=null&&flow.resourcePlan.loadedShots < 1);
mk(pillsWrap,"span","weaponModeCost" + (isShort?" is-short" :""),choice.consumesWeaponAmmo?"1 ammo" :"0 ammo");
}
} else {
const costText=choice.ammoCost==null?"Manual ammo" :(choice.ammoCost > 0?choice.ammoCost + " ammo" :"");
if (costText) {
const isShort=Boolean(flow.resourcePlan.loadedShots!=null&&choice.ammoCost > flow.resourcePlan.loadedShots);
mk(pillsWrap,"span","weaponModeCost" + (isShort?" is-short" :""),costText);
}
}
const descText=choice.kind==="specialMelee"
? (choice.desc||choice.specialMelee?.desc||"Replaces one attack of the Attack action.")
:(choice.kind==="option"
? weaponAttackModeBrief(choice.option,curStats,rollMode,flow.extraPenalty,flow.damageChange)
:(isBlocked&&choice.disabledReason?choice.disabledReason :(choice.rider?.summary||"Replaces one attack of the Attack action.")));
const desc=mk(btn,"span","weaponModeDesc",descText);
btn.addEventListener("click",()=>{
const wasSpecial=String(flowState.selectedModeKey||"").startsWith("special:");
const nowSpecial=choice.kind==="specialMelee";
flowState.selectedModeKey=choice.key; flowState.outcome=""; flowState.onHitSaveOutcome=""; flowState.activeDamageGrantKeys.clear();
if (wasSpecial!==nowSpecial) { flowState.useHelpAdvantage=false; renderStep(); }
else updatePrepareLive();
});
modeButtons.push({ btn,desc,choice });
}
}

const tradeoffInputs=[];
if (flow.hasTradeoffs) {
const trGrid=mk(pane,"div","weaponTradeoffGrid");
const addTr=(key,label,max)=>{
if (!(max > 0)) return;
const wrap=appendText(trGrid,"label",label),inp=appendText(wrap,"input","");
inp.type="number"; inp.min="0"; inp.max=String(max); inp.step="1"; inp.value=String(flow.tradeoffs[key]||0); inp.required=true;
inp.addEventListener("input",()=>{ flowState.tradeoffs[key]=Math.max(0,Math.min(max,Math.floor(Number(inp.value)||0))); updatePrepareLive(); });
tradeoffInputs.push(inp);
};
addTr("defensive","Defensive penalty (0–" + flow.tradeoffLimits.defensive + ")",flow.tradeoffLimits.defensive);
addTr("reckless","Reckless AC penalty (0–" + flow.tradeoffLimits.reckless + ")",flow.tradeoffLimits.reckless);
addTr("dire","Dire penalty (0–" + flow.tradeoffLimits.dire + ")",flow.tradeoffLimits.dire);
addTr("piercing","Piercing attack bonus (0–" + flow.tradeoffLimits.piercing + ")",flow.tradeoffLimits.piercing);
}

const modalAttackOpts=Array.isArray(flow.modalAttackOptions)?flow.modalAttackOptions :[];
if (!flow.isSpecialMeleeMode&&(flow.riderBuckets.preAttack.length > 0||modalAttackOpts.length > 0)) {
const{listEl }=mkRiderSection(pane,"weaponAttackPreRiders","weaponRiderSection","Pre-attack options","preAttack","Pre-Attack Options");
for (const rider of flow.riderBuckets.preAttack) {
const rKey=riderKeyOf(rider);
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Pre-Attack Options",isIncluded:flowState.stagedPreAttackKeys.has(rKey),
contestOutcome:flowState.contestOutcomes[rKey]||"",
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r,v)=>{flowState.selectedActionUpgradeDamageType=v||"";renderStep();},
onToggleInclude:()=>{
if (flowState.stagedPreAttackKeys.has(rKey)) {
flowState.stagedPreAttackKeys.delete(rKey);
delete flowState.contestOutcomes[rKey];
if(_extractRiderDamageTypeOptions(rider).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))flowState.selectedActionUpgradeDamageType="";
} else {
flowState.stagedPreAttackKeys.add(rKey);
}
renderStep();
},
onSelectContestOutcome:(_r, val)=>{
if (val) flowState.contestOutcomes[rKey] = val;
else delete flowState.contestOutcomes[rKey];
renderStep();
},
onExecuted:()=>renderStep()
});
}
for (const opt of modalAttackOpts) {
const oKey=String(opt.key||opt.canonicalKey||opt.id||"").trim();
if (!oKey) continue;
const tradeoffBaRiders=_matchingTradeoffBaRiders(flow.riderBuckets,opt);
const optForRow=tradeoffBaRiders.length?{ ...opt,consumesBonusAction:true }:opt;
const optRow=_renderWeaponRiderRow(listEl,optForRow,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Pre-Attack Options",isIncluded:flowState.selectedTradeoffKeys.has(oKey),
onToggleInclude:()=>{ if (flowState.selectedTradeoffKeys.has(oKey)) flowState.selectedTradeoffKeys.delete(oKey); else flowState.selectedTradeoffKeys.add(oKey); renderStep(); }
});
if (optRow) {
optRow.dataset.modalAttackOption=oKey;
optRow.dataset.optionKind=opt.kind||"tradeoff";
if (tradeoffBaRiders.length) {
const mainEl=optRow.querySelector(".weaponRiderMain");
if (mainEl) {
const baCue=mk(mainEl,"div","weaponRiderSummary","Unlocks Bonus Action follow-up (requires Bonus Action)");
baCue.dataset.tradeoffBonusCue="true";
}
}
}
}
}

const plan=flow.resourcePlan;
const addDeductRow=(id,checked,label,onChange)=>{
const row=mk(pane,"label","row"),inp=document.createElement("input");
inp.type="checkbox"; inp.id=id; inp.checked=checked;
inp.addEventListener("change",()=>{ onChange(inp.checked); updatePrepareLive(); });
row.append(inp); appendText(row,"span",label);
};
if (plan.perShotAmmoName&&plan.consumesWeaponAmmo&&plan.perShotCarried > 0) {
addDeductRow("weaponAttackDeductAmmo",flowState.deductPerShotAmmo!=null?Boolean(flowState.deductPerShotAmmo) :plan.inventoryAmmoSpend > 0,"Deduct " + plan.perShotAmmoName + " from inventory (" + plan.perShotCarried + " carried)",v=>{ flowState.deductPerShotAmmo=v; });
}
if (!flow.isSpecialMeleeMode&&!flow.selectedReplaceRider&&plan.isConsumableThrow&&plan.thrownEquippedQty > 0) {
addDeductRow("weaponAttackDeductThrown",flowState.deductThrownWeapon!=null?Boolean(flowState.deductThrownWeapon) :plan.thrownWeaponSpend > 0,"Deduct 1 thrown " + weaponName + " (" + plan.thrownEquippedQty + " equipped · " + Math.max(1,Number(item?.quantity)||1) + " carried)",v=>{ flowState.deductThrownWeapon=v; });
}

const previewEl=mk(pane,"p","muted weaponAttackPreview"); previewEl.setAttribute("aria-live","polite");
const ammoEl=mk(pane,"p","weaponAttackAmmo muted"); ammoEl.id="weaponAttackAmmo";
const breakdownWrap=mk(pane,"section","weaponAttackBreakdown");
breakdownWrap.id="weaponAttackBreakdown"; breakdownWrap.setAttribute("aria-label","Weapon modifiers and breakdown");
const breakdownFactsHost=mk(breakdownWrap,"div","weaponAttackBreakdownFacts");
const breakdownNotesHost=mk(breakdownWrap,"div","weaponAttackBreakdownNotes");
const breakdownDoubleRollHost=mk(breakdownWrap,"div","weaponAttackBreakdownDoubleRoll");
const breakdownPropsHost=mk(breakdownWrap,"div","weaponAttackBreakdownProps");

const cancelBtn=appendText(actions,"button","Cancel"); cancelBtn.type="button"; cancelBtn.addEventListener("click",()=>dialog.close());
const primaryBtn=mk(actions,"button","restPrimary",flow.verbs?.commitVerb||(curStats.ranged?"Fire" :"Attack")); primaryBtn.type="submit"; primaryBtn.id="weaponAttackCommitBtn";

prepareLiveRefs={ formulaHost,profCueEl,enhCueEl,specialMeleeHost,inspBar,inspBtn,helpAdvBar,helpAdvBtn,crbHost,modeButtons,tradeoffInputs,previewEl,ammoEl,breakdownWrap,breakdownFactsHost,breakdownNotesHost,breakdownDoubleRollHost,breakdownPropsHost,primaryBtn };
updatePrepareLive();
return;
}

if (flow.activeStep==="outcome") {
const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="outcome";
if (extraOpts?.readiedRelease) {
const rrBanner=mk(pane,"div","auditCard is-missing","Readied Attack release: Reaction spent — single weapon attack only (no Extra Attack or Multiattack; no additional action slot deducted)." + (extraOpts.readiedTrigger?(" Trigger: " + extraOpts.readiedTrigger):""));
rrBanner.setAttribute("role","status");
rrBanner.dataset.weaponReadiedRelease="true";
}
if (flowState.committed) {
const commitBanner=mk(pane,"div","weaponCommitBanner");
commitBanner.setAttribute("role","status");
mk(commitBanner,"span","weaponCommitText",flowState.commitSummary.length?("Committed · " + flowState.commitSummary.join(" · ")) :"Attack committed");
}
if (flowState.isFollowUpAttack&&flowState.followUpContext) _renderFollowUpContextBanner(pane,flowState.followUpContext);

const refStrip=mk(pane,"div","weaponResultSummary");
refStrip.id="weaponResultSummary"; refStrip.setAttribute("aria-live","polite");
const addOutcomeCell=(key,label,value,valCls="weaponResultValue",tag="strong")=>{
const c=mk(refStrip,"div","weaponResultCell"); c.dataset.resultCell=key;
mk(c,"span","weaponResultLabel",label);
mk(c,tag,valCls,value);
};
addOutcomeCell("attack",flow.isSpecialMeleeMode?"Contested Check":(flow.isSaveMode?"Save DC" :"Attack"),flow.preparePreview.attackLabel||"—");
if ((flow.rollsAttack||flow.isSpecialMeleeMode)&&flow.preparePreview.rollMode&&(!flow.isSpecialMeleeMode||flow.preparePreview.rollMode.mode!=="normal")) {
addOutcomeCell("rollMode","Roll",flow.preparePreview.rollMode.summary,"weaponRollModeTag" + (flow.preparePreview.rollMode.tone?(" is-" + flow.preparePreview.rollMode.tone) :""),"span");
}
if (flow.isSpecialMeleeMode) {
addOutcomeCell("contestedBy","Contested By","Target’s Strength (Athletics) or Dexterity (Acrobatics)");
}
if (flow.preparePreview.ignoresShieldAC||flow.preparePreview.coverReduction > 0) {
addOutcomeCell("targetModifiers","Target Modifiers",[flow.preparePreview.ignoresShieldAC?"Ignores shield AC" :"",flow.preparePreview.coverReduction > 0?("−" + flow.preparePreview.coverReduction + " cover") :""].filter(Boolean).join(" · "));
}

const postRollAdjustRiders=flow.rollsAttack?(flow.riderBuckets.preAttack||[]).filter(r=>r?.allowPostRollBeforeOutcome&&!flowState.committedPreAttackKeys.has(riderKeyOf(r))) :[];
if (postRollAdjustRiders.length > 0) {
const{listEl }=mkRiderSection(pane,"weaponAttackPostRollAdjust","weaponRiderSection weaponPostRollAdjust","Adjust roll before outcome","postRollAdjust","Adjust roll before outcome");
for (const rider of postRollAdjustRiders) {
const rKey=riderKeyOf(rider),alreadyApplied=flowState.postRollAdjustKeys.has(rKey);
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"execute",phaseLabel:"Adjust roll before outcome",isIncluded:alreadyApplied,disableAfterApplied:alreadyApplied,
beforeExecute:()=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(getLiveActor().session,txState,"outcome",{ mutateInPlace:true });
},
onExecuted:(_r,didMutate)=>{
flowState.postRollAdjustKeys.add(rKey);
if (didMutate!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"outcome",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRollAdjust",key:rKey,step:"outcome" });
}
renderStep();
}
});
}
}

const smC=!flowState.committed&&flow.skipPrepareStep&&!flow.isSpecialMeleeMode?(flow.modeChoices||[]).filter(m=>m?.kind==="specialMelee"):[];
if (smC.length) { const b=mk(pane,"div","weaponQuickToggles row wrap"); b.dataset.specialMeleeShortcuts="true"; for (const c of smC) { const x=mk(b,"button","swPropChip",c.label); x.type="button"; x.dataset.specialMeleeShortcut=c.id; x.onclick=()=>{ flowState.selectedModeKey=c.key; flowState.step="prepare"; flowState.outcome=""; flowState.activeDamageGrantKeys.clear(); flowState.useHelpAdvantage=false; renderStep(); }; } }

if (flow.resultStep.outcomeChoices.length > 0) {
const outSection=mk(pane,"div","weaponOutcomeSection");
const outLabel=flow.isSpecialMeleeMode?"Contested check result":(flow.isSaveMode?"Target save result" :"Attack roll result");
mk(outSection,"span","weaponModeLabel",outLabel);
const outGroup=mk(outSection,"div","weaponOutcomeGroup");
outGroup.setAttribute("role","group"); outGroup.setAttribute("aria-label",outLabel);
for (const c of flow.resultStep.outcomeChoices) {
const btn=mk(outGroup,"button","weaponOutcomeBtn" + (c.id==="crit"?" is-crit" :(c.id==="miss"||c.id==="saved"||c.id==="failed"?" is-miss" :"")),c.label);
btn.type="button"; btn.dataset.outcome=c.id; btn.setAttribute("aria-pressed",String(flowState.outcome===c.id));
btn.addEventListener("click",()=>{
const hasTurnOrStateWork=Boolean(flow.resourcePlan.hasStateMutation||typeof extraOpts?.onCommit==="function"||(!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&sNow?.playerCombat?.active));
const outEvents=_collectWeaponOutcomeTurnEvents(c.id,flow,curStats,item,flowState);
let outEventsCoalesced=false;
if (!flowState.committed&&hasTurnOrStateWork&&flow.resourcePlan.canCommit) {
commitAttack(flow,pNow,sNow,curStats,rollMode,outEvents);
outEventsCoalesced=true;
}
if (c.id==="miss"||(c.id==="saved"&&!flow.resultStep.saveHalfOnSuccess)) { flowState.activeDamageGrantKeys.clear(); flowState.includeKill=false; flowState.selectedDamageRiders.clear(); }
flowState.onHitSaveOutcome="";
const liveAfterCommit=getLiveActor().session;
if (!outEventsCoalesced&&outEvents.length&&!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&liveAfterCommit?.playerCombat?.active) {
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(liveAfterCommit,txState,"result",{ mutateInPlace:true });
mutateSurface(weaponName + " · " + c.label,next=>{
if (!next.playerCombat?.active) return;
if (!next.playerCombat.turnEconomy) next.playerCombat.turnEconomy=createDefaultTurnEconomy(Boolean(next.reactionUsed));
recordTurnEventPure(next.playerCombat.turnEconomy,outEvents,{ mutateInPlace:true });
});
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRoll",step:"result" });
}
if (flow.skipResultStep) {
flowState.outcome=c.id;
} else {
transitionWeaponAttackStepPure(flowState,"result",{ mutateInPlace:true,outcome:c.id,skipOutcomeStep:flow.skipOutcomeStep });
}
renderStep();
});
}
}

if (flowState.undoCount > 0) {
const undoBtn=appendText(actions,"button","Undo"); undoBtn.type="button"; undoBtn.id="weaponAttackUndoBtn";
undoBtn.addEventListener("click",()=>{
popOneUndo();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
const popped=flowState.undoStack.pop();
if (popped?.kind==="followUp") {
const refRes=refundWeaponAttackFollowUpPure(flowState);
if (refRes.ok&&refRes.flowState) _copyFollowUpFlowState(flowState,refRes.flowState);
flowState.onHitSaveOutcome="";
renderStep();
return;
}
if (popped?.kind==="postRollAdjust"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRollAdjust"&&u.key===popped.key)) {
flowState.postRollAdjustKeys.delete(popped.key);
}
if (popped?.kind==="commit"||(!popped&&flowState.undoCount===0)) {
if (typeof rollbackWeaponAttackToStepPure==="function") rollbackWeaponAttackToStepPure(getLiveActor().session,txState,"prepare",{ mutateInPlace:true });
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
flowState.undoCount=0; flowState.undoStack=[];
}
renderStep();
});
}
const needsExplicitOutcome=Boolean((flow.resultStep?.requiresExplicitOutcome||(flow.resultStep?.outcomeChoices?.length||0) > 0)&&!flowState.outcome);
if (needsExplicitOutcome) {
const reqCue=mk(pane,"p","muted weaponResultHint","Choose an outcome to record");
reqCue.dataset.outcomeRequiredCue="true";
}
const cancelOrDoneBtn=mk(actions,"button",flowState.committed?"restPrimary":"",(flowState.committed?"Done":"Cancel"));
cancelOrDoneBtn.type="button";
cancelOrDoneBtn.id=flowState.committed?"weaponAttackDoneBtn":"weaponAttackCancelBtn";
if (flowState.committed&&needsExplicitOutcome) {
cancelOrDoneBtn.disabled=true;
cancelOrDoneBtn.setAttribute("aria-label","Done (choose an outcome to record)");
}
cancelOrDoneBtn.addEventListener("click",()=>dialog.close());
return;
}

const pane=mk(body,"div","weaponStepPane");
pane.dataset.weaponStepPane="result";
if (flowState.committed) {
const commitBanner=mk(pane,"div","weaponCommitBanner");
commitBanner.setAttribute("role","status");
mk(commitBanner,"span","weaponCommitText",flowState.commitSummary.length?("Committed · " + flowState.commitSummary.join(" · ")) :"Attack committed");
}
if (flowState.isFollowUpAttack&&flowState.followUpContext) _renderFollowUpContextBanner(pane,flowState.followUpContext);

const refStrip=mk(pane,"div","weaponResultSummary");
refStrip.id="weaponResultSummary"; refStrip.setAttribute("aria-live","polite");
const addCell=(key,label,value,valCls="weaponResultValue",tag="strong")=>{
const c=mk(refStrip,"div","weaponResultCell"); c.dataset.resultCell=key;
mk(c,"span","weaponResultLabel",label);
mk(c,tag,valCls,value);
};
const _buildWeaponSaveStateChanges=()=>{
 const changes=[];
 const plan=flow.resourcePlan||{};
 changes.push({ kind:"weapon", label:"Weapon", detail:weaponName });
 if (flowState.commitSummary.length) {
  for (const sItem of flowState.commitSummary) {
   if (sItem) changes.push({ kind:"commit", label:"Committed", detail:String(sItem) });
  }
 } else {
  if (flowState.phase) {
   const phaseLabel=flowState.phase==="bonus"?"Bonus Action":(flowState.phase==="reaction"?"Reaction":(flowState.phase==="offhand"?"Bonus Action (Off-Hand)":"Action"));
   changes.push({ kind:"action", label:"Action", detail:phaseLabel });
  }
  if (plan.loadedAmmoSpend > 0 && plan.loadedShots != null) {
   changes.push({ kind:"ammo", label:"Ammunition", detail:"−" + plan.loadedAmmoSpend + " loaded shot" + (plan.loadedAmmoSpend===1?"":"s") });
  }
  if (plan.inventoryAmmoSpend > 0 && plan.perShotAmmoName) {
   changes.push({ kind:"ammo", label:"Inventory Ammo", detail:"−" + plan.inventoryAmmoSpend + " " + plan.perShotAmmoName });
  }
  if (plan.poisonShotSpend > 0) {
   changes.push({ kind:"poison", label:"Poison", detail:"−" + plan.poisonShotSpend + " poison shot" + (plan.poisonShotSpend===1?"":"s") });
  }
  if (plan.thrownWeaponSpend > 0) {
   changes.push({ kind:"weapon", label:"Thrown", detail:"−" + plan.thrownWeaponSpend + " " + weaponName });
  }
 }
 return changes;
};
const _renderWeaponSaveResSections=(effId,effAria,chId,chLabel,resModel,emptyHint)=>{
 const sEffSec=mk(pane,"section","weaponRiderSection");
 sEffSec.id=effId;
 sEffSec.setAttribute("aria-label",effAria);
 let sRendered=false;
 const sRiderLines=[
  ...resModel.riders.conditions.map(c=>"Condition: "+c),
  ...resModel.riders.speedPenalties.map(sp=>"Speed penalty: "+(typeof sp==="string"?sp:(sp.label||sp.summary||String(sp)))),
  ...resModel.riders.secondaryTargets.map(stItem=>"Secondary target: "+(typeof stItem==="string"?stItem:(stItem.label||stItem.summary||String(stItem)))),
  ...resModel.riders.notes
 ];
 if (sRiderLines.length) {
  sRendered=true;
  const remWrap=mk(sEffSec,"div","weaponRiderGroup");
  mk(remWrap,"div","weaponRiderSubhead",chLabel);
  for (const line of sRiderLines) mk(remWrap,"p","weaponRiderSummary",line);
 }
 const sGrants=(resModel.grants?.all||[]).filter(g=>g&&(g.name||g.featureName||g.title));
 if (sGrants.length) {
  sRendered=true;
  const grp=mk(sEffSec,"div","weaponRiderGroup");
  grp.dataset.riderGroup="applicableGrants";
  mk(grp,"div","weaponRiderSubhead","Applicable Grants");
  const listEl=mk(grp,"div","weaponRiderList");
  for (const g of sGrants) {
   const rowEl=mk(listEl,"div","weaponRiderRow");
   const main=mk(rowEl,"div","weaponRiderMain");
   const gHead=mk(main,"div","weaponRiderHead");
   const gTitle=g.name||g.featureName||g.title||"Grant";
   const tBtn=mk(gHead,"button","ruleLink weaponRiderTitle",gTitle);
   tBtn.type="button";
   tBtn.addEventListener("click",ev=>{
    const curActor=getLiveActor();
    const src=g.source||{ kind:"feature", name:gTitle };
    if (openRuleElement(src,ev.currentTarget,{ profile:curActor.profile, session:curActor.session })) return;
    showInfo(gTitle,[["Context","Save outcome grant"]],g.note||g.summary||"");
   });
   const gSummary=g.summary||g.note||"";
   if (gSummary) mk(main,"div","weaponRiderSummary",gSummary);
  }
 }
 if (!sRendered) mk(sEffSec,"p","muted weaponResultHint",emptyHint);
 if (resModel.stateChanges.length) {
  const chSec=mk(pane,"section","weaponRiderSection");
  chSec.id=chId;
  chSec.dataset.saveStateChanges="true";
  chSec.setAttribute("aria-label","Itemized state changes");
  const chWrap=mk(chSec,"div","weaponRiderGroup");
  mk(chWrap,"div","weaponRiderSubhead","State Changes");
  for (const sc of resModel.stateChanges) {
   mk(chWrap,"p","weaponRiderSummary",sc.detail?(sc.label+": "+sc.detail):sc.label);
  }
 }
};
const _collectWeaponSaveModeRiders=()=>{
 const out=[];
 const opt=flow.selectedOption||null;
 if (opt?.onFailure) {
  const of=opt.onFailure;
  if (of.effect==="firstAttackDisadvantage") out.push({ timing:"onFailedSave", note:"Target's first attack before the end of its next turn has disadvantage." });
  else if (of.effect==="governingAbilityDamage") out.push({ timing:"onFailedSave", note:"Target takes "+(opt.damageType||curStats.type||"same-type")+" damage equal to your governing ability modifier at the start of its next turn." });
  else if (of.effect==="preventHealing") out.push({ timing:"onFailedSave", note:"Target cannot regain hit points until the start of your next turn." });
  if (of.condition) out.push({ timing:"onFailedSave", condition:String(of.condition) });
  if (of.speedPenalty) out.push({ timing:"onFailedSave", speedPenalty:of.speedPenalty });
  if (of.secondaryTarget) out.push({ timing:"onFailedSave", secondaryTarget:of.secondaryTarget });
  if (of.note||of.summary) out.push({ timing:"onFailedSave", note:String(of.note||of.summary) });
 }
 if (opt?.onSave) {
  const os=opt.onSave;
  if (os.condition) out.push({ timing:"onSave", condition:String(os.condition) });
  if (os.speedPenalty) out.push({ timing:"onSave", speedPenalty:os.speedPenalty });
  if (os.secondaryTarget) out.push({ timing:"onSave", secondaryTarget:os.secondaryTarget });
  if (os.note||os.summary) out.push({ timing:"onSave", note:String(os.note||os.summary) });
 }
 if (opt?.declaredTarget?.onHitEffects) {
  out.push({ timing:"onFailedSave", note:"Declared target is also subjected to any additional on-hit effects on a failed save." });
 }
 const sr=flow.selectedReplaceRider||null;
 if (sr) {
  if (Array.isArray(sr.riders)) {
   for (const r of sr.riders) {
    if (!r) continue;
    const timing=r.timing==="onSave"?"onSave":"onFailedSave";
    const entry={ timing };
    if (r.condition) entry.condition=String(r.condition);
    if (r.speedPenalty) entry.speedPenalty=r.speedPenalty;
    if (r.secondaryTarget) entry.secondaryTarget=r.secondaryTarget;
    if (r.note||r.summary) entry.note=String(r.note||r.summary);
    if (entry.condition||entry.speedPenalty||entry.secondaryTarget||entry.note) out.push(entry);
   }
  }
  if (sr.onFailure?.condition) out.push({ timing:"onFailedSave", condition:String(sr.onFailure.condition) });
  if (sr.onFailure?.note) out.push({ timing:"onFailedSave", note:String(sr.onFailure.note) });
  if (sr.onSave?.condition) out.push({ timing:"onSave", condition:String(sr.onSave.condition) });
  if (sr.onSave?.note) out.push({ timing:"onSave", note:String(sr.onSave.note) });
 }
 const loadedAmmo=liveItem&&!liveItem.unarmed?weaponLoadedAmmoSpec(liveItem):null;
 const ap=loadedAmmo?.params||null;
 if (ap?.onFailCondition) out.push({ timing:"onFailedSave", condition:String(ap.onFailCondition) });
 if (ap?.onFailNote) out.push({ timing:"onFailedSave", note:String(ap.onFailNote) });
 return out;
};
const _collectWeaponOnHitSaveSpec=(outcome)=>{
 if (flow.isSaveMode||flow.isSpecialMeleeMode||(outcome!=="hit"&&outcome!=="crit")) return null;
 const items=[];
 const riders=[];
 const suppressOutcomeProps=new Set();
 let suppressPoisonReminders=false;
 const outcomes=Array.isArray(curStats.weaponProperties?.outcomes)?curStats.weaponProperties.outcomes:[];
 for (const o of outcomes) {
  const op=o?.params||o||{};
  const abil=op.saveAbility||op.save?.ability||o?.saveAbility||o?.save?.ability||"";
  if (!abil) continue;
  const trig=String(op.trigger||o?.trigger||"onHit").trim().toLowerCase();
  if (trig==="criticalhit"&&outcome!=="crit") continue;
  if (trig==="reducestozero"&&!flowState.includeKill) continue;
  if (trig==="concentrationsave") continue;
  let dcVal=null;
  if (op.dc!=null&&Number.isFinite(Number(op.dc))&&Number(op.dc)>0) dcVal=Math.trunc(Number(op.dc));
  else if (o?.dc!=null&&Number.isFinite(Number(o.dc))&&Number(o.dc)>0) dcVal=Math.trunc(Number(o.dc));
  else if (op.dcBonus!=null&&Number.isFinite(Number(op.dcBonus))) dcVal=Math.trunc(Number(op.dcBonus))+(Number(curStats.toHit)||0);
  else if (op.dcFormula==="weaponAttackDC") dcVal=8+(Number(curStats.toHit)||0);
  const propName=String(o?.property||op.property||"Property").trim();
  suppressOutcomeProps.add(normalizeName(propName));
  items.push({ sourceName:propName, ability:_normalizeCastingAbilityName(abil)||String(abil), dc:dcVal, damage:op.extraDamage||"", halfOnSuccess:Boolean(op.halfOnSuccess) });
  if (op.condition) riders.push({ timing:"onFailedSave", condition:String(op.condition) });
  if (op.duration) riders.push({ timing:"onFailedSave", note:propName+": "+op.duration+"." });
  if (op.failure) riders.push({ timing:"onFailedSave", note:propName+": "+op.failure });
  if (Array.isArray(o?.riders)) {
   for (const r of o.riders) {
    if (!r) continue;
    if (r.condition) riders.push({ timing:r.timing==="onSave"?"onSave":"onFailedSave", condition:String(r.condition) });
    if (r.note) riders.push({ timing:r.timing==="onSave"?"onSave":"onFailedSave", note:String(r.note) });
   }
  }
 }
 const poisons=Array.isArray(curStats.activePoisons)?curStats.activePoisons:[];
 for (const p of poisons) {
  if (!p||(!p.saveAbility&&p.saveDC==null)) continue;
  suppressPoisonReminders=true;
  const pAbil=_normalizeCastingAbilityName(p.saveAbility||"Constitution")||(p.saveAbility||"Constitution");
  const pDc=Number.isFinite(Number(p.saveDC))?Math.trunc(Number(p.saveDC)):14;
  items.push({ sourceName:p.name||"Poison", ability:pAbil, dc:pDc, damage:p.damage||"", halfOnSuccess:p.halfOnSuccess!==false });
  if (p.duration) riders.push({ timing:"onFailedSave", note:(p.name||"Poison")+" ("+p.duration+")" });
  if (p.nat1Max) riders.push({ timing:"onFailedSave", note:"1 on the d20 on save deals maximum poison damage." });
 }
 const loadedAmmo=liveItem&&!liveItem.unarmed?weaponLoadedAmmoSpec(liveItem):null;
 const ap=loadedAmmo?.params||null;
 if (ap?.saveAbility&&ap?.saveDC!=null) {
  const aAbil=_normalizeCastingAbilityName(ap.saveAbility)||String(ap.saveAbility);
  items.push({ sourceName:loadedAmmo.rule?.name||"Special Ammo", ability:aAbil, dc:Math.trunc(Number(ap.saveDC)), damage:ap.extraDamage||"", halfOnSuccess:Boolean(ap.halfOnSuccess) });
  if (ap.onFailCondition) riders.push({ timing:"onFailedSave", condition:String(ap.onFailCondition) });
  if (ap.onFailNote) riders.push({ timing:"onFailedSave", note:String(ap.onFailNote) });
 }
 const selRiders=[
  ...(flow.stagedPreAttackRiders||[]).filter(r=>flowState.committedPreAttackKeys.has(riderKeyOf(r))||flowState.stagedPreAttackKeys.has(riderKeyOf(r))),
  ...(flow.resultStep?.legalPostRollRiders||[]).filter(r=>flowState.selectedPostRollKeys.has(riderKeyOf(r))||flowState.appliedPostRollKeys.has(riderKeyOf(r)))
 ];
 for (const r of selRiders) {
  const sv=r?.save||r?.action?.grant?.save||null;
  if (!sv?.ability) continue;
  const rAbil=_normalizeCastingAbilityName(sv.ability)||String(sv.ability);
  const rDc=sv.dc!=null&&Number.isFinite(Number(sv.dc))?Math.trunc(Number(sv.dc)):null;
  items.push({ sourceName:r.name||r.title||"Rider", ability:rAbil, dc:rDc, damage:sv.extraDamage||"", halfOnSuccess:sv.saveEffect==="half"||Boolean(sv.halfOnSuccess) });
  if (sv.condition) riders.push({ timing:"onFailedSave", condition:String(sv.condition) });
  if (sv.note) riders.push({ timing:"onFailedSave", note:String(sv.note) });
 }
 if (!items.length) return null;
 const primary=items[0];
 const additionalSaves=items.slice(1);
 for (const extra of additionalSaves) {
  const parts=[extra.sourceName+": "+extra.ability+" saving throw"+(extra.dc!=null?(" DC "+extra.dc):"")];
  if (extra.damage) parts.push(extra.damage+(extra.halfOnSuccess?" (half on success)":""));
  riders.push({ timing:"onFailedSave", note:"Additional save — "+parts.join(" · ") });
  if (extra.damage&&extra.halfOnSuccess) {
   riders.push({ timing:"onSave", note:extra.sourceName+": half of "+extra.damage+" on success." });
  }
 }
 return {
  ability:primary.ability,
  dc:primary.dc,
  saveEffect:primary.halfOnSuccess?"half":"none",
  halfOnSuccess:primary.halfOnSuccess,
  damage:primary.damage||"",
  additionalSaves,
  riders,
  sources:items.map(i=>i.sourceName),
  suppressPoisonReminders,
  suppressOutcomeProps
 };
};

const isDamagingOutcome=flowState.outcome==="hit"||flowState.outcome==="crit"||flowState.outcome==="failedSave"||(flowState.outcome==="saved"&&Boolean(flow.resultStep.saveHalfOnSuccess));
const _drDamageTypes=(flow.resultStep?.damageTypes||[]).map(t=>String(t||"").trim().toLowerCase()).filter(Boolean);
const _drPrimaryType=_drDamageTypes[0]||String(curStats?.damageType||"").trim().toLowerCase();
const _drIsOwnTurn=sNow?.playerCombat?.active?sNow.playerCombat.phase!=="offTurn":true;
const _drResolved=(isDamagingOutcome&&!flow.isSpecialMeleeMode&&typeof resolveDamageRiders==="function")
 ? resolveDamageRiders(pNow,sNow,{ scope:"weapon",primaryDamageType:_drPrimaryType,damageTypes:_drDamageTypes.length?_drDamageTypes:(_drPrimaryType?[_drPrimaryType]:[]),isOwnTurn:_drIsOwnTurn })
 : { eligible:[],all:[] };
const _rawResultDmgStr=flow.resultStep.resultDamageNotation||flow.preparePreview.damageNotation||"";
let _effectiveResultDmgStr=_rawResultDmgStr;
if (isDamagingOutcome&&flowState.selectedDamageRiders.size>0&&typeof computeSelectedDamageRiderModifiers==="function"&&typeof formatDamageRiderAdjustedDamage==="function") {
 const _selDrItems=Array.from(flowState.selectedDamageRiders.values());
 const _drMods=computeSelectedDamageRiderModifiers(pNow,sNow,_selDrItems,{ isCrit:flowState.outcome==="crit",primaryDamageType:_drPrimaryType });
 if (_drMods&&Array.isArray(_drMods.components)&&_drMods.components.length&&_rawResultDmgStr) {
  _effectiveResultDmgStr=formatDamageRiderAdjustedDamage(_rawResultDmgStr,_drMods);
 }
}

let saveModeResModel=null;
let onHitSaveResModel=null;
const onHitSaveSpec=_collectWeaponOnHitSaveSpec(flowState.outcome);
if (flow.isSpecialMeleeMode&&flow.specialMelee?.selected) {
addCell("attack","Contested Check",flow.preparePreview.attackLabel||"—");
const smOk=flowState.outcome==="succeeded";
addCell("outcome","Outcome",smOk?"Succeeded":"Failed","weaponResultValue" + (smOk?"":" is-miss"));
const smEffect=smOk?(flow.specialMelee.selected.resultNote||"Succeeded"):"Contest failed — no condition or movement applied.";
addCell("effect","Effect",smEffect);
if (flow.preparePreview.rollMode&&flow.preparePreview.rollMode.mode!=="normal") {
addCell("rollMode","Roll",flow.preparePreview.rollMode.summary,"weaponRollModeTag" + (flow.preparePreview.rollMode.tone?(" is-" + flow.preparePreview.rollMode.tone) :""),"span");
}
} else {
addCell("attack",flow.isSaveMode?"Save DC" :"Attack",flow.preparePreview.attackLabel||"—");
if (flow.isSaveMode&&(flowState.outcome==="failedSave"||flowState.outcome==="saved")) {
 const liveActor=getLiveActor();
 const saveAbilFull=_normalizeCastingAbilityName(flow.preparePreview.saveAbility||"")||flow.preparePreview.saveAbility||"";
 const saveDcVal=flow.preparePreview.saveDC!=null?Math.trunc(Number(flow.preparePreview.saveDC)):null;
 const baseDmgStr=_effectiveResultDmgStr;
 saveModeResModel=buildSaveResolutionResultModel(liveActor.profile,liveActor.session,{
  perspective:"source",
  outcome:flowState.outcome==="saved"?"success":"fail",
  ability:saveAbilFull,
  dc:saveDcVal,
  saveEffect:flow.resultStep.saveHalfOnSuccess?"half":"none",
  halfOnSuccess:Boolean(flow.resultStep.saveHalfOnSuccess),
  damage:baseDmgStr?{ notation:baseDmgStr }:undefined,
  riders:_collectWeaponSaveModeRiders(),
  targetName:weaponName,
  featureName:weaponName,
  stateChanges:_buildWeaponSaveStateChanges()
 });
 addCell("saveOutcome","Save Outcome",saveModeResModel.outcomeLabel,"weaponResultValue"+(saveModeResModel.outcome==="success"?" is-miss":""));
}
const isHeal=Boolean(flow.resultStep.riderModifiers?.replaceDamage&&flow.resultStep.riderModifiers?.replaceDamageKind==="healing");
const dmgTitle=flowState.outcome==="crit"?(isHeal?"Critical Healing" :"Critical Damage") :(flowState.outcome==="miss"?"Result" :(flowState.outcome==="saved"?"Save Succeeded" :(isHeal?"Healing" :"Damage")));
const dmgValue=flowState.outcome==="miss"?"Miss — no weapon damage" :(flowState.outcome==="saved"?(flow.resultStep.saveHalfOnSuccess?(_effectiveResultDmgStr?("Half of " + _effectiveResultDmgStr) :"Half damage") :"No damage") :(_effectiveResultDmgStr||"—"));
const dmgIsMiss=flowState.outcome==="miss"||(flowState.outcome==="saved"&&!flow.resultStep.saveHalfOnSuccess);
addCell("damage",dmgTitle,dmgValue,"weaponResultValue" + (flowState.outcome==="crit"?" is-crit" :(dmgIsMiss?" is-miss" :"")));
if (flow.rollsAttack&&flow.preparePreview.rollMode) addCell("rollMode","Roll",flow.preparePreview.rollMode.summary,"weaponRollModeTag" + (flow.preparePreview.rollMode.tone?(" is-" + flow.preparePreview.rollMode.tone) :""),"span");
}
if (isDamagingOutcome&&onHitSaveSpec&&(flowState.onHitSaveOutcome==="fail"||flowState.onHitSaveOutcome==="success")) {
 const liveActor=getLiveActor();
 onHitSaveResModel=buildSaveResolutionResultModel(liveActor.profile,liveActor.session,{
  perspective:"source",
  outcome:flowState.onHitSaveOutcome,
  ability:onHitSaveSpec.ability,
  dc:onHitSaveSpec.dc,
  saveEffect:onHitSaveSpec.saveEffect,
  halfOnSuccess:onHitSaveSpec.halfOnSuccess,
  damage:onHitSaveSpec.damage?{ notation:onHitSaveSpec.damage }:undefined,
  riders:onHitSaveSpec.riders,
  targetName:weaponName,
  featureName:onHitSaveSpec.sources.join(" / ")||weaponName,
  stateChanges:_buildWeaponSaveStateChanges()
 });
 addCell("onHitSaveOutcome","On-Hit Save Outcome",onHitSaveResModel.outcomeLabel,"weaponResultValue"+(onHitSaveResModel.outcome==="success"?" is-miss":""));
 if (onHitSaveResModel.damage.hasDamage) {
  const sDmgTxt=onHitSaveResModel.damage.multiplier===0?"No damage":(onHitSaveResModel.damage.effectiveNotation||onHitSaveSpec.damage);
  addCell("onHitSaveDamage","On-Hit Save Damage",sDmgTxt,"weaponResultValue"+(onHitSaveResModel.damage.multiplier===0?" is-miss":""));
 }
 const sParts=[];
 if (onHitSaveResModel.saveMath.effectiveDc!==null) sParts.push("DC "+onHitSaveResModel.saveMath.effectiveDc);
 if (onHitSaveResModel.ability) sParts.push(onHitSaveResModel.ability);
 addCell("onHitSave","On-Hit Save",sParts.join(" · ")||(onHitSaveSpec.ability+" save"));
} else if (isDamagingOutcome&&onHitSaveSpec) {
 addCell("onHitSave","On-Hit Save",onHitSaveSpec.ability+" save"+(onHitSaveSpec.dc!=null?(" DC "+onHitSaveSpec.dc):""));
}
const dpg=flow.resultStep.damagePhaseGrants||flow.damagePhaseGrants||null;
const secTargetTxt=isDamagingOutcome?formatWeaponSecondaryTargetCue(flow.resultStep.secondaryTargetTerms) :"";
if (secTargetTxt) addCell("secondaryTarget","Secondary Target",secTargetTxt);
const maxCueTxt=isDamagingOutcome?formatWeaponMaximizeCue(flow.resultStep.maximizeDamage) :"";
if (maxCueTxt) addCell("damageRule","Damage Rule",maxCueTxt);
if (isDamagingOutcome&&flow.resultStep.damageRollMode==="pmax") {
const pmaxSrc=(flow.resultStep.damageRollModeSources||[]).filter(Boolean).join(", ");
addCell("damageRollMode","Damage Roll","Advantage — roll twice, take higher" + (pmaxSrc?(" (" + pmaxSrc + ")") :""));
}
if (isDamagingOutcome&&dpg?.minRoll&&dpg.minRoll.active) {
addCell("minRoll","Minimum Roll",dpg.minRoll.summary);
}
if (isDamagingOutcome&&Array.isArray(dpg?.rerollRules)&&dpg.rerollRules.length) {
const activeRerolls=dpg.rerollRules.filter(r=>r.active);
if (activeRerolls.length) addCell("damageRerolls","Damage Rerolls",activeRerolls.map(r=>r.summary).join(" · "));
}
if (isDamagingOutcome&&flowState.outcome==="crit"&&dpg?.critBonus?.summary) {
addCell("critBonus","Crit Bonus",dpg.critBonus.summary);
}
const drEffectCue=isDamagingOutcome?formatWeaponDoubleRollEffectCue(flow.resultStep.activeDoubleRollEffects) :"";
if (drEffectCue) addCell("doubleRollEffect","Double-Roll Effect",drEffectCue);
if (flow.preparePreview.ignoresShieldAC||flow.preparePreview.coverReduction > 0) {
addCell("targetModifiers","Target Modifiers",[flow.preparePreview.ignoresShieldAC?"Ignores shield AC" :"",flow.preparePreview.coverReduction > 0?("−" + flow.preparePreview.coverReduction + " cover") :""].filter(Boolean).join(" · "));
}

if (saveModeResModel) {
 _renderWeaponSaveResSections(
  "weaponSaveEffects",
  "Save resolution effects and grants",
  "weaponSaveStateChanges",
  "Save Effects",
  saveModeResModel,
  flowState.outcome==="saved"?"No additional effects or grants apply when the target succeeds.":"No additional save effects or downstream grants apply for this outcome."
 );
} else if (isDamagingOutcome&&onHitSaveSpec&&!onHitSaveResModel) {
 const outSec=mk(pane,"section","weaponOutcomeSection");
 outSec.id="weaponOnHitSavePicker";
 outSec.dataset.onHitSavePicker="true";
 outSec.setAttribute("aria-label","On-hit saving throw outcome");
 mk(outSec,"div","weaponRiderSubhead","On-Hit Save · "+onHitSaveSpec.ability+" saving throw"+(onHitSaveSpec.dc!=null?(" · DC "+onHitSaveSpec.dc):""));
 const grp=mk(outSec,"div","weaponOutcomeGroup");
 grp.setAttribute("role","group");
 grp.setAttribute("aria-label","Choose on-hit save outcome");
 const failBtn=mk(grp,"button","weaponOutcomeBtn","Failed Save");
 failBtn.type="button";
 failBtn.dataset.onHitSaveOutcome="fail";
 failBtn.addEventListener("click",()=>{ flowState.onHitSaveOutcome="fail"; renderStep(); });
 const saveBtn=mk(grp,"button","weaponOutcomeBtn","Saved");
 saveBtn.type="button";
 saveBtn.dataset.onHitSaveOutcome="success";
 saveBtn.addEventListener("click",()=>{ flowState.onHitSaveOutcome="success"; renderStep(); });
} else if (onHitSaveResModel) {
 _renderWeaponSaveResSections(
  "weaponOnHitSaveEffects",
  "On-hit save resolution effects",
  "weaponOnHitSaveStateChanges",
  "On-Hit Save Effects",
  onHitSaveResModel,
  "No additional on-hit save effects or downstream grants apply for this outcome."
 );
}

if (isDamagingOutcome&&Array.isArray(dpg?.conditionalGrants)&&dpg.conditionalGrants.length > 0) {
const cgWrap=mk(pane,"div","weaponQuickToggles row wrap");
cgWrap.dataset.damageGrantToggles="true";
for (const grant of dpg.conditionalGrants) {
const active=flowState.activeDamageGrantKeys.has(grant.key);
const btnLabel=(active?"Included · " :"Include · ") + grant.sourceName + (grant.condition?(" (" + grant.condition + ")") :"") + (grant.shortLabel?(" — " + grant.shortLabel) :"");
const gBtn=mk(cgWrap,"button","swPropChip",btnLabel);
gBtn.type="button";
gBtn.dataset.damageGrantKey=grant.key;
gBtn.setAttribute("aria-pressed",String(active));
gBtn.addEventListener("click",()=>{
if (flowState.activeDamageGrantKeys.has(grant.key)) flowState.activeDamageGrantKeys.delete(grant.key);
else flowState.activeDamageGrantKeys.add(grant.key);
renderStep();
});
}
}

if (isDamagingOutcome&&(flow.riderBuckets?.onKill||[]).length > 0) {
const killWrap=mk(pane,"div","weaponQuickToggles row wrap");
killWrap.dataset.weaponKillToggleWrap="true";
const killBtn=mk(killWrap,"button","swPropChip",flowState.includeKill?"Target reduced to 0 HP · Included" :"Target reduced to 0 HP");
killBtn.type="button";
killBtn.dataset.weaponIncludeKill="true";
killBtn.setAttribute("aria-pressed",String(Boolean(flowState.includeKill)));
killBtn.addEventListener("click",()=>{
flowState.includeKill=!flowState.includeKill;
const liveKillSess=getLiveActor().session;
if (!extraOpts?.skipTurnSlotSpend&&!resolveGmExecuteContext(activeSurf?.hostAdapter?.gmExecuteContext)&&liveKillSess?.playerCombat?.active) {
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(liveKillSess,txState,"result",{ mutateInPlace:true });
const killVal=Boolean(flowState.includeKill);
mutateSurface(weaponName + (killVal?" · Target reduced to 0 HP":" · Cleared target reduced to 0 HP"),next=>{
if (!next.playerCombat?.active) return;
if (!next.playerCombat.turnEconomy) next.playerCombat.turnEconomy=createDefaultTurnEconomy(Boolean(next.reactionUsed));
recordTurnEventPure(next.playerCombat.turnEconomy,"killScored",{ mutateInPlace:true,value:killVal });
});
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRoll",step:"result" });
}
renderStep();
});
}

if (!flow.isSpecialMeleeMode) {
const postWrap=mk(pane,"section","weaponRiderSection");
postWrap.id="weaponAttackPostRiders"; postWrap.setAttribute("aria-label","Post-roll riders");
if (!flowState.outcome) {
mk(postWrap,"p","muted weaponResultHint","Select the roll result above to surface applicable riders and damage.");
} else {
const _drAllKeySet=new Set((_drResolved?.eligible||[]).flatMap(r=>[normalizeName(r?.canonicalKey||""),normalizeName(r?.id||""),normalizeName(r?.name||"")]).filter(Boolean));
const legal=(flow.resultStep.legalPostRollRiders||[]).filter(r=>{if(!r)return false;if(r.action?.routedDamageRider||r.routedDamageRider)return false;const rk=normalizeName(r.canonicalKey||r.id||r.name||""),rn=normalizeName(r.name||"");return !_drAllKeySet.has(rk)&&!_drAllKeySet.has(rn);});
const step2DoubleRollTriggers=isDamagingOutcome&&Array.isArray(flow.resultStep.doubleRollTriggers)?flow.resultStep.doubleRollTriggers :[];
const eligibleDrKeys=new Set(step2DoubleRollTriggers.map(d=>String(d.key||d.canonicalKey||d.id||"").trim()).filter(Boolean));
for (const k of Array.from(flowState.selectedDoubleRollKeys)) { if (!eligibleDrKeys.has(String(k||"").trim())) flowState.selectedDoubleRollKeys.delete(k); }
if (legal.length > 0) {
const subLabel=flowState.outcome==="crit"?"Critical Hit Riders" :(flowState.outcome==="miss"?"On-Miss Riders" :(flowState.outcome==="failedSave"?"Failed-Save Riders" :"On-Hit Riders"));
const grp=mk(postWrap,"div","weaponRiderGroup"); grp.dataset.riderGroup="postRoll";
mk(grp,"div","weaponRiderSubhead",subLabel);
const listEl=mk(grp,"div","weaponRiderList");
for (const rider of legal) {
const rKey=riderKeyOf(rider);
if (_isZeroCostToggleablePostRider(rider)) {
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:subLabel,isIncluded:flowState.selectedPostRollKeys.has(rKey),
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r, val)=>{ flowState.selectedActionUpgradeDamageType = val || ""; renderStep(); },
onToggleInclude:()=>{
if (flowState.selectedPostRollKeys.has(rKey)) {
flowState.selectedPostRollKeys.delete(rKey);
if(_extractRiderDamageTypeOptions(rider).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType)))flowState.selectedActionUpgradeDamageType="";
} else {
flowState.selectedPostRollKeys.add(rKey);
}
renderStep();
}
});
} else {
_renderWeaponRiderRow(listEl,rider,pNow,sNow,trigger,dialog,{
mode:"execute",phaseLabel:subLabel,isIncluded:flowState.appliedPostRollKeys.has(rKey),
selectedDamageTypeOption:flowState.selectedActionUpgradeDamageType,
onSelectDamageTypeOption:(_r, val)=>{ flowState.selectedActionUpgradeDamageType = val || ""; renderStep(); },
onFollowUp:(fuRider)=>{
const res=beginWeaponAttackFollowUpPure(flowState,fuRider);
if (!res.ok) return;
const fuLabel="Follow-up \u00b7 " + (fuRider.title||fuRider.name||"Attack") + (res.spend?.bonusAction?" (Bonus Action)":"");
mutateSurface(fuLabel,(next,prof)=>{
_applyFollowUpSpendInTx(next,prof||pNow,fuRider,res.spend,liveItem,curStats);
});
_copyFollowUpFlowState(flowState,res.flowState);
flowState.onHitSaveOutcome="";
flowState.undoCount += 1;
flowState.undoStack.push({ kind:"followUp",key:rKey,step:"outcome" });
renderStep();
},
beforeExecute:()=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(getLiveActor().session,txState,"result",{ mutateInPlace:true });
},
onExecuted:(_r,didMutate,spendAmount)=>{
flowState.postRiderSpent=true; flowState.selectedPostRollKeys.add(rKey); flowState.appliedPostRollKeys.add(rKey);
if (Number.isFinite(spendAmount)&&spendAmount>0){
if (!flowState.riderSpendAmounts||typeof flowState.riderSpendAmounts!=="object") flowState.riderSpendAmounts={};
flowState.riderSpendAmounts[rKey]=Math.trunc(spendAmount);
}
if (didMutate!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount += 1; flowState.undoStack.push({ kind:"postRoll",key:rKey,step:"result" });
}
renderStep();
}
});
}
}
} else if (step2DoubleRollTriggers.length===0&&(!isDamagingOutcome||!(_drResolved?.eligible?.length))) {
mk(postWrap,"p","muted weaponResultHint",flowState.outcome==="miss"?"No on-miss riders for this weapon." :(flowState.outcome==="saved"?"No riders apply when the target succeeds." :"No post-roll riders for this outcome."));
}
if (step2DoubleRollTriggers.length > 0) {
const drGrp=mk(postWrap,"div","weaponRiderGroup"); drGrp.dataset.riderGroup="doubleRoll";
mk(drGrp,"div","weaponRiderSubhead","Double-Roll Triggers");
const drListEl=mk(drGrp,"div","weaponRiderList");
for (const drt of step2DoubleRollTriggers) {
const drKey=String(drt.key||drt.canonicalKey||drt.id||"").trim();
if (!drKey) continue;
const drTitle=(drt.modeLabel||(drt.mode==="disadvDoubleFail"?"Double Fail" :"Double Hit")) + " — " + (drt.sourceName||"Weapon Supremacy");
const drSummary=formatWeaponDoubleRollTriggerSummary(drt);
const drRow=_renderWeaponRiderRow(drListEl,{
...drt,canonicalKey:drKey,name:drTitle,title:drTitle,
summary:drSummary,phase:"result",kind:"doubleRollTrigger",available:true,costLabel:"Free"
},pNow,sNow,trigger,dialog,{
mode:"include",phaseLabel:"Double-Roll Triggers",isIncluded:flowState.selectedDoubleRollKeys.has(drKey),
onToggleInclude:()=>{ if (flowState.selectedDoubleRollKeys.has(drKey)) flowState.selectedDoubleRollKeys.delete(drKey); else flowState.selectedDoubleRollKeys.add(drKey); renderStep(); }
});
if (drRow) {
drRow.dataset.doubleRollKey=drKey;
drRow.dataset.doubleRollMode=drt.mode||"";
}
}
}
if (isDamagingOutcome) {
const resDt=new Set((flow.resultStep?.damageTypes||[]).map(t=>String(t||"").trim().toLowerCase()).filter(Boolean)),legK=new Set((legal||[]).map(r=>normalizeName(r?.canonicalKey||r?.id||r?.name||"")).filter(Boolean));
const eligibleDrs=(_drResolved?.eligible||[]).filter(r=>r&&!legK.has(normalizeName(r.canonicalKey||r.id||r.name||""))&&!legK.has(normalizeName(r.name||"")));
const drKeySet=new Set(eligibleDrs.flatMap(r=>[normalizeName(r.canonicalKey||""),normalizeName(r.id||""),normalizeName(r.name||"")]).filter(Boolean));
const dts=(flowState.outcome==="hit"||flowState.outcome==="crit"||flowState.outcome==="failedSave")&&resDt.size?(resolveGrantedActions(pNow,sNow)||[]).filter(ga=>{const ag=ga?.grant;if(!ag||ga.routedDamageRider||String(ag.triggerEvent||"").toLowerCase()!=="ondamage")return false;const rt=(Array.isArray(ag.triggerDamageTypes)?ag.triggerDamageTypes:[]).map(t=>String(t||"").trim().toLowerCase()).filter(Boolean);const gk=normalizeName(ga.id||ga.name||"");return rt.length&&rt.some(t=>resDt.has(t))&&!legK.has(gk)&&!drKeySet.has(gk)&&!drKeySet.has(normalizeName(ga.name||""));}):[];
if(eligibleDrs.length||dts.length){
const g=mk(postWrap,"div","weaponRiderGroup");g.id="weaponAttackDamageTriggers";g.dataset.riderGroup="damageTrigger";mk(g,"div","weaponRiderSubhead","Triggered on Damage");const l=mk(g,"div","weaponRiderList");
for(const dr of eligibleDrs){
const rKey=String(dr.canonicalKey||dr.id||normalizeName(dr.name||"")).trim();
const tTitle=dr.title||dr.name||"Damage Rider";
const selEntry=flowState.selectedDamageRiders.get(rKey)||null;
const isIncluded=Boolean(selEntry);
if(!flowState.damageRiderOptions.has(rKey)){
 flowState.damageRiderOptions.set(rKey,{
  pointsSpent:Math.max(1,Math.trunc(Number(dr.cost?.amount)||1)),
  chosenDamageType:Array.isArray(dr.damageTypeChoices)&&dr.damageTypeChoices.length?dr.damageTypeChoices[0]:"",
  extraFlatAmount:0
 });
}
const optState=flowState.damageRiderOptions.get(rKey);
const isDisabled=!isIncluded&&dr.available===false;
const row=mk(l,"div","weaponRiderRow"+(isIncluded?" is-included":(isDisabled?" is-unavailable":"")));
row.dataset.damageRiderKey=rKey;row.dataset.damageTriggerKey=rKey;
const m=mk(row,"div","weaponRiderMain"),h=mk(m,"div","weaponRiderHead"),tb=mk(h,"button","ruleLink weaponRiderTitle",tTitle);tb.type="button";
tb.onclick=ev=>{const src=dr.source||{kind:"feature",name:tTitle};if(openRuleElement(src,ev.currentTarget,{profile:pNow,session:sNow}))return;showInfo(tTitle,[["Trigger","On damage"]],dr.summary||"");};
const costParts=[];
if(dr.cost?.pool){
 const pName=String(dr.cost.pool).toLowerCase();
 const amt=optState.pointsSpent||Math.max(1,Math.trunc(Number(dr.cost.amount)||1));
 if(pName==="force"||pName==="forcepoints") costParts.push(amt+" Force "+(amt===1?"point":"points"));
 else if(pName==="tech"||pName==="techpoints") costParts.push(amt+" Tech "+(amt===1?"point":"points"));
 else if(pName==="focus"||pName==="focuspoints") costParts.push(amt+" Focus "+(amt===1?"point":"points"));
 else if(pName==="superiority"||pName==="superioritydice") costParts.push(amt+" Superiority "+(amt===1?"die":"dice"));
 else if(dr.remaining!=null&&dr.max!=null) costParts.push(amt+" use ("+dr.remaining+"/"+dr.max+" left)");
 else costParts.push(amt+" use");
}
if(dr.cadence==="oncePerTurn") costParts.push("1/turn");
else if(dr.cadence==="oncePerRound") costParts.push("1/round");
if(costParts.length) mk(h,"span","weaponRiderCost"+(isDisabled?" is-empty":""),costParts.join(" · "));
let drPreviewTxt="";
if(typeof computeSelectedDamageRiderModifiers==="function"){
 const pMod=computeSelectedDamageRiderModifiers(pNow,sNow,[{ rider:dr,pointsSpent:optState.pointsSpent,chosenDamageType:optState.chosenDamageType,extraFlatAmount:optState.extraFlatAmount }],{ isCrit:flowState.outcome==="crit",primaryDamageType:_drPrimaryType });
 if(pMod?.riderSummaries?.[0]?.notation) drPreviewTxt="+"+pMod.riderSummaries[0].notation+(dr.doublesOnCrit?" (doubles on critical hit)":"");
}
const sumTxt=[drPreviewTxt,dr.summary||""].filter(Boolean).join(" — ");
if(sumTxt) mk(m,"div","weaponRiderSummary",sumTxt);
if(isDisabled) mk(m,"div","weaponRiderReason",dr.disabledReason||"Unavailable");
else if(dr.requirementCue) mk(m,"div","muted",dr.requirementCue);
if(Array.isArray(dr.damageTypeChoices)&&dr.damageTypeChoices.length>1){
 const dtWrap=mk(m,"div","weaponQuickToggles row wrap");
 dtWrap.setAttribute("role","group");dtWrap.setAttribute("aria-label",tTitle+" damage type");dtWrap.dataset.damageRiderTypeGroup=rKey;
 for(const dtChoice of dr.damageTypeChoices){
  const isChosen=String(optState.chosenDamageType||"").toLowerCase()===String(dtChoice).toLowerCase();
  const cBtn=mk(dtWrap,"button","swPropChip",dtChoice.charAt(0).toUpperCase()+dtChoice.slice(1));
  cBtn.type="button";cBtn.dataset.damageRiderTypeChoice=dtChoice;cBtn.setAttribute("aria-pressed",String(isChosen));
  cBtn.onclick=()=>{
   optState.chosenDamageType=dtChoice;
   if(selEntry) selEntry.chosenDamageType=dtChoice;
   renderStep();
  };
 }
}
const isVarSpend=Boolean(dr.cost&&((dr.cost.maxAmount!==undefined&&dr.cost.maxAmount!==null&&dr.cost.maxAmount!=="")||dr.damage?.scaling?.mode==="perPointSpent"));
if(isVarSpend){
 let maxPts=Math.max(1,Math.trunc(Number(dr.cost.amount)||1));
 if(dr.cost.maxAmount!==undefined&&dr.cost.maxAmount!==null&&dr.cost.maxAmount!==""){
  const rawMax=(typeof dr.cost.maxAmount==="string"&&/\{[^}]+\}/.test(dr.cost.maxAmount))?interpolateRuleTokens(dr.cost.maxAmount,pNow,sNow):dr.cost.maxAmount;
  const parsedMax=Number(rawMax);
  if(Number.isFinite(parsedMax)&&parsedMax>=1) maxPts=Math.trunc(parsedMax);
 }
 if(maxPts>1){
 const spWrap=mk(m,"div","weaponQuickToggles row wrap");
 spWrap.setAttribute("role","group");spWrap.setAttribute("aria-label",tTitle+" spend amount");spWrap.dataset.damageRiderSpendGroup=rKey;
 for(let pts=1;pts<=Math.min(maxPts,6);pts++){
  const isSelPts=optState.pointsSpent===pts;
  const pBtn=mk(spWrap,"button","swPropChip",pts+(pts===1?" point":" points"));
  pBtn.type="button";pBtn.dataset.damageRiderPoints=String(pts);pBtn.setAttribute("aria-pressed",String(isSelPts));
  pBtn.onclick=()=>{
   if(optState.pointsSpent===pts) return;
   if(isIncluded&&selEntry?.mutated&&selEntry.receipt&&typeof refundDamageRiderSpendPure==="function"&&typeof applyDamageRiderSpendPure==="function"){
    const prevEntry={ ...selEntry };
    const simRef=refundDamageRiderSpendPure(sNow,prevEntry.receipt,{ mutateInPlace:false });
    const simApp=simRef.ok?applyDamageRiderSpendPure(pNow,simRef.session,dr,{ mutateInPlace:false,pointsSpent:pts }):{ ok:false,reason:simRef.reason };
    if(!simApp.ok){ const msg=simApp.reason||"Insufficient resources"; if(activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.notify==="function") activeSurf.hostAdapter.notify(msg); else notice=msg; return; }
    if(typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(sNow,txState,"result",{ mutateInPlace:true });
    let newReceipt=null;
    const r=mutateSurface("Adjust "+tTitle+" ("+pts+")",nx=>{
     refundDamageRiderSpendPure(nx,prevEntry.receipt,{ mutateInPlace:true });
     const res=applyDamageRiderSpendPure(pNow,nx,dr,{ mutateInPlace:true,pointsSpent:pts });
     if(res.ok) newReceipt=res.receipt;
    });
    if(r!==false&&newReceipt){
     if(typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
     optState.pointsSpent=pts;
     flowState.selectedDamageRiders.set(rKey,{ ...selEntry,pointsSpent:pts,receipt:newReceipt });
     flowState.undoCount+=1;
     flowState.undoStack.push({ kind:"damageRider",action:"adjust",key:rKey,step:"result",prevEntry });
    }
    renderStep();
   } else {
    optState.pointsSpent=pts;
    if(selEntry) selEntry.pointsSpent=pts;
    renderStep();
   }
  };
 }
 }
}
if(dr.extraFlatPrompt){
 const efWrap=mk(m,"div","weaponQuickToggles row wrap");
 const efIn=mk(efWrap,"input","searchInput");
 efIn.type="number";efIn.min="0";efIn.step="1";efIn.placeholder="Extra flat damage";
 efIn.setAttribute("aria-label",tTitle+" extra flat damage");
 efIn.dataset.damageRiderExtraFlat=rKey;
 efIn.value=optState.extraFlatAmount>0?String(optState.extraFlatAmount):"";
 efIn.onchange=()=>{
  const v=Math.max(0,Math.trunc(Number(efIn.value)||0));
  optState.extraFlatAmount=v;
  if(selEntry) selEntry.extraFlatAmount=v;
  renderStep();
 };
}
const b=mk(mk(row,"div","weaponRiderActions"),"button","weaponRiderActionBtn"+(isIncluded?" is-included":""),isIncluded?"Included":"Include");
b.type="button";b.disabled=isDisabled;b.setAttribute("aria-pressed",String(isIncluded));b.setAttribute("aria-label",(isIncluded?"Remove ":"Include ")+tTitle);
b.onclick=()=>{
 if(!isIncluded){
  const needsSpend=Boolean(dr.cost?.pool||dr.dualResource?.resourceId||dr.cadence==="oncePerTurn"||dr.cadence==="oncePerRound");
  if(needsSpend&&typeof applyDamageRiderSpendPure==="function"){
   const check=applyDamageRiderSpendPure(pNow,sNow,dr,{ mutateInPlace:false,pointsSpent:optState.pointsSpent });
   if(!check.ok){ const msg=check.reason||("Cannot include "+tTitle); if(activeSurf?.hostAdapter&&typeof activeSurf.hostAdapter.notify==="function") activeSurf.hostAdapter.notify(msg); else notice=msg; return; }
   if(typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(sNow,txState,"result",{ mutateInPlace:true });
   let receipt=null;
   const r=mutateSurface("Include "+tTitle,nx=>{
    const res=applyDamageRiderSpendPure(pNow,nx,dr,{ mutateInPlace:true,pointsSpent:optState.pointsSpent });
    if(res.ok) receipt=res.receipt;
   });
   if(r!==false&&receipt){
    if(typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
    flowState.selectedDamageRiders.set(rKey,{ rider:dr,pointsSpent:optState.pointsSpent,chosenDamageType:optState.chosenDamageType,extraFlatAmount:optState.extraFlatAmount,receipt,mutated:true });
    flowState.undoCount+=1;
    flowState.undoStack.push({ kind:"damageRider",action:"include",key:rKey,step:"result",receipt });
   }
  } else {
   flowState.selectedDamageRiders.set(rKey,{ rider:dr,pointsSpent:optState.pointsSpent,chosenDamageType:optState.chosenDamageType,extraFlatAmount:optState.extraFlatAmount,receipt:null,mutated:false });
  }
  renderStep();
 } else {
  const prevEntry=selEntry;
  if(prevEntry&&prevEntry.mutated&&prevEntry.receipt&&typeof refundDamageRiderSpendPure==="function"){
   if(typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(sNow,txState,"result",{ mutateInPlace:true });
   const r=mutateSurface("Remove "+tTitle,nx=>{
    refundDamageRiderSpendPure(nx,prevEntry.receipt,{ mutateInPlace:true });
   });
   if(r!==false){
    if(typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
    flowState.selectedDamageRiders.delete(rKey);
    flowState.undoCount+=1;
    flowState.undoStack.push({ kind:"damageRider",action:"remove",key:rKey,step:"result",prevEntry });
   }
  } else {
   flowState.selectedDamageRiders.delete(rKey);
  }
  renderStep();
 }
};
}
for(const ga of dts){
const ag=ga.grant||{},tKey=String(ga.id||normalizeName(ga.name||"")).trim(),tTitle=ga.title||ga.name||"Trigger";
const usedTurn=Boolean(sNow?.playerCombat?.active&&((sNow.playerCombat.turnEconomy?.freeInterruptsUsedTurn?.[tKey]>0)||(sNow.playerCombat.turnEconomy?.freeInterruptsUsedRound?.[tKey]>0)));
const usedHere=flowState.undoStack.some(u=>u.kind==="damageTrigger"&&u.key===tKey),trigDis=ga.available===false||usedTurn||usedHere;
const row=mk(l,"div","weaponRiderRow"+(usedHere?" is-active":(trigDis?" is-unavailable":"")));row.dataset.damageTriggerKey=tKey;
const m=mk(row,"div","weaponRiderMain"),h=mk(m,"div","weaponRiderHead"),tb=mk(h,"button","ruleLink weaponRiderTitle",tTitle);tb.type="button";
tb.onclick=ev=>{const src=ga.source||{kind:"feature",name:ga.sourceName||tTitle};if(openRuleElement(src,ev.currentTarget,{profile:pNow,session:sNow}))return;showInfo(tTitle,[["Trigger","On damage"]],ga.summary||ag.summary||"");};
if(ga.costLabel&&ga.costLabel!=="Free")mk(h,"span","weaponRiderCost",ga.costLabel);
if(ga.summary||ag.summary)mk(m,"div","weaponRiderSummary",ga.summary||ag.summary);
const b=mk(mk(row,"div","weaponRiderActions"),"button","weaponRiderActionBtn"+(usedHere?" is-active":""),usedHere?"Used":"Use");b.type="button";b.disabled=trigDis;b.setAttribute("aria-label",(usedHere?"Used ":"Use ")+tTitle);
b.onclick=ev=>{
const cad=String(ga.cost?.cadence||ag.cadence||ga.cadence||"").trim();
const tu=(lbl,fn,mt)=>{
if (typeof beginWeaponAttackStepCommitPure==="function") beginWeaponAttackStepCommitPure(sNow,txState,"result",{ mutateInPlace:true });
const r=mutateSurface(lbl,fn,mt);
if(r!==false){
if (typeof recordWeaponAttackStepMutationPure==="function") recordWeaponAttackStepMutationPure(txState,"result",{ mutateInPlace:true });
flowState.undoCount+=1;flowState.undoStack.push({kind:"damageTrigger",key:tKey,step:"result"});
}
renderStep();return r;
};
if(Array.isArray(ag.triggerChoices?.options)&&ag.triggerChoices.options.length)openTriggerChoiceDialog({grant:ga,ag,title:tTitle,profile:pNow,session:sNow,trigger:ev.currentTarget,zone:ga.zone||"special",cadence:cad,grantKey:tKey,update:tu,undo:()=>{popOneUndo();flowState.undoCount=Math.max(0,flowState.undoCount-1);const idx=flowState.undoStack.findLastIndex(u=>u.kind==="damageTrigger"&&u.key===tKey);if(idx>=0)flowState.undoStack.splice(idx,1);renderStep();}});
else tu("Used "+tTitle,nx=>{if(cad&&nx?.playerCombat?.active===true&&tKey){const _nc=String(cad).trim().toLowerCase().replace(/[\s_-]+/g,""),_te=nx.playerCombat.turnEconomy||(nx.playerCombat.turnEconomy={});if(_nc==="onceperturn"||_nc==="1/turn"||_nc==="turn"){_te.freeInterruptsUsedTurn=(_te.freeInterruptsUsedTurn&&typeof _te.freeInterruptsUsedTurn==="object")?_te.freeInterruptsUsedTurn:{};_te.freeInterruptsUsedTurn[tKey]=(Number(_te.freeInterruptsUsedTurn[tKey])||0)+1;}else if(_nc==="onceperround"||_nc==="1/round"||_nc==="round"){_te.freeInterruptsUsedRound=(_te.freeInterruptsUsedRound&&typeof _te.freeInterruptsUsedRound==="object")?_te.freeInterruptsUsedRound:{};_te.freeInterruptsUsedRound[tKey]=(Number(_te.freeInterruptsUsedRound[tKey])||0)+1;}}});
};
}
}
const reminders=[
...(!onHitSaveResModel||!onHitSaveSpec?.suppressPoisonReminders?(flow.breakdown?.facts?.poisons||[]):[]).map(p=>"Poison — " + p.name + ": " + p.detail),
...(flow.breakdown?.properties?.outcomes||[]).filter(o=>o?.property&&o?.detail&&(!onHitSaveResModel||!onHitSaveSpec?.suppressOutcomeProps?.has(normalizeName(o.property)))).map(o=>o.property + ": " + o.detail)
];
if (reminders.length > 0) {
const remWrap=mk(postWrap,"div","weaponResultReminders");
mk(remWrap,"div","weaponRiderSubhead","Weapon Effects");
for (const rem of reminders) mk(remWrap,"p","weaponRiderSummary",rem);
}
}
}
}

if (flowState.undoCount > 0) {
const undoBtn=appendText(actions,"button","Undo"); undoBtn.type="button"; undoBtn.id="weaponAttackUndoBtn";
undoBtn.addEventListener("click",()=>{
popOneUndo();
flowState.undoCount=Math.max(0,flowState.undoCount - 1);
const popped=flowState.undoStack.pop();
if (popped?.kind==="followUp") {
const refRes=refundWeaponAttackFollowUpPure(flowState);
if (refRes.ok&&refRes.flowState) _copyFollowUpFlowState(flowState,refRes.flowState);
flowState.onHitSaveOutcome="";
renderStep();
return;
}
if (popped?.kind==="postRoll"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRoll"&&u.key===popped.key)) {
flowState.selectedPostRollKeys.delete(popped.key); flowState.appliedPostRollKeys.delete(popped.key);
if (flowState.riderSpendAmounts&&typeof flowState.riderSpendAmounts==="object") delete flowState.riderSpendAmounts[popped.key];
if(flowState.selectedActionUpgradeDamageType&&![...(flow.riderBuckets?.preAttack||[]).filter(r=>flowState.stagedPreAttackKeys.has(riderKeyOf(r))||flowState.committedPreAttackKeys.has(riderKeyOf(r))),...(flow.resultStep?.legalPostRollRiders||[]).filter(r=>flowState.selectedPostRollKeys.has(riderKeyOf(r))||flowState.appliedPostRollKeys.has(riderKeyOf(r)))].some(r=>_extractRiderDamageTypeOptions(r).some(o=>_matchRiderDt(o,flowState.selectedActionUpgradeDamageType))))flowState.selectedActionUpgradeDamageType="";
} else if (popped?.kind==="damageRider"&&popped.key) {
if (popped.action==="include") flowState.selectedDamageRiders.delete(popped.key);
else if ((popped.action==="remove"||popped.action==="adjust")&&popped.prevEntry) {
 flowState.selectedDamageRiders.set(popped.key,popped.prevEntry);
 if (flowState.damageRiderOptions.has(popped.key)) {
  const opt=flowState.damageRiderOptions.get(popped.key);
  opt.pointsSpent=popped.prevEntry.pointsSpent;
  opt.chosenDamageType=popped.prevEntry.chosenDamageType;
  opt.extraFlatAmount=popped.prevEntry.extraFlatAmount;
 }
}
} else if (popped?.kind==="postRollAdjust"&&popped.key&&!flowState.undoStack.some(u=>u.kind==="postRollAdjust"&&u.key===popped.key)) {
flowState.postRollAdjustKeys.delete(popped.key);
}
if (popped?.kind==="commit"||(!popped&&flowState.undoCount===0)) {
if (typeof rollbackWeaponAttackToStepPure==="function") rollbackWeaponAttackToStepPure(getLiveActor().session,txState,"prepare",{ mutateInPlace:true });
transitionWeaponAttackStepPure(flowState,"prepare",{ mutateInPlace:true });
flowState.undoCount=0; flowState.undoStack=[]; flowState.selectedActionUpgradeDamageType=""; flowState.onHitSaveOutcome=""; flowState.selectedDamageRiders.clear(); flowState.committedConsumableBonuses=[];
if (Array.isArray(popped?.prevStagedCrbIds)) flowState.stagedConsumableBonusIds=new Set(popped.prevStagedCrbIds);
} else if (flowState.undoCount===0) flowState.postRiderSpent=false;
renderStep();
});
}

const againBtn=appendText(actions,"button","Attack again"); againBtn.type="button"; againBtn.id="weaponAttackAgainBtn";
againBtn.addEventListener("click",()=>{
resetWeaponAttackModalFlowStateForRepeat(flowState);
flowState.onHitSaveOutcome="";
flowState.closingConfirmed=false;
flowState.selectedDamageRiders.clear();
flowState.stagedConsumableBonusIds.clear();
flowState.committedConsumableBonuses=[];
if (typeof resetWeaponAttackTransactionForRepeatPure==="function") {
resetWeaponAttackTransactionForRepeatPure(txState,{ mutateInPlace:true });
} else {
txState.committed=false; txState.activeStep="prepare";
}
renderStep();
});

const doneBtn=mk(actions,"button","restPrimary","Done"); doneBtn.type="button"; doneBtn.id="weaponAttackDoneBtn";
doneBtn.addEventListener("click",()=>{ flowState.closingConfirmed=true; dialog.close(); });
};

form.addEventListener("submit",event=>{
event.preventDefault();
const{pNow,sNow,curStats,rollMode,flow }=computeFlow();
if (flow.activeStep==="outcome"&&!flowState.outcome&&((flow.resultStep?.outcomeChoices?.length||0) > 0||flow.resultStep?.requiresExplicitOutcome)) return;
if (flow.activeStep!=="prepare"){ flowState.closingConfirmed=true; dialog.close(); return; }
if (!flow.valid||!flow.resourcePlan.canCommit||(flow.preparePreview?.riderModifiers?.pendingContests?.length||0) > 0) return;
const res=commitAttack(flow,pNow,sNow,curStats,rollMode);
if (res.delegatedPower) return;
const nextStep=resolveWeaponAttackNextStep(flow,"prepare");
if (nextStep==="outcome"||nextStep==="result"){
flowState.step=nextStep; flowState.outcome=""; flowState.onHitSaveOutcome="";
renderStep();
} else dialog.close();
});

dialog.addEventListener("close",()=>{
flowState.onHitSaveOutcome="";
if (!flowState.closingConfirmed&&flowState.step==="outcome"&&!flowState.outcome) {
if (flowState.isFollowUpAttack&&!flowState.followUpFromBonusRow) rollbackToStep("followUpOrigin");
else if (flowState.committed||flowState.undoStack.length > 0||txState.committed) rollbackToStep("prepare");
}
if (typeof resolveWeaponAttackDismissPure==="function") {
resolveWeaponAttackDismissPure(getLiveActor().session,txState,{ mutateInPlace:true });
}
});

renderStep();
dialog.showModal();
}

// --- Binder Edit Modals (offloaded from application/dashboard.js in Pass M8p.26a0) ---
function openEditProfileModalImpl(trigger = null, onSave = null) {
 if (isActorBuildLocked()) return;
 if (!app?.character?.profile) return;
 const prof = app.character.profile;
 const chars = prof.characteristics || {};
 const { dialog, form, body, confirm } = createModalFrame("Edit character profile", trigger, { size: "reading" });
 confirm.textContent = "Save profile";

 const flavorDetails = document.createElement("details");
 flavorDetails.id = "editProfileSpeciesFlavorDetails";
 flavorDetails.className = "creatorOptionalDetails";
 flavorDetails.hidden = true;
 const flavorSum = document.createElement("summary");
 flavorSum.textContent = "Species physical & name suggestions";
 const flavorWrap = document.createElement("div");
 flavorWrap.id = "editProfileSpeciesFlavorWrap";
 flavorDetails.append(flavorSum, flavorWrap);
 body.append(flavorDetails);

 const idGrid = appendText(body, "div", "");
 idGrid.className = "profileFormGrid";

 const makeInput = (parent, id, labelText, val, opts = {}) => {
 const lbl = appendText(parent, "label", "");
 lbl.className = "profileField" + (opts.wide ? " is-wide" : "");
 appendText(lbl, "span", labelText).className = "muted";
 const el = document.createElement(opts.multiline ? "textarea" : "input");
 if (!opts.multiline) el.type = "text";
 else el.rows = opts.rows || 3;
 el.id = id;
 el.className = opts.multiline ? "profileTextarea" : "";
 el.value = String(val || "");
 if (opts.placeholder) el.placeholder = opts.placeholder;
 if (opts.listId) el.setAttribute("list", opts.listId);
 lbl.append(el);
 return el;
 };

 const nameIn = makeInput(idGrid, "editProfileName", "Character Name", prof.name || "", { placeholder: "Character name" });
 const alignListId = "sw5eAlignmentSuggestions";
 const dl = document.createElement("datalist");
 dl.id = alignListId;
 for (const al of SW5E_ALIGNMENT_OPTIONS) {
 const opt = document.createElement("option");
 opt.value = al;
 dl.append(opt);
 }
 body.append(dl);
 const alignLbl = appendText(idGrid, "label", "");
 alignLbl.className = "profileField";
 appendText(alignLbl, "span", "Alignment").className = "muted";
 const alignRow = appendText(alignLbl, "div", "");
 alignRow.className = "alignInputRow";
 const alignIn = document.createElement("input");
 alignIn.type = "text";
 alignIn.id = "editProfileAlignment";
 alignIn.value = String(chars.alignment || "");
 alignIn.placeholder = "e.g., Lawful Light, Neutral Balanced, Chaotic Dark";
 alignIn.setAttribute("list", alignListId);
 const alignRollNote = appendText(alignLbl, "span", "");
 alignRollNote.id = "editProfileAlignmentRollNote";
 alignRollNote.className = "alignRollNote muted";
 alignRollNote.hidden = true;
 alignIn.addEventListener("input", () => { alignRollNote.hidden = true; });
 const alignRollBtn = appendText(alignRow, "button", "Roll");
 alignRollBtn.type = "button";
 alignRollBtn.id = "editProfileRollAlignmentBtn";
 alignRollBtn.className = "alignRollBtn";
 alignRollBtn.setAttribute("aria-label", "Roll random alignment (2d6)");
 alignRollBtn.addEventListener("click", () => {
 const rolled = rollSw5eAlignment();
 if (!rolled) return;
 alignIn.value = rolled.alignment;
 alignRollNote.textContent = "Morality d6: " + rolled.moralityRoll + " (" + rolled.morality + ") · Society d6: " + rolled.societyRoll + " (" + rolled.society + ")";
 alignRollNote.hidden = false;
 });
 alignRow.prepend(alignIn);
 const genderIn = makeInput(idGrid, "editProfileGender", "Sex / Gender", chars.gender || "", { placeholder: "e.g., Female, Male, Non-binary" });
 const pobIn = makeInput(idGrid, "editProfilePlaceOfBirth", "Place of Birth", chars.placeOfBirth || "", { placeholder: "e.g., Corellia, Coruscant" });
 const ageIn = makeInput(idGrid, "editProfileAge", "Age", chars.age || "", { placeholder: "e.g., 28" });
 const heightIn = makeInput(idGrid, "editProfileHeight", "Height", chars.height || "", { placeholder: "e.g., 5'10\"" });
 const weightIn = makeInput(idGrid, "editProfileWeight", "Weight", chars.weight || "", { placeholder: "e.g., 165 lb" });
 const eyesIn = makeInput(idGrid, "editProfileEyes", "Eyes", chars.eyes || "", { placeholder: "Eye color" });
 const skinIn = makeInput(idGrid, "editProfileSkin", "Skin", chars.skin || "", { placeholder: "Skin tone" });
 const hairIn = makeInput(idGrid, "editProfileHair", "Hair", chars.hair || "", { placeholder: "Hair color/style" });
 const appIn = makeInput(idGrid, "editProfileAppearance", "Appearance", chars.appearance || "", { multiline: true, wide: true, rows: 2, placeholder: "Distinguishing marks, attire, posture..." });
 const persIn = makeInput(idGrid, "editProfilePersonality", "Personality Traits", chars.personalityTraits || "", { multiline: true, wide: true, rows: 2, placeholder: "Mannerisms, habits, outlook..." });
 const idealsIn = makeInput(idGrid, "editProfileIdeals", "Ideals", chars.ideals || "", { multiline: true, wide: true, rows: 2, placeholder: "Core principles and beliefs..." });
 const bondsIn = makeInput(idGrid, "editProfileBonds", "Bonds", chars.bonds || "", { multiline: true, wide: true, rows: 2, placeholder: "Allies, loyalties, debts..." });
 const flawsIn = makeInput(idGrid, "editProfileFlaws", "Flaws", chars.flaws || "", { multiline: true, wide: true, rows: 2, placeholder: "Weaknesses, vices, blind spots..." });
 const backIn = makeInput(idGrid, "editProfileBackstory", "Backstory", chars.backstory || "", { multiline: true, wide: true, rows: 3, placeholder: "History and background story..." });
 const notesIn = makeInput(idGrid, "editProfileNotes", "Notes", prof.notes || "", { multiline: true, wide: true, rows: 3, placeholder: "Session notes, contacts, reminders..." });

 const heritageParent = prof.speciesHalfHumanParent || prof.choices?.halfHumanParent || "";
 const applyProfileSpeciesFlavor = () => {
 if (!prof.species || typeof resolveSpeciesFlavor !== "function" || typeof buildSpeciesPhysicalPlaceholders !== "function") {
  flavorDetails.hidden = true;
  return;
 }
 const flavor = resolveSpeciesFlavor(prof.species, heritageParent);
 if (!flavor) {
  flavorDetails.hidden = true;
  return;
 }
 const phs = buildSpeciesPhysicalPlaceholders(flavor);
 heightIn.placeholder = phs.height;
 weightIn.placeholder = phs.weight;
 eyesIn.placeholder = phs.eyes;
 skinIn.placeholder = phs.skin;
 hairIn.placeholder = phs.hair;
 if (flavor.distinctions) appIn.placeholder = phs.appearance;
 flavorSum.textContent = (flavor.heritageName
  ? (flavor.name + " (" + flavor.heritageName + ")")
  : flavor.name) + " physical & name suggestions";
 if (typeof renderSpeciesFlavorSuggestions === "function") {
  const rendered = renderSpeciesFlavorSuggestions(flavorWrap, {
  speciesName: prof.species,
  heritageParent,
  onPickName: (picked, role) => {
   nameIn.value = typeof applySpeciesNameChip === "function"
   ? applySpeciesNameChip(nameIn.value, picked, role)
   : picked;
  },
  onRollHeightWeight: rolled => {
   heightIn.value = rolled.height;
   weightIn.value = rolled.weight;
  }
  });
  flavorDetails.hidden = !rendered;
 }
 };
 if (prof.species) {
 if (typeof SW5E_SPECIES_FLAVOR !== "undefined") {
  applyProfileSpeciesFlavor();
 } else loadLazyScript("catalogs/species-flavor.js").then(() => {
  if (dialog.open) applyProfileSpeciesFlavor();
  }).catch(() => {});
 }

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 const clean = el => String(el?.value || "").trim();
 const nextName = clean(nameIn) || prof.name || "Character";
 const fieldMap = {
  alignment: clean(alignIn),
  gender: clean(genderIn),
  placeOfBirth: clean(pobIn),
  age: clean(ageIn),
  height: clean(heightIn),
  weight: clean(weightIn),
  eyes: clean(eyesIn),
  skin: clean(skinIn),
  hair: clean(hairIn),
  appearance: clean(appIn),
  personalityTraits: clean(persIn),
  ideals: clean(idealsIn),
  bonds: clean(bondsIn),
  flaws: clean(flawsIn),
  backstory: clean(backIn)
 };
 const nextNotes = clean(notesIn);
 update("Updated character profile", (nextSess, nextProf) => {
  nextProf.name = nextName;
  nextProf.characteristics = normalizeCharacteristics(nextProf.characteristics);
  for (const [k, v] of Object.entries(fieldMap)) {
  if (v) nextProf.characteristics[k] = v;
  else delete nextProf.characteristics[k];
  }
  nextProf.notes = nextNotes;
 });
 if (typeof onSave === "function") onSave();
 });
 dialog.showModal();
 nameIn.focus();
}

function openEditProficienciesModalImpl(kind, trigger = null) {
 if (isActorBuildLocked()) return;
 if (!app?.character?.profile) return;
 const isLang = kind === "languages";
 const isTool = kind === "tools";
 if (!isLang && !isTool && typeof SW5E_EQUIPMENT === "undefined") {
 return ensureLazyCatalogs(["equipment"]).then(() => openEditProficienciesModalImpl(kind, trigger));
 }
 const { profile } = app.character;
 const title = isLang ? "Edit Languages" : isTool ? "Edit Tool Proficiencies" : "Edit Weapon & Armor Proficiencies";
 const { dialog, form, body, confirm } = createModalFrame(title, trigger, { size: "reading" });
 confirm.textContent = "Save changes";

 const isWeaponArmorStr = s => classifyCustomProficiency(s) !== "tool";
 const otherCustomProfs = isLang ? [] : (profile.customProficiencies || []).filter(cp => isTool ? isWeaponArmorStr(cp) : !isWeaponArmorStr(cp));
 let customList = isLang
 ? [...(profile.customLanguages || [])]
 : (profile.customProficiencies || []).filter(cp => isTool ? !isWeaponArmorStr(cp) : isWeaponArmorStr(cp));

 const intro = appendText(body, "p", isLang
 ? "Add or remove custom and bonus languages. Species and background choice slots can also be changed directly in their cards."
 : isTool
  ? "Add or remove custom and bonus tool proficiencies. Changes update your character sheet immediately."
  : "Add or remove custom weapon and armor proficiencies. Changes update weapon and armor proficiency calculations live.");
 intro.className = "muted";

 const pillsWrap = appendText(body, "div", "");
 pillsWrap.className = "directChips";

 const pickerHost = appendText(body, "div", "");
 const getPickerOpts = () => {
 if (isLang) {
  if (typeof resolveSelectableLanguages === "function") {
  const baseProfile = { ...profile, customLanguages: [] };
  return resolveSelectableLanguages(baseProfile, app.character.session, [], {
   includeRuleLanguages: true,
   extraKnown: customList,
   sort: true
  });
  }
  return [...new Set([
  ...(typeof SW5E_LANGUAGES !== "undefined" ? SW5E_LANGUAGES : []),
  ...(typeof SW5E_LANGUAGE_RULES !== "undefined" ? Object.keys(SW5E_LANGUAGE_RULES) : [])
  ])].sort();
 }
 if (isTool) {
  return typeof SW5E_ALL_TOOLS !== "undefined" ? [...SW5E_ALL_TOOLS].sort() : [];
 }
 const catNames = [
  "Light armor", "Medium armor", "Heavy armor", "Shields", "All armor",
  "Simple blasters", "Martial blasters", "All blasters",
  "Simple vibroweapons", "Martial vibroweapons", "All vibroweapons",
  "Simple lightweapons", "Martial lightweapons", "All lightweapons"
 ];
 const weaponNames = (typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : [])
  .filter(e => e.category === "Weapon")
  .map(e => e.name)
  .sort();
 return [...catNames, ...weaponNames];
 };

 const renderPicker = () => {
 pickerHost.replaceChildren();
 const pickerOpts = getPickerOpts();
 if (!pickerOpts.length) return;
 const picker = createSearchablePicker({
  options: pickerOpts,
  value: "",
  selectLabel: "Add",
  placeholder: isLang ? "Search SW5e languages to add" : isTool ? "Search tools & kits to add" : "Search weapon or armor proficiencies to add",
  onSelect: val => addEntry(val),
  getCategory: isTool
  ? (opt => typeof categoryForGrantKind === "function" ? categoryForGrantKind("allTools", opt) : "")
  : (!isLang ? (opt => itemRule(opt) ? humanizeEnum(itemRule(opt).classification || "Weapon") : "Category") : null),
  getPreview: opt => {
  if (isLang) return typeof previewForGrantKind === "function" ? previewForGrantKind("languages", opt) : "";
  if (isTool) return typeof previewForGrantKind === "function" ? previewForGrantKind("allTools", opt) : "";
  const catRule = typeof SW5E_PROFICIENCY_CATEGORY_RULES !== "undefined"
   ? SW5E_PROFICIENCY_CATEGORY_RULES[Object.keys(SW5E_PROFICIENCY_CATEGORY_RULES).find(k => normalizeName(k) === normalizeName(opt))]
   : "";
  return catRule || (typeof previewForChoiceKind === "function" ? previewForChoiceKind("weapon", opt) : "");
  }
 });
 pickerHost.append(picker.element);
 };

 const syncPills = () => {
 pillsWrap.replaceChildren();
 if (!customList.length) {
  appendText(pillsWrap, "span", "No custom entries added yet.").className = "muted";
 } else {
  for (const val of customList) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.append(document.createTextNode(val), createDialogCloseIcon());
  pillsWrap.append(btn);
  btn.className = "pickerChip";
  btn.setAttribute("aria-pressed", "true");
  btn.setAttribute("aria-label", "Remove " + val);
  btn.addEventListener("click", () => {
   customList = customList.filter(x => normalizeName(x) !== normalizeName(val));
   syncPills();
  });
  }
 }
 if (isLang) renderPicker();
 };

 const addEntry = val => {
 const clean = String(val || "").trim();
 if (!clean) return;
 if (!customList.some(x => normalizeName(x) === normalizeName(clean))) {
  customList.push(clean);
  syncPills();
 }
 };

 syncPills();
 if (!isLang) renderPicker();

 const customRow = appendText(body, "div", "");
 customRow.className = "row wrap";
 customRow.style.marginTop = "8px";
 const customIn = document.createElement("input");
 customIn.type = "text";
 customIn.placeholder = isLang ? "Or type a custom language" : isTool ? "Or type a custom tool" : "Or type a custom proficiency";
 customIn.setAttribute("aria-label", customIn.placeholder);
 customIn.style.flex = "1 1 180px";
 const customAddBtn = appendText(customRow, "button", "Add custom");
 customAddBtn.type = "button";
 customAddBtn.addEventListener("click", () => {
 addEntry(customIn.value);
 customIn.value = "";
 });
 customRow.prepend(customIn);

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 update("Updated " + (isLang ? "languages" : isTool ? "tool proficiencies" : "weapon & armor proficiencies"), (nextSess, nextProf) => {
  if (isLang) {
  nextProf.customLanguages = [...customList];
  } else {
  nextProf.customProficiencies = [...otherCustomProfs, ...customList];
  }
 });
 });
 dialog.showModal();
}

function _attachRespecFooterHint(confirmBtn, hintId) {
 return attachInlineDisabledHint(confirmBtn, hintId, { before: confirmBtn });
}

function openChangeSpeciesModalImpl(trigger = null) {
 if (isActorBuildLocked()) return;
 if (!app.character?.profile || !app.character?.session || app.character.profile.isStatblock) return;
 if (typeof SW5E_SPECIES === "undefined") {
 return ensureLazyCatalogs(["species"]).then(() => openChangeSpeciesModalImpl(trigger));
 }
 const { profile, session } = app.character;
 const allSpecies = (typeof SW5E_SPECIES !== "undefined" && Array.isArray(SW5E_SPECIES))
 ? [...SW5E_SPECIES].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
 : [];
 if (!allSpecies.length) return;

 const oldSp = speciesRecord(profile.species);
 const oldParent = String(profile.speciesHalfHumanParent || profile.choices?.halfHumanParent || "").trim();
 const prevAsiTracked = (profile.speciesAsi && typeof profile.speciesAsi === "object" && Object.keys(profile.speciesAsi).length)
 ? { ...profile.speciesAsi }
 : (inferFixedSpeciesAsi(oldSp, oldParent));

 let pickedSpecies = oldSp?.name || allSpecies[0].name;
 let pickedParent = oldParent;
 let pickedSize = session.sizeOverride || "";
 let reallocateAsi = true;
 let asiOptionIndex = 0;
 let asiPicks = {};

 const { dialog, form, body, confirm } = createModalFrame("Change species", trigger, { size: "catalog" });
 dialog.id = "changeSpeciesModal";
 confirm.textContent = "Apply species";
 const setSpeciesHint = _attachRespecFooterHint(confirm, "speciesRespecHint");

 const intro = appendText(body, "p", "Click any species name to preview its traits and ability increases, then click Select. Stale species choices and active effects from the previous species are cleaned up automatically.");
 intro.className = "muted";

 const speciesPickerHost = appendText(body, "div", "");
 speciesPickerHost.className = "respecSection";
 const spLabel = appendText(speciesPickerHost, "h3", "Species");
 spLabel.className = "respecSectionTitle";

 const configHost = appendText(body, "div", "");
 configHost.id = "speciesRespecConfig";
 configHost.className = "respecConfig";

 const formatSpeciesPreview = name => {
 const sp = speciesRecord(name);
 if (!sp) return "";
 const lines = [];
 const meta = [sp.size || "Medium", (sp.speed || 30) + " ft. walk", sp.source || ""].filter(Boolean);
 lines.push("**" + meta.join(" · ") + "**");
 const asiTxt = formatSpeciesAsiSpecSummary(sp, "");
 if (asiTxt) lines.push("**Ability Score Increases:** " + asiTxt);
 if (sp.languagesText) lines.push("**Languages:** " + sp.languagesText);
 const traitNames = (sp.traits || []).map(t => t.name).filter(n => n && !/^languages$/i.test(n));
 if (traitNames.length) lines.push("**Traits:** " + traitNames.join(", "));
 return lines.join("\n\n");
 };

 const spPicker = createSearchablePicker({
 options: allSpecies.map(s => s.name),
 value: pickedSpecies,
 placeholder: "Search species by name or source...",
 getCategory: name => (speciesRecord(name)?.source) || "",
 getPreview: formatSpeciesPreview,
 selectLabel: "Select",
 selectedLabel: "Selected",
 onSelect: name => {
  if (!name) return;
  const changed = normalizeName(name) !== normalizeName(pickedSpecies);
  pickedSpecies = name;
  if (changed) {
  const nextSp = speciesRecord(name);
  if (!hasHalfHumanHeritageSpec(nextSp)) pickedParent = "";
  pickedSize = "";
  asiOptionIndex = 0;
  asiPicks = {};
  }
  renderConfig();
 }
 });
 spPicker.element.dataset.picker = "species";
 speciesPickerHost.append(spPicker.element);

 const renderConfig = () => {
 configHost.replaceChildren();
 const sp = speciesRecord(pickedSpecies);
 if (!sp) {
  confirm.disabled = true;
  setSpeciesHint("Select a species first");
  return;
 }

 const isHeritage = hasHalfHumanHeritageSpec(sp);
 const hh = isHeritage
  ? resolveHalfHumanHeritageSpec(sp, pickedParent)
  : null;

 if (isHeritage) {
  const hhSec = appendText(configHost, "div", "");
  hhSec.className = "respecSection";
  appendText(hhSec, "h3", "Non-human heritage").className = "respecSectionTitle";
  const hhHint = appendText(hhSec, "p", hh?.parentKey
  ? ("Selected heritage: " + hh.parentKey + (hh.inheritedTraitLabel ? " · Inherited trait: " + hh.inheritedTraitLabel : ""))
  : "Choose the non-human parent species to inherit its speed, languages, trait, and ability score increase options.");
  hhHint.className = "muted";

  const parentKeys = Object.keys(sp.halfHumanTableEntries || {}).sort((a, b) => a.localeCompare(b));
  const hhPicker = createSearchablePicker({
  options: parentKeys,
  value: hh?.parentKey || "",
  placeholder: "Search parent species...",
  getPreview: pKey => {
   const rec = resolveHalfHumanHeritageSpec(sp, pKey);
   if (!rec) return "";
   const lines = [];
   if (rec.inheritedTraitLabel) lines.push("**Inherited trait:** " + rec.inheritedTraitLabel);
   lines.push("**Speed:** " + rec.speed + " ft. · **Size:** " + rec.sizeOptions.join(" or "));
   if (rec.languages?.length) lines.push("**Languages:** " + rec.languages.join(", "));
   const asiSum = formatSpeciesAsiSpecSummary(sp, pKey);
   if (asiSum) lines.push("**ASI options:** " + asiSum);
   return lines.join("\n\n");
  },
  selectLabel: "Select",
  selectedLabel: "Selected",
  onSelect: pKey => {
   if (normalizeName(pKey) !== normalizeName(pickedParent)) {
   pickedParent = pKey;
   pickedSize = "";
   asiOptionIndex = 0;
   asiPicks = {};
   }
   renderConfig();
  }
  });
  hhPicker.element.dataset.picker = "halfHumanParent";
  hhSec.append(hhPicker.element);

  if (hh?.parentKey && Array.isArray(hh.sizeOptions) && hh.sizeOptions.length > 1) {
  const szWrap = appendText(hhSec, "div", "");
  szWrap.className = "respecSubRow";
  appendText(szWrap, "strong", "Size choice");
  const curSz = pickedSize && hh.sizeOptions.includes(pickedSize) ? pickedSize : hh.sizeOptions[0];
  pickedSize = curSz;
  const szGroup = createChoiceChipGroup({
   options: hh.sizeOptions,
   selected: [curSz],
   multi: false,
   onToggle: sz => { pickedSize = sz; renderConfig(); }
  });
  szWrap.append(szGroup.element);
  }
 }

 // Species ASI reallocation section
 const asiSec = appendText(configHost, "div", "");
 asiSec.id = "speciesRespecAsiSection";
 asiSec.className = "respecSection";
 const asiToggleRow = appendText(asiSec, "label", "");
 asiToggleRow.className = "respecToggleRow";
 const asiCheck = document.createElement("input");
 asiCheck.type = "checkbox";
 asiCheck.id = "respecSpeciesAsiToggle";
 asiCheck.checked = reallocateAsi;
 asiCheck.addEventListener("change", () => {
  reallocateAsi = asiCheck.checked;
  renderConfig();
 });
 asiToggleRow.append(asiCheck, document.createTextNode(" Reallocate species ability score increases"));

 let asiRes = { bonuses: {}, complete: true, remaining: 0, option: null, options: [] };
 if (reallocateAsi) {
  if (prevAsiTracked && Object.keys(prevAsiTracked).length) {
  const prevParts = Object.entries(prevAsiTracked).map(([ab, v]) => ab + " +" + v);
  appendText(asiSec, "p", "Replacing previous species increases: " + prevParts.join(", ") + ".").className = "muted";
  } else {
  appendText(asiSec, "p", "Previous species increases were not tracked separately; applying the new species increases directly to base ability scores.").className = "muted";
  }

  asiRes = resolveSpeciesAsiAllocation(sp, { halfHumanParent: pickedParent, optionIndex: asiOptionIndex, picks: asiPicks });

  if (asiRes.options.length > 1) {
  const optWrap = appendText(asiSec, "div", "");
  optWrap.className = "respecSubRow";
  appendText(optWrap, "strong", "Ability score increase pattern");
  const optLabels = asiRes.options.map((o, idx) => ({ idx, label: o.label }));
  if (optLabels.length <= 14) {
   const optGroup = createChoiceChipGroup({
   options: optLabels.map(o => o.label),
   selected: [asiRes.option?.label || optLabels[0].label],
   multi: false,
   onToggle: lbl => {
    const found = optLabels.find(o => o.label === lbl);
    if (found && found.idx !== asiOptionIndex) {
    asiOptionIndex = found.idx;
    asiPicks = {};
    renderConfig();
    }
   }
   });
   optWrap.append(optGroup.element);
  } else {
   const optPicker = createSearchablePicker({
   options: optLabels.map(o => o.label),
   value: asiRes.option?.label || optLabels[0].label,
   placeholder: "Filter ASI pattern...",
   onSelect: lbl => {
    const found = optLabels.find(o => o.label === lbl);
    if (found && found.idx !== asiOptionIndex) {
    asiOptionIndex = found.idx;
    asiPicks = {};
    renderConfig();
    }
   }
   });
   optWrap.append(optPicker.element);
  }
  }

  if (asiRes.option) {
  const takenByOther = slotId => {
   const used = new Set();
   for (const sl of asiRes.option.slots) {
   if (sl.id === slotId) continue;
   if (sl.fixed && sl.ability) used.add(sl.ability);
   else if (asiPicks[sl.id]) used.add(asiPicks[sl.id]);
   }
   return used;
  };
  for (const sl of asiRes.option.slots) {
   const slWrap = appendText(asiSec, "div", "");
   slWrap.className = "respecSubRow";
   if (sl.fixed) {
   appendText(slWrap, "span", "Fixed: " + sl.label).className = "muted";
   } else {
   appendText(slWrap, "strong", sl.label);
   const used = takenByOther(sl.id);
   const grp = createChoiceChipGroup({
    options: sl.options,
    selected: asiPicks[sl.id] ? [asiPicks[sl.id]] : [],
    multi: false,
    isDisabled: ab => used.has(ab) ? "Already selected for another species ability increase" : false,
    onToggle: ab => {
    asiPicks = { ...asiPicks, [sl.id]: asiPicks[sl.id] === ab ? "" : ab };
    renderConfig();
    }
   });
   grp.element.dataset.asiSlot = sl.id;
   slWrap.append(grp.element);
   }
  }
  }

  // Live base score preview
  const grid = appendText(asiSec, "div", "");
  grid.className = "respecScoreGrid";
  const prevMap = prevAsiTracked || {};
  const baseMap = profile.baseScores || profile.scores || {};
  for (const ab of abilities) {
  const cur = Number.isFinite(Number(baseMap[ab])) ? Number(baseMap[ab]) : 10;
  const delta = (asiRes.bonuses[ab] || 0) - (prevMap[ab] || 0);
  const nextVal = clamp(cur + delta, 1, 30);
  const cell = appendText(grid, "div", "");
  cell.className = "respecScoreCell" + (delta !== 0 ? " is-changed" : "");
  appendText(cell, "span", ab).className = "respecScoreName";
  const valStr = delta === 0
   ? String(cur)
   : (cur + " → " + nextVal + " (" + (delta > 0 ? "+" + delta : "\u2212" + Math.abs(delta)) + ")");
  appendText(cell, "strong", valStr).className = "respecScoreVal";
  }
 }

 const needsHeritage = isHeritage && !hh?.parentKey;
 const needsAsi = reallocateAsi && !asiRes.complete;
 confirm.disabled = Boolean(needsHeritage || needsAsi);
 if (needsHeritage) {
  setSpeciesHint("Select a non-human parent species first");
 } else if (needsAsi) {
  setSpeciesHint("Assign all remaining species ability score increases");
 } else {
  setSpeciesHint("");
 }
 };

 renderConfig();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 const sp = speciesRecord(pickedSpecies);
 if (!sp) return;
 const asiRes = reallocateAsi
  ? resolveSpeciesAsiAllocation(sp, { halfHumanParent: pickedParent, optionIndex: asiOptionIndex, picks: asiPicks })
  : null;
 if (hasHalfHumanHeritageSpec(sp) && !pickedParent) return;
 if (reallocateAsi && asiRes && !asiRes.complete) return;

 const label = hasHalfHumanHeritageSpec(sp) && pickedParent
  ? ("Changed species to " + sp.name + " (" + pickedParent + ")")
  : ("Changed species to " + sp.name);
 dialog.close();
 update(label, (next, prof) => {
  applySpeciesRespec(prof, next, {
  speciesName: sp.name,
  halfHumanParent: pickedParent,
  halfHumanSize: pickedSize,
  reallocateAsi,
  removePreviousAsi: prevAsiTracked || {},
  newAsi: asiRes ? asiRes.bonuses : null
  });
 });
 });

 dialog.showModal();
}

function openChangeBackgroundModalImpl(trigger = null) {
 if (isActorBuildLocked()) return;
 if (!app.character?.profile || !app.character?.session || app.character.profile.isStatblock) return;
 if (typeof SW5E_BACKGROUNDS === "undefined") {
 return ensureLazyCatalogs(["backgrounds"]).then(() => openChangeBackgroundModalImpl(trigger));
 }
 const { profile, session } = app.character;
 const allBgs = (typeof SW5E_BACKGROUNDS !== "undefined" && Array.isArray(SW5E_BACKGROUNDS))
 ? [...SW5E_BACKGROUNDS].sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")))
 : [];
 if (!allBgs.length) return;

 const prevBgName = String(profile.background || "").trim();
 const prevBgFeats = (session.feats || []).filter(f => {
 const src = String(f?.source || "");
 return (prevBgName && normalizeName(src) === normalizeName(prevBgName)) || /background/i.test(src);
 });

 let pickedBg = prevBgName && allBgs.some(b => normalizeName(b.name) === normalizeName(prevBgName))
 ? allBgs.find(b => normalizeName(b.name) === normalizeName(prevBgName)).name
 : allBgs[0].name;
 let replaceBackgroundFeat = prevBgFeats.length > 0;
 let pickedFeat = "";

 const { dialog, form, body, confirm } = createModalFrame("Change background", trigger, { size: "catalog" });
 dialog.id = "changeBackgroundModal";
 confirm.textContent = "Apply background";
 const setBgHint = _attachRespecFooterHint(confirm, "backgroundRespecHint");

 const intro = appendText(body, "p", "Click any background name to preview its feature, proficiencies, and feat options, then click Select. Switching backgrounds updates the background feature and clears old background tool/language picks.");
 intro.className = "muted";

 const bgPickerHost = appendText(body, "div", "");
 bgPickerHost.className = "respecSection";
 appendText(bgPickerHost, "h3", "Background").className = "respecSectionTitle";

 const configHost = appendText(body, "div", "");
 configHost.id = "backgroundRespecConfig";
 configHost.className = "respecConfig";

 const formatBgPreview = name => {
 const bg = backgroundRecord(name);
 if (!bg) return "";
 const lines = [];
 if (bg.source) lines.push("**" + bg.source + "**");
 if (bg.featureName) lines.push("**Feature — " + bg.featureName + ":** " + (bg.featureText || ""));
 if (bg.skillProficiencies) lines.push("**Skills:** " + bg.skillProficiencies);
 if (bg.toolProficiencies) lines.push("**Tools:** " + bg.toolProficiencies);
 if (bg.languages) lines.push("**Languages:** " + bg.languages);
 const fNames = (bg.featOptions || bg.feats || []).map(x => typeof x === "string" ? x : x.name).filter(Boolean);
 if (fNames.length) lines.push("**Background Feats:** " + fNames.join(", "));
 return lines.join("\n\n");
 };

 const bgPicker = createSearchablePicker({
 options: allBgs.map(b => b.name),
 value: pickedBg,
 placeholder: "Search backgrounds by name or source...",
 getCategory: name => (backgroundRecord(name)?.source) || "",
 getPreview: formatBgPreview,
 selectLabel: "Select",
 selectedLabel: "Selected",
 onSelect: name => {
  if (!name) return;
  if (normalizeName(name) !== normalizeName(pickedBg)) {
  pickedBg = name;
  pickedFeat = "";
  }
  renderConfig();
 }
 });
 bgPicker.element.dataset.picker = "background";
 bgPickerHost.append(bgPicker.element);

 const renderConfig = () => {
 configHost.replaceChildren();
 const bg = backgroundRecord(pickedBg);
 if (!bg) {
  confirm.disabled = true;
  setBgHint("Select a background first");
  return;
 }
 confirm.disabled = false;
 setBgHint("");

 // Feature & choiceSpecs summary
 const featCard = appendText(configHost, "div", "");
 featCard.className = "respecSection";
 appendText(featCard, "h3", bg.name + (bg.featureName ? " · " + bg.featureName : "")).className = "respecSectionTitle";
 if (bg.featureText) {
  const featWrap = appendText(featCard, "div", "");
  featWrap.className = "muted";
  renderFormattedRuleText(featWrap, bg.featureText);
 }
 const specs = typeof backgroundChoiceSpecs === "function" ? backgroundChoiceSpecs(bg) : [];
 if (specs.length) {
  const specSummary = specs.map(s => String(s.label || s.category).replace(/^.*?—\s*/, "") + " (" + s.count + ")").join(" · ");
  appendText(featCard, "p", "Background proficiency choices to pick after applying: " + specSummary + ".").className = "muted";
 }

 // Background feat prompt
 const bgFeatSec = appendText(configHost, "div", "");
 bgFeatSec.id = "backgroundRespecFeatSection";
 bgFeatSec.className = "respecSection";
 appendText(bgFeatSec, "h3", "Background feat").className = "respecSectionTitle";

 if (prevBgFeats.length) {
  const repRow = appendText(bgFeatSec, "label", "");
  repRow.className = "respecToggleRow";
  const repChk = document.createElement("input");
  repChk.type = "checkbox";
  repChk.id = "respecReplaceBgFeat";
  repChk.checked = replaceBackgroundFeat;
  repChk.addEventListener("change", () => {
  replaceBackgroundFeat = repChk.checked;
  renderConfig();
  });
  repRow.append(repChk, document.createTextNode(" Replace previous background feat (" + prevBgFeats.map(f => f.name).join(", ") + ")"));
 }

 const rawFeatList = (bg.featOptions || bg.feats || [])
  .map(x => typeof x === "string" ? x : x.name)
  .filter(Boolean);
 if (rawFeatList.length) {
  appendText(bgFeatSec, "p", "Optional: pick a starting feat from " + bg.name + " now, or leave unselected to pick later from Setup Audit.").className = "muted";
  const existingNonBg = new Set(
  (session.feats || [])
   .filter(f => !(replaceBackgroundFeat && prevBgFeats.includes(f)))
   .map(f => normalizeName(f.name))
  );
  const featGroup = createChoiceChipGroup({
  options: rawFeatList,
  selected: pickedFeat ? [pickedFeat] : [],
  multi: false,
  getPreview: fn => {
   const fr = featRule(fn);
   if (!fr) return "";
   return (fr.prerequisite ? ("**Prerequisite:** " + fr.prerequisite + "\n\n") : "") + (fr.description || "");
  },
  isDisabled: fn => {
   const fr = featRule(fn);
   if (fr && !fr.repeatable && existingNonBg.has(normalizeName(fr.name))) return "Already owned";
   if (fr) {
   const pr = checkFeatPrerequisite(profile, session, fr);
   if (!pr.met) return pr.reason || fr.prerequisite || "Prerequisite not met";
   }
   return false;
  },
  onToggle: fn => {
   pickedFeat = normalizeName(pickedFeat) === normalizeName(fn) ? "" : fn;
   renderConfig();
  }
  });
  featGroup.element.dataset.picker = "backgroundFeat";
  bgFeatSec.append(featGroup.element);
 }
 };

 renderConfig();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 const bg = backgroundRecord(pickedBg);
 if (!bg) return;
 const chosenFeat = pickedFeat;
 dialog.close();
 update("Changed background to " + bg.name, (next, prof) => {
  applyBackgroundRespec(prof, next, {
  backgroundName: bg.name,
  replaceBackgroundFeat,
  newBackgroundFeat: chosenFeat
  });
 });
 });

 dialog.showModal();
}

function openEditClassesModalImpl(trigger = null) {
 if (isActorBuildLocked()) return;
 if (!app?.character || app.character.profile?.isStatblock) return;
 if (typeof SW5E_CLASSES === "undefined") {
  return ensureLazyCatalogs(["classes"]).then(() => openEditClassesModalImpl(trigger));
 }
 const { profile, session } = app.character;
 const initialClasses = (characterClasses(profile, session)).map(c => ({
 name: c.name,
 levels: Math.max(1, Number(c.levels) || 1),
 archetype: c.archetype || "",
 hitDie: Number(c.hitDie || c.record?.hitDie) || 8,
 isStarting: Boolean(c.isStarting)
 }));
 if (!initialClasses.length) return;

 const draftClasses = initialClasses.map(c => ({ ...c }));
 let recalculateHp = true;
 let showAddPicker = false;
 let showSwapSinglePicker = false;

 const allClasses = (typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES) ? SW5E_CLASSES : [])
 .slice()
 .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));

 const _formatClassPreview = (clsName) => {
 const rec = classRecord(clsName);
 if (!rec) return "";
 const lines = [
  "Hit Die: d" + (rec.hitDie || 8),
  rec.savingThrows?.length ? ("Starting Saves: " + rec.savingThrows.join(", ")) : "",
  rec.multiclassPrerequisites?.length
  ? ("Multiclass Prerequisite: " + formatMulticlassPrerequisites(rec))
  : "",
  rec.multiclassProficiencies?.length ? ("Multiclass Proficiencies: " + rec.multiclassProficiencies.join(", ")) : "",
  rec.summary || ""
 ].filter(Boolean);
 return lines.join("\n");
 };

 const _isChanged = () => {
 if (draftClasses.length !== initialClasses.length) return true;
 for (let i = 0; i < draftClasses.length; i++) {
  const a = draftClasses[i];
  const b = initialClasses[i];
  if (normalizeName(a.name) !== normalizeName(b.name) || a.levels !== b.levels || Boolean(a.isStarting) !== Boolean(b.isStarting)) {
  return true;
  }
 }
 return false;
 };

 const _formatHdSummary = (clsList) => {
 const map = new Map();
 for (const c of clsList) {
  const rec = classRecord(c.name);
  const hd = Number(c.hitDie || rec?.hitDie) || 8;
  map.set(hd, (map.get(hd) || 0) + (Number(c.levels) || 1));
 }
 return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([hd, n]) => n + "d" + hd).join(" + ");
 };

 const { dialog, form, body, confirm } = createModalFrame("Edit Classes & Multiclass", trigger, { size: "reading" });
 dialog.id = "editClassesModal";
 const setClassesHint = _attachRespecFooterHint(confirm, "editClassesHint");
 confirm.textContent = "Apply class changes";

 const contentHost = appendText(body, "div", "");
 contentHost.className = "respecConfig";

 const renderModalBody = () => {
 contentHost.replaceChildren();
 const totalLvl = draftClasses.reduce((s, c) => s + c.levels, 0);

 // 1. Active classes section
 const activeSec = appendText(contentHost, "section", "");
 activeSec.className = "respecSection";
 const activeHead = appendText(activeSec, "div", "");
 activeHead.className = "respecHeaderGroup";
 appendText(activeHead, "h3", "Classes").className = "respecSectionTitle";
 appendText(activeHead, "span", "Total Level " + totalLvl + " / 20").className = "muted";

 const rowsWrap = appendText(activeSec, "div", "");
 rowsWrap.className = "respecClassList";

 for (let i = 0; i < draftClasses.length; i++) {
  const c = draftClasses[i];
  const row = appendText(rowsWrap, "div", "");
  row.className = "respecClassRow";
  row.dataset.className = c.name;

  const info = appendText(row, "div", "");
  info.className = "respecClassInfo";
  const titleLine = appendText(info, "div", "");
  titleLine.className = "respecClassTitleLine";
  appendText(titleLine, "strong", c.name);
  appendText(titleLine, "span", "d" + (c.hitDie || 8)).className = "muted";
  if (c.isStarting) {
  appendText(titleLine, "span", "Starting").className = "respecStartingPill";
  } else {
  appendText(titleLine, "span", "Multiclass").className = "muted";
  }
  if (c.archetype) {
  const unlockLvl = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(c.name) : 3;
  const archMsg = c.levels < unlockLvl ? (c.archetype + " (will clear below L" + unlockLvl + ")") : c.archetype;
  appendText(info, "div", archMsg).className = "muted respecClassSub";
  }

  const controls = appendText(row, "div", "");
  controls.className = "respecClassControls";

  const stepper = appendText(controls, "div", "");
  stepper.className = "respecLevelStepper";
  const decBtn = appendText(stepper, "button", "−");
  decBtn.type = "button";
  decBtn.setAttribute("aria-label", "Decrease " + c.name + " level");
  decBtn.dataset.levelDec = c.name;
  decBtn.disabled = c.levels <= 1;
  decBtn.addEventListener("click", () => {
  if (c.levels > 1) {
   c.levels -= 1;
   renderModalBody();
  }
  });

  const lvlVal = appendText(stepper, "span", "L" + c.levels);
  lvlVal.className = "respecLevelReadout";

  const incBtn = appendText(stepper, "button", "+");
  incBtn.type = "button";
  incBtn.setAttribute("aria-label", "Increase " + c.name + " level");
  incBtn.dataset.levelInc = c.name;
  incBtn.disabled = totalLvl >= 20;
  incBtn.addEventListener("click", () => {
  if (totalLvl < 20) {
   c.levels += 1;
   renderModalBody();
  }
  });

  if (draftClasses.length > 1) {
  if (!c.isStarting) {
   const startBtn = appendText(controls, "button", "Make starting");
   startBtn.type = "button";
   startBtn.dataset.makeStarting = c.name;
   startBtn.addEventListener("click", () => {
   for (const entry of draftClasses) entry.isStarting = false;
   c.isStarting = true;
   const moved = draftClasses.splice(i, 1)[0];
   draftClasses.unshift(moved);
   renderModalBody();
   });
  }
  const remBtn = appendText(controls, "button", "Remove");
  remBtn.type = "button";
  remBtn.className = "danger";
  remBtn.dataset.removeClass = c.name;
  remBtn.addEventListener("click", () => {
   const wasStarting = c.isStarting;
   draftClasses.splice(i, 1);
   if (wasStarting && draftClasses.length) {
   draftClasses[0].isStarting = true;
   }
   renderModalBody();
  });
  } else {
  const swapBtn = appendText(controls, "button", showSwapSinglePicker ? "Cancel swap" : "Swap class");
  swapBtn.type = "button";
  swapBtn.id = "respecSwapSingleClassBtn";
  swapBtn.addEventListener("click", () => {
   showSwapSinglePicker = !showSwapSinglePicker;
   if (showSwapSinglePicker) showAddPicker = false;
   renderModalBody();
  });
  }
 }

 // Inline single-class swap picker (click-to-inspect chips)
 if (draftClasses.length === 1 && showSwapSinglePicker) {
  const swapWrap = appendText(activeSec, "div", "");
  swapWrap.className = "respecSubRow";
  appendText(swapWrap, "p", "Choose a replacement class (existing level " + draftClasses[0].levels + " is preserved; archetype resets if changed).").className = "muted";
  const swapGroup = createChoiceChipGroup({
  options: allClasses.map(c => c.name),
  selected: [draftClasses[0].name],
  multi: false,
  getPreview: _formatClassPreview,
  onToggle: pickedName => {
   const rec = classRecord(pickedName);
   if (!rec) return;
   if (normalizeName(rec.name) !== normalizeName(draftClasses[0].name)) {
   draftClasses[0] = {
    name: rec.name,
    levels: draftClasses[0].levels,
    archetype: "",
    hitDie: Number(rec.hitDie) || 8,
    isStarting: true
   };
   }
   showSwapSinglePicker = false;
   renderModalBody();
  }
  });
  swapGroup.element.dataset.picker = "swapSingleClass";
  swapWrap.append(swapGroup.element);
 }

 // 2. Add multiclass section
 const ownedNorms = new Set(draftClasses.map(c => normalizeName(c.name)));
 const remainingClasses = allClasses.filter(c => !ownedNorms.has(normalizeName(c.name)));
 if (remainingClasses.length) {
  const addSec = appendText(contentHost, "section", "");
  addSec.className = "respecSection";
  const addHead = appendText(addSec, "div", "");
  addHead.className = "respecHeaderGroup";
  appendText(addHead, "h3", "Multiclass").className = "respecSectionTitle";
  const addToggle = appendText(addHead, "button", showAddPicker ? "Hide class picker" : "+ Add multiclass");
  addToggle.type = "button";
  addToggle.id = "respecAddMulticlassToggle";
  addToggle.disabled = totalLvl >= 20;
  addToggle.addEventListener("click", () => {
  showAddPicker = !showAddPicker;
  if (showAddPicker) showSwapSinglePicker = false;
  renderModalBody();
  });

  if (totalLvl >= 20) {
  appendText(addSec, "p", "Character is at Level 20. Lower a class level above before adding a new multiclass.").className = "muted";
  } else if (showAddPicker) {
  const mcGroup = createChoiceChipGroup({
   options: remainingClasses.map(c => c.name),
   selected: [],
   multi: false,
   getPreview: _formatClassPreview,
   onToggle: pickedName => {
   const rec = classRecord(pickedName);
   if (!rec || totalLvl >= 20) return;
   draftClasses.push({
    name: rec.name,
    levels: 1,
    archetype: "",
    hitDie: Number(rec.hitDie) || 8,
    isStarting: false
   });
   showAddPicker = false;
   renderModalBody();
   }
  });
  mcGroup.element.dataset.picker = "addMulticlass";
  addSec.append(mcGroup.element);
  }
 }

 // 3. HP Recalculation & Live Build Preview
 const prevSec = appendText(contentHost, "section", "");
 prevSec.className = "respecSection";
 appendText(prevSec, "h3", "Hit Points & Build Preview").className = "respecSectionTitle";

 const hpRow = appendText(prevSec, "label", "");
 hpRow.className = "respecToggleRow";
 const hpChk = document.createElement("input");
 hpChk.type = "checkbox";
 hpChk.id = "respecRecalcHpToggle";
 hpChk.checked = recalculateHp;
 hpChk.addEventListener("change", () => {
  recalculateHp = hpChk.checked;
  renderModalBody();
 });
 hpRow.append(hpChk, document.createTextNode("Recalculate Hit Points from class Hit Dice (max at 1st level, average after)"));

 // Simulate preview on cloned character
 const simProf = structuredClone(profile);
 const simSess = structuredClone(session);
 const simRes = applyClassRespec(simProf, simSess, { classes: draftClasses, recalculateHp });
 const maxHpBefore = hitPointMaximum(profile, session);
 const maxHpAfter = simRes.ok ? simRes.maxHpAfter : maxHpBefore;
 const prevLevel = Number(profile.level) || 1;
 const hdBefore = _formatHdSummary(initialClasses);
 const hdAfter = _formatHdSummary(draftClasses);
 const startBeforeRec = classRecord(initialClasses[0]?.name);
 const startAfterRec = classRecord(draftClasses.find(c => c.isStarting)?.name || draftClasses[0]?.name);
 const savesBefore = (startBeforeRec?.savingThrows || []).join(", ") || "—";
 const savesAfter = (startAfterRec?.savingThrows || []).join(", ") || "—";

 const grid = appendText(prevSec, "div", "");
 grid.className = "respecScoreGrid respecBuildPreviewGrid";
 const addCell = (label, before, after) => {
  const changed = String(before) !== String(after);
  const cell = appendText(grid, "div", "");
  cell.className = "respecScoreCell" + (changed ? " is-changed" : "");
  appendText(cell, "span", label).className = "respecScoreName";
  appendText(cell, "strong", changed ? (before + " → " + after) : String(after)).className = "respecScoreVal";
 };
 addCell("Total Level", "L" + prevLevel, "L" + totalLvl);
 addCell("Max HP", maxHpBefore, maxHpAfter);
 addCell("Hit Dice", hdBefore, hdAfter);
 addCell("Starting Saves", savesBefore, savesAfter);

 // Non-blocking Ch. 6 multiclass prerequisite note when multiclassed
 if (draftClasses.length > 1) {
  const unmet = [];
  for (const c of draftClasses) {
  const chk = checkClassMulticlassPrerequisite(profile, session, c.name);
  if (!chk.met) unmet.push(c.name + " (" + chk.unmetText + ")");
  }
  if (unmet.length) {
  appendText(prevSec, "p", "Player's Handbook Ch. 6 note — unmet multiclass prerequisites: " + unmet.join("; ") + ".").className = "muted";
  }
 }

 const changed = _isChanged();
 confirm.disabled = !changed || !simRes.ok;
 if (confirm.disabled) {
  setClassesHint(!changed ? "No class changes to apply" : (simRes.reason || "Invalid class configuration"));
 } else {
  setClassesHint("");
 }
 };

 renderModalBody();

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 if (!_isChanged()) return;
 const snapshotClasses = draftClasses.map(c => ({ ...c }));
 const summary = snapshotClasses.length > 1
  ? snapshotClasses.map(c => c.name + " " + c.levels).join(" / ")
  : (snapshotClasses[0].name + " " + snapshotClasses[0].levels);
 dialog.close();
 update("Updated classes to " + summary, (next, prof) => {
  applyClassRespec(prof, next, { classes: snapshotClasses, recalculateHp });
 });
 });

 dialog.showModal();
}

function openEditSkillsModalImpl(trigger = null) {
 if (isActorBuildLocked()) return;
 if (!app?.character) return;
 const { profile, session } = app.character;
 const baseTraining = effectiveTraining(profile, { ...session, skillOverrides: {} });
 const draft = { ...(session.skillOverrides || {}) };
 const { dialog, form, body, confirm } = createModalFrame("Edit Skill Proficiencies", trigger, { size: "reading" });
 confirm.textContent = "Save skills";

 appendText(body, "p", "Adjust any skill's proficiency rank (None, ½ Half, P Proficient, E Expertise). Overrides update your Skills tab, passive scores, and math popovers live.").className = "muted";

 const list = appendText(body, "div", "");
 list.className = "profList";

 const skillNames = Object.keys(skills).sort();
 const ranks = [
 [0, "None"],
 [0.5, "½"],
 [1, "P"],
 [2, "E"]
 ];

 const renderRows = () => {
 list.replaceChildren();
 for (const sk of skillNames) {
  const row = appendText(list, "div", "");
  row.className = "profRow skillEditRow";
  const left = appendText(row, "div", "");
  left.className = "skillEditInfo";
  const titleLine = appendText(left, "div", "");
  const linkEl = appendText(titleLine, "button", sk);
  if (linkEl.tagName === "BUTTON") {
  linkEl.type = "button";
  linkEl.className = "ruleLink";
  linkEl.addEventListener("click", () => {
   const ruleTxt = (typeof SW5E_SKILL_RULES !== "undefined" && SW5E_SKILL_RULES[sk]) || "";
   showInfo(sk, [["Kind", "Skill"], ["Ability", skills[sk] || ""], ["Source", "Player's Handbook"]], ruleTxt, { push: false, navKey: "skill:" + normalizeName(sk), readOnly: true });
  });
  }
  appendText(titleLine, "small", " (" + skills[sk] + ")").className = "muted";
  const sumTxt = skillSummaryLine(sk, { includeAbility: false });
  if (sumTxt) appendText(left, "span", sumTxt).className = "pickerRowSub";

  const curVal = draft[sk] !== undefined ? draft[sk] : (baseTraining[sk] || 0);
  const grp = appendText(row, "div", "");
  grp.className = "directChips skillRankChips";
  for (const [val, lbl] of ranks) {
  const b = appendText(grp, "button", lbl);
  b.type = "button";
  b.className = "pickerChip";
  b.setAttribute("aria-pressed", String(curVal === val));
  b.setAttribute("aria-label", sk + ": " + (lbl === "None" ? "Not proficient" : lbl === "½" ? "Half proficient" : lbl === "P" ? "Proficient" : "Expertise"));
  b.addEventListener("click", () => {
   if (val === (baseTraining[sk] || 0)) delete draft[sk];
   else draft[sk] = val;
   renderRows();
  });
  }
 }
 };
 renderRows();

 const footer = form.querySelector("footer");
 const resetBtn = appendText(footer, "button", "Reset overrides");
 resetBtn.type = "button";
 resetBtn.className = "danger";
 resetBtn.addEventListener("click", () => {
 for (const k of Object.keys(draft)) delete draft[k];
 renderRows();
 });

 form.addEventListener("submit", ev => {
 ev.preventDefault();
 dialog.close();
 update("Updated skill proficiencies", nextSess => {
  nextSess.skillOverrides = { ...draft };
 });
 });
 dialog.showModal();
}

// --- End Binder Edit Modals ---

function showWeaponMathPopoverImpl(trigger, name, stats, profile, session, item = null, opts = null) {
const model = buildWeaponBreakdownModel(profile, session, item, stats, {
name,
phase: opts?.phase || "action",
grantedBy: opts?.grantedBy || null
});
if (!model) return;
const wRule = model.wRule;
const isConjuredPop = model.isConjured;
const hasPropsSection = Boolean(
(model.properties?.list?.length && (typeof buildPropertyChips === "function" || typeof ensureCollectionsLoaded === "function")) ||
model.properties?.illumination ||
model.properties?.luminousSuppressed ||
(model.properties?.outcomes?.length) ||
model.properties?.concentrationOutcome
);
const hasDoubleRollSection = Array.isArray(stats?.doubleRollTriggers) && stats.doubleRollTriggers.length > 0;
const extraContent = (hasDoubleRollSection || hasPropsSection)
? (pop => {
if (hasDoubleRollSection) _renderWeaponDoubleRollTriggers(pop, stats, profile, session);
if (hasPropsSection) _renderWeaponPropertiesSection(pop, model, stats);
})
: null;
const popActions = wRule
? [{
label: isConjuredPop ? "Full source rules" : "Full weapon rules",
cls: "fullRulesBtn",
onClick: () => isConjuredPop
? _openConjuredWeaponSource(wRule, name, stats, trigger, profile, session)
: _openItemInfoLazy(item?.name || wRule.name || name, item)
}]
: [];
const _ps = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null, _ph = _ps?.hostAdapter, isUn = !item && normalizeName(name) === "unarmed strike", popOvKey = item ? (item.id || item.name) : (isUn ? "unarmed" : ""), popOvLabel = item ? item.name : (isUn ? "Unarmed strike" : name);
if (session && !profile?.isStatblock) {
if ((!_ps || _ph?.allowMutation !== false) && item?.id && !isConjuredPop) {
const mEq = (m, fn) => { const r = () => update(m, nx => { const t = (nx.equipped || []).find(e => e.id === item.id); if (t) fn(t); }); return _ps && typeof withPlaySurfaceContext === "function" ? withPlaySurfaceContext(_ps, r) : r(); };
if (stats.canGripTwoHands) popActions.push({ label: "Grip: " + (stats.useTwoHands ? "2H" : "1H"), cls: "swPropChip", onClick: () => mEq("Switched " + item.name + " grip", t => { t.twoHanded = !stats.useTwoHands; }) });
if (stats.canChooseStrDex || stats.finesse) { const na = stats.ability === "Strength" ? "Dexterity" : "Strength"; popActions.push({ label: "Ability: " + stats.ability, cls: "swPropChip", onClick: () => mEq("Switched " + item.name + " ability", t => { t.useAbility = na; }) }); }
}
if ((!_ps || _ph?.allowStatOverride) && popOvKey) popActions.push({ label: stats.hasManualOverride ? "Override *" : "Override", cls: "swPropChip" + (stats.hasManualOverride ? " is-adjusted" : ""), onClick: () => openElementOverrideDialog("weapon", popOvKey, popOvLabel, trigger) });
}
const factRows = _buildWeaponBreakdownFactRows(model, profile, session);
if (opts?.offhandAttacksMax > 1) {
const srcList = Array.isArray(opts.offhandExtraAttackSources) && opts.offhandExtraAttackSources.length
? (" (" + opts.offhandExtraAttackSources.join(", ") + ")")
: "";
factRows.push(["Bonus Attacks", opts.offhandAttacksMax + " attacks" + srcList]);
}
showMathPopover(trigger, name + " calculation", factRows, model.notes.join(" · "), popActions, model.formulas, extraContent);
}

/* Shared Statblock & Companion Attack Math Popover (Pass 5R.69b PC-parity) */

function renderCastChooserImpl() {
 if (!castDraft) return;
 const adapter = resolveCastActorAdapter(castDraft?.actorAdapter || castDraft?.companionActor);
 const resolvedActor = adapter.getActor();
 if (!resolvedActor || !resolvedActor.profile) return;
 const {profile, session} = resolvedActor;
 const title = getElementById("castTitle");
 const body = getElementById("castBody");
 const {kind, powerType = "", role, powerName, stage: rawStage} = castDraft;
 const stage = rawStage === "roles" ? "list" : rawStage;
 if (stage === "list" && !castDraft.role) castDraft.role = "All powers";
 const activeRole = castDraft.role || "All powers";
 const dialogEl = getElementById("castDialog");
 if (dialogEl) {
 dialogEl.dataset.stage = stage;
 delete dialogEl.dataset.autoSkipped;
 if (stage === "list") delete dialogEl.dataset.weaponAttackPower;
 }
 const hasSharedBreadcrumbs = typeof createStepBreadcrumbs === "function";
 const timingShort = { Action: "Action", BonusAction: "Bonus Action", Reaction: "Reaction", Special: "Special" }[kind] || "";
 const rolesHeading = powerType
 ? ("Cast a " + powerType + " Power" + (timingShort ? " · " + timingShort : ""))
 : (powerCastContexts[kind] || "Cast a power");
 title.textContent = (stage === "options" || stage === "resolved") ? powerName : rolesHeading;
 body.replaceChildren();
 const breadcrumbsHost = appendText(body, "div", "");
 breadcrumbsHost.className = "castBreadcrumbsHost";
 breadcrumbsHost.hidden = true;
 const navigateCastStep = (targetStep) => {
 if (!castDraft || !targetStep) return;
 if (typeof castDraft._saveStepNavigate === "function") {
 castDraft._saveStepNavigate(targetStep);
 return;
 }
 if (dialogEl) delete dialogEl.dataset.saveStep;
 if (targetStep === "list" || targetStep === "roles") {
 castDraft.stage = "list";
 castDraft.disableAutoSkip = false;
 renderCastChooser();
 } else if (targetStep === "configure") {
 castDraft.stage = "options";
 castDraft.disableAutoSkip = true;
 renderCastChooser();
 }
 };
 if (stage === "list" || stage === "options") {
 castDraft._saveStepNavigate = null;
 if (dialogEl) delete dialogEl.dataset.saveStep;
 }
 const mountCastBreadcrumbs = (flow) => {
 breadcrumbsHost.replaceChildren();
 if (!hasSharedBreadcrumbs || !flow || !Array.isArray(flow.breadcrumbs) || !flow.breadcrumbs.length) {
 breadcrumbsHost.hidden = true;
 return;
 }
 const nav = createStepBreadcrumbs(flow.breadcrumbs, {
 id: "castBreadcrumbs",
 className: "castBreadcrumbs",
 ariaLabel: "Cast power steps",
 showBack: flow.showBack,
 onBack: () => navigateCastStep(flow.backTarget),
 onSelect: stepId => navigateCastStep(stepId)
 });
 breadcrumbsHost.append(nav);
 breadcrumbsHost.hidden = false;
 };
 const records = filteredCastPowers(profile, kind, session, powerType);
 const renderCastPoolStatus = () => {
 const cStats = castingStats(profile, session);
 if (!cStats) return;
 const showForce = (!powerType || powerType === "Force") && cStats.hasForce;
 const showTech = (!powerType || powerType === "Tech") && cStats.hasTech;
 const concs = activeConcentrations(session);
 if (!showForce && !showTech && !concs.length) return;
 const strip = appendText(body, "div", "");
 strip.className = "castStatusStrip";
 const pAtkDice = resolveActivePowerAttackBonusDice(profile, session).dice;
 const fmtPowHit = val => (pAtkDice.length)
 ? formatToHitDisplay(val, pAtkDice)
 : signed(val);
 if (showForce) {
 const focusRes = (cStats.forceUsesFocusPoints)
 ? characterResources(profile, session).find(r => r.id === "focus")
 : null;
 const fHit = fmtPowHit(cStats.forceAttack) + " to hit";
 const fBits = cStats.forceUsesFocusPoints && focusRes
 ? [focusRes.value + "/" + focusRes.max + " Focus Points", "DC " + cStats.forceDC, fHit]
 : cStats.forceMax > 0
 ? [cStats.forceRemaining + "/" + cStats.forceMax + " Force Points" + (cStats.tempForce ? " (+" + cStats.tempForce + " temp)" : ""), "DC " + cStats.forceDC, fHit]
 : ["Innate Forcecasting", "DC " + cStats.forceDC, fHit];
 const badge = appendText(strip, "span", fBits.join(" · "));
 badge.className = "sbCastPoolBadge is-force";
 }
 if (showTech) {
 const tHit = fmtPowHit(cStats.techAttack) + " to hit";
 const tBits = cStats.techMax > 0
 ? [cStats.techRemaining + "/" + cStats.techMax + " Tech Points" + (cStats.tempTech ? " (+" + cStats.tempTech + " temp)" : ""), "DC " + cStats.techDC, tHit]
 : ["Innate Techcasting", "DC " + cStats.techDC, tHit];
 const badge = appendText(strip, "span", tBits.join(" · "));
 badge.className = "sbCastPoolBadge is-tech";
 }
 if (concs.length) {
 const concBar = appendText(strip, "div", "");
 concBar.className = "sbCastConcBar";
 appendText(concBar, "span", "Concentrating: " + concs.join(" & ")).className = "sbCastConcLabel";
 const endBtn = appendText(concBar, "button", "End");
 endBtn.type = "button";
 endBtn.className = "sbResetBtn";
 endBtn.addEventListener("click", () => {
 if (adapter.onEndConcentration) {
 adapter.onEndConcentration();
 } else if (adapter.update) {
 let _onEndSummary = "";
 adapter.update("Ended concentration", (next, prof) => {
 const res = endConcentration(next, "", { reason: "end", profile: prof || adapter.profile || null });
 const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
 if (sums.length) _onEndSummary = sums.join(" · ");
 });
 if (_onEndSummary && typeof notice !== "undefined") {
 notice = "Ended concentration — " + _onEndSummary;
 _syncFeedbackToast(notice);
 }
 }
 renderCastChooser();
 });
 }
 };
 const renderGmLeveledCastAdvisory = (container = body) => {
 const econ = typeof adapter.getTurnEconomy === "function" ? adapter.getTurnEconomy() : null;
 if (!econ || !econ.actionPowerRestrictedToAtWill) return null;
 const pill = appendText(
 container,
 "div",
 "Leveled power cast this turn — SW5e RAW limits further Action or Bonus Action casts to At-Will (non-blocking GM override)."
 );
 pill.id = "castLeveledTurnAdvisory";
 pill.className = "gmCastLeveledAdvisory castPreControl";
 pill.setAttribute("role", "status");
 pill.setAttribute("data-gm-leveled-cast-advisory", "true");
 return pill;
 };
 if (stage === "list") {
 mountCastBreadcrumbs(buildCastDialogFlowModel(profile, session, null, { stage: "list", role: activeRole, kind, powerType }));
 renderCastPoolStatus();
 renderGmLeveledCastAdvisory(body);
 if (!records.length) {
 appendText(body, "p", "No powers match this timing.").className = "muted";
 } else {
 const roleCounts = POWER_ROLES
 .map(r => ({ role: r, count: records.filter(p => powerRolesOf(p).includes(r)).length }))
 .filter(entry => entry.count > 0);
 const effectiveRole = (activeRole === "All powers" || roleCounts.some(e => e.role === activeRole)) ? activeRole : "All powers";
 castDraft.role = effectiveRole;
 if (roleCounts.length > 0) {
 const filterBar = appendText(body, "div", "");
 filterBar.className = "castRoleFilterBar";
 filterBar.setAttribute("role", "group");
 filterBar.setAttribute("aria-label", "Filter powers by role");
 const chips = [{ role: "All powers", count: records.length }, ...roleCounts];
 for (const entry of chips) {
 const btn = document.createElement("button");
 btn.type = "button";
 btn.className = "castRoleChip";
 btn.dataset.castRole = entry.role;
 btn.setAttribute("aria-pressed", String(entry.role === effectiveRole));
 appendText(btn, "span", entry.role);
 const cnt = appendText(btn, "span", String(entry.count));
 cnt.className = "castRoleChipCount";
 filterBar.appendChild(btn);
 }
 }
 const list = appendText(body, "div", "");
 list.className = "castSpellList";
 const subset = records.filter(p => effectiveRole === "All powers" || powerRolesOf(p).includes(effectiveRole));
 const isSb = Boolean(isStatblockProfile(profile));
 const innateInfo = (isSb)
 ? statblockInnateCastingUses(profile, session)
 : null;
 const cStats = castingStats(profile, session);
 let currentLvl = -1;
 for (const p of subset) {
 if (p.level !== currentLvl) {
 currentLvl = p.level;
 const poolMaxForType = cStats ? (p.type === "Tech" ? cStats.techMax : cStats.forceMax) : 0;
 const lvlHead = currentLvl
 ? (poolMaxForType > 0 ? ("Level " + currentLvl + " (" + powerPointCost(currentLvl) + " points)") : ("Level " + currentLvl + " (Innate)"))
 : "At-will";
 appendText(list, "h3", lvlHead);
 }
 const row = appendText(list, "div", "");
 row.className = "castSpellRow";
 const mainCol = appendText(row, "div", "");
 mainCol.className = "castSpellRowMain";
 const head = appendText(mainCol, "div", "");
 head.className = "castSpellRowHead";
 let titleEl;
 const maybeLink = createRuleLink(p.name, { kind: "power", name: p.name }, { profile, session });
  if (maybeLink && maybeLink.nodeType === 1) {
   titleEl = maybeLink;
   titleEl.className = "ruleLink castSpellRowTitle";
  }
 if (!titleEl) {
  titleEl = appendText(head, "span", p.name);
  titleEl.className = "castSpellRowTitle";
 }
 const schoolKey = resolvePowerSchoolIconKey(p);
 if (schoolKey) {
 prependUiIcon(titleEl, schoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
 }
 if (titleEl.parentNode !== head) head.appendChild(titleEl);
 if (p.concentration) {
 const mark = appendText(head, "span", "C");
 mark.className = "spellProperty castMark is-concentration";
 mark.setAttribute("aria-label", "Concentration");
 }
 const pKey = normalizeName(p.name);
 const innateEntry = innateInfo?.byName?.get(pKey) || null;
 const isInnateAtWill = Boolean(innateInfo?.atWillSet?.has(pKey));
 const compactSum = formatPowerCompactSummary(p, null, profile, session);
 const qTag = (kind === "BonusAction" && p.castingPeriod === "Action" && p.type === "Force") ? "Quickened (+2)" : "";
 const innateTag = innateEntry
 ? (innateEntry.remaining + "/" + innateEntry.max + " innate" + (innateEntry.remaining <= 0 ? " · spent" : ""))
 : (isInnateAtWill ? "Innate" : "");
 const metaParts = [p.type, qTag, innateTag, compactSum].filter(Boolean);
 if (metaParts.length) {
 appendText(mainCol, "div", metaParts.join(" · ")).className = "castSpellRowMeta";
 }
 const castBtn = document.createElement("button");
 castBtn.type = "button";
 castBtn.className = "swActionUseBtn";
 castBtn.dataset.castChoose = p.name;
 castBtn.textContent = "Cast";
 castBtn.setAttribute("aria-label", "Cast " + p.name);
 row.appendChild(castBtn);
 }
 }
 } else {
 const power = knownPowerRecords(profile, "", session).find(p => normalizeName(p.name) === normalizeName(powerName)) || powerRule(powerName);
 if (!power) return;
 if (dialogEl) delete dialogEl.dataset.weaponAttackPower;
 if (power?.combat?.delivery === "weapon_attack" && !adapter.combatantId) {
  if (typeof buildWeaponAttackPowerFlowModel !== "function") {
   ensureTurnEconomyLoaded().then(() => {
    if (castDraft && getElementById("castDialog")?.open) renderCastChooserImpl();
   }).catch(() => {});
   return;
  }
  if (typeof buildWeaponAttackPowerFlowModel === "function") {
   return renderWeaponAttackCastFlowImpl({
    adapter, profile, session, power, title, body, dialogEl,
    kind, powerType, role, stage, mountCastBreadcrumbs, navigateCastStep
   });
  }
 }
 const casting = castingStats(profile, session);
 const metaEl = appendText(body, "p", "");
 metaEl.className = "muted castMetaLine";
 const selSchoolKey = resolvePowerSchoolIconKey(power);
 const renderCastMetaLine = (extDurInfo = null) => {
 const durText = extDurInfo?.extended
 ? (extDurInfo.duration + " (Extended)")
 : power.duration;
 const metaLine = [
 power.type + (power.alignment ? " · " + power.alignment : ""),
 power.castingPeriodText,
 power.range,
 (power.concentration ? "Concentration, " : "") + durText
 ].filter(Boolean).join(" · ");
 metaEl.replaceChildren(document.createTextNode(metaLine));
 if (selSchoolKey) {
 prependUiIcon(metaEl, selSchoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
 }
 };
 renderCastMetaLine(null);
 const isReadiedRelease = Boolean(castDraft?.readiedRelease);
 const isPowerPreSpent = Boolean(castDraft?.powerPreSpent || isReadiedRelease);
 const skipTurnSlotSpend = Boolean(castDraft?.skipTurnSlotSpend || isReadiedRelease);
 const lockedLevel = (castDraft && Number.isFinite(Number(castDraft.lockedLevel))) ? Math.max(0, Math.trunc(Number(castDraft.lockedLevel))) : null;
 const controlsTop = appendText(body, "div", "");
 controlsTop.className = "castControlsTop";
 if (isReadiedRelease) {
 const rrNotice = appendText(controlsTop, "div", "Readied release · pre-spent" + (castDraft.readiedTrigger ? (" — Trigger: " + castDraft.readiedTrigger) : "") + " (Reaction spent; no additional Action or power points deducted)");
 rrNotice.id = "castReadiedReleaseNotice";
 rrNotice.className = "auditCard is-missing castPreControl";
 rrNotice.setAttribute("role", "status");
 rrNotice.dataset.castReadiedRelease = "true";
 }
 const castModes = powerCastingModes(power);
 let selectedCastingModeId = castModes.length
 ? (kind === "Special" && castModes.find(m => isLongerCastingPeriod(m))
 ? castModes.find(m => isLongerCastingPeriod(m)).id
 : castModes[0].id)
 : "";
 const activeBaseCastingPeriod = () => {
 const tInfo = describePowerCastingTiming(power, selectedCastingModeId);
 return tInfo.effectiveCastingPeriod || String(power.castingPeriod || "");
 };
 const castTimingHost = appendText(body, "div", "");
 castTimingHost.className = "castTimingHost castPreControl";
 let syncCastDisabledRef = null;
 let renderCastCounterStripRef = null;
 const renderCastTimingNotice = () => {
 castTimingHost.replaceChildren();
 const tInfo = describePowerCastingTiming(power, selectedCastingModeId);
 if (tInfo.kind === "multiMode" && tInfo.modes.length > 1) {
 const modeBar = appendText(castTimingHost, "div", "");
 modeBar.className = "abilityModeToggle castModeToggle";
 modeBar.setAttribute("role", "group");
 modeBar.setAttribute("aria-label", "Casting mode");
 for (const m of tInfo.modes) {
 const mBtn = appendText(modeBar, "button", m.label);
 mBtn.type = "button";
 mBtn.dataset.castingModeId = m.id;
 const isSel = tInfo.activeMode?.id === m.id;
 mBtn.setAttribute("aria-pressed", String(isSel));
 if (isSel) mBtn.classList.add("is-active");
 mBtn.addEventListener("click", () => {
 if (selectedCastingModeId === m.id) return;
 selectedCastingModeId = m.id;
 renderCastTimingNotice();
 if (typeof syncCastDisabledRef === "function") syncCastDisabledRef();
 if (typeof renderCastCounterStripRef === "function") renderCastCounterStripRef();
 });
 }
 }
 if (tInfo.notice) {
 const noteP = appendText(castTimingHost, "p", tInfo.notice);
 noteP.className = "muted castTimingNotice";
 noteP.dataset.castingTimingKind = tInfo.kind;
 }
 if (tInfo.requiresCastingConcentration && !power.concentration) {
 const curConcsLong = activeConcentrations(session);
 if (curConcsLong.length) {
 appendText(castTimingHost, "p", "Starting this casting ends Concentration on " + curConcsLong.join(" and ") + ".").className = "importWarning";
 }
 }
 };
 renderCastTimingNotice();
 if (power.concentration) {
 const castEffDlg = resolveCastingEffects(profile, session);
 const maxConc = castEffDlg?.maxConcurrentConcentration || 1;
 const curConcs = activeConcentrations(session);
 if (curConcs.length && !curConcs.some(n => normalizeName(n) === normalizeName(power.name))) {
 if (maxConc >= 2 && curConcs.length < maxConc) {
 const dualSrc = castEffDlg?.dualConcentrationSource || "Dual Concentration";
 const dualNote = castEffDlg?.dualConcentrationNote || "Maintain concentration on both powers simultaneously (spend your Action each round; end-of-turn Constitution saving throw DC 10 + complete rounds; damage Constitution saving throw DC max(10 + combined levels, half damage)).";
 appendText(body, "p", dualSrc + ": you will concentrate on " + curConcs[0] + " and " + power.name + " simultaneously. " + dualNote).className = "muted castPreControl";
 } else {
 appendText(body, "p", "Casting this ends Concentration on " + curConcs.join(" and ") + ".").className = "importWarning castPreControl";
 }
 }
 }
 let trackCheckbox = null;
 let selectedChoice = "";
 const selectedChoices = new Set();
 const choiceCfg = power.effects?.choiceKind ? powerChoiceConfig(power.effects.choiceKind, profile, session) : null;
 const castButtons = [];
 if (power.ongoing) {
 const wrap = appendText(body, "label", "");
 wrap.className = "row castPreControl";
 trackCheckbox = document.createElement("input");
 trackCheckbox.type = "checkbox";
 trackCheckbox.id = "castTrackEffect";
 const isDebuff = Boolean(power.effects?.targetDebuff);
 trackCheckbox.checked = !isDebuff;
 wrap.append(trackCheckbox, document.createTextNode(isDebuff ? " Apply debuff to MY sheet (normally targets a foe)" : " Add to Active Effects"));
 body.append(wrap);
 }
 const disabledHint = appendText(body, "small", "");
 disabledHint.id = "castDisabledHint";
 disabledHint.className = "castDisabledHint castPreControl";
 disabledHint.hidden = true;
 const gmSlotNotice = appendText(controlsTop, "div", "");
 gmSlotNotice.id = "castGmSlotNotice";
 gmSlotNotice.className = "gmCastSlotNotice castPreControl";
 gmSlotNotice.setAttribute("role", "status");
 gmSlotNotice.hidden = true;
 renderGmLeveledCastAdvisory(controlsTop);
 const gmCounterCastHost = appendText(controlsTop, "div", "");
 gmCounterCastHost.id = "castGmCounterCastHost";
 gmCounterCastHost.className = "castPreControl";
 const skippedCounterCastIds = new Set();
 const fecOptions = applicableForceEmpoweredOptions(profile, session, power);
 const selectedFec = new Set();
 const bonusCastOpt = kind === "BonusAction" && power.castingPeriod === "Action"
 ? fecOptions.find(o => o.spec.enablesBonusActionCast)
 : null;
 if (bonusCastOpt) selectedFec.add(bonusCastOpt.name);
 const extraFecCostForLevel = lvl => {
 let total = 0;
 for (const opt of fecOptions) {
 if (selectedFec.has(opt.name)) total += opt.spec.cost(lvl);
 }
 return total;
 };
 const selectedExtendedFec = () => fecOptions.find(o => selectedFec.has(o.name) && o.spec?.doublesDuration) || null;
 let currentFecPreviewLevel = power.level || 0;
 let renderFecPills = null;
 const fecCap = splashFecCapStats(profile, session);
 if (fecOptions.length) {
 const fecWrap = appendText(body, "div", ""); fecWrap.className = "castPreControl";
 fecWrap.style.marginTop = "10px";
 const fecCapLabel = fecCap.active ? (" · " + fecCap.remaining + "/" + fecCap.max + " Force points left") : "";
 appendText(fecWrap, "small", "Force-Empowered Casting (optional" + fecCapLabel + ")").className = "muted";
 const fecPills = appendText(fecWrap, "div", "");
 fecPills.className = "row wrap";
 fecPills.style.marginTop = "6px";
 renderFecPills = (previewLevel = currentFecPreviewLevel) => {
 if (Number.isFinite(Number(previewLevel))) currentFecPreviewLevel = Number(previewLevel);
 fecPills.replaceChildren();
 for (const opt of fecOptions) {
 const costLbl = formatFecOptionCostLabel(opt, currentFecPreviewLevel);
 const pill = appendText(fecPills, "button", opt.name + " (" + costLbl + ")");
 pill.type = "button";
 pill.className = "swPropChip";
 pill.dataset.fecOption = opt.name;
 pill.setAttribute("aria-pressed", String(selectedFec.has(opt.name)));
 pill.addEventListener("click", () => {
 if (selectedFec.has(opt.name)) {
 selectedFec.delete(opt.name);
 } else {
 if (!opt.spec.stackable) {
 for (const existingName of [...selectedFec]) {
 const exOpt = fecOptions.find(o => o.name === existingName);
 if (!exOpt?.spec?.stackable) selectedFec.delete(existingName);
 }
 }
 selectedFec.add(opt.name);
 }
 const extOpt = selectedExtendedFec();
 renderCastMetaLine(extOpt ? resolveExtendedPowerDuration(power, extOpt.spec?.maxDurationHours || 24) : null);
 renderFecPills(currentFecPreviewLevel);
 syncCastDisabled();
 if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
 if (typeof renderCastCounterStrip === "function") renderCastCounterStrip(activeGmPreviewLevel);
 });
 }
 };
 renderFecPills(currentFecPreviewLevel);
 }
 const baseStats = resolvePowerCombatStats(power, power.level || 0, casting, profile, session);
 const hasAshla = Boolean(baseStats.hasAshla);
 let ashlaTarget = "self";
 let usePowerSurge = false;
 const companionBoosts = _collectCastDialogCompanionBoosts(profile, session, power, baseStats, power.level || 0, adapter);
 const _cbResKeys2 = new Set(companionBoosts.map(b => b.resourceId || b.resourceKey).filter(Boolean));
 const onCastMods = applicableOnCastModifiers(profile, session, power, baseStats, power.level || 0).filter(m => !(m && (m.resourceId || m.resourceKey) && _cbResKeys2.has(m.resourceId || m.resourceKey)));
 const selectedOnCastModIds = new Set();
 const selectedCompanionBoostIds = new Set();
 const getSelectedOnCastMods = () => onCastMods.filter(m => selectedOnCastModIds.has(m.id));
 const getSelectedCompanionBoosts = () => companionBoosts.filter(b => selectedCompanionBoostIds.has(b.id));
 const getAllSelectedCastMods = () => [...getSelectedOnCastMods(), ...getSelectedCompanionBoosts()];
 const extraOnCastPointCostForLevel = lvl => getSelectedOnCastMods().reduce((sum, m) => sum + resolveOnCastModifierFpCost(m, lvl), 0);
 let currentOnCastPreviewLevel = power.level || 0;
 let renderOnCastModPills = null;
 if (onCastMods.length) {
 const ocmWrap = appendText(body, "div", "");
 ocmWrap.id = "castOnCastModsWrap";
 ocmWrap.className = "castPreControl";
 ocmWrap.style.marginTop = "10px";
 appendText(ocmWrap, "small", "On-cast modifiers (optional)").className = "muted";
 const ocmPills = appendText(ocmWrap, "div", "");
 ocmPills.className = "row wrap";
 ocmPills.style.marginTop = "6px";
 const ocmHint = appendText(ocmWrap, "small", "");
 ocmHint.id = "castOnCastModsHint";
 ocmHint.className = "modalDisabledHint";
 ocmHint.hidden = true;
 renderOnCastModPills = (previewLevel = currentOnCastPreviewLevel) => {
 if (Number.isFinite(Number(previewLevel))) currentOnCastPreviewLevel = Number(previewLevel);
 ocmPills.replaceChildren();
 const bypassOnCastRes = _powerHasRestrictionBypass(session, power, "resources");
 const disabledNotes = [];
 for (const mod of onCastMods) {
 let useTag = "";
 if (mod.resourceId && typeof mod.max === "number" && mod.max > 0) {
 useTag = mod.remaining + "/" + mod.max + " left";
 } else if (mod.pointPool) {
 const ptCost = resolveOnCastModifierFpCost(mod, currentOnCastPreviewLevel);
 const ptLbl = String(mod.pointPool).toLowerCase() === "tech" ? "TP" : "FP";
 useTag = "+" + ptCost + " " + ptLbl;
 }
 const metaParts = [useTag, mod.shortEffect].filter(Boolean).join(" · ");
 const pill = appendText(ocmPills, "button", mod.name + (metaParts ? (" (" + metaParts + ")") : ""));
 pill.type = "button";
 pill.className = "swPropChip";
 pill.dataset.onCastMod = mod.id;
 pill.dataset.onCastModName = mod.name;
 const isDisabled = Boolean(mod.exhausted && !bypassOnCastRes);
 if (isDisabled) {
 selectedOnCastModIds.delete(mod.id);
 pill.disabled = true;
 pill.setAttribute("aria-describedby", "castOnCastModsHint");
 const note = mod.name + ": " + (mod.disabledReason || "No uses remaining");
 if (!disabledNotes.includes(note)) disabledNotes.push(note);
 } else {
 pill.disabled = false;
 pill.removeAttribute("aria-describedby");
 }
 pill.setAttribute("aria-pressed", String(selectedOnCastModIds.has(mod.id)));
 pill.addEventListener("click", () => {
 if (pill.disabled) return;
 if (selectedOnCastModIds.has(mod.id)) selectedOnCastModIds.delete(mod.id);
 else selectedOnCastModIds.add(mod.id);
 renderOnCastModPills(currentOnCastPreviewLevel);
 syncOnCastPreview();
 syncCastDisabled();
 if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
 if (typeof renderCastCounterStrip === "function") renderCastCounterStrip(activeGmPreviewLevel);
 });
 }
 ocmHint.textContent = disabledNotes.join(" · ");
 ocmHint.hidden = !disabledNotes.length;
 };
 renderOnCastModPills(currentOnCastPreviewLevel);
 }
 if (companionBoosts.length) {
  _mountCastCompanionBoostsSection(body, companionBoosts, selectedCompanionBoostIds, () => {
   syncOnCastPreview(gmTargetCtrl ? activeGmPreviewLevel : currentOnCastPreviewLevel);
   syncCastDisabled();
   if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
   if (typeof renderCastCounterStrip === "function") renderCastCounterStrip(activeGmPreviewLevel);
  });
 }
 const combatStrip = document.createElement("div");
 combatStrip.className = "castCombatStrip";
 controlsTop.prepend(combatStrip);
 const _populateCombatStrip = (container, stats, withSurge, isResolved = false, activeOnCastMods = [], stripOpts = null) => {
 container.replaceChildren();
 const hasAny = Boolean(stats.delivery || stats.rolls.length || stats.manualDamageOverride || stats.hasBogan || stats.powerAdept || stats.maxHealingDice);
 container.hidden = !hasAny;
 if (!hasAny) return;
 if (stats.delivery) {
 const c = appendText(container, "div", "");
 c.className = "castCombatCell";
 appendText(c, "span", stats.deliveryLabel || "Delivery").className = "castCombatLabel";
 const activeCrbList = Array.isArray(stripOpts?.crbBonuses) ? stripOpts.crbBonuses : [];
 const crbCalcStrip = computeSelectedConsumableRollBonuses(activeCrbList);
 let deliveryText = stats.delivery;
 const atkDiceRowsBase = Array.isArray(stats.attackBreakdown) ? stats.attackBreakdown.filter(b => b && (b.die || b.dice)) : [];
 if ((crbCalcStrip.flatBonus !== 0 || crbCalcStrip.bonusDice.length > 0) && stats.toHit !== null && stats.toHit !== undefined) {
  const boostedToHit = formatToHitDisplay((Number(stats.toHit) || 0) + crbCalcStrip.flatBonus, [...atkDiceRowsBase, ...crbCalcStrip.bonusDice]);
  const prevTok = String(stats.toHitDisplay || signed(stats.toHit));
  if (prevTok && deliveryText.endsWith(prevTok)) {
   deliveryText = deliveryText.slice(0, deliveryText.length - prevTok.length) + boostedToHit;
  } else if (prevTok && deliveryText.includes(prevTok)) {
   deliveryText = deliveryText.replace(prevTok, boostedToHit);
  } else {
   deliveryText = deliveryText + " " + boostedToHit;
  }
 }
 appendText(c, "span", deliveryText).className = "castCombatVal";
 if (stripOpts?.spendInspiration) {
 const advBadge = appendText(c, "span", "Advantage (Inspiration)");
 advBadge.className = "weaponRollModeTag is-advantage";
 advBadge.dataset.castRollMode = "advantage";
  advBadge.style.alignSelf = "flex-start";
 }
 if (stats.deliverySub) appendText(c, "span", stats.deliverySub).className = "castCombatSub";
 const crbDiceRows = activeCrbList.filter(b => b && (b.dieFormula || b.dieSize)).map(b => ({
  die: b.dieFormula || ("1" + b.dieSize),
  label: b.label || b.effectName || "Bonus",
  source: b.source || null
 }));
 const atkDiceRows = [...atkDiceRowsBase, ...crbDiceRows];
 if (atkDiceRows.length) {
 const diceSub = appendText(c, "span", "");
 diceSub.className = "castCombatSub castCombatBonusDice";
 diceSub.append(document.createTextNode("Includes "));
 atkDiceRows.forEach((b, idx) => {
 if (idx > 0) diceSub.append(document.createTextNode(" · "));
 const rawD = String(b.die || b.dice).trim().replace(/^[+\u2212-]/, "");
 const sgn = (b.sign === "-" || b.sign === "\u2212") ? "\u2212" : "+";
 diceSub.append(document.createTextNode(sgn + rawD + " ("));
 if (b.source) {
 diceSub.append(createRuleLink(b.label || b.source.name || "Effect", b.source, { profile, session }));
 } else {
 diceSub.append(document.createTextNode(b.label || "Effect"));
 }
 diceSub.append(document.createTextNode(")"));
 });
 }
 }
 const surgeBonus = (withSurge && stats.powerSurge) ? stats.powerSurge.bonus : 0;
 const onCastBonusMods = Array.isArray(activeOnCastMods) ? activeOnCastMods.filter(m => m?.castModifier?.kind === "bonusDamage") : [];
 const onCastHealMods = onCastBonusMods.filter(m => m?.castModifier?.includeHealing);
 const onCastBonusDmg = onCastBonusMods.reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, profile, session), 0);
 const onCastBonusHeal = onCastHealMods.reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, profile, session), 0);
 const maximizeMod = Array.isArray(activeOnCastMods) ? (activeOnCastMods.find(m => m?.castModifier?.kind === "maximizeDamage") || null) : null;
 const rollDisplay = stats.manualDamageOverride
 ? String(stats.manualDamageOverride)
 : formatPowerRollsNotation(stats.rolls, surgeBonus + onCastBonusDmg, onCastBonusHeal);
 if (rollDisplay || stats.manualDamageOverride) {
 const c = appendText(container, "div", "");
 c.className = "castCombatCell";
 const firstActiveRoll = stats.rolls.find(r => r && (r.diceCount > 0 || (r.flat || 0) !== 0 || (r.modAdd || 0) !== 0 || !(r.dieSize > 0))) || stats.rolls[0];
 const firstKind = firstActiveRoll?.kind || "damage";
 const lbl = firstKind === "healing" ? (isResolved ? "Healing roll" : "Healing")
 : firstKind === "tempHP" ? "Temporary HP"
 : firstKind === "reduction" ? "Damage reduction"
 : firstKind === "hpPool" ? "HP pool"
 : firstKind === "penalty" ? "Penalty"
 : firstKind === "bonus" ? "Bonus"
 : firstKind === "maxHP" ? "Max & current HP"
 : (isResolved ? "Damage roll" : "Damage");
 appendText(c, "span", lbl).className = "castCombatLabel";
 appendText(c, "span", rollDisplay).className = "castCombatVal";
 const rawSubParts = stats.manualDamageOverride ? ["Manual override"] : [];
 for (const r of stats.rolls) {
 if (r.label && (r.diceCount > 0 || r.modAdd !== 0 || r.flat > 0)) {
 const lblTxt = interpolateRuleTokens(String(r.label), profile, session, { power, alignment: power.alignment || "" });
 if (lblTxt.trim()) rawSubParts.push(lblTxt.trim());
 }
 for (const ex of (r.extraLabels || [])) rawSubParts.push(ex);
 }
 if (withSurge && stats.powerSurge) {
 rawSubParts.push(isResolved
 ? ("Power Surge applied (" + stats.powerSurge.left + "/" + stats.powerSurge.max + " left)")
 : ("Includes +" + stats.powerSurge.bonus + " Power Surge"));
 }
 if (!isResolved && stats.hasScaling && stats.diceCount === stats.baseDiceCount && stats.dieSize === (stats.rolls[0]?.baseDieSize || stats.dieSize)) rawSubParts.push("Scales with cast level");
 const activeOnCastBonus = firstKind === "healing" ? onCastBonusHeal : onCastBonusDmg;
 const activeOnCastBonusMods = firstKind === "healing" ? onCastHealMods : onCastBonusMods;
 if (activeOnCastBonus > 0) {
 rawSubParts.push("+" + activeOnCastBonus + " (" + activeOnCastBonusMods.map(m => m.name).join(", ") + ")");
 }
 if (maximizeMod && stats.rolls.length && (firstKind === "damage" || (firstKind === "healing" && maximizeMod.castModifier?.includeHealing))) {
 const maxExtra = firstKind === "healing" ? onCastBonusHeal : (surgeBonus + onCastBonusDmg);
 const maxTotal = stats.rolls.reduce((sum, r) => {
 const okKind = r.kind === "damage" || (r.kind === "healing" && maximizeMod.castModifier?.includeHealing);
 if (!okKind) return sum;
 return sum + (r.diceCount || 0) * (r.dieSize || 0) + (r.flat || 0) + (r.modAdd || 0) + (r.extraBonus || 0);
 }, 0) + maxExtra;
 if (maxTotal > 0) rawSubParts.push(maximizeMod.name + ": " + maxTotal + " (max dice)");
 }
 if (stats.maxHealingDice && firstKind === "healing" && stats.rolls[0].diceCount > 0) {
 const r0 = stats.rolls[0];
 const maxTotal = r0.diceCount * r0.dieSize + (r0.flat || 0) + (r0.modAdd || 0) + (r0.extraBonus || 0);
 rawSubParts.push("Supreme Healing: " + maxTotal + " HP (max dice)");
 }
 const subParts = dedupeCastCombatSubParts(rawSubParts);
 if (subParts.length) appendText(c, "span", subParts.join(" · ")).className = "castCombatSub";
 }
 if (stats.hasBogan) {
 const c = appendText(container, "div", "");
 c.className = "castCombatCell";
 appendText(c, "span", "Force Affinity: Bogan").className = "castCombatLabel";
 if (stats.boganMinPerDie) {
 const totalMin = stats.boganMinTotal + ((withSurge && stats.powerSurge) ? stats.powerSurge.bonus : 0);
 appendText(c, "span", stats.boganDetail || ("Min " + stats.boganMinPerDie + " per d" + stats.dieSize)).className = "castCombatVal";
 appendText(c, "span", "Minimum " + totalMin + " total (Ch. 7 threshold)").className = "castCombatSub";
 } else {
 appendText(c, "span", "Min roll threshold").className = "castCombatVal";
 appendText(c, "span", "2 (d4/d6) · 3 (d8) · 4 (d10) · 5 (d12)").className = "castCombatSub";
 }
 }
 if (stats.powerAdept) {
 const c = appendText(container, "div", "");
 c.className = "castCombatCell";
 appendText(c, "span", stats.powerAdept.label).className = "castCombatLabel";
 appendText(c, "span", "Treat 1s as " + stats.powerAdept.minDieValue + "s").className = "castCombatVal";
 if (stats.powerAdept.ignoreResistance) appendText(c, "span", "Ignores resistance").className = "castCombatSub";
 }
 };
 const isAttackRollPower = Boolean(baseStats && ((baseStats.toHit !== null && baseStats.toHit !== undefined) || baseStats.deliveryKind === "attack" || baseStats.isWeaponAttackPower));
 const canCastInspire = Boolean(isAttackRollPower && canSpendInspiration(profile, session));
 const eligibleCastCrbs = isAttackRollPower ? (resolveConsumableRollBonuses(profile, session, { domain: "attack" })?.eligible || []) : [];
 const selectedCastCrbIds = new Set();
 const getSelectedCastCrbs = () => eligibleCastCrbs.filter(c => selectedCastCrbIds.has(String(c.id || "")));
 let spendInspiration = false;
 const renderCombatStrip = (stats, withSurge) => _populateCombatStrip(combatStrip, stats, withSurge, false, getAllSelectedCastMods(), { spendInspiration: Boolean(canCastInspire && spendInspiration), crbBonuses: getSelectedCastCrbs() });
 const syncOnCastPreview = (previewLevel = currentOnCastPreviewLevel) => {
 const selMods = getAllSelectedCastMods();
 const baseLvl = Number.isFinite(Number(previewLevel)) ? Number(previewLevel) : (power.level || 0);
 const effLvl = resolveOnCastEffectiveLevel(baseLvl, selMods, power, casting);
 const previewStats = effLvl !== (power.level || 0)
 ? resolvePowerCombatStats(power, effLvl, casting, profile, session)
 : baseStats;
 renderCombatStrip(previewStats, usePowerSurge);
 if (gmTargetCtrl && typeof gmTargetCtrl.setCastLevel === "function") {
  gmTargetCtrl.setCastLevel(effLvl);
 }
 };
 renderCombatStrip(baseStats, false);
 let gmTargetCtrl = null;
 let activeGmPreviewLevel = power.level || 0;
 const syncCastButtonLevelHighlight = (lvl) => {
 activeGmPreviewLevel = lvl;
 for (const entry of castButtons) {
 if (!entry || !entry.btn || !entry.opt) continue;
 const isMatch = entry.opt.level === lvl && !entry.opt.disabled && castButtons.length > 1;
 entry.btn.classList.toggle("is-guided-selected", isMatch);
 }
 };
 const showCounteredCast = (ccRes) => {
 if (castDraft) castDraft.stage = "resolved";
 if (dialogEl) {
 dialogEl.dataset.stage = "resolved";
 dialogEl.dataset.autoSkipped = "false";
 }
 mountCastBreadcrumbs(buildCastDialogFlowModel(profile, session, power, {
 stage: "resolved",
 resolved: true,
 autoSkipped: false,
 role,
 powerName: power.name,
 kind,
 powerType,
 resolvedSummary: "Countered"
 }));
 for (const el of body.querySelectorAll(".castPreControl")) el.hidden = true;
 controlsTop.replaceChildren();
 const banner = appendText(controlsTop, "div", "");
 banner.className = "castResolvedBanner";
 banner.setAttribute("data-gm-counter-cast-aborted", "true");
 const ptsUnit = ccRes.powerType === "Tech" ? "TP" : "FP";
 const head = appendText(banner, "div", "");
 head.className = "castResolvedHead";
 appendText(head, "span", "Countered: " + (ccRes.casterPowerName || power.name) + " (Aborted)").className = "castResolvedTitle";
 appendText(head, "span", ccRes.interrupterName + " · " + ccRes.counterPowerName + " (−" + ccRes.counterCost + " " + ptsUnit + ", Reaction)").className = "castResolvedPool";
 appendText(
 banner,
 "small",
 ccRes.casterName + " spent " + ccRes.casterCost + " " + ptsUnit + " and turn slot; power damage and effects were aborted."
 ).className = "muted";
 const actRow = appendText(banner, "div", "");
 actRow.className = "castResolvedActions";
 if (adapter.undo) {
 const undoBtn = appendText(actRow, "button", "Undo");
 undoBtn.type = "button";
 undoBtn.setAttribute("data-gm-counter-cast-undo", "true");
 undoBtn.addEventListener("click", () => {
 adapter.undo();
 if (adapter.onAfterUndo) adapter.onAfterUndo();
 if (castDraft) {
 castDraft.stage = "options";
 castDraft.disableAutoSkip = true;
 }
 renderCastChooser();
 });
 }
 if (!isReadiedRelease) {
 const againBtn = appendText(actRow, "button", "Cast again");
 againBtn.type = "button";
 againBtn.addEventListener("click", () => {
 if (castDraft) {
 castDraft.stage = "options";
 castDraft.disableAutoSkip = true;
 }
 renderCastChooser();
 });
 }
 const doneBtn = appendText(actRow, "button", "Done");
 doneBtn.type = "button";
 doneBtn.className = "primaryBtn";
 doneBtn.addEventListener("click", () => getElementById("castDialog")?.close());
 };
 const renderCastCounterStrip = (lvl = activeGmPreviewLevel) => {
 gmCounterCastHost.replaceChildren();
 if (!adapter.combatantId || typeof renderGmCounterCastInterruptStrip !== "function") {
 gmCounterCastHost.hidden = true;
 return;
 }
 const enc = (adapter.encounterId && typeof getGmEncounterById === "function")
 ? getGmEncounterById(adapter.encounterId)
 : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
 if (!enc) {
 gmCounterCastHost.hidden = true;
 return;
 }
 const hasQuickenedBonusNow = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
 const basePeriodNow = activeBaseCastingPeriod();
 const effectivePeriodNow = (hasQuickenedBonusNow && basePeriodNow === "Action")
 ? "BonusAction"
 : basePeriodNow;
 const stripEl = renderGmCounterCastInterruptStrip(enc, adapter.combatantId, {
 name: power.name,
 powerType: power.type,
 castLevel: Number(lvl) || 0,
 castingPeriod: effectivePeriodNow
 }, {
 skippedIds: skippedCounterCastIds,
 onCountered(res) {
 if (typeof renderGmWorkspace === "function") renderGmWorkspace();
 showCounteredCast(res);
 if (typeof _syncHostTopBarAndFeedback === "function") {
 _syncHostTopBarAndFeedback(res.interrupterName + " countered " + res.casterPowerName + " with " + res.counterPowerName + ".");
 }
 },
 onSkip(intr) {
 skippedCounterCastIds.add(intr.combatantId);
 renderCastCounterStrip(activeGmPreviewLevel);
 }
 });
 if (stripEl) {
 gmCounterCastHost.appendChild(stripEl);
 gmCounterCastHost.hidden = false;
 } else {
 gmCounterCastHost.hidden = true;
 }
 };
    renderCastCounterStripRef = () => renderCastCounterStrip(activeGmPreviewLevel);
    renderCastCounterStrip(activeGmPreviewLevel);
 if (adapter.combatantId && typeof createGmCastTargetController === "function") {
 gmTargetCtrl = createGmCastTargetController({
 adapter,
 power,
 stats: baseStats,
 castLevel: power.level || 0,
 casting,
 onCastLevelChange(nextLvl) {
 if (nextLvl === activeGmPreviewLevel) return;
 syncCastButtonLevelHighlight(nextLvl);
 if (typeof renderFecPills === "function") renderFecPills(nextLvl);
 renderCastCounterStrip(nextLvl);
 const upStats = resolvePowerCombatStats(power, nextLvl, casting, profile, session);
 if (upStats) renderCombatStrip(upStats, usePowerSurge);
 }
 });
 if (gmTargetCtrl && gmTargetCtrl.el) {
 controlsTop.appendChild(gmTargetCtrl.el);
 }
 }
 if (!adapter.isCustom) {
 const ovBar = appendText(body, "div", "");
 ovBar.className = "row wrap castPreControl";
 ovBar.style.marginTop = "6px";
 const ovBtn = appendText(ovBar, "button", baseStats.hasManualOverride ? "Override *" : "Override");
 ovBtn.type = "button";
 ovBtn.className = "swPropChip" + (baseStats.hasManualOverride ? " is-adjusted" : "");
 ovBtn.addEventListener("click", ev => {
 openElementOverrideDialog("power", power.name, power.name, ev.currentTarget, { onSave: () => renderCastChooser() });
 });
 const powOvObj = getElementOverride(session, "power", power.name, power.name);
 const powBypassSum = powOvObj
 ? formatElementRestrictionBypassSummary(powOvObj)
 : "";
 if (powBypassSum) {
 const bpBadge = appendText(ovBar, "span", powBypassSum + " *");
 bpBadge.className = "actionCostPill is-adjusted";
 bpBadge.dataset.castBypassBadge = "true";
 }
 }
 if (baseStats.powerSurge) {
 const ps = baseStats.powerSurge;
 const psWrap = appendText(body, "div", ""); psWrap.className = "castPreControl";
 psWrap.style.marginTop = "10px";
 appendText(psWrap, "small", "Way of Negation: Power Surge (once per turn)").className = "muted";
 const psRow = appendText(psWrap, "div", "");
 psRow.className = "row wrap";
 psRow.style.marginTop = "6px";
 const psBtn = appendText(psRow, "button", "Power Surge (+" + ps.bonus + " " + ps.damageType + " · " + ps.left + "/" + ps.max + " stored)");
 psBtn.type = "button";
 psBtn.className = "swPropChip";
 psBtn.disabled = ps.left <= 0;
 psBtn.setAttribute("aria-pressed", "false");
 if (ps.left <= 0) {
 attachInlineDisabledHint(psBtn, "castPowerSurgeHint", {
 container: psWrap,
 tag: "small",
 initialText: "No Power Surges stored — gain surges by ending force powers or via Force Deflection / Force Shield."
 });
 }
 psBtn.addEventListener("click", () => {
 usePowerSurge = !usePowerSurge;
 psBtn.setAttribute("aria-pressed", String(usePowerSurge));
 renderCombatStrip(baseStats, usePowerSurge);
 });
 if (ps.hasTutaminis) {
 appendText(psWrap, "small", "Tutaminis Mastery (L18): you can also spend 1 Power Surge to waive the Force Point cost of a Force-Empowered Casting option.").className = "muted";
 }
 }
 let selectedTargetScope = power.targetScope === "selfOrAllies"
 ? "self"
 : ((power.targetScope === "self" || power.targetScope === "allies" || power.targetScope === "selfAndAllies") ? power.targetScope : "");
 let castRecipientPicker = null;
 let castCompanionHealInput = null;
 let ashlaRecipientPicker = null;
 const isGmCast = Boolean(adapter && adapter.combatantId);
 const hasAttachedCompanions = Boolean(Array.isArray(session?.companions) && session.companions.some(c => c && typeof c === "object"));
 const castTargetSpec = resolveCastCompanionTargetSpec(power);
 if (!gmTargetCtrl && !isGmCast && hasAttachedCompanions && (castTargetSpec.eligible || hasAshla) && typeof renderAllyRecipientPicker !== "function") {
 loadLazyScript("application/companions.js")
 .then(() => { if (getElementById("castDialog")?.open && castDraft?.powerName === power.name) renderCastChooser(); })
 .catch(() => {});
 }
 if (!gmTargetCtrl && !isGmCast && castTargetSpec.eligible && hasAttachedCompanions && typeof resolveAllyTargetingRecipients === "function" && typeof renderAllyRecipientPicker === "function") {
 const castRecModel = resolveAllyTargetingRecipients(profile, session, {
 targetScope: castTargetSpec.targetScope,
 cleanseConditions: castTargetSpec.cleanseConditions,
 creatureTypeFilter: castTargetSpec.creatureTypeFilter
 });
 if (castRecModel && castRecModel.hasCompanions) {
 const scopeWrap = appendText(body, "div", "");
 scopeWrap.id = "castTargetScopeGroup";
 scopeWrap.className = "castPreControl";
 scopeWrap.style.marginTop = "10px";
 let healRow = null;
 const syncCastRecipientState = () => {
 if (!castRecipientPicker) return;
 const sel = castRecipientPicker.getSelectedRecipients();
 const hasSelf = sel.some(r => r.kind === "self");
 const hasComp = sel.some(r => r.kind === "companion");
 const hasAlly = hasComp || sel.some(r => r.kind === "external");
 if (hasSelf && hasAlly) selectedTargetScope = "selfAndAllies";
 else if (hasSelf) selectedTargetScope = "self";
 else if (hasAlly) selectedTargetScope = "allies";
 else selectedTargetScope = castTargetSpec.targetScope === "selfOrAllies" ? "self" : castTargetSpec.targetScope;
 if (healRow) healRow.hidden = !hasComp;
 };
 castRecipientPicker = renderAllyRecipientPicker(scopeWrap, castRecModel, {
 label: castRecModel.multiSelect ? "Recipients (select all that apply)" : "Recipient",
 externalLabel: "Other ally (external)",
 onChange: syncCastRecipientState
 });
 if (castTargetSpec.hasRolledHeal) {
 healRow = appendText(scopeWrap, "div", "");
 healRow.className = "castCompanionHealRow";
 const healLbl = appendText(healRow, "label", "Rolled healing for selected companion");
 healLbl.htmlFor = "castCompanionHealAmount";
 healLbl.className = "castCompanionHealLabel";
 const healInp = document.createElement("input");
 healInp.id = "castCompanionHealAmount";
 healInp.type = "number";
 healInp.inputMode = "numeric";
 healInp.min = "0";
 healInp.step = "1";
 healInp.placeholder = "Optional";
 healInp.className = "castCompanionHealInput";
 healRow.append(healInp);
 castCompanionHealInput = healInp;
 }
 syncCastRecipientState();
 }
 } else if (!isGmCast) {
 if (power.targetScope === "selfOrAllies" && !gmTargetCtrl) {
 const scopeWrap = appendText(body, "div", "");
 scopeWrap.className = "castPreControl";
 scopeWrap.style.marginTop = "10px";
 appendText(scopeWrap, "small", "Target scope").className = "muted";
 const sPills = appendText(scopeWrap, "div", "");
 sPills.id = "castTargetScopeGroup";
 sPills.className = "row wrap";
 sPills.setAttribute("role", "group");
 sPills.setAttribute("aria-label", "Target scope");
 sPills.style.marginTop = "6px";
 for (const [val, lbl] of [["self", "Self"], ["allies", "Allies"]]) {
 const b = appendText(sPills, "button", lbl);
 b.type = "button";
 b.className = "swPropChip";
 b.dataset.targetScope = val;
 b.setAttribute("aria-pressed", String(selectedTargetScope === val));
 b.addEventListener("click", () => {
 selectedTargetScope = val;
 for (const el of sPills.querySelectorAll("button")) el.setAttribute("aria-pressed", String(el === b));
 });
 }
 }
 }
 if (hasAshla) {
 const ashlaWrap = appendText(body, "div", ""); ashlaWrap.className = "castPreControl";
 ashlaWrap.style.marginTop = "10px";
 if (!gmTargetCtrl && !isGmCast && hasAttachedCompanions && typeof resolveAllyTargetingRecipients === "function" && typeof renderAllyRecipientPicker === "function") {
 const ashlaRecModel = resolveAllyTargetingRecipients(profile, session, { targetScope: "selfOrAllies" });
 ashlaWrap.id = "castAshlaRecipientGroup";
 ashlaRecipientPicker = renderAllyRecipientPicker(ashlaWrap, ashlaRecModel, {
 label: "Force Affinity: Ashla (+power level maximum & current HP, 1 minute)",
 multiSelect: false,
 externalLabel: "Other ally (external)"
 });
 } else {
 appendText(ashlaWrap, "small", "Force Affinity: Ashla (+power level maximum & current HP for 1 minute)").className = "muted";
 const aPills = appendText(ashlaWrap, "div", "");
 aPills.className = "row wrap";
 aPills.style.marginTop = "6px";
 for (const [val, lbl] of [["self", "Apply to myself"], ["ally", "Apply to target (ally)"]]) {
 const b = appendText(aPills, "button", lbl);
 b.type = "button";
 b.className = "swPropChip";
 b.setAttribute("aria-pressed", String(ashlaTarget === val));
 b.addEventListener("click", () => {
 ashlaTarget = val;
 for (const el of aPills.querySelectorAll("button")) el.setAttribute("aria-pressed", String(el === b));
 });
 }
 }
 }
 const renderedOnCastNorms = new Set(onCastMods.map(m => normalizeName(m.name)));
 const castMods = relevantCastingNotes(profile, session, power, baseStats)
 .filter(n => !renderedOnCastNorms.has(normalizeName(n.title)));
 if (castMods.length) {
 const mBox = appendText(body, "div", "");
 mBox.className = "castModList castPreControl";
 appendText(mBox, "span", "Active casting modifiers").className = "castModListTitle";
 for (const n of castMods) {
 const mRow = appendText(mBox, "div", "");
 mRow.className = "castModRow";
 appendText(mRow, "strong", n.title + ": ");
 mRow.append(document.createTextNode(n.text));
 }
 }
 const rawOpts = powerCastOptions(profile, session, power);
 const opts = (isReadiedRelease && lockedLevel !== null)
 ? [{
 ...(rawOpts.find(o => o.level === lockedLevel && !o.freeCastId) || { level: lockedLevel }),
 level: lockedLevel,
 cost: 0,
 disabled: false,
 reason: "",
 preSpent: true,
 labelOverride: lockedLevel === 0 ? "Release readied (At-will)" : ("Release readied · Level " + lockedLevel)
 }]
 : rawOpts;
 const isInnateOnlyCast = opts.length > 0 && opts.every(o => Boolean(o.isInnateAtWill));
 const focusStatus = castingFocusStatus(profile, session, power, { isInnateOnly: isInnateOnlyCast });
 let bypassCastingFocus = false;
 let focusBar = null;
 const syncCastDisabled = () => {
 const needsChoice = Boolean(choiceCfg && trackCheckbox?.checked);
 const hasChoice = choiceCfg?.multi ? selectedChoices.size > 0 : Boolean(selectedChoice);
 const reasons = [];
 if (needsChoice && !hasChoice) reasons.push(choiceCfg.label + " to enable casting.");
 const pState = castingPoolState(profile, session, power, casting);
 const poolType = pState.poolType;
 const usesTechPool = poolType === "Tech";
 const remPoints = pState.remaining;
 const poolMax = pState.poolMax;
 const hasQuickenedBonus = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
 const baseCastPeriod = activeBaseCastingPeriod();
 const effectiveCastPeriod = (hasQuickenedBonus && baseCastPeriod === "Action")
 ? "BonusAction"
 : baseCastPeriod;
 let gmSlotGate = null;
 if (!skipTurnSlotSpend && typeof adapter.canUseActionZone === "function") {
 const castSlotZone = typeof _gmTurnSlotFromCastingPeriod === "function"
 ? _gmTurnSlotFromCastingPeriod(effectiveCastPeriod)
 : (effectiveCastPeriod === "BonusAction" ? "bonus" : (effectiveCastPeriod === "Reaction" ? "reaction" : (effectiveCastPeriod === "Action" ? "action" : "")));
 if (castSlotZone) {
 const g = adapter.canUseActionZone(castSlotZone);
 if (g && g.allowed === false) gmSlotGate = g;
 }
 }
 if (gmSlotGate) {
 const hintSuffix = gmSlotGate.unlockHint || "Refund in the turn bar or use Action Surge.";
 gmSlotNotice.textContent = "Slot exhausted — " + hintSuffix;
 gmSlotNotice.hidden = false;
 } else {
 gmSlotNotice.textContent = "";
 gmSlotNotice.hidden = true;
 }
 const selOnCastMods = getAllSelectedCastMods();
 for (const {btn, opt} of castButtons) {
 const extraFecC = extraFecCostForLevel(opt.level);
 const extraOnCastC = extraOnCastPointCostForLevel(opt.level);
 const extraC = extraFecC + extraOnCastC;
 const baseOptCost = (opt.preSpent || isPowerPreSpent) ? 0 : opt.cost;
 const totalCost = baseOptCost + extraC;
 const effLvl = resolveOnCastEffectiveLevel(opt.level, selOnCastMods, power, casting);
 const boostedTag = effLvl > opt.level ? (" → Level " + effLvl) : "";
 const lvlStats = (baseStats.hasScaling || effLvl > opt.level) ? resolvePowerCombatStats(power, effLvl, casting, profile, session) : null;
 const diceParts = (lvlStats?.rolls || [])
 .map(r => r.diceCount && r.dieSize
 ? ((r.minPerDie > 0) ? formatDiceWithMin(r.diceCount, r.dieSize, r.minPerDie) : ((r.kind === "penalty" ? "\u2212" : (r.kind === "bonus" ? "+" : "")) + r.diceCount + "d" + r.dieSize))
 : (r.flat > 0 ? String(r.flat + (r.extraBonus || 0)) : ""))
 .filter(Boolean);
 const diceSuffix = diceParts.length ? (" · " + diceParts.join("+")) : "";
 btn.textContent = (opt.preSpent || isPowerPreSpent)
 ? ((opt.labelOverride || (opt.level === 0 ? "Release readied (At-will)" : ("Release readied · Level " + opt.level))) + " (Pre-spent" + (extraC > 0 ? " + " + extraC + " " + (extraC === 1 ? "point" : "points") : "") + boostedTag + diceSuffix + ")")
 : opt.freeCastId
 ? ((opt.labelOverride || "Cast free") + " (" + opt.freeLeft + "/" + opt.freeMax + " left" + (extraC > 0 ? " · +" + extraC + " " + (extraC === 1 ? "point" : "points") : "") + boostedTag + diceSuffix + ")")
 : opt.level === 0
 ? (totalCost > 0 ? "Cast at-will (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + ")" : "Cast at-will")
 : (opt.labelOverride || ("Cast Level " + opt.level)) + " (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + diceSuffix + ")";
 const bypassCastRes = _powerHasRestrictionBypass(session, power, "resources");
 const lackTotal = !bypassCastRes && totalCost > 0 && poolMax > 0 && totalCost > remPoints;
 const lackFecCap = !bypassCastRes && !usesTechPool && fecCap.active && extraFecC > fecCap.remaining;
 if (opt.isInnateAtWill) {
 btn.textContent = (opt.labelOverride || "Cast innate (At-will)") + diceSuffix;
 }
 const slotReason = gmSlotGate ? (gmSlotGate.tooltip || gmSlotGate.reason || "Action slot exhausted.") : "";
 const focusReason = (focusStatus.blocked && !bypassCastingFocus) ? (focusStatus.reason || "Tech focus required.") : "";
 const gmTargetBlockedReason = (gmTargetCtrl && typeof gmTargetCtrl.getBlockedReason === "function")
 ? String(gmTargetCtrl.getBlockedReason() || "")
 : "";
 const reason = slotReason
 || focusReason
 || gmTargetBlockedReason
 || opt.reason
 || (lackFecCap
  ? "Exceeds Splashclass Force-Empowered Casting cap (" + fecCap.remaining + "/" + fecCap.max + " Force points left)"
  : (lackTotal ? "Needs " + totalCost + " " + poolType + " points (" + remPoints + " left)" : ""));
 btn.disabled = Boolean(reason) || (needsChoice && !hasChoice);
 if (reason && !slotReason && reason !== focusReason && reason !== gmTargetBlockedReason && !reasons.includes(reason)) reasons.push(reason);
 if (slotReason) btn.setAttribute("aria-describedby", "castGmSlotNotice");
 else if (focusReason) btn.setAttribute("aria-describedby", "castFocusNotice");
 else if (gmTargetBlockedReason) btn.setAttribute("aria-describedby", "castGmTargetPanel");
 else if (reason) btn.setAttribute("aria-describedby", "castDisabledHint");
 else btn.removeAttribute("aria-describedby");
 }
 disabledHint.textContent = reasons.join(" · ");
 disabledHint.hidden = !reasons.length;
    };
    syncCastDisabledRef = syncCastDisabled;
 if (choiceCfg) {
 const cWrap = appendText(body, "div", "");
 cWrap.className = "castPreControl";
 cWrap.style.marginTop = "10px";
 appendText(cWrap, "small", choiceCfg.label).className = "muted";
 const pills = appendText(cWrap, "div", "");
 pills.className = "row wrap";
 pills.style.marginTop = "6px";
 for (const optVal of choiceCfg.options) {
 const pill = appendText(pills, "button", optVal);
 pill.type = "button";
 pill.className = "swPropChip";
 pill.setAttribute("aria-pressed", "false");
 pill.addEventListener("click", () => {
 if (choiceCfg.multi) {
 if (selectedChoices.has(optVal)) selectedChoices.delete(optVal);
 else selectedChoices.add(optVal);
 pill.setAttribute("aria-pressed", String(selectedChoices.has(optVal)));
 } else {
 selectedChoice = optVal;
 for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === optVal));
 }
 syncCastDisabled();
 });
 }
 if (trackCheckbox) trackCheckbox.addEventListener("change", syncCastDisabled);
 }
 let weaponPickerCtrl = null;
 if (power.weaponSelectSpec) {
 if (typeof mountCastAnimatedWeaponPicker === "function") weaponPickerCtrl = mountCastAnimatedWeaponPicker(controlsTop, profile, session, power, () => syncCastDisabled());
 else if (typeof ensureAnimatedWeaponPickerLoaded === "function") ensureAnimatedWeaponPickerLoaded().then(() => { if (getElementById("castDialog")?.open && castDraft?.powerName === power.name) renderCastChooser(); }).catch(() => {});
 }
 const powerDeployableRaw = Array.isArray(power?.activeEffects) ? power.activeEffects.find(e => e?.type === "deployableObject") : null;
 let deployObjectChecked = Boolean(powerDeployableRaw), selectedDeployMode = String(powerDeployableRaw?.modes?.[0]?.id || "");
 if (powerDeployableRaw) {
 const depHost = appendText(controlsTop, "div", ""), mountDep = () => { if (typeof mountCastDeployableToggle === "function" && depHost.isConnected && !depHost.childElementCount) mountCastDeployableToggle(depHost, power, st => { deployObjectChecked = st.checked; selectedDeployMode = st.mode; }); };
 if (typeof mountCastDeployableToggle === "function") mountDep(); else ensureDeployablesLoaded().then(mountDep).catch(() => {});
 }
 if (canCastInspire) {
 const inspBar = document.createElement("div");
 if (gmTargetCtrl && gmTargetCtrl.el && gmTargetCtrl.el.parentNode === controlsTop) controlsTop.insertBefore(inspBar, gmTargetCtrl.el);
 else controlsTop.appendChild(inspBar);
 inspBar.id = "castInspirationBar";
 inspBar.className = "weaponQuickToggles row wrap castPreControl";
 inspBar.dataset.castInspirationBar = "true";
 const inspBtn = appendText(inspBar, "button", "Spend Inspiration (Advantage)");
 inspBtn.type = "button";
 inspBtn.className = "swPropChip";
 inspBtn.dataset.castSpendInspiration = "true";
 inspBtn.setAttribute("aria-pressed", "false");
 inspBtn.addEventListener("click", () => {
 spendInspiration = !spendInspiration;
 inspBtn.setAttribute("aria-pressed", String(spendInspiration));
 syncOnCastPreview();
 });
 }
 if (eligibleCastCrbs.length > 0) {
  const crbHost = document.createElement("div");
  crbHost.id = "castConsumableBonusesHost";
  crbHost.className = "castPreControl";
  if (gmTargetCtrl && gmTargetCtrl.el && gmTargetCtrl.el.parentNode === controlsTop) controlsTop.insertBefore(crbHost, gmTargetCtrl.el);
  else controlsTop.appendChild(crbHost);
  const renderCastCrbSection = () => {
   crbHost.replaceChildren();
   _renderConsumableRollBonusesSection(crbHost, eligibleCastCrbs, selectedCastCrbIds, profile, session, {
    id: "castConsumableBonuses",
    sectionClass: "weaponRiderSection",
    rowAttr: "castConsumableBonusRow",
    btnAttr: "castConsumableBonusId",
    onToggle: itemId => {
     if (selectedCastCrbIds.has(itemId)) selectedCastCrbIds.delete(itemId);
     else selectedCastCrbIds.add(itemId);
     renderCastCrbSection();
     syncOnCastPreview();
    }
   });
  };
  renderCastCrbSection();
 }
 if (focusStatus.blocked) {
 focusBar = document.createElement("div");
 if (gmTargetCtrl && gmTargetCtrl.el && gmTargetCtrl.el.parentNode === controlsTop) controlsTop.insertBefore(focusBar, gmTargetCtrl.el);
 else controlsTop.appendChild(focusBar);
 focusBar.id = "castFocusNotice";
 focusBar.className = "weaponQuickToggles row wrap castPreControl";
 focusBar.setAttribute("role", "status");
 focusBar.dataset.castFocusBlocked = "true";
 appendText(focusBar, "span", focusStatus.reason).className = "actionReqPill is-weapon-unusable";
 if (focusStatus.carriedFocus && typeof adapter.update === "function") {
 const cf = focusStatus.carriedFocus;
 const eqBtn = appendText(focusBar, "button", "Equip " + cf.name);
 eqBtn.type = "button";
 eqBtn.className = "swActionUseBtn is-primary-choice";
 eqBtn.dataset.castQuickEquipFocus = "true";
 eqBtn.setAttribute("aria-label", "Equip " + cf.name + " as tech focus");
 const doEquipFocus = () => {
 adapter.update("Equipped " + cf.name, next => {
 if (!next || !Array.isArray(next.equipped)) return;
 const target = next.equipped.find(e => e && !e.stored && (cf.id != null ? e.id === cf.id : (normalizeName(e.name) === normalizeName(cf.name) && (itemEquippedQty(e)) <= 0)));
 if (!target) return;
 for (const other of next.equipped) {
 if (!other || other === target || other.stored) continue;
 const otherEq = itemEquippedQty(other);
 if (otherEq <= 0) continue;
 const otherRule = typeof itemRule === "function" ? itemRule(other.name, other) : null;
 if (equipmentGroup(otherRule) === "focus") {
 setItemEquippedQty(other, 0);
 }
 }
 setItemEquippedQty(target, 1);
 normalizeEquippedQuantities(next);
 }, { spendTurnSlot: false });
 if (typeof adapter.onAfterEquipmentChange === "function") {
 adapter.onAfterEquipmentChange({ itemName: cf.name, action: "equipFocus" });
 } else if (adapter.combatantId && typeof renderGmWorkspace === "function") {
 renderGmWorkspace();
 }
 if (castDraft) castDraft.disableAutoSkip = true;
 renderCastChooser();
 };
 eqBtn.addEventListener("click", () => {
 const cfRule = typeof itemRule === "function" ? itemRule(cf.name, cf.item) : null;
 if (focusStatus.swapConflict && typeof confirmEquipWithSwaps === "function") {
 confirmEquipWithSwaps({
 session,
 itemName: cf.name,
 rule: cfRule || { name: cf.name, castingFocus: { domain: "tech", mount: cf.mount || "forearm" } },
 excludeItemId: cf.id,
 trigger: eqBtn,
 confirmLabel: "Equip & unequip",
 onConfirm: () => doEquipFocus()
 });
 } else {
 doEquipFocus();
 }
 });
 }
 const bypassBtn = appendText(focusBar, "button", "Cast without focus (override)");
 bypassBtn.type = "button";
 bypassBtn.className = "swPropChip";
 bypassBtn.dataset.castFocusBypass = "true";
 bypassBtn.setAttribute("aria-pressed", "false");
 bypassBtn.addEventListener("click", () => {
 bypassCastingFocus = !bypassCastingFocus;
 bypassBtn.setAttribute("aria-pressed", String(bypassCastingFocus));
 focusBar.dataset.castFocusBlocked = String(!bypassCastingFocus);
 syncCastDisabled();
 });
 }
 const row = appendText(controlsTop, "div", "");
 row.className = "row wrap castActionRow";
 row.style.marginTop = "12px";
 const isNonGmSavePower = Boolean(
  !isGmCast && !gmTargetCtrl
  && power.combat?.delivery !== "weapon_attack"
  && (power.combat?.delivery === "save" || Boolean(power.combat?.hasSave && power.combat?.saveAbility))
 );
 const buildSaveDamageComponents = (statsObj, extraFlatBonus = 0, maximizeMod = null) => {
  const dmgRolls = (Array.isArray(statsObj?.rolls) ? statsObj.rolls : []).filter(r => r && (!r.kind || r.kind === "damage"));
  const comps = [];
  for (const r of dmgRolls) {
   const count = Math.max(0, Math.trunc(Number(r.diceCount) || 0));
   const die = Math.max(0, Math.trunc(Number(r.dieSize) || 0));
   const bonus = Math.trunc((Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0));
   if (count > 0 || bonus !== 0) {
    comps.push({
     count,
     die,
     bonus,
     damageType: String(r.damageType || "").trim().toLowerCase(),
     ...(r.minRollPerDie ? { minRollPerDie: r.minRollPerDie } : {}),
     ...(maximizeMod ? { maximize: true } : {})
    });
   }
  }
  const addFlat = Math.trunc(Number(extraFlatBonus) || 0);
  if (addFlat > 0) {
   const primaryType = comps[0]?.damageType || "";
   comps.push({ count: 0, die: 0, bonus: addFlat, damageType: primaryType });
  }
  return comps;
 };
 const buildSaveRiders = (statsObj, curProf, curSess) => {
  const out = [];
  const seenNote = new Set();
  const seenCond = new Set();
  const pushNote = (txt, timing = "any") => {
   const clean = String(txt || "").trim();
   if (!clean) return;
   const key = timing + "::" + clean.toLowerCase();
   if (seenNote.has(key)) return;
   seenNote.add(key);
   out.push({ timing, note: clean });
  };
  for (const cond of (Array.isArray(power.effects?.appliesConditions) ? power.effects.appliesConditions : [])) {
   const clean = String(cond || "").trim();
   if (!clean) continue;
   const key = clean.toLowerCase();
   if (seenCond.has(key)) continue;
   seenCond.add(key);
   out.push({ timing: "onFailedSave", condition: clean });
  }
  for (const r of (Array.isArray(statsObj?.rolls) ? statsObj.rolls : [])) {
   if (!r || !r.label) continue;
   const lbl = interpolateRuleTokens(String(r.label), curProf, curSess, { power, alignment: power.alignment || "" }).trim();
   if (!lbl) continue;
   const rawTiming = String(r.timing || r.trigger || "").trim();
   const timing = (rawTiming === "onFailedSave" || rawTiming === "onSave") ? rawTiming : "any";
   pushNote(lbl, timing);
  }
  for (const n of (Array.isArray(power.effects?.notes) ? power.effects.notes : [])) {
   const rawTxt = (n && typeof n === "object") ? (n.text || n.note || "") : n;
   const txt = interpolateRuleTokens(String(rawTxt || ""), curProf, curSess, { power, alignment: power.alignment || "" }).trim();
   if (!txt) continue;
   const rawTiming = (n && typeof n === "object") ? String(n.timing || n.trigger || "").trim() : "";
   const timing = (rawTiming === "onFailedSave" || rawTiming === "onSave") ? rawTiming : "any";
   pushNote(txt, timing);
  }
  return out;
 };
 const showResolvedCast = (opt, extraC, usedSurge, usedFec, gmResResult = null, usedAnimWeapons = null, usedOnCastMods = [], effLvl = opt.level, appliedCompanionNote = "", autoSkipped = false, usedInspiration = false, usedCrbs = []) => {
 const curChar = adapter.getActor();
 const curProf = curChar?.profile || profile;
 const curSess = curChar?.session || session;
 const postCasting = curChar ? castingStats(curProf, curSess) : casting;
 const resolvedLvl = Math.max(opt.level || 0, Number(effLvl) || 0);
 const postStats = parsePowerCombatStats(power, resolvedLvl, postCasting, curProf, curSess);
 const postPool = castingPoolState(curProf, curSess, power, postCasting);
 const pType = postPool.poolType;
 const totalSpent = opt.freeCastId ? extraC : (opt.cost + extraC);
 const activeMax = postPool.poolMax;
 let remStr = "";
 if (opt.freeCastId && opt.freeCastId.startsWith("sbInnate:")) {
 const postSpent = Number(curSess?.spent?.[opt.freeCastId]) || 0;
 const postLeft = Math.max(0, (opt.freeMax || 1) - postSpent);
 remStr = postLeft + "/" + (opt.freeMax || 1) + " innate uses left";
 } else if (activeMax > 0) {
 remStr = postPool.baseRemaining + "/" + postPool.poolMax + " " + pType + " Points left";
 } else {
 remStr = "Innate casting";
 }
 const ptsUnitShort = pType === "Tech" ? "TP" : (pType === "Focus" ? "Focus" : "FP");
 const resolvedStepSummary = (opt.level > 0 ? ("Level " + opt.level) : "At-Will")
 + (totalSpent > 0 ? (" · −" + totalSpent + " " + ptsUnitShort) : " · Free");
 const configureStepSummary = opt.level > 0 ? ("Level " + opt.level) : "At-Will";
 const resolvedTitleSuffix = opt.level > 0
 ? (resolvedLvl > opt.level ? (" at Level " + opt.level + " (as Level " + resolvedLvl + ")") : (" at Level " + opt.level))
 : " (At-Will)";
 const costSummary = (totalSpent > 0 ? ("−" + totalSpent + " " + pType + " " + (totalSpent === 1 ? "point" : "points") + " · ") : "Free cast · ") + remStr;
 const awSum = typeof formatAnimatedWeaponSummary === "function" ? formatAnimatedWeaponSummary(usedAnimWeapons) : "";
 const usedFecDetailed = usedFec.map(fn => {
 const fo = fecOptions.find(o => o.name === fn);
 return fo ? (fn + " (" + formatFecOptionCostLabel(fo, opt.level) + ")") : fn;
 });
 const usedExtOpt = fecOptions.find(o => usedFec.includes(o.name) && o.spec?.doublesDuration);
 const usedExtInfo = usedExtOpt ? resolveExtendedPowerDuration(power, usedExtOpt.spec?.maxDurationHours || 24) : null;
 const usedOnCastDetailed = (Array.isArray(usedOnCastMods) ? usedOnCastMods : []).map(m => {
  const labelName = m.companionName ? (m.companionName + ": " + (m.grantName || m.name || "Boost")) : (m.name || m.grantName || "Modifier");
  return m.shortEffect ? (labelName + " (" + m.shortEffect + ")") : labelName;
 });
 const selectedDamageRiders = new Map();
 const damageRiderOptions = new Map();
 const damageRiderUndoStack = [];
 const refundAllCastDamageRiders = () => {
  let pops = 0;
  while (damageRiderUndoStack.length > 0) {
   damageRiderUndoStack.pop();
   if (adapter.undo) { adapter.undo(); pops += 1; }
  }
  if (pops > 0 && adapter.onAfterUndo) adapter.onAfterUndo();
  selectedDamageRiders.clear();
  return pops;
 };
 const resolveCastDamageRiders = (liveActor, dmgComps, delivery = "attack") => {
  if (isGmCast || gmTargetCtrl || !Array.isArray(dmgComps) || !dmgComps.length) return { eligible: [], all: [] };
  const dmgTypes = dmgComps.map(c => String(c?.damageType || "").trim().toLowerCase()).filter(Boolean);
  const primaryDamageType = dmgTypes[0] || "";
  const pTypeLow = String(power.type || "").trim().toLowerCase();
  const scopes = pTypeLow.includes("tech")
   ? ["techPower", "techPowerOrFeature", "power"]
   : (pTypeLow.includes("force") ? ["forcePower", "forcePowerOrFeature", "power"] : ["power"]);
  const isOwnTurn = liveActor.session?.playerCombat?.active ? liveActor.session.playerCombat.phase !== "offTurn" : true;
  return _resolveDamageRidersForScopes(liveActor.profile, liveActor.session, scopes, {
   primaryDamageType,
   damageTypes,
   powerTier: resolvedLvl > 0 ? "leveled" : "atWill",
   powerDelivery: delivery,
   isOwnTurn
  });
 };
 const makeCastDamageRiderHandlers = (liveActor, rerenderFn) => ({
  onOptionChange: () => rerenderFn(),
  onAdjustPoints: (dr, rKey, tTitle, selEntry, optState, pts) => {
   if (typeof refundDamageRiderSpendPure !== "function" || typeof applyDamageRiderSpendPure !== "function") return;
   const prevEntry = { ...selEntry };
   const simRef = refundDamageRiderSpendPure(liveActor.session, prevEntry.receipt, { mutateInPlace: false });
   const simApp = simRef.ok ? applyDamageRiderSpendPure(liveActor.profile, simRef.session, dr, { mutateInPlace: false, pointsSpent: pts }) : { ok: false, reason: simRef.reason };
   if (!simApp.ok) {
    if (adapter.notify) adapter.notify(simApp.reason || "Insufficient resources");
    return;
   }
   let newReceipt = null;
   const r = adapter.update("Adjust " + tTitle + " (" + pts + ")", (nx, prof) => {
    refundDamageRiderSpendPure(nx, prevEntry.receipt, { mutateInPlace: true });
    const res = applyDamageRiderSpendPure(prof || liveActor.profile, nx, dr, { mutateInPlace: true, pointsSpent: pts });
    if (res.ok) newReceipt = res.receipt;
   }, { spendTurnSlot: false });
   if (r !== false && newReceipt) {
    optState.pointsSpent = pts;
    selectedDamageRiders.set(rKey, { ...selEntry, pointsSpent: pts, receipt: newReceipt });
    damageRiderUndoStack.push({ action: "adjust", key: rKey, prevEntry });
   }
   rerenderFn();
  },
  onToggleInclude: (dr, rKey, tTitle, optState) => {
   const needsSpend = Boolean(dr.cost?.pool || dr.dualResource?.resourceId || dr.cadence === "oncePerTurn" || dr.cadence === "oncePerRound");
   if (needsSpend && typeof applyDamageRiderSpendPure === "function") {
    const check = applyDamageRiderSpendPure(liveActor.profile, liveActor.session, dr, { mutateInPlace: false, pointsSpent: optState.pointsSpent });
    if (!check.ok) {
     if (adapter.notify) adapter.notify(check.reason || ("Cannot include " + tTitle));
     return;
    }
    let receipt = null;
    const r = adapter.update("Include " + tTitle, (nx, prof) => {
     const res = applyDamageRiderSpendPure(prof || liveActor.profile, nx, dr, { mutateInPlace: true, pointsSpent: optState.pointsSpent });
     if (res.ok) receipt = res.receipt;
    }, { spendTurnSlot: false });
    if (r !== false && receipt) {
     selectedDamageRiders.set(rKey, { rider: dr, pointsSpent: optState.pointsSpent, chosenDamageType: optState.chosenDamageType, extraFlatAmount: optState.extraFlatAmount, receipt, mutated: true });
     damageRiderUndoStack.push({ action: "include", key: rKey, receipt });
    }
   } else {
    selectedDamageRiders.set(rKey, { rider: dr, pointsSpent: optState.pointsSpent, chosenDamageType: optState.chosenDamageType, extraFlatAmount: optState.extraFlatAmount, receipt: null, mutated: false });
   }
   rerenderFn();
  },
  onToggleRemove: (_dr, rKey, tTitle, selEntry) => {
   if (selEntry?.mutated && selEntry.receipt && typeof refundDamageRiderSpendPure === "function") {
    const r = adapter.update("Remove " + tTitle, nx => {
     refundDamageRiderSpendPure(nx, selEntry.receipt, { mutateInPlace: true });
    }, { spendTurnSlot: false });
    if (r !== false) {
     selectedDamageRiders.delete(rKey);
     damageRiderUndoStack.push({ action: "remove", key: rKey, prevEntry: selEntry });
    }
   } else {
    selectedDamageRiders.delete(rKey);
   }
   rerenderFn();
  }
 });
 const appendFooterActions = (parentEl, rerenderFn = null) => {
  const actRow = appendText(parentEl, "div", "");
  actRow.className = "castResolvedActions";
  if (adapter.undo) {
   const undoBtn = appendText(actRow, "button", "Undo");
   undoBtn.type = "button";
   undoBtn.addEventListener("click", () => {
    if (damageRiderUndoStack.length > 0 && rerenderFn) {
     const popped = damageRiderUndoStack.pop();
     adapter.undo();
     if (adapter.onAfterUndo) adapter.onAfterUndo();
     if (popped?.key) {
      if (popped.action === "include") selectedDamageRiders.delete(popped.key);
      else if ((popped.action === "remove" || popped.action === "adjust") && popped.prevEntry) {
       selectedDamageRiders.set(popped.key, popped.prevEntry);
       if (damageRiderOptions.has(popped.key)) {
        const opt = damageRiderOptions.get(popped.key);
        opt.pointsSpent = popped.prevEntry.pointsSpent;
        opt.chosenDamageType = popped.prevEntry.chosenDamageType;
        opt.extraFlatAmount = popped.prevEntry.extraFlatAmount;
       }
      }
     }
     rerenderFn();
     return;
    }
    refundAllCastDamageRiders();
    adapter.undo();
    if (adapter.onAfterUndo) adapter.onAfterUndo();
    if (dialogEl) delete dialogEl.dataset.saveStep;
    if (castDraft) {
     castDraft._saveStepNavigate = null;
     castDraft.stage = "options";
     castDraft.disableAutoSkip = true;
     renderCastChooser();
    }
   });
  }
  const againBtn = appendText(actRow, "button", "Cast again");
  againBtn.type = "button";
  againBtn.addEventListener("click", () => {
   refundAllCastDamageRiders();
   damageRiderOptions.clear();
   if (dialogEl) delete dialogEl.dataset.saveStep;
   if (castDraft) {
    castDraft._saveStepNavigate = null;
    castDraft.stage = "options";
    castDraft.disableAutoSkip = true;
    renderCastChooser();
   }
  });
  const doneBtn = appendText(actRow, "button", "Done");
  doneBtn.type = "button";
  doneBtn.className = "primaryBtn";
  doneBtn.addEventListener("click", () => getElementById("castDialog")?.close());
  return actRow;
 };
 const appendCrossFeatureTriggerItems = (parentEl, trigActor, onlyUnshown = null, onlyGainResource = false) => {
  const resolvedTriggers = resolveCrossFeatureTriggers(trigActor.profile, trigActor.session, power.name);
  const items = resolvedTriggers.filter(t => {
   if (!t) return false;
   if (onlyGainResource && !(t.kind === "gainResource" && t.resourceId)) return false;
   if (onlyUnshown && onlyUnshown.has(t.label || t.sourceName || "")) return false;
   return true;
  });
  if (!items.length) return false;
  const tStrip = appendText(parentEl, "div", "");
  tStrip.className = "castTriggerStrip";
  for (const trig of items) {
   const tItem = appendText(tStrip, "div", "");
   tItem.className = "castTriggerItem";
   const tText = interpolateRuleTokens(trig.prompt || trig.note || "", trigActor.profile, trigActor.session, { power, alignment: power?.alignment || "" });
   const tLabel = trig.label || trig.sourceName || "Feature";
   const tRow = appendText(tItem, "small", "");
   tRow.className = "muted";
   if (trig.source) {
    tRow.append(createRuleLink(tLabel, trig.source, { profile: trigActor.profile, session: trigActor.session }));
    tRow.append(document.createTextNode(": " + tText));
   } else {
    tRow.textContent = tLabel + ": " + tText;
   }
   if (trig.kind === "gainResource" && trig.resourceId && adapter.update) {
    const amt = Math.max(1, Number(trig.amount) || 1);
    const gBtn = appendText(tItem, "button", "");
    gBtn.type = "button";
    gBtn.className = "swPropChip";
    const syncGainBtn = () => {
     const latest = adapter.getActor() || trigActor;
     const resNow = characterResources(latest.profile, latest.session).find(r => r.id === trig.resourceId);
     const cVal = resNow ? resNow.value : 0;
     const mVal = resNow ? resNow.max : 1;
     const atMax = cVal >= mVal;
     gBtn.textContent = atMax
      ? ((trig.label || "Resource") + " at max (" + cVal + "/" + mVal + ")")
      : ("Gain +" + amt + " " + (trig.label || "Resource") + " (" + cVal + "/" + mVal + ")");
     gBtn.disabled = atMax;
    };
    syncGainBtn();
    gBtn.addEventListener("click", () => {
     adapter.update("Gained +" + amt + " " + (trig.label || trig.resourceId) + " (" + power.name + ")", (next, prof) => {
      const activeProf = prof || adapter.getActor()?.profile || profile;
      const resNow = characterResources(activeProf, next).find(r => r.id === trig.resourceId);
      const maxNow = resNow ? resNow.max : 1;
      const curVal = resNow ? resNow.value : 0;
      const curSpent = Math.max(0, maxNow - curVal);
      next.spent = next.spent || {};
      next.spent[trig.resourceId] = Math.max(0, curSpent - amt);
     });
     syncGainBtn();
    });
   }
  }
  return true;
 };
 if (isNonGmSavePower) {
  let activeSaveOutcome = "";
  const pNumsNow = powerCastingNumbers(postCasting, power, curProf, curSess);
  const abilFull = _normalizeCastingAbilityName(power.combat?.saveAbility) || String(power.combat?.saveAbility || "").trim();
  const saveDc = Number.isFinite(Number(pNumsNow?.dc)) ? Math.trunc(Number(pNumsNow.dc)) : null;
  const rawSaveEff = String(power.combat?.saveEffect || "").trim().toLowerCase();
  const surgeBonus = (usedSurge && postStats.powerSurge) ? postStats.powerSurge.bonus : 0;
  const onCastBonusDmg = (Array.isArray(usedOnCastMods) ? usedOnCastMods : [])
   .filter(m => m?.castModifier?.kind === "bonusDamage")
   .reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, curProf, curSess), 0);
  const maximizeMod = (Array.isArray(usedOnCastMods) ? usedOnCastMods : []).find(m => m?.castModifier?.kind === "maximizeDamage") || null;
  const saveDmgComps = buildSaveDamageComponents(postStats, surgeBonus + onCastBonusDmg, maximizeMod);
  const saveRiders = buildSaveRiders(postStats, curProf, curSess);
  const stateChanges = [
   {
    kind: "resource",
    label: totalSpent > 0 ? (pType + " Points") : "Cast Cost",
    detail: (totalSpent > 0 ? ("−" + totalSpent + " " + pType + " " + (totalSpent === 1 ? "point" : "points")) : "Free cast") + " · " + remStr
   }
  ];
  if (power.concentration) stateChanges.push({ kind: "concentration", label: "Concentration", detail: "Concentrating on " + power.name });
  if (usedInspiration) stateChanges.push({ kind: "inspiration", label: "Inspiration", detail: "Spent Inspiration (Advantage)" });
  if (usedFecDetailed.length) stateChanges.push({ kind: "fec", label: "Force-Empowered Casting", detail: usedFecDetailed.join(", ") });
  if (usedOnCastDetailed.length) stateChanges.push({ kind: "modifier", label: "On-Cast Modifiers", detail: usedOnCastDetailed.join(", ") });
  if (usedSurge) {
   stateChanges.push({
    kind: "powerSurge",
    label: "Power Surge",
    detail: "Applied" + (postStats.powerSurge ? (" (" + postStats.powerSurge.left + "/" + postStats.powerSurge.max + " left)") : "")
   });
  }
  if (usedExtInfo?.extended) stateChanges.push({ kind: "duration", label: "Duration", detail: usedExtInfo.duration });
  if (awSum) stateChanges.push({ kind: "deployable", label: "Animated Weapons", detail: awSum });
  if (appliedCompanionNote) stateChanges.push({ kind: "companion", label: "Companion Target", detail: appliedCompanionNote });
  const renderSaveStep = () => {
   const isResultStep = activeSaveOutcome === "fail" || activeSaveOutcome === "success";
   const liveActor = adapter.getActor() || { profile: curProf, session: curSess };
   if (castDraft) castDraft.stage = "resolved";
   if (dialogEl) {
    dialogEl.dataset.stage = "resolved";
    dialogEl.dataset.saveStep = isResultStep ? "result" : "outcome";
    dialogEl.dataset.autoSkipped = autoSkipped ? "true" : "false";
   }
   mountCastBreadcrumbs(buildCastDialogFlowModel(liveActor.profile, liveActor.session, power, {
    stage: isResultStep ? "result" : "outcome",
    resolved: true,
    isSavePower: true,
    saveOutcome: activeSaveOutcome,
    autoSkipped,
    role,
    powerName: power.name,
    kind,
    powerType,
    configureSummary: configureStepSummary,
    resolvedSummary: resolvedStepSummary
   }));
   for (const el of body.querySelectorAll(".castPreControl")) el.hidden = true;
   controlsTop.replaceChildren();
   const banner = appendText(controlsTop, "div", "");
   banner.className = "castResolvedBanner";
   if (autoSkipped) banner.dataset.autoSkipped = "true";
   const head = appendText(banner, "div", "");
   head.className = "castResolvedHead";
   appendText(head, "span", "Cast " + power.name + resolvedTitleSuffix).className = "castResolvedTitle";
   appendText(head, "span", costSummary).className = "castResolvedPool";
   if (!isResultStep) {
    const resStrip = appendText(banner, "div", "");
    resStrip.className = "castCombatStrip";
    resStrip.style.marginBottom = "0";
    _populateCombatStrip(resStrip, postStats, usedSurge, true, usedOnCastMods, { spendInspiration: Boolean(usedInspiration) });
    const outSec = appendText(controlsTop, "section", "");
    outSec.id = "castSaveOutcomeSection";
    outSec.className = "weaponOutcomeSection";
    outSec.dataset.saveOutcomePicker = "true";
    outSec.setAttribute("aria-label", "Saving throw outcome");
    appendText(outSec, "div", abilFull + " saving throw" + (saveDc !== null ? (" · DC " + saveDc) : "")).className = "weaponRiderSubhead";
    const grp = appendText(outSec, "div", "");
    grp.className = "weaponOutcomeGroup";
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", "Choose save outcome");
    const failBtn = appendText(grp, "button", "Failed Save");
    failBtn.type = "button";
    failBtn.className = "weaponOutcomeBtn";
    failBtn.dataset.saveOutcome = "fail";
    failBtn.addEventListener("click", () => {
     activeSaveOutcome = "fail";
     renderSaveStep();
    });
    const saveBtn = appendText(grp, "button", "Saved");
    saveBtn.type = "button";
    saveBtn.className = "weaponOutcomeBtn";
    saveBtn.dataset.saveOutcome = "success";
    saveBtn.addEventListener("click", () => {
     activeSaveOutcome = "success";
     renderSaveStep();
    });
    const actRow = appendText(controlsTop, "div", "");
    actRow.className = "castResolvedActions";
    if (adapter.undo) {
     const undoBtn = appendText(actRow, "button", "Undo");
     undoBtn.type = "button";
     undoBtn.addEventListener("click", () => {
      adapter.undo();
      if (adapter.onAfterUndo) adapter.onAfterUndo();
      if (dialogEl) delete dialogEl.dataset.saveStep;
      if (castDraft) {
       castDraft._saveStepNavigate = null;
       castDraft.stage = "options";
       castDraft.disableAutoSkip = true;
       renderCastChooser();
      }
     });
    }
    const doneBtn = appendText(actRow, "button", "Done");
    doneBtn.type = "button";
    doneBtn.className = "primaryBtn";
    doneBtn.addEventListener("click", () => getElementById("castDialog")?.close());
    return;
   }
   // Dedicated Resolve Result page (Post-Outcome Page Isolation)
   const resModel = buildSaveResolutionResultModel(liveActor.profile, liveActor.session, {
    perspective: "source",
    outcome: activeSaveOutcome,
    ability: abilFull,
    dc: saveDc,
    damageComponents: saveDmgComps,
    saveEffect: rawSaveEff || "none",
    halfOnSuccess: rawSaveEff === "half",
    onSuccessMultiplier: rawSaveEff === "full" ? 1 : undefined,
    riders: saveRiders,
    targetName: power.name,
    featureName: power.name,
    stateChanges
   });
   const refStrip = appendText(controlsTop, "div", "");
   refStrip.id = "castSaveResultSummary";
   refStrip.className = "weaponResultSummary";
   refStrip.dataset.castSaveResultSummary = "true";
   refStrip.setAttribute("aria-live", "polite");
   const addCell = (key, label, value, valCls = "weaponResultValue") => {
    const c = appendText(refStrip, "div", "");
    c.className = "weaponResultCell";
    c.dataset.resultCell = key;
    appendText(c, "span", label).className = "weaponResultLabel";
    appendText(c, "strong", value).className = valCls;
   };
   addCell("outcome", "Outcome", resModel.outcomeLabel, "weaponResultValue" + (resModel.outcome === "success" ? " is-miss" : ""));
   const dcParts = [];
   if (resModel.saveMath.effectiveDc !== null) dcParts.push("DC " + resModel.saveMath.effectiveDc);
   if (resModel.ability) dcParts.push(resModel.ability);
   if (resModel.saveMath.needLabel) dcParts.push(resModel.saveMath.needLabel);
   if (dcParts.length) addCell("saveMath", "Save DC & Math", dcParts.join(" · "));
   const showSaveDamageRiders = Boolean(!isGmCast && !gmTargetCtrl && resModel.damage.hasDamage && resModel.damage.multiplier > 0);
   const savePrimaryDmgType = saveDmgComps[0]?.damageType || "";
   const saveDrResolved = showSaveDamageRiders ? resolveCastDamageRiders(liveActor, saveDmgComps, "save") : { eligible: [], all: [] };
   const saveDrMods = (showSaveDamageRiders && selectedDamageRiders.size > 0 && typeof computeSelectedDamageRiderModifiers === "function")
    ? computeSelectedDamageRiderModifiers(liveActor.profile, liveActor.session, Array.from(selectedDamageRiders.values()), { isCrit: false, primaryDamageType: savePrimaryDmgType })
    : null;
   if (resModel.damage.hasDamage) {
    const dmgParts = [];
    const baseEffNot = resModel.damage.effectiveNotation;
    const adjNot = (saveDrMods && Array.isArray(saveDrMods.components) && saveDrMods.components.length && typeof formatDamageRiderAdjustedDamage === "function")
     ? formatDamageRiderAdjustedDamage(saveDmgComps, saveDrMods)
     : baseEffNot;
    if (adjNot) dmgParts.push(adjNot);
    if (resModel.damage.multiplierLabel) dmgParts.push(resModel.damage.multiplierLabel);
    if (postStats.hasBogan && resModel.damage.multiplier > 0) {
     dmgParts.push(postStats.boganMinPerDie ? ("Min " + postStats.boganMinPerDie + "/d" + postStats.dieSize) : "Bogan min roll");
    }
    if (postStats.powerAdept && resModel.damage.multiplier > 0) {
     dmgParts.push("Treat 1s as " + postStats.powerAdept.minDieValue + "s");
    }
    addCell("damage", "Damage", dmgParts.join(" · "), "weaponResultValue" + (resModel.damage.multiplier === 0 ? " is-miss" : ""));
   }
   const effectsSec = appendText(controlsTop, "section", "");
   effectsSec.id = "castSaveEffects";
   effectsSec.className = "weaponRiderSection";
   effectsSec.setAttribute("aria-label", "Save resolution effects");
   let renderedAny = false;
   if (showSaveDamageRiders && saveDrResolved.eligible.length) {
    renderedAny = true;
    _renderDamageRiderRows(effectsSec, saveDrResolved.eligible, {
     id: "castSaveDamageTriggers",
     profile: liveActor.profile,
     session: liveActor.session,
     selectedMap: selectedDamageRiders,
     optionsMap: damageRiderOptions,
     isCrit: false,
     primaryDamageType: savePrimaryDmgType,
     ...makeCastDamageRiderHandlers(liveActor, renderSaveStep)
    });
   }
   const riderLines = [
    ...resModel.riders.conditions.map(c => "Condition: " + c),
    ...resModel.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
    ...resModel.riders.secondaryTargets.map(st => "Secondary target: " + (typeof st === "string" ? st : (st.label || st.summary || String(st)))),
    ...resModel.riders.notes
   ];
   if (riderLines.length) {
    renderedAny = true;
    const remWrap = appendText(effectsSec, "div", "");
    remWrap.className = "weaponRiderGroup";
    appendText(remWrap, "div", "Save Effects").className = "weaponRiderSubhead";
    for (const line of riderLines) appendText(remWrap, "p", line).className = "weaponRiderSummary";
   }
   const cfList = resolveCrossFeatureTriggers(liveActor.profile, liveActor.session, power.name);
   const interactiveGainTriggers = cfList.filter(t => t && t.kind === "gainResource" && t.resourceId);
   const interactiveGainNames = new Set(interactiveGainTriggers.map(t => normalizeName(t.label || t.sourceName || "")).filter(Boolean));
   const saveDrNames = new Set((showSaveDamageRiders ? (saveDrResolved.eligible || []) : []).flatMap(r => [
    normalizeName(r?.name || ""),
    normalizeName(r?.title || ""),
    normalizeName(r?.canonicalKey || "")
   ]).filter(Boolean));
   const extraGrants = (resModel.grants?.all || []).filter(g => {
    if (!g || !(g.name || g.featureName || g.title)) return false;
    const gNorm = normalizeName(g.name || g.featureName || g.title || "");
    if (g.kind === "crossFeatureTrigger" && interactiveGainNames.has(gNorm)) return false;
    if (saveDrNames.has(gNorm)) return false;
    return true;
   });
   if (extraGrants.length || interactiveGainTriggers.length) {
    renderedAny = true;
    const grp = appendText(effectsSec, "div", "");
    grp.className = "weaponRiderGroup";
    grp.dataset.riderGroup = "applicableGrants";
    appendText(grp, "div", "Applicable Grants").className = "weaponRiderSubhead";
    if (extraGrants.length) {
     const listEl = appendText(grp, "div", "");
     listEl.className = "weaponRiderList";
     for (const g of extraGrants) {
      const rowEl = appendText(listEl, "div", "");
      rowEl.className = "weaponRiderRow";
      const main = appendText(rowEl, "div", "");
      main.className = "weaponRiderMain";
      const gHead = appendText(main, "div", "");
      gHead.className = "weaponRiderHead";
      const gTitle = g.name || g.featureName || g.title || "Grant";
      const tBtn = appendText(gHead, "button", gTitle);
      tBtn.type = "button";
      tBtn.className = "ruleLink weaponRiderTitle";
      tBtn.addEventListener("click", ev => {
       const src = g.source || { kind: "feature", name: gTitle };
       if (openRuleElement(src, ev.currentTarget, { profile: liveActor.profile, session: liveActor.session })) return;
       showInfo(gTitle, [["Context", "Save outcome grant"]], g.note || g.summary || "");
      });
      const gSummary = g.summary || g.note || "";
      if (gSummary) appendText(main, "div", gSummary).className = "weaponRiderSummary";
     }
    }
    if (interactiveGainTriggers.length) {
     appendCrossFeatureTriggerItems(grp, liveActor, null, true);
    }
   }
   if (!renderedAny) {
    appendText(effectsSec, "p", "No additional save effects or downstream grants apply for this outcome.").className = "muted weaponResultHint";
   }
   if (resModel.stateChanges.length) {
    const chSec = appendText(controlsTop, "section", "");
    chSec.id = "castSaveStateChanges";
    chSec.className = "weaponRiderSection";
    chSec.dataset.castSaveStateChanges = "true";
    chSec.setAttribute("aria-label", "Itemized state changes");
    const chWrap = appendText(chSec, "div", "");
    chWrap.className = "weaponRiderGroup";
    appendText(chWrap, "div", "State Changes").className = "weaponRiderSubhead";
    for (const sc of resModel.stateChanges) {
     appendText(chWrap, "p", sc.detail ? (sc.label + ": " + sc.detail) : sc.label).className = "weaponRiderSummary";
    }
   }
   appendFooterActions(controlsTop, renderSaveStep);
  };
  if (castDraft) {
   castDraft._saveStepNavigate = (targetStep) => {
    if (targetStep === "outcome") {
     refundAllCastDamageRiders();
     activeSaveOutcome = "";
     renderSaveStep();
    } else if (targetStep === "configure") {
     refundAllCastDamageRiders();
     if (adapter.undo) {
      adapter.undo();
      if (adapter.onAfterUndo) adapter.onAfterUndo();
     }
     if (dialogEl) delete dialogEl.dataset.saveStep;
     castDraft._saveStepNavigate = null;
     castDraft.stage = "options";
     castDraft.disableAutoSkip = true;
     renderCastChooser();
    } else if (targetStep === "list" || targetStep === "roles") {
     refundAllCastDamageRiders();
     if (adapter.undo) {
      adapter.undo();
      if (adapter.onAfterUndo) adapter.onAfterUndo();
     }
     if (dialogEl) delete dialogEl.dataset.saveStep;
     castDraft._saveStepNavigate = null;
     castDraft.stage = "list";
     castDraft.disableAutoSkip = false;
     renderCastChooser();
    }
   };
  }
  renderSaveStep();
  return;
 }
 const nonSaveSurgeBonus = (usedSurge && postStats.powerSurge) ? postStats.powerSurge.bonus : 0;
 const nonSaveOnCastBonusDmg = (Array.isArray(usedOnCastMods) ? usedOnCastMods : [])
  .filter(m => m?.castModifier?.kind === "bonusDamage")
  .reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, curProf, curSess), 0);
 const nonSaveMaximizeMod = (Array.isArray(usedOnCastMods) ? usedOnCastMods : []).find(m => m?.castModifier?.kind === "maximizeDamage") || null;
 const nonSaveDmgComps = (!isGmCast && !gmTargetCtrl) ? buildSaveDamageComponents(postStats, nonSaveSurgeBonus + nonSaveOnCastBonusDmg, nonSaveMaximizeMod) : [];
 const nonSavePrimaryDmgType = nonSaveDmgComps[0]?.damageType || "";
 const renderNonSaveResolved = () => {
  const liveActor = adapter.getActor() || { profile: curProf, session: curSess };
  if (castDraft) {
   castDraft.stage = "resolved";
  }
  if (dialogEl) {
   dialogEl.dataset.stage = "resolved";
   delete dialogEl.dataset.saveStep;
   dialogEl.dataset.autoSkipped = autoSkipped ? "true" : "false";
  }
  mountCastBreadcrumbs(buildCastDialogFlowModel(liveActor.profile, liveActor.session, power, {
   stage: "resolved",
   resolved: true,
   isSavePower: false,
   autoSkipped,
   role,
   powerName: power.name,
   kind,
   powerType,
   configureSummary: configureStepSummary,
   resolvedSummary: resolvedStepSummary
  }));
  for (const el of body.querySelectorAll(".castPreControl")) el.hidden = true;
  controlsTop.replaceChildren();
  const banner = appendText(controlsTop, "div", "");
  banner.className = "castResolvedBanner";
  if (autoSkipped) banner.dataset.autoSkipped = "true";
  const head = appendText(banner, "div", "");
  head.className = "castResolvedHead";
  appendText(head, "span", "Cast " + power.name + resolvedTitleSuffix).className = "castResolvedTitle";
  appendText(head, "span", costSummary).className = "castResolvedPool";
  const resStrip = appendText(banner, "div", "");
  resStrip.className = "castCombatStrip";
  resStrip.style.marginBottom = "0";
  _populateCombatStrip(resStrip, postStats, usedSurge, true, usedOnCastMods, { spendInspiration: Boolean(usedInspiration), crbBonuses: Array.isArray(usedCrbs) ? usedCrbs : [] });
  const showNonSaveDr = Boolean(!isGmCast && !gmTargetCtrl && nonSaveDmgComps.length > 0);
  const nonSaveDrResolved = showNonSaveDr ? resolveCastDamageRiders(liveActor, nonSaveDmgComps, power.combat?.delivery || "attack") : { eligible: [], all: [] };
  const nonSaveDrMods = (showNonSaveDr && selectedDamageRiders.size > 0 && typeof computeSelectedDamageRiderModifiers === "function")
   ? computeSelectedDamageRiderModifiers(liveActor.profile, liveActor.session, Array.from(selectedDamageRiders.values()), { isCrit: false, primaryDamageType: nonSavePrimaryDmgType })
   : null;
  if (nonSaveDrMods && Array.isArray(nonSaveDrMods.components) && nonSaveDrMods.components.length && typeof formatDamageRiderAdjustedDamage === "function") {
   const adjRow = appendText(banner, "div", "");
   adjRow.className = "weaponResultSummary";
   adjRow.dataset.castPowerAdjustedDamage = "true";
   adjRow.setAttribute("aria-live", "polite");
   const cell = appendText(adjRow, "div", "");
   cell.className = "weaponResultCell";
   cell.dataset.resultCell = "damage";
   appendText(cell, "span", "Adjusted Damage").className = "weaponResultLabel";
   appendText(cell, "strong", formatDamageRiderAdjustedDamage(nonSaveDmgComps, nonSaveDrMods)).className = "weaponResultValue";
  }
  const usedCrbNotes = _formatConsumedCrbSummaryItems(usedCrbs);
  if (usedFecDetailed.length || usedOnCastDetailed.length || usedExtInfo?.extended || power.concentration || awSum || appliedCompanionNote || usedInspiration || usedCrbNotes.length) {
   const notes = [
    usedInspiration ? "Spent Inspiration (Advantage)" : "",
    ...usedCrbNotes,
    appliedCompanionNote,
    awSum,
    usedFecDetailed.length ? ("Force-Empowered: " + usedFecDetailed.join(", ")) : "",
    usedOnCastDetailed.length ? ("Modifiers: " + usedOnCastDetailed.join(", ")) : "",
    usedExtInfo?.extended ? ("Duration: " + usedExtInfo.duration) : "",
    power.concentration ? ("Concentrating on " + power.name) : ""
   ].filter(Boolean);
   appendText(banner, "small", notes.join(" · ")).className = "muted";
  }
  appendCrossFeatureTriggerItems(banner, liveActor);
  if (showNonSaveDr && nonSaveDrResolved.eligible.length) {
   _renderDamageRiderRows(banner, nonSaveDrResolved.eligible, {
    id: "castPowerDamageTriggers",
    profile: liveActor.profile,
    session: liveActor.session,
    selectedMap: selectedDamageRiders,
    optionsMap: damageRiderOptions,
    isCrit: false,
    primaryDamageType: nonSavePrimaryDmgType,
    ...makeCastDamageRiderHandlers(liveActor, renderNonSaveResolved)
   });
  }
  if (gmResResult && gmResResult.ok && typeof renderGmTargetResolutionOutcome === "function") {
   const outcomeEl = renderGmTargetResolutionOutcome(gmResResult, {
    encounterId: adapter.encounterId || null,
    inCastDialog: true,
    saveResolutionMeta: gmTargetCtrl && typeof gmTargetCtrl.getLastSaveResolutionMeta === "function"
     ? gmTargetCtrl.getLastSaveResolutionMeta()
     : null,
    onMutate: () => {
     if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
   });
   if (outcomeEl) banner.appendChild(outcomeEl);
  }
  appendFooterActions(banner, renderNonSaveResolved);
 };
 if (castDraft) {
  castDraft._saveStepNavigate = (targetStep) => {
   if (targetStep === "configure") {
    refundAllCastDamageRiders();
    if (adapter.undo) {
     adapter.undo();
     if (adapter.onAfterUndo) adapter.onAfterUndo();
    }
    castDraft._saveStepNavigate = null;
    castDraft.stage = "options";
    castDraft.disableAutoSkip = true;
    renderCastChooser();
   } else if (targetStep === "list" || targetStep === "roles") {
    refundAllCastDamageRiders();
    if (adapter.undo) {
     adapter.undo();
     if (adapter.onAfterUndo) adapter.onAfterUndo();
    }
    castDraft._saveStepNavigate = null;
    castDraft.stage = "list";
    castDraft.disableAutoSkip = false;
    renderCastChooser();
   }
  };
 }
 renderNonSaveResolved();
 };
 const executeCastOption = (opt, execOpts = {}) => {
 if (powerDeployableRaw && deployObjectChecked && typeof deployPowerObjectsIfAny !== "function" && typeof ensureDeployablesLoaded === "function" && !execOpts._depLoaded) {
 ensureDeployablesLoaded().then(() => executeCastOption(opt, { ...execOpts, _depLoaded: true }), () => executeCastOption(opt, { ...execOpts, _depLoaded: true }));
 return;
 }
 const track = Boolean(trackCheckbox?.checked);
 const extraFecC = extraFecCostForLevel(opt.level);
 const extraOnCastC = extraOnCastPointCostForLevel(opt.level);
 const extraC = extraFecC + extraOnCastC;
 const usedOnCastMods = getSelectedOnCastMods();
 const usedCompanionBoosts = getSelectedCompanionBoosts();
 const allUsedCastMods = [...usedOnCastMods, ...usedCompanionBoosts];
 const effLvl = resolveOnCastEffectiveLevel(opt.level, allUsedCastMods, power, casting);
 const usedSurge = Boolean(usePowerSurge && baseStats.powerSurge && baseStats.powerSurge.left > 0);
 const usedFec = [...selectedFec];
 const gmTargetResolution = gmTargetCtrl && typeof gmTargetCtrl.buildCastResolutionPayload === "function"
 ? gmTargetCtrl.buildCastResolutionPayload(effLvl, {
 trackEffect: track,
 concentration: Boolean(power.concentration)
 })
 : null;
 const hasQuickenedBonusNow = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
 const baseCastPeriodNow = activeBaseCastingPeriod();
 const effectiveCastingPeriod = (hasQuickenedBonusNow && baseCastPeriodNow === "Action")
 ? "BonusAction"
 : baseCastPeriodNow;
 const pickedAnimWeapons = weaponPickerCtrl ? weaponPickerCtrl.getSelected() : null;
 const extOptNow = selectedExtendedFec();
 const pickedRecipients = castRecipientPicker ? castRecipientPicker.getSelectedRecipients() : null;
 const targetCompanionIds = pickedRecipients
 ? pickedRecipients.filter(r => r.kind === "companion" && r.companionId).map(r => String(r.companionId))
 : [];
 const includesSelf = pickedRecipients
 ? pickedRecipients.some(r => r.kind === "self")
 : (selectedTargetScope !== "allies");
 const includesExternalAlly = pickedRecipients
 ? pickedRecipients.some(r => r.kind === "external")
 : (selectedTargetScope === "allies" || selectedTargetScope === "selfAndAllies");
 const companionHealAmount = (castCompanionHealInput && !castCompanionHealInput.closest(".castCompanionHealRow")?.hidden)
 ? Math.max(0, Math.floor(Number(castCompanionHealInput.value) || 0))
 : 0;
 const ashlaSel = ashlaRecipientPicker ? (ashlaRecipientPicker.getSelectedRecipients()[0] || null) : null;
 const applyAshlaSelf = hasAshla && (ashlaRecipientPicker ? ashlaSel?.kind === "self" : ashlaTarget === "self");
 const ashlaCompanionId = (hasAshla && ashlaSel?.kind === "companion" && ashlaSel.companionId)
 ? String(ashlaSel.companionId)
 : "";
 const appliedCompNames = [
 ...(pickedRecipients ? pickedRecipients.filter(r => r.kind === "companion").map(r => r.name || r.label) : []),
 ...(ashlaCompanionId && ashlaSel?.name ? [ashlaSel.name + " (Ashla)"] : [])
 ].filter(Boolean);
 const appliedCompanionNote = appliedCompNames.length ? ("Applied to " + [...new Set(appliedCompNames)].join(", ")) : "";
 const stagedCastCrbs = getSelectedCastCrbs();
 const endedCastCrbConcKeys = new Set();
 const gmResResult = castPower(power.name, opt.level, track, selectedChoice, choiceCfg?.multi ? [...selectedChoices] : null, {
 actorAdapter: adapter.isCustom ? (adapter.raw || adapter) : null,
 effectiveCastingPeriod,
 fecNames: usedFec,
 fecCost: extraFecC,
 onCastModifiers: usedOnCastMods,
 companionBoosts: usedCompanionBoosts,
 onCastPointCost: extraOnCastC,
 effectiveCastLevel: effLvl,
 extendedDuration: Boolean(extOptNow),
 extendedMaxHours: Number(extOptNow?.spec?.maxDurationHours) || 24,
 freeCastId: opt.freeCastId || "",
 freeMax: opt.freeMax || 0,
 isInnateAtWill: Boolean(opt.isInnateAtWill),
 costOverride: Number.isFinite(opt.costOverride) ? opt.costOverride : undefined,
 applyAshlaSelf,
 ashlaCompanionId,
 targetScope: selectedTargetScope || "",
 includesSelf,
 includesExternalAlly,
 targetCompanionIds,
 companionHealAmount,
 usePowerSurge: usedSurge,
 spendInspiration: Boolean(canCastInspire && spendInspiration),
 readiedRelease: isReadiedRelease,
 powerPreSpent: Boolean(isPowerPreSpent || opt.preSpent),
 skipTurnSlotSpend,
 animatedWeapons: pickedAnimWeapons,
 deployObject: deployObjectChecked,
 deployMode: selectedDeployMode,
 gmTargetResolution,
 ...(stagedCastCrbs.length ? {
  onBeforeCommit: (next, activeProf) => {
   const cRes = consumeConsumableRollBonusesPure(next, stagedCastCrbs, { profile: activeProf || profile });
   for (const ec of (cRes?.receipt?.endedConcentrations || [])) {
    if (ec?.powerName) endedCastCrbConcKeys.add(normalizeName(ec.powerName));
   }
  }
 } : {})
 });
 const committedCastCrbs = stagedCastCrbs.map(c => ({
  ...c,
  endedConcentration: Boolean(c.endsPowerOnUse && endedCastCrbConcKeys.has(normalizeName(c.specEffectName || c.effectName || c.label || "")))
 }));
 selectedCastCrbIds.clear();
 const spentInspNow = Boolean(canCastInspire && spendInspiration);
 spendInspiration = false;
 if (typeof castDraft?.onCastComplete === "function") { try { castDraft.onCastComplete({ powerName: power.name, castLevel: opt.level, result: gmResResult }); } catch {} }
 showResolvedCast(opt, extraC, usedSurge, usedFec, gmResResult, pickedAnimWeapons, allUsedCastMods, effLvl, appliedCompanionNote, Boolean(execOpts.autoSkipped), spentInspNow, committedCastCrbs);
 };
 for (const opt of opts) {
 const label = opt.level === 0 ? "Cast at-will" : "Cast Level " + opt.level + " (" + opt.cost + " points)";
 const btn = appendText(row, "button", label);
 btn.type = "button";
 btn.className = "castExecBtn" + (opts.length === 1 ? " castPrimaryBtn" : "");
 btn.disabled = opt.disabled;
 if (typeof renderFecPills === "function" && fecOptions.some(o => o.spec?.fpCostFormula)) {
 btn.addEventListener("mouseenter", () => renderFecPills(opt.level));
 btn.addEventListener("focus", () => renderFecPills(opt.level));
 }
 if (typeof renderOnCastModPills === "function" && onCastMods.some(m => m.castModifier?.fpCostFormula)) {
 btn.addEventListener("mouseenter", () => renderOnCastModPills(opt.level));
 btn.addEventListener("focus", () => renderOnCastModPills(opt.level));
 }
 castButtons.push({btn, opt});
 btn.addEventListener("click", () => executeCastOption(opt, { autoSkipped: false }));
 }
 syncCastDisabled();
 if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
 const configureFlow = buildCastDialogFlowModel(profile, session, power, {
 stage: "options",
 role,
 powerName: power.name,
 kind,
 powerType,
 disableAutoSkip: Boolean(castDraft?.disableAutoSkip),
 hasGmTargetCtrl: Boolean(gmTargetCtrl),
 isGmCast,
 hasPendingCounterCast: !gmCounterCastHost.hidden,
 gmSlotBlocked: !gmSlotNotice.hidden,
 focusBlocked: Boolean(focusStatus.blocked && !bypassCastingFocus),
 opts,
 fecOptions,
 onCastMods,
 companionBoosts,
 baseStats,
 casting,
 selectedCastingModeId
 });
 mountCastBreadcrumbs(configureFlow);
 const pNums = powerCastingNumbers(casting, power, profile, session);
 const activePool = castingPoolState(profile, session, power, casting);
 const activePoolType = activePool.poolType;
 const powHitText = (baseStats.toHitDisplay || signed(pNums.attack)) + " to hit (" + pNums.ability + ")";
 const pool = activePoolType === "Focus"
 ? (activePool.poolMax > 0
 ? "Focus Points: " + activePool.baseRemaining + "/" + activePool.poolMax + " (1 per power level) · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText
 : "Innate Forcecasting · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText)
 : activePoolType === "Tech"
 ? (casting.techMax > 0
 ? "Tech Points: " + casting.techRemaining + "/" + casting.techMax + (casting.tempTech ? " (+" + casting.tempTech + " temporary)" : "") + " · DC " + pNums.dc + " · " + powHitText
 : "Innate Techcasting · DC " + pNums.dc + " · " + powHitText)
 : (casting.forceMax > 0
 ? "Force Points: " + casting.forceRemaining + "/" + casting.forceMax + (casting.tempForce ? " (+" + casting.tempForce + " temporary)" : "") + " · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText
 : "Innate Forcecasting · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText);
 appendText(controlsTop, "small", pool).className = "muted";
 const effSummary = summarizePowerEffects(power.effects);
 if (effSummary) appendText(controlsTop, "small", "Sheet effects: " + effSummary).className = "muted";
 const desc = appendText(body, "div", "");
 desc.className = "infoRules castDescVisible";
 appendRules(desc, power.description + (power.higherLevel ? "\n\nAt Higher Levels: " + power.higherLevel : ""));
 if (configureFlow.canAutoSkipConfigure && castButtons.length === 1 && !castButtons[0].btn.disabled) {
 executeCastOption(castButtons[0].opt, { autoSkipped: true });
 }
 }
}


