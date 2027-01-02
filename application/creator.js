/* ============================================================================
   Phase 4.2+: Guided Character Creator (Lazy-Loaded on Demand)
   Steps 1–6 (Identity & Species, Class L1, Ability Scores, Background, Powers & Options, Gear & Review) active.
   Structured catalog data only — zero runtime prose regex scraping, zero hardcoded
   species/class/rule-element name checks.
   ============================================================================ */

const CREATOR_STEPS = Object.freeze([
  { num: 1, id: "identity", title: "Identity & Species", shortTitle: "Species", active: true },
  { num: 2, id: "class", title: "Class & Level", shortTitle: "Class", active: true },
  { num: 3, id: "abilities", title: "Ability Scores", shortTitle: "Abilities", active: true },
  { num: 4, id: "background", title: "Background", shortTitle: "Background", active: true },
  { num: 5, id: "powers", title: "Powers & Options", shortTitle: "Powers", active: true },
  { num: 6, id: "review", title: "Gear & Review", shortTitle: "Review", active: true }
]);

const CREATOR_PROGRESSION_STEPS = Object.freeze([
  { num: 7, id: "archetypes", title: "Archetype", shortTitle: "Archetype", active: true },
  { num: 8, id: "advancement", title: "ASI & Feats", shortTitle: "ASI / Feats", active: true }
]);

const CREATOR_MAX_LEVEL = 20;
const _CREATOR_LEVEL_XP = Object.freeze([
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
  85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000
]);

const CREATOR_ALIGNMENTS = Object.freeze([
  "",
  ...(typeof SW5E_CANONICAL_ALIGNMENTS !== "undefined" ? SW5E_CANONICAL_ALIGNMENTS : [
    "Lawful Light", "Neutral Light", "Chaotic Light",
    "Lawful Balanced", "Neutral Balanced", "Chaotic Balanced",
    "Lawful Dark", "Neutral Dark", "Chaotic Dark"
  ])
]);

const _CREATOR_ABILITIES = Object.freeze(["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]);
const _CREATOR_ABILITY_SHORT = Object.freeze({
  Strength: "STR",
  Dexterity: "DEX",
  Constitution: "CON",
  Intelligence: "INT",
  Wisdom: "WIS",
  Charisma: "CHA"
});
const CREATOR_POINT_BUY_COSTS = Object.freeze({ 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 });
const CREATOR_POINT_BUY_BUDGET = 27;
const CREATOR_POINT_BUY_MIN = 8;
const CREATOR_POINT_BUY_MAX = 15;
const CREATOR_STANDARD_ARRAY = Object.freeze([15, 14, 13, 12, 10, 8]);
const CREATOR_MANUAL_MIN = 3;
const CREATOR_MANUAL_MAX = 20;
const CREATOR_ABILITY_CAP = 20;
const CREATOR_ABILITY_MODES = Object.freeze([
  { id: "pointBuy", label: "Point Buy (27)" },
  { id: "standardArray", label: "Standard Array" },
  { id: "manual", label: "Rolled / Manual" }
]);

function _crNorm(v) {
  if (typeof normalizeName === "function") return normalizeName(v);
  return String(v || "").replaceAll("’", "'").trim().toLowerCase();
}

function _crSource(raw) {
  if (!raw) return "";
  return String(formatSourceBook(raw) || "").trim();
}

function _crAbilitiesList() {
  return typeof abilities !== "undefined" && Array.isArray(abilities) && abilities.length === 6
    ? abilities
    : _CREATOR_ABILITIES;
}

function _crAllSkillsList() {
  if (typeof skills !== "undefined" && skills && typeof skills === "object") {
    return Object.keys(skills).sort((a, b) => a.localeCompare(b));
  }
  return [
    "Acrobatics", "Animal Handling", "Athletics", "Deception", "Insight", "Intimidation",
    "Investigation", "Lore", "Medicine", "Nature", "Perception", "Performance",
    "Persuasion", "Piloting", "Sleight of Hand", "Stealth", "Survival", "Technology"
  ];
}

function _crSpeciesCatalog() {
  return typeof SW5E_SPECIES !== "undefined" && Array.isArray(SW5E_SPECIES) ? SW5E_SPECIES : [];
}

function _crClassCatalog() {
  return typeof SW5E_CLASSES !== "undefined" && Array.isArray(SW5E_CLASSES) ? SW5E_CLASSES : [];
}

function _crFindSpecies(name) {
  const key = _crNorm(name);
  if (!key) return null;
  if (typeof speciesRecord === "function") {
    const rec = speciesRecord(name);
    if (rec) return rec;
  }
  return _crSpeciesCatalog().find(s => _crNorm(s?.name) === key) || null;
}

function _crFindClass(name) {
  const key = _crNorm(name);
  if (!key) return null;
  if (typeof classRecord === "function") {
    const rec = classRecord(name);
    if (rec) return rec;
  }
  return _crClassCatalog().find(c => _crNorm(c?.name) === key) || null;
}

function _crBackgroundCatalog() {
  return typeof SW5E_BACKGROUNDS !== "undefined" && Array.isArray(SW5E_BACKGROUNDS) ? SW5E_BACKGROUNDS : [];
}

function _crFindBackground(name) {
  const key = _crNorm(name);
  if (!key) return null;
  if (typeof backgroundRecord === "function") {
    const rec = backgroundRecord(name);
    if (rec) return rec;
  }
  return _crBackgroundCatalog().find(b => _crNorm(b?.name) === key) || null;
}

function _crFeatCatalog() {
  return typeof SW5E_FEATS !== "undefined" && Array.isArray(SW5E_FEATS) ? SW5E_FEATS : [];
}

let _crFeatMapRef = null, _crFeatMapLen = -1, _crFeatMap = null;
function _crFindFeat(name) {
  const key = _crNorm(name);
  if (!key) return null;
  const catalog = _crFeatCatalog();
  if (_crFeatMapRef !== catalog || _crFeatMapLen !== catalog.length) {
    _crFeatMap = new Map();
    for (const f of catalog) {
      const k = _crNorm(f?.name);
      if (k && !_crFeatMap.has(k)) _crFeatMap.set(k, f);
    }
    _crFeatMapRef = catalog;
    _crFeatMapLen = catalog.length;
  }
  return _crFeatMap.get(key) || null;
}

function _crAllToolsList() {
  if (typeof SW5E_ALL_TOOLS !== "undefined" && Array.isArray(SW5E_ALL_TOOLS) && SW5E_ALL_TOOLS.length) {
    return [...SW5E_ALL_TOOLS];
  }
  return [];
}

function _crPowerCatalog() {
  return typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) ? SW5E_POWERS : [];
}

let _crPowerMapRef = null, _crPowerMapLen = -1, _crPowerMap = null;
function _crFindPower(name) {
  const key = _crNorm(name);
  if (!key) return null;
  const catalog = _crPowerCatalog();
  if (_crPowerMapRef !== catalog || _crPowerMapLen !== catalog.length) {
    _crPowerMap = new Map();
    for (const p of catalog) {
      const k = _crNorm(p?.name);
      if (k && !_crPowerMap.has(k)) _crPowerMap.set(k, p);
    }
    _crPowerMapRef = catalog;
    _crPowerMapLen = catalog.length;
  }
  return _crPowerMap.get(key) || null;
}

function _crFightingStylesCatalog() {
  return typeof SW5E_FIGHTING_STYLES !== "undefined" && Array.isArray(SW5E_FIGHTING_STYLES) ? SW5E_FIGHTING_STYLES : [];
}

function _crFightingMasteriesCatalog() {
  return typeof SW5E_FIGHTING_MASTERIES !== "undefined" && Array.isArray(SW5E_FIGHTING_MASTERIES) ? SW5E_FIGHTING_MASTERIES : [];
}

function _crArchetypeCatalog() {
  return typeof SW5E_ARCHETYPES !== "undefined" && Array.isArray(SW5E_ARCHETYPES) ? SW5E_ARCHETYPES : [];
}

function _crArchetypesForClass(className) {
  const k = _crNorm(className);
  if (!k) return [];
  return _crArchetypeCatalog()
    .filter(a => a && _crNorm(a.className) === k)
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}

function _crFindArchetype(name, className = "") {
  const k = _crNorm(name);
  if (!k) return null;
  const ck = _crNorm(className);
  const cat = _crArchetypeCatalog();
  return cat.find(a => a && _crNorm(a.name) === k && (!ck || _crNorm(a.className) === ck)) ||
    cat.find(a => a && _crNorm(a.name) === k) ||
    null;
}

function _crArchetypeUnlockLevel(className) {
  if (typeof archetypeUnlockLevel === "function") return archetypeUnlockLevel(className);
  return 3;
}

function _crLightsaberFormsCatalog() {
  return typeof SW5E_LIGHTSABER_FORMS !== "undefined" && Array.isArray(SW5E_LIGHTSABER_FORMS) ? SW5E_LIGHTSABER_FORMS : [];
}

function _crManeuversCatalog() {
  return typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS) ? SW5E_MANEUVERS : [];
}

function _crClassOptionsCatalog() {
  return typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(SW5E_CLASS_OPTIONS) ? SW5E_CLASS_OPTIONS : [];
}

function _crAllLanguagesList() {
  if (typeof SW5E_LANGUAGES !== "undefined" && Array.isArray(SW5E_LANGUAGES) && SW5E_LANGUAGES.length) {
    return [...SW5E_LANGUAGES];
  }
  return ["Galactic Basic", "Binary", "Bocce", "Bothese", "Catharese", "Dosh", "Durese", "Huttese", "Jawaese", "Mando'a", "Rodese", "Shyriiwook", "Sith", "Twi'leki", "Zabraki"];
}

const CREATOR_EQUIPMENT_PACKS = Object.freeze([
  {
    name: "Burglar's Pack",
    cost: 290,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Glowrod", quantity: 2 },
      { name: "Hydrospanner", quantity: 1 },
      { name: "Fusion cutter", quantity: 1 },
      { name: "Chronometer", quantity: 1 },
      { name: "Grappling hook", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 5 },
      { name: "Canteen", quantity: 1 }
    ]
  },
  {
    name: "Diplomat's Pack",
    cost: 330,
    items: [
      { name: "Chest", quantity: 1 },
      { name: "Clothes, fine", quantity: 1 },
      { name: "Datapad", quantity: 1 },
      { name: "Datacard", quantity: 5 },
      { name: "Stylus pen", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 5 },
      { name: "Canteen", quantity: 1 }
    ]
  },
  {
    name: "Dungeoneer's Pack",
    cost: 320,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Glowrod", quantity: 5 },
      { name: "Fusion cutter", quantity: 1 },
      { name: "Grappling hook", quantity: 1 },
      { name: "Chronometer", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 10 },
      { name: "Canteen", quantity: 1 },
      { name: "Fibercord cable, 50 ft (rolled)", quantity: 1 }
    ]
  },
  {
    name: "Entertainer's Pack",
    cost: 420,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Bedroll", quantity: 1 },
      { name: "Clothes, costume", quantity: 2 },
      { name: "Glowrod", quantity: 2 },
      { name: "Field rations (one day's)", quantity: 5 },
      { name: "Canteen", quantity: 1 },
      { name: "Disguise kit", quantity: 1 }
    ]
  },
  {
    name: "Explorer's Pack",
    cost: 250,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Bedroll", quantity: 1 },
      { name: "Blanket", quantity: 1 },
      { name: "Mess kit", quantity: 1 },
      { name: "Glowrod", quantity: 2 },
      { name: "Commlink", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 10 },
      { name: "Canteen", quantity: 1 },
      { name: "Fibercord cable, 50 ft (rolled)", quantity: 1 }
    ]
  },
  {
    name: "Priest's Pack",
    cost: 275,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Blanket", quantity: 1 },
      { name: "Glowrod", quantity: 2 },
      { name: "Datapad", quantity: 1 },
      { name: "Traumakit", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 5 },
      { name: "Canteen", quantity: 1 }
    ]
  },
  {
    name: "Scholar's Pack",
    cost: 290,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Datapad", quantity: 1 },
      { name: "Datacard", quantity: 5 },
      { name: "Stylus pen", quantity: 1 },
      { name: "Holorecorder", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 5 },
      { name: "Canteen", quantity: 1 }
    ]
  },
  {
    name: "Technologist's Pack",
    cost: 670,
    items: [
      { name: "Backpack", quantity: 1 },
      { name: "Chronometer", quantity: 1 },
      { name: "Respirator", quantity: 1 },
      { name: "Datapad", quantity: 1 },
      { name: "Holocomm", quantity: 1 },
      { name: "Commlink", quantity: 1 },
      { name: "Bedroll", quantity: 1 },
      { name: "Canteen", quantity: 1 },
      { name: "Field rations (one day's)", quantity: 5 }
    ]
  }
]);

const CREATOR_EQUIP_CATEGORY_LABELS = Object.freeze({
  Weapon: "Weapons",
  Armor: "Armor & Shields",
  Ammunition: "Ammunition",
  Tool: "Tools & Implements",
  Kit: "Specialist Kits",
  Medical: "Medical",
  Storage: "Storage",
  Utility: "Utility Gear",
  Communications: "Communications",
  DataRecordingAndStorage: "Data & Storage",
  Clothing: "Clothing",
  Explosive: "Explosives",
  LifeSupport: "Life Support",
  WeaponOrArmorAccessory: "Accessories",
  GamingSet: "Gaming Sets",
  MusicalInstrument: "Musical Instruments",
  Spice: "Spice",
  AlcoholicBeverage: "Beverages"
});

const _CREATOR_EQUIP_ALIASES = Object.freeze({
  "common clothes": "Clothes, common",
  "fine clothes": "Clothes, fine",
  "traveler's clothes": "Clothes, traveler's",
  "clandestine clothes": "Clothes, clandestine",
  "costume": "Clothes, costume",
  "costumes": "Clothes, costume",
  "dress uniform": "Clothes, dress uniform",
  "field rations": "Field rations (one day's)",
  "two-person tent": "Tent, two-person",
  "chance cube set": "Chance cubes",
  "sabaac deck": "Sabacc deck",
  "sabacc deck": "Sabacc deck",
  "fibercord cable": "Fibercord cable, 50 ft (rolled)",
  "50 feet of fibercord cable": "Fibercord cable, 50 ft (rolled)",
  "fine set of clothes": "Clothes, fine",
  "common clothes with a hood": "Clothes, common",
  "winter blanket": "Blanket",
  "stylus": "Stylus pen",
  "belt pouch": "Pouch"
});

function _crEquipmentCatalog() {
  return typeof SW5E_EQUIPMENT !== "undefined" && Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : [];
}

let _crEqMapRef = null, _crEqMapLen = -1, _crEqMap = null;
function _crFindEquipment(rawName) {
  const cleaned = String(rawName || "")
    .replace(/^(?:a|an|one|the)\s+/i, "")
    .replace(/^set\s+of\s+/i, "")
    .replace(/\.$/, "")
    .trim();
  const key = _crNorm(cleaned);
  if (!key) return null;
  const alias = _CREATOR_EQUIP_ALIASES[key];
  const targetKey = alias ? _crNorm(alias) : key;
  const catalog = _crEquipmentCatalog();
  if (_crEqMapRef !== catalog || _crEqMapLen !== catalog.length) {
    _crEqMap = new Map();
    for (const e of catalog) {
      const k = _crNorm(e?.name);
      if (k && !_crEqMap.has(k)) _crEqMap.set(k, e);
    }
    _crEqMapRef = catalog;
    _crEqMapLen = catalog.length;
  }
  const exact = _crEqMap.get(targetKey);
  if (exact) return exact;
  if (targetKey.endsWith("s") && targetKey.length > 3) {
    const sing = targetKey.slice(0, -1);
    const hit = _crEqMap.get(sing);
    if (hit) return hit;
  }
  return null;
}

function _crFindEquipmentPack(rawName) {
  const key = _crNorm(String(rawName || "").replace(/^(?:a|an|one|the)\s+/i, "").trim());
  if (!key) return null;
  return CREATOR_EQUIPMENT_PACKS.find(p => _crNorm(p.name) === key) || null;
}

function creatorEquipmentPackWeight(pack) {
  const pk = typeof pack === "string" ? _crFindEquipmentPack(pack) : pack;
  if (!pk || !Array.isArray(pk.items)) return 0;
  let total = 0;
  for (const entry of pk.items) {
    const it = _crFindEquipment(entry?.name);
    if (it) total += (Number(it.weight) || 0) * Math.max(1, Number(entry?.quantity) || 1);
  }
  return Math.round(total * 10) / 10;
}


// ── Pure Creator Draft & Rule Helpers (Null-Safe, Zero DOM Dependency) ───────

function isCreatorPrerequisitesDisabled(draft) {
  const ov = draft && typeof draft.ignorePrerequisites === "boolean"
    ? draft.ignorePrerequisites
    : null;
  if (typeof isPrerequisitesDisabled === "function") {
    return isPrerequisitesDisabled(null, ov === null ? null : { ignorePrerequisites: ov });
  }
  return ov === true;
}

function createEmptyCreatorDraft() {
  return {
    step: 1,
    ignorePrerequisites: null,
    portrait: null,
    identity: {
      name: "",
      alignment: "",
      gender: "",
      placeOfBirth: "",
      age: "",
      height: "",
      weight: "",
      eyes: "",
      skin: "",
      hair: "",
      appearance: "",
      personalityTraits: "",
      ideals: "",
      bonds: "",
      flaws: "",
      backstory: "",
      notes: ""
    },
    species: {
      name: "",
      asiOptionIndex: 0,
      asiPicks: {},
      halfHumanParent: "",
      halfHumanSize: "Medium",
      speciesChoice: "",
      traitChoices: {}
    },
    classL1: {
      name: "",
      skills: [],
      toolChoice: ""
    },
    abilities: {
      mode: "pointBuy",
      pointBuy: { Strength: 8, Dexterity: 8, Constitution: 8, Intelligence: 8, Wisdom: 8, Charisma: 8 },
      standardArray: { Strength: null, Dexterity: null, Constitution: null, Intelligence: null, Wisdom: null, Charisma: null },
      manual: { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 },
      rolledPool: []
    },
    background: {
      name: "",
      isCustom: false,
      customName: "",
      customFeatureMode: "borrow",
      customFeatureSourceBg: "",
      customFeatureName: "",
      customFeatureText: "",
      customProfSlots: [],
      customEquipSourceBg: "",
      customEquipText: "",
      customEquipCredits: 0,
      skills: [],
      skillReplacements: {},
      skillSwaps: {},
      slotSwaps: {},
      fixedToolSwaps: {},
      fixedLanguageSwaps: {},
      selectedTools: {},
      fixedToolReplacements: {},
      fixedLanguageReplacements: {},
      selectedLanguages: {},
      featName: "",
      featAbilityChoice: "",
      featChoice: "",
      featMultiChoice: [],
      featPoolMode: "table",
      equipmentMode: "pack",
      rolledWealthCredits: null,
      rolledWealthDice: []
    },
    powersAndOptions: {
      forcePowers: [],
      techPowers: [],
      featPowers: [],
      fightingStyles: [],
      fightingMasteries: [],
      lightsaberForms: [],
      maneuvers: [],
      classOptions: [],
      classOptionChoices: {},
      combatOptionChoices: {},
      skillExpertise: [],
      toolExpertise: [],
      lastNotice: ""
    },
    progression: {
      classes: [],
      hpMode: "fixed",
      hpRolls: {},
      archetypes: {},
      archetypeChoices: {},
      asiSlots: {},
      classChoices: {
        forceAffinity: "",
        channelForceChoice: "",
        classChoice: "",
        signaturePower: ""
      }
    },
    gear: {
      packChoices: {},
      subChoices: {},
      shopCart: {},
      shopPacks: {},
      shopItemState: {}
    }
  };
}

// ── Any-Level (L1–L20) & Multiclass Progression Helpers (Null-Safe, Pure) ────

function _ensureProgressionDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  if (!draft.progression || typeof draft.progression !== "object") {
    draft.progression = createEmptyCreatorDraft().progression;
  }
  const p = draft.progression;
  if (!Array.isArray(p.classes)) p.classes = [];
  if (p.hpMode !== "roll") p.hpMode = "fixed";
  if (!p.hpRolls || typeof p.hpRolls !== "object") p.hpRolls = {};
  if (!p.archetypes || typeof p.archetypes !== "object") p.archetypes = {};
  if (!p.archetypeChoices || typeof p.archetypeChoices !== "object") p.archetypeChoices = {};
  if (!p.asiSlots || typeof p.asiSlots !== "object") p.asiSlots = {};
  if (!p.classChoices || typeof p.classChoices !== "object") {
    p.classChoices = { forceAffinity: "", channelForceChoice: "", classChoice: "" };
  }
  return p;
}

function creatorClassEntries(draft) {
  if (!draft || typeof draft !== "object") return [];
  const p = _ensureProgressionDraft(draft);
  const l1Name = String(draft.classL1?.name || "").trim();
  const l1Rec = _crFindClass(l1Name);

  // Synchronize progression.classes with draft.classL1.name (100% L1 backwards-compatible)
  let rawList = Array.isArray(p.classes) ? p.classes.filter(e => e && _crFindClass(e.name)) : [];
  if (!rawList.length && l1Rec) {
    rawList = [{ name: l1Rec.name, levels: 1, isStarting: true, multiclassSkill: "", multiclassTool: "" }];
    p.classes = rawList;
  } else if (rawList.length && l1Rec) {
    let startIdx = rawList.findIndex(e => e.isStarting);
    if (startIdx < 0) startIdx = 0;
    if (_crNorm(rawList[startIdx].name) !== _crNorm(l1Rec.name)) {
      const existingIdx = rawList.findIndex(e => _crNorm(e.name) === _crNorm(l1Rec.name));
      if (existingIdx >= 0) {
        rawList.forEach((e, i) => { e.isStarting = (i === existingIdx); });
        if (existingIdx > 0) {
          const [moved] = rawList.splice(existingIdx, 1);
          rawList.unshift(moved);
        }
      } else {
        rawList[startIdx].name = l1Rec.name;
        rawList[startIdx].isStarting = true;
      }
    }
  } else if (!l1Rec && rawList.length) {
    const start = rawList.find(e => e.isStarting) || rawList[0];
    if (draft.classL1 && start) draft.classL1.name = start.name;
  }

  // Deduplicate & enforce cap 20
  const out = [];
  const seen = new Set();
  let runningTotal = 0;
  for (let i = 0; i < rawList.length; i++) {
    const entry = rawList[i];
    const rec = _crFindClass(entry.name);
    if (!rec) continue;
    const k = _crNorm(rec.name);
    if (seen.has(k)) continue;
    seen.add(k);
    const maxHere = Math.max(0, CREATOR_MAX_LEVEL - runningTotal);
    if (maxHere <= 0) break;
    const lvl = Math.max(1, Math.min(maxHere, Math.round(Number(entry.levels) || 1)));
    runningTotal += lvl;
    const isStart = out.length === 0 ? true : Boolean(entry.isStarting && !out.some(x => x.isStarting));
    out.push({
      name: rec.name,
      levels: lvl,
      isStarting: isStart,
      multiclassSkill: isStart ? "" : String(entry.multiclassSkill || ""),
      multiclassTool: isStart ? "" : String(entry.multiclassTool || ""),
      record: rec
    });
  }
  if (out.length && !out.some(x => x.isStarting)) out[0].isStarting = true;
  return out;
}

function creatorTotalLevel(draft) {
  const entries = creatorClassEntries(draft);
  if (!entries.length) return 1;
  return Math.max(1, Math.min(CREATOR_MAX_LEVEL, entries.reduce((s, e) => s + (Number(e.levels) || 1), 0)));
}

function creatorIsMultiLevel(draft) {
  return creatorTotalLevel(draft) > 1;
}

function creatorIsMulticlass(draft) {
  return creatorClassEntries(draft).length > 1;
}

function creatorFormatClassSummary(draft) {
  const entries = creatorClassEntries(draft);
  if (!entries.length) return "";
  return entries.map(e => e.name + " " + e.levels).join(" / ");
}

function _creatorMulticlassSkillOptions(cls) {
  const mc = cls?.multiclassProficiencyChoices;
  if (!mc || !Number(mc.skillCount)) return [];
  if (mc.skillPool === "any") return _crAllSkillsList();
  return classSkillPool(cls).pool;
}

function _creatorInitiativeTotal(profile, session) {
  if (typeof projectInitiativeRollMath === "function") {
    const projected = projectInitiativeRollMath(profile, session);
    if (projected && Number.isFinite(projected.flatBonus)) return projected.flatBonus;
  }
  const scores = effectiveScores(profile, session);
  const cond = conditionState(session, profile);
  const initEff = resolveInitiativeEffects(profile, session);
  const traits = characterTraits(profile, session);
  const effMods = activeEffectModifiers(profile, session);
  const modOf = ab => effectiveModifier(profile, session, ab, cond);
  let effInitMod = modOf("Dexterity");
  for (const ov of (Array.isArray(initEff?.abilityOverrides) ? initEff.abilityOverrides : [])) {
    const ab = String(ov?.ability || "").trim();
    if (!ab) continue;
    const isForceAb = ab.toLowerCase() === "forcecasting";
    const resolvedAb = isForceAb ? (castingStats(profile, session)?.forceAbility || "Wisdom") : ab;
    const cand = isForceAb
      ? Math.max(modOf("Wisdom"), modOf("Charisma"))
      : modOf(resolvedAb);
    if (ov.mode === "replace" || cand > effInitMod) effInitMod = cand;
  }
  const prof = Math.max(0, Number(profile?.proficiency) || 2);
  const hasFullProf = Boolean(traits?.alert || initEff?.proficiency);
  const hasHalfProf = Boolean(!hasFullProf && (traits?.isSentinel || initEff?.halfProficiency));
  const effInitProf = hasFullProf ? prof : (hasHalfProf ? Math.floor(prof / 2) : 0);
  const effInitAbilityAdd = (Array.isArray(initEff?.abilityAdds) ? initEff.abilityAdds : [])
    .reduce((sum, a) => sum + Math.max(Number.isFinite(a?.minBonus) ? a.minBonus : -Infinity, modifier(scores?.[a?.ability] ?? 10)), 0);
  const manualInitMod = Number(session?.statModifiers?.initiative) || 0;
  const base = profile?.initiativeOverride !== undefined && profile?.initiativeOverride !== null
    ? Number(profile.initiativeOverride)
    : (effInitMod + effInitProf + (Number(profile?.initiativeBonus) || 0));
  return Math.trunc(base + (Number(effMods?.initiativeFlatBonus) || 0) + (Number(initEff?.bonus) || 0) + effInitAbilityAdd + manualInitMod);
}

function _creatorMulticlassToolOptions(cls) {
  const mc = cls?.multiclassProficiencyChoices;
  if (!mc || !Number(mc.toolCount)) return [];
  if (mc.toolPool === "specialistKits") {
    if (typeof SW5E_SPECIALIST_KITS !== "undefined" && Array.isArray(SW5E_SPECIALIST_KITS) && SW5E_SPECIALIST_KITS.length) {
      return [...SW5E_SPECIALIST_KITS];
    }
    return _crEquipmentCatalog()
      .filter(it => it && _crNorm(it.category) === "kit")
      .map(it => it.name)
      .sort((a, b) => a.localeCompare(b));
  }
  return _crAllToolsList();
}

function creatorArchetypeClasses(draft) {
  return creatorClassEntries(draft).filter(e => e.levels >= _crArchetypeUnlockLevel(e.name));
}

function creatorAsiSlotList(draft) {
  const out = [];
  for (const e of creatorClassEntries(draft)) {
    const cls = e.record;
    if (!cls?.levelChanges) continue;
    for (let lvl = 1; lvl <= e.levels; lvl++) {
      const step = cls.levelChanges[String(lvl)];
      if (/Ability Score Improvement/i.test(String(step?.Features || ""))) {
        out.push({
          key: e.name + ":" + lvl,
          className: e.name,
          classLevel: lvl,
          label: e.name + " Level " + lvl
        });
      }
    }
  }
  return out;
}

function _pruneCreatorProgressionState(draft) {
  if (!draft) return;
  const p = _ensureProgressionDraft(draft);
  const entries = creatorClassEntries(draft);
  const byName = new Map(entries.map(e => [_crNorm(e.name), e]));

  // Prune archetypes for classes removed or below unlock level
  for (const clsName of Object.keys(p.archetypes)) {
    const e = byName.get(_crNorm(clsName));
    if (!e || e.levels < _crArchetypeUnlockLevel(e.name)) {
      delete p.archetypes[clsName];
    }
  }

  // Prune ASI slots no longer unlocked
  const validSlotKeys = new Set(creatorAsiSlotList(draft).map(s => s.key));
  for (const k of Object.keys(p.asiSlots)) {
    if (!validSlotKeys.has(k)) delete p.asiSlots[k];
  }

  // Prune HP rolls for removed class levels
  const validHpKeys = new Set();
  for (const e of entries) {
    const startLvl = e.isStarting ? 2 : 1;
    for (let lvl = startLvl; lvl <= e.levels; lvl++) {
      validHpKeys.add(e.name + ":" + lvl);
    }
  }
  for (const k of Object.keys(p.hpRolls)) {
    if (!validHpKeys.has(k)) delete p.hpRolls[k];
  }

  // Prune Step 5 picks if over cap
  _pruneCreatorPowersAndOptions(draft);
}

function setCreatorStartingLevel(draft, newLevel) {
  if (!draft) return false;
  const entries = creatorClassEntries(draft);
  if (!entries.length) return false;
  const start = entries.find(e => e.isStarting) || entries[0];
  const otherTotal = entries.filter(e => e !== start).reduce((s, e) => s + e.levels, 0);
  const clamped = Math.max(1, Math.min(CREATOR_MAX_LEVEL - otherTotal, Math.round(Number(newLevel) || 1)));
  const p = _ensureProgressionDraft(draft);
  const hit = p.classes.find(e => _crNorm(e.name) === _crNorm(start.name));
  if (hit) hit.levels = clamped;
  else p.classes = [{ name: start.name, levels: clamped, isStarting: true, multiclassSkill: "", multiclassTool: "" }];
  _pruneCreatorProgressionState(draft);
  return true;
}

function setCreatorClassLevel(draft, className, newLevel) {
  if (!draft) return false;
  const entries = creatorClassEntries(draft);
  const target = entries.find(e => _crNorm(e.name) === _crNorm(className));
  if (!target) return false;
  const prevTotal = entries.reduce((s, e) => s + e.levels, 0);
  const otherTotal = entries.filter(e => e !== target).reduce((s, e) => s + e.levels, 0);
  const maxAllowed = Math.max(1, CREATOR_MAX_LEVEL - otherTotal);
  const clamped = Math.max(1, Math.min(maxAllowed, Math.round(Number(newLevel) || 1)));
  const p = _ensureProgressionDraft(draft);
  const hit = p.classes.find(e => _crNorm(e.name) === _crNorm(target.name));
  if (hit) hit.levels = clamped;
  if (prevTotal <= 1 && creatorTotalLevel(draft) > 1) {
    const bgSt = _ensureBackgroundDraft(draft);
    bgSt.rolledWealthCredits = null;
    bgSt.rolledWealthDice = [];
  }
  _pruneCreatorProgressionState(draft);
  return true;
}

function addCreatorMulticlass(draft, className, levels = 1) {
  if (!draft) return { ok: false, reason: "Draft unavailable" };
  const rec = _crFindClass(className);
  if (!rec) return { ok: false, reason: "Unknown class" };
  const entries = creatorClassEntries(draft);
  if (!entries.length) {
    draft.classL1.name = rec.name;
    const p = _ensureProgressionDraft(draft);
    p.classes = [{ name: rec.name, levels: Math.max(1, Math.min(CREATOR_MAX_LEVEL, Math.round(Number(levels) || 1))), isStarting: true, multiclassSkill: "", multiclassTool: "" }];
    _pruneCreatorProgressionState(draft);
    return { ok: true, reason: "" };
  }
  if (entries.some(e => _crNorm(e.name) === _crNorm(rec.name))) {
    return { ok: false, reason: rec.name + " is already in your build." };
  }
  const total = entries.reduce((s, e) => s + e.levels, 0);
  const remaining = CREATOR_MAX_LEVEL - total;
  if (remaining <= 0) {
    return { ok: false, reason: "Maximum total level (20) reached. Lower another class level first." };
  }
  const addLvl = Math.max(1, Math.min(remaining, Math.round(Number(levels) || 1)));
  const p = _ensureProgressionDraft(draft);
  p.classes = entries.map(e => ({
    name: e.name,
    levels: e.levels,
    isStarting: e.isStarting,
    multiclassSkill: e.multiclassSkill || "",
    multiclassTool: e.multiclassTool || ""
  }));
  p.classes.push({
    name: rec.name,
    levels: addLvl,
    isStarting: false,
    multiclassSkill: "",
    multiclassTool: ""
  });
  if (total <= 1 && creatorTotalLevel(draft) > 1) {
    const bgSt = _ensureBackgroundDraft(draft);
    bgSt.rolledWealthCredits = null;
    bgSt.rolledWealthDice = [];
  }
  _pruneCreatorProgressionState(draft);
  return { ok: true, reason: "" };
}

function removeCreatorMulticlass(draft, className) {
  if (!draft) return false;
  const entries = creatorClassEntries(draft);
  const target = entries.find(e => _crNorm(e.name) === _crNorm(className));
  if (!target || target.isStarting || entries.length <= 1) return false;
  const p = _ensureProgressionDraft(draft);
  p.classes = entries
    .filter(e => _crNorm(e.name) !== _crNorm(target.name))
    .map(e => ({
      name: e.name,
      levels: e.levels,
      isStarting: e.isStarting,
      multiclassSkill: e.multiclassSkill || "",
      multiclassTool: e.multiclassTool || ""
    }));
  _pruneCreatorProgressionState(draft);
  return true;
}

function setCreatorStartingClass(draft, className) {
  if (!draft) return false;
  const entries = creatorClassEntries(draft);
  const idx = entries.findIndex(e => _crNorm(e.name) === _crNorm(className));
  if (idx < 0) return false;
  if (entries[idx].isStarting && idx === 0) return true;
  const p = _ensureProgressionDraft(draft);
  const reordered = [entries[idx], ...entries.filter((_, i) => i !== idx)].map((e, i) => ({
    name: e.name,
    levels: e.levels,
    isStarting: i === 0,
    multiclassSkill: i === 0 ? "" : (e.multiclassSkill || ""),
    multiclassTool: i === 0 ? "" : (e.multiclassTool || "")
  }));
  p.classes = reordered;
  draft.classL1 = {
    name: reordered[0].name,
    skills: [],
    toolChoice: ""
  };
  const gSt = _ensureGearDraft(draft);
  gSt.packChoices = {};
  gSt.subChoices = {};
  const bgSt = _ensureBackgroundDraft(draft);
  bgSt.rolledWealthCredits = null;
  bgSt.rolledWealthDice = [];
  _pruneCreatorProgressionState(draft);
  return true;
}

function setCreatorMulticlassChoice(draft, className, kind, value) {
  if (!draft) return false;
  const entries = creatorClassEntries(draft);
  const p = _ensureProgressionDraft(draft);
  const hit = p.classes.find(e => _crNorm(e.name) === _crNorm(className) && !e.isStarting);
  if (!hit) return false;
  if (kind === "skill") hit.multiclassSkill = String(value || "");
  else if (kind === "tool") hit.multiclassTool = String(value || "");
  else return false;
  return true;
}

function setCreatorArchetype(draft, className, archetypeName) {
  if (!draft) return false;
  const p = _ensureProgressionDraft(draft);
  const cls = _crFindClass(className);
  if (!cls) return false;
  const arch = archetypeName ? _crFindArchetype(archetypeName, cls.name) : null;
  const prev = p.archetypes[cls.name] || "";
  if (arch) p.archetypes[cls.name] = arch.name;
  else delete p.archetypes[cls.name];
  if (_crNorm(prev) !== _crNorm(arch?.name || "")) {
    // Prune stale archetype choices belonging to previous archetype
    if (prev) {
      const prefix = prev + "::";
      for (const k of Object.keys(p.archetypeChoices)) {
        if (k.startsWith(prefix)) delete p.archetypeChoices[k];
      }
    }
    _pruneCreatorPowersAndOptions(draft);
  }
  return true;
}

function setCreatorArchetypeChoice(draft, featureName, value) {
  if (!draft || !featureName) return false;
  const p = _ensureProgressionDraft(draft);
  const arr = Array.isArray(value)
    ? [...new Set(value.map(v => String(v || "").trim()).filter(Boolean))]
    : (value ? [String(value).trim()].filter(Boolean) : []);
  if (!arr.length) {
    delete p.archetypeChoices[featureName];
  } else {
    p.archetypeChoices[featureName] = arr;
  }
  return true;
}

function _ensureAsiSlot(draft, slotKey) {
  const p = _ensureProgressionDraft(draft);
  if (!p.asiSlots[slotKey] || typeof p.asiSlots[slotKey] !== "object") {
    p.asiSlots[slotKey] = {
      mode: "asi",
      asiSplit: "plus2",
      plus2: "",
      plus1a: "",
      plus1b: "",
      featName: "",
      featAbilityChoice: "",
      featChoice: "",
      featMultiChoice: [],
      featPowersChoice: []
    };
  }
  return p.asiSlots[slotKey];
}

function _creatorAsiSlotIsOpen(slot) {
  if (!slot || typeof slot !== "object") return true;
  if (slot.mode === "feat") return !slot.featName;
  return !slot.plus2 && !slot.plus1a && !slot.plus1b;
}

function evaluateCreatorAsiFeatChoice(draft, slotKey, featName) {
  const fRec = _crFindFeat(featName);
  if (!fRec) {
    return {
      kind: "feat", target: String(featName || ""), alreadyOwned: false, chain: [], missingPrereqs: [],
      totalCost: 0, remainingBudget: 0, budgetSufficient: false, nonChainUnmet: ["Feat not found"],
      canAutoUnlock: false, metDirectly: false, canSelect: false, reason: "Feat not found", unlockNotice: "",
      openOtherSlotKeys: []
    };
  }
  const totLvl = creatorTotalLevel(draft);
  const p = _ensureProgressionDraft(draft);
  const allSlots = creatorAsiSlotList(draft);
  const ownedNames = [];
  if (draft?.background?.featName) ownedNames.push(draft.background.featName);
  const openOtherSlotKeys = [];
  for (const sInfo of allSlots) {
    if (sInfo.key === slotKey) continue;
    const sl = p?.asiSlots?.[sInfo.key];
    if (sl?.mode === "feat" && sl.featName) {
      ownedNames.push(sl.featName);
    } else if (_creatorAsiSlotIsOpen(sl)) {
      openOtherSlotKeys.push(sInfo.key);
    }
  }
  const remainingBudget = 1 + openOtherSlotKeys.length;
  const res = resolvePrerequisiteChain("feat", fRec.name, null, null, {
    ownedNames,
    remainingBudget,
    level: totLvl,
    ignorePrerequisites: isCreatorPrerequisitesDisabled(draft),
    checkNonChain: (rec, chainNames) => checkCreatorFeatPrerequisite(draft, rec, {
      isAsiSlot: true,
      totalLevel: totLvl,
      excludeAsiSlotKey: slotKey,
      assumeOwnedFeats: chainNames
    })
  });
  res.openOtherSlotKeys = openOtherSlotKeys;
  return res;
}

function selectCreatorAsiFeat(draft, slotKey, featName) {
  if (!draft || !slotKey || !featName) return { ok: false, reason: "Invalid feat selection." };
  const ev = evaluateCreatorAsiFeatChoice(draft, slotKey, featName);
  if (!ev.canSelect) return { ok: false, reason: ev.reason || "Prerequisites not met." };
  const p = _ensureProgressionDraft(draft);
  const added = [];
  const autoUnlocked = [];
  if (ev.canAutoUnlock && Array.isArray(ev.missingPrereqs) && ev.missingPrereqs.length) {
    const openKeys = Array.isArray(ev.openOtherSlotKeys) ? [...ev.openOtherSlotKeys] : [];
    for (const prName of ev.missingPrereqs) {
      const targetSlotKey = openKeys.shift();
      if (!targetSlotKey) return { ok: false, reason: ev.reason || "Insufficient ASI slots." };
      const prRec = _crFindFeat(prName);
      const prAbOpts = prRec ? (typeof featAbilityOptions === "function" ? featAbilityOptions(prRec) : _creatorFeatAbilityOptions(prRec)) : [];
      setCreatorAsiSlot(draft, targetSlotKey, {
        mode: "feat",
        featName: prRec?.name || prName,
        featAbilityChoice: prAbOpts.length === 1 ? prAbOpts[0] : "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      });
      autoUnlocked.push(prRec?.name || prName);
      added.push(prRec?.name || prName);
    }
  }
  const fRec = _crFindFeat(ev.target || featName);
  const fAbOpts = fRec ? (typeof featAbilityOptions === "function" ? featAbilityOptions(fRec) : _creatorFeatAbilityOptions(fRec)) : [];
  setCreatorAsiSlot(draft, slotKey, {
    mode: "feat",
    featName: fRec?.name || ev.target || featName,
    featAbilityChoice: fAbOpts.length === 1 ? fAbOpts[0] : "",
    featChoice: "",
    featMultiChoice: [],
    featPowersChoice: []
  });
  added.push(fRec?.name || ev.target || featName);
  const noticeTxt = autoUnlocked.length
    ? (ev.unlockNotice || (formatPrerequisiteChainNotice(ev)))
    : "";
  p.lastAsiNotice = noticeTxt;
  return { ok: true, added, autoUnlocked, notice: noticeTxt, chain: ev };
}

function setCreatorAsiSlot(draft, slotKey, patch) {
  if (!draft || !slotKey || !patch || typeof patch !== "object") return false;
  const slot = _ensureAsiSlot(draft, slotKey);
  Object.assign(slot, patch);
  if (patch.mode === "asi") {
    slot.featName = "";
    slot.featAbilityChoice = "";
    slot.featChoice = "";
    slot.featMultiChoice = [];
    slot.featPowersChoice = [];
  } else if (patch.mode === "feat") {
    slot.plus2 = "";
    slot.plus1a = "";
    slot.plus1b = "";
  }
  _pruneCreatorPowersAndOptions(draft);
  return true;
}

function creatorCumulativeAbilityScores(draft, excludeAsiSlotKey = "") {
  const bd = creatorAbilityBreakdown(draft);
  const cap = CREATOR_ABILITY_CAP;
  const scores = {};
  for (const r of bd.rows) {
    scores[r.ability] = r.total !== null ? r.total : 10;
  }
  // Background Feat +1 ability
  const bgState = _ensureBackgroundDraft(draft);
  const bgFeat = _crFindFeat(bgState?.featName);
  if (bgFeat) {
    const fMeta = creatorFeatChoiceMeta(bgFeat, draft);
    const bgAb = bgState.featAbilityChoice || (fMeta.abilityOptions.length === 1 ? fMeta.abilityOptions[0] : "");
    if (bgAb && Object.prototype.hasOwnProperty.call(scores, bgAb)) {
      scores[bgAb] = Math.min(cap, scores[bgAb] + 1);
    }
  }
  // ASI & Feat slots
  const p = _ensureProgressionDraft(draft);
  for (const sInfo of creatorAsiSlotList(draft)) {
    if (excludeAsiSlotKey && sInfo.key === excludeAsiSlotKey) continue;
    const slot = p.asiSlots[sInfo.key];
    if (!slot) continue;
    if (slot.mode === "asi") {
      if (slot.asiSplit === "plus1" || (!slot.plus2 && (slot.plus1a || slot.plus1b))) {
        if (slot.plus1a && Object.prototype.hasOwnProperty.call(scores, slot.plus1a)) {
          scores[slot.plus1a] = Math.min(cap, scores[slot.plus1a] + 1);
        }
        if (slot.plus1b && slot.plus1b !== slot.plus1a && Object.prototype.hasOwnProperty.call(scores, slot.plus1b)) {
          scores[slot.plus1b] = Math.min(cap, scores[slot.plus1b] + 1);
        }
      } else if (slot.plus2 && Object.prototype.hasOwnProperty.call(scores, slot.plus2)) {
        scores[slot.plus2] = Math.min(cap, scores[slot.plus2] + 2);
      }
    } else if (slot.mode === "feat" && slot.featName) {
      const fRec = _crFindFeat(slot.featName);
      if (fRec) {
        const abOpts = _creatorFeatAbilityOptions(fRec);
        const ab = slot.featAbilityChoice || (abOpts.length === 1 ? abOpts[0] : "");
        if (ab && Object.prototype.hasOwnProperty.call(scores, ab)) {
          scores[ab] = Math.min(cap, scores[ab] + 1);
        }
      }
    }
  }
  return { scores, cap };
}

function _creatorFeatAbilityOptions(feat) {
  if (!feat) return [];
  const allAbs = _crAbilitiesList();
  if (Array.isArray(feat.attributes) && feat.attributes.length) {
    if (feat.attributes.some(a => _crNorm(a) === "any")) return [...allAbs];
    const fromAttrs = feat.attributes.filter(a => allAbs.includes(a));
    if (fromAttrs.length) return fromAttrs;
  }
  const out = [];
  for (const e of (Array.isArray(feat.effects) ? feat.effects : [])) {
    if (!e || e.type !== "abilityBonus") continue;
    if (Array.isArray(e.choicePool) && e.choicePool.length) {
      for (const a of e.choicePool) if (allAbs.includes(a) && !out.includes(a)) out.push(a);
    } else if (e.ability === "$choice") {
      return [...allAbs];
    } else if (allAbs.includes(e.ability) && !out.includes(e.ability)) {
      out.push(e.ability);
    }
  }
  if (!out.length && feat.abilityIncrease) {
    const raw = String(feat.abilityIncrease);
    if (/any|your choice/i.test(raw)) return [...allAbs];
    for (const a of allAbs) if (raw.includes(a)) out.push(a);
  }
  return out;
}

function checkCreatorMulticlassPrerequisites(draft) {
  const entries = creatorClassEntries(draft);
  if (entries.length <= 1) {
    return { met: true, isMulticlass: false, checks: [], unmet: [] };
  }
  const { scores } = creatorCumulativeAbilityScores(draft);
  const fakeProfile = { scores, baseScores: scores };
  const fakeSession = { ignorePrerequisites: draft && typeof draft.ignorePrerequisites === "boolean" ? draft.ignorePrerequisites : null };
  const checks = [];
  for (const e of entries) {
    checks.push(checkClassMulticlassPrerequisite(fakeProfile, fakeSession, e.record || e.name));
  }
  const unmet = checks.filter(c => !c.met);
  return { met: unmet.length === 0, isMulticlass: true, checks, unmet };
}

function creatorHpSummary(draft, previewChar = null) {
  const entries = creatorClassEntries(draft);
  const totalLevel = creatorTotalLevel(draft);
  const p = _ensureProgressionDraft(draft);
  const hpMode = p?.hpMode === "roll" ? "roll" : "fixed";
  const { scores } = creatorCumulativeAbilityScores(draft);
  const conMod = creatorAbilityModifier(scores.Constitution);

  if (!entries.length) {
    return {
      totalLevel: 1,
      hpMode,
      conMod,
      hpDice: 0,
      firstHpBase: 0,
      higherHpTotal: 0,
      conHpTotal: 0,
      featureHpTotal: 0,
      totalHp: 0,
      levelRows: [],
      hitDiceByDie: {}
    };
  }

  let hpDice = 0;
  let firstHpBase = 0;
  let higherHpTotal = 0;
  const levelRows = [];
  const dieCounts = {};

  for (const e of entries) {
    const hitDie = Number(e.record?.hitDie) || 8;
    const avgRoll = Math.floor(hitDie / 2) + 1;
    const dieKey = "d" + hitDie;
    dieCounts[dieKey] = (dieCounts[dieKey] || 0) + e.levels;

    for (let lvl = 1; lvl <= e.levels; lvl++) {
      const isL1 = e.isStarting && lvl === 1;
      const rollKey = e.name + ":" + lvl;
      if (isL1) {
        firstHpBase = Number(e.record?.firstHP) || hitDie;
        const eff = Math.max(firstHpBase, 1 - conMod);
        hpDice += eff;
        levelRows.push({
          key: rollKey,
          className: e.name,
          classLevel: lvl,
          hitDie,
          isStartingL1: true,
          rawDie: firstHpBase,
          effectiveDie: eff,
          netGain: Math.max(1, firstHpBase + conMod)
        });
      } else {
        const stored = p.hpRolls[rollKey];
        const rawDie = hpMode === "roll" && Number.isFinite(Number(stored))
          ? Math.max(1, Math.min(hitDie, Math.round(Number(stored))))
          : avgRoll;
        const eff = Math.max(rawDie, 1 - conMod);
        hpDice += eff;
        higherHpTotal += eff;
        levelRows.push({
          key: rollKey,
          className: e.name,
          classLevel: lvl,
          hitDie,
          avgRoll,
          isStartingL1: false,
          rawDie,
          effectiveDie: eff,
          netGain: Math.max(1, rawDie + conMod)
        });
      }
    }
  }

  // Sort hitDiceByDie largest die first (d12 -> d10 -> d8 -> d6)
  const hitDiceByDie = {};
  for (const dk of Object.keys(dieCounts).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))) {
    hitDiceByDie[dk] = dieCounts[dk];
  }

  const conHpTotal = conMod * totalLevel;
  const baseTotal = Math.max(totalLevel, hpDice + conHpTotal);
  let totalHp = baseTotal;
  let featureHpTotal = 0;
  if (previewChar) {
    totalHp = hitPointMaximum(previewChar.profile, previewChar.session);
    featureHpTotal = Math.max(0, totalHp - (hpDice + conHpTotal));
  } else {
    const sp = _crFindSpecies(draft?.species?.name);
    const spPerLvl = _speciesL1HpBonus(sp);
    featureHpTotal = spPerLvl * totalLevel;
    totalHp = Math.max(1, hpDice + conHpTotal + featureHpTotal);
  }

  const spForSpec = _crFindSpecies(draft?.species?.name);
  const spNameForSpec = (spForSpec && spForSpec.name && !previewChar && featureHpTotal > 0) ? spForSpec.name : "";
  const hpTerms = [
    { label: "Level 1 max", value: firstHpBase }
  ];
  if (higherHpTotal > 0) hpTerms.push({ label: "Higher levels", value: higherHpTotal });
  hpTerms.push({ label: "Constitution", value: conHpTotal, signed: true });
  if (featureHpTotal > 0) {
    hpTerms.push({
      label: spNameForSpec || "Features",
      value: featureHpTotal,
      signed: true,
      ...(spNameForSpec ? { source: { kind: "species", name: spNameForSpec } } : {})
    });
  }
  const termSum = firstHpBase + higherHpTotal + conHpTotal + featureHpTotal;
  if (totalHp !== termSum) {
    hpTerms.push({ label: "Minimum HP floor", value: totalHp - termSum, signed: true });
  }
  const hpRuleParts = ["Level 1 max"];
  if (higherHpTotal > 0) hpRuleParts.push("Higher levels");
  hpRuleParts.push("Constitution modifier × " + totalLevel);
  if (featureHpTotal > 0) hpRuleParts.push(spNameForSpec || "Features");
  const _hpSpecInput = {
    label: "Level " + totalLevel + " HP",
    rule: hpRuleParts.join(" + "),
    terms: hpTerms,
    total: totalHp + " HP"
  };
  const formulaSpec = typeof buildFormulaSpec === "function" ? buildFormulaSpec(_hpSpecInput) : _hpSpecInput;

  return {
    totalLevel,
    hpMode,
    conMod,
    hpDice,
    firstHpBase,
    higherHpTotal,
    conHpTotal,
    featureHpTotal,
    totalHp,
    levelRows,
    hitDiceByDie,
    formulaSpec
  };
}

function setCreatorLevelHpRoll(draft, className, classLevel, value) {
  if (!draft) return false;
  const cls = _crFindClass(className);
  if (!cls) return false;
  const hitDie = Number(cls.hitDie) || 8;
  const p = _ensureProgressionDraft(draft);
  const clamped = Math.max(1, Math.min(hitDie, Math.round(Number(value) || 1)));
  p.hpRolls[cls.name + ":" + classLevel] = clamped;
  return true;
}

function rollCreatorLevelHp(draft, className, classLevel, rng = Math.random) {
  const cls = _crFindClass(className);
  if (!cls) return null;
  const hitDie = Number(cls.hitDie) || 8;
  const rolled = Math.max(1, Math.min(hitDie, Math.floor(rng() * hitDie) + 1));
  setCreatorLevelHpRoll(draft, cls.name, classLevel, rolled);
  return rolled;
}

function rollCreatorAllHigherHp(draft, rng = Math.random) {
  if (!draft) return [];
  const p = _ensureProgressionDraft(draft);
  p.hpMode = "roll";
  const out = [];
  for (const e of creatorClassEntries(draft)) {
    const startLvl = e.isStarting ? 2 : 1;
    for (let lvl = startLvl; lvl <= e.levels; lvl++) {
      const rolled = rollCreatorLevelHp(draft, e.name, lvl, rng);
      out.push({ key: e.name + ":" + lvl, className: e.name, classLevel: lvl, rolled });
    }
  }
  return out;
}

function hasHalfHumanHeritageTable(sp) {
  return hasHalfHumanHeritageSpec(sp);
}

function resolveHalfHumanHeritage(sp, parentKey) {
  return resolveHalfHumanHeritageSpec(sp, parentKey);
}

function expandSpeciesAsiOptions(sp, halfHumanParent = "") {
  return expandSpeciesAsiOptionsSpec(sp, halfHumanParent);
}

function formatSpeciesAsiSummary(sp, halfHumanParent = "") {
  return formatSpeciesAsiSpecSummary(sp, halfHumanParent);
}

function resolveSpeciesAsiBonuses(draft) {
  const sp = _crFindSpecies(draft?.species?.name);
  const bonuses = Object.fromEntries(_crAbilitiesList().map(a => [a, 0]));
  if (!sp) return { bonuses, complete: false, remaining: 0, option: null };
  const res = resolveSpeciesAsiAllocation(sp, {
    halfHumanParent: draft?.species?.halfHumanParent || "",
    optionIndex: draft?.species?.asiOptionIndex,
    picks: draft?.species?.asiPicks
  });
  return {
    bonuses: res.bonuses,
    complete: res.complete,
    remaining: res.remaining,
    option: res.option
  };
}

function speciesChoiceRequiredAtLevel(sp, level = 1) {
  return Boolean(
    sp &&
    sp.choiceSpec &&
    Array.isArray(sp.choiceSpec.options) &&
    sp.choiceSpec.options.length > 0 &&
    (Number(sp.choiceSpec.minLevel) || 1) <= Math.max(1, Number(level) || 1)
  );
}

function speciesChoiceRequiredAtL1(sp) {
  return speciesChoiceRequiredAtLevel(sp, 1);
}

function creatorSpeciesTraitSpecs(sp, speciesChoice = "") {
  if (!sp) return [];
  if (typeof speciesTraitChoiceSpecs === "function") {
    return speciesTraitChoiceSpecs(sp, { speciesChoice: speciesChoice || "" });
  }
  return Array.isArray(sp.choiceSpecs)
    ? sp.choiceSpecs.filter(raw => !raw.whenSpeciesChoice || speciesChoice === raw.whenSpeciesChoice)
    : [];
}

function _creatorKnownLanguagesList(draft, opts = null) {
  if (!draft) return [];
  const known = [];
  const seen = new Set();
  const add = v => {
    const clean = String(v || "").trim();
    const key = _crNorm(clean);
    if (!key || seen.has(key)) return;
    seen.add(key);
    known.push(clean);
  };
  const sp = _crFindSpecies(draft?.species?.name);
  if (sp) {
    if (hasHalfHumanHeritageTable(sp) && draft?.species?.halfHumanParent) {
      const hh = resolveHalfHumanHeritage(sp, draft.species.halfHumanParent);
      for (const l of (hh?.languages || [])) add(l);
    } else if (sp.language) {
      const rawLang = String(sp.language).trim();
      const parts = /\bvia\b/i.test(rawLang) ? [rawLang] : rawLang.split(/,| and /i);
      for (const part of parts) {
        const clean = part.trim();
        if (clean && !/choice|additional|extra|one other/i.test(clean)) add(clean);
      }
    }
    if (!hasHalfHumanHeritageTable(sp) && /\bgalactic basic\b/i.test(String(sp.languagesText || ""))) {
      add("Galactic Basic");
    }
    if (Array.isArray(sp.effects)) {
      for (const eff of sp.effects) {
        if (eff?.type === "proficiency" && eff.kind === "language" && eff.target) add(eff.target);
      }
    }
    const specs = creatorSpeciesTraitSpecs(sp, draft?.species?.speciesChoice || "");
    const tChoices = draft?.species?.traitChoices || {};
    for (const spSpec of specs) {
      if (spSpec.kind !== "languages") continue;
      if (opts?.excludeSpeciesTrait && spSpec.traitName === opts.excludeSpeciesTrait) continue;
      const picked = Array.isArray(tChoices[spSpec.traitName]) ? tChoices[spSpec.traitName] : [];
      for (const p of picked) add(p);
    }
  }
  if (opts?.includeBackground && draft?.background) {
    const bgSt = draft.background;
    if (bgSt.isCustom) {
      for (const slot of (bgSt.customProfSlots || [])) {
        if (slot && slot.kind === "language" && slot.value) add(slot.value);
      }
    } else if (bgSt.name) {
      const bg = _crFindBackground(bgSt.name);
      if (bg) {
        const fixed = backgroundFixedGrants(bg);
        const fLangSwaps = bgSt.fixedLanguageSwaps || {};
        const fToolSwaps = bgSt.fixedToolSwaps || {};
        const sSwaps = bgSt.slotSwaps || {};
        for (const l of fixed.languages) {
          if (fLangSwaps[l]?.value) continue;
          add(l);
        }
        for (const [orig, rep] of Object.entries(bgSt.fixedLanguageReplacements || {})) {
          if (opts?.excludeBgReplacement && orig === opts.excludeBgReplacement) continue;
          if (fLangSwaps[orig]?.value) continue;
          if (rep) add(rep);
        }
        for (const sw of Object.values(fLangSwaps)) {
          if (sw && sw.kind === "language" && sw.value) add(sw.value);
        }
        for (const sw of Object.values(fToolSwaps)) {
          if (sw && sw.kind === "language" && sw.value) add(sw.value);
        }
        for (const [slotKey, swRaw] of Object.entries(sSwaps)) {
          if (opts?.excludeBgSlot && slotKey === opts.excludeBgSlot) continue;
          const entries = Array.isArray(swRaw) ? swRaw : (swRaw?.value ? [swRaw] : []);
          for (const sw of entries) {
            if (sw && sw.kind === "language" && sw.value) add(sw.value);
          }
        }
        for (const [slotKey, arr] of Object.entries(bgSt.selectedLanguages || {})) {
          if (opts?.excludeBgSlot && slotKey === opts.excludeBgSlot) continue;
          if (Array.isArray(arr)) for (const l of arr) add(l);
        }
      }
    }
  }
  return known;
}

function creatorChoiceOptionsForSpec(spec, draft = null, currentPick = null) {
  if (!spec) return [];
  const kind = String(spec.kind || "");
  if (kind === "languages" || kind === "language") {
    const basePool = Array.isArray(spec.options) && spec.options.length ? [...spec.options] : _crAllLanguagesList();
    if (typeof resolveSelectableLanguages === "function") {
      const extraKnown = draft
        ? _creatorKnownLanguagesList(draft, {
            includeBackground: !spec._fromSpeciesTrait,
            excludeSpeciesTrait: spec._fromSpeciesTrait ? spec.traitName : ""
          })
        : [];
      return resolveSelectableLanguages(null, null, currentPick, { basePool, extraKnown });
    }
    return basePool;
  }
  if (Array.isArray(spec.options) && spec.options.length) return [...spec.options];
  if (kind === "skills" || kind === "explicitSkills") return _crAllSkillsList();
  if (kind === "intSkills") {
    if (typeof skills === "object" && skills) {
      return Object.entries(skills).filter(([, ab]) => ab === "Intelligence").map(([k]) => k).sort();
    }
    return ["Investigation", "Lore", "Nature", "Technology"];
  }
  if (kind === "mentalSkills") {
    if (typeof skills === "object" && skills) {
      return Object.entries(skills).filter(([, ab]) => ["Intelligence", "Wisdom", "Charisma"].includes(ab)).map(([k]) => k).sort();
    }
    return ["Animal Handling", "Deception", "Insight", "Intimidation", "Investigation", "Lore", "Medicine", "Nature", "Perception", "Performance", "Persuasion", "Survival", "Technology"];
  }
  if (kind === "allTools" || kind === "tool" || kind === "explicitTools") return _crAllToolsList();
  if (kind === "specialistKit") return typeof SW5E_SPECIALIST_KITS !== "undefined" ? [...SW5E_SPECIALIST_KITS] : _crAllToolsList();
  if (kind === "artisanImplements") return typeof SW5E_ARTISAN_IMPLEMENTS !== "undefined" ? [...SW5E_ARTISAN_IMPLEMENTS] : _crAllToolsList();
  if (kind === "musicalInstrument") return typeof SW5E_MUSICAL_INSTRUMENTS !== "undefined" ? [...SW5E_MUSICAL_INSTRUMENTS] : _crAllToolsList();
  if (kind === "gamingSet") return typeof SW5E_GAMING_SETS !== "undefined" ? [...SW5E_GAMING_SETS] : _crAllToolsList();
  if (kind === "skillsOrTools") {
    return [...new Set([..._crAllSkillsList(), ..._crAllToolsList()])].sort((a, b) => a.localeCompare(b));
  }
  if (kind === "proficientSkillsOrTools") {
    const profs = [];
    const add = v => {
      const clean = String(v || "").trim();
      if (clean && !profs.some(x => _crNorm(x) === _crNorm(clean))) profs.push(clean);
    };
    if (draft) {
      for (const sk of creatorStep1And2GrantedSkills(draft).keys()) add(sk);
      for (const t of creatorStep1And2GrantedTools(draft).values()) add(t.name);
      const bg = _crFindBackground(draft?.background?.name);
      if (bg) {
        for (const sk of (draft.background?.skills || [])) if (Array.isArray(bg.skills) && bg.skills.includes(sk)) add(sk);
        for (const rep of Object.values(draft.background?.skillReplacements || {})) add(rep);
        const fixed = backgroundFixedGrants(bg);
        for (const tl of fixed.tools) add(tl);
        for (const rep of Object.values(draft.background?.fixedToolReplacements || {})) add(rep);
        for (const arr of Object.values(draft.background?.selectedTools || {})) {
          if (Array.isArray(arr)) for (const tl of arr) add(tl);
        }
      }
    }
    return profs.length
      ? profs.sort((a, b) => a.localeCompare(b))
      : [...new Set([..._crAllSkillsList(), ..._crAllToolsList()])].sort((a, b) => a.localeCompare(b));
  }
  if (kind === "lightsaberForms" || kind === "lightsaberForm") {
    return _crLightsaberFormsCatalog().map(x => x.name).filter(Boolean);
  }
  if (kind === "fightingStyle" || kind === "fightingStyles") {
    return _crFightingStylesCatalog().map(x => x.name).filter(Boolean);
  }
  if (kind === "exoticWeapons") {
    return [...new Set(
      _crEquipmentCatalog()
        .filter(e => e && e.category === "Weapon" && /exotic/i.test(e.classification || ""))
        .map(e => e.name)
        .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));
  }
  if (kind === "deployment") {
    return ["Coordinator", "Gunner", "Mechanic", "Operator", "Pilot"];
  }
  if (kind === "companion") {
    return typeof SW5E_COMPANION_NATURES !== "undefined" ? [...SW5E_COMPANION_NATURES] : ["Beast", "Droid", "Humanoid", "Tracker Droid", "Turret"];
  }
  if (["allWeapons", "weapon", "blastersOrVibro", "lightBlastersOrVibro", "martialVibro", "vibro", "blasters"].includes(kind)) {
    const allWep = _crEquipmentCatalog().filter(e => e && e.category === "Weapon");
    let pool = allWep;
    if (kind === "blastersOrVibro") {
      pool = allWep.filter(e => /^(simple|martial)\s*(blaster|vibro)/i.test(e.classification || ""));
    } else if (kind === "lightBlastersOrVibro") {
      pool = allWep.filter(e => {
        if (!/^(simple|martial)\s*(blaster|vibro)/i.test(e.classification || "")) return false;
        const wp = weaponPropertyProfile(e.properties);
        return !wp.heavy && !wp.strengthMin;
      });
    } else if (kind === "martialVibro") {
      pool = allWep.filter(e => /martial\s*vibro/i.test(e.classification || ""));
    } else if (kind === "vibro") {
      pool = allWep.filter(e => /^(simple|martial)\s*vibro/i.test(e.classification || ""));
    } else if (kind === "blasters") {
      pool = allWep.filter(e => /^(simple|martial)\s*blaster/i.test(e.classification || ""));
    }
    return [...new Set(pool.map(e => e.name).filter(Boolean))].sort();
  }
  if (typeof choiceOptionsForKind === "function" && kind) {
    const list = choiceOptionsForKind(kind);
    if (Array.isArray(list) && list.length) return list;
  }
  return [];
}

function creatorSpeciesGrantedSkills(draft) {
  const out = new Set();
  const sp = _crFindSpecies(draft?.species?.name);
  if (!sp) return out;
  if (Array.isArray(sp.skills)) {
    for (const sk of sp.skills) {
      if (sk) out.add(sk);
    }
  }
  if (Array.isArray(sp.effects)) {
    for (const eff of sp.effects) {
      if (eff?.type === "proficiency" && eff.kind === "skill" && eff.target) {
        out.add(eff.target);
      }
    }
  }
  const specs = creatorSpeciesTraitSpecs(sp, draft?.species?.speciesChoice || "");
  const tChoices = draft?.species?.traitChoices || {};
  for (const spec of specs) {
    if (!/skill/i.test(String(spec.kind || ""))) continue;
    const picked = Array.isArray(tChoices[spec.traitName]) ? tChoices[spec.traitName] : [];
    for (const p of picked) {
      if (p) out.add(p);
    }
  }
  return out;
}

function classSkillPool(cls) {
  if (!cls) return { count: 0, pool: [] };
  const count = Math.max(0, Number(cls.numSkillChoices) || 0);
  const raw = Array.isArray(cls.skillChoicesList) ? cls.skillChoicesList : [];
  if (raw.some(s => _crNorm(s) === "any")) {
    return { count, pool: _crAllSkillsList() };
  }
  const canonicalSkills = _crAllSkillsList();
  const pool = [];
  for (const item of raw) {
    const match = canonicalSkills.find(k => _crNorm(k) === _crNorm(item)) || String(item || "").trim();
    if (match && !pool.includes(match)) pool.push(match);
  }
  return { count, pool };
}

function classPrimaryAbilities(cls) {
  if (!cls) return [];
  const out = [];
  const push = ab => {
    if (ab && !out.includes(ab)) out.push(ab);
  };
  if (Array.isArray(cls.savingThrows)) {
    for (const s of cls.savingThrows) push(s);
  }
  const ct = _crNorm(cls.casterType);
  if (ct === "force") {
    push("Wisdom");
    push("Charisma");
  } else if (ct === "tech") {
    push("Intelligence");
  }
  return out;
}

function classL1SummaryFacts(cls) {
  if (!cls) return [];
  const l1 = cls.levelChanges?.["1"] || {};
  const facts = [
    ["Hit Die", "d" + (cls.hitDie || 8)],
    ["Level 1 HP", (cls.firstHP || cls.hitDie || 8) + " + Constitution modifier"],
    ["Proficiency Bonus", "+2"],
    ["Saving Throws", (cls.savingThrows || []).join(", ") || "None"],
    ["Armor", (cls.armorProficiencies || []).join(", ") || "None"],
    ["Weapons", (cls.weaponProficiencies || []).join(", ") || "None"],
    ["Tools", (cls.toolProficienciesList || []).join(", ") || "None"]
  ];
  const extras = [];
  const castKeys = [
    "Force Powers Known", "Force Points", "Tech Powers Known", "Tech Points",
    "Max Power Level", "Superiority Dice Quantity", "Superiority Dice Size",
    "Maneuvers Known", "Rages", "Rage Damage", "Sneak Attack", "Martial Arts",
    "Potent Aptitude", "Ranger's Quarry"
  ];
  for (const key of castKeys) {
    const val = l1[key];
    if (val && val !== "—" && val !== "-" && val !== "0") {
      extras.push(key + ": " + val);
    }
  }
  if (extras.length) {
    facts.push(["Level 1 Scaling", extras.join(" · ")]);
  }
  return facts;
}

function classL1FixedTools(cls) {
  if (!cls) return [];
  if (typeof startingClassToolChoiceSpec === "function") {
    const spec = startingClassToolChoiceSpec(cls);
    if (spec && Array.isArray(spec.fixedTools)) return [...spec.fixedTools];
  }
  const rawList = Array.isArray(cls.toolProficienciesList) ? cls.toolProficienciesList : [];
  const allToolsNorm = new Set(_crAllToolsList().map(_crNorm));
  const out = [];
  for (const entry of rawList) {
    const clean = String(entry || "").trim();
    if (clean && allToolsNorm.has(_crNorm(clean)) && !out.some(x => _crNorm(x) === _crNorm(clean))) {
      out.push(clean);
    }
  }
  return out;
}

function classL1ToolChoiceSpec(cls) {
  if (!cls) return null;
  let shared = typeof startingClassToolChoiceSpec === "function" ? startingClassToolChoiceSpec(cls) : null;
  if (!shared && typeof startingClassToolChoiceSpec !== "function") {
    const rawList = Array.isArray(cls.toolProficienciesList) ? cls.toolProficienciesList : [];
    const fixedTools = classL1FixedTools(cls);
    for (const entry of rawList) {
      const low = _crNorm(entry);
      if (low.includes("specialist's kit")) { shared = { kind: "specialistKit", fixedTools }; break; }
      if (low === "any one" || low === "one of your choice") { shared = { kind: "allTools", fixedTools }; break; }
    }
  }
  if (!shared) return null;
  const fixedNorm = new Set((shared.fixedTools || []).map(_crNorm));
  const rawOpts = shared.kind === "specialistKit"
    ? (typeof SW5E_SPECIALIST_KITS !== "undefined" ? [...SW5E_SPECIALIST_KITS] : creatorChoiceOptionsForSpec({ kind: "specialistKit" }))
    : (typeof SW5E_ALL_TOOLS !== "undefined" ? [...SW5E_ALL_TOOLS] : creatorChoiceOptionsForSpec({ kind: "allTools" }));
  return {
    label: shared.kind === "specialistKit"
      ? "Starting Tool Proficiency — 1 Specialist's Kit"
      : "Starting Tool Proficiency — 1 Tool of Your Choice",
    kind: shared.kind,
    options: rawOpts.filter(o => !fixedNorm.has(_crNorm(o)))
  };
}

// ── Step 3: Pure Ability Score Rules & Helpers (Null-Safe, Zero DOM) ─────────

function _ensureAbilitiesDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  if (!draft.abilities || typeof draft.abilities !== "object") {
    draft.abilities = createEmptyCreatorDraft().abilities;
  }
  const ab = draft.abilities;
  if (!CREATOR_ABILITY_MODES.some(m => m.id === ab.mode)) ab.mode = "pointBuy";
  if (!ab.pointBuy || typeof ab.pointBuy !== "object") {
    ab.pointBuy = Object.fromEntries(_crAbilitiesList().map(a => [a, CREATOR_POINT_BUY_MIN]));
  }
  if (!ab.standardArray || typeof ab.standardArray !== "object") {
    ab.standardArray = Object.fromEntries(_crAbilitiesList().map(a => [a, null]));
  }
  if (!ab.manual || typeof ab.manual !== "object") {
    ab.manual = Object.fromEntries(_crAbilitiesList().map(a => [a, 10]));
  }
  if (!Array.isArray(ab.rolledPool)) ab.rolledPool = [];
  return ab;
}

function creatorAbilityModifier(score) {
  const n = Number(score);
  if (!Number.isFinite(n)) return 0;
  return Math.floor((n - 10) / 2);
}

function creatorFormatSigned(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "+0";
  return v < 0 ? "\u2212" + Math.abs(v) : "+" + v;
}

function pointBuyScoreCost(score) {
  const n = Number(score);
  if (!Number.isInteger(n)) return null;
  return Object.prototype.hasOwnProperty.call(CREATOR_POINT_BUY_COSTS, n)
    ? CREATOR_POINT_BUY_COSTS[n]
    : null;
}

function pointBuyStats(scores) {
  const allAbs = _crAbilitiesList();
  let spent = 0;
  const invalidAbilities = [];
  for (const ab of allAbs) {
    const val = scores && typeof scores === "object" ? scores[ab] : null;
    const cost = pointBuyScoreCost(val);
    if (cost === null) {
      invalidAbilities.push(ab);
    } else {
      spent += cost;
    }
  }
  const remaining = CREATOR_POINT_BUY_BUDGET - spent;
  const overBudget = spent > CREATOR_POINT_BUY_BUDGET;
  return {
    spent,
    remaining,
    budget: CREATOR_POINT_BUY_BUDGET,
    overBudget,
    invalidAbilities,
    valid: invalidAbilities.length === 0 && !overBudget
  };
}

function adjustPointBuyScore(draft, ability, delta) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState || !_crAbilitiesList().includes(ability)) return false;
  const step = Number(delta);
  if (!Number.isInteger(step) || step === 0) return false;
  const cur = Number(abState.pointBuy[ability]);
  const baseCur = Number.isInteger(cur) ? cur : CREATOR_POINT_BUY_MIN;
  const next = baseCur + step;
  if (next < CREATOR_POINT_BUY_MIN || next > CREATOR_POINT_BUY_MAX) return false;
  const curCost = pointBuyScoreCost(baseCur);
  const nextCost = pointBuyScoreCost(next);
  if (curCost === null || nextCost === null) return false;
  const stats = pointBuyStats(abState.pointBuy);
  if (!stats.valid && step > 0) return false;
  const nextSpent = stats.spent - curCost + nextCost;
  if (step > 0 && nextSpent > CREATOR_POINT_BUY_BUDGET) return false;
  abState.pointBuy[ability] = next;
  return true;
}

function standardArrayStats(scores) {
  const allAbs = _crAbilitiesList();
  const usedCounts = new Map();
  const invalidAbilities = [];
  let assignedCount = 0;
  for (const ab of allAbs) {
    const raw = scores && typeof scores === "object" ? scores[ab] : null;
    if (raw === null || raw === undefined || raw === "") continue;
    const n = Number(raw);
    if (!CREATOR_STANDARD_ARRAY.includes(n)) {
      invalidAbilities.push(ab);
    } else {
      assignedCount++;
      usedCounts.set(n, (usedCounts.get(n) || 0) + 1);
    }
  }
  const duplicates = [];
  for (const [val, cnt] of usedCounts.entries()) {
    if (cnt > 1) duplicates.push(val);
  }
  const unassigned = CREATOR_STANDARD_ARRAY.filter(v => !usedCounts.has(v));
  return {
    assignedCount,
    unassigned,
    duplicates,
    invalidAbilities,
    valid: invalidAbilities.length === 0 && duplicates.length === 0,
    complete: invalidAbilities.length === 0 && duplicates.length === 0 && unassigned.length === 0
  };
}

function assignStandardArrayScore(draft, ability, value) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState || !_crAbilitiesList().includes(ability)) return false;
  if (value === null || value === undefined || value === "") {
    abState.standardArray[ability] = null;
    return true;
  }
  const n = Number(value);
  if (!CREATOR_STANDARD_ARRAY.includes(n)) return false;
  const prev = abState.standardArray[ability];
  if (prev === n) return true;
  // Clean swap if another ability currently holds this standard array value
  for (const other of _crAbilitiesList()) {
    if (other !== ability && abState.standardArray[other] === n) {
      abState.standardArray[other] = prev !== undefined ? prev : null;
    }
  }
  abState.standardArray[ability] = n;
  return true;
}

function setManualAbilityScore(draft, ability, value) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState || !_crAbilitiesList().includes(ability)) return false;
  const n = Number(value);
  if (!Number.isInteger(n) || n < CREATOR_MANUAL_MIN || n > CREATOR_MANUAL_MAX) return false;
  abState.manual[ability] = n;
  if (Array.isArray(abState.rolledPool) && abState.rolledPool.length) {
    abState.rolledPool = abState.rolledPool.filter(r => !(r && r.ability === ability && r.total !== n));
  }
  return true;
}

function roll4d6DropLowest(rng = Math.random) {
  const fn = typeof rng === "function" ? rng : Math.random;
  const dice = [];
  for (let i = 0; i < 4; i++) {
    const r = Math.min(6, Math.max(1, Math.floor(fn() * 6) + 1));
    dice.push(r);
  }
  const sorted = [...dice].sort((a, b) => b - a);
  const kept = sorted.slice(0, 3);
  const dropped = sorted[3];
  const total = kept[0] + kept[1] + kept[2];
  return { total, dice: sorted, kept, dropped };
}

function rollSixAbilityScores(rng = Math.random) {
  const rolls = [];
  for (let i = 0; i < 6; i++) {
    rolls.push(roll4d6DropLowest(rng));
  }
  return rolls;
}

function applyRolledSixToManual(draft, rng = Math.random) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState) return [];
  const rolls = rollSixAbilityScores(rng);
  const allAbs = _crAbilitiesList();
  abState.rolledPool = rolls.map((r, idx) => ({
    ability: allAbs[idx],
    total: r.total,
    dice: r.dice,
    kept: r.kept,
    dropped: r.dropped
  }));
  for (let i = 0; i < allAbs.length; i++) {
    abState.manual[allAbs[i]] = rolls[i].total;
  }
  return abState.rolledPool;
}

function rollSingleManualAbility(draft, ability, rng = Math.random) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState || !_crAbilitiesList().includes(ability)) return null;
  const roll = roll4d6DropLowest(rng);
  abState.manual[ability] = roll.total;
  const entry = { ability, total: roll.total, dice: roll.dice, kept: roll.kept, dropped: roll.dropped };
  const idx = abState.rolledPool.findIndex(r => r && r.ability === ability);
  if (idx >= 0) abState.rolledPool[idx] = entry;
  else abState.rolledPool.push(entry);
  return entry;
}

function resetCreatorAbilities(draft, modeOverride) {
  const abState = _ensureAbilitiesDraft(draft);
  if (!abState) return false;
  const mode = modeOverride || abState.mode;
  const allAbs = _crAbilitiesList();
  if (mode === "pointBuy") {
    abState.pointBuy = Object.fromEntries(allAbs.map(a => [a, CREATOR_POINT_BUY_MIN]));
    return true;
  }
  if (mode === "standardArray") {
    abState.standardArray = Object.fromEntries(allAbs.map(a => [a, null]));
    return true;
  }
  if (mode === "manual") {
    abState.manual = Object.fromEntries(allAbs.map(a => [a, 10]));
    abState.rolledPool = [];
    return true;
  }
  return false;
}

function _speciesL1HpBonus(sp) {
  if (!sp || !Array.isArray(sp.effects)) return 0;
  let bonus = 0;
  for (const e of sp.effects) {
    if (!e || e.type !== "hpMod" || e.when) continue;
    if (Number.isFinite(e.perLevel)) bonus += e.perLevel;
    if (Number.isFinite(e.flat)) bonus += e.flat;
  }
  return bonus;
}

function creatorAbilityBreakdown(draft) {
  const abState = _ensureAbilitiesDraft(draft);
  const allAbs = _crAbilitiesList();
  const mode = abState ? abState.mode : "pointBuy";
  const baseMap = abState ? (abState[mode] || {}) : {};
  const asiRes = resolveSpeciesAsiBonuses(draft);
  const cls = _crFindClass(draft?.classL1?.name);
  const primaryHints = classPrimaryAbilities(cls);
  const rows = [];
  const overCapAbilities = [];

  for (const ab of allAbs) {
    const rawBase = baseMap[ab];
    const hasBase = rawBase !== null && rawBase !== undefined && rawBase !== "" && Number.isFinite(Number(rawBase));
    const base = hasBase ? Number(rawBase) : null;
    const speciesBonus = Number(asiRes.bonuses[ab]) || 0;
    const rawTotal = hasBase ? base + speciesBonus : null;
    const capped = rawTotal !== null && rawTotal > CREATOR_ABILITY_CAP;
    const overCapBy = capped ? rawTotal - CREATOR_ABILITY_CAP : 0;
    const total = rawTotal !== null ? Math.min(CREATOR_ABILITY_CAP, rawTotal) : null;
    const mod = total !== null ? creatorAbilityModifier(total) : null;
    if (capped) overCapAbilities.push(ab);
    rows.push({
      ability: ab,
      shortLabel: _CREATOR_ABILITY_SHORT[ab] || ab.slice(0, 3).toUpperCase(),
      base,
      speciesBonus,
      rawTotal,
      total,
      capped,
      overCapBy,
      modifier: mod,
      modifierText: mod !== null ? creatorFormatSigned(mod) : "—",
      isPrimaryHint: primaryHints.includes(ab)
    });
  }

  const sp = _crFindSpecies(draft?.species?.name);
  const speciesHpBonus = _speciesL1HpBonus(sp);
  const conRow = rows.find(r => r.ability === "Constitution");
  const conMod = conRow && conRow.modifier !== null ? conRow.modifier : null;
  let level1Hp = null;
  if (cls) {
    const hitDie = Number(cls.hitDie) || 8;
    const firstHpBase = Number(cls.firstHP) || hitDie;
    const hpTotal = conMod !== null ? Math.max(1, firstHpBase + conMod + speciesHpBonus) : null;
    level1Hp = {
      className: cls.name,
      hitDie,
      firstHpBase,
      conMod,
      speciesHpBonus,
      speciesName: speciesHpBonus > 0 && sp ? sp.name : "",
      total: hpTotal
    };
  }

  return {
    mode,
    rows,
    anyOverCap: overCapAbilities.length > 0,
    overCapAbilities,
    speciesAsi: asiRes,
    primaryHints,
    level1Hp,
    pointBuy: mode === "pointBuy" ? pointBuyStats(abState?.pointBuy || null) : null,
    standardArray: mode === "standardArray" ? standardArrayStats(abState?.standardArray || null) : null
  };
}

// ── Step 4: Pure Background, Overlap, Feat & Equipment Helpers (Null-Safe, Zero DOM) ──

function _ensureBackgroundDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  if (!draft.background || typeof draft.background !== "object") {
    draft.background = createEmptyCreatorDraft().background;
  }
  const bg = draft.background;
  if (typeof bg.name !== "string") bg.name = "";
  bg.isCustom = Boolean(bg.isCustom);
  if (typeof bg.customName !== "string") bg.customName = "";
  if (bg.customFeatureMode !== "custom") bg.customFeatureMode = "borrow";
  if (typeof bg.customFeatureSourceBg !== "string") bg.customFeatureSourceBg = "";
  if (typeof bg.customFeatureName !== "string") bg.customFeatureName = "";
  if (typeof bg.customFeatureText !== "string") bg.customFeatureText = "";
  if (!Array.isArray(bg.customProfSlots)) bg.customProfSlots = [];
  if (typeof bg.customEquipSourceBg !== "string") bg.customEquipSourceBg = "";
  if (typeof bg.customEquipText !== "string") bg.customEquipText = "";
  if (!Number.isFinite(Number(bg.customEquipCredits)) || Number(bg.customEquipCredits) < 0) bg.customEquipCredits = 0;
  if (!Array.isArray(bg.skills)) bg.skills = [];
  if (!bg.skillReplacements || typeof bg.skillReplacements !== "object") bg.skillReplacements = {};
  if (!bg.skillSwaps || typeof bg.skillSwaps !== "object") bg.skillSwaps = {};
  if (!bg.slotSwaps || typeof bg.slotSwaps !== "object") bg.slotSwaps = {};
  if (!bg.fixedToolSwaps || typeof bg.fixedToolSwaps !== "object") bg.fixedToolSwaps = {};
  if (!bg.fixedLanguageSwaps || typeof bg.fixedLanguageSwaps !== "object") bg.fixedLanguageSwaps = {};
  if (!bg.selectedTools || typeof bg.selectedTools !== "object") bg.selectedTools = {};
  if (!bg.fixedToolReplacements || typeof bg.fixedToolReplacements !== "object") bg.fixedToolReplacements = {};
  if (!bg.fixedLanguageReplacements || typeof bg.fixedLanguageReplacements !== "object") bg.fixedLanguageReplacements = {};
  if (!bg.selectedLanguages || typeof bg.selectedLanguages !== "object") bg.selectedLanguages = {};
  if (typeof bg.featName !== "string") bg.featName = "";
  if (typeof bg.featAbilityChoice !== "string") bg.featAbilityChoice = "";
  if (typeof bg.featChoice !== "string") bg.featChoice = "";
  if (!Array.isArray(bg.featMultiChoice)) bg.featMultiChoice = [];
  if (bg.featPoolMode !== "all") bg.featPoolMode = "table";
  if (bg.equipmentMode !== "wealth") bg.equipmentMode = "pack";
  if (bg.rolledWealthCredits !== null && !Number.isFinite(Number(bg.rolledWealthCredits))) bg.rolledWealthCredits = null;
  if (!Array.isArray(bg.rolledWealthDice)) bg.rolledWealthDice = [];
  return bg;
}

function creatorStep1And2GrantedSkills(draft) {
  const map = new Map();
  const spSkills = creatorSpeciesGrantedSkills(draft);
  for (const sk of spSkills) {
    if (sk) map.set(sk, "Species");
  }
  const clsSkills = Array.isArray(draft?.classL1?.skills) ? draft.classL1.skills : [];
  for (const sk of clsSkills) {
    if (!sk) continue;
    map.set(sk, map.has(sk) ? "Species & Class" : "Class");
  }
  return map;
}

function creatorStep1And2GrantedTools(draft) {
  const map = new Map(); // norm -> { name, source }
  const add = (toolName, source) => {
    const clean = String(toolName || "").trim();
    const key = _crNorm(clean);
    if (!key) return;
    if (map.has(key)) {
      const prev = map.get(key);
      if (!prev.source.includes(source)) prev.source = prev.source + " & " + source;
    } else {
      map.set(key, { name: clean, source });
    }
  };
  const sp = _crFindSpecies(draft?.species?.name);
  if (sp) {
    if (Array.isArray(sp.effects)) {
      for (const eff of sp.effects) {
        if (eff?.type === "proficiency" && eff.kind === "tool" && eff.target) {
          add(eff.target, "Species");
        }
      }
    }
    const specs = creatorSpeciesTraitSpecs(sp, draft?.species?.speciesChoice || "");
    const tChoices = draft?.species?.traitChoices || {};
    const toolKinds = new Set(["artisanImplements", "gamingSet", "musicalInstrument", "specialistKit", "allTools", "tool", "explicitTools"]);
    for (const spec of specs) {
      if (!toolKinds.has(spec.kind)) continue;
      const picked = Array.isArray(tChoices[spec.traitName]) ? tChoices[spec.traitName] : [];
      for (const p of picked) add(p, "Species");
    }
  }
  const cls = _crFindClass(draft?.classL1?.name);
  if (cls && Array.isArray(cls.toolProficienciesList)) {
    const allToolsNorm = new Set(_crAllToolsList().map(_crNorm));
    for (const t of cls.toolProficienciesList) {
      if (allToolsNorm.has(_crNorm(t))) add(t, "Class");
    }
  }
  if (draft?.classL1?.toolChoice) {
    add(draft.classL1.toolChoice, "Class");
  }
  return map;
}

function creatorStep1And2GrantedLanguages(draft) {
  const map = new Map(); // norm -> { name, source }
  const add = (langName, source) => {
    const clean = String(langName || "").trim();
    const key = _crNorm(clean);
    if (!key) return;
    if (!map.has(key)) map.set(key, { name: clean, source });
  };
  const sp = _crFindSpecies(draft?.species?.name);
  if (sp) {
    if (hasHalfHumanHeritageTable(sp) && draft?.species?.halfHumanParent) {
      const hh = resolveHalfHumanHeritage(sp, draft.species.halfHumanParent);
      for (const l of (hh?.languages || [])) add(l, "Species");
    } else if (sp.language) {
      const rawLang = String(sp.language).trim();
      const parts = /\bvia\b/i.test(rawLang) ? [rawLang] : rawLang.split(/,| and /i);
      for (const part of parts) {
        const clean = part.trim();
        if (clean && !/choice|additional|extra|one other/i.test(clean)) add(clean, "Species");
      }
    }
    if (!hasHalfHumanHeritageTable(sp) && /\bgalactic basic\b/i.test(String(sp.languagesText || ""))) {
      add("Galactic Basic", "Species");
    }
    if (Array.isArray(sp.effects)) {
      for (const eff of sp.effects) {
        if (eff?.type === "proficiency" && eff.kind === "language" && eff.target) {
          add(eff.target, "Species");
        }
      }
    }
    const specs = creatorSpeciesTraitSpecs(sp, draft?.species?.speciesChoice || "");
    const tChoices = draft?.species?.traitChoices || {};
    for (const spec of specs) {
      if (spec.kind !== "languages") continue;
      const picked = Array.isArray(tChoices[spec.traitName]) ? tChoices[spec.traitName] : [];
      for (const p of picked) add(p, "Species");
    }
  }
  return map;
}

function backgroundFixedGrants(bg) {
  const tools = [];
  const languages = [];
  if (!bg || !Array.isArray(bg.effects)) return { tools, languages };
  for (const eff of bg.effects) {
    if (eff?.type !== "proficiency" || !eff.target) continue;
    if (eff.kind === "tool" && !tools.some(t => _crNorm(t) === _crNorm(eff.target))) {
      tools.push(eff.target);
    } else if (eff.kind === "language" && !languages.some(l => _crNorm(l) === _crNorm(eff.target))) {
      languages.push(eff.target);
    }
  }
  return { tools, languages };
}

function creatorBackgroundChoiceSpecs(bg) {
  if (!bg) return [];
  const rawSpecs = typeof backgroundChoiceSpecs === "function"
    ? backgroundChoiceSpecs(bg)
    : (Array.isArray(bg.choiceSpecs) ? bg.choiceSpecs.map(s => ({ ...s })) : []);
  const eqCat = _crEquipmentCatalog();
  const groupMap = {
    artisanImplements: typeof SW5E_ARTISAN_IMPLEMENTS !== "undefined" ? SW5E_ARTISAN_IMPLEMENTS : eqCat.filter(e => e.category === "Tool").map(e => e.name),
    gamingSet: typeof SW5E_GAMING_SETS !== "undefined" ? SW5E_GAMING_SETS : eqCat.filter(e => e.category === "GamingSet").map(e => e.name),
    musicalInstrument: typeof SW5E_MUSICAL_INSTRUMENTS !== "undefined" ? SW5E_MUSICAL_INSTRUMENTS : eqCat.filter(e => e.category === "MusicalInstrument").map(e => e.name),
    specialistKit: typeof SW5E_SPECIALIST_KITS !== "undefined" ? SW5E_SPECIALIST_KITS : eqCat.filter(e => e.category === "Kit").map(e => e.name),
    allTools: _crAllToolsList(),
    languages: _crAllLanguagesList()
  };
  return rawSpecs.map(spec => {
    let options = [];
    if (Array.isArray(spec.optionGroups) && spec.optionGroups.length) {
      const merged = [];
      const addOpt = item => {
        const clean = String(item || "").trim();
        if (clean && !merged.some(x => _crNorm(x) === _crNorm(clean))) merged.push(clean);
      };
      for (const g of spec.optionGroups) {
        for (const item of (groupMap[g] || [])) addOpt(item);
      }
      for (const item of (Array.isArray(spec.options) ? spec.options : [])) addOpt(item);
      options = merged.sort((a, b) => a.localeCompare(b));
    } else if (Array.isArray(spec.options) && spec.options.length) {
      options = [...spec.options];
    }
    if (!options.length) {
      if (groupMap[spec.kind]?.length) options = [...groupMap[spec.kind]];
      else if (spec.category === "language") options = _crAllLanguagesList();
      else if (spec.category === "tool") options = _crAllToolsList();
    }
    return {
      slotKey: spec.slotKey,
      category: spec.category,
      kind: spec.kind,
      count: Math.max(1, Number(spec.count) || 1),
      label: spec.label || ((bg.name || "Background") + " — " + (spec.category || "Proficiency")),
      options
    };
  });
}

function backgroundOverlapSummary(draft) {
  const bgState = _ensureBackgroundDraft(draft);
  const bg = _crFindBackground(bgState?.name);
  const existingSkills = creatorStep1And2GrantedSkills(draft);
  const existingTools = creatorStep1And2GrantedTools(draft);
  const existingLanguages = creatorStep1And2GrantedLanguages(draft);
  const allSkills = _crAllSkillsList();
  const allTools = _crAllToolsList();

  const chosenSkills = bg
    ? (bgState.skills || []).filter(s => Array.isArray(bg.skills) && bg.skills.includes(s))
    : [];
  const chosenSet = new Set(chosenSkills);

  const overlappingSkills = [];
  for (const sk of chosenSkills) {
    if (!existingSkills.has(sk)) continue;
    const rep = String(bgState.skillReplacements?.[sk] || "").trim();
    const repValid = Boolean(rep && allSkills.includes(rep) && !existingSkills.has(rep) && !chosenSet.has(rep));
    overlappingSkills.push({
      skill: sk,
      existingSource: existingSkills.get(sk),
      replacement: repValid ? rep : "",
      needsReplacement: !repValid
    });
  }

  const allLanguages = _crAllLanguagesList();
  const fixed = backgroundFixedGrants(bg);
  const fixedToolsNorm = new Set(fixed.tools.map(_crNorm));
  const fixedLangsNorm = new Set(fixed.languages.map(_crNorm));

  const overlappingFixedTools = [];
  const usedFixedToolReps = new Set();
  for (const tl of fixed.tools) {
    const key = _crNorm(tl);
    if (!existingTools.has(key)) continue;
    const rep = String(bgState.fixedToolReplacements?.[tl] || "").trim();
    const repNorm = _crNorm(rep);
    const repValid = Boolean(
      rep &&
      allTools.some(t => _crNorm(t) === repNorm) &&
      !existingTools.has(repNorm) &&
      !fixedToolsNorm.has(repNorm) &&
      !usedFixedToolReps.has(repNorm)
    );
    if (repValid) usedFixedToolReps.add(repNorm);
    overlappingFixedTools.push({
      tool: tl,
      existingSource: existingTools.get(key).source,
      replacement: repValid ? rep : "",
      needsReplacement: !repValid
    });
  }

  const overlappingFixedLanguages = [];
  const usedFixedLangReps = new Set();
  for (const lg of fixed.languages) {
    const key = _crNorm(lg);
    if (!existingLanguages.has(key)) continue;
    const rep = String(bgState.fixedLanguageReplacements?.[lg] || "").trim();
    const repNorm = _crNorm(rep);
    const repValid = Boolean(
      rep &&
      allLanguages.some(l => _crNorm(l) === repNorm) &&
      !existingLanguages.has(repNorm) &&
      !fixedLangsNorm.has(repNorm) &&
      !usedFixedLangReps.has(repNorm)
    );
    if (repValid) usedFixedLangReps.add(repNorm);
    overlappingFixedLanguages.push({
      language: lg,
      existingSource: existingLanguages.get(key).source,
      replacement: repValid ? rep : "",
      needsReplacement: !repValid
    });
  }

  const availableSkillReplacements = allSkills.filter(sk => !existingSkills.has(sk) && !chosenSet.has(sk));
  const availableToolReplacements = allTools.filter(tl => !existingTools.has(_crNorm(tl)) && !fixedToolsNorm.has(_crNorm(tl)));
  const availableLanguageReplacements = typeof resolveSelectableLanguages === "function"
    ? resolveSelectableLanguages(null, null, [], {
        basePool: allLanguages,
        extraKnown: [...[...existingLanguages.values()].map(v => v.name), ...fixed.languages]
      })
    : allLanguages.filter(lg => !existingLanguages.has(_crNorm(lg)) && !fixedLangsNorm.has(_crNorm(lg)));

  return {
    existingSkills,
    existingTools,
    existingLanguages,
    overlappingSkills,
    overlappingFixedTools,
    overlappingFixedLanguages,
    availableSkillReplacements,
    availableToolReplacements,
    availableLanguageReplacements
  };
}

function toggleBackgroundSkill(draft, skillName) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState) return false;
  const bg = _crFindBackground(bgState.name);
  if (!bg || !Array.isArray(bg.skills) || !bg.skills.includes(skillName)) return false;
  const list = bgState.skills.filter(s => bg.skills.includes(s));
  const idx = list.indexOf(skillName);
  if (idx >= 0) {
    list.splice(idx, 1);
    bgState.skills = list;
    delete bgState.skillReplacements[skillName];
    delete bgState.skillSwaps[skillName];
    return true;
  }
  if (list.length >= 2) return false;
  list.push(skillName);
  bgState.skills = list;
  return true;
}

function setBackgroundSkillReplacement(draft, overlappedSkill, replacementSkill) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState) return false;
  if (!overlappedSkill) return false;
  if (!replacementSkill) {
    delete bgState.skillReplacements[overlappedSkill];
    return true;
  }
  const ov = backgroundOverlapSummary(draft);
  const valid = ov.availableSkillReplacements.includes(replacementSkill) ||
    bgState.skillReplacements[overlappedSkill] === replacementSkill;
  if (!valid) return false;
  // Prevent duplicate replacement across two overlapped skills
  for (const [k, v] of Object.entries(bgState.skillReplacements)) {
    if (k !== overlappedSkill && v === replacementSkill) return false;
  }
  bgState.skillReplacements[overlappedSkill] = replacementSkill;
  return true;
}

function setBackgroundFixedToolReplacement(draft, overlappedTool, replacementTool) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || !overlappedTool) return false;
  if (!replacementTool) {
    delete bgState.fixedToolReplacements[overlappedTool];
    return true;
  }
  const ov = backgroundOverlapSummary(draft);
  const repNorm = _crNorm(replacementTool);
  const valid = ov.availableToolReplacements.some(t => _crNorm(t) === repNorm) ||
    _crNorm(bgState.fixedToolReplacements[overlappedTool]) === repNorm;
  if (!valid) return false;
  for (const [k, v] of Object.entries(bgState.fixedToolReplacements)) {
    if (k !== overlappedTool && _crNorm(v) === repNorm) return false;
  }
  bgState.fixedToolReplacements[overlappedTool] = replacementTool;
  return true;
}

function setBackgroundFixedLanguageReplacement(draft, overlappedLang, replacementLang) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || !overlappedLang) return false;
  if (!replacementLang) {
    delete bgState.fixedLanguageReplacements[overlappedLang];
    return true;
  }
  const ov = backgroundOverlapSummary(draft);
  const repNorm = _crNorm(replacementLang);
  const valid = ov.availableLanguageReplacements.some(l => _crNorm(l) === repNorm) ||
    _crNorm(bgState.fixedLanguageReplacements[overlappedLang]) === repNorm;
  if (!valid) return false;
  for (const [k, v] of Object.entries(bgState.fixedLanguageReplacements)) {
    if (k !== overlappedLang && _crNorm(v) === repNorm) return false;
  }
  bgState.fixedLanguageReplacements[overlappedLang] = replacementLang;
  return true;
}

function toggleCustomBackgroundSkill(draft, skillName) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || !bgState.isCustom) return false;
  const allSkills = _crAllSkillsList();
  if (!allSkills.includes(skillName)) return false;
  const list = [...new Set(bgState.skills.filter(s => allSkills.includes(s)))];
  const idx = list.indexOf(skillName);
  if (idx >= 0) {
    list.splice(idx, 1);
    bgState.skills = list;
    return true;
  }
  if (list.length >= 2) return false;
  list.push(skillName);
  bgState.skills = list;
  return true;
}

function setCustomBackgroundProfSlot(draft, index, kind, value) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || !bgState.isCustom) return false;
  const idx = index === 1 ? 1 : 0;
  const normKind = kind === "language" ? "language" : "tool";
  const slots = [0, 1].map(i => {
    const cur = bgState.customProfSlots[i];
    return (cur && typeof cur === "object")
      ? { kind: cur.kind === "language" ? "language" : "tool", value: String(cur.value || "").trim() }
      : { kind: i === 0 ? "tool" : "language", value: "" };
  });
  const cleanVal = String(value || "").trim();
  if (cleanVal) {
    const pool = normKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
    const valNorm = _crNorm(cleanVal);
    if (!pool.some(p => _crNorm(p) === valNorm)) return false;
    const other = slots[idx === 0 ? 1 : 0];
    if (other.kind === normKind && other.value && _crNorm(other.value) === valNorm) return false;
  }
  slots[idx] = { kind: normKind, value: cleanVal };
  bgState.customProfSlots = slots;
  return true;
}

function resolveCustomBackgroundFeature(bgState) {
  if (!bgState || !bgState.isCustom) return { name: "", text: "" };
  if (bgState.customFeatureMode === "custom") {
    return {
      name: String(bgState.customFeatureName || "").trim(),
      text: String(bgState.customFeatureText || "").trim()
    };
  }
  const srcBg = _crFindBackground(bgState.customFeatureSourceBg);
  if (srcBg && srcBg.featureName) {
    return { name: srcBg.featureName, text: srcBg.featureText || "" };
  }
  return { name: "", text: "" };
}

function setBackgroundSkillSwap(draft, origSkill, newSkill) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || bgState.isCustom || !origSkill) return false;
  const bg = _crFindBackground(bgState.name);
  if (!bg || !Array.isArray(bg.skills) || !bg.skills.includes(origSkill)) return false;
  const clean = String(newSkill || "").trim();
  if (!clean || clean === origSkill) {
    delete bgState.skillSwaps[origSkill];
    return true;
  }
  const allSkills = _crAllSkillsList();
  if (!allSkills.includes(clean)) return false;
  const activeOther = new Set();
  for (const sk of bgState.skills) {
    if (sk === origSkill) continue;
    activeOther.add(bgState.skillSwaps[sk] || bgState.skillReplacements[sk] || sk);
  }
  if (activeOther.has(clean)) return false;
  bgState.skillSwaps[origSkill] = clean;
  delete bgState.skillReplacements[origSkill];
  return true;
}

function _bgSlotSwapEntries(raw) {
  if (Array.isArray(raw)) return raw.filter(e => e && e.value);
  if (raw && typeof raw === "object" && raw.value) return [raw];
  return [];
}

function setBackgroundSlotSwap(draft, slotKey, kind, value, swapIndex = 0) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || bgState.isCustom || !slotKey) return false;
  const bg = _crFindBackground(bgState.name);
  const spec = bg ? creatorBackgroundChoiceSpecs(bg).find(s => s.slotKey === slotKey) : null;
  const maxCount = Math.max(1, Number(spec?.count) || 1);
  const idx = Math.max(0, Math.min(maxCount - 1, Number(swapIndex) || 0));
  const curEntries = _bgSlotSwapEntries(bgState.slotSwaps[slotKey]).map(e => ({ kind: e.kind === "language" ? "language" : "tool", value: e.value }));
  const cleanVal = String(value || "").trim();
  if (!cleanVal) {
    if (maxCount === 1 || swapIndex === -1) {
      delete bgState.slotSwaps[slotKey];
      return true;
    }
    if (idx < curEntries.length) curEntries.splice(idx, 1);
    if (!curEntries.length) delete bgState.slotSwaps[slotKey];
    else bgState.slotSwaps[slotKey] = curEntries;
    return true;
  }
  const normKind = kind === "language" ? "language" : "tool";
  const pool = normKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
  const valNorm = _crNorm(cleanVal);
  if (!pool.some(p => _crNorm(p) === valNorm)) return false;
  // Prevent duplicate across other swapped slots or other entries in this slot
  for (const [sk, swRaw] of Object.entries(bgState.slotSwaps)) {
    const entries = _bgSlotSwapEntries(swRaw);
    for (let i = 0; i < entries.length; i++) {
      if (sk === slotKey && i === idx) continue;
      if (entries[i].kind === normKind && _crNorm(entries[i].value) === valNorm) return false;
    }
  }
  const otherBucket = normKind === "language" ? bgState.selectedLanguages : bgState.selectedTools;
  for (const [sk, arr] of Object.entries(otherBucket || {})) {
    if (sk === slotKey) continue;
    if (Array.isArray(arr) && arr.some(v => _crNorm(v) === valNorm)) return false;
  }
  const nextEntries = [...curEntries];
  if (idx < nextEntries.length) nextEntries[idx] = { kind: normKind, value: cleanVal };
  else if (nextEntries.length < maxCount) nextEntries.push({ kind: normKind, value: cleanVal });
  else nextEntries[maxCount - 1] = { kind: normKind, value: cleanVal };
  // Critical cleanup: trim or remove unused default kit/tool/language from the swapped slot
  const remCount = Math.max(0, maxCount - nextEntries.length);
  if (remCount === 0) {
    delete bgState.selectedTools[slotKey];
    delete bgState.selectedLanguages[slotKey];
  } else {
    if (Array.isArray(bgState.selectedTools[slotKey])) {
      bgState.selectedTools[slotKey] = bgState.selectedTools[slotKey].filter(v => !(normKind === "tool" && _crNorm(v) === valNorm)).slice(0, remCount);
      if (!bgState.selectedTools[slotKey].length) delete bgState.selectedTools[slotKey];
    }
    if (Array.isArray(bgState.selectedLanguages[slotKey])) {
      bgState.selectedLanguages[slotKey] = bgState.selectedLanguages[slotKey].filter(v => !(normKind === "language" && _crNorm(v) === valNorm)).slice(0, remCount);
      if (!bgState.selectedLanguages[slotKey].length) delete bgState.selectedLanguages[slotKey];
    }
  }
  bgState.slotSwaps[slotKey] = maxCount === 1 ? nextEntries[0] : nextEntries;
  return true;
}

function setBackgroundFixedToolSwap(draft, origTool, kind, value) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || bgState.isCustom || !origTool) return false;
  const cleanVal = String(value || "").trim();
  if (!cleanVal) {
    delete bgState.fixedToolSwaps[origTool];
    return true;
  }
  const normKind = kind === "language" ? "language" : "tool";
  const pool = normKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
  if (!pool.some(p => _crNorm(p) === _crNorm(cleanVal))) return false;
  delete bgState.fixedToolReplacements[origTool];
  bgState.fixedToolSwaps[origTool] = { kind: normKind, value: cleanVal };
  return true;
}

function setBackgroundFixedLanguageSwap(draft, origLang, kind, value) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState || bgState.isCustom || !origLang) return false;
  const cleanVal = String(value || "").trim();
  if (!cleanVal) {
    delete bgState.fixedLanguageSwaps[origLang];
    return true;
  }
  const normKind = kind === "language" ? "language" : "tool";
  const pool = normKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
  if (!pool.some(p => _crNorm(p) === _crNorm(cleanVal))) return false;
  delete bgState.fixedLanguageReplacements[origLang];
  bgState.fixedLanguageSwaps[origLang] = { kind: normKind, value: cleanVal };
  return true;
}

const _creatorFeatPrereqCtxCache = new WeakMap();

function _creatorFeatPrereqSig(draft, isAsiSlot, effectiveLevel, excludeAsiSlotKey, assumeOwnedFeats) {
  const sp = draft?.species || null;
  const ab = draft?.abilities || null;
  const mode = ab?.mode || "pointBuy";
  const bg = draft?.background || null;
  const p = isAsiSlot ? draft?.progression : null;
  return JSON.stringify([
    isAsiSlot ? 1 : 0,
    effectiveLevel,
    excludeAsiSlotKey || "",
    Array.isArray(assumeOwnedFeats) && assumeOwnedFeats.length ? assumeOwnedFeats : null,
    sp ? [sp.name || "", sp.halfHumanParent || "", sp.halfHumanSize || "", sp.asiOptionIndex ?? null, sp.asiOverrides || null, sp.asiPicks || null, sp.asiMap || null] : null,
    draft?.classL1?.name || "",
    mode,
    ab ? (ab[mode] || null) : null,
    bg ? [bg.featName || "", bg.featAbilityChoice || ""] : null,
    p ? [p.classes || null, p.archetypes || null, p.asiSlots || null, p.totalLevel ?? null] : null
  ]);
}

function checkCreatorFeatPrerequisite(draft, feat, opts = null) {
  const isAsiSlot = Boolean(opts && opts.isAsiSlot);
  const effectiveLevel = isAsiSlot ? Math.max(1, Number(opts.totalLevel) || creatorTotalLevel(draft)) : 1;
  const excludeAsiSlotKey = (isAsiSlot && opts && opts.excludeAsiSlotKey) ? String(opts.excludeAsiSlotKey) : "";
  const assumeOwnedFeats = (isAsiSlot && opts && Array.isArray(opts.assumeOwnedFeats)) ? opts.assumeOwnedFeats : null;

  let ctx = null;
  let sig = "";
  if (draft && typeof draft === "object") {
    const bucket = _creatorFeatPrereqCtxCache.get(draft);
    sig = _creatorFeatPrereqSig(draft, isAsiSlot, effectiveLevel, excludeAsiSlotKey, assumeOwnedFeats);
    if (bucket && bucket.sig === sig) ctx = bucket.ctx;
  }

  if (!ctx) {
    const dupOwnedFeats = new Set();
    if (isAsiSlot) {
      if (draft?.background?.featName) dupOwnedFeats.add(_crNorm(draft.background.featName));
      const p = _ensureProgressionDraft(draft);
      for (const sInfo of creatorAsiSlotList(draft)) {
        if (excludeAsiSlotKey && sInfo.key === excludeAsiSlotKey) continue;
        const sl = p?.asiSlots?.[sInfo.key];
        if (sl?.mode === "feat" && sl.featName) dupOwnedFeats.add(_crNorm(sl.featName));
      }
    }

    const allAbs = _crAbilitiesList();
    const scoreMap = {};
    if (isAsiSlot) {
      const cum = creatorCumulativeAbilityScores(draft, excludeAsiSlotKey);
      for (const ab of allAbs) scoreMap[ab] = cum.scores[ab];
    } else {
      const bd = creatorAbilityBreakdown(draft);
      for (const r of bd.rows) scoreMap[r.ability] = r.total;
    }

    const sp = _crFindSpecies(draft?.species?.name);
    const spEffects = Array.isArray(sp?.effects) ? sp.effects : [];
    const isDroid = spEffects.some(e => e?.type === "biologyRule" && e.kind === "droid");
    const noCybernetics = spEffects.some(e => e?.type === "combatTrait" && e.kind === "noCybernetics");
    const isForceInsensitive = spEffects.some(e => e?.type === "castingRestriction" && e.kind === "forceInsensitive");
    const hasPermForceInsensitive = spEffects.some(e => e?.type === "castingRestriction" && e.kind === "forceInsensitive" && e.permanent);
    const isTechInsensitive = spEffects.some(e => e?.type === "castingRestriction" && e.kind === "techInsensitive");
    const hasPermTechInsensitive = spEffects.some(e => e?.type === "castingRestriction" && e.kind === "techInsensitive" && e.permanent);
    const hasInnateForceL1 = spEffects.some(e => e?.type === "grantPower" && e.powerType === "force" && (!e.when?.minLevel || Number(e.when.minLevel) <= effectiveLevel));
    const hasInnateTechL1 = spEffects.some(e => e?.type === "grantPower" && e.powerType === "tech" && (!e.when?.minLevel || Number(e.when.minLevel) <= effectiveLevel));
    const size = effectiveCharacterSize({
          species: draft?.species?.name || "",
          speciesHalfHumanParent: draft?.species?.halfHumanParent || "",
          speciesHalfHumanSize: draft?.species?.halfHumanSize || ""
        }, null);

    const cls = _crFindClass(draft?.classL1?.name);
    const ct = _crNorm(cls?.casterType);
    const l1MaxPwrRaw = String(cls?.levelChanges?.["1"]?.["Max Power Level"] || "");
    const l1MaxPwr = parseInt(l1MaxPwrRaw, 10) || 0;
    let maxForceLvl = (ct === "force" && l1MaxPwr >= 1) ? l1MaxPwr : 0;
    let maxTechLvl = (ct === "tech" && l1MaxPwr >= 1) ? l1MaxPwr : 0;
    if (isAsiSlot) {
      const entries = creatorClassEntries(draft);
      const p = _ensureProgressionDraft(draft);
      for (const e of entries) {
        const cCt = _crNorm(e.record?.casterType);
        const stepRow = e.record?.levelChanges?.[String(e.levels)] || {};
        const mLvl = parseInt(String(stepRow["Max Power Level"] || ""), 10) || 0;
        if (cCt === "force" && mLvl > maxForceLvl) maxForceLvl = mLvl;
        if (cCt === "tech" && mLvl > maxTechLvl) maxTechLvl = mLvl;
        const arch = _crFindArchetype(p?.archetypes?.[e.name], e.name);
        if (arch) {
          const aRow = _readArchetypeTableRow(arch, e.levels) || {};
          const aMax = parseInt(String(aRow["Max Power Level"] || ""), 10) || 0;
          const aCt = _crNorm(arch.casterType);
          if (aCt === "force" && aMax > maxForceLvl) maxForceLvl = aMax;
          if (aCt === "tech" && aMax > maxTechLvl) maxTechLvl = aMax;
        }
      }
    }
    const ownedFeatNames = new Set(dupOwnedFeats);
    let hasFeatForce = false;
    let hasFeatTech = false;
    if (isAsiSlot) {
      if (assumeOwnedFeats) {
        for (const af of assumeOwnedFeats) ownedFeatNames.add(_crNorm(af));
      }
      for (const fn of ownedFeatNames) {
        const fr = _crFindFeat(fn);
        if (!fr) continue;
        if (fr.choiceSpec?.kind === "forcePowers" || (fr.effects || []).some(e => e?.type === "grantPower" && e.powerType === "force")) {
          hasFeatForce = true;
        }
        if (fr.choiceSpec?.kind === "techPowers" || (fr.effects || []).some(e => e?.type === "grantPower" && e.powerType === "tech")) {
          hasFeatTech = true;
        }
      }
    }
    const hasForce = (maxForceLvl >= 1 || hasInnateForceL1 || hasFeatForce) && !isForceInsensitive;
    const hasTech = (maxTechLvl >= 1 || hasInnateTechL1 || hasFeatTech) && !isTechInsensitive;
    const effMaxForceLevel = hasForce ? Math.max(maxForceLvl, (hasInnateForceL1 || hasFeatForce) ? 1 : 0) : 0;
    const effMaxTechLevel = hasTech ? Math.max(maxTechLvl, (hasInnateTechL1 || hasFeatTech) ? 1 : 0) : 0;

    ctx = {
      isAsiSlot,
      effectiveLevel,
      dupOwnedFeats,
      ownedFeatNames,
      scoreMap,
      size,
      hasSpecies: Boolean(sp),
      isDroid,
      noCybernetics,
      isForceInsensitive,
      hasPermForceInsensitive,
      isTechInsensitive,
      hasPermTechInsensitive,
      hasForce,
      hasTech,
      effMaxForceLevel,
      effMaxTechLevel
    };
    if (draft && typeof draft === "object") {
      _creatorFeatPrereqCtxCache.set(draft, { sig, ctx });
    }
  }

  const extraReasons = [];
  if (ctx.isAsiSlot && feat && (!isRepeatableFeat(feat))) {
    if (ctx.dupOwnedFeats.has(_crNorm(feat.name))) {
      extraReasons.push("Already selected (non-repeatable)");
    }
  }
  return evaluateFeatPrerequisite(feat, {
    level: ctx.effectiveLevel,
    scores: ctx.scoreMap,
    size: ctx.size,
    hasSpecies: ctx.hasSpecies,
    isDroid: ctx.isDroid,
    isDroidSpecies: ctx.isDroid,
    noCybernetics: ctx.noCybernetics,
    noCyberneticsSource: "species trait",
    isForceInsensitive: ctx.isForceInsensitive,
    hasPermForceInsensitive: ctx.hasPermForceInsensitive,
    permForceSource: "",
    isTechInsensitive: ctx.isTechInsensitive,
    hasPermTechInsensitive: ctx.hasPermTechInsensitive,
    permTechSource: "",
    hasForce: ctx.hasForce,
    hasTech: ctx.hasTech,
    maxForceLevel: ctx.effMaxForceLevel,
    maxTechLevel: ctx.effMaxTechLevel,
    hasFeatFn: reqName => ctx.isAsiSlot && ctx.ownedFeatNames.has(_crNorm(reqName)),
    ignorePrerequisites: isCreatorPrerequisitesDisabled(draft),
    extraReasons,
    reasonSeparator: "; "
  });
}

function creatorFeatAbilityCapStatus(draft, ability) {
  if (!draft || !ability) return { current: null, next: null, atCap: false, cap: CREATOR_ABILITY_CAP };
  const bd = creatorAbilityBreakdown(draft);
  const row = bd.rows.find(r => r.ability === ability);
  const current = row && row.total !== null ? row.total : null;
  if (current === null) return { current: null, next: null, atCap: false, cap: CREATOR_ABILITY_CAP };
  const atCap = current >= CREATOR_ABILITY_CAP;
  const next = Math.min(CREATOR_ABILITY_CAP, current + 1);
  return { current, next, atCap, cap: CREATOR_ABILITY_CAP };
}

function creatorFeatChoiceMeta(feat, draft = null) {
  if (!feat) {
    return {
      abilityOptions: [],
      needsAbilityChoice: false,
      choiceKind: "",
      isPowerChoice: false,
      choiceLabel: "",
      choiceCount: 0,
      choiceOptions: []
    };
  }
  const allAbs = _crAbilitiesList();
  let abilityOptions = [];
  if (typeof featAbilityOptions === "function") {
    abilityOptions = featAbilityOptions(feat);
  } else if (Array.isArray(feat.attributes) && feat.attributes.length) {
    abilityOptions = feat.attributes.some(a => _crNorm(a) === "any")
      ? [...allAbs]
      : feat.attributes.filter(a => allAbs.includes(a));
  }
  let choiceKind = typeof featChoiceKind === "function"
    ? featChoiceKind(feat)
    : (feat.choiceSpec?.kind || "");
  if (!choiceKind && feat.choiceSpec?.options === "skills") choiceKind = "skills";
  const isPowerChoice = choiceKind === "forcePowers" || choiceKind === "techPowers";

  let choiceLabel = "";
  let choiceCount = 0;
  let choiceOptions = [];

  if (!isPowerChoice) {
    const extraSpec = typeof extraFeatChoiceSpec === "function" ? extraFeatChoiceSpec(feat) : null;
    if (feat.choiceSpec && (Array.isArray(feat.choiceSpec.options) || typeof feat.choiceSpec.options === "string" || feat.choiceSpec.kind)) {
      choiceLabel = feat.choiceSpec.label || (typeof choiceLabelForKind === "function" && feat.choiceSpec.kind ? choiceLabelForKind(feat.choiceSpec.kind) : "Feat Option");
      choiceCount = Math.max(1, Number(feat.choiceSpec.count) || 1);
      if (Array.isArray(feat.choiceSpec.options)) {
        choiceOptions = [...feat.choiceSpec.options];
      } else if (feat.choiceSpec.options === "skills") {
        choiceOptions = _crAllSkillsList();
      } else if (feat.choiceSpec.options === "abilities") {
        choiceOptions = [...allAbs];
      } else if (typeof feat.choiceSpec.options === "string") {
        choiceOptions = creatorChoiceOptionsForSpec({ kind: feat.choiceSpec.options }, draft);
        if (!choiceOptions.length && typeof choiceSpecOptions === "function") {
          choiceOptions = choiceSpecOptions(feat.choiceSpec);
        }
      } else if (feat.choiceSpec.kind) {
        choiceOptions = creatorChoiceOptionsForSpec({ kind: feat.choiceSpec.kind }, draft);
      }
    } else if (choiceKind) {
      choiceLabel = typeof choiceLabelForKind === "function" ? choiceLabelForKind(choiceKind) : "Feat Option";
      choiceCount = 1;
      choiceOptions = creatorChoiceOptionsForSpec({ kind: choiceKind }, draft);
    } else if (extraSpec) {
      choiceLabel = extraSpec.label || "Feat Option";
      choiceCount = Math.max(1, Number(extraSpec.count) || 1);
      choiceOptions = Array.isArray(extraSpec.options) && extraSpec.options.length
        ? [...extraSpec.options]
        : creatorChoiceOptionsForSpec({ kind: extraSpec.kind }, draft);
    }
  }

  return {
    abilityOptions,
    needsAbilityChoice: abilityOptions.length > 1,
    choiceKind,
    isPowerChoice,
    choiceLabel,
    choiceCount,
    choiceOptions
  };
}

function _pruneCreatorPowersAndOptions(draft) {
  if (!draft || typeof draft !== "object") return;
  const p = _ensurePowersDraft(draft);
  const spec = creatorStep5Spec(draft);
  if (spec.forceClassCap <= 0) p.forcePowers = [];
  else if (p.forcePowers.length > spec.forceClassCap) p.forcePowers = p.forcePowers.slice(0, spec.forceClassCap);
  if (spec.techClassCap <= 0) p.techPowers = [];
  else if (p.techPowers.length > spec.techClassCap) p.techPowers = p.techPowers.slice(0, spec.techClassCap);
  if (!spec.featPowerGrant) p.featPowers = [];
  else if (p.featPowers.length > spec.featPowerGrant.count) p.featPowers = p.featPowers.slice(0, spec.featPowerGrant.count);
  if (spec.fightingStyleCap <= 0) p.fightingStyles = [];
  else if (p.fightingStyles.length > spec.fightingStyleCap) p.fightingStyles = p.fightingStyles.slice(0, spec.fightingStyleCap);
  if (spec.lightsaberFormCap <= 0) p.lightsaberForms = [];
  else if (p.lightsaberForms.length > spec.lightsaberFormCap) p.lightsaberForms = p.lightsaberForms.slice(0, spec.lightsaberFormCap);
  if (spec.maneuverCap <= 0) p.maneuvers = [];
  else if (p.maneuvers.length > spec.maneuverCap) p.maneuvers = p.maneuvers.slice(0, spec.maneuverCap);
  if ((spec.fightingMasteryCap || 0) <= 0) p.fightingMasteries = [];
  else if (p.fightingMasteries.length > spec.fightingMasteryCap) p.fightingMasteries = p.fightingMasteries.slice(0, spec.fightingMasteryCap);
  const totalOptCap = Array.isArray(spec.classOptionSpecs) && spec.classOptionSpecs.length
    ? spec.classOptionSpecs.reduce((s, o) => s + (o.cap || 0), 0)
    : (spec.classOptionSpec?.cap || 0);
  if (totalOptCap <= 0) p.classOptions = [];
  else if (p.classOptions.length > totalOptCap) p.classOptions = p.classOptions.slice(0, totalOptCap);
  if (spec.skillExpertiseCap <= 0) {
    p.skillExpertise = [];
    p.toolExpertise = [];
  } else {
    const profSkills = creatorDraftProficientSkills(draft);
    const eligibleTools = new Set(creatorDraftExpertiseEligibleTools(draft));
    p.skillExpertise = p.skillExpertise.filter(sk => profSkills.has(sk));
    p.toolExpertise = p.toolExpertise.filter(tl => eligibleTools.has(tl));
    if (p.skillExpertise.length > spec.skillExpertiseCap) {
      p.skillExpertise = p.skillExpertise.slice(0, spec.skillExpertiseCap);
      p.toolExpertise = [];
    } else if (p.skillExpertise.length + p.toolExpertise.length > spec.skillExpertiseCap) {
      p.toolExpertise = p.toolExpertise.slice(0, spec.skillExpertiseCap - p.skillExpertise.length);
    }
  }
  _pruneCreatorNestedOptionChoices(draft);
}

function selectCreatorBackgroundFeat(draft, featName) {
  const bgState = _ensureBackgroundDraft(draft);
  if (!bgState) return false;
  const feat = _crFindFeat(featName);
  if (!feat) return false;
  const prereq = checkCreatorFeatPrerequisite(draft, feat);
  if (!prereq.met) return false;
  const prevFeat = bgState.featName;
  const meta = creatorFeatChoiceMeta(feat);
  bgState.featName = feat.name;
  bgState.featAbilityChoice = meta.abilityOptions.length === 1 ? meta.abilityOptions[0] : "";
  bgState.featChoice = "";
  bgState.featMultiChoice = [];
  if (_crNorm(prevFeat) !== _crNorm(feat.name)) {
    const p = _ensurePowersDraft(draft);
    p.featPowers = [];
    p.lastNotice = "";
    _pruneCreatorPowersAndOptions(draft);
  }
  return true;
}

function parseStartingWealthFormula(formulaStr) {
  const raw = String(formulaStr || "").trim();
  if (!raw) return null;
  const m = raw.match(/(\d+)\s*d\s*(\d+)\s*[x×*]\s*(\d+)/i);
  if (!m) return null;
  const count = Number(m[1]);
  const die = Number(m[2]);
  const multiplier = Number(m[3]);
  if (!count || !die || !multiplier) return null;
  return {
    count,
    die,
    multiplier,
    min: count * multiplier,
    max: count * die * multiplier,
    avg: Math.round(count * ((die + 1) / 2) * multiplier),
    label: count + "d" + die + " × " + multiplier + " cr"
  };
}

function rollStartingWealthCredits(cls, rng = Math.random) {
  const parsed = parseStartingWealthFormula(cls?.startingWealthVariant);
  if (!parsed) return null;
  const fn = typeof rng === "function" ? rng : Math.random;
  const dice = [];
  let sum = 0;
  for (let i = 0; i < parsed.count; i++) {
    const r = Math.min(parsed.die, Math.max(1, Math.floor(fn() * parsed.die) + 1));
    dice.push(r);
    sum += r;
  }
  return {
    total: sum * parsed.multiplier,
    dice,
    formula: parsed
  };
}

function creatorStepValidation(draft, stepNum) {
  if (!draft) return { valid: false, issues: ["Draft not initialized"] };
  if (stepNum === 1) {
    const issues = [];
    if (!String(draft.identity?.name || "").trim()) issues.push("Enter a character name");
    const sp = _crFindSpecies(draft.species?.name);
    if (!sp) {
      issues.push("Choose a species");
    } else {
      if (hasHalfHumanHeritageTable(sp) && !draft.species?.halfHumanParent) {
        issues.push("Choose a non-human heritage species");
      }
      const asiRes = resolveSpeciesAsiBonuses(draft);
      if (!asiRes.complete) {
        issues.push("Assign " + asiRes.remaining + " species ability increase" + (asiRes.remaining === 1 ? "" : "s"));
      }
      const curTotalLvl = creatorTotalLevel(draft);
      if (speciesChoiceRequiredAtLevel(sp, curTotalLvl) && !sp.choiceSpec.options.includes(draft.species?.speciesChoice)) {
        issues.push("Select " + (sp.choiceSpec.label || "species option"));
      }
      const activeSpChoice = speciesChoiceRequiredAtLevel(sp, curTotalLvl) ? (draft.species?.speciesChoice || "") : "";
      const traitSpecs = creatorSpeciesTraitSpecs(sp, activeSpChoice);
      for (const spec of traitSpecs) {
        const need = Math.max(1, Number(spec.count) || 1);
        const opts = creatorChoiceOptionsForSpec({ ...spec, _fromSpeciesTrait: true }, draft);
        const rawCur = Array.isArray(draft.species?.traitChoices?.[spec.traitName])
          ? draft.species.traitChoices[spec.traitName].filter(Boolean)
          : [];
        const distinctValid = [...new Set(opts.length ? rawCur.filter(v => opts.includes(v)) : rawCur)];
        if (distinctValid.length < need) {
          issues.push("Choose " + (need - distinctValid.length) + " more for " + (spec.traitName || spec.label));
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 2) {
    const issues = [];
    const cls = _crFindClass(draft.classL1?.name);
    if (!cls) {
      issues.push("Choose a Level 1 class");
    } else {
      const { count, pool } = classSkillPool(cls);
      const validPicked = [...new Set((draft.classL1?.skills || []).filter(s => pool.includes(s)))];
      if (validPicked.length < count) {
        const rem = count - validPicked.length;
        issues.push("Select " + rem + " more class skill" + (rem === 1 ? "" : "s"));
      }
      const toolSpec = classL1ToolChoiceSpec(cls);
      if (toolSpec) {
        const tc = String(draft.classL1?.toolChoice || "").trim();
        if (!tc || (toolSpec.options.length && !toolSpec.options.includes(tc))) {
          issues.push("Choose a starting class tool proficiency");
        }
      }
      const entries = creatorClassEntries(draft);
      const totLvl = entries.reduce((s, e) => s + e.levels, 0);
      if (totLvl < 1 || totLvl > CREATOR_MAX_LEVEL) {
        issues.push("Total character level must be between 1 and 20");
      }
      for (const e of entries) {
        if (e.isStarting) continue;
        const mc = e.record?.multiclassProficiencyChoices;
        if (mc?.skillCount) {
          const sOpts = _creatorMulticlassSkillOptions(e.record);
          if (!e.multiclassSkill || (sOpts.length && !sOpts.includes(e.multiclassSkill))) {
            issues.push("Choose a multiclass skill proficiency for " + e.name);
          }
        }
        if (mc?.toolCount) {
          const tOpts = _creatorMulticlassToolOptions(e.record);
          if (!e.multiclassTool || (tOpts.length && !tOpts.includes(e.multiclassTool))) {
            issues.push("Choose a multiclass tool proficiency for " + e.name);
          }
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 3) {
    const issues = [];
    const bd = creatorAbilityBreakdown(draft);
    if (bd.mode === "pointBuy") {
      if (bd.pointBuy.invalidAbilities.length) {
        issues.push("Keep all Point Buy base scores between 8 and 15");
      } else if (bd.pointBuy.overBudget) {
        issues.push("Point Buy exceeds the 27-point budget");
      } else if (bd.pointBuy.remaining > 0) {
        issues.push("Spend remaining " + bd.pointBuy.remaining + " point" + (bd.pointBuy.remaining === 1 ? "" : "s"));
      }
    } else if (bd.mode === "standardArray") {
      if (!bd.standardArray.valid) {
        issues.push("Assign each Standard Array score once without duplicates");
      } else if (bd.standardArray.unassigned.length > 0) {
        const rem = bd.standardArray.unassigned.length;
        issues.push("Assign " + rem + " remaining Standard Array score" + (rem === 1 ? "" : "s"));
      }
    } else {
      const badManual = bd.rows.filter(r => r.base === null || !Number.isInteger(r.base) || r.base < CREATOR_MANUAL_MIN || r.base > CREATOR_MANUAL_MAX);
      if (badManual.length) {
        issues.push("Enter valid ability scores (3–20) for all 6 abilities");
      }
    }
    const sp = _crFindSpecies(draft.species?.name);
    if (sp && !bd.speciesAsi.complete) {
      if (hasHalfHumanHeritageTable(sp) && !draft.species?.halfHumanParent) {
        issues.push("Choose a non-human heritage species in Step 1");
      } else if (bd.speciesAsi.remaining > 0) {
        issues.push("Assign " + bd.speciesAsi.remaining + " species ability increase" + (bd.speciesAsi.remaining === 1 ? "" : "s"));
      }
    }
    if (bd.anyOverCap) {
      issues.push("Starting ability score cannot exceed 20 (" + bd.overCapAbilities.join(", ") + ")");
    }
    if (creatorIsMulticlass(draft)) {
      const mcCheck = checkCreatorMulticlassPrerequisites(draft);
      if (!mcCheck.met) {
        for (const u of mcCheck.unmet) {
          issues.push("Multiclass prerequisite unmet for " + u.className + ": " + u.unmetText);
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 4) {
    const issues = [];
    const bgState = _ensureBackgroundDraft(draft);
    if (bgState.isCustom) {
      const allSkills = _crAllSkillsList();
      const validCustomSkills = [...new Set((bgState.skills || []).filter(s => allSkills.includes(s)))];
      if (validCustomSkills.length < 2) {
        const rem = 2 - validCustomSkills.length;
        issues.push("Select " + rem + " more custom background skill" + (rem === 1 ? "" : "s"));
      }
      const filledProfs = (bgState.customProfSlots || []).slice(0, 2).filter(s => s && s.value);
      if (filledProfs.length < 2) {
        const rem = 2 - filledProfs.length;
        issues.push("Choose " + rem + " more tool or language proficienc" + (rem === 1 ? "y" : "ies"));
      }
      const cf = resolveCustomBackgroundFeature(bgState);
      if (!cf.name) {
        issues.push("Choose or enter a Custom Background feature");
      }
    } else {
      const bg = _crFindBackground(bgState?.name);
      if (!bg) {
        issues.push("Choose a background");
        return { valid: false, issues };
      }
      const validSkills = (bgState.skills || []).filter(s => Array.isArray(bg.skills) && bg.skills.includes(s));
      if (validSkills.length < 2) {
        const rem = 2 - validSkills.length;
        issues.push("Select " + rem + " more background skill" + (rem === 1 ? "" : "s"));
      }
      const ov = backgroundOverlapSummary(draft);
      for (const item of ov.overlappingSkills) {
        if (item.needsReplacement && !bgState.skillSwaps?.[item.skill]) {
          issues.push("Choose a replacement skill for overlapping " + item.skill);
        }
      }
      for (const item of ov.overlappingFixedTools) {
        if (item.needsReplacement && !bgState.fixedToolSwaps?.[item.tool]?.value) {
          issues.push("Choose a replacement tool for overlapping " + item.tool);
        }
      }
      for (const item of (ov.overlappingFixedLanguages || [])) {
        if (item.needsReplacement && !bgState.fixedLanguageSwaps?.[item.language]?.value) {
          issues.push("Choose a replacement language for overlapping " + item.language);
        }
      }
      const specs = creatorBackgroundChoiceSpecs(bg);
      for (const spec of specs) {
        const swapCount = _bgSlotSwapEntries(bgState.slotSwaps?.[spec.slotKey]).length;
        const needCount = Math.max(0, spec.count - swapCount);
        if (needCount === 0) continue;
        const bucket = spec.category === "language" ? bgState.selectedLanguages : bgState.selectedTools;
        const optSet = spec.options.length ? new Set(spec.options.map(_crNorm)) : null;
        const picked = Array.isArray(bucket[spec.slotKey])
          ? bucket[spec.slotKey].filter(v => v && (!optSet || optSet.has(_crNorm(v))))
          : [];
        const distinct = [...new Set(picked.map(_crNorm))];
        if (distinct.length < needCount) {
          const rem = needCount - distinct.length;
          issues.push("Choose " + rem + " more " + (spec.category === "language" ? "language" : "tool") + (rem === 1 ? "" : "s"));
        }
      }
    }
    const feat = _crFindFeat(bgState.featName);
    if (!feat) {
      issues.push("Choose a Background Feat");
    } else {
      const prereq = checkCreatorFeatPrerequisite(draft, feat);
      if (!prereq.met) {
        issues.push("Background Feat prerequisite unmet (" + prereq.reason + ")");
      }
      const fMeta = creatorFeatChoiceMeta(feat, draft);
      if (fMeta.needsAbilityChoice && !fMeta.abilityOptions.includes(bgState.featAbilityChoice)) {
        issues.push("Choose +1 ability increase for " + feat.name);
      }
      if (!fMeta.isPowerChoice && fMeta.choiceCount > 0 && fMeta.choiceOptions.length > 0) {
        if (fMeta.choiceCount === 1) {
          if (!bgState.featChoice || !fMeta.choiceOptions.includes(bgState.featChoice)) {
            issues.push("Select " + fMeta.choiceLabel + " for " + feat.name);
          }
        } else {
          const picked = (bgState.featMultiChoice || []).filter(v => fMeta.choiceOptions.includes(v));
          if (picked.length < fMeta.choiceCount) {
            issues.push("Select " + (fMeta.choiceCount - picked.length) + " more " + fMeta.choiceLabel + " for " + feat.name);
          }
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 5) {
    const spec = creatorStep5Spec(draft);
    const pState = _ensurePowersDraft(draft);
    const issues = [];
    if (!spec.hasAnyChoices) {
      return { valid: true, issues: [] };
    }
    if (spec.forceClassCap > 0) {
      const n = pState.forcePowers.length;
      if (n < spec.forceClassCap) {
        const rem = spec.forceClassCap - n;
        issues.push("Choose " + rem + " more Force power" + (rem === 1 ? "" : "s"));
      } else if (n > spec.forceClassCap) {
        issues.push("Remove " + (n - spec.forceClassCap) + " Force power" + (n - spec.forceClassCap === 1 ? "" : "s") + " (over cap)");
      }
    }
    if (spec.techClassCap > 0) {
      const n = pState.techPowers.length;
      if (n < spec.techClassCap) {
        const rem = spec.techClassCap - n;
        issues.push("Choose " + rem + " more Tech power" + (rem === 1 ? "" : "s"));
      } else if (n > spec.techClassCap) {
        issues.push("Remove " + (n - spec.techClassCap) + " Tech power" + (n - spec.techClassCap === 1 ? "" : "s") + " (over cap)");
      }
    }
    if (spec.featPowerGrant && spec.featPowerGrant.count > 0) {
      const n = pState.featPowers.length;
      if (n < spec.featPowerGrant.count) {
        const rem = spec.featPowerGrant.count - n;
        issues.push("Choose " + rem + " more " + spec.featPowerGrant.featName + " power" + (rem === 1 ? "" : "s"));
      } else if (n > spec.featPowerGrant.count) {
        issues.push("Remove " + (n - spec.featPowerGrant.count) + " bonus feat power" + (n - spec.featPowerGrant.count === 1 ? "" : "s"));
      }
    }
    if (spec.fightingStyleCap > 0) {
      const n = pState.fightingStyles.length;
      if (n < spec.fightingStyleCap) {
        const rem = spec.fightingStyleCap - n;
        issues.push("Choose " + rem + " Fighting Style" + (rem === 1 ? "" : "s"));
      } else if (n > spec.fightingStyleCap) {
        issues.push("Remove " + (n - spec.fightingStyleCap) + " Fighting Style" + (n - spec.fightingStyleCap === 1 ? "" : "s"));
      }
    }
    if (spec.lightsaberFormCap > 0) {
      const n = pState.lightsaberForms.length;
      if (n < spec.lightsaberFormCap) {
        const rem = spec.lightsaberFormCap - n;
        issues.push("Choose " + rem + " Lightsaber Form" + (rem === 1 ? "" : "s"));
      } else if (n > spec.lightsaberFormCap) {
        issues.push("Remove " + (n - spec.lightsaberFormCap) + " Lightsaber Form" + (n - spec.lightsaberFormCap === 1 ? "" : "s"));
      }
    }
    if (spec.maneuverCap > 0) {
      const n = pState.maneuvers.length;
      if (n < spec.maneuverCap) {
        const rem = spec.maneuverCap - n;
        issues.push("Choose " + rem + " Maneuver" + (rem === 1 ? "" : "s"));
      } else if (n > spec.maneuverCap) {
        issues.push("Remove " + (n - spec.maneuverCap) + " Maneuver" + (n - spec.maneuverCap === 1 ? "" : "s"));
      }
    }
    if (spec.fightingMasteryCap > 0) {
      const n = pState.fightingMasteries.length;
      if (n < spec.fightingMasteryCap) {
        const rem = spec.fightingMasteryCap - n;
        issues.push("Choose " + rem + " Fighting Master" + (rem === 1 ? "y" : "ies"));
      } else if (n > spec.fightingMasteryCap) {
        issues.push("Remove " + (n - spec.fightingMasteryCap) + " Fighting Master" + ((n - spec.fightingMasteryCap) === 1 ? "y" : "ies"));
      }
    }
    const optSpecs = Array.isArray(spec.classOptionSpecs) && spec.classOptionSpecs.length
      ? spec.classOptionSpecs
      : (spec.classOptionSpec && spec.classOptionSpec.cap > 0 ? [spec.classOptionSpec] : []);
    for (const oSpec of optSpecs) {
      if (!oSpec || !(oSpec.cap > 0)) continue;
      const poolCatalog = _crClassOptionsCatalog().filter(o => _crNorm(o.className) === _crNorm(oSpec.className));
      const poolNames = new Set(poolCatalog.map(o => _crNorm(o.name)));
      const n = optSpecs.length === 1
        ? pState.classOptions.length
        : pState.classOptions.filter(nm => poolNames.has(_crNorm(nm))).length;
      if (n < oSpec.cap) {
        const rem = oSpec.cap - n;
        issues.push("Choose " + rem + " " + oSpec.poolName);
      } else if (n > oSpec.cap) {
        issues.push("Remove " + (n - oSpec.cap) + " " + oSpec.poolName);
      }
    }
    if (spec.skillExpertiseCap > 0) {
      const prof = creatorDraftProficientSkills(draft);
      const eligTools = new Set(creatorDraftExpertiseEligibleTools(draft));
      const validExpCount = pState.skillExpertise.filter(sk => prof.has(sk)).length
        + pState.toolExpertise.filter(tl => eligTools.has(tl)).length;
      if (validExpCount < spec.skillExpertiseCap) {
        const rem = spec.skillExpertiseCap - validExpCount;
        issues.push("Choose " + rem + " more Expertise skill" + (rem === 1 ? " or tool" : "s or tools"));
      } else if (validExpCount > spec.skillExpertiseCap) {
        const excess = validExpCount - spec.skillExpertiseCap;
        issues.push("Remove " + excess + " Expertise skill" + (excess === 1 ? " or tool" : "s or tools"));
      }
    }
    const prog = _ensureProgressionDraft(draft);
    for (const cf of (spec.classFeatureChoices || [])) {
      const curVal = prog?.classChoices?.[cf.field] || "";
      if (!curVal || (Array.isArray(cf.options) && cf.options.length && !cf.options.includes(curVal))) {
        issues.push("Select " + cf.title);
      }
    }
    for (const nc of creatorStep5NestedClassOptionSpecs(draft)) {
      if (!nc.isComplete && nc.issues.length) issues.push(...nc.issues);
    }
    for (const nco of creatorStep5NestedCombatOptionSpecs(draft)) {
      if (!nco.isComplete && nco.issues.length) issues.push(...nco.issues);
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 7) {
    const issues = [];
    const prog = _ensureProgressionDraft(draft);
    const archClasses = creatorArchetypeClasses(draft);
    for (const e of archClasses) {
      const pickedName = prog?.archetypes?.[e.name] || "";
      const arch = _crFindArchetype(pickedName, e.name);
      if (!arch) {
        issues.push("Choose an archetype for " + e.name);
        continue;
      }
      if (typeof archetypeFeatureChoiceSpecs === "function") {
        const fakeSession = { archetypeFeatureChoices: prog.archetypeChoices || {} };
        const specs = archetypeFeatureChoiceSpecs(arch, e.levels, fakeSession) || [];
        for (const spc of specs) {
          if (spc.kind === "knownManeuvers") continue;
          const opts = Array.isArray(spc.options) ? spc.options : [];
          if (!opts.length) continue;
          const need = Math.max(1, Number(spc.count) || 1);
          const fKey = spc.featureName || spc.key || "";
          const rawVal = prog.archetypeChoices?.[fKey];
          const arr = Array.isArray(rawVal) ? rawVal.filter(Boolean) : (rawVal ? [rawVal] : []);
          const valid = arr.filter(v => opts.includes(v));
          if (valid.length < need) {
            issues.push("Choose " + (spc.label || fKey || "archetype option") + " for " + arch.name);
          }
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 8) {
    const issues = [];
    const prog = _ensureProgressionDraft(draft);
    const slots = creatorAsiSlotList(draft);
    const totLvl = creatorTotalLevel(draft);
    for (const sInfo of slots) {
      const slot = prog?.asiSlots?.[sInfo.key];
      if (!slot) {
        issues.push("Complete " + sInfo.label + " (Ability Score Improvement or Feat)");
        continue;
      }
      const baseCum = creatorCumulativeAbilityScores(draft, sInfo.key);
      if (slot.mode === "feat") {
        const fRec = _crFindFeat(slot.featName);
        if (!fRec) {
          issues.push("Choose a Feat for " + sInfo.label);
          continue;
        }
        const pre = checkCreatorFeatPrerequisite(draft, fRec, { isAsiSlot: true, totalLevel: totLvl, excludeAsiSlotKey: sInfo.key });
        if (!pre.met) {
          issues.push(sInfo.label + " (" + fRec.name + "): " + pre.reason);
        }
        const fMeta = creatorFeatChoiceMeta(fRec, draft);
        if (fMeta.needsAbilityChoice && !fMeta.abilityOptions.includes(slot.featAbilityChoice)) {
          issues.push("Choose +1 ability increase for " + fRec.name + " (" + sInfo.label + ")");
        }
        if (fMeta.isPowerChoice) {
          const pSpec = _creatorAsiFeatPowerSpec(fRec, totLvl);
          const pickedP = Array.isArray(slot.featPowersChoice) ? slot.featPowersChoice.filter(Boolean) : [];
          if (pSpec && pickedP.length < pSpec.totalCount) {
            issues.push("Choose " + (pSpec.totalCount - pickedP.length) + " more power(s) for " + fRec.name + " (" + sInfo.label + ")");
          }
        } else if (fMeta.choiceCount > 0 && fMeta.choiceOptions.length > 0) {
          if (fMeta.choiceCount === 1) {
            if (!slot.featChoice || !fMeta.choiceOptions.includes(slot.featChoice)) {
              issues.push("Select " + fMeta.choiceLabel + " for " + fRec.name + " (" + sInfo.label + ")");
            }
          } else {
            const picked = (slot.featMultiChoice || []).filter(v => fMeta.choiceOptions.includes(v));
            if (picked.length < fMeta.choiceCount) {
              issues.push("Select " + (fMeta.choiceCount - picked.length) + " more " + fMeta.choiceLabel + " for " + fRec.name + " (" + sInfo.label + ")");
            }
          }
        }
      } else {
        if (slot.asiSplit === "plus1") {
          if (!slot.plus1a || !slot.plus1b || slot.plus1a === slot.plus1b) {
            issues.push("Choose two distinct abilities (+1 each) for " + sInfo.label);
          } else if ((baseCum.scores[slot.plus1a] || 10) >= CREATOR_ABILITY_CAP || (baseCum.scores[slot.plus1b] || 10) >= CREATOR_ABILITY_CAP) {
            issues.push(sInfo.label + " ability increase exceeds cap 20");
          }
        } else {
          if (!slot.plus2) {
            issues.push("Choose an ability (+2) for " + sInfo.label);
          } else if ((baseCum.scores[slot.plus2] || 10) + 2 > CREATOR_ABILITY_CAP) {
            issues.push(sInfo.label + " (+2 " + slot.plus2 + ") exceeds cap 20");
          }
        }
      }
    }
    return { valid: issues.length === 0, issues };
  }
  if (stepNum === 6) {
    const issues = [];
    const bgState = _ensureBackgroundDraft(draft);
    const mode = bgState?.equipmentMode === "wealth" ? "wealth" : "pack";
    if (mode === "wealth") {
      const rem = creatorShopRemaining(draft);
      if (rem < 0) {
        issues.push("Credit shop exceeds starting budget by " + Math.abs(rem).toLocaleString() + " cr");
      }
    }
    return { valid: issues.length === 0, issues };
  }
  return { valid: false, issues: ["Unknown step"] };
}

// ── Step 5 Pure Helpers (Starting Powers, Customizations & Combat Options) ───

function _ensurePowersDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  if (!draft.powersAndOptions || typeof draft.powersAndOptions !== "object") {
    draft.powersAndOptions = createEmptyCreatorDraft().powersAndOptions;
  }
  const p = draft.powersAndOptions;
  if (!Array.isArray(p.forcePowers)) p.forcePowers = [];
  if (!Array.isArray(p.techPowers)) p.techPowers = [];
  if (!Array.isArray(p.featPowers)) p.featPowers = [];
  if (!Array.isArray(p.fightingStyles)) p.fightingStyles = [];
  if (!Array.isArray(p.fightingMasteries)) p.fightingMasteries = [];
  if (!Array.isArray(p.lightsaberForms)) p.lightsaberForms = [];
  if (!Array.isArray(p.maneuvers)) p.maneuvers = [];
  if (!Array.isArray(p.classOptions)) p.classOptions = [];
  if (!p.classOptionChoices || typeof p.classOptionChoices !== "object" || Array.isArray(p.classOptionChoices)) {
    p.classOptionChoices = {};
  }
  if (draft.progression?.classOptionChoices && typeof draft.progression.classOptionChoices === "object" && !Array.isArray(draft.progression.classOptionChoices)) {
    for (const [k, v] of Object.entries(draft.progression.classOptionChoices)) {
      if (!Object.prototype.hasOwnProperty.call(p.classOptionChoices, k) && Array.isArray(v) && v.length) {
        p.classOptionChoices[k] = [...v];
      }
    }
  }
  if (!p.combatOptionChoices || typeof p.combatOptionChoices !== "object" || Array.isArray(p.combatOptionChoices)) {
    p.combatOptionChoices = {};
  }
  if (!Array.isArray(p.skillExpertise)) p.skillExpertise = [];
  if (!Array.isArray(p.toolExpertise)) p.toolExpertise = [];
  if (typeof p.lastNotice !== "string") p.lastNotice = "";
  return p;
}

function _parseL1Int(raw) {
  const s = String(raw ?? "").trim();
  if (!s || /^[—–-]+$/.test(s)) return 0;
  const m = s.match(/\d+/);
  return m ? Number.parseInt(m[0], 10) : 0;
}

function _l1FeatureTokenSet(cls) {
  const raw = String(cls?.levelChanges?.["1"]?.Features || "");
  return new Set(raw.split(",").map(s => _crNorm(s.replace(/\s*\([^)]*\)\s*$/, ""))).filter(Boolean));
}

function creatorDraftCastingRestrictions(draft) {
  const out = [];
  const sp = _crFindSpecies(draft?.species?.name);
  const addFrom = effs => {
    for (const e of (Array.isArray(effs) ? effs : [])) {
      if (e && e.type === "castingRestriction" && e.kind) {
        if (!out.some(r => r.kind === e.kind)) out.push({ kind: e.kind, note: e.note || "", source: sp?.name || "" });
      }
    }
  };
  if (sp) {
    addFrom(sp.effects);
    for (const tr of (sp.traits || [])) addFrom(tr?.effects);
    if (hasHalfHumanHeritageTable(sp) && draft?.species?.halfHumanParent) {
      const h = resolveHalfHumanHeritage(sp, draft.species.halfHumanParent);
      if (h?.parentSpecies) {
        for (const tr of (h.parentSpecies.traits || [])) {
          if (Array.isArray(h.inheritedTraitNames) && h.inheritedTraitNames.some(tn => _crNorm(tn) === _crNorm(tr?.name))) {
            addFrom(tr?.effects);
          }
        }
      }
    }
  }
  const feat = _crFindFeat(draft?.background?.featName);
  if (feat && Array.isArray(feat.effects)) {
    const removesForceIns = feat.effects.some(e => e && e.type === "combatTrait" && e.kind === "removeForceInsensitive");
    const removesTechIns = feat.effects.some(e => e && e.type === "combatTrait" && e.kind === "removeTechImpaired");
    if (removesForceIns || removesTechIns) {
      return out.filter(r =>
        !(removesForceIns && r.kind === "forceInsensitive") &&
        !(removesTechIns && r.kind === "techInsensitive")
      );
    }
  }
  return out;
}

function creatorDraftProficientSkills(draft) {
  const set = new Set();
  const s12 = typeof creatorStep1And2GrantedSkills === "function" ? creatorStep1And2GrantedSkills(draft) : new Map();
  if (s12 instanceof Map) {
    for (const sk of s12.keys()) set.add(sk);
  } else if (Array.isArray(s12?.all)) {
    for (const sk of s12.all) set.add(sk);
  }
  const allSkills = new Set(_crAllSkillsList());
  const bgState = draft?.background;
  if (bgState) {
    for (const sk of (bgState.skills || [])) if (sk) set.add(sk);
    if (bgState.skillReplacements && typeof bgState.skillReplacements === "object") {
      for (const rep of Object.values(bgState.skillReplacements)) if (rep) set.add(rep);
    }
    const feat = _crFindFeat(bgState.featName);
    if (feat && Array.isArray(feat.effects)) {
      for (const e of feat.effects) {
        if (e && e.type === "proficiency" && e.kind === "skill" && e.target && allSkills.has(e.target)) {
          set.add(e.target);
        }
      }
    }
    if (bgState.featChoice && allSkills.has(bgState.featChoice)) set.add(bgState.featChoice);
    for (const mc of (bgState.featMultiChoice || [])) {
      if (mc && allSkills.has(mc)) set.add(mc);
    }
  }
  // Secondary multiclass skills & ASI feat skills
  for (const e of creatorClassEntries(draft)) {
    if (!e.isStarting && e.multiclassSkill && allSkills.has(e.multiclassSkill)) set.add(e.multiclassSkill);
  }
  const prog = _ensureProgressionDraft(draft);
  for (const sInfo of creatorAsiSlotList(draft)) {
    const sl = prog?.asiSlots?.[sInfo.key];
    if (!sl || sl.mode !== "feat" || !sl.featName) continue;
    const fRec = _crFindFeat(sl.featName);
    for (const eff of (Array.isArray(fRec?.effects) ? fRec.effects : [])) {
      if (eff && eff.type === "proficiency" && eff.kind === "skill" && eff.target && allSkills.has(eff.target)) set.add(eff.target);
    }
    if (sl.featChoice && allSkills.has(sl.featChoice)) set.add(sl.featChoice);
    for (const mc of (sl.featMultiChoice || [])) if (mc && allSkills.has(mc)) set.add(mc);
  }
  return set;
}

function _creatorAsiFeatPowerSpec(feat, targetLevel = 1) {
  if (!feat?.choiceSpec || (feat.choiceSpec.kind !== "forcePowers" && feat.choiceSpec.kind !== "techPowers")) return null;
  const powerType = feat.choiceSpec.kind === "forcePowers" ? "Force" : "Tech";
  const atWillCount = Number(feat.choiceSpec.atWillCount) || 0;
  const leveledSlots = Array.isArray(feat.choiceSpec.leveledSlots)
    ? feat.choiceSpec.leveledSlots.filter(s => (Number(s.minLevel) || 1) <= targetLevel)
    : [];
  const totalCount = atWillCount + leveledSlots.length;
  if (totalCount <= 0) return null;
  const maxLevel = leveledSlots.length ? Math.max(...leveledSlots.map(s => Number(s.level) || 0)) : 0;
  return { featName: feat.name, powerType, atWillCount, leveledSlots, totalCount, maxLevel };
}

function creatorInnateBonusPowers(draft) {
  const force = [];
  const tech = [];
  const seen = new Set();
  const addPower = (name, powerType, source, meta = {}) => {
    const rec = _crFindPower(name);
    const canon = rec?.name || String(name || "").trim();
    if (!canon) return;
    const key = _crNorm(canon);
    if (seen.has(key)) return;
    seen.add(key);
    const type = rec?.type || (_crNorm(powerType) === "tech" ? "Tech" : "Force");
    const entry = {
      name: canon,
      type,
      level: rec?.level ?? 0,
      alignment: rec?.alignment || "",
      source,
      atWill: Boolean(meta.atWill || (rec && rec.level === 0)),
      freeCasts: Number(meta.freeCasts) || 0,
      countsAgainstKnown: false
    };
    if (type === "Tech") tech.push(entry);
    else force.push(entry);
  };

  const totalLvl = creatorTotalLevel(draft);
  const collectFromEffects = (effs, source, choiceResolver = null, gateLevel = totalLvl) => {
    for (const e of (Array.isArray(effs) ? effs : [])) {
      if (!e || e.type !== "grantPower") continue;
      if (e.when?.minLevel && Number(e.when.minLevel) > gateLevel) continue;
      let pName = e.power;
      if (pName === "$choice") {
        pName = typeof choiceResolver === "function" ? choiceResolver() : "";
      }
      if (pName) addPower(pName, e.powerType, source, e);
    }
  };

  const sp = _crFindSpecies(draft?.species?.name);
  if (sp) {
    const traitChoices = draft?.species?.traitChoices || {};
    collectFromEffects(sp.effects, sp.name, () => draft?.species?.speciesChoice || "");
    for (const tr of (sp.traits || [])) {
      const trChoice = Array.isArray(traitChoices[tr?.name]) ? traitChoices[tr.name][0] : "";
      collectFromEffects(tr?.effects, sp.name + (tr?.name ? " (" + tr.name + ")" : ""), () => trChoice || draft?.species?.speciesChoice || "");
    }
    if (hasHalfHumanHeritageTable(sp) && draft?.species?.halfHumanParent) {
      const h = resolveHalfHumanHeritage(sp, draft.species.halfHumanParent);
      if (h?.parentSpecies) {
        for (const tr of (h.parentSpecies.traits || [])) {
          if (Array.isArray(h.inheritedTraitNames) && h.inheritedTraitNames.some(tn => _crNorm(tn) === _crNorm(tr?.name))) {
            const trChoice = Array.isArray(traitChoices[tr?.name]) ? traitChoices[tr.name][0] : "";
            collectFromEffects(tr?.effects, sp.name + " (" + tr.name + ")", () => trChoice || "");
          }
        }
      }
    }
  }

  const feat = _crFindFeat(draft?.background?.featName);
  if (feat) {
    collectFromEffects(feat.effects, feat.name + " (Background Feat)", null, totalLvl);
  }

  // Higher-level Archetype & ASI Feat innate bonus powers
  if (totalLvl > 1) {
    const prog = _ensureProgressionDraft(draft);
    for (const e of creatorClassEntries(draft)) {
      const arch = _crFindArchetype(prog?.archetypes?.[e.name], e.name);
      if (arch && Array.isArray(arch.effects)) {
        collectFromEffects(arch.effects, arch.name, null, e.levels);
      }
    }
    for (const sInfo of creatorAsiSlotList(draft)) {
      const sl = prog?.asiSlots?.[sInfo.key];
      if (!sl || sl.mode !== "feat" || !sl.featName) continue;
      const fRec = _crFindFeat(sl.featName);
      if (fRec) collectFromEffects(fRec.effects, fRec.name + " (" + sInfo.label + ")", null, totalLvl);
    }
  }

  return { force, tech, allNames: seen };
}

function _buildCreatorBasePreview(draft) {
  // Lightweight preview character containing Steps 1, 2, 3, 4, 7, 8 (excluding Step 5 selections)
  const sp = _crFindSpecies(draft?.species?.name);
  const entries = creatorClassEntries(draft);
  if (!entries.length) return null;
  const startEntry = entries.find(e => e.isStarting) || entries[0];
  const totalLevel = creatorTotalLevel(draft);
  const prog = _ensureProgressionDraft(draft);
  const bgState = _ensureBackgroundDraft(draft);
  const bg = _crFindBackground(bgState?.name);
  const abBd = creatorAbilityBreakdown(draft);
  const allAbs = _crAbilitiesList();
  const baseScores = {};
  for (const ab of allAbs) {
    const row = abBd.rows.find(r => r.ability === ab);
    baseScores[ab] = row && row.total !== null ? row.total : 10;
  }
  let asiPicksCount = 0;
  const selectedFeats = [];
  const bgFeat = _crFindFeat(bgState?.featName);
  if (bgFeat) {
    const fMeta = creatorFeatChoiceMeta(bgFeat, draft);
    const fObj = {
      instanceId: "feat-0",
      name: bgFeat.name,
      source: bg?.name || "Background",
      rules: bgFeat.rules || bgFeat.description || bgFeat.summary || "",
      abilityChoice: bgState.featAbilityChoice || (fMeta.abilityOptions.length === 1 ? fMeta.abilityOptions[0] : ""),
      choice: bgState.featChoice || ""
    };
    if (Array.isArray(bgState.featMultiChoice) && bgState.featMultiChoice.length) fObj.multiChoice = [...bgState.featMultiChoice];
    selectedFeats.push(fObj);
  }
  for (const sInfo of creatorAsiSlotList(draft)) {
    const sl = prog?.asiSlots?.[sInfo.key];
    if (!sl) continue;
    if (sl.mode === "asi") {
      asiPicksCount++;
      if (sl.asiSplit === "plus1") {
        if (sl.plus1a && Object.prototype.hasOwnProperty.call(baseScores, sl.plus1a)) baseScores[sl.plus1a] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus1a] + 1);
        if (sl.plus1b && sl.plus1b !== sl.plus1a && Object.prototype.hasOwnProperty.call(baseScores, sl.plus1b)) baseScores[sl.plus1b] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus1b] + 1);
      } else if (sl.plus2 && Object.prototype.hasOwnProperty.call(baseScores, sl.plus2)) {
        baseScores[sl.plus2] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus2] + 2);
      }
    } else if (sl.mode === "feat" && sl.featName) {
      const fRec = _crFindFeat(sl.featName);
      if (fRec) {
        const abOpts = _creatorFeatAbilityOptions(fRec);
        const fObj = {
          instanceId: "feat-" + selectedFeats.length,
          name: fRec.name,
          source: sInfo.label,
          rules: fRec.rules || fRec.description || fRec.summary || "",
          abilityChoice: sl.featAbilityChoice || (abOpts.length === 1 ? abOpts[0] : ""),
          choice: sl.featChoice || ""
        };
        if (Array.isArray(sl.featMultiChoice) && sl.featMultiChoice.length) fObj.multiChoice = [...sl.featMultiChoice];
        if (Array.isArray(sl.featPowersChoice) && sl.featPowersChoice.length) {
          fObj.powersChoice = [...sl.featPowersChoice];
          fObj.choice = sl.featPowersChoice.join(", ");
        }
        selectedFeats.push(fObj);
      }
    }
  }
  const approaches = {};
  const classesArr = entries.map(e => {
    const archName = (e.levels >= _crArchetypeUnlockLevel(e.name) && prog?.archetypes?.[e.name]) ? prog.archetypes[e.name] : "";
    if (archName) approaches[e.name] = archName;
    return {
      name: e.name,
      levels: e.levels,
      archetype: archName,
      hitDie: Number(e.record?.hitDie) || 8,
      archetypeFlavor: e.record?.archetypeFlavorName || "Archetype",
      isStarting: e.isStarting
    };
  });
  const startArch = approaches[startEntry.name] || "";
  const profile = {
    name: String(draft.identity?.name || "Preview"),
    level: totalLevel,
    proficiency: Math.floor((totalLevel - 1) / 4) + 2,
    species: sp?.name || "",
    background: bg?.name || "",
    className: startEntry.name,
    approach: startArch,
    classes: classesArr,
    baseScores,
    scores: { ...baseScores },
    asiPicksCount,
    selectedFeats,
    forcePowers: [],
    techPowers: [],
    maneuvers: [],
    baseTraining: {},
    explicitTraining: {},
    training: {},
    customProficiencies: [],
    customLanguages: []
  };
  const session = {
    approach: startArch,
    approaches,
    archetypeFeatureChoices: { ...(prog?.archetypeChoices || {}) },
    feats: selectedFeats.map(f => ({ ...f })),
    powers: [],
    maneuvers: [],
    fightingStyles: [],
    fightingMasteries: [],
    lightsaberForms: [],
    classOptions: [],
    equipped: [],
    effects: [],
    speciesChoice: draft?.species?.speciesChoice || "",
    speciesTraitChoices: { ...(draft?.species?.traitChoices || {}) },
    forceAffinity: prog?.classChoices?.forceAffinity || "",
    channelForceChoice: prog?.classChoices?.channelForceChoice || "",
    classChoice: prog?.classChoices?.classChoice || ""
  };
  for (const fObj of selectedFeats) {
    const fRec = _crFindFeat(fObj.name);
    if (fRec && typeof syncFeatChoiceOption === "function") {
      syncFeatChoiceOption(session, fRec, fObj.choice || "", fObj.multiChoice || []);
    }
  }
  return { profile, session };
}

function _creatorGrantedPoolValuesFromClassOptionChoices(draft, targetPoolKey) {
  const pState = _ensurePowersDraft(draft);
  if (!pState || !targetPoolKey) return [];
  const ownedOptNorms = new Set((pState.classOptions || []).map(_crNorm));
  const out = [];
  const seen = new Set();
  for (const [optName, rawPicks] of Object.entries(pState.classOptionChoices || {})) {
    if (!ownedOptNorms.has(_crNorm(optName))) continue;
    const rule = typeof classOptionRule === "function" ? classOptionRule(optName) : null;
    const info = ruleElementGrantSpecInfo(rule?.choiceSpec);
    if (!info || info.poolKey !== targetPoolKey) continue;
    const list = Array.isArray(rawPicks) ? rawPicks : (rawPicks ? [rawPicks] : []);
    for (const val of list) {
      const canon = info.canonicalize(val);
      const norm = _crNorm(canon);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        out.push(canon);
      }
    }
  }
  return out;
}

function _buildCreatorStep5Preview(draft) {
  const base = _buildCreatorBasePreview(draft);
  if (!base) return null;
  const pState = _ensurePowersDraft(draft);
  const { profile, session } = base;
  const profSkills = creatorDraftProficientSkills(draft);
  const expSet = new Set((pState?.skillExpertise || []).map(_crNorm));
  for (const sk of profSkills) {
    const rank = expSet.has(_crNorm(sk)) ? 2 : 1;
    profile.baseTraining[sk] = Math.max(profile.baseTraining[sk] || 0, rank);
    profile.training[sk] = Math.max(profile.training[sk] || 0, rank);
  }
  const profTools = creatorDraftProficientTools(draft);
  const expToolNames = (pState?.toolExpertise || []).map(t => t + " (Expertise)");
  profile.customProficiencies = [...new Set([...(profile.customProficiencies || []), ...profTools, ...expToolNames])];
  session.classOptions = [...(pState?.classOptions || [])];
  session.fightingStyles = [...new Set([...(session.fightingStyles || []), ...(pState?.fightingStyles || [])])];
  session.fightingMasteries = [...new Set([...(session.fightingMasteries || []), ...(pState?.fightingMasteries || [])])];
  session.lightsaberForms = [...new Set([...(session.lightsaberForms || []), ...(pState?.lightsaberForms || [])])];
  session.maneuvers = [...new Set([...(session.maneuvers || []), ...(pState?.maneuvers || [])])];
  session.powers = [...new Set([
    ...(session.powers || []),
    ...(pState?.forcePowers || []),
    ...(pState?.techPowers || []),
    ...(pState?.featPowers || [])
  ])];
  session.classOptionChoices = {};
  for (const [k, v] of Object.entries(pState?.classOptionChoices || {})) {
    if (Array.isArray(v) && v.length) session.classOptionChoices[k] = [...v];
  }
  session.combatOptionChoices = {};
  for (const [k, v] of Object.entries(pState?.combatOptionChoices || {})) {
    if (Array.isArray(v) && v.length) session.combatOptionChoices[k] = [...v];
  }
  const ownedOptNorms = new Set(session.classOptions.map(_crNorm));
  for (const [optName, picks] of Object.entries(session.classOptionChoices)) {
    if (!ownedOptNorms.has(_crNorm(optName))) continue;
    const gSpec = typeof classOptionGrantSpec === "function"
      ? classOptionGrantSpec(optName, profile, session)
      : (typeof classOptionRule === "function" ? classOptionRule(optName)?.choiceSpec : null);
    if (gSpec && ruleElementGrantSpecInfo(gSpec)) {
      syncGrantedRuleElementPool(session, [], picks, gSpec, {
        profile,
        excludeSource: { type: "classOption", name: optName }
      });
    }
  }
  return { profile, session };
}

function _creatorGetClassOptionChoicesRaw(pState, optName) {
  if (!pState?.classOptionChoices || !optName) return [];
  const rule = typeof classOptionRule === "function" ? classOptionRule(optName) : null;
  const canon = rule?.name || optName;
  if (Array.isArray(pState.classOptionChoices[canon])) return pState.classOptionChoices[canon].filter(Boolean);
  if (Array.isArray(pState.classOptionChoices[optName])) return pState.classOptionChoices[optName].filter(Boolean);
  const norm = _crNorm(canon);
  for (const [k, v] of Object.entries(pState.classOptionChoices)) {
    if (_crNorm(k) === norm && Array.isArray(v)) return v.filter(Boolean);
  }
  return [];
}

function creatorStep5NestedClassOptionSpecs(draft) {
  const pState = _ensurePowersDraft(draft);
  if (!pState || !pState.classOptions.length || typeof classOptionGrantSpec !== "function") return [];
  const preview = _buildCreatorStep5Preview(draft);
  if (!preview) return [];
  const allSkillNorms = new Set((typeof _crAllSkillsList === "function" ? _crAllSkillsList() : Object.keys(typeof skills !== "undefined" ? skills : {})).map(_crNorm));
  const out = [];
  const seenOpts = new Set();
  for (const rawOptName of pState.classOptions) {
    const rule = typeof classOptionRule === "function" ? classOptionRule(rawOptName) : null;
    const canonName = rule?.name || rawOptName;
    const optNorm = _crNorm(canonName);
    if (!optNorm || seenOpts.has(optNorm)) continue;
    seenOpts.add(optNorm);
    const spec = classOptionGrantSpec(canonName, preview.profile, preview.session);
    if (!spec) continue;
    const count = Math.max(1, Number(spec.count) || 1);
    const picks = _creatorGetClassOptionChoicesRaw(pState, canonName);
    const ctxRes = typeof contextualizeChoiceOptions === "function"
      ? contextualizeChoiceOptions(spec, preview.profile, preview.session, { currentSelection: picks })
      : {
          options: typeof optionsForGrantKind === "function"
            ? optionsForGrantKind(spec.kind, preview.profile, preview.session, spec.options)
            : (Array.isArray(spec.options) ? [...spec.options] : []),
          contextNote: ""
        };
    const pool = Array.isArray(ctxRes?.options) ? ctxRes.options : [];
    const poolNorms = new Set(pool.map(_crNorm));
    const issues = [];
    if (picks.length < count) {
      const rem = count - picks.length;
      issues.push("Choose " + rem + " more " + (spec.label || "option") + " for " + canonName);
    } else if (picks.length > count) {
      issues.push("Remove " + (picks.length - count) + " selection" + (picks.length - count === 1 ? "" : "s") + " for " + canonName);
    }
    if (pool.length && picks.some(v => !poolNorms.has(_crNorm(v)))) {
      issues.push("Replace invalid selection for " + canonName);
    }
    if (Number.isFinite(Number(spec.maxSkills))) {
      const skCount = picks.filter(v => allSkillNorms.has(_crNorm(v))).length;
      if (skCount > Number(spec.maxSkills)) {
        issues.push(canonName + " allows at most " + spec.maxSkills + " skill" + (Number(spec.maxSkills) === 1 ? "" : "s"));
      }
    }
    out.push({
      optionName: canonName,
      className: rule?.className || "",
      spec,
      count,
      maxSkills: Number.isFinite(Number(spec.maxSkills)) ? Number(spec.maxSkills) : null,
      picks,
      pool,
      contextNote: ctxRes?.contextNote || "",
      grantsInfo: ruleElementGrantSpecInfo(spec),
      isComplete: issues.length === 0,
      missingCount: Math.max(0, count - picks.length),
      issues
    });
  }
  return out;
}

function creatorStep5NestedCombatOptionSpecs(draft) {
  const pState = _ensurePowersDraft(draft);
  if (!pState || typeof combatOptionGrantSpec !== "function") return [];
  const preview = _buildCreatorStep5Preview(draft);
  if (!preview) return [];
  const allStylesAndMasteries = [];
  const seen = new Set();
  for (const nm of [...(preview.session.fightingStyles || []), ...(preview.session.fightingMasteries || [])]) {
    const k = _crNorm(nm);
    if (k && !seen.has(k)) {
      seen.add(k);
      allStylesAndMasteries.push(nm);
    }
  }
  const out = [];
  for (const styleName of allStylesAndMasteries) {
    const spec = combatOptionGrantSpec(styleName, preview.profile, preview.session);
    if (!spec) continue;
    if (spec.storage === "combatOptionChoices") {
      const storageKey = styleName;
      const count = Math.max(1, Number(spec.count) || 1);
      const picks = Array.isArray(pState.combatOptionChoices?.[storageKey])
        ? pState.combatOptionChoices[storageKey].filter(Boolean)
        : [];
      const ctxRes = typeof contextualizeChoiceOptions === "function"
        ? contextualizeChoiceOptions(spec, preview.profile, preview.session, { currentSelection: picks })
        : { options: [], contextNote: "" };
      const pool = Array.isArray(ctxRes?.options) ? ctxRes.options : [];
      const poolNorms = new Set(pool.map(_crNorm));
      const issues = [];
      if (picks.length < count) {
        issues.push("Choose " + (spec.label || "option") + " for " + styleName);
      } else if (picks.length > count) {
        issues.push("Remove excess selection for " + styleName);
      }
      if (pool.length && picks.some(v => !poolNorms.has(_crNorm(v)))) {
        issues.push("Replace invalid selection for " + styleName);
      }
      out.push({
        optionName: styleName,
        storageKey,
        spec,
        count,
        picks,
        pool,
        contextNote: ctxRes?.contextNote || "",
        isComplete: issues.length === 0,
        missingCount: Math.max(0, count - picks.length),
        issues
      });
    }
    if (spec.followUpChoice && spec.followUpChoice.storageKey) {
      const fSpec = spec.followUpChoice;
      const storageKey = fSpec.storageKey;
      const count = Math.max(1, Number(fSpec.count) || 1);
      const picks = Array.isArray(pState.combatOptionChoices?.[storageKey])
        ? pState.combatOptionChoices[storageKey].filter(Boolean)
        : [];
      const ctxRes = typeof contextualizeChoiceOptions === "function"
        ? contextualizeChoiceOptions(fSpec, preview.profile, preview.session, { currentSelection: picks })
        : { options: [...(preview.session.maneuvers || [])], contextNote: "" };
      const pool = Array.isArray(ctxRes?.options) ? ctxRes.options : [];
      const poolNorms = new Set(pool.map(_crNorm));
      const issues = [];
      if (picks.length < count) {
        issues.push("Choose " + (fSpec.label || "follow-up option") + " for " + styleName);
      } else if (picks.length > count) {
        issues.push("Remove excess follow-up selection for " + styleName);
      }
      if (picks.length && (!pool.length || picks.some(v => !poolNorms.has(_crNorm(v))))) {
        issues.push("Choose a known maneuver for " + styleName);
      }
      out.push({
        optionName: styleName,
        storageKey,
        spec: fSpec,
        count,
        picks,
        pool,
        contextNote: ctxRes?.contextNote || "",
        isComplete: issues.length === 0,
        missingCount: Math.max(0, count - picks.length),
        issues
      });
    }
  }
  return out;
}

function _pruneCreatorNestedOptionChoices(draft) {
  const pState = _ensurePowersDraft(draft);
  if (!pState) return;
  const ownedOptNorms = new Set((pState.classOptions || []).map(_crNorm));
  const preview = _buildCreatorStep5Preview(draft);
  for (const key of Object.keys(pState.classOptionChoices || {})) {
    if (!ownedOptNorms.has(_crNorm(key))) {
      delete pState.classOptionChoices[key];
      continue;
    }
    const rule = typeof classOptionRule === "function" ? classOptionRule(key) : null;
    const canonKey = rule?.name || key;
    const spec = (typeof classOptionGrantSpec === "function" && preview)
      ? classOptionGrantSpec(canonKey, preview.profile, preview.session)
      : (rule?.choiceSpec || null);
    if (!spec) {
      delete pState.classOptionChoices[key];
      continue;
    }
    const arr = Array.isArray(pState.classOptionChoices[key]) ? pState.classOptionChoices[key].filter(Boolean) : [];
    const maxCnt = Math.max(1, Number(spec.count) || 1);
    const trimmed = [...new Set(arr)].slice(0, maxCnt);
    if (canonKey !== key) delete pState.classOptionChoices[key];
    if (trimmed.length) pState.classOptionChoices[canonKey] = trimmed;
    else delete pState.classOptionChoices[canonKey];
  }
  if (draft.progression?.classOptionChoices && typeof draft.progression.classOptionChoices === "object") {
    for (const key of Object.keys(draft.progression.classOptionChoices)) {
      if (!ownedOptNorms.has(_crNorm(key))) delete draft.progression.classOptionChoices[key];
    }
  }
  const activeCombatNested = creatorStep5NestedCombatOptionSpecs(draft);
  const validCombatKeys = new Set(activeCombatNested.map(item => item.storageKey));
  for (const key of Object.keys(pState.combatOptionChoices || {})) {
    if (!validCombatKeys.has(key)) {
      delete pState.combatOptionChoices[key];
      continue;
    }
    const entry = activeCombatNested.find(it => it.storageKey === key);
    if (!entry) continue;
    let arr = Array.isArray(pState.combatOptionChoices[key]) ? [...new Set(pState.combatOptionChoices[key].filter(Boolean))] : [];
    if (entry.spec?.kind === "knownManeuvers") {
      const poolNorms = new Set((entry.pool || []).map(_crNorm));
      arr = arr.filter(v => poolNorms.has(_crNorm(v)));
    }
    arr = arr.slice(0, entry.count);
    if (arr.length) pState.combatOptionChoices[key] = arr;
    else delete pState.combatOptionChoices[key];
  }
}

function setCreatorClassOptionChoices(draft, optionName, values) {
  const pState = _ensurePowersDraft(draft);
  if (!pState || !optionName) return false;
  const rule = typeof classOptionRule === "function" ? classOptionRule(optionName) : null;
  const canonKey = rule?.name || optionName;
  if (!pState.classOptions.some(nm => _crNorm(nm) === _crNorm(canonKey))) return false;
  const preview = _buildCreatorStep5Preview(draft);
  const spec = (typeof classOptionGrantSpec === "function" && preview)
    ? classOptionGrantSpec(canonKey, preview.profile, preview.session)
    : (rule?.choiceSpec || null);
  if (!spec) return false;
  const maxCnt = Math.max(1, Number(spec.count) || 1);
  const info = ruleElementGrantSpecInfo(spec);
  const rawList = Array.isArray(values) ? values : (values ? [values] : []);
  const dedup = [];
  const seen = new Set();
  for (const v of rawList) {
    const clean = info ? info.canonicalize(v) : String(v || "").trim();
    const norm = _crNorm(clean);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    dedup.push(clean);
    if (dedup.length >= maxCnt) break;
  }
  if (Number.isFinite(Number(spec.maxSkills))) {
    const allSkillNorms = new Set((typeof _crAllSkillsList === "function" ? _crAllSkillsList() : Object.keys(typeof skills !== "undefined" ? skills : {})).map(_crNorm));
    let skCount = 0;
    const filtered = [];
    for (const v of dedup) {
      if (allSkillNorms.has(_crNorm(v))) {
        if (skCount >= Number(spec.maxSkills)) continue;
        skCount++;
      }
      filtered.push(v);
    }
    dedup.length = 0;
    dedup.push(...filtered);
  }
  for (const k of Object.keys(pState.classOptionChoices)) {
    if (k !== canonKey && _crNorm(k) === _crNorm(canonKey)) delete pState.classOptionChoices[k];
  }
  if (dedup.length) pState.classOptionChoices[canonKey] = dedup;
  else delete pState.classOptionChoices[canonKey];
  if (draft.progression?.classOptionChoices && typeof draft.progression.classOptionChoices === "object") {
    if (dedup.length) draft.progression.classOptionChoices[canonKey] = [...dedup];
    else delete draft.progression.classOptionChoices[canonKey];
  }
  _pruneCreatorPowersAndOptions(draft);
  return true;
}

function setCreatorCombatOptionChoices(draft, storageKey, values) {
  const pState = _ensurePowersDraft(draft);
  if (!pState || !storageKey) return false;
  const active = creatorStep5NestedCombatOptionSpecs(draft);
  const entry = active.find(it => it.storageKey === storageKey);
  if (!entry) return false;
  const rawList = Array.isArray(values) ? values : (values ? [values] : []);
  const dedup = [];
  const seen = new Set();
  for (const v of rawList) {
    const clean = String(v || "").trim();
    const norm = _crNorm(clean);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    dedup.push(clean);
    if (dedup.length >= entry.count) break;
  }
  if (dedup.length) pState.combatOptionChoices[storageKey] = dedup;
  else delete pState.combatOptionChoices[storageKey];
  return true;
}

function creatorStep5Spec(draft) {
  return typeof withEffectCache === "function" ? withEffectCache(() => _creatorStep5SpecUncached(draft)) : _creatorStep5SpecUncached(draft);
}
function _creatorStep5SpecUncached(draft) {
  const isHigherOrMulti = creatorIsMultiLevel(draft) || creatorIsMulticlass(draft);
  const cls = _crFindClass(draft?.classL1?.name);
  const feat = _crFindFeat(draft?.background?.featName);
  const pState = _ensurePowersDraft(draft);
  if (isHigherOrMulti) {
    const restrictions = creatorDraftCastingRestrictions(draft);
    const isForceIns = restrictions.some(r => r.kind === "forceInsensitive");
    const isTechIns = restrictions.some(r => r.kind === "techInsensitive");
    const innateBonus = creatorInnateBonusPowers(draft);
    const preview = _buildCreatorBasePreview(draft);
    const totalLvl = creatorTotalLevel(draft);
    const entries = creatorClassEntries(draft);

    let forceClassCap = 0;
    let forceMaxLevel = 0;
    let forceKnownByClass = [];
    let techClassCap = 0;
    let techMaxLevel = 0;
    let techKnownByClass = [];
    if (preview) {
      const cs = castingStats(preview.profile, preview.session);
      if (!isForceIns && cs.forceKnownCap > 0) {
        forceClassCap = cs.forceKnownCap;
        forceMaxLevel = Math.max(0, cs.maxForceLevel || 0);
        forceKnownByClass = Array.isArray(cs.forceKnownByClass) ? cs.forceKnownByClass : [];
      }
      if (!isTechIns && cs.techKnownCap > 0) {
        techClassCap = cs.techKnownCap;
        techMaxLevel = Math.max(0, cs.maxTechLevel || 0);
        techKnownByClass = Array.isArray(cs.techKnownByClass) ? cs.techKnownByClass : [];
      }
    }

    // Background Feat choice-based power grants gated by totalLevel
    let featPowerGrant = null;
    if (feat?.choiceSpec && (feat.choiceSpec.kind === "forcePowers" || feat.choiceSpec.kind === "techPowers")) {
      const pType = feat.choiceSpec.kind === "forcePowers" ? "Force" : "Tech";
      const blocked = (pType === "Force" && isForceIns) || (pType === "Tech" && isTechIns);
      const fSpec = _creatorAsiFeatPowerSpec(feat, totalLvl);
      if (!blocked && fSpec && fSpec.totalCount > 0) {
        featPowerGrant = {
          featName: feat.name,
          powerType: pType,
          count: fSpec.totalCount,
          atWillCount: fSpec.atWillCount,
          maxLevel: fSpec.maxLevel,
          label: feat.name + " (" + fSpec.totalCount + " bonus " + (fSpec.maxLevel === 0 ? "at-will " : "") + pType + " power" + (fSpec.totalCount === 1 ? "" : "s") + ")"
        };
      }
    }

    const hasForce = !isForceIns && (forceClassCap > 0 || featPowerGrant?.powerType === "Force" || innateBonus.force.length > 0);
    const hasTech = !isTechIns && (techClassCap > 0 || featPowerGrant?.powerType === "Tech" || innateBonus.tech.length > 0);

    // Cumulative Fighting Styles, Fighting Masteries, Lightsaber Forms, Maneuvers via shared engine
    let fightingStyleCap = 0;
    let fightingMasteryCap = 0;
    let lightsaberFormCap = 0;
    let maneuverCap = 0;
    if (preview) {
      // Include already-selected Step 5 fighting styles (plus styles/masteries granted by nested class option choices) when calculating downstream forms/maneuvers
      const grantedStyles = _creatorGrantedPoolValuesFromClassOptionChoices(draft, "fightingStyles");
      const grantedMasteries = _creatorGrantedPoolValuesFromClassOptionChoices(draft, "fightingMasteries");
      const stylesFromFeats = [];
      const masteriesFromFeats = [];
      const formsFromFeats = [];
      if (typeof featRule === "function" && typeof featChoiceKind === "function") {
        for (const f of (preview.session.feats || [])) {
          const fRec = featRule(f?.name);
          const fKind = fRec ? featChoiceKind(fRec) : "";
          const pick = String(f?.choice || "").trim();
          const picks = Array.isArray(f?.multiChoice) && f.multiChoice.length
            ? f.multiChoice.map(x => String(x || "").trim()).filter(Boolean)
            : (pick ? [pick] : []);
          if (!picks.length) continue;
          if (fKind === "fightingStyle") stylesFromFeats.push(...picks);
          else if (fKind === "fightingMastery") masteriesFromFeats.push(...picks);
          else if (fKind === "lightsaberForm") formsFromFeats.push(...picks);
        }
      }
      const baseCombatSession = {
        ...preview.session,
        fightingStyles: [...new Set([...(preview.session.fightingStyles || []), ...stylesFromFeats])],
        fightingMasteries: [...new Set([...(preview.session.fightingMasteries || []), ...masteriesFromFeats])],
        lightsaberForms: [...new Set([...(preview.session.lightsaberForms || []), ...formsFromFeats])]
      };
      const withStylesSession = {
        ...baseCombatSession,
        fightingStyles: [...new Set([...baseCombatSession.fightingStyles, ...(pState?.fightingStyles || []), ...grantedStyles])],
        fightingMasteries: [...new Set([...baseCombatSession.fightingMasteries, ...(pState?.fightingMasteries || []), ...grantedMasteries])]
      };
      const auditCtx = typeof _buildAuditContext === "function" ? _buildAuditContext(preview.profile, baseCombatSession) : undefined;
      const priorAuditItems = [];
      if (auditCtx) {
        if (typeof auditFeatBudgetAndChoices === "function") priorAuditItems.push(...(auditFeatBudgetAndChoices(preview.profile, baseCombatSession, auditCtx) || []));
        if (typeof auditCustomizationChoices === "function") priorAuditItems.push(...(auditCustomizationChoices(preview.profile, baseCombatSession, auditCtx) || []));
        if (typeof auditCombatOptionGrantChecks === "function") priorAuditItems.push(...(auditCombatOptionGrantChecks(preview.profile, baseCombatSession, auditCtx) || []));
      }
      if (typeof auditFightingStyleChecks === "function") {
        const stItems = auditFightingStyleChecks(preview.profile, baseCombatSession, auditCtx, priorAuditItems) || [];
        const miss = stItems.find(it => it.id === "fightingStyles");
        if (miss) fightingStyleCap = Number(miss.count) || 0;
      }
      if (typeof auditFightingMasteryChecks === "function") {
        const mItems = auditFightingMasteryChecks(preview.profile, baseCombatSession, auditCtx, priorAuditItems) || [];
        const miss = mItems.find(it => it.id === "fightingMasteries");
        if (miss) fightingMasteryCap = Number(miss.count) || 0;
      }
      if (typeof auditLightsaberFormChecks === "function") {
        const lfCtx = typeof _buildAuditContext === "function" ? _buildAuditContext(preview.profile, withStylesSession) : undefined;
        const lfItems = auditLightsaberFormChecks(preview.profile, withStylesSession, lfCtx, priorAuditItems) || [];
        const miss = lfItems.find(it => it.id === "lightsaberForms");
        if (miss) lightsaberFormCap = Number(miss.count) || 0;
      }
      const sup = superiorityStats(preview.profile, withStylesSession);
      maneuverCap = Number(sup?.knownCap) || 0;
    }

    // Cumulative per-class Customizations via auditCustomizationPoolCaps
    const classOptionSpecs = [];
    if (preview && typeof auditCustomizationPoolCaps === "function") {
      const cItems = auditCustomizationPoolCaps(preview.profile, preview.session) || [];
      for (const it of cItems) {
        if (it.kind === "classOptions" && !it.overCap && Number(it.expected) > 0) {
          classOptionSpecs.push({
            className: it.className || cls?.name || "",
            poolName: it.poolName || "Class Options",
            cap: Number(it.expected) || 0
          });
        }
      }
    }
    const classOptionSpec = classOptionSpecs.length ? classOptionSpecs[0] : null;

    // Cumulative Class Expertise via expectedClassExpertiseCount
    let skillExpertiseCap = 0;
    for (const e of entries) {
      if (typeof expectedClassExpertiseCount === "function") {
        skillExpertiseCap += Number(expectedClassExpertiseCount(e.name, e.levels)) || 0;
      }
    }

    // Required Class Feature Choices (Force Affinity, Channel the Force, L20 Capstones) via auditClassFeatureChoices
    const classFeatureChoices = [];
    if (preview && typeof auditClassFeatureChoices === "function") {
      const blankChoiceSession = { ...preview.session, forceAffinity: "", channelForceChoice: "", classChoice: "" };
      const cfItems = auditClassFeatureChoices(preview.profile, blankChoiceSession) || [];
      for (const it of cfItems) {
        if (!Array.isArray(it.options) || !it.options.length) continue;
        const field = it.kind === "forceAffinity"
          ? "forceAffinity"
          : (it.kind === "channelForceChoice" ? "channelForceChoice" : "classChoice");
        classFeatureChoices.push({
          id: it.id,
          kind: it.kind,
          field,
          title: it.title.replace(/\s+not chosen$/i, ""),
          detail: it.detail,
          options: [...it.options]
        });
      }
    }

    const hasAnyChoices = Boolean(
      forceClassCap > 0 ||
      techClassCap > 0 ||
      (featPowerGrant && featPowerGrant.count > 0) ||
      fightingStyleCap > 0 ||
      fightingMasteryCap > 0 ||
      lightsaberFormCap > 0 ||
      maneuverCap > 0 ||
      classOptionSpecs.some(o => o.cap > 0) ||
      skillExpertiseCap > 0 ||
      classFeatureChoices.length > 0 ||
      creatorStep5NestedCombatOptionSpecs(draft).length > 0
    );

    return {
      className: cls?.name || "",
      restrictions,
      isForceIns,
      isTechIns,
      innateBonus,
      forceClassCap,
      forceMaxLevel,
      forceKnownByClass,
      techClassCap,
      techMaxLevel,
      techKnownByClass,
      featPowerGrant,
      hasForce,
      hasTech,
      fightingStyleCap,
      fightingMasteryCap,
      lightsaberFormCap,
      maneuverCap,
      classOptionSpec,
      classOptionSpecs,
      skillExpertiseCap,
      classFeatureChoices,
      hasAnyChoices
    };
  }
  const l1 = cls?.levelChanges?.["1"] || {};
  const l1Feats = _l1FeatureTokenSet(cls);
  const restrictions = creatorDraftCastingRestrictions(draft);
  const isForceIns = restrictions.some(r => r.kind === "forceInsensitive");
  const isTechIns = restrictions.some(r => r.kind === "techInsensitive");
  const innateBonus = creatorInnateBonusPowers(draft);

  // 1. Class L1 Force & Tech casting
  const rawForceKnown = _parseL1Int(l1["Force Powers Known"]);
  const rawTechKnown = _parseL1Int(l1["Tech Powers Known"]);
  const rawMaxLvl = _parseL1Int(l1["Max Power Level"]);
  const forceClassCap = (!isForceIns && rawForceKnown > 0) ? rawForceKnown : 0;
  const forceMaxLevel = forceClassCap > 0 ? Math.max(0, rawMaxLvl || 1) : 0;
  const techClassCap = (!isTechIns && rawTechKnown > 0) ? rawTechKnown : 0;
  const techMaxLevel = techClassCap > 0 ? Math.max(0, rawMaxLvl || 1) : 0;

  // 2. Background Feat choice-based power grants (e.g., Force-Sensitive, Tech Dabbler)
  let featPowerGrant = null;
  if (feat?.choiceSpec && (feat.choiceSpec.kind === "forcePowers" || feat.choiceSpec.kind === "techPowers")) {
    const pType = feat.choiceSpec.kind === "forcePowers" ? "Force" : "Tech";
    const blocked = (pType === "Force" && isForceIns) || (pType === "Tech" && isTechIns);
    const atWillCount = Number(feat.choiceSpec.atWillCount) || 0;
    const leveledAtL1 = Array.isArray(feat.choiceSpec.leveledSlots)
      ? feat.choiceSpec.leveledSlots.filter(s => (Number(s.minLevel) || 1) <= 1)
      : [];
    const totalCount = atWillCount + leveledAtL1.length;
    if (!blocked && totalCount > 0) {
      const maxLvl = leveledAtL1.length ? Math.max(...leveledAtL1.map(s => Number(s.level) || 0)) : 0;
      featPowerGrant = {
        featName: feat.name,
        powerType: pType,
        count: totalCount,
        atWillCount,
        maxLevel: maxLvl,
        label: feat.name + " (" + totalCount + " bonus " + (maxLvl === 0 ? "at-will " : "") + pType + " power" + (totalCount === 1 ? "" : "s") + ")"
      };
    }
  }

  const hasForce = !isForceIns && (forceClassCap > 0 || featPowerGrant?.powerType === "Force" || innateBonus.force.length > 0);
  const hasTech = !isTechIns && (techClassCap > 0 || featPowerGrant?.powerType === "Tech" || innateBonus.tech.length > 0);

  // 3. L1 Fighting Styles (class feature + feat combatOptionGrant)
  let fightingStyleCap = l1Feats.has("fighting style") ? 1 : 0;
  const featCombatGrants = (feat?.effects || []).filter(e => e && e.type === "combatOptionGrant" && !e.temporary);
  const featAlreadyPickedStyleInStep4 = Boolean(
    draft?.background?.featChoice &&
    (feat?.choiceSpec?.kind === "fightingStyle" || featCombatGrants.some(cg => cg.kind === "fightingStyle"))
  );
  const featAlreadyPickedFormInStep4 = Boolean(
    draft?.background?.featChoice &&
    (feat?.choiceSpec?.kind === "lightsaberForm" || featCombatGrants.some(cg => cg.kind === "lightsaberForm"))
  );
  for (const cg of featCombatGrants) {
    if (cg.kind === "fightingStyle" && !featAlreadyPickedStyleInStep4) {
      fightingStyleCap += Math.max(1, Number(cg.count) || 1);
    }
  }

  // 4. L1 Lightsaber Forms & Maneuvers (class levelChanges + feat combatOptionGrant + selected L1 Fighting Style grants)
  let lightsaberFormCap = 0;
  let maneuverCap = _parseL1Int(l1["Maneuvers Known"]);
  const allSelectedStyleNames = [
    ...(pState?.fightingStyles || []),
    ..._creatorGrantedPoolValuesFromClassOptionChoices(draft, "fightingStyles"),
    ...(featAlreadyPickedStyleInStep4 && draft?.background?.featChoice ? [draft.background.featChoice] : [])
  ];
  const styleRecords = allSelectedStyleNames
    .map(nm => _crFightingStylesCatalog().find(s => _crNorm(s.name) === _crNorm(nm)))
    .filter(Boolean);
  const allCombatGrants = [
    ...featCombatGrants.filter(cg => !(cg.kind === "lightsaberForm" && featAlreadyPickedFormInStep4)),
    ...styleRecords.flatMap(s => (s.effects || []).filter(e => e && e.type === "combatOptionGrant" && !e.temporary))
  ];
  for (const cg of allCombatGrants) {
    if (cg.kind === "lightsaberForm") {
      lightsaberFormCap += Math.max(1, Number(cg.count) || 1);
    } else if (cg.kind === "maneuver") {
      maneuverCap += Math.max(1, Number(cg.count) || 1);
    }
  }

  // 5. L1 Class Customizations (data-driven via classPoolMeta + levelChanges["1"])
  let classOptionSpec = null;
  if (cls && typeof classPoolMeta === "function") {
    const meta = classPoolMeta(cls.name);
    if (meta?.levelCol) {
      const l1CustCap = _parseL1Int(l1[meta.levelCol]);
      if (l1CustCap > 0) {
        classOptionSpec = { cap: l1CustCap, poolName: meta.poolName, className: cls.name };
      }
    }
  }

  // 6. L1 Skill Expertise (data-driven via levelChanges["1"].Features containing "Expertise")
  const skillExpertiseCap = l1Feats.has("expertise") ? 2 : 0;

  const hasAnyChoices = Boolean(
    forceClassCap > 0 ||
    techClassCap > 0 ||
    (featPowerGrant && featPowerGrant.count > 0) ||
    fightingStyleCap > 0 ||
    lightsaberFormCap > 0 ||
    maneuverCap > 0 ||
    (classOptionSpec && classOptionSpec.cap > 0) ||
    skillExpertiseCap > 0 ||
    creatorStep5NestedCombatOptionSpecs(draft).length > 0
  );

  return {
    className: cls?.name || "",
    restrictions,
    isForceIns,
    isTechIns,
    innateBonus,
    forceClassCap,
    forceMaxLevel,
    techClassCap,
    techMaxLevel,
    featPowerGrant,
    hasForce,
    hasTech,
    fightingStyleCap,
    fightingMasteryCap: 0,
    lightsaberFormCap,
    maneuverCap,
    classOptionSpec,
    classOptionSpecs: classOptionSpec ? [classOptionSpec] : [],
    skillExpertiseCap,
    classFeatureChoices: [],
    hasAnyChoices
  };
}

function creatorStep5Relevant(draft) {
  const spec = creatorStep5Spec(draft);
  return Boolean(
    spec.hasAnyChoices ||
    (spec.innateBonus?.force?.length > 0) ||
    (spec.innateBonus?.tech?.length > 0)
  );
}

function creatorStep5DynamicLabels(spec) {
  const hasPowers = Boolean(
    spec && (
      spec.forceClassCap > 0 ||
      spec.techClassCap > 0 ||
      (spec.featPowerGrant && spec.featPowerGrant.count > 0) ||
      (spec.innateBonus?.force?.length > 0) ||
      (spec.innateBonus?.tech?.length > 0)
    )
  );
  const hasCombat = Boolean(
    spec && (spec.fightingStyleCap > 0 || spec.fightingMasteryCap > 0 || spec.lightsaberFormCap > 0 || spec.maneuverCap > 0)
  );
  const hasOtherOpts = Boolean(
    spec && ((spec.classOptionSpec && spec.classOptionSpec.cap > 0) || (spec.classOptionSpecs && spec.classOptionSpecs.some(o => o.cap > 0)) || spec.skillExpertiseCap > 0 || (spec.classFeatureChoices && spec.classFeatureChoices.length > 0))
  );
  if (hasPowers && !hasCombat && !hasOtherOpts) {
    return { title: "Powers", shortTitle: "Powers" };
  }
  if (!hasPowers && hasCombat && !hasOtherOpts) {
    return { title: "Combat Options", shortTitle: "Combat Options" };
  }
  if (!hasPowers && !hasCombat && hasOtherOpts) {
    if (spec.classOptionSpec?.poolName && spec.skillExpertiseCap <= 0) {
      return { title: spec.classOptionSpec.poolName, shortTitle: "Options" };
    }
    if (spec.skillExpertiseCap > 0 && !spec.classOptionSpec) {
      return { title: "Expertise", shortTitle: "Expertise" };
    }
    return { title: "Class Options", shortTitle: "Options" };
  }
  if (!hasPowers && hasCombat && hasOtherOpts) {
    return { title: "Combat & Options", shortTitle: "Options" };
  }
  return { title: "Powers & Options", shortTitle: "Powers & Options" };
}

function creatorVisibleSteps(draft) {
  const spec = creatorStep5Spec(draft);
  const showStep5 = Boolean(
    spec.hasAnyChoices ||
    (spec.innateBonus?.force?.length > 0) ||
    (spec.innateBonus?.tech?.length > 0)
  );
  const dyn5 = showStep5 ? creatorStep5DynamicLabels(creatorStep5Spec({ ...draft, powersAndOptions: null })) : null;
  const archClasses = creatorArchetypeClasses(draft);
  const showStep7 = archClasses.length > 0;
  const asiSlots = creatorAsiSlotList(draft);
  const showStep8 = asiSlots.length > 0;

  const ordered = [
    CREATOR_STEPS[0],
    CREATOR_STEPS[1],
    CREATOR_STEPS[2],
    CREATOR_STEPS[3]
  ];
  if (showStep7) {
    ordered.push({
      ...CREATOR_PROGRESSION_STEPS[0],
      title: archClasses.length > 1 ? "Archetypes" : "Archetype",
      shortTitle: archClasses.length > 1 ? "Archetypes" : "Archetype"
    });
  }
  if (showStep8) {
    ordered.push({ ...CREATOR_PROGRESSION_STEPS[1] });
  }
  if (showStep5) {
    ordered.push({
      ...CREATOR_STEPS[4],
      title: dyn5 ? dyn5.title : CREATOR_STEPS[4].title,
      shortTitle: dyn5 ? dyn5.shortTitle : CREATOR_STEPS[4].shortTitle
    });
  }
  ordered.push(CREATOR_STEPS[5]);

  return ordered.map((st, idx) => ({
    ...st,
    displayNum: idx + 1,
    visibleIndex: idx
  }));
}

function creatorDisplayStepNumber(draft, canonicalStepNum) {
  const vis = creatorVisibleSteps(draft);
  const hit = vis.find(s => s.num === canonicalStepNum);
  return hit ? hit.displayNum : canonicalStepNum;
}

function creatorKnownPowerNames(draft, powerType = "") {
  const pState = _ensurePowersDraft(draft);
  const innate = creatorInnateBonusPowers(draft);
  const out = [];
  const seen = new Set();
  const add = nm => {
    const rec = _crFindPower(nm);
    if (powerType && rec && _crNorm(rec.type) !== _crNorm(powerType)) return;
    const canon = rec?.name || String(nm || "").trim();
    if (!canon) return;
    const k = _crNorm(canon);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(canon);
  };
  for (const e of [...innate.force, ...innate.tech]) add(e.name);
  for (const nm of (pState?.featPowers || [])) add(nm);
  for (const nm of (pState?.forcePowers || [])) add(nm);
  for (const nm of (pState?.techPowers || [])) add(nm);
  return out;
}

function evaluateCreatorPowerChoice(draft, powerName, bucket = "force") {
  const spec = creatorStep5Spec(draft);
  const pState = _ensurePowersDraft(draft);
  const powerType = bucket === "tech" ? "Tech" : (bucket === "feat" ? (spec.featPowerGrant?.powerType || "Force") : "Force");
  const list = bucket === "tech" ? pState.techPowers : (bucket === "feat" ? pState.featPowers : pState.forcePowers);
  const cap = bucket === "tech" ? spec.techClassCap : (bucket === "feat" ? (spec.featPowerGrant?.count || 0) : spec.forceClassCap);
  const maxLevel = bucket === "tech" ? spec.techMaxLevel : (bucket === "feat" ? (spec.featPowerGrant?.maxLevel ?? 0) : spec.forceMaxLevel);
  const remainingBudget = Math.max(0, cap - list.length);
  const ownedNames = creatorKnownPowerNames(draft, powerType);

  return resolvePrerequisiteChain("power", powerName, null, null, {
    ownedNames,
    remainingBudget,
    maxLevel: isCreatorPrerequisitesDisabled(draft) ? 9 : maxLevel,
    powerType,
    castingRestrictions: spec.restrictions,
    ignorePrerequisites: isCreatorPrerequisitesDisabled(draft)
  });
}

function toggleCreatorPower(draft, powerName, bucket = "force") {
  const pState = _ensurePowersDraft(draft);
  if (!pState) return { ok: false, added: [], autoUnlocked: [], notice: "", reason: "Draft unavailable" };
  const rec = _crFindPower(powerName);
  const canon = rec?.name || String(powerName || "").trim();
  const key = bucket === "tech" ? "techPowers" : (bucket === "feat" ? "featPowers" : "forcePowers");
  const list = pState[key];
  const idx = list.findIndex(n => _crNorm(n) === _crNorm(canon));
  if (idx >= 0) {
    list.splice(idx, 1);
    const cascaded = [];
    let changed = !isCreatorPrerequisitesDisabled(draft);
    while (changed) {
      changed = false;
      const remainingKnown = new Set(creatorKnownPowerNames(draft, rec?.type || "").map(_crNorm));
      for (let i = list.length - 1; i >= 0; i--) {
        const depRec = _crFindPower(list[i]);
        const depPre = String(depRec?.prerequisite || "").trim();
        if (depPre && !remainingKnown.has(_crNorm(depPre))) {
          cascaded.unshift(list[i]);
          list.splice(i, 1);
          changed = true;
        }
      }
    }
    const notice = cascaded.length
      ? ("Removed " + canon + " and dependent power" + (cascaded.length > 1 ? "s" : "") + ": " + cascaded.join(", "))
      : "";
    pState.lastNotice = notice;
    return { ok: true, removed: canon, cascadedRemoved: cascaded, added: [], autoUnlocked: [], notice, reason: "" };
  }
  const evalRes = evaluateCreatorPowerChoice(draft, canon, bucket);
  if (!evalRes.canSelect) {
    return { ok: false, added: [], autoUnlocked: [], notice: "", reason: evalRes.reason || "Cannot select power" };
  }
  for (const nm of evalRes.chain) {
    if (!list.some(x => _crNorm(x) === _crNorm(nm))) {
      list.push(nm);
    }
  }
  const notice = evalRes.canAutoUnlock ? (evalRes.unlockNotice || "") : "";
  pState.lastNotice = notice;
  return {
    ok: true,
    added: [...evalRes.chain],
    autoUnlocked: [...evalRes.missingPrereqs],
    notice,
    reason: ""
  };
}

function _checkCreatorCombatOptionNonChain(draft, spec, entry) {
  const raw = String(entry?.prerequisite || "").trim();
  if (!raw) return { met: true, reason: "" };
  if (isCreatorPrerequisitesDisabled(draft)) return { met: true, reason: "", bypassed: true };
  const reasons = [];
  const profSkills = creatorDraftProficientSkills(draft);
  const profMatch = raw.match(/^Proficiency (?:in|with) (.+)$/i);
  if (profMatch) {
    const reqSkill = profMatch[1].trim();
    const hasSkill = [...profSkills].some(s => _crNorm(s) === _crNorm(reqSkill));
    if (!hasSkill) reasons.push("Requires proficiency in " + reqSkill);
  } else if (/^The ability to cast force powers$/i.test(raw)) {
    if (!spec.hasForce || spec.isForceIns) {
      reasons.push(spec.isForceIns ? "Blocked by Force-Insensitive" : "Requires forcecasting");
    }
  } else if (/^The ability to cast tech powers$/i.test(raw)) {
    if (!spec.hasTech || spec.isTechIns) {
      reasons.push(spec.isTechIns ? "Blocked by Tech-Insensitive" : "Requires techcasting");
    }
  } else if (/^Companion$/i.test(raw)) {
    reasons.push("Requires a Companion");
  }
  return { met: reasons.length === 0, reason: reasons.join(" · ") };
}

function evaluateCreatorCombatOption(draft, kind, optionName, opts = null) {
  const spec = creatorStep5Spec(draft);
  const pState = _ensurePowersDraft(draft);
  const targetClassName = opts?.className || spec.className;
  let classOptCap = spec.classOptionSpec?.cap || 0;
  let classOptList = pState.classOptions;
  if (kind === "classOption" && Array.isArray(spec.classOptionSpecs) && spec.classOptionSpecs.length) {
    const matchSpec = spec.classOptionSpecs.find(o => _crNorm(o.className) === _crNorm(targetClassName)) || spec.classOptionSpecs[0];
    classOptCap = matchSpec?.cap || 0;
    if (spec.classOptionSpecs.length > 1 && matchSpec) {
      const poolNames = new Set(_crClassOptionsCatalog().filter(o => _crNorm(o.className) === _crNorm(matchSpec.className)).map(o => _crNorm(o.name)));
      classOptList = pState.classOptions.filter(nm => poolNames.has(_crNorm(nm)));
    }
  }
  const keyMap = {
    fightingStyle: { list: pState.fightingStyles, cap: spec.fightingStyleCap, resKind: "fightingStyle" },
    fightingMastery: { list: pState.fightingMasteries, cap: spec.fightingMasteryCap || 0, resKind: "fightingMastery" },
    lightsaberForm: { list: pState.lightsaberForms, cap: spec.lightsaberFormCap, resKind: "lightsaberForm" },
    maneuver: { list: pState.maneuvers, cap: spec.maneuverCap, resKind: "maneuver" },
    classOption: { list: classOptList, cap: classOptCap, resKind: "classOption" }
  };
  const cfg = keyMap[kind];
  if (!cfg) return { canSelect: false, reason: "Unknown option kind", chain: [], missingPrereqs: [], canAutoUnlock: false, metDirectly: false };
  const feat = _crFindFeat(draft?.background?.featName);
  const featCombatGrants = (feat?.effects || []).filter(e => e && e.type === "combatOptionGrant" && !e.temporary);
  const step4Owned = [];
  if (draft?.background?.featChoice) {
    if (kind === "fightingStyle" && (feat?.choiceSpec?.kind === "fightingStyle" || featCombatGrants.some(cg => cg.kind === "fightingStyle"))) {
      step4Owned.push(draft.background.featChoice);
    } else if (kind === "lightsaberForm" && (feat?.choiceSpec?.kind === "lightsaberForm" || featCombatGrants.some(cg => cg.kind === "lightsaberForm"))) {
      step4Owned.push(draft.background.featChoice);
    }
  }
  const poolPropMap = {
    fightingStyle: "fightingStyles",
    fightingMastery: "fightingMasteries",
    lightsaberForm: "lightsaberForms",
    maneuver: "maneuvers"
  };
  const nestedGranted = poolPropMap[kind] ? _creatorGrantedPoolValuesFromClassOptionChoices(draft, poolPropMap[kind]) : [];
  const ownedNames = [...new Set([...cfg.list, ...step4Owned, ...nestedGranted])];
  const remainingBudget = Math.max(0, cfg.cap - cfg.list.length);
  const entries = creatorClassEntries(draft);
  const matchCls = entries.find(e => _crNorm(e.name) === _crNorm(targetClassName)) || entries[0];
  const effectiveClsLvl = matchCls ? matchCls.levels : 1;
  return resolvePrerequisiteChain(cfg.resKind, optionName, null, null, {
    ownedNames,
    remainingBudget,
    className: matchCls?.name || spec.className,
    classLevel: effectiveClsLvl,
    ignorePrerequisites: isCreatorPrerequisitesDisabled(draft),
    checkNonChain: kind === "classOption"
      ? undefined
      : (entry => _checkCreatorCombatOptionNonChain(draft, spec, entry))
  });
}

function toggleCreatorCombatOption(draft, kind, optionName, opts = null) {
  const pState = _ensurePowersDraft(draft);
  const propMap = {
    fightingStyle: "fightingStyles",
    fightingMastery: "fightingMasteries",
    lightsaberForm: "lightsaberForms",
    maneuver: "maneuvers",
    classOption: "classOptions"
  };
  const prop = propMap[kind];
  if (!pState || !prop) return { ok: false, added: [], autoUnlocked: [], notice: "", reason: "Invalid option" };
  const list = pState[prop];
  const idx = list.findIndex(n => _crNorm(n) === _crNorm(optionName));
  if (idx >= 0) {
    list.splice(idx, 1);
    const cascaded = [];
    if (!isCreatorPrerequisitesDisabled(draft) && (kind === "maneuver" || kind === "classOption")) {
      const cat = kind === "maneuver" ? _crManeuversCatalog() : _crClassOptionsCatalog();
      let changed = true;
      while (changed) {
        changed = false;
        const knownNow = new Set(list.map(_crNorm));
        for (let i = list.length - 1; i >= 0; i--) {
          const dep = cat.find(e => _crNorm(e?.name) === _crNorm(list[i]));
          const rawPre = String(dep?.prerequisite || "").trim();
          if (!rawPre) continue;
          let unmet = false;
          if (kind === "maneuver" && /\bmaneuver$/i.test(rawPre)) {
            let reqNm = rawPre.replace(/\s+maneuver$/i, "").trim();
            if (_crNorm(reqNm) === _crNorm(dep.name)) reqNm = reqNm.replace(/\s*\((?:Improved|Greater)\)$/i, "").trim();
            if (reqNm && !knownNow.has(_crNorm(reqNm))) unmet = true;
          } else if (kind === "classOption") {
            const parts = rawPre.split(",").map(s => s.trim()).filter(Boolean);
            for (const part of parts) {
              if (/^\d+(?:st|nd|rd|th)\s+level$/i.test(part)) continue;
              const parentOpt = cat.find(o => _crNorm(o?.name) === _crNorm(part));
              if (parentOpt && !knownNow.has(_crNorm(parentOpt.name))) {
                unmet = true;
                break;
              }
            }
          }
          if (unmet) {
            cascaded.unshift(list[i]);
            list.splice(i, 1);
            changed = true;
          }
        }
      }
    }
    // Prune dependent nested choices, lightsaber forms, and maneuvers if a granting option was removed
    _pruneCreatorNestedOptionChoices(draft);
    const nextSpec = creatorStep5Spec(draft);
    if (pState.lightsaberForms.length > nextSpec.lightsaberFormCap) {
      pState.lightsaberForms = pState.lightsaberForms.slice(0, nextSpec.lightsaberFormCap);
    }
    if (pState.maneuvers.length > nextSpec.maneuverCap) {
      pState.maneuvers = pState.maneuvers.slice(0, nextSpec.maneuverCap);
    }
    _pruneCreatorNestedOptionChoices(draft);
    const notice = cascaded.length
      ? ("Removed " + optionName + " and dependent option" + (cascaded.length > 1 ? "s" : "") + ": " + cascaded.join(", "))
      : "";
    pState.lastNotice = notice;
    return { ok: true, removed: optionName, cascadedRemoved: cascaded, added: [], autoUnlocked: [], notice, reason: "" };
  }
  const evalRes = evaluateCreatorCombatOption(draft, kind, optionName, opts);
  if (!evalRes.canSelect) {
    return { ok: false, added: [], autoUnlocked: [], notice: "", reason: evalRes.reason || "Cannot select option" };
  }
  for (const nm of evalRes.chain) {
    if (!list.some(x => _crNorm(x) === _crNorm(nm))) list.push(nm);
  }
  const notice = evalRes.canAutoUnlock ? (evalRes.unlockNotice || "") : "";
  pState.lastNotice = notice;
  return {
    ok: true,
    added: [...evalRes.chain],
    autoUnlocked: [...evalRes.missingPrereqs],
    notice,
    reason: ""
  };
}

function creatorDraftExpertiseEligibleTools(draft) {
  const profTools = creatorDraftProficientTools(draft);
  if (!profTools.length) return [];
  const base = _buildCreatorBasePreview(draft);
  if (!base || typeof characterProficiencies !== "function") return profTools;
  const bgState = _ensureBackgroundDraft(draft);
  if (bgState?.selectedTools) base.session.backgroundChoices = { ...bgState.selectedTools };
  const preFeatTools = new Set();
  for (const [, entry] of creatorStep1And2GrantedTools(draft)) preFeatTools.add(entry.name);
  for (const e of creatorClassEntries(draft)) {
    if (!e.isStarting && e.multiclassTool) preFeatTools.add(e.multiclassTool);
  }
  for (const rep of Object.values(bgState?.fixedToolReplacements || {})) {
    if (rep) preFeatTools.add(rep);
  }
  if (preFeatTools.size) {
    base.profile.customProficiencies = [...new Set([...(base.profile.customProficiencies || []), ...preFeatTools])];
  }
  const alreadyExp = new Set(
    (characterProficiencies(base.profile, base.session).tools || [])
      .filter(t => t && (t.autoExpertise || /\(Expertise\)$/i.test(String(t.name || ""))))
      .map(t => _crNorm(String(t.name || "").replace(/\s*\(Expertise\)$/i, "")))
  );
  return alreadyExp.size ? profTools.filter(t => !alreadyExp.has(_crNorm(t))) : profTools;
}

function toggleCreatorSkillExpertise(draft, skillName) {
  const pState = _ensurePowersDraft(draft);
  const spec = creatorStep5Spec(draft);
  if (!pState || spec.skillExpertiseCap <= 0) return false;
  const prof = creatorDraftProficientSkills(draft);
  if (!prof.has(skillName)) return false;
  const idx = pState.skillExpertise.indexOf(skillName);
  if (idx >= 0) {
    pState.skillExpertise.splice(idx, 1);
    return true;
  }
  if (pState.skillExpertise.length + pState.toolExpertise.length >= spec.skillExpertiseCap) return false;
  pState.skillExpertise.push(skillName);
  return true;
}

function toggleCreatorToolExpertise(draft, toolName) {
  const pState = _ensurePowersDraft(draft);
  const spec = creatorStep5Spec(draft);
  if (!pState || spec.skillExpertiseCap <= 0) return false;
  const eligTools = creatorDraftExpertiseEligibleTools(draft);
  if (!eligTools.includes(toolName)) return false;
  const idx = pState.toolExpertise.indexOf(toolName);
  if (idx >= 0) {
    pState.toolExpertise.splice(idx, 1);
    return true;
  }
  if (pState.skillExpertise.length + pState.toolExpertise.length >= spec.skillExpertiseCap) return false;
  pState.toolExpertise.push(toolName);
  return true;
}


function toggleClassL1Skill(draft, skillName) {
  if (!draft || !draft.classL1) return false;
  const cls = _crFindClass(draft.classL1.name);
  if (!cls) return false;
  const { count, pool } = classSkillPool(cls);
  if (!pool.includes(skillName)) return false;
  const list = Array.isArray(draft.classL1.skills) ? [...draft.classL1.skills] : [];
  const idx = list.indexOf(skillName);
  if (idx >= 0) {
    list.splice(idx, 1);
    draft.classL1.skills = list;
    return true;
  }
  if (list.length >= count) return false;
  list.push(skillName);
  draft.classL1.skills = list;
  return true;
}

// ── Modal Controller & DOM Rendering ─────────────────────────────────────────

let _creatorDraft = createEmptyCreatorDraft();
let _creatorSpeciesQuery = "";
let _creatorSpeciesSource = "all";
const _creatorExpandedPickers = new Set();
let _creatorStep3EditSpeciesAsi = false;
let _creatorBgQuery = "";
let _creatorBgSource = "all";
let _creatorBgFeatQuery = "";
let _creatorForcePowerQuery = "";
let _creatorForcePowerAlign = "all";
let _creatorForcePowerLevel = "all";
let _creatorForceAvailOnly = false;
let _creatorTechPowerQuery = "";
let _creatorTechPowerLevel = "all";
let _creatorFeatPowerQuery = "";
let _creatorFeatPowerAlign = "all";

// ── Step 6 Pure Helpers (Starting Gear, Credit Shop, Review & Native Save) ───

function _ensureGearDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  if (!draft.gear || typeof draft.gear !== "object") {
    draft.gear = createEmptyCreatorDraft().gear;
  }
  const g = draft.gear;
  if (!g.packChoices || typeof g.packChoices !== "object") g.packChoices = {};
  if (!g.subChoices || typeof g.subChoices !== "object") g.subChoices = {};
  if (!g.shopCart || typeof g.shopCart !== "object") g.shopCart = {};
  if (!g.shopPacks || typeof g.shopPacks !== "object") g.shopPacks = {};
  if (!g.shopItemState || typeof g.shopItemState !== "object") g.shopItemState = {};
  return g;
}

function _parseLeadingQuantity(phrase) {
  const wordNums = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 };
  const s = String(phrase || "").trim();
  const numM = s.match(/^(\d+)\s+(.+)$/);
  if (numM) return { quantity: Math.max(1, Number(numM[1]) || 1), rest: numM[2].trim() };
  const wordM = s.match(/^(one|two|three|four|five|six|ten)\s+(.+)$/i);
  if (wordM) return { quantity: wordNums[wordM[1].toLowerCase()] || 1, rest: wordM[2].trim() };
  return { quantity: 1, rest: s };
}

function parseClassEquipmentLines(cls) {
  const rawLines = Array.isArray(cls?.equipmentLines) ? cls.equipmentLines : [];
  const parsed = [];
  rawLines.forEach((raw, idx) => {
    const clean = String(raw || "").replace(/^\s*[-*•]+\s*/, "").trim();
    if (!clean) return;
    if (/\*\(a\)\*/i.test(clean)) {
      const parts = clean.split(/\*\(([a-z])\)\*/i);
      const options = [];
      for (let i = 1; i + 1 < parts.length; i += 2) {
        const letter = String(parts[i] || "").toLowerCase();
        const text = String(parts[i + 1] || "")
          .replace(/,\s*or\s*$/i, "")
          .replace(/\s+or\s*$/i, "")
          .replace(/,\s*$/i, "")
          .trim();
        const cleanOpt = typeof stripOrFormatInlineMarkdown === "function"
          ? stripOrFormatInlineMarkdown(text, { singleLine: true })
          : text;
        if (cleanOpt) options.push({ optionIndex: options.length, letter, label: cleanOpt });
      }
      if (options.length) {
        parsed.push({ lineIndex: idx, isChoice: true, raw: clean, options });
      }
    } else {
      const cleanFixed = typeof stripOrFormatInlineMarkdown === "function"
        ? stripOrFormatInlineMarkdown(clean, { singleLine: true })
        : clean;
      parsed.push({ lineIndex: idx, isChoice: false, raw: clean, label: cleanFixed || clean });
    }
  });
  return parsed;
}

function creatorDraftProficientTools(draft) {
  const out = [];
  const seen = new Set();
  const add = name => {
    const clean = String(name || "").trim();
    const k = _crNorm(clean);
    if (!k || seen.has(k)) return;
    seen.add(k);
    out.push(clean);
  };
  for (const [, entry] of creatorStep1And2GrantedTools(draft)) add(entry.name);
  for (const e of creatorClassEntries(draft)) {
    if (!e.isStarting && e.multiclassTool) add(e.multiclassTool);
  }
  const bgState = _ensureBackgroundDraft(draft);
  const bg = _crFindBackground(bgState?.name);
  if (bg) {
    const fixed = backgroundFixedGrants(bg);
    for (const tl of fixed.tools) add(tl);
    for (const rep of Object.values(bgState.fixedToolReplacements || {})) add(rep);
    for (const arr of Object.values(bgState.selectedTools || {})) {
      for (const tl of (Array.isArray(arr) ? arr : [])) add(tl);
    }
  }
  const bgFeat = _crFindFeat(bgState?.featName);
  if (bgFeat) {
    const toolCats = new Set(["Tool", "Kit", "GamingSet", "MusicalInstrument"]);
    const allToolsNorm = new Set((typeof SW5E_ALL_TOOLS !== "undefined" && Array.isArray(SW5E_ALL_TOOLS) ? SW5E_ALL_TOOLS : []).map(_crNorm));
    const maybeAddTool = val => {
      const clean = String(val || "").trim();
      if (!clean) return;
      const eq = _crFindEquipment(clean);
      if ((eq && toolCats.has(eq.category)) || allToolsNorm.has(_crNorm(clean))) add(eq ? eq.name : clean);
    };
    for (const ef of (bgFeat.effects || [])) {
      if (ef?.type === "proficiency" && (ef.kind === "tool" || ef.kind === "skillOrTool") && ef.target && !String(ef.target).startsWith("$")) {
        maybeAddTool(ef.target);
      }
    }
    if (bgState.featChoice) maybeAddTool(bgState.featChoice);
    for (const v of (Array.isArray(bgState.featMultiChoice) ? bgState.featMultiChoice : [])) maybeAddTool(v);
  }
  return out.sort((a, b) => a.localeCompare(b));
}

function _buildCreatorProficiencyPreview(draft) {
  const sp = _crFindSpecies(draft?.species?.name);
  const cls = _crFindClass(draft?.classL1?.name);
  if (!cls) return null;
  const bgState = _ensureBackgroundDraft(draft);
  const bgFeat = _crFindFeat(bgState?.featName);
  const selectedFeats = [];
  if (bgFeat) {
    selectedFeats.push({
      instanceId: "feat-0",
      name: bgFeat.name,
      source: bgState?.name || "Background",
      rules: bgFeat.rules || bgFeat.description || bgFeat.summary || "",
      abilityChoice: bgState.featAbilityChoice || "",
      choice: bgState.featChoice || "",
      ...(Array.isArray(bgState.featMultiChoice) && bgState.featMultiChoice.length ? { multiChoice: [...bgState.featMultiChoice] } : {})
    });
  }
  const profile = {
    level: 1,
    species: sp?.name || "",
    className: cls.name,
    classes: [{ name: cls.name, levels: 1, archetype: "", hitDie: Number(cls.hitDie) || 8, isStarting: true }],
    baseScores: { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 },
    selectedFeats
  };
  const session = {
    feats: selectedFeats,
    speciesChoice: draft?.species?.speciesChoice || "",
    speciesTraitChoices: draft?.species?.traitChoices || {},
    equipped: []
  };
  return { profile, session };
}

function _creatorFallbackWeaponProficient(draft, rule) {
  if (!rule || rule.category !== "Weapon") return false;
  const cls = _crFindClass(draft?.classL1?.name);
  if (!cls) return true;
  const rawWepText = (Array.isArray(cls.weaponProficiencies) ? cls.weaponProficiencies : []).join(", ").toLowerCase();
  const wepCls = rule.proficiencyClassification || rule.classification || "";
  const props = Array.isArray(rule.properties) ? rule.properties.map(p => String(p || "").toLowerCase()) : [];
  const hasProp = tok => props.some(p => p === tok || p.startsWith(tok + " ") || p.startsWith(tok + "("));

  if (wepCls === "SimpleBlaster" && (rawWepText.includes("all blasters") || rawWepText.includes("simple blasters"))) return true;
  if (wepCls === "SimpleVibroweapon" && (rawWepText.includes("all vibroweapons") || rawWepText.includes("simple vibroweapons"))) return true;
  if (wepCls === "SimpleLightweapon" && (rawWepText.includes("all lightweapons") || rawWepText.includes("simple lightweapons"))) return true;

  if (wepCls === "MartialBlaster") {
    if (rawWepText.includes("all blasters")) return true;
    const lackM = rawWepText.match(/martial blasters that lack the ([^;]+)/);
    if (lackM) {
      const banned = ["auto", "dexterity", "heavy", "special", "strength", "two-handed"].filter(t => lackM[1].includes(t));
      if (!banned.some(hasProp)) return true;
    } else if (/martial blasters(?:\s|$|,)/.test(rawWepText) && !rawWepText.includes("martial blasters with")) {
      return true;
    }
  }
  if (wepCls === "MartialVibroweapon") {
    if (rawWepText.includes("all vibroweapons")) return true;
    const lackM = rawWepText.match(/martial vibroweapons that lack the ([^;]+)/);
    if (lackM) {
      const banned = ["auto", "dexterity", "heavy", "special", "strength", "two-handed"].filter(t => lackM[1].includes(t));
      if (!banned.some(hasProp)) return true;
    } else if (rawWepText.includes("martial vibroweapons with the finesse property")) {
      if (hasProp("finesse")) return true;
    } else if (/martial vibroweapons(?:\s|$|,)/.test(rawWepText)) {
      return true;
    }
  }
  if (wepCls === "MartialLightweapon") {
    if (rawWepText.includes("all lightweapons")) return true;
    if (rawWepText.includes("martial lightweapons with the finesse property")) {
      if (hasProp("finesse")) return true;
    } else if (/martial lightweapons(?:\s|$|,)/.test(rawWepText)) {
      return true;
    }
  }
  // Check explicit weapon proficiencies from species traitChoices & background feat choices
  const normName = _crNorm(rule.name);
  for (const arr of Object.values(draft?.species?.traitChoices || {})) {
    if (Array.isArray(arr) && arr.some(v => _crNorm(v) === normName)) return true;
  }
  const bgState = _ensureBackgroundDraft(draft);
  if (bgState?.featChoice && _crNorm(bgState.featChoice) === normName) return true;
  if (Array.isArray(bgState?.featMultiChoice) && bgState.featMultiChoice.some(v => _crNorm(v) === normName)) return true;
  return false;
}

function creatorProficientWeaponsMatching(draft, classList) {
  const set = new Set(classList);
  const candidates = _crEquipmentCatalog().filter(e => e.category === "Weapon" && set.has(e.classification));
  const preview = _buildCreatorProficiencyPreview(draft);
  if (!preview) return candidates.map(e => e.name).sort((a, b) => a.localeCompare(b));
  const useEngine = typeof characterTraits === "function";
  const runFilter = () => candidates.filter(e => useEngine
    ? isWeaponProficient(preview.profile, preview.session, e)
    : _creatorFallbackWeaponProficient(draft, e)
  );
  const filtered = useEngine && typeof withEffectCache === "function" ? withEffectCache(runFilter) : runFilter();
  return (filtered.length ? filtered : candidates).map(e => e.name).sort((a, b) => a.localeCompare(b));
}

function creatorIsArmorProficient(draft, armorItem) {
  if (!armorItem || armorItem.category !== "Armor") return false;
  const preview = _buildCreatorProficiencyPreview(draft);
  if (!preview) return true;
  const profs = new Set();
  if (typeof characterTraits === "function") {
    const tr = characterTraits(preview.profile, preview.session);
    for (const p of (tr?.armorProficiencies || [])) profs.add(p);
  } else {
    const cls = _crFindClass(draft?.classL1?.name);
    for (const entry of (cls?.armorProficiencies || [])) {
      const low = String(entry || "").toLowerCase();
      if (low.includes("all armor")) { profs.add("Light"); profs.add("Medium"); profs.add("Heavy"); profs.add("Shield"); }
      else {
        if (low.includes("light")) { profs.add("Light"); profs.add("Shield"); }
        if (low.includes("medium")) { profs.add("Medium"); profs.add("Shield"); }
        if (low.includes("heavy")) { profs.add("Heavy"); profs.add("Shield"); }
        if (low.includes("shield")) profs.add("Shield");
      }
    }
    const bgFeat = _crFindFeat(draft?.background?.featName);
    for (const ef of (bgFeat?.effects || [])) {
      if (ef?.type === "proficiency" && ef.kind === "armor" && ef.target) {
        const low = String(ef.target).toLowerCase();
        if (low.includes("all")) { profs.add("Light"); profs.add("Medium"); profs.add("Heavy"); profs.add("Shield"); }
        else {
          if (low.includes("light")) { profs.add("Light"); profs.add("Shield"); }
          if (low.includes("medium")) { profs.add("Medium"); profs.add("Shield"); }
          if (low.includes("heavy")) { profs.add("Heavy"); profs.add("Shield"); }
          if (low.includes("shield")) profs.add("Shield");
        }
      }
    }
  }
  if (armorItem.armor === "Shield") {
    const nm = String(armorItem.name || "").toLowerCase();
    if (nm.startsWith("heavy ")) return profs.has("Heavy");
    if (nm.startsWith("medium ")) return profs.has("Medium");
    if (nm.startsWith("light ")) return profs.has("Light") || profs.has("Shield");
    return profs.has("Shield");
  }
  return profs.has(armorItem.armor);
}


function _weaponsMatchingClasses(classList) {
  const set = new Set(classList);
  return _crEquipmentCatalog()
    .filter(e => e.category === "Weapon" && set.has(e.classification))
    .map(e => e.name)
    .sort((a, b) => a.localeCompare(b));
}

function _subChoiceForEquipmentSegment(rawSeg, draft, slotKey) {
  const { quantity, rest } = _parseLeadingQuantity(rawSeg);
  const clean = rest.replace(/^(?:a|an|one|the)\s+/i, "").trim();
  const low = _crNorm(clean);

  // 1. Official Equipment Pack
  const pack = _crFindEquipmentPack(clean);
  if (pack) return { kind: "pack", pack, quantity };

  // 2. Direct catalog item
  const direct = _crFindEquipment(clean);
  if (direct) return { kind: "item", item: direct, name: direct.name, quantity };

  // 3. Compound shield choice: "light or medium physical shield"
  if (/light\s+or\s+medium\s+physical\s+shield/i.test(low)) {
    const opts = ["Light physical shield", "Medium physical shield"].filter(n => _crFindEquipment(n));
    return { kind: "subChoice", slotKey, label: "Shield", quantity, options: opts, defaultValue: opts[0] || "" };
  }

  // 4. "blaster rifle or simple blaster"
  if (/blaster\s+rifle\s+or\s+simple\s+blaster/i.test(low)) {
    const opts = [...new Set(["Blaster rifle", ..._weaponsMatchingClasses(["SimpleBlaster"])])].filter(n => _crFindEquipment(n));
    return { kind: "subChoice", slotKey, label: "Blaster", quantity, options: opts, defaultValue: "Blaster rifle" };
  }

  // 5. "vibroweapon or heavy pistol"
  if (/vibroweapon\s+or\s+heavy\s+pistol/i.test(low)) {
    const opts = [...new Set(["Heavy pistol", ..._weaponsMatchingClasses(["SimpleVibroweapon", "MartialVibroweapon"])])].filter(n => _crFindEquipment(n));
    return { kind: "subChoice", slotKey, label: "Weapon", quantity, options: opts, defaultValue: "Vibroblade" };
  }

  // 6. Proficient tool / specialist's kit
  if (/specialist'?s\s+kit\s+with\s+which\s+you\s+are\s+proficient/i.test(low)) {
    const allKits = (typeof SW5E_SPECIALIST_KITS !== "undefined" ? SW5E_SPECIALIST_KITS : []).filter(k => _crFindEquipment(k));
    const profTools = creatorDraftProficientTools(draft);
    const profKits = allKits.filter(k => profTools.some(t => _crNorm(t) === _crNorm(k)));
    const opts = profKits.length ? profKits : allKits;
    return { kind: "subChoice", slotKey, label: "Specialist's Kit", quantity, options: opts, defaultValue: opts[0] || "" };
  }
  if (/tool\s+with\s+which\s+you\s+are\s+proficient/i.test(low)) {
    const profTools = creatorDraftProficientTools(draft).filter(t => _crFindEquipment(t));
    const fallbackTools = _crEquipmentCatalog().filter(e => e.category === "Tool" || e.category === "Kit").map(e => e.name).sort((a, b) => a.localeCompare(b));
    const opts = profTools.length ? profTools : fallbackTools;
    return { kind: "subChoice", slotKey, label: "Proficient Tool", quantity, options: opts, defaultValue: opts[0] || "" };
  }

  // 7. Generic weapon classification pickers
  const wantsProf = /with\s+which\s+you\s+are\s+proficient/i.test(low);
  if (/simple\s+lightweapons?\s+or\s+vibroweapons?/i.test(low)) {
    const opts = _weaponsMatchingClasses(["SimpleLightweapon", "SimpleVibroweapon"]);
    return { kind: "subChoice", slotKey, label: "Simple Lightweapon or Vibroweapon", quantity, options: opts, defaultValue: opts.includes("Lightsaber") ? "Lightsaber" : (opts[0] || "") };
  }
  if (/lightweapons?\s+or\s+vibroweapons?/i.test(low)) {
    const baseCls = ["SimpleLightweapon", "MartialLightweapon", "SimpleVibroweapon", "MartialVibroweapon"];
    const opts = wantsProf ? creatorProficientWeaponsMatching(draft, baseCls) : _weaponsMatchingClasses(baseCls);
    return { kind: "subChoice", slotKey, label: "Lightweapon or Vibroweapon", quantity, options: opts, defaultValue: opts.includes("Lightsaber") ? "Lightsaber" : (opts[0] || "") };
  }
  if (/simple\s+lightweapons?/i.test(low)) {
    const opts = _weaponsMatchingClasses(["SimpleLightweapon"]);
    return { kind: "subChoice", slotKey, label: "Simple Lightweapon", quantity, options: opts, defaultValue: opts.includes("Lightsaber") ? "Lightsaber" : (opts[0] || "") };
  }
  if (/simple\s+vibroweapons?/i.test(low)) {
    const opts = _weaponsMatchingClasses(["SimpleVibroweapon"]);
    return { kind: "subChoice", slotKey, label: "Simple Vibroweapon", quantity, options: opts, defaultValue: opts.includes("Vibrodagger") ? "Vibrodagger" : (opts[0] || "") };
  }
  if (/simple\s+blasters?/i.test(low)) {
    const opts = _weaponsMatchingClasses(["SimpleBlaster"]);
    return { kind: "subChoice", slotKey, label: "Simple Blaster", quantity, options: opts, defaultValue: opts.includes("Blaster pistol") ? "Blaster pistol" : (opts[0] || "") };
  }
  if (/vibroweapons?/i.test(low)) {
    const baseCls = ["SimpleVibroweapon", "MartialVibroweapon"];
    const opts = wantsProf ? creatorProficientWeaponsMatching(draft, baseCls) : _weaponsMatchingClasses(baseCls);
    return { kind: "subChoice", slotKey, label: "Vibroweapon", quantity, options: opts, defaultValue: opts.includes("Vibroblade") ? "Vibroblade" : (opts[0] || "") };
  }

  return { kind: "custom", name: clean || rawSeg, quantity };
}

function decomposeEquipmentClause(clause, draft, slotPrefix = "line") {
  const raw = String(clause || "").trim();
  if (!raw) return [];
  // Split on ", and ", ", ", or " and " without breaking "or" sub-clauses
  const segs = raw
    .split(/,\s*and\s+|,\s+|\s+and\s+/i)
    .map(s => s.trim())
    .filter(Boolean);
  const out = [];
  segs.forEach((seg, idx) => {
    const gr = _subChoiceForEquipmentSegment(seg, draft, slotPrefix + ":" + idx);
    if (gr.kind === "subChoice" && gr.quantity > 1) {
      for (let q = 1; q <= gr.quantity; q++) {
        out.push({
          ...gr,
          slotKey: gr.slotKey + ":" + q,
          legacySlotKey: gr.slotKey,
          label: gr.label + " " + q,
          quantity: 1
        });
      }
    } else {
      out.push(gr);
    }
  });
  return out;
}

function _resolveBackgroundEquipmentChoicePool(spec, draft = null) {
  if (!spec || typeof spec !== "object") return { options: [], defaultValue: "" };
  const groupMap = {
    artisanImplements: typeof SW5E_ARTISAN_IMPLEMENTS !== "undefined" ? SW5E_ARTISAN_IMPLEMENTS : [],
    gamingSet: typeof SW5E_GAMING_SETS !== "undefined" ? SW5E_GAMING_SETS : [],
    musicalInstrument: typeof SW5E_MUSICAL_INSTRUMENTS !== "undefined" ? SW5E_MUSICAL_INSTRUMENTS : [],
    specialistKit: typeof SW5E_SPECIALIST_KITS !== "undefined" ? SW5E_SPECIALIST_KITS : [],
    allTools: (_crAllToolsList().length
      ? _crAllToolsList()
      : _crEquipmentCatalog().filter(e => e.category === "Tool" || e.category === "Kit" || e.category === "GamingSet" || e.category === "MusicalInstrument").map(e => e.name))
  };
  const pool = [];
  const seen = new Set();
  const addOpt = name => {
    const eq = _crFindEquipment(name);
    if (!eq) return;
    const k = _crNorm(eq.name);
    if (seen.has(k)) return;
    seen.add(k);
    pool.push(eq.name);
  };
  const profTools = draft ? creatorDraftProficientTools(draft) : [];
  const profSet = new Set(profTools.map(_crNorm));

  if (spec.poolKind === "proficientTool") {
    for (const t of profTools) addOpt(t);
    if (!pool.length) {
      if (Array.isArray(spec.options) && spec.options.length) {
        for (const o of spec.options) addOpt(o);
      } else {
        for (const t of groupMap.allTools) addOpt(t);
      }
    }
  } else {
    if (groupMap[spec.poolKind]) {
      for (const o of groupMap[spec.poolKind]) addOpt(o);
    }
    for (const grp of (Array.isArray(spec.optionGroups) ? spec.optionGroups : [])) {
      for (const o of (groupMap[grp] || [])) addOpt(o);
    }
    for (const o of (Array.isArray(spec.options) ? spec.options : [])) addOpt(o);
  }

  let finalOpts = pool;
  if (spec.filterToProficient && profSet.size) {
    const profMatches = pool.filter(o => profSet.has(_crNorm(o)));
    if (profMatches.length) finalOpts = profMatches;
  }
  finalOpts = [...finalOpts].sort((a, b) => a.localeCompare(b));
  const bgPickedSet = new Set(Object.values(draft?.background?.selectedTools || {}).flat().map(_crNorm).filter(Boolean));
  const profPreferred = spec.preferProficient !== false
    ? (finalOpts.find(o => bgPickedSet.has(_crNorm(o))) || finalOpts.find(o => profSet.has(_crNorm(o))))
    : "";
  return {
    options: finalOpts,
    defaultValue: profPreferred || finalOpts[0] || ""
  };
}

function resolveBackgroundEquipmentSlotSelections(choiceSlots, subChoices = null) {
  const resolved = new Map();
  const usedByGroup = new Map();
  for (const gr of (Array.isArray(choiceSlots) ? choiceSlots : [])) {
    if (!gr || !gr.slotKey || !Array.isArray(gr.options) || !gr.options.length) continue;
    const groupKey = gr.distinct ? (gr.distinctGroupKey || gr.slotKey) : "";
    let used = groupKey ? usedByGroup.get(groupKey) : null;
    if (groupKey && !used) {
      used = new Set();
      usedByGroup.set(groupKey, used);
    }
    const picked = subChoices?.[gr.slotKey];
    let chosen = "";
    if (picked && gr.options.includes(picked) && (!used || !used.has(picked))) {
      chosen = picked;
    } else if (gr.defaultValue && gr.options.includes(gr.defaultValue) && (!used || !used.has(gr.defaultValue))) {
      chosen = gr.defaultValue;
    } else {
      chosen = (used ? gr.options.find(o => !used.has(o)) : "") || gr.defaultValue || gr.options[0] || "";
    }
    if (chosen) {
      resolved.set(gr.slotKey, chosen);
      if (used) used.add(chosen);
    }
  }
  return resolved;
}

function parseBackgroundEquipment(bg, draft = null) {
  const text = String(bg?.equipment || "").trim();
  if (!text) return { credits: 0, items: [], customItems: [], choiceSlots: [] };
  let credits = 0;
  const items = [];
  const customItems = [];
  const choiceSlots = [];
  const rawChoices = Array.isArray(bg?.equipmentChoices) ? bg.equipmentChoices : [];
  const replaceClauses = new Set(rawChoices.map(c => _crNorm(c?.replaceClause)).filter(Boolean));
  const bgKey = _crNorm(bg?.name || "bg");
  const profTools = draft ? creatorDraftProficientTools(draft) : [];
  const profSet = new Set(profTools.map(_crNorm));
  rawChoices.forEach((spec, idx) => {
    const { options, defaultValue } = _resolveBackgroundEquipmentChoicePool(spec, draft);
    if (!options.length) return;
    const count = Math.max(1, Math.floor(Number(spec.count) || 1));
    const baseSlotKey = "bgEq:" + bgKey + ":" + idx;
    if (count === 1) {
      choiceSlots.push({
        kind: "subChoice",
        slotKey: baseSlotKey,
        distinctGroupKey: baseSlotKey,
        label: spec.label || "Background Equipment",
        quantity: 1,
        options,
        defaultValue,
        distinct: Boolean(spec.distinct)
      });
    } else {
      const usedDefaults = new Set();
      for (let q = 1; q <= count; q++) {
        let def = "";
        if (spec.preferProficient !== false) {
          def = options.find(o => profSet.has(_crNorm(o)) && !usedDefaults.has(o)) || "";
        }
        if (!def) def = options.find(o => !usedDefaults.has(o)) || defaultValue || options[0] || "";
        if (def) usedDefaults.add(def);
        choiceSlots.push({
          kind: "subChoice",
          slotKey: baseSlotKey + ":" + q,
          distinctGroupKey: baseSlotKey,
          label: (spec.label || "Background Equipment") + " " + q,
          quantity: 1,
          options,
          defaultValue: def,
          distinct: Boolean(spec.distinct)
        });
      }
    }
  });
  // Split top-level clauses ignoring parentheses
  const rawParts = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "(") depth++;
    else if (ch === ")" && depth > 0) depth--;
    if (ch === "," && depth === 0) {
      if (cur.trim()) rawParts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) rawParts.push(cur.trim());
  // Split trailing "and a (belt )pouch/purse containing ..." when the source omits the Oxford comma
  const parts = [];
  for (const seg of rawParts) {
    const splitM = seg.match(/^(.+?)\s+and\s+((?:a\s+)?(?:belt\s+)?(?:pouch|purse)\s+containing\b.+|\d[\d,]*\s*(?:cr\b|credits?\b)\.?)$/i);
    if (splitM && splitM[1].trim()) {
      parts.push(splitM[1].trim(), splitM[2].trim());
    } else {
      parts.push(seg);
    }
  }

  for (let rawPart of parts) {
    rawPart = rawPart.replace(/^and\s+/i, "").trim();
    if (!rawPart) continue;
    if (replaceClauses.has(_crNorm(rawPart))) continue;
    // Extract currency clauses (excluding item descriptions like "jewelry worth 100 cr")
    const isCurrencyClause = /\d[\d,]*\s*(?:cr\b|credits?\b)/i.test(rawPart)
      && !/\bworth\s+\d[\d,]*\s*(?:cr\b|credits?\b)/i.test(rawPart);
    if (isCurrencyClause) {
      const crMatch = rawPart.match(/(\d[\d,]*)\s*(?:cr\b|credits?\b)/i);
      if (crMatch) {
        credits += Math.max(0, Number(String(crMatch[1]).replace(/,/g, "")) || 0);
      }
      if (/\bpouch\b/i.test(rawPart)) {
        const pouchItem = _crFindEquipment("Pouch");
        if (pouchItem) items.push({ name: pouchItem.name, quantity: 1, catalogItem: pouchItem });
      }
      continue;
    }
    const { quantity, rest } = _parseLeadingQuantity(rawPart);
    // Check rations pattern "N days field rations"
    const ratM = rawPart.match(/(\d+)\s+days?(?:'|\s+of)?\s+field\s+rations/i);
    if (ratM) {
      const rItem = _crFindEquipment("Field rations (one day's)");
      if (rItem) {
        items.push({ name: rItem.name, quantity: Math.max(1, Number(ratM[1]) || 1), catalogItem: rItem });
        continue;
      }
    }
    // Check fibercord cable length pattern "50 feet of fibercord cable"
    const cableM = rawPart.match(/(\d+)\s*(?:ft\.?|feet)\s+(?:of\s+)?fibercord\s+cable/i);
    if (cableM) {
      const cItem = _crFindEquipment("Fibercord cable, 50 ft (rolled)");
      if (cItem) {
        items.push({ name: cItem.name, quantity: Math.max(1, Math.round((Number(cableM[1]) || 50) / 50)), catalogItem: cItem });
        continue;
      }
    }
    const cleaned = rest
      .replace(/\([^)]*\)/g, "")
      .replace(/^(?:a|an|one|the)\s+/i, "")
      .replace(/^set\s+of\s+/i, "")
      .replace(/\s+including\s+.+$/i, "")
      .trim();
    const hit = _crFindEquipment(cleaned);
    if (hit) {
      items.push({ name: hit.name, quantity, catalogItem: hit });
    } else {
      const niceName = rawPart.charAt(0).toUpperCase() + rawPart.slice(1);
      customItems.push({ name: niceName, quantity: 1 });
    }
  }
  return { credits, items, customItems, choiceSlots };
}

function creatorStartingWealthBudget(draft) {
  const cls = _crFindClass(draft?.classL1?.name);
  const bgState = _ensureBackgroundDraft(draft);
  const formula = parseStartingWealthFormula(cls?.startingWealthVariant);
  const level = creatorTotalLevel(draft);
  const phbBase = phbWealthByLevel(level);
  const speciesBonus = startingCreditsPerLevelProfBonus({ species: draft?.species?.name || "", level }, null);
  let baseBudget = 0;
  let sourceLabel = "Unset";
  const hasStaleL1Roll = level > 1 && Array.isArray(bgState?.rolledWealthDice) && bgState.rolledWealthDice.length > 0;
  if (!hasStaleL1Roll && bgState && bgState.rolledWealthCredits !== null && Number.isFinite(Number(bgState.rolledWealthCredits))) {
    baseBudget = Math.max(0, Math.floor(Number(bgState.rolledWealthCredits)));
    sourceLabel = bgState.rolledWealthDice?.length
      ? ("Rolled (" + bgState.rolledWealthDice.join(" + ") + ")")
      : "Custom / Average";
  } else if (level > 1) {
    baseBudget = phbBase;
    sourceLabel = "Level " + level + " Wealth (Player's Handbook Ch. 5)";
  } else if (formula) {
    baseBudget = formula.avg;
    sourceLabel = "Average (" + formula.label + ")";
  }
  return {
    budget: baseBudget + speciesBonus,
    baseBudget,
    speciesBonus,
    phbBase,
    level,
    sourceLabel,
    formula
  };
}

function creatorShopSpent(draft) {
  const gState = _ensureGearDraft(draft);
  if (!gState) return 0;
  let spent = 0;
  for (const [name, qty] of Object.entries(gState.shopCart || {})) {
    const q = Math.max(0, Math.floor(Number(qty) || 0));
    if (!q) continue;
    const item = _crFindEquipment(name);
    if (item) spent += (Number(item.cost) || 0) * q;
  }
  for (const [packName, qty] of Object.entries(gState.shopPacks || {})) {
    const q = Math.max(0, Math.floor(Number(qty) || 0));
    if (!q) continue;
    const pack = _crFindEquipmentPack(packName);
    if (pack) spent += (Number(pack.cost) || 0) * q;
  }
  return spent;
}

function creatorShopRemaining(draft) {
  const { budget } = creatorStartingWealthBudget(draft);
  return budget - creatorShopSpent(draft);
}

function adjustCreatorShopItem(draft, itemName, delta) {
  const gState = _ensureGearDraft(draft);
  const item = _crFindEquipment(itemName);
  if (!gState || !item) return { ok: false, reason: "Item not found" };
  const step = Math.trunc(Number(delta) || 0);
  if (!step) return { ok: false, reason: "Zero delta" };
  const cur = Math.max(0, Math.floor(Number(gState.shopCart[item.name]) || 0));
  const next = cur + step;
  if (next < 0) return { ok: false, reason: "Quantity cannot be negative" };
  if (step > 0) {
    const rem = creatorShopRemaining(draft);
    const cost = (Number(item.cost) || 0) * step;
    if (cost > rem) {
      return { ok: false, reason: "Not enough credits (" + cost.toLocaleString() + " cr needed, " + rem.toLocaleString() + " cr left)" };
    }
  }
  if (next === 0) delete gState.shopCart[item.name];
  else gState.shopCart[item.name] = next;
  _pruneCreatorShopItemState(draft);
  return { ok: true, quantity: next, remaining: creatorShopRemaining(draft) };
}

function adjustCreatorShopPack(draft, packName, delta) {
  const gState = _ensureGearDraft(draft);
  const pack = _crFindEquipmentPack(packName);
  if (!gState || !pack) return { ok: false, reason: "Pack not found" };
  const step = Math.trunc(Number(delta) || 0);
  if (!step) return { ok: false, reason: "Zero delta" };
  const cur = Math.max(0, Math.floor(Number(gState.shopPacks[pack.name]) || 0));
  const next = cur + step;
  if (next < 0) return { ok: false, reason: "Quantity cannot be negative" };
  if (step > 0) {
    const rem = creatorShopRemaining(draft);
    const cost = (Number(pack.cost) || 0) * step;
    if (cost > rem) {
      return { ok: false, reason: "Not enough credits (" + cost.toLocaleString() + " cr needed, " + rem.toLocaleString() + " cr left)" };
    }
  }
  if (next === 0) delete gState.shopPacks[pack.name];
  else gState.shopPacks[pack.name] = next;
  _pruneCreatorShopItemState(draft);
  return { ok: true, quantity: next, remaining: creatorShopRemaining(draft) };
}

function _pruneCreatorShopItemState(draft) {
  const gState = _ensureGearDraft(draft);
  if (!gState || !gState.shopItemState) return;
  const present = new Set();
  for (const [name, qty] of Object.entries(gState.shopCart || {})) {
    if ((Math.floor(Number(qty) || 0)) > 0) {
      const it = _crFindEquipment(name);
      if (it) present.add(it.name);
    }
  }
  for (const [packName, qty] of Object.entries(gState.shopPacks || {})) {
    if ((Math.floor(Number(qty) || 0)) > 0) {
      const pk = _crFindEquipmentPack(packName);
      if (pk) {
        for (const pi of pk.items) {
          const it = _crFindEquipment(pi.name);
          if (it) present.add(it.name);
        }
      }
    }
  }
  for (const key of Object.keys(gState.shopItemState)) {
    if (!present.has(key)) {
      delete gState.shopItemState[key];
      continue;
    }
    const st = gState.shopItemState[key];
    if (st && st.containerName && !present.has(st.containerName)) {
      delete st.containerName;
      delete st.pocketIndex;
    }
  }
}

function _crContainerCompLabel(comp, compCount) {
  if (!comp || compCount <= 1) return "";
  if (comp.kind === "hiddenPocket") return "Hidden pocket";
  if (comp.kind === "bulkStorage") return "Main";
  if (comp.kind === "ammoSlot") return "Ammo slots";
  if (comp.kind === "weaponHolster") return "Holster";
  return "Pocket " + (comp.pocketIndex + 1);
}

function _crFormatCompOccupancy(comp, occ) {
  if (!comp || !occ) return "";
  if (occ.maxPockets !== null && comp.kind !== "ammoSlot") {
    const base = occ.usedPockets + " / " + occ.maxPockets + (occ.maxPockets === 1 ? " pocket" : " pockets");
    return occ.maxWeightLb !== null ? (base + " (" + occ.usedWeightLb + " / " + occ.maxWeightLb + " lb)") : base;
  }
  if (occ.maxAmmoSlots !== null) {
    return occ.usedAmmoSlots + " / " + occ.maxAmmoSlots + " ammo slots";
  }
  if (occ.maxWeightLb !== null) {
    return occ.usedWeightLb + " / " + occ.maxWeightLb + " lb";
  }
  return occ.children.length + (occ.children.length === 1 ? " item" : " items");
}

function _crFormatCompConstraints(comp) {
  if (!comp) return "";
  const parts = [];
  if (comp.maxItemWeightLb !== null) {
    parts.push((comp.maxItemWeightExclusive ? "< " : "≤ ") + comp.maxItemWeightLb + " lb/item");
  }
  if (comp.ammoFamily) {
    const fams = [comp.ammoFamily, ...(comp.alternateAmmo || []).map(a => a.ammoFamily)].filter(Boolean);
    parts.push(fams.join(" / "));
  } else if (comp.allowedCategories?.length) {
    parts.push(comp.allowedCategories.join(", ") + " only");
  }
  if (comp.hiddenInvestigationDc !== null) {
    parts.push("DC " + comp.hiddenInvestigationDc + " Investigation");
  }
  return parts.join(" · ");
}

function _crFormatContainerSummary(item, session) {
  if (!item || typeof item !== "object" || item.stored === true) return "";
  const comps = containerCompartments(item);
  if (!comps.length) return "";
  const active = activeContainers(session).find(c => c.containerId && c.containerId === item.id);
  if (!active) return "Equip to use pockets";
  const occ = containerOccupancy(item, session);
  if (comps.length === 1) return _crFormatCompOccupancy(comps[0], occ.compartments[0]);
  return occ.compartments.map((co, i) => {
    const lbl = _crContainerCompLabel(comps[i], comps.length);
    return (lbl ? (lbl + ": ") : "") + _crFormatCompOccupancy(comps[i], co);
  }).join(" · ");
}

function _crFormatItemContainerLabel(item, session) {
  if (!item || typeof item !== "object" || item.stored === true || !item.containerId) return "";
  const list = session?.equipped || [];
  const parent = list.find(e => e && e.id === item.containerId);
  if (!parent) return "";
  const comps = containerCompartments(parent);
  const pIdx = Number.isInteger(item.pocketIndex) && item.pocketIndex >= 0 && item.pocketIndex < comps.length ? item.pocketIndex : 0;
  const comp = comps[pIdx] || comps[0] || null;
  const parts = [];
  if (comps.length > 1) {
    const lbl = _crContainerCompLabel(comp, comps.length);
    if (lbl) parts.push(lbl);
  }
  const byId = new Map(list.filter(e => e && e.id).map(e => [e.id, e]));
  let ancestorStored = parent.stored === true;
  const seen = new Set([item.id, parent.id].filter(Boolean));
  for (let cur = parent.containerId; cur && !ancestorStored;) {
    if (seen.has(cur)) break;
    seen.add(cur);
    const anc = byId.get(cur);
    if (!anc) break;
    if (anc.stored === true) { ancestorStored = true; break; }
    cur = anc.containerId;
  }
  if (ancestorStored) parts.push("stored off-person");
  else if (comp?.requiresEquipped && !(parent.equipped === true && !(parent.equippedQty != null && Number(parent.equippedQty) <= 0))) parts.push("unequipped");
  return "In " + parent.name + (parts.length ? (" (" + parts.join(", ") + ")") : "");
}

function _openCreatorContainerPickerModal(draft, item, session, trigger, onSaved) {
  if (!draft || !item || item.stored === true) return;
  const gState = _ensureGearDraft(draft);
  const containers = (session?.equipped || []).filter(c => c && c.id && c.id !== item.id && c.stored !== true && containerCompartments(c).length > 0);
  if (!containers.length && !item.containerId) return;
  const { dialog, form, body, confirm } = createModalFrame("Container placement · " + item.name, trigger, { size: "reading" });
  confirm.textContent = "Save placement";
  const intro = appendText(body, "p", "Place " + item.name + " in an on-person container pocket or carry it loose. On-person containers still count toward carried weight unless exempted by the container — use Store off-person to drop carried weight.");
  intro.className = "muted";
  const statusEl = appendText(body, "p", "");
  statusEl.className = "muted";
  const listEl = appendText(body, "div", "");
  listEl.className = "directChips has-summaries";
  let selected = item.containerId ? { containerId: item.containerId, containerName: (containers.find(c => c.id === item.containerId)?.name || ""), pocketIndex: Number.isInteger(item.pocketIndex) && item.pocketIndex >= 0 ? item.pocketIndex : 0 } : null;
  if (selected && !selected.containerName) selected = null;
  const describeSelected = () => {
    if (!selected) return "Selected: On person (loose)";
    const par = containers.find(c => c.id === selected.containerId);
    if (!par) return "Selected: On person (loose)";
    const comps = containerCompartments(par);
    const comp = comps[selected.pocketIndex] || comps[0];
    const lbl = _crContainerCompLabel(comp, comps.length);
    return "Selected: " + par.name + (lbl ? (" · " + lbl) : "");
  };
  const renderOptions = () => {
    statusEl.textContent = describeSelected();
    listEl.replaceChildren();
    const looseBtn = document.createElement("button");
    looseBtn.type = "button";
    looseBtn.dataset.containerTarget = "loose";
    looseBtn.setAttribute("aria-pressed", String(selected === null));
    appendText(looseBtn, "span", "On person (loose)").className = "pickerChipLabel";
    appendText(looseBtn, "span", "Carried on your character outside any container").className = "pickerRowSub";
    looseBtn.addEventListener("click", () => {
      selected = null;
      renderOptions();
    });
    listEl.append(looseBtn);
    for (const cItem of containers) {
      const comps = containerCompartments(cItem);
      for (const comp of comps) {
        const fit = canPlaceItemInContainer(item, cItem, session, comp.pocketIndex);
        const occ = containerOccupancy(cItem, session, comp.pocketIndex).compartments[0];
        const occText = _crFormatCompOccupancy(comp, occ);
        const constraintText = _crFormatCompConstraints(comp);
        const isCurrent = Boolean(selected && selected.containerId === cItem.id && selected.pocketIndex === comp.pocketIndex);
        const compLbl = _crContainerCompLabel(comp, comps.length);
        const title = cItem.name + (compLbl ? (" · " + compLbl) : "");
        const subParts = [occText, constraintText].filter(Boolean);
        if (!fit.ok) subParts.push("Unavailable: " + fit.reason);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.containerId = String(cItem.id);
        btn.dataset.containerName = String(cItem.name);
        btn.dataset.pocketIndex = String(comp.pocketIndex);
        btn.setAttribute("aria-pressed", String(isCurrent));
        if (!fit.ok && !isCurrent) btn.disabled = true;
        appendText(btn, "span", title).className = "pickerChipLabel";
        appendText(btn, "span", subParts.join(" · ")).className = "pickerRowSub";
        btn.addEventListener("click", () => {
          if (!fit.ok) return;
          selected = { containerId: cItem.id, containerName: cItem.name, pocketIndex: comp.pocketIndex };
          renderOptions();
        });
        listEl.append(btn);
      }
    }
  };
  renderOptions();
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    dialog.close();
    const st = gState.shopItemState[item.name] || (gState.shopItemState[item.name] = {});
    if (!selected) {
      delete st.containerName;
      delete st.pocketIndex;
    } else {
      st.containerName = selected.containerName;
      st.pocketIndex = selected.pocketIndex;
      st.stored = false;
    }
    if (typeof onSaved === "function") onSaved();
  });
  dialog.showModal();
}

function resolveCreatorStartingGear(draft) {
  const gState = _ensureGearDraft(draft);
  const bgState = _ensureBackgroundDraft(draft);
  const cls = _crFindClass(draft?.classL1?.name);
  const bg = bgState?.isCustom ? _crFindBackground(bgState?.customEquipSourceBg) : _crFindBackground(bgState?.name);
  const mode = bgState?.equipmentMode === "wealth" ? "wealth" : "pack";

  const mergedCatalog = new Map(); // normName -> { name, quantity, item }
  const customList = [];
  const addCatalog = (name, qty = 1) => {
    const item = _crFindEquipment(name);
    if (!item) return;
    const key = _crNorm(item.name);
    const prev = mergedCatalog.get(key);
    if (prev) prev.quantity += qty;
    else mergedCatalog.set(key, { name: item.name, quantity: qty, item });
  };

  const classLines = parseClassEquipmentLines(cls);
  const bgParsed = parseBackgroundEquipment(bg, draft);
  const speciesBonus = startingCreditsPerLevelProfBonus({ species: draft?.species?.name || "", level: creatorTotalLevel(draft) }, null);
  let credits = 0;
  let budget = 0;
  let spent = 0;

  if (mode === "pack") {
    for (const line of classLines) {
      let clause = line.label || "";
      let prefix = "l" + line.lineIndex;
      if (line.isChoice) {
        const chosenIdx = Number.isInteger(gState?.packChoices?.[line.lineIndex])
          ? Math.max(0, Math.min(line.options.length - 1, gState.packChoices[line.lineIndex]))
          : 0;
        const opt = line.options[chosenIdx] || line.options[0];
        clause = opt?.label || "";
        prefix = "l" + line.lineIndex + "o" + chosenIdx;
      }
      const grants = decomposeEquipmentClause(clause, draft, prefix);
      for (const gr of grants) {
        if (gr.kind === "pack") {
          for (const pi of gr.pack.items) addCatalog(pi.name, pi.quantity * (gr.quantity || 1));
        } else if (gr.kind === "item") {
          addCatalog(gr.name, gr.quantity || 1);
        } else if (gr.kind === "subChoice") {
          const picked = gState?.subChoices?.[gr.slotKey] || (gr.legacySlotKey ? gState?.subChoices?.[gr.legacySlotKey] : "");
          const chosen = picked && gr.options.includes(picked) ? picked : gr.defaultValue;
          if (chosen) addCatalog(chosen, gr.quantity || 1);
        } else if (gr.kind === "custom" && gr.name) {
          customList.push({ name: gr.name, quantity: gr.quantity || 1 });
        }
      }
    }
    for (const bi of bgParsed.items) addCatalog(bi.name, bi.quantity || 1);
    const bgGearPickedMap = resolveBackgroundEquipmentSlotSelections(bgParsed.choiceSlots, gState?.subChoices);
    for (const gr of (bgParsed.choiceSlots || [])) {
      const chosen = bgGearPickedMap.get(gr.slotKey);
      if (chosen) addCatalog(chosen, gr.quantity || 1);
    }
    for (const ci of bgParsed.customItems) customList.push({ name: ci.name, quantity: ci.quantity || 1 });
    if (bgState?.isCustom && !bg) {
      const cText = String(bgState.customEquipText || "").trim();
      if (cText) {
        for (const piece of cText.split(",").map(s => s.trim()).filter(Boolean)) {
          customList.push({ name: piece, quantity: 1 });
        }
      }
      credits = Math.max(0, Math.floor(Number(bgState.customEquipCredits) || 0)) + speciesBonus;
    } else {
      credits = bgParsed.credits + speciesBonus;
    }
  } else {
    const wb = creatorStartingWealthBudget(draft);
    budget = wb.budget;
    spent = creatorShopSpent(draft);
    credits = Math.max(0, budget - spent);
    for (const [name, qty] of Object.entries(gState?.shopCart || {})) {
      const q = Math.max(0, Math.floor(Number(qty) || 0));
      if (q > 0) addCatalog(name, q);
    }
    for (const [packName, qty] of Object.entries(gState?.shopPacks || {})) {
      const q = Math.max(0, Math.floor(Number(qty) || 0));
      const pack = _crFindEquipmentPack(packName);
      if (q > 0 && pack) {
        for (const pi of pack.items) addCatalog(pi.name, pi.quantity * q);
      }
    }
  }

  // Auto-equip first armor, first shield, weapons, and requiresEquipped containers for immediate Play View readiness
  let equippedArmor = false;
  let equippedShield = false;
  const items = [];
  const itemByName = new Map();
  let idx = 0;
  const shopState = mode === "wealth" ? (gState?.shopItemState || {}) : {};
  for (const entry of mergedCatalog.values()) {
    const it = entry.item;
    const st = shopState[entry.name] || null;
    const stored = mode === "wealth" && st?.stored === true;
    const reqEquipContainer = mode === "wealth" && containerCompartments({ name: entry.name }).some(c => c.requiresEquipped);
    let equipped = false;
    if (!stored) {
      if (it.category === "Armor") {
        if (creatorIsArmorProficient(draft, it)) {
          if (it.armor === "Shield") {
            if (!equippedShield) { equipped = true; equippedShield = true; }
          } else if (!equippedArmor) {
            equipped = true;
            equippedArmor = true;
          }
        }
      } else if (it.category === "Weapon") {
        equipped = true;
      } else if (mode === "wealth" && reqEquipContainer) {
        equipped = st?.equipped !== false;
      }
    }
    const row = {
      id: "creator-item-" + (idx++),
      name: entry.name,
      quantity: entry.quantity,
      equipped,
      stored,
      damageBonus: 0,
      damageOverride: null,
      attackBonus: 0,
      toHitOverride: null
    };
    items.push(row);
    itemByName.set(entry.name, row);
  }
  if (mode === "wealth") {
    const tempSession = { equipped: items };
    const savedParentStates = [];
    for (const row of items) {
      const comps = containerCompartments(row);
      if (!comps.length) continue;
      const needsEquipTemp = comps.some(c => c.requiresEquipped) && row.equipped !== true;
      if (row.stored === true || needsEquipTemp) {
        savedParentStates.push({ row, stored: row.stored, equipped: row.equipped });
        row.stored = false;
        if (needsEquipTemp) row.equipped = true;
      }
    }
    for (const row of items) {
      const st = shopState[row.name];
      if (!st || st.stored === true || !st.containerName) continue;
      const parent = itemByName.get(st.containerName);
      if (!parent || parent.id === row.id) continue;
      const pIdx = Number.isInteger(st.pocketIndex) && st.pocketIndex >= 0 ? st.pocketIndex : 0;
      assignItemToContainer(tempSession, row.id, parent.id, pIdx);
    }
    for (const saved of savedParentStates) {
      saved.row.stored = saved.stored;
      saved.row.equipped = saved.equipped;
    }
  }
  for (const ci of customList) {
    items.push({
      id: "creator-custom-" + (idx++),
      name: ci.name,
      quantity: ci.quantity,
      equipped: false,
      stored: false,
      damageBonus: 0,
      damageOverride: null,
      attackBonus: 0,
      toHitOverride: null,
      customRule: {
        name: ci.name,
        category: "Gear",
        cost: 0,
        weight: 0,
        properties: [],
        description: "Starting background gear."
      }
    });
  }

  return {
    mode,
    items,
    credits,
    budget,
    spent,
    speciesBonus,
    remaining: mode === "wealth" ? (budget - spent) : credits,
    classLines,
    bgParsed
  };
}

function creatorCarryingSummary(character, draft = null) {
  if (character && character.profile && character.session) {
    const cs = carryingStats(character.profile, character.session);
    const status = cs.overloaded ? "overloaded"
      : cs.overCapacity ? "overCapacity"
      : cs.heavilyEncumbered ? "heavilyEncumbered"
      : cs.encumbered ? "encumbered"
      : "normal";
    const statusLabel = cs.overloaded ? "Overloaded (> Push/Drag/Lift)"
      : cs.overCapacity ? "Over Capacity (Speed 5 ft)"
      : cs.heavilyEncumbered ? "Heavily Encumbered (−20 ft, Disadv)"
      : cs.encumbered ? "Encumbered (−10 ft)"
      : "Unencumbered";
    return { ...cs, status, statusLabel };
  }
  const abBd = draft ? creatorAbilityBreakdown(draft) : null;
  const strRow = abBd?.rows?.find(r => r.ability === "Strength");
  const str = Number(character?.profile?.baseScores?.Strength ?? strRow?.total ?? 10) || 10;
  const sp = _crFindSpecies(character?.profile?.species || draft?.species?.name);
  const sz = character?.session?.sizeOverride || draft?.species?.halfHumanSize || sp?.size || "Medium";
  const sizeMult = sz === "Tiny" ? 0.5 : sz === "Large" ? 2 : sz === "Huge" ? 4 : sz === "Gargantuan" ? 8 : 1;
  const encumberedAt = Math.floor(str * 5 * sizeMult);
  const heavilyEncumberedAt = Math.floor(str * 10 * sizeMult);
  const capacity = Math.floor(str * 15 * sizeMult);
  const maxLoad = capacity * 2;
  const items = character?.session?.equipped || (draft ? resolveCreatorStartingGear(draft).items : []);
  const byId = new Map(items.filter(e => e && e.id).map(e => [e.id, e]));
  let carriedRaw = 0;
  for (const eq of items) {
    let storedDeep = eq.stored === true;
    const seen = new Set([eq.id].filter(Boolean));
    for (let cur = eq.containerId; cur && !storedDeep;) {
      if (seen.has(cur)) break;
      seen.add(cur);
      const anc = byId.get(cur);
      if (!anc) break;
      if (anc.stored === true) { storedDeep = true; break; }
      cur = anc.containerId;
    }
    if (storedDeep) continue;
    const rule = _crFindEquipment(eq.name) || eq.customRule;
    const wt = Number(rule?.weight) || 0;
    carriedRaw += wt * Math.max(1, Number(eq.quantity) || 1);
  }
  const carried = Math.round(carriedRaw * 10) / 10;
  const overloaded = carried > maxLoad;
  const overCapacity = !overloaded && carried > capacity;
  const heavilyEncumbered = !overloaded && !overCapacity && carried > heavilyEncumberedAt;
  const encumbered = !overloaded && !overCapacity && !heavilyEncumbered && carried > encumberedAt;
  const status = overloaded ? "overloaded"
    : overCapacity ? "overCapacity"
    : heavilyEncumbered ? "heavilyEncumbered"
    : encumbered ? "encumbered"
    : "normal";
  const statusLabel = overloaded ? "Overloaded (> Push/Drag/Lift)"
    : overCapacity ? "Over Capacity (Speed 5 ft)"
    : heavilyEncumbered ? "Heavily Encumbered (−20 ft, Disadv)"
    : encumbered ? "Encumbered (−10 ft)"
    : "Unencumbered";
  return {
    mode: "variant",
    carried,
    exemptWeight: 0,
    exemptCount: 0,
    exemptSources: [],
    encumberedAt,
    heavilyEncumberedAt,
    capacity,
    maxLoad,
    encumbered,
    heavilyEncumbered,
    overCapacity,
    overloaded,
    hasDisadvantage: overloaded || overCapacity || heavilyEncumbered,
    status,
    statusLabel
  };
}

function buildCreatorCharacter(draft) {
  if (!draft || typeof draft !== "object") return null;
  const sp = _crFindSpecies(draft.species?.name);
  const cls = _crFindClass(draft.classL1?.name);
  if (!sp || !cls) return null;

  const entries = creatorClassEntries(draft);
  const startEntry = entries.find(e => e.isStarting) || entries[0];
  const totalLevel = creatorTotalLevel(draft);
  const prog = _ensureProgressionDraft(draft);
  const bgState = _ensureBackgroundDraft(draft);
  const pState = _ensurePowersDraft(draft);
  const bg = _crFindBackground(bgState?.name);
  const abBd = creatorAbilityBreakdown(draft);
  const gearRes = resolveCreatorStartingGear(draft);

  const allAbs = _crAbilitiesList();
  const baseScores = {};
  const scoreOverrides = {};
  for (const ab of allAbs) {
    const row = abBd.rows.find(r => r.ability === ab);
    baseScores[ab] = row && row.total !== null ? row.total : 10;
    scoreOverrides[ab] = null;
  }

  // Skills: starting class + secondary multiclass + species (fixed & choices) + background + overlap replacements + feat grants + Step 5 expertise
  const allSkills = _crAllSkillsList();
  const baseTraining = {};
  const explicitTraining = {};
  const profSet = new Set();
  const featExpSet = new Set();
  for (const sk of (draft.classL1?.skills || [])) if (allSkills.includes(sk)) profSet.add(sk);
  for (const e of entries) {
    if (!e.isStarting && e.multiclassSkill && allSkills.includes(e.multiclassSkill)) profSet.add(e.multiclassSkill);
  }
  for (const sk of creatorSpeciesGrantedSkills(draft)) {
    if (allSkills.includes(sk)) profSet.add(sk);
  }
  if (bgState.isCustom) {
    for (const sk of (bgState.skills || [])) {
      if (allSkills.includes(sk)) profSet.add(sk);
    }
  } else if (bg && Array.isArray(bg.skills)) {
    for (const sk of (bgState.skills || [])) {
      if (!bg.skills.includes(sk)) continue;
      const swapped = bgState.skillSwaps?.[sk];
      if (swapped && allSkills.includes(swapped)) profSet.add(swapped);
      else profSet.add(sk);
    }
    for (const [origSk, rep] of Object.entries(bgState.skillReplacements || {})) {
      if (bgState.skillSwaps?.[origSk]) continue;
      if (allSkills.includes(rep)) profSet.add(rep);
    }
  }
  const _crBuildMeta = typeof withEffectCache === "function"
    ? withEffectCache(() => ({ pSpec: creatorStep5Spec(draft), draftProfSkills: creatorDraftProficientSkills(draft) }))
    : { pSpec: creatorStep5Spec(draft), draftProfSkills: creatorDraftProficientSkills(draft) };
  const pSpec = _crBuildMeta.pSpec;
  const activeForcePowers = pSpec.forceClassCap > 0 ? pState.forcePowers.slice(0, pSpec.forceClassCap) : [];
  const activeTechPowers = pSpec.techClassCap > 0 ? pState.techPowers.slice(0, pSpec.techClassCap) : [];
  const activeFeatPowers = pSpec.featPowerGrant ? pState.featPowers.slice(0, pSpec.featPowerGrant.count) : [];
  const activeFightingStyles = pSpec.fightingStyleCap > 0 ? pState.fightingStyles.slice(0, pSpec.fightingStyleCap) : [];
  const activeFightingMasteries = pSpec.fightingMasteryCap > 0 ? pState.fightingMasteries.slice(0, pSpec.fightingMasteryCap) : [];
  const activeLightsaberForms = pSpec.lightsaberFormCap > 0 ? pState.lightsaberForms.slice(0, pSpec.lightsaberFormCap) : [];
  const activeManeuvers = pSpec.maneuverCap > 0 ? pState.maneuvers.slice(0, pSpec.maneuverCap) : [];
  const totalOptCap = Array.isArray(pSpec.classOptionSpecs) && pSpec.classOptionSpecs.length
    ? pSpec.classOptionSpecs.reduce((s, o) => s + (o.cap || 0), 0)
    : (pSpec.classOptionSpec?.cap || 0);
  const activeClassOptions = totalOptCap > 0 ? pState.classOptions.slice(0, totalOptCap) : [];
  const activeSkillExpertise = pSpec.skillExpertiseCap > 0 ? pState.skillExpertise.slice(0, pSpec.skillExpertiseCap) : [];
  const activeToolExpertise = pSpec.skillExpertiseCap > 0
    ? pState.toolExpertise.slice(0, Math.max(0, pSpec.skillExpertiseCap - activeSkillExpertise.length))
    : [];
  const draftProfSkills = _crBuildMeta.draftProfSkills;
  // Apply feat-granted skill proficiencies & upgradeToExpertise after non-feat base proficiencies
  const _applyFeatSkillGrants = (fRec, fChoice, fMulti) => {
    if (!fRec) return;
    for (const eff of (Array.isArray(fRec.effects) ? fRec.effects : [])) {
      if (eff && eff.type === "proficiency" && eff.kind === "skill" && eff.target && allSkills.includes(eff.target)) {
        if (eff.upgradeToExpertise && profSet.has(eff.target)) featExpSet.add(eff.target);
        else profSet.add(eff.target);
      }
    }
    if (fChoice && allSkills.includes(fChoice)) profSet.add(fChoice);
    for (const mc of (Array.isArray(fMulti) ? fMulti : [])) {
      if (mc && allSkills.includes(mc)) profSet.add(mc);
    }
  };
  _applyFeatSkillGrants(_crFindFeat(bgState?.featName), bgState?.featChoice, bgState?.featMultiChoice);
  for (const sInfo of creatorAsiSlotList(draft)) {
    const sl = prog?.asiSlots?.[sInfo.key];
    if (!sl || sl.mode !== "feat" || !sl.featName) continue;
    _applyFeatSkillGrants(_crFindFeat(sl.featName), sl.featChoice, sl.featMultiChoice);
  }
  const expSet = new Set([
    ...activeSkillExpertise.filter(sk => allSkills.includes(sk) && (profSet.has(sk) || draftProfSkills.has(sk))),
    ...featExpSet
  ]);
  for (const sk of allSkills) {
    if (expSet.has(sk)) {
      baseTraining[sk] = 2;
      explicitTraining[sk] = "Expertise";
    } else if (profSet.has(sk)) {
      baseTraining[sk] = 1;
      explicitTraining[sk] = "Proficient";
    } else {
      baseTraining[sk] = 0;
    }
  }

  // Background Feat + ASI/Feat Slots
  const selectedFeats = [];
  const asiExtraPowers = [];
  const bgFeat = _crFindFeat(bgState?.featName);
  if (bgFeat) {
    const fMeta = creatorFeatChoiceMeta(bgFeat, draft);
    const featObj = {
      instanceId: "feat-0",
      name: bgFeat.name,
      source: bgState.isCustom ? (String(bgState.customName || "").trim() || "Custom Background") : (bg?.name || "Background"),
      rules: bgFeat.rules || bgFeat.description || bgFeat.summary || "",
      abilityChoice: bgState.featAbilityChoice || (fMeta.abilityOptions.length === 1 ? fMeta.abilityOptions[0] : ""),
      choice: bgState.featChoice || ""
    };
    if (Array.isArray(bgState.featMultiChoice) && bgState.featMultiChoice.length) {
      featObj.multiChoice = [...bgState.featMultiChoice];
    }
    if (fMeta.isPowerChoice && activeFeatPowers.length) {
      featObj.powersChoice = [...activeFeatPowers];
      featObj.multiChoice = [...activeFeatPowers];
      featObj.choice = activeFeatPowers.join(", ");
    }
    selectedFeats.push(featObj);
  }

  let asiPicksCount = 0;
  for (const sInfo of creatorAsiSlotList(draft)) {
    const sl = prog?.asiSlots?.[sInfo.key];
    if (!sl) continue;
    if (sl.mode === "asi") {
      if (sl.asiSplit === "plus1" && sl.plus1a && sl.plus1b && sl.plus1a !== sl.plus1b) {
        if (Object.prototype.hasOwnProperty.call(baseScores, sl.plus1a)) baseScores[sl.plus1a] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus1a] + 1);
        if (Object.prototype.hasOwnProperty.call(baseScores, sl.plus1b)) baseScores[sl.plus1b] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus1b] + 1);
        asiPicksCount++;
      } else if (sl.plus2 && Object.prototype.hasOwnProperty.call(baseScores, sl.plus2)) {
        baseScores[sl.plus2] = Math.min(CREATOR_ABILITY_CAP, baseScores[sl.plus2] + 2);
        asiPicksCount++;
      }
    } else if (sl.mode === "feat" && sl.featName) {
      const fRec = _crFindFeat(sl.featName);
      if (fRec) {
        const abOpts = _creatorFeatAbilityOptions(fRec);
        const featObj = {
          instanceId: "feat-" + selectedFeats.length,
          name: fRec.name,
          source: sInfo.label,
          rules: fRec.rules || fRec.description || fRec.summary || "",
          abilityChoice: sl.featAbilityChoice || (abOpts.length === 1 ? abOpts[0] : ""),
          choice: sl.featChoice || ""
        };
        if (Array.isArray(sl.featMultiChoice) && sl.featMultiChoice.length) {
          featObj.multiChoice = [...sl.featMultiChoice];
        }
        if (Array.isArray(sl.featPowersChoice) && sl.featPowersChoice.length) {
          featObj.powersChoice = [...sl.featPowersChoice];
          featObj.multiChoice = [...sl.featPowersChoice];
          featObj.choice = sl.featPowersChoice.join(", ");
          for (const pn of sl.featPowersChoice) if (pn) asiExtraPowers.push(pn);
        }
        selectedFeats.push(featObj);
      }
    }
  }

  // Custom proficiencies (secondary multiclass tools + background fixed tool replacements)
  const customProficiencies = [];
  const pushProf = v => {
    const clean = String(v || "").trim();
    if (clean && !customProficiencies.some(x => _crNorm(x) === _crNorm(clean))) customProficiencies.push(clean);
  };
  const startingClassToolChoice = String(draft.classL1?.toolChoice || "").trim();
  for (const e of entries) {
    if (!e.isStarting && e.multiclassTool) pushProf(e.multiclassTool);
  }
  for (const rep of Object.values(bgState?.fixedToolReplacements || {})) pushProf(rep);
  if (activeToolExpertise.length) {
    const eligToolSet = new Set(creatorDraftExpertiseEligibleTools(draft).map(_crNorm));
    for (const tl of activeToolExpertise) {
      if (eligToolSet.has(_crNorm(tl))) pushProf(tl + " (Expertise)");
    }
  }

  // Half-human heritage persistence (parent key, inherited trait, distinct language, size) & fixed bg language replacements
  const customLanguages = [];
  for (const rep of Object.values(bgState?.fixedLanguageReplacements || {})) {
    const clean = String(rep || "").trim();
    if (clean && !customLanguages.some(x => _crNorm(x) === _crNorm(clean))) customLanguages.push(clean);
  }
  let sizeOverride = "";
  let speciesHalfHumanParent = "";
  let inheritedHeritageTrait = "";
  if (hasHalfHumanHeritageTable(sp) && draft.species?.halfHumanParent) {
    const hh = resolveHalfHumanHeritage(sp, draft.species.halfHumanParent);
    if (hh?.parentKey) {
      speciesHalfHumanParent = hh.parentKey;
      inheritedHeritageTrait = hh.inheritedTraitLabel || "";
    }
    if (hh?.languages) {
      for (const l of hh.languages) {
        if (_crNorm(l) !== _crNorm(sp.language || "Galactic Basic")) customLanguages.push(l);
      }
    }
    if (draft.species.halfHumanSize && _crNorm(draft.species.halfHumanSize) !== _crNorm(sp.size || "Medium")) {
      sizeOverride = draft.species.halfHumanSize;
    }
  }

  // Background choices map (tools & languages keyed by spec.slotKey, customN, or swap:*)
  const backgroundChoices = {};
  const customBgName = bgState.isCustom ? (String(bgState.customName || "").trim() || "Custom Background") : "";
  const customBgFeature = bgState.isCustom ? resolveCustomBackgroundFeature(bgState) : null;
  if (bgState.isCustom) {
    (bgState.customProfSlots || []).slice(0, 2).forEach((slot, i) => {
      if (!slot || !slot.value) return;
      const prefix = slot.kind === "language" ? "lang:custom" : "tool:custom";
      backgroundChoices[prefix + (i + 1)] = [slot.value];
    });
  } else if (bg) {
    const activeSlotSwaps = bgState.slotSwaps || {};
    const specByKey = new Map(creatorBackgroundChoiceSpecs(bg).map(s => [s.slotKey, s]));
    for (const [k, arr] of Object.entries(bgState.selectedTools || {})) {
      const cap = Math.max(0, (specByKey.get(k)?.count || 1) - _bgSlotSwapEntries(activeSlotSwaps[k]).length);
      if (cap <= 0) continue;
      const clean = Array.isArray(arr) ? arr.filter(Boolean).slice(0, cap) : [];
      if (clean.length) backgroundChoices[k] = clean;
    }
    for (const [k, arr] of Object.entries(bgState.selectedLanguages || {})) {
      const cap = Math.max(0, (specByKey.get(k)?.count || 1) - _bgSlotSwapEntries(activeSlotSwaps[k]).length);
      if (cap <= 0) continue;
      const clean = Array.isArray(arr) ? arr.filter(Boolean).slice(0, cap) : [];
      if (clean.length) backgroundChoices[k] = clean;
    }
    for (const [sk, swRaw] of Object.entries(activeSlotSwaps)) {
      const entries = _bgSlotSwapEntries(swRaw);
      const swTools = entries.filter(e => e.kind !== "language").map(e => e.value);
      const swLangs = entries.filter(e => e.kind === "language").map(e => e.value);
      if (swTools.length) backgroundChoices["tool:swap:" + sk] = swTools;
      if (swLangs.length) backgroundChoices["lang:swap:" + sk] = swLangs;
    }
    for (const [origTool, sw] of Object.entries(bgState.fixedToolSwaps || {})) {
      if (!sw || !sw.value) continue;
      backgroundChoices[(sw.kind === "language" ? "lang:swap:fixed:" : "tool:swap:fixed:") + _crNorm(origTool)] = [sw.value];
    }
    for (const [origLang, sw] of Object.entries(bgState.fixedLanguageSwaps || {})) {
      if (!sw || !sw.value) continue;
      backgroundChoices[(sw.kind === "language" ? "lang:swap:fixed:" : "tool:swap:fixed:") + _crNorm(origLang)] = [sw.value];
    }
  }

  // Species trait choices (pruned to active specs for current speciesChoice & level)
  const activeSpeciesChoice = speciesChoiceRequiredAtLevel(sp, totalLevel) ? (draft.species?.speciesChoice || "") : "";
  const activeTraitSpecNames = new Set(creatorSpeciesTraitSpecs(sp, activeSpeciesChoice).map(s => s.traitName));
  const speciesTraitChoices = {};
  for (const [k, arr] of Object.entries(draft.species?.traitChoices || {})) {
    if (activeTraitSpecNames.has(k) && Array.isArray(arr) && arr.length) {
      speciesTraitChoices[k] = [...new Set(arr.filter(Boolean))];
    }
  }

  // Characteristics
  const characteristics = {};
  for (const field of [
    "alignment", "gender", "placeOfBirth", "age", "height", "weight",
    "eyes", "skin", "hair", "appearance", "personalityTraits",
    "ideals", "bonds", "flaws", "backstory"
  ]) {
    const val = String(draft.identity?.[field] || "").trim();
    if (val) characteristics[field] = val;
  }

  // Classes, Archetypes, HP, Hit Dice, Attacks & Class-Level Metrics
  const hitDie = Number(startEntry.record?.hitDie) || 8;
  const firstHP = Number(startEntry.record?.firstHP) || hitDie;
  const parseNum = typeof parseNumericStat === "function"
    ? parseNumericStat
    : (v => { const m = String(v || "").match(/\d+/); return m ? Number(m[0]) : 0; });

  const approaches = {};
  let rageMax = 0;
  let rageDamage = 0;
  let maxAttacks = 1;
  const classesArr = entries.map(e => {
    const cRec = e.record;
    const archName = (e.levels >= _crArchetypeUnlockLevel(e.name) && prog?.archetypes?.[e.name]) ? prog.archetypes[e.name] : "";
    const archRec = archName ? _crFindArchetype(archName, e.name) : null;
    if (archName) approaches[e.name] = archName;
    const stepRow = cRec?.levelChanges?.[String(e.levels)] || {};
    if (stepRow.Rages) {
      const rMax = String(stepRow.Rages).toLowerCase() === "unlimited" ? 99 : parseNum(stepRow.Rages);
      if (rMax > rageMax) rageMax = rMax;
    }
    if (stepRow["Rage Damage"]) {
      const rDmg = parseNum(stepRow["Rage Damage"]);
      if (rDmg > rageDamage) rageDamage = rDmg;
    }
    if (typeof classExtraAttackCount === "function") {
      const atk = classExtraAttackCount(cRec, e.levels, archRec);
      if (atk > maxAttacks) maxAttacks = atk;
    }
    return {
      name: e.name,
      levels: e.levels,
      archetype: archName,
      hitDie: Number(cRec?.hitDie) || 8,
      archetypeFlavor: cRec?.archetypeFlavorName || "Archetype",
      isStarting: e.isStarting
    };
  });
  const startArch = approaches[startEntry.name] || "";

  const hpSum = creatorHpSummary(draft);
  const profBonus = Math.floor((totalLevel - 1) / 4) + 2;
  const startXp = _CREATOR_LEVEL_XP[Math.max(0, Math.min(19, totalLevel - 1))] || 0;

  // Creation provenance (v1, sparse: omit empty arrays/objects for compact JSON/QR payloads)
  const speciesAsi = {};
  const allocBaseScores = {};
  for (const ab of allAbs) {
    const row = abBd.rows.find(r => r.ability === ab);
    allocBaseScores[ab] = row && row.base !== null && row.base !== undefined ? row.base : 10;
    const sb = Math.round(Number(row?.speciesBonus) || 0);
    if (sb > 0) speciesAsi[ab] = sb;
  }
  const provAbilityAlloc = {
    mode: abBd.mode || "pointBuy",
    baseScores: allocBaseScores
  };
  if (Array.isArray(draft.abilities?.rolledPool) && draft.abilities.rolledPool.length > 0) {
    provAbilityAlloc.rolledPool = draft.abilities.rolledPool.map(r => (r && typeof r === "object" ? { ...r } : r));
  }
  const provAsiSlots = {};
  for (const sInfo of creatorAsiSlotList(draft)) {
    const sl = prog?.asiSlots?.[sInfo.key];
    if (!sl || typeof sl !== "object") continue;
    const compact = {};
    for (const k of ["mode", "asiSplit", "plus2", "plus1a", "plus1b", "featName", "featAbilityChoice"]) {
      const v = sl[k];
      if (v !== undefined && v !== null && v !== "") compact[k] = v;
    }
    if (Object.keys(compact).length) provAsiSlots[sInfo.key] = compact;
  }
  const provGear = {
    equipmentMode: bgState?.equipmentMode === "wealth" ? "wealth" : "pack"
  };
  const rwRaw = bgState?.rolledWealthCredits;
  if (rwRaw !== null && rwRaw !== undefined && rwRaw !== "" && Number.isFinite(Number(rwRaw))) {
    provGear.rolledWealthCredits = Number(rwRaw);
  }
  if (Array.isArray(bgState?.rolledWealthDice) && bgState.rolledWealthDice.length > 0) {
    provGear.rolledWealthDice = [...bgState.rolledWealthDice];
  }
  if (draft.gear?.packChoices && typeof draft.gear.packChoices === "object" && Object.keys(draft.gear.packChoices).length > 0) {
    provGear.packChoices = { ...draft.gear.packChoices };
  }
  if (draft.gear?.subChoices && typeof draft.gear.subChoices === "object" && Object.keys(draft.gear.subChoices).length > 0) {
    provGear.subChoices = { ...draft.gear.subChoices };
  }
  const grantedItemKeys = [...new Set(
    (Array.isArray(gearRes.items) ? gearRes.items : [])
      .map(it => _crNorm(it?.name || ""))
      .filter(Boolean)
  )];
  if (grantedItemKeys.length > 0) {
    provGear.grantedItemKeys = grantedItemKeys;
  }
  const provHpRolls = {};
  for (const e of entries) {
    for (let lvl = 1; lvl <= e.levels; lvl++) {
      if (e.isStarting && lvl === 1) continue;
      const rKey = e.name + ":" + lvl;
      const rawR = prog?.hpRolls?.[rKey];
      if (rawR !== null && rawR !== undefined && rawR !== "" && Number.isFinite(Number(rawR))) {
        provHpRolls[rKey] = Math.round(Number(rawR));
      }
    }
  }
  const provHp = {
    hpMode: prog.hpMode === "roll" ? "roll" : "fixed"
  };
  if (Object.keys(provHpRolls).length > 0) {
    provHp.hpRolls = provHpRolls;
  }
  const provOverlaps = {};
  if (bgState?.skillReplacements && typeof bgState.skillReplacements === "object" && Object.keys(bgState.skillReplacements).length > 0) {
    provOverlaps.skills = { ...bgState.skillReplacements };
  }
  if (bgState?.fixedToolReplacements && typeof bgState.fixedToolReplacements === "object" && Object.keys(bgState.fixedToolReplacements).length > 0) {
    provOverlaps.tools = { ...bgState.fixedToolReplacements };
  }
  if (bgState?.fixedLanguageReplacements && typeof bgState.fixedLanguageReplacements === "object" && Object.keys(bgState.fixedLanguageReplacements).length > 0) {
    provOverlaps.languages = { ...bgState.fixedLanguageReplacements };
  }
  const provBgSwaps = {};
  if (bgState?.isCustom) {
    provBgSwaps.customBackground = true;
    const cSkills = (bgState.skills || []).filter(s => allSkills.includes(s)).slice(0, 2);
    if (cSkills.length) provBgSwaps.customSkills = cSkills;
  } else {
    if (bgState?.skillSwaps && Object.keys(bgState.skillSwaps).length > 0) {
      provBgSwaps.skills = { ...bgState.skillSwaps };
    }
    if (bgState?.slotSwaps && Object.keys(bgState.slotSwaps).length > 0) {
      provBgSwaps.slotSwaps = {};
      for (const [k, v] of Object.entries(bgState.slotSwaps)) {
        if (Array.isArray(v)) {
          const clean = _bgSlotSwapEntries(v).map(e => ({ kind: e.kind === "language" ? "language" : "tool", value: e.value }));
          if (clean.length) provBgSwaps.slotSwaps[k] = clean;
        } else if (v && v.value) {
          provBgSwaps.slotSwaps[k] = { kind: v.kind === "language" ? "language" : "tool", value: v.value };
        }
      }
      if (!Object.keys(provBgSwaps.slotSwaps).length) delete provBgSwaps.slotSwaps;
    }
    const remTools = Object.keys(bgState?.fixedToolSwaps || {}).filter(k => bgState.fixedToolSwaps[k]?.value);
    if (remTools.length) provBgSwaps.removedTools = remTools;
    const remLangs = Object.keys(bgState?.fixedLanguageSwaps || {}).filter(k => bgState.fixedLanguageSwaps[k]?.value);
    if (remLangs.length) provBgSwaps.removedLanguages = remLangs;
  }
  const creationProvenance = {
    version: 1,
    abilityAllocation: provAbilityAlloc,
    speciesAsiOptionIndex: Number(draft.species?.asiOptionIndex) || 0,
    ...(Object.keys(provAsiSlots).length ? { asiSlots: provAsiSlots } : {}),
    featPoolMode: bgState?.featPoolMode === "all" ? "all" : "table",
    startingGear: provGear,
    hpProgression: provHp,
    ...(Object.keys(provOverlaps).length ? { overlapReplacements: provOverlaps } : {}),
    ...(Object.keys(provBgSwaps).length ? { backgroundSwaps: provBgSwaps } : {})
  };

  // Derive compact featAsi provenance map (parallel to speciesAsi; NOT added to baseScores because computeEffectiveScores()/effect-engine apply feat ASIs dynamically)
  const featAsi = {};
  for (const fObj of selectedFeats) {
    const fRec = _crFindFeat(fObj.name);
    const abEff = Array.isArray(fRec?.effects) ? fRec.effects.find(e => e && e.type === "abilityBonus") : null;
    if (!fObj.abilityChoice && abEff) {
      const cand = abEff.ability === "$choice" ? fObj.choice : abEff.ability;
      if (cand && allAbs.includes(cand)) fObj.abilityChoice = cand;
    }
    if (fObj.abilityChoice && allAbs.includes(fObj.abilityChoice)) {
      featAsi[fObj.abilityChoice] = (featAsi[fObj.abilityChoice] || 0) + (Number(abEff?.value) || 1);
    }
  }

  const idGen = typeof newID === "function" ? newID : (() => "creator-" + Date.now());
  const profile = {
    id: idGen(),
    name: String(draft.identity?.name || "").trim() || "Unnamed Character",
    version: "native-creator-1",
    filename: "",
    level: totalLevel,
    species: sp.name,
    ...(speciesHalfHumanParent ? { speciesHalfHumanParent } : {}),
    ...(Object.keys(speciesAsi).length ? { speciesAsi } : {}),
    ...(Object.keys(featAsi).length ? { featAsi } : {}),
    speciesTraits: [
      ...(Array.isArray(sp.traits) ? sp.traits.map(t => t.name) : []),
      ...(inheritedHeritageTrait && !(Array.isArray(sp.traits) && sp.traits.some(t => _crNorm(t.name) === _crNorm(inheritedHeritageTrait))) ? [inheritedHeritageTrait] : [])
    ],
    background: bgState.isCustom ? customBgName : (bg?.name || ""),
    backgroundFeature: bgState.isCustom
      ? (customBgFeature?.name ? { name: customBgFeature.name, text: customBgFeature.text || "" } : null)
      : (bg?.featureName ? { name: bg.featureName, text: bg.featureText || "" } : null),
    className: startEntry.name,
    ...(startArch ? { approach: startArch } : {}),
    classes: classesArr,
    archetypeFlavor: startEntry.record?.archetypeFlavorName || "Archetype",
    baseScores,
    scoreOverrides,
    asiPicksCount,
    scores: { ...baseScores },
    baseTraining,
    explicitTraining,
    skillTweaks: {},
    saveTweaks: {},
    settings: {
      isEnforcingForcePrerequisites: !isCreatorPrerequisitesDisabled(draft),
      isFixedHitPoints: prog.hpMode !== "roll",
      abilityScoreMethod: abBd.mode || "pointBuy"
    },
    creationProvenance,
    training: { ...baseTraining },
    proficiency: profBonus,
    attacks: maxAttacks,
    rageMax,
    rageDamage,
    leapMax: 0,
    dewback: [],
    hpDice: totalLevel === 1 && !creatorIsMulticlass(draft) ? firstHP : hpSum.hpDice,
    hpBonus: 0,
    extraHpBonus: 0,
    hpOverride: null,
    hitDie,
    acBonus: 0,
    acOverride: null,
    initiativeBonus: 0,
    initiativeOverride: null,
    unarmedTweak: null,
    forcePowers: [...activeForcePowers],
    techPowers: [...activeTechPowers],
    customForcePowers: [],
    customTechPowers: [],
    maneuvers: [...activeManeuvers],
    selectedFeats,
    customFeatures: [],
    customProficiencies,
    customLanguages,
    experiencePoints: startXp,
    characteristics,
    notes: String(draft.identity?.notes || ""),
    warnings: []
  };

  const baseSession = {
    ignorePrerequisites: typeof normalizeIgnorePrerequisitesOverride === "function"
      ? normalizeIgnorePrerequisitesOverride(draft?.ignorePrerequisites)
      : (typeof draft?.ignorePrerequisites === "boolean" ? draft.ignorePrerequisites : null),
    credits: gearRes.credits,
    hitDiceByDie: { ...hpSum.hitDiceByDie },
    hitDice: totalLevel,
    ...(startArch ? { approach: startArch } : {}),
    ...(Object.keys(approaches).length ? { approaches } : {}),
    ...(Object.keys(prog.archetypeChoices || {}).length ? { archetypeFeatureChoices: { ...prog.archetypeChoices } } : {}),
    ...(prog.classChoices?.forceAffinity ? { forceAffinity: prog.classChoices.forceAffinity } : {}),
    ...(prog.classChoices?.channelForceChoice ? { channelForceChoice: prog.classChoices.channelForceChoice } : {}),
    ...(prog.classChoices?.classChoice ? { classChoice: prog.classChoices.classChoice } : {}),
    ...(prog.classChoices?.signaturePower ? { signaturePower: prog.classChoices.signaturePower } : {}),
    ...(() => {
      const mergedCo = {};
      const ownedOptNorms = new Set(activeClassOptions.map(_crNorm));
      for (const srcMap of [prog.classOptionChoices, pState.classOptionChoices]) {
        if (!srcMap || typeof srcMap !== "object") continue;
        for (const [k, v] of Object.entries(srcMap)) {
          if (!ownedOptNorms.has(_crNorm(k)) || !Array.isArray(v) || !v.length) continue;
          const rule = typeof classOptionRule === "function" ? classOptionRule(k) : null;
          mergedCo[rule?.name || k] = [...new Set(v.filter(Boolean))];
        }
      }
      return Object.keys(mergedCo).length ? { classOptionChoices: mergedCo } : {};
    })(),
    ...(() => {
      const mergedCbo = {};
      for (const [k, v] of Object.entries(pState.combatOptionChoices || {})) {
        if (Array.isArray(v) && v.length) mergedCbo[k] = [...new Set(v.filter(Boolean))];
      }
      return Object.keys(mergedCbo).length ? { combatOptionChoices: mergedCbo } : {};
    })(),
    equipped: gearRes.items,
    feats: selectedFeats.map(f => ({ ...f, ...(f.multiChoice ? { multiChoice: [...f.multiChoice] } : {}), ...(f.powersChoice ? { powersChoice: [...f.powersChoice] } : {}) })),
    powers: [...new Set([...activeForcePowers, ...activeTechPowers, ...activeFeatPowers, ...asiExtraPowers])],
    maneuvers: [...new Set(activeManeuvers)],
    fightingStyles: [...new Set(activeFightingStyles)],
    fightingMasteries: [...new Set(activeFightingMasteries)],
    lightsaberForms: [...new Set(activeLightsaberForms)],
    classOptions: [...activeClassOptions],
    speciesChoice: activeSpeciesChoice,
    speciesTraitChoices,
    startingClassToolChoice,
    backgroundChoices,
    sizeOverride,
    ...(draft.portrait ? { portrait: normalizePortraitConfig(draft.portrait) } : {})
  };

  for (const fObj of selectedFeats) {
    const fRec = _crFindFeat(fObj.name);
    if (!fRec) continue;
    if (typeof syncFeatChoiceOption === "function") {
      syncFeatChoiceOption(baseSession, fRec, fObj.choice || "", fObj.multiChoice || []);
    } else if (fObj.choice) {
      const cg = (fRec.effects || []).find(e => e && e.type === "combatOptionGrant" && !e.temporary);
      if (cg?.kind === "fightingStyle" && !baseSession.fightingStyles.some(x => _crNorm(x) === _crNorm(fObj.choice))) {
        baseSession.fightingStyles.push(fObj.choice);
      } else if (cg?.kind === "fightingMastery" && !baseSession.fightingMasteries.some(x => _crNorm(x) === _crNorm(fObj.choice))) {
        baseSession.fightingMasteries.push(fObj.choice);
      } else if (cg?.kind === "lightsaberForm" && !baseSession.lightsaberForms.some(x => _crNorm(x) === _crNorm(fObj.choice))) {
        baseSession.lightsaberForms.push(fObj.choice);
      }
    }
  }

  // Reconcile granted child rule elements from classOptionChoices into target session pools without double-counting
  if (baseSession.classOptionChoices && typeof baseSession.classOptionChoices === "object") {
    for (const [optName, picks] of Object.entries(baseSession.classOptionChoices)) {
      if (!Array.isArray(picks) || !picks.length) continue;
      const gSpec = typeof classOptionGrantSpec === "function"
        ? classOptionGrantSpec(optName, profile, baseSession)
        : (typeof classOptionRule === "function" ? classOptionRule(optName)?.choiceSpec : null);
      if (!gSpec) continue;
      if (ruleElementGrantSpecInfo(gSpec)) {
        const syncRes = syncGrantedRuleElementPool(baseSession, [], picks, gSpec, {
          profile,
          excludeSource: { type: "classOption", name: optName }
        });
        if (syncRes.poolKey === "maneuvers" && syncRes.added.length) {
          for (const m of syncRes.added) {
            if (!profile.maneuvers.some(x => _crNorm(x) === _crNorm(m))) profile.maneuvers.push(m);
          }
        }
      } else if (gSpec.kind === "damageTypes") {
        profile.dewback = picks.map(x => String(x).toLowerCase());
      }
    }
  }

  const session = applySharedSessionDefaults(baseSession);

  let character = { profile, session };
  character = normalizeLoadedCharacter(character) || character;
  const maxHP = hitPointMaximum(character.profile, character.session);
  character.session.hp = maxHP;
  character.profile.hpMax = maxHP;
  return character;
}

function _creatorFeatAuditStep(item, draft) {
  if (!draft) return 4;
  const fn = _crNorm(item?.featName || "");
  if (!fn) return 4;
  const bgMatch = _crNorm(draft.background?.featName || "") === fn;
  const slots = draft.progression?.asiSlots && typeof draft.progression.asiSlots === "object"
    ? Object.values(draft.progression.asiSlots)
    : [];
  const asiMatch = slots.some(sl => sl && sl.mode === "feat" && _crNorm(sl.featName || "") === fn);
  if (asiMatch && !bgMatch) return 8;
  if (asiMatch && bgMatch) {
    const m = String(item?.id || "").match(/^feat-(\d+)-/i);
    if (m && Number(m[1]) > 0) return 8;
  }
  return 4;
}

function _mapAuditKindToCreatorStep(item, draft = null) {
  const kind = String(item?.kind || "");
  if (kind === "speciesChoice" || kind === "speciesTrait" || kind === "speciesTraitStale") return 1;
  if (kind === "skillSource") {
    const id = String(item?.id || "");
    if (/^skillSrc-species/i.test(id) || item?.spec?.speciesTraitName) return 1;
    if (/^skillSrc-background/i.test(id)) return 4;
    return 2;
  }
  if (kind === "skills" || kind === "explicitSkills") return 2;
  if (kind === "archetype" || kind === "archetypeFeatureChoice") return 7;
  if (kind === "asiSlot") return 8;
  if ((kind === "featBudgetUnder" || kind === "featBudgetOver") && draft && creatorAsiSlotList(draft).length > 0) return 8;
  if (kind === "feat" || kind === "featChoice" || kind === "featOver") return _creatorFeatAuditStep(item, draft);
  if (kind === "backgroundChoice" || kind === "backgroundChoiceStale" || kind === "backgroundFeat" || kind === "featBudgetUnder" || kind === "featBudgetOver") return 4;
  if (kind === "powers" || kind === "forceAffinity" || kind === "channelForceChoice" || kind === "classCapstoneChoice" || kind === "fightingStyle" || kind === "fightingMastery" || kind === "lightsaberForm" || kind === "lightsaberForms" || kind === "maneuvers" || kind === "knownManeuvers" || kind === "classOptions" || kind === "classCustomizations" || kind === "classOptionGrant" || kind === "combatOption" || kind === "combatOptionAdd" || kind === "combatOptionGrant" || kind === "skillExpertise" || kind === "expertiseSkills") return 5;
  return 6;
}

function _creatorAuditDedupKey(item) {
  const step = Number(item?.step) || 0;
  const kind = String(item?.kind || "");
  const id = String(item?.id || "");
  const norm = v => _crNorm(String(v || ""));
  if (kind === "speciesTrait" || kind === "speciesTraitStale" || kind === "speciesChoice") {
    const tr = id.replace(/^speciesTrait(?:Stale)?-/, "") || String(item?.optionName || item?.title || "").split("·").pop() || id;
    return step + "|speciesTrait|" + norm(tr);
  }
  if (kind === "skillSource") {
    if (step === 1) {
      const tr = item?.spec?.speciesTraitName || id.replace(/^skillSrc-species-trait-/i, "") || item?.title || id;
      return "1|speciesTrait|" + norm(tr);
    }
    if (step === 4) return "4|backgroundSkills|";
    return "2|skills|";
  }
  if (kind === "skills" || kind === "explicitSkills") return step + "|skills|";
  if (kind === "backgroundChoice" || kind === "backgroundChoiceStale") {
    const cat = /^bgChoice-lang/i.test(id) ? "lang" : (/^bgChoice-tool/i.test(id) ? "tool" : norm(item?.optionName || id));
    return step + "|backgroundChoice|" + cat;
  }
  if (kind === "backgroundFeat") return step + "|backgroundFeat|";
  if (kind === "featOver") {
    if (/^featPrereq-/i.test(id)) return step + "|featPrereq|" + norm(item?.featName || id);
    return step + "|featOver|" + norm(item?.featName || id);
  }
  if (kind === "featChoice") return step + "|featChoice|" + norm(item?.featName || id);
  if (kind === "powers") {
    const pt = norm(item?.powerType || (/^tech/i.test(id) ? "tech" : (/^force/i.test(id) ? "force" : id)));
    return step + "|powers|" + pt;
  }
  if (kind === "combatOption" || kind === "combatOptionAdd" || kind === "combatOptionGrant") {
    if (/^fightingStyles(?:Over|Dup)?$/i.test(id)) return step + "|combatOption|fightingstyles";
    if (/^fightingMasteries(?:Over|Dup)?$/i.test(id)) return step + "|combatOption|fightingmasteries";
    if (/^lightsaberForms(?:Over|Dup)?$/i.test(id)) return step + "|combatOption|lightsaberforms";
    if (/^(?:maneuvers|knownManeuvers)(?:Over|Dup)?$/i.test(id)) return step + "|combatOption|maneuvers";
    return step + "|combatOption|" + norm(item?.optionName || id || item?.optionKey);
  }
  if (kind === "skillExpertise" || kind === "expertiseSkills") return step + "|skillExpertise|";
  if (kind === "classOptions" || kind === "classCustomizations") {
    return step + "|classOptions|" + norm(item?.poolName || String(item?.id || "").replace(/^classOptions(?:Over)?[:-]/i, "") || item?.optionName || item?.className);
  }
  if (kind === "forceAffinity" || kind === "channelForceChoice" || kind === "classCapstoneChoice") return step + "|" + kind + "|";
  if (kind === "archetype") return step + "|archetype|" + norm(item?.className || item?.optionName || id);
  if (kind === "archetypeFeatureChoice") return step + "|archetypeFeatureChoice|" + norm(item?.optionName || item?.featureName || id);
  if (kind === "asiSlot") return step + "|asiSlot|" + norm(item?.slotKey || item?.optionName || id);
  return step + "|" + norm(kind) + "|" + norm(item?.optionName || item?.featName || item?.optionKey || id);
}

function _creatorStepIssueDedupKeys(step, detail, draft) {
  const keys = [];
  const d = String(detail || "").trim();
  const norm = v => _crNorm(String(v || ""));
  let m;
  if (step === 1) {
    if ((m = d.match(/^Choose \d+ more for (.+)$/i))) keys.push("1|speciesTrait|" + norm(m[1]));
    else if ((m = d.match(/^Select (.+)$/i))) keys.push("1|speciesTrait|" + norm(m[1]));
  } else if (step === 2) {
    if (/^Select \d+ more class skill/i.test(d)) keys.push("2|skills|");
  } else if (step === 4) {
    if (/^Select \d+ more (?:custom )?background skill/i.test(d)) keys.push("4|backgroundSkills|");
    else if (/^Choose \d+ more tool or language proficienc/i.test(d)) keys.push("4|backgroundChoice|tool", "4|backgroundChoice|lang");
    else if (/^Choose \d+ more tool/i.test(d)) keys.push("4|backgroundChoice|tool");
    else if (/^Choose \d+ more language/i.test(d)) keys.push("4|backgroundChoice|lang");
    else if (/^Background Feat prerequisite unmet/i.test(d)) keys.push("4|featPrereq|" + norm(draft?.background?.featName || ""));
    else if ((m = d.match(/^(?:Select .+ for|Choose \+1 ability increase for) (.+)$/i))) keys.push("4|featChoice|" + norm(m[1]));
    else if (/^Choose a Background Feat$/i.test(d)) keys.push("4|backgroundFeat|");
  } else if (step === 5) {
    if ((m = d.match(/^(?:Choose|Remove) \d+ (?:more )?(Force|Tech) power/i))) keys.push("5|powers|" + norm(m[1]));
    else if (/^(?:Choose|Remove) \d+ Fighting Style/i.test(d)) keys.push("5|combatOption|fightingstyles");
    else if (/^(?:Choose|Remove) \d+ Fighting Master/i.test(d)) keys.push("5|combatOption|fightingmasteries");
    else if (/^(?:Choose|Remove) \d+ Lightsaber Form/i.test(d)) keys.push("5|combatOption|lightsaberforms");
    else if (/^(?:Choose|Remove) \d+ Maneuver/i.test(d)) keys.push("5|combatOption|maneuvers");
    else if (/^(?:Choose|Remove) \d+ (?:more )?Expertise (?:skill|tool)/i.test(d)) keys.push("5|skillExpertise|");
    else if (/^Select Force Affinity/i.test(d)) keys.push("5|forceAffinity|");
    else if (/^Select Channel the Force/i.test(d)) keys.push("5|channelForceChoice|");
    else if ((m = d.match(/^(?:Choose|Remove) \d+ (.+)$/i))) keys.push("5|classOptions|" + norm(m[1]));
  } else if (step === 7) {
    if ((m = d.match(/^Choose an archetype for (.+)$/i))) keys.push("7|archetype|" + norm(m[1]));
    else if ((m = d.match(/^Choose (.+) for (.+)$/i))) keys.push("7|archetypeFeatureChoice|" + norm(m[1]));
  } else if (step === 8) {
    if ((m = d.match(/^Complete (.+) \(/i))) keys.push("8|asiSlot|" + norm(m[1]));
    else if ((m = d.match(/^(?:Select .+ for|Choose \+1 ability increase for|Choose \d+ more power\(s\) for) (.+) \([^)]+\)$/i))) keys.push("8|featChoice|" + norm(m[1]));
    else if ((m = d.match(/^.+ \(([^)]+)\):\s+/))) keys.push("8|featPrereq|" + norm(m[1]));
  }
  return keys;
}

function auditCreatorDraft(draft) {
  const visSteps = creatorVisibleSteps(draft);
  const visByNum = new Map(visSteps.map(s => [s.num, s]));
  const stepIssues = [];
  const seenAuditKeys = new Set();
  for (const st of visSteps) {
    const s = st.num;
    const val = creatorStepValidation(draft, s);
    if (!val.valid) {
      for (const msg of val.issues) {
        stepIssues.push({
          step: s,
          displayStep: st.displayNum,
          stepTitle: st.shortTitle || ("Step " + st.displayNum),
          title: "Step " + st.displayNum + " (" + (st.shortTitle || "") + ")",
          detail: msg,
          severity: "missing",
          source: "wizard"
        });
        for (const k of _creatorStepIssueDedupKeys(s, msg, draft)) seenAuditKeys.add(k);
      }
    }
  }
  const character = buildCreatorCharacter(draft);
  let auditItems = [];
  if (character && typeof auditCharacterCompleteness === "function") {
    const rawAudit = auditCharacterCompleteness(character.profile, character.session) || [];
    auditItems = rawAudit.map(it => {
      const mapped = _mapAuditKindToCreatorStep(it, draft);
      const vis = visByNum.get(mapped);
      return {
        ...it,
        step: vis ? mapped : 6,
        displayStep: vis ? vis.displayNum : (visByNum.get(6)?.displayNum || visSteps.length),
        stepTitle: vis ? vis.shortTitle : (visByNum.get(6)?.shortTitle || "Review"),
        source: "audit"
      };
    });
  }
  const actionableAudit = [];
  for (const it of auditItems) {
    if (it.severity === "info") continue;
    const dk = _creatorAuditDedupKey(it);
    if (seenAuditKeys.has(dk)) continue;
    seenAuditKeys.add(dk);
    actionableAudit.push(it);
  }
  const canCreate = stepIssues.length === 0 && Boolean(character);
  return {
    character,
    stepIssues,
    auditItems,
    actionableAudit,
    totalBlocking: stepIssues.length + actionableAudit.length,
    canCreate
  };
}

function saveCreatorCharacterToState(draft = _creatorDraft, opts = {}) {
  const check = auditCreatorDraft(draft);
  if (!check.canCreate || !check.character) {
    return { ok: false, reason: check.stepIssues[0]?.detail || "Complete required steps before creating the character.", check };
  }
  const slot = createCharacterSlot(check.character, {
    activate: true,
    name: check.character.profile.name,
    notice: "Created " + check.character.profile.name,
    render: opts.render !== false
  });
  if (!slot) return { ok: false, reason: "Failed to save character slot.", check };
  if (opts.closeModal !== false && typeof document !== "undefined") {
    const dlg = document.getElementById("characterCreatorModal");
    if (dlg && dlg.open) {
      dlg._trigger = document.getElementById("characterName") || document.getElementById("sheetMenuBtn") || null;
      dlg.close();
    }
  }
  if (opts.resetDraft !== false) resetCreatorDraft();
  return { ok: true, slot, character: slot.character };
}

let _creatorOptionQueries = { fightingStyle: "", fightingMastery: "", lightsaberForm: "", maneuver: "", classOption: "" };
let _creatorArchQueries = {};
let _creatorArchSources = {};
let _creatorAsiFeatQueries = {};
let _creatorShopQuery = "";
let _creatorShopCategory = "all";
let _syncCreatorStep1SpeciesFlavor = null;
let _creatorQbOpen = false;
let _creatorQbSpecies = "";
let _creatorQbClass = "";
let _creatorQbLevel = "";
let _creatorQbNotice = "";
let _creatorQbBusy = false;

function loadQuickBuildEngine() {
  const tasks = [];
  if (typeof quickBuildAutoCompleteDraft !== "function") {
    tasks.push(loadLazyScript("application/quick-build.js"));
  }
  if (typeof SW5E_SPECIES_FLAVOR === "undefined") {
    tasks.push(loadLazyScript("catalogs/species-flavor.js").catch(() => {}));
  }
  return tasks.length ? Promise.all(tasks) : Promise.resolve();
}

function creatorHasRemainingWork(draft = _creatorDraft) {
  const preflight = auditCreatorDraft(draft);
  return !preflight.canCreate || preflight.totalBlocking > 0;
}

function creatorStepHasQuickFillWork(draft = _creatorDraft, stepNum = null) {
  if (!draft) return false;
  const targetStep = Number.isInteger(Number(stepNum)) ? Number(stepNum) : (Number(draft.step) || 1);
  const val = creatorStepValidation(draft, targetStep);
  if (!val.valid) return true;
  if (targetStep === 6) {
    if (draft.background?.equipmentMode === "wealth") return false;
    const cls = _crFindClass(draft.classL1?.name);
    const gear = draft.gear || { packChoices: {}, subChoices: {} };
    if (cls && typeof parseClassEquipmentLines === "function") {
      const lines = parseClassEquipmentLines(cls) || [];
      for (const line of lines) {
        let clause = "";
        let slotPrefix = "l" + line.lineIndex;
        if (line.isChoice && Array.isArray(line.options) && line.options.length) {
          const curIdx = Number(gear.packChoices?.[line.lineIndex]);
          if (!Number.isInteger(curIdx) || curIdx < 0 || curIdx >= line.options.length) return true;
          clause = line.options[curIdx].label;
          slotPrefix = "l" + line.lineIndex + "o" + curIdx;
        } else if (line.label) {
          clause = line.label;
        }
        if (clause && typeof decomposeEquipmentClause === "function") {
          const segs = decomposeEquipmentClause(clause, draft, slotPrefix) || [];
          for (const seg of segs) {
            if (seg.kind === "subChoice" && seg.slotKey && Array.isArray(seg.options) && seg.options.length) {
              const cur = gear.subChoices?.[seg.slotKey] || (seg.legacySlotKey ? gear.subChoices?.[seg.legacySlotKey] : "");
              if (!cur || !seg.options.includes(cur)) return true;
            }
          }
        }
      }
    }
    const bg = _crFindBackground(draft.background?.name);
    if (bg && typeof parseBackgroundEquipment === "function") {
      const bgParsed = parseBackgroundEquipment(bg, draft);
      for (const gr of (bgParsed?.choiceSlots || [])) {
        if (!gr.slotKey || !Array.isArray(gr.options) || !gr.options.length) continue;
        const cur = gear.subChoices?.[gr.slotKey];
        if (!cur || !gr.options.includes(cur)) return true;
      }
    }
  }
  return false;
}

let _creatorQbSeedSeq = 0;
function _creatorFreshQuickBuildSeed() {
  _creatorQbSeedSeq = (_creatorQbSeedSeq + 1) >>> 0;
  const s = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0x7fffffff) ^ Math.imul(_creatorQbSeedSeq, 0x9e3779b1)) >>> 0;
  return s || 1138;
}

function applyQuickFillPageToCreatorDraft(opts = {}) {
  if (typeof quickBuildFillPage !== "function") {
    return { ok: false, error: "Quick Build engine is not loaded." };
  }
  const baseDraft = opts.draft || _creatorDraft;
  const targetStep = Number.isInteger(Number(opts.step)) ? Number(opts.step) : (Number(baseDraft?.step) || 1);
  const cloneBase = typeof structuredClone === "function"
    ? structuredClone(baseDraft)
    : JSON.parse(JSON.stringify(baseDraft));

  const qbOpts = {};
  if (opts.seed !== undefined && opts.seed !== null) qbOpts.seed = opts.seed;
  if (opts.abilityMode) qbOpts.abilityMode = opts.abilityMode;

  const res = quickBuildFillPage(cloneBase, targetStep, qbOpts);
  if (!res || !res.draft) {
    return { ok: false, error: "Could not quick-fill this page." };
  }

  if (!opts.dryRun) {
    _creatorDraft = res.draft;
    _creatorQbNotice = res.summary;
    _creatorQbOpen = false;
    const totLvl = creatorTotalLevel(res.draft);
    if (totLvl) _creatorQbLevel = String(totLvl);
  }
  return {
    ok: true,
    draft: res.draft,
    step: res.step,
    changed: res.changed,
    filled: res.filled,
    notice: res.summary
  };
}

function applyQuickBuildToCreatorDraft(opts = {}) {
  if (typeof quickBuildAutoCompleteDraft !== "function") {
    return { ok: false, error: "Quick Build engine is not loaded." };
  }
  const mode = opts.mode === "shortcut" ? "shortcut" : "remaining";
  const baseDraft = opts.draft || _creatorDraft;
  const cloneBase = typeof structuredClone === "function"
    ? structuredClone(baseDraft)
    : JSON.parse(JSON.stringify(baseDraft));

  let inputDraft = cloneBase;
  const qbOpts = {};
  if (opts.seed !== undefined && opts.seed !== null) qbOpts.seed = opts.seed;

  const reqSpecies = mode === "shortcut" ? String(opts.species || "").trim() : "";
  const reqClass = mode === "shortcut" ? String(opts.className || "").trim() : "";
  if (mode === "shortcut") {
    if (opts.fresh) {
      inputDraft = createEmptyCreatorDraft();
    }
    const hasReqLevel = opts.level !== undefined && opts.level !== null && String(opts.level).trim() !== "";
    const reqLevel = hasReqLevel ? Math.max(1, Math.min(CREATOR_MAX_LEVEL, Math.floor(Number(opts.level) || 1))) : null;

    // If user explicitly picked a different species/class/level in the upfront shortcut,
    // reset dependent fields for that dimension so auto-complete produces a clean, legal build.
    if (reqSpecies && _crNorm(reqSpecies) !== _crNorm(inputDraft.species?.name)) {
      inputDraft.species = createEmptyCreatorDraft().species;
      inputDraft.species.name = reqSpecies;
    } else if (reqSpecies) {
      qbOpts.species = reqSpecies;
    }

    if (reqClass && _crNorm(reqClass) !== _crNorm(inputDraft.classL1?.name)) {
      inputDraft.classL1 = createEmptyCreatorDraft().classL1;
      inputDraft.classL1.name = reqClass;
      inputDraft.progression = createEmptyCreatorDraft().progression;
      inputDraft.powersAndOptions = createEmptyCreatorDraft().powersAndOptions;
      inputDraft.gear = createEmptyCreatorDraft().gear;
    } else if (reqClass) {
      qbOpts.className = reqClass;
    }

    if (reqLevel !== null) {
      qbOpts.level = reqLevel;
      const prog = _ensureProgressionDraft(inputDraft);
      if (Array.isArray(prog.classes) && prog.classes.length === 1) {
        prog.classes[0].levels = reqLevel;
      } else if (Array.isArray(prog.classes) && prog.classes.length > 1) {
        // Explicit single-level shortcut replaces a prior multiclass split only when user explicitly chose a class
        if (reqClass) {
          prog.classes = [{ name: reqClass, levels: reqLevel, isStarting: true, multiclassSkill: "", multiclassTool: "" }];
        }
      }
    }
  }

  const completed = quickBuildAutoCompleteDraft(inputDraft, qbOpts);
  if (!completed) {
    return { ok: false, error: "Could not auto-complete character draft." };
  }
  completed.step = 6;

  const totLvl = creatorTotalLevel(completed);
  const spName = completed.species?.name || "character";
  const isMc = typeof creatorIsMulticlass === "function" && creatorIsMulticlass(completed);
  const clsSummary = isMc ? creatorFormatClassSummary(completed) : (completed.classL1?.name || "");
  const buildDesc = "Level " + totLvl + " " + spName + (clsSummary ? (isMc ? (" (" + clsSummary + ")") : (" " + clsSummary)) : "");
  const notice = mode === "shortcut"
    ? ("Quick Build generated a complete " + buildDesc + ". Review below or click any step above to tweak before saving.")
    : ("Auto-completed remaining fields for " + buildDesc + " while preserving your choices. Review below or click any step above to tweak.");

  if (!opts.dryRun) {
    _creatorDraft = completed;
    _creatorQbNotice = notice;
    _creatorQbOpen = false;
    if (mode === "shortcut") {
      _creatorQbSpecies = reqSpecies;
      _creatorQbClass = reqClass;
    }
    _creatorQbLevel = String(totLvl);
  }
  return { ok: true, draft: completed, notice };
}

function _runCreatorQuickBuildAsync(opts = {}) {
  if (_creatorQbBusy) return Promise.resolve({ ok: false });
  _creatorQbBusy = true;
  _renderCreatorHeaderAndFooter();
  const qbRunBtn = document.getElementById("creatorQbRunBtn");
  const qbRandBtn = document.getElementById("creatorQbRandomBtn");
  if (qbRunBtn) { qbRunBtn.disabled = true; qbRunBtn.textContent = "Building…"; }
  if (qbRandBtn) qbRandBtn.disabled = true;

  return loadQuickBuildEngine()
    .then(() => {
      const res = opts.mode === "page"
        ? applyQuickFillPageToCreatorDraft(opts)
        : applyQuickBuildToCreatorDraft(opts);
      _creatorQbBusy = false;
      if (!res.ok) {
        _creatorQbNotice = res.error || "Could not auto-complete character draft.";
      }
      _renderCreatorModal();
      const body = document.getElementById("creatorBody");
      if (body) body.scrollTop = 0;
      return res;
    })
    .catch(() => {
      _creatorQbBusy = false;
      _creatorQbNotice = "Could not load Quick Build module.";
      _renderCreatorModal();
      return { ok: false };
    });
}

function _ensureCreatorModal() {
  let dlg = document.getElementById("characterCreatorModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "characterCreatorModal";
  dlg.className = "sheetDialog modalCatalog creatorModal";
  dlg.setAttribute("aria-labelledby", "creatorModalTitle");

  const header = document.createElement("header");
  header.className = "top dialogHeader creatorHeader";
  const headLeft = document.createElement("div");
  headLeft.className = "creatorTitleWrap";
  const h2 = document.createElement("h2");
  h2.id = "creatorModalTitle";
  h2.tabIndex = -1;
  h2.textContent = "New Character";
  const sub = document.createElement("span");
  sub.id = "creatorHeaderSub";
  sub.className = "muted creatorHeaderSub";
  headLeft.append(h2, sub);

  const headerRight = document.createElement("div");
  headerRight.className = "creatorHeaderRight";
  const prereqSlot = document.createElement("div");
  prereqSlot.id = "creatorHeaderPrereqSlot";
  prereqSlot.className = "creatorHeaderPrereqSlot";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.id = "closeCreator";
  closeBtn.className = "dialogClose";
  closeBtn.setAttribute("aria-label", "Close character creator");
  closeBtn.append(createDialogCloseIcon());
  headerRight.append(prereqSlot, closeBtn);
  header.append(headLeft, headerRight);

  const stepper = document.createElement("nav");
  stepper.id = "creatorStepper";
  stepper.className = "creatorStepper";
  stepper.setAttribute("aria-label", "Character creation steps");

  const body = document.createElement("div");
  body.id = "creatorBody";
  body.className = "dialogBody creatorBody";

  const footer = document.createElement("footer");
  footer.className = "dialogFooter creatorFooter";
  const statusEl = document.createElement("p");
  statusEl.id = "creatorFooterStatus";
  statusEl.className = "muted creatorFooterStatus";
  statusEl.setAttribute("role", "status");

  const navBtns = document.createElement("div");
  navBtns.className = "row creatorFooterActions";
  const qfWrap = document.createElement("div");
  qfWrap.id = "creatorQuickFillGroup";
  qfWrap.className = "creatorQuickFillGroup";
  const qfMenuBtn = document.createElement("button");
  qfMenuBtn.type = "button";
  qfMenuBtn.id = "creatorQuickFillMenuBtn";
  qfMenuBtn.className = "creatorQuickFillMenuBtn";
  qfMenuBtn.setAttribute("aria-haspopup", "menu");
  qfMenuBtn.setAttribute("aria-expanded", "false");
  qfMenuBtn.textContent = "Quick-fill ▾";
  const qfMenu = document.createElement("div");
  qfMenu.id = "creatorQuickFillMenu";
  qfMenu.className = "creatorQuickFillMenu";
  const quickFillPageBtn = document.createElement("button");
  quickFillPageBtn.type = "button";
  quickFillPageBtn.id = "creatorQuickFillPageBtn";
  quickFillPageBtn.className = "creatorQuickFillPageBtn";
  quickFillPageBtn.textContent = "Quick-fill this page";
  const autoCompleteBtn = document.createElement("button");
  autoCompleteBtn.type = "button";
  autoCompleteBtn.id = "creatorAutoCompleteBtn";
  autoCompleteBtn.className = "creatorAutoCompleteBtn";
  autoCompleteBtn.textContent = "Auto-complete remaining";
  qfMenu.append(quickFillPageBtn, autoCompleteBtn);
  qfWrap.append(qfMenuBtn, qfMenu);
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.id = "creatorCancelBtn";
  cancelBtn.textContent = "Cancel";
  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.id = "creatorBackBtn";
  backBtn.textContent = "← Back";
  const nextBtn = document.createElement("button");
  nextBtn.type = "button";
  nextBtn.id = "creatorNextBtn";
  nextBtn.className = "restPrimary";
  nextBtn.textContent = "Next →";
  navBtns.append(qfWrap, cancelBtn, backBtn, nextBtn);
  footer.append(statusEl, navBtns);

  dlg.append(header, stepper, body, footer);
  document.body.append(dlg);

  wireDialogDismissal(dlg, closeBtn);
  const closeQfMenu = () => {
    qfWrap.classList.remove("is-open");
    qfMenuBtn.setAttribute("aria-expanded", "false");
  };
  dlg.addEventListener("close", closeQfMenu);
  qfMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = !qfWrap.classList.contains("is-open");
    qfWrap.classList.toggle("is-open", open);
    qfMenuBtn.setAttribute("aria-expanded", String(open));
  });
  dlg.addEventListener("click", (e) => {
    if (qfWrap.classList.contains("is-open") && !qfWrap.contains(e.target)) closeQfMenu();
  });
  quickFillPageBtn.addEventListener("click", () => {
    closeQfMenu();
    _runCreatorQuickBuildAsync({ mode: "page", step: _creatorDraft.step, seed: _creatorFreshQuickBuildSeed() });
  });
  autoCompleteBtn.addEventListener("click", () => {
    closeQfMenu();
    _runCreatorQuickBuildAsync({ mode: "remaining", seed: _creatorFreshQuickBuildSeed() });
  });
  cancelBtn.addEventListener("click", () => dlg.close());
  backBtn.addEventListener("click", () => {
    const vis = creatorVisibleSteps(_creatorDraft);
    const idx = vis.findIndex(s => s.num === _creatorDraft.step);
    if (idx > 0) {
      _creatorDraft.step = vis[idx - 1].num;
      _renderCreatorModal();
      body.scrollTop = 0;
    }
  });
  nextBtn.addEventListener("click", () => {
    const vis = creatorVisibleSteps(_creatorDraft);
    const idx = vis.findIndex(s => s.num === _creatorDraft.step);
    if (idx >= 0 && idx < vis.length - 1) {
      _creatorDraft.step = vis[idx + 1].num;
      _renderCreatorModal();
      body.scrollTop = 0;
    } else {
      const res = saveCreatorCharacterToState(_creatorDraft);
      if (!res.ok) _renderCreatorModal();
    }
  });
  dlg.addEventListener("close", () => {
    const trig = dlg._trigger;
    dlg._trigger = null;
    const fallback = document.getElementById("emptyNewCharacterBtn") || document.getElementById("sheetMenuBtn");
    restoreDialogFocus(trig, fallback);
  });

  return dlg;
}

function _renderCreatorStepper() {
  const nav = document.getElementById("creatorStepper");
  if (!nav) return;
  nav.replaceChildren();
  const visSteps = creatorVisibleSteps(_creatorDraft);
  const preflightAll = auditCreatorDraft(_creatorDraft);

  const mobWrap = document.createElement("div");
  mobWrap.className = "creatorStepperMobile";
  const mobSel = document.createElement("select");
  mobSel.id = "creatorMobileStepSelect";
  mobSel.className = "creatorMobileStepSelect";
  mobSel.setAttribute("aria-label", "Jump to creation step");

  for (const st of visSteps) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "creatorStepBtn";
    btn.dataset.step = String(st.num);
    btn.dataset.visibleStep = String(st.displayNum);
    btn.dataset.stepId = st.id;
    const isCurrent = _creatorDraft.step === st.num;
    const val = st.active ? creatorStepValidation(_creatorDraft, st.num) : { valid: false };
    const isComplete = st.id === "review"
      ? (preflightAll.canCreate && preflightAll.totalBlocking === 0)
      : val.valid;
    if (isCurrent) {
      btn.classList.add("is-current");
      btn.setAttribute("aria-current", "step");
    }
    if (isComplete) btn.classList.add("is-complete");
    if (!st.active) btn.classList.add("is-planned");

    const numSpan = document.createElement("span");
    numSpan.className = "creatorStepNum";
    numSpan.textContent = isComplete && !isCurrent ? "✓" : String(st.displayNum);
    const lblSpan = document.createElement("span");
    lblSpan.className = "creatorStepLabel";
    lblSpan.textContent = st.shortTitle;
    btn.append(numSpan, lblSpan);

    btn.addEventListener("click", () => {
      const changed = _creatorDraft.step !== st.num;
      _creatorDraft.step = st.num;
      _renderCreatorModal();
      if (changed) {
        const activeBtn = document.querySelector('#creatorStepper .creatorStepBtn.is-current');
        if (activeBtn) triggerAurebeshDecodeFlash(activeBtn, { cooldownMs: 0 });
      }
      const body = document.getElementById("creatorBody");
      if (body) body.scrollTop = 0;
    });
    nav.append(btn);

    const opt = document.createElement("option");
    opt.value = String(st.num);
    opt.textContent = "Step " + st.displayNum + " of " + visSteps.length + ": " + st.shortTitle + (isComplete ? " ✓" : "");
    mobSel.append(opt);
  }

  mobSel.value = String(_creatorDraft.step);
  mobSel.addEventListener("change", () => {
    const nextNum = Number(mobSel.value);
    if (!Number.isFinite(nextNum)) return;
    _creatorDraft.step = nextNum;
    _renderCreatorModal();
    const body = document.getElementById("creatorBody");
    if (body) body.scrollTop = 0;
  });
  mobWrap.append(mobSel);
  nav.append(mobWrap);
}

function _renderCreatorHeaderAndFooter() {
  const visSteps = creatorVisibleSteps(_creatorDraft);
  const curIdx = Math.max(0, visSteps.findIndex(s => s.num === _creatorDraft.step));
  const stepMeta = visSteps[curIdx] || visSteps[0];
  const sub = document.getElementById("creatorHeaderSub");
  if (sub) {
    const parts = ["Step " + stepMeta.displayNum + " of " + visSteps.length + " · " + stepMeta.title];
    if (_creatorDraft.identity.name.trim()) parts.push(_creatorDraft.identity.name.trim());
    if (_creatorDraft.species.name) parts.push(_creatorDraft.species.name);
    const clsSum = creatorFormatClassSummary(_creatorDraft);
    if (clsSum) parts.push(clsSum);
    const bgHdrLabel = _creatorDraft.background?.isCustom ? (String(_creatorDraft.background.customName || "").trim() || "Custom Background") : (_creatorDraft.background?.name || "");
    if (bgHdrLabel) parts.push(bgHdrLabel);
    sub.textContent = parts.join(" · ");
  }

  const quickFillPageBtn = document.getElementById("creatorQuickFillPageBtn");
  const autoCompleteBtn = document.getElementById("creatorAutoCompleteBtn");
  const backBtn = document.getElementById("creatorBackBtn");
  const nextBtn = document.getElementById("creatorNextBtn");
  const statusEl = document.getElementById("creatorFooterStatus");
  if (backBtn) backBtn.disabled = curIdx <= 0;
  const preflightAll = auditCreatorDraft(_creatorDraft);
  if (quickFillPageBtn) {
    const needsPageFill = creatorStepHasQuickFillWork(_creatorDraft, stepMeta.num);
    quickFillPageBtn.hidden = !needsPageFill;
    quickFillPageBtn.disabled = _creatorQbBusy;
    quickFillPageBtn.textContent = _creatorQbBusy ? "Filling…" : "Quick-fill this page";
    quickFillPageBtn.removeAttribute("title");
  }
  if (autoCompleteBtn) {
    const needsAuto = !preflightAll.canCreate || preflightAll.totalBlocking > 0;
    autoCompleteBtn.hidden = !needsAuto;
    autoCompleteBtn.disabled = _creatorQbBusy;
    autoCompleteBtn.textContent = _creatorQbBusy ? "Auto-completing…" : "Auto-complete remaining";
    autoCompleteBtn.removeAttribute("title");
  }
  const qfWrap = document.getElementById("creatorQuickFillGroup");
  const qfMenuBtn = document.getElementById("creatorQuickFillMenuBtn");
  if (qfWrap) {
    const anyQf = Boolean((quickFillPageBtn && !quickFillPageBtn.hidden) || (autoCompleteBtn && !autoCompleteBtn.hidden));
    qfWrap.hidden = !anyQf;
    if (qfMenuBtn) qfMenuBtn.disabled = _creatorQbBusy;
  }

  const val = creatorStepValidation(_creatorDraft, stepMeta.num);
  if (statusEl) {
    if (!stepMeta.active) {
      statusEl.textContent = stepMeta.pass + " preview — draft progress is preserved.";
    } else if (val.valid) {
      statusEl.textContent = "Step " + stepMeta.displayNum + " complete.";
    } else {
      statusEl.textContent = val.issues[0] || "";
    }
  }

  if (nextBtn) {
    if (curIdx < visSteps.length - 1) {
      const nextStep = visSteps[curIdx + 1];
      nextBtn.disabled = false;
      nextBtn.removeAttribute("aria-describedby");
      nextBtn.textContent = "Next: " + nextStep.shortTitle + " →";
    } else {
      const preflight = preflightAll;
      nextBtn.textContent = "Create character";
      nextBtn.disabled = !preflight.canCreate;
      if (!preflight.canCreate) {
        const msg = preflight.stepIssues[0]?.detail || ("Complete Steps 1–" + visSteps.length + " before creating");
        if (statusEl) {
          statusEl.textContent = msg;
          if (!statusEl.id) statusEl.id = "creatorStatus";
          nextBtn.setAttribute("aria-describedby", statusEl.id);
        }
      } else {
        nextBtn.removeAttribute("aria-describedby");
        if (statusEl) {
          statusEl.textContent = preflight.actionableAudit.length === 0
            ? ("Ready to create " + (_creatorDraft.identity.name.trim() || "character") + " · 0 setup issues.")
            : ("Ready to create · " + preflight.actionableAudit.length + " optional audit note" + (preflight.actionableAudit.length === 1 ? "" : "s") + ".");
        }
      }
    }
  }
}

// ── Step 1: Identity & Species ───────────────────────────────────────────────

function _crInterp(text, previewChar = null) {
  const raw = String(text ?? "");
  if (!raw || !raw.includes("{")) return raw;
  const ctxChar = previewChar || (typeof _creatorDraft !== "undefined" && _creatorDraft ? _buildCreatorBasePreview(_creatorDraft) : null);
  const prof = ctxChar?.profile || null;
  const sess = ctxChar?.session || null;
  return safeInterpolateRuleTokens(raw, prof, sess);
}

function _creatorOptionPreview(optName, kind = "") {
  return _crInterp(_creatorOptionPreviewRaw(optName, kind));
}

function _creatorOptionPreviewRaw(optName, kind = "") {
  if (!optName) return "";
  if (kind === "species") {
    const sp = typeof speciesRecord === "function" ? speciesRecord(optName) : null;
    if (sp) {
      const meta = [
        sp.size ? ("Size: " + sp.size) : "",
        _crSource(sp.source) ? ("Source: " + _crSource(sp.source)) : ""
      ].filter(Boolean).join(" · ");
      const traits = (sp.traits || []).slice(0, 4).map(t => "**" + t.name + ":** " + (t.description || "")).join("\n\n");
      return [meta, traits].filter(Boolean).join("\n\n");
    }
  }
  if (kind === "class" || kind === "multiclass") {
    const cls = typeof classRecord === "function" ? classRecord(optName) : null;
    if (cls) {
      const preText = kind === "multiclass"
        ? formatMulticlassPrerequisites(cls)
        : "";
      const mcProfs = kind === "multiclass" && Array.isArray(cls.multiclassProficiencies) && cls.multiclassProficiencies.length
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
  if (typeof previewForChoiceKind === "function") {
    const p1 = previewForChoiceKind(kind, optName);
    if (p1) return p1;
  }
  if (typeof previewForGrantKind === "function") {
    const p2 = previewForGrantKind(kind, optName);
    if (p2) return p2;
  }
  return "";
}

function _createCreatorChoicePicker({
  id = "",
  dataset = null,
  ariaLabel = "",
  label = "",
  options = [],
  selected = [],
  count = 1,
  kind = "",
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
  onChange
}) {
  const wrap = document.createElement("div");
  wrap.className = "creatorChoicePicker";
  if (id) wrap.id = id;
  if (ariaLabel) wrap.setAttribute("aria-label", ariaLabel);
  if (dataset) {
    for (const [k, v] of Object.entries(dataset)) wrap.dataset[k] = v;
  }

  const selArr = Array.isArray(selected) ? selected.filter(Boolean) : (selected ? [selected] : []);
  const multi = count > 1;
  const resolvedPreview = getPreview || (opt => _creatorOptionPreview(opt, kind));
  const resolvedCategory = getCategory || (
    typeof categoryForGrantKind === "function" && kind
      ? (opt => categoryForGrantKind(kind, opt))
      : null
  );
  const hasSkillOpts = options.some(o => Boolean(skillMetadata(o)));
  const resolvedSummary = getSummary || (
    typeof summaryForGrantKind === "function" && (kind || hasSkillOpts)
      ? (opt => summaryForGrantKind(kind, opt))
      : null
  );

  const isOpen = !collapsible
    ? true
    : (expandKey ? (_creatorExpandedPickers.has(expandKey) || (defaultExpanded && selArr.length < count)) : defaultExpanded);

  const renderPickerBody = () => {
    const bodyWrap = document.createElement("div");
    bodyWrap.className = "creatorInlinePickerBody";
    const _ctxChar = (typeof _creatorDraft !== "undefined" && _creatorDraft && typeof _buildCreatorBasePreview === "function")
      ? _buildCreatorBasePreview(_creatorDraft)
      : null;
    if (!forceSearchable && options.length <= 14) {
      const chipGroup = createChoiceChipGroup({
        options,
        selected: selArr,
        multi,
        getLabel,
        getPreview: resolvedPreview,
        getSummary: resolvedSummary,
        isDisabled,
        profile: _ctxChar?.profile ?? null,
        session: _ctxChar?.session ?? null,
        onToggle: opt => {
          if (multi) {
            const next = selArr.includes(opt)
              ? selArr.filter(x => x !== opt)
              : (selArr.length < count ? [...selArr, opt] : selArr);
            if (collapsible && expandKey && next.length >= count) _creatorExpandedPickers.delete(expandKey);
            if (onChange) onChange(next);
          } else {
            if (collapsible && expandKey) _creatorExpandedPickers.delete(expandKey);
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
        profile: _ctxChar?.profile ?? null,
        session: _ctxChar?.session ?? null,
        multi,
        maxSelect: count,
        selectLabel,
        selectedLabel,
        onSelect: (opt, nextVals) => {
          if (multi) {
            if (collapsible && expandKey && nextVals.length >= count) _creatorExpandedPickers.delete(expandKey);
            if (onChange) onChange(nextVals);
          } else {
            if (collapsible && expandKey) _creatorExpandedPickers.delete(expandKey);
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
      : clearLabel;
    info.append(valP);

    const actions = document.createElement("div");
    actions.className = "creatorChoiceCardActions";

    if (allowClear && selArr.length) {
      const clrBtn = document.createElement("button");
      clrBtn.type = "button";
      clrBtn.className = "creatorChoiceClearBtn";
      clrBtn.textContent = "Clear";
      clrBtn.setAttribute("aria-label", "Clear " + (label || ariaLabel || "selection"));
      clrBtn.addEventListener("click", () => {
        if (expandKey) _creatorExpandedPickers.delete(expandKey);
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

    let bodyEl = isOpen ? renderPickerBody() : null;
    togBtn.addEventListener("click", () => {
      const nowOpen = !bodyEl;
      if (nowOpen) {
        if (expandKey) _creatorExpandedPickers.add(expandKey);
        bodyEl = renderPickerBody();
        wrap.append(bodyEl);
        togBtn.textContent = "Hide";
        togBtn.setAttribute("aria-expanded", "true");
      } else {
        if (expandKey) _creatorExpandedPickers.delete(expandKey);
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

function _appendCreatorFeatureCard(parent, title, badgeText, rulesText, extraClass = "creatorFeatureCard") {
  rulesText = _crInterp(rulesText);
  return appendOpenFeatureCard(parent, title, badgeText, rulesText, { extraClass });
}

function _renderStep1IdentityAndSpecies(body) {
  // 0. Optional Upfront Quick Build Shortcut (lazy-loads application/quick-build.js on demand)
  const qbDetails = document.createElement("details");
  qbDetails.id = "creatorQuickBuildPanel";
  qbDetails.className = "creatorQuickBuildPanel";
  qbDetails.open = _creatorQbOpen;
  qbDetails.addEventListener("toggle", () => {
    _creatorQbOpen = qbDetails.open;
  });

  const qbSummary = document.createElement("summary");
  qbSummary.id = "creatorQuickBuildSummary";
  qbSummary.className = "creatorQuickBuildSummary";
  const qbSumText = document.createElement("div");
  qbSumText.className = "creatorQbSumText";
  const qbTitle = document.createElement("strong");
  qbTitle.textContent = "Quick Build";
  const qbSub = document.createElement("span");
  qbSub.className = "muted";
  qbSub.textContent = "Pick any Species, Class, and Level (or leave any blank) to auto-complete and jump straight to Review.";
  qbSumText.append(qbTitle, qbSub);
  const qbTag = document.createElement("span");
  qbTag.className = "creatorQbTag";
  qbTag.textContent = "Optional shortcut";
  qbSummary.append(qbSumText, qbTag);
  qbDetails.append(qbSummary);

  const qbBody = document.createElement("div");
  qbBody.className = "creatorQuickBuildBody";

  const qbGrid = document.createElement("div");
  qbGrid.className = "creatorQuickBuildGrid";

  // Quick Build Species click-to-inspect picker
  const sortedSpeciesNames = [..._crSpeciesCatalog()]
    .map(s => s.name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
  const qbSpCur = _creatorQbSpecies || "";
  const qbSpPicker = _createCreatorChoicePicker({
    id: "creatorQbSpecies",
    ariaLabel: "Quick Build species",
    label: "Species (optional)",
    options: sortedSpeciesNames,
    selected: qbSpCur ? [qbSpCur] : [],
    kind: "species",
    placeholder: "Search 141 species…",
    collapsible: true,
    expandKey: "qbSpecies",
    allowClear: true,
    clearLabel: "Any / Recommended",
    onChange: val => {
      _creatorQbSpecies = val || "";
      _creatorQbOpen = true;
      _renderCreatorModal();
    }
  });

  // Quick Build Class click-to-inspect picker
  const sortedClassNames = [..._crClassCatalog()]
    .map(c => c.name)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
  const qbClsCur = _creatorQbClass || "";
  const qbClsPicker = _createCreatorChoicePicker({
    id: "creatorQbClass",
    ariaLabel: "Quick Build class",
    forceSearchable: true,
    placeholder: "Search 10 classes…",
    label: "Class (optional)",
    options: sortedClassNames,
    selected: qbClsCur ? [qbClsCur] : [],
    kind: "class",
    collapsible: true,
    expandKey: "qbClass",
    allowClear: true,
    clearLabel: "Any / Recommended",
    onChange: val => {
      _creatorQbClass = val || "";
      _creatorQbOpen = true;
      _renderCreatorModal();
    }
  });

  // Quick Build Level 1-20 select
  const qbLvlLabel = document.createElement("label");
  qbLvlLabel.className = "profileField";
  qbLvlLabel.textContent = "Level (optional)";
  const qbLvlSel = document.createElement("select");
  qbLvlSel.id = "creatorQbLevel";
  const qbLvlAny = document.createElement("option");
  qbLvlAny.value = "";
  qbLvlAny.textContent = "Default (Level 1)";
  qbLvlSel.append(qbLvlAny);
  for (let lvl = 1; lvl <= CREATOR_MAX_LEVEL; lvl++) {
    const opt = document.createElement("option");
    opt.value = String(lvl);
    opt.textContent = "Level " + lvl;
    qbLvlSel.append(opt);
  }
  const curTotLvl = creatorTotalLevel(_creatorDraft);
  qbLvlSel.value = _creatorQbLevel || (curTotLvl > 1 ? String(curTotLvl) : "");
  qbLvlSel.addEventListener("change", () => {
    _creatorQbLevel = qbLvlSel.value;
  });
  qbLvlLabel.append(qbLvlSel);

  qbGrid.append(qbSpPicker, qbClsPicker, qbLvlLabel);

  const qbActions = document.createElement("div");
  qbActions.className = "row wrap creatorQuickBuildActions";
  const qbRunBtn = document.createElement("button");
  qbRunBtn.type = "button";
  qbRunBtn.id = "creatorQbRunBtn";
  qbRunBtn.className = "restPrimary";
  qbRunBtn.disabled = _creatorQbBusy;
  qbRunBtn.textContent = _creatorQbBusy ? "Building…" : "Quick Build → Review";
  qbRunBtn.addEventListener("click", () => {
    _runCreatorQuickBuildAsync({
      mode: "shortcut",
      species: qbSpCur,
      className: qbClsCur,
      level: qbLvlSel.value,
      seed: _creatorFreshQuickBuildSeed()
    });
  });

  const qbRandBtn = document.createElement("button");
  qbRandBtn.type = "button";
  qbRandBtn.id = "creatorQbRandomBtn";
  qbRandBtn.disabled = _creatorQbBusy;
  qbRandBtn.textContent = "Randomize";
  qbRandBtn.addEventListener("click", () => {
    _runCreatorQuickBuildAsync({
      mode: "shortcut",
      fresh: true,
      species: qbSpCur,
      className: qbClsCur,
      level: qbLvlSel.value,
      seed: _creatorFreshQuickBuildSeed()
    });
  });

  qbActions.append(qbRunBtn, qbRandBtn);
  qbBody.append(qbGrid, qbActions);
  qbDetails.append(qbBody);
  body.append(qbDetails);

  // 1. Identity Card
  const idSec = document.createElement("section");
  idSec.className = "creatorSection";
  const idHead = document.createElement("h3");
  idHead.className = "creatorSectionTitle";
  idHead.textContent = "Character Identity";
  idSec.append(idHead);

  // Portrait Picker (Pass M8p.45a: mirrors #pcSheetPortraitBtn + shared #portraitModal in draft mode)
  const _creatorPortraitProfile = () => ({
    name: String(_creatorDraft.identity?.name || "").trim() || "New Character",
    species: String(_creatorDraft.species?.name || "").trim(),
    halfHumanParent: String(_creatorDraft.species?.halfHumanParent || "").trim(),
    className: String(_creatorDraft.classL1?.name || "").trim()
  });
  const portraitRow = document.createElement("div");
  portraitRow.id = "creatorPortraitRow";
  portraitRow.className = "dashboardFormHead has-portrait";
  const portraitSlot = document.createElement("div");
  portraitSlot.id = "creatorPortraitSlot";
  portraitSlot.className = "pcSheetPortrait";
  const portraitBtn = document.createElement("button");
  portraitBtn.type = "button";
  portraitBtn.id = "creatorPortraitBtn";
  portraitBtn.className = "pcPortraitTrigger";
  portraitBtn.setAttribute("aria-haspopup", "dialog");
  portraitBtn.setAttribute("aria-label", "Choose or adjust character portrait");
  portraitSlot.append(portraitBtn);

  const portraitMeta = document.createElement("div");
  const portraitTitle = document.createElement("strong");
  portraitTitle.textContent = "Portrait";
  const portraitCaption = document.createElement("div");
  portraitCaption.id = "creatorPortraitCaption";
  portraitCaption.className = "muted";
  portraitMeta.append(portraitTitle, portraitCaption);
  portraitRow.append(portraitSlot, portraitMeta);

  const _refreshCreatorPortraitSlot = () => {
    const pProfile = _creatorPortraitProfile();
    const pData = resolveCharacterPortrait(pProfile, { portrait: _creatorDraft.portrait });
    portraitBtn.replaceChildren();
    if (pData) {
      const portraitEl = createPortraitElement(pData, { variant: "header", decorative: true });
      if (portraitEl) portraitBtn.append(portraitEl);
      const srcLabel = pData.resolvedSource === "custom"
        ? "Custom image"
        : pData.resolvedSource === "preset"
          ? ("Preset: " + (pData.sourceName || "Crest"))
          : pData.resolvedSource === "artwork"
            ? ("Artwork: " + (pData.sourceName || "Library"))
            : (pData.sourceName && !pData.isFallback ? ("Auto (" + pData.sourceName + ")") : "Auto (species or class)");
      portraitCaption.textContent = srcLabel + " · Click portrait to choose or frame";
      if (pData.pendingSpeciesLoad) {
        const loader = loadSpeciesFlavorCatalog();
        if (loader && typeof loader.then === "function") {
          loader.then(() => {
            if (portraitBtn.isConnected) _refreshCreatorPortraitSlot();
          }).catch(() => {});
        }
      }
    } else {
      portraitCaption.textContent = "Auto (species or class) · Click portrait to choose or frame";
    }
  };
  portraitBtn.addEventListener("click", ev => {
    const pProfile = _creatorPortraitProfile();
    openPortraitModal(ev.currentTarget, {
      actorType: "creator-draft",
      profile: pProfile,
      session: { portrait: _creatorDraft.portrait },
      portrait: _creatorDraft.portrait,
      onSave: nextCfg => {
        _creatorDraft.portrait = nextCfg;
        _refreshCreatorPortraitSlot();
      }
    });
  });
  _refreshCreatorPortraitSlot();
  idSec.append(portraitRow);

  const idGrid = document.createElement("div");
  idGrid.className = "creatorFieldGrid";

  // Name
  const nameLabel = document.createElement("label");
  nameLabel.className = "profileField";
  nameLabel.textContent = "Character Name";
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.id = "creatorCharName";
  nameInput.maxLength = 100;
  nameInput.placeholder = "e.g. Kaelen Voss";
  nameInput.value = _creatorDraft.identity.name;
  nameInput.addEventListener("input", () => {
    _creatorDraft.identity.name = nameInput.value;
    _renderCreatorStepper();
    _renderCreatorHeaderAndFooter();
  });
  nameLabel.append(nameInput);

  // Alignment (Player's Handbook Ch. 4: 9 Society × Morality alignments + d6 random roll)
  const alignLabel = document.createElement("label");
  alignLabel.className = "profileField";
  alignLabel.textContent = "Alignment";
  const alignRow = document.createElement("div");
  alignRow.className = "alignInputRow";
  const alignSel = document.createElement("select");
  alignSel.id = "creatorAlignment";
  for (const al of CREATOR_ALIGNMENTS) {
    const opt = document.createElement("option");
    opt.value = al;
    opt.textContent = al || "Unset";
    alignSel.append(opt);
  }
  alignSel.value = _creatorDraft.identity.alignment;
  const alignRollNote = document.createElement("span");
  alignRollNote.id = "creatorAlignmentRollNote";
  alignRollNote.className = "alignRollNote muted";
  alignRollNote.hidden = true;
  alignSel.addEventListener("change", () => {
    _creatorDraft.identity.alignment = alignSel.value;
    alignRollNote.hidden = true;
  });
  const alignRollBtn = document.createElement("button");
  alignRollBtn.type = "button";
  alignRollBtn.id = "creatorRollAlignmentBtn";
  alignRollBtn.className = "alignRollBtn";
  alignRollBtn.textContent = "Roll";
  alignRollBtn.setAttribute("aria-label", "Roll random alignment (2d6)");
  alignRollBtn.addEventListener("click", () => {
    const rolled = rollSw5eAlignment();
    if (!rolled) return;
    _creatorDraft.identity.alignment = rolled.alignment;
    alignSel.value = rolled.alignment;
    alignRollNote.textContent = "Morality d6: " + rolled.moralityRoll + " (" + rolled.morality + ") · Society d6: " + rolled.societyRoll + " (" + rolled.society + ")";
    alignRollNote.hidden = false;
  });
  alignRow.append(alignSel, alignRollBtn);
  alignLabel.append(alignRow, alignRollNote);

  idGrid.append(nameLabel, alignLabel);
  idSec.append(idGrid);

  // Species-specific physical & name suggestions (collapsed by default so Species picker rises above the fold)
  const flavorDetails = document.createElement("details");
  flavorDetails.id = "creatorSpeciesFlavorDetails";
  flavorDetails.className = "creatorOptionalDetails";
  flavorDetails.hidden = true;
  const flavorSum = document.createElement("summary");
  flavorSum.textContent = "Species physical & name suggestions (optional)";
  const flavorWrap = document.createElement("div");
  flavorWrap.id = "creatorSpeciesFlavorWrap";
  flavorWrap.className = "speciesFlavorWrap";
  flavorWrap.hidden = true;
  flavorDetails.append(flavorSum, flavorWrap);
  idSec.append(flavorDetails);

  // Collapsible optional physical & bio fields
  const optDetails = document.createElement("details");
  optDetails.id = "creatorPhysicalDetails";
  optDetails.className = "creatorOptionalDetails";
  const optSum = document.createElement("summary");
  optSum.textContent = "Physical details & notes (optional)";
  optDetails.append(optSum);

  const physGrid = document.createElement("div");
  physGrid.className = "creatorFieldGrid creatorPhysGrid";
  const physDefs = [
    ["gender", "Sex / Gender", "e.g. Female, Male, Non-binary"],
    ["placeOfBirth", "Place of Birth", "e.g. Corellia, Coruscant"],
    ["age", "Age", "e.g. 26"],
    ["height", "Height", "e.g. 5'10\""],
    ["weight", "Weight", "e.g. 165 lb"],
    ["eyes", "Eyes", "e.g. Amber"],
    ["skin", "Skin", "e.g. Tan"],
    ["hair", "Hair", "e.g. Dark brown"]
  ];
  const physInputs = {};
  for (const [key, lbl, ph] of physDefs) {
    const f = document.createElement("label");
    f.className = "profileField";
    f.textContent = lbl;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.id = "creatorPhys_" + key;
    inp.maxLength = 80;
    inp.placeholder = ph;
    inp.value = _creatorDraft.identity[key] || "";
    inp.addEventListener("input", () => { _creatorDraft.identity[key] = inp.value; });
    physInputs[key] = inp;
    f.append(inp);
    physGrid.append(f);
  }
  const makeBioTa = (key, lbl, ph, rows = 2) => {
    const wrap = document.createElement("label");
    wrap.className = "profileField creatorFullSpan";
    wrap.textContent = lbl;
    const ta = document.createElement("textarea");
    ta.id = "creatorPhys_" + key;
    ta.className = "profileTextarea";
    ta.rows = rows;
    ta.maxLength = 1500;
    ta.placeholder = ph;
    ta.value = _creatorDraft.identity[key] || "";
    ta.addEventListener("input", () => { _creatorDraft.identity[key] = ta.value; });
    wrap.append(ta);
    return { wrap, ta };
  };
  const appField = makeBioTa("appearance", "Appearance", "Distinguishing marks, scars, attire, posture...", 2);
  const persField = makeBioTa("personalityTraits", "Personality Traits", "Two specific habits, mannerisms, or outlooks...", 2);
  const idealsField = makeBioTa("ideals", "Ideals", "Core moral or ethical principle that drives you...", 2);
  const bondsField = makeBioTa("bonds", "Bonds", "People, places, or possessions you care about...", 2);
  const flawsField = makeBioTa("flaws", "Flaws", "Vice, fear, compulsion, or exploitable weakness...", 2);
  const backField = makeBioTa("backstory", "Backstory", "History and background story...", 2);
  const notesField = makeBioTa("notes", "Notes", "Session notes, contacts, reminders...", 2);

  optDetails.append(
    physGrid,
    appField.wrap,
    persField.wrap,
    idealsField.wrap,
    bondsField.wrap,
    flawsField.wrap,
    backField.wrap,
    notesField.wrap
  );
  idSec.append(optDetails);
  body.append(idSec);

  _syncCreatorStep1SpeciesFlavor = () => {
    if (typeof resolveSpeciesFlavor !== "function" || typeof buildSpeciesPhysicalPlaceholders !== "function") {
      flavorWrap.hidden = true;
      flavorDetails.hidden = true;
      return;
    }
    const flavor = resolveSpeciesFlavor(_creatorDraft.species.name, _creatorDraft.species.halfHumanParent || "");
    const phs = buildSpeciesPhysicalPlaceholders(flavor);
    for (const [k, inp] of Object.entries(physInputs)) {
      if (phs[k]) inp.placeholder = phs[k];
    }
    appField.ta.placeholder = flavor?.distinctions
      ? phs.appearance
      : "Distinguishing marks, scars, attire, posture...";
    if (typeof renderSpeciesFlavorSuggestions === "function") {
      renderSpeciesFlavorSuggestions(flavorWrap, {
        speciesName: _creatorDraft.species.name,
        heritageParent: _creatorDraft.species.halfHumanParent || "",
        onPickName: (picked, role) => {
          const next = typeof applySpeciesNameChip === "function"
            ? applySpeciesNameChip(_creatorDraft.identity.name, picked, role)
            : picked;
          _creatorDraft.identity.name = next;
          nameInput.value = next;
          _renderCreatorStepper();
          _renderCreatorHeaderAndFooter();
        },
        onRollHeightWeight: rolled => {
          _creatorDraft.identity.height = rolled.height;
          _creatorDraft.identity.weight = rolled.weight;
          if (physInputs.height) physInputs.height.value = rolled.height;
          if (physInputs.weight) physInputs.weight.value = rolled.weight;
          optDetails.open = true;
        }
      });
    }
    flavorDetails.hidden = flavorWrap.hidden;
  };
  _syncCreatorStep1SpeciesFlavor();

  // 2. Species Picker Section
  const spSec = document.createElement("section");
  spSec.className = "creatorSection";
  const spHeadRow = document.createElement("div");
  spHeadRow.className = "creatorSectionHead";
  const spHead = document.createElement("h3");
  spHead.className = "creatorSectionTitle";
  spHead.textContent = "Species";
  const spCount = document.createElement("span");
  spCount.id = "creatorSpeciesCount";
  spCount.className = "muted creatorMetaCount";
  spHeadRow.append(spHead, spCount);
  spSec.append(spHeadRow);

  const toolbar = document.createElement("div");
  toolbar.className = "creatorToolbar";

  const searchInp = document.createElement("input");
  searchInp.type = "search";
  searchInp.id = "creatorSpeciesSearch";
  searchInp.placeholder = "Search 141 species by name, trait, or size";
  searchInp.setAttribute("aria-label", "Search species");
  searchInp.autocomplete = "off";
  searchInp.value = _creatorSpeciesQuery;

  const sourceSel = document.createElement("select");
  sourceSel.id = "creatorSpeciesSource";
  sourceSel.setAttribute("aria-label", "Filter species by sourcebook");
  const allSources = [...new Set(_crSpeciesCatalog().map(s => _crSource(s.source)).filter(Boolean))].sort();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All sourcebooks";
  sourceSel.append(allOpt);
  for (const src of allSources) {
    const opt = document.createElement("option");
    opt.value = src;
    opt.textContent = src;
    sourceSel.append(opt);
  }
  sourceSel.value = _creatorSpeciesSource;

  toolbar.append(searchInp, sourceSel);
  spSec.append(toolbar);

  const spSplit = document.createElement("div");
  spSplit.className = "creatorSplit";

  const listWrap = document.createElement("div");
  listWrap.id = "creatorSpeciesList";
  listWrap.className = "creatorList";
  listWrap.setAttribute("role", "listbox");
  listWrap.setAttribute("aria-label", "Species options");

  const detailWrap = document.createElement("div");
  detailWrap.id = "creatorSpeciesDetail";
  detailWrap.className = "creatorDetailCard";

  spSplit.append(listWrap, detailWrap);
  spSec.append(spSplit);
  body.append(spSec);

  const renderSpeciesListOnly = () => {
    const q = _crNorm(_creatorSpeciesQuery);
    const srcFilter = _creatorSpeciesSource;
    const allSp = _crSpeciesCatalog();
    const filtered = allSp.filter(sp => {
      if (srcFilter !== "all" && _crSource(sp.source) !== srcFilter) return false;
      if (!q) return true;
      if (_crNorm(sp.name).includes(q)) return true;
      if (_crNorm(sp.size).includes(q)) return true;
      if (Array.isArray(sp.traits) && sp.traits.some(t => _crNorm(t.name).includes(q))) return true;
      return false;
    });
    spCount.textContent = filtered.length + " of " + allSp.length + " species";
    listWrap.replaceChildren();
    if (!filtered.length) {
      const empty = document.createElement("p");
      empty.className = "muted creatorEmpty";
      empty.textContent = "No species match that filter.";
      listWrap.append(empty);
      return;
    }
    for (const sp of filtered) {
      const isSelected = _crNorm(_creatorDraft.species.name) === _crNorm(sp.name);
      const row = document.createElement("div");
      row.className = "creatorPickRow" + (isSelected ? " is-selected" : "");
      row.dataset.species = sp.name;

      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "creatorPickMain rowTrigger";

      const nameEl = document.createElement("strong");
      nameEl.textContent = sp.name;
      const metaEl = document.createElement("small");
      metaEl.className = "muted";
      metaEl.textContent = [
        sp.size || "Medium",
        (sp.speed || 30) + " ft.",
        _crSource(sp.source)
      ].filter(Boolean).join(" · ");
      inspectBtn.append(nameEl, metaEl);

      inspectBtn.addEventListener("click", () => {
        openRuleElement({ kind: "species", name: sp.name }, { trigger: inspectBtn, readOnly: true });
      });

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "pickerSelectBtn";
      selectBtn.setAttribute("aria-pressed", String(isSelected));
      selectBtn.textContent = isSelected ? "Selected" : "Select";
      selectBtn.addEventListener("click", () => {
        if (_crNorm(_creatorDraft.species.name) !== _crNorm(sp.name)) {
          _creatorDraft.species = {
            name: sp.name,
            asiOptionIndex: 0,
            asiPicks: {},
            halfHumanParent: "",
            halfHumanSize: sp.size || "Medium",
            speciesChoice: "",
            traitChoices: {}
          };
          _creatorExpandedPickers.delete("halfHuman");
          _creatorStep3EditSpeciesAsi = false;
        }
        renderSpeciesListOnly();
        _renderSpeciesDetailPanel(detailWrap);
        _refreshCreatorPortraitSlot();
        if (typeof _syncCreatorStep1SpeciesFlavor === "function") _syncCreatorStep1SpeciesFlavor();
        _renderCreatorStepper();
        _renderCreatorHeaderAndFooter();
      });

      row.append(inspectBtn, selectBtn);
      listWrap.append(row);
    }
  };

  searchInp.addEventListener("input", () => {
    _creatorSpeciesQuery = searchInp.value;
    renderSpeciesListOnly();
  });
  sourceSel.addEventListener("change", () => {
    _creatorSpeciesSource = sourceSel.value;
    renderSpeciesListOnly();
  });

  renderSpeciesListOnly();
  _renderSpeciesDetailPanel(detailWrap);
}

function _renderSpeciesAsiEditor(container, onUpdate, opts = {}) {
  const sp = _crFindSpecies(_creatorDraft.species.name);
  if (!sp) return false;
  const asiOpts = expandSpeciesAsiOptions(sp, _creatorDraft.species.halfHumanParent);
  if (!asiOpts.length) return false;

  const asiBox = document.createElement("div");
  asiBox.className = opts.standalone ? "creatorAsiPanel" : "creatorSubBox";
  if (opts.id) asiBox.id = opts.id;
  const asiHead = document.createElement("div");
  asiHead.className = "creatorSectionHead";
  const asiTitle = document.createElement(opts.standalone ? "h4" : "h5");
  asiTitle.textContent = opts.title || "Species Ability Score Increases";
  asiHead.append(asiTitle);
  if (opts.speciesLabel || opts.headerAction) {
    const headRight = document.createElement("div");
    headRight.className = "creatorAsiHeadRight";
    if (opts.speciesLabel) {
      const spTag = document.createElement("span");
      spTag.className = "muted creatorMetaCount";
      spTag.textContent = opts.speciesLabel;
      headRight.append(spTag);
    }
    if (opts.headerAction) headRight.append(opts.headerAction);
    asiHead.append(headRight);
  }
  asiBox.append(asiHead);

  if (asiOpts.length > 1) {
    const optChips = document.createElement("div");
    optChips.className = "pickerChips";
    optChips.setAttribute("role", "radiogroup");
    optChips.setAttribute("aria-label", "Ability score increase pattern");
    for (const opt of asiOpts) {
      const active = _creatorDraft.species.asiOptionIndex === opt.index;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pickerChip" + (active ? " is-selected" : "");
      btn.dataset.asiOptionIndex = String(opt.index);
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = opt.label;
      btn.addEventListener("click", () => {
        _creatorDraft.species.asiOptionIndex = opt.index;
        _creatorDraft.species.asiPicks = {};
        if (typeof onUpdate === "function") onUpdate();
      });
      optChips.append(btn);
    }
    asiBox.append(optChips);
  }

  const activeOpt = asiOpts[Math.max(0, Math.min(asiOpts.length - 1, _creatorDraft.species.asiOptionIndex || 0))];
  const fixedAbs = new Set(activeOpt.slots.filter(s => s.fixed).map(s => s.ability));
  const slotsWrap = document.createElement("div");
  slotsWrap.className = "creatorAsiSlots";

  for (const slot of activeOpt.slots) {
    if (slot.fixed) {
      const pill = document.createElement("span");
      pill.className = "creatorFixedPill";
      pill.textContent = slot.ability + " +" + slot.amount;
      slotsWrap.append(pill);
    } else {
      const row = document.createElement("div");
      row.className = "creatorAsiSlotBlock";
      const span = document.createElement("div");
      span.className = "creatorChoiceLabel";
      span.textContent = slot.label;
      const curVal = _creatorDraft.species.asiPicks[slot.id] || "";
      const usedByOthers = new Set(fixedAbs);
      for (const [k, v] of Object.entries(_creatorDraft.species.asiPicks)) {
        if (k !== slot.id && v) usedByOthers.add(v);
      }
      const picker = _createCreatorChoicePicker({
        dataset: { asiSlot: slot.id },
        ariaLabel: slot.label,
        options: slot.options,
        selected: curVal ? [curVal] : [],
        getLabel: ab => ab + " (+" + slot.amount + ")",
        getPreview: ab => _creatorOptionPreview(ab, "ability"),
        isDisabled: ab => (usedByOthers.has(ab) && ab !== curVal) ? "Already selected in another ability slot" : false,
        onChange: val => {
          _creatorDraft.species.asiPicks[slot.id] = val === curVal ? "" : val;
          if (typeof onUpdate === "function") onUpdate();
        }
      });
      row.append(span, picker);
      slotsWrap.append(row);
    }
  }
  asiBox.append(slotsWrap);
  container.append(asiBox);
  return true;
}

function _renderSpeciesDetailPanel(container) {
  container.replaceChildren();
  const sp = _crFindSpecies(_creatorDraft.species.name);
  if (!sp) {
    const empty = document.createElement("div");
    empty.className = "creatorDetailEmpty";
    const h = document.createElement("h4");
    h.textContent = "Select a Species";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Pick any of the 141 SW5e species on the left to preview size, speed, languages, traits, and ability score increases.";
    empty.append(h, p);
    container.append(empty);
    return;
  }

  const isHalfHuman = hasHalfHumanHeritageTable(sp);
  const hh = isHalfHuman ? resolveHalfHumanHeritage(sp, _creatorDraft.species.halfHumanParent) : null;

  // Header + Lazy Species Artwork (Half-human resolves selected parent heritage)
  const head = document.createElement("div");
  head.className = "creatorDetailHead creatorDetailHero";
  const titleWrap = document.createElement("div");
  titleWrap.className = "creatorDetailTitle";
  const h4 = document.createElement("h4");
  h4.textContent = sp.name + (hh?.parentKey ? " (" + hh.parentKey + ")" : "");
  const srcTag = document.createElement("small");
  srcTag.className = "muted";
  srcTag.textContent = _crSource(sp.source);
  titleWrap.append(h4, srcTag);
  head.append(titleWrap);
  const artHost = document.createElement("div");
  artHost.id = "creatorSpeciesArtwork";
  artHost.className = "swArtSlot swArtSlot--creator";
  artHost.hidden = true;
  head.append(artHost);
  const hhParentName = hh?.parentSpecies?.name || _creatorDraft.species.halfHumanParent || "";
  mountSpeciesArtworkAsync(artHost, sp.name, hhParentName, {
    variant: "creator"
  });
  container.append(head);

  // Core Facts
  const resolvedSize = isHalfHuman && hh?.sizeOptions?.includes(_creatorDraft.species.halfHumanSize)
    ? _creatorDraft.species.halfHumanSize
    : (sp.size || "Medium");
  const resolvedSpeed = isHalfHuman && hh ? hh.speed : (Number(sp.speed) || 30);
  const extraSpeeds = sp.speeds && typeof sp.speeds === "object"
    ? Object.entries(sp.speeds).map(([m, v]) => m + " " + v + " ft.").join(", ")
    : "";
  const speedText = resolvedSpeed + " ft." + (extraSpeeds ? " (" + extraSpeeds + ")" : "");
  const langText = isHalfHuman && hh?.parentKey
    ? hh.languages.join(", ")
    : (sp.languagesText || sp.language || "Galactic Basic");

  const facts = [
    ["Size", resolvedSize],
    ["Speed", speedText],
    ["Ability Increases", formatSpeciesAsiSummary(sp, _creatorDraft.species.halfHumanParent)],
    ["Languages", langText]
  ];
  if (Array.isArray(sp.senses) && sp.senses.length) {
    facts.push(["Senses", sp.senses.map(s => typeof s === "string" ? s : ((s.kind || s.name || "") + (s.range ? " " + s.range + " ft." : ""))).join(", ")]);
  }
  if (Array.isArray(sp.resistances) && sp.resistances.length) {
    facts.push(["Resistances", sp.resistances.join(", ")]);
  }
  renderFactGrid(container, facts, { compact: true });

  // Half-human Heritage Picker (strictly data-driven via hasHalfHumanHeritageTable)
  if (isHalfHuman) {
    const hhBox = document.createElement("div");
    hhBox.className = "creatorSubBox";
    const hhTitle = document.createElement("h5");
    hhTitle.textContent = "Non-Human Heritage";
    const hhHint = document.createElement("p");
    hhHint.className = "muted creatorSubHint";
    hhHint.textContent = "Choose your non-human parent species to inherit its table trait, size option, language, and ability score increases.";
    hhBox.append(hhTitle, hhHint);

    const entries = sp.halfHumanTableEntries;
    const allKeys = Object.keys(entries).sort((a, b) => a.localeCompare(b));
    const hhCur = _creatorDraft.species.halfHumanParent || "";
    const hhPicker = _createCreatorChoicePicker({
      id: "creatorHalfHumanPicker",
      ariaLabel: "Non-human heritage species",
      label: "Non-human parent species",
      options: allKeys,
      selected: hhCur ? [hhCur] : [],
      placeholder: "Search heritage species (e.g. Twi'lek, Wookiee)…",
      getLabel: k => k + " — " + (entries[k] || ""),
      getSearchText: k => entries[k] || "",
      getPreview: k => {
        const res = resolveHalfHumanHeritage(sp, k);
        const parts = [
          entries[k] ? ("**Inherited Heritage Trait:** " + entries[k]) : "",
          res?.sizeOptions?.length ? ("**Size:** " + res.sizeOptions.join(" or ")) : "",
          res?.extraLanguage ? ("**Language:** " + res.extraLanguage) : "",
          _creatorOptionPreview(k, "species")
        ].filter(Boolean);
        return parts.join("\n\n");
      },
      collapsible: true,
      expandKey: "halfHuman",
      defaultExpanded: !hhCur,
      clearLabel: "Choose non-human parent species",
      onChange: val => {
        _creatorDraft.species.halfHumanParent = val;
        _creatorDraft.species.asiOptionIndex = 0;
        _creatorDraft.species.asiPicks = {};
        _creatorStep3EditSpeciesAsi = false;
        const nextHh = resolveHalfHumanHeritage(sp, val);
        _creatorDraft.species.halfHumanSize = nextHh?.sizeOptions?.[0] || "Medium";
        _renderSpeciesDetailPanel(container);
        if (typeof _syncCreatorStep1SpeciesFlavor === "function") _syncCreatorStep1SpeciesFlavor();
        _renderCreatorStepper();
        _renderCreatorHeaderAndFooter();
      }
    });
    hhBox.append(hhPicker);

    if (hh?.parentKey) {
      const inhRow = document.createElement("p");
      inhRow.className = "creatorInheritedBanner";
      const b = document.createElement("strong");
      b.textContent = "Inherited Heritage Trait: ";
      inhRow.append(b, document.createTextNode(hh.inheritedTraitLabel));
      hhBox.append(inhRow);

      if (hh.sizeOptions.length > 1) {
        const sizeWrap = document.createElement("div");
        sizeWrap.className = "creatorChoiceRow";
        const sizeLbl = document.createElement("span");
        sizeLbl.className = "creatorChoiceLabel";
        sizeLbl.textContent = "Size Choice:";
        const chips = document.createElement("div");
        chips.className = "pickerChips";
        for (const sz of hh.sizeOptions) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pickerChip" + (_creatorDraft.species.halfHumanSize === sz ? " is-selected" : "");
          btn.textContent = sz;
          btn.addEventListener("click", () => {
            _creatorDraft.species.halfHumanSize = sz;
            _renderSpeciesDetailPanel(container);
          });
          chips.append(btn);
        }
        sizeWrap.append(sizeLbl, chips);
        hhBox.append(sizeWrap);
      }
    }
    container.append(hhBox);
  }

  // Structured Species Ability Score Increase Picker (honored directly in Step 3)
  _renderSpeciesAsiEditor(container, () => {
    const dlg = document.getElementById("characterCreatorModal");
    const curBody = document.getElementById("creatorBody");
    const focusSnap = _captureCreatorFocus(dlg);
    const prevScroll = curBody ? curBody.scrollTop : 0;
    _renderSpeciesDetailPanel(container);
    _renderCreatorStepper();
    _renderCreatorHeaderAndFooter();
    if (curBody) curBody.scrollTop = prevScroll;
    _restoreCreatorFocus(dlg, focusSnap);
  });

  // Top-level Species Choice (e.g. sp.choiceSpec, gated to Level 1 via minLevel)
  if (speciesChoiceRequiredAtLevel(sp, creatorTotalLevel(_creatorDraft))) {
    const scBox = document.createElement("div");
    scBox.className = "creatorSubBox";
    const scTitle = document.createElement("h5");
    scTitle.textContent = sp.choiceSpec.label || "Species Option";
    const scChips = document.createElement("div");
    scChips.className = "pickerChips";
    for (const opt of sp.choiceSpec.options) {
      const active = _creatorDraft.species.speciesChoice === opt;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pickerChip" + (active ? " is-selected" : "");
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        _creatorDraft.species.speciesChoice = opt;
        const allowedKeys = new Set(creatorSpeciesTraitSpecs(sp, opt).map(s => s.traitName));
        for (const k of Object.keys(_creatorDraft.species.traitChoices || {})) {
          if (!allowedKeys.has(k)) delete _creatorDraft.species.traitChoices[k];
        }
        _renderSpeciesDetailPanel(container);
        _renderCreatorStepper();
        _renderCreatorHeaderAndFooter();
      });
      scChips.append(btn);
    }
    scBox.append(scTitle, scChips);
    container.append(scBox);
  }

  // Species Trait Choices (skills, tools, weapons, languages)
  const traitSpecs = creatorSpeciesTraitSpecs(sp, _creatorDraft.species.speciesChoice || "");
  if (traitSpecs.length) {
    const tcBox = document.createElement("div");
    tcBox.className = "creatorSubBox";
    const tcTitle = document.createElement("h5");
    tcTitle.textContent = "Species Trait Choices";
    tcBox.append(tcTitle);

    for (const spec of traitSpecs) {
      const need = Math.max(1, Number(spec.count) || 1);
      if (!Array.isArray(_creatorDraft.species.traitChoices[spec.traitName])) {
        _creatorDraft.species.traitChoices[spec.traitName] = [];
      }
      const picked = _creatorDraft.species.traitChoices[spec.traitName];
      const opts = creatorChoiceOptionsForSpec({ ...spec, _fromSpeciesTrait: true }, _creatorDraft, picked);

      const specWrap = document.createElement("div");
      specWrap.className = "creatorTraitSpec";
      const lbl = document.createElement("div");
      lbl.className = "creatorChoiceLabel";
      lbl.textContent = (spec.label || spec.traitName) + " (" + picked.filter(Boolean).length + " / " + need + ")";
      specWrap.append(lbl);

      const spTraitPicker = _createCreatorChoicePicker({
        dataset: { speciesTraitPicker: spec.traitName },
        ariaLabel: spec.label || spec.traitName,
        label: opts.length > 14 ? (spec.label || spec.traitName) : "",
        options: opts,
        selected: picked,
        count: need,
        kind: spec.kind || "",
        placeholder: "Search " + (spec.label || spec.traitName || "options").toLowerCase() + "…",
        collapsible: opts.length > 14,
        expandKey: "spTrait:" + spec.traitName,
        defaultExpanded: picked.length < need,
        onChange: nextVal => {
          _creatorDraft.species.traitChoices[spec.traitName] = Array.isArray(nextVal) ? nextVal.filter(Boolean) : (nextVal ? [nextVal] : []);
          _renderSpeciesDetailPanel(container);
          _renderCreatorStepper();
          _renderCreatorHeaderAndFooter();
        }
      });
      specWrap.append(spTraitPicker);
      tcBox.append(specWrap);
    }
    container.append(tcBox);
  }

  // Species Traits Open Feature Cards (Zero-Accordion Legibility)
  if (Array.isArray(sp.traits) && sp.traits.length) {
    const trBox = document.createElement("div");
    trBox.className = "creatorSubBox creatorFeaturePreviewList";
    const trTitle = document.createElement("h5");
    trTitle.textContent = "Species Traits (" + sp.traits.length + ")";
    trBox.append(trTitle);
    for (const tr of sp.traits) {
      _appendCreatorFeatureCard(trBox, tr.name || "Trait", "Species Trait", tr.description || "");
    }
    container.append(trBox);
  }
}

// ── Step 2: Class (Level 1) ──────────────────────────────────────────────────

function _renderStep2ClassL1(body) {
  const allClasses = _crClassCatalog();
  const rerenderStep2 = () => _rerenderCreatorStepPreservingState(_renderStep2ClassL1);

  // Starting Level & Optional Multiclass Split Bar
  const lvlSec = document.createElement("section");
  lvlSec.id = "creatorLevelCard";
  lvlSec.className = "creatorSection creatorLevelCard";
  const entries = creatorClassEntries(_creatorDraft);
  const totalLvl = creatorTotalLevel(_creatorDraft);
  const profB = Math.floor((totalLvl - 1) / 4) + 2;

  const lvlHead = document.createElement("div");
  lvlHead.className = "creatorSectionHead";
  const lvlTitle = document.createElement("h3");
  lvlTitle.className = "creatorSectionTitle";
  lvlTitle.textContent = "Starting Level & Class Split";
  const lvlBadge = document.createElement("span");
  lvlBadge.id = "creatorTotalLevelBadge";
  lvlBadge.className = "creatorSkillCounter is-done";
  lvlBadge.textContent = "Total Level " + totalLvl + " / 20 · Proficiency +" + profB;
  lvlHead.append(lvlTitle, lvlBadge);
  lvlSec.append(lvlHead);

  if (!entries.length) {
    const hint = document.createElement("p");
    hint.className = "muted creatorSubHint";
    hint.textContent = "Pick a starting class below to set your starting level (1–20) or add multiclass levels.";
    lvlSec.append(hint);
  } else {
    const splitList = document.createElement("div");
    splitList.id = "creatorClassSplitList";
    splitList.className = "creatorClassSplitList";

    for (const e of entries) {
      const row = document.createElement("div");
      row.className = "creatorClassSplitRow";
      row.dataset.mcClass = e.name;

      const left = document.createElement("div");
      left.className = "creatorClassSplitMeta";
      const nm = document.createElement("strong");
      nm.textContent = e.name;
      const roleTag = document.createElement("span");
      roleTag.className = "creatorRoleTag" + (e.isStarting ? " is-starting" : "");
      roleTag.textContent = e.isStarting ? "Starting (L1)" : "Multiclass";
      const dieTag = document.createElement("small");
      dieTag.className = "muted";
      dieTag.textContent = "d" + (e.record?.hitDie || 8);
      left.append(nm, roleTag, dieTag);

      const ctrls = document.createElement("div");
      ctrls.className = "creatorClassSplitControls";

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "creatorStepSmallBtn";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", "Decrease " + e.name + " level");
      decBtn.disabled = e.levels <= 1;
      decBtn.addEventListener("click", () => {
        setCreatorClassLevel(_creatorDraft, e.name, e.levels - 1);
        rerenderStep2();
      });

      const lvlSel = document.createElement("select");
      lvlSel.className = "creatorLevelSelect";
      if (e.isStarting) lvlSel.id = "creatorStartLevelSelect";
      lvlSel.dataset.classLevelSelect = e.name;
      lvlSel.setAttribute("aria-label", e.name + " level");
      const otherTotal = entries.filter(x => x !== e).reduce((s, x) => s + x.levels, 0);
      const maxForThis = Math.max(1, CREATOR_MAX_LEVEL - otherTotal);
      for (let lv = 1; lv <= maxForThis; lv++) {
        const opt = document.createElement("option");
        opt.value = String(lv);
        opt.textContent = "Level " + lv;
        lvlSel.append(opt);
      }
      lvlSel.value = String(e.levels);
      lvlSel.addEventListener("change", () => {
        setCreatorClassLevel(_creatorDraft, e.name, Number(lvlSel.value));
        rerenderStep2();
      });

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "creatorStepSmallBtn";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", "Increase " + e.name + " level");
      incBtn.disabled = totalLvl >= CREATOR_MAX_LEVEL;
      incBtn.addEventListener("click", () => {
        setCreatorClassLevel(_creatorDraft, e.name, e.levels + 1);
        rerenderStep2();
      });

      ctrls.append(decBtn, lvlSel, incBtn);

      if (!e.isStarting) {
        const mkStart = document.createElement("button");
        mkStart.type = "button";
        mkStart.className = "creatorActionBtn";
        mkStart.dataset.makeStartingClass = e.name;
        mkStart.textContent = "Make starting";
        mkStart.addEventListener("click", () => {
          setCreatorStartingClass(_creatorDraft, e.name);
          rerenderStep2();
        });
        const remBtn = document.createElement("button");
        remBtn.type = "button";
        remBtn.className = "creatorActionBtn";
        remBtn.dataset.removeMulticlass = e.name;
        remBtn.textContent = "Remove";
        remBtn.addEventListener("click", () => {
          removeCreatorMulticlass(_creatorDraft, e.name);
          rerenderStep2();
        });
        ctrls.append(mkStart, remBtn);
      }

      row.append(left, ctrls);
      splitList.append(row);
    }
    lvlSec.append(splitList);

    // Add Multiclass click-to-inspect picker
    const availableMc = allClasses.filter(c => !entries.some(e => _crNorm(e.name) === _crNorm(c.name)));
    if (availableMc.length) {
      const mcByName = new Map(availableMc.map(c => [c.name, c]));
      const mcPicker = _createCreatorChoicePicker({
        id: "creatorAddMulticlassPicker",
        ariaLabel: "Add a multiclass",
        forceSearchable: true,
        placeholder: "Search classes…",
        label: "Add a multiclass",
        options: availableMc.map(c => c.name),
        selected: [],
        kind: "multiclass",
        getLabel: name => {
          const c = mcByName.get(name);
          const preText = c ? formatMulticlassPrerequisites(c) : "";
          return name + (preText ? (" (" + preText + ")") : "");
        },
        isDisabled: () => totalLvl >= CREATOR_MAX_LEVEL ? "Total level cap (20) reached" : false,
        collapsible: true,
        expandKey: "addMulticlass",
        clearLabel: totalLvl >= CREATOR_MAX_LEVEL ? "Total level cap (20) reached" : "Inspect class prerequisites & proficiencies before adding",
        toggleButtonId: "creatorAddMulticlassBtn",
        toggleLabel: "+ Add class",
        selectLabel: "+ Add",
        onChange: className => {
          if (!className) return;
          const r = addCreatorMulticlass(_creatorDraft, className, 1);
          if (r.ok) rerenderStep2();
        }
      });
      if (totalLvl >= CREATOR_MAX_LEVEL) {
        const tog = mcPicker.querySelector("#creatorAddMulticlassBtn");
        if (tog) {
          tog.disabled = true;
          const existingNote = mcPicker.querySelector(".choiceRowSub, .creatorChoiceSummary, small, p");
          if (existingNote) {
            existingNote.id = existingNote.id || "creatorMulticlassCapHint";
            tog.setAttribute("aria-describedby", existingNote.id);
          }
        }
      }
      lvlSec.append(mcPicker);
    }

    // Multiclass Prerequisites & Secondary Proficiencies Panel
    if (entries.length > 1) {
      const mcCheck = checkCreatorMulticlassPrerequisites(_creatorDraft);
      const preBox = document.createElement("div");
      preBox.id = "creatorMulticlassPrereqBox";
      preBox.className = "creatorSubBox";
      const preH = document.createElement("h5");
      preH.textContent = "Player's Handbook Ch. 6 Multiclass Prerequisites";
      preBox.append(preH);
      for (const ch of mcCheck.checks) {
        const p = document.createElement("p");
        p.className = "creatorSubHint " + (ch.met ? "creatorMathBonus" : "muted");
        p.textContent = ch.className + ": " + (ch.requirementsText || "None") + " — " + (ch.met ? "Met" : ("Needs " + ch.unmetText + " (assign in Step 3)"));
        preBox.append(p);
      }
      lvlSec.append(preBox);

      const secBox = document.createElement("div");
      secBox.id = "creatorMulticlassProfsBox";
      secBox.className = "creatorSubBox";
      const secH = document.createElement("h5");
      secH.textContent = "Secondary Class Multiclass Proficiencies";
      secBox.append(secH);
      for (const e of entries) {
        if (e.isStarting) continue;
        const mcProfs = Array.isArray(e.record?.multiclassProficiencies) ? e.record.multiclassProficiencies : [];
        const p = document.createElement("p");
        p.className = "muted creatorSubHint";
        p.textContent = e.name + " (multiclass): " + (mcProfs.length ? mcProfs.join(", ") : "No fixed armor/weapon proficiencies");
        secBox.append(p);

        const mcCh = e.record?.multiclassProficiencyChoices;
        if (mcCh?.skillCount) {
          const sOpts = _creatorMulticlassSkillOptions(e.record);
          const sPicker = _createCreatorChoicePicker({
            dataset: { mcSkillPicker: e.name },
            ariaLabel: e.name + " multiclass skill",
            label: e.name + " multiclass skill",
            options: sOpts,
            selected: e.multiclassSkill ? [e.multiclassSkill] : [],
            kind: "skill",
            placeholder: "Search skills…",
            collapsible: sOpts.length > 14,
            expandKey: "mcSkill:" + e.name,
            defaultExpanded: !e.multiclassSkill,
            onChange: val => {
              setCreatorMulticlassChoice(_creatorDraft, e.name, "skill", val);
              rerenderStep2();
            }
          });
          secBox.append(sPicker);
        }
        if (mcCh?.toolCount) {
          const tOpts = _creatorMulticlassToolOptions(e.record);
          const tPicker = _createCreatorChoicePicker({
            dataset: { mcToolPicker: e.name },
            ariaLabel: e.name + " multiclass tool",
            label: e.name + " multiclass tool",
            options: tOpts,
            selected: e.multiclassTool ? [e.multiclassTool] : [],
            kind: "allTools",
            placeholder: "Search tools…",
            collapsible: tOpts.length > 14,
            expandKey: "mcTool:" + e.name,
            defaultExpanded: !e.multiclassTool,
            onChange: val => {
              setCreatorMulticlassChoice(_creatorDraft, e.name, "tool", val);
              rerenderStep2();
            }
          });
          secBox.append(tPicker);
        }
      }
      lvlSec.append(secBox);
    }
  }
  body.append(lvlSec);

  const clsSec = document.createElement("section");
  clsSec.className = "creatorSection";
  const headRow = document.createElement("div");
  headRow.className = "creatorSectionHead";
  const h3 = document.createElement("h3");
  h3.className = "creatorSectionTitle";
  h3.textContent = "Choose Your Starting Class";
  const countEl = document.createElement("span");
  countEl.className = "muted creatorMetaCount";
  countEl.textContent = allClasses.length + " classes";
  headRow.append(h3, countEl);
  clsSec.append(headRow);

  const split = document.createElement("div");
  split.className = "creatorSplit";

  const listWrap = document.createElement("div");
  listWrap.id = "creatorClassList";
  listWrap.className = "creatorList";
  listWrap.setAttribute("role", "listbox");
  listWrap.setAttribute("aria-label", "Level 1 classes");

  const detailWrap = document.createElement("div");
  detailWrap.id = "creatorClassDetail";
  detailWrap.className = "creatorDetailCard";

  const renderClassListOnly = () => {
    listWrap.replaceChildren();
    for (const cls of allClasses) {
      const isSelected = _crNorm(_creatorDraft.classL1.name) === _crNorm(cls.name);
      const row = document.createElement("div");
      row.className = "creatorPickRow" + (isSelected ? " is-selected" : "");
      row.dataset.className = cls.name;

      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "creatorPickMain rowTrigger";

      const nameEl = document.createElement("strong");
      nameEl.textContent = cls.name;
      const metaParts = ["d" + (cls.hitDie || 8), (cls.savingThrows || []).join(" & ")];
      if (cls.casterType && cls.casterType !== "None") metaParts.push(cls.casterType + "caster");
      const metaEl = document.createElement("small");
      metaEl.className = "muted";
      metaEl.textContent = metaParts.join(" · ");
      inspectBtn.append(nameEl, metaEl);

      inspectBtn.addEventListener("click", () => {
        openRuleElement({ kind: "class", name: cls.name }, { trigger: inspectBtn, readOnly: true });
      });

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "pickerSelectBtn";
      selectBtn.setAttribute("aria-pressed", String(isSelected));
      selectBtn.textContent = isSelected ? "Selected" : "Select";
      selectBtn.addEventListener("click", () => {
        if (_crNorm(_creatorDraft.classL1.name) !== _crNorm(cls.name)) {
          const curEntries = creatorClassEntries(_creatorDraft);
          const existingSec = curEntries.find(e => _crNorm(e.name) === _crNorm(cls.name) && !e.isStarting);
          if (existingSec) {
            setCreatorStartingClass(_creatorDraft, cls.name);
          } else {
            const prevStartLvl = curEntries.find(e => e.isStarting)?.levels || 1;
            const pProg = _ensureProgressionDraft(_creatorDraft);
            _creatorDraft.classL1 = {
              name: cls.name,
              skills: [],
              toolChoice: ""
            };
            const others = curEntries.filter(e => !e.isStarting).map(e => ({
              name: e.name,
              levels: e.levels,
              isStarting: false,
              multiclassSkill: e.multiclassSkill || "",
              multiclassTool: e.multiclassTool || ""
            }));
            pProg.classes = [{ name: cls.name, levels: prevStartLvl, isStarting: true, multiclassSkill: "", multiclassTool: "" }, ...others];
            const bgSt = _ensureBackgroundDraft(_creatorDraft);
            bgSt.rolledWealthCredits = null;
            bgSt.rolledWealthDice = [];
            const pSt = _ensurePowersDraft(_creatorDraft);
            pSt.forcePowers = [];
            pSt.techPowers = [];
            pSt.fightingStyles = [];
            pSt.fightingMasteries = [];
            pSt.lightsaberForms = [];
            pSt.maneuvers = [];
            pSt.classOptions = [];
            pSt.skillExpertise = [];
            pSt.toolExpertise = [];
            pSt.lastNotice = "";
            const gSt = _ensureGearDraft(_creatorDraft);
            gSt.packChoices = {};
            gSt.subChoices = {};
            _pruneCreatorProgressionState(_creatorDraft);
          }
        }
        rerenderStep2();
      });

      row.append(inspectBtn, selectBtn);
      listWrap.append(row);
    }
  };

  split.append(listWrap, detailWrap);
  clsSec.append(split);
  body.append(clsSec);

  renderClassListOnly();
  _renderClassDetailPanel(detailWrap);
}

function _renderClassDetailPanel(container) {
  container.replaceChildren();
  const cls = _crFindClass(_creatorDraft.classL1.name);
  if (!cls) {
    const empty = document.createElement("div");
    empty.className = "creatorDetailEmpty";
    const h = document.createElement("h4");
    h.textContent = "Select a Class";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Pick a Level 1 class on the left to view Hit Die, saving throws, proficiencies, Level 1 features, and choose your starting skills.";
    empty.append(h, p);
    container.append(empty);
    return;
  }

  // Header + Lazy Class Artwork
  const head = document.createElement("div");
  head.className = "creatorDetailHead creatorDetailHero";
  const titleWrap = document.createElement("div");
  titleWrap.className = "creatorDetailTitle";
  const h4 = document.createElement("h4");
  h4.textContent = cls.name;
  const srcTag = document.createElement("small");
  srcTag.className = "muted";
  srcTag.textContent = _crSource(cls.source || "Player's Handbook");
  titleWrap.append(h4, srcTag);
  head.append(titleWrap);
  const clsArt = resolveClassArtwork(cls.name);
  if (clsArt) {
    const artHost = document.createElement("div");
    artHost.id = "creatorClassArtwork";
    artHost.className = "swArtSlot swArtSlot--creator";
    const fig = createArtworkFigure(clsArt, {
      variant: "creator",
      onAllFailed: () => { artHost.hidden = true; }
    });
    if (fig) {
      artHost.append(fig);
      head.append(artHost);
    }
  }
  container.append(head);

  // Core Facts
  renderFactGrid(container, classL1SummaryFacts(cls), { compact: true });

  // Interactive L1 Skill Proficiencies
  const { count, pool } = classSkillPool(cls);
  const speciesSkills = creatorSpeciesGrantedSkills(_creatorDraft);
  const picked = Array.isArray(_creatorDraft.classL1.skills) ? _creatorDraft.classL1.skills : [];

  const skBox = document.createElement("div");
  skBox.className = "creatorSubBox";
  const skHead = document.createElement("div");
  skHead.className = "creatorSectionHead";
  const skTitle = document.createElement("h5");
  skTitle.textContent = "Starting Skill Proficiencies";
  const skBadge = document.createElement("span");
  skBadge.id = "creatorClassSkillCount";
  skBadge.className = "creatorSkillCounter" + (picked.length === count ? " is-done" : "");
  skBadge.textContent = picked.length + " / " + count + " selected";
  skHead.append(skTitle, skBadge);
  skBox.append(skHead);

  const skHint = document.createElement("p");
  skHint.className = "muted creatorSubHint";
  skHint.textContent = cls.skillChoices || ("Choose " + count + " skills from the class list.");
  skBox.append(skHint);

  const skGrid = document.createElement("div");
  skGrid.id = "creatorClassSkills";
  skGrid.className = "directChips has-summaries creatorSkillGrid";
  for (const sk of pool) {
    const isSel = picked.includes(sk);
    const fromSpecies = speciesSkills.has(sk);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip creatorSkillChip" + (isSel ? " is-selected" : "") + (fromSpecies ? " is-overlap" : "");
    btn.dataset.skill = sk;
    btn.setAttribute("aria-pressed", String(isSel));
    const lbl = document.createElement("span");
    lbl.className = "pickerChipLabel";
    lbl.textContent = fromSpecies ? (sk + " (Species)") : sk;
    btn.append(lbl);
    const subTxt = skillSummaryLine(sk);
    if (subTxt) {
      const sub = document.createElement("span");
      sub.className = "pickerRowSub";
      sub.textContent = subTxt;
      btn.append(sub);
    }
    if (!isSel && picked.length >= count) {
      btn.disabled = true;
    }
    btn.addEventListener("click", () => {
      toggleClassL1Skill(_creatorDraft, sk);
      _renderClassDetailPanel(container);
      _renderCreatorStepper();
      _renderCreatorHeaderAndFooter();
    });
    skGrid.append(btn);
  }
  skBox.append(skGrid);
  const overlappingPoolSkills = pool.filter(sk => speciesSkills.has(sk));
  if (overlappingPoolSkills.length) {
    const pickedOverlap = picked.filter(sk => speciesSkills.has(sk));
    const ovNote = document.createElement("p");
    ovNote.id = "creatorClassSkillOverlapNote";
    ovNote.className = "muted creatorSubHint";
    ovNote.textContent = pickedOverlap.length
      ? "Overlap selected: " + pickedOverlap.join(", ") + " is already granted by your species (proficiency bonus only applies once)."
      : "Skills marked (Species) are already proficient from Step 1 — pick other skills to avoid overlapping proficiencies.";
    skBox.append(ovNote);
  }
  container.append(skBox);

  // Optional L1 Tool Choice (excludes fixed class tools & flags Species tool overlap)
  const toolSpec = classL1ToolChoiceSpec(cls);
  if (toolSpec && toolSpec.options.length) {
    const spToolMap = new Set();
    const spForTools = _crFindSpecies(_creatorDraft?.species?.name);
    if (spForTools) {
      if (Array.isArray(spForTools.effects)) {
        for (const eff of spForTools.effects) {
          if (eff?.type === "proficiency" && eff.kind === "tool" && eff.target) spToolMap.add(_crNorm(eff.target));
        }
      }
      const spSpecs = creatorSpeciesTraitSpecs(spForTools, _creatorDraft?.species?.speciesChoice || "");
      const spPicked = _creatorDraft?.species?.traitChoices || {};
      const toolKinds = new Set(["artisanImplements", "gamingSet", "musicalInstrument", "specialistKit", "allTools", "tool", "explicitTools"]);
      for (const spec of spSpecs) {
        if (!toolKinds.has(spec.kind)) continue;
        for (const p of (Array.isArray(spPicked[spec.traitName]) ? spPicked[spec.traitName] : [])) {
          if (p) spToolMap.add(_crNorm(p));
        }
      }
    }
    const tBox = document.createElement("div");
    tBox.className = "creatorSubBox";
    const tTitle = document.createElement("h5");
    tTitle.textContent = toolSpec.label;
    const curClsTool = _creatorDraft.classL1.toolChoice || "";
    const tPicker = _createCreatorChoicePicker({
      id: "creatorClassToolChoice",
      ariaLabel: toolSpec.label,
      label: toolSpec.options.length > 14 ? toolSpec.label : "",
      options: toolSpec.options,
      selected: curClsTool ? [curClsTool] : [],
      kind: "allTools",
      placeholder: "Search tool proficiencies…",
      getLabel: o => spToolMap.has(_crNorm(o)) ? (o + " (Species)") : o,
      collapsible: toolSpec.options.length > 14,
      expandKey: "classTool:" + cls.name,
      defaultExpanded: !curClsTool,
      onChange: val => {
        _creatorDraft.classL1.toolChoice = val;
        _renderClassDetailPanel(container);
        _renderCreatorStepper();
        _renderCreatorHeaderAndFooter();
      }
    });
    tBox.append(tTitle, tPicker);
    if (_creatorDraft.classL1.toolChoice && spToolMap.has(_crNorm(_creatorDraft.classL1.toolChoice))) {
      const tOv = document.createElement("p");
      tOv.id = "creatorClassToolOverlapNote";
      tOv.className = "muted creatorSubHint";
      tOv.textContent = _creatorDraft.classL1.toolChoice + " is already granted by your species (proficiency bonus only applies once).";
      tBox.append(tOv);
    }
    container.append(tBox);
  }

  // Starting Class Features Preview (Level 1 or Level 1-N, Open Feature Cards)
  const startClsLvl = creatorClassEntries(_creatorDraft).find(e => e.isStarting)?.levels || 1;
  const l1Feats = classFeaturesForClass(cls.name, startClsLvl);
  if (l1Feats.length) {
    const fBox = document.createElement("div");
    fBox.className = "creatorSubBox creatorFeaturePreviewList";
    const fTitle = document.createElement("h5");
    fTitle.textContent = (startClsLvl > 1 ? ("Level 1–" + startClsLvl + " Features (") : "Level 1 Features (") + l1Feats.length + ")";
    fBox.append(fTitle);
    for (const feat of l1Feats) {
      const cleanText = stripRedundantArchetypeHeader(feat.text || "See class rules for details.", cls.name);
      _appendCreatorFeatureCard(fBox, feat.name, feat.level ? ("Level " + feat.level) : "Level 1", cleanText);
    }
    container.append(fBox);
  }

  // Data-driven handoff note for Step 5 (Powers / Combat Options / Expertise)
  const visStep5 = creatorVisibleSteps(_creatorDraft).find(s => s.num === 5);
  if (visStep5) {
    const step5Num = visStep5.displayNum;
    const step5Title = visStep5.title;
    const note = document.createElement("p");
    note.id = "creatorClassStep5Handoff";
    note.className = "muted creatorHandoffNote";
    const lvlLead = startClsLvl > 1 ? ("Level 1–" + startClsLvl + " ") : "Starting Level 1 ";
    note.textContent = lvlLead + step5Title.toLowerCase() + " for " + cls.name + " will be selected in Step " + step5Num + " (" + step5Title + ").";
    container.append(note);
  }
}

// ── Step 3: Ability Scores ───────────────────────────────────────────────────

function _creatorStep3RowDisplay(row, cumScores) {
  if (!row || row.base === null || row.total === null) {
    return { total: null, featAsiBonus: 0, modifierText: "—", capped: false };
  }
  const cumTotal = Number.isFinite(cumScores?.[row.ability]) ? cumScores[row.ability] : row.total;
  const featAsiBonus = Math.max(0, cumTotal - row.total);
  const mod = creatorAbilityModifier(cumTotal);
  return {
    total: cumTotal,
    featAsiBonus,
    modifierText: creatorFormatSigned(mod),
    capped: Boolean(row.capped)
  };
}

function _populateCreatorStep3MathRow(mathRow, row, disp) {
  mathRow.replaceChildren();
  const basePart = document.createElement("span");
  basePart.textContent = "Base " + (row.base !== null ? row.base : "—");
  const spPart = document.createElement("span");
  spPart.className = row.speciesBonus > 0 ? "creatorMathBonus" : "muted";
  spPart.textContent = "Species +" + row.speciesBonus;
  const totPart = document.createElement("strong");
  totPart.className = "creatorMathTotal" + (disp.capped ? " is-overcap" : "");
  totPart.dataset.abilityTotal = row.ability;
  totPart.textContent = disp.capped
    ? ("Total " + disp.total + " (capped from " + row.rawTotal + ")")
    : ("Total " + (disp.total !== null ? disp.total : "—"));
  mathRow.append(basePart, document.createTextNode(" + "), spPart);
  if (disp.featAsiBonus > 0) {
    const featPart = document.createElement("span");
    featPart.className = "creatorMathBonus";
    featPart.dataset.abilityFeatAsi = row.ability;
    featPart.textContent = "Feat/ASI +" + disp.featAsiBonus;
    mathRow.append(document.createTextNode(" + "), featPart);
  }
  mathRow.append(document.createTextNode(" = "), totPart);
}

function _renderStep3AbilityScores(body) {
  const abState = _ensureAbilitiesDraft(_creatorDraft);
  const bd = creatorAbilityBreakdown(_creatorDraft);
  const cumScores = creatorCumulativeAbilityScores(_creatorDraft).scores;
  const sp = _crFindSpecies(_creatorDraft.species.name);
  const cls = _crFindClass(_creatorDraft.classL1.name);

  const rerenderStep3 = () => _rerenderCreatorStepPreservingState(_renderStep3AbilityScores);

  // 1. Mode Switcher & Actions Bar
  const topSec = document.createElement("section");
  topSec.className = "creatorSection";

  const headRow = document.createElement("div");
  headRow.className = "creatorSectionHead";
  const h3 = document.createElement("h3");
  h3.className = "creatorSectionTitle";
  h3.textContent = "Determine Ability Scores";
  const capMeta = document.createElement("span");
  capMeta.className = "muted creatorMetaCount";
  capMeta.textContent = "Starting maximum: 20 after species increases";
  headRow.append(h3, capMeta);
  topSec.append(headRow);

  const modeBar = document.createElement("div");
  modeBar.id = "creatorAbilityModeBar";
  modeBar.className = "creatorModeBar";

  const modeGroup = document.createElement("div");
  modeGroup.className = "creatorModeGroup";
  modeGroup.setAttribute("role", "radiogroup");
  modeGroup.setAttribute("aria-label", "Ability score generation method");
  for (const m of CREATOR_ABILITY_MODES) {
    const isSel = abState.mode === m.id;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip" + (isSel ? " is-selected" : "");
    btn.dataset.abilityMode = m.id;
    btn.setAttribute("aria-pressed", String(isSel));
    btn.textContent = m.label;
    btn.addEventListener("click", () => {
      if (abState.mode !== m.id) {
        abState.mode = m.id;
        rerenderStep3();
      }
    });
    modeGroup.append(btn);
  }

  const modeActions = document.createElement("div");
  modeActions.className = "creatorModeActions";
  if (abState.mode === "manual") {
    const rollAllBtn = document.createElement("button");
    rollAllBtn.type = "button";
    rollAllBtn.id = "creatorRollAllBtn";
    rollAllBtn.className = "creatorActionBtn";
    rollAllBtn.textContent = "Roll 4d6 (All 6)";
    rollAllBtn.addEventListener("click", () => {
      applyRolledSixToManual(_creatorDraft);
      rerenderStep3();
    });
    modeActions.append(rollAllBtn);
  }
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.id = "creatorAbilityResetBtn";
  resetBtn.className = "creatorActionBtn";
  resetBtn.textContent = "Reset";
  resetBtn.addEventListener("click", () => {
    resetCreatorAbilities(_creatorDraft);
    rerenderStep3();
  });
  modeActions.append(resetBtn);

  modeBar.append(modeGroup, modeActions);
  topSec.append(modeBar);

  // 2. Live Summary Strip (Budget/Pool + Level 1 HP Preview + Class Primary Hints)
  const summaryStrip = document.createElement("div");
  summaryStrip.id = "creatorAbilitySummaryStrip";
  summaryStrip.className = "creatorAbilitySummary";

  const statusWrap = document.createElement("div");
  statusWrap.className = "creatorSummaryBlock";
  if (abState.mode === "pointBuy") {
    const pb = bd.pointBuy;
    const pill = document.createElement("span");
    pill.id = "creatorPointBuyRemaining";
    pill.className = "creatorBudgetPill" +
      (pb.overBudget ? " is-over" : pb.remaining === 0 ? " is-done" : " is-active");
    pill.textContent = "Points Remaining: " + pb.remaining + " / " + pb.budget;
    const costNote = document.createElement("small");
    costNote.className = "muted";
    costNote.textContent = "SW5e Point Buy (8–15): 8→0, 9→1, 10→2, 11→3, 12→4, 13→5, 14→7, 15→9";
    statusWrap.append(pill, costNote);
  } else if (abState.mode === "standardArray") {
    const sa = bd.standardArray;
    const poolRow = document.createElement("div");
    poolRow.id = "creatorStandardArrayPool";
    poolRow.className = "creatorPoolChips";
    const lbl = document.createElement("span");
    lbl.className = "creatorChoiceLabel";
    lbl.textContent = sa.complete ? "Standard Array:" : "Unassigned:";
    poolRow.append(lbl);
    if (sa.complete) {
      const done = document.createElement("span");
      done.className = "creatorBudgetPill is-done";
      done.textContent = "All 6 scores assigned";
      poolRow.append(done);
    } else {
      for (const val of CREATOR_STANDARD_ARRAY) {
        const isRem = sa.unassigned.includes(val);
        const chip = document.createElement("span");
        chip.className = "creatorPoolChip" + (isRem ? " is-available" : " is-used");
        chip.textContent = String(val);
        poolRow.append(chip);
      }
    }
    statusWrap.append(poolRow);
  } else {
    const manPill = document.createElement("span");
    manPill.className = "creatorBudgetPill is-active";
    manPill.textContent = "Manual / Rolled (3–20)";
    const manHint = document.createElement("small");
    manHint.className = "muted";
    manHint.textContent = "Enter scores directly or use 4d6 drop lowest per ability or for all 6.";
    statusWrap.append(manPill, manHint);
  }
  summaryStrip.append(statusWrap);

  // Live Level 1 HP Preview & Class Primary Ability Hints
  const classWrap = document.createElement("div");
  classWrap.className = "creatorSummaryBlock creatorSummaryRight";
  const hpEl = document.createElement("div");
  hpEl.id = "creatorL1HpPreview";
  hpEl.className = "creatorHpPreviewHost";
  _populateCreatorHpBanner(hpEl, bd);
  classWrap.append(hpEl);

  if (cls && bd.primaryHints.length) {
    const hintEl = document.createElement("div");
    hintEl.id = "creatorPrimaryHints";
    hintEl.className = "creatorPrimaryHints muted";
    hintEl.textContent = "Key abilities for " + cls.name + ": " + bd.primaryHints.join(", ");
    classWrap.append(hintEl);
  }
  summaryStrip.append(classWrap);
  topSec.append(summaryStrip);

  // Over-cap warning banner if any score exceeds 20
  if (bd.anyOverCap) {
    const warn = document.createElement("p");
    warn.id = "creatorCapWarning";
    warn.className = "creatorCapWarning";
    warn.setAttribute("role", "alert");
    warn.textContent = "Starting ability scores cannot exceed 20 (" + bd.overCapAbilities.join(", ") + "). Lower the base score or reassign Species Ability Score Increases.";
    topSec.append(warn);
  }

  // Optional 4d6 Roll Breakdown Strip in Manual mode
  if (abState.mode === "manual" && abState.rolledPool.length) {
    const rollLog = document.createElement("div");
    rollLog.id = "creatorRollBreakdown";
    rollLog.className = "creatorRollLog";
    const lbl = document.createElement("strong");
    lbl.textContent = "Last 4d6 drop lowest: ";
    rollLog.append(lbl);
    const items = abState.rolledPool
      .filter(r => r && r.ability)
      .map(r => r.ability + " " + r.total + " (" + r.kept.join("+") + ", drop " + r.dropped + ")");
    rollLog.append(document.createTextNode(items.join(" · ")));
    topSec.append(rollLog);
  }

  body.append(topSec);

  // 3. 6-Ability Interactive Grid
  const gridSec = document.createElement("section");
  gridSec.className = "creatorSection";
  const grid = document.createElement("div");
  grid.id = "creatorAbilityGrid";
  grid.className = "creatorAbilityGrid";

  for (const row of bd.rows) {
    const disp = _creatorStep3RowDisplay(row, cumScores);
    const card = document.createElement("div");
    card.className = "creatorAbilityCard" +
      (row.capped ? " is-overcap" : "") +
      (row.isPrimaryHint ? " is-primary" : "");
    card.dataset.ability = row.ability;

    // Header: Full Ability Name + Key tag
    const cHead = document.createElement("div");
    cHead.className = "creatorAbilityHead";
    const nameWrap = document.createElement("div");
    nameWrap.className = "creatorAbilityTitleWrap";
    const abName = document.createElement("strong");
    abName.className = "creatorAbilityName";
    abName.textContent = row.ability;
    nameWrap.append(abName);
    if (row.isPrimaryHint) {
      const keyTag = document.createElement("span");
      keyTag.className = "creatorKeyTag";
      keyTag.textContent = "Key";
      nameWrap.append(keyTag);
    }

    const modBadge = document.createElement("span");
    modBadge.className = "creatorAbilityMod";
    modBadge.dataset.abilityMod = row.ability;
    modBadge.textContent = disp.modifierText;
    cHead.append(nameWrap, modBadge);
    card.append(cHead);

    // Base Score Control per Mode
    const ctrlRow = document.createElement("div");
    ctrlRow.className = "creatorAbilityCtrlRow";
    if (abState.mode === "pointBuy") {
      const curBase = row.base !== null ? row.base : CREATOR_POINT_BUY_MIN;
      const curCost = pointBuyScoreCost(curBase) ?? 0;
      const nextCost = pointBuyScoreCost(curBase + 1);
      const stepDeltaCost = nextCost !== null ? (nextCost - curCost) : null;
      const canDec = curBase > CREATOR_POINT_BUY_MIN;
      const canInc = curBase < CREATOR_POINT_BUY_MAX && stepDeltaCost !== null && stepDeltaCost <= bd.pointBuy.remaining;

      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "creatorStepperBtn";
      decBtn.dataset.pbDec = row.ability;
      decBtn.setAttribute("aria-label", "Decrease " + row.ability + " base score");
      decBtn.textContent = "\u2212";
      if (!canDec) {
        decBtn.disabled = true;
      }
      decBtn.addEventListener("click", () => {
        if (adjustPointBuyScore(_creatorDraft, row.ability, -1)) rerenderStep3();
      });

      const valBox = document.createElement("span");
      valBox.className = "creatorStepperVal";
      valBox.dataset.pbVal = row.ability;
      valBox.textContent = String(curBase);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "creatorStepperBtn";
      incBtn.dataset.pbInc = row.ability;
      incBtn.setAttribute("aria-label", "Increase " + row.ability + " base score");
      incBtn.textContent = "+";
      if (!canInc) {
        incBtn.disabled = true;
      }
      incBtn.addEventListener("click", () => {
        if (adjustPointBuyScore(_creatorDraft, row.ability, 1)) rerenderStep3();
      });

      const seg = document.createElement("div");
      seg.className = "creatorStepperSeg";
      seg.append(decBtn, valBox, incBtn);

      const costSpan = document.createElement("span");
      costSpan.className = "muted creatorPointCost";
      costSpan.textContent = curCost + " pt" + (curCost === 1 ? "" : "s");

      ctrlRow.append(seg, costSpan);
    } else if (abState.mode === "standardArray") {
      const sel = document.createElement("select");
      sel.className = "creatorArraySelect";
      sel.dataset.arraySelect = row.ability;
      sel.setAttribute("aria-label", row.ability + " Standard Array score");
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = "— Assign —";
      sel.append(blank);
      for (const val of CREATOR_STANDARD_ARRAY) {
        const opt = document.createElement("option");
        opt.value = String(val);
        const holder = _crAbilitiesList().find(a => a !== row.ability && abState.standardArray[a] === val);
        opt.textContent = holder ? (val + " (swap with " + holder + ")") : String(val);
        sel.append(opt);
      }
      sel.value = row.base !== null ? String(row.base) : "";
      sel.addEventListener("change", () => {
        assignStandardArrayScore(_creatorDraft, row.ability, sel.value === "" ? null : Number(sel.value));
        rerenderStep3();
      });
      ctrlRow.append(sel);
    } else {
      const inp = document.createElement("input");
      inp.type = "number";
      inp.className = "creatorScoreInput";
      inp.dataset.manualInput = row.ability;
      inp.min = String(CREATOR_MANUAL_MIN);
      inp.max = String(CREATOR_MANUAL_MAX);
      inp.step = "1";
      inp.setAttribute("aria-label", row.ability + " base score");
      inp.value = row.base !== null ? String(row.base) : "10";
      const applyManualInput = (commitClamp) => {
        const raw = Number.parseInt(inp.value, 10);
        if (!Number.isFinite(raw)) {
          if (!commitClamp) return;
          inp.value = "10";
          setManualAbilityScore(_creatorDraft, row.ability, 10);
        } else {
          const clamped = Math.max(CREATOR_MANUAL_MIN, Math.min(CREATOR_MANUAL_MAX, raw));
          if (commitClamp) {
            inp.value = String(clamped);
            setManualAbilityScore(_creatorDraft, row.ability, clamped);
          } else if (raw >= CREATOR_MANUAL_MIN && raw <= CREATOR_MANUAL_MAX) {
            setManualAbilityScore(_creatorDraft, row.ability, raw);
          } else {
            return;
          }
        }
        _syncStep3LiveReadouts(body);
      };
      inp.addEventListener("input", () => applyManualInput(false));
      inp.addEventListener("change", () => applyManualInput(true));

      const rollOneBtn = document.createElement("button");
      rollOneBtn.type = "button";
      rollOneBtn.className = "creatorRollBtn";
      rollOneBtn.dataset.rollAbility = row.ability;
      rollOneBtn.setAttribute("aria-label", "Roll 4d6 drop lowest for " + row.ability);
      rollOneBtn.textContent = "4d6";
      rollOneBtn.addEventListener("click", () => {
        rollSingleManualAbility(_creatorDraft, row.ability);
        rerenderStep3();
      });

      ctrlRow.append(inp, rollOneBtn);
    }
    card.append(ctrlRow);

    // Equation Line: Base + Species (+ Feat/ASI) = Total
    const mathRow = document.createElement("div");
    mathRow.className = "creatorAbilityMath";
    _populateCreatorStep3MathRow(mathRow, row, disp);
    card.append(mathRow);

    grid.append(card);
  }

  gridSec.append(grid);
  body.append(gridSec);

  // 3b. Live Multiclass Prerequisites Banner (when multiclassed)
  if (creatorIsMulticlass(_creatorDraft)) {
    const mcCheck = checkCreatorMulticlassPrerequisites(_creatorDraft);
    const mcSec = document.createElement("section");
    mcSec.id = "creatorStep3MulticlassPrereq";
    mcSec.className = "creatorSection";
    const mcBox = document.createElement("div");
    mcBox.className = "creatorSubBox";
    const mcH = document.createElement("h5");
    mcH.textContent = "Multiclass Prerequisites (" + (mcCheck.met ? "All Met" : "Action Needed") + ")";
    mcBox.append(mcH);
    for (const ch of mcCheck.checks) {
      const p = document.createElement("p");
      p.className = "creatorSubHint " + (ch.met ? "creatorMathBonus" : "creatorCapWarning");
      p.textContent = ch.className + ": " + (ch.requirementsText || "None") + " — " + (ch.met ? "Met" : ("Unmet: " + ch.unmetText));
      mcBox.append(p);
    }
    mcSec.append(mcBox);
    body.append(mcSec);
  }

  // 3c. Higher-Level Hit Points Progression Panel (Level 2+)
  if (creatorIsMultiLevel(_creatorDraft)) {
    const prog = _ensureProgressionDraft(_creatorDraft);
    const hpS = creatorHpSummary(_creatorDraft);
    const hpSec = document.createElement("section");
    hpSec.id = "creatorHpProgressionPanel";
    hpSec.className = "creatorSection";

    const hpHead = document.createElement("div");
    hpHead.className = "creatorSectionHead";
    const hpH = document.createElement("h3");
    hpH.className = "creatorSectionTitle";
    hpH.textContent = "Higher-Level Hit Points (Levels 2–" + hpS.totalLevel + ")";
    const hdText = Object.entries(hpS.hitDiceByDie).map(([dk, cnt]) => cnt + dk).join(" + ");
    const hdBadge = document.createElement("span");
    hdBadge.id = "creatorHitDiceSummary";
    hdBadge.className = "creatorSkillCounter is-done";
    hdBadge.textContent = "Hit Dice: " + hdText + " · Max HP " + hpS.totalHp;
    hpHead.append(hpH, hdBadge);
    hpSec.append(hpHead);

    const hpModeBar = document.createElement("div");
    hpModeBar.className = "creatorModeBar";
    const hpModeGrp = document.createElement("div");
    hpModeGrp.className = "creatorModeGroup";
    hpModeGrp.setAttribute("role", "radiogroup");
    hpModeGrp.setAttribute("aria-label", "Higher-level Hit Points method");

    const fixedBtn = document.createElement("button");
    fixedBtn.type = "button";
    fixedBtn.id = "creatorHpModeFixed";
    fixedBtn.className = "pickerChip" + (prog.hpMode !== "roll" ? " is-selected" : "");
    fixedBtn.setAttribute("aria-pressed", String(prog.hpMode !== "roll"));
    fixedBtn.textContent = "Fixed Average";
    fixedBtn.addEventListener("click", () => {
      if (prog.hpMode !== "fixed") {
        prog.hpMode = "fixed";
        rerenderStep3();
      }
    });

    const rollBtn = document.createElement("button");
    rollBtn.type = "button";
    rollBtn.id = "creatorHpModeRoll";
    rollBtn.className = "pickerChip" + (prog.hpMode === "roll" ? " is-selected" : "");
    rollBtn.setAttribute("aria-pressed", String(prog.hpMode === "roll"));
    rollBtn.textContent = "Rolled HP";
    rollBtn.addEventListener("click", () => {
      if (prog.hpMode !== "roll") {
        prog.hpMode = "roll";
        rerenderStep3();
      }
    });
    hpModeGrp.append(fixedBtn, rollBtn);
    hpModeBar.append(hpModeGrp);

    if (prog.hpMode === "roll") {
      const rollAllHp = document.createElement("button");
      rollAllHp.type = "button";
      rollAllHp.id = "creatorRollAllHpBtn";
      rollAllHp.className = "creatorActionBtn";
      rollAllHp.textContent = "Roll all higher levels";
      rollAllHp.addEventListener("click", () => {
        rollCreatorAllHigherHp(_creatorDraft);
        rerenderStep3();
      });
      hpModeBar.append(rollAllHp);
    }
    hpSec.append(hpModeBar);

    const hpNote = document.createElement("p");
    hpNote.className = "muted creatorSubHint";
    hpNote.textContent = "Level 1 uses maximum Hit Die (" + hpS.firstHpBase + "). Higher levels add " +
      (prog.hpMode === "roll" ? "each rolled Hit Die" : "fixed average (half Hit Die + 1)") +
      " + Constitution modifier (" + creatorFormatSigned(hpS.conMod) + ") per level, minimum 1 HP per level.";
    hpSec.append(hpNote);

    if (prog.hpMode === "roll") {
      const rollGrid = document.createElement("div");
      rollGrid.id = "creatorHpRollGrid";
      rollGrid.className = "creatorHpRollGrid";
      for (const r of hpS.levelRows) {
        if (r.isStartingL1) continue;
        const item = document.createElement("div");
        item.className = "creatorHpRollRow";
        item.dataset.hpRollKey = r.key;
        const lbl = document.createElement("span");
        lbl.className = "creatorHpRollLabel";
        lbl.textContent = r.className + " L" + r.classLevel + " (d" + r.hitDie + ")";
        const inp = document.createElement("input");
        inp.type = "number";
        inp.className = "creatorScoreInput creatorHpRollInput";
        inp.min = "1";
        inp.max = String(r.hitDie);
        inp.value = String(r.rawDie);
        inp.setAttribute("aria-label", r.className + " Level " + r.classLevel + " HP roll");
        const applyHpRollInput = (commitClamp) => {
          const raw = Number.parseInt(inp.value, 10);
          if (!Number.isFinite(raw)) {
            if (!commitClamp) return;
          } else if (!commitClamp && (raw < 1 || raw > r.hitDie)) {
            return;
          }
          const clamped = Number.isFinite(raw) ? Math.max(1, Math.min(r.hitDie, raw)) : 1;
          if (commitClamp) inp.value = String(clamped);
          setCreatorLevelHpRoll(_creatorDraft, r.className, r.classLevel, clamped);
          _syncStep3LiveReadouts(body);
        };
        inp.addEventListener("input", () => applyHpRollInput(false));
        inp.addEventListener("change", () => applyHpRollInput(true));
        const rBtn = document.createElement("button");
        rBtn.type = "button";
        rBtn.className = "creatorActionBtn";
        rBtn.textContent = "Roll d" + r.hitDie;
        rBtn.addEventListener("click", () => {
          rollCreatorLevelHp(_creatorDraft, r.className, r.classLevel);
          rerenderStep3();
        });
        const net = document.createElement("small");
        net.className = "muted";
        net.textContent = "+" + r.netGain + " HP";
        item.append(lbl, inp, rBtn, net);
        rollGrid.append(item);
      }
      hpSec.append(rollGrid);
    }
    body.append(hpSec);
  }

  // 4. Live Species ASI Assignment Panel (100% synced with Step 1)
  const spSec = document.createElement("section");
  spSec.className = "creatorSection";
  if (!sp) {
    const noteBox = document.createElement("div");
    noteBox.id = "creatorStep3SpeciesAsi";
    noteBox.className = "creatorAsiPanel";
    const row = document.createElement("div");
    row.className = "creatorSectionHead";
    const p = document.createElement("p");
    p.className = "muted creatorSubHint";
    p.textContent = "No species selected yet. Choose a species in Step 1 to apply Species Ability Score Increases.";
    const goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.textContent = "Go to Step 1";
    goBtn.addEventListener("click", () => {
      _creatorDraft.step = 1;
      _renderCreatorModal();
    });
    row.append(p, goBtn);
    noteBox.append(row);
    spSec.append(noteBox);
  } else if (hasHalfHumanHeritageTable(sp) && !_creatorDraft.species.halfHumanParent) {
    const noteBox = document.createElement("div");
    noteBox.id = "creatorStep3SpeciesAsi";
    noteBox.className = "creatorAsiPanel";
    const row = document.createElement("div");
    row.className = "creatorSectionHead";
    const p = document.createElement("p");
    p.className = "muted creatorSubHint";
    p.textContent = sp.name + " inherits its Ability Score Increases from your chosen non-human heritage species in Step 1.";
    const goBtn = document.createElement("button");
    goBtn.type = "button";
    goBtn.textContent = "Choose Heritage in Step 1";
    goBtn.addEventListener("click", () => {
      _creatorDraft.step = 1;
      _renderCreatorModal();
    });
    row.append(p, goBtn);
    noteBox.append(row);
    spSec.append(noteBox);
  } else {
    const spLabel = sp.name + (_creatorDraft.species.halfHumanParent ? " (" + _creatorDraft.species.halfHumanParent + ")" : "");
    const asiOpts = expandSpeciesAsiOptions(sp, _creatorDraft.species.halfHumanParent);
    const hasChoices = asiOpts.length > 1 || asiOpts.some(o => o.slots.some(s => !s.fixed));
    if (!asiOpts.length) {
      const noteBox = document.createElement("div");
      noteBox.id = "creatorStep3SpeciesAsi";
      noteBox.className = "creatorAsiPanel";
      const p = document.createElement("p");
      p.className = "muted creatorSubHint";
      p.textContent = spLabel + " has no fixed or selectable Species Ability Score Increases.";
      noteBox.append(p);
      spSec.append(noteBox);
    } else if (bd.speciesAsi.complete && !bd.anyOverCap && !_creatorStep3EditSpeciesAsi) {
      // Honor Species-step selections directly without forcing re-selection in Step 3
      const appliedBox = document.createElement("div");
      appliedBox.id = "creatorStep3SpeciesAsi";
      appliedBox.className = "creatorAsiPanel is-applied";
      appliedBox.dataset.speciesAsiMode = "applied";

      const head = document.createElement("div");
      head.className = "creatorSectionHead";
      const h4 = document.createElement("h4");
      h4.textContent = "Species Ability Score Increases";
      const headRight = document.createElement("div");
      headRight.className = "creatorAsiHeadRight";
      const spTag = document.createElement("span");
      spTag.className = "muted creatorMetaCount";
      spTag.textContent = spLabel;
      const appliedBadge = document.createElement("span");
      appliedBadge.id = "creatorStep3SpeciesAsiBadge";
      appliedBadge.className = "creatorSkillCounter is-done";
      appliedBadge.textContent = "Applied from Species step";
      headRight.append(spTag, appliedBadge);
      if (hasChoices) {
        const changeBtn = document.createElement("button");
        changeBtn.type = "button";
        changeBtn.id = "creatorStep3EditSpeciesAsiBtn";
        changeBtn.className = "creatorActionBtn";
        changeBtn.textContent = "Change";
        changeBtn.addEventListener("click", () => {
          _creatorStep3EditSpeciesAsi = true;
          rerenderStep3();
        });
        headRight.append(changeBtn);
      }
      head.append(h4, headRight);
      appliedBox.append(head);

      const pillsWrap = document.createElement("div");
      pillsWrap.className = "creatorAsiSlots";
      for (const ab of _crAbilitiesList()) {
        const amt = Number(bd.speciesAsi.bonuses[ab]) || 0;
        if (amt <= 0) continue;
        const pill = document.createElement("span");
        pill.className = "creatorFixedPill";
        pill.dataset.appliedSpeciesBonus = ab;
        pill.textContent = ab + " +" + amt;
        pillsWrap.append(pill);
      }
      appliedBox.append(pillsWrap);
      spSec.append(appliedBox);
    } else {
      let doneBtn = null;
      if (_creatorStep3EditSpeciesAsi && bd.speciesAsi.complete && !bd.anyOverCap) {
        doneBtn = document.createElement("button");
        doneBtn.type = "button";
        doneBtn.id = "creatorStep3DoneSpeciesAsiBtn";
        doneBtn.className = "creatorActionBtn";
        doneBtn.textContent = "Done";
        doneBtn.addEventListener("click", () => {
          _creatorStep3EditSpeciesAsi = false;
          rerenderStep3();
        });
      }
      _renderSpeciesAsiEditor(spSec, rerenderStep3, {
        standalone: true,
        id: "creatorStep3SpeciesAsi",
        title: "Species Ability Score Increases",
        speciesLabel: spLabel,
        headerAction: doneBtn
      });
    }
  }
  body.append(spSec);
}

function _populateCreatorHpBanner(hpEl, bd) {
  hpEl.replaceChildren();
  const isHigherLvl = creatorIsMultiLevel(_creatorDraft);
  const hpSum = isHigherLvl ? creatorHpSummary(_creatorDraft) : null;
  let spec;
  if (isHigherLvl && hpSum && hpSum.totalHp > 0) {
    spec = hpSum.formulaSpec;
  } else if (bd.level1Hp) {
    const spName = bd.level1Hp.speciesName || "Species";
    const ruleParts = ["d" + bd.level1Hp.hitDie + " max", "Constitution modifier"];
    if (bd.level1Hp.speciesHpBonus > 0) ruleParts.push(spName);
    const conRow = bd.rows.find(r => r.ability === "Constitution");
    if (conRow && conRow.base !== null) {
      const cumCon = creatorCumulativeAbilityScores(_creatorDraft).scores.Constitution;
      const effConMod = creatorAbilityModifier(cumCon);
      const rawTotal = bd.level1Hp.firstHpBase + effConMod + bd.level1Hp.speciesHpBonus;
      const effHpTotal = Math.max(1, rawTotal);
      const terms = [
        { label: "d" + bd.level1Hp.hitDie + " max", value: bd.level1Hp.firstHpBase },
        { label: "Constitution", value: effConMod, signed: true }
      ];
      if (bd.level1Hp.speciesHpBonus > 0) {
        terms.push({
          label: spName,
          value: bd.level1Hp.speciesHpBonus,
          signed: true,
          source: { kind: "species", name: spName }
        });
      }
      if (effHpTotal !== rawTotal) {
        terms.push({ label: "Minimum HP floor", value: effHpTotal - rawTotal, signed: true });
      }
      spec = buildFormulaSpec({
        label: "Level 1 HP",
        rule: ruleParts.join(" + "),
        terms,
        total: effHpTotal + " HP"
      });
    } else {
      spec = buildFormulaSpec({
        label: "Level 1 HP",
        rule: ruleParts.join(" + "),
        terms: [{ value: "Assign Constitution score", raw: true }],
        total: "—"
      });
    }
  } else {
    spec = buildFormulaSpec({
      label: "Level 1 HP",
      rule: "Level 1 Hit Points",
      terms: [{ value: "Select a class in Step 2 for live HP preview", raw: true }]
    });
  }
  renderFormulaBanner(hpEl, spec);
}

function _syncStep3LiveReadouts(body) {
  if (!body || !_creatorDraft) return;
  const bd = creatorAbilityBreakdown(_creatorDraft);
  const cumScores = creatorCumulativeAbilityScores(_creatorDraft).scores;
  for (const row of bd.rows) {
    const disp = _creatorStep3RowDisplay(row, cumScores);
    const card = body.querySelector(`.creatorAbilityCard[data-ability="${row.ability}"]`);
    if (!card) continue;
    card.classList.toggle("is-overcap", Boolean(row.capped));
    const modEl = card.querySelector("[data-ability-mod]");
    if (modEl) modEl.textContent = disp.modifierText;
    const mathRow = card.querySelector(".creatorAbilityMath");
    if (mathRow) _populateCreatorStep3MathRow(mathRow, row, disp);
  }
  const hpEl = body.querySelector("#creatorL1HpPreview");
  const isHigherLvl = creatorIsMultiLevel(_creatorDraft);
  const hpSum = isHigherLvl ? creatorHpSummary(_creatorDraft) : null;
  if (hpEl) {
    _populateCreatorHpBanner(hpEl, bd);
  }
  if (isHigherLvl && hpSum) {
    const hdBadge = body.querySelector("#creatorHitDiceSummary");
    if (hdBadge) {
      const hdText = Object.entries(hpSum.hitDiceByDie).map(([dk, cnt]) => cnt + dk).join(" + ");
      hdBadge.textContent = "Hit Dice: " + hdText + " · Max HP " + hpSum.totalHp;
    }
    for (const r of hpSum.levelRows) {
      if (r.isStartingL1) continue;
      const netEl = body.querySelector(`.creatorHpRollRow[data-hp-roll-key="${r.key}"] small`);
      if (netEl) netEl.textContent = "+" + r.netGain + " HP";
    }
  }
  const topSec = body.querySelector(".creatorSection");
  let warn = body.querySelector("#creatorCapWarning");
  if (bd.anyOverCap) {
    if (!warn && topSec) {
      warn = document.createElement("p");
      warn.id = "creatorCapWarning";
      warn.className = "creatorCapWarning";
      warn.setAttribute("role", "alert");
      topSec.append(warn);
    }
    if (warn) {
      warn.textContent = "Starting ability scores cannot exceed 20 (" + bd.overCapAbilities.join(", ") + "). Lower the base score or reassign Species Ability Score Increases.";
    }
  } else if (warn) {
    warn.remove();
  }
  const abState = _ensureAbilitiesDraft(_creatorDraft);
  const rollLog = body.querySelector("#creatorRollBreakdown");
  if (rollLog) {
    const items = (abState?.rolledPool || [])
      .filter(r => r && r.ability)
      .map(r => r.ability + " " + r.total + " (" + r.kept.join("+") + ", drop " + r.dropped + ")");
    if (abState?.mode === "manual" && items.length) {
      rollLog.replaceChildren();
      const lbl = document.createElement("strong");
      lbl.textContent = "Last 4d6 drop lowest: ";
      rollLog.append(lbl, document.createTextNode(items.join(" · ")));
    } else {
      rollLog.remove();
    }
  }
  const mcBox = body.querySelector("#creatorStep3MulticlassPrereq .creatorSubBox");
  if (mcBox && creatorIsMulticlass(_creatorDraft)) {
    const mcCheck = checkCreatorMulticlassPrerequisites(_creatorDraft);
    mcBox.replaceChildren();
    const mcH = document.createElement("h5");
    mcH.textContent = "Multiclass Prerequisites (" + (mcCheck.met ? "All Met" : "Action Needed") + ")";
    mcBox.append(mcH);
    for (const ch of mcCheck.checks) {
      const p = document.createElement("p");
      p.className = "creatorSubHint " + (ch.met ? "creatorMathBonus" : "creatorCapWarning");
      p.textContent = ch.className + ": " + (ch.requirementsText || "None") + " — " + (ch.met ? "Met" : ("Unmet: " + ch.unmetText));
      mcBox.append(p);
    }
  }
  _renderCreatorStepper();
  _renderCreatorHeaderAndFooter();
}

// ── Step 4: Background ───────────────────────────────────────────────────────

function _renderStep4Background(body) {
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  const allBgs = _crBackgroundCatalog();

  const rerenderStep4 = () => _rerenderCreatorStepPreservingState(_renderStep4Background);

  // 1. Background Picker Section
  const bgSec = document.createElement("section");
  bgSec.className = "creatorSection";
  const headRow = document.createElement("div");
  headRow.className = "creatorSectionHead";
  const h3 = document.createElement("h3");
  h3.className = "creatorSectionTitle";
  h3.textContent = "Choose Your Background";
  const bgCount = document.createElement("span");
  bgCount.id = "creatorBgCount";
  bgCount.className = "muted creatorMetaCount";
  headRow.append(h3, bgCount);
  bgSec.append(headRow);

  const toolbar = document.createElement("div");
  toolbar.className = "creatorToolbar";

  const searchInp = document.createElement("input");
  searchInp.type = "search";
  searchInp.id = "creatorBackgroundSearch";
  searchInp.placeholder = "Search " + allBgs.length + " backgrounds by name, skill, feature, or feat";
  searchInp.setAttribute("aria-label", "Search backgrounds");
  searchInp.autocomplete = "off";
  searchInp.value = _creatorBgQuery;

  const sourceSel = document.createElement("select");
  sourceSel.id = "creatorBackgroundSource";
  sourceSel.setAttribute("aria-label", "Filter backgrounds by sourcebook");
  const allSources = [...new Set(allBgs.map(b => _crSource(b.source)).filter(Boolean))].sort();
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = "All sourcebooks";
  sourceSel.append(allOpt);
  for (const src of allSources) {
    const opt = document.createElement("option");
    opt.value = src;
    opt.textContent = src;
    sourceSel.append(opt);
  }
  sourceSel.value = _creatorBgSource;

  toolbar.append(searchInp, sourceSel);
  bgSec.append(toolbar);

  const split = document.createElement("div");
  split.className = "creatorSplit";

  const listWrap = document.createElement("div");
  listWrap.id = "creatorBackgroundList";
  listWrap.className = "creatorList";
  listWrap.setAttribute("role", "listbox");
  listWrap.setAttribute("aria-label", "Background options");

  const detailWrap = document.createElement("div");
  detailWrap.id = "creatorBackgroundDetail";
  detailWrap.className = "creatorDetailCard";

  const renderBgListOnly = () => {
    const q = _crNorm(_creatorBgQuery);
    const srcFilter = _creatorBgSource;
    const filtered = allBgs.filter(bg => {
      if (srcFilter !== "all" && _crSource(bg.source) !== srcFilter) return false;
      if (!q) return true;
      if (_crNorm(bg.name).includes(q)) return true;
      if (_crNorm(bg.featureName).includes(q)) return true;
      if (Array.isArray(bg.skills) && bg.skills.some(s => _crNorm(s).includes(q))) return true;
      if (Array.isArray(bg.featOptions) && bg.featOptions.some(f => _crNorm(f).includes(q))) return true;
      return false;
    });
    bgCount.textContent = filtered.length + " of " + allBgs.length + " backgrounds";
    listWrap.replaceChildren();
    const showCustom = (!srcFilter || srcFilter === "all" || srcFilter === "Player's Handbook") &&
      (!q || "custom background".includes(q) || "player's handbook".includes(q) || "chapter 4".includes(q));
    if (showCustom) {
      const isCustSel = Boolean(bgState.isCustom);
      const cRow = document.createElement("div");
      cRow.className = "creatorPickRow" + (isCustSel ? " is-selected" : "");
      cRow.dataset.background = "Custom Background";

      const cMain = document.createElement("div");
      cMain.className = "creatorPickMain";
      const cName = document.createElement("strong");
      cName.textContent = "Custom Background";
      const cMeta = document.createElement("small");
      cMeta.className = "muted";
      cMeta.textContent = "2 skills · 2 tools/languages · feature · feat · Player's Handbook Ch. 4";
      cMain.append(cName, cMeta);

      const cBtn = document.createElement("button");
      cBtn.type = "button";
      cBtn.className = "pickerSelectBtn";
      cBtn.dataset.selectCustomBg = "true";
      cBtn.setAttribute("aria-pressed", String(isCustSel));
      cBtn.textContent = isCustSel ? "Selected" : "Select";
      cBtn.addEventListener("click", () => {
        if (!bgState.isCustom) {
          const prevEquipMode = bgState.equipmentMode;
          const prevRolledCredits = bgState.rolledWealthCredits;
          const prevRolledDice = bgState.rolledWealthDice;
          _creatorDraft.background = {
            ...createEmptyCreatorDraft().background,
            name: "Custom Background",
            isCustom: true,
            featPoolMode: "all",
            customProfSlots: [{ kind: "tool", value: "" }, { kind: "language", value: "" }],
            equipmentMode: prevEquipMode,
            rolledWealthCredits: prevRolledCredits,
            rolledWealthDice: prevRolledDice
          };
          const pSt = _ensurePowersDraft(_creatorDraft);
          pSt.featPowers = [];
          pSt.lastNotice = "";
          _pruneCreatorPowersAndOptions(_creatorDraft);
          _creatorBgFeatQuery = "";
        }
        rerenderStep4();
      });
      cRow.append(cMain, cBtn);
      listWrap.append(cRow);
    }
    if (!filtered.length && !showCustom) {
      const empty = document.createElement("p");
      empty.className = "muted creatorEmpty";
      empty.textContent = "No backgrounds match that filter.";
      listWrap.append(empty);
      return;
    }
    for (const bg of filtered) {
      const isSelected = !bgState.isCustom && _crNorm(bgState.name) === _crNorm(bg.name);
      const row = document.createElement("div");
      row.className = "creatorPickRow" + (isSelected ? " is-selected" : "");
      row.dataset.background = bg.name;

      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "creatorPickMain rowTrigger";

      const nameEl = document.createElement("strong");
      nameEl.textContent = bg.name;
      const metaEl = document.createElement("small");
      metaEl.className = "muted";
      metaEl.textContent = [bg.featureName || "", _crSource(bg.source)].filter(Boolean).join(" · ");
      inspectBtn.append(nameEl, metaEl);

      inspectBtn.addEventListener("click", () => {
        openRuleElement({ kind: "background", name: bg.name }, { trigger: inspectBtn, readOnly: true });
      });

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "pickerSelectBtn";
      selectBtn.setAttribute("aria-pressed", String(isSelected));
      selectBtn.textContent = isSelected ? "Selected" : "Select";
      selectBtn.addEventListener("click", () => {
        if (bgState.isCustom || _crNorm(bgState.name) !== _crNorm(bg.name)) {
          const prevEquipMode = bgState.equipmentMode;
          const prevRolledCredits = bgState.rolledWealthCredits;
          const prevRolledDice = bgState.rolledWealthDice;
          _creatorDraft.background = {
            ...createEmptyCreatorDraft().background,
            name: bg.name,
            equipmentMode: prevEquipMode,
            rolledWealthCredits: prevRolledCredits,
            rolledWealthDice: prevRolledDice
          };
          const pSt = _ensurePowersDraft(_creatorDraft);
          pSt.featPowers = [];
          pSt.lastNotice = "";
          _pruneCreatorPowersAndOptions(_creatorDraft);
          _creatorBgFeatQuery = "";
        }
        rerenderStep4();
      });

      row.append(inspectBtn, selectBtn);
      listWrap.append(row);
    }
  };

  searchInp.addEventListener("input", () => {
    _creatorBgQuery = searchInp.value;
    renderBgListOnly();
  });
  sourceSel.addEventListener("change", () => {
    _creatorBgSource = sourceSel.value;
    renderBgListOnly();
  });

  split.append(listWrap, detailWrap);
  bgSec.append(split);
  body.append(bgSec);

  renderBgListOnly();
  _renderBackgroundDetailPanel(detailWrap, rerenderStep4, bgSec);

  // 2. Starting Equipment vs. Starting Wealth Variant Toggle (SW5e Ch. 4 & 5)
  _renderEquipmentVsWealthSection(body, rerenderStep4);
}

function _renderCustomBackgroundDetailPanel(container, rerenderStep4, featContainer = container) {
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  const allSkills = _crAllSkillsList();
  const allTools = _crAllToolsList();
  const allLangs = _crAllLanguagesList();
  const allBgs = _crBackgroundCatalog();
  const ov = backgroundOverlapSummary(_creatorDraft);

  // Header
  const head = document.createElement("div");
  head.className = "creatorDetailHead";
  const titleWrap = document.createElement("div");
  const h4 = document.createElement("h4");
  h4.textContent = String(bgState.customName || "").trim() || "Custom Background";
  const srcTag = document.createElement("small");
  srcTag.className = "muted";
  srcTag.textContent = "Custom Background · Player's Handbook Chapter 4";
  titleWrap.append(h4, srcTag);
  head.append(titleWrap);
  container.append(head);

  // Optional custom name
  const nameBox = document.createElement("div");
  nameBox.className = "creatorSubBox";
  const nameLbl = document.createElement("label");
  nameLbl.className = "creatorChoiceLabel";
  nameLbl.htmlFor = "creatorCustomBgName";
  nameLbl.textContent = "Background Name (optional)";
  const nameInp = document.createElement("input");
  nameInp.type = "text";
  nameInp.id = "creatorCustomBgName";
  nameInp.className = "creatorInlineSearch";
  nameInp.placeholder = "Custom Background";
  nameInp.value = bgState.customName || "";
  nameInp.addEventListener("input", () => {
    bgState.customName = nameInp.value;
    h4.textContent = nameInp.value.trim() || "Custom Background";
  });
  nameBox.append(nameLbl, nameInp);
  container.append(nameBox);

  // 2 Skills from all 18 SW5e skills
  const skBox = document.createElement("div");
  skBox.className = "creatorSubBox";
  const skHead = document.createElement("div");
  skHead.className = "creatorSectionHead";
  const skTitle = document.createElement("h5");
  skTitle.textContent = "Skill Proficiencies (Any 2)";
  const pickedSkills = [...new Set((bgState.skills || []).filter(s => allSkills.includes(s)))];
  const skBadge = document.createElement("span");
  skBadge.id = "creatorBgSkillCount";
  skBadge.className = "creatorSkillCounter" + (pickedSkills.length === 2 ? " is-done" : "");
  skBadge.textContent = pickedSkills.length + " / 2 selected";
  skHead.append(skTitle, skBadge);
  skBox.append(skHead);

  const skHint = document.createElement("p");
  skHint.className = "muted creatorSubHint";
  skHint.textContent = "Choose any two distinct skills. Skills already granted by your Species or Class are flagged.";
  skBox.append(skHint);

  const skGrid = document.createElement("div");
  skGrid.id = "creatorCustomBgSkills";
  skGrid.className = "directChips creatorSkillGrid";
  for (const sk of allSkills) {
    const isSel = pickedSkills.includes(sk);
    const existingSrc = ov.existingSkills.get(sk) || "";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip creatorSkillChip" + (isSel ? " is-selected" : "") + (existingSrc ? " is-overlap" : "");
    btn.dataset.customBgSkill = sk;
    btn.setAttribute("aria-pressed", String(isSel));
    const lbl = document.createElement("span");
    lbl.className = "pickerChipLabel";
    lbl.textContent = existingSrc ? (sk + " (" + existingSrc + ")") : sk;
    btn.append(lbl);
    if (!isSel && pickedSkills.length >= 2) btn.disabled = true;
    btn.addEventListener("click", () => {
      toggleCustomBackgroundSkill(_creatorDraft, sk);
      rerenderStep4();
    });
    skGrid.append(btn);
  }
  skBox.append(skGrid);
  container.append(skBox);

  // 2 Tools or Languages (total = 2, any split)
  const tlBox = document.createElement("div");
  tlBox.id = "creatorCustomBgProfSlots";
  tlBox.className = "creatorSubBox";
  const tlHead = document.createElement("div");
  tlHead.className = "creatorSectionHead";
  const tlTitle = document.createElement("h5");
  tlTitle.textContent = "Tools or Languages (Total 2)";
  const slots = [0, 1].map(i => {
    const cur = bgState.customProfSlots[i];
    return (cur && typeof cur === "object")
      ? { kind: cur.kind === "language" ? "language" : "tool", value: String(cur.value || "").trim() }
      : { kind: i === 0 ? "tool" : "language", value: "" };
  });
  const filledCount = slots.filter(s => Boolean(s.value)).length;
  const tlBadge = document.createElement("span");
  tlBadge.id = "creatorCustomBgProfCount";
  tlBadge.className = "creatorSkillCounter" + (filledCount === 2 ? " is-done" : "");
  tlBadge.textContent = filledCount + " / 2 selected";
  tlHead.append(tlTitle, tlBadge);
  tlBox.append(tlHead);

  slots.forEach((slot, idx) => {
    const other = slots[idx === 0 ? 1 : 0];
    const slotWrap = document.createElement("div");
    slotWrap.className = "creatorTraitSpec";
    slotWrap.dataset.customBgProfSlot = String(idx);

    const rowHead = document.createElement("div");
    rowHead.className = "creatorModeBar";
    const sLbl = document.createElement("span");
    sLbl.className = "creatorChoiceLabel";
    sLbl.textContent = "Slot " + (idx + 1) + (slot.value ? (": " + slot.value) : "");
    const kindGroup = document.createElement("div");
    kindGroup.className = "pickerChips";
    for (const kOpt of [{ id: "tool", label: "Tool" }, { id: "language", label: "Language" }]) {
      const kBtn = document.createElement("button");
      kBtn.type = "button";
      kBtn.className = "pickerChip" + (slot.kind === kOpt.id ? " is-selected" : "");
      kBtn.dataset.customProfKind = idx + ":" + kOpt.id;
      kBtn.setAttribute("aria-pressed", String(slot.kind === kOpt.id));
      kBtn.textContent = kOpt.label;
      kBtn.addEventListener("click", () => {
        if (slot.kind !== kOpt.id) {
          setCustomBackgroundProfSlot(_creatorDraft, idx, kOpt.id, "");
          rerenderStep4();
        }
      });
      kindGroup.append(kBtn);
    }
    rowHead.append(sLbl, kindGroup);
    slotWrap.append(rowHead);

    const isLang = slot.kind === "language";
    const pool = isLang ? allLangs : allTools;
    const knownMap = isLang ? ov.existingLanguages : ov.existingTools;
    const picker = _createCreatorChoicePicker({
      dataset: { customBgProfPicker: String(idx) },
      ariaLabel: "Custom background slot " + (idx + 1) + " " + (isLang ? "language" : "tool"),
      label: slot.value ? "" : ("Pick a " + (isLang ? "language" : "tool")),
      options: pool,
      selected: slot.value ? [slot.value] : [],
      kind: isLang ? "language" : "allTools",
      placeholder: "Search " + (isLang ? "languages" : "tools") + "…",
      isDisabled: opt => {
        if (other.kind === slot.kind && other.value && _crNorm(other.value) === _crNorm(opt)) {
          return "Already selected in the other slot";
        }
        const known = knownMap.get(_crNorm(opt));
        return known ? ("Already granted by " + known.source) : false;
      },
      collapsible: pool.length > 14,
      expandKey: "customBgSlot:" + idx + ":" + slot.kind,
      defaultExpanded: !slot.value,
      onChange: val => {
        setCustomBackgroundProfSlot(_creatorDraft, idx, slot.kind, Array.isArray(val) ? (val[0] || "") : val);
        rerenderStep4();
      }
    });
    slotWrap.append(picker);
    tlBox.append(slotWrap);
  });
  container.append(tlBox);

  // Feature (Borrow any catalog background feature OR custom text)
  const featSec = document.createElement("div");
  featSec.id = "creatorCustomBgFeatureBox";
  featSec.className = "creatorSubBox";
  const fHead = document.createElement("div");
  fHead.className = "creatorSectionHead";
  const fTitle = document.createElement("h5");
  fTitle.textContent = "Background Feature";
  const curFeat = resolveCustomBackgroundFeature(bgState);
  const fStatus = document.createElement("span");
  fStatus.id = "creatorCustomBgFeatureStatus";
  fStatus.className = "creatorSkillCounter" + (curFeat.name ? " is-done" : "");
  fStatus.textContent = curFeat.name || "Required";
  fHead.append(fTitle, fStatus);
  featSec.append(fHead);

  const fModeRow = document.createElement("div");
  fModeRow.className = "pickerChips";
  for (const fm of [{ id: "borrow", label: "Borrow Catalog Feature" }, { id: "custom", label: "Custom Feature" }]) {
    const isSel = bgState.customFeatureMode === fm.id;
    const fBtn = document.createElement("button");
    fBtn.type = "button";
    fBtn.className = "pickerChip" + (isSel ? " is-selected" : "");
    fBtn.dataset.customFeatMode = fm.id;
    fBtn.setAttribute("aria-pressed", String(isSel));
    fBtn.textContent = fm.label;
    fBtn.addEventListener("click", () => {
      if (bgState.customFeatureMode !== fm.id) {
        bgState.customFeatureMode = fm.id;
        rerenderStep4();
      }
    });
    fModeRow.append(fBtn);
  }
  featSec.append(fModeRow);

  if (bgState.customFeatureMode === "borrow") {
    const bgWithFeat = allBgs.filter(b => b.featureName);
    const featPicker = _createCreatorChoicePicker({
      dataset: { customBgFeatureSource: "true" },
      ariaLabel: "Borrow a background feature",
      label: bgState.customFeatureSourceBg ? ("Borrowed from " + bgState.customFeatureSourceBg) : "Choose any background feature",
      options: bgWithFeat.map(b => b.name),
      selected: bgState.customFeatureSourceBg ? [bgState.customFeatureSourceBg] : [],
      kind: "feature",
      placeholder: "Search backgrounds for feature…",
      getLabel: name => {
        const rec = _crFindBackground(name);
        return rec ? (rec.featureName + " (" + rec.name + ")") : name;
      },
      collapsible: bgWithFeat.length > 14,
      expandKey: "customBgFeatBorrow",
      defaultExpanded: !bgState.customFeatureSourceBg,
      onChange: val => {
        bgState.customFeatureSourceBg = Array.isArray(val) ? (val[0] || "") : val;
        rerenderStep4();
      }
    });
    featSec.append(featPicker);
    if (curFeat.name && curFeat.text) {
      _appendCreatorFeatureCard(featSec, curFeat.name, "Borrowed Feature", curFeat.text);
    }
  } else {
    const fnInp = document.createElement("input");
    fnInp.type = "text";
    fnInp.id = "creatorCustomBgFeatName";
    fnInp.className = "creatorInlineSearch";
    fnInp.placeholder = "Custom feature name";
    fnInp.setAttribute("aria-label", "Custom feature name");
    fnInp.value = bgState.customFeatureName || "";
    fnInp.addEventListener("input", () => {
      bgState.customFeatureName = fnInp.value;
      const done = Boolean(fnInp.value.trim());
      fStatus.textContent = fnInp.value.trim() || "Required";
      fStatus.className = "creatorSkillCounter" + (done ? " is-done" : "");
    });
    const ftArea = document.createElement("textarea");
    ftArea.id = "creatorCustomBgFeatText";
    ftArea.className = "creatorInlineSearch";
    ftArea.rows = 3;
    ftArea.placeholder = "Describe the custom background feature (work with your GM if needed).";
    ftArea.setAttribute("aria-label", "Custom feature description");
    ftArea.value = bgState.customFeatureText || "";
    ftArea.addEventListener("input", () => {
      bgState.customFeatureText = ftArea.value;
    });
    featSec.append(fnInp, ftArea);
  }
  container.append(featSec);

  // Equipment Package (borrowed or custom) in pack mode
  const eqBox = document.createElement("div");
  eqBox.id = "creatorCustomBgEquipBox";
  eqBox.className = "creatorSubBox";
  const eqTitle = document.createElement("h5");
  eqTitle.textContent = "Starting Equipment Package";
  eqBox.append(eqTitle);
  if (bgState.equipmentMode === "wealth") {
    const p = document.createElement("p");
    p.className = "muted creatorSubHint";
    p.textContent = "Using Starting Wealth credits instead of an equipment package (SW5e Chapter 5).";
    eqBox.append(p);
  } else {
    const eqPicker = _createCreatorChoicePicker({
      dataset: { customBgEquipSource: "true" },
      ariaLabel: "Borrow a background equipment package",
      label: bgState.customEquipSourceBg ? ("Borrowed pack: " + bgState.customEquipSourceBg) : "Optional: borrow a catalog background's equipment package",
      options: allBgs.map(b => b.name),
      selected: bgState.customEquipSourceBg ? [bgState.customEquipSourceBg] : [],
      kind: "equipment",
      placeholder: "Search backgrounds for gear pack…",
      collapsible: allBgs.length > 14,
      expandKey: "customBgEquipBorrow",
      defaultExpanded: false,
      onChange: val => {
        bgState.customEquipSourceBg = Array.isArray(val) ? (val[0] || "") : val;
        rerenderStep4();
      }
    });
    eqBox.append(eqPicker);
    if (!bgState.customEquipSourceBg) {
      const customEqInp = document.createElement("input");
      customEqInp.type = "text";
      customEqInp.id = "creatorCustomBgEquipText";
      customEqInp.className = "creatorInlineSearch";
      customEqInp.placeholder = "Custom gear items (comma-separated, optional)";
      customEqInp.setAttribute("aria-label", "Custom background gear items");
      customEqInp.value = bgState.customEquipText || "";
      customEqInp.addEventListener("input", () => { bgState.customEquipText = customEqInp.value; });
      const credInp = document.createElement("input");
      credInp.type = "number";
      credInp.id = "creatorCustomBgEquipCredits";
      credInp.className = "creatorInlineSearch";
      credInp.min = "0";
      credInp.step = "1";
      credInp.placeholder = "Pouch credits (optional)";
      credInp.setAttribute("aria-label", "Custom background pouch credits");
      credInp.value = bgState.customEquipCredits ? String(bgState.customEquipCredits) : "";
      credInp.addEventListener("input", () => {
        const n = Math.floor(Number(credInp.value) || 0);
        bgState.customEquipCredits = Math.max(0, n);
      });
      eqBox.append(customEqInp, credInp);
    }
  }
  container.append(eqBox);

  // Background Feat (all level-less feats)
  _renderBackgroundFeatPicker(featContainer || container, null, rerenderStep4);
}

function _renderBackgroundDetailPanel(container, rerenderStep4, featContainer = container) {
  container.replaceChildren();
  if (featContainer && featContainer !== container) {
    featContainer.querySelector("#creatorBgFeatBox")?.remove();
  }
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  if (bgState.isCustom) {
    _renderCustomBackgroundDetailPanel(container, rerenderStep4, featContainer);
    return;
  }
  const bg = _crFindBackground(bgState.name);
  if (!bg) {
    const empty = document.createElement("div");
    empty.className = "creatorDetailEmpty";
    const h = document.createElement("h4");
    h.textContent = "Select a Background";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Pick any of the " + _crBackgroundCatalog().length + " SW5e backgrounds on the left to choose 2 skills (with overlap replacements from Steps 1–2), tools, languages, and your starting Background Feat.";
    empty.append(h, p);
    container.append(empty);
    return;
  }

  // Header
  const head = document.createElement("div");
  head.className = "creatorDetailHead";
  const titleWrap = document.createElement("div");
  const h4 = document.createElement("h4");
  h4.textContent = bg.name;
  const srcTag = document.createElement("small");
  srcTag.className = "muted";
  srcTag.textContent = _crSource(bg.source);
  titleWrap.append(h4, srcTag);
  head.append(titleWrap);
  container.append(head);

  // Core Facts
  const facts = [
    ["Feature", bg.featureName || "None"],
    ["Skills", bg.skillProficiencies || "Choose two"],
    ["Tools", bg.toolProficiencies || "None"],
    ["Languages", bg.languages || "None"]
  ];
  renderFactGrid(container, facts, { compact: true });

  // Background Feature Open Card (Zero-Accordion Legibility)
  if (bg.featureName && bg.featureText) {
    const bgFeatBox = document.createElement("div");
    bgFeatBox.className = "creatorSubBox creatorFeaturePreviewList";
    _appendCreatorFeatureCard(bgFeatBox, bg.featureName, "Background Feature", bg.featureText);
    container.append(bgFeatBox);
  }

  // Overlap summary against Steps 1–2
  const ov = backgroundOverlapSummary(_creatorDraft);

  // ── Background Skills (Choose 2 from 4 + Ch. 4 Overlap Replacements) ──
  const skBox = document.createElement("div");
  skBox.className = "creatorSubBox";
  const skHead = document.createElement("div");
  skHead.className = "creatorSectionHead";
  const skTitle = document.createElement("h5");
  skTitle.textContent = "Background Skill Proficiencies";
  const pickedSkills = (bgState.skills || []).filter(s => Array.isArray(bg.skills) && bg.skills.includes(s));
  const unresolvedSkOverlaps = ov.overlappingSkills.filter(x => x.needsReplacement).length;
  const skBadge = document.createElement("span");
  skBadge.id = "creatorBgSkillCount";
  skBadge.className = "creatorSkillCounter" + (pickedSkills.length === 2 && unresolvedSkOverlaps === 0 ? " is-done" : "");
  skBadge.textContent = pickedSkills.length + " / 2 selected";
  skHead.append(skTitle, skBadge);
  skBox.append(skHead);

  const skHint = document.createElement("p");
  skHint.className = "muted creatorSubHint";
  skHint.textContent = bg.skillProficiencies + ". If a chosen skill overlaps your Species or Class proficiency, you may pick any other skill per SW5e Chapter 4.";
  skBox.append(skHint);

  const skGrid = document.createElement("div");
  skGrid.id = "creatorBgSkills";
  skGrid.className = "directChips has-summaries creatorSkillGrid";
  for (const sk of (bg.skills || [])) {
    const isSel = pickedSkills.includes(sk);
    const existingSrc = ov.existingSkills.get(sk) || "";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip creatorSkillChip" + (isSel ? " is-selected" : "") + (existingSrc ? " is-overlap" : "");
    btn.dataset.bgSkill = sk;
    btn.setAttribute("aria-pressed", String(isSel));
    const lbl = document.createElement("span");
    lbl.className = "pickerChipLabel";
    lbl.textContent = existingSrc ? (sk + " (" + existingSrc + ")") : sk;
    btn.append(lbl);
    const subTxt = skillSummaryLine(sk);
    if (subTxt) {
      const sub = document.createElement("span");
      sub.className = "pickerRowSub";
      sub.textContent = subTxt;
      btn.append(sub);
    }
    if (!isSel && pickedSkills.length >= 2) {
      btn.disabled = true;
    }
    btn.addEventListener("click", () => {
      toggleBackgroundSkill(_creatorDraft, sk);
      rerenderStep4();
    });
    skGrid.append(btn);
  }
  skBox.append(skGrid);

  // Overlap replacement pickers for selected overlapping skills
  if (ov.overlappingSkills.length) {
    const repBox = document.createElement("div");
    repBox.id = "creatorBgSkillReplacements";
    repBox.className = "creatorOverlapBox";
    const repHead = document.createElement("strong");
    repHead.className = "creatorOverlapTitle";
    repHead.textContent = "Overlap Replacement (SW5e Ch. 4)";
    repBox.append(repHead);

    for (const item of ov.overlappingSkills) {
      const usedByOtherRep = new Set(
        Object.entries(bgState.skillReplacements)
          .filter(([k, v]) => k !== item.skill && v)
          .map(([, v]) => v)
      );
      const repPicker = _createCreatorChoicePicker({
        dataset: { skillReplacement: item.skill },
        ariaLabel: "Replacement skill for " + item.skill,
        label: item.skill + " (granted by " + item.existingSource + ") → replacement skill",
        options: ov.availableSkillReplacements,
        selected: item.replacement ? [item.replacement] : [],
        kind: "skill",
        placeholder: "Search replacement skills…",
        isDisabled: cand => (usedByOtherRep.has(cand) && cand !== item.replacement) ? "Already used by another replacement" : false,
        collapsible: ov.availableSkillReplacements.length > 14,
        expandKey: "bgSkillRep:" + item.skill,
        defaultExpanded: !item.replacement,
        onChange: val => {
          setBackgroundSkillReplacement(_creatorDraft, item.skill, val);
          rerenderStep4();
        }
      });
      repBox.append(repPicker);
    }
    skBox.append(repBox);
  }
  if (pickedSkills.length) {
    const swBox = document.createElement("div");
    swBox.id = "creatorBgSkillSwaps";
    swBox.className = "creatorSubBox";
    const swHead = document.createElement("h5");
    swHead.textContent = "Optional Skill Swap (Player's Handbook Ch. 4)";
    swBox.append(swHead);
    const allSwSkills = _crAllSkillsList();
    for (const sk of pickedSkills) {
      const curSwap = bgState.skillSwaps?.[sk] || "";
      const activeOther = new Set();
      for (const oSk of pickedSkills) {
        if (oSk === sk) continue;
        activeOther.add(bgState.skillSwaps?.[oSk] || bgState.skillReplacements?.[oSk] || oSk);
      }
      const swWrap = document.createElement("div");
      swWrap.className = "creatorTraitSpec";
      swWrap.dataset.bgSkillSwap = sk;
      const swRow = document.createElement("div");
      swRow.className = "creatorModeBar";
      const swLbl = document.createElement("span");
      swLbl.className = "creatorChoiceLabel";
      swLbl.textContent = curSwap ? (sk + " → " + curSwap) : sk;
      const swBtn = document.createElement("button");
      swBtn.type = "button";
      swBtn.className = "pickerChip" + (curSwap ? " is-selected" : "");
      swBtn.dataset.toggleSkillSwap = sk;
      swBtn.textContent = curSwap ? "Reset swap" : "Swap skill";
      if (curSwap) {
        swBtn.addEventListener("click", () => {
          setBackgroundSkillSwap(_creatorDraft, sk, "");
          rerenderStep4();
        });
        swRow.append(swLbl, swBtn);
        swWrap.append(swRow);
      } else {
        swRow.append(swLbl);
        swWrap.append(swRow);
        const swPicker = _createCreatorChoicePicker({
          dataset: { skillSwapPicker: sk },
          ariaLabel: "Swap skill " + sk + " for another skill",
          label: "Swap " + sk + " for any other skill",
          options: allSwSkills.filter(s => s !== sk),
          selected: [],
          kind: "skill",
          placeholder: "Search skills to swap in…",
          isDisabled: cand => activeOther.has(cand) ? "Already selected" : false,
          collapsible: true,
          expandKey: "bgSkillSwap:" + sk,
          defaultExpanded: false,
          onChange: val => {
            setBackgroundSkillSwap(_creatorDraft, sk, Array.isArray(val) ? (val[0] || "") : val);
            rerenderStep4();
          }
        });
        swWrap.append(swPicker);
      }
      swBox.append(swWrap);
    }
    skBox.append(swBox);
  }
  container.append(skBox);

  // ── Tools & Languages (Fixed Grants + Choice Specs) ──
  const fixed = backgroundFixedGrants(bg);
  const specs = creatorBackgroundChoiceSpecs(bg);
  if (fixed.tools.length || fixed.languages.length || specs.length) {
    const tlBox = document.createElement("div");
    tlBox.id = "creatorBgProfChoices";
    tlBox.className = "creatorSubBox";
    const tlTitle = document.createElement("h5");
    tlTitle.textContent = "Tools & Languages";
    tlBox.append(tlTitle);

    if (fixed.tools.length || fixed.languages.length) {
      const fixedWrap = document.createElement("div");
      fixedWrap.className = "creatorAsiSlots";
      const _appendFixedSwapRow = (fixedType, origName, fSwap, overlap) => {
        const rowWrap = document.createElement("div");
        rowWrap.className = "creatorTraitSpec";
        rowWrap.dataset.bgFixedGrant = fixedType + ":" + origName;
        const bar = document.createElement("div");
        bar.className = "creatorModeBar";
        const pill = document.createElement("span");
        pill.className = "creatorFixedPill" + (overlap && !fSwap?.value ? " is-overlap" : "");
        pill.textContent = fSwap?.value
          ? (origName + " → " + fSwap.value + " (" + fSwap.kind + ")")
          : (overlap ? (origName + " (Overlaps " + overlap.source + ")") : ((fixedType === "language" ? "Language: " : "Tool: ") + origName));
        const swapKey = "bgFixedSwap:" + fixedType + ":" + origName;
        const actBtn = document.createElement("button");
        actBtn.type = "button";
        actBtn.className = "pickerChip" + (fSwap?.value ? " is-selected" : "");
        if (fSwap?.value) {
          if (fixedType === "language") actBtn.dataset.resetFixedLangSwap = origName;
          else actBtn.dataset.resetFixedToolSwap = origName;
          actBtn.textContent = "Reset swap";
          actBtn.addEventListener("click", () => {
            if (fixedType === "language") setBackgroundFixedLanguageSwap(_creatorDraft, origName, fSwap.kind, "");
            else setBackgroundFixedToolSwap(_creatorDraft, origName, fSwap.kind, "");
            _creatorExpandedPickers.delete(swapKey);
            rerenderStep4();
          });
        } else {
          const isOpen = _creatorExpandedPickers.has(swapKey);
          if (fixedType === "language") actBtn.dataset.swapFixedLang = origName;
          else actBtn.dataset.swapFixedTool = origName;
          actBtn.setAttribute("aria-expanded", String(isOpen));
          actBtn.textContent = isOpen ? "Hide swap options" : "Swap to any tool / language";
          actBtn.addEventListener("click", () => {
            if (_creatorExpandedPickers.has(swapKey)) _creatorExpandedPickers.delete(swapKey);
            else _creatorExpandedPickers.add(swapKey);
            rerenderStep4();
          });
        }
        bar.append(pill, actBtn);
        rowWrap.append(bar);
        if (!fSwap?.value && _creatorExpandedPickers.has(swapKey)) {
          const curKind = _creatorExpandedPickers.has(swapKey + ":lang") ? "language" : "tool";
          const kRow = document.createElement("div");
          kRow.className = "pickerChips";
          for (const ko of [{ id: "tool", label: "Tool" }, { id: "language", label: "Language" }]) {
            const kb = document.createElement("button");
            kb.type = "button";
            kb.className = "pickerChip" + (curKind === ko.id ? " is-selected" : "");
            kb.dataset.swapFixedKind = fixedType + ":" + origName + ":" + ko.id;
            kb.setAttribute("aria-pressed", String(curKind === ko.id));
            kb.textContent = ko.label;
            kb.addEventListener("click", () => {
              if (ko.id === "language") _creatorExpandedPickers.add(swapKey + ":lang");
              else _creatorExpandedPickers.delete(swapKey + ":lang");
              rerenderStep4();
            });
            kRow.append(kb);
          }
          rowWrap.append(kRow);
          const swPool = curKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
          const swPicker = _createCreatorChoicePicker({
            dataset: { bgFixedSwapPicker: fixedType + ":" + origName },
            ariaLabel: "Swap " + origName + " for any " + curKind,
            label: "Choose replacement " + curKind,
            options: swPool,
            selected: [],
            kind: curKind === "language" ? "language" : "allTools",
            placeholder: "Search " + (curKind === "language" ? "languages" : "tools") + "…",
            collapsible: true,
            expandKey: swapKey + ":picker:" + curKind,
            defaultExpanded: true,
            onChange: val => {
              const chosen = Array.isArray(val) ? (val[0] || "") : val;
              const ok = chosen && (fixedType === "language"
                ? setBackgroundFixedLanguageSwap(_creatorDraft, origName, curKind, chosen)
                : setBackgroundFixedToolSwap(_creatorDraft, origName, curKind, chosen));
              if (ok) {
                _creatorExpandedPickers.delete(swapKey);
                rerenderStep4();
              }
            }
          });
          rowWrap.append(swPicker);
        }
        fixedWrap.append(rowWrap);
      };
      for (const t of fixed.tools) _appendFixedSwapRow("tool", t, bgState.fixedToolSwaps?.[t], ov.existingTools.get(_crNorm(t)));
      for (const l of fixed.languages) _appendFixedSwapRow("language", l, bgState.fixedLanguageSwaps?.[l], ov.existingLanguages.get(_crNorm(l)));
      tlBox.append(fixedWrap);
    }

    if (ov.overlappingFixedTools.length) {
      const repBox = document.createElement("div");
      repBox.id = "creatorBgToolReplacements";
      repBox.className = "creatorOverlapBox";
      const repHead = document.createElement("strong");
      repHead.className = "creatorOverlapTitle";
      repHead.textContent = "Tool Overlap Replacement (SW5e Ch. 4)";
      repBox.append(repHead);
      for (const item of ov.overlappingFixedTools) {
        const usedByOtherToolRep = new Set(
          Object.entries(bgState.fixedToolReplacements || {})
            .filter(([k, v]) => k !== item.tool && v)
            .map(([, v]) => _crNorm(v))
        );
        const repPicker = _createCreatorChoicePicker({
          dataset: { fixedToolReplacement: item.tool },
          ariaLabel: "Replacement tool for " + item.tool,
          label: item.tool + " (granted by " + item.existingSource + ") → replacement tool",
          options: ov.availableToolReplacements,
          selected: item.replacement ? [item.replacement] : [],
          kind: "allTools",
          placeholder: "Search replacement tools…",
          isDisabled: cand => (usedByOtherToolRep.has(_crNorm(cand)) && _crNorm(cand) !== _crNorm(item.replacement)) ? "Already used by another replacement" : false,
          collapsible: ov.availableToolReplacements.length > 14,
          expandKey: "bgToolRep:" + item.tool,
          defaultExpanded: !item.replacement,
          onChange: val => {
            setBackgroundFixedToolReplacement(_creatorDraft, item.tool, val);
            rerenderStep4();
          }
        });
        repBox.append(repPicker);
      }
      tlBox.append(repBox);
    }

    if (ov.overlappingFixedLanguages && ov.overlappingFixedLanguages.length) {
      const repBox = document.createElement("div");
      repBox.id = "creatorBgLanguageReplacements";
      repBox.className = "creatorOverlapBox";
      const repHead = document.createElement("strong");
      repHead.className = "creatorOverlapTitle";
      repHead.textContent = "Language Overlap Replacement (SW5e Ch. 4)";
      repBox.append(repHead);
      for (const item of ov.overlappingFixedLanguages) {
        const usedByOtherLangRep = new Set(
          Object.entries(bgState.fixedLanguageReplacements || {})
            .filter(([k, v]) => k !== item.language && v)
            .map(([, v]) => _crNorm(v))
        );
        const repPicker = _createCreatorChoicePicker({
          dataset: { fixedLanguageReplacement: item.language },
          ariaLabel: "Replacement language for " + item.language,
          label: item.language + " (granted by " + item.existingSource + ") → replacement language",
          options: ov.availableLanguageReplacements,
          selected: item.replacement ? [item.replacement] : [],
          kind: "language",
          placeholder: "Search replacement languages…",
          isDisabled: cand => (usedByOtherLangRep.has(_crNorm(cand)) && _crNorm(cand) !== _crNorm(item.replacement)) ? "Already used by another replacement" : false,
          collapsible: ov.availableLanguageReplacements.length > 14,
          expandKey: "bgLangRep:" + item.language,
          defaultExpanded: !item.replacement,
          onChange: val => {
            setBackgroundFixedLanguageReplacement(_creatorDraft, item.language, val);
            rerenderStep4();
          }
        });
        repBox.append(repPicker);
      }
      tlBox.append(repBox);
    }

    for (const spec of specs) {
      const isLang = spec.category === "language";
      const bucket = isLang ? bgState.selectedLanguages : bgState.selectedTools;
      const knownMap = isLang ? ov.existingLanguages : ov.existingTools;

      const specWrap = document.createElement("div");
      specWrap.className = "creatorTraitSpec";
      specWrap.dataset.bgChoiceSlot = spec.slotKey;
      const activeSwaps = _bgSlotSwapEntries(bgState.slotSwaps?.[spec.slotKey]);
      const remSlotCount = Math.max(0, spec.count - activeSwaps.length);
      for (let swIdx = 0; swIdx < activeSwaps.length; swIdx++) {
        const activeSwap = activeSwaps[swIdx];
        const swHead = document.createElement("div");
        swHead.className = "creatorModeBar";
        const lbl = document.createElement("div");
        lbl.className = "creatorChoiceLabel";
        const slotPrefix = spec.count > 1 ? (spec.label + " #" + (swIdx + 1)) : spec.label;
        lbl.textContent = slotPrefix + " → Swapped to " + activeSwap.value + " (" + activeSwap.kind + "; default cleared)";
        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "pickerChip is-selected";
        resetBtn.dataset.resetSlotSwap = spec.count > 1 ? (spec.slotKey + ":" + swIdx) : spec.slotKey;
        resetBtn.textContent = "Reset swap";
        resetBtn.addEventListener("click", () => {
          setBackgroundSlotSwap(_creatorDraft, spec.slotKey, activeSwap.kind, "", swIdx);
          rerenderStep4();
        });
        swHead.append(lbl, resetBtn);
        specWrap.append(swHead);
      }
      if (remSlotCount === 0) {
        tlBox.append(specWrap);
        continue;
      }
      if (!Array.isArray(bucket[spec.slotKey])) bucket[spec.slotKey] = [];
      const picked = bucket[spec.slotKey].filter(Boolean).slice(0, remSlotCount);
      const lbl = document.createElement("div");
      lbl.className = "creatorChoiceLabel";
      lbl.textContent = spec.label + " (" + picked.length + " / " + remSlotCount + ")";
      specWrap.append(lbl);

      const usedInOtherSlots = new Set();
      for (const [sk, arr] of Object.entries(bucket)) {
        if (sk === spec.slotKey || !Array.isArray(arr)) continue;
        for (const v of arr) if (v) usedInOtherSlots.add(_crNorm(v));
      }
      for (const [sk, swRaw] of Object.entries(bgState.slotSwaps || {})) {
        for (const sw of _bgSlotSwapEntries(swRaw)) {
          if ((isLang && sw.kind === "language") || (!isLang && sw.kind !== "language")) usedInOtherSlots.add(_crNorm(sw.value));
        }
      }
      const slotOptions = isLang && typeof resolveSelectableLanguages === "function"
        ? resolveSelectableLanguages(null, null, picked, {
            basePool: spec.options,
            extraKnown: _creatorKnownLanguagesList(_creatorDraft, { includeBackground: true, excludeBgSlot: spec.slotKey })
          })
        : spec.options;
      const nonOverlapCount = slotOptions.filter(o => !knownMap.has(_crNorm(o)) && !usedInOtherSlots.has(_crNorm(o))).length;
      const canBlockKnownInChipMode = nonOverlapCount >= remSlotCount;

      const slotPicker = _createCreatorChoicePicker({
        dataset: { bgSlotPicker: spec.slotKey },
        ariaLabel: spec.label,
        label: slotOptions.length > 14 ? (spec.label + " (" + picked.length + " / " + remSlotCount + ")") : "",
        options: slotOptions,
        selected: picked,
        count: remSlotCount,
        kind: isLang ? "language" : "allTools",
        placeholder: "Search " + (isLang ? "languages" : "tools") + "…",
        getLabel: optName => {
          const known = knownMap.get(_crNorm(optName));
          return known ? (optName + " (already known via " + known.source + ")") : optName;
        },
        isDisabled: optName => {
          if (usedInOtherSlots.has(_crNorm(optName))) return "Already selected in another background slot";
          const known = knownMap.get(_crNorm(optName));
          if (known && (slotOptions.length > 14 || canBlockKnownInChipMode)) return "Already granted by " + known.source;
          return false;
        },
        collapsible: slotOptions.length > 14,
        expandKey: "bgSlot:" + spec.slotKey,
        defaultExpanded: picked.length < remSlotCount,
        onChange: nextVal => {
          bucket[spec.slotKey] = (Array.isArray(nextVal) ? nextVal.filter(Boolean) : (nextVal ? [nextVal] : [])).slice(0, remSlotCount);
          rerenderStep4();
        }
      });
      specWrap.append(slotPicker);

      // Voluntary Player's Handbook Ch. 4 swap to any tool OR any language
      const swapKey = "bgSlotSwap:" + spec.slotKey;
      const swapKindKey = swapKey + ":kind";
      if (!_creatorExpandedPickers.has(swapKindKey)) _creatorExpandedPickers.add(swapKindKey);
      const curSwapKind = _creatorExpandedPickers.has(swapKey + ":lang") ? "language" : "tool";
      const swapBar = document.createElement("div");
      swapBar.className = "creatorModeBar";
      const swapToggleBtn = document.createElement("button");
      swapToggleBtn.type = "button";
      swapToggleBtn.className = "pickerChip";
      swapToggleBtn.dataset.swapBgSlot = spec.slotKey;
      const isSwapOpen = _creatorExpandedPickers.has(swapKey);
      swapToggleBtn.setAttribute("aria-expanded", String(isSwapOpen));
      swapToggleBtn.textContent = isSwapOpen ? "Hide swap options" : (spec.count > 1 ? "Swap 1 choice to any tool / language" : "Swap to any tool / language");
      swapToggleBtn.addEventListener("click", () => {
        if (_creatorExpandedPickers.has(swapKey)) _creatorExpandedPickers.delete(swapKey);
        else _creatorExpandedPickers.add(swapKey);
        rerenderStep4();
      });
      swapBar.append(swapToggleBtn);
      specWrap.append(swapBar);
      if (isSwapOpen) {
        const swKindRow = document.createElement("div");
        swKindRow.className = "pickerChips";
        for (const ko of [{ id: "tool", label: "Tool" }, { id: "language", label: "Language" }]) {
          const kb = document.createElement("button");
          kb.type = "button";
          kb.className = "pickerChip" + (curSwapKind === ko.id ? " is-selected" : "");
          kb.dataset.swapSlotKind = spec.slotKey + ":" + ko.id;
          kb.setAttribute("aria-pressed", String(curSwapKind === ko.id));
          kb.textContent = ko.label;
          kb.addEventListener("click", () => {
            if (ko.id === "language") _creatorExpandedPickers.add(swapKey + ":lang");
            else _creatorExpandedPickers.delete(swapKey + ":lang");
            rerenderStep4();
          });
          swKindRow.append(kb);
        }
        specWrap.append(swKindRow);
        const swPool = curSwapKind === "language" ? _crAllLanguagesList() : _crAllToolsList();
        const swPicker = _createCreatorChoicePicker({
          dataset: { bgSlotSwapPicker: spec.slotKey },
          ariaLabel: "Swap " + spec.label + " for any " + curSwapKind,
          label: "Choose replacement " + curSwapKind,
          options: swPool,
          selected: [],
          kind: curSwapKind === "language" ? "language" : "allTools",
          placeholder: "Search " + (curSwapKind === "language" ? "languages" : "tools") + "…",
          collapsible: true,
          expandKey: swapKey + ":picker:" + curSwapKind,
          defaultExpanded: true,
          onChange: val => {
            const chosen = Array.isArray(val) ? (val[0] || "") : val;
            if (chosen && setBackgroundSlotSwap(_creatorDraft, spec.slotKey, curSwapKind, chosen, activeSwaps.length)) {
              _creatorExpandedPickers.delete(swapKey);
              rerenderStep4();
            }
          }
        });
        specWrap.append(swPicker);
      }
      tlBox.append(specWrap);
    }
    container.append(tlBox);
  }

  // ── Structured Background Feat Picker ──
  _renderBackgroundFeatPicker(featContainer || container, bg, rerenderStep4);
}

function _renderBackgroundFeatPicker(container, bg, rerenderStep4) {
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  const featBox = document.createElement("div");
  featBox.id = "creatorBgFeatBox";
  featBox.className = "creatorSubBox";

  const head = document.createElement("div");
  head.className = "creatorSectionHead";
  const title = document.createElement("h5");
  title.textContent = "Background Feat";
  const statusTag = document.createElement("span");
  statusTag.id = "creatorBgFeatStatus";
  statusTag.className = "creatorSkillCounter" + (bgState.featName ? " is-done" : "");
  statusTag.textContent = bgState.featName || "Required (choose 1)";
  head.append(title, statusTag);
  featBox.append(head);

  // Pool Toggle: Background Table (8) vs All Level-1 Feats
  const poolRow = document.createElement("div");
  poolRow.className = "creatorFeatPoolBar";
  const modeGroup = document.createElement("div");
  modeGroup.className = "pickerChips";
  modeGroup.setAttribute("role", "radiogroup");
  modeGroup.setAttribute("aria-label", "Background feat pool");

  const tableList = Array.isArray(bg?.featOptions) ? bg.featOptions : [];
  if (!bg) bgState.featPoolMode = "all";
  const poolDefs = bg
    ? [
        { id: "table", label: "Background Table (" + tableList.length + ")" },
        { id: "all", label: "All Level-1 Feats" }
      ]
    : [
        { id: "all", label: "All Level-1 Feats" }
      ];
  for (const pd of poolDefs) {
    const isSel = bgState.featPoolMode === pd.id;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip" + (isSel ? " is-selected" : "");
    btn.dataset.featPoolMode = pd.id;
    btn.setAttribute("aria-pressed", String(isSel));
    btn.textContent = pd.label;
    btn.addEventListener("click", () => {
      if (bgState.featPoolMode !== pd.id) {
        bgState.featPoolMode = pd.id;
        rerenderStep4();
      }
    });
    modeGroup.append(btn);
  }
  poolRow.append(modeGroup);

  if (bgState.featPoolMode === "all") {
    const fSearch = document.createElement("input");
    fSearch.type = "search";
    fSearch.id = "creatorBgFeatSearch";
    fSearch.className = "creatorInlineSearch";
    fSearch.placeholder = "Filter Level-1 feats by name";
    fSearch.setAttribute("aria-label", "Filter Level-1 feats");
    fSearch.value = _creatorBgFeatQuery;
    fSearch.addEventListener("input", () => {
      _creatorBgFeatQuery = fSearch.value;
      renderFeatList();
    });
    poolRow.append(fSearch);
  }
  featBox.append(poolRow);

  const listEl = document.createElement("div");
  listEl.id = "creatorBgFeatList";
  listEl.className = "creatorFeatList";
  listEl.setAttribute("role", "listbox");
  listEl.setAttribute("aria-label", "Background feat options");
  featBox.append(listEl);

  const tableNormSet = new Set(tableList.map(_crNorm));
  const renderFeatList = () => {
    listEl.replaceChildren();
    let candidates = [];
    if (bgState.featPoolMode === "table") {
      candidates = tableList.map(n => _crFindFeat(n)).filter(Boolean);
    } else {
      const q = _crNorm(_creatorBgFeatQuery);
      candidates = _crFeatCatalog().filter(f => {
        if (/\d+(?:st|nd|rd|th)\s+level/i.test(String(f.prerequisite || ""))) return false;
        if (q && !_crNorm(f.name).includes(q) && !_crNorm(f.prerequisite || "").includes(q)) return false;
        return true;
      });
    }
    if (!candidates.length) {
      const empty = document.createElement("p");
      empty.className = "muted creatorEmpty";
      empty.textContent = "No matching Level-1 feats found.";
      listEl.append(empty);
      return;
    }
    for (const feat of candidates) {
      const isSel = _crNorm(bgState.featName) === _crNorm(feat.name);
      const prereq = checkCreatorFeatPrerequisite(_creatorDraft, feat);
      const inTable = tableNormSet.has(_crNorm(feat.name));
      const row = document.createElement("div");
      row.className = "creatorPickRow creatorFeatRow" +
        (isSel ? " is-selected" : "") +
        (!prereq.met ? " is-locked" : "");
      row.dataset.feat = feat.name;

      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "creatorPickMain rowTrigger";

      const topLine = document.createElement("div");
      topLine.className = "creatorFeatTitleLine";
      const nameEl = document.createElement("strong");
      nameEl.textContent = feat.name;
      topLine.append(nameEl);
      if (bgState.featPoolMode === "all" && inTable) {
        const tblTag = document.createElement("span");
        tblTag.className = "creatorKeyTag";
        tblTag.textContent = "Table";
        topLine.append(tblTag);
      }
      if (!prereq.met) {
        const reqTag = document.createElement("span");
        reqTag.className = "creatorPrereqBadge is-unmet";
        reqTag.textContent = prereq.reason;
        topLine.append(reqTag);
      } else if (feat.prerequisite) {
        const reqTag = document.createElement("span");
        reqTag.className = "creatorPrereqBadge is-met";
        reqTag.textContent = "Prereq met";
        topLine.append(reqTag);
      }

      const metaParts = [];
      const fMeta = creatorFeatChoiceMeta(feat, _creatorDraft);
      if (fMeta.abilityOptions.length === 1) metaParts.push(fMeta.abilityOptions[0] + " +1");
      else if (fMeta.abilityOptions.length > 1) metaParts.push("+1 " + (fMeta.abilityOptions.length === 6 ? "any ability" : fMeta.abilityOptions.join(" / ")));
      if (feat.source) metaParts.push(_crSource(feat.source));

      const metaEl = document.createElement("small");
      metaEl.className = "muted";
      metaEl.textContent = metaParts.join(" · ") || "Level 1 feat";
      inspectBtn.append(topLine, metaEl);

      inspectBtn.addEventListener("click", () => {
        openRuleElement({ kind: "feat", name: feat.name }, { trigger: inspectBtn, readOnly: true });
      });

      const selectBtn = document.createElement("button");
      selectBtn.type = "button";
      selectBtn.className = "pickerSelectBtn";
      selectBtn.setAttribute("aria-pressed", String(isSel));
      selectBtn.textContent = isSel ? "Selected" : "Select";
      if (!prereq.met && !isSel) {
        selectBtn.disabled = true;
        selectBtn.setAttribute("aria-label", "Select " + feat.name + " (Prerequisite unmet: " + prereq.reason + ")");
      }
      selectBtn.addEventListener("click", () => {
        if (selectCreatorBackgroundFeat(_creatorDraft, feat.name)) {
          rerenderStep4();
        }
      });

      row.append(inspectBtn, selectBtn);
      listEl.append(row);
    }
  };
  renderFeatList();

  // Selected Feat Description & Choice Controls
  const selFeat = _crFindFeat(bgState.featName);
  if (selFeat) {
    const fMeta = creatorFeatChoiceMeta(selFeat, _creatorDraft);
    const prevCard = document.createElement("div");
    prevCard.id = "creatorBgFeatPreview";
    prevCard.className = "creatorFeatPreviewCard";

    const pHead = document.createElement("div");
    pHead.className = "creatorSectionHead";
    const pTitle = document.createElement("strong");
    pTitle.textContent = selFeat.name;
    const pSrc = document.createElement("small");
    pSrc.className = "muted";
    pSrc.textContent = _crSource(selFeat.source || "Player's Handbook");
    pHead.append(pTitle, pSrc);
    prevCard.append(pHead);

    // Feat Ability Score Increase Choice (with live Step 3 score + cap-20 awareness)
    if (fMeta.abilityOptions.length === 1) {
      const abName = fMeta.abilityOptions[0];
      const capSt = creatorFeatAbilityCapStatus(_creatorDraft, abName);
      const abPill = document.createElement("span");
      abPill.className = "creatorFixedPill" + (capSt.atCap ? " is-overlap" : "");
      abPill.textContent = capSt.current !== null
        ? ("Feat ASI: " + abName + " +1 (" + capSt.current + " → " + capSt.next + (capSt.atCap ? ", cap 20" : "") + ")")
        : ("Feat ASI: " + abName + " +1");
      prevCard.append(abPill);
      if (capSt.atCap) {
        const capNote = document.createElement("p");
        capNote.id = "creatorBgFeatCapNote";
        capNote.className = "muted creatorSubHint";
        capNote.textContent = abName + " is already at the Level 1 maximum of 20 (feat +1 cannot raise a score above 20).";
        prevCard.append(capNote);
      }
    } else if (fMeta.needsAbilityChoice) {
      const abWrap = document.createElement("div");
      abWrap.className = "creatorTraitSpec";
      const abLbl = document.createElement("span");
      abLbl.className = "creatorChoiceLabel";
      abLbl.textContent = "Choose +1 Ability Score Increase (max 20):";
      const chips = document.createElement("div");
      chips.id = "creatorBgFeatAsiChips";
      chips.className = "pickerChips";
      for (const ab of fMeta.abilityOptions) {
        const isSel = bgState.featAbilityChoice === ab;
        const capSt = creatorFeatAbilityCapStatus(_creatorDraft, ab);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pickerChip" + (isSel ? " is-selected" : "") + (capSt.atCap ? " is-overlap" : "");
        btn.dataset.featAsi = ab;
        btn.setAttribute("aria-pressed", String(isSel));
        btn.textContent = capSt.current !== null
          ? (ab + " +1 (" + capSt.current + " → " + capSt.next + (capSt.atCap ? " cap" : "") + ")")
          : (ab + " +1");
        btn.addEventListener("click", () => {
          bgState.featAbilityChoice = ab;
          rerenderStep4();
        });
        chips.append(btn);
      }
      abWrap.append(abLbl, chips);
      if (bgState.featAbilityChoice) {
        const selCap = creatorFeatAbilityCapStatus(_creatorDraft, bgState.featAbilityChoice);
        if (selCap.atCap) {
          const capNote = document.createElement("p");
          capNote.id = "creatorBgFeatCapNote";
          capNote.className = "muted creatorSubHint";
          capNote.textContent = bgState.featAbilityChoice + " is already at the Level 1 maximum of 20 (feat +1 cannot raise a score above 20).";
          abWrap.append(capNote);
        }
      }
      prevCard.append(abWrap);
    }

    // Feat Non-Power Choice (e.g. Droid Class, Lightsaber Form, Tool, Weapon Category)
    if (fMeta.isPowerChoice) {
      const note = document.createElement("p");
      note.id = "creatorBgFeatPowerHandoff";
      note.className = "muted creatorSubHint";
      const visStep5 = creatorVisibleSteps(_creatorDraft).find(s => s.num === 5);
      const step5Disp = visStep5 ? visStep5.displayNum : creatorDisplayStepNumber(_creatorDraft, 5);
      const step5Title = visStep5 ? visStep5.title : creatorStep5DynamicLabels(creatorStep5Spec({ ..._creatorDraft, powersAndOptions: null })).title;
      note.textContent = "Starting powers granted by " + selFeat.name + " will be chosen in Step " + step5Disp + " (" + step5Title + ").";
      prevCard.append(note);
    } else if (fMeta.choiceCount > 0 && fMeta.choiceOptions.length > 0) {
      const chWrap = document.createElement("div");
      chWrap.className = "creatorTraitSpec";
      const chLbl = document.createElement("span");
      chLbl.className = "creatorChoiceLabel";
      chLbl.textContent = fMeta.choiceLabel + (fMeta.choiceCount > 1 ? " (" + (bgState.featMultiChoice || []).length + " / " + fMeta.choiceCount + ")" : "") + ":";
      chWrap.append(chLbl);

      const curBgFeatSel = fMeta.choiceCount === 1
        ? (bgState.featChoice ? [bgState.featChoice] : [])
        : (Array.isArray(bgState.featMultiChoice) ? bgState.featMultiChoice.filter(Boolean) : []);
      const featChoicePicker = _createCreatorChoicePicker({
        id: fMeta.choiceCount === 1 ? "creatorBgFeatChoiceSelect" : "",
        dataset: fMeta.choiceCount > 1 ? { featMultiPicker: selFeat.name } : null,
        ariaLabel: fMeta.choiceLabel,
        label: fMeta.choiceOptions.length > 14 ? fMeta.choiceLabel : "",
        options: fMeta.choiceOptions,
        selected: curBgFeatSel,
        count: fMeta.choiceCount,
        kind: fMeta.choiceKind || "",
        placeholder: "Search " + String(fMeta.choiceLabel || "options").toLowerCase() + "…",
        collapsible: fMeta.choiceOptions.length > 14,
        expandKey: "bgFeatChoice:" + selFeat.name,
        defaultExpanded: curBgFeatSel.length < fMeta.choiceCount,
        onChange: nextVal => {
          if (fMeta.choiceCount === 1) {
            bgState.featChoice = Array.isArray(nextVal) ? (nextVal[0] || "") : (nextVal || "");
          } else {
            bgState.featMultiChoice = Array.isArray(nextVal) ? nextVal.filter(Boolean) : (nextVal ? [nextVal] : []);
          }
          rerenderStep4();
        }
      });
      chWrap.append(featChoicePicker);
      prevCard.append(chWrap);
    }

    // Feat Description
    const featRulesText = _crInterp(selFeat.rules || selFeat.description || selFeat.text || "");
    const descWrap = document.createElement("div");
    descWrap.className = "creatorFeatureBody";
    if (featRulesText) {
      renderRules(descWrap, featRulesText);
    } else if (featRulesText) {
      renderFormattedRuleText(descWrap, featRulesText);
    } else {
      const p = document.createElement("p");
      p.className = "creatorTraitText";
      p.textContent = featRulesText || "See feat rules for details.";
      descWrap.append(p);
    }
    prevCard.append(descWrap);
    featBox.append(prevCard);
  }

  container.append(featBox);
}

function _renderEquipmentVsWealthSection(body, rerenderStep4) {
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  const bg = bgState.isCustom ? _crFindBackground(bgState.customEquipSourceBg) : _crFindBackground(bgState.name);
  const cls = _crFindClass(_creatorDraft.classL1?.name);

  const sec = document.createElement("section");
  sec.id = "creatorEquipmentModeBox";
  sec.className = "creatorSection";

  const head = document.createElement("div");
  head.className = "creatorSectionHead";
  const h3 = document.createElement("h3");
  h3.className = "creatorSectionTitle";
  h3.textContent = "Starting Equipment vs. Starting Wealth";
  const sub = document.createElement("span");
  sub.id = "creatorEquipmentModeSub";
  sub.className = "muted creatorMetaCount";
  const gearStepDisp = creatorDisplayStepNumber(_creatorDraft, 6) || 6;
  sub.textContent = "SW5e Chapters 4 & 5 · Finalized in Step " + gearStepDisp;
  head.append(h3, sub);
  sec.append(head);

  const panel = document.createElement("div");
  panel.className = "creatorAsiPanel";

  const modeBar = document.createElement("div");
  modeBar.className = "creatorModeGroup";
  modeBar.setAttribute("role", "radiogroup");
  modeBar.setAttribute("aria-label", "Starting gear method");

  const modes = [
    { id: "pack", label: "Starting Equipment Pack" },
    { id: "wealth", label: "Starting Wealth Variant (Credits)" }
  ];
  for (const m of modes) {
    const isSel = bgState.equipmentMode === m.id;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip" + (isSel ? " is-selected" : "");
    btn.dataset.equipMode = m.id;
    btn.setAttribute("aria-pressed", String(isSel));
    btn.textContent = m.label;
    btn.addEventListener("click", () => {
      if (bgState.equipmentMode !== m.id) {
        bgState.equipmentMode = m.id;
        rerenderStep4();
      }
    });
    modeBar.append(btn);
  }
  panel.append(modeBar);

  const preview = document.createElement("div");
  preview.id = "creatorEquipmentPreview";
  preview.className = "creatorEquipPreview";

  const wbStep4 = creatorStartingWealthBudget(_creatorDraft);
  if (bgState.equipmentMode === "pack") {
    const bgCard = document.createElement("div");
    bgCard.className = "creatorEquipBlock";
    const bgLbl = document.createElement("strong");
    bgLbl.textContent = bg ? (bg.name + " Equipment Package") : "Background Equipment Package";
    const bgTxt = document.createElement("p");
    bgTxt.className = "muted creatorSubHint";
    if (bg?.equipment) {
      renderFormattedRuleText(bgTxt, bg.equipment, { mode: "inline" });
    } else {
      bgTxt.textContent = bg?.equipment || "Select a background above to preview its starting equipment and credit pouch.";
    }
    bgCard.append(bgLbl, bgTxt);
    if (wbStep4.speciesBonus > 0) {
      const spBonusNote = document.createElement("p");
      spBonusNote.id = "creatorStep4SpeciesBonusNote";
      spBonusNote.className = "muted creatorSubHint";
      spBonusNote.textContent = "Species starting credit bonus: +" + wbStep4.speciesBonus.toLocaleString() + " cr stacked at Level " + wbStep4.level + ".";
      bgCard.append(spBonusNote);
    }

    const clsCard = document.createElement("div");
    clsCard.className = "creatorEquipBlock";
    const clsLbl = document.createElement("strong");
    clsLbl.textContent = cls ? (cls.name + " Starting Equipment") : "Class Starting Equipment";
    if (cls && Array.isArray(cls.equipmentLines) && cls.equipmentLines.length) {
      const ul = document.createElement("ul");
      ul.className = "creatorEquipList";
      for (const line of cls.equipmentLines) {
        const li = document.createElement("li");
        renderFormattedRuleText(li, line, { mode: "inline" });
        ul.append(li);
      }
      clsCard.append(clsLbl, ul);
    } else {
      const p = document.createElement("p");
      p.className = "muted creatorSubHint";
      p.textContent = "Select a Level 1 class in Step 2 to preview class starting equipment packs.";
      clsCard.append(clsLbl, p);
    }
    preview.append(bgCard, clsCard);
  } else {
    const wealthInfo = wbStep4.formula;
    const isAboveL1 = wbStep4.level > 1;
    const wCard = document.createElement("div");
    wCard.className = "creatorEquipBlock creatorFullSpan";
    const wHead = document.createElement("div");
    wHead.className = "creatorSectionHead";
    const wLbl = document.createElement("strong");
    wLbl.textContent = isAboveL1
      ? ("Level " + wbStep4.level + " Starting Wealth")
      : (cls
        ? (cls.name + " Starting Wealth: " + (wealthInfo ? wealthInfo.label : (cls.startingWealthVariant || "Class formula")))
        : "Starting Wealth Variant");
    wHead.append(wLbl);
    if (isAboveL1) {
      const rangeTag = document.createElement("span");
      rangeTag.className = "creatorBudgetPill is-active";
      rangeTag.textContent = "Default " + wbStep4.phbBase.toLocaleString() + " cr"
        + (wbStep4.speciesBonus > 0 ? (" + " + wbStep4.speciesBonus.toLocaleString() + " cr species bonus") : "");
      wHead.append(rangeTag);
    } else if (wealthInfo) {
      const rangeTag = document.createElement("span");
      rangeTag.className = "creatorBudgetPill is-active";
      rangeTag.textContent = "Range " + wealthInfo.min.toLocaleString() + "–" + wealthInfo.max.toLocaleString() + " cr (avg " + wealthInfo.avg.toLocaleString() + " cr)"
        + (wbStep4.speciesBonus > 0 ? (" + " + wbStep4.speciesBonus.toLocaleString() + " cr species bonus") : "");
      wHead.append(rangeTag);
    }
    wCard.append(wHead);

    const note = document.createElement("p");
    note.id = "creatorWealthStepNote";
    note.className = "muted creatorSubHint";
    const baseNote = isAboveL1
      ? ("Per SW5e Player's Handbook Chapter 5, characters starting above Level 1 default to Wealth by Level (" + wbStep4.phbBase.toLocaleString() + " cr at Level " + wbStep4.level + "), replacing class and background starting equipment packages. You will spend these credits on gear in Step " + gearStepDisp + ".")
      : ("Per SW5e Chapters 4 & 5, choosing Starting Wealth replaces both your class and background starting equipment packages. You will spend these credits on gear in Step " + gearStepDisp + ".");
    note.textContent = wbStep4.speciesBonus > 0
      ? (baseNote + " Your species adds +" + wbStep4.speciesBonus.toLocaleString() + " cr automatically (total budget " + wbStep4.budget.toLocaleString() + " cr).")
      : baseNote;
    wCard.append(note);

    const ctrlRow = document.createElement("div");
    ctrlRow.className = "creatorWealthRow";

    const crLabel = document.createElement("label");
    crLabel.className = "creatorWealthInputWrap";
    const crSpan = document.createElement("span");
    crSpan.className = "creatorChoiceLabel";
    crSpan.textContent = wbStep4.speciesBonus > 0 ? "Base Starting Credits (cr)" : "Starting Credits (cr)";
    const crInp = document.createElement("input");
    crInp.type = "number";
    crInp.id = "creatorWealthCreditsInput";
    crInp.className = "creatorScoreInput";
    crInp.min = "0";
    crInp.max = "100000000";
    crInp.step = "10";
    crInp.placeholder = isAboveL1 ? String(wbStep4.phbBase) : (wealthInfo ? String(wealthInfo.avg) : "1500");
    crInp.value = bgState.rolledWealthCredits !== null ? String(bgState.rolledWealthCredits) : "";
    crInp.addEventListener("change", () => {
      const n = Number.parseInt(crInp.value, 10);
      bgState.rolledWealthCredits = Number.isFinite(n) && n >= 0 ? n : null;
      bgState.rolledWealthDice = [];
      rerenderStep4();
    });
    crLabel.append(crSpan, crInp);
    ctrlRow.append(crLabel);

    if (!isAboveL1 && wealthInfo) {
      const rollBtn = document.createElement("button");
      rollBtn.type = "button";
      rollBtn.id = "creatorRollWealthBtn";
      rollBtn.className = "creatorActionBtn";
      rollBtn.textContent = "Roll " + wealthInfo.count + "d" + wealthInfo.die + " × " + wealthInfo.multiplier;
      rollBtn.addEventListener("click", () => {
        const res = rollStartingWealthCredits(cls);
        if (res) {
          bgState.rolledWealthCredits = res.total;
          bgState.rolledWealthDice = res.dice;
          rerenderStep4();
        }
      });
      const avgBtn = document.createElement("button");
      avgBtn.type = "button";
      avgBtn.id = "creatorAvgWealthBtn";
      avgBtn.className = "creatorActionBtn";
      avgBtn.textContent = "Use Average (" + wealthInfo.avg.toLocaleString() + " cr)";
      avgBtn.addEventListener("click", () => {
        bgState.rolledWealthCredits = wealthInfo.avg;
        bgState.rolledWealthDice = [];
        rerenderStep4();
      });
      ctrlRow.append(rollBtn, avgBtn);
    } else if (isAboveL1 && bgState.rolledWealthCredits !== null) {
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.id = "creatorResetLevelWealthBtn";
      resetBtn.className = "creatorActionBtn";
      resetBtn.textContent = "Use Level " + wbStep4.level + " Default (" + wbStep4.phbBase.toLocaleString() + " cr)";
      resetBtn.addEventListener("click", () => {
        bgState.rolledWealthCredits = null;
        bgState.rolledWealthDice = [];
        rerenderStep4();
      });
      ctrlRow.append(resetBtn);
    }
    wCard.append(ctrlRow);

    if (!isAboveL1 && bgState.rolledWealthDice.length && bgState.rolledWealthCredits !== null) {
      const log = document.createElement("div");
      log.id = "creatorWealthRollLog";
      log.className = "creatorRollLog";
      const mult = wealthInfo ? wealthInfo.multiplier : 100;
      log.textContent = "Rolled [" + bgState.rolledWealthDice.join(" + ") + "] × " + mult + " = " + bgState.rolledWealthCredits.toLocaleString() + " cr";
      wCard.append(log);
    }

    preview.append(wCard);
  }

  panel.append(preview);
  sec.append(panel);
  body.append(sec);
}


// ── Step 5: Starting Powers, Customizations & Combat Options ─────────────────

function _renderStep5PowersAndOptions(body) {
  const spec = creatorStep5Spec(_creatorDraft);
  const pState = _ensurePowersDraft(_creatorDraft);
  const rerenderStep5 = () => _rerenderCreatorStepPreservingState(_renderStep5PowersAndOptions);

  // Auto-Unlock Notification Banner
  if (pState.lastNotice) {
    const banner = document.createElement("div");
    banner.id = "creatorStep5Notice";
    banner.className = "creatorNoticeBanner";
    banner.setAttribute("role", "status");
    const msg = document.createElement("span");
    msg.textContent = pState.lastNotice;
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "creatorNoticeDismiss";
    dismiss.textContent = "Dismiss";
    dismiss.addEventListener("click", () => {
      pState.lastNotice = "";
      rerenderStep5();
    });
    banner.append(msg, dismiss);
    body.append(banner);
  }

  // Innate & Fixed Bonus Powers (Excluded from class known-power cap)
  const innateAll = [...spec.innateBonus.force, ...spec.innateBonus.tech];
  if (innateAll.length) {
    const bonusSec = document.createElement("section");
    bonusSec.id = "creatorInnateBonusSection";
    bonusSec.className = "creatorSection";
    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h3 = document.createElement("h3");
    h3.className = "creatorSectionTitle";
    h3.textContent = "Innate & Bonus Powers";
    const badge = document.createElement("span");
    badge.className = "creatorSkillCounter is-done";
    badge.textContent = innateAll.length + " bonus (doesn't count against cap)";
    head.append(h3, badge);
    bonusSec.append(head);

    const list = document.createElement("div");
    list.className = "creatorBonusGrid";
    for (const bp of innateAll) {
      const card = document.createElement("div");
      card.className = "creatorBonusRow";
      card.dataset.bonusPower = bp.name;
      const inspectBtn = document.createElement("button");
      inspectBtn.type = "button";
      inspectBtn.className = "creatorBonusMain rowTrigger";
      const nm = document.createElement("strong");
      nm.textContent = bp.name;
      const meta = document.createElement("small");
      meta.className = "muted";
      meta.textContent = [
        bp.type,
        bp.alignment || "",
        bp.level === 0 ? "At-will" : ("Level " + bp.level),
        bp.source,
        "Bonus (doesn't count)"
      ].filter(Boolean).join(" · ");
      inspectBtn.append(nm, meta);
      inspectBtn.addEventListener("click", () => {
        openRuleElement({ kind: "power", name: bp.name }, { trigger: inspectBtn, readOnly: true });
      });
      card.append(inspectBtn);
      list.append(card);
    }
    bonusSec.append(list);
    body.append(bonusSec);
  }

  // Clean Empty / Informational State when L1 build has no starting powers or combat options
  if (!spec.hasAnyChoices) {
    const emptySec = document.createElement("section");
    emptySec.id = "creatorStep5Empty";
    emptySec.className = "creatorStubCard";
    const disp5 = creatorDisplayStepNumber(_creatorDraft, 5);
    const disp6 = creatorDisplayStepNumber(_creatorDraft, 6);
    const badge = document.createElement("span");
    badge.className = "slotActiveBadge";
    badge.textContent = "Step " + disp5 + " Complete";
    const h3 = document.createElement("h3");
    h3.textContent = innateAll.length ? "No Additional Choices Required" : "No Starting Powers or Combat Options Required";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = innateAll.length
      ? ("Your innate bonus powers are already included above and do not count against known-power caps. Continue directly to Step " + disp6 + " (Gear & Review).")
      : (spec.className
          ? ("Your Level 1 " + spec.className + " build has no starting powers, customizations, or combat options to choose at Level 1. You can continue directly to Step " + disp6 + " (Gear & Review).")
          : "Select a Level 1 class in Step 2 to see any starting powers, customizations, or combat options.");
    emptySec.append(badge, h3, p);
    body.append(emptySec);
    return;
  }

  // Helper to render a Power Picker Section (Class Force, Class Tech, or Bonus Feat Powers)
  const renderPowerSection = ({ id, title, bucket, powerType, cap, maxLevel, bonusCount, showAlignFilter, queryVal, setQuery, alignVal, setAlign, levelVal, setLevel, availOnly, setAvailOnly }) => {
    const listProp = bucket === "tech" ? "techPowers" : (bucket === "feat" ? "featPowers" : "forcePowers");
    const picked = pState[listProp];
    const sec = document.createElement("section");
    sec.id = id;
    sec.className = "creatorSection";

    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h3 = document.createElement("h3");
    h3.className = "creatorSectionTitle";
    h3.textContent = title;
    const counter = document.createElement("span");
    counter.id = id + "Counter";
    counter.className = "creatorSkillCounter" + (picked.length === cap ? " is-done" : (picked.length > cap ? " is-over" : ""));
    const bonusSuffix = bonusCount > 0 ? (" (+" + bonusCount + " bonus)") : "";
    counter.textContent = picked.length + " / " + cap + " known" + bonusSuffix + " · Max L" + maxLevel;
    head.append(h3, counter);
    sec.append(head);

    if (bucket === "feat") {
      const hint = document.createElement("p");
      hint.className = "muted creatorSubHint";
      hint.textContent = "Bonus powers from " + (spec.featPowerGrant?.featName || "Background Feat") + " — excluded from class known-power caps.";
      sec.append(hint);
    }

    // Selected Chips Strip
    const selWrap = document.createElement("div");
    selWrap.id = id + "Selected";
    selWrap.className = "creatorSelectedChips" + (picked.length ? "" : " is-empty");
    if (picked.length) {
      for (const nm of picked) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "pickerChip is-selected";
        chip.dataset.removePower = nm;
        chip.setAttribute("aria-label", "Remove " + nm);
        chip.append(document.createTextNode(nm), createDialogCloseIcon());
        chip.addEventListener("click", () => {
          toggleCreatorPower(_creatorDraft, nm, bucket);
          rerenderStep5();
        });
        selWrap.append(chip);
      }
    } else {
      const emptySel = document.createElement("span");
      emptySel.className = "muted creatorSubHint";
      emptySel.textContent = "No " + powerType.toLowerCase() + " powers selected yet.";
      selWrap.append(emptySel);
    }
    sec.append(selWrap);

    // Filter Toolbar
    const toolbar = document.createElement("div");
    toolbar.className = "creatorPowerToolbar";

    const search = document.createElement("input");
    search.type = "search";
    search.id = id + "Search";
    search.className = "creatorInlineSearch";
    search.placeholder = "Search " + powerType + " powers by name or effect";
    search.setAttribute("aria-label", "Search " + powerType + " powers");
    search.value = queryVal;
    toolbar.append(search);

    if (showAlignFilter) {
      const alignGroup = document.createElement("div");
      alignGroup.className = "pickerChips";
      alignGroup.setAttribute("role", "radiogroup");
      alignGroup.setAttribute("aria-label", "Force alignment filter");
      for (const al of ["all", "Light", "Dark", "Universal"]) {
        const isSel = alignVal === al;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pickerChip" + (isSel ? " is-selected" : "");
        btn.dataset.alignFilter = al;
        btn.setAttribute("aria-pressed", String(isSel));
        btn.textContent = al === "all" ? "All Alignments" : al;
        btn.addEventListener("click", () => {
          alignVal = al;
          setAlign(al);
          renderList();
          for (const b of alignGroup.querySelectorAll("button")) {
            const on = b.dataset.alignFilter === al;
            b.classList.toggle("is-selected", on);
            b.setAttribute("aria-pressed", String(on));
          }
        });
        alignGroup.append(btn);
      }
      toolbar.append(alignGroup);
    }

    if (maxLevel >= 1) {
      if (levelVal !== "all" && Number(levelVal) > maxLevel) {
        levelVal = "all";
        setLevel("all");
      }
      const lvlGroup = document.createElement("div");
      lvlGroup.className = "pickerChips";
      lvlGroup.setAttribute("role", "radiogroup");
      lvlGroup.setAttribute("aria-label", powerType + " power level filter");
      const levelChoices = [["all", "All Levels"], ["0", "At-will"]];
      for (let l = 1; l <= maxLevel; l++) {
        levelChoices.push([String(l), maxLevel <= 2 ? ("Level " + l) : ("L" + l)]);
      }
      for (const [lv, lbl] of levelChoices) {
        const isSel = levelVal === lv;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pickerChip" + (isSel ? " is-selected" : "");
        btn.dataset.levelFilter = lv;
        btn.setAttribute("aria-pressed", String(isSel));
        btn.textContent = lbl;
        btn.addEventListener("click", () => {
          levelVal = lv;
          setLevel(lv);
          renderList();
          for (const b of lvlGroup.querySelectorAll("button")) {
            const on = b.dataset.levelFilter === lv;
            b.classList.toggle("is-selected", on);
            b.setAttribute("aria-pressed", String(on));
          }
        });
        lvlGroup.append(btn);
      }
      toolbar.append(lvlGroup);
    }

    if (setAvailOnly) {
      const avBtn = document.createElement("button");
      avBtn.type = "button";
      avBtn.className = "pickerChip" + (availOnly ? " is-selected" : "");
      avBtn.setAttribute("aria-pressed", String(availOnly));
      avBtn.textContent = "Available only";
      avBtn.addEventListener("click", () => {
        const next = !availOnly;
        availOnly = next;
        setAvailOnly(next);
        avBtn.classList.toggle("is-selected", next);
        avBtn.setAttribute("aria-pressed", String(next));
        renderList();
      });
      toolbar.append(avBtn);
    }

    sec.append(toolbar);

    const listEl = document.createElement("div");
    listEl.id = id + "List";
    listEl.className = "creatorPowerList";
    listEl.setAttribute("role", "listbox");
    listEl.setAttribute("aria-label", title);
    sec.append(listEl);

    const renderList = () => {
      listEl.replaceChildren();
      const q = _crNorm(search.value);
      const curAlign = showAlignFilter ? alignVal : "all";
      const curLvl = maxLevel >= 1 ? levelVal : "0";
      const innateSet = spec.innateBonus.allNames;
      const otherPickedSet = new Set(
        (bucket === "feat" ? [...pState.forcePowers, ...pState.techPowers] : pState.featPowers).map(_crNorm)
      );

      const candidates = _crPowerCatalog().filter(p => {
        if (_crNorm(p.type) !== _crNorm(powerType)) return false;
        if ((p.level || 0) > maxLevel) return false;
        if (curAlign !== "all" && p.alignment !== curAlign) return false;
        if (curLvl !== "all" && String(p.level || 0) !== curLvl) return false;
        if (q) {
          const hay = _crNorm(p.name + " " + (p.alignment || "") + " " + (p.prerequisite || "") + " " + (p.castingPeriodText || "") + " " + (p.description || ""));
          if (!hay.includes(q)) return false;
        }
        return true;
      }).map(p => {
        const normP = _crNorm(p.name);
        const inBucket = picked.some(x => _crNorm(x) === normP);
        const isInnateOwned = innateSet.has(normP);
        const isOtherBucketOwned = otherPickedSet.has(normP);
        const isBonusOwned = isInnateOwned || isOtherBucketOwned;
        const evalRes = inBucket || isBonusOwned ? null : evaluateCreatorPowerChoice(_creatorDraft, p.name, bucket);
        return { p, inBucket, isBonusOwned, isInnateOwned, isOtherBucketOwned, evalRes };
      }).filter(item => {
        if (!availOnly) return true;
        return item.inBucket || item.isBonusOwned || Boolean(item.evalRes?.canSelect);
      });

      candidates.sort((a, b) => {
        const rank = x => x.inBucket ? 0 : (x.evalRes?.metDirectly ? 1 : (x.evalRes?.canAutoUnlock ? 2 : (x.isBonusOwned ? 3 : 4)));
        return rank(a) - rank(b) || (a.p.level || 0) - (b.p.level || 0) || a.p.name.localeCompare(b.p.name);
      });

      if (!candidates.length) {
        const empty = document.createElement("p");
        empty.className = "muted creatorEmpty";
        empty.textContent = "No matching " + powerType.toLowerCase() + " powers found.";
        listEl.append(empty);
        return;
      }

      for (const { p, inBucket, isBonusOwned, isInnateOwned, evalRes } of candidates) {
        const canAuto = Boolean(evalRes?.canAutoUnlock);
        const locked = !inBucket && !isBonusOwned && !evalRes?.canSelect;
        const row = document.createElement("div");
        row.className = "creatorPickRow creatorPowerRow" +
          (inBucket ? " is-selected" : "") +
          (canAuto ? " is-auto-unlock" : "") +
          (locked ? " is-locked" : "");
        row.dataset.power = p.name;

        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "creatorPickMain rowTrigger";

        const topLine = document.createElement("div");
        topLine.className = "creatorFeatTitleLine";
        const nameEl = document.createElement("strong");
        nameEl.textContent = p.name;
        topLine.append(nameEl);

        if (isBonusOwned) {
          const bTag = document.createElement("span");
          bTag.className = "creatorPrereqBadge is-met";
          bTag.textContent = (isInnateOwned || bucket !== "feat") ? "Bonus (known)" : "Already selected";
          topLine.append(bTag);
        } else if (canAuto) {
          const aTag = document.createElement("span");
          aTag.className = "creatorPrereqBadge is-auto";
          aTag.textContent = "Auto-unlocks " + evalRes.missingPrereqs.join(" → ") + " (+" + evalRes.totalCost + ")";
          topLine.append(aTag);
        } else if (locked && evalRes?.reason) {
          const lTag = document.createElement("span");
          lTag.className = "creatorPrereqBadge is-unmet";
          lTag.textContent = evalRes.reason;
          topLine.append(lTag);
        }

        const meta = document.createElement("small");
        meta.className = "muted";
        meta.textContent = [
          p.level === 0 ? "At-will" : ("Level " + p.level),
          p.alignment || "",
          p.castingPeriodText || "",
          p.prerequisite ? ("Prereq: " + p.prerequisite) : ""
        ].filter(Boolean).join(" · ");

        inspectBtn.append(topLine, meta);
        inspectBtn.addEventListener("click", () => {
          openRuleElement({ kind: "power", name: p.name }, { trigger: inspectBtn, readOnly: true });
        });

        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = "pickerSelectBtn";
        selectBtn.setAttribute("aria-pressed", String(inBucket));
        selectBtn.textContent = isBonusOwned ? "Bonus" : (inBucket ? "Selected" : "Select");
        if (locked || isBonusOwned) {
          selectBtn.disabled = true;
          const lockedReason = isInnateOwned
            ? "Already known as an innate bonus power"
            : (isBonusOwned ? (bucket === "feat" ? "Already selected as a class power" : "Already known as a bonus feat power") : (evalRes?.reason || "Prerequisite unmet"));
          selectBtn.setAttribute("aria-label", p.name + " (" + lockedReason + ")");
        }
        selectBtn.addEventListener("click", () => {
          const res = toggleCreatorPower(_creatorDraft, p.name, bucket);
          if (res.ok) rerenderStep5();
        });

        row.append(inspectBtn, selectBtn);
        listEl.append(row);
      }
    };

    search.addEventListener("input", () => {
      setQuery(search.value);
      renderList();
    });
    renderList();
    body.append(sec);
  };

  // 1. Class Force Powers (Level 1)
  if (spec.forceClassCap > 0) {
    renderPowerSection({
      id: "creatorForcePowerSection",
      title: "Starting Force Powers (" + spec.className + ")",
      bucket: "force",
      powerType: "Force",
      cap: spec.forceClassCap,
      maxLevel: isCreatorPrerequisitesDisabled(_creatorDraft) ? 9 : spec.forceMaxLevel,
      bonusCount: spec.innateBonus.force.length,
      showAlignFilter: true,
      queryVal: _creatorForcePowerQuery,
      setQuery: v => { _creatorForcePowerQuery = v; },
      alignVal: _creatorForcePowerAlign,
      setAlign: v => { _creatorForcePowerAlign = v; },
      levelVal: _creatorForcePowerLevel,
      setLevel: v => { _creatorForcePowerLevel = v; },
      availOnly: _creatorForceAvailOnly,
      setAvailOnly: v => { _creatorForceAvailOnly = v; }
    });
  }

  // 2. Class Tech Powers (Level 1)
  if (spec.techClassCap > 0) {
    renderPowerSection({
      id: "creatorTechPowerSection",
      title: "Starting Tech Powers (" + spec.className + ")",
      bucket: "tech",
      powerType: "Tech",
      cap: spec.techClassCap,
      maxLevel: isCreatorPrerequisitesDisabled(_creatorDraft) ? 9 : spec.techMaxLevel,
      bonusCount: spec.innateBonus.tech.length,
      showAlignFilter: false,
      queryVal: _creatorTechPowerQuery,
      setQuery: v => { _creatorTechPowerQuery = v; },
      alignVal: "all",
      setAlign: () => {},
      levelVal: _creatorTechPowerLevel,
      setLevel: v => { _creatorTechPowerLevel = v; },
      availOnly: false,
      setAvailOnly: null
    });
  }

  // 3. Background Feat Bonus Powers (Force-Sensitive, Tech Dabbler)
  if (spec.featPowerGrant && spec.featPowerGrant.count > 0) {
    renderPowerSection({
      id: "creatorFeatPowerSection",
      title: spec.featPowerGrant.label,
      bucket: "feat",
      powerType: spec.featPowerGrant.powerType,
      cap: spec.featPowerGrant.count,
      maxLevel: isCreatorPrerequisitesDisabled(_creatorDraft) ? 9 : spec.featPowerGrant.maxLevel,
      bonusCount: 0,
      showAlignFilter: spec.featPowerGrant.powerType === "Force",
      queryVal: _creatorFeatPowerQuery,
      setQuery: v => { _creatorFeatPowerQuery = v; },
      alignVal: _creatorFeatPowerAlign,
      setAlign: v => { _creatorFeatPowerAlign = v; },
      levelVal: "0",
      setLevel: () => {},
      availOnly: false,
      setAvailOnly: null
    });
  }

  // Helper to render nested choice cards for choice-bearing class options & follow-up combat options
  const renderNestedChoicesBlock = (entries, { idPrefix, isCombat = false } = {}) => {
    if (!Array.isArray(entries) || !entries.length) return null;
    const allSkillNorms = new Set((typeof _crAllSkillsList === "function" ? _crAllSkillsList() : Object.keys(typeof skills !== "undefined" ? skills : {})).map(_crNorm));
    const wrap = document.createElement("div");
    wrap.className = "creatorNestedChoicesWrap";
    wrap.id = idPrefix + "NestedChoices";
    for (const item of entries) {
      const card = document.createElement("div");
      card.className = "creatorNestedChoiceCard" + (item.isComplete ? " is-complete" : " is-pending");
      card.dataset.nestedChoiceFor = item.optionName;
      if (isCombat) card.dataset.nestedChoiceKey = item.storageKey;

      const cardHead = document.createElement("div");
      cardHead.className = "creatorNestedChoiceHead";
      const titleWrap = document.createElement("div");
      titleWrap.className = "creatorNestedChoiceTitle";
      const strong = document.createElement("strong");
      strong.textContent = item.optionName + " — " + (item.spec?.label || "Choice");
      titleWrap.append(strong);
      if (item.contextNote) {
        const note = document.createElement("small");
        note.className = "muted";
        note.textContent = item.contextNote;
        titleWrap.append(note);
      }
      const status = document.createElement("span");
      status.className = "creatorSkillCounter creatorNestedChoiceStatus" + (item.isComplete ? " is-done" : "");
      status.textContent = item.picks.length + " / " + item.count + (item.isComplete ? " selected" : " required");
      cardHead.append(titleWrap, status);
      card.append(cardHead);

      if (!item.pool.length) {
        const emptyHint = document.createElement("p");
        emptyHint.className = "muted creatorSubHint";
        emptyHint.textContent = item.spec?.kind === "knownManeuvers"
          ? "Select at least one maneuver above before choosing your free d4 maneuver."
          : "No eligible options available for this choice yet.";
        card.append(emptyHint);
        wrap.append(card);
        continue;
      }

      const maxSkills = Number.isFinite(Number(item.maxSkills)) ? Number(item.maxSkills) : null;
      const pickedSkillCount = maxSkills !== null ? item.picks.filter(v => allSkillNorms.has(_crNorm(v))).length : 0;
      const expandKey = (isCombat ? "step5:combat:" + item.storageKey : "step5:classOpt:" + item.optionName);
      const picker = _createCreatorChoicePicker({
        ariaLabel: item.optionName + " — " + (item.spec?.label || "Choice"),
        label: "", 
        options: item.pool,
        selected: item.picks,
        count: item.count,
        kind: item.spec?.kind || "",
        placeholder: "Search " + (item.spec?.label || "options").toLowerCase() + "…",
        collapsible: true,
        expandKey,
        defaultExpanded: !item.isComplete,
        allowClear: true,
        clearLabel: "Choose " + (item.spec?.label || "an option").toLowerCase(),
        isDisabled: maxSkills !== null
          ? (opt => {
              const alreadyPicked = item.picks.some(v => _crNorm(v) === _crNorm(opt));
              if (alreadyPicked) return false;
              if (pickedSkillCount >= maxSkills && allSkillNorms.has(_crNorm(opt))) {
                return "At most " + maxSkills + " skill allowed; choose a tool for remaining slot";
              }
              return false;
            })
          : null,
        onChange: nextVal => {
          const arr = Array.isArray(nextVal) ? nextVal : (nextVal ? [nextVal] : []);
          if (isCombat) {
            setCreatorCombatOptionChoices(_creatorDraft, item.storageKey, arr);
          } else {
            setCreatorClassOptionChoices(_creatorDraft, item.optionName, arr);
          }
          rerenderStep5();
        }
      });
      card.append(picker);
      wrap.append(card);
    }
    return wrap;
  };

  const nestedClassChoicesAll = creatorStep5NestedClassOptionSpecs(_creatorDraft);
  const nestedCombatChoicesAll = creatorStep5NestedCombatOptionSpecs(_creatorDraft);
  const renderedCombatNestedKeys = new Set();

  // Helper to render Combat Option / Customization sections
  const renderOptionSection = ({ id, title, kind, catalog, listProp, cap, ruleKind, nestedEntries = null, nestedIsCombat = false }) => {
    const picked = pState[listProp];
    const sec = document.createElement("section");
    sec.id = id;
    sec.className = "creatorSection";

    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h3 = document.createElement("h3");
    h3.className = "creatorSectionTitle";
    h3.textContent = title;
    const counter = document.createElement("span");
    counter.id = id + "Counter";
    counter.className = "creatorSkillCounter" + (picked.length === cap ? " is-done" : (picked.length > cap ? " is-over" : ""));
    counter.textContent = picked.length + " / " + cap + " selected";
    head.append(h3, counter);
    sec.append(head);

    if (Array.isArray(nestedEntries) && nestedEntries.length) {
      const nestedEl = renderNestedChoicesBlock(nestedEntries, { idPrefix: id, isCombat: nestedIsCombat });
      if (nestedEl) sec.append(nestedEl);
    }

    const search = document.createElement("input");
    search.type = "search";
    search.id = id + "Search";
    search.className = "creatorInlineSearch";
    search.placeholder = "Filter " + title.toLowerCase();
    search.setAttribute("aria-label", "Filter " + title);
    search.value = _creatorOptionQueries[kind] || "";
    sec.append(search);

    const listEl = document.createElement("div");
    listEl.id = id + "List";
    listEl.className = "creatorPowerList";
    listEl.setAttribute("role", "listbox");
    listEl.setAttribute("aria-label", title);
    sec.append(listEl);

    const renderList = () => {
      listEl.replaceChildren();
      const q = _crNorm(search.value);
      const items = catalog.filter(entry => {
        if (q && !_crNorm(entry.name + " " + (entry.type || "") + " " + (entry.prerequisite || "") + " " + (entry.description || "")).includes(q)) {
          return false;
        }
        return true;
      }).map(entry => {
        const isSel = picked.some(x => _crNorm(x) === _crNorm(entry.name));
        const evalRes = isSel ? null : evaluateCreatorCombatOption(_creatorDraft, kind, entry.name);
        return { entry, isSel, evalRes };
      });

      items.sort((a, b) => {
        const rank = x => x.isSel ? 0 : (x.evalRes?.metDirectly ? 1 : (x.evalRes?.canAutoUnlock ? 2 : 3));
        return rank(a) - rank(b) || a.entry.name.localeCompare(b.entry.name);
      });

      if (!items.length) {
        const empty = document.createElement("p");
        empty.className = "muted creatorEmpty";
        empty.textContent = "No matching options found.";
        listEl.append(empty);
        return;
      }

      for (const { entry, isSel, evalRes } of items) {
        const canAuto = Boolean(evalRes?.canAutoUnlock);
        const locked = !isSel && !evalRes?.canSelect;
        const row = document.createElement("div");
        row.className = "creatorPickRow creatorPowerRow" +
          (isSel ? " is-selected" : "") +
          (canAuto ? " is-auto-unlock" : "") +
          (locked ? " is-locked" : "");
        row.dataset.option = entry.name;

        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "creatorPickMain rowTrigger";

        const topLine = document.createElement("div");
        topLine.className = "creatorFeatTitleLine";
        const nm = document.createElement("strong");
        nm.textContent = entry.name;
        topLine.append(nm);
        if (canAuto) {
          const aTag = document.createElement("span");
          aTag.className = "creatorPrereqBadge is-auto";
          aTag.textContent = "Auto-unlocks " + evalRes.missingPrereqs.join(" → ") + " (+" + evalRes.totalCost + ")";
          topLine.append(aTag);
        } else if (locked && evalRes?.reason) {
          const lTag = document.createElement("span");
          lTag.className = "creatorPrereqBadge is-unmet";
          lTag.textContent = evalRes.reason;
          topLine.append(lTag);
        }

        const meta = document.createElement("small");
        meta.className = "muted";
        meta.textContent = [
          entry.type || "",
          entry.prerequisite ? ("Prereq: " + entry.prerequisite) : "",
          entry.source ? _crSource(entry.source) : ""
        ].filter(Boolean).join(" · ");

        inspectBtn.append(topLine, meta);
        inspectBtn.addEventListener("click", () => {
          openRuleElement({ kind: ruleKind, name: entry.name }, { trigger: inspectBtn, readOnly: true });
        });

        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = "pickerSelectBtn";
        selectBtn.setAttribute("aria-pressed", String(isSel));
        selectBtn.textContent = isSel ? "Selected" : "Select";
        if (locked) {
          selectBtn.disabled = true;
          selectBtn.setAttribute("aria-label", "Select " + entry.name + " (" + (evalRes?.reason || "Prerequisite unmet") + ")");
        }
        selectBtn.addEventListener("click", () => {
          const res = toggleCreatorCombatOption(_creatorDraft, kind, entry.name);
          if (res.ok) rerenderStep5();
        });

        row.append(inspectBtn, selectBtn);
        listEl.append(row);
      }
    };

    search.addEventListener("input", () => {
      _creatorOptionQueries[kind] = search.value;
      renderList();
    });
    renderList();
    body.append(sec);
  };

  if (spec.fightingStyleCap > 0) {
    const styleSet = new Set((pState.fightingStyles || []).map(_crNorm));
    const styleNested = nestedCombatChoicesAll.filter(it => styleSet.has(_crNorm(it.optionName)));
    styleNested.forEach(it => renderedCombatNestedKeys.add(it.storageKey));
    renderOptionSection({
      id: "creatorFightingStyleSection",
      title: (creatorIsMultiLevel(_creatorDraft) ? "Fighting Style" : "Starting Fighting Style") + (spec.fightingStyleCap > 1 ? "s" : ""),
      kind: "fightingStyle",
      catalog: _crFightingStylesCatalog(),
      listProp: "fightingStyles",
      cap: spec.fightingStyleCap,
      ruleKind: "fightingStyle",
      nestedEntries: styleNested,
      nestedIsCombat: true
    });
  }

  if (spec.fightingMasteryCap > 0) {
    const masterySet = new Set((pState.fightingMasteries || []).map(_crNorm));
    const masteryNested = nestedCombatChoicesAll.filter(it => masterySet.has(_crNorm(it.optionName)));
    masteryNested.forEach(it => renderedCombatNestedKeys.add(it.storageKey));
    renderOptionSection({
      id: "creatorFightingMasterySection",
      title: "Fighting Master" + (spec.fightingMasteryCap > 1 ? "ies" : "y"),
      kind: "fightingMastery",
      catalog: _crFightingMasteriesCatalog(),
      listProp: "fightingMasteries",
      cap: spec.fightingMasteryCap,
      ruleKind: "fightingMastery",
      nestedEntries: masteryNested,
      nestedIsCombat: true
    });
  }

  if (spec.lightsaberFormCap > 0) {
    renderOptionSection({
      id: "creatorLightsaberFormSection",
      title: "Starting Lightsaber Form" + (spec.lightsaberFormCap > 1 ? "s" : ""),
      kind: "lightsaberForm",
      catalog: _crLightsaberFormsCatalog(),
      listProp: "lightsaberForms",
      cap: spec.lightsaberFormCap,
      ruleKind: "lightsaberForm"
    });
  }

  if (spec.maneuverCap > 0) {
    renderOptionSection({
      id: "creatorManeuverSection",
      title: "Starting Maneuver" + (spec.maneuverCap > 1 ? "s" : ""),
      kind: "maneuver",
      catalog: _crManeuversCatalog(),
      listProp: "maneuvers",
      cap: spec.maneuverCap,
      ruleKind: "maneuver"
    });
  }

  const optSpecs = Array.isArray(spec.classOptionSpecs) && spec.classOptionSpecs.length
    ? spec.classOptionSpecs
    : (spec.classOptionSpec && spec.classOptionSpec.cap > 0 ? [spec.classOptionSpec] : []);
  optSpecs.forEach((oSpec, oIdx) => {
    if (!oSpec || !(oSpec.cap > 0)) return;
    const poolOpts = _crClassOptionsCatalog().filter(o => _crNorm(o.className) === _crNorm(oSpec.className));
    const secId = oIdx === 0 ? "creatorClassOptionSection" : ("creatorClassOptionSection_" + oIdx);
    const titlePrefix = creatorIsMultiLevel(_creatorDraft) ? (_crNorm(oSpec.poolName).startsWith(_crNorm(oSpec.className)) ? "" : (oSpec.className + " ")) : "Starting ";
    const poolOptNames = new Set(poolOpts.map(o => _crNorm(o.name)));
    const poolNested = nestedClassChoicesAll.filter(it => poolOptNames.has(_crNorm(it.optionName)));
    if (optSpecs.length === 1) {
      renderOptionSection({
        id: secId,
        title: titlePrefix + oSpec.poolName,
        kind: "classOption",
        catalog: poolOpts,
        listProp: "classOptions",
        cap: oSpec.cap,
        ruleKind: "classOption",
        nestedEntries: poolNested,
        nestedIsCombat: false
      });
    } else {
      // Multi-class customization pool section
      const poolNames = poolOptNames;
      const pickedHere = pState.classOptions.filter(nm => poolNames.has(_crNorm(nm)));
      const sec = document.createElement("section");
      sec.id = secId;
      sec.className = "creatorSection";
      const head = document.createElement("div");
      head.className = "creatorSectionHead";
      const h3 = document.createElement("h3");
      h3.className = "creatorSectionTitle";
      h3.textContent = oSpec.className + " " + oSpec.poolName;
      const counter = document.createElement("span");
      counter.className = "creatorSkillCounter" + (pickedHere.length === oSpec.cap ? " is-done" : (pickedHere.length > oSpec.cap ? " is-over" : ""));
      counter.textContent = pickedHere.length + " / " + oSpec.cap + " selected";
      head.append(h3, counter);
      sec.append(head);
      if (poolNested.length) {
        const nestedEl = renderNestedChoicesBlock(poolNested, { idPrefix: secId, isCombat: false });
        if (nestedEl) sec.append(nestedEl);
      }

      const listEl = document.createElement("div");
      listEl.className = "creatorPowerList";
      for (const entry of poolOpts) {
        const isSel = pickedHere.some(n => _crNorm(n) === _crNorm(entry.name));
        const ev = isSel ? { canSelect: true } : evaluateCreatorCombatOption(_creatorDraft, "classOption", entry.name, { className: oSpec.className });
        const row = document.createElement("div");
        row.className = "creatorPickRow" + (isSel ? " is-selected" : (!ev.canSelect ? " is-locked" : ""));
        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        inspectBtn.className = "creatorPickMain rowTrigger";
        const nm = document.createElement("strong");
        nm.textContent = entry.name;
        const meta = document.createElement("small");
        meta.className = "muted";
        meta.textContent = entry.prerequisite ? ("Prerequisite: " + entry.prerequisite) : _crSource(entry.source || "Player's Handbook");
        inspectBtn.append(nm, meta);
        inspectBtn.addEventListener("click", () => {
          openRuleElement({ kind: "classOption", name: entry.name }, { trigger: inspectBtn, readOnly: true });
        });
        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = "pickerSelectBtn";
        selectBtn.setAttribute("aria-pressed", String(isSel));
        selectBtn.textContent = isSel ? "Selected" : "Select";
        selectBtn.disabled = !isSel && !ev.canSelect;
        row.append(inspectBtn, selectBtn);
        if (selectBtn.disabled && ev.reason) {
          selectBtn.setAttribute("aria-label", "Select " + entry.name + " (" + ev.reason + ")");
          appendDisabledReasonPill(row, ev.reason, { before: selectBtn });
        }
        selectBtn.addEventListener("click", () => {
          const res = toggleCreatorCombatOption(_creatorDraft, "classOption", entry.name, { className: oSpec.className });
          if (res.ok) rerenderStep5();
        });
        listEl.append(row);
      }
      sec.append(listEl);
      body.append(sec);
    }
  });

  // Follow-up Combat Option Choices from nested grants (e.g. Fighter's Exploit -> Disruption Style, or Step 4 feat grants)
  const remainingCombatNested = nestedCombatChoicesAll.filter(it => !renderedCombatNestedKeys.has(it.storageKey));
  if (remainingCombatNested.length) {
    const fcSec = document.createElement("section");
    fcSec.id = "creatorCombatOptionFollowUpSection";
    fcSec.className = "creatorSection";
    const fcHead = document.createElement("div");
    fcHead.className = "creatorSectionHead";
    const fcH = document.createElement("h3");
    fcH.className = "creatorSectionTitle";
    fcH.textContent = "Granted Combat Option Choices";
    fcHead.append(fcH);
    fcSec.append(fcHead);
    const nestedEl = renderNestedChoicesBlock(remainingCombatNested, { idPrefix: "creatorCombatOptionFollowUp", isCombat: true });
    if (nestedEl) fcSec.append(nestedEl);
    body.append(fcSec);
  }

  // Class Feature Choices (Force Affinity, Channel the Force, L20 Capstones)
  if (Array.isArray(spec.classFeatureChoices) && spec.classFeatureChoices.length) {
    const prog = _ensureProgressionDraft(_creatorDraft);
    const cfSec = document.createElement("section");
    cfSec.id = "creatorClassFeatureChoicesSection";
    cfSec.className = "creatorSection";
    const cfHead = document.createElement("div");
    cfHead.className = "creatorSectionHead";
    const cfH = document.createElement("h3");
    cfH.className = "creatorSectionTitle";
    cfH.textContent = "Class Feature Choices";
    cfHead.append(cfH);
    cfSec.append(cfHead);

    for (const cf of spec.classFeatureChoices) {
      const box = document.createElement("div");
      box.className = "creatorSubBox";
      box.dataset.classFeatureChoice = cf.field;
      const h5 = document.createElement("h5");
      h5.textContent = cf.title;
      const hint = document.createElement("p");
      hint.className = "muted creatorSubHint";
      hint.textContent = cf.detail;
      const hasSkillCf = cf.options.some(o => Boolean(skillMetadata(o)));
      const chips = document.createElement("div");
      chips.className = hasSkillCf ? "directChips has-summaries" : "pickerChips";
      const curVal = prog.classChoices[cf.field] || "";
      for (const opt of cf.options) {
        const isSel = curVal === opt;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pickerChip" + (isSel ? " is-selected" : "");
        btn.dataset.choiceValue = opt;
        btn.setAttribute("aria-pressed", String(isSel));
        const subTxt = hasSkillCf ? skillSummaryLine(opt) : "";
        if (subTxt) {
          const lbl = document.createElement("span");
          lbl.className = "pickerChipLabel";
          lbl.textContent = opt;
          const sub = document.createElement("span");
          sub.className = "pickerRowSub";
          sub.textContent = subTxt;
          btn.append(lbl, sub);
        } else {
          btn.textContent = opt;
        }
        btn.addEventListener("click", () => {
          prog.classChoices[cf.field] = opt;
          rerenderStep5();
        });
        chips.append(btn);
      }
      box.append(h5, hint, chips);
      cfSec.append(box);
    }
    body.append(cfSec);
  }

  if (spec.skillExpertiseCap > 0) {
    const profSkills = [...creatorDraftProficientSkills(_creatorDraft)].sort((a, b) => a.localeCompare(b));
    const eligTools = creatorDraftExpertiseEligibleTools(_creatorDraft);
    const totalExpSel = pState.skillExpertise.length + pState.toolExpertise.length;
    const expSec = document.createElement("section");
    expSec.id = "creatorExpertiseSection";
    expSec.className = "creatorSection";
    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h3 = document.createElement("h3");
    h3.className = "creatorSectionTitle";
    h3.textContent = creatorIsMultiLevel(_creatorDraft) ? "Class Expertise" : "Level 1 Expertise";
    const counter = document.createElement("span");
    counter.className = "creatorSkillCounter" + (totalExpSel === spec.skillExpertiseCap ? " is-done" : "");
    counter.textContent = totalExpSel + " / " + spec.skillExpertiseCap + " selected";
    head.append(h3, counter);
    expSec.append(head);

    const chips = document.createElement("div");
    chips.className = "directChips has-summaries";
    for (const sk of profSkills) {
      const isSel = pState.skillExpertise.includes(sk);
      const disabled = !isSel && totalExpSel >= spec.skillExpertiseCap;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pickerChip" + (isSel ? " is-selected" : "");
      btn.dataset.expertiseSkill = sk;
      btn.setAttribute("aria-pressed", String(isSel));
      btn.disabled = disabled;
      const lbl = document.createElement("span");
      lbl.className = "pickerChipLabel";
      lbl.textContent = sk;
      btn.append(lbl);
      const subTxt = skillSummaryLine(sk);
      if (subTxt) {
        const sub = document.createElement("span");
        sub.className = "pickerRowSub";
        sub.textContent = subTxt;
        btn.append(sub);
      }
      btn.addEventListener("click", () => {
        if (toggleCreatorSkillExpertise(_creatorDraft, sk)) rerenderStep5();
      });
      chips.append(btn);
    }
    for (const tl of eligTools) {
      const isSel = pState.toolExpertise.includes(tl);
      const disabled = !isSel && totalExpSel >= spec.skillExpertiseCap;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pickerChip" + (isSel ? " is-selected" : "");
      btn.dataset.expertiseTool = tl;
      btn.setAttribute("aria-pressed", String(isSel));
      btn.disabled = disabled;
      const lbl = document.createElement("span");
      lbl.className = "pickerChipLabel";
      lbl.textContent = tl;
      btn.append(lbl);
      const sub = document.createElement("span");
      sub.className = "pickerRowSub";
      sub.textContent = "Tool proficiency";
      btn.append(sub);
      btn.addEventListener("click", () => {
        if (toggleCreatorToolExpertise(_creatorDraft, tl)) rerenderStep5();
      });
      chips.append(btn);
    }
    expSec.append(chips);
    body.append(expSec);
  }
}

// ── Step 6: Starting Gear, Live Review & Native Save ─────────────────────────

function _renderStep6GearAndReview(body) {
  const gState = _ensureGearDraft(_creatorDraft);
  const bgState = _ensureBackgroundDraft(_creatorDraft);
  const cls = _crFindClass(_creatorDraft.classL1?.name);
  const bg = _crFindBackground(bgState?.name);
  const sp = _crFindSpecies(_creatorDraft.species?.name);
  const gearRes = resolveCreatorStartingGear(_creatorDraft);
  const preflight = auditCreatorDraft(_creatorDraft);
  const carryRes = creatorCarryingSummary(preflight.character, _creatorDraft);
  const rerenderStep6 = () => _rerenderCreatorStepPreservingState(_renderStep6GearAndReview);

  // ── A. Starting Gear Section (Pack Mode vs. Credit Shop Mode) ──
  const gearSec = document.createElement("section");
  gearSec.id = "creatorStep6GearSection";
  gearSec.className = "creatorSection";

  const gearHead = document.createElement("div");
  gearHead.className = "creatorSectionHead";
  const gearTitle = document.createElement("h3");
  gearTitle.className = "creatorSectionTitle";
  gearTitle.textContent = gearRes.mode === "wealth" ? "Starting Credit Shop" : "Starting Equipment Pack";

  const modeToggle = document.createElement("div");
  modeToggle.className = "creatorModeGroup";
  for (const opt of [{ id: "pack", label: "Equipment Pack" }, { id: "wealth", label: "Credit Shop" }]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pickerChip" + (gearRes.mode === opt.id ? " is-selected" : "");
    btn.dataset.step6GearMode = opt.id;
    btn.setAttribute("aria-pressed", String(gearRes.mode === opt.id));
    btn.textContent = opt.label;
    btn.addEventListener("click", () => {
      if (bgState.equipmentMode !== opt.id) {
        bgState.equipmentMode = opt.id;
        rerenderStep6();
      }
    });
    modeToggle.append(btn);
  }
  gearHead.append(gearTitle, modeToggle);
  gearSec.append(gearHead);

  if (gearRes.mode === "pack") {
    if (!cls) {
      const empty = document.createElement("p");
      empty.className = "muted";
      empty.textContent = "Choose a Level 1 class in Step 2 to configure starting equipment choices.";
      gearSec.append(empty);
    } else {
      const choiceLines = gearRes.classLines.filter(l => l.isChoice);
      const fixedLines = gearRes.classLines.filter(l => !l.isChoice);

      for (const line of choiceLines) {
        const card = document.createElement("div");
        card.className = "creatorGearChoiceCard";
        card.dataset.equipLine = String(line.lineIndex);

        const curIdx = Number.isInteger(gState.packChoices[line.lineIndex])
          ? Math.max(0, Math.min(line.options.length - 1, gState.packChoices[line.lineIndex]))
          : 0;

        const optsRow = document.createElement("div");
        optsRow.className = "creatorGearOptionGroup";
        optsRow.setAttribute("role", "radiogroup");
        optsRow.setAttribute("aria-label", "Equipment choice " + (line.lineIndex + 1));

        for (const opt of line.options) {
          const isSel = opt.optionIndex === curIdx;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "creatorGearOptionBtn" + (isSel ? " is-selected" : "");
          btn.dataset.lineIndex = String(line.lineIndex);
          btn.dataset.optionIndex = String(opt.optionIndex);
          btn.setAttribute("role", "radio");
          btn.setAttribute("aria-checked", String(isSel));
          renderFormattedRuleText(btn, "(" + opt.letter + ") " + opt.label, { mode: "inline" });
          btn.addEventListener("click", () => {
            gState.packChoices[line.lineIndex] = opt.optionIndex;
            rerenderStep6();
          });
          optsRow.append(btn);
        }
        card.append(optsRow);

        // Render sub-pickers & pack content previews for the selected option
        const selOpt = line.options[curIdx] || line.options[0];
        const grants = decomposeEquipmentClause(selOpt.label, _creatorDraft, "l" + line.lineIndex + "o" + curIdx);
        const subWrap = document.createElement("div");
        subWrap.className = "creatorGearSubList";
        let hasSub = false;
        for (const gr of grants) {
          if (gr.kind === "subChoice" && gr.options.length) {
            hasSub = true;
            const rawSub = gState.subChoices[gr.slotKey] || (gr.legacySlotKey ? gState.subChoices[gr.legacySlotKey] : "");
            const curVal = (rawSub && gr.options.includes(rawSub))
              ? rawSub
              : gr.defaultValue;
            const gearLabel = (gr.quantity > 1 ? gr.quantity + "× " : "") + gr.label;
            const gearPicker = _createCreatorChoicePicker({
              dataset: { gearSubSlot: gr.slotKey },
              ariaLabel: gearLabel,
              label: gearLabel,
              options: gr.options,
              selected: curVal ? [curVal] : [],
              kind: "weapon",
              placeholder: "Search " + String(gr.label || "equipment").toLowerCase() + "…",
              collapsible: true,
              expandKey: "gearSub:" + gr.slotKey,
              defaultExpanded: false,
              onChange: val => {
                gState.subChoices[gr.slotKey] = val;
                rerenderStep6();
              }
            });
            subWrap.append(gearPicker);
          } else if (gr.kind === "pack") {
            hasSub = true;
            const pNote = document.createElement("p");
            pNote.className = "muted creatorGearPackNote";
            const pkWt = creatorEquipmentPackWeight(gr.pack);
            pNote.textContent = gr.pack.name + " (" + pkWt + " lb) unpacks: " + gr.pack.items.map(i => (i.quantity > 1 ? i.quantity + "× " : "") + i.name).join(", ") + ".";
            subWrap.append(pNote);
          }
        }
        if (hasSub) card.append(subWrap);
        gearSec.append(card);
      }

      if (fixedLines.length) {
        const fixCard = document.createElement("div");
        fixCard.className = "creatorGearFixedCard";
        const fHead = document.createElement("strong");
        fHead.textContent = "Fixed " + cls.name + " Starting Gear";
        fixCard.append(fHead);
        for (const fl of fixedLines) {
          const grants = decomposeEquipmentClause(fl.label, _creatorDraft, "l" + fl.lineIndex);
          const hasSubChoice = grants.some(g => g.kind === "subChoice");
          if (hasSubChoice) {
            for (const gr of grants) {
              if (gr.kind === "subChoice" && gr.options.length) {
                const curVal = (gState.subChoices[gr.slotKey] && gr.options.includes(gState.subChoices[gr.slotKey]))
                  ? gState.subChoices[gr.slotKey]
                  : gr.defaultValue;
                const gearPicker = _createCreatorChoicePicker({
                  dataset: { gearSubSlot: gr.slotKey },
                  ariaLabel: gr.label,
                  label: gr.label,
                  options: gr.options,
                  selected: curVal ? [curVal] : [],
                  kind: "weapon",
                  placeholder: "Search " + String(gr.label || "equipment").toLowerCase() + "…",
                  collapsible: true,
                  expandKey: "gearFix:" + gr.slotKey,
                  defaultExpanded: false,
                  onChange: val => {
                    gState.subChoices[gr.slotKey] = val;
                    rerenderStep6();
                  }
                });
                fixCard.append(gearPicker);
              }
            }
          } else {
            const p = document.createElement("p");
            p.className = "muted";
            renderFormattedRuleText(p, fl.label, { mode: "inline" });
            fixCard.append(p);
          }
        }
        gearSec.append(fixCard);
      }
    }

    if (bg) {
      const bgCard = document.createElement("div");
      bgCard.className = "creatorGearFixedCard";
      const bHead = document.createElement("strong");
      bHead.textContent = bg.name + " Background Gear & Credits (" + gearRes.bgParsed.credits.toLocaleString() + " cr)";
      const bText = document.createElement("p");
      bText.className = "muted";
      if (bg.equipment) {
        renderFormattedRuleText(bText, bg.equipment, { mode: "inline" });
      } else {
        bText.textContent = bg.equipment || "No starting equipment listed.";
      }
      bgCard.append(bHead, bText);
      const bgChoiceSlots = gearRes.bgParsed.choiceSlots || [];
      const bgGearPickedMap = resolveBackgroundEquipmentSlotSelections(bgChoiceSlots, gState.subChoices);
      for (const gr of bgChoiceSlots) {
        if (!gr.options.length) continue;
        const curVal = bgGearPickedMap.get(gr.slotKey) || gr.defaultValue;
        let slotOptions = gr.options;
        if (gr.distinct) {
          const siblingUsed = new Set(
            bgChoiceSlots
              .filter(other => other.slotKey !== gr.slotKey && other.distinct && (other.distinctGroupKey || other.slotKey) === (gr.distinctGroupKey || gr.slotKey))
              .map(other => bgGearPickedMap.get(other.slotKey))
              .filter(Boolean)
          );
          const filtered = gr.options.filter(o => o === curVal || !siblingUsed.has(o));
          if (filtered.length) slotOptions = filtered;
        }
        const bgPicker = _createCreatorChoicePicker({
          dataset: { gearSubSlot: gr.slotKey },
          ariaLabel: gr.label,
          label: gr.label,
          options: slotOptions,
          selected: curVal ? [curVal] : [],
          kind: "tool",
          placeholder: "Search " + String(gr.label || "equipment").toLowerCase() + "…",
          collapsible: true,
          expandKey: "gearBg:" + gr.slotKey,
          defaultExpanded: false,
          onChange: val => {
            gState.subChoices[gr.slotKey] = val;
            if (gr.distinct) {
              const groupKey = gr.distinctGroupKey || gr.slotKey;
              for (const other of bgChoiceSlots) {
                if (other.slotKey === gr.slotKey || !other.distinct) continue;
                if ((other.distinctGroupKey || other.slotKey) !== groupKey) continue;
                if (gState.subChoices[other.slotKey] === val) {
                  delete gState.subChoices[other.slotKey];
                }
              }
            }
            rerenderStep6();
          }
        });
        bgCard.append(bgPicker);
      }
      gearSec.append(bgCard);
    }

    // Compact Resolved Inventory Preview
    if (gearRes.items.length) {
      const invBox = document.createElement("div");
      invBox.id = "creatorPackInventoryPreview";
      invBox.className = "creatorSelectedChips";
      const lbl = document.createElement("small");
      lbl.className = "muted";
      lbl.textContent = "Starting Inventory (" + gearRes.items.length + " items · " + carryRes.carried + " / " + carryRes.capacity + " lb · " + gearRes.credits.toLocaleString() + " cr):";
      invBox.append(lbl);
      if (carryRes.status !== "normal") {
        const cBadge = document.createElement("span");
        cBadge.id = "creatorPackCarryBadge";
        cBadge.className = "creatorCarryBadge " + (carryRes.overloaded || carryRes.overCapacity ? "is-over" : "is-warn");
        cBadge.textContent = carryRes.statusLabel;
        invBox.append(cBadge);
      }
      for (const it of gearRes.items) {
        const chip = document.createElement("span");
        chip.className = "creatorInvChip" + (it.equipped ? " is-equipped" : "");
        chip.textContent = (it.quantity > 1 ? it.quantity + "× " : "") + it.name + (it.equipped ? " · Equipped" : "");
        invBox.append(chip);
      }
      gearSec.append(invBox);
    }
  } else {
    // ── Credit Shop Mode (wealth) ──
    const wb = creatorStartingWealthBudget(_creatorDraft);
    const balBar = document.createElement("div");
    balBar.id = "creatorShopBalanceBar";
    balBar.className = "creatorShopBalanceBar" + (gearRes.remaining < 0 ? " is-over" : "");

    const statsWrap = document.createElement("div");
    statsWrap.className = "creatorShopBalanceStats";
    const mkStat = (label, val, extraClass = "") => {
      const d = document.createElement("div");
      d.className = "creatorShopStat " + extraClass;
      const s = document.createElement("small");
      s.className = "muted";
      s.textContent = label;
      const b = document.createElement("strong");
      b.textContent = val;
      d.append(s, b);
      return d;
    };
    const carryTone = (carryRes.overloaded || carryRes.overCapacity) ? "is-over" : (carryRes.encumbered || carryRes.heavilyEncumbered ? "is-warn" : "");
    statsWrap.append(
      mkStat("Starting Budget", wb.budget.toLocaleString() + " cr"),
      mkStat("Spent", gearRes.spent.toLocaleString() + " cr"),
      mkStat("Remaining", (gearRes.remaining < 0 ? "−" + Math.abs(gearRes.remaining).toLocaleString() : gearRes.remaining.toLocaleString()) + " cr", gearRes.remaining < 0 ? "is-over" : "is-ok"),
      mkStat("Carry Weight", carryRes.carried + " / " + carryRes.capacity + " lb" + (carryRes.status !== "normal" ? " · " + (carryRes.overloaded ? "Overloaded" : carryRes.overCapacity ? "Over Capacity" : carryRes.heavilyEncumbered ? "Heavily Encumbered" : "Encumbered") : ""), carryTone)
    );
    balBar.append(statsWrap);

    if (wb.level <= 1 && wb.formula) {
      const wbBtns = document.createElement("div");
      wbBtns.className = "row wrap";
      const rollBtn = document.createElement("button");
      rollBtn.type = "button";
      rollBtn.id = "creatorStep6RollWealth";
      rollBtn.textContent = "Roll " + wb.formula.label;
      rollBtn.addEventListener("click", () => {
        const rolled = rollStartingWealthCredits(cls);
        if (rolled) {
          bgState.rolledWealthCredits = rolled.total;
          bgState.rolledWealthDice = rolled.dice;
          rerenderStep6();
        }
      });
      const avgBtn = document.createElement("button");
      avgBtn.type = "button";
      avgBtn.id = "creatorStep6AvgWealth";
      avgBtn.textContent = "Use Average (" + wb.formula.avg.toLocaleString() + " cr)";
      avgBtn.addEventListener("click", () => {
        bgState.rolledWealthCredits = wb.formula.avg;
        bgState.rolledWealthDice = [];
        rerenderStep6();
      });
      wbBtns.append(rollBtn, avgBtn);
      balBar.append(wbBtns);
    } else if (wb.level > 1 && bgState.rolledWealthCredits !== null) {
      const wbBtns = document.createElement("div");
      wbBtns.className = "row wrap";
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.id = "creatorStep6ResetLevelWealth";
      resetBtn.textContent = "Use Level " + wb.level + " Default (" + wb.phbBase.toLocaleString() + " cr)";
      resetBtn.addEventListener("click", () => {
        bgState.rolledWealthCredits = null;
        bgState.rolledWealthDice = [];
        rerenderStep6();
      });
      wbBtns.append(resetBtn);
      balBar.append(wbBtns);
    }
    gearSec.append(balBar);
    const wealthNote = document.createElement("p");
    wealthNote.id = "creatorWealthVariantNote";
    wealthNote.className = "muted creatorGearPackNote";
    const baseWealthNote = wb.level > 1
      ? ("Level " + wb.level + " Starting Wealth defaults to " + wb.phbBase.toLocaleString() + " cr (Player's Handbook Ch. 5) and replaces class and background starting gear.")
      : "Starting Wealth Variant replaces both class and background starting gear and credits (Player's Handbook Ch. 5).";
    wealthNote.textContent = wb.speciesBonus > 0
      ? (baseWealthNote + " Includes +" + wb.speciesBonus.toLocaleString() + " cr species starting credit bonus.")
      : baseWealthNote;
    gearSec.append(wealthNote);

    // Shopping Cart Summary
    const cartEntries = [
      ...Object.entries(gState.shopPacks || {}).filter(([, q]) => q > 0).map(([name, qty]) => ({ kind: "pack", name, qty, cost: (_crFindEquipmentPack(name)?.cost || 0) * qty })),
      ...Object.entries(gState.shopCart || {}).filter(([, q]) => q > 0).map(([name, qty]) => ({ kind: "item", name, qty, cost: (_crFindEquipment(name)?.cost || 0) * qty }))
    ];
    if (cartEntries.length) {
      const cartBox = document.createElement("div");
      cartBox.id = "creatorShopCart";
      cartBox.className = "creatorSelectedChips";
      const cartLbl = document.createElement("small");
      cartLbl.className = "muted";
      cartLbl.textContent = "Cart (" + cartEntries.length + " · " + gearRes.spent.toLocaleString() + " cr):";
      cartBox.append(cartLbl);
      for (const ce of cartEntries) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "pickerChip is-selected";
        chip.dataset.cartItem = ce.name;
        chip.setAttribute("aria-label", "Remove " + ce.name + " from cart");
        chip.append(document.createTextNode(ce.qty + "× " + ce.name + " (" + ce.cost.toLocaleString() + " cr)"), createDialogCloseIcon());
        chip.addEventListener("click", () => {
          if (ce.kind === "pack") adjustCreatorShopPack(_creatorDraft, ce.name, -1);
          else adjustCreatorShopItem(_creatorDraft, ce.name, -1);
          rerenderStep6();
        });
        cartBox.append(chip);
      }
      gearSec.append(cartBox);
    }

    // Starting Loadout & Container Pockets (mirrors Viewer Inventory M8p.43c)
    if (gearRes.items.length) {
      const loadoutSession = { equipped: gearRes.items };
      const containerItems = gearRes.items.filter(c => c && c.id && c.stored !== true && containerCompartments(c).length > 0);
      const loadoutSec = document.createElement("div");
      loadoutSec.id = "creatorShopLoadout";
      loadoutSec.className = "creatorPowerList";
      const loadoutHdr = document.createElement("small");
      loadoutHdr.className = "muted";
      loadoutHdr.textContent = "Purchased Gear & Container Pockets (" + gearRes.items.length + " · " + carryRes.carried + " / " + carryRes.capacity + " lb):";
      loadoutSec.append(loadoutHdr);

      for (const it of gearRes.items) {
        const comps = containerCompartments(it);
        const reqEquip = comps.some(c => c.requiresEquipped);
        const rule = _crFindEquipment(it.name) || it.customRule;
        const totalWt = Math.round(((Number(rule?.weight) || 0) * Math.max(1, Number(it.quantity) || 1)) * 10) / 10;
        const containerSummary = _crFormatContainerSummary(it, loadoutSession);
        const inContainerLabel = _crFormatItemContainerLabel(it, loadoutSession);

        const lRow = document.createElement("div");
        lRow.className = "creatorShopRow";
        lRow.dataset.loadoutItem = it.name;

        const lMain = document.createElement("div");
        lMain.className = "creatorShopMain";
        const lTitle = document.createElement("strong");
        lTitle.textContent = (it.quantity > 1 ? it.quantity + "× " : "") + it.name;
        const lSub = document.createElement("small");
        lSub.className = "muted";
        const subParts = [];
        if (totalWt > 0) subParts.push(totalWt + " lb");
        if (it.stored === true) subParts.push("Stored off-person");
        else if (it.equipped === true) subParts.push("Equipped");
        if (containerSummary) subParts.push(containerSummary);
        if (inContainerLabel) subParts.push(inContainerLabel);
        lSub.textContent = subParts.join(" · ") || "On person (loose)";
        lMain.append(lTitle, lSub);

        const lControls = document.createElement("div");
        lControls.className = "row wrap";

        if (reqEquip && it.stored !== true) {
          const eqBtn = document.createElement("button");
          eqBtn.type = "button";
          eqBtn.className = "pickerChip" + (it.equipped ? " is-selected" : "");
          eqBtn.dataset.creatorEquipItem = it.name;
          eqBtn.setAttribute("aria-pressed", String(it.equipped === true));
          eqBtn.textContent = it.equipped ? "Unequip" : "Equip";
          eqBtn.addEventListener("click", () => {
            const st = gState.shopItemState[it.name] || (gState.shopItemState[it.name] = {});
            st.equipped = !(it.equipped === true);
            rerenderStep6();
          });
          lControls.append(eqBtn);
        }

        const otherContainers = containerItems.filter(c => c.id !== it.id);
        if (it.stored !== true && (otherContainers.length > 0 || it.containerId)) {
          const placeBtn = document.createElement("button");
          placeBtn.type = "button";
          placeBtn.className = "pickerChip" + (it.containerId ? " is-selected" : "");
          placeBtn.dataset.creatorPlaceItem = it.name;
          placeBtn.textContent = it.containerId ? "Change container" : "Place in container";
          placeBtn.addEventListener("click", () => {
            _openCreatorContainerPickerModal(_creatorDraft, it, loadoutSession, placeBtn, rerenderStep6);
          });
          lControls.append(placeBtn);
        }

        const storeBtn = document.createElement("button");
        storeBtn.type = "button";
        storeBtn.className = "pickerChip" + (it.stored === true ? " is-selected" : "");
        storeBtn.dataset.creatorStoreItem = it.name;
        storeBtn.setAttribute("aria-pressed", String(it.stored === true));
        storeBtn.textContent = it.stored === true ? "Carry on-person" : "Store off-person";
        storeBtn.addEventListener("click", () => {
          const st = gState.shopItemState[it.name] || (gState.shopItemState[it.name] = {});
          if (it.stored === true) {
            st.stored = false;
          } else {
            st.stored = true;
            st.equipped = false;
            delete st.containerName;
            delete st.pocketIndex;
          }
          rerenderStep6();
        });
        lControls.append(storeBtn);

        lRow.append(lMain, lControls);
        loadoutSec.append(lRow);
      }
      gearSec.append(loadoutSec);
    }

    // Shop Search & Category Filter Toolbar
    const shopBar = document.createElement("div");
    shopBar.className = "creatorPowerToolbar";

    const shopSearch = document.createElement("input");
    shopSearch.type = "search";
    shopSearch.id = "creatorShopSearch";
    shopSearch.className = "creatorInlineSearch";
    shopSearch.placeholder = "Search weapons, armor, kits, packs…";
    shopSearch.setAttribute("aria-label", "Search starting equipment");
    shopSearch.value = _creatorShopQuery;

    const catSel = document.createElement("select");
    catSel.id = "creatorShopCategory";
    catSel.setAttribute("aria-label", "Filter equipment category");
    const catOpts = [
      ["all", "All Categories"],
      ["EquipmentPack", "Equipment Packs"],
      ...Object.entries(CREATOR_EQUIP_CATEGORY_LABELS)
    ];
    for (const [val, lbl] of catOpts) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      catSel.append(o);
    }
    catSel.value = _creatorShopCategory;

    shopBar.append(shopSearch, catSel);
    gearSec.append(shopBar);

    const shopList = document.createElement("div");
    shopList.id = "creatorShopList";
    shopList.className = "creatorPowerList creatorShopList";
    gearSec.append(shopList);

    const renderShopList = () => {
      shopList.replaceChildren();
      const q = _crNorm(shopSearch.value);
      const cat = catSel.value;
      const rem = creatorShopRemaining(_creatorDraft);
      const rows = [];

      if (cat === "all" || cat === "EquipmentPack") {
        for (const pk of CREATOR_EQUIPMENT_PACKS) {
          const hay = _crNorm(pk.name + " " + pk.items.map(i => i.name).join(" "));
          if (q && !hay.includes(q)) continue;
          const qty = Math.max(0, Math.floor(Number(gState.shopPacks[pk.name]) || 0));
          rows.push({
            kind: "pack",
            name: pk.name,
            cost: pk.cost,
            meta: "Equipment Pack · " + creatorEquipmentPackWeight(pk) + " lb · " + pk.items.map(i => (i.quantity > 1 ? i.quantity + "× " : "") + i.name).join(", "),
            qty
          });
        }
      }
      if (cat !== "EquipmentPack") {
        for (const it of _crEquipmentCatalog()) {
          if (cat !== "all" && it.category !== cat) continue;
          const hay = _crNorm(it.name + " " + (it.category || "") + " " + (it.classification || "") + " " + (it.armor || "") + " " + (Array.isArray(it.properties) ? it.properties.join(" ") : ""));
          if (q && !hay.includes(q)) continue;
          const qty = Math.max(0, Math.floor(Number(gState.shopCart[it.name]) || 0));
          const metaParts = [CREATOR_EQUIP_CATEGORY_LABELS[it.category] || it.category || "Gear"];
          if (it.category === "Weapon" && it.dice && it.die) metaParts.push(it.dice + "d" + it.die + " " + (it.damage || ""));
          if (it.category === "Armor" && it.ac) metaParts.push("AC " + it.ac);
          if (it.weight && it.weight !== "0") metaParts.push(it.weight + " lb");
          rows.push({
            kind: "item",
            name: it.name,
            cost: Number(it.cost) || 0,
            meta: metaParts.join(" · "),
            qty
          });
        }
      }

      const shown = rows.slice(0, 60);
      if (!shown.length) {
        const empty = document.createElement("p");
        empty.className = "muted creatorEmpty";
        empty.textContent = "No matching equipment found.";
        shopList.append(empty);
        return;
      }

      for (const entry of shown) {
        const cantAfford = entry.cost > rem;
        const row = document.createElement("div");
        row.className = "creatorShopRow" + (entry.qty > 0 ? " is-selected" : "");
        row.dataset.shopItem = entry.name;

        const left = document.createElement(entry.kind === "item" ? "button" : "div");
        if (entry.kind === "item") {
          left.type = "button";
          left.className = "creatorShopMain rowTrigger";
          left.addEventListener("click", () => {
            openRuleElement({ kind: "equipment", name: entry.name }, { trigger: left, readOnly: true });
          });
        } else {
          left.className = "creatorShopMain";
        }
        const top = document.createElement("div");
        top.className = "creatorFeatTitleLine";
        const nm = document.createElement("strong");
        nm.textContent = entry.name;
        const costTag = document.createElement("span");
        costTag.className = "creatorShopPrice";
        costTag.textContent = entry.cost.toLocaleString() + " cr";
        top.append(nm, costTag);
        const sub = document.createElement("small");
        sub.className = "muted";
        sub.textContent = entry.meta;
        left.append(top, sub);

        const right = document.createElement("div");
        right.className = "creatorShopControls";

        if (entry.qty > 0) {
          const decBtn = document.createElement("button");
          decBtn.type = "button";
          decBtn.className = "creatorStepQtyBtn";
          decBtn.setAttribute("aria-label", "Remove one " + entry.name);
          decBtn.textContent = "−";
          decBtn.addEventListener("click", () => {
            if (entry.kind === "pack") adjustCreatorShopPack(_creatorDraft, entry.name, -1);
            else adjustCreatorShopItem(_creatorDraft, entry.name, -1);
            rerenderStep6();
          });
          const qSpan = document.createElement("span");
          qSpan.className = "creatorShopQty";
          qSpan.textContent = String(entry.qty);
          const incBtn = document.createElement("button");
          incBtn.type = "button";
          incBtn.className = "creatorStepQtyBtn";
          incBtn.setAttribute("aria-label", "Add one " + entry.name);
          incBtn.textContent = "+";
          if (cantAfford) {
            incBtn.disabled = true;
            appendDisabledReasonPill(right, "Need " + Math.max(1, entry.cost - rem).toLocaleString() + " more cr");
          }
          incBtn.addEventListener("click", () => {
            const r = entry.kind === "pack"
              ? adjustCreatorShopPack(_creatorDraft, entry.name, 1)
              : adjustCreatorShopItem(_creatorDraft, entry.name, 1);
            if (r.ok) rerenderStep6();
          });
          right.append(decBtn, qSpan, incBtn);
        } else {
          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "creatorShopAddBtn";
          addBtn.textContent = "Buy";
          if (cantAfford) {
            addBtn.disabled = true;
            appendDisabledReasonPill(right, "Need " + Math.max(1, entry.cost - rem).toLocaleString() + " more cr");
          }
          addBtn.addEventListener("click", () => {
            const r = entry.kind === "pack"
              ? adjustCreatorShopPack(_creatorDraft, entry.name, 1)
              : adjustCreatorShopItem(_creatorDraft, entry.name, 1);
            if (r.ok) rerenderStep6();
          });
          right.append(addBtn);
        }

        row.append(left, right);
        shopList.append(row);
      }
      if (rows.length > 60) {
        const more = document.createElement("p");
        more.className = "muted creatorEmpty";
        more.textContent = "Showing 60 of " + rows.length + " matching items — refine search or category to narrow.";
        shopList.append(more);
      }
    };

    shopSearch.addEventListener("input", () => {
      _creatorShopQuery = shopSearch.value;
      renderShopList();
    });
    catSel.addEventListener("change", () => {
      _creatorShopCategory = catSel.value;
      renderShopList();
    });
    renderShopList();
  }
  body.append(gearSec);

  // ── B. Live Character Review Summary ──
  const revSec = document.createElement("section");
  revSec.id = "creatorReviewSummary";
  revSec.className = "creatorSection";
  const revHead = document.createElement("h3");
  revHead.className = "creatorSectionTitle";
  revHead.textContent = "Character Review";
  revSec.append(revHead);

  const charObj = preflight.character;
  if (charObj) {
    const { profile, session } = charObj;
    const hpMax = hitPointMaximum(profile, session);
    const acVal = armorStats(profile, session).value;
    const spdRaw = speedBreakdown(profile, session);
    const spdVal = spdRaw?.total ?? spdRaw?.walk ?? (Number(sp?.speed) || 30);
    const initVal = _creatorInitiativeTotal(profile, session);
    const effScores = effectiveScores(profile, session);

    // Hero Stat Strip
    const statStrip = document.createElement("div");
    statStrip.className = "creatorReviewStatStrip";
    const heroTiles = [
      ["Max HP", String(hpMax)],
      ["Armor Class", String(acVal)],
      ["Speed", spdVal + " ft"],
      ["Initiative", creatorFormatSigned(initVal)],
      ["Proficiency", "+" + (profile.proficiency || 2)],
      ["Credits", (session.credits || 0).toLocaleString() + " cr"]
    ];
    for (const [lbl, val] of heroTiles) {
      const tile = document.createElement("div");
      tile.className = "creatorReviewTile";
      const s = document.createElement("small");
      s.className = "muted";
      s.textContent = lbl;
      const b = document.createElement("strong");
      b.textContent = val;
      tile.append(s, b);
      statStrip.append(tile);
    }
    revSec.append(statStrip);

    // 6-Ability Score Strip
    const abStrip = document.createElement("div");
    abStrip.className = "creatorReviewAbilities";
    for (const ab of _crAbilitiesList()) {
      const sc = Number(effScores[ab]) || 10;
      const mod = creatorAbilityModifier(sc);
      const cell = document.createElement("div");
      cell.className = "creatorReviewAbCell";
      const lbl = document.createElement("small");
      lbl.className = "muted";
      lbl.textContent = _CREATOR_ABILITY_SHORT[ab] || ab.slice(0, 3).toUpperCase();
      const mEl = document.createElement("strong");
      mEl.textContent = creatorFormatSigned(mod);
      const sEl = document.createElement("span");
      sEl.textContent = String(sc);
      cell.append(lbl, mEl, sEl);
      abStrip.append(cell);
    }
    revSec.append(abStrip);

    // Compact Summary Fact Grid
    const pSt = _ensurePowersDraft(_creatorDraft);
    const innate = creatorInnateBonusPowers(_creatorDraft);
    const powerGroups = [];
    if (pSt.forcePowers.length) powerGroups.push(["Force (" + pSt.forcePowers.length + ")", pSt.forcePowers]);
    if (pSt.techPowers.length) powerGroups.push(["Tech (" + pSt.techPowers.length + ")", pSt.techPowers]);
    if (pSt.featPowers.length) powerGroups.push(["Bonus Feat", pSt.featPowers]);
    const innNames = [...innate.force, ...innate.tech].map(x => x.name);
    if (innNames.length) powerGroups.push(["Innate", innNames]);
    const powersSummaryVal = (() => {
      if (!powerGroups.length) return "None";
      const frag = document.createDocumentFragment();
      powerGroups.forEach(([label, names], gIdx) => {
        if (gIdx > 0) frag.append(document.createTextNode(" · "));
        const lbl = document.createElement("span");
        lbl.textContent = label.replace(/ /g, "\u00A0") + ": ";
        frag.append(lbl);
        names.forEach((name, nIdx) => {
          if (nIdx > 0) frag.append(document.createTextNode(", "));
          const tok = document.createElement("span");
          tok.style.whiteSpace = "nowrap";
          tok.style.display = "inline-block";
          tok.style.maxWidth = "100%";
          tok.textContent = String(name);
          frag.append(tok);
        });
      });
      return frag;
    })();

    const optParts = [];
    if (pSt.fightingStyles.length) optParts.push("Style: " + pSt.fightingStyles.join(", "));
    if (pSt.fightingMasteries.length) optParts.push("Mastery: " + pSt.fightingMasteries.join(", "));
    if (pSt.lightsaberForms.length) optParts.push("Forms: " + pSt.lightsaberForms.join(", "));
    if (pSt.maneuvers.length) optParts.push("Maneuvers: " + pSt.maneuvers.join(", "));
    if (pSt.classOptions.length) optParts.push("Customizations: " + pSt.classOptions.join(", "));
    const expSummary = [...pSt.skillExpertise, ...pSt.toolExpertise];
    if (expSummary.length) optParts.push("Expertise: " + expSummary.join(", "));

    const effTrain = effectiveTraining(profile, session);
    const profSkills = Object.entries(effTrain || {}).filter(([, v]) => v > 0).map(([k, v]) => v >= 2 ? (k + " (E)") : v === 0.5 ? (k + " (½)") : k);
    const hdStr = Object.entries(session.hitDiceByDie || {}).map(([dk, cnt]) => cnt + dk).join(" + ") || ("1d" + profile.hitDie);
    const archList = (profile.classes || []).filter(c => c.archetype).map(c => c.archetype);
    const classFactVal = (profile.classes && profile.classes.length > 1)
      ? (profile.classes.map(c => c.name + " " + c.levels).join(" / ") + " · Level " + profile.level + " (" + hdStr + ")")
      : (profile.className + " · Level " + profile.level + " (" + hdStr + ")");
    const featSummary = profile.selectedFeats.map(f => f.name).join(", ");
    const reviewFacts = [
      ["Identity", profile.name + (profile.characteristics?.alignment ? " · " + profile.characteristics.alignment : "")],
      ["Species", profile.species + (_creatorDraft.species?.halfHumanParent ? " (" + _creatorDraft.species.halfHumanParent + ")" : "")],
      ["Class", classFactVal + (archList.length ? (" · " + archList.join(" / ")) : "")],
      ["Background & Feats", (profile.background || "None") + (featSummary ? (" · " + featSummary) : "") + (profile.asiPicksCount > 0 ? (" · " + profile.asiPicksCount + " ASI" + (profile.asiPicksCount > 1 ? "s" : "")) : "")],
      ["Trained Skills", profSkills.join(", ") || "None"],
      ["Powers", powersSummaryVal],
      ["Combat Options", optParts.join(" · ") || "None"],
      ["Starting Gear", session.equipped.length + " item" + (session.equipped.length === 1 ? "" : "s") + " · " + (session.credits || 0).toLocaleString() + " cr"],
      ["Carry & Encumbrance", carryRes.carried + " / " + carryRes.capacity + " lb (Push/Drag/Lift " + carryRes.maxLoad + " lb) · " + carryRes.statusLabel]
    ];
    renderFactGrid(revSec, reviewFacts, { compact: true });
    const mcHint = document.createElement("p");
    mcHint.id = "creatorMulticlassHint";
    mcHint.className = "muted creatorStep6Hint";
    mcHint.textContent = profile.level < 20
      ? "You can continue leveling up or multiclassing after creation via Sheet ▾ → Level up / Edit build."
      : "Level 20 character ready to play. You can adjust build choices anytime in Binder or Sheet ▾ → Level up / Edit build.";
    revSec.append(mcHint);
  } else {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Select a Species (Step 1) and Level 1 Class (Step 2) to generate the live character preview.";
    revSec.append(p);
  }
  body.append(revSec);

  // ── C. Live Setup Audit Pre-Flight Summary ──
  const audSec = document.createElement("section");
  audSec.id = "creatorAuditPreflight";
  audSec.className = "creatorSection";
  const audHead = document.createElement("div");
  audHead.className = "creatorSectionHead";
  const audTitle = document.createElement("h3");
  audTitle.className = "creatorSectionTitle";
  audTitle.textContent = "Pre-Flight Setup Audit";
  const audCount = document.createElement("span");
  audCount.id = "creatorAuditPreflightBadge";
  audCount.className = "creatorSkillCounter" + (preflight.totalBlocking === 0 ? " is-done" : " is-over");
  audCount.textContent = preflight.totalBlocking === 0
    ? "0 issues · Ready"
    : (preflight.totalBlocking + " item" + (preflight.totalBlocking === 1 ? "" : "s") + " to review");
  audHead.append(audTitle, audCount);
  audSec.append(audHead);

  if (preflight.totalBlocking === 0 && charObj) {
    const okCard = document.createElement("div");
    okCard.className = "auditCard is-complete";
    const okTitle = document.createElement("strong");
    okTitle.textContent = "Character is ready to play";
    const okDetail = document.createElement("p");
    okDetail.className = "muted";
    okDetail.textContent = "All required creation steps and Setup Audit checks passed with 0 missing items. Click Create character to save directly to your local character slots.";
    okCard.append(okTitle, okDetail);
    audSec.append(okCard);
  } else {
    const allFindings = [...preflight.stepIssues, ...preflight.actionableAudit];
    for (const item of allFindings) {
      const card = document.createElement("div");
      card.className = "auditCard is-actionable";
      const head = document.createElement("div");
      head.className = "auditCardHead";
      const t = document.createElement("strong");
      t.textContent = item.title;
      const dispStep = item.displayStep || creatorDisplayStepNumber(_creatorDraft, item.step);
      const visMatch = creatorVisibleSteps(_creatorDraft).find(s => s.num === item.step);
      const stepShort = item.stepTitle || visMatch?.shortTitle || (CREATOR_STEPS[item.step - 1]?.shortTitle || "");
      const b = document.createElement("span");
      b.className = "auditBadge is-actionable";
      b.textContent = "Step " + dispStep;
      head.append(t, b);
      const d = document.createElement("p");
      d.className = "muted";
      d.textContent = item.detail;
      const actRow = document.createElement("div");
      actRow.className = "row wrap";
      if (item.step && item.step !== 6) {
        const jumpBtn = document.createElement("button");
        jumpBtn.type = "button";
        jumpBtn.className = "creatorJumpStepBtn";
        jumpBtn.dataset.jumpStep = String(item.step);
        jumpBtn.dataset.jumpVisibleStep = String(dispStep);
        jumpBtn.textContent = "Fix in Step " + dispStep + " (" + stepShort + ")";
        jumpBtn.addEventListener("click", () => {
          _creatorDraft.step = item.step;
          _renderCreatorModal();
          const bEl = document.getElementById("creatorBody");
          if (bEl) bEl.scrollTop = 0;
        });
        actRow.append(jumpBtn);
      }
      card.append(head, d);
      if (actRow.childNodes.length) card.append(actRow);
      audSec.append(card);
    }
  }
  body.append(audSec);
}

// ── Step 7: Conditional Archetype Selection (Classes Meeting Unlock Level) ───

function _renderStep7Archetypes(body) {
  const prog = _ensureProgressionDraft(_creatorDraft);
  const archClasses = creatorArchetypeClasses(_creatorDraft);
  const rerenderStep7 = () => _rerenderCreatorStepPreservingState(_renderStep7Archetypes);

  if (!archClasses.length) {
    const emptySec = document.createElement("section");
    emptySec.className = "creatorStubCard";
    const h3 = document.createElement("h3");
    h3.textContent = "No Archetypes Unlocked";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Archetypes unlock at Level 3 in a class.";
    emptySec.append(h3, p);
    body.append(emptySec);
    return;
  }

  for (const e of archClasses) {
    const sec = document.createElement("section");
    sec.className = "creatorSection";
    sec.dataset.archClass = e.name;

    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h3 = document.createElement("h3");
    h3.className = "creatorSectionTitle";
    h3.textContent = e.name + " · " + (e.record?.archetypeFlavorName || "Archetype") + " (Level " + e.levels + ")";
    const curArchName = prog.archetypes[e.name] || "";
    const curArch = _crFindArchetype(curArchName, e.name);
    const badge = document.createElement("span");
    badge.className = "creatorSkillCounter" + (curArch ? " is-done" : "");
    badge.textContent = curArch ? curArch.name : "Choose archetype";
    head.append(h3, badge);
    sec.append(head);

    const allArchs = _crArchetypesForClass(e.name);
    const qKey = e.name;
    const archSources = [...new Set(allArchs.map(a => _crSource(a.source || "Player's Handbook")).filter(Boolean))].sort();
    const toolbar = document.createElement("div");
    toolbar.className = "creatorToolbar";
    const search = document.createElement("input");
    search.type = "search";
    search.className = "creatorInlineSearch";
    search.placeholder = "Search " + e.name + " archetypes (" + allArchs.length + ")…";
    search.value = _creatorArchQueries[qKey] || "";
    search.setAttribute("aria-label", "Search " + e.name + " archetypes");
    toolbar.append(search);

    let srcSel = null;
    if (archSources.length > 1) {
      srcSel = document.createElement("select");
      srcSel.className = "creatorArchSourceSelect";
      srcSel.dataset.archSource = e.name;
      srcSel.setAttribute("aria-label", "Filter " + e.name + " archetypes by sourcebook");
      srcSel.append(new Option("All sourcebooks", "all"));
      for (const s of archSources) srcSel.append(new Option(s, s));
      srcSel.value = _creatorArchSources[qKey] || "all";
      toolbar.append(srcSel);
    }
    sec.append(toolbar);

    const split = document.createElement("div");
    split.className = "creatorSplit";
    const listEl = document.createElement("div");
    listEl.className = "creatorList";
    listEl.dataset.archList = e.name;
    const detailEl = document.createElement("div");
    detailEl.className = "creatorDetailCard";
    detailEl.dataset.archDetail = e.name;

    const renderArchList = () => {
      listEl.replaceChildren();
      const q = _crNorm(_creatorArchQueries[qKey] || "");
      const srcVal = _creatorArchSources[qKey] || "all";
      const filtered = allArchs.filter(a => {
        if (srcVal !== "all" && _crSource(a.source || "Player's Handbook") !== srcVal) return false;
        return !q || _crNorm(a.name).includes(q) || _crNorm(_crSource(a.source)).includes(q);
      });
      if (!filtered.length) {
        const empty = document.createElement("p");
        empty.className = "muted creatorEmpty";
        empty.textContent = "No archetypes match your search.";
        listEl.append(empty);
        return;
      }
      for (const a of filtered) {
        const isSel = _crNorm(prog.archetypes[e.name]) === _crNorm(a.name);
        const row = document.createElement("div");
        row.className = "creatorPickRow" + (isSel ? " is-selected" : "");
        row.dataset.archetypeName = a.name;
        const inspectBtn = document.createElement("button");
        inspectBtn.type = "button";
        const archThumbArt = resolveArchetypeArtwork(a.name, e.name);
        inspectBtn.className = "creatorPickMain rowTrigger" + (archThumbArt ? " creatorPickMain--withArt" : "");
        const textWrap = document.createElement("div");
        textWrap.className = "creatorPickText";
        const nm = document.createElement("strong");
        nm.textContent = a.name;
        const srcEl = document.createElement("small");
        srcEl.className = "muted";
        const metaParts = [_crSource(a.source || "Player's Handbook")];
        if (a.casterType && a.casterType !== "None") metaParts.push(a.casterType + "casting");
        srcEl.textContent = metaParts.join(" · ");
        textWrap.append(nm, srcEl);
        if (archThumbArt) {
          const thumbHost = document.createElement("div");
          thumbHost.className = "swArtSlot swArtSlot--pickerThumb";
          const thumbFig = createArtworkFigure(archThumbArt, {
            variant: "pickerThumb",
            decorative: true,
            onAllFailed: () => { thumbHost.hidden = true; }
          });
          if (thumbFig) {
            thumbHost.append(thumbFig);
            inspectBtn.append(thumbHost);
          }
        }
        inspectBtn.append(textWrap);
        inspectBtn.addEventListener("click", () => {
          openRuleElement({ kind: "archetype", name: a.name, className: e.name }, { trigger: inspectBtn, readOnly: true });
        });
        const selectBtn = document.createElement("button");
        selectBtn.type = "button";
        selectBtn.className = "pickerSelectBtn";
        selectBtn.setAttribute("aria-pressed", String(isSel));
        selectBtn.textContent = isSel ? "Selected" : "Select";
        selectBtn.addEventListener("click", () => {
          setCreatorArchetype(_creatorDraft, e.name, a.name);
          rerenderStep7();
        });
        row.append(inspectBtn, selectBtn);
        listEl.append(row);
      }
    };

    if (!curArch) {
      const empty = document.createElement("div");
      empty.className = "creatorDetailEmpty";
      const h4 = document.createElement("h4");
      h4.textContent = "Select an Archetype";
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "Choose a " + e.name + " archetype on the left to view features unlocked through Level " + e.levels + ".";
      empty.append(h4, p);
      detailEl.append(empty);
    } else {
      const dHead = document.createElement("div");
      dHead.className = "creatorDetailHead creatorDetailHero";
      const dTitle = document.createElement("div");
      dTitle.className = "creatorDetailTitle";
      const h4 = document.createElement("h4");
      h4.textContent = curArch.name;
      const sTag = document.createElement("small");
      sTag.className = "muted";
      sTag.textContent = _crSource(curArch.source || "Player's Handbook");
      dTitle.append(h4, sTag);
      dHead.append(dTitle);
      const archArt = resolveArchetypeArtwork(curArch.name, e.name);
      if (archArt) {
        const artHost = document.createElement("div");
        if (!body.querySelector("#creatorArchetypeArtwork")) artHost.id = "creatorArchetypeArtwork";
        artHost.className = "swArtSlot swArtSlot--creator";
        artHost.dataset.archetypeArtwork = curArch.name;
        const fig = createArtworkFigure(archArt, {
          variant: "creator",
          onAllFailed: () => { artHost.hidden = true; }
        });
        if (fig) {
          artHost.append(fig);
          dHead.append(artHost);
        }
      }
      detailEl.append(dHead);

      // Archetype Feature Choices (gated by e.levels)
      if (typeof archetypeFeatureChoiceSpecs === "function") {
        const fakeSess = { archetypeFeatureChoices: prog.archetypeChoices || {} };
        const specs = archetypeFeatureChoiceSpecs(curArch, e.levels, fakeSess) || [];
        for (const spc of specs) {
          if (spc.kind === "knownManeuvers") continue;
          const opts = Array.isArray(spc.options) ? spc.options : [];
          if (!opts.length) continue;
          const fKey = spc.featureName || spc.key || "";
          const cBox = document.createElement("div");
          cBox.className = "creatorSubBox";
          cBox.dataset.archChoiceKey = fKey;
          const ch5 = document.createElement("h5");
          ch5.textContent = spc.label || fKey || "Archetype Option";
          cBox.append(ch5);
          const need = Math.max(1, Number(spc.count) || 1);
          const rawVal = prog.archetypeChoices[fKey];
          const curArr = Array.isArray(rawVal) ? rawVal.filter(Boolean) : (rawVal ? [rawVal] : []);
          const archPicker = _createCreatorChoicePicker({
            dataset: { archChoicePicker: fKey },
            ariaLabel: spc.label || fKey || "Archetype choice",
            label: opts.length > 14 ? (spc.label || fKey || "Archetype Option") : "",
            options: opts,
            selected: curArr,
            count: need,
            kind: spc.kind || "",
            placeholder: "Search " + String(spc.label || "options").toLowerCase() + "…",
            collapsible: opts.length > 14,
            expandKey: "archChoice:" + fKey,
            defaultExpanded: curArr.length < need,
            onChange: nextVal => {
              setCreatorArchetypeChoice(_creatorDraft, fKey, need === 1 ? (Array.isArray(nextVal) ? (nextVal[0] || "") : (nextVal || "")) : (Array.isArray(nextVal) ? nextVal.filter(Boolean) : (nextVal ? [nextVal] : [])));
              rerenderStep7();
            }
          });
          cBox.append(archPicker);
          detailEl.append(cBox);
        }
      }

      // Unlocked & Upcoming Archetype Features (Open Cards + Single Locked Disclosure)
      const parsedArch = parsedArchetypeFeatures(curArch.name, e.name);
      const archHeadings = Array.isArray(curArch.features) && curArch.features.length
        ? curArch.features
        : (parsedArch instanceof Map ? [...parsedArch.keys()] : []);
      const unlocked = [];
      const upcoming = [];
      for (const heading of archHeadings) {
        const rawTxt = archetypeFeatureRule(curArch.name, e.name, heading);
        if (!rawTxt) continue;
        const meta = parseArchFeatureMeta(rawTxt, curArch.name);
        const rec = { name: heading, unlockLevel: meta.unlockLevel, badge: meta.badge, text: meta.body || rawTxt };
        if (meta.unlockLevel > e.levels) upcoming.push(rec);
        else unlocked.push(rec);
      }
      if (unlocked.length) {
        const fBox = document.createElement("div");
        fBox.className = "creatorSubBox creatorFeaturePreviewList";
        const fTitle = document.createElement("h5");
        fTitle.textContent = "Unlocked Features (Level " + (e.levels <= 3 ? e.levels : ("3–" + e.levels)) + ")";
        fBox.append(fTitle);
        for (const f of unlocked) {
          _appendCreatorFeatureCard(fBox, f.name, f.badge || (f.unlockLevel ? ("Level " + f.unlockLevel) : ""), f.text);
        }
        detailEl.append(fBox);
      }
      if (upcoming.length) {
        const upBox = document.createElement("div");
        upBox.className = "creatorSubBox";
        const upDet = document.createElement("details");
        upDet.className = "binderLockedDetails";
        upDet.dataset.lockedGroup = "upcoming-archetype";
        const upSum = document.createElement("summary");
        const upLbl = document.createElement("span");
        upLbl.textContent = "Upcoming Archetype Features (Higher Levels)";
        const upCnt = document.createElement("span");
        upCnt.className = "featureLevel";
        upCnt.textContent = String(upcoming.length);
        upSum.append(upLbl, upCnt);
        upDet.append(upSum);
        const upBody = document.createElement("div");
        upBody.className = "binderLockedBody";
        for (const f of upcoming) {
          _appendCreatorFeatureCard(upBody, f.name, f.badge || (f.unlockLevel ? ("Level " + f.unlockLevel) : ""), f.text);
        }
        upDet.append(upBody);
        upBox.append(upDet);
        detailEl.append(upBox);
      }
    }

    search.addEventListener("input", () => {
      _creatorArchQueries[qKey] = search.value;
      renderArchList();
    });
    if (srcSel) {
      srcSel.addEventListener("change", () => {
        _creatorArchSources[qKey] = srcSel.value;
        renderArchList();
      });
    }
    renderArchList();
    split.append(listEl, detailEl);
    sec.append(split);
    body.append(sec);
  }
}

// ── Step 8: Conditional Cumulative ASI & Feats ───────────────────────────────

function _renderStep8Advancement(body) {
  const prog = _ensureProgressionDraft(_creatorDraft);
  const slots = creatorAsiSlotList(_creatorDraft);
  const totLvl = creatorTotalLevel(_creatorDraft);
  const rerenderStep8 = () => _rerenderCreatorStepPreservingState(_renderStep8Advancement);

  if (!slots.length) {
    const emptySec = document.createElement("section");
    emptySec.className = "creatorStubCard";
    const h3 = document.createElement("h3");
    h3.textContent = "No Ability Score Improvements Unlocked";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Ability Score Improvement / Feat slots unlock at Level 4+ in a class.";
    emptySec.append(h3, p);
    body.append(emptySec);
    return;
  }

  // Live Cumulative Ability Strip
  const cumAll = creatorCumulativeAbilityScores(_creatorDraft);
  const topSec = document.createElement("section");
  topSec.className = "creatorSection";
  const topHead = document.createElement("div");
  topHead.className = "creatorSectionHead";
  const topH = document.createElement("h3");
  topH.className = "creatorSectionTitle";
  topH.textContent = "Ability Score Improvements & Feats (" + slots.length + " slot" + (slots.length === 1 ? "" : "s") + ")";
  const topMeta = document.createElement("span");
  topMeta.className = "muted creatorMetaCount";
  topMeta.textContent = "Maximum ability score: 20";
  topHead.append(topH, topMeta);
  topSec.append(topHead);

  const abStrip = document.createElement("div");
  abStrip.id = "creatorAsiAbilityStrip";
  abStrip.className = "creatorReviewAbilities";
  for (const ab of _crAbilitiesList()) {
    const sc = cumAll.scores[ab] ?? 10;
    const cell = document.createElement("div");
    cell.className = "creatorReviewAbCell";
    const lbl = document.createElement("small");
    lbl.className = "muted";
    lbl.textContent = ab;
    const mEl = document.createElement("strong");
    mEl.textContent = creatorFormatSigned(creatorAbilityModifier(sc));
    const sEl = document.createElement("span");
    sEl.textContent = String(sc);
    cell.append(lbl, mEl, sEl);
    abStrip.append(cell);
  }
  topSec.append(abStrip);
  body.append(topSec);

  const progState = _ensureProgressionDraft(_creatorDraft);
  if (progState.lastAsiNotice) {
    const banner = document.createElement("div");
    banner.id = "creatorStep8Notice";
    banner.className = "creatorNoticeBanner";
    banner.setAttribute("role", "status");
    const msg = document.createElement("span");
    msg.textContent = progState.lastAsiNotice;
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.className = "creatorNoticeDismiss";
    dismiss.textContent = "Dismiss";
    dismiss.addEventListener("click", () => {
      progState.lastAsiNotice = "";
      rerenderStep8();
    });
    banner.append(msg, dismiss);
    body.append(banner);
  }

  const allFeats = _crFeatCatalog();
  const allAbs = _crAbilitiesList();

  for (const sInfo of slots) {
    const slot = _ensureAsiSlot(_creatorDraft, sInfo.key);
    const baseCum = creatorCumulativeAbilityScores(_creatorDraft, sInfo.key);

    const card = document.createElement("section");
    card.className = "creatorSection creatorAsiSlotCard";
    card.dataset.asiSlot = sInfo.key;

    const head = document.createElement("div");
    head.className = "creatorSectionHead";
    const h4 = document.createElement("h4");
    h4.className = "creatorSectionTitle";
    h4.textContent = sInfo.label;

    const modeGrp = document.createElement("div");
    modeGrp.className = "creatorModeGroup";
    const asiBtn = document.createElement("button");
    asiBtn.type = "button";
    asiBtn.className = "pickerChip" + (slot.mode !== "feat" ? " is-selected" : "");
    asiBtn.dataset.asiModeBtn = "asi";
    asiBtn.setAttribute("aria-pressed", String(slot.mode !== "feat"));
    asiBtn.textContent = "Ability Score Improvement";
    asiBtn.addEventListener("click", () => {
      if (slot.mode !== "asi") {
        setCreatorAsiSlot(_creatorDraft, sInfo.key, { mode: "asi" });
        rerenderStep8();
      }
    });
    const featBtn = document.createElement("button");
    featBtn.type = "button";
    featBtn.className = "pickerChip" + (slot.mode === "feat" ? " is-selected" : "");
    featBtn.dataset.asiModeBtn = "feat";
    featBtn.setAttribute("aria-pressed", String(slot.mode === "feat"));
    featBtn.textContent = "Feat";
    featBtn.addEventListener("click", () => {
      if (slot.mode !== "feat") {
        setCreatorAsiSlot(_creatorDraft, sInfo.key, { mode: "feat" });
        rerenderStep8();
      }
    });
    modeGrp.append(asiBtn, featBtn);
    head.append(h4, modeGrp);
    card.append(head);

    if (slot.mode !== "feat") {
      // ASI Mode (+2 one ability vs +1 two abilities)
      const splitBar = document.createElement("div");
      splitBar.className = "pickerChips";
      const p2Btn = document.createElement("button");
      p2Btn.type = "button";
      p2Btn.className = "pickerChip" + (slot.asiSplit !== "plus1" ? " is-selected" : "");
      p2Btn.dataset.asiSplitBtn = "plus2";
      p2Btn.textContent = "+2 to one ability";
      p2Btn.addEventListener("click", () => {
        setCreatorAsiSlot(_creatorDraft, sInfo.key, { asiSplit: "plus2", plus1a: "", plus1b: "" });
        rerenderStep8();
      });
      const p1Btn = document.createElement("button");
      p1Btn.type = "button";
      p1Btn.className = "pickerChip" + (slot.asiSplit === "plus1" ? " is-selected" : "");
      p1Btn.dataset.asiSplitBtn = "plus1";
      p1Btn.textContent = "+1 to two abilities";
      p1Btn.addEventListener("click", () => {
        setCreatorAsiSlot(_creatorDraft, sInfo.key, { asiSplit: "plus1", plus2: "" });
        rerenderStep8();
      });
      splitBar.append(p2Btn, p1Btn);
      card.append(splitBar);

      const abChips = document.createElement("div");
      abChips.className = "pickerChips creatorAsiChips";
      for (const ab of allAbs) {
        const cur = baseCum.scores[ab] ?? 10;
        const delta = slot.asiSplit === "plus1" ? 1 : 2;
        const next = Math.min(CREATOR_ABILITY_CAP, cur + delta);
        const wouldExceed = (cur + delta) > CREATOR_ABILITY_CAP;
        const isSel = slot.asiSplit === "plus1"
          ? (slot.plus1a === ab || slot.plus1b === ab)
          : (slot.plus2 === ab);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pickerChip" + (isSel ? " is-selected" : "");
        btn.dataset.asiAbility = ab;
        btn.setAttribute("aria-pressed", String(isSel));
        btn.disabled = !isSel && (wouldExceed || (slot.asiSplit === "plus1" && Boolean(slot.plus1a && slot.plus1b)));
        btn.textContent = ab + " (" + cur + " → " + next + ")";
        btn.addEventListener("click", () => {
          if (slot.asiSplit === "plus1") {
            if (slot.plus1a === ab) setCreatorAsiSlot(_creatorDraft, sInfo.key, { plus1a: slot.plus1b, plus1b: "" });
            else if (slot.plus1b === ab) setCreatorAsiSlot(_creatorDraft, sInfo.key, { plus1b: "" });
            else if (!slot.plus1a) setCreatorAsiSlot(_creatorDraft, sInfo.key, { plus1a: ab });
            else if (!slot.plus1b) setCreatorAsiSlot(_creatorDraft, sInfo.key, { plus1b: ab });
          } else {
            setCreatorAsiSlot(_creatorDraft, sInfo.key, { plus2: isSel ? "" : ab });
          }
          rerenderStep8();
        });
        abChips.append(btn);
      }
      card.append(abChips);
    } else {
      // Feat Mode
      const search = document.createElement("input");
      search.type = "search";
      search.className = "creatorInlineSearch";
      search.placeholder = "Search feats (" + allFeats.length + ")…";
      search.value = _creatorAsiFeatQueries[sInfo.key] || "";
      search.setAttribute("aria-label", "Search feats for " + sInfo.label);
      card.append(search);

      const listEl = document.createElement("div");
      listEl.className = "creatorFeatList";
      listEl.dataset.asiFeatList = sInfo.key;

      const renderFeatList = () => {
        listEl.replaceChildren();
        const q = _crNorm(_creatorAsiFeatQueries[sInfo.key] || "");
        const filtered = allFeats.filter(f => !q || _crNorm(f.name).includes(q) || _crNorm(f.rules || f.summary || f.description || "").includes(q));
        for (const f of filtered.slice(0, 80)) {
          const isSel = _crNorm(slot.featName) === _crNorm(f.name);
          const ev = isSel
            ? { canSelect: true, canAutoUnlock: false, metDirectly: true, reason: "" }
            : evaluateCreatorAsiFeatChoice(_creatorDraft, sInfo.key, f.name);
          const canAuto = !isSel && Boolean(ev.canAutoUnlock);
          const isLocked = !isSel && !ev.canSelect;
          const row = document.createElement("div");
          row.className = "creatorPickRow" + (isSel ? " is-selected" : (canAuto ? " is-auto-unlock" : (isLocked ? " is-locked" : "")));
          row.dataset.featName = f.name;
          const inspectBtn = document.createElement("button");
          inspectBtn.type = "button";
          inspectBtn.className = "creatorPickMain rowTrigger";
          const nm = document.createElement("strong");
          nm.textContent = f.name;
          const meta = document.createElement("small");
          meta.className = "muted";
          meta.textContent = isLocked
            ? ("Locked: " + ev.reason)
            : (canAuto ? ev.reason : (f.prerequisite ? ("Prerequisite: " + f.prerequisite) : _crSource(f.source || "Player's Handbook")));
          inspectBtn.append(nm, meta);
          inspectBtn.addEventListener("click", () => {
            openRuleElement({ kind: "feat", name: f.name }, { trigger: inspectBtn, readOnly: true });
          });
          const selectBtn = document.createElement("button");
          selectBtn.type = "button";
          selectBtn.className = "pickerSelectBtn";
          selectBtn.setAttribute("aria-pressed", String(isSel));
          selectBtn.textContent = isSel ? "Selected" : (canAuto ? "Add + Prereq" : "Select");
          selectBtn.disabled = isLocked;
          if (selectBtn.disabled && ev.reason) selectBtn.setAttribute("aria-label", "Select " + f.name + " (" + ev.reason + ")");
          selectBtn.addEventListener("click", () => {
            selectCreatorAsiFeat(_creatorDraft, sInfo.key, f.name);
            rerenderStep8();
          });
          row.append(inspectBtn, selectBtn);
          listEl.append(row);
        }
      };
      search.addEventListener("input", () => {
        _creatorAsiFeatQueries[sInfo.key] = search.value;
        renderFeatList();
      });
      renderFeatList();
      card.append(listEl);

      // Selected Feat Sub-Choices (+1 ability, choice, multiChoice, powers)
      const fRec = _crFindFeat(slot.featName);
      if (fRec) {
        const fMeta = creatorFeatChoiceMeta(fRec, _creatorDraft);
        if (fMeta.needsAbilityChoice) {
          const abBox = document.createElement("div");
          abBox.className = "creatorSubBox";
          const ah5 = document.createElement("h5");
          ah5.textContent = fRec.name + " · +1 Ability Increase";
          abBox.append(ah5);
          const chips = document.createElement("div");
          chips.className = "pickerChips";
          for (const ab of fMeta.abilityOptions) {
            const cur = baseCum.scores[ab] ?? 10;
            const atCap = cur >= CREATOR_ABILITY_CAP;
            const next = Math.min(CREATOR_ABILITY_CAP, cur + 1);
            const isSel = slot.featAbilityChoice === ab;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "pickerChip" + (isSel ? " is-selected" : "");
            btn.setAttribute("aria-pressed", String(isSel));
            btn.textContent = ab + " (" + cur + " → " + next + (atCap ? " · at cap 20" : "") + ")";
            btn.addEventListener("click", () => {
              setCreatorAsiSlot(_creatorDraft, sInfo.key, { featAbilityChoice: ab });
              rerenderStep8();
            });
            chips.append(btn);
          }
          abBox.append(chips);
          card.append(abBox);
        }
        if (fMeta.isPowerChoice) {
          const pSpec = _creatorAsiFeatPowerSpec(fRec, totLvl);
          if (pSpec) {
            const pBox = document.createElement("div");
            pBox.className = "creatorSubBox";
            const ph5 = document.createElement("h5");
            const curP = Array.isArray(slot.featPowersChoice) ? slot.featPowersChoice : [];
            ph5.textContent = fRec.name + " · Bonus " + pSpec.powerType + " Powers (" + curP.length + " / " + pSpec.totalCount + ")";
            pBox.append(ph5);
            const eligible = _crPowerCatalog().filter(pw =>
              pw && _crNorm(pw.type) === _crNorm(pSpec.powerType) && (Number(pw.level) || 0) <= pSpec.maxLevel
            );
            const pChips = document.createElement("div");
            pChips.className = "pickerChips";
            for (const pw of eligible.slice(0, 40)) {
              const isSel = curP.includes(pw.name);
              const btn = document.createElement("button");
              btn.type = "button";
              btn.className = "pickerChip" + (isSel ? " is-selected" : "");
              btn.disabled = !isSel && curP.length >= pSpec.totalCount;
              btn.textContent = pw.name + " (" + (pw.level === 0 ? "At-will" : ("L" + pw.level)) + ")";
              btn.addEventListener("click", () => {
                const next = isSel ? curP.filter(x => x !== pw.name) : [...curP, pw.name].slice(0, pSpec.totalCount);
                setCreatorAsiSlot(_creatorDraft, sInfo.key, { featPowersChoice: next });
                rerenderStep8();
              });
              pChips.append(btn);
            }
            pBox.append(pChips);
            card.append(pBox);
          }
        } else if (fMeta.choiceCount > 0 && fMeta.choiceOptions.length > 0) {
          const cBox = document.createElement("div");
          cBox.className = "creatorSubBox";
          const ch5 = document.createElement("h5");
          ch5.textContent = fRec.name + " · " + fMeta.choiceLabel;
          cBox.append(ch5);
          const curAsiFeatSel = fMeta.choiceCount === 1
            ? (slot.featChoice ? [slot.featChoice] : [])
            : (Array.isArray(slot.featMultiChoice) ? slot.featMultiChoice.filter(Boolean) : []);
          const asiFeatPicker = _createCreatorChoicePicker({
            dataset: { asiFeatChoicePicker: sInfo.key },
            ariaLabel: fMeta.choiceLabel,
            label: fMeta.choiceOptions.length > 14 ? fMeta.choiceLabel : "",
            options: fMeta.choiceOptions,
            selected: curAsiFeatSel,
            count: fMeta.choiceCount,
            kind: fMeta.choiceKind || "",
            placeholder: "Search " + String(fMeta.choiceLabel || "options").toLowerCase() + "…",
            collapsible: fMeta.choiceOptions.length > 14,
            expandKey: "asiFeatChoice:" + sInfo.key,
            defaultExpanded: curAsiFeatSel.length < fMeta.choiceCount,
            onChange: nextVal => {
              if (fMeta.choiceCount === 1) {
                setCreatorAsiSlot(_creatorDraft, sInfo.key, { featChoice: Array.isArray(nextVal) ? (nextVal[0] || "") : (nextVal || "") });
              } else {
                setCreatorAsiSlot(_creatorDraft, sInfo.key, { featMultiChoice: Array.isArray(nextVal) ? nextVal.filter(Boolean) : (nextVal ? [nextVal] : []) });
              }
              rerenderStep8();
            }
          });
          cBox.append(asiFeatPicker);
          card.append(cBox);
        }
      }
    }
    body.append(card);
  }
}

function _captureCreatorFocus(dlg) {
  if (!dlg || !dlg.open || typeof document === "undefined") return null;
  const active = document.activeElement;
  if (!active || !dlg.contains(active)) return null;
  const asiSlotEl = typeof active.closest === "function" ? active.closest("[data-asi-slot]") : null;
  return {
    id: active.id || "",
    step: active.classList?.contains("creatorStepBtn") ? (active.dataset?.step || "") : "",
    pbInc: active.dataset?.pbInc || "",
    pbDec: active.dataset?.pbDec || "",
    arraySelect: active.dataset?.arraySelect || "",
    gearMode: active.dataset?.step6GearMode || "",
    gearLine: active.dataset?.lineIndex || "",
    gearOpt: active.dataset?.optionIndex || "",
    expertiseSkill: active.dataset?.expertiseSkill || "",
    asiSlot: asiSlotEl?.dataset?.asiSlot || "",
    asiOpt: asiSlotEl ? (active.dataset?.opt || "") : "",
    asiOptionIndex: active.dataset?.asiOptionIndex || "",
    asiMode: active.dataset?.asiModeBtn || "",
    asiSplit: active.dataset?.asiSplitBtn || "",
    asiAbility: active.dataset?.asiAbility || ""
  };
}

function _restoreCreatorFocus(dlg, snap) {
  if (!dlg || !dlg.open || !snap || typeof document === "undefined") return;
  const active = document.activeElement;
  if (active && dlg.contains(active) && !active.disabled && !active.hidden) return;
  const tryFocus = (el) => {
    if (!el || !el.isConnected || el.disabled || el.hidden || typeof el.focus !== "function") return false;
    el.focus({ preventScroll: true });
    return true;
  };
  const esc = (v) => (typeof CSS !== "undefined" && typeof CSS.escape === "function") ? CSS.escape(String(v)) : String(v).replace(/["\\]/g, "\\$&");
  if (snap.pbInc && (tryFocus(dlg.querySelector(`[data-pb-inc="${esc(snap.pbInc)}"]`)) || tryFocus(dlg.querySelector(`[data-pb-dec="${esc(snap.pbInc)}"]`)))) return;
  if (snap.pbDec && (tryFocus(dlg.querySelector(`[data-pb-dec="${esc(snap.pbDec)}"]`)) || tryFocus(dlg.querySelector(`[data-pb-inc="${esc(snap.pbDec)}"]`)))) return;
  if (snap.arraySelect && tryFocus(dlg.querySelector(`[data-array-select="${esc(snap.arraySelect)}"]`))) return;
  if (snap.gearMode && tryFocus(dlg.querySelector(`[data-step6-gear-mode="${esc(snap.gearMode)}"]`))) return;
  if (snap.gearLine && snap.gearOpt && tryFocus(dlg.querySelector(`[data-line-index="${esc(snap.gearLine)}"][data-option-index="${esc(snap.gearOpt)}"]`))) return;
  if (snap.expertiseSkill && tryFocus(dlg.querySelector(`[data-expertise-skill="${esc(snap.expertiseSkill)}"]`))) return;
  if (snap.asiOptionIndex && tryFocus(dlg.querySelector(`[data-asi-option-index="${esc(snap.asiOptionIndex)}"]`))) return;
  if (snap.asiSlot) {
    const slotRoot = dlg.querySelector(`[data-asi-slot="${esc(snap.asiSlot)}"]`);
    if (slotRoot) {
      if (snap.asiOpt && tryFocus(slotRoot.querySelector(`button[data-opt="${esc(snap.asiOpt)}"]`))) return;
      if (snap.asiMode && tryFocus(slotRoot.querySelector(`[data-asi-mode-btn="${esc(snap.asiMode)}"]`))) return;
      if (snap.asiSplit && tryFocus(slotRoot.querySelector(`[data-asi-split-btn="${esc(snap.asiSplit)}"]`))) return;
      if (snap.asiAbility && tryFocus(slotRoot.querySelector(`[data-asi-ability="${esc(snap.asiAbility)}"]`))) return;
    }
  }
  if (snap.step && tryFocus(dlg.querySelector(`#creatorStepper .creatorStepBtn[data-step="${esc(snap.step)}"]`))) return;
  if (snap.id && tryFocus(document.getElementById(snap.id))) return;
  tryFocus(document.getElementById("creatorModalTitle"));
}

function _rerenderCreatorStepPreservingState(renderFn) {
  const dlg = document.getElementById("characterCreatorModal");
  const curBody = document.getElementById("creatorBody");
  if (!curBody) return;
  const focusSnap = _captureCreatorFocus(dlg);
  const prevScroll = curBody.scrollTop;
  curBody.replaceChildren();
  renderFn(curBody);
  _renderCreatorStepper();
  _renderCreatorHeaderAndFooter();
  curBody.scrollTop = prevScroll;
  _restoreCreatorFocus(dlg, focusSnap);
}

function _renderCreatorPrereqBar(body) {
  const bar = document.createElement("div");
  bar.id = "creatorPrereqBar";
  bar.className = "prereqOverrideBar creatorPrereqBar";
  const globalIgnore = Boolean(getGlobalRules()?.ignorePrerequisites);
  const draftOv = typeof normalizeIgnorePrerequisitesOverride === "function"
    ? normalizeIgnorePrerequisitesOverride(_creatorDraft?.ignorePrerequisites)
    : (typeof _creatorDraft?.ignorePrerequisites === "boolean" ? _creatorDraft.ignorePrerequisites : null);
  const isOverriding = draftOv !== null && draftOv !== globalIgnore;

  const lead = document.createElement("div");
  lead.className = "prereqOverrideLead";
  const lbl = document.createElement("span");
  lbl.id = "creatorPrereqLabel";
  lbl.className = "prereqOverrideLabel";
  lbl.textContent = "Prerequisites";
  lead.append(lbl);

  const grp = document.createElement("div");
  grp.className = "abilityModeToggle prereqOverrideToggle";
  grp.setAttribute("role", "group");
  grp.setAttribute("aria-labelledby", "creatorPrereqLabel");
  const overrideVal = !globalIgnore;
  const opts = [
    { key: "inherit", label: "Use global (" + (globalIgnore ? "Bypass" : "RAW") + ")", val: null, active: !isOverriding },
    { key: overrideVal ? "true" : "false", label: globalIgnore ? "Enforce RAW" : "Bypass", val: overrideVal, active: isOverriding }
  ];
  for (const o of opts) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "abilityModeBtn" + (o.active ? " is-active" : "");
    btn.dataset.creatorPrereq = o.key;
    btn.setAttribute("aria-pressed", String(o.active));
    btn.textContent = o.label;
    btn.addEventListener("click", () => {
      if (_creatorDraft.ignorePrerequisites === o.val) return;
      _creatorDraft.ignorePrerequisites = o.val;
      _renderCreatorModal();
    });
    grp.append(btn);
  }
  bar.append(lead, grp);
  body.append(bar);
}

function _renderCreatorModal() {
  const dlg = document.getElementById("characterCreatorModal");
  const body = document.getElementById("creatorBody");
  if (!body) return;
  const focusSnap = _captureCreatorFocus(dlg);
  const visSteps = creatorVisibleSteps(_creatorDraft);
  if (!visSteps.some(s => s.num === _creatorDraft.step)) {
    _creatorDraft.step = (_creatorDraft.step === 5 || _creatorDraft.step === 7 || _creatorDraft.step === 8) ? 6 : (visSteps[0]?.num || 1);
  }
  body.replaceChildren();
  _renderCreatorStepper();
  _renderCreatorHeaderAndFooter();
  const prereqHost = document.getElementById("creatorHeaderPrereqSlot") || body;
  if (prereqHost !== body) prereqHost.replaceChildren();
  _renderCreatorPrereqBar(prereqHost);

  if (_creatorQbNotice) {
    const banner = document.createElement("div");
    banner.id = "creatorQuickBuildBanner";
    banner.className = "creatorNoticeBanner";
    banner.setAttribute("role", "status");
    const msgSpan = document.createElement("span");
    msgSpan.textContent = _creatorQbNotice;
    const dismissBtn = document.createElement("button");
    dismissBtn.type = "button";
    dismissBtn.id = "creatorQuickBuildBannerDismiss";
    dismissBtn.className = "creatorNoticeDismiss";
    dismissBtn.textContent = "Dismiss";
    dismissBtn.addEventListener("click", () => {
      _creatorQbNotice = "";
      banner.remove();
    });
    banner.append(msgSpan, dismissBtn);
    body.append(banner);
  }

  const stepMeta = visSteps.find(s => s.num === _creatorDraft.step) || visSteps[0];
  if (stepMeta.num !== 3) _creatorStep3EditSpeciesAsi = false;
  if (stepMeta.num === 1) {
    _renderStep1IdentityAndSpecies(body);
  } else if (stepMeta.num === 2) {
    _renderStep2ClassL1(body);
  } else if (stepMeta.num === 3) {
    _renderStep3AbilityScores(body);
  } else if (stepMeta.num === 4) {
    _renderStep4Background(body);
  } else if (stepMeta.num === 7) {
    _renderStep7Archetypes(body);
  } else if (stepMeta.num === 8) {
    _renderStep8Advancement(body);
  } else if (stepMeta.num === 5) {
    _renderStep5PowersAndOptions(body);
  } else {
    _renderStep6GearAndReview(body);
  }
  _restoreCreatorFocus(dlg, focusSnap);
}

function getCreatorDraft() {
  return _creatorDraft;
}

function resetCreatorDraft() {
  _creatorDraft = createEmptyCreatorDraft();
  _creatorSpeciesQuery = "";
  _creatorSpeciesSource = "all";
  _creatorExpandedPickers.clear();
  _creatorStep3EditSpeciesAsi = false;
  _creatorBgQuery = "";
  _creatorBgSource = "all";
  _creatorBgFeatQuery = "";
  _creatorForcePowerQuery = "";
  _creatorForcePowerAlign = "all";
  _creatorForcePowerLevel = "all";
  _creatorForceAvailOnly = false;
  _creatorTechPowerQuery = "";
  _creatorTechPowerLevel = "all";
  _creatorFeatPowerQuery = "";
  _creatorFeatPowerAlign = "all";
  _creatorOptionQueries = { fightingStyle: "", fightingMastery: "", lightsaberForm: "", maneuver: "", classOption: "" };
  _creatorArchQueries = {};
  _creatorArchSources = {};
  _creatorAsiFeatQueries = {};
  _creatorShopQuery = "";
  _creatorShopCategory = "all";
  _creatorQbOpen = false;
  _creatorQbSpecies = "";
  _creatorQbClass = "";
  _creatorQbLevel = "";
  _creatorQbNotice = "";
  _creatorQbBusy = false;
  return _creatorDraft;
}

function openCharacterCreator(trigger = null, opts = {}) {
  const dlg = _ensureCreatorModal();
  const qfWrap = document.getElementById("creatorQuickFillGroup");
  const qfMenuBtn = document.getElementById("creatorQuickFillMenuBtn");
  if (qfWrap) qfWrap.classList.remove("is-open");
  if (qfMenuBtn) qfMenuBtn.setAttribute("aria-expanded", "false");
  if (opts && opts.reset) resetCreatorDraft();
  if (!dlg.open) dlg._trigger = trigger || document.activeElement || null;
  _renderCreatorModal();
  if (!dlg.open) dlg.showModal();
  document.getElementById("creatorModalTitle")?.focus({ preventScroll: true });
  if (typeof SW5E_SPECIES_FLAVOR === "undefined") {
    loadLazyScript("catalogs/species-flavor.js").then(() => {
      if (dlg.open && _creatorDraft.step === 1 && typeof _syncCreatorStep1SpeciesFlavor === "function") {
        _syncCreatorStep1SpeciesFlavor();
      }
    }).catch(() => {});
  }
  return dlg;
}
