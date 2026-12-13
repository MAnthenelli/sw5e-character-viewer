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
    compact: Boolean(opts.compact),
    className: String(opts.className || "").trim(),
    mutate: typeof opts.mutate === "function" ? opts.mutate : null,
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
  resources.append(resHead, resRows, restRow);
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
      ], "Click any saving throw to inspect its live formula and modifiers.");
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
      mutate(label, changeFn) {
        if (typeof surfaceCtx.hostAdapter.mutate === "function") {
          return surfaceCtx.hostAdapter.mutate(label, changeFn, {
            profile: surfaceCtx.profile,
            session: surfaceCtx.session,
            handle: surfaceCtx.handle
          });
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
