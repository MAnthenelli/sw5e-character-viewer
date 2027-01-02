/* ============================================================================
   Phase 4.7 + 4.8: Guided Character Leveler & Multiclassing (L1 -> L20, Lazy-Loaded)
   Data-driven progression from catalogs/*.js & rules.js — zero hardcoded
   class/archetype/power/feat name checks, zero runtime prose regex scraping,
   zero dead legacy mechanics hooks, null/monster-profile safe.
   ============================================================================ */

const _LVL_ABILITIES = Object.freeze(["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]);
const LEVELER_MAX_LEVEL = 20;
const LEVELER_ASI_CAP = 20;

// PHB Ch. 1 §Beyond 1st Level — Character Advancement Table (XP, Proficiency Bonus, Tiers of Play)
const SW5E_LEVEL_ADVANCEMENT = Object.freeze([
  Object.freeze({ level: 1,  xp: 0,      proficiency: 2, tier: 1, tierLabel: "Tier 1" }),
  Object.freeze({ level: 2,  xp: 300,    proficiency: 2, tier: 1, tierLabel: "Tier 1" }),
  Object.freeze({ level: 3,  xp: 900,    proficiency: 2, tier: 1, tierLabel: "Tier 1" }),
  Object.freeze({ level: 4,  xp: 2700,   proficiency: 2, tier: 1, tierLabel: "Tier 1" }),
  Object.freeze({ level: 5,  xp: 6500,   proficiency: 3, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 6,  xp: 14000,  proficiency: 3, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 7,  xp: 23000,  proficiency: 3, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 8,  xp: 34000,  proficiency: 3, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 9,  xp: 48000,  proficiency: 4, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 10, xp: 64000,  proficiency: 4, tier: 2, tierLabel: "Tier 2" }),
  Object.freeze({ level: 11, xp: 85000,  proficiency: 4, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 12, xp: 100000, proficiency: 4, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 13, xp: 120000, proficiency: 5, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 14, xp: 140000, proficiency: 5, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 15, xp: 165000, proficiency: 5, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 16, xp: 195000, proficiency: 5, tier: 3, tierLabel: "Tier 3" }),
  Object.freeze({ level: 17, xp: 225000, proficiency: 6, tier: 4, tierLabel: "Tier 4" }),
  Object.freeze({ level: 18, xp: 265000, proficiency: 6, tier: 4, tierLabel: "Tier 4" }),
  Object.freeze({ level: 19, xp: 305000, proficiency: 6, tier: 4, tierLabel: "Tier 4" }),
  Object.freeze({ level: 20, xp: 355000, proficiency: 6, tier: 4, tierLabel: "Tier 4" })
]);

function levelAdvancementMeta(level) {
  const idx = _lvlClamp(Math.round(Number(level) || 1), 1, LEVELER_MAX_LEVEL) - 1;
  return SW5E_LEVEL_ADVANCEMENT[idx];
}

let _levelerDraft = null;
let _levelerTrigger = null;

function _lvlNorm(v) {
  if (typeof normalizeName === "function") return normalizeName(v);
  return String(v || "").replaceAll("’", "'").trim().toLowerCase();
}

function _lvlSource(raw) {
  if (!raw) return "";
  return String(formatSourceBook(raw) || "").trim();
}

function _lvlSigned(n) {
  const v = Number(n) || 0;
  return v < 0 ? ("−" + Math.abs(v)) : ("+" + v);
}

function _lvlMod(score) {
  if (typeof modifier === "function") return modifier(score);
  return Math.floor(((Number(score) || 10) - 10) / 2);
}

function _lvlClamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function _lvlAbilitiesList() {
  return typeof abilities !== "undefined" && Array.isArray(abilities) && abilities.length === 6
    ? abilities
    : _LVL_ABILITIES;
}

function _lvlClassRec(name) {
  if (!name) return null;
  if (typeof classRecord === "function") return classRecord(name);
  if (typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES)) {
    const k = _lvlNorm(name);
    return SW5E_CLASSES.find(c => _lvlNorm(c?.name) === k) || null;
  }
  return null;
}

function _lvlArchetypesForClass(className) {
  const k = _lvlNorm(className);
  if (!k || typeof SW5E_ARCHETYPES === "undefined" || !Array.isArray(SW5E_ARCHETYPES)) return [];
  return SW5E_ARCHETYPES
    .filter(a => _lvlNorm(a?.className) === k)
    .slice()
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}

function _lvlFeatCatalog() {
  return typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS) ? SW5E_FEATS : [];
}

function _lvlFeatRec(name) {
  const k = _lvlNorm(name);
  if (!k) return null;
  if (typeof featRule === "function") return featRule(name);
  return _lvlFeatCatalog().find(f => _lvlNorm(f?.name) === k) || null;
}

function _lvlPowerCatalog() {
  return typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) ? SW5E_POWERS : [];
}

function _lvlPowerRec(name) {
  const k = _lvlNorm(name);
  if (!k) return null;
  if (typeof powerRule === "function") return powerRule(name);
  return _lvlPowerCatalog().find(p => _lvlNorm(p?.name) === k) || null;
}

function _lvlClassOptionsFor(className) {
  const k = _lvlNorm(className);
  if (!k || typeof SW5E_CLASS_OPTIONS === "undefined" || !Array.isArray(SW5E_CLASS_OPTIONS)) return [];
  return SW5E_CLASS_OPTIONS
    .filter(o => _lvlNorm(o?.className) === k)
    .slice()
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}

function _lvlManeuverCatalog() {
  return typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS) ? SW5E_MANEUVERS : [];
}

function _lvlFightingStylesCatalog() {
  return typeof SW5E_FIGHTING_STYLES !== "undefined" && Array.isArray(SW5E_FIGHTING_STYLES) ? SW5E_FIGHTING_STYLES : [];
}

function _lvlFightingMasteriesCatalog() {
  return typeof SW5E_FIGHTING_MASTERIES !== "undefined" && Array.isArray(SW5E_FIGHTING_MASTERIES) ? SW5E_FIGHTING_MASTERIES : [];
}

function _lvlLightsaberFormsCatalog() {
  return typeof SW5E_LIGHTSABER_FORMS !== "undefined" && Array.isArray(SW5E_LIGHTSABER_FORMS) ? SW5E_LIGHTSABER_FORMS : [];
}

function _lvlFeatAbilityOptions(rule) {
  if (!rule) return [];
  if (typeof featAbilityOptions === "function") return featAbilityOptions(rule);
  const out = [];
  for (const e of (rule.effects || [])) {
    if (e?.type === "abilityBonus" && e.ability) {
      if (e.ability === "$choice" && Array.isArray(e.choices)) {
        for (const ab of e.choices) if (!out.includes(ab)) out.push(ab);
      } else if (_lvlAbilitiesList().includes(e.ability) && !out.includes(e.ability)) {
        out.push(e.ability);
      }
    }
  }
  return out;
}

function _lvlFeatPowerSpec(rule, targetLevel) {
  if (!rule) return null;
  const ck = featChoiceKind(rule);
  if (ck !== "forcePowers" && ck !== "techPowers") return null;
  const powerType = ck === "forcePowers" ? "Force" : "Tech";
  const cs = rule.choiceSpec || {};
  const atWillCount = Number(cs.atWillCount) || 1;
  const leveledSlots = Array.isArray(cs.leveledSlots)
    ? cs.leveledSlots.filter(le => targetLevel >= (Number(le.minLevel) || 1))
    : [];
  const totalCount = typeof expectedFeatPowerCount === "function"
    ? expectedFeatPowerCount(rule, { level: targetLevel })
    : (atWillCount + leveledSlots.length);
  const maxLevel = leveledSlots.reduce((m, s) => Math.max(m, Number(s.maxLevel || s.level || 1) || 1), 0);
  const slotLevels = leveledSlots
    .map(s => Number(s.maxLevel || s.level || 1) || 1)
    .sort((a, b) => a - b);
  return { powerType, atWillCount, leveledSlots, slotLevels, totalCount, maxLevel };
}

function _lvlFeatPowerTierStatus(spec, selectedNames) {
  if (!spec) return { atWillUsed: 0, atWillCap: 0, leveledUsed: 0, leveledCap: 0, openSlotLevels: [], valid: true };
  const atWillCap = Number(spec.atWillCount) || 0;
  const slots = Array.isArray(spec.slotLevels) ? [...spec.slotLevels] : [];
  let atWillUsed = 0;
  const leveledPicked = [];
  for (const nm of (selectedNames || [])) {
    const p = _lvlPowerRec(nm);
    const lvl = Number(p?.level) || 0;
    if (lvl === 0) atWillUsed++;
    else leveledPicked.push(lvl);
  }
  leveledPicked.sort((a, b) => a - b);
  const remainingSlots = [...slots];
  let unmatchedLeveled = 0;
  for (const lv of leveledPicked) {
    const idx = remainingSlots.findIndex(cap => cap >= lv);
    if (idx >= 0) remainingSlots.splice(idx, 1);
    else unmatchedLeveled++;
  }
  const valid = atWillUsed <= atWillCap && unmatchedLeveled === 0;
  return {
    atWillUsed,
    atWillCap,
    atWillRemaining: Math.max(0, atWillCap - atWillUsed),
    leveledUsed: leveledPicked.length,
    leveledCap: slots.length,
    leveledRemaining: remainingSlots.length,
    openSlotLevels: remainingSlots,
    valid
  };
}

function _lvlCanPickFeatPower(spec, selectedNames, powerRuleObj) {
  if (!spec || !powerRuleObj) return { ok: false, reason: "Invalid feat power." };
  const status = _lvlFeatPowerTierStatus(spec, selectedNames);
  const lvl = Number(powerRuleObj.level) || 0;
  if (lvl === 0) {
    if (status.atWillRemaining <= 0) {
      return { ok: false, reason: "All " + status.atWillCap + " at-will feat power slot" + (status.atWillCap === 1 ? "" : "s") + " filled." };
    }
    return { ok: true, reason: "" };
  }
  if (status.leveledRemaining <= 0) {
    return { ok: false, reason: "All leveled feat power slots filled." };
  }
  const maxOpen = status.openSlotLevels[status.openSlotLevels.length - 1] || 0;
  if (lvl > maxOpen) {
    return { ok: false, reason: "Requires a leveled feat slot of at least Level " + lvl + " (highest open: Level " + maxOpen + ")." };
  }
  return { ok: true, reason: "" };
}

function _lvlFeatChoiceOptions(rule, profile, session) {
  if (!rule) return [];
  const ck = featChoiceKind(rule);
  if (ck === "forcePowers" || ck === "techPowers") return [];
  const cs = (rule.choiceSpec && (Number(rule.choiceSpec.count) || 1) <= 1) ? rule.choiceSpec : null;
  let opts = [];
  if (cs && cs.options && typeof choiceSpecOptions === "function") {
    opts = choiceSpecOptions(cs, profile, session) || [];
  }
  if (!opts.length && ck && typeof choiceOptionsForKind === "function") {
    opts = choiceOptionsForKind(ck, profile, session) || [];
  }
  if (!opts.length && cs && typeof choiceSpecOptions === "function") {
    opts = choiceSpecOptions(cs, profile, session) || [];
  }
  if (!opts.length && cs && Array.isArray(cs.options)) {
    opts = [...cs.options];
  }
  if (!opts.length && ck) {
    if (ck === "fightingStyle") opts = _lvlFightingStylesCatalog().map(x => x.name);
    else if (ck === "fightingMastery") opts = _lvlFightingMasteriesCatalog().map(x => x.name);
    else if (ck === "lightsaberForm") opts = _lvlLightsaberFormsCatalog().map(x => x.name);
    else if (ck === "class") opts = _lvlAllClasses().map(c => c.name);
    else if (ck === "companion") opts = typeof SW5E_COMPANION_NATURES !== "undefined" ? [...SW5E_COMPANION_NATURES] : ["Beast", "Droid", "Humanoid", "Tracker Droid", "Turret"];
    else if (ck === "damageType") opts = ["acid", "cold", "fire", "force", "lightning", "necrotic"];
    else if (ck === "powerType") opts = ["Force", "Tech"];
    else if (ck === "weaponFocus" && typeof SW5E_WEAPON_FOCUSES !== "undefined") opts = SW5E_WEAPON_FOCUSES.map(x => x.name);
    else if (ck === "weaponSupremacy" && typeof SW5E_WEAPON_SUPREMACIES !== "undefined") opts = SW5E_WEAPON_SUPREMACIES.map(x => x.name);
  }
  return opts.map(o => (typeof o === "string" ? o : (o?.name || o?.label || String(o)))).filter(Boolean);
}

function _lvlFeatExtraSpec(rule, profile, session) {
  if (!rule) return null;
  if (typeof extraFeatChoiceSpec === "function") {
    return extraFeatChoiceSpec(rule, profile, session);
  }
  if (rule.extraChoiceSpec) {
    const es = rule.extraChoiceSpec;
    if (es.countFormula === "halfProf") {
      const prof = Number(profile?.proficiency) || levelAdvancementMeta(profile?.level || 1).proficiency;
      const cnt = Math.max(Number(es.minCount || 1), Math.floor(prof / 2));
      return { ...es, count: cnt, label: (es.label || "Selections") + " (choose " + cnt + ")" };
    }
    return { ...es, count: Number(es.count || 1) };
  }
  if (rule.choiceSpec && (Number(rule.choiceSpec.count) || 1) > 1) return rule.choiceSpec;
  return null;
}

function _lvlFeatExtraOptions(extraSpec, profile, session, currentSelection = []) {
  if (!extraSpec) return [];
  let opts = [];
  if (typeof contextualizeChoiceOptions === "function") {
    const res = contextualizeChoiceOptions(extraSpec, profile, session, { currentSelection });
    if (Array.isArray(res?.options) && res.options.length) opts = res.options;
  }
  if (!opts.length) {
    if (extraSpec.kind === "lightsaberForms") opts = _lvlLightsaberFormsCatalog().map(x => x.name);
    else if (extraSpec.kind === "fightingStyle") opts = _lvlFightingStylesCatalog().map(x => x.name);
    else if (extraSpec.kind === "fightingMastery") opts = _lvlFightingMasteriesCatalog().map(x => x.name);
    else if (Array.isArray(extraSpec.options)) opts = [...extraSpec.options];
  }
  return opts.map(o => (typeof o === "string" ? o : (o?.name || o?.label || String(o)))).filter(Boolean);
}

function _lvlFeatAbilityCapStatus(ability, profile, session) {
  const scores = effectiveScores(profile, session);
  const cur = Number(scores[ability]) || 10;
  const atCap = cur >= LEVELER_ASI_CAP;
  const next = atCap ? cur : Math.min(LEVELER_ASI_CAP, cur + 1);
  return { ability, current: cur, next, atCap };
}

function _lvlSyncKnownManeuverArchChoices(draft, archetypeChoices) {
  if (!draft || !Array.isArray(archetypeChoices)) return false;
  if (!draft.archetypeChoices || typeof draft.archetypeChoices !== "object") draft.archetypeChoices = {};
  let changed = false;
  for (const ac of archetypeChoices) {
    const count = Number(ac.count) || 1;
    if (draft.archetypeChoices[ac.key] === undefined && Array.isArray(ac.existingPicks) && ac.existingPicks.length) {
      draft.archetypeChoices[ac.key] = [...ac.existingPicks];
      changed = true;
    }
    if (ac.kind === "knownManeuvers" && draft.archetypeChoices[ac.key] !== undefined) {
      const allowedNorms = new Set((Array.isArray(ac.options) ? ac.options : []).map(o => _lvlNorm(typeof o === "string" ? o : (o.name || o.label || String(o)))));
      const raw = draft.archetypeChoices[ac.key];
      const origArr = Array.isArray(raw) ? raw : (raw ? [raw] : []);
      const arr = origArr.filter(v => allowedNorms.has(_lvlNorm(v)));
      const dedup = [];
      for (const v of arr) {
        if (!dedup.some(x => _lvlNorm(x) === _lvlNorm(v))) dedup.push(v);
      }
      if (count <= 1) {
        const nextVal = dedup.length ? dedup[0] : undefined;
        if (nextVal !== draft.archetypeChoices[ac.key]) {
          if (nextVal === undefined) delete draft.archetypeChoices[ac.key];
          else draft.archetypeChoices[ac.key] = nextVal;
          changed = true;
        }
      } else {
        const nextArr = dedup.slice(0, count);
        if (!Array.isArray(raw) || nextArr.length !== raw.length || nextArr.some((v, i) => v !== raw[i])) {
          draft.archetypeChoices[ac.key] = nextArr;
          changed = true;
        }
      }
    }
  }
  return changed;
}

function _lvlPruneStaleSelections(draft, profile, session) {
  if (!draft || !profile || !session) return;
  const plan = computeLevelUpPlan(profile, session, draft);
  if (!plan?.eligible) return;
  if (draft.newForcePowers.length > plan.forceBudget) draft.newForcePowers.length = plan.forceBudget;
  if (draft.newTechPowers.length > plan.techBudget) draft.newTechPowers.length = plan.techBudget;
  if (draft.newManeuvers.length > plan.maneuversBudget) draft.newManeuvers.length = plan.maneuversBudget;
  if (draft.newFightingStyles.length > plan.stylesBudget) draft.newFightingStyles.length = plan.stylesBudget;
  if (draft.newFightingMasteries.length > plan.masteriesBudget) draft.newFightingMasteries.length = plan.masteriesBudget;
  if (draft.newLightsaberForms.length > plan.formsBudget) draft.newLightsaberForms.length = plan.formsBudget;
  if (draft.newClassOptions.length > plan.customizationsBudget) draft.newClassOptions.length = plan.customizationsBudget;
  if (!Array.isArray(draft.newExpertiseTools)) draft.newExpertiseTools = [];
  const eligExpSkills = new Set(plan.eligibleExpertiseSkills || []);
  const eligExpTools = new Set(plan.eligibleExpertiseTools || []);
  draft.newExpertiseSkills = draft.newExpertiseSkills.filter(sk => eligExpSkills.has(sk));
  draft.newExpertiseTools = draft.newExpertiseTools.filter(tl => eligExpTools.has(tl));
  if (draft.newExpertiseSkills.length > plan.expertiseBudget) {
    draft.newExpertiseSkills.length = plan.expertiseBudget;
    draft.newExpertiseTools.length = 0;
  } else if (draft.newExpertiseSkills.length + draft.newExpertiseTools.length > plan.expertiseBudget) {
    draft.newExpertiseTools.length = plan.expertiseBudget - draft.newExpertiseSkills.length;
  }
  const validClassChoiceKinds = new Set((plan.classChoices || []).map(c => c.kind));
  for (const k of Object.keys(draft.classChoices || {})) {
    if (!validClassChoiceKinds.has(k)) delete draft.classChoices[k];
  }
  const validArchKeys = new Set((plan.archetypeChoices || []).map(a => a.key));
  for (const k of Object.keys(draft.archetypeChoices || {})) {
    if (!validArchKeys.has(k)) delete draft.archetypeChoices[k];
  }
  _lvlSyncKnownManeuverArchChoices(draft, plan.archetypeChoices);
}

function _lvlPrimaryClassEntry(profile, session = null) {
  if (!profile || typeof profile !== "object") return null;
  const list = characterClasses(profile, session);
  if (list.length) return list[0];
  if (profile.className) {
    const rec = _lvlClassRec(profile.className);
    return {
      name: profile.className,
      levels: Math.max(1, Number(profile.level) || 1),
      archetype: session?.approach || profile.approach || "",
      hitDie: Number(profile.hitDie || rec?.hitDie) || 8,
      record: rec,
      isStarting: true
    };
  }
  return null;
}

function _lvlAllClasses() {
  if (typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES)) {
    return SW5E_CLASSES.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  }
  return [];
}

function _lvlAllSkillNames() {
  if (typeof skills !== "undefined" && skills && typeof skills === "object") {
    return Object.keys(skills).sort((a, b) => a.localeCompare(b));
  }
  return [
    "Acrobatics", "Animal Handling", "Athletics", "Deception", "Insight", "Intimidation",
    "Investigation", "Lore", "Medicine", "Nature", "Perception", "Performance",
    "Persuasion", "Piloting", "Sleight of Hand", "Stealth", "Survival", "Technology"
  ];
}

function _lvlMulticlassToolPool(cls) {
  const poolKind = cls?.multiclassProficiencyChoices?.toolPool || "";
  if (poolKind === "specialistKits" && typeof SW5E_SPECIALIST_KITS !== "undefined" && Array.isArray(SW5E_SPECIALIST_KITS)) {
    return SW5E_SPECIALIST_KITS.slice();
  }
  if (typeof SW5E_ALL_TOOLS !== "undefined" && Array.isArray(SW5E_ALL_TOOLS)) {
    return SW5E_ALL_TOOLS.slice();
  }
  return [];
}

function _lvlFormatMulticlassProfSummary(cls) {
  if (!cls) return "None";
  const parts = Array.isArray(cls.multiclassProficiencies) ? cls.multiclassProficiencies.filter(Boolean) : [];
  const mc = cls.multiclassProficiencyChoices || null;
  if (mc?.skillCount) {
    parts.push(mc.skillCount + (mc.skillPool === "any" ? " any skill" : " class skill"));
  }
  if (mc?.toolCount) {
    parts.push(mc.toolCount + " class tool");
  }
  return parts.length ? parts.join(", ") : "None";
}

function _lvlFormatHitDicePools(pools) {
  if (!Array.isArray(pools) || !pools.length) return "—";
  return pools.map(p => (p.max || 0) + "d" + p.die).join(" + ");
}

function _lvlParseNum(val) {
  return parseNumericStat(val);
}

function _lvlUniquePush(arr, name) {
  const k = _lvlNorm(name);
  if (!k) return false;
  if (arr.some(x => _lvlNorm(x) === k)) return false;
  arr.push(name);
  return true;
}

function createLevelerDraft(profile = null, session = null) {
  const primary = _lvlPrimaryClassEntry(profile, session);
  const hitDie = Number(primary?.hitDie || primary?.record?.hitDie) || 8;
  const avgRoll = Math.floor(hitDie / 2) + 1;
  return {
    stepId: "hp",
    targetClassName: primary?.name || "",
    isNewMulticlass: false,
    hpMode: "average",
    hpRoll: avgRoll,
    archetype: "",
    asiMode: "asi",
    asiPicks: [],
    featName: "",
    featAbilityChoice: "",
    featChoice: "",
    featMultiChoice: [],
    featPowersChoice: [],
    newForcePowers: [],
    newTechPowers: [],
    newClassOptions: [],
    newManeuvers: [],
    swapForcePower: { from: "", to: "" },
    swapTechPower: { from: "", to: "" },
    swapManeuver: { from: "", to: "" },
    swapClassOption: { from: "", to: "" },
    newFightingStyles: [],
    newFightingMasteries: [],
    newLightsaberForms: [],
    classChoices: {},
    archetypeChoices: {},
    newExpertiseSkills: [],
    newExpertiseTools: [],
    mcSkills: [],
    mcTools: [],
    ui: {
      showMulticlassPicker: false,
      archSearch: "",
      archSource: "all",
      featSearch: "",
      featSource: "all",
      powerSearch: "",
      powerAlign: "all",
      powerLevel: "all",
      optionSearch: "",
      combatSearch: "",
      autoUnlockNotice: ""
    }
  };
}

function selectLevelerTargetClass(draft, className, isNewMulticlass = false) {
  if (!draft || !className) return draft;
  const cls = _lvlClassRec(className);
  const hitDie = Number(cls?.hitDie) || 8;
  const avgRoll = Math.floor(hitDie / 2) + 1;
  const changed = _lvlNorm(draft.targetClassName) !== _lvlNorm(cls?.name || className) || Boolean(draft.isNewMulticlass) !== Boolean(isNewMulticlass);
  draft.targetClassName = cls?.name || className;
  draft.isNewMulticlass = Boolean(isNewMulticlass);
  if (isNewMulticlass) draft.ui.showMulticlassPicker = true;
  if (changed) {
    draft.hpMode = "average";
    draft.hpRoll = avgRoll;
    draft.archetype = "";
    draft.asiMode = "asi";
    draft.asiPicks = [];
    draft.featName = "";
    draft.featAbilityChoice = "";
    draft.featChoice = "";
    draft.featMultiChoice = [];
    draft.featPowersChoice = [];
    draft.newForcePowers = [];
    draft.newTechPowers = [];
    draft.newClassOptions = [];
    draft.newManeuvers = [];
    draft.swapForcePower = { from: "", to: "" };
    draft.swapTechPower = { from: "", to: "" };
    draft.swapManeuver = { from: "", to: "" };
    draft.swapClassOption = { from: "", to: "" };
    draft.newFightingStyles = [];
    draft.newFightingMasteries = [];
    draft.newLightsaberForms = [];
    draft.classChoices = {};
    draft.archetypeChoices = {};
    draft.newExpertiseSkills = [];
    draft.newExpertiseTools = [];
    draft.mcSkills = [];
    draft.mcTools = [];
    draft.ui.autoUnlockNotice = "";
  }
  return draft;
}

function getLevelerDraft() {
  if (!_levelerDraft) {
    const ch = typeof app !== "undefined" ? app?.character : null;
    _levelerDraft = createLevelerDraft(ch?.profile || null, ch?.session || null);
  }
  return _levelerDraft;
}

function resetLevelerDraft(profile = null, session = null) {
  const ch = typeof app !== "undefined" ? app?.character : null;
  _levelerDraft = createLevelerDraft(profile || ch?.profile || null, session || ch?.session || null);
  return _levelerDraft;
}

function _lvlHasAsiAtLevel(cls, level) {
  if (!cls?.levelChanges) return false;
  const step = cls.levelChanges[String(level)];
  return /Ability Score Improvement/i.test(String(step?.Features || ""));
}

function _lvlClassFeaturesAtLevel(cls, level) {
  if (!cls?.levelChanges) return [];
  const step = cls.levelChanges[String(level)];
  const raw = String(step?.Features || "").trim();
  if (!raw || raw === "—" || raw === "-") return [];
  const parsed = parsedClassFeatures(cls.name);
  return raw.split(",").map(s => s.trim()).filter(Boolean).map(name => {
    const body = parsed.get(_lvlNorm(name)) || "";
    return { name, text: body };
  });
}

function _lvlBuildFeatRecord(draft, targetLevel) {
  if (!draft || draft.asiMode !== "feat" || !draft.featName) return null;
  const rule = _lvlFeatRec(draft.featName);
  if (!rule) return null;
  const rec = {
    name: rule.name,
    source: "ASI Level " + targetLevel,
    rules: rule.rules || rule.description || rule.summary || ""
  };
  const abOpts = _lvlFeatAbilityOptions(rule);
  if (abOpts.length === 1) {
    rec.abilityChoice = abOpts[0];
  } else if (abOpts.length > 1 && draft.featAbilityChoice) {
    rec.abilityChoice = draft.featAbilityChoice;
  }
  const pSpec = _lvlFeatPowerSpec(rule, targetLevel);
  if (pSpec) {
    rec.powersChoice = [...(draft.featPowersChoice || [])];
  } else if (draft.featChoice) {
    rec.choice = draft.featChoice;
  }
  if (Array.isArray(draft.featMultiChoice) && draft.featMultiChoice.length) {
    const esKind = rule.extraChoiceSpec?.kind || "";
    if (["anyAtWillPower", "anyAtWillAttackPower", "anyAtWillSavePower"].includes(esKind)) {
      rec.powersChoice = [...draft.featMultiChoice];
    } else {
      rec.multiChoice = [...draft.featMultiChoice];
    }
  }
  return rec;
}

function _lvlPruneDraftForState(draft, profile, session) {
  if (!draft || !profile) return;
  if (draft.asiMode !== "feat") {
    draft.featName = "";
    draft.featAbilityChoice = "";
    draft.featChoice = "";
    draft.featMultiChoice = [];
    draft.featPowersChoice = [];
  } else {
    const rule = _lvlFeatRec(draft.featName);
    const pSpec = _lvlFeatPowerSpec(rule, (Number(profile.level) || 1) + 1);
    if (!pSpec) draft.featPowersChoice = [];
  }
}

function _lvlResolveTargetClass(profile, session, draft) {
  const existing = characterClasses(profile, session);
  const primary = existing[0] || _lvlPrimaryClassEntry(profile, session);
  if (!primary || !primary.name) return null;
  const requestedName = String(draft?.targetClassName || "").trim();
  if (!requestedName) {
    return {
      cls: primary.record || _lvlClassRec(primary.name),
      existingEntry: primary,
      isNewMulticlass: false,
      classLevelFrom: Number(primary.levels) || Number(profile?.level) || 1,
      classLevelTo: (Number(primary.levels) || Number(profile?.level) || 1) + 1
    };
  }
  const matchExisting = existing.find(c => _lvlNorm(c.name) === _lvlNorm(requestedName));
  if (matchExisting) {
    return {
      cls: matchExisting.record || _lvlClassRec(matchExisting.name),
      existingEntry: matchExisting,
      isNewMulticlass: false,
      classLevelFrom: Number(matchExisting.levels) || 1,
      classLevelTo: (Number(matchExisting.levels) || 1) + 1
    };
  }
  const newCls = _lvlClassRec(requestedName);
  if (newCls) {
    return {
      cls: newCls,
      existingEntry: null,
      isNewMulticlass: true,
      classLevelFrom: 0,
      classLevelTo: 1
    };
  }
  return {
    cls: primary.record || _lvlClassRec(primary.name),
    existingEntry: primary,
    isNewMulticlass: false,
    classLevelFrom: Number(primary.levels) || Number(profile?.level) || 1,
    classLevelTo: (Number(primary.levels) || Number(profile?.level) || 1) + 1
  };
}

function buildLevelUpPreviewCharacter(profile, session, draft = null) {
  if (!profile || !session || typeof profile !== "object" || typeof session !== "object") return null;
  const d = draft || createLevelerDraft(profile, session);
  const target = _lvlResolveTargetClass(profile, session, d);
  if (!target || !target.cls) return null;
  const cls = target.cls;
  const isNewMulticlass = target.isNewMulticlass;

  const fromLevel = Math.max(1, Number(profile.level) || 1);
  if (fromLevel >= LEVELER_MAX_LEVEL) return null;
  const toLevel = fromLevel + 1;
  const classLevelFrom = target.classLevelFrom;
  const classLevelTo = target.classLevelTo;

  const nextProfile = structuredClone(profile);
  const nextSession = structuredClone(session);
  delete nextSession.levelHistory;
  if (!nextSession.highLevelCasting) nextSession.highLevelCasting = defaultHighLevelCasting(null);

  const hitDie = Number(target.existingEntry?.hitDie || cls.hitDie) || 8;
  const avgRoll = Math.floor(hitDie / 2) + 1;

  // 1. Advance total level & chosen class level (or append new secondary class at Level 1)
  nextProfile.level = toLevel;
  if (!Array.isArray(nextProfile.classes) || !nextProfile.classes.length) {
    const primary = _lvlPrimaryClassEntry(profile, session);
    const primCls = primary?.record || _lvlClassRec(primary?.name);
    nextProfile.classes = [{
      name: primCls?.name || profile.className,
      levels: Math.max(1, Number(profile.level) || 1),
      archetype: nextSession.approach || nextProfile.approach || "",
      hitDie: Number(profile.hitDie || primCls?.hitDie) || 8,
      archetypeFlavor: primCls?.archetypeFlavorName || "Archetype",
      isStarting: true
    }];
  }
  let targetIdx = nextProfile.classes.findIndex(c => _lvlNorm(c?.name) === _lvlNorm(cls.name));
  if (targetIdx >= 0) {
    nextProfile.classes[targetIdx].levels = classLevelTo;
  } else {
    nextProfile.classes.push({
      name: cls.name,
      levels: 1,
      archetype: "",
      hitDie,
      archetypeFlavor: cls.archetypeFlavorName || "Archetype",
      isStarting: false
    });
    targetIdx = nextProfile.classes.length - 1;
  }
  nextProfile.proficiency = Math.floor((toLevel - 1) / 4) + 2;

  // Update class table derived scalars (Rages, Rage Damage, non-stacking Extra Attack across classes)
  const stepTo = cls.levelChanges?.[String(classLevelTo)] || {};
  if (stepTo.Rages !== undefined) {
    nextProfile.rageMax = String(stepTo.Rages).toLowerCase() === "unlimited" ? 99 : _lvlParseNum(stepTo.Rages);
  }
  if (stepTo["Rage Damage"] !== undefined) {
    nextProfile.rageDamage = _lvlParseNum(stepTo["Rage Damage"]);
  }
  // Player's Handbook Ch. 6: Extra Attack does not stack across classes/archetypes — take highest single-class/archetype tier.
  let extraAttacks = 1;
  for (const cItem of nextProfile.classes) {
    const cRec = _lvlClassRec(cItem.name);
    const cLvl = Math.max(1, Number(cItem.levels || cItem.level) || 1);
    const cArchName = String(cItem.archetype || nextSession.approaches?.[cItem.name] || (cItem.isStarting ? (nextSession.approach || nextProfile.approach || "") : "")).trim();
    const cArchRec = cArchName && typeof archetypeRecord === "function" ? archetypeRecord(cArchName, cItem.name) : null;
          extraAttacks = Math.max(extraAttacks, classExtraAttackCount(cRec, cLvl, cArchRec));
  }
  nextProfile.attacks = Math.max(Number(nextProfile.attacks) || 1, extraAttacks);

  // 1b. Secondary-class multiclass proficiency choices (skills / tools)
  if (isNewMulticlass) {
    if (!nextSession.multiclassProficiencyChoices || typeof nextSession.multiclassProficiencyChoices !== "object") {
      nextSession.multiclassProficiencyChoices = {};
    }
    const chosenSkills = Array.isArray(d.mcSkills) ? d.mcSkills.filter(Boolean) : [];
    const chosenTools = Array.isArray(d.mcTools) ? d.mcTools.filter(Boolean) : [];
    if (chosenSkills.length || chosenTools.length) {
      nextSession.multiclassProficiencyChoices[cls.name] = {
        skills: [...chosenSkills],
        tools: [...chosenTools]
      };
    }
  }

  // 2. Archetype unlock (gated on target class level!)
  const unlockLvl = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(cls.name) : 3;
  const targetClsObj = nextProfile.classes[targetIdx];
  const existingArch = String(
    targetClsObj?.archetype ||
    nextSession.approaches?.[cls.name] ||
    (targetClsObj?.isStarting ? (nextSession.approach || nextProfile.approach || "") : "")
  ).trim();
  const needsArch = classLevelTo >= unlockLvl && !existingArch;
  if (needsArch && d.archetype) {
    targetClsObj.archetype = d.archetype;
    if (!nextSession.approaches || typeof nextSession.approaches !== "object") nextSession.approaches = {};
    nextSession.approaches[cls.name] = d.archetype;
    if (targetClsObj.isStarting) {
      nextProfile.approach = d.archetype;
      nextSession.approach = d.archetype;
    }
  }

  // 3. ASI vs Feat (gated on target class level!)
  const hasAsi = _lvlHasAsiAtLevel(cls, classLevelTo);
  if (hasAsi) {
    if (d.asiMode === "asi") {
      const picks = Array.isArray(d.asiPicks) ? d.asiPicks.filter(ab => _lvlAbilitiesList().includes(ab)).slice(0, 2) : [];
      if (picks.length) {
        if (!nextProfile.baseScores || typeof nextProfile.baseScores !== "object") {
          nextProfile.baseScores = { ...(nextProfile.scores || {}) };
        }
        if (!nextProfile.scores || typeof nextProfile.scores !== "object") {
          nextProfile.scores = { ...nextProfile.baseScores };
        }
        const preEff = effectiveScores(profile, session);
        const addedByAb = {};
        for (const ab of picks) {
          const cur = Number(nextProfile.baseScores[ab]) || 10;
          const curEff = Number(preEff[ab]) || cur;
          const prevAdded = addedByAb[ab] || 0;
          if (cur < LEVELER_ASI_CAP && (curEff + prevAdded) < LEVELER_ASI_CAP) {
            const bumped = Math.min(LEVELER_ASI_CAP, cur + 1);
            nextProfile.baseScores[ab] = bumped;
            nextProfile.scores[ab] = bumped;
            addedByAb[ab] = prevAdded + 1;
          }
        }
        nextProfile.asiPicksCount = (Number(nextProfile.asiPicksCount) || 0) + 1;
      }
    } else if (d.asiMode === "feat" && d.featName) {
      const featRec = _lvlBuildFeatRecord(d, toLevel);
      if (featRec) {
        if (!Array.isArray(nextSession.feats)) nextSession.feats = [];
        nextSession.feats.push(featRec);
        if (!Array.isArray(nextProfile.selectedFeats)) nextProfile.selectedFeats = [];
        nextProfile.selectedFeats.push(structuredClone(featRec));
        const fRule = _lvlFeatRec(featRec.name);
        if (fRule) {
          if (typeof syncFeatChoiceOption === "function") {
            syncFeatChoiceOption(nextSession, fRule, featRec.choice || "", featRec.multiChoice || []);
          } else {
            const ck = featChoiceKind(fRule);
            const keyMap = { fightingStyle: "fightingStyles", fightingMastery: "fightingMasteries", lightsaberForm: "lightsaberForms" };
            const esKind = fRule.extraChoiceSpec?.kind === "lightsaberForms" ? "lightsaberForms" : "";
            const targetKey = keyMap[ck] || esKind;
            if (targetKey) {
              if (!Array.isArray(nextSession[targetKey])) nextSession[targetKey] = [];
              const cPicks = (Array.isArray(featRec.multiChoice) && featRec.multiChoice.length ? featRec.multiChoice : (featRec.choice ? [featRec.choice] : [])).filter(Boolean);
              for (const pk of cPicks) _lvlUniquePush(nextSession[targetKey], pk);
            }
          }
        }
        if (Array.isArray(featRec.powersChoice) && featRec.powersChoice.length) {
          if (!Array.isArray(nextSession.powers)) nextSession.powers = [];
          for (const pn of featRec.powersChoice) _lvlUniquePush(nextSession.powers, pn);
        }
      }
    }
  }

  // 4. Powers, Customizations, Maneuvers & Combat Options (including optional 1-for-1 level-up swaps)
  if (!Array.isArray(nextSession.powers)) nextSession.powers = [];
  if (!Array.isArray(nextProfile.forcePowers)) nextProfile.forcePowers = [];
  if (!Array.isArray(nextProfile.techPowers)) nextProfile.techPowers = [];
  const _applySwapArr = (arr, fromName, toName) => {
    const fKey = _lvlNorm(fromName);
    const out = arr.filter(x => _lvlNorm(x) !== fKey);
    _lvlUniquePush(out, toName);
    return out;
  };
  if (d.swapForcePower?.from && d.swapForcePower?.to) {
    nextSession.powers = _applySwapArr(nextSession.powers, d.swapForcePower.from, d.swapForcePower.to);
    nextProfile.forcePowers = _applySwapArr(nextProfile.forcePowers, d.swapForcePower.from, d.swapForcePower.to);
  }
  if (d.swapTechPower?.from && d.swapTechPower?.to) {
    nextSession.powers = _applySwapArr(nextSession.powers, d.swapTechPower.from, d.swapTechPower.to);
    nextProfile.techPowers = _applySwapArr(nextProfile.techPowers, d.swapTechPower.from, d.swapTechPower.to);
  }
  for (const pn of (d.newForcePowers || [])) {
    _lvlUniquePush(nextSession.powers, pn);
    _lvlUniquePush(nextProfile.forcePowers, pn);
  }
  for (const pn of (d.newTechPowers || [])) {
    _lvlUniquePush(nextSession.powers, pn);
    _lvlUniquePush(nextProfile.techPowers, pn);
  }

  if (!Array.isArray(nextSession.classOptions)) nextSession.classOptions = [];
  if (d.swapClassOption?.from && d.swapClassOption?.to) {
    nextSession.classOptions = _applySwapArr(nextSession.classOptions, d.swapClassOption.from, d.swapClassOption.to);
  }
  for (const opt of (d.newClassOptions || [])) _lvlUniquePush(nextSession.classOptions, opt);

  if (!Array.isArray(nextSession.maneuvers)) nextSession.maneuvers = [];
  if (!Array.isArray(nextProfile.maneuvers)) nextProfile.maneuvers = [];
  if (d.swapManeuver?.from && d.swapManeuver?.to) {
    nextSession.maneuvers = _applySwapArr(nextSession.maneuvers, d.swapManeuver.from, d.swapManeuver.to);
    nextProfile.maneuvers = _applySwapArr(nextProfile.maneuvers, d.swapManeuver.from, d.swapManeuver.to);
  }
  for (const mn of (d.newManeuvers || [])) {
    _lvlUniquePush(nextSession.maneuvers, mn);
    _lvlUniquePush(nextProfile.maneuvers, mn);
  }

  if (!Array.isArray(nextSession.fightingStyles)) nextSession.fightingStyles = [];
  for (const fsName of (d.newFightingStyles || [])) _lvlUniquePush(nextSession.fightingStyles, fsName);

  if (!Array.isArray(nextSession.fightingMasteries)) nextSession.fightingMasteries = [];
  for (const fmName of (d.newFightingMasteries || [])) _lvlUniquePush(nextSession.fightingMasteries, fmName);

  if (!Array.isArray(nextSession.lightsaberForms)) nextSession.lightsaberForms = [];
  for (const lfName of (d.newLightsaberForms || [])) _lvlUniquePush(nextSession.lightsaberForms, lfName);

  // 5. Class Choices, Archetype Choices & Skill Expertise
  const cc = d.classChoices || {};
  if (cc.forceAffinity) nextSession.forceAffinity = cc.forceAffinity;
  if (cc.channelForceChoice) nextSession.channelForceChoice = cc.channelForceChoice;
  if (cc.classCapstoneChoice) nextSession.classChoice = cc.classCapstoneChoice;
  if (cc.signaturePower) nextSession.signaturePower = cc.signaturePower;

  if (!nextSession.archetypeFeatureChoices || typeof nextSession.archetypeFeatureChoices !== "object") {
    nextSession.archetypeFeatureChoices = {};
  }
  const _applyKnownManSet = new Set((nextSession.maneuvers || []).map(_lvlNorm));
  const _applyArchRec = (() => {
    const tCls = (nextProfile.classes || []).find(c => _lvlNorm(c.name) === _lvlNorm(cls.name));
    const aName = String(tCls?.archetype || nextSession.approaches?.[cls.name] || (tCls?.isStarting ? (nextSession.approach || "") : "")).trim();
    return aName ? archetypeRecord(aName, cls.name) : null;
  })();
  const _applyClsLvl = Number(((nextProfile.classes || []).find(c => _lvlNorm(c.name) === _lvlNorm(cls.name)))?.levels || toLevel) || 1;
  const _knownManKeys = new Set(
    (_applyArchRec ? archetypeFeatureChoiceSpecs(_applyArchRec, _applyClsLvl, nextSession) : [])
      .filter(sp => sp.kind === "knownManeuvers")
      .map(sp => sp.key || sp.featureName)
  );
  for (const [k, val] of Object.entries(d.archetypeChoices || {})) {
    if (_knownManKeys.has(k)) {
      const arr = (Array.isArray(val) ? val : (val ? [val] : [])).filter(v => _applyKnownManSet.has(_lvlNorm(v)));
      if (arr.length) nextSession.archetypeFeatureChoices[k] = arr;
    } else if (Array.isArray(val) && val.length) {
      nextSession.archetypeFeatureChoices[k] = [...val];
    } else if (typeof val === "string" && val) {
      nextSession.archetypeFeatureChoices[k] = [val];
    }
  }

  if (Array.isArray(d.newExpertiseSkills) && d.newExpertiseSkills.length) {
    if (!nextSession.skillOverrides || typeof nextSession.skillOverrides !== "object") nextSession.skillOverrides = {};
    for (const sk of d.newExpertiseSkills) {
      if (sk) nextSession.skillOverrides[sk] = 2;
    }
  }
  if (Array.isArray(d.newExpertiseTools) && d.newExpertiseTools.length) {
    if (!Array.isArray(nextProfile.customProficiencies)) nextProfile.customProficiencies = [];
    for (const tl of d.newExpertiseTools) {
      const clean = String(tl || "").trim();
      if (!clean) continue;
      const expName = /\(Expertise\)$/i.test(clean) ? clean : (clean + " (Expertise)");
      if (!nextProfile.customProficiencies.some(x => _lvlNorm(x) === _lvlNorm(expName))) {
        nextProfile.customProficiencies.push(expName);
      }
    }
  }

  // 6. Multi-Die Hit Dice (session.hitDiceByDie) & Post-1st-Level HP Calculation
  const beforeHdState = hitDiceState(profile, session);
  const nextByDie = {};
  if (beforeHdState && Array.isArray(beforeHdState.pools)) {
    for (const p of beforeHdState.pools) nextByDie[p.key] = p.current;
  } else if (nextSession.hitDiceByDie && typeof nextSession.hitDiceByDie === "object") {
    Object.assign(nextByDie, nextSession.hitDiceByDie);
  }
  const dieKey = "d" + hitDie;
  nextByDie[dieKey] = (Number(nextByDie[dieKey]) || 0) + 1;
  nextSession.hitDiceByDie = nextByDie;
      syncHitDiceTotal(nextSession, nextProfile);

  const scoresBefore = effectiveScores(profile, session);
  const scoresAfter = effectiveScores(nextProfile, nextSession);
  const conModBefore = _lvlMod(scoresBefore.Constitution);
  const conModAfter = _lvlMod(scoresAfter.Constitution);

  const rawDie = d.hpMode === "roll"
    ? _lvlClamp(Math.round(Number(d.hpRoll) || avgRoll), 1, hitDie)
    : avgRoll;
  // SW5e Ch. 6: Secondary classes also use post-1st-level HP (roll or average + CON, min 1).
  const effectiveDieGain = Math.max(rawDie, 1 - conModAfter);
  nextProfile.hpDice = (Number(nextProfile.hpDice) || 0) + effectiveDieGain;

  if (typeof reconcileCharacterChoices === "function") {
    reconcileCharacterChoices(nextProfile, nextSession, { markReconciled: true });
  }
      pruneStaleEffects(nextProfile, nextSession);

  const rawMaxBefore = hitPointMaximum(profile, session);
  const rawMaxAfter = hitPointMaximum(nextProfile, nextSession);
  const maxHpBefore = Number.isFinite(rawMaxBefore) ? rawMaxBefore : Math.max(1, Number(profile.hpDice) || 1);
  const maxHpAfter = Number.isFinite(rawMaxAfter) ? rawMaxAfter : Math.max(1, maxHpBefore + effectiveDieGain + conModAfter);
  const totalHpGain = Math.max(1, maxHpAfter - maxHpBefore);
  const retroactiveCon = (conModAfter - conModBefore) * fromLevel;
  const conThisLevel = conModAfter;
  const baseDieAndCon = Math.max(1, rawDie + conThisLevel) + retroactiveCon;
  const featureHpGain = totalHpGain - baseDieAndCon;

  nextSession.hp = Math.min(maxHpAfter, (Number(session.hp) || 0) + Math.max(0, maxHpAfter - maxHpBefore));

  const featureHpSources = [];
      const hpEff = resolveHpEffects(nextProfile, nextSession);
    for (const s of (hpEff?.sources || [])) {
      if (Number.isFinite(s.perLevel) || Number.isFinite(s.perClassLevel)) {
        const rate = Number.isFinite(s.perClassLevel) ? s.perClassLevel : s.perLevel;
        if (rate) featureHpSources.push({ name: s.name, perLevel: rate });
      }
    }
  const spRec = typeof speciesRecord === "function" ? speciesRecord(nextProfile.species) : null;
  if (spRec?.hpPerLevel && !featureHpSources.some(s => _lvlNorm(s.name) === _lvlNorm(spRec.name))) {
    featureHpSources.push({ name: spRec.name, perLevel: spRec.hpPerLevel });
  }

  return {
    profile: nextProfile,
    session: nextSession,
    hpBreakdown: {
      maxHpBefore,
      maxHpAfter,
      totalGain: maxHpAfter - maxHpBefore,
      rawDie,
      effectiveDieGain,
      hitDie,
      avgRoll,
      conModBefore,
      conModAfter,
      conThisLevel,
      retroactiveCon,
      featureHpGain,
      featureHpSources
    }
  };
}

function computeLevelUpPlan(profile, session, draft = null) {
  const history = Array.isArray(session?.levelHistory) ? session.levelHistory : [];
  const canLevelDown = history.length > 0;
  const lastHistoryEntry = canLevelDown ? history[history.length - 1] : null;

  if (!profile || !session || typeof profile !== "object") {
    return {
      eligible: false,
      isMonster: true,
      isMaxLevel: false,
      reason: "No character loaded.",
      canLevelDown: false,
      levelHistoryCount: 0,
      lastHistoryEntry: null,
      visibleSteps: []
    };
  }
  const existingClasses = characterClasses(profile, session);
  const primary = existingClasses[0] || _lvlPrimaryClassEntry(profile, session);
  if (!primary || !primary.name || !primary.record) {
    return {
      eligible: false,
      isMonster: true,
      isMaxLevel: false,
      reason: "Statblock or custom profiles without a base SW5e class cannot use the class leveler.",
      canLevelDown,
      levelHistoryCount: history.length,
      lastHistoryEntry,
      visibleSteps: []
    };
  }
  const fromLevel = Math.max(1, Number(profile.level) || 1);
  if (fromLevel >= LEVELER_MAX_LEVEL) {
    return {
      eligible: false,
      isMonster: false,
      isMaxLevel: true,
      fromLevel,
      className: formatClassSummary(profile, session),
      cls: primary.record,
      existingClasses,
      reason: "This character has already reached the maximum Level 20.",
      canLevelDown,
      levelHistoryCount: history.length,
      lastHistoryEntry,
      visibleSteps: []
    };
  }

  const d = draft || createLevelerDraft(profile, session);
  const target = _lvlResolveTargetClass(profile, session, d);
  const cls = target.cls;
  const isNewMulticlass = target.isNewMulticlass;
  const targetClassLevelFrom = target.classLevelFrom;
  const targetClassLevelTo = target.classLevelTo;
  const toLevel = fromLevel + 1;
  const hitDie = Number(target.existingEntry?.hitDie || cls.hitDie) || 8;
  const avgRoll = Math.floor(hitDie / 2) + 1;

  // Build candidate new multiclass options with live SW5e Ch. 6 prerequisite status
  const existingNormSet = new Set(existingClasses.map(c => _lvlNorm(c.name)));
  const multiclassOptions = _lvlAllClasses()
    .filter(c => !existingNormSet.has(_lvlNorm(c.name)))
    .map(c => {
      const check = checkMulticlassEligibility(profile, session, c.name);
      return {
        name: c.name,
        cls: c,
        hitDie: Number(c.hitDie) || 8,
        eligible: Boolean(check.eligible),
        requirementsText: check.requirementsText || "",
        reason: check.reason || "",
        profSummary: _lvlFormatMulticlassProfSummary(c)
      };
    });

  const targetMcCheck = isNewMulticlass
    ? checkMulticlassEligibility(profile, session, cls.name)
    : { eligible: true, reason: "", requirementsText: "" };
  const multiclassBlocked = isNewMulticlass && !targetMcCheck.eligible;

  const _targetArchForConflict = String(
    d.archetype ||
    target.existingEntry?.archetype ||
    session.approaches?.[cls.name] ||
    (target.existingEntry?.isStarting ? (session.approach || profile.approach || "") : "")
  ).trim();
  // Player's Handbook Ch. 6 Non-Stacking Feature Conflict Notices (Extra Attack / Unarmored Defense)
  const nonStackingNotices = checkMulticlassFeatureConflicts(profile, session, cls.name, targetClassLevelTo, _targetArchForConflict);

  // Secondary-class multiclass proficiency choices (skills / tools)
  const mcProfSpec = isNewMulticlass ? (cls.multiclassProficiencyChoices || null) : null;
  const trBefore = effectiveTraining(profile, session);
  let mcEligibleSkills = [];
  let mcSkillBudget = 0;
  if (mcProfSpec && Number(mcProfSpec.skillCount) > 0) {
    const rawPool = mcProfSpec.skillPool === "any"
      ? _lvlAllSkillNames()
      : (Array.isArray(cls.skillChoicesList) ? cls.skillChoicesList.filter(s => s && s !== "Any") : _lvlAllSkillNames());
    mcEligibleSkills = rawPool.filter(sk => (Number(trBefore[sk]) || 0) < 1).sort((a, b) => a.localeCompare(b));
    if (mcEligibleSkills.length < Number(mcProfSpec.skillCount)) {
      const fallback = _lvlAllSkillNames().filter(sk => (Number(trBefore[sk]) || 0) < 1 && !mcEligibleSkills.includes(sk));
      mcEligibleSkills = [...mcEligibleSkills, ...fallback];
    }
    mcSkillBudget = Math.min(Number(mcProfSpec.skillCount), mcEligibleSkills.length);
  }
  const mcSkillRemaining = Math.max(0, mcSkillBudget - (d.mcSkills || []).length);

  let mcEligibleTools = [];
  let mcToolBudget = 0;
  if (mcProfSpec && Number(mcProfSpec.toolCount) > 0) {
    const profsBefore = characterProficiencies(profile, session);
    const knownTools = new Set((profsBefore.tools || []).map(t => _lvlNorm(t?.name || t)));
    mcEligibleTools = _lvlMulticlassToolPool(cls)
      .filter(t => !knownTools.has(_lvlNorm(t)))
      .sort((a, b) => a.localeCompare(b));
    mcToolBudget = Math.min(Number(mcProfSpec.toolCount), mcEligibleTools.length);
  }
  const mcToolRemaining = Math.max(0, mcToolBudget - (d.mcTools || []).length);

  const unlockLvl = typeof archetypeUnlockLevel === "function" ? archetypeUnlockLevel(cls.name) : 3;
  const existingArch = String(
    target.existingEntry?.archetype ||
    session.approaches?.[cls.name] ||
    (target.existingEntry?.isStarting ? (session.approach || profile.approach || "") : "")
  ).trim();
  const needsArchetype = targetClassLevelTo >= unlockLvl && !existingArch;
  const availableArchetypes = needsArchetype ? _lvlArchetypesForClass(cls.name) : [];
  const hasAsi = _lvlHasAsiAtLevel(cls, targetClassLevelTo);
  const newFeatures = _lvlClassFeaturesAtLevel(cls, targetClassLevelTo);

  const baselineDraft = {
    ...d,
    newForcePowers: [],
    newTechPowers: [],
    newClassOptions: [],
    newManeuvers: [],
    swapForcePower: { from: "", to: "" },
    swapTechPower: { from: "", to: "" },
    swapManeuver: { from: "", to: "" },
    swapClassOption: { from: "", to: "" },
    newFightingStyles: [],
    newFightingMasteries: [],
    newLightsaberForms: [],
    classChoices: {},
    archetypeChoices: {},
    newExpertiseSkills: [],
    newExpertiseTools: []
  };
  const baseSim = buildLevelUpPreviewCharacter(profile, session, baselineDraft);
  const preAsiSim = hasAsi
    ? buildLevelUpPreviewCharacter(profile, session, {
        ...baselineDraft,
        asiMode: "asi",
        asiPicks: [],
        featName: "",
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      })
    : baseSim;
  const fullSim = buildLevelUpPreviewCharacter(profile, session, d);
  if (!baseSim || !fullSim) {
    return {
      eligible: false,
      isMonster: true,
      isMaxLevel: false,
      reason: "Unable to compute level progression for this profile.",
      canLevelDown,
      levelHistoryCount: history.length,
      lastHistoryEntry,
      visibleSteps: []
    };
  }

  // Casting deltas from castingStats on baseSim vs fullSim (multiclass-aware)
  const castBefore = castingStats(profile, session);
  const castBase = castingStats(baseSim.profile, baseSim.session);
  const castAfter = castingStats(fullSim.profile, fullSim.session);

  const targetForceContrib = (castBase?.forceKnownByClass || []).find(c => _lvlNorm(c.className) === _lvlNorm(cls.name));
  const forceCapBefore = Number(castBefore?.forceKnownCap) || 0;
  const forceCapAfter = Number(castBase?.forceKnownCap) || 0;
  const forceUsedBase = Number(castBase?.forceKnownUsed) || 0;
  const forceBudget = (forceCapAfter > forceCapBefore || Boolean(targetForceContrib))
    ? Math.max(0, forceCapAfter - forceUsedBase)
    : 0;
  const forceRemaining = Math.max(0, forceBudget - (d.newForcePowers || []).length);
  const maxForceLevel = targetForceContrib ? Number(targetForceContrib.maxLevel || 0) : (Number(castBase?.maxForceLevel) || 0);

  const targetTechContrib = (castBase?.techKnownByClass || []).find(c => _lvlNorm(c.className) === _lvlNorm(cls.name));
  const techCapBefore = Number(castBefore?.techKnownCap) || 0;
  const techCapAfter = Number(castBase?.techKnownCap) || 0;
  const techUsedBase = Number(castBase?.techKnownUsed) || 0;
  const techBudget = (techCapAfter > techCapBefore || Boolean(targetTechContrib))
    ? Math.max(0, techCapAfter - techUsedBase)
    : 0;
  const techRemaining = Math.max(0, techBudget - (d.newTechPowers || []).length);
  const maxTechLevel = targetTechContrib ? Number(targetTechContrib.maxLevel || 0) : (Number(castBase?.maxTechLevel) || 0);

  const featRuleObj = (hasAsi && d.asiMode === "feat" && d.featName) ? _lvlFeatRec(d.featName) : null;
  const featPowerSpec = featRuleObj ? _lvlFeatPowerSpec(featRuleObj, toLevel) : null;
  const featPowerRemaining = featPowerSpec ? Math.max(0, featPowerSpec.totalCount - (d.featPowersChoice || []).length) : 0;
  const featPowerTierStatus = featPowerSpec ? _lvlFeatPowerTierStatus(featPowerSpec, d.featPowersChoice || []) : null;
  const featExtraSpec = featRuleObj ? _lvlFeatExtraSpec(featRuleObj, baseSim.profile, baseSim.session) : null;

  // Superiority & Combat Options deltas (multiclass-aware: avoid surfacing another class's backlog on unrelated class level-ups)
  const supBefore = superiorityStats(profile, session);
  const supBase = superiorityStats(baseSim.profile, baseSim.session);
  const supAfter = superiorityStats(fullSim.profile, fullSim.session);
  const isMulticlassSheet = isNewMulticlass || existingClasses.length > 1;
  const supCapBefore = Number(supBefore?.knownCap) || 0;
  const supCapBase = Number(supBase?.knownCap) || 0;
  const maneuversBudget = supBase && supCapBase > 0 && (!isMulticlassSheet || supCapBase > supCapBefore)
    ? Math.max(0, supCapBase - (baseSim.session.maneuvers || []).length)
    : 0;
  const maneuversRemaining = Math.max(0, maneuversBudget - (d.newManeuvers || []).length);

  const styleAuditBefore = typeof auditFightingStyleChecks === "function" ? auditFightingStyleChecks(profile, session) : [];
  const styleAuditBase = typeof auditFightingStyleChecks === "function" ? auditFightingStyleChecks(baseSim.profile, baseSim.session) : [];
  const stylesBeforeCount = styleAuditBefore.filter(it => !it.overCap && it.id === "fightingStyles").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const stylesBaseCount = styleAuditBase.filter(it => !it.overCap && it.id === "fightingStyles").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const stylesBudget = isMulticlassSheet ? Math.max(0, stylesBaseCount - stylesBeforeCount) : stylesBaseCount;
  const stylesRemaining = Math.max(0, stylesBudget - (d.newFightingStyles || []).length);

  const masteryAuditBefore = typeof auditFightingMasteryChecks === "function" ? auditFightingMasteryChecks(profile, session) : [];
  const masteryAuditBase = typeof auditFightingMasteryChecks === "function" ? auditFightingMasteryChecks(baseSim.profile, baseSim.session) : [];
  const masteriesBeforeCount = masteryAuditBefore.filter(it => !it.overCap && it.id === "fightingMasteries").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const masteriesBaseCount = masteryAuditBase.filter(it => !it.overCap && it.id === "fightingMasteries").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const masteriesBudget = isMulticlassSheet ? Math.max(0, masteriesBaseCount - masteriesBeforeCount) : masteriesBaseCount;
  const masteriesRemaining = Math.max(0, masteriesBudget - (d.newFightingMasteries || []).length);

  const formAuditBefore = typeof auditLightsaberFormChecks === "function" ? auditLightsaberFormChecks(profile, session) : [];
  const formAuditBase = typeof auditLightsaberFormChecks === "function" ? auditLightsaberFormChecks(baseSim.profile, baseSim.session) : [];
  const formsBeforeCount = formAuditBefore.filter(it => !it.overCap && it.id === "lightsaberForms").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const formsBaseCount = formAuditBase.filter(it => !it.overCap && it.id === "lightsaberForms").reduce((s, it) => s + (Number(it.count) || 0), 0);
  const formsBudget = isMulticlassSheet ? Math.max(0, formsBaseCount - formsBeforeCount) : formsBaseCount;
  const formsRemaining = Math.max(0, formsBudget - (d.newLightsaberForms || []).length);

  // Customizations delta scoped to target class
  const custAuditBase = typeof auditCustomizationPoolCaps === "function" ? auditCustomizationPoolCaps(baseSim.profile, baseSim.session) : [];
  const custItem = custAuditBase.find(it => !it.overCap && _lvlNorm(it.className) === _lvlNorm(cls.name));
  const customizationsBudget = custItem ? Math.max(0, Number(custItem.remaining) || 0) : 0;
  const customizationsRemaining = Math.max(0, customizationsBudget - (d.newClassOptions || []).length);
  const customizationPoolName = custItem?.poolName || (typeof classPoolMeta === "function" ? classPoolMeta(cls.name)?.poolName : "") || "Customizations";

  // Class Feature Choices, Archetype Feature Choices & Skill Expertise scoped to target class
  const allClassChoicesBefore = typeof auditClassFeatureChoices === "function"
    ? auditClassFeatureChoices(profile, session)
    : [];
  const beforeChoiceIds = new Set(allClassChoicesBefore.map(c => c.id || c.kind));
  const classChoices = (typeof auditClassFeatureChoices === "function"
    ? auditClassFeatureChoices(baseSim.profile, baseSim.session)
    : []).filter(ci => !beforeChoiceIds.has(ci.id || ci.kind) || _lvlNorm(ci.className || cls.name) === _lvlNorm(cls.name));

  const targetClassAfter = (baseSim.profile.classes || []).find(c => _lvlNorm(c.name) === _lvlNorm(cls.name));
  const activeArchName = String(
    targetClassAfter?.archetype ||
    baseSim.session.approaches?.[cls.name] ||
    (targetClassAfter?.isStarting ? (baseSim.session.approach || "") : "")
  ).trim();
  const activeArchRec = activeArchName && typeof archetypeRecord === "function"
    ? archetypeRecord(activeArchName, cls.name)
    : null;
  const effectiveKnownManeuvers = (() => {
    let list = Array.isArray(baseSim.session.maneuvers) ? [...baseSim.session.maneuvers] : [];
    if (d.swapManeuver?.from && d.swapManeuver?.to) {
      const fNorm = _lvlNorm(d.swapManeuver.from);
      list = list.filter(m => _lvlNorm(m) !== fNorm);
      if (!list.some(m => _lvlNorm(m) === _lvlNorm(d.swapManeuver.to))) list.push(d.swapManeuver.to);
    }
    for (const mn of (d.newManeuvers || [])) {
      if (mn && !list.some(m => _lvlNorm(m) === _lvlNorm(mn))) list.push(mn);
    }
    return list.filter(Boolean).sort((a, b) => a.localeCompare(b));
  })();
  const effectiveKnownNorms = new Set(effectiveKnownManeuvers.map(_lvlNorm));
  const archetypeChoices = [];
  if (activeArchRec) {
    const archChoiceSession = { ...baseSim.session, maneuvers: effectiveKnownManeuvers };
    const specs = archetypeFeatureChoiceSpecs(activeArchRec, targetClassLevelTo, archChoiceSession) || [];
    for (const sp of specs) {
      const spKey = sp.key || sp.featureName;
      if (!spKey) continue;
      const curVal = baseSim.session.archetypeFeatureChoices?.[spKey];
      const curArr = Array.isArray(curVal) ? curVal.filter(Boolean) : (curVal ? [curVal] : []);
      const validCurArr = sp.kind === "knownManeuvers"
        ? curArr.filter(v => effectiveKnownNorms.has(_lvlNorm(v)))
        : curArr;
      const hasVal = validCurArr.length >= (sp.count || 1);
      if (!hasVal) {
        const opts = sp.kind === "knownManeuvers" ? effectiveKnownManeuvers : sp.options;
        archetypeChoices.push({ ...sp, key: spKey, options: opts, existingPicks: validCurArr });
      }
    }
  }

  const expBefore = targetClassLevelFrom > 0 && typeof expectedClassExpertiseCount === "function"
    ? expectedClassExpertiseCount(cls.name, targetClassLevelFrom) : 0;
  const expAfter = typeof expectedClassExpertiseCount === "function"
    ? expectedClassExpertiseCount(cls.name, targetClassLevelTo) : 0;
  const trBase = effectiveTraining(baseSim.profile, baseSim.session);
  const expGain = Math.max(0, expAfter - expBefore);
  const eligibleExpertiseSkills = Object.keys(trBase)
    .filter(sk => Number(trBase[sk]) >= 1 && Number(trBase[sk]) < 2)
    .sort((a, b) => a.localeCompare(b));
  const baseTools = typeof characterProficiencies === "function"
    ? (characterProficiencies(baseSim.profile, baseSim.session).tools || [])
    : [];
  const eligibleExpertiseTools = [...new Set(
    baseTools
      .filter(t => t && t.name && !/\(Expertise\)$/i.test(t.name))
      .map(t => String(t.name).trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));
  const expertiseBudget = Math.min(expGain, eligibleExpertiseSkills.length + eligibleExpertiseTools.length);
  const expertiseSelectedCount = (d.newExpertiseSkills || []).length + (d.newExpertiseTools || []).length;
  const expertiseRemaining = Math.max(0, expertiseBudget - expertiseSelectedCount);

  const hdBefore = hitDiceState(profile, session);
  const hdAfter = hitDiceState(fullSim.profile, fullSim.session);

  // Step completion checks
  const hpComplete = !multiclassBlocked;
  const archetypeComplete = !needsArchetype || Boolean(d.archetype);
  const asiComplete = (() => {
    if (!hasAsi) return true;
    if (d.asiMode === "asi") return Array.isArray(d.asiPicks) && d.asiPicks.length === 2;
    if (d.asiMode === "feat") {
      if (!featRuleObj) return false;
      if (!checkFeatPrerequisite((preAsiSim || baseSim).profile, (preAsiSim || baseSim).session, featRuleObj).met) {
        return false;
      }
      const abOpts = _lvlFeatAbilityOptions(featRuleObj);
      if (abOpts.length > 1 && !d.featAbilityChoice) return false;
      const ck = featChoiceKind(featRuleObj);
      const isPow = ck === "forcePowers" || ck === "techPowers";
      const mainOpts = !isPow ? _lvlFeatChoiceOptions(featRuleObj, baseSim.profile, baseSim.session) : [];
      if (!isPow && mainOpts.length > 0 && !d.featChoice) return false;
      if (featExtraSpec) {
        const extraOpts = _lvlFeatExtraOptions(featExtraSpec, baseSim.profile, baseSim.session, d.featMultiChoice || []);
        const reqCount = Math.min(Number(featExtraSpec.count) || 1, extraOpts.length || (Number(featExtraSpec.count) || 1));
        if (extraOpts.length > 0 && (d.featMultiChoice || []).length < reqCount) return false;
      }
      return true;
    }
    return false;
  })();
  // Optional 1-for-1 level-up swaps (Player's Handbook Ch. 10 §Known Powers, Superiority, Scholar Discovery)
  const nonCountingBefore = castBefore?.nonCountingPowerSet || new Set();
  const _buildPowerSwapFrom = (powerType, newPicks) => {
    const baseList = (Array.isArray(session?.powers) ? session.powers : (powerType === "Tech" ? (profile?.techPowers || []) : (profile?.forcePowers || [])))
      .filter(nm => {
        const rec = _lvlPowerRec(nm);
        return rec && rec.type === powerType && !nonCountingBefore.has(_lvlNorm(nm));
      });
    const combinedKnown = [...new Set([...(baseSim.session.powers || []), ...(newPicks || [])])];
    return baseList.map(nm => {
      const rec = _lvlPowerRec(nm);
      const deps = findDependentPowers(baseSim.profile, baseSim.session, rec.name, { knownPowers: combinedKnown });
      return {
        name: rec.name,
        level: Number(rec.level) || 0,
        locked: deps.length > 0,
        reason: deps.length ? ("Required by " + deps.join(", ")) : ""
      };
    }).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  };
  const _buildPowerSwapTo = (powerType, maxLvl, fromName, newPicks) => {
    if (!fromName) return [];
    const postRemSession = structuredClone(baseSim.session);
    const fKey = _lvlNorm(fromName);
    postRemSession.powers = [...new Set([...(postRemSession.powers || []).filter(n => _lvlNorm(n) !== fKey), ...(newPicks || [])])];
    const knownAfterRem = new Set(postRemSession.powers.map(n => _lvlNorm(n)));
    const bypassPrereqs = isPrerequisitesDisabled(baseSim.profile, postRemSession);
    return _lvlPowerCatalog()
      .filter(p => {
        if (p.type !== powerType) return false;
        if (!bypassPrereqs && (Number(p.level) || 0) > maxLvl) return false;
        const pk = _lvlNorm(p.name);
        if (pk === fKey || knownAfterRem.has(pk)) return false;
                  const pr = checkPowerPrerequisite(baseSim.profile, postRemSession, p);
          if (!pr.met) return false;
        return true;
      })
      .sort((a, b) => (Number(a.level) - Number(b.level)) || a.name.localeCompare(b.name));
  };

  const swapForceFromCandidates = forceCapAfter > forceCapBefore ? _buildPowerSwapFrom("Force", d.newForcePowers) : [];
  const canSwapForce = forceCapAfter > forceCapBefore && swapForceFromCandidates.length > 0;
  const swapForceToCandidates = canSwapForce ? _buildPowerSwapTo("Force", maxForceLevel, d.swapForcePower?.from, d.newForcePowers) : [];

  const swapTechFromCandidates = techCapAfter > techCapBefore ? _buildPowerSwapFrom("Tech", d.newTechPowers) : [];
  const canSwapTech = techCapAfter > techCapBefore && swapTechFromCandidates.length > 0;
  const swapTechToCandidates = canSwapTech ? _buildPowerSwapTo("Tech", maxTechLevel, d.swapTechPower?.from, d.newTechPowers) : [];

  const swapManeuverFromCandidates = (supCapBase > supCapBefore)
    ? (Array.isArray(session?.maneuvers) ? session.maneuvers : []).map(nm => {
        const combinedM = [...new Set([...(baseSim.session.maneuvers || []), ...(d.newManeuvers || [])])];
        const deps = findDependentManeuvers(baseSim.profile, baseSim.session, nm, { knownManeuvers: combinedM });
        return { name: nm, locked: deps.length > 0, reason: deps.length ? ("Required by " + deps.join(", ")) : "" };
      }).sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const canSwapManeuver = (supCapBase > supCapBefore) && swapManeuverFromCandidates.length > 0;
  const swapManeuverToCandidates = (() => {
    if (!canSwapManeuver || !d.swapManeuver?.from) return [];
    const postRemSession = structuredClone(baseSim.session);
    const fKey = _lvlNorm(d.swapManeuver.from);
    postRemSession.maneuvers = [...new Set([...(postRemSession.maneuvers || []).filter(n => _lvlNorm(n) !== fKey), ...(d.newManeuvers || [])])];
    const knownM = new Set(postRemSession.maneuvers.map(n => _lvlNorm(n)));
    return _lvlManeuverCatalog().filter(m => {
      const mk = _lvlNorm(m.name);
      if (mk === fKey || knownM.has(mk)) return false;
              const pr = checkCombatOptionPrerequisite(baseSim.profile, postRemSession, null, m);
        if (!pr.met) return false;
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  })();

  const poolMetaForCls = typeof classPoolMeta === "function" ? classPoolMeta(cls.name) : null;
  const classCanSwapOptions = Boolean(poolMetaForCls?.canSwapOnLevelUp);
  const swapClassOptionFromCandidates = classCanSwapOptions
    ? (Array.isArray(session?.classOptions) ? session.classOptions : [])
        .filter(nm => {
          const rec = typeof classOptionRule === "function" ? classOptionRule(nm) : null;
          return rec && _lvlNorm(rec.className) === _lvlNorm(cls.name);
        })
        .map(nm => {
          const combinedO = [...new Set([...(baseSim.session.classOptions || []), ...(d.newClassOptions || [])])];
          const deps = findDependentClassOptions(baseSim.profile, baseSim.session, nm, { knownOptions: combinedO });
          return { name: nm, locked: deps.length > 0, reason: deps.length ? ("Required by " + deps.join(", ")) : "" };
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const canSwapClassOption = classCanSwapOptions && swapClassOptionFromCandidates.length > 0;
  const swapClassOptionToCandidates = (() => {
    if (!canSwapClassOption || !d.swapClassOption?.from) return [];
    const postRemSession = structuredClone(baseSim.session);
    const fKey = _lvlNorm(d.swapClassOption.from);
    postRemSession.classOptions = [...new Set([...(postRemSession.classOptions || []).filter(n => _lvlNorm(n) !== fKey), ...(d.newClassOptions || [])])];
    const knownO = new Set(postRemSession.classOptions.map(n => _lvlNorm(n)));
    return _lvlClassOptionsFor(cls.name).filter(opt => {
      const ok = _lvlNorm(opt.name);
      if (ok === fKey || knownO.has(ok)) return false;
              const pr = checkClassOptionPrerequisite(baseSim.profile, postRemSession, opt);
        if (!pr.met) return false;
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  })();

  const _isSwapComplete = s => !s || (!s.from && !s.to) || (Boolean(s.from) && Boolean(s.to));
  const swapForceComplete = !canSwapForce || _isSwapComplete(d.swapForcePower);
  const swapTechComplete = !canSwapTech || _isSwapComplete(d.swapTechPower);
  const swapManeuverComplete = !canSwapManeuver || _isSwapComplete(d.swapManeuver);
  const swapClassOptionComplete = !canSwapClassOption || _isSwapComplete(d.swapClassOption);

  const powersRelevant = forceBudget > 0 || techBudget > 0 || canSwapForce || canSwapTech || Boolean(featPowerSpec);
  const powersComplete = forceRemaining === 0 && techRemaining === 0 && featPowerRemaining === 0 && (!featPowerTierStatus || featPowerTierStatus.valid) && swapForceComplete && swapTechComplete;
  const combatRelevant = maneuversBudget > 0 || stylesBudget > 0 || masteriesBudget > 0 || formsBudget > 0 || canSwapManeuver;
  const combatComplete = maneuversRemaining === 0 && stylesRemaining === 0 && masteriesRemaining === 0 && formsRemaining === 0 && swapManeuverComplete;
  const customizationsRelevant = customizationsBudget > 0 || canSwapClassOption;
  const customizationsComplete = customizationsRemaining === 0 && swapClassOptionComplete;
  const mcProfChoicesRelevant = isNewMulticlass && (mcSkillBudget > 0 || mcToolBudget > 0);
  const choicesRelevant = mcProfChoicesRelevant || classChoices.length > 0 || archetypeChoices.length > 0 || expertiseBudget > 0;
  const choicesComplete = (() => {
    if (mcSkillRemaining > 0 || mcToolRemaining > 0) return false;
    for (const ci of classChoices) {
      if (ci.kind === "forceAffinity" && !d.classChoices?.forceAffinity) return false;
      if (ci.kind === "channelForceChoice" && !d.classChoices?.channelForceChoice) return false;
      if (ci.kind === "classCapstoneChoice" && !d.classChoices?.classCapstoneChoice) return false;
      if (ci.kind === "signaturePower" && !d.classChoices?.signaturePower) return false;
    }
    for (const ac of archetypeChoices) {
      const val = d.archetypeChoices?.[ac.key];
      const rawArr = Array.isArray(val) ? val : (val ? [val] : []);
      const validArr = ac.kind === "knownManeuvers"
        ? rawArr.filter(v => effectiveKnownNorms.has(_lvlNorm(v)))
        : rawArr;
      const ok = validArr.length >= (ac.count || 1);
      if (!ok) return false;
    }
    if (expertiseRemaining > 0 && (eligibleExpertiseSkills.length > 0 || eligibleExpertiseTools.length > 0)) return false;
    return true;
  })();

  const choicesTitle = mcProfChoicesRelevant
    ? ((classChoices.length || archetypeChoices.length || expertiseBudget > 0) ? "Multiclass & Class Choices" : "Multiclass Proficiencies")
    : "Class Choices";

  // Conditional steps (docs/ui-style-guide.md §6: non-universal tabs appear ONLY when relevant, cleanly renumbered)
  const rawSteps = [
    { id: "hp", title: "Class & HP", shortTitle: "Class & HP", complete: hpComplete },
    ...(needsArchetype ? [{ id: "archetype", title: cls.archetypeFlavorName || "Archetype", shortTitle: "Archetype", complete: archetypeComplete }] : []),
    ...(hasAsi ? [{ id: "asi", title: "ASI / Feat", shortTitle: "ASI / Feat", complete: asiComplete }] : []),
    ...(powersRelevant ? [{ id: "powers", title: "Powers", shortTitle: "Powers", complete: powersComplete }] : []),
    ...(combatRelevant ? [{ id: "combat", title: "Maneuvers & Combat", shortTitle: "Combat", complete: combatComplete }] : []),
    ...(customizationsRelevant ? [{ id: "customizations", title: customizationPoolName, shortTitle: "Options", complete: customizationsComplete }] : []),
    ...(choicesRelevant ? [{ id: "choices", title: choicesTitle, shortTitle: "Choices", complete: choicesComplete }] : []),
    { id: "review", title: "Review & Apply", shortTitle: "Review", complete: hpComplete && archetypeComplete && asiComplete && powersComplete && combatComplete && customizationsComplete && choicesComplete }
  ];
  const visibleSteps = rawSteps.map((st, idx) => ({ ...st, index: idx, num: idx + 1 }));

  const auditItems = typeof auditCharacterCompleteness === "function"
    ? auditCharacterCompleteness(fullSim.profile, fullSim.session).filter(it => it.severity !== "info")
    : [];

  const classSummaryBefore = formatClassSummary(profile, session);
  const classSummaryAfter = formatClassSummary(fullSim.profile, fullSim.session);

  return {
    eligible: true,
    isMonster: false,
    isMaxLevel: false,
    canLevelDown,
    levelHistoryCount: history.length,
    lastHistoryEntry,
    fromLevel,
    toLevel,
    advancementBefore: levelAdvancementMeta(fromLevel),
    advancementAfter: levelAdvancementMeta(toLevel),
    className: cls.name,
    cls,
    existingClasses,
    isNewMulticlass,
    targetClassLevelFrom,
    targetClassLevelTo,
    classSummaryBefore,
    classSummaryAfter,
    multiclassOptions,
    multiclassBlocked,
    multiclassBlockReason: targetMcCheck.reason || "",
    multiclassProficiencies: Array.isArray(cls.multiclassProficiencies) ? cls.multiclassProficiencies : [],
    mcSkillBudget,
    mcSkillRemaining,
    mcEligibleSkills,
    mcToolBudget,
    mcToolRemaining,
    mcEligibleTools,
    nonStackingNotices,
    hitDie,
    avgRoll,
    hdBefore,
    hdAfter,
    newFeatures,
    hpBreakdown: fullSim.hpBreakdown,
    needsArchetype,
    archetypeFlavor: cls.archetypeFlavorName || "Archetype",
    archetypeUnlockLvl: unlockLvl,
    availableArchetypes,
    hasAsi,
    featRuleObj,
    featPowerSpec,
    featPowerRemaining,
    featPowerTierStatus,
    featExtraSpec,
    forceBudget,
    forceRemaining,
    maxForceLevel,
    techBudget,
    techRemaining,
    maxTechLevel,
    castBefore,
    castAfter,
    supBefore,
    supBase,
    supAfter,
    maneuversBudget,
    maneuversRemaining,
    stylesBudget,
    stylesRemaining,
    masteriesBudget,
    masteriesRemaining,
    formsBudget,
    formsRemaining,
    canSwapForce,
    swapForceFromCandidates,
    swapForceToCandidates,
    canSwapTech,
    swapTechFromCandidates,
    swapTechToCandidates,
    canSwapManeuver,
    swapManeuverFromCandidates,
    swapManeuverToCandidates,
    canSwapClassOption,
    swapClassOptionFromCandidates,
    swapClassOptionToCandidates,
    customizationsBudget,
    customizationsRemaining,
    customizationPoolName,
    classChoices,
    archetypeChoices,
    expertiseBudget,
    expertiseRemaining,
    eligibleExpertiseSkills,
    eligibleExpertiseTools,
    visibleSteps,
    allComplete: hpComplete && archetypeComplete && asiComplete && powersComplete && combatComplete && customizationsComplete && choicesComplete,
    baseSim,
    preAsiSim: preAsiSim || baseSim,
    preview: fullSim,
    auditItems
  };
}

function getLevelerVisibleSteps(profile, session, draft = null) {
  const plan = computeLevelUpPlan(profile, session, draft);
  return plan.visibleSteps || [];
}

/* ---------- Prerequisite-Chain Auto-Unlock Toggle Helpers ---------- */

function toggleLevelerPower(draft, powerName, poolKind, profile, session) {
  if (!draft || !powerName) return { ok: false, reason: "Invalid power selection." };
  const pRule = _lvlPowerRec(powerName);
  if (!pRule) return { ok: false, reason: "Power not found in catalog." };
  const targetArr = poolKind === "feat"
    ? draft.featPowersChoice
    : (poolKind === "tech" ? draft.newTechPowers : draft.newForcePowers);
  const existingIdx = targetArr.findIndex(n => _lvlNorm(n) === _lvlNorm(pRule.name));
  if (existingIdx >= 0) {
    targetArr.splice(existingIdx, 1);
    const cascaded = [];
          const queue = [pRule.name];
      while (queue.length) {
        const cur = queue.shift();
        const deps = findDependentPowers(profile, session, cur, { knownPowers: targetArr });
        for (const dep of deps) {
          const di = targetArr.findIndex(n => _lvlNorm(n) === _lvlNorm(dep));
          if (di >= 0) {
            targetArr.splice(di, 1);
            cascaded.push(dep);
            queue.push(dep);
          }
        }
      }
    draft.ui.autoUnlockNotice = cascaded.length
      ? ("Removed " + pRule.name + " and dependent selection" + (cascaded.length > 1 ? "s" : "") + ": " + cascaded.join(", ") + ".")
      : "";
    return { ok: true, removed: true, name: pRule.name, cascaded };
  }

  const plan = computeLevelUpPlan(profile, session, draft);
  const remaining = poolKind === "feat"
    ? plan.featPowerRemaining
    : (poolKind === "tech" ? plan.techRemaining : plan.forceRemaining);

  if (poolKind === "feat" && plan.featPowerSpec) {
    const tierCheck = _lvlCanPickFeatPower(plan.featPowerSpec, targetArr, pRule);
    if (!tierCheck.ok) {
      return { ok: false, reason: tierCheck.reason };
    }
  }

  const poolMaxLvl = poolKind === "feat"
    ? (plan.featPowerSpec ? plan.featPowerSpec.maxLevel : 0)
    : (poolKind === "tech" ? plan.maxTechLevel : plan.maxForceLevel);
      const chain = resolvePrerequisiteChain("power", pRule.name, plan.preview.profile, plan.preview.session, {
      remainingBudget: remaining,
      maxLevel: poolMaxLvl
    });
    if (!chain.canSelect) {
      return { ok: false, reason: chain.reason || "Prerequisites not met." };
    }
    const toAdd = Array.isArray(chain.chain) && chain.chain.length ? chain.chain : [pRule.name];
    for (const nm of toAdd) _lvlUniquePush(targetArr, nm);
    const noticeTxt = typeof formatPrerequisiteChainNotice === "function" ? formatPrerequisiteChainNotice(chain) : "";
    draft.ui.autoUnlockNotice = noticeTxt;
    return { ok: true, added: toAdd, notice: noticeTxt, chain };
}

function toggleLevelerClassOption(draft, optName, profile, session) {
  if (!draft || !optName) return { ok: false, reason: "Invalid option." };
  const existingIdx = draft.newClassOptions.findIndex(n => _lvlNorm(n) === _lvlNorm(optName));
  if (existingIdx >= 0) {
    draft.newClassOptions.splice(existingIdx, 1);
    draft.ui.autoUnlockNotice = "";
    return { ok: true, removed: true, name: optName };
  }
  const plan = computeLevelUpPlan(profile, session, draft);
      const chain = resolvePrerequisiteChain("classOption", optName, plan.preview.profile, plan.preview.session, {
      remainingBudget: plan.customizationsRemaining
    });
    if (!chain.canSelect) return { ok: false, reason: chain.reason || "Prerequisites not met." };
    const toAdd = Array.isArray(chain.chain) && chain.chain.length ? chain.chain : [optName];
    for (const nm of toAdd) _lvlUniquePush(draft.newClassOptions, nm);
    const noticeTxt = typeof formatPrerequisiteChainNotice === "function" ? formatPrerequisiteChainNotice(chain) : "";
    draft.ui.autoUnlockNotice = noticeTxt;
    return { ok: true, added: toAdd, notice: noticeTxt, chain };
}

function toggleLevelerCombatOption(draft, kind, optName, profile, session) {
  if (!draft || !optName) return { ok: false, reason: "Invalid combat option." };
  const map = {
    maneuver: { arr: draft.newManeuvers, remKey: "maneuversRemaining" },
    fightingStyle: { arr: draft.newFightingStyles, remKey: "stylesRemaining" },
    fightingMastery: { arr: draft.newFightingMasteries, remKey: "masteriesRemaining" },
    lightsaberForm: { arr: draft.newLightsaberForms, remKey: "formsRemaining" }
  };
  const cfg = map[kind];
  if (!cfg) return { ok: false, reason: "Unknown combat option kind." };
  const existingIdx = cfg.arr.findIndex(n => _lvlNorm(n) === _lvlNorm(optName));
  if (existingIdx >= 0) {
    cfg.arr.splice(existingIdx, 1);
    draft.ui.autoUnlockNotice = "";
    return { ok: true, removed: true, name: optName };
  }
  const plan = computeLevelUpPlan(profile, session, draft);
  const remaining = Number(plan[cfg.remKey]) || 0;
      const chain = resolvePrerequisiteChain(kind, optName, plan.preview.profile, plan.preview.session, {
      remainingBudget: remaining
    });
    if (!chain.canSelect) return { ok: false, reason: chain.reason || "Prerequisites not met." };
    const toAdd = Array.isArray(chain.chain) && chain.chain.length ? chain.chain : [optName];
    for (const nm of toAdd) _lvlUniquePush(cfg.arr, nm);
    const noticeTxt = typeof formatPrerequisiteChainNotice === "function" ? formatPrerequisiteChainNotice(chain) : "";
    draft.ui.autoUnlockNotice = noticeTxt;
    return { ok: true, added: toAdd, notice: noticeTxt, chain };
}

function setLevelerSwap(draft, kind, fromName, toName, profile, session) {
  if (!draft) return { ok: false, reason: "Invalid draft." };
  const keyMap = {
    force: "swapForcePower",
    tech: "swapTechPower",
    maneuver: "swapManeuver",
    classOption: "swapClassOption"
  };
  const field = keyMap[kind];
  if (!field) return { ok: false, reason: "Unknown swap kind." };
  if (!fromName) {
    draft[field] = { from: "", to: "" };
    return { ok: true, cleared: true };
  }
  const plan = computeLevelUpPlan(profile, session, draft);
  const candKeyMap = {
    force: "swapForceFromCandidates",
    tech: "swapTechFromCandidates",
    maneuver: "swapManeuverFromCandidates",
    classOption: "swapClassOptionFromCandidates"
  };
  const fromList = plan[candKeyMap[kind]] || [];
  const match = fromList.find(c => _lvlNorm(c.name) === _lvlNorm(fromName));
  if (!match) return { ok: false, reason: "Selected item is not eligible to replace." };
  if (match.locked) return { ok: false, reason: match.reason || "Locked by prerequisite dependency." };
  const prevFrom = draft[field]?.from || "";
  const nextTo = (_lvlNorm(prevFrom) === _lvlNorm(match.name) && toName) ? toName : (toName || "");
  draft[field] = { from: match.name, to: nextTo };
  return { ok: true, from: match.name, to: nextTo };
}

/* ---------- Pure Commit & Safe Level-Down Rollback ---------- */

function applyLevelUpToCharacter(character, draft) {
  if (!character?.profile || !character?.session) return null;
  const plan = computeLevelUpPlan(character.profile, character.session, draft);
  if (!plan.eligible || plan.multiclassBlocked || !plan.preview) return null;

  const prevHistory = Array.isArray(character.session.levelHistory)
    ? structuredClone(character.session.levelHistory)
    : [];
  const snapProfile = structuredClone(character.profile);
  const snapSession = structuredClone(character.session);
  delete snapSession.levelHistory;

  const normHpMode = draft.hpMode === "roll" ? "roll" : "fixed";
  const rawHpRoll = normHpMode === "roll" && Number.isFinite(Number(draft.hpRoll)) ? Math.round(Number(draft.hpRoll)) : null;
  const historyEntry = {
    fromLevel: plan.fromLevel,
    toLevel: plan.toLevel,
    className: plan.className,
    isNewMulticlass: Boolean(plan.isNewMulticlass),
    classLevelFrom: plan.targetClassLevelFrom,
    classLevelTo: plan.targetClassLevelTo,
    hitDie: plan.hitDie,
    timestamp: new Date().toISOString(),
    summary: {
      hpGain: plan.hpBreakdown.totalGain,
      hpMode: normHpMode,
      hpRoll: rawHpRoll,
      archetype: plan.needsArchetype ? (draft.archetype || "") : "",
      asiMode: plan.hasAsi ? draft.asiMode : "",
      asiPicks: plan.hasAsi && draft.asiMode === "asi" ? [...(draft.asiPicks || [])] : [],
      featName: plan.hasAsi && draft.asiMode === "feat" ? (draft.featName || "") : "",
      addedPowers: [...(draft.newForcePowers || []), ...(draft.newTechPowers || []), ...(draft.featPowersChoice || [])],
      addedOptions: [...(draft.newClassOptions || [])],
      addedManeuvers: [...(draft.newManeuvers || [])],
      swappedPowers: [
        ...(draft.swapForcePower?.from && draft.swapForcePower?.to ? [{ type: "Force", from: draft.swapForcePower.from, to: draft.swapForcePower.to }] : []),
        ...(draft.swapTechPower?.from && draft.swapTechPower?.to ? [{ type: "Tech", from: draft.swapTechPower.from, to: draft.swapTechPower.to }] : [])
      ],
      swappedManeuvers: (draft.swapManeuver?.from && draft.swapManeuver?.to) ? [{ from: draft.swapManeuver.from, to: draft.swapManeuver.to }] : [],
      swappedOptions: (draft.swapClassOption?.from && draft.swapClassOption?.to) ? [{ from: draft.swapClassOption.from, to: draft.swapClassOption.to }] : []
    },
    snapshot: {
      profile: snapProfile,
      session: snapSession
    }
  };

  const nextChar = {
    profile: structuredClone(plan.preview.profile),
    session: structuredClone(plan.preview.session)
  };
  nextChar.session.levelHistory = [...prevHistory, historyEntry];
  if (nextChar.profile.creationProvenance && typeof nextChar.profile.creationProvenance === "object") {
    const hpProg = (nextChar.profile.creationProvenance.hpProgression && typeof nextChar.profile.creationProvenance.hpProgression === "object")
      ? nextChar.profile.creationProvenance.hpProgression
      : (nextChar.profile.creationProvenance.hpProgression = { hpMode: normHpMode });
    hpProg.hpMode = normHpMode;
    if (rawHpRoll !== null && plan.className && Number.isFinite(Number(plan.targetClassLevelTo))) {
      if (!hpProg.hpRolls || typeof hpProg.hpRolls !== "object") hpProg.hpRolls = {};
      hpProg.hpRolls[plan.className + ":" + plan.targetClassLevelTo] = rawHpRoll;
    }
  }
      return normalizeLoadedCharacter(nextChar) || nextChar;
}

function rollbackLevelUpOnCharacter(character) {
  if (!character?.profile || !character?.session) return null;
  const history = Array.isArray(character.session.levelHistory) ? character.session.levelHistory : [];
  if (!history.length) return null;
  const remainingHistory = structuredClone(history.slice(0, -1));
  const last = history[history.length - 1];
  if (!last?.snapshot?.profile || !last?.snapshot?.session) return null;

  const restored = {
    profile: structuredClone(last.snapshot.profile),
    session: structuredClone(last.snapshot.session)
  };
  restored.session.levelHistory = remainingHistory;
      return normalizeLoadedCharacter(restored) || restored;
}

function applyLevelUpToState(draft = null) {
  if (typeof app === "undefined" || !app?.character) return false;
  const d = draft || getLevelerDraft();
  const plan = computeLevelUpPlan(app.character.profile, app.character.session, d);
  if (!plan.eligible || plan.multiclassBlocked) return false;
  const label = "Leveled up " + (app.character.profile.name || "character") + " to Level " + plan.toLevel;
      transact(label, ch => applyLevelUpToCharacter(ch, d) || ch);
  resetLevelerDraft(app.character.profile, app.character.session);
  return true;
}

function rollbackLastLevelUp() {
  if (typeof app === "undefined" || !app?.character) return false;
  const history = Array.isArray(app.character.session?.levelHistory) ? app.character.session.levelHistory : [];
  if (!history.length) return false;
  const targetLvl = history[history.length - 1].fromLevel || Math.max(1, (Number(app.character.profile?.level) || 2) - 1);
  const label = "Leveled down to Level " + targetLvl;
      transact(label, ch => rollbackLevelUpOnCharacter(ch) || ch);
  resetLevelerDraft(app.character.profile, app.character.session);
  return true;
}

/* ============================================================================
   UI Shell & Rendering (#characterLevelerModal)
   ============================================================================ */

function _lvlEl(tag, cls = "", text = "") {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== "") el.textContent = text;
  return el;
}

function _ensureLevelerModal() {
  let dlg = document.getElementById("characterLevelerModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "characterLevelerModal";
  dlg.className = "sheetDialog modalCatalog creatorModal levelerModal";
  dlg.setAttribute("aria-labelledby", "levelerModalTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader levelerHeader">
      <div class="levelerTitleWrap">
        <h2 id="levelerModalTitle" tabindex="-1">Level Up</h2>
        <div id="levelerModalSubtitle" class="muted levelerSubtitle"></div>
      </div>
      <div class="row levelerHeaderActions">
        <button type="button" id="levelerEditBuildBtn" class="levelerSecondaryBtn">Edit build in Manage character</button>
        <button type="button" id="closeLeveler" class="dialogClose" aria-label="Close character leveler"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </div>
    </header>
    <nav id="levelerStepper" class="creatorStepper" aria-label="Level-up steps"></nav>
    <div id="levelerBody" class="dialogBody creatorBody"></div>
    <footer id="levelerFooter" class="row wrap dialogFooter creatorFooter">
      <p id="levelerFooterStatus" class="muted creatorFooterStatus"></p>
      <div class="row creatorFooterActions">
        <button type="button" id="levelerRollbackBtn" class="levelerRollbackBtn" hidden>Level down</button>
        <button type="button" id="levelerBackBtn">Back</button>
        <button type="button" id="levelerNextBtn" class="restPrimary">Next</button>
      </div>
    </footer>
  `;
  document.body.appendChild(dlg);

  const closeBtn = dlg.querySelector("#closeLeveler");
      wireDialogDismissal(dlg, closeBtn);
  dlg.addEventListener("close", () => {
    const trig = _levelerTrigger;
    _levelerTrigger = null;
          restoreDialogFocus(trig);
  });

  dlg.querySelector("#levelerEditBuildBtn").addEventListener("click", () => {
    dlg.close();
          openAndFocusBinderTab("class");
  });

  dlg.querySelector("#levelerRollbackBtn").addEventListener("click", () => {
    if (rollbackLastLevelUp()) {
      renderLevelerModal();
    }
  });

  dlg.querySelector("#levelerBackBtn").addEventListener("click", () => {
    const ch = app?.character;
    if (!ch) return;
    const d = getLevelerDraft();
    const plan = computeLevelUpPlan(ch.profile, ch.session, d);
    const idx = plan.visibleSteps.findIndex(s => s.id === d.stepId);
    if (idx > 0) {
      d.stepId = plan.visibleSteps[idx - 1].id;
      renderLevelerModal();
      const bEl = document.getElementById("levelerBody");
      if (bEl) bEl.scrollTop = 0;
    }
  });

  dlg.querySelector("#levelerNextBtn").addEventListener("click", () => {
    const ch = app?.character;
    if (!ch) return;
    const d = getLevelerDraft();
    const plan = computeLevelUpPlan(ch.profile, ch.session, d);
    if (!plan.eligible) {
      dlg.close();
      return;
    }
    const idx = plan.visibleSteps.findIndex(s => s.id === d.stepId);
    if (idx >= 0 && idx < plan.visibleSteps.length - 1) {
      d.stepId = plan.visibleSteps[idx + 1].id;
      renderLevelerModal();
      const bEl = document.getElementById("levelerBody");
      if (bEl) bEl.scrollTop = 0;
    } else {
      if (applyLevelUpToState(d)) {
        dlg.close();
      }
    }
  });

  return dlg;
}

const _levelerExpandedPickers = new Set();

function _lvlInterp(text, previewChar = null) {
  const raw = String(text ?? "");
  if (!raw || !raw.includes("{")) return raw;
  const prof = previewChar?.profile || (typeof app !== "undefined" ? app?.character?.profile : null);
  const sess = previewChar?.session || (typeof app !== "undefined" ? app?.character?.session : null);
  return safeInterpolateRuleTokens(raw, prof, sess);
}

function _levelerOptionPreview(optName, kind = "", opts = null) {
  return _lvlInterp(_levelerOptionPreviewRaw(optName, kind, opts), opts);
}

function _levelerOptionPreviewRaw(optName, kind = "", opts = null) {
  if (!optName) return "";
  const normKind = String(kind || "");
  if (normKind === "class" || normKind === "multiclass") {
    const cls = typeof classRecord === "function" ? classRecord(optName) : null;
    if (cls) {
      const preText = normKind === "multiclass"
        ? formatMulticlassPrerequisites(cls)
        : "";
      const mcProfs = normKind === "multiclass" && Array.isArray(cls.multiclassProficiencies) && cls.multiclassProficiencies.length
        ? ("Multiclass proficiencies: " + cls.multiclassProficiencies.join(", "))
        : "";
      const meta = [
        cls.hitDie ? ("Hit Die: d" + cls.hitDie) : "",
        cls.savingThrows?.length ? ("Saves: " + cls.savingThrows.join(", ")) : "",
        cls.casterType ? ("Casting: " + cls.casterType) : ""
      ].filter(Boolean).join(" · ");
      return [
        meta,
        preText ? ("**Multiclass Prerequisite:** " + preText) : "",
        mcProfs,
        cls.summary || cls.description || ""
      ].filter(Boolean).join("\n\n");
    }
  }
  if (normKind === "power" || normKind === "forcePowers" || normKind === "techPowers") {
    const p = _lvlPowerRec(optName);
    if (p) {
      const meta = [
        Number(p.level) === 0 ? "At-will" : ("Level " + p.level),
        p.type ? (p.type + " Power") : "",
        p.alignment || "",
        p.castingPeriod || "",
        p.range || "",
        p.duration || ""
      ].filter(Boolean).join(" · ");
      const prereq = p.prerequisite ? ("**Prerequisite:** " + p.prerequisite) : "";
      return [meta, prereq, p.description || p.summary || ""].filter(Boolean).join("\n\n");
    }
  }
  if (normKind === "maneuver") {
    const m = _lvlManeuverCatalog().find(x => _lvlNorm(x.name) === _lvlNorm(optName));
    if (m) {
      const meta = [m.type || "Maneuver", _lvlSource(m.source)].filter(Boolean).join(" · ");
      const prereq = m.prerequisite ? ("**Prerequisite:** " + m.prerequisite) : "";
      return [meta, prereq, m.description || m.summary || ""].filter(Boolean).join("\n\n");
    }
  }
  if (normKind === "classOption") {
    const pool = opts?.className ? _lvlClassOptionsFor(opts.className) : (typeof SW5E_CLASS_OPTIONS !== "undefined" ? Object.values(SW5E_CLASS_OPTIONS).flat() : []);
    const c = pool.find(x => _lvlNorm(x?.name) === _lvlNorm(optName));
    if (c) {
      const meta = [_lvlSource(c.source)].filter(Boolean).join(" · ");
      const prereq = c.prerequisite ? ("**Prerequisite:** " + c.prerequisite) : "";
      return [meta, prereq, c.description || c.summary || ""].filter(Boolean).join("\n\n");
    }
  }
  if (normKind === "fightingStyle" || normKind === "fightingStyles") {
    const s = _lvlFightingStylesCatalog().find(x => _lvlNorm(x.name) === _lvlNorm(optName));
    if (s) return [s.prerequisite ? ("**Prerequisite:** " + s.prerequisite) : "", s.description || s.summary || ""].filter(Boolean).join("\n\n");
  }
  if (normKind === "fightingMastery" || normKind === "fightingMasteries") {
    const m = _lvlFightingMasteriesCatalog().find(x => _lvlNorm(x.name) === _lvlNorm(optName));
    if (m) return [m.prerequisite ? ("**Prerequisite:** " + m.prerequisite) : "", m.description || m.summary || ""].filter(Boolean).join("\n\n");
  }
  if (normKind === "lightsaberForm" || normKind === "lightsaberForms") {
    const f = _lvlLightsaberFormsCatalog().find(x => _lvlNorm(x.name) === _lvlNorm(optName));
    if (f) return [f.prerequisite ? ("**Prerequisite:** " + f.prerequisite) : "", f.description || f.summary || ""].filter(Boolean).join("\n\n");
  }
  if (typeof previewForChoiceKind === "function") {
    const p1 = previewForChoiceKind(normKind, optName);
    if (p1) return p1;
  }
  if (typeof previewForGrantKind === "function") {
    const p2 = previewForGrantKind(normKind, optName);
    if (p2) return p2;
  }
  return "";
}

function _createLevelerChoicePicker({
  id = "",
  dataset = null,
  ariaLabel = "",
  label = "",
  options = [],
  selected = [],
  count = 1,
  kind = "",
  previewOpts = null,
  placeholder = "Search options…",
  getLabel = null,
  getPreview = null,
  getSummary = null,
  getCategory = null,
  getSearchText = null,
  isDisabled = null,
  collapsible = false,
  expandKey = "",
  defaultExpanded = false,
  allowClear = false,
  clearLabel = "None selected",
  selectLabel = "Select",
  selectedLabel = "Selected",
  toggleButtonId = "",
  toggleLabel = "",
  forceSearchable = false,
  disabledReason = "",
  onChange
}) {
  const wrap = document.createElement("div");
  wrap.className = "creatorChoicePicker levelerChoicePicker";
  if (id) wrap.id = id;
  if (ariaLabel) wrap.setAttribute("aria-label", ariaLabel);
  if (dataset) {
    for (const [k, v] of Object.entries(dataset)) wrap.dataset[k] = v;
  }

  const selArr = Array.isArray(selected) ? selected.filter(Boolean) : (selected ? [selected] : []);
  const multi = count > 1;
  const resolvedPreview = getPreview || (opt => _levelerOptionPreview(opt, kind, previewOpts));
  const hasSkillOpts = options.some(o => Boolean(skillMetadata(o)));
  const resolvedSummary = getSummary || (
    typeof summaryForGrantKind === "function" && (kind || hasSkillOpts)
      ? (opt => summaryForGrantKind(kind, opt))
      : null
  );
  const resolvedCategory = getCategory || (
    typeof categoryForGrantKind === "function" && kind
      ? (opt => categoryForGrantKind(kind, opt))
      : null
  );

  const isDisabledCard = Boolean(disabledReason);
  const isOpen = isDisabledCard
    ? false
    : (!collapsible
      ? true
      : (expandKey ? (_levelerExpandedPickers.has(expandKey) || (defaultExpanded && selArr.length < count)) : defaultExpanded));

  const renderPickerBody = () => {
    const bodyWrap = document.createElement("div");
    bodyWrap.className = "creatorInlinePickerBody";
    if (!forceSearchable && options.length <= 14) {
      const chipGroup = createChoiceChipGroup({
        options,
        selected: selArr,
        multi,
        getLabel,
        getPreview: resolvedPreview,
        getSummary: resolvedSummary,
        isDisabled,
        profile: previewOpts?.profile,
        session: previewOpts?.session,
        onToggle: opt => {
          if (multi) {
            const exists = selArr.some(x => _lvlNorm(x) === _lvlNorm(opt));
            const next = exists
              ? selArr.filter(x => _lvlNorm(x) !== _lvlNorm(opt))
              : (selArr.length < count ? [...selArr, opt] : selArr);
            if (collapsible && expandKey && next.length >= count) _levelerExpandedPickers.delete(expandKey);
            if (onChange) onChange(next);
          } else {
            if (collapsible && expandKey) _levelerExpandedPickers.delete(expandKey);
            if (onChange) onChange(opt);
          }
        }
      });
      if (multi) chipGroup.sync(selArr, { atCap: selArr.length >= count });
      bodyWrap.append(chipGroup.element);
    } else {
      const picker = createSearchablePicker({
        options,
        selected: selArr,
        placeholder,
        getLabel,
        getSearchText,
        getCategory: resolvedCategory,
        getPreview: resolvedPreview,
        getSummary: resolvedSummary,
        isDisabled,
        profile: previewOpts?.profile,
        session: previewOpts?.session,
        multi,
        maxSelect: count,
        selectLabel,
        selectedLabel,
        onSelect: (opt, nextVals) => {
          if (multi) {
            if (collapsible && expandKey && nextVals.length >= count) _levelerExpandedPickers.delete(expandKey);
            if (onChange) onChange(nextVals);
          } else {
            if (collapsible && expandKey) _levelerExpandedPickers.delete(expandKey);
            if (onChange) onChange(opt);
          }
        }
      });
      bodyWrap.append(picker.element);
    }
    return bodyWrap;
  };

  if (collapsible) {
    const card = document.createElement("div");
    card.className = "choiceRowCard creatorChoiceCard";

    const info = document.createElement("div");
    if (label) {
      const strong = document.createElement("strong");
      strong.textContent = label;
      info.append(strong);
    }
    const valP = document.createElement("p");
    valP.className = selArr.length ? "creatorChoiceValue" : "muted creatorChoiceValue";
    valP.textContent = selArr.length
      ? selArr.map(v => (getLabel ? getLabel(v) : v)).join(", ")
      : (isDisabledCard ? disabledReason : clearLabel);
    info.append(valP);

    const actions = document.createElement("div");
    actions.className = "creatorChoiceCardActions";

    if (allowClear && selArr.length && !isDisabledCard) {
      const clrBtn = document.createElement("button");
      clrBtn.type = "button";
      clrBtn.className = "creatorChoiceClearBtn";
      clrBtn.textContent = "Clear";
      clrBtn.setAttribute("aria-label", "Clear " + (label || ariaLabel || "selection"));
      clrBtn.addEventListener("click", () => {
        if (expandKey) _levelerExpandedPickers.delete(expandKey);
        if (onChange) onChange(multi ? [] : "");
      });
      actions.append(clrBtn);
    }

    const togBtn = document.createElement("button");
    togBtn.type = "button";
    togBtn.className = "creatorChoiceToggleBtn";
    if (toggleButtonId) togBtn.id = toggleButtonId;
    togBtn.setAttribute("aria-expanded", String(isOpen));
    const closedText = toggleLabel || (selArr.length ? "Change" : "Choose");
    togBtn.textContent = isOpen ? "Hide" : closedText;
    if (isDisabledCard) {
      togBtn.disabled = true;
      if (disabledReason && selArr.length) appendDisabledReasonPill(actions, disabledReason);
    }

    let bodyEl = isOpen ? renderPickerBody() : null;
    togBtn.addEventListener("click", () => {
      if (togBtn.disabled) return;
      const nowOpen = !bodyEl;
      if (nowOpen) {
        if (expandKey) _levelerExpandedPickers.add(expandKey);
        bodyEl = renderPickerBody();
        wrap.append(bodyEl);
        togBtn.textContent = "Hide";
        togBtn.setAttribute("aria-expanded", "true");
      } else {
        if (expandKey) _levelerExpandedPickers.delete(expandKey);
        if (bodyEl) bodyEl.remove();
        bodyEl = null;
        togBtn.textContent = closedText;
        togBtn.setAttribute("aria-expanded", "false");
      }
    });
    actions.append(togBtn);

    card.append(info, actions);
    wrap.append(card);
    if (bodyEl) wrap.append(bodyEl);
  } else {
    wrap.append(renderPickerBody());
  }

  return wrap;
}

function _lvlCreateSymmetryRow({
  dataset = null,
  isSelected = false,
  disabled = false,
  disabledReason = "",
  mainTitle = "",
  tags = [],
  subParts = [],
  artwork = null,
  actionLabel = "Select",
  actionAriaLabel = "",
  inspectTarget = null,
  previewChar = null,
  onSelect = null
}) {
  const row = _lvlEl("div", "creatorPickRow" + (isSelected ? " is-selected" : "") + (disabled ? " is-locked" : ""));
  if (dataset) {
    for (const [k, v] of Object.entries(dataset)) row.dataset[k] = v;
  }

  const hasArt = Boolean(artwork);
  const inspectBtn = _lvlEl("button", "creatorPickMain rowTrigger" + (hasArt ? " creatorPickMain--withArt" : ""));
  inspectBtn.type = "button";
  inspectBtn.setAttribute("aria-label", mainTitle + ". Inspect full rules.");
  if (hasArt) {
    const thumbHost = _lvlEl("div", "swArtSlot swArtSlot--pickerThumb");
    const thumbFig = createArtworkFigure(artwork, {
      variant: "pickerThumb",
      decorative: true,
      onAllFailed: () => { thumbHost.hidden = true; }
    });
    if (thumbFig) {
      thumbHost.append(thumbFig);
      inspectBtn.append(thumbHost);
    }
  }
  const textWrap = _lvlEl("div", "creatorPickText");
  textWrap.append(_lvlEl("strong", "", mainTitle));
  const subtitleParts = [...tags.filter(Boolean), ...subParts.filter(Boolean)];
  if (subtitleParts.length) {
    textWrap.append(_lvlEl("small", "muted", _lvlInterp(subtitleParts.join(" · "), previewChar)));
  }
  inspectBtn.append(textWrap);
  inspectBtn.addEventListener("click", () => {
    if (inspectTarget) {
      openRuleElement(inspectTarget, {
        trigger: inspectBtn,
        readOnly: true,
        profile: previewChar?.profile,
        session: previewChar?.session
      });
    }
  });

  const selectBtn = _lvlEl("button", "pickerSelectBtn", actionLabel);
  selectBtn.type = "button";
  selectBtn.setAttribute("aria-pressed", String(Boolean(isSelected)));
  selectBtn.setAttribute("aria-label", actionAriaLabel || (actionLabel + " " + mainTitle));
  selectBtn.disabled = Boolean(disabled);
  selectBtn.addEventListener("click", () => {
    if (!selectBtn.disabled && onSelect) onSelect();
  });

  row.append(inspectBtn, selectBtn);
  if (selectBtn.disabled && disabledReason && !subParts.some(s => String(s).includes(disabledReason))) {
    appendDisabledReasonPill(row, disabledReason, { before: selectBtn });
  }
  return row;
}

function openCharacterLeveler(trigger = null) {
  if (isActorBuildLocked()) return;
  if (typeof app === "undefined" || !app?.character) return;
  _levelerTrigger = trigger || document.activeElement || null;
  _levelerExpandedPickers.clear();
  resetLevelerDraft(app.character.profile, app.character.session);
  const dlg = _ensureLevelerModal();
  renderLevelerModal();
  if (!dlg.open) dlg.showModal();
  document.getElementById("levelerModalTitle")?.focus();
}

function _renderLevelerStepper(plan, draft) {
  const nav = document.getElementById("levelerStepper");
  if (!nav) return;
  nav.innerHTML = "";
  if (!plan.eligible || !plan.visibleSteps.length) {
    nav.hidden = true;
    return;
  }
  nav.hidden = false;

  const mobWrap = _lvlEl("div", "creatorStepperMobile");
  const mobSel = document.createElement("select");
  mobSel.id = "levelerMobileStepSelect";
  mobSel.className = "creatorMobileStepSelect";
  mobSel.setAttribute("aria-label", "Jump to level-up step");

  for (const st of plan.visibleSteps) {
    const btn = _lvlEl("button", "creatorStepBtn");
    btn.type = "button";
    btn.dataset.stepId = st.id;
    btn.dataset.step = String(st.num);
    const isCurrent = draft.stepId === st.id;
    const isComplete = st.complete && st.id !== "review";
    if (isCurrent) {
      btn.classList.add("is-current");
      btn.setAttribute("aria-current", "step");
    } else if (isComplete) {
      btn.classList.add("is-complete");
    }
    const numSpan = _lvlEl("span", "creatorStepNum", isComplete && !isCurrent ? "✓" : String(st.num));
    const lblSpan = _lvlEl("span", "creatorStepLabel", st.shortTitle);
    btn.append(numSpan, lblSpan);
    btn.addEventListener("click", () => {
      const changed = draft.stepId !== st.id;
      draft.stepId = st.id;
      renderLevelerModal();
      if (changed) {
        const activeBtn = document.querySelector('#levelerStepper .creatorStepBtn.is-current');
        if (activeBtn) triggerAurebeshDecodeFlash(activeBtn, { cooldownMs: 0 });
      }
      const bEl = document.getElementById("levelerBody");
      if (bEl) bEl.scrollTop = 0;
    });
    nav.append(btn);

    const opt = document.createElement("option");
    opt.value = st.id;
    opt.textContent = "Step " + st.num + " of " + plan.visibleSteps.length + ": " + st.shortTitle + (isComplete ? " ✓" : "");
    mobSel.append(opt);
  }

  mobSel.value = draft.stepId;
  mobSel.addEventListener("change", () => {
    draft.stepId = mobSel.value;
    renderLevelerModal();
    const bEl = document.getElementById("levelerBody");
    if (bEl) bEl.scrollTop = 0;
  });
  mobWrap.append(mobSel);
  nav.append(mobWrap);
}

function _renderLevelerHpStep(body, plan, draft) {
  const hp = plan.hpBreakdown;

  // Class Selection & Multiclassing Card (SW5e Ch. 6)
  const clsCard = _lvlEl("section", "creatorCard levelerClassCard");
  clsCard.id = "levelerClassPickerCard";
  const clsHead = _lvlEl("div", "levelerBannerHead");
  clsHead.append(
    _lvlEl("h3", "", "Choose Class for Level " + plan.toLevel),
    _lvlEl("span", "levelerPill", "Total Level " + plan.fromLevel + " → " + plan.toLevel)
  );
  clsCard.append(clsHead);
  const prereqsBypassed = isPrerequisitesDisabled(plan.preview?.profile || app.character?.profile, plan.preview?.session || app.character?.session);
  clsCard.append(_lvlEl("p", "muted levelerMetaLine", prereqsBypassed
    ? "Advance an existing class or select Add another class (Multiclass) — prerequisites are currently bypassed (house rule)."
    : "Advance an existing class or select Add another class (Multiclass) — Player's Handbook Ch. 6 ability prerequisites apply to both current and new classes."));

  const clsRow = _lvlEl("div", "row wrap levelerModeRow");
  for (const ex of plan.existingClasses) {
    const isSel = !plan.isNewMulticlass && _lvlNorm(ex.name) === _lvlNorm(plan.className);
    const btn = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), ex.name + " (L" + ex.levels + " → L" + (ex.levels + 1) + " · d" + ex.hitDie + ")");
    btn.type = "button";
    btn.dataset.levelerExistingClass = ex.name;
    btn.setAttribute("aria-pressed", String(isSel));
    btn.addEventListener("click", () => {
      draft.ui.showMulticlassPicker = false;
      selectLevelerTargetClass(draft, ex.name, false);
      renderLevelerModal();
    });
    clsRow.append(btn);
  }

  if (plan.multiclassOptions.length) {
    const mcOpen = Boolean(draft.ui.showMulticlassPicker || plan.isNewMulticlass);
    const addMcBtn = _lvlEl("button", "creatorChoiceBtn levelerAddMcBtn" + (plan.isNewMulticlass ? " is-selected" : ""), "Add another class (Multiclass)");
    addMcBtn.type = "button";
    addMcBtn.id = "levelerAddMulticlassBtn";
    addMcBtn.setAttribute("aria-expanded", String(mcOpen));
    addMcBtn.setAttribute("aria-pressed", String(plan.isNewMulticlass));
    addMcBtn.addEventListener("click", () => {
      draft.ui.showMulticlassPicker = !mcOpen;
      renderLevelerModal();
    });
    clsRow.append(addMcBtn);
  }
  clsCard.append(clsRow);

  if ((draft.ui.showMulticlassPicker || plan.isNewMulticlass) && plan.multiclassOptions.length) {
    const mcList = _lvlEl("div", "levelerOptionList levelerScrollList levelerMcList");
    mcList.id = "levelerMulticlassList";
    for (const opt of plan.multiclassOptions) {
      const isSel = plan.isNewMulticlass && _lvlNorm(opt.name) === _lvlNorm(plan.className);
      const subParts = ["Multiclass proficiencies: " + opt.profSummary];
      if (!opt.eligible && opt.reason) subParts.push("Blocked: " + opt.reason);
      const row = _lvlCreateSymmetryRow({
        dataset: { multiclassOption: opt.name },
        isSelected: isSel,
        disabled: !opt.eligible && !isSel,
        disabledReason: opt.reason || "",
        mainTitle: opt.name,
        tags: ["d" + opt.hitDie, "Prereq: " + opt.requirementsText],
        subParts,
        actionLabel: isSel ? "Selected" : (opt.eligible ? "Multiclass" : "Locked"),
        inspectTarget: { kind: "class", name: opt.name },
        onSelect: () => {
          if (!opt.eligible) return;
          selectLevelerTargetClass(draft, opt.name, true);
          renderLevelerModal();
        }
      });
      mcList.append(row);
    }
    clsCard.append(mcList);
  }

  if (plan.isNewMulticlass) {
    const mcBox = _lvlEl("div", "levelerInfoNotice");
    mcBox.id = "levelerMulticlassProfNotice";
    mcBox.append(
      _lvlEl("strong", "", "Multiclassing into " + plan.className + " (Level 1)"),
      _lvlEl("p", "muted", "Proficiencies gained: " + _lvlFormatMulticlassProfSummary(plan.cls) + ". Per Player's Handbook Ch. 6, secondary classes do not grant starting saving throws or full Level 1 armor/weapon proficiencies.")
    );
    if (plan.mcSkillBudget > 0 || plan.mcToolBudget > 0) {
      const picks = [];
      if (plan.mcSkillBudget > 0) picks.push(plan.mcSkillBudget + " skill");
      if (plan.mcToolBudget > 0) picks.push(plan.mcToolBudget + " tool");
      mcBox.append(_lvlEl("p", "muted", "Choose your " + picks.join(" and ") + " proficiency in the Choices step."));
    }
    clsCard.append(mcBox);
  }

  for (const notice of (plan.nonStackingNotices || [])) {
    const warn = _lvlEl("div", "levelerInfoNotice levelerNonStackNotice");
    warn.dataset.nonStackKind = notice.kind;
    warn.append(_lvlEl("strong", "", notice.title), _lvlEl("p", "muted", notice.note));
    clsCard.append(warn);
  }

  body.append(clsCard);

  // Advancement Summary Banner
  const hero = _lvlEl("div", "creatorCard levelerBanner");
  const heroRow = _lvlEl("div", "levelerBannerHero");
  const heroMain = _lvlEl("div", "levelerBannerMain");
  const titleRow = _lvlEl("div", "levelerBannerHead");
  const advHeadline = plan.isNewMulticlass
    ? ("Adding " + plan.className + " Level 1 (" + plan.classSummaryAfter + ")")
    : ("Advancing " + plan.className + ": Level " + plan.targetClassLevelFrom + " → Level " + plan.targetClassLevelTo);
  titleRow.append(
    _lvlEl("h3", "", advHeadline),
    _lvlEl("span", "levelerPill", "Hit Die: d" + plan.hitDie)
  );
  heroMain.append(titleRow);

  const advBefore = plan.advancementBefore || levelAdvancementMeta(plan.fromLevel);
  const advAfter = plan.advancementAfter || levelAdvancementMeta(plan.toLevel);
  const metaParts = [];
  if (advAfter.proficiency > advBefore.proficiency) metaParts.push("Proficiency Bonus +" + advBefore.proficiency + " → +" + advAfter.proficiency);
  if (advAfter.tier > advBefore.tier) metaParts.push(advBefore.tierLabel + " → " + advAfter.tierLabel);
  metaParts.push(advAfter.xp.toLocaleString("en-US") + " XP threshold");
  if (plan.needsArchetype) metaParts.push("Unlocks " + plan.archetypeFlavor);
  if (plan.hasAsi) metaParts.push("Ability Score Improvement or Feat");
  if (plan.forceBudget > 0) metaParts.push("+" + plan.forceBudget + " Force power" + (plan.forceBudget === 1 ? "" : "s"));
  if (plan.techBudget > 0) metaParts.push("+" + plan.techBudget + " Tech power" + (plan.techBudget === 1 ? "" : "s"));
  if (plan.customizationsBudget > 0) metaParts.push("+" + plan.customizationsBudget + " " + plan.customizationPoolName);
  if (plan.maneuversBudget > 0) metaParts.push("+" + plan.maneuversBudget + " Maneuver" + (plan.maneuversBudget === 1 ? "" : "s"));
  if (plan.mcSkillBudget > 0) metaParts.push("+" + plan.mcSkillBudget + " multiclass skill");
  if (plan.mcToolBudget > 0) metaParts.push("+" + plan.mcToolBudget + " multiclass tool");
  if (metaParts.length) {
    heroMain.append(_lvlEl("p", "muted levelerMetaLine", metaParts.join(" · ")));
  }
  heroRow.append(heroMain);
  if (plan.className) {
    const lvlArt = resolveClassArtwork(plan.className);
    if (lvlArt) {
      const artHost = _lvlEl("div", "swArtSlot swArtSlot--leveler");
      artHost.id = "levelerClassArtwork";
      const fig = createArtworkFigure(lvlArt, {
        variant: "leveler",
        onAllFailed: () => { artHost.hidden = true; }
      });
      if (fig) {
        artHost.append(fig);
        heroRow.append(artHost);
      }
    }
  }
  hero.append(heroRow);
  body.append(hero);

  // Hit Points Card
  const hpCard = _lvlEl("section", "creatorCard levelerHpCard");
  hpCard.append(_lvlEl("h3", "", "Hit Points"));

  const modeRow = _lvlEl("div", "row wrap levelerModeRow");
  const avgBtn = _lvlEl("button", "creatorChoiceBtn" + (draft.hpMode === "average" ? " is-selected" : ""), "Fixed average (" + plan.avgRoll + ")");
  avgBtn.type = "button";
  avgBtn.dataset.hpMode = "average";
  avgBtn.setAttribute("aria-pressed", String(draft.hpMode === "average"));
  avgBtn.addEventListener("click", () => {
    draft.hpMode = "average";
    draft.hpRoll = plan.avgRoll;
    renderLevelerModal();
  });

  const rollBtn = _lvlEl("button", "creatorChoiceBtn" + (draft.hpMode === "roll" ? " is-selected" : ""), "Roll d" + plan.hitDie);
  rollBtn.type = "button";
  rollBtn.dataset.hpMode = "roll";
  rollBtn.setAttribute("aria-pressed", String(draft.hpMode === "roll"));
  rollBtn.addEventListener("click", () => {
    draft.hpMode = "roll";
    renderLevelerModal();
  });
  modeRow.append(avgBtn, rollBtn);
  hpCard.append(modeRow);

  if (draft.hpMode === "roll") {
    const rollWrap = _lvlEl("div", "levelerRollWrap");
    const ctrlRow = _lvlEl("div", "row wrap levelerRollControls");
    const inpLabel = _lvlEl("label", "levelerRollLabel", "Die result (1–" + plan.hitDie + ")");
    const inp = document.createElement("input");
    inp.type = "number";
    inp.id = "levelerHpRollInput";
    inp.min = "1";
    inp.max = String(plan.hitDie);
    inp.value = String(draft.hpRoll);
    inp.addEventListener("input", () => {
      const v = parseInt(inp.value, 10);
      if (Number.isFinite(v)) {
        draft.hpRoll = _lvlClamp(v, 1, plan.hitDie);
        renderLevelerModal();
      }
    });
    inpLabel.append(inp);

    const randBtn = _lvlEl("button", "levelerRandBtn", "Roll 1d" + plan.hitDie);
    randBtn.type = "button";
    randBtn.id = "levelerRollHitDieBtn";
    randBtn.addEventListener("click", () => {
      draft.hpRoll = Math.floor(Math.random() * plan.hitDie) + 1;
      renderLevelerModal();
    });
    ctrlRow.append(inpLabel, randBtn);
    rollWrap.append(ctrlRow);

    const keypad = _lvlEl("div", "dieKeypad levelerDieKeypad");
    const hitDieSides = Number(plan.hitDie) || 0;
    const dieCols = dieKeypadColumns(hitDieSides);
    keypad.dataset.dieSides = String(hitDieSides);
    keypad.style.setProperty("--die-cols", String(dieCols));
    for (let v = 1; v <= plan.hitDie; v++) {
      const kBtn = _lvlEl("button", "dieKey" + (draft.hpRoll === v ? " is-selected" : ""), String(v));
      kBtn.type = "button";
      kBtn.dataset.dieValue = String(v);
      kBtn.setAttribute("aria-pressed", String(draft.hpRoll === v));
      kBtn.addEventListener("click", () => {
        draft.hpRoll = v;
        renderLevelerModal();
      });
      keypad.append(kBtn);
    }
    rollWrap.append(keypad);
    hpCard.append(rollWrap);
  }

  // Live Formula Banner
  const fBanner = _lvlEl("div", "formulaBanner levelerHpFormula");
  fBanner.id = "levelerHpPreview";
  const ruleTerms = [
    draft.hpMode === "roll" ? ("Rolled d" + plan.hitDie) : ("Fixed average (⌊d" + plan.hitDie + "/2⌋ + 1)"),
    "Constitution modifier"
  ];
  if (hp.retroactiveCon !== 0) ruleTerms.push("Retroactive Constitution (×" + plan.fromLevel + " levels)");
  for (const src of hp.featureHpSources) ruleTerms.push(src.name);
  fBanner.append(_lvlEl("div", "formulaRule", ruleTerms.join(" + ") + " (minimum +1 HP per level)"));

  const fmtTerm = (val, label) => (val < 0 ? " − " : " + ") + Math.abs(val) + " " + label;
  let eqText = String(hp.rawDie) + fmtTerm(hp.conThisLevel, "Constitution");
  if (hp.rawDie + hp.conThisLevel < 1) eqText += " → min 1";
  if (hp.retroactiveCon !== 0) eqText += fmtTerm(hp.retroactiveCon, "retroactive Constitution");
  if (hp.featureHpGain !== 0) eqText += fmtTerm(hp.featureHpGain, "features");
  const eqLine = _lvlEl("div", "formulaEq");
  eqLine.append(
    document.createTextNode(eqText + " = "),
    _lvlEl("strong", "levelerHpDelta", _lvlSigned(hp.totalGain) + " HP"),
    document.createTextNode(" (" + hp.maxHpBefore + " → " + hp.maxHpAfter + " Max HP)")
  );
  fBanner.append(eqLine);
  hpCard.append(fBanner);
  body.append(hpCard);

  // New Class Features Preview (Open Feature Cards — Zero-Accordion Legibility)
  if (plan.newFeatures.length) {
    const featCard = _lvlEl("section", "creatorCard levelerPreviewCard");
    featCard.id = "levelerNewFeaturesPreview";
    featCard.append(_lvlEl("h3", "", "New " + plan.className + " Level " + plan.targetClassLevelTo + " Features"));
    for (const f of plan.newFeatures) {
      const rawText = f.text || ("Unlocked at Level " + plan.targetClassLevelTo + " " + plan.className + ".");
      const cleanText = stripRedundantArchetypeHeader(rawText, plan.className);
      _appendLevelerFeatureCard(featCard, f.name, plan.className + " L" + plan.targetClassLevelTo, cleanText, "levelerFeatureCard", plan.preview);
    }
    body.append(featCard);
  }
}

function _appendLevelerFeatureCard(parent, title, badgeText, rulesText, extraClass = "levelerFeatureCard", previewChar = null) {
  rulesText = _lvlInterp(rulesText, previewChar);
      return appendOpenFeatureCard(parent, title, badgeText, rulesText, { extraClass });
}

function _renderLevelerArchetypeStep(body, plan, draft) {
  const card = _lvlEl("section", "creatorCard");
  card.append(
    _lvlEl("h3", "", "Choose " + plan.archetypeFlavor),
    _lvlEl("p", "muted", "Select your " + plan.className + " archetype unlocked at Level " + plan.archetypeUnlockLvl + ".")
  );

  // Filter toolbar
  const sources = [...new Set(plan.availableArchetypes.map(a => _lvlSource(a.source)).filter(Boolean))].sort();
  const bar = _lvlEl("div", "row wrap levelerFilterBar");
  const searchInp = document.createElement("input");
  searchInp.type = "search";
  searchInp.id = "levelerArchSearch";
  searchInp.placeholder = "Search " + plan.availableArchetypes.length + " archetypes...";
  searchInp.value = draft.ui.archSearch || "";
  searchInp.addEventListener("input", () => {
    draft.ui.archSearch = searchInp.value;
    renderLevelerModal();
    const el = document.getElementById("levelerArchSearch");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  bar.append(searchInp);

  if (sources.length > 1) {
    const sel = document.createElement("select");
    sel.id = "levelerArchSource";
    sel.setAttribute("aria-label", "Filter archetypes by sourcebook");
    sel.append(new Option("All sourcebooks", "all"));
    for (const s of sources) sel.append(new Option(s, s));
    sel.value = draft.ui.archSource || "all";
    sel.addEventListener("change", () => {
      draft.ui.archSource = sel.value;
      renderLevelerModal();
    });
    bar.append(sel);
  }
  card.append(bar);

  const q = _lvlNorm(draft.ui.archSearch);
  const srcFilter = draft.ui.archSource || "all";
  const filtered = plan.availableArchetypes.filter(a => {
    if (srcFilter !== "all" && _lvlSource(a.source) !== srcFilter) return false;
    if (!q) return true;
    return _lvlNorm(a.name).includes(q) || _lvlNorm(a.source).includes(q) || (a.features || []).some(f => _lvlNorm(f).includes(q));
  });

  const split = _lvlEl("div", "creatorSplit");
  const grid = _lvlEl("div", "creatorList levelerOptionList");
  grid.id = "levelerArchetypeList";
  if (!filtered.length) {
    grid.append(_lvlEl("p", "muted creatorEmpty", "No archetypes match your filter."));
  } else {
    for (const arch of filtered) {
      const isSel = _lvlNorm(draft.archetype) === _lvlNorm(arch.name);
      const srcLbl = _lvlSource(arch.source);
      const subParts = Array.isArray(arch.features) && arch.features.length
        ? ["Features: " + arch.features.slice(0, 5).join(", ")]
        : [];
      const archRowArt = resolveArchetypeArtwork(arch.name, plan.className);
      const row = _lvlCreateSymmetryRow({
        dataset: { archetype: arch.name },
        isSelected: isSel,
        mainTitle: arch.name,
        tags: srcLbl ? [srcLbl] : [],
        subParts,
        artwork: archRowArt,
        actionLabel: isSel ? "Selected" : "Choose",
        inspectTarget: { kind: "archetype", name: arch.name, className: plan.className },
        onSelect: () => {
          draft.archetype = arch.name;
          draft.archetypeChoices = {};
          if (typeof app !== "undefined" && app?.character) {
            _lvlPruneStaleSelections(draft, app.character.profile, app.character.session);
          }
          renderLevelerModal();
        }
      });
      grid.append(row);
    }
  }
  split.append(grid);

  // Selected Archetype Feature Preview (2-column master-detail pane)
  const prevCard = _lvlEl("div", "creatorDetailCard levelerPreviewCard");
  prevCard.id = "levelerArchetypePreview";
  const selArch = draft.archetype
    ? plan.availableArchetypes.find(a => _lvlNorm(a.name) === _lvlNorm(draft.archetype))
    : null;
  if (selArch) {
    {
      const prevHead = _lvlEl("div", "creatorDetailHead creatorDetailHero");
      const prevTitle = _lvlEl("div", "creatorDetailTitle");
      prevTitle.append(
        _lvlEl("h3", "", selArch.name + " — Feature Preview (" + _lvlSource(selArch.source) + ")")
      );
      prevHead.append(prevTitle);
              const selArt = resolveArchetypeArtwork(selArch.name, plan.className);
        if (selArt) {
          const artHost = _lvlEl("div", "swArtSlot swArtSlot--leveler");
          artHost.id = "levelerArchetypeArtwork";
          artHost.dataset.archetypeArtwork = selArch.name;
          const fig = createArtworkFigure(selArt, {
            variant: "leveler",
            onAllFailed: () => { artHost.hidden = true; }
          });
          if (fig) {
            artHost.append(fig);
            prevHead.append(artHost);
          }
        }
      prevCard.append(prevHead);
      const parsed = parsedArchetypeFeatures(selArch.name, plan.className);
      const feats = Array.isArray(selArch.features) && selArch.features.length ? selArch.features : [...parsed.keys()];
      const unlocked = [];
      const upcoming = [];
      for (const fn of feats) {
        const rawTxt = parsed.get(_lvlNorm(fn)) || "";
        const meta = parseArchFeatureMeta(rawTxt, selArch.name);
        const rec = { name: fn, badge: meta.badge, body: meta.body || rawTxt || "Archetype feature." };
        if (meta.unlockLevel > plan.targetClassLevelTo) upcoming.push(rec);
        else unlocked.push(rec);
      }
      for (const f of unlocked) {
        _appendLevelerFeatureCard(prevCard, f.name, f.badge || ("Level " + plan.targetClassLevelTo), f.body, "levelerFeatureCard", plan.preview);
      }
      if (upcoming.length) {
        const upDet = document.createElement("details");
        upDet.className = "binderLockedDetails";
        upDet.dataset.lockedGroup = "upcoming-archetype";
        const upSum = document.createElement("summary");
        upSum.append(_lvlEl("span", "", "Upcoming Archetype Features (Higher Levels)"), _lvlEl("span", "featureLevel", String(upcoming.length)));
        upDet.append(upSum);
        const upBody = _lvlEl("div", "binderLockedBody");
        for (const f of upcoming) {
          _appendLevelerFeatureCard(upBody, f.name, f.badge, f.body, "levelerFeatureCard", plan.preview);
        }
        upDet.append(upBody);
        prevCard.append(upDet);
      }
    }
  } else {
    const emptyDetail = _lvlEl("div", "creatorDetailEmpty");
    emptyDetail.append(
      _lvlEl("h4", "", "Select an archetype"),
      _lvlEl("p", "muted", "Choose a " + plan.className + " archetype from the list to inspect its unlocked and upcoming features.")
    );
    prevCard.append(emptyDetail);
  }
  split.append(prevCard);
  card.append(split);
  body.append(card);
}

function _renderLevelerAsiStep(body, plan, draft) {
  const card = _lvlEl("section", "creatorCard");
  card.append(
    _lvlEl("h3", "", "Ability Score Improvement or Feat"),
    _lvlEl("p", "muted", "Increase one ability score by 2, two ability scores by 1 (maximum 20), or select an eligible Feat.")
  );

  const modeRow = _lvlEl("div", "row wrap levelerModeRow");
  const asiBtn = _lvlEl("button", "creatorChoiceBtn" + (draft.asiMode === "asi" ? " is-selected" : ""), "Ability Score Improvement (+2)");
  asiBtn.type = "button";
  asiBtn.dataset.asiMode = "asi";
  asiBtn.setAttribute("aria-pressed", String(draft.asiMode === "asi"));
  asiBtn.addEventListener("click", () => {
    draft.asiMode = "asi";
    _lvlPruneDraftForState(draft, plan.baseSim.profile, plan.baseSim.session);
    if (typeof app !== "undefined" && app?.character) {
      _lvlPruneStaleSelections(draft, app.character.profile, app.character.session);
    }
    renderLevelerModal();
  });

  const featBtn = _lvlEl("button", "creatorChoiceBtn" + (draft.asiMode === "feat" ? " is-selected" : ""), "Choose a Feat");
  featBtn.type = "button";
  featBtn.dataset.asiMode = "feat";
  featBtn.setAttribute("aria-pressed", String(draft.asiMode === "feat"));
  featBtn.addEventListener("click", () => {
    draft.asiMode = "feat";
    draft.asiPicks = [];
    renderLevelerModal();
  });
  modeRow.append(asiBtn, featBtn);
  card.append(modeRow);

  if (draft.asiMode === "asi") {
    const preProf = (typeof app !== "undefined" && app?.character?.profile) ? app.character.profile : plan.baseSim.profile;
    const preSess = (typeof app !== "undefined" && app?.character?.session) ? app.character.session : plan.baseSim.session;
    const baseScores = preProf.baseScores || preProf.scores || {};
    const curEffective = effectiveScores(preProf, preSess);
    const picks = Array.isArray(draft.asiPicks) ? draft.asiPicks : [];
    const remaining = Math.max(0, 2 - picks.length);

    card.append(_lvlEl("p", "levelerBudgetLine", remaining > 0
      ? ("Points remaining: " + remaining + " of 2")
      : "2 of 2 ability score points assigned."));

    const grid = _lvlEl("div", "levelerAsiGrid");
    grid.id = "levelerAsiGrid";
    for (const ab of _lvlAbilitiesList()) {
      const baseVal = Number(baseScores[ab]) || 10;
      const curEffVal = Number(curEffective[ab]) || baseVal;
      const added = picks.filter(x => x === ab).length;
      const nextVal = Math.min(LEVELER_ASI_CAP, curEffVal + added);
      const canAdd = remaining > 0 && (baseVal + added) < LEVELER_ASI_CAP && curEffVal + added < LEVELER_ASI_CAP;
      const canSub = added > 0;

      const tile = _lvlEl("div", "levelerAsiTile" + (added > 0 ? " is-selected" : ""));
      tile.dataset.ability = ab;
      const head = _lvlEl("div", "levelerAsiHead");
      head.append(
        _lvlEl("strong", "", ab),
        _lvlEl("span", "levelerAsiVal", curEffVal + (added > 0 ? (" → " + nextVal + " (" + _lvlSigned(_lvlMod(nextVal)) + ")") : (" (" + _lvlSigned(_lvlMod(curEffVal)) + ")")))
      );
      const btns = _lvlEl("div", "row levelerAsiControls");
      const subBtn = _lvlEl("button", "creatorStepperBtn", "−1");
      subBtn.type = "button";
      subBtn.dataset.asiDec = ab;
      subBtn.disabled = !canSub;
      subBtn.setAttribute("aria-label", "Decrease " + ab);
      subBtn.addEventListener("click", () => {
        const idx = draft.asiPicks.lastIndexOf(ab);
        if (idx >= 0) draft.asiPicks.splice(idx, 1);
        renderLevelerModal();
      });

      const addBtn = _lvlEl("button", "creatorStepperBtn", "+1");
      addBtn.type = "button";
      addBtn.dataset.asiInc = ab;
      addBtn.disabled = !canAdd;
      addBtn.setAttribute("aria-label", "Increase " + ab);
      addBtn.addEventListener("click", () => {
        if (draft.asiPicks.length < 2) draft.asiPicks.push(ab);
        renderLevelerModal();
      });

      const seg = _lvlEl("div", "creatorStepperSeg");
      seg.append(subBtn, _lvlEl("span", "creatorStepperVal", "+" + added), addBtn);
      btns.append(seg);
      tile.append(head, btns);
      grid.append(tile);
    }
    card.append(grid);
  } else {
    // Feat picker (evaluate owned feats, prerequisites, and +1 ASI cap against preAsiSim: target level applied, current ASI/feat excluded)
    const preFeatSim = plan.preAsiSim || plan.baseSim;
    const preFeatProf = preFeatSim.profile;
    const preFeatSess = preFeatSim.session;
    const ownedFeats = new Set((preFeatSess.feats || []).map(f => _lvlNorm(f?.name)));
    const allFeats = _lvlFeatCatalog().slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    const sources = [...new Set(allFeats.map(f => _lvlSource(f.source)).filter(Boolean))].sort();

    const bar = _lvlEl("div", "row wrap levelerFilterBar");
    const searchInp = document.createElement("input");
    searchInp.type = "search";
    searchInp.id = "levelerFeatSearch";
    searchInp.placeholder = "Search " + allFeats.length + " feats...";
    searchInp.value = draft.ui.featSearch || "";
    searchInp.addEventListener("input", () => {
      draft.ui.featSearch = searchInp.value;
      renderLevelerModal();
      const el = document.getElementById("levelerFeatSearch");
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    bar.append(searchInp);

    if (sources.length > 1) {
      const sel = document.createElement("select");
      sel.id = "levelerFeatSource";
      sel.setAttribute("aria-label", "Filter feats by sourcebook");
      sel.append(new Option("All sourcebooks", "all"));
      for (const s of sources) sel.append(new Option(s, s));
      sel.value = draft.ui.featSource || "all";
      sel.addEventListener("change", () => {
        draft.ui.featSource = sel.value;
        renderLevelerModal();
      });
      bar.append(sel);
    }
    card.append(bar);

    const q = _lvlNorm(draft.ui.featSearch);
    const srcFilter = draft.ui.featSource || "all";
    const filtered = allFeats.filter(f => {
      if (srcFilter !== "all" && _lvlSource(f.source) !== srcFilter) return false;
      if (!q) return true;
      return _lvlNorm(f.name).includes(q) || _lvlNorm(f.rules || f.summary || f.description || "").includes(q);
    });

    const split = _lvlEl("div", "creatorSplit");
    const list = _lvlEl("div", "creatorList levelerOptionList");
    list.id = "levelerFeatList";
    for (const f of filtered) {
      const isSel = _lvlNorm(draft.featName) === _lvlNorm(f.name);
      const alreadyOwned = ownedFeats.has(_lvlNorm(f.name)) && !(isRepeatableFeat(f));
      const featChain = (!alreadyOwned)
        ? resolvePrerequisiteChain("feat", f.name, preFeatProf, preFeatSess, { remainingBudget: 1 })
        : null;
      const prereq = featChain
        ? { met: featChain.canSelect, reason: featChain.reason }
        : (checkFeatPrerequisite(preFeatProf, preFeatSess, f));
      const blockedReason = alreadyOwned ? "Already owned" : (!prereq.met ? (prereq.reason || "Prerequisite not met") : "");

      const srcLbl = _lvlSource(f.source);
      const subParts = [];
      if (f.prerequisite) subParts.push("Prerequisite: " + f.prerequisite);
      if (blockedReason) subParts.push(blockedReason);
      else if (f.summary) subParts.push(_lvlInterp(f.summary, plan.preview));
      const row = _lvlCreateSymmetryRow({
        dataset: { feat: f.name },
        isSelected: isSel,
        disabled: Boolean(blockedReason) && !isSel,
        disabledReason: blockedReason,
        mainTitle: f.name,
        tags: srcLbl ? [srcLbl] : [],
        subParts,
        actionLabel: isSel ? "Selected" : (blockedReason ? "Locked" : "Choose"),
        inspectTarget: { kind: "feat", name: f.name },
        onSelect: () => {
          draft.featName = f.name;
          draft.featAbilityChoice = "";
          draft.featChoice = "";
          draft.featMultiChoice = [];
          draft.featPowersChoice = [];
          if (typeof app !== "undefined" && app?.character) {
            _lvlPruneStaleSelections(draft, app.character.profile, app.character.session);
          }
          renderLevelerModal();
        }
      });
      list.append(row);
    }
    split.append(list);

    // Selected feat details & sub-choices (2-column master-detail pane)
    const detail = _lvlEl("div", "creatorDetailCard levelerPreviewCard");
    detail.id = "levelerFeatDetail";
    if (plan.featRuleObj) {
      const fRule = plan.featRuleObj;
      detail.append(
        _lvlEl("h4", "", fRule.name + " (" + _lvlSource(fRule.source) + ")"),
        _lvlEl("p", "levelerProse", _lvlInterp(fRule.rules || fRule.description || fRule.summary || "", plan.preview))
      );

      // +1 Ability Increase preview & picker (with cap-20 status against pre-feat scores)
      const abOpts = _lvlFeatAbilityOptions(fRule);
      if (abOpts.length === 1) {
        const st = _lvlFeatAbilityCapStatus(abOpts[0], preFeatProf, preFeatSess);
        const capTxt = st.atCap
          ? (st.ability + " is already at the maximum score of " + LEVELER_ASI_CAP + ".")
          : (st.ability + " +1 (" + st.current + " → " + st.next + ", " + _lvlSigned(_lvlMod(st.next)) + ")");
        detail.append(_lvlEl("p", "muted levelerMetaLine", capTxt));
      } else if (abOpts.length > 1) {
        const abWrap = _lvlEl("div", "levelerSubChoice");
        abWrap.append(_lvlEl("strong", "", "Ability Score Increase (+1)"));
        const chips = _lvlEl("div", "row wrap levelerChipRow");
        let anyAtCap = false;
        for (const ab of abOpts) {
          const isPick = draft.featAbilityChoice === ab;
          const st = _lvlFeatAbilityCapStatus(ab, preFeatProf, preFeatSess);
          if (st.atCap) anyAtCap = true;
          const lbl = st.atCap
            ? (ab + " (" + st.current + " · at cap)")
            : (ab + " +1 (" + st.current + " → " + st.next + ")");
          const b = _lvlEl("button", "creatorChoiceBtn" + (isPick ? " is-selected" : ""), lbl);
          b.type = "button";
          b.dataset.featAbility = ab;
          b.setAttribute("aria-pressed", String(isPick));
          b.addEventListener("click", () => {
            draft.featAbilityChoice = ab;
            renderLevelerModal();
          });
          chips.append(b);
        }
        abWrap.append(chips);
        if (anyAtCap) {
          abWrap.append(_lvlEl("p", "muted levelerMetaLine", "Ability scores cannot exceed " + LEVELER_ASI_CAP + " from feats or Ability Score Improvements."));
        }
        detail.append(abWrap);
      }

      // Non-power single choice (Resilient, Total Reconstruction, Fighting Stylist, Fighting Master, Weapon Focused, etc.)
      const ck = featChoiceKind(fRule);
      const isPowerFeat = ck === "forcePowers" || ck === "techPowers";
      const mainOpts = !isPowerFeat ? _lvlFeatChoiceOptions(fRule, plan.baseSim.profile, plan.baseSim.session) : [];
      if (!isPowerFeat && mainOpts.length) {
        const cWrap = _lvlEl("div", "levelerSubChoice");
        const cLabel = fRule.choiceSpec?.label || (typeof choiceLabelForKind === "function" && ck ? choiceLabelForKind(ck) : "Feat Choice");
        if (mainOpts.length <= 14) cWrap.append(_lvlEl("strong", "", cLabel));
        cWrap.append(_createLevelerChoicePicker({
          id: "levelerFeatChoicePicker",
          ariaLabel: cLabel,
          label: cLabel,
          options: mainOpts,
          selected: draft.featChoice ? [draft.featChoice] : [],
          count: 1,
          kind: ck || fRule.choiceSpec?.kind || (fRule.choiceSpec?.options === "skills" ? "skills" : ""),
          placeholder: "Search " + cLabel.toLowerCase() + "…",
          collapsible: mainOpts.length > 14,
          expandKey: "featChoice:" + _lvlNorm(fRule.name),
          defaultExpanded: !draft.featChoice,
          clearLabel: "Choose an option…",
          onChange: val => {
            draft.featChoice = val || "";
            renderLevelerModal();
          }
        }));
        detail.append(cWrap);
      }

      // Extra / multi-choice feat picker (Exotic Weapon Training, Linguist, Practiced, Formfighting Dabbler, Class/Multiclass Improvement, etc.)
      if (plan.featExtraSpec) {
        const es = plan.featExtraSpec;
        const extraOpts = _lvlFeatExtraOptions(es, plan.baseSim.profile, plan.baseSim.session, draft.featMultiChoice || []);
        if (extraOpts.length) {
          const reqCount = Math.min(Number(es.count) || 1, extraOpts.length);
          const eWrap = _lvlEl("div", "levelerSubChoice");
          eWrap.id = "levelerFeatExtraChoice";
          const eHead = _lvlEl("div", "levelerBannerHead");
          eHead.append(
            _lvlEl("strong", "", es.label || "Additional Feat Selection"),
            _lvlEl("span", "levelerPill" + (draft.featMultiChoice.length >= reqCount ? " is-complete" : ""), draft.featMultiChoice.length + " / " + reqCount + " selected")
          );
          eWrap.append(eHead);
          if (extraOpts.length > 14 && draft.featMultiChoice.length) {
            const chosenChips = _lvlEl("div", "row wrap levelerChipRow");
            for (const picked of draft.featMultiChoice) {
              const b = _lvlEl("button", "creatorChoiceBtn is-selected", picked + " ×");
              b.type = "button";
              b.dataset.featExtraRemove = picked;
              b.setAttribute("aria-label", "Remove " + picked);
              b.addEventListener("click", () => {
                draft.featMultiChoice = draft.featMultiChoice.filter(x => _lvlNorm(x) !== _lvlNorm(picked));
                renderLevelerModal();
              });
              chosenChips.append(b);
            }
            eWrap.append(chosenChips);
          }
          eWrap.append(_createLevelerChoicePicker({
            id: "levelerFeatExtraPicker",
            ariaLabel: es.label || "Additional Feat Selection",
            label: es.label || "Additional Feat Selection",
            options: extraOpts,
            selected: draft.featMultiChoice || [],
            count: reqCount,
            kind: es.kind || "",
            placeholder: "Search " + (es.label || "options").toLowerCase() + "…",
            collapsible: false,
            selectLabel: "Add",
            selectedLabel: "Selected",
            onChange: vals => {
              draft.featMultiChoice = Array.isArray(vals) ? vals : (vals ? [vals] : []);
              renderLevelerModal();
            }
          }));
          detail.append(eWrap);
        }
      }

      if (plan.featPowerSpec) {
        detail.append(_lvlEl("p", "muted", "Bonus " + plan.featPowerSpec.powerType + " powers (" + plan.featPowerSpec.totalCount + ") can be picked in the Powers step."));
      }
    } else {
      const emptyFeat = _lvlEl("div", "creatorDetailEmpty");
      emptyFeat.append(
        _lvlEl("h4", "", "Select a feat"),
        _lvlEl("p", "muted", "Choose an eligible feat from the list to inspect its rules and sub-choices.")
      );
      detail.append(emptyFeat);
    }
    split.append(detail);
    card.append(split);
  }

  body.append(card);
}

function _renderLevelerPowerPool(container, title, powerType, maxPowerLevel, budget, remaining, selectedArr, poolKind, plan, draft) {
  const card = _lvlEl("section", "creatorCard");
  const head = _lvlEl("div", "levelerBannerHead");
  let pillTxt = selectedArr.length + " / " + budget + " selected" + (maxPowerLevel ? (" · up to L" + maxPowerLevel) : " · At-will");
  if (poolKind === "feat" && plan.featPowerSpec) {
    const ts = _lvlFeatPowerTierStatus(plan.featPowerSpec, selectedArr);
    const tierBits = [];
    if (ts.atWillCap > 0) tierBits.push(ts.atWillUsed + "/" + ts.atWillCap + " At-will");
    if (ts.leveledCap > 0) tierBits.push(ts.leveledUsed + "/" + ts.leveledCap + " Leveled");
    pillTxt = selectedArr.length + " / " + budget + " selected" + (tierBits.length ? (" · " + tierBits.join(", ")) : "");
  }
  head.append(
    _lvlEl("h3", "", title),
    _lvlEl("span", "levelerPill" + (remaining === 0 ? " is-complete" : ""), pillTxt)
  );
  card.append(head);

  if (draft.ui.autoUnlockNotice) {
    const noticeBox = _lvlEl("div", "levelerAutoUnlockNotice", draft.ui.autoUnlockNotice);
    noticeBox.setAttribute("role", "status");
    card.append(noticeBox);
  }

  // Filters (converged onto Creator's compact chip/toolbar pattern)
  const bar = _lvlEl("div", "creatorPowerToolbar");
  const searchInp = document.createElement("input");
  searchInp.type = "search";
  searchInp.id = "levelerPowerSearch-" + poolKind;
  searchInp.className = "creatorInlineSearch";
  searchInp.placeholder = "Search " + powerType + " powers...";
  searchInp.setAttribute("aria-label", "Search " + powerType + " powers");
  searchInp.value = draft.ui.powerSearch || "";
  searchInp.addEventListener("input", () => {
    draft.ui.powerSearch = searchInp.value;
    renderLevelerModal();
    const el = document.getElementById("levelerPowerSearch-" + poolKind);
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });
  bar.append(searchInp);

  if (powerType === "Force") {
    const alignGroup = _lvlEl("div", "pickerChips");
    alignGroup.id = "levelerPowerAlign-" + poolKind;
    alignGroup.setAttribute("role", "radiogroup");
    alignGroup.setAttribute("aria-label", "Filter Force powers by alignment");
    const curAlign = draft.ui.powerAlign || "all";
    for (const [val, lbl] of [["all", "All Alignments"], ["Light", "Light"], ["Dark", "Dark"], ["Universal", "Universal"]]) {
      const isSel = curAlign === val;
      const btn = _lvlEl("button", "pickerChip" + (isSel ? " is-selected" : ""), lbl);
      btn.type = "button";
      btn.id = "levelerPowerAlignBtn-" + poolKind + "-" + val;
      btn.dataset.alignFilter = val;
      btn.setAttribute("aria-pressed", String(isSel));
      btn.addEventListener("click", () => {
        draft.ui.powerAlign = val;
        renderLevelerModal();
      });
      alignGroup.append(btn);
    }
    bar.append(alignGroup);
  }

  const bypassPowerPrereqs = isPrerequisitesDisabled(plan.preview?.profile, plan.preview?.session);
  const effectiveMaxPowerLevel = bypassPowerPrereqs ? 9 : maxPowerLevel;
  if (draft.ui.powerLevel && draft.ui.powerLevel !== "all" && Number(draft.ui.powerLevel) > effectiveMaxPowerLevel) {
    draft.ui.powerLevel = "all";
  }
  const lvlGroup = _lvlEl("div", "pickerChips");
  lvlGroup.id = "levelerPowerLevel-" + poolKind;
  lvlGroup.setAttribute("role", "radiogroup");
  lvlGroup.setAttribute("aria-label", "Filter powers by level");
  const curLvl = draft.ui.powerLevel || "all";
  const lvlChoices = [["all", "All Levels"], ["0", "At-will"]];
  for (let l = 1; l <= effectiveMaxPowerLevel; l++) {
    lvlChoices.push([String(l), effectiveMaxPowerLevel <= 2 ? ("Level " + l) : ("L" + l)]);
  }
  for (const [val, lbl] of lvlChoices) {
    const isSel = curLvl === val;
    const btn = _lvlEl("button", "pickerChip" + (isSel ? " is-selected" : ""), lbl);
    btn.type = "button";
    btn.id = "levelerPowerLevelBtn-" + poolKind + "-" + val;
    btn.dataset.levelFilter = val;
    btn.setAttribute("aria-pressed", String(isSel));
    btn.addEventListener("click", () => {
      draft.ui.powerLevel = val;
      renderLevelerModal();
    });
    lvlGroup.append(btn);
  }
  bar.append(lvlGroup);
  card.append(bar);

  const alreadyKnown = new Set((plan.baseSim.session.powers || []).map(p => _lvlNorm(p)));
  const selectedSet = new Set(selectedArr.map(p => _lvlNorm(p)));
  const q = _lvlNorm(draft.ui.powerSearch);
  const alignF = draft.ui.powerAlign || "all";
  const lvlF = draft.ui.powerLevel || "all";

  const eligible = _lvlPowerCatalog()
    .filter(p => {
      if (p.type !== powerType) return false;
      if ((Number(p.level) || 0) > effectiveMaxPowerLevel) return false;
      if (alreadyKnown.has(_lvlNorm(p.name)) && !selectedSet.has(_lvlNorm(p.name))) return false;
      if (powerType === "Force" && alignF !== "all" && p.alignment !== alignF) return false;
      if (lvlF !== "all" && String(Number(p.level) || 0) !== lvlF) return false;
      if (q && !_lvlNorm(p.name).includes(q) && !_lvlNorm(p.summary || p.description || "").includes(q)) return false;
      return true;
    })
    .sort((a, b) => (Number(a.level) - Number(b.level)) || String(a.name).localeCompare(String(b.name)));

  const list = _lvlEl("div", "levelerOptionList levelerScrollList");
  list.id = "levelerPowerList-" + poolKind;
  for (const p of eligible.slice(0, 80)) {
    const isSel = selectedSet.has(_lvlNorm(p.name));
    let tierBlockedReason = "";
    if (!isSel && poolKind === "feat" && plan.featPowerSpec) {
      const tc = _lvlCanPickFeatPower(plan.featPowerSpec, selectedArr, p);
      if (!tc.ok) tierBlockedReason = tc.reason;
    }
    let chain = null;
    if (!isSel && !tierBlockedReason) {
      chain = resolvePrerequisiteChain("power", p.name, plan.preview.profile, plan.preview.session, { remainingBudget: remaining, maxLevel: maxPowerLevel });
    }
    const disabled = !isSel && (Boolean(tierBlockedReason) || (chain ? !chain.canSelect : remaining <= 0));
    const reason = disabled ? (tierBlockedReason || chain?.reason || "Power budget full") : "";
    const autoCount = !isSel && chain?.canSelect && Array.isArray(chain.missingPrereqs) ? chain.missingPrereqs.length : 0;

    const tags = [Number(p.level) === 0 ? "At-will" : ("L" + p.level)];
    if (p.alignment) tags.push(p.alignment);
    const subParts = [];
    if (p.prerequisite) subParts.push("Prereq: " + p.prerequisite);
    if (autoCount > 0) subParts.push("Auto-unlocks " + chain.missingPrereqs.join(" → "));
    if (p.summary) subParts.push(_lvlInterp(p.summary, plan.preview));
    const row = _lvlCreateSymmetryRow({
      dataset: { power: p.name, poolKind },
      isSelected: isSel,
      disabled,
      disabledReason: reason,
      mainTitle: p.name,
      tags,
      subParts,
      actionLabel: isSel ? "Selected" : (autoCount > 0 ? ("+" + (autoCount + 1)) : (disabled ? "Locked" : "Add")),
      inspectTarget: { kind: "power", name: p.name },
      onSelect: () => {
        toggleLevelerPower(draft, p.name, poolKind, app.character.profile, app.character.session);
        renderLevelerModal();
      }
    });
    list.append(row);
  }
  if (!eligible.length) {
    list.append(_lvlEl("p", "muted", "No eligible powers match your filter."));
  }
  card.append(list);
  container.append(card);
}

function _renderLevelerSwapCard(container, opts) {
  const { kind, title, ruleNote, fromCandidates, toCandidates, currentSwap, draft } = opts;
  const card = _lvlEl("section", "creatorCard levelerSwapCard");
  card.id = "levelerSwapCard-" + kind;
  const head = _lvlEl("div", "levelerBannerHead");
  const isCompleteSwap = Boolean(currentSwap?.from && currentSwap?.to);
  const isPartialSwap = Boolean(currentSwap?.from && !currentSwap?.to);
  const pillLabel = isCompleteSwap
    ? ("Swap: " + currentSwap.from + " → " + currentSwap.to)
    : (isPartialSwap ? "Choose replacement" : "Optional");
  head.append(
    _lvlEl("h3", "", title),
    _lvlEl("span", "levelerPill" + (isCompleteSwap ? " is-complete" : ""), pillLabel)
  );
  card.append(head);
  if (ruleNote) card.append(_lvlEl("p", "muted", ruleNote));

  const swapRuleKind = (kind === "force" || kind === "tech") ? "power" : kind;
  const fromMap = new Map(fromCandidates.map(c => [c.name, c]));
  const toMap = new Map(toCandidates.map(c => [c.name, c]));
  const formatCandLabel = (map, name) => {
    const cand = map.get(name);
    if (!cand) return name;
    const lvlTag = Number.isFinite(Number(cand.level)) ? (Number(cand.level) === 0 ? " [At-will]" : (" [L" + cand.level + "]")) : "";
    return cand.name + lvlTag + (cand.locked ? (" — Locked (" + cand.reason + ")") : "");
  };

  const grid = _lvlEl("div", "levelerSwapGrid");

  const fromWrap = _lvlEl("div", "levelerSwapField");
  fromWrap.append(_createLevelerChoicePicker({
    id: "levelerSwapFromPicker-" + kind,
    toggleButtonId: "levelerSwapFromToggle-" + kind,
    ariaLabel: title + " — replace known",
    label: "Replace known",
    options: fromCandidates.map(c => c.name),
    selected: currentSwap?.from ? [currentSwap.from] : [],
    count: 1,
    kind: swapRuleKind,
    placeholder: "Search known options…",
    getLabel: name => formatCandLabel(fromMap, name),
    isDisabled: name => {
      const c = fromMap.get(name);
      return c?.locked ? (c.reason || "Locked prerequisite") : false;
    },
    collapsible: true,
    expandKey: "swapFrom:" + kind,
    defaultExpanded: false,
    allowClear: true,
    clearLabel: "None (keep all known)",
    forceSearchable: fromCandidates.length > 14,
    onChange: val => {
      setLevelerSwap(draft, kind, val || "", "", app.character.profile, app.character.session);
      if (val) _levelerExpandedPickers.add("swapTo:" + kind);
      else _levelerExpandedPickers.delete("swapTo:" + kind);
      renderLevelerModal();
    }
  }));
  grid.append(fromWrap);

  const toWrap = _lvlEl("div", "levelerSwapField");
  toWrap.append(_createLevelerChoicePicker({
    id: "levelerSwapToPicker-" + kind,
    toggleButtonId: "levelerSwapToToggle-" + kind,
    ariaLabel: title + " — replacement",
    label: "With eligible replacement",
    options: toCandidates.map(c => c.name),
    selected: currentSwap?.to ? [currentSwap.to] : [],
    count: 1,
    kind: swapRuleKind,
    placeholder: "Search eligible replacements…",
    getLabel: name => formatCandLabel(toMap, name),
    collapsible: true,
    expandKey: "swapTo:" + kind,
    defaultExpanded: Boolean(currentSwap?.from && !currentSwap?.to),
    allowClear: Boolean(currentSwap?.to),
    clearLabel: "Select replacement…",
    disabledReason: !currentSwap?.from ? "Choose an item to replace first" : "",
    forceSearchable: toCandidates.length > 14,
    onChange: val => {
      setLevelerSwap(draft, kind, currentSwap?.from || "", val || "", app.character.profile, app.character.session);
      renderLevelerModal();
    }
  }));
  grid.append(toWrap);

  card.append(grid);

  if (currentSwap?.from || currentSwap?.to) {
    const actRow = _lvlEl("div", "row wrap levelerSwapActions");
    const clrBtn = _lvlEl("button", "ghostBtn", "Clear swap");
    clrBtn.type = "button";
    clrBtn.id = "levelerSwapClear-" + kind;
    clrBtn.addEventListener("click", () => {
      setLevelerSwap(draft, kind, "", "", app.character.profile, app.character.session);
      renderLevelerModal();
    });
    actRow.append(clrBtn);
    card.append(actRow);
  }
  container.append(card);
}

function _renderLevelerPowersStep(body, plan, draft) {
  if (plan.forceBudget > 0) {
    _renderLevelerPowerPool(body, "New Force Powers", "Force", plan.maxForceLevel, plan.forceBudget, plan.forceRemaining, draft.newForcePowers, "force", plan, draft);
  }
  if (plan.canSwapForce) {
    _renderLevelerSwapCard(body, {
      kind: "force",
      title: "Replace 1 Known Force Power",
      ruleNote: "Player's Handbook Ch. 10: When you learn a new force power on level-up, you may replace one known force power (excluding bonus feature-granted powers) with another up to Level " + plan.maxForceLevel + ". Powers required as prerequisites by another retained power are locked.",
      fromCandidates: plan.swapForceFromCandidates,
      toCandidates: plan.swapForceToCandidates,
      currentSwap: draft.swapForcePower,
      draft
    });
  }
  if (plan.techBudget > 0) {
    _renderLevelerPowerPool(body, "New Tech Powers", "Tech", plan.maxTechLevel, plan.techBudget, plan.techRemaining, draft.newTechPowers, "tech", plan, draft);
  }
  if (plan.canSwapTech) {
    _renderLevelerSwapCard(body, {
      kind: "tech",
      title: "Replace 1 Known Tech Power",
      ruleNote: "Player's Handbook Ch. 10: When you learn a new tech power on level-up, you may replace one known tech power (excluding bonus feature-granted powers) with another up to Level " + plan.maxTechLevel + ".",
      fromCandidates: plan.swapTechFromCandidates,
      toCandidates: plan.swapTechToCandidates,
      currentSwap: draft.swapTechPower,
      draft
    });
  }
  if (plan.featPowerSpec) {
    _renderLevelerPowerPool(
      body,
      plan.featRuleObj.name + " — Bonus " + plan.featPowerSpec.powerType + " Powers",
      plan.featPowerSpec.powerType,
      plan.featPowerSpec.maxLevel,
      plan.featPowerSpec.totalCount,
      plan.featPowerRemaining,
      draft.featPowersChoice,
      "feat",
      plan,
      draft
    );
  }
}

function _renderLevelerCombatPool(container, title, kind, catalog, ownedSet, selectedArr, budget, remaining, plan, draft) {
  const card = _lvlEl("section", "creatorCard");
  const head = _lvlEl("div", "levelerBannerHead");
  head.append(
    _lvlEl("h3", "", title),
    _lvlEl("span", "levelerPill" + (remaining === 0 ? " is-complete" : ""), selectedArr.length + " / " + budget + " selected")
  );
  card.append(head);

  if (draft.ui.autoUnlockNotice) {
    const noticeBox = _lvlEl("div", "levelerAutoUnlockNotice", draft.ui.autoUnlockNotice);
    noticeBox.setAttribute("role", "status");
    card.append(noticeBox);
  }

  const selSet = new Set(selectedArr.map(x => _lvlNorm(x)));
  const list = _lvlEl("div", "levelerOptionList levelerScrollList");
  list.id = "levelerCombatList-" + kind;
  for (const item of catalog) {
    const isSel = selSet.has(_lvlNorm(item.name));
    if (ownedSet.has(_lvlNorm(item.name)) && !isSel) continue;
    let chain = null;
    if (!isSel) {
      chain = resolvePrerequisiteChain(kind, item.name, plan.preview.profile, plan.preview.session, { remainingBudget: remaining });
    }
    const disabled = !isSel && (chain ? !chain.canSelect : remaining <= 0);
    const sub = _lvlInterp(item.summary || item.description || "", plan.preview);
    const row = _lvlCreateSymmetryRow({
      dataset: { combatOption: item.name, combatKind: kind },
      previewChar: plan.preview,
      isSelected: isSel,
      disabled,
      disabledReason: chain?.reason || "Selection budget full",
      mainTitle: item.name,
      tags: item.source ? [_lvlSource(item.source)] : [],
      subParts: sub ? [sub.slice(0, 140)] : [],
      actionLabel: isSel ? "Selected" : (disabled ? "Locked" : "Add"),
      inspectTarget: { kind, name: item.name },
      onSelect: () => {
        toggleLevelerCombatOption(draft, kind, item.name, app.character.profile, app.character.session);
        renderLevelerModal();
      }
    });
    list.append(row);
  }
  card.append(list);
  container.append(card);
}

function _renderLevelerCombatStep(body, plan, draft) {
  if (plan.maneuversBudget > 0) {
    _renderLevelerCombatPool(
      body, "New Maneuvers", "maneuver", _lvlManeuverCatalog(),
      new Set((plan.baseSim.session.maneuvers || []).map(x => _lvlNorm(x))),
      draft.newManeuvers, plan.maneuversBudget, plan.maneuversRemaining, plan, draft
    );
  }
  if (plan.canSwapManeuver) {
    _renderLevelerSwapCard(body, {
      kind: "maneuver",
      title: "Replace 1 Known Maneuver",
      ruleNote: "Player's Handbook: Each time you learn new maneuvers, you may replace one maneuver you know with a different eligible maneuver.",
      fromCandidates: plan.swapManeuverFromCandidates,
      toCandidates: plan.swapManeuverToCandidates,
      currentSwap: draft.swapManeuver,
      draft
    });
  }
  if (plan.stylesBudget > 0) {
    _renderLevelerCombatPool(
      body, "Fighting Style", "fightingStyle", _lvlFightingStylesCatalog(),
      new Set((plan.baseSim.session.fightingStyles || []).map(x => _lvlNorm(x))),
      draft.newFightingStyles, plan.stylesBudget, plan.stylesRemaining, plan, draft
    );
  }
  if (plan.masteriesBudget > 0) {
    _renderLevelerCombatPool(
      body, "Fighting Mastery", "fightingMastery", _lvlFightingMasteriesCatalog(),
      new Set((plan.baseSim.session.fightingMasteries || []).map(x => _lvlNorm(x))),
      draft.newFightingMasteries, plan.masteriesBudget, plan.masteriesRemaining, plan, draft
    );
  }
  if (plan.formsBudget > 0) {
    _renderLevelerCombatPool(
      body, "Lightsaber Form", "lightsaberForm", _lvlLightsaberFormsCatalog(),
      new Set((plan.baseSim.session.lightsaberForms || []).map(x => _lvlNorm(x))),
      draft.newLightsaberForms, plan.formsBudget, plan.formsRemaining, plan, draft
    );
  }
}

function _renderLevelerCustomizationsStep(body, plan, draft) {
  if (plan.customizationsBudget <= 0 && plan.canSwapClassOption) {
    _renderLevelerSwapCard(body, {
      kind: "classOption",
      title: "Replace 1 Known " + plan.customizationPoolName,
      ruleNote: "Player's Handbook: When you gain a level in this class, you may replace one known option with another you can learn at this level.",
      fromCandidates: plan.swapClassOptionFromCandidates,
      toCandidates: plan.swapClassOptionToCandidates,
      currentSwap: draft.swapClassOption,
      draft
    });
    return;
  }
  const card = _lvlEl("section", "creatorCard");
  const head = _lvlEl("div", "levelerBannerHead");
  head.append(
    _lvlEl("h3", "", plan.customizationPoolName),
    _lvlEl("span", "levelerPill" + (plan.customizationsRemaining === 0 ? " is-complete" : ""), draft.newClassOptions.length + " / " + plan.customizationsBudget + " selected")
  );
  card.append(head);

  if (draft.ui.autoUnlockNotice) {
    const noticeBox = _lvlEl("div", "levelerAutoUnlockNotice", draft.ui.autoUnlockNotice);
    noticeBox.setAttribute("role", "status");
    card.append(noticeBox);
  }

  const owned = new Set((plan.baseSim.session.classOptions || []).map(x => _lvlNorm(x)));
  const selectedSet = new Set(draft.newClassOptions.map(x => _lvlNorm(x)));
  const catalog = _lvlClassOptionsFor(plan.className);
  const list = _lvlEl("div", "levelerOptionList levelerScrollList");
  list.id = "levelerCustomizationsList";
  for (const opt of catalog) {
    const isSel = selectedSet.has(_lvlNorm(opt.name));
    if (owned.has(_lvlNorm(opt.name)) && !isSel) continue;
    let chain = null;
    if (!isSel) {
      chain = resolvePrerequisiteChain("classOption", opt.name, plan.preview.profile, plan.preview.session, {
        remainingBudget: plan.customizationsRemaining
      });
    }
    const disabled = !isSel && (chain ? !chain.canSelect : plan.customizationsRemaining <= 0);
    const subParts = [];
    if (opt.prerequisite) subParts.push("Prereq: " + opt.prerequisite);
    if (opt.summary) subParts.push(_lvlInterp(opt.summary, plan.preview));
    else if (opt.description) { const _d = _lvlInterp(opt.description, plan.preview); subParts.push(_d.length > 160 ? _d.slice(0, 160).replace(/\s+\S*$/, "") + "…" : _d); }
    const row = _lvlCreateSymmetryRow({
      dataset: { classOption: opt.name },
      previewChar: plan.preview,
      isSelected: isSel,
      disabled,
      disabledReason: chain?.reason || "Customization budget full",
      mainTitle: opt.name,
      tags: opt.source ? [_lvlSource(opt.source)] : [],
      subParts,
      actionLabel: isSel ? "Selected" : (disabled ? "Locked" : "Add"),
      inspectTarget: { kind: "classOption", name: opt.name, className: plan.className },
      onSelect: () => {
        toggleLevelerClassOption(draft, opt.name, app.character.profile, app.character.session);
        renderLevelerModal();
      }
    });
    list.append(row);
  }
  card.append(list);
  body.append(card);
  if (plan.canSwapClassOption) {
    _renderLevelerSwapCard(body, {
      kind: "classOption",
      title: "Replace 1 Known " + plan.customizationPoolName,
      ruleNote: "Player's Handbook: When you gain a level in this class, you may replace one known option with another you can learn at this level.",
      fromCandidates: plan.swapClassOptionFromCandidates,
      toCandidates: plan.swapClassOptionToCandidates,
      currentSwap: draft.swapClassOption,
      draft
    });
  }
}

function _renderLevelerChoicesStep(body, plan, draft) {
  if (plan.isNewMulticlass && plan.mcSkillBudget > 0) {
    const card = _lvlEl("section", "creatorCard");
    card.id = "levelerMcSkillCard";
    const head = _lvlEl("div", "levelerBannerHead");
    head.append(
      _lvlEl("h3", "", plan.className + " Multiclass Skill Proficiency"),
      _lvlEl("span", "levelerPill" + (plan.mcSkillRemaining === 0 ? " is-complete" : ""), draft.mcSkills.length + " / " + plan.mcSkillBudget + " selected")
    );
    card.append(head, _lvlEl("p", "muted", "Player's Handbook Ch. 6: Choose " + plan.mcSkillBudget + " skill proficiency granted by multiclassing into " + plan.className + "."));
    const chips = _lvlEl("div", "directChips has-summaries levelerChipRow");
    for (const sk of plan.mcEligibleSkills) {
      const isSel = draft.mcSkills.includes(sk);
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), "");
      b.type = "button";
      b.dataset.mcSkill = sk;
      b.append(_lvlEl("span", "pickerChipLabel", sk));
      const subTxt = skillSummaryLine(sk);
      if (subTxt) b.append(_lvlEl("span", "pickerRowSub", subTxt));
      b.disabled = !isSel && plan.mcSkillRemaining <= 0;
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        const idx = draft.mcSkills.indexOf(sk);
        if (idx >= 0) draft.mcSkills.splice(idx, 1);
        else if (plan.mcSkillRemaining > 0) draft.mcSkills.push(sk);
        renderLevelerModal();
      });
      chips.append(b);
    }
    card.append(chips);
    body.append(card);
  }

  if (plan.isNewMulticlass && plan.mcToolBudget > 0) {
    const card = _lvlEl("section", "creatorCard");
    card.id = "levelerMcToolCard";
    const head = _lvlEl("div", "levelerBannerHead");
    head.append(
      _lvlEl("h3", "", plan.className + " Multiclass Tool Proficiency"),
      _lvlEl("span", "levelerPill" + (plan.mcToolRemaining === 0 ? " is-complete" : ""), draft.mcTools.length + " / " + plan.mcToolBudget + " selected")
    );
    card.append(head, _lvlEl("p", "muted", "Player's Handbook Ch. 6: Choose " + plan.mcToolBudget + " tool proficiency granted by multiclassing into " + plan.className + "."));
    const chips = _lvlEl("div", "row wrap levelerChipRow");
    for (const tl of plan.mcEligibleTools) {
      const isSel = draft.mcTools.includes(tl);
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), tl);
      b.type = "button";
      b.dataset.mcTool = tl;
      b.disabled = !isSel && plan.mcToolRemaining <= 0;
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        const idx = draft.mcTools.indexOf(tl);
        if (idx >= 0) draft.mcTools.splice(idx, 1);
        else if (plan.mcToolRemaining > 0) draft.mcTools.push(tl);
        renderLevelerModal();
      });
      chips.append(b);
    }
    card.append(chips);
    body.append(card);
  }

  for (const ci of plan.classChoices) {
    const card = _lvlEl("section", "creatorCard");
    card.append(_lvlEl("h3", "", ci.title), _lvlEl("p", "muted", ci.detail || ""));
    let opts = Array.isArray(ci.options) ? ci.options : [];
    if (ci.kind === "signaturePower") {
      const known3 = (plan.preview.session.powers || [])
        .map(n => _lvlPowerRec(n))
        .filter(p => p && p.type === "Force" && Number(p.level) === 3)
        .map(p => p.name);
      opts = known3;
    }
    const hasSkillOpts = opts.some(o => Boolean(skillMetadata(o)));
    const chips = _lvlEl("div", hasSkillOpts ? "directChips has-summaries levelerChipRow" : "row wrap levelerChipRow");
    for (const opt of opts) {
      const curVal = draft.classChoices?.[ci.kind] || "";
      const isSel = _lvlNorm(curVal) === _lvlNorm(opt);
      const subTxt = hasSkillOpts ? skillSummaryLine(opt) : "";
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), subTxt ? "" : opt);
      b.type = "button";
      b.dataset.classChoiceKind = ci.kind;
      b.dataset.classChoiceValue = opt;
      if (subTxt) {
        b.append(_lvlEl("span", "pickerChipLabel", opt), _lvlEl("span", "pickerRowSub", subTxt));
      }
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        draft.classChoices[ci.kind] = opt;
        renderLevelerModal();
      });
      chips.append(b);
    }
    card.append(chips);
    body.append(card);
  }

  for (const ac of plan.archetypeChoices) {
    const card = _lvlEl("section", "creatorCard");
    const rawOpts = Array.isArray(ac.options) ? ac.options : [];
    const count = Number(ac.count) || 1;
    const curVal = draft.archetypeChoices?.[ac.key];
    const curArr = Array.isArray(curVal) ? curVal : (curVal ? [curVal] : []);
    const isKnownManeuvers = ac.kind === "knownManeuvers";
    if (count > 1 || isKnownManeuvers) {
      const head = _lvlEl("div", "levelerBannerHead");
      head.append(
        _lvlEl("h3", "", ac.label || ac.key),
        _lvlEl("span", "levelerPill" + (curArr.length >= count ? " is-complete" : ""), curArr.length + " / " + count + " selected")
      );
      card.append(head);
    } else {
      card.append(_lvlEl("h3", "", ac.label || ac.key));
    }
    const purposeNote = ac.note || (isKnownManeuvers
      ? "Chosen known maneuvers count as general maneuvers for you, so you can use them regardless of weapon or armor restrictions."
      : "Choose your archetype feature option.");
    card.append(_lvlEl("p", "muted", purposeNote));
    if (isKnownManeuvers && !rawOpts.length) {
      card.append(_lvlEl(
        "p",
        "muted creatorSubHint",
        "Select maneuvers in the Combat step first, then choose which known maneuvers to treat as general maneuvers."
      ));
      body.append(card);
      continue;
    }
    const hasSkillOpts = rawOpts.some(o => Boolean(skillMetadata(typeof o === "string" ? o : (o.name || o.label || String(o)))));
    const chips = _lvlEl("div", hasSkillOpts ? "directChips has-summaries levelerChipRow" : "row wrap levelerChipRow");
    for (const opt of rawOpts) {
      const lbl = typeof opt === "string" ? opt : (opt.name || opt.label || String(opt));
      const isSel = curArr.some(x => _lvlNorm(x) === _lvlNorm(lbl));
      const subTxt = hasSkillOpts ? skillSummaryLine(lbl) : "";
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), subTxt ? "" : lbl);
      b.type = "button";
      b.dataset.archChoiceKey = ac.key;
      b.dataset.archChoiceValue = lbl;
      if (subTxt) {
        b.append(_lvlEl("span", "pickerChipLabel", lbl), _lvlEl("span", "pickerRowSub", subTxt));
      }
      if (count > 1) b.disabled = !isSel && curArr.length >= count;
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        if (count <= 1) {
          draft.archetypeChoices[ac.key] = lbl;
        } else {
          const next = [...curArr];
          const idx = next.findIndex(x => _lvlNorm(x) === _lvlNorm(lbl));
          if (idx >= 0) next.splice(idx, 1);
          else if (next.length < count) next.push(lbl);
          draft.archetypeChoices[ac.key] = next;
        }
        renderLevelerModal();
      });
      chips.append(b);
    }
    card.append(chips);
    body.append(card);
  }

  if (plan.expertiseBudget > 0) {
    if (!Array.isArray(draft.newExpertiseTools)) draft.newExpertiseTools = [];
    const totalExpSel = draft.newExpertiseSkills.length + draft.newExpertiseTools.length;
    const card = _lvlEl("section", "creatorCard");
    const head = _lvlEl("div", "levelerBannerHead");
    head.append(
      _lvlEl("h3", "", "Expertise"),
      _lvlEl("span", "levelerPill" + (plan.expertiseRemaining === 0 ? " is-complete" : ""), totalExpSel + " / " + plan.expertiseBudget + " selected")
    );
    card.append(head, _lvlEl("p", "muted", "Double your proficiency bonus for chosen proficient skills or tools."));
    const chips = _lvlEl("div", "directChips has-summaries levelerChipRow");
    for (const sk of plan.eligibleExpertiseSkills) {
      const isSel = draft.newExpertiseSkills.includes(sk);
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), "");
      b.type = "button";
      b.dataset.expertiseSkill = sk;
      b.append(_lvlEl("span", "pickerChipLabel", sk));
      const subTxt = skillSummaryLine(sk);
      if (subTxt) b.append(_lvlEl("span", "pickerRowSub", subTxt));
      b.disabled = !isSel && plan.expertiseRemaining <= 0;
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        const idx = draft.newExpertiseSkills.indexOf(sk);
        if (idx >= 0) draft.newExpertiseSkills.splice(idx, 1);
        else if (plan.expertiseRemaining > 0) draft.newExpertiseSkills.push(sk);
        renderLevelerModal();
      });
      chips.append(b);
    }
    for (const tl of (plan.eligibleExpertiseTools || [])) {
      const isSel = draft.newExpertiseTools.includes(tl);
      const b = _lvlEl("button", "creatorChoiceBtn" + (isSel ? " is-selected" : ""), "");
      b.type = "button";
      b.dataset.expertiseTool = tl;
      b.append(_lvlEl("span", "pickerChipLabel", tl));
      b.append(_lvlEl("span", "pickerRowSub", "Tool proficiency"));
      b.disabled = !isSel && plan.expertiseRemaining <= 0;
      b.setAttribute("aria-pressed", String(isSel));
      b.addEventListener("click", () => {
        const idx = draft.newExpertiseTools.indexOf(tl);
        if (idx >= 0) draft.newExpertiseTools.splice(idx, 1);
        else if (plan.expertiseRemaining > 0) draft.newExpertiseTools.push(tl);
        renderLevelerModal();
      });
      chips.append(b);
    }
    card.append(chips);
    body.append(card);
  }
}

function _formatLevelerReviewManeuvers(plan, draft) {
  const picked = Array.isArray(draft?.newManeuvers) ? draft.newManeuvers : [];
  const budget = Number(plan?.maneuversBudget) || 0;
  const remaining = Number(plan?.maneuversRemaining) || 0;
  if (budget > 0 && remaining > 0) {
    return picked.length > 0
      ? (picked.join(", ") + " (" + picked.length + " / " + budget + " selected)")
      : ("0 / " + budget + " selected");
  }
  return picked.length > 0 ? picked.join(", ") : "";
}

function _buildLevelerReviewAuditItems(plan, draft) {
  const baseItems = Array.isArray(plan?.auditItems) ? plan.auditItems : [];
  const budget = Number(plan?.maneuversBudget) || 0;
  const remaining = Number(plan?.maneuversRemaining) || 0;
  const pickedCount = Array.isArray(draft?.newManeuvers) ? draft.newManeuvers.length : 0;
  if (!(budget > 0 && remaining > 0)) return baseItems;
  const isManeuverItem = (it) => String(it?.id || "").toLowerCase() === "maneuvers";
  const existingIdx = baseItems.findIndex(isManeuverItem);
  const items = baseItems.slice();
  const manItem = existingIdx >= 0
    ? items.splice(existingIdx, 1)[0]
    : {
        id: "maneuvers",
        severity: "warning",
        title: "New Maneuvers (" + pickedCount + " of " + budget + " selected)",
        detail: "Choose " + remaining + " more maneuver" + (remaining === 1 ? "" : "s") + " in the Combat step."
      };
  items.unshift(manItem);
  return items;
}

function _resolveLevelerAuditStep(item, visibleSteps) {
  const steps = Array.isArray(visibleSteps) ? visibleSteps : [];
  const rawId = String(item?.id || "").trim().toLowerCase();
  const visIds = new Set(steps.map(s => s.id));
  const pick = (id) => (visIds.has(id) ? steps.find(s => s.id === id) : null);
  // Pre-existing / out-of-scope audit IDs that cannot be edited inside the Leveler wizard
  if (/^(?:skillsrc-|species|bgchoice|backgroundfeat$|startingclasstool|weaponfocusdup-|weaponsupremacydup-|feat-|featchoiceinvalid-|featpowerinvalid-|featover-|featdupchoice-|featmultiover-|featprereq-|featex|featci|featmc|featsc|companion-|impermeablesuits|warn-|importtweak-|classoptchoice|classoptinvalidchoice|channelforcechoice$|forceaffinity$|signaturepower$|classcapstonechoice$|splashforceempoweredcasting|sessionmc|sessionsc|classimp)/.test(rawId)) {
    return null;
  }
  if (/^(?:archfeat|archetypechoice|missingexpertise)/.test(rawId)) return pick("choices") || pick("archetype");
  if (/^(?:maneuver|fightingstyle|fightingmastery|lightsaberform|combatoptgrant)/.test(rawId)) return pick("combat");
  if (/^(?:forcepowers|techpowers)/.test(rawId)) return pick("powers");
  if (/^(?:featbudget|asi)/.test(rawId)) return pick("asi");
  if (/^(?:classopt|custom)/.test(rawId)) return pick("customizations");
  const text = String(rawId + " " + (item?.title || "") + " " + (item?.action?.kind || "") + " " + (item?.action?.section || "")).toLowerCase();
  if (/archfeat|archetypechoice|expertise|proficienc/.test(text)) return pick("choices") || pick("archetype");
  if (/archetype|approach|tradition|order|discipline|doctrine|pursuit|specialty|practice|engineering/.test(text)) return pick("archetype");
  if (/asi|ability/.test(text)) return pick("asi");
  if (/power|force|tech/.test(text)) return pick("powers");
  if (/maneuver|fighting|form|style|mastery/.test(text)) return pick("combat");
  if (/custom|invocation|modification|discover|option/.test(text)) return pick("customizations");
  if (/hp|hit/.test(text)) return pick("hp");
  return null;
}

function _lvlFormatRestCadence(recharge) {
  const r = String(recharge || "").trim().toLowerCase();
  if (r === "long" || r === "longrest") return "Long Rest";
  if (r === "short" || r === "shortrest") return "Short Rest";
  if (r === "shortorlong" || r === "short_or_long" || r === "both") return "Short or Long Rest";
  return "";
}

function _lvlHumanizeCatalogToken(raw) {
  const trimmed = String(raw || "").trim();
  const catMatch = trimmed.match(/^(Simple|Martial)(Lightweapon|Vibroweapon|Blaster)$/i);
  if (catMatch) {
    const tier = catMatch[1].charAt(0).toUpperCase() + catMatch[1].slice(1).toLowerCase();
    return tier + " " + catMatch[2].toLowerCase() + "s";
  }
  return trimmed.replace(/([a-z])([A-Z])/g, "$1 $2");
}

function _lvlFormatGrantPowerEffect(eff) {
  if (!eff || eff.type !== "grantPower") return "";
  const pName = String(eff.power || "").trim();
  if (!pName || pName === "$choice") return "";
  const rawType = String(eff.powerType || "").trim();
  const typeLabel = rawType ? (rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase() + " power") : "power";
  const meta = [typeLabel];
  if (eff.atWill) {
    meta.push("at will");
  } else if (Number(eff.freeCasts) > 0) {
    const n = Number(eff.freeCasts);
    const casts = n === 1 ? "once" : (n + " times");
    const cadence = _lvlFormatRestCadence(eff.recharge);
    meta.push(cadence ? ("free cast " + casts + " per " + cadence) : ("free cast " + casts));
  }
  if (eff.castingAbility) {
    meta.push(String(eff.castingAbility).trim());
  }
  const cleanNote = String(eff.note || "").trim().replace(/\.$/, "");
  if (cleanNote) {
    meta.push(cleanNote.charAt(0).toLowerCase() + cleanNote.slice(1));
  } else if (eff.noFocusRequired) {
    meta.push("no focus required");
  }
  return pName + " (" + meta.join(", ") + ")";
}

function _lvlFormatProficiencyEffect(eff, preProfSets, chosenValue) {
  if (!eff || eff.type !== "proficiency") return "";
  if (eff.when?.hasChoice && !chosenValue) return "";
  const rawTarget = String(eff.target || "").trim();
  const target = rawTarget === "$choice" ? String(chosenValue || "").trim() : _lvlHumanizeCatalogToken(rawTarget);
  if (!target) return "";
  const kind = String(eff.kind || "").trim().toLowerCase();
  const rank = eff.rank !== undefined ? Number(eff.rank) : 1;

  if (target.toLowerCase() === "all" && rank === 0.5) {
    const ab = eff.when?.ability ? (String(eff.when.ability).trim() + " ") : "";
    return "Half-proficiency in " + ab + (kind === "skill" ? "skills" : kind + "s");
  }
  if (rank === 0.5) {
    return "Half-proficiency in " + target;
  }

  const tKey = _lvlNorm(target);
  const { preTraining, preSaveRanks, preToolRanks, hasArmorTier } = preProfSets || {};
  if (kind === "skill") {
    let preRank = Number(preTraining?.[target]) || 0;
    if (!preRank && preTraining) {
      for (const [sk, rk] of Object.entries(preTraining)) {
        if (_lvlNorm(sk) === tKey) { preRank = Number(rk) || 0; break; }
      }
    }
    if (eff.upgradeToExpertise && preRank >= 2) return target + " (already Expertise)";
    if (eff.upgradeToExpertise && preRank >= 1) return target + " (Expertise)";
    return target + " proficiency";
  }
  if (kind === "save") {
    const preRank = preSaveRanks?.get(tKey) || 0;
    if (eff.upgradeToExpertise && preRank >= 2) return target + " saving throw (already Expertise)";
    if (eff.upgradeToExpertise && preRank >= 1) return target + " saving throw (Expertise)";
    return target + " saving throw proficiency";
  }
  if (kind === "tool") {
    const preRank = preToolRanks?.get(tKey) || 0;
    if (eff.upgradeToExpertise && preRank >= 2) return target + " (already Expertise)";
    if (eff.upgradeToExpertise && preRank >= 1) return target + " (Expertise)";
    return target + " proficiency";
  }
  if (kind === "armor" && eff.upgradeTarget && Array.isArray(eff.upgradeIfAlreadyHave) && eff.upgradeIfAlreadyHave.length) {
    const alreadyHas = typeof hasArmorTier === "function" && eff.upgradeIfAlreadyHave.every(req => hasArmorTier(req));
    return (alreadyHas ? _lvlHumanizeCatalogToken(eff.upgradeTarget) : target) + " armor proficiency";
  }
  if (kind === "armor") return target + " armor proficiency";
  if (kind === "weapon") return target + " proficiency";
  if (kind === "language") return target + " language";
  return target + " proficiency";
}

function _lvlCollectPreProfSets(plan) {
  const preProf = (plan?.preAsiSim || plan?.baseSim)?.profile || {};
  const preSess = (plan?.preAsiSim || plan?.baseSim)?.session || {};
  const hasActor = Boolean(preProf && Object.keys(preProf).length);
  const preTraining = hasActor ? effectiveTraining(preProf, preSess) : {};
  const traits = hasActor ? characterTraits(preProf, preSess) : null;
  const profs = hasActor ? characterProficiencies(preProf, preSess) : null;

  const preSaveRanks = new Map();
  if (traits?.savingThrowRanks instanceof Map) {
    for (const [ab, rk] of traits.savingThrowRanks.entries()) {
      const k = _lvlNorm(ab);
      if (k && Number(rk) > 0) preSaveRanks.set(k, Math.max(preSaveRanks.get(k) || 0, Number(rk)));
    }
  }
  if (traits?.savingThrows instanceof Set) {
    for (const ab of traits.savingThrows) {
      const k = _lvlNorm(ab);
      if (k) preSaveRanks.set(k, Math.max(preSaveRanks.get(k) || 0, 1));
    }
  }

  const preToolRanks = new Map();
  for (const t of (Array.isArray(profs?.tools) ? profs.tools : [])) {
    const raw = String(t?.name || t || "").trim();
    if (!raw) continue;
    const isExp = /\s*\(expertise\)\s*$/i.test(raw);
    const baseKey = _lvlNorm(raw.replace(/\s*\(expertise\)\s*$/i, ""));
    if (baseKey) preToolRanks.set(baseKey, Math.max(preToolRanks.get(baseKey) || 0, isExp ? 2 : 1));
  }

  const armorEntries = [
    ...(Array.isArray(profs?.armor) ? profs.armor.map(a => String(a?.name || a || "")) : []),
    ...(traits?.armorProficiencies instanceof Set ? [...traits.armorProficiencies].map(String) : [])
  ].map(s => s.toLowerCase()).filter(Boolean);
  const hasArmorTier = tier => {
    const lowTier = String(tier || "").trim().toLowerCase();
    return Boolean(lowTier) && armorEntries.some(a => a.includes("all") || a.includes(lowTier));
  };

  return { preTraining, preSaveRanks, preToolRanks, hasArmorTier };
}

function _lvlBuildFeatSubBenefitsText(plan, draft) {
  if (!draft || draft.asiMode !== "feat" || !draft.featName) return "";
  const rule = _lvlFeatRec(draft.featName);
  if (!rule) return "";
  const parts = [];
  const abOpts = _lvlFeatAbilityOptions(rule);
  if (abOpts.length === 1) {
    parts.push("+1 " + abOpts[0]);
  } else if (abOpts.length > 1 && draft.featAbilityChoice) {
    parts.push("+1 " + draft.featAbilityChoice);
  }
  const preProfSets = _lvlCollectPreProfSets(plan);
  let choiceConsumed = false;
  let multiChoiceConsumed = false;
  for (const eff of (Array.isArray(rule.effects) ? rule.effects : [])) {
    if (eff?.type === "abilityBonus") {
      if (eff.when?.hasChoice && !draft.featChoice) continue;
      const ab = eff.ability === "$choice" ? String(draft.featChoice || "").trim() : String(eff.ability || "").trim();
      const val = Number(eff.value) || 0;
      if (ab && val) {
        if (eff.ability === "$choice") choiceConsumed = true;
        const lbl = _lvlSigned(val) + " " + ab;
        if (!parts.includes(lbl)) parts.push(lbl);
      }
    } else if (eff?.type === "proficiency") {
      if (eff.target === "$choice") {
        if (draft.featChoice) {
          choiceConsumed = true;
          const txt = _lvlFormatProficiencyEffect(eff, preProfSets, draft.featChoice);
          if (txt) parts.push(txt);
        } else if (Array.isArray(draft.featMultiChoice) && draft.featMultiChoice.length) {
          multiChoiceConsumed = true;
          for (const pick of draft.featMultiChoice) {
            const txt = _lvlFormatProficiencyEffect(eff, preProfSets, pick);
            if (txt) parts.push(txt);
          }
        }
      } else {
        const txt = _lvlFormatProficiencyEffect(eff, preProfSets, draft.featChoice);
        if (txt) parts.push(txt);
      }
    } else if (eff?.type === "grantPower") {
      const txt = _lvlFormatGrantPowerEffect(eff);
      if (txt) parts.push(txt);
    }
  }
  if (draft.featChoice && !choiceConsumed) {
    const ck = featChoiceKind(rule);
    if (ck !== "forcePowers" && ck !== "techPowers") {
      parts.push("Choice: " + draft.featChoice);
    }
  }
  if (Array.isArray(draft.featMultiChoice) && draft.featMultiChoice.length && !multiChoiceConsumed) {
    const esKind = rule.extraChoiceSpec?.kind || "";
    if (!["anyAtWillPower", "anyAtWillAttackPower", "anyAtWillSavePower"].includes(esKind)) {
      parts.push("Choices: " + draft.featMultiChoice.join(", "));
    }
  }
  return parts.join(" · ");
}

function _lvlBuildClassOptionSubBenefitsText(plan, draft) {
  const picked = Array.isArray(draft?.newClassOptions) ? draft.newClassOptions : [];
  if (!picked.length) return "";
  const preProfSets = _lvlCollectPreProfSets(plan);
  const optRows = [];
  for (const nm of picked) {
    const rec = classOptionRule(nm);
    if (!rec) continue;
    const grants = [];
    for (const eff of (Array.isArray(rec.effects) ? rec.effects : [])) {
      if (eff?.type === "proficiency") {
        const txt = _lvlFormatProficiencyEffect(eff, preProfSets, "");
        if (txt) grants.push(txt);
      } else if (eff?.type === "grantPower") {
        if (eff.when?.hasChoice || eff.when?.choice) continue;
        const txt = _lvlFormatGrantPowerEffect(eff);
        if (txt) grants.push(txt);
      }
    }
    if (grants.length) optRows.push(rec.name + ": " + grants.join(", "));
  }
  return optRows.join(" · ");
}

function _lvlFormatChoiceMapSummary(defs, mapObj, keyProp, labelProp) {
  if (!Array.isArray(defs) || !defs.length || !mapObj || typeof mapObj !== "object") return "";
  const parts = [];
  for (const def of defs) {
    const k = def?.[keyProp];
    const val = k ? mapObj[k] : undefined;
    if (val === undefined || val === null || val === "") continue;
    const txt = Array.isArray(val) ? val.filter(Boolean).join(", ") : String(val).trim();
    if (!txt) continue;
    const lbl = String(def?.[labelProp] || def?.title || def?.label || k).trim();
    parts.push(lbl + ": " + txt);
  }
  return parts.join(" · ");
}

function _renderLevelerReviewStep(body, plan, draft) {
  const hp = plan.hpBreakdown;
  const card = _lvlEl("section", "creatorCard");
  card.id = "levelerReviewSummary";
  card.append(_lvlEl("h3", "", "Level " + plan.toLevel + " Summary"));

  const facts = _lvlEl("dl", "infoFacts levelerReviewFacts");
  const addFact = (k, v, wide = false) => {
    const cell = document.createElement("div");
    if (wide) cell.className = "is-wide";
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = v;
    cell.append(dt, dd);
    facts.append(cell);
  };

  const clsLabel = plan.isNewMulticlass
    ? ("Multiclass: +" + plan.className + " 1 (" + plan.classSummaryAfter + " · Total Level " + plan.toLevel + ")")
    : (plan.existingClasses.length > 1
      ? (plan.className + " L" + plan.targetClassLevelFrom + " → L" + plan.targetClassLevelTo + " (" + plan.classSummaryAfter + " · Total Level " + plan.toLevel + ")")
      : (plan.className + " Level " + plan.fromLevel + " → Level " + plan.toLevel));
  addFact("Class & Level", clsLabel);
  const rAdvBefore = plan.advancementBefore || levelAdvancementMeta(plan.fromLevel);
  const rAdvAfter = plan.advancementAfter || levelAdvancementMeta(plan.toLevel);
  addFact("Proficiency Bonus", _lvlSigned(rAdvBefore.proficiency) + " → " + _lvlSigned(rAdvAfter.proficiency));
  addFact("Tier & XP", (rAdvAfter.tier > rAdvBefore.tier ? (rAdvBefore.tierLabel + " → " + rAdvAfter.tierLabel) : rAdvAfter.tierLabel) + " · " + rAdvAfter.xp.toLocaleString("en-US") + " XP");
  addFact("Hit Points", hp.maxHpBefore + " → " + hp.maxHpAfter + " Max HP (" + _lvlSigned(hp.totalGain) + " HP)");
  const hdBeforeTxt = plan.hdBefore ? _lvlFormatHitDicePools(plan.hdBefore.pools) : (plan.fromLevel + "d" + plan.hitDie);
  const hdAfterTxt = plan.hdAfter ? _lvlFormatHitDicePools(plan.hdAfter.pools) : (plan.toLevel + "d" + plan.hitDie);
  addFact("Hit Dice", hdBeforeTxt + " → " + hdAfterTxt);
  if (plan.isNewMulticlass) {
    const gained = [
      ...(plan.multiclassProficiencies || []),
      ...(draft.mcSkills || []),
      ...(draft.mcTools || [])
    ];
    addFact("Multiclass Proficiencies", gained.length ? gained.join(", ") : "None");
  }
  if (plan.castAfter && (plan.castAfter.forceMax > (plan.castBefore?.forceMax || 0))) {
    const isMcForce = (plan.castAfter.forceKnownByClass || []).length > 1;
    const hlcSuffix = (isMcForce && plan.castAfter.maxForceLevel >= 4)
      ? (" · High-Level Casting L" + highLevelCastingMinLevel(plan.preview.profile, plan.preview.session, plan.castAfter) + "+")
      : "";
    const mcSuffix = isMcForce ? (" · Combined Caster L" + plan.castAfter.effectiveForceCasterLevel + hlcSuffix) : "";
    addFact("Force Points", (plan.castBefore?.forceMax || 0) + " → " + plan.castAfter.forceMax + " (Max Power L" + plan.castAfter.maxForceLevel + mcSuffix + ")");
  }
  if (plan.castAfter && (plan.castAfter.techMax > (plan.castBefore?.techMax || 0))) {
    const isMcTech = (plan.castAfter.techKnownByClass || []).length > 1;
    const hlcSuffix = (isMcTech && plan.castAfter.maxTechLevel >= 4)
      ? (" · High-Level Casting L" + highLevelCastingMinLevel(plan.preview.profile, plan.preview.session, plan.castAfter) + "+")
      : "";
    const mcSuffix = isMcTech ? (" · Combined Caster L" + plan.castAfter.effectiveTechCasterLevel + hlcSuffix) : "";
    addFact("Tech Points", (plan.castBefore?.techMax || 0) + " → " + plan.castAfter.techMax + " (Max Power L" + plan.castAfter.maxTechLevel + mcSuffix + ")");
  }
  if (plan.supAfter && (Number(plan.supAfter.qty) || 0) > 0 && (plan.supAfter.qty > (plan.supBefore?.qty || 0) || plan.supAfter.size !== plan.supBefore?.size)) {
    const beforeStr = (plan.supBefore?.qty || 0) > 0 ? ((plan.supBefore.qty || 0) + (plan.supBefore.size || "")) : "0";
    addFact("Superiority Dice", beforeStr + " → " + plan.supAfter.qty + (plan.supAfter.size || ""));
  }
  for (const notice of (plan.nonStackingNotices || [])) {
    addFact(notice.title, notice.note, true);
  }

  if (plan.needsArchetype) {
    addFact(plan.archetypeFlavor, draft.archetype || "Not selected");
  }
  if (plan.hasAsi) {
    if (draft.asiMode === "asi") {
      const counts = {};
      for (const ab of (draft.asiPicks || [])) counts[ab] = (counts[ab] || 0) + 1;
      const lbl = Object.entries(counts).map(([ab, c]) => ab + " +" + c).join(", ") || "Not assigned";
      addFact("Ability Score Improvement", lbl);
    } else {
      addFact("Feat", draft.featName || "Not selected");
      const featSubText = _lvlBuildFeatSubBenefitsText(plan, draft);
      if (featSubText) addFact("Feat Benefits", featSubText, true);
    }
  }
  const allNewPowers = [...(draft.newForcePowers || []), ...(draft.newTechPowers || []), ...(draft.featPowersChoice || [])];
  if (allNewPowers.length) addFact("New Powers", allNewPowers.join(", "), true);
  const swappedPowerLabels = [
    ...(draft.swapForcePower?.from && draft.swapForcePower?.to ? [draft.swapForcePower.from + " → " + draft.swapForcePower.to] : []),
    ...(draft.swapTechPower?.from && draft.swapTechPower?.to ? [draft.swapTechPower.from + " → " + draft.swapTechPower.to] : [])
  ];
  if (swappedPowerLabels.length) addFact("Swapped Powers", swappedPowerLabels.join("; "), true);
  if (draft.newClassOptions.length) addFact(plan.customizationPoolName, draft.newClassOptions.join(", "), true);
  const optSubText = _lvlBuildClassOptionSubBenefitsText(plan, draft);
  if (optSubText) addFact(plan.customizationPoolName + " Benefits", optSubText, true);
  const classChoicesText = _lvlFormatChoiceMapSummary(plan.classChoices, draft.classChoices, "kind", "title");
  if (classChoicesText) addFact("Class Choices", classChoicesText, true);
  const archChoicesText = _lvlFormatChoiceMapSummary(plan.archetypeChoices, draft.archetypeChoices, "key", "label");
  if (archChoicesText) addFact("Archetype Choices", archChoicesText, true);
  if (draft.swapClassOption?.from && draft.swapClassOption?.to) {
    addFact("Swapped " + plan.customizationPoolName, draft.swapClassOption.from + " → " + draft.swapClassOption.to, true);
  }
  const reviewManeuversText = _formatLevelerReviewManeuvers(plan, draft);
  if (reviewManeuversText) addFact("New Maneuvers", reviewManeuversText, true);
  if (draft.swapManeuver?.from && draft.swapManeuver?.to) {
    addFact("Swapped Maneuver", draft.swapManeuver.from + " → " + draft.swapManeuver.to, true);
  }
  if (draft.newFightingStyles.length) addFact("Fighting Style", draft.newFightingStyles.join(", "));
  if (draft.newFightingMasteries.length) addFact("Fighting Mastery", draft.newFightingMasteries.join(", "));
  if (draft.newLightsaberForms.length) addFact("Lightsaber Form", draft.newLightsaberForms.join(", "));
  const expSummary = [...(draft.newExpertiseSkills || []), ...(draft.newExpertiseTools || [])];
  if (expSummary.length) addFact("Expertise", expSummary.join(", "));
  card.append(facts);
  body.append(card);

  // Pre-flight audit card (converged onto canonical .auditCard.is-actionable / .auditBadge.is-actionable)
  const reviewAuditItems = _buildLevelerReviewAuditItems(plan, draft);
  const auditSec = _lvlEl("section", "creatorCard");
  const auditHead = _lvlEl("div", "levelerBannerHead");
  const auditBadge = _lvlEl(
    "span",
    "auditBadge " + (reviewAuditItems.length === 0 ? "is-complete" : "is-actionable"),
    reviewAuditItems.length === 0 ? "0 issues" : (reviewAuditItems.length + " open item" + (reviewAuditItems.length === 1 ? "" : "s"))
  );
  auditBadge.id = "levelerAuditBadge";
  auditHead.append(_lvlEl("h3", "", "Pre-Flight Check"), auditBadge);
  auditSec.append(auditHead);
  if (reviewAuditItems.length === 0) {
    auditSec.append(_lvlEl("p", "muted", "All level-up selections and character requirements are complete."));
  } else {
    const listWrap = _lvlEl("div", "auditList levelerAuditCards");
    for (const it of reviewAuditItems.slice(0, 6)) {
      const cardEl = _lvlEl("article", "auditCard is-actionable");
      const bodyWrap = _lvlEl("div", "auditCardBody");
      const headRow = _lvlEl("div", "auditCardHead");
      headRow.append(
        _lvlEl("strong", "auditCardTitle", it.title || "Action needed"),
        _lvlEl("span", "auditBadge is-actionable", "Action needed")
      );
      bodyWrap.append(headRow);
      if (it.detail || it.hint) {
        bodyWrap.append(_lvlEl("p", "muted auditCardDetail", it.detail || it.hint));
      }
      const targetStep = _resolveLevelerAuditStep(it, plan.visibleSteps);
      if (!targetStep) {
        bodyWrap.append(_lvlEl("p", "muted creatorSubHint", "Fix on sheet / Binder after applying"));
      }
      cardEl.append(bodyWrap);
      if (targetStep) {
        const fixBtn = _lvlEl("button", "", "Fix in " + (targetStep.shortTitle || targetStep.title || targetStep.id));
        fixBtn.type = "button";
        fixBtn.dataset.auditJumpStep = targetStep.id;
        fixBtn.addEventListener("click", () => {
          draft.stepId = targetStep.id;
          renderLevelerModal();
        });
        cardEl.append(fixBtn);
      }
      listWrap.append(cardEl);
    }
    auditSec.append(listWrap);
  }
  body.append(auditSec);
}

function _captureLevelerFocus(dlg) {
  if (!dlg || !dlg.open || typeof document === "undefined") return null;
  const active = document.activeElement;
  if (!active || !dlg.contains(active)) return null;
  const rowEl = typeof active.closest === "function" ? active.closest(".creatorPickRow") : null;
  const pickerEl = typeof active.closest === "function" ? active.closest(".levelerChoicePicker") : null;
  const isRowSelect = Boolean(rowEl && active.classList?.contains("pickerSelectBtn"));
  const isRowInspect = Boolean(rowEl && active.classList?.contains("creatorPickMain"));
  return {
    id: active.id || "",
    selStart: typeof active.selectionStart === "number" ? active.selectionStart : null,
    selEnd: typeof active.selectionEnd === "number" ? active.selectionEnd : null,
    stepId: active.classList?.contains("creatorStepBtn") ? (active.dataset?.stepId || "") : "",
    existingClass: active.dataset?.levelerExistingClass || "",
    hpMode: active.dataset?.hpMode || "",
    dieValue: active.dataset?.dieValue || "",
    asiMode: active.dataset?.asiMode || "",
    asiInc: active.dataset?.asiInc || "",
    asiDec: active.dataset?.asiDec || "",
    featAbility: active.dataset?.featAbility || "",
    featExtraRemove: active.dataset?.featExtraRemove || "",
    multiclassOption: rowEl?.dataset?.multiclassOption || "",
    featOption: rowEl?.dataset?.feat || "",
    archetypeOption: rowEl?.dataset?.archetype || "",
    powerOption: rowEl?.dataset?.power || "",
    powerPoolKind: rowEl?.dataset?.poolKind || "",
    combatOption: rowEl?.dataset?.combatOption || "",
    combatKind: rowEl?.dataset?.combatKind || "",
    classOption: rowEl?.dataset?.classOption || "",
    mcSkill: active.dataset?.mcSkill || "",
    mcTool: active.dataset?.mcTool || "",
    classChoiceKind: active.dataset?.classChoiceKind || "",
    classChoiceValue: active.dataset?.classChoiceValue || "",
    archChoiceKey: active.dataset?.archChoiceKey || "",
    archChoiceValue: active.dataset?.archChoiceValue || "",
    expertiseSkill: active.dataset?.expertiseSkill || "",
    pickerId: pickerEl?.id || "",
    isRowSelect,
    isRowInspect
  };
}

function _restoreLevelerFocus(dlg, snap) {
  if (!dlg || !dlg.open || !snap || typeof document === "undefined") return;
  const active = document.activeElement;
  if (active && dlg.contains(active) && !active.disabled && !active.hidden) return;
  const focusOpts = snap.selStart !== null ? { selectionStart: snap.selStart, selectionEnd: snap.selEnd } : {};
  const tryFocus = (el) => focusVisibleElement(el, focusOpts);
  const esc = (v) => escapeCssAttrValue(v);
  const focusRow = (selector) => {
    const row = dlg.querySelector(selector);
    if (!row) return false;
    if (snap.isRowSelect && tryFocus(row.querySelector(".pickerSelectBtn"))) return true;
    if (snap.isRowInspect && tryFocus(row.querySelector(".creatorPickMain"))) return true;
    return tryFocus(row.querySelector(".creatorPickMain"));
  };
  if (snap.asiInc && (tryFocus(dlg.querySelector(`[data-asi-inc="${esc(snap.asiInc)}"]`)) || tryFocus(dlg.querySelector(`[data-asi-dec="${esc(snap.asiInc)}"]`)))) return;
  if (snap.asiDec && (tryFocus(dlg.querySelector(`[data-asi-dec="${esc(snap.asiDec)}"]`)) || tryFocus(dlg.querySelector(`[data-asi-inc="${esc(snap.asiDec)}"]`)))) return;
  if (snap.existingClass && tryFocus(dlg.querySelector(`[data-leveler-existing-class="${esc(snap.existingClass)}"]`))) return;
  if (snap.hpMode && tryFocus(dlg.querySelector(`[data-hp-mode="${esc(snap.hpMode)}"]`))) return;
  if (snap.dieValue && tryFocus(dlg.querySelector(`[data-die-value="${esc(snap.dieValue)}"]`))) return;
  if (snap.asiMode && tryFocus(dlg.querySelector(`[data-asi-mode="${esc(snap.asiMode)}"]`))) return;
  if (snap.featAbility && tryFocus(dlg.querySelector(`[data-feat-ability="${esc(snap.featAbility)}"]`))) return;
  if (snap.featExtraRemove && tryFocus(dlg.querySelector(`[data-feat-extra-remove="${esc(snap.featExtraRemove)}"]`))) return;
  if (snap.multiclassOption && focusRow(`[data-multiclass-option="${esc(snap.multiclassOption)}"]`)) return;
  if (snap.featOption && focusRow(`[data-feat="${esc(snap.featOption)}"]`)) return;
  if (snap.archetypeOption && focusRow(`[data-archetype="${esc(snap.archetypeOption)}"]`)) return;
  if (snap.powerOption && focusRow(snap.powerPoolKind ? `[data-power="${esc(snap.powerOption)}"][data-pool-kind="${esc(snap.powerPoolKind)}"]` : `[data-power="${esc(snap.powerOption)}"]`)) return;
  if (snap.combatOption && focusRow(snap.combatKind ? `[data-combat-option="${esc(snap.combatOption)}"][data-combat-kind="${esc(snap.combatKind)}"]` : `[data-combat-option="${esc(snap.combatOption)}"]`)) return;
  if (snap.classOption && focusRow(`[data-class-option="${esc(snap.classOption)}"]`)) return;
  if (snap.mcSkill && tryFocus(dlg.querySelector(`[data-mc-skill="${esc(snap.mcSkill)}"]`))) return;
  if (snap.mcTool && tryFocus(dlg.querySelector(`[data-mc-tool="${esc(snap.mcTool)}"]`))) return;
  if (snap.classChoiceKind && snap.classChoiceValue && tryFocus(dlg.querySelector(`[data-class-choice-kind="${esc(snap.classChoiceKind)}"][data-class-choice-value="${esc(snap.classChoiceValue)}"]`))) return;
  if (snap.archChoiceKey && snap.archChoiceValue && tryFocus(dlg.querySelector(`[data-arch-choice-key="${esc(snap.archChoiceKey)}"][data-arch-choice-value="${esc(snap.archChoiceValue)}"]`))) return;
  if (snap.expertiseSkill && tryFocus(dlg.querySelector(`[data-expertise-skill="${esc(snap.expertiseSkill)}"]`))) return;
  if (snap.pickerId) {
    const pEl = document.getElementById(snap.pickerId);
    if (pEl && (tryFocus(pEl.querySelector(".creatorChoiceToggleBtn")) || tryFocus(pEl.querySelector("input, button")))) return;
  }
  if (snap.stepId && tryFocus(dlg.querySelector(`#levelerStepper .creatorStepBtn[data-step-id="${esc(snap.stepId)}"]`))) return;
  if (snap.id && tryFocus(document.getElementById(snap.id))) return;
  tryFocus(document.getElementById("levelerModalTitle"));
}

function renderLevelerModal() {
  const ch = typeof app !== "undefined" ? app?.character : null;
  if (!ch) return;
  const dlg = _ensureLevelerModal();
  const focusSnap = _captureLevelerFocus(dlg);
  const prevBody = document.getElementById("levelerBody");
  const prevScroll = prevBody ? prevBody.scrollTop : 0;
  const draft = getLevelerDraft();
  let plan = computeLevelUpPlan(ch.profile, ch.session, draft);
  if (plan.eligible && _lvlSyncKnownManeuverArchChoices(draft, plan.archetypeChoices)) {
    plan = computeLevelUpPlan(ch.profile, ch.session, draft);
  }

  const titleEl = document.getElementById("levelerModalTitle");
  const subEl = document.getElementById("levelerModalSubtitle");
  const body = document.getElementById("levelerBody");
  const statusEl = document.getElementById("levelerFooterStatus");
  const backBtn = document.getElementById("levelerBackBtn");
  const nextBtn = document.getElementById("levelerNextBtn");
  const rollbackBtn = document.getElementById("levelerRollbackBtn");

  const charName = ch.profile?.name || "Character";
  if (plan.eligible) {
    titleEl.textContent = "Level Up — " + charName;
    subEl.textContent = plan.isNewMulticlass
      ? ("Multiclass: " + plan.classSummaryBefore + " → " + plan.classSummaryAfter + " (Level " + plan.toLevel + ")")
      : (plan.existingClasses.length > 1
        ? (plan.classSummaryBefore + " → " + plan.classSummaryAfter + " (Level " + plan.toLevel + ")")
        : (plan.className + " Level " + plan.fromLevel + " → Level " + plan.toLevel));
  } else {
    titleEl.textContent = "Level Up & Build — " + charName;
    subEl.textContent = plan.isMaxLevel ? (plan.className + " Level 20 (Maximum)") : "Build Editor";
  }

  // Ensure active stepId is still visible (handles dynamic step addition/removal!)
  if (plan.eligible && !plan.visibleSteps.some(s => s.id === draft.stepId)) {
    draft.stepId = plan.visibleSteps[0]?.id || "hp";
  }

  _renderLevelerStepper(plan, draft);
  body.innerHTML = "";

  if (!plan.eligible) {
    const card = _lvlEl("section", "creatorCard");
    card.append(
      _lvlEl("h3", "", plan.isMaxLevel ? "Maximum Level Reached" : "Leveler Unavailable"),
      _lvlEl("p", "muted", plan.reason || "This profile cannot level up here.")
    );
    if (plan.canLevelDown && plan.lastHistoryEntry) {
      card.append(_lvlEl("p", "", "You can safely roll back to Level " + plan.lastHistoryEntry.fromLevel + " using Level down below."));
    }
    if (plan.isMaxLevel) {
      const respecActions = _lvlEl("div", "row wrap levelerMaxActions");
      const respecBtn = _lvlEl("button", "restPrimary", "Edit classes & multiclass");
      respecBtn.type = "button";
      respecBtn.id = "levelerRespecClassesBtn";
      respecBtn.addEventListener("click", () => {
        const trig = _levelerTrigger || document.getElementById("binderLevelUpBtn") || null;
        dlg.close();
        openEditClassesModal(trig);
      });
      respecActions.append(respecBtn);
      card.append(respecActions);
    }
    body.append(card);
  } else {
    switch (draft.stepId) {
      case "hp": _renderLevelerHpStep(body, plan, draft); break;
      case "archetype": _renderLevelerArchetypeStep(body, plan, draft); break;
      case "asi": _renderLevelerAsiStep(body, plan, draft); break;
      case "powers": _renderLevelerPowersStep(body, plan, draft); break;
      case "combat": _renderLevelerCombatStep(body, plan, draft); break;
      case "customizations": _renderLevelerCustomizationsStep(body, plan, draft); break;
      case "choices": _renderLevelerChoicesStep(body, plan, draft); break;
      case "review": _renderLevelerReviewStep(body, plan, draft); break;
      default: _renderLevelerHpStep(body, plan, draft); break;
    }
  }

  // Rollback button
  if (rollbackBtn) {
    rollbackBtn.hidden = !plan.canLevelDown;
    if (plan.canLevelDown && plan.lastHistoryEntry) {
      rollbackBtn.textContent = "Level down (→ L" + plan.lastHistoryEntry.fromLevel + ")";
      rollbackBtn.disabled = false;
    }
  }

  // Footer navigation
  if (!plan.eligible) {
    backBtn.hidden = true;
    nextBtn.textContent = "Done";
    nextBtn.disabled = false;
    statusEl.textContent = plan.canLevelDown
      ? (plan.levelHistoryCount + " recorded level-up" + (plan.levelHistoryCount === 1 ? "" : "s") + " available for rollback.")
      : "Use Manage character to edit build details directly.";
  } else {
    const idx = plan.visibleSteps.findIndex(s => s.id === draft.stepId);
    const isFirst = idx <= 0;
    const isLast = idx === plan.visibleSteps.length - 1;
    backBtn.hidden = isFirst;
    nextBtn.textContent = isLast ? ("Apply Level " + plan.toLevel) : "Next";
    nextBtn.disabled = isLast && !plan.allComplete;
    if (nextBtn.disabled) {
      if (!statusEl.id) statusEl.id = "levelerStatus";
      nextBtn.setAttribute("aria-describedby", statusEl.id);
      statusEl.textContent = "Step " + (idx + 1) + " of " + plan.visibleSteps.length + " · Complete all required selections before applying Level " + plan.toLevel;
    } else {
      nextBtn.removeAttribute("aria-describedby");
      statusEl.textContent = "Step " + (idx + 1) + " of " + plan.visibleSteps.length + " · " + (plan.visibleSteps[idx]?.title || "");
    }
  }

  if (body) body.scrollTop = prevScroll;
  _restoreLevelerFocus(dlg, focusSnap);
}
