/* ============================================================================
   SW5e Character Viewer — Quick Build Auto-Complete Engine (Lazy-Loaded)
   Pass 4R.14 / 4R.14.R1 / 4R.14.R2 / 4R.14.R3: Pure, deterministic, null-safe, metadata-driven
   Quick Build engine over Creator drafts.
   Excluded from static index.html <script> tags; precached in sw.js shell.
   Zero hardcoded class/species/archetype/feat/power/item names; zero runtime
   prose regex scraping.
   ============================================================================ */

const _QB_ABILITIES = Object.freeze([
  "Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"
]);

const _QB_FALLBACK_NAMES = Object.freeze([
  "Kaelen Vos", "Sera Ordo", "Taren Kel", "Lyra Solis", "Dax Corvus",
  "Mira Vane", "Joren Tarn", "Nadia Korr", "Rylan Fey", "Vex Alar"
]);

const _QB_PB_COST = Object.freeze({
  8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9
});

// Compact verified 27-point-buy templates mapped onto effPriority[0..5]
// Every template sums to exact 27/27 Point Buy cost.
const _QB_PB_TEMPLATES = Object.freeze([
  [15, 15, 15, 8, 8, 8],
  [15, 15, 14, 10, 8, 8],
  [15, 15, 13, 12, 8, 8],
  [15, 15, 13, 10, 10, 8],
  [15, 14, 14, 12, 8, 8],
  [15, 14, 14, 10, 10, 8],
  [15, 14, 13, 12, 10, 8],
  [14, 14, 14, 12, 10, 8],
  [14, 14, 14, 12, 9, 9],
  [14, 15, 15, 10, 8, 8],
  [14, 15, 14, 10, 10, 8],
  [14, 15, 14, 12, 8, 8],
  [14, 15, 13, 12, 10, 8],
  [15, 14, 15, 10, 8, 8],
  [14, 14, 15, 12, 8, 8],
  [14, 14, 15, 10, 10, 8],
  [13, 15, 15, 12, 8, 8],
  [15, 13, 15, 12, 8, 8],
  [14, 15, 14, 11, 9, 8],
  [15, 14, 14, 11, 9, 8],
  [13, 15, 14, 12, 10, 8],
  [13, 14, 15, 12, 10, 8]
]);

const _QB_STD_ARRAY_PERMS = Object.freeze([
  [15, 14, 13, 12, 10, 8],
  [14, 15, 13, 12, 10, 8],
  [15, 13, 14, 12, 10, 8],
  [14, 13, 15, 12, 10, 8],
  [13, 15, 14, 12, 10, 8],
  [13, 14, 15, 12, 10, 8]
]);

function _qbNorm(v) {
  return String(v || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _qbMod(score) {
  return Math.floor(((Number(score) || 10) - 10) / 2);
}

function _qbCreateRng(seed) {
  let state = (Number.isFinite(Number(seed)) ? Math.floor(Number(seed)) : 1138) >>> 0;
  if (state === 0) state = 1138;
  return function nextRand() {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function _qbPickIndex(len, rng) {
  if (!(len > 0)) return 0;
  return Math.min(len - 1, Math.floor((rng ? rng() : 0) * len));
}

let _qbAutoSeedCounter = 0;
function _qbNextAutoSeed() {
  _qbAutoSeedCounter = (_qbAutoSeedCounter + 1) >>> 0;
  const nowPart = (Date.now() & 0xffffffff) >>> 0;
  const randPart = Math.floor(Math.random() * 0x7fffffff) >>> 0;
  const mixed = (nowPart ^ randPart ^ Math.imul(_qbAutoSeedCounter, 0x9e3779b1)) >>> 0;
  return mixed || 1138;
}

function _qbPickFromList(list, rng, hasExplicitSeed, maxPool = 0) {
  if (!Array.isArray(list) || !list.length) return undefined;
  if (!hasExplicitSeed || !rng || list.length === 1) return list[0];
  const cap = maxPool > 0 ? Math.min(list.length, maxPool) : list.length;
  return list[_qbPickIndex(cap, rng)];
}

function _qbShuffleDeterministic(list, rng, hasExplicitSeed) {
  if (!Array.isArray(list) || list.length <= 1 || !hasExplicitSeed || !rng) return [...(list || [])];
  return list
    .map(v => ({ v, tie: rng() }))
    .sort((a, b) => a.tie - b.tie)
    .map(x => x.v);
}

const _QB_VALID_TAGS = Object.freeze([
  "melee", "ranged", "finesse", "twoHanded", "dualWield", "shield",
  "unarmed", "heavyArmor", "lightArmor", "lightweapon", "blaster", "explosive",
  "force", "tech", "defense", "mobility", "control", "support", "damage", "stealth", "companion"
]);

function _qbPickTopK(scoredItems, rng, hasExplicitSeed, band = 2) {
  if (!Array.isArray(scoredItems) || !scoredItems.length) return null;
  if (!hasExplicitSeed || !rng) return scoredItems[0];
  const topScore = scoredItems[0].sc;
  const topBand = scoredItems.filter(x => x.sc >= topScore - band);
  return topBand[_qbPickIndex(topBand.length, rng)] || scoredItems[0];
}

function _qbHasCompanion(draft) {
  if (!draft) return false;
  const clsEntries = typeof creatorClassEntries === "function" ? creatorClassEntries(draft) : [];
  for (const e of clsEntries) {
    if ((e.record?.effects || []).some(ef => ef && ef.type === "companionGrant")) return true;
    const archName = draft.progression?.archetypes?.[e.name];
    const arch = archName && typeof _crFindArchetype === "function" ? _crFindArchetype(archName, e.name) : null;
    if ((arch?.effects || []).some(ef => ef && ef.type === "companionGrant")) return true;
  }
  return false;
}

/**
 * Shared mechanical synergy scorer for Fighting Styles, Fighting Masteries,
 * Lightsaber Forms, Maneuvers, Class Customizations, and Feats.
 * Consumes fixed-vocabulary quickBuildTags[] and structured effects[] only.
 * Zero hardcoded entity names; zero runtime prose regex scraping.
 */
function _qbScoreTagsAndEffects(entry, buildProfile, loadoutSummary, draft) {
  if (!entry) return 0;
  const bp = buildProfile || {
    castingKind: "None", casterTier: "none", weaponStyle: "melee",
    attackLane: "STR", rangeBias: "melee", armorTier: "light", combatRole: "striker"
  };
  const lo = loadoutSummary || null;
  const tags = Array.isArray(entry.quickBuildTags) ? entry.quickBuildTags : [];
  const hasCompanion = _qbHasCompanion(draft);

  const hasShield = lo ? Boolean(lo.hasShield) : false;
  const hasTwoHanded = lo ? Boolean(lo.hasTwoHanded) : false;
  const hasDoubleWeapon = lo ? Boolean(lo.hasDoubleWeapon) : false;
  const hasLightPair = lo ? Boolean(lo.hasLightPair) : false;
  const hasRanged = lo ? Boolean(lo.hasRanged) : (bp.rangeBias === "ranged");
  const hasBlaster = lo ? Boolean(lo.hasBlaster) : (bp.rangeBias === "ranged" && bp.attackLane === "DEX");
  const hasLightweapon = lo ? Boolean(lo.hasLightweapon) : (bp.castingKind === "Force" && bp.rangeBias === "melee");
  const hasFinesse = lo ? Boolean(lo.hasFinesse) : (bp.weaponStyle === "finesse" || bp.attackLane === "DEX");
  const hasExplosive = lo ? Boolean(lo.hasExplosive) : false;
  const isUnarmed = lo ? Boolean(lo.isUnarmed) : (bp.armorTier === "unarmored");
  const armorCat = lo ? String(lo.armorCategory || "none") : bp.armorTier;

  let sc = 0;

  for (const tag of tags) {
    switch (tag) {
      case "shield":
        sc += hasShield ? 18 : -28;
        break;
      case "twoHanded":
        if (hasShield) sc -= 26;
        else if (hasTwoHanded || hasDoubleWeapon) sc += 16;
        else if (hasRanged && bp.rangeBias === "ranged") sc -= 24;
        else sc -= 14;
        break;
      case "dualWield":
        if (hasShield) sc -= 24;
        else if (hasLightPair || hasDoubleWeapon) sc += 16;
        else sc -= 18;
        break;
      case "unarmed":
        if (isUnarmed || (bp.armorTier === "unarmored" && bp.rangeBias === "melee" && !hasLightweapon)) sc += 16;
        else sc -= 20;
        break;
      case "heavyArmor":
        if (armorCat === "heavy" || armorCat === "medium") sc += 14;
        else sc -= 24;
        break;
      case "lightArmor":
        if ((armorCat === "light" || armorCat === "none" || armorCat === "unarmored") && !hasShield) sc += 14;
        else sc -= 22;
        break;
      case "blaster":
        if (hasBlaster) sc += 16;
        else if (bp.rangeBias === "ranged") sc += 6;
        else sc -= 24;
        break;
      case "ranged":
        if (bp.rangeBias === "ranged" || hasRanged) sc += 12;
        else sc -= 24;
        break;
      case "melee":
        if (bp.rangeBias === "melee") sc += 10;
        else if (bp.attackLane === "DEX" && bp.rangeBias === "ranged") sc -= 22;
        else sc -= 10;
        break;
      case "finesse":
        if (bp.attackLane === "DEX" || bp.weaponStyle === "finesse" || hasFinesse) sc += 10;
        else sc -= 6;
        break;
      case "lightweapon":
        if (hasLightweapon) sc += 14;
        else if (bp.castingKind === "Force") sc += 4;
        else sc -= 16;
        break;
      case "explosive":
        sc += hasExplosive ? 14 : -20;
        break;
      case "force":
        sc += bp.castingKind === "Force" ? 12 : -20;
        break;
      case "tech":
        sc += bp.castingKind === "Tech" ? 12 : -20;
        break;
      case "companion":
        sc += hasCompanion ? 16 : -30;
        break;
      case "defense":
        sc += bp.combatRole === "frontline" ? 9 : (bp.combatRole === "support" || bp.combatRole === "controller" ? 6 : 4);
        break;
      case "damage":
        sc += bp.combatRole === "striker" ? 9 : (bp.combatRole === "frontline" || bp.combatRole === "skirmisher" ? 7 : 3);
        break;
      case "mobility":
        sc += bp.combatRole === "skirmisher" ? 9 : (bp.combatRole === "striker" || bp.combatRole === "frontline" ? 5 : 3);
        break;
      case "control":
        sc += bp.combatRole === "controller" ? 9 : (bp.combatRole === "frontline" || bp.combatRole === "support" ? 5 : 3);
        break;
      case "support":
        sc += bp.combatRole === "support" ? 9 : (bp.combatRole === "controller" ? 5 : 2);
        break;
      case "stealth":
        if (bp.weaponStyle === "finesse" || bp.combatRole === "skirmisher") sc += 8;
        else if (armorCat === "heavy") sc -= 8;
        else sc += 1;
        break;
      default:
        break;
    }
  }

  // Supplement with structured effects[] signals (critical for untagged entries & feats)
  const effects = Array.isArray(entry.effects) ? entry.effects : [];
  let effBonus = 0;
  for (const ef of effects) {
    if (!ef) continue;
    if (ef.type === "attackDamageMod" || ef.type === "critMod") {
      effBonus += (bp.combatRole === "striker" || bp.combatRole === "frontline") ? 4 : 2;
    } else if (ef.type === "acBonus" || ef.type === "defense" || ef.type === "damageReduction" || ef.type === "hpMod") {
      effBonus += bp.combatRole === "frontline" ? 4 : 3;
    } else if (ef.type === "speed") {
      effBonus += bp.combatRole === "skirmisher" ? 4 : 2;
    } else if (ef.type === "saveMod" || ef.type === "initiativeMod") {
      effBonus += 3;
    } else if (ef.type === "concentrationMod" || ef.type === "castingMod" || ef.type === "castingModifier" || ef.type === "pointPoolMod") {
      effBonus += bp.castingKind !== "None" ? 5 : -8;
    } else if (ef.type === "combatOptionGrant") {
      effBonus += 3;
    } else if (ef.type === "companionGrant") {
      effBonus += hasCompanion ? 4 : -12;
    }
  }
  // Cap effects[] contribution so declarative quickBuildTags stay primary
  sc += Math.max(-16, Math.min(12, effBonus));

  return sc;
}

function _qbCollectSelectedStyleNames(draft) {
  const names = new Set();
  for (const nm of (draft?.powersAndOptions?.fightingStyles || [])) {
    if (nm) names.add(_qbNorm(nm));
  }
  const coChoices = {
    ...(draft?.progression?.classOptionChoices || {}),
    ...(draft?.powersAndOptions?.classOptionChoices || {})
  };
  const styleCatalog = typeof _crFightingStylesCatalog === "function" ? _crFightingStylesCatalog() : [];
  const styleSet = new Set(styleCatalog.map(s => _qbNorm(s.name)));
  for (const vals of Object.values(coChoices)) {
    const arr = Array.isArray(vals) ? vals : (vals ? [vals] : []);
    for (const v of arr) {
      if (styleSet.has(_qbNorm(v))) names.add(_qbNorm(v));
    }
  }
  return names;
}

function _qbScoreFightingStyle(st, draft, buildProfile, loadoutSummary) {
  let sc = _qbScoreTagsAndEffects(st, buildProfile, loadoutSummary, draft);
  if (typeof combatOptionGrantSpec === "function" && combatOptionGrantSpec(st.name)) sc -= 1;
  return sc;
}

function _qbScoreFightingMastery(fm, draft, buildProfile, loadoutSummary) {
  let sc = _qbScoreTagsAndEffects(fm, buildProfile, loadoutSummary, draft);
  const selectedStyles = _qbCollectSelectedStyleNames(draft);
  if (selectedStyles.size) {
    const styles = typeof _crFightingStylesCatalog === "function" ? _crFightingStylesCatalog() : [];
    const matched = styles.some(st => selectedStyles.has(_qbNorm(st.name)) && _qbNorm(st.correspondingMastery) === _qbNorm(fm.name));
    if (matched) sc += 75;
  }
  if (typeof combatOptionGrantSpec === "function" && combatOptionGrantSpec(fm.name)) sc -= 1;
  return sc;
}

function _qbScoreLightsaberForm(lf, draft, buildProfile, loadoutSummary) {
  return _qbScoreTagsAndEffects(lf, buildProfile, loadoutSummary, draft);
}

function _qbScoreManeuver(mn, draft, buildProfile, loadoutSummary, priority) {
  const physPref = ["Strength", "Dexterity", "Constitution"].includes(priority?.[0]);
  let sc = _qbScoreTagsAndEffects(mn, buildProfile, loadoutSummary, draft);
  if (mn.type === (physPref ? "Physical" : "Mental")) sc += 6;
  else if (mn.type === "General") sc += 3;
  if (!mn.prerequisite) sc += 1;
  return sc;
}

function _qbScoreClassOption(opt, draft, buildProfile, loadoutSummary, grantSpec) {
  let sc = _qbScoreTagsAndEffects(opt, buildProfile, loadoutSummary, draft);
  const grantsCombatOption = (opt.effects || []).some(ef => ef && ef.type === "combatOptionGrant")
    || Boolean(opt.choiceSpec && opt.choiceSpec.grantsRuleElementKind);
  if (grantsCombatOption) sc -= 45;
  if (Number(opt.minLevel) >= 7) sc += 2;
  if (!grantSpec) sc += 2;
  if (!opt.choiceSpec) sc += 1;
  return sc;
}


function _qbCloneDraft(partialDraft) {
  const base = typeof createEmptyCreatorDraft === "function" ? createEmptyCreatorDraft() : null;
  if (!base) return null;
  if (!partialDraft || typeof partialDraft !== "object") return base;
  const copy = typeof structuredClone === "function"
    ? structuredClone(partialDraft)
    : JSON.parse(JSON.stringify(partialDraft));

  const mergeObj = (target, src) => {
    if (!src || typeof src !== "object" || Array.isArray(src)) return;
    for (const [k, v] of Object.entries(src)) {
      if (v === undefined) continue;
      if (v && typeof v === "object" && !Array.isArray(v) && target[k] && typeof target[k] === "object" && !Array.isArray(target[k])) {
        mergeObj(target[k], v);
      } else {
        target[k] = v;
      }
    }
  };
  mergeObj(base, copy);
  return base;
}

function _qbClassPriority(cls) {
  const qbPrio = Array.isArray(cls?.quickBuild?.abilityPriority) ? cls.quickBuild.abilityPriority : [];
  const valid = qbPrio.filter(a => _QB_ABILITIES.includes(a));
  if (valid.length === 6) return [...valid];
  const out = [...valid];
  const push = a => { if (_QB_ABILITIES.includes(a) && !out.includes(a)) out.push(a); };
  if (cls?.quickBuild?.primaryAbility) push(cls.quickBuild.primaryAbility);
  if (cls?.casterType === "Tech") push("Intelligence");
  if (cls?.casterType === "Force") { push("Wisdom"); push("Charisma"); }
  for (const st of (Array.isArray(cls?.savingThrows) ? cls.savingThrows : [])) push(st);
  for (const ab of ["Constitution", "Dexterity", "Wisdom", "Strength", "Intelligence", "Charisma"]) push(ab);
  return out;
}

function _qbSkillAbilityMap() {
  if (typeof skills === "object" && skills) return skills;
  return {
    Acrobatics: "Dexterity", "Animal Handling": "Wisdom", Athletics: "Strength",
    Deception: "Charisma", Insight: "Wisdom", Intimidation: "Charisma",
    Investigation: "Intelligence", Lore: "Intelligence", Medicine: "Wisdom",
    Nature: "Intelligence", Perception: "Wisdom", Performance: "Charisma",
    Persuasion: "Charisma", Piloting: "Intelligence", "Sleight of Hand": "Dexterity",
    Stealth: "Dexterity", Survival: "Wisdom", Technology: "Intelligence"
  };
}

function _qbSortSkillsByPriority(skillList, priority, rng = null, hasExplicitSeed = false) {
  const sMap = _qbSkillAbilityMap();
  const rankOf = sk => {
    const ab = sMap[sk] || "";
    const idx = priority.indexOf(ab);
    return idx >= 0 ? idx : 99;
  };
  if (!hasExplicitSeed || !rng) {
    return [...skillList].sort((a, b) => rankOf(a) - rankOf(b) || a.localeCompare(b));
  }
  return skillList
    .map(sk => ({ sk, r: rankOf(sk), tie: rng() }))
    .sort((a, b) => a.r - b.r || a.tie - b.tie || a.sk.localeCompare(b.sk))
    .map(x => x.sk);
}

function _qbHasUserAbilityScores(draft) {
  const ab = draft?.abilities;
  if (!ab) return false;
  if (ab.mode === "standardArray") {
    return Object.values(ab.standardArray || {}).some(v => v !== null && v !== undefined && v !== "");
  }
  if (ab.mode === "manual") {
    return Object.values(ab.manual || {}).some(v => Number(v) !== 10);
  }
  // pointBuy default is all 8s
  return Object.values(ab.pointBuy || {}).some(v => Number(v) !== 8);
}

/**
 * Pure, data-driven buildProfile derivation (zero hardcoded entity names, zero prose regexes).
 * Inspects structured class + archetype catalog fields to determine casting, combat lane,
 * range bias, armor tier, reordered statPriority, and combatRole.
 */
function _qbDeriveBuildProfile(draft, cls, arch, rng, hasExplicitSeed = false) {
  const basePrio = _qbClassPriority(cls);
  const clsCaster = cls?.casterType === "Force" || cls?.casterType === "Tech" ? cls.casterType : "None";
  const archCaster = arch?.casterType === "Force" || arch?.casterType === "Tech" ? arch.casterType : "None";
  const castingKind = clsCaster !== "None" ? clsCaster : archCaster;

  const hitDie = Number(cls?.hitDie) || 8;
  const casterRatio = Number(cls?.casterRatio) || 0;
  let casterTier = "none";
  if (castingKind !== "None") {
    if (clsCaster !== "None" && (casterRatio >= 1 || hitDie <= 6)) casterTier = "full";
    else if (clsCaster !== "None" && casterRatio >= 0.5) casterTier = "half";
    else casterTier = "third";
  }

  let castingStat = "";
  if (castingKind === "Tech") {
    castingStat = "Intelligence";
  } else if (castingKind === "Force") {
    const aff = draft?.progression?.classChoices?.forceAffinity || "";
    if (aff === "Ashla") castingStat = "Wisdom";
    else if (aff === "Bogan") castingStat = "Charisma";
    else {
      const firstForceAb = basePrio.find(a => a === "Wisdom" || a === "Charisma");
      castingStat = firstForceAb || "Wisdom";
    }
  }

  let weaponStyle = String(cls?.quickBuild?.preferredWeaponStyle || "melee").toLowerCase();
  if (!["melee", "ranged", "finesse", "caster"].includes(weaponStyle)) weaponStyle = "melee";

  // Dual-lane martial detection from structured weaponProficiencies
  const wProfs = Array.isArray(cls?.weaponProficiencies) ? cls.weaponProficiencies.map(_qbNorm) : [];
  const hasMartialMelee = wProfs.some(p => p.includes("all vibroweapons") || p.includes("all lightweapons"));
  const hasMartialRanged = wProfs.some(p => p.includes("all blasters"));
  if (hasMartialMelee && hasMartialRanged && hasExplicitSeed && !_qbHasUserAbilityScores(draft) && rng) {
    const roll = rng();
    if (weaponStyle === "melee" && roll >= 0.65) {
      weaponStyle = roll >= 0.82 ? "ranged" : "finesse";
    } else if (weaponStyle === "ranged" && roll >= 0.75) {
      weaponStyle = "finesse";
    }
  }

  // Check archetype effects[] for DEX-attack override or armor/unarmored grants
  const clsEffects = Array.isArray(cls?.effects) ? cls.effects : [];
  const archEffects = Array.isArray(arch?.effects) ? arch.effects : [];
  const allEffects = [...clsEffects, ...archEffects];

  let attackLane = "STR";
  if (casterTier === "full" && weaponStyle === "caster") {
    attackLane = "CAST";
  } else if (weaponStyle === "ranged" || weaponStyle === "finesse") {
    attackLane = "DEX";
  } else if (cls?.quickBuild?.primaryAbility === "Dexterity") {
    attackLane = "DEX";
  } else {
    attackLane = "STR";
  }

  const rangeBias = (weaponStyle === "ranged" || attackLane === "CAST") ? "ranged" : "melee";

  // Armor proficiencies from class + archetype structured effects[]
  const aProfs = new Set();
  for (const raw of (Array.isArray(cls?.armorProficiencies) ? cls.armorProficiencies : [])) {
    const low = _qbNorm(raw);
    if (low.includes("all armor")) { aProfs.add("light"); aProfs.add("medium"); aProfs.add("heavy"); }
    if (low.includes("light")) aProfs.add("light");
    if (low.includes("medium")) aProfs.add("medium");
    if (low.includes("heavy")) aProfs.add("heavy");
  }
  for (const ef of archEffects) {
    if (ef && ef.type === "proficiency" && ef.kind === "armor") {
      const low = _qbNorm(ef.target);
      if (low.includes("all")) { aProfs.add("light"); aProfs.add("medium"); aProfs.add("heavy"); }
      if (low.includes("light")) aProfs.add("light");
      if (low.includes("medium")) aProfs.add("medium");
      if (low.includes("heavy")) aProfs.add("heavy");
    }
  }
  const hasUnarmoredAc = allEffects.some(ef => ef && ef.type === "acFormula" && ef.requiresUnarmored === true);
  let armorTier = "light";
  if (hasUnarmoredAc && !aProfs.has("heavy")) {
    armorTier = "unarmored";
  } else if (attackLane === "STR" && aProfs.has("heavy")) {
    armorTier = "heavy";
  } else if (aProfs.has("medium") && attackLane !== "DEX") {
    armorTier = "medium";
  } else if (aProfs.has("light")) {
    armorTier = "light";
  } else {
    armorTier = "unarmored";
  }

  // Derive statPriority
  const statPriority = [...basePrio];
  if (attackLane === "DEX" && statPriority[0] === "Strength") {
    const dexIdx = statPriority.indexOf("Dexterity");
    if (dexIdx > 0) {
      statPriority.splice(dexIdx, 1);
      statPriority.unshift("Dexterity");
      const strIdx = statPriority.indexOf("Strength");
      if (strIdx > 0 && strIdx < 4) {
        statPriority.splice(strIdx, 1);
        statPriority.splice(4, 0, "Strength");
      }
    }
  }

  // If a non-caster class picked a Force/Tech archetype, promote castingStat into index 1 or 2
  if (clsCaster === "None" && archCaster !== "None" && castingStat && _QB_ABILITIES.includes(castingStat)) {
    const curIdx = statPriority.indexOf(castingStat);
    if (curIdx > 2) {
      statPriority.splice(curIdx, 1);
      const insertAt = statPriority[1] === "Constitution" ? 2 : 1;
      statPriority.splice(insertAt, 0, castingStat);
    }
  }

  // Always ensure Constitution stays in the top 3
  const conIdx = statPriority.indexOf("Constitution");
  if (conIdx > 2) {
    statPriority.splice(conIdx, 1);
    statPriority.splice(2, 0, "Constitution");
  }

  // Infer combatRole
  let combatRole = "striker";
  if (casterTier === "full") {
    combatRole = hitDie <= 6 ? "controller" : "support";
  } else if (hitDie >= 10 && rangeBias === "melee") {
    combatRole = "frontline";
  } else if (weaponStyle === "finesse" || armorTier === "unarmored") {
    combatRole = "skirmisher";
  } else {
    combatRole = "striker";
  }

  return Object.freeze({
    castingKind,
    casterTier,
    castingStat,
    weaponStyle,
    attackLane,
    rangeBias,
    armorTier,
    statPriority: Object.freeze(statPriority),
    combatRole
  });
}

function _qbSpeciesConflictsWithCasting(sp, castingKind) {
  if (!sp || !castingKind || castingKind === "None") return false;
  const restrictions = (sp.effects || []).filter(e => e && e.type === "castingRestriction").map(e => e.kind);
  if (castingKind === "Force" && restrictions.includes("forceInsensitive")) return true;
  if (castingKind === "Tech" && restrictions.includes("techInsensitive")) return true;
  return false;
}

function _qbSpeciesSynergyScore(sp, priority, castingKind) {
  if (!sp) return -100;
  if (_qbSpeciesConflictsWithCasting(sp, castingKind)) return -50;
  let score = 0;
  if (sp.source === "Player's Handbook") score += 2;
  const opts = typeof expandSpeciesAsiOptions === "function" ? expandSpeciesAsiOptions(sp, "") : [];
  if (opts.length) {
    let bestOpt = 0;
    for (const opt of opts) {
      let s = 0;
      for (const slot of (opt.slots || [])) {
        const val = Number(slot.amount) || 1;
        if (slot.fixed) {
          const idx = priority.indexOf(slot.ability);
          if (idx === 0) s += val * 4;
          else if (idx === 1) s += val * 3;
          else if (idx === 2) s += val * 2;
          else s += val;
        } else {
          s += val * 3.5;
        }
      }
      if (s > bestOpt) bestOpt = s;
    }
    score += bestOpt;
  }
  return score;
}

function _qbPickSpecies(draft, buildProfile, rng, hasExplicitSeed) {
  const catalog = typeof _crSpeciesCatalog === "function" ? _crSpeciesCatalog() : [];
  if (!catalog.length) return null;
  const existing = typeof _crFindSpecies === "function" ? _crFindSpecies(draft.species?.name) : null;
  if (existing) {
    draft.species.name = existing.name;
    return existing;
  }
  const priority = buildProfile.statPriority;
  const castingKind = buildProfile.castingKind;
  const scored = catalog
    .filter(sp => !_qbSpeciesConflictsWithCasting(sp, castingKind))
    .map(sp => ({ sp, score: _qbSpeciesSynergyScore(sp, priority, castingKind) }))
    .sort((a, b) => b.score - a.score || a.sp.name.localeCompare(b.sp.name));
  const pool = scored.length ? scored : catalog.map(sp => ({ sp, score: 0 }));
  const nearTopCount = pool.length ? pool.filter(x => x.score >= pool[0].score - 4).length : 0;
  const topN = hasExplicitSeed ? Math.min(pool.length, Math.max(12, Math.min(nearTopCount, 28))) : 1;
  const chosen = pool[_qbPickIndex(topN, rng)].sp;
  draft.species.name = chosen.name;
  return chosen;
}

function _qbFillSpeciesHeritageAndTraits(draft, sp, priority, totalLevel, rng, hasExplicitSeed = false) {
  if (!sp) return;
  // 1. Half-human heritage table (data-driven via hasHalfHumanHeritageTable)
  if (typeof hasHalfHumanHeritageTable === "function" && hasHalfHumanHeritageTable(sp)) {
    const parentKeys = Object.keys(sp.halfHumanTableEntries || {}).sort((a, b) => a.localeCompare(b));
    const curParent = String(draft.species.halfHumanParent || "").trim();
    const validParent = parentKeys.find(k => _qbNorm(k) === _qbNorm(curParent));
    if (validParent) {
      draft.species.halfHumanParent = validParent;
    } else if (parentKeys.length) {
      const idx = _qbPickIndex(parentKeys.length, rng);
      draft.species.halfHumanParent = parentKeys[idx];
    }
    const hh = typeof resolveHalfHumanHeritage === "function"
      ? resolveHalfHumanHeritage(sp, draft.species.halfHumanParent)
      : null;
    if (hh?.sizeOptions?.length && !hh.sizeOptions.includes(draft.species.halfHumanSize)) {
      draft.species.halfHumanSize = _qbPickFromList(hh.sizeOptions, rng, hasExplicitSeed);
    }
  }

  // 2. Level-gated speciesChoice
  if (typeof speciesChoiceRequiredAtLevel === "function" && speciesChoiceRequiredAtLevel(sp, totalLevel)) {
    const opts = Array.isArray(sp.choiceSpec?.options) ? sp.choiceSpec.options : [];
    if (opts.length && !opts.includes(draft.species.speciesChoice)) {
      draft.species.speciesChoice = _qbPickFromList(opts, rng, hasExplicitSeed);
    }
  }

  // 3. Species trait choices
  const activeSpChoice = (typeof speciesChoiceRequiredAtLevel === "function" && speciesChoiceRequiredAtLevel(sp, totalLevel))
    ? (draft.species.speciesChoice || "")
    : "";
  const traitSpecs = typeof creatorSpeciesTraitSpecs === "function" ? creatorSpeciesTraitSpecs(sp, activeSpChoice) : [];
  if (!draft.species.traitChoices || typeof draft.species.traitChoices !== "object") {
    draft.species.traitChoices = {};
  }
  for (const spec of traitSpecs) {
    const need = Math.max(1, Number(spec.count) || 1);
    const opts = typeof creatorChoiceOptionsForSpec === "function" ? creatorChoiceOptionsForSpec(spec, draft) : [];
    const curRaw = Array.isArray(draft.species.traitChoices[spec.traitName])
      ? draft.species.traitChoices[spec.traitName].filter(Boolean)
      : [];
    const valid = [...new Set(opts.length ? curRaw.filter(v => opts.includes(v)) : curRaw)];
    const orderedOpts = spec.kind === "skill"
      ? _qbSortSkillsByPriority(opts, priority, rng, hasExplicitSeed)
      : _qbShuffleDeterministic(opts, rng, hasExplicitSeed);
    for (const candidate of orderedOpts) {
      if (valid.length >= need) break;
      if (!valid.includes(candidate)) valid.push(candidate);
    }
    draft.species.traitChoices[spec.traitName] = valid.slice(0, need);
  }
}

function _qbFillIdentity(draft, sp, rng) {
  if (!String(draft.identity?.name || "").trim()) {
    let pickedName = "";
    const flavorMap = typeof SW5E_SPECIES_FLAVOR !== "undefined" && SW5E_SPECIES_FLAVOR ? SW5E_SPECIES_FLAVOR : null;
    if (flavorMap && sp) {
      const lookupKey = (typeof hasHalfHumanHeritageTable === "function" && hasHalfHumanHeritageTable(sp) && draft.species?.halfHumanParent)
        ? draft.species.halfHumanParent
        : sp.name;
      const flav = flavorMap[lookupKey] || flavorMap[sp.name] || null;
      const ns = flav?.nameSuggestions;
      const firstPool = [
        ...(Array.isArray(ns?.neutral) ? ns.neutral : []),
        ...(Array.isArray(ns?.male) ? ns.male : []),
        ...(Array.isArray(ns?.female) ? ns.female : [])
      ].filter(Boolean);
      const surPool = Array.isArray(ns?.surname) ? ns.surname.filter(Boolean) : [];
      if (firstPool.length) {
        const first = firstPool[_qbPickIndex(firstPool.length, rng)];
        const sur = surPool.length ? surPool[_qbPickIndex(surPool.length, rng)] : "";
        pickedName = sur ? (first + " " + sur) : first;
      }
    }
    draft.identity.name = pickedName || _QB_FALLBACK_NAMES[_qbPickIndex(_QB_FALLBACK_NAMES.length, rng)];
  }
  if (!String(draft.identity?.alignment || "").trim()) {
    const aligns = typeof CREATOR_ALIGNMENTS !== "undefined" && Array.isArray(CREATOR_ALIGNMENTS) ? CREATOR_ALIGNMENTS : [];
    const bal = aligns.find(a => _qbNorm(a) === "neutral balanced") || aligns.find(a => _qbNorm(a) === "balanced");
    draft.identity.alignment = bal || aligns.find(Boolean) || "Neutral Balanced";
  }
}

function _qbEnumerateSpeciesAsiCandidates(draft, sp, effPriority) {
  const opts = (sp && typeof expandSpeciesAsiOptions === "function")
    ? expandSpeciesAsiOptions(sp, draft.species?.halfHumanParent || "")
    : [];
  if (!opts.length) return [{ optIndex: 0, picks: {}, bonuses: {} }];

  const existingPicks = (draft.species?.asiPicks && typeof draft.species.asiPicks === "object")
    ? draft.species.asiPicks
    : {};
  const hasUserPicks = Object.values(existingPicks).some(Boolean);
  const lockedOptIdx = Number(draft.species?.asiOptionIndex);

  const optionIndices = hasUserPicks && Number.isInteger(lockedOptIdx) && lockedOptIdx >= 0 && lockedOptIdx < opts.length
    ? [lockedOptIdx]
    : opts.map((_, i) => i);

  const results = [];
  for (const optIndex of optionIndices) {
    const opt = opts[optIndex];
    const slots = Array.isArray(opt.slots) ? opt.slots : [];
    const fixedUsed = new Set(slots.filter(sl => sl.fixed && sl.ability).map(sl => sl.ability));
    const flexSlots = slots.filter(sl => !sl.fixed);

    const buildBonusMap = (picks) => {
      const b = {};
      for (const ab of _QB_ABILITIES) b[ab] = 0;
      for (const sl of slots) {
        const val = Number(sl.amount) || 1;
        const ab = sl.fixed ? sl.ability : picks[sl.id];
        if (ab && b[ab] !== undefined) b[ab] += val;
      }
      return b;
    };

    if (!flexSlots.length) {
      results.push({ optIndex, picks: {}, bonuses: buildBonusMap({}) });
      continue;
    }

    // Backtrack over compact top-4 candidate abilities per flexible slot (respecting user locks)
    const seenKeys = new Set();
    const recurse = (idx, curPicks, usedSet) => {
      if (idx >= flexSlots.length) {
        const key = optIndex + "|" + flexSlots.map(s => curPicks[s.id] || "").join(",");
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          results.push({ optIndex, picks: { ...curPicks }, bonuses: buildBonusMap(curPicks) });
        }
        return;
      }
      const sl = flexSlots[idx];
      const allowed = Array.isArray(sl.options) && sl.options.length ? sl.options : _QB_ABILITIES;
      const locked = existingPicks[sl.id];
      if (locked && allowed.includes(locked) && !usedSet.has(locked)) {
        curPicks[sl.id] = locked;
        usedSet.add(locked);
        recurse(idx + 1, curPicks, usedSet);
        usedSet.delete(locked);
        delete curPicks[sl.id];
        return;
      }
      const orderedAllowed = effPriority.filter(ab => allowed.includes(ab) && !usedSet.has(ab));
      const branchLimit = flexSlots.length >= 3 ? 4 : 4;
      const candidates = orderedAllowed.slice(0, branchLimit);
      if (!candidates.length && allowed.length) candidates.push(allowed[0]);
      for (const cand of candidates) {
        curPicks[sl.id] = cand;
        usedSet.add(cand);
        recurse(idx + 1, curPicks, usedSet);
        usedSet.delete(cand);
        delete curPicks[sl.id];
      }
    };
    recurse(0, {}, new Set(fixedUsed));
  }
  return results.length ? results : [{ optIndex: 0, picks: {}, bonuses: {} }];
}

function _qbScoreAbilityCombo(baseMap, spBonuses, effPriority, mcPrereqGroups) {
  const cap = typeof CREATOR_ABILITY_CAP === "number" ? CREATOR_ABILITY_CAP : 20;
  const final = {};
  for (const ab of _QB_ABILITIES) {
    final[ab] = Math.min(cap, (Number(baseMap[ab]) || 8) + (Number(spBonuses[ab]) || 0));
  }
  const p0 = effPriority[0], p1 = effPriority[1], p2 = effPriority[2];
  const p3 = effPriority[3], p4 = effPriority[4], p5 = effPriority[5];
  let score =
    12 * _qbMod(final[p0]) +
    9 * _qbMod(final[p1]) +
    7 * _qbMod(final[p2]) +
    2 * (_qbMod(final[p3]) + _qbMod(final[p4]) + _qbMod(final[p5]));

  // +4 bonus per even score on top0, top1, top2 (eliminates wasted odd breakpoints)
  if (final[p0] % 2 === 0) score += 4;
  if (final[p1] % 2 === 0) score += 4;
  if (final[p2] % 2 === 0) score += 4;

  // Heavy penalty for unmet multiclass prerequisite (>= 13)
  for (const group of mcPrereqGroups) {
    if (!group.some(ab => final[ab] >= 13)) score -= 40;
  }

  return { score, final };
}

/**
 * Co-Optimized Point Buy (or Standard Array) + Species ASI Breakpoint Solver.
 * Solves base ability array and flexible Species ASI jointly to maximize
 * clean even breakpoints on statPriority[0..2] while meeting multiclass >= 13
 * prerequisites and preserving any user-locked scores or Species ASI picks.
 */
function _qbSolveAbilities(draft, sp, buildProfile, options) {
  if (typeof _ensureAbilitiesDraft === "function") _ensureAbilitiesDraft(draft);
  const priority = buildProfile.statPriority;

  // Gather multiclass prerequisite groups (>= 13)
  const effPriority = [...priority];
  const mcPrereqGroups = [];
  if (typeof creatorIsMulticlass === "function" && creatorIsMulticlass(draft)) {
    const entries = creatorClassEntries(draft);
    const reqSet = new Set();
    for (const e of entries) {
      for (const req of (e.record?.multiclassPrerequisites || [])) {
        const abs = Array.isArray(req.abilities) ? req.abilities.filter(a => _QB_ABILITIES.includes(a)) : [];
        if (abs.length) {
          mcPrereqGroups.push(abs);
          if (!abs.some(a => effPriority.indexOf(a) >= 0 && effPriority.indexOf(a) < 3)) {
            reqSet.add(abs[0]);
          }
        }
      }
    }
    for (const ab of reqSet) {
      const idx = effPriority.indexOf(ab);
      if (idx > 2) {
        effPriority.splice(idx, 1);
        effPriority.splice(2, 0, ab);
      }
    }
  }

  const step3Check = typeof creatorStepValidation === "function" ? creatorStepValidation(draft, 3) : { valid: false };
  const userLockedAbilities = step3Check.valid && _qbHasUserAbilityScores(draft);
  const asiCandidates = _qbEnumerateSpeciesAsiCandidates(draft, sp, effPriority);

  if (userLockedAbilities) {
    // Preserve user's locked base scores; only solve incomplete Species ASI against them
    const asiRes = typeof resolveSpeciesAsiBonuses === "function" ? resolveSpeciesAsiBonuses(draft) : { complete: true };
    if (!asiRes.complete && sp) {
      const mode = draft.abilities.mode || "pointBuy";
      const baseMap = draft.abilities[mode] || {};
      let best = null;
      for (const cand of asiCandidates) {
        const ev = _qbScoreAbilityCombo(baseMap, cand.bonuses, effPriority, mcPrereqGroups);
        if (!best || ev.score > best.score) best = { cand, ...ev };
      }
      if (best) {
        draft.species.asiOptionIndex = best.cand.optIndex;
        draft.species.asiPicks = { ...best.cand.picks };
      }
    }
    return;
  }

  const desiredMode = options?.abilityMode === "standardArray"
    ? "standardArray"
    : (options?.abilityMode === "pointBuy" ? "pointBuy" : (draft.abilities.mode || "pointBuy"));
  const templates = desiredMode === "standardArray" ? _QB_STD_ARRAY_PERMS : _QB_PB_TEMPLATES;

  const cap = typeof CREATOR_ABILITY_CAP === "number" ? CREATOR_ABILITY_CAP : 20;
  const p0 = effPriority[0], p1 = effPriority[1], p2 = effPriority[2];
  const p3 = effPriority[3], p4 = effPriority[4], p5 = effPriority[5];
  const abIndex = { [p0]: 0, [p1]: 1, [p2]: 2, [p3]: 3, [p4]: 4, [p5]: 5 };
  const mcIdxGroups = mcPrereqGroups.map(g => g.map(ab => abIndex[ab]).filter(idx => idx !== undefined));
  const candRows = asiCandidates.map(cand => {
    const b = cand.bonuses || {};
    return [
      Number(b[p0]) || 0, Number(b[p1]) || 0, Number(b[p2]) || 0,
      Number(b[p3]) || 0, Number(b[p4]) || 0, Number(b[p5]) || 0,
      cand
    ];
  });
  let bestScore = -Infinity, bestF0 = -Infinity, bestF1 = -Infinity;
  let bestTpl = null, bestCand = null;
  for (let ti = 0; ti < templates.length; ti++) {
    const tpl = templates[ti];
    const t0 = tpl[0] || 8, t1 = tpl[1] || 8, t2 = tpl[2] || 8;
    const t3 = tpl[3] || 8, t4 = tpl[4] || 8, t5 = tpl[5] || 8;
    for (let ci = 0; ci < candRows.length; ci++) {
      const cr = candRows[ci];
      let f0 = t0 + cr[0]; if (f0 > cap) f0 = cap;
      let f1 = t1 + cr[1]; if (f1 > cap) f1 = cap;
      let f2 = t2 + cr[2]; if (f2 > cap) f2 = cap;
      let f3 = t3 + cr[3]; if (f3 > cap) f3 = cap;
      let f4 = t4 + cr[4]; if (f4 > cap) f4 = cap;
      let f5 = t5 + cr[5]; if (f5 > cap) f5 = cap;
      let score =
        12 * ((f0 - 10) >> 1) +
        9 * ((f1 - 10) >> 1) +
        7 * ((f2 - 10) >> 1) +
        2 * (((f3 - 10) >> 1) + ((f4 - 10) >> 1) + ((f5 - 10) >> 1));
      if ((f0 & 1) === 0) score += 4;
      if ((f1 & 1) === 0) score += 4;
      if ((f2 & 1) === 0) score += 4;
      if (mcIdxGroups.length) {
        const fv = [f0, f1, f2, f3, f4, f5];
        for (let gi = 0; gi < mcIdxGroups.length; gi++) {
          const grp = mcIdxGroups[gi];
          let ok = false;
          for (let k = 0; k < grp.length; k++) {
            if (fv[grp[k]] >= 13) { ok = true; break; }
          }
          if (!ok) score -= 40;
        }
      }
      if (
        score > bestScore ||
        (score === bestScore && (f0 > bestF0 || (f0 === bestF0 && f1 > bestF1)))
      ) {
        bestScore = score;
        bestF0 = f0;
        bestF1 = f1;
        bestTpl = tpl;
        bestCand = cr[6];
      }
    }
  }
  let best = null;
  if (bestTpl && bestCand) {
    const baseMap = {};
    for (let i = 0; i < 6; i++) baseMap[effPriority[i]] = bestTpl[i];
    best = { baseMap, cand: bestCand, score: bestScore };
  }

  if (best) {
    if (desiredMode === "standardArray") {
      draft.abilities.mode = "standardArray";
      for (const ab of _QB_ABILITIES) draft.abilities.standardArray[ab] = best.baseMap[ab];
    } else {
      draft.abilities.mode = "pointBuy";
      for (const ab of _QB_ABILITIES) draft.abilities.pointBuy[ab] = best.baseMap[ab];
    }
    if (sp) {
      const asiRes = typeof resolveSpeciesAsiBonuses === "function" ? resolveSpeciesAsiBonuses(draft) : { complete: false };
      if (!asiRes.complete) {
        draft.species.asiOptionIndex = best.cand.optIndex;
        draft.species.asiPicks = { ...best.cand.picks };
      }
    }
  }
}

function _qbFillClassAndSkills(draft, cls, priority, options, rng = null, hasExplicitSeed = false) {
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
  draft.classL1.name = cls.name;

  // Ensure progression.classes matches starting class and requested level
  let entries = typeof creatorClassEntries === "function" ? creatorClassEntries(draft) : [];
  if (!entries.length) {
    prog.classes = [{ name: cls.name, levels: 1, isStarting: true, multiclassSkill: "", multiclassTool: "" }];
    entries = creatorClassEntries(draft);
  }
  const hasExplicitClasses = Array.isArray(options?._rawClasses) && options._rawClasses.length > 0;
  if (!hasExplicitClasses && Number.isFinite(Number(options?.level))) {
    const targetLvl = Math.max(1, Math.min(20, Math.floor(Number(options.level))));
    const startEntry = prog.classes.find(e => e.isStarting) || prog.classes[0];
    if (startEntry) startEntry.levels = targetLvl;
  }
  if (prog.hpMode !== "roll") prog.hpMode = "fixed";

  // Class L1 skills (preserve valid picks, avoid species overlaps first)
  const { count, pool } = typeof classSkillPool === "function" ? classSkillPool(cls) : { count: 0, pool: [] };
  const speciesSkills = typeof creatorSpeciesGrantedSkills === "function" ? creatorSpeciesGrantedSkills(draft) : new Set();
  const validSkills = [...new Set((draft.classL1.skills || []).filter(s => pool.includes(s)))];
  const orderedPool = _qbSortSkillsByPriority(pool, priority, rng, hasExplicitSeed);
  for (const sk of orderedPool) {
    if (validSkills.length >= count) break;
    if (!validSkills.includes(sk) && !speciesSkills.has(sk)) validSkills.push(sk);
  }
  for (const sk of orderedPool) {
    if (validSkills.length >= count) break;
    if (!validSkills.includes(sk)) validSkills.push(sk);
  }
  draft.classL1.skills = validSkills.slice(0, count);

  // Class L1 tool choice
  const toolSpec = typeof classL1ToolChoiceSpec === "function" ? classL1ToolChoiceSpec(cls) : null;
  if (toolSpec) {
    const cur = String(draft.classL1.toolChoice || "").trim();
    if (!cur || (toolSpec.options.length && !toolSpec.options.includes(cur))) {
      draft.classL1.toolChoice = _qbPickFromList(toolSpec.options, rng, hasExplicitSeed) || "";
    }
  }

  // Secondary multiclass proficiency choices (if user provided multiclass entries)
  const freshEntries = typeof creatorClassEntries === "function" ? creatorClassEntries(draft) : [];
  const usedSkills = new Set([...speciesSkills, ...draft.classL1.skills]);
  for (const e of freshEntries) {
    if (e.isStarting) continue;
    const mc = e.record?.multiclassProficiencyChoices;
    if (mc?.skillCount) {
      const sOpts = typeof _creatorMulticlassSkillOptions === "function" ? _creatorMulticlassSkillOptions(e.record) : [];
      if (!e.multiclassSkill || (sOpts.length && !sOpts.includes(e.multiclassSkill))) {
        const ordered = _qbSortSkillsByPriority(sOpts, priority, rng, hasExplicitSeed);
        const pick = ordered.find(s => !usedSkills.has(s)) || ordered[0] || "";
        if (typeof setCreatorMulticlassChoice === "function") setCreatorMulticlassChoice(draft, e.name, "skill", pick);
        else e.multiclassSkill = pick;
        if (pick) usedSkills.add(pick);
      }
    }
    if (mc?.toolCount) {
      const tOpts = typeof _creatorMulticlassToolOptions === "function" ? _creatorMulticlassToolOptions(e.record) : [];
      if (!e.multiclassTool || (tOpts.length && !tOpts.includes(e.multiclassTool))) {
        const tPick = _qbPickFromList(tOpts, rng, hasExplicitSeed) || "";
        if (typeof setCreatorMulticlassChoice === "function") setCreatorMulticlassChoice(draft, e.name, "tool", tPick);
        else e.multiclassTool = tPick;
      }
    }
  }
}

function _qbScoreFeat(feat, draft, buildProfile, curScores, { isTableFeat = false, targetOddAbility = "", loadoutSummary = null } = {}) {
  const meta = typeof creatorFeatChoiceMeta === "function" ? creatorFeatChoiceMeta(feat, draft) : {};
  const priority = buildProfile.statPriority;
  const cap = typeof CREATOR_ABILITY_CAP === "number" ? CREATOR_ABILITY_CAP : 20;
  let sc = isTableFeat ? 20 : 0;

  const abOpts = Array.isArray(meta.abilityOptions) ? meta.abilityOptions : [];
  let bestAbScore = abOpts.length ? -10 : 0;
  for (const ab of abOpts) {
    const scoreVal = Number(curScores?.[ab]) || 10;
    if (scoreVal >= cap) continue;
    const idx = priority.indexOf(ab);
    let s = 0;
    if (scoreVal % 2 === 1) {
      // Rounds an odd score cleanly to an even modifier breakpoint
      s = idx === 0 ? 20 : (idx === 1 ? 15 : (idx === 2 ? 12 : 4));
    } else {
      // Avoid breaking an already-even top-2 score into a wasted odd score
      s = idx <= 1 ? -4 : (idx === 2 ? 2 : 1);
    }
    if (targetOddAbility && ab === targetOddAbility) s += 12;
    if (s > bestAbScore) bestAbScore = s;
  }
  if (abOpts.length && bestAbScore > -10) sc += bestAbScore;

  // Score structured effects[] and quickBuildTags[] against buildProfile + loadoutSummary
  sc += _qbScoreTagsAndEffects(feat, buildProfile, loadoutSummary, draft);
  for (const ef of (feat.effects || [])) {
    if (!ef) continue;
    if (ef.type === "proficiency" && ef.kind === "armor") {
      const targetLow = _qbNorm(ef.target);
      if (targetLow.includes("heavy") && buildProfile.attackLane === "DEX") sc -= 12;
      else if (buildProfile.armorTier === "unarmored") sc -= 10;
    }
    if (ef.type === "combatOptionGrant") {
      if (Array.isArray(ef.upgradeThresholds) && ef.upgradeThresholds.length) sc -= 20;
      else if (ef.kind === "fightingStyle" || ef.kind === "maneuver") sc += buildProfile.casterTier === "full" ? 1 : 5;
    }
  }

  // Avoid power-choice feats on non-casters unless intended
  if (!meta.isPowerChoice) sc += 3;
  else if (buildProfile.castingKind === "None") sc -= 8;
  return sc;
}

function _qbFillBackground(draft, cls, buildProfile, rng, hasExplicitSeed = false) {
  const priority = buildProfile.statPriority;
  const bgState = typeof _ensureBackgroundDraft === "function" ? _ensureBackgroundDraft(draft) : draft.background;
  const catalog = typeof _crBackgroundCatalog === "function" ? _crBackgroundCatalog() : [];
  if (!catalog.length) return null;

  let bg = typeof _crFindBackground === "function" ? _crFindBackground(bgState.name) : null;
  if (!bg) {
    const recs = Array.isArray(cls?.quickBuild?.recommendedBackgrounds) ? cls.quickBuild.recommendedBackgrounds : [];
    const validRecs = recs
      .map(recName => typeof _crFindBackground === "function" ? _crFindBackground(recName) : null)
      .filter(Boolean);
    if (hasExplicitSeed && rng) {
      const recNames = new Set(validRecs.map(b => b.name));
      const topAbilities = new Set(priority.slice(0, 2));
      const sMap = _qbSkillAbilityMap();
      const extraFits = catalog.filter(b =>
        !recNames.has(b.name)
        && Array.isArray(b.skills)
        && b.skills.some(sk => topAbilities.has(sMap[sk]))
      );
      const bgPool = validRecs.length
        ? [...validRecs, ..._qbShuffleDeterministic(extraFits, rng, true).slice(0, 4)]
        : catalog;
      bg = _qbPickFromList(bgPool, rng, true) || catalog[0];
    } else {
      bg = validRecs[0] || catalog[0];
    }
    bgState.name = bg.name;
  } else {
    bgState.name = bg.name;
  }

  // Background 2 skills (preserve valid picks, avoid step 1+2 overlaps when possible)
  const grantedSkills = typeof creatorStep1And2GrantedSkills === "function" ? creatorStep1And2GrantedSkills(draft) : new Map();
  const bgPool = Array.isArray(bg.skills) ? bg.skills : [];
  const validSkills = [...new Set((bgState.skills || []).filter(s => bgPool.includes(s)))];
  const orderedBgPool = _qbSortSkillsByPriority(bgPool, priority, rng, hasExplicitSeed);
  for (const sk of orderedBgPool) {
    if (validSkills.length >= 2) break;
    if (!validSkills.includes(sk) && !grantedSkills.has(sk)) validSkills.push(sk);
  }
  for (const sk of orderedBgPool) {
    if (validSkills.length >= 2) break;
    if (!validSkills.includes(sk)) validSkills.push(sk);
  }
  bgState.skills = validSkills.slice(0, 2);

  // Resolve skill, fixed tool, and fixed language overlaps
  const ov = typeof backgroundOverlapSummary === "function" ? backgroundOverlapSummary(draft) : null;
  if (ov) {
    const allSkills = typeof _crAllSkillsList === "function" ? _crAllSkillsList() : [];
    const takenSkills = new Set([...grantedSkills.keys(), ...bgState.skills, ...Object.values(bgState.skillReplacements || {})]);
    const orderedAllSkills = _qbSortSkillsByPriority(allSkills, priority, rng, hasExplicitSeed);
    for (const item of (ov.overlappingSkills || [])) {
      if (!item.needsReplacement) continue;
      const rep = orderedAllSkills.find(s => !takenSkills.has(s)) || orderedAllSkills[0];
      if (rep) {
        bgState.skillReplacements[item.skill] = rep;
        takenSkills.add(rep);
      }
    }
    const allTools = _qbShuffleDeterministic(
      typeof _crAllToolsList === "function" ? _crAllToolsList() : [],
      rng,
      hasExplicitSeed
    );
    const takenTools = new Set([
      ...(typeof creatorStep1And2GrantedTools === "function" ? creatorStep1And2GrantedTools(draft).keys() : []),
      ...Object.values(bgState.fixedToolReplacements || {}).map(_qbNorm)
    ]);
    for (const item of (ov.overlappingFixedTools || [])) {
      if (!item.needsReplacement) continue;
      const rep = allTools.find(t => !takenTools.has(_qbNorm(t))) || allTools[0];
      if (rep) {
        bgState.fixedToolReplacements[item.tool] = rep;
        takenTools.add(_qbNorm(rep));
      }
    }
    const allLangs = _qbShuffleDeterministic(
      typeof _crAllLanguagesList === "function" ? _crAllLanguagesList() : [],
      rng,
      hasExplicitSeed
    );
    const takenLangs = new Set([
      ...(typeof creatorStep1And2GrantedLanguages === "function" ? creatorStep1And2GrantedLanguages(draft).keys() : []),
      ...Object.values(bgState.fixedLanguageReplacements || {}).map(_qbNorm)
    ]);
    for (const item of (ov.overlappingFixedLanguages || [])) {
      if (!item.needsReplacement) continue;
      const rep = allLangs.find(l => !takenLangs.has(_qbNorm(l))) || allLangs[0];
      if (rep) {
        bgState.fixedLanguageReplacements[item.language] = rep;
        takenLangs.add(_qbNorm(rep));
      }
    }
  }

  // Structured tool & language backgroundChoiceSpecs
  const specs = typeof creatorBackgroundChoiceSpecs === "function" ? creatorBackgroundChoiceSpecs(bg) : [];
  const usedTools = new Set(typeof creatorStep1And2GrantedTools === "function" ? creatorStep1And2GrantedTools(draft).keys() : []);
  const usedLangs = new Set(typeof creatorStep1And2GrantedLanguages === "function" ? creatorStep1And2GrantedLanguages(draft).keys() : []);
  for (const spec of specs) {
    const isLang = spec.category === "language";
    const bucket = isLang ? bgState.selectedLanguages : bgState.selectedTools;
    const usedSet = isLang ? usedLangs : usedTools;
    const opts = Array.isArray(spec.options) ? spec.options : [];
    const orderedChoiceOpts = _qbShuffleDeterministic(opts, rng, hasExplicitSeed);
    const optSet = opts.length ? new Set(opts.map(_qbNorm)) : null;
    const existing = Array.isArray(bucket[spec.slotKey])
      ? bucket[spec.slotKey].filter(v => v && (!optSet || optSet.has(_qbNorm(v))))
      : [];
    const chosen = [];
    const chosenNorm = new Set();
    for (const v of existing) {
      const k = _qbNorm(v);
      if (!chosenNorm.has(k)) { chosen.push(v); chosenNorm.add(k); usedSet.add(k); }
    }
    for (const opt of orderedChoiceOpts) {
      if (chosen.length >= spec.count) break;
      const k = _qbNorm(opt);
      if (!chosenNorm.has(k) && !usedSet.has(k)) { chosen.push(opt); chosenNorm.add(k); usedSet.add(k); }
    }
    for (const opt of orderedChoiceOpts) {
      if (chosen.length >= spec.count) break;
      const k = _qbNorm(opt);
      if (!chosenNorm.has(k)) { chosen.push(opt); chosenNorm.add(k); usedSet.add(k); }
    }
    bucket[spec.slotKey] = chosen.slice(0, spec.count);
  }

  // Background Feat (legal L1 feat from bg.featOptions, or SW5E_FEATS fallback)
  let feat = typeof _crFindFeat === "function" ? _crFindFeat(bgState.featName) : null;
  if (feat && typeof checkCreatorFeatPrerequisite === "function" && !checkCreatorFeatPrerequisite(draft, feat).met) {
    feat = null;
  }
  const curCum = typeof creatorCumulativeAbilityScores === "function" ? creatorCumulativeAbilityScores(draft, "") : null;
  const curScores = curCum?.scores || {};
  if (!feat) {
    const tableFeats = (Array.isArray(bg.featOptions) ? bg.featOptions : [])
      .map(o => typeof _crFindFeat === "function" ? _crFindFeat(o.name || o) : null)
      .filter(Boolean);
    const tableSet = new Set(tableFeats.map(f => f.name));
    const allFeats = typeof _crFeatCatalog === "function" ? _crFeatCatalog() : [];
    const seen = new Set();
    const candidates = [...tableFeats, ...allFeats].filter(f => {
      if (!f || seen.has(f.name)) return false;
      seen.add(f.name);
      return true;
    });
    const scoreBgFeats = () => candidates.filter(f => {
      if (typeof checkCreatorFeatPrerequisite === "function" && !checkCreatorFeatPrerequisite(draft, f).met) return false;
      const meta = typeof creatorFeatChoiceMeta === "function" ? creatorFeatChoiceMeta(f, draft) : {};
      if (!meta.isPowerChoice && meta.choiceCount > 0 && (!meta.choiceOptions || meta.choiceOptions.length < meta.choiceCount)) return false;
      return true;
    }).map(f => ({
      f,
      sc: _qbScoreFeat(f, draft, buildProfile, curScores, { isTableFeat: tableSet.has(f.name) })
    })).sort((a, b) => b.sc - a.sc || a.f.name.localeCompare(b.f.name));
    const legal = withEffectCache(scoreBgFeats);
    feat = _qbPickTopK(legal, rng, hasExplicitSeed, 2)?.f || null;
    if (feat) bgState.featName = feat.name;
  } else {
    bgState.featName = feat.name;
  }

  // Fill Background Feat ability increase & choice(s)
  if (feat) {
    _qbFillFeatSubChoices(draft, feat, bgState, priority, "bg", "", buildProfile, rng, hasExplicitSeed);
  }

  if (bgState.equipmentMode !== "wealth") bgState.equipmentMode = "pack";
  return bg;
}

function _qbFillFeatSubChoices(draft, feat, targetObj, priority, mode, excludeAsiSlotKey = "", buildProfile = null, rng = null, hasExplicitSeed = false) {
  if (!feat || !targetObj) return;
  const fMeta = typeof creatorFeatChoiceMeta === "function" ? creatorFeatChoiceMeta(feat, draft) : null;
  if (!fMeta) return;
  const cum = typeof creatorCumulativeAbilityScores === "function"
    ? creatorCumulativeAbilityScores(draft, excludeAsiSlotKey)
    : null;
  const cap = typeof CREATOR_ABILITY_CAP === "number" ? CREATOR_ABILITY_CAP : 20;

  if (fMeta.needsAbilityChoice) {
    const opts = Array.isArray(fMeta.abilityOptions) ? fMeta.abilityOptions : [];
    const cur = targetObj.featAbilityChoice;
    const curOk = cur && opts.includes(cur) && (!cum || (cum.scores[cur] || 10) < cap);
    if (!curOk && opts.length) {
      // Prefer an odd top-3 priority ability (rounding it to even), then any odd ability,
      // then a lower-priority stat so we don't break an already-even top-2 breakpoint
      const oddTop = priority.slice(0, 3).find(ab => opts.includes(ab) && cum && (cum.scores[ab] || 10) < cap && (cum.scores[ab] || 10) % 2 === 1);
      const oddAny = priority.find(ab => opts.includes(ab) && cum && (cum.scores[ab] || 10) < cap && (cum.scores[ab] || 10) % 2 === 1);
      const nonTop2 = priority.slice(2).find(ab => opts.includes(ab) && (!cum || (cum.scores[ab] || 10) < cap));
      const pick = oddTop
        || oddAny
        || nonTop2
        || priority.find(ab => opts.includes(ab) && (!cum || (cum.scores[ab] || 10) < cap))
        || opts.find(ab => !cum || (cum.scores[ab] || 10) < cap)
        || opts[0];
      targetObj.featAbilityChoice = pick;
    }
  }

  if (!fMeta.isPowerChoice && fMeta.choiceCount > 0 && Array.isArray(fMeta.choiceOptions) && fMeta.choiceOptions.length > 0) {
    let opts = fMeta.choiceOptions;
    const profSkills = typeof creatorDraftProficientSkills === "function" ? creatorDraftProficientSkills(draft) : new Set();
    const isSkillLike = _qbNorm(fMeta.choiceLabel).includes("skill");
    const cKind = String(feat.choiceSpec?.kind || (feat.effects || []).find(e => e && e.type === "combatOptionGrant")?.kind || "");
    let scoredCombat = null;
    if (cKind === "lightsaberForms" || cKind === "lightsaberForm") {
      const formMap = new Map((typeof _crLightsaberFormsCatalog === "function" ? _crLightsaberFormsCatalog() : []).map(x => [_qbNorm(x.name), x]));
      const step5 = typeof creatorStep5Spec === "function" ? creatorStep5Spec(draft) : null;
      const legalForms = opts.filter(nm => {
        const rec = formMap.get(_qbNorm(nm));
        if (!rec) return true;
        return typeof _checkCreatorCombatOptionNonChain !== "function" || _checkCreatorCombatOptionNonChain(draft, step5, rec);
      });
      if (legalForms.length) opts = legalForms;
      scoredCombat = opts
        .map(v => ({ v, sc: _qbScoreLightsaberForm(formMap.get(_qbNorm(v)), draft, buildProfile, null) }))
        .sort((a, b) => b.sc - a.sc || a.v.localeCompare(b.v));
      opts = scoredCombat.map(x => x.v);
    } else if (cKind === "fightingStyles" || cKind === "fightingStyle") {
      const styleMap = new Map((typeof _crFightingStylesCatalog === "function" ? _crFightingStylesCatalog() : []).map(x => [_qbNorm(x.name), x]));
      scoredCombat = opts
        .map(v => ({ v, sc: _qbScoreFightingStyle(styleMap.get(_qbNorm(v)), draft, buildProfile, null) }))
        .sort((a, b) => b.sc - a.sc || a.v.localeCompare(b.v));
      opts = scoredCombat.map(x => x.v);
    } else if (cKind === "fightingMasteries" || cKind === "fightingMastery") {
      const masteryMap = new Map((typeof _crFightingMasteriesCatalog === "function" ? _crFightingMasteriesCatalog() : []).map(x => [_qbNorm(x.name), x]));
      scoredCombat = opts
        .map(v => ({ v, sc: _qbScoreFightingMastery(masteryMap.get(_qbNorm(v)), draft, buildProfile, null) }))
        .sort((a, b) => b.sc - a.sc || a.v.localeCompare(b.v));
      opts = scoredCombat.map(x => x.v);
    }
    const ordered = isSkillLike
      ? _qbSortSkillsByPriority(opts, priority, rng, hasExplicitSeed)
      : (scoredCombat ? opts : _qbShuffleDeterministic(opts, rng, hasExplicitSeed));

    if (fMeta.choiceCount === 1) {
      if (!targetObj.featChoice || !opts.includes(targetObj.featChoice)) {
        const pick = scoredCombat
          ? (_qbPickTopK(scoredCombat, rng, hasExplicitSeed, 2)?.v || ordered[0])
          : ((isSkillLike ? ordered.find(v => !profSkills.has(v)) : null) || ordered[0]);
        targetObj.featChoice = pick || "";
      }
    } else {
      const curArr = Array.isArray(targetObj.featMultiChoice) ? targetObj.featMultiChoice.filter(v => opts.includes(v)) : [];
      const chosen = [...new Set(curArr)];
      for (const v of ordered) {
        if (chosen.length >= fMeta.choiceCount) break;
        if (!chosen.includes(v) && (!isSkillLike || !profSkills.has(v))) chosen.push(v);
      }
      for (const v of ordered) {
        if (chosen.length >= fMeta.choiceCount) break;
        if (!chosen.includes(v)) chosen.push(v);
      }
      targetObj.featMultiChoice = chosen.slice(0, fMeta.choiceCount);
      targetObj.featChoice = targetObj.featMultiChoice.join(", ");
    }
  }

  // ASI-slot feat power choices (background feat power choices are handled in Step 5)
  if (mode === "asi" && fMeta.isPowerChoice) {
    const totLvl = typeof creatorTotalLevel === "function" ? creatorTotalLevel(draft) : 1;
    const pSpec = typeof _creatorAsiFeatPowerSpec === "function" ? _creatorAsiFeatPowerSpec(feat, totLvl) : null;
    if (pSpec && pSpec.totalCount > 0) {
      const pType = feat.choiceSpec?.kind === "forcePowers" ? "Force" : "Tech";
      const bucket = pType === "Force" ? "force" : "tech";
      const allPowers = (typeof _crPowerCatalog === "function" ? _crPowerCatalog() : [])
        .filter(p => p && p.type === pType && p.level <= pSpec.maxLevel && !p.prerequisite);
      const chosen = Array.isArray(targetObj.featPowersChoice)
        ? targetObj.featPowersChoice.filter(Boolean)
        : [];
      const chosenNorm = new Set(chosen.map(_qbNorm));
      const clsRec = typeof _crFindClass === "function" ? _crFindClass(draft?.classL1?.name) : null;
      const prefAlign = bucket === "force" ? _qbPreferredForceAlignment(clsRec, draft?.progression, draft) : "";
      const kit = _qbBuildPowerKitState(chosen);
      const pickFeatPower = (pool, isAtWill, forceRole) => {
        const eligible = pool.filter(p => !chosenNorm.has(_qbNorm(p.name)));
        if (!eligible.length) return false;
        const scored = eligible
          .map(p => ({
            p,
            sc: _qbScorePower(p, {
              bucket,
              cap: pSpec.totalCount,
              currentCount: chosen.length,
              concCount: kit.concCount,
              roleCounts: kit.roleCounts,
              buildProfile,
              loadoutSummary: null,
              prefAlign,
              isAtWill,
              forceRole
            })
          }))
          .sort((a, b) => b.sc - a.sc || a.p.name.localeCompare(b.p.name));
        const pick = _qbPickTopK(scored, rng, hasExplicitSeed, 2);
        if (!pick) return false;
        chosen.push(pick.p.name);
        chosenNorm.add(_qbNorm(pick.p.name));
        _qbTrackPowerInKit(kit, pick.p);
        return true;
      };
      const atWills = allPowers.filter(p => p.level === 0);
      const leveled = allPowers.filter(p => p.level > 0);
      while (chosen.length < pSpec.atWillCount && chosen.length < pSpec.totalCount) {
        const wantRole = kit.roleCounts.Damage === 0 ? "Damage" : (chosen.length === 1 ? "NonDamage" : "");
        if (!pickFeatPower(atWills, true, wantRole)) break;
      }
      while (chosen.length < pSpec.totalCount) {
        if (!pickFeatPower(leveled, false, "") && !pickFeatPower(atWills, true, "")) break;
      }
      targetObj.featPowersChoice = chosen.slice(0, pSpec.totalCount);
    }
  }
}

/**
 * Step 2 (Moved Before Abilities & Species): Select archetype(s) for any class
 * meeting its archetype level threshold, preserving valid user locks.
 */
function _qbPickArchetypes(draft, rng, hasExplicitSeed) {
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
  const archClasses = typeof creatorArchetypeClasses === "function" ? creatorArchetypeClasses(draft) : [];
  const chosenByClass = {};
  for (const e of archClasses) {
    let arch = typeof _crFindArchetype === "function" ? _crFindArchetype(prog.archetypes[e.name], e.name) : null;
    if (!arch) {
      const pool = typeof _crArchetypesForClass === "function" ? _crArchetypesForClass(e.name) : [];
      if (pool.length) {
        if (hasExplicitSeed && rng) {
          const nonComp = pool.filter(a => !(a.effects || []).some(ef => ef && ef.type === "companionGrant"));
          const archPool = nonComp.length ? nonComp : pool;
          arch = archPool[_qbPickIndex(archPool.length, rng)];
        } else {
          const scored = pool.map(a => {
            let sc = 0;
            if (a.source === "Player's Handbook") sc += 10;
            else if (a.source === "Expanded Content") sc += 5;
            const hasComp = (a.effects || []).some(ef => ef && ef.type === "companionGrant");
            if (!hasComp) sc += 2;
            return { a, sc };
          }).sort((x, y) => y.sc - x.sc || x.a.name.localeCompare(y.a.name));
          arch = scored[0].a;
        }
        prog.archetypes[e.name] = arch.name;
      }
    } else {
      prog.archetypes[e.name] = arch.name;
    }
    if (arch) chosenByClass[e.name] = arch;
  }
  return chosenByClass;
}

function _qbFillArchetypeChoices(draft, priority, rng = null, hasExplicitSeed = false) {
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
  const archClasses = typeof creatorArchetypeClasses === "function" ? creatorArchetypeClasses(draft) : [];
  for (const e of archClasses) {
    const arch = typeof _crFindArchetype === "function" ? _crFindArchetype(prog.archetypes[e.name], e.name) : null;
    if (arch && typeof archetypeFeatureChoiceSpecs === "function") {
      for (let pass = 0; pass < 4; pass++) {
        let changed = false;
        const fakeSession = { archetypeFeatureChoices: prog.archetypeChoices || {} };
        const specs = archetypeFeatureChoiceSpecs(arch, e.levels, fakeSession) || [];
        for (const spc of specs) {
          if (spc.kind === "knownManeuvers") continue;
          const opts = Array.isArray(spc.options) ? spc.options : [];
          if (!opts.length) continue;
          const need = Math.max(1, Number(spc.count) || 1);
          const fKey = spc.featureName || spc.key || "";
          if (!fKey) continue;
          const rawVal = prog.archetypeChoices[fKey];
          const curArr = Array.isArray(rawVal) ? rawVal.filter(v => opts.includes(v)) : (rawVal && opts.includes(rawVal) ? [rawVal] : []);
          const valid = [...new Set(curArr)];
          const ordered = spc.kind === "skill"
            ? _qbSortSkillsByPriority(opts, priority, rng, hasExplicitSeed)
            : _qbShuffleDeterministic(opts, rng, hasExplicitSeed);
          for (const opt of ordered) {
            if (valid.length >= need) break;
            if (!valid.includes(opt)) valid.push(opt);
          }
          const next = valid.slice(0, need);
          if (JSON.stringify(prog.archetypeChoices[fKey]) !== JSON.stringify(next)) {
            prog.archetypeChoices[fKey] = next;
            changed = true;
          }
        }
        if (!changed) break;
      }
    }
  }
}

function _qbLegalAsiFeats(draft, totLvl, sInfoKey, baseScores, cap) {
  const allFeats = typeof _crFeatCatalog === "function" ? _crFeatCatalog() : [];
  const runFilter = () => allFeats.filter(f => {
    if (typeof checkCreatorFeatPrerequisite === "function" && !checkCreatorFeatPrerequisite(draft, f, { isAsiSlot: true, totalLevel: totLvl, excludeAsiSlotKey: sInfoKey }).met) return false;
    const meta = typeof creatorFeatChoiceMeta === "function" ? creatorFeatChoiceMeta(f, draft) : {};
    if (meta.isPowerChoice) return false;
    if (meta.choiceCount > 0 && (!meta.choiceOptions || meta.choiceOptions.length < meta.choiceCount)) return false;
    if (meta.needsAbilityChoice && Array.isArray(meta.abilityOptions) && meta.abilityOptions.length && !meta.abilityOptions.some(ab => (baseScores[ab] || 10) < cap)) {
      return false;
    }
    return true;
  });
  return withEffectCache(runFilter);
}

function _qbFillAsiSlots(draft, buildProfile, rng, hasExplicitSeed) {
  const priority = buildProfile.statPriority;
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
  const slots = typeof creatorAsiSlotList === "function" ? creatorAsiSlotList(draft) : [];
  const totLvl = typeof creatorTotalLevel === "function" ? creatorTotalLevel(draft) : 1;
  const cap = typeof CREATOR_ABILITY_CAP === "number" ? CREATOR_ABILITY_CAP : 20;

  for (const sInfo of slots) {
    const existing = prog.asiSlots[sInfo.key];
    const baseCum = typeof creatorCumulativeAbilityScores === "function"
      ? creatorCumulativeAbilityScores(draft, sInfo.key)
      : { scores: {} };
    const scores = baseCum.scores || {};

    // Preserve valid user-chosen ASI or Feat slot (completing any missing feat sub-choices)
    if (existing) {
      if (existing.mode === "feat" && existing.featName) {
        const fRec = typeof _crFindFeat === "function" ? _crFindFeat(existing.featName) : null;
        if (fRec && (typeof checkCreatorFeatPrerequisite !== "function" || checkCreatorFeatPrerequisite(draft, fRec, { isAsiSlot: true, totalLevel: totLvl, excludeAsiSlotKey: sInfo.key }).met)) {
          _qbFillFeatSubChoices(draft, fRec, existing, priority, "asi", sInfo.key, buildProfile, rng, hasExplicitSeed);
          continue;
        }
      } else if (existing.mode === "asi") {
        if (existing.asiSplit === "plus1" && existing.plus1a && existing.plus1b && existing.plus1a !== existing.plus1b
          && (scores[existing.plus1a] || 10) < cap && (scores[existing.plus1b] || 10) < cap) {
          continue;
        }
        if (existing.asiSplit !== "plus1" && existing.plus2 && (scores[existing.plus2] || 10) + 2 <= cap) {
          continue;
        }
      }
    }

    const top0 = priority[0];
    const score0 = scores[top0] || 10;
    const legalFeats = _qbLegalAsiFeats(draft, totLvl, sInfo.key, scores, cap);

    // 1. If top0 is odd (e.g., 17 or 19), check for a legal synergistic half-feat granting +1 to top0
    if (score0 < cap && score0 % 2 === 1) {
      const halfFeats = legalFeats.filter(f => {
        const meta = typeof creatorFeatChoiceMeta === "function" ? creatorFeatChoiceMeta(f, draft) : {};
        return Array.isArray(meta.abilityOptions) && meta.abilityOptions.includes(top0);
      }).map(f => ({
        f,
        sc: _qbScoreFeat(f, draft, buildProfile, scores, { targetOddAbility: top0 })
      })).sort((a, b) => b.sc - a.sc || a.f.name.localeCompare(b.f.name));

      if (halfFeats.length && halfFeats[0].sc >= 18) {
        const topBand = halfFeats.filter(x => x.sc >= halfFeats[0].sc - 2);
        const picked = hasExplicitSeed ? topBand[_qbPickIndex(topBand.length, rng)].f : halfFeats[0].f;
        const slotObj = {
          mode: "feat",
          asiSplit: "plus2",
          plus2: "",
          plus1a: "",
          plus1b: "",
          featName: picked.name,
          featAbilityChoice: top0,
          featChoice: "",
          featMultiChoice: [],
          featPowersChoice: []
        };
        _qbFillFeatSubChoices(draft, picked, slotObj, priority, "asi", sInfo.key, buildProfile, rng, hasExplicitSeed);
        prog.asiSlots[sInfo.key] = slotObj;
        continue;
      }
    }

    // 2. Push top0 to 20 with +2 when <= 18
    if (score0 <= cap - 2) {
      prog.asiSlots[sInfo.key] = {
        mode: "asi",
        asiSplit: "plus2",
        plus2: top0,
        plus1a: "",
        plus1b: "",
        featName: "",
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      };
      continue;
    }

    // 3. Round two odd top-3 priority stats to even with +1/+1
    const oddTop3 = priority.slice(0, 3).filter(ab => (scores[ab] || 10) < cap && (scores[ab] || 10) % 2 === 1);
    if (oddTop3.length >= 2) {
      prog.asiSlots[sInfo.key] = {
        mode: "asi",
        asiSplit: "plus1",
        plus2: "",
        plus1a: oddTop3[0],
        plus1b: oddTop3[1],
        featName: "",
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      };
      continue;
    }

    // 4. Raise top1/top2 with +2 when <= 18
    const plus2Secondary = priority.slice(1, 3).find(ab => (scores[ab] || 10) <= cap - 2);
    if (plus2Secondary) {
      prog.asiSlots[sInfo.key] = {
        mode: "asi",
        asiSplit: "plus2",
        plus2: plus2Secondary,
        plus1a: "",
        plus1b: "",
        featName: "",
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      };
      continue;
    }

    // 5. Otherwise take the highest-synergy legal feat (seeded top-K tie-break, never raw .find())
    if (legalFeats.length) {
      const scoredFeats = legalFeats
        .map(f => ({ f, sc: _qbScoreFeat(f, draft, buildProfile, scores) }))
        .sort((a, b) => b.sc - a.sc || a.f.name.localeCompare(b.f.name));
      const topBand = scoredFeats.filter(x => x.sc >= scoredFeats[0].sc - 2);
      const picked = hasExplicitSeed ? topBand[_qbPickIndex(topBand.length, rng)].f : scoredFeats[0].f;
      const slotObj = {
        mode: "feat",
        asiSplit: "plus2",
        plus2: "",
        plus1a: "",
        plus1b: "",
        featName: picked.name,
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      };
      _qbFillFeatSubChoices(draft, picked, slotObj, priority, "asi", sInfo.key, buildProfile, rng, hasExplicitSeed);
      prog.asiSlots[sInfo.key] = slotObj;
      continue;
    }

    const underCap = priority.filter(ab => (scores[ab] || 10) < cap);
    if (underCap.length >= 2) {
      prog.asiSlots[sInfo.key] = {
        mode: "asi",
        asiSplit: "plus1",
        plus2: "",
        plus1a: underCap[0],
        plus1b: underCap[1],
        featName: "",
        featAbilityChoice: "",
        featChoice: "",
        featMultiChoice: [],
        featPowersChoice: []
      };
    }
  }
}

/* ============================================================================
   Synergistic Equipment Scoring & Loadout Summary (SW5E_EQUIPMENT-driven)
   Zero hardcoded item names; zero prose regex scraping.
   ============================================================================ */

function _qbParsePropertyNumber(props, prefix) {
  if (!Array.isArray(props)) return 0;
  const pLow = prefix.toLowerCase();
  for (const raw of props) {
    const s = String(raw || "").trim().toLowerCase();
    if (s.startsWith(pLow + " ")) {
      const n = Number(s.slice(pLow.length + 1).split(/\s|\(/)[0]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return 0;
}

function _qbHasProp(props, propName) {
  if (!Array.isArray(props)) return false;
  const target = propName.toLowerCase();
  return props.some(raw => {
    const s = String(raw || "").trim().toLowerCase();
    return s === target || s.startsWith(target + " ") || s.startsWith(target + "(");
  });
}

function _qbParseArmorAc(acStr, dexMod) {
  const s = String(acStr || "").trim();
  const base = parseInt(s, 10);
  if (!Number.isFinite(base)) return 10 + dexMod;
  const low = s.toLowerCase();
  if (!low.includes("dex")) return base;
  const maxIdx = low.indexOf("max");
  if (maxIdx >= 0) {
    const maxCap = parseInt(low.slice(maxIdx + 3).replace(/[^0-9]/g, ""), 10);
    if (Number.isFinite(maxCap)) return base + Math.min(dexMod, maxCap);
  }
  return base + dexMod;
}

function _qbScoreEquipmentItem(item, draft, buildProfile, scores, cls) {
  if (!item) return 0;
  const strScore = Number(scores?.Strength) || 10;
  const dexScore = Number(scores?.Dexterity) || 10;
  const dexMod = _qbMod(dexScore);
  const props = Array.isArray(item.properties) ? item.properties : [];

  // 1. Armor & Shields
  if (item.category === "Armor") {
    const armorKind = String(item.armor || "");
    if (armorKind === "Shield") {
      const clsAcFormulas = (cls?.effects || []).filter(e => e && e.type === "acFormula");
      const blocksShield = clsAcFormulas.some(e => e.requiresUnarmored && e.allowShield === false);
      if (blocksShield) return -30;
      const reqStr = _qbParsePropertyNumber(props, "strength");
      let sc = 0;
      if (reqStr > 0 && strScore < reqStr) sc -= 25;
      const acBonus = parseInt(String(item.ac || "+1").replace(/[^0-9-]/g, ""), 10) || 1;
      sc += acBonus * 6;
      if (buildProfile.rangeBias === "melee") sc += 10;
      if (buildProfile.attackLane === "DEX" && buildProfile.rangeBias === "ranged") sc -= 12;
      if (typeof creatorIsArmorProficient === "function" && !creatorIsArmorProficient(draft, item)) sc -= 35;
      return sc;
    }
    let sc = 0;
    const effAc = _qbParseArmorAc(item.ac, dexMod);
    sc += effAc * 4;
    const reqStr = _qbParsePropertyNumber(props, "strength");
    if (reqStr > 0 && strScore < reqStr) sc -= 35;
    if (armorKind === "Heavy" && (buildProfile.attackLane === "DEX" || strScore < 13)) sc -= 45;
    if (typeof creatorIsArmorProficient === "function" && !creatorIsArmorProficient(draft, item)) sc -= 40;
    if (armorKind.toLowerCase() === buildProfile.armorTier) sc += 12;
    if (buildProfile.armorTier === "unarmored") sc -= 10;
    if (item.stealthDisadvantage && (buildProfile.weaponStyle === "finesse" || buildProfile.combatRole === "skirmisher")) {
      sc -= 14;
    }
    return sc;
  }

  // 2. Weapons
  if (item.category === "Weapon") {
    const clsf = String(item.classification || "");
    const isBlaster = clsf.includes("Blaster");
    const isLightweapon = clsf.includes("Lightweapon");
    const isVibroweapon = clsf.includes("Vibroweapon");
    const hasFinesse = _qbHasProp(props, "finesse");
    const isLight = _qbHasProp(props, "light");
    const isTwoHanded = _qbHasProp(props, "two-handed");
    const isHeavy = _qbHasProp(props, "heavy");
    const reqStr = _qbParsePropertyNumber(props, "strength");
    const reqDex = _qbParsePropertyNumber(props, "dexterity");
    const avgDmg = (Number(item.dice) || 1) * ((Number(item.die) || 4) + 1) / 2;

    let sc = avgDmg * 4;
    if (reqStr > 0 && strScore < reqStr) sc -= 45;
    if (reqDex > 0 && dexScore < reqDex) sc -= 35;

    if (buildProfile.attackLane === "STR") {
      if (!isBlaster) sc += 30;
      else sc -= 20;
      if (isLightweapon && buildProfile.castingKind === "Force") sc += 6;
      if (isVibroweapon && buildProfile.castingKind !== "Force") sc += 4;
      if (hasFinesse && avgDmg < 4.5) sc -= 4;
    } else if (buildProfile.attackLane === "DEX") {
      if (buildProfile.rangeBias === "ranged") {
        if (isBlaster) sc += 42;
        else if (hasFinesse) sc += 10;
        else sc -= 55;
      } else {
        // DEX finesse/melee: strictly require finesse on melee weapons; strongly penalize non-finesse STR weapons
        if (!isBlaster && hasFinesse) sc += 48;
        else if (isBlaster) sc += 12;
        else sc -= 60;
        if (isLightweapon && buildProfile.castingKind === "Force") sc += 6;
      }
    } else {
      // attackLane === "CAST": lightweight backup finesse/ranged weapon over heavy melee gear
      if (hasFinesse || isBlaster) sc += 24;
      else sc -= 18;
      if (isHeavy || isTwoHanded) sc -= 22;
      if (isLightweapon && buildProfile.castingKind === "Force") sc += 8;
      if (isLight) sc += 4;
    }
    return sc;
  }

  // 3. Ammunition / Kits / Utility
  if (item.category === "Ammunition") {
    return buildProfile.rangeBias === "ranged" ? 6 : 1;
  }
  if (item.category === "Kit" || item.category === "Tool") {
    return buildProfile.attackLane === "CAST" ? 5 : 2;
  }
  return 1;
}

function _qbPickBestSubChoice(seg, draft, buildProfile, scores, cls, rng = null, hasExplicitSeed = false) {
  const opts = Array.isArray(seg?.options) ? seg.options : [];
  if (!opts.length) return { name: "", score: 0, item: null };
  const scored = opts.map(optName => {
    const item = typeof _crFindEquipment === "function" ? _crFindEquipment(optName) : null;
    const sc = item ? _qbScoreEquipmentItem(item, draft, buildProfile, scores, cls) : 0;
    return { name: optName, score: sc, sc, item };
  }).sort((a, b) => b.sc - a.sc || a.name.localeCompare(b.name));
  return _qbPickTopK(scored, rng, hasExplicitSeed, 1) || { name: opts[0], score: 0, item: null };
}

function _qbScoreEquipmentClause(clause, draft, slotPrefix, buildProfile, scores, cls) {
  if (typeof decomposeEquipmentClause !== "function") return 0;
  const segs = decomposeEquipmentClause(clause, draft, slotPrefix) || [];
  let total = 0;
  for (const seg of segs) {
    if (seg.kind === "item" && seg.item) {
      total += _qbScoreEquipmentItem(seg.item, draft, buildProfile, scores, cls);
    } else if (seg.kind === "subChoice" && Array.isArray(seg.options) && seg.options.length) {
      total += _qbPickBestSubChoice(seg, draft, buildProfile, scores, cls).score;
    } else if (seg.kind === "pack") {
      total += 2;
    }
  }
  return total;
}

function _qbExtractLoadoutSummary(items) {
  let armorCategory = "none";
  let hasShield = false;
  let lightWeaponCount = 0;
  let hasTwoHanded = false;
  let hasRanged = false;
  let hasLightweapon = false;
  let hasVibroweapon = false;
  let hasBlaster = false;
  let hasFinesse = false;
  let hasDoubleWeapon = false;
  let hasOneHanded = false;
  let hasExplosive = false;
  let weaponCount = 0;

  const armorRank = { none: 0, light: 1, medium: 2, heavy: 3 };

  for (const entry of items) {
    const item = entry?.item;
    if (!item) continue;
    const qty = Math.max(1, Number(entry.quantity) || 1);
    const props = Array.isArray(item.properties) ? item.properties : [];

    if (item.category === "Armor") {
      if (item.armor === "Shield") {
        hasShield = true;
      } else {
        const cat = String(item.armor || "").toLowerCase();
        if (armorRank[cat] && armorRank[cat] > armorRank[armorCategory]) {
          armorCategory = cat;
        }
      }
    } else if (item.category === "Weapon") {
      weaponCount += qty;
      const clsf = String(item.classification || "");
      if (clsf.includes("Blaster")) { hasBlaster = true; hasRanged = true; }
      if (clsf.includes("Lightweapon")) hasLightweapon = true;
      if (clsf.includes("Vibroweapon")) hasVibroweapon = true;
      if (_qbHasProp(props, "light")) lightWeaponCount += qty;
      if (_qbHasProp(props, "two-handed")) hasTwoHanded = true;
      else if (!clsf.includes("Blaster")) hasOneHanded = true;
      if (_qbHasProp(props, "finesse")) hasFinesse = true;
      if (_qbHasProp(props, "double")) hasDoubleWeapon = true;
    } else if (item.category === "Explosive" || (item.effects || []).some(e => e && e.type === "weaponRule" && e.kind === "explosive")) {
      hasExplosive = true;
    }
  }

  return Object.freeze({
    armorCategory,
    hasShield,
    hasLightPair: lightWeaponCount >= 2,
    hasTwoHanded,
    hasRanged,
    hasLightweapon,
    hasVibroweapon,
    hasBlaster,
    hasFinesse,
    hasDoubleWeapon,
    hasOneHanded,
    hasExplosive,
    isUnarmed: weaponCount === 0
  });
}

function _qbFillEquipment(draft, cls, buildProfile, rng = null, hasExplicitSeed = false) {
  const gear = typeof _ensureGearDraft === "function" ? _ensureGearDraft(draft) : draft.gear;
  const chosenItems = [];
  if (draft.background?.equipmentMode === "wealth") {
    return _qbExtractLoadoutSummary(chosenItems);
  }
  const cum = typeof creatorCumulativeAbilityScores === "function"
    ? creatorCumulativeAbilityScores(draft, "")
    : null;
  const scores = cum?.scores || (typeof creatorAbilityBreakdown === "function" ? creatorAbilityBreakdown(draft)?.totals : {}) || {};

  const lines = typeof parseClassEquipmentLines === "function" ? parseClassEquipmentLines(cls) : [];
  for (const line of lines) {
    let clause = "";
    let slotPrefix = "l" + line.lineIndex;
    if (line.isChoice && Array.isArray(line.options) && line.options.length) {
      const curIdx = Number(gear.packChoices[line.lineIndex]);
      let validIdx;
      if (Number.isInteger(curIdx) && curIdx >= 0 && curIdx < line.options.length) {
        validIdx = curIdx;
      } else {
        // Score every choice option against buildProfile + resolved scores
        const scoredChoices = line.options.map((opt, i) => ({
          idx: i,
          sc: _qbScoreEquipmentClause(
            opt.label,
            draft,
            "l" + line.lineIndex + "o" + i,
            buildProfile,
            scores,
            cls
          )
        })).sort((a, b) => b.sc - a.sc || a.idx - b.idx);
        validIdx = _qbPickTopK(scoredChoices, rng, hasExplicitSeed, 1)?.idx ?? 0;
      }
      gear.packChoices[line.lineIndex] = validIdx;
      clause = line.options[validIdx].label;
      slotPrefix = "l" + line.lineIndex + "o" + validIdx;
    } else if (line.label) {
      clause = line.label;
      slotPrefix = "l" + line.lineIndex;
    }
    if (clause) {
      _qbFillEquipmentSubChoices(draft, gear, clause, slotPrefix, buildProfile, scores, cls, chosenItems, rng, hasExplicitSeed);
    }
  }
  const bg = typeof _crFindBackground === "function" ? _crFindBackground(draft.background?.name) : null;
  if (bg && typeof parseBackgroundEquipment === "function") {
    const bgParsed = parseBackgroundEquipment(bg, draft);
    const profTools = typeof creatorDraftProficientTools === "function" ? creatorDraftProficientTools(draft) : [];
    const profSet = new Set(profTools.map(_qbNorm));
    const usedBgByGroup = new Map();
    for (const gr of (bgParsed?.choiceSlots || [])) {
      if (!gr.slotKey || !Array.isArray(gr.options) || !gr.options.length) continue;
      const groupKey = gr.distinct ? (gr.distinctGroupKey || gr.slotKey) : "";
      let usedBgChoices = groupKey ? usedBgByGroup.get(groupKey) : null;
      if (groupKey && !usedBgChoices) {
        usedBgChoices = new Set();
        usedBgByGroup.set(groupKey, usedBgChoices);
      }
      const cur = gear.subChoices[gr.slotKey];
      let pickedName = "";
      if (cur && gr.options.includes(cur) && (!usedBgChoices || !usedBgChoices.has(cur))) {
        pickedName = cur;
      } else {
        const orderedBgGear = _qbShuffleDeterministic(gr.options, rng, hasExplicitSeed);
        const bgPickedSet = new Set(Object.values(draft?.background?.selectedTools || {}).flat().map(_qbNorm).filter(Boolean));
        pickedName = orderedBgGear.find(o => bgPickedSet.has(_qbNorm(o)) && (!usedBgChoices || !usedBgChoices.has(o)))
          || orderedBgGear.find(o => profSet.has(_qbNorm(o)) && (!usedBgChoices || !usedBgChoices.has(o)))
          || (!hasExplicitSeed && gr.defaultValue && gr.options.includes(gr.defaultValue) && (!usedBgChoices || !usedBgChoices.has(gr.defaultValue)) ? gr.defaultValue : "")
          || orderedBgGear.find(o => !usedBgChoices || !usedBgChoices.has(o))
          || gr.defaultValue
          || orderedBgGear[0];
        gear.subChoices[gr.slotKey] = pickedName;
      }
      if (pickedName) {
        if (usedBgChoices) usedBgChoices.add(pickedName);
        const resolved = typeof _crFindEquipment === "function" ? _crFindEquipment(pickedName) : null;
        if (resolved) chosenItems.push({ item: resolved, quantity: gr.quantity || 1 });
      }
    }
  }
  return _qbExtractLoadoutSummary(chosenItems);
}

function _qbFillEquipmentSubChoices(draft, gear, clause, slotPrefix, buildProfile, scores, cls, chosenItems, rng = null, hasExplicitSeed = false) {
  if (typeof decomposeEquipmentClause !== "function") return;
  const segs = decomposeEquipmentClause(clause, draft, slotPrefix) || [];
  for (const seg of segs) {
    if (seg.kind === "item" && seg.item) {
      chosenItems.push({ item: seg.item, quantity: seg.quantity || 1 });
      continue;
    }
    if (seg.kind !== "subChoice" || !seg.slotKey || !Array.isArray(seg.options) || !seg.options.length) continue;
    const cur = gear.subChoices[seg.slotKey];
    let pickedName = "";
    if (cur && seg.options.includes(cur)) {
      pickedName = cur;
    } else {
      pickedName = _qbPickBestSubChoice(seg, draft, buildProfile, scores, cls, rng, hasExplicitSeed).name || seg.defaultValue || seg.options[0];
      gear.subChoices[seg.slotKey] = pickedName;
    }
    const resolved = typeof _crFindEquipment === "function" ? _crFindEquipment(pickedName) : null;
    if (resolved) chosenItems.push({ item: resolved, quantity: seg.quantity || 1 });
  }
}

/* ============================================================================
   Step 5: Class Feature Choices, Customizations, Combat Options & Powers
   ============================================================================ */

function _qbFillClassFeatureChoices(draft, cls, priority, rng = null, hasExplicitSeed = false) {
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
  if (!prog.classChoices || typeof prog.classChoices !== "object") {
    prog.classChoices = { forceAffinity: "", channelForceChoice: "", classChoice: "", signaturePower: "" };
  }
  const preview = typeof buildCreatorCharacter === "function" ? buildCreatorCharacter(draft) : null;
  if (!preview || typeof auditClassFeatureChoices !== "function") return;
  const cfItems = auditClassFeatureChoices(preview.profile, preview.session) || [];
  for (const it of cfItems) {
    if (it.kind === "signaturePower") continue; // Handled after Force powers are chosen
    const opts = Array.isArray(it.options) ? it.options : [];
    if (!opts.length) continue;
    const field = it.kind === "forceAffinity"
      ? "forceAffinity"
      : (it.kind === "channelForceChoice" ? "channelForceChoice" : "classChoice");
    if (prog.classChoices[field] && opts.includes(prog.classChoices[field])) continue;
    if (field === "classChoice") {
      prog.classChoices[field] = priority.find(ab => opts.includes(ab)) || _qbPickFromList(opts, rng, hasExplicitSeed);
    } else if (field === "forceAffinity") {
      const prefAlign = _qbNorm(cls?.quickBuild?.preferredForceAlignment);
      if (prefAlign === "light" && opts.includes("Ashla")) prog.classChoices[field] = "Ashla";
      else if (prefAlign === "dark" && opts.includes("Bogan")) prog.classChoices[field] = "Bogan";
      else if (hasExplicitSeed && rng) prog.classChoices[field] = _qbPickFromList(opts, rng, true);
      else if (opts.includes("Bendu")) prog.classChoices[field] = "Bendu";
      else prog.classChoices[field] = opts[0];
    } else {
      prog.classChoices[field] = _qbPickFromList(opts, rng, hasExplicitSeed);
    }
  }
}

function _qbFillStep5PowersAndOptions(draft, cls, priority, buildProfile, loadoutSummary, rng = null, hasExplicitSeed = false) {
  const pState = typeof _ensurePowersDraft === "function" ? _ensurePowersDraft(draft) : draft.powersAndOptions;
  const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;

  // 1. Class Feature Choices first (Force Affinity, Channel the Force, L20 Capstones)
  _qbFillClassFeatureChoices(draft, cls, priority, rng, hasExplicitSeed);

  // 2. Class Customizations (per-class pools)
  let spec = typeof creatorStep5Spec === "function" ? creatorStep5Spec(draft) : null;
  if (!spec) return;

  const optSpecs = Array.isArray(spec.classOptionSpecs) && spec.classOptionSpecs.length
    ? spec.classOptionSpecs
    : (spec.classOptionSpec && spec.classOptionSpec.cap > 0 ? [spec.classOptionSpec] : []);

  if (optSpecs.length) {
    const allOpts = typeof _crClassOptionsCatalog === "function" ? _crClassOptionsCatalog() : [];
    for (const oSpec of optSpecs) {
      if (!oSpec || !(oSpec.cap > 0)) continue;
      const pool = allOpts.filter(o => _qbNorm(o.className) === _qbNorm(oSpec.className));
      const poolNames = new Set(pool.map(o => _qbNorm(o.name)));
      const currentInPool = pState.classOptions.filter(nm => poolNames.has(_qbNorm(nm)));
      const need = oSpec.cap - currentInPool.length;
      if (need <= 0) continue;

      const preview = typeof buildCreatorCharacter === "function" ? buildCreatorCharacter(draft) : null;
      const matchCls = (typeof creatorClassEntries === "function" ? creatorClassEntries(draft) : []).find(e => _qbNorm(e.name) === _qbNorm(oSpec.className));
      const scorePool = () => pool.map(o => {
        const grantSpec = (typeof classOptionGrantSpec === "function" && preview)
          ? classOptionGrantSpec(o.name, preview.profile, preview.session)
          : null;
        const sc = _qbScoreClassOption(o, draft, buildProfile, loadoutSummary, grantSpec);
        return { o, sc, grantSpec };
      }).sort((a, b) => b.sc - a.sc || a.o.name.localeCompare(b.o.name));
      const scored = withEffectCache(scorePool);

      const tried = new Set();
      while (pState.classOptions.filter(nm => poolNames.has(_qbNorm(nm))).length < oSpec.cap) {
        const curInPool = pState.classOptions.filter(nm => poolNames.has(_qbNorm(nm)));
        const remBudget = Math.max(0, oSpec.cap - curInPool.length);
        const eligible = [];
        for (const item of scored) {
          if (eligible.length && (!hasExplicitSeed || !rng || item.sc < eligible[0].sc - 2)) break;
          if (tried.has(item.o.name)) continue;
          if (!item.o.repeatable && pState.classOptions.some(nm => _qbNorm(nm) === _qbNorm(item.o.name))) continue;
          const ev = resolvePrerequisiteChain("classOption", item.o.name, null, null, {
            ownedNames: curInPool,
            remainingBudget: remBudget,
            className: matchCls?.name || oSpec.className,
            classLevel: matchCls?.levels || 1
          });
          if (!ev.canSelect) continue;
          const toAdd = Array.isArray(ev.chain) && ev.chain.length ? ev.chain : [item.o.name];
          const newInPool = toAdd.filter(nm => !pState.classOptions.some(x => _qbNorm(x) === _qbNorm(nm)));
          if (!newInPool.length || curInPool.length + newInPool.length > oSpec.cap) continue;
          eligible.push({ ...item, newInPool });
        }
        if (!eligible.length) break;
        const chosen = _qbPickTopK(eligible, rng, hasExplicitSeed, 2);
        tried.add(chosen.o.name);
        for (const nm of chosen.newInPool) pState.classOptions.push(nm);
      }
    }

    // Resolve any nested classOptionGrantSpec choices on selected classOptions using synergy scorers
    const buildStep5Preview = () => (typeof _buildCreatorStep5Preview === "function"
      ? _buildCreatorStep5Preview(draft)
      : (typeof buildCreatorCharacter === "function" ? buildCreatorCharacter(draft) : null));
    let previewAfterOpts = buildStep5Preview();
    if (previewAfterOpts && typeof classOptionGrantSpec === "function") {
      const styleMap = new Map((typeof _crFightingStylesCatalog === "function" ? _crFightingStylesCatalog() : []).map(x => [_qbNorm(x.name), x]));
      const masteryMap = new Map((typeof _crFightingMasteriesCatalog === "function" ? _crFightingMasteriesCatalog() : []).map(x => [_qbNorm(x.name), x]));
      const formMap = new Map((typeof _crLightsaberFormsCatalog === "function" ? _crLightsaberFormsCatalog() : []).map(x => [_qbNorm(x.name), x]));
      const manMap = new Map((typeof _crManeuversCatalog === "function" ? _crManeuversCatalog() : []).map(x => [_qbNorm(x.name), x]));
      const seenOptNorms = new Set();

      for (const optName of pState.classOptions) {
        const optRule = typeof classOptionRule === "function" ? classOptionRule(optName) : null;
        const canonName = optRule?.name || optName;
        const optNorm = _qbNorm(canonName);
        if (!optNorm || seenOptNorms.has(optNorm)) continue;
        seenOptNorms.add(optNorm);
        const gSpec = classOptionGrantSpec(canonName, previewAfterOpts.profile, previewAfterOpts.session);
        if (!gSpec) continue;
        if (!pState.classOptionChoices || typeof pState.classOptionChoices !== "object") pState.classOptionChoices = {};
        const curRaw = Array.isArray(pState.classOptionChoices[canonName])
          ? pState.classOptionChoices[canonName]
          : (Array.isArray(prog.classOptionChoices?.[canonName]) ? prog.classOptionChoices[canonName] : []);
        const cur = curRaw.filter(Boolean);
        if (cur.length >= gSpec.count) {
          pState.classOptionChoices[canonName] = cur.slice(0, gSpec.count);
          continue;
        }
        const ctxOpts = typeof contextualizeChoiceOptions === "function"
          ? contextualizeChoiceOptions(gSpec, previewAfterOpts.profile, previewAfterOpts.session, { currentSelection: cur }).options
          : (typeof optionsForGrantKind === "function"
              ? optionsForGrantKind(gSpec.kind, previewAfterOpts.profile, previewAfterOpts.session, gSpec.options)
              : (Array.isArray(gSpec.options) ? gSpec.options : []));
        const cOpts = Array.isArray(ctxOpts) ? ctxOpts : [];
        const valid = [...new Set(cur)];
        const remaining = cOpts.filter(cand => !valid.some(x => _qbNorm(x) === _qbNorm(cand)));

        const scoredNested = remaining.map(cand => {
          const k = _qbNorm(cand);
          let sc = 0;
          if (gSpec.kind === "fightingStyles" || gSpec.kind === "fightingStyle") {
            const rec = styleMap.get(k);
            sc = rec ? _qbScoreFightingStyle(rec, draft, buildProfile, loadoutSummary) : 0;
          } else if (gSpec.kind === "fightingMasteries" || gSpec.kind === "fightingMastery") {
            const rec = masteryMap.get(k);
            sc = rec ? _qbScoreFightingMastery(rec, draft, buildProfile, loadoutSummary) : 0;
          } else if (gSpec.kind === "lightsaberForms" || gSpec.kind === "lightsaberForm") {
            const rec = formMap.get(k);
            sc = rec ? _qbScoreLightsaberForm(rec, draft, buildProfile, loadoutSummary) : 0;
          } else if (gSpec.kind === "maneuvers" || gSpec.kind === "maneuver") {
            const rec = manMap.get(k);
            sc = rec ? _qbScoreManeuver(rec, draft, buildProfile, loadoutSummary, priority) : 0;
          } else if (gSpec.kind === "skills" || gSpec.kind === "skill" || gSpec.kind === "skillsOrTools" || gSpec.kind === "proficientSkills" || gSpec.kind === "proficientSkillsOrTools") {
            const sMap = _qbSkillAbilityMap();
            const ab = sMap[cand] || "";
            const idx = priority.indexOf(ab);
            sc = idx >= 0 ? (10 - idx) : 0;
          }
          return { cand, sc };
        }).sort((a, b) => b.sc - a.sc || a.cand.localeCompare(b.cand));

        const allSkillsSet = new Set(typeof _crAllSkillsList === "function" ? _crAllSkillsList() : Object.keys(_qbSkillAbilityMap()));
        const maxSkills = Number.isFinite(Number(gSpec.maxSkills)) ? Number(gSpec.maxSkills) : Infinity;
        let skillsPicked = valid.filter(v => allSkillsSet.has(v)).length;
        const poolRem = [...scoredNested];
        while (valid.length < gSpec.count && poolRem.length) {
          const filtered = skillsPicked >= maxSkills
            ? poolRem.filter(x => !allSkillsSet.has(x.cand))
            : poolRem;
          if (!filtered.length) break;
          const picked = _qbPickTopK(filtered, rng, hasExplicitSeed, 2);
          if (!picked) break;
          valid.push(picked.cand);
          if (allSkillsSet.has(picked.cand)) skillsPicked++;
          const idx = poolRem.indexOf(picked);
          if (idx >= 0) poolRem.splice(idx, 1);
        }
        const finalPicks = valid.slice(0, gSpec.count);
        if (typeof setCreatorClassOptionChoices === "function") {
          setCreatorClassOptionChoices(draft, canonName, finalPicks);
        } else {
          pState.classOptionChoices[canonName] = finalPicks;
        }
        previewAfterOpts = buildStep5Preview() || previewAfterOpts;
      }
    }
  }

  // Recompute Step 5 spec after class options (some options grant styles/masteries/forms/maneuvers)
  spec = creatorStep5Spec(draft);
  const grantedPoolFor = poolKey => {
    const out = typeof _creatorGrantedPoolValuesFromClassOptionChoices === "function"
      ? [..._creatorGrantedPoolValuesFromClassOptionChoices(draft, poolKey)]
      : [];
    if (typeof buildCreatorCharacter === "function") {
      const probeDraft = _qbCloneDraft(draft);
      if (probeDraft?.powersAndOptions && Array.isArray(probeDraft.powersAndOptions[poolKey])) {
        probeDraft.powersAndOptions[poolKey] = [];
      }
      const probe = buildCreatorCharacter(probeDraft);
      const ownedMap = { fightingStyles: "styles", fightingMasteries: "masteries", lightsaberForms: "forms", maneuvers: "maneuvers" };
      const ownedKey = ownedMap[poolKey];
      const fixedFromOwned = (ownedKey && probe && typeof ownedCombatOptions === "function")
        ? (ownedCombatOptions(probe.profile, probe.session)?.[ownedKey] || []).map(x => typeof x === "string" ? x : x?.name).filter(Boolean)
        : [];
      const fixedList = [
        ...(Array.isArray(probe?.session?.[poolKey]) ? probe.session[poolKey] : []),
        ...(Array.isArray(fixedFromOwned) ? fixedFromOwned : [])
      ];
      for (const nm of fixedList) {
        if (nm && !out.some(x => _qbNorm(x) === _qbNorm(nm))) out.push(nm);
      }
    }
    return out;
  };

  const fillSinglePickCombatPool = ({ capKey, poolKey, kind, getCatalog, scoreEntry, refreshSpec = false }) => {
    const cap = spec[capKey];
    const pool = pState[poolKey];
    if (!(cap > 0) || pool.length >= cap) return;
    const entries = typeof getCatalog === "function" ? getCatalog() : [];
    const scored = entries
      .map(entry => ({ entry, sc: scoreEntry(entry, draft, buildProfile, loadoutSummary) }))
      .sort((a, b) => b.sc - a.sc || a.entry.name.localeCompare(b.entry.name));
    const granted = grantedPoolFor(poolKey);

    const tried = new Set();
    while (pool.length < cap) {
      const owned = [...new Set([...pool, ...granted])];
      const eligible = [];
      for (const item of scored) {
        if (eligible.length && (!hasExplicitSeed || !rng || item.sc < eligible[0].sc - 2)) break;
        if (tried.has(item.entry.name)) continue;
        if (owned.some(x => _qbNorm(x) === _qbNorm(item.entry.name))) continue;
        const ev = resolvePrerequisiteChain(kind, item.entry.name, null, null, {
          ownedNames: owned,
          remainingBudget: Math.max(0, cap - pool.length),
          checkNonChain: typeof _checkCreatorCombatOptionNonChain === "function" ? (entry => _checkCreatorCombatOptionNonChain(draft, spec, entry)) : undefined
        });
        if (ev.canSelect) eligible.push(item);
      }
      if (!eligible.length) break;
      const chosen = _qbPickTopK(eligible, rng, hasExplicitSeed, 2);
      tried.add(chosen.entry.name);
      pool.push(chosen.entry.name);
    }
    if (refreshSpec) spec = creatorStep5Spec(draft);
  };

  // 3. Fighting Styles (loadout-coupled + seeded top-K tie-breaking)
  fillSinglePickCombatPool({
    capKey: "fightingStyleCap",
    poolKey: "fightingStyles",
    kind: "fightingStyle",
    getCatalog: typeof _crFightingStylesCatalog === "function" ? _crFightingStylesCatalog : null,
    scoreEntry: _qbScoreFightingStyle,
    refreshSpec: true
  });

  // 4. Fighting Masteries (strong +75 coupling to style.correspondingMastery + loadout synergy)
  fillSinglePickCombatPool({
    capKey: "fightingMasteryCap",
    poolKey: "fightingMasteries",
    kind: "fightingMastery",
    getCatalog: typeof _crFightingMasteriesCatalog === "function" ? _crFightingMasteriesCatalog : null,
    scoreEntry: _qbScoreFightingMastery,
    refreshSpec: true
  });

  // 5. Lightsaber Forms (synergy-scored against buildProfile + loadoutSummary + seeded top-K)
  fillSinglePickCombatPool({
    capKey: "lightsaberFormCap",
    poolKey: "lightsaberForms",
    kind: "lightsaberForm",
    getCatalog: typeof _crLightsaberFormsCatalog === "function" ? _crLightsaberFormsCatalog : null,
    scoreEntry: _qbScoreLightsaberForm
  });

  // 6. Maneuvers (synergy-scored against buildProfile + loadoutSummary + type + seeded top-K)
  if (spec.maneuverCap > 0 && pState.maneuvers.length < spec.maneuverCap) {
    const mans = typeof _crManeuversCatalog === "function" ? _crManeuversCatalog() : [];
    const scored = mans
      .map(mn => ({ mn, sc: _qbScoreManeuver(mn, draft, buildProfile, loadoutSummary, priority) }))
      .sort((a, b) => b.sc - a.sc || a.mn.name.localeCompare(b.mn.name));
    const grantedManeuvers = grantedPoolFor("maneuvers");

    const tried = new Set();
    while (pState.maneuvers.length < spec.maneuverCap) {
      const ownedManeuvers = [...new Set([...pState.maneuvers, ...grantedManeuvers])];
      const eligible = [];
      for (const item of scored) {
        if (eligible.length && (!hasExplicitSeed || !rng || item.sc < eligible[0].sc - 2)) break;
        if (tried.has(item.mn.name)) continue;
        if (ownedManeuvers.some(x => _qbNorm(x) === _qbNorm(item.mn.name))) continue;
        const ev = resolvePrerequisiteChain("maneuver", item.mn.name, null, null, {
          ownedNames: ownedManeuvers,
          remainingBudget: Math.max(0, spec.maneuverCap - pState.maneuvers.length),
          checkNonChain: typeof _checkCreatorCombatOptionNonChain === "function" ? (entry => _checkCreatorCombatOptionNonChain(draft, spec, entry)) : undefined
        });
        if (!ev.canSelect) continue;
        const toAdd = Array.isArray(ev.chain) && ev.chain.length ? ev.chain : [item.mn.name];
        const fresh = toAdd.filter(nm => !ownedManeuvers.some(x => _qbNorm(x) === _qbNorm(nm)));
        if (fresh.length && pState.maneuvers.length + fresh.length <= spec.maneuverCap) {
          eligible.push({ ...item, fresh });
        }
      }
      if (!eligible.length) break;
      const chosen = _qbPickTopK(eligible, rng, hasExplicitSeed, 2);
      tried.add(chosen.mn.name);
      for (const nm of chosen.fresh) pState.maneuvers.push(nm);
    }
  }

  // 6a. Resolve deferred archetype knownManeuvers choices (e.g. Maneuver Versatility) now that maneuvers are known
  if (typeof archetypeFeatureChoiceSpecs === "function" && typeof creatorArchetypeClasses === "function") {
    const archClasses = creatorArchetypeClasses(draft);
    const knownManPool = [...new Set([...(pState.maneuvers || []), ...grantedPoolFor("maneuvers")])];
    for (const e of archClasses) {
      const arch = typeof _crFindArchetype === "function" ? _crFindArchetype(prog.archetypes?.[e.name], e.name) : null;
      if (!arch) continue;
      const fakeSession = { archetypeFeatureChoices: prog.archetypeChoices || {} };
      const specs = archetypeFeatureChoiceSpecs(arch, e.levels, fakeSession) || [];
      for (const spc of specs) {
        if (spc.kind !== "knownManeuvers") continue;
        const opts = Array.isArray(spc.options) ? spc.options : [];
        if (!opts.length) continue;
        const need = Math.max(1, Number(spc.count) || 1);
        const fKey = spc.featureName || spc.key || "";
        if (!fKey) continue;
        const rawVal = prog.archetypeChoices?.[fKey];
        const curArr = Array.isArray(rawVal) ? rawVal.filter(v => opts.includes(v)) : (rawVal && opts.includes(rawVal) ? [rawVal] : []);
        const valid = [...new Set(curArr)];
        const knownOpts = _qbShuffleDeterministic(knownManPool.filter(m => opts.includes(m)), rng, hasExplicitSeed);
        const fallbackOpts = _qbShuffleDeterministic(opts, rng, hasExplicitSeed);
        for (const cand of [...knownOpts, ...fallbackOpts]) {
          if (valid.length >= need) break;
          if (!valid.includes(cand)) valid.push(cand);
        }
        prog.archetypeChoices[fKey] = valid.slice(0, need);
      }
    }
  }

  // 6b. Resolve any nested combatOptionChoices via combatOptionGrantSpec
  if (typeof creatorStep5NestedCombatOptionSpecs === "function") {
    const nestedCombat = creatorStep5NestedCombatOptionSpecs(draft);
    const manMap = new Map((typeof _crManeuversCatalog === "function" ? _crManeuversCatalog() : []).map(x => [_qbNorm(x.name), x]));
    for (const item of nestedCombat) {
      if (item.isComplete || !item.pool.length) continue;
      const cur = [...item.picks];
      const remPool = item.pool.filter(opt => !cur.some(x => _qbNorm(x) === _qbNorm(opt)));
      if (item.spec?.kind === "knownManeuvers") {
        const scoredRem = remPool.map(opt => {
          const rec = manMap.get(_qbNorm(opt));
          return { opt, sc: rec ? _qbScoreManeuver(rec, draft, buildProfile, loadoutSummary, priority) : 0 };
        }).sort((a, b) => b.sc - a.sc || a.opt.localeCompare(b.opt));
        while (cur.length < item.count && scoredRem.length) {
          const pick = _qbPickTopK(scoredRem, rng, hasExplicitSeed, 2);
          if (!pick) break;
          cur.push(pick.opt);
          const idx = scoredRem.indexOf(pick);
          if (idx >= 0) scoredRem.splice(idx, 1);
        }
      } else {
        const orderedRem = _qbShuffleDeterministic(remPool, rng, hasExplicitSeed);
        while (cur.length < item.count && orderedRem.length) {
          cur.push(orderedRem.shift());
        }
      }
      if (typeof setCreatorCombatOptionChoices === "function") {
        setCreatorCombatOptionChoices(draft, item.storageKey, cur);
      } else {
        if (!pState.combatOptionChoices || typeof pState.combatOptionChoices !== "object") pState.combatOptionChoices = {};
        pState.combatOptionChoices[item.storageKey] = cur;
      }
    }
  }

  // 7. Force Powers (role-balanced kit + concentration cap + seeded top-K)
  if (spec.forceClassCap > 0 && pState.forcePowers.length < spec.forceClassCap) {
    _qbFillPowerBucket(draft, "force", spec.forceClassCap, spec.forceMaxLevel, cls, prog, spec, buildProfile, loadoutSummary, rng, hasExplicitSeed);
  }

  // 8. Tech Powers (role-balanced kit + concentration cap + seeded top-K)
  if (spec.techClassCap > 0 && pState.techPowers.length < spec.techClassCap) {
    _qbFillPowerBucket(draft, "tech", spec.techClassCap, spec.techMaxLevel, cls, prog, spec, buildProfile, loadoutSummary, rng, hasExplicitSeed);
  }

  // 9. Background Feat Bonus Powers (role-aware scorer + concentration cap + seeded top-K)
  if (spec.featPowerGrant && spec.featPowerGrant.count > 0 && pState.featPowers.length < spec.featPowerGrant.count) {
    const pType = spec.featPowerGrant.powerType;
    const bucket = pType === "Force" ? "force" : "tech";
    const maxLvl = spec.featPowerGrant.maxLevel;
    const allP = (typeof _crPowerCatalog === "function" ? _crPowerCatalog() : [])
      .filter(p => p && p.type === pType && p.level <= maxLvl);
    const prefAlign = bucket === "force" ? _qbPreferredForceAlignment(cls, prog, draft) : "";
    const existingAll = typeof creatorKnownPowerNames === "function" ? creatorKnownPowerNames(draft, pType) : pState.featPowers;
    const kit = _qbBuildPowerKitState(existingAll);
    const totalCap = Math.max(spec.featPowerGrant.count, existingAll.length + (spec.featPowerGrant.count - pState.featPowers.length));
    const tried = new Set();

    while (pState.featPowers.length < spec.featPowerGrant.count) {
      const remBudget = Math.max(0, spec.featPowerGrant.count - pState.featPowers.length);
      const ownedNames = typeof creatorKnownPowerNames === "function" ? creatorKnownPowerNames(draft, pType) : pState.featPowers;
      const eligible = [];
      for (const p of allP) {
        if (tried.has(p.name)) continue;
        if (pState.featPowers.some(x => _qbNorm(x) === _qbNorm(p.name))) continue;
        if (ownedNames.some(x => _qbNorm(x) === _qbNorm(p.name))) continue;
        const ev = resolvePrerequisiteChain("power", p.name, null, null, {
          ownedNames,
          remainingBudget: remBudget,
          maxLevel: maxLvl,
          powerType: pType,
          castingRestrictions: spec.restrictions
        });
        if (!ev.canSelect) continue;
        const toAdd = Array.isArray(ev.chain) && ev.chain.length ? ev.chain : [p.name];
        const fresh = toAdd.filter(nm => !pState.featPowers.some(x => _qbNorm(x) === _qbNorm(nm)));
        if (!fresh.length || pState.featPowers.length + fresh.length > spec.featPowerGrant.count) continue;
        const sc = _qbScorePower(p, {
          bucket,
          cap: totalCap,
          currentCount: kit.count,
          concCount: kit.concCount,
          roleCounts: kit.roleCounts,
          buildProfile,
          loadoutSummary,
          prefAlign,
          isAtWill: p.level === 0,
          forceRole: ""
        });
        eligible.push({ p, sc, fresh });
      }
      if (!eligible.length) break;
      eligible.sort((a, b) => b.sc - a.sc || a.p.name.localeCompare(b.p.name));
      const chosen = _qbPickTopK(eligible, rng, hasExplicitSeed, 2);
      if (!chosen) break;
      tried.add(chosen.p.name);
      for (const nm of chosen.fresh) {
        pState.featPowers.push(nm);
        const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
        if (rec) _qbTrackPowerInKit(kit, rec);
      }
    }
  }

  // 10. Skill & Tool Expertise (preserve valid toolExpertise under shared cap)
  if (spec.skillExpertiseCap > 0) {
    const prof = typeof creatorDraftProficientSkills === "function" ? creatorDraftProficientSkills(draft) : new Set();
    const eligTools = new Set(typeof creatorDraftExpertiseEligibleTools === "function" ? creatorDraftExpertiseEligibleTools(draft) : []);
    const validToolExp = [...new Set((pState.toolExpertise || []).filter(tl => eligTools.has(tl)))].slice(0, spec.skillExpertiseCap);
    const skillCap = Math.max(0, spec.skillExpertiseCap - validToolExp.length);
    const validExp = [...new Set((pState.skillExpertise || []).filter(sk => prof.has(sk)))].slice(0, skillCap);
    const orderedProf = _qbSortSkillsByPriority([...prof], priority);
    for (const sk of orderedProf) {
      if (validExp.length >= skillCap) break;
      if (!validExp.includes(sk)) validExp.push(sk);
    }
    pState.skillExpertise = validExp.slice(0, skillCap);
    const remCap = Math.max(0, spec.skillExpertiseCap - pState.skillExpertise.length);
    const finalToolExp = validToolExp.slice(0, remCap);
    for (const tl of eligTools) {
      if (finalToolExp.length >= remCap) break;
      if (!finalToolExp.includes(tl)) finalToolExp.push(tl);
    }
    pState.toolExpertise = finalToolExp;
  }

  // 11. Post-power signaturePower check (highest-scoring L3 Force power, never index-0)
  const previewPost = typeof buildCreatorCharacter === "function" ? buildCreatorCharacter(draft) : null;
  if (previewPost && typeof auditClassFeatureChoices === "function") {
    const remCf = auditClassFeatureChoices(previewPost.profile, previewPost.session) || [];
    const sigItem = remCf.find(it => it.kind === "signaturePower");
    if (sigItem) {
      const knownForce3 = pState.forcePowers
        .map(n => typeof _crFindPower === "function" ? _crFindPower(n) : null)
        .filter(p => p && p.type === "Force" && p.level === 3);
      if (knownForce3.length) {
        const prefAlign = _qbPreferredForceAlignment(cls, prog, draft);
        const scoredSig = knownForce3
          .map(p => {
            const roles = _qbPowerRoles(p);
            let sc = _qbScorePower(p, {
              bucket: "force",
              cap: Math.max(1, pState.forcePowers.length),
              currentCount: 0,
              concCount: 0,
              roleCounts: {},
              buildProfile,
              loadoutSummary,
              prefAlign,
              isAtWill: false,
              forceRole: ""
            });
            // Signature powers shine when cast repeatedly in combat (Action/Bonus/Reaction, Damage/Control/Defense)
            if (p.castingPeriod === "Action" || p.castingPeriod === "BonusAction" || p.castingPeriod === "Reaction") sc += 5;
            if (roles.includes("Damage") || roles.includes("Control") || roles.includes("Defense")) sc += 4;
            if (!p.concentration) sc += 3;
            return { p, sc };
          })
          .sort((a, b) => b.sc - a.sc || a.p.name.localeCompare(b.p.name));
        const pickedSig = _qbPickTopK(scoredSig, rng, hasExplicitSeed, 2);
        if (pickedSig) prog.classChoices.signaturePower = pickedSig.p.name;
      }
    }
  }
}

/* ============================================================================
   Pass 4R.14.R3 — Role-Balanced Force & Tech Power Kit Scorer
   Derives Defense role, range class, alignment coherence, role quotas, and
   <= 40% concentration ceiling strictly from structured SW5E_POWERS fields.
   Zero hardcoded power names; zero runtime prose regex scraping.
   ============================================================================ */

const _QB_DEFENSIVE_EFFECT_TYPES = Object.freeze(new Set([
  "acFormula", "acBonus", "acMod", "defense", "damageReduction",
  "saveMod", "conditionImmunity", "zeroHpStopper", "resistance"
]));

function _qbPowerRoles(power) {
  if (!power || typeof power !== "object") return [];
  const out = new Set();
  if (Array.isArray(power.roles)) {
    for (const r of power.roles) {
      if (r) out.add(String(r));
    }
  }
  // Derive Defense tag strictly from structured castingPeriod / reactionKind / activeEffects / effects
  const effectLists = [
    ...(Array.isArray(power.activeEffects) ? power.activeEffects : []),
    ...(Array.isArray(power.effects) ? power.effects : [])
  ];
  const isDefense = power.castingPeriod === "Reaction"
    || Boolean(power.reactionKind)
    || effectLists.some(e => {
      if (!e || typeof e !== "object") return false;
      if (_QB_DEFENSIVE_EFFECT_TYPES.has(e.type)) return true;
      if (e.type === "hpMod" && (e.tempHPFormula || e.tempHPDiceCount || e.tempHPFlat)) return true;
      if (e.type === "contextualNote" && e.surface === "defenses") return true;
      return false;
    });
  if (isDefense) out.add("Defense");
  return [...out];
}

function _qbPowerRangeClass(power) {
  if (!power || typeof power !== "object") return "mid";
  const c = power.combat && typeof power.combat === "object" ? power.combat : null;
  if (c && c.attackMode === "melee") return "melee";
  if (c && c.attackMode === "ranged") return "ranged";
  const raw = String(power.range || "").trim().toLowerCase();
  if (!raw || raw === "varies") return "varies";
  if (raw === "touch") return "touch";
  if (raw === "self") return "self";
  if (raw.startsWith("self (")) {
    const m = raw.match(/(\d+)\s*-?\s*foot/);
    const ft = m ? Number(m[1]) : 10;
    return ft <= 15 ? "close_aoe" : "mid_aoe";
  }
  if (raw.includes("mile") || raw === "unlimited") return "long";
  const mFt = raw.match(/^(\d+)\s*feet/);
  if (mFt) {
    const ft = Number(mFt[1]);
    if (ft <= 15) return "close";
    if (ft <= 60) return "mid";
    return "long";
  }
  return "mid";
}

function _qbPreferredForceAlignment(cls, prog, draft) {
  const aff = prog?.classChoices?.forceAffinity;
  if (aff === "Ashla") return "Light";
  if (aff === "Bogan") return "Dark";
  if (aff === "Bendu") return "Universal";
  const idAlign = _qbNorm(draft?.identity?.alignment);
  if (idAlign.includes("light")) return "Light";
  if (idAlign.includes("dark")) return "Dark";
  if (idAlign.includes("balanced") || idAlign.includes("neutral")) return "Universal";
  return cls?.quickBuild?.preferredForceAlignment || "Universal";
}

function _qbPowerRoleTargets(buildProfile) {
  const role = buildProfile?.combatRole || "striker";
  const tier = buildProfile?.casterTier || "half";
  if (role === "frontline" || (role === "striker" && tier !== "full")) {
    return { Damage: 0.28, Defense: 0.26, Mobility: 0.18, Control: 0.16, Healing: 0.06, Utility: 0.06 };
  }
  if (role === "skirmisher") {
    return { Damage: 0.26, Mobility: 0.24, Defense: 0.20, Control: 0.16, Utility: 0.10, Healing: 0.04 };
  }
  if (role === "support") {
    return { Healing: 0.22, Defense: 0.20, Control: 0.20, Utility: 0.18, Damage: 0.12, Mobility: 0.08 };
  }
  return { Damage: 0.22, Control: 0.24, Defense: 0.18, Utility: 0.16, Mobility: 0.10, Healing: 0.10 };
}

function _qbBuildPowerKitState(powerNames) {
  const kit = {
    count: 0,
    concCount: 0,
    roleCounts: { Damage: 0, Control: 0, Defense: 0, Mobility: 0, Utility: 0, Healing: 0 }
  };
  for (const nm of (Array.isArray(powerNames) ? powerNames : [])) {
    const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
    if (rec) _qbTrackPowerInKit(kit, rec);
  }
  return kit;
}

function _qbTrackPowerInKit(kit, power) {
  if (!kit || !power) return;
  kit.count += 1;
  if (power.concentration) kit.concCount += 1;
  for (const r of _qbPowerRoles(power)) {
    kit.roleCounts[r] = (kit.roleCounts[r] || 0) + 1;
  }
}

function _qbScorePower(power, ctx = {}) {
  if (!power || typeof power !== "object") return -999;
  const bp = ctx.buildProfile || {
    castingKind: "None", casterTier: "half", weaponStyle: "melee",
    attackLane: "STR", rangeBias: "melee", armorTier: "light", combatRole: "striker"
  };
  const lo = ctx.loadoutSummary || null;
  const bucket = ctx.bucket || (power.type === "Tech" ? "tech" : "force");
  const cap = Math.max(1, Number(ctx.cap) || 4);
  const concCount = Number(ctx.concCount) || 0;
  const roleCounts = ctx.roleCounts || {};
  const targets = _qbPowerRoleTargets(bp);
  const roles = _qbPowerRoles(power);

  let sc = 0;

  // 1. Dynamic role quota boost (underrepresented roles boosted, oversaturated dampened)
  let posRoleContributions = 0;
  for (const r of roles) {
    const targetCount = Math.max(0.5, (targets[r] || 0.08) * cap);
    const have = roleCounts[r] || 0;
    if (have < targetCount) {
      if (posRoleContributions < 2) {
        sc += Math.round(14 * (1 - have / targetCount));
        posRoleContributions += 1;
      } else {
        sc += 2;
      }
    } else if (have >= targetCount + 1) {
      sc -= 3;
    }
  }
  if (posRoleContributions >= 2) sc += 2;

  // Explicit slot role guidance (e.g., At-Will guaranteed Damage + NonDamage slots)
  if (ctx.forceRole === "Damage") {
    if (roles.includes("Damage") && (power.combat?.hasDamage || power.combat?.hasAttack || power.combat?.hasSave)) sc += 22;
    else if (roles.includes("Damage")) sc += 14;
    else sc -= 12;
    if (power.castingPeriod === "Action") sc += 6;
    else if (power.castingPeriod === "Reaction") sc -= 8;
  } else if (ctx.forceRole === "NonDamage") {
    const hasNonDmg = roles.some(r => r === "Utility" || r === "Control" || r === "Defense" || r === "Mobility" || r === "Healing");
    if (hasNonDmg && !roles.includes("Damage")) sc += 18;
    else if (hasNonDmg) sc += 10;
    else sc -= 10;
  }

  // 2. Concentration ceiling (<= 35% standard, <= 40% controller, hard penalty above 40%)
  if (power.concentration) {
    const concLimit = bp.combatRole === "controller" ? 0.40 : 0.35;
    const curRatio = concCount / cap;
    const nextRatio = (concCount + 1) / cap;
    if (curRatio >= concLimit || nextRatio > 0.40) {
      sc -= 35;
    } else if (curRatio >= concLimit - 0.10) {
      sc -= 5;
    }
    if (ctx.isAtWill) sc -= 3;
  } else if (ctx.isAtWill) {
    sc += 3;
  }

  // 3. Action economy value (Reactions & Bonus Actions enhance combat flow; long rituals penalized)
  if (power.castingPeriod === "Reaction" || power.castingPeriod === "BonusAction") sc += 4;
  else if (power.castingPeriod === "Minute" || power.castingPeriod === "Hour") sc -= 5;

  // 4. Force alignment coherence
  if (bucket === "force") {
    const prefAlign = ctx.prefAlign || "Universal";
    if (power.alignment === prefAlign) sc += 6;
    else if (power.alignment === "Universal") sc += 4;
    else sc -= 4;
  }

  // 5. Range & loadout coherence
  const rangeClass = _qbPowerRangeClass(power);
  const isOffensive = roles.includes("Damage") || roles.includes("Control");
  const isRangedCaster = bp.rangeBias === "ranged" || bp.attackLane === "CAST";

  if (isRangedCaster) {
    if (isOffensive && (rangeClass === "melee" || rangeClass === "touch" || rangeClass === "close_aoe")) {
      sc -= 10;
    } else if (rangeClass === "mid" || rangeClass === "long" || rangeClass === "ranged") {
      sc += 5;
    }
    if (power.combat?.delivery === "weapon_attack" && power.combat?.attackMode === "melee") {
      sc -= 12;
    }
  } else {
    // Melee / frontline / skirmisher bias
    if (power.combat?.delivery === "weapon_attack" && power.combat?.attackMode === "melee") {
      sc += 7;
    } else if (rangeClass === "touch" || rangeClass === "melee" || rangeClass === "close" || rangeClass === "close_aoe" || rangeClass === "self") {
      sc += 4;
    } else if (isOffensive && rangeClass === "long") {
      sc -= 6;
    }
  }

  if (lo && power.combat?.delivery === "weapon_attack") {
    if (power.combat.attackMode === "ranged" && !lo.hasRanged) sc -= 14;
    if (power.combat.attackMode === "melee" && lo.hasBlaster && !lo.hasLightweapon && !lo.hasVibroweapon) sc -= 10;
  }

  // Slight friction for unmet prerequisite chains (still selectable via resolvePrerequisiteChain)
  if (power.prerequisite) sc -= 2;

  return sc;
}

function _qbFillPowerBucket(draft, bucket, cap, maxLevel, cls, prog, spec, buildProfile = null, loadoutSummary = null, rng = null, hasExplicitSeed = false) {
  const pState = draft.powersAndOptions;
  const arr = bucket === "force" ? pState.forcePowers : pState.techPowers;
  const pType = bucket === "force" ? "Force" : "Tech";
  const allPowers = (typeof _crPowerCatalog === "function" ? _crPowerCatalog() : [])
    .filter(p => p && p.type === pType && p.level <= maxLevel);
  const prefAlign = bucket === "force" ? _qbPreferredForceAlignment(cls, prog, draft) : "";
  const kit = _qbBuildPowerKitState(arr);

  const maxAllowedConc = Math.floor(cap * 0.40);
  const initialOwned = typeof creatorKnownPowerNames === "function" ? creatorKnownPowerNames(draft, pType) : [...arr];
  const ownedNames = [...initialOwned];
  const ownedNormSet = new Set(ownedNames.map(x => _qbNorm(x)));
  const arrNormSet = new Set(arr.map(x => _qbNorm(x)));
  const pickBestFromPool = (pool, isAtWill, forceRole = "", allowOverConcCap = false) => {
    if (arr.length >= cap) return false;
    const remBudget = Math.max(0, cap - arr.length);
    const eligible = [];
    for (const p of pool) {
      if (arrNormSet.has(_qbNorm(p.name))) continue;
      const ev = resolvePrerequisiteChain("power", p.name, null, null, {
        ownedNames,
        remainingBudget: remBudget,
        maxLevel,
        powerType: pType,
        castingRestrictions: spec?.restrictions || []
      });
      if (!ev.canSelect) continue;
      const toAdd = Array.isArray(ev.chain) && ev.chain.length ? ev.chain : [p.name];
      const fresh = toAdd.filter(nm => !arrNormSet.has(_qbNorm(nm)));
      if (!fresh.length || arr.length + fresh.length > cap) continue;
      // Enforce <= 40% concentration ceiling strictly whenever non-concentration candidates exist
      const addedConc = fresh.reduce((sum, nm) => {
        const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
        return sum + (rec && rec.concentration ? 1 : 0);
      }, 0);
      if (!allowOverConcCap && addedConc > 0 && kit.concCount + addedConc > maxAllowedConc) continue;
      const chainConcExtra = Math.max(0, addedConc - (p.concentration ? 1 : 0));
      const sc = _qbScorePower(p, {
        bucket,
        cap,
        currentCount: arr.length,
        concCount: kit.concCount + chainConcExtra,
        roleCounts: kit.roleCounts,
        buildProfile,
        loadoutSummary,
        prefAlign,
        isAtWill,
        forceRole
      });
      eligible.push({ p, sc, fresh });
    }
    if (!eligible.length) return false;
    eligible.sort((a, b) => b.sc - a.sc || a.p.name.localeCompare(b.p.name));
    const chosen = _qbPickTopK(eligible, rng, hasExplicitSeed, 2);
    if (!chosen) return false;
    for (const nm of chosen.fresh) {
      arr.push(nm);
      const nKey = _qbNorm(nm);
      arrNormSet.add(nKey);
      if (!ownedNormSet.has(nKey)) {
        ownedNormSet.add(nKey);
        ownedNames.push(nm);
      }
      const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
      if (rec) _qbTrackPowerInKit(kit, rec);
    }
    return true;
  };

  // Phase A: At-Wills (level === 0) — guarantee 1 reliable Damage + 1 Utility/Control/Defense
  const targetAtWills = Math.min(cap, Math.max(2, Math.min(4, Math.ceil(cap * 0.25))));
  const atWillPool = allPowers.filter(p => p.level === 0);
  const countAtWills = () => arr.filter(nm => {
    const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
    return rec && rec.level === 0;
  }).length;

  if (arr.length < cap && countAtWills() < targetAtWills) {
    const hasAtWillDamage = arr.some(nm => {
      const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
      return rec && rec.level === 0 && _qbPowerRoles(rec).includes("Damage");
    });
    if (!hasAtWillDamage) {
      pickBestFromPool(atWillPool, true, "Damage");
    }
  }
  if (arr.length < cap && countAtWills() < targetAtWills) {
    const hasAtWillNonDamage = arr.some(nm => {
      const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
      return rec && rec.level === 0 && _qbPowerRoles(rec).some(r => r !== "Damage");
    });
    if (!hasAtWillNonDamage) {
      pickBestFromPool(atWillPool, true, "NonDamage");
    }
  }
  while (arr.length < cap && countAtWills() < targetAtWills) {
    if (!pickBestFromPool(atWillPool, true, "")) break;
  }

  // Phase B: Guarantee at least one level-3 Force power when maxLevel >= 3 (for L20 signaturePower)
  if (bucket === "force" && maxLevel >= 3 && arr.length < cap) {
    const hasL3 = arr.some(nm => {
      const rec = typeof _crFindPower === "function" ? _crFindPower(nm) : null;
      return rec && rec.level === 3;
    });
    if (!hasL3) {
      pickBestFromPool(allPowers.filter(p => p.level === 3), false, "");
    }
  }

  // Phase C: Distribute leveled powers across 1..maxLevel with dynamic role-quota & concentration tracking
  for (let pass = 0; pass < 10 && arr.length < cap; pass++) {
    let addedAny = false;
    for (let lvl = 1; lvl <= maxLevel && arr.length < cap; lvl++) {
      const lvlPool = allPowers.filter(p => p.level === lvl);
      if (pickBestFromPool(lvlPool, false, "")) addedAny = true;
    }
    if (!addedAny) break;
  }

  // Phase D: Fallback fill from all eligible powers (non-concentration first, then unconstrained)
  while (arr.length < cap) {
    if (!pickBestFromPool(allPowers, false, "", false) && !pickBestFromPool(allPowers, false, "", true)) break;
  }
}


/**
 * Pure, deterministic, null-safe Quick Build Auto-Complete Engine.
 * Pipeline (Pass 4R.14.R1):
 *   1. Class & Level Chassis
 *   2. Archetype Selection (before Abilities & Species)
 *   3. Derive buildProfile (_qbDeriveBuildProfile)
 *   4. Species, Heritage, Traits & Identity (deferring flexible Species ASI to Step 5)
 *   5. Co-Optimized Point Buy + Species ASI Breakpoint Solver (_qbSolveAbilities)
 *   6. Class Skills, Background, Background Feat & Archetype Choices
 *   7. Level-Up ASI / Half-Feat / Synergy Feat Slots
 *   8. Synergistic Starting Equipment & loadoutSummary (before Step 5)
 *   9. Step 5 Powers, Customizations, Combat Options, Expertise & Class Feature Choices
 *
 * @param {object|null|undefined} partialDraft
 * @param {object} [options] - Optional { seed, species, className, level, background, archetype, name, abilityMode }
 * @returns {object|null} Completed Creator draft
 */
function _qbRunPipeline(partialDraft = null, options = {}) {
  if (typeof createEmptyCreatorDraft !== "function") return null;
  const opts = options && typeof options === "object" ? options : {};
  const hasExplicitSeed = opts.seed !== undefined && opts.seed !== null;
  const rng = _qbCreateRng(hasExplicitSeed ? opts.seed : 1138);

  const draft = _qbCloneDraft(partialDraft);
  if (!draft) return null;

  // Apply convenience option shorthands ONLY when the corresponding draft field is blank
  if (opts.name && !String(draft.identity.name || "").trim()) draft.identity.name = String(opts.name).trim();
  if (opts.species && !String(draft.species.name || "").trim()) draft.species.name = String(opts.species).trim();
  if (opts.className && !String(draft.classL1.name || "").trim()) draft.classL1.name = String(opts.className).trim();
  if (opts.background && !String(draft.background.name || "").trim()) draft.background.name = String(opts.background).trim();

  // Preserve whether caller explicitly supplied progression.classes
  const rawClasses = Array.isArray(partialDraft?.progression?.classes)
    ? partialDraft.progression.classes.filter(e => e && e.name)
    : [];
  const internalOpts = { ...opts, _rawClasses: rawClasses };

  // 1. Class & Level Chassis
  const classCatalog = typeof _crClassCatalog === "function" ? _crClassCatalog() : [];
  if (!classCatalog.length) return null;
  let cls = typeof _crFindClass === "function" ? _crFindClass(draft.classL1?.name) : null;
  if (!cls && rawClasses.length) {
    const startRaw = rawClasses.find(e => e.isStarting) || rawClasses[0];
    cls = typeof _crFindClass === "function" ? _crFindClass(startRaw?.name) : null;
  }
  if (!cls) {
    const classRng = hasExplicitSeed ? rng : _qbCreateRng(_qbNextAutoSeed());
    cls = classCatalog[_qbPickIndex(classCatalog.length, classRng)];
  }
  draft.classL1.name = cls.name;

  if (!rawClasses.length) {
    const reqLvl = Number.isFinite(Number(opts.level)) ? Math.max(1, Math.min(20, Math.floor(Number(opts.level)))) : 1;
    const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
    prog.classes = [{ name: cls.name, levels: reqLvl, isStarting: true, multiclassSkill: "", multiclassTool: "" }];
  }
  const totalLevel = typeof creatorTotalLevel === "function" ? creatorTotalLevel(draft) : 1;

  // 2. Archetype Selection (Moved Up Before Abilities & Species)
  if (opts.archetype) {
    const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
    if (!prog.archetypes[cls.name]) prog.archetypes[cls.name] = String(opts.archetype).trim();
  }
  const chosenArchs = _qbPickArchetypes(draft, rng, hasExplicitSeed);
  const primaryArch = chosenArchs[cls.name] || null;

  // 3. Derive buildProfile
  const buildProfile = _qbDeriveBuildProfile(draft, cls, primaryArch, rng, hasExplicitSeed);
  const priority = buildProfile.statPriority;

  // 4. Species, Heritage, Traits & Identity (deferring flexible Species ASI to Step 5)
  const sp = _qbPickSpecies(draft, buildProfile, rng, hasExplicitSeed);
  _qbFillSpeciesHeritageAndTraits(draft, sp, priority, totalLevel, rng, hasExplicitSeed);
  _qbFillIdentity(draft, sp, rng);

  // 5. Co-Optimized Point Buy + Species ASI Breakpoint Solver
  _qbSolveAbilities(draft, sp, buildProfile, internalOpts);

  // 6. Class Skills, Background, Background Feat & Archetype Choices
  _qbFillClassAndSkills(draft, cls, priority, internalOpts, rng, hasExplicitSeed);
  _qbFillBackground(draft, cls, buildProfile, rng, hasExplicitSeed);
  _qbFillArchetypeChoices(draft, priority, rng, hasExplicitSeed);

  // 7. Cumulative Level-Up ASI / Half-Feat / Synergy Feat Slots
  _qbFillAsiSlots(draft, buildProfile, rng, hasExplicitSeed);

  // 8. Synergistic Starting Equipment & loadoutSummary (Moved Before Step 5)
  const loadoutSummary = withEffectCache(() => _qbFillEquipment(draft, cls, buildProfile, rng, hasExplicitSeed));

  // 9. Step 5 Powers, Customizations, Combat Options, Expertise & Class Feature Choices
  _qbFillStep5PowersAndOptions(draft, cls, priority, buildProfile, loadoutSummary, rng, hasExplicitSeed);

  return { draft, buildProfile, loadoutSummary };
}

function quickBuildAutoCompleteDraft(partialDraft = null, options = {}) {
  const res = _qbRunPipeline(partialDraft, options);
  return res ? res.draft : null;
}

/**
 * Convenience wrapper that auto-completes a partial draft, builds the character via
 * buildCreatorCharacter(), validates all visible Creator steps, and runs
 * auditCharacterCompleteness().
 *
 * @param {object|null|undefined} partialDraft
 * @param {object} [options]
 * @returns {{ draft: object, character: object|null, validation: { valid: boolean, issues: Array }, audit: Array, buildProfile: object, loadoutSummary: object }|null}
 */
function quickBuildCharacter(partialDraft = null, options = {}) {
  const pipe = _qbRunPipeline(partialDraft, options);
  if (!pipe || !pipe.draft) return null;
  const { draft, buildProfile, loadoutSummary } = pipe;
  const runReadOnlyBuild = () => {
    const visSteps = typeof creatorVisibleSteps === "function" ? creatorVisibleSteps(draft) : [];
    const issues = [];
    for (const st of visSteps) {
      const res = typeof creatorStepValidation === "function" ? creatorStepValidation(draft, st.num) : { valid: true, issues: [] };
      if (!res.valid) {
        for (const msg of (res.issues || [])) issues.push({ step: st.num, title: st.shortTitle, message: msg });
      }
    }
    const character = typeof buildCreatorCharacter === "function" ? buildCreatorCharacter(draft) : null;
    return { issues, character };
  };
  const { issues, character } = withEffectCache(runReadOnlyBuild);
  const audit = (character && typeof auditCharacterCompleteness === "function")
    ? (auditCharacterCompleteness(character.profile, character.session) || [])
    : [];
  return {
    draft,
    character,
    validation: { valid: issues.length === 0, issues },
    audit,
    buildProfile,
    loadoutSummary
  };
}

/* ============================================================================
   Pass M7u.15 — Step-Scoped Page Quick-Fill ("Quick-fill this page")
   Pure, deterministic, null-safe API reusing buildProfile coherence without
   mutating or overwriting untouched or previously edited sibling pages.
   ============================================================================ */

const _QB_PAGE_TITLES = Object.freeze({
  1: "Identity & Species",
  2: "Class & Level",
  3: "Ability Scores",
  4: "Background",
  5: "Powers & Options",
  6: "Starting Gear",
  7: "Archetype",
  8: "ASI & Feats"
});

function _qbExtractDraftLoadoutSummary(draft, cls) {
  if (!draft || !cls) return null;
  if (typeof resolveCreatorStartingGear !== "function" || typeof _crFindEquipment !== "function") return null;
  const gear = draft.gear || {};
  const isWealth = draft.background?.equipmentMode === "wealth";
  const hasExplicitGear = isWealth
    ? (Object.values(gear.shopCart || {}).some(q => Number(q) > 0) || Object.values(gear.shopPacks || {}).some(q => Number(q) > 0))
    : (Object.keys(gear.packChoices || {}).length > 0 || Object.keys(gear.subChoices || {}).length > 0);
  if (!hasExplicitGear) return null;
  const resolved = resolveCreatorStartingGear(draft);
  const chosenItems = [];
  for (const entry of (resolved?.items || [])) {
    if (!entry || !entry.name || entry.customRule) continue;
    const item = _crFindEquipment(entry.name);
    if (item) chosenItems.push({ item, quantity: entry.quantity || 1 });
  }
  return chosenItems.length ? _qbExtractLoadoutSummary(chosenItems) : null;
}

function _qbFillSpeciesAsiOnly(draft, sp, buildProfile) {
  if (!sp || typeof resolveSpeciesAsiBonuses !== "function") return;
  const asiRes = resolveSpeciesAsiBonuses(draft);
  if (asiRes.complete) return;
  const effPriority = [...(buildProfile?.statPriority || _QB_ABILITIES)];
  const mcPrereqGroups = [];
  if (typeof creatorIsMulticlass === "function" && creatorIsMulticlass(draft)) {
    const entries = creatorClassEntries(draft);
    for (const e of entries) {
      for (const req of (e.record?.multiclassPrerequisites || [])) {
        const abs = Array.isArray(req.abilities) ? req.abilities.filter(a => _QB_ABILITIES.includes(a)) : [];
        if (abs.length) mcPrereqGroups.push(abs);
      }
    }
  }
  const asiCandidates = _qbEnumerateSpeciesAsiCandidates(draft, sp, effPriority);
  if (!asiCandidates.length) return;

  // Use user's existing base scores if present, otherwise a read-only priority template
  const mode = draft.abilities?.mode || "pointBuy";
  let baseMap = {};
  if (_qbHasUserAbilityScores(draft) && draft.abilities?.[mode]) {
    for (const ab of _QB_ABILITIES) {
      const raw = Number(draft.abilities[mode][ab]);
      baseMap[ab] = Number.isFinite(raw) ? raw : 10;
    }
  } else {
    const refVals = [15, 14, 13, 12, 10, 8];
    for (let i = 0; i < 6; i++) baseMap[effPriority[i]] = refVals[i];
  }

  let best = null;
  for (const cand of asiCandidates) {
    const ev = _qbScoreAbilityCombo(baseMap, cand.bonuses, effPriority, mcPrereqGroups);
    const isBetter = !best
      || ev.score > best.score
      || (ev.score === best.score && ev.final[effPriority[0]] > best.final[effPriority[0]]);
    if (isBetter) best = { cand, ...ev };
  }
  if (best) {
    draft.species.asiOptionIndex = best.cand.optIndex;
    draft.species.asiPicks = { ...best.cand.picks };
  }
}

function _qbSummarizePageFill(beforeDraft, afterDraft, stepNum) {
  const filled = [];
  const stepTitle = _QB_PAGE_TITLES[stepNum] || ("Step " + stepNum);

  if (stepNum === 1) {
    if (String(beforeDraft.identity?.name || "").trim() !== String(afterDraft.identity?.name || "").trim() && afterDraft.identity?.name) {
      filled.push(afterDraft.identity.name);
    }
    if (String(beforeDraft.species?.name || "") !== String(afterDraft.species?.name || "") && afterDraft.species?.name) {
      let spLabel = afterDraft.species.name;
      if (afterDraft.species.halfHumanParent) spLabel += " (" + afterDraft.species.halfHumanParent + " heritage)";
      filled.push(spLabel);
    } else if (String(beforeDraft.species?.halfHumanParent || "") !== String(afterDraft.species?.halfHumanParent || "") && afterDraft.species?.halfHumanParent) {
      filled.push(afterDraft.species.halfHumanParent + " heritage");
    }
    if (JSON.stringify(beforeDraft.species?.asiPicks || {}) !== JSON.stringify(afterDraft.species?.asiPicks || {})
        || beforeDraft.species?.asiOptionIndex !== afterDraft.species?.asiOptionIndex) {
      const asiRes = typeof resolveSpeciesAsiBonuses === "function" ? resolveSpeciesAsiBonuses(afterDraft) : null;
      const bonuses = asiRes?.bonuses || {};
      const parts = Object.entries(bonuses).filter(([, v]) => Number(v) > 0).map(([ab, v]) => "+" + v + " " + ab);
      if (parts.length) filled.push("Species ASI (" + parts.join(", ") + ")");
    }
    if (String(beforeDraft.species?.speciesChoice || "") !== String(afterDraft.species?.speciesChoice || "") && afterDraft.species?.speciesChoice) {
      filled.push(afterDraft.species.speciesChoice);
    }
    if (JSON.stringify(beforeDraft.species?.traitChoices || {}) !== JSON.stringify(afterDraft.species?.traitChoices || {})) {
      const vals = Object.values(afterDraft.species?.traitChoices || {}).flat().filter(Boolean);
      if (vals.length) filled.push("Trait choice" + (vals.length === 1 ? "" : "s") + " (" + vals.slice(0, 3).join(", ") + (vals.length > 3 ? ", …" : "") + ")");
    }
    if (String(beforeDraft.identity?.alignment || "").trim() !== String(afterDraft.identity?.alignment || "").trim() && afterDraft.identity?.alignment) {
      filled.push(afterDraft.identity.alignment + " alignment");
    }
  } else if (stepNum === 2) {
    if (String(beforeDraft.classL1?.name || "") !== String(afterDraft.classL1?.name || "") && afterDraft.classL1?.name) {
      const totLvl = typeof creatorTotalLevel === "function" ? creatorTotalLevel(afterDraft) : 1;
      filled.push(afterDraft.classL1.name + (totLvl > 1 ? (" (Level " + totLvl + ")") : ""));
    }
    const prevSkills = new Set(beforeDraft.classL1?.skills || []);
    const addedSkills = (afterDraft.classL1?.skills || []).filter(s => !prevSkills.has(s));
    if (addedSkills.length) {
      filled.push(addedSkills.length + " class skill" + (addedSkills.length === 1 ? "" : "s") + " (" + addedSkills.join(", ") + ")");
    }
    if (String(beforeDraft.classL1?.toolChoice || "") !== String(afterDraft.classL1?.toolChoice || "") && afterDraft.classL1?.toolChoice) {
      filled.push(afterDraft.classL1.toolChoice);
    }
    const beforeMc = JSON.stringify((beforeDraft.progression?.classes || []).map(c => [c.name, c.multiclassSkill, c.multiclassTool]));
    const afterMc = JSON.stringify((afterDraft.progression?.classes || []).map(c => [c.name, c.multiclassSkill, c.multiclassTool]));
    if (beforeMc !== afterMc) {
      const mcPicks = (afterDraft.progression?.classes || [])
        .filter(c => !c.isStarting)
        .flatMap(c => [c.multiclassSkill, c.multiclassTool].filter(Boolean));
      if (mcPicks.length) filled.push("Multiclass proficiencies (" + mcPicks.join(", ") + ")");
    }
  } else if (stepNum === 3) {
    if (JSON.stringify(beforeDraft.abilities) !== JSON.stringify(afterDraft.abilities)) {
      const mode = afterDraft.abilities?.mode || "pointBuy";
      const modeLabel = mode === "standardArray" ? "Standard Array" : (mode === "manual" ? "Manual" : "Point Buy");
      const scores = afterDraft.abilities?.[mode] || {};
      const top3 = _QB_ABILITIES
        .map(ab => ({ ab, val: Number(scores[ab]) || 0 }))
        .sort((a, b) => b.val - a.val)
        .slice(0, 3)
        .map(x => x.ab + " " + x.val);
      filled.push(modeLabel + " (" + top3.join(", ") + ", …)");
    }
  } else if (stepNum === 4) {
    const bBg = beforeDraft.background || {};
    const aBg = afterDraft.background || {};
    if (String(bBg.name || "") !== String(aBg.name || "") && aBg.name) {
      filled.push(aBg.name);
    }
    const prevBgSkills = new Set(bBg.skills || []);
    const addedBgSkills = (aBg.skills || []).filter(s => !prevBgSkills.has(s));
    if (addedBgSkills.length) {
      filled.push(addedBgSkills.length + " background skill" + (addedBgSkills.length === 1 ? "" : "s") + " (" + addedBgSkills.join(", ") + ")");
    }
    if (JSON.stringify(bBg.skillReplacements || {}) !== JSON.stringify(aBg.skillReplacements || {})) {
      const reps = Object.values(aBg.skillReplacements || {}).filter(Boolean);
      if (reps.length) filled.push("Skill replacement" + (reps.length === 1 ? "" : "s") + " (" + reps.join(", ") + ")");
    }
    if (JSON.stringify(bBg.selectedTools || {}) !== JSON.stringify(aBg.selectedTools || {})
        || JSON.stringify(bBg.fixedToolReplacements || {}) !== JSON.stringify(aBg.fixedToolReplacements || {})) {
      const tools = [...Object.values(aBg.selectedTools || {}).flat(), ...Object.values(aBg.fixedToolReplacements || {})].filter(Boolean);
      if (tools.length) filled.push("Tool" + (tools.length === 1 ? "" : "s") + " (" + tools.slice(0, 2).join(", ") + (tools.length > 2 ? ", …" : "") + ")");
    }
    if (JSON.stringify(bBg.selectedLanguages || {}) !== JSON.stringify(aBg.selectedLanguages || {})
        || JSON.stringify(bBg.fixedLanguageReplacements || {}) !== JSON.stringify(aBg.fixedLanguageReplacements || {})) {
      const langs = [...Object.values(aBg.selectedLanguages || {}).flat(), ...Object.values(aBg.fixedLanguageReplacements || {})].filter(Boolean);
      if (langs.length) filled.push("Language" + (langs.length === 1 ? "" : "s") + " (" + langs.slice(0, 2).join(", ") + (langs.length > 2 ? ", …" : "") + ")");
    }
    if (String(bBg.featName || "") !== String(aBg.featName || "") && aBg.featName) {
      filled.push(aBg.featName + " feat");
    } else if (String(bBg.featAbilityChoice || "") !== String(aBg.featAbilityChoice || "")
        || String(bBg.featChoice || "") !== String(aBg.featChoice || "")
        || JSON.stringify(bBg.featMultiChoice || []) !== JSON.stringify(aBg.featMultiChoice || [])) {
      filled.push((aBg.featName || "Background feat") + " choices");
    }
  } else if (stepNum === 5) {
    const bP = beforeDraft.powersAndOptions || {};
    const aP = afterDraft.powersAndOptions || {};
    const diffCount = (key, sing, plur) => {
      const added = Math.max(0, (aP[key]?.length || 0) - (bP[key]?.length || 0));
      if (added > 0) filled.push(added + " " + (added === 1 ? sing : plur));
    };
    diffCount("forcePowers", "Force power", "Force powers");
    diffCount("techPowers", "Tech power", "Tech powers");
    diffCount("featPowers", "feat power", "feat powers");
    diffCount("fightingStyles", "Fighting Style", "Fighting Styles");
    diffCount("fightingMasteries", "Fighting Mastery", "Fighting Masteries");
    diffCount("lightsaberForms", "Lightsaber Form", "Lightsaber Forms");
    diffCount("maneuvers", "Maneuver", "Maneuvers");
    diffCount("classOptions", "Customization", "Customizations");
    const countNestedMap = obj => Object.values(obj || {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.filter(Boolean).length : 0), 0);
    const addedNested = Math.max(0, (countNestedMap(aP.classOptionChoices) + countNestedMap(aP.combatOptionChoices)) - (countNestedMap(bP.classOptionChoices) + countNestedMap(bP.combatOptionChoices)));
    if (addedNested > 0) filled.push(addedNested + " nested option choice" + (addedNested === 1 ? "" : "s"));
    diffCount("skillExpertise", "Expertise skill", "Expertise skills");
    diffCount("toolExpertise", "Expertise tool", "Expertise tools");
    const bCc = beforeDraft.progression?.classChoices || {};
    const aCc = afterDraft.progression?.classChoices || {};
    for (const key of ["forceAffinity", "channelForceChoice", "classChoice", "signaturePower"]) {
      if (String(bCc[key] || "") !== String(aCc[key] || "") && aCc[key]) {
        filled.push(aCc[key]);
      }
    }
  } else if (stepNum === 6) {
    const bG = beforeDraft.gear || {};
    const aG = afterDraft.gear || {};
    const addedPackKeys = Object.keys(aG.packChoices || {}).filter(k => bG.packChoices?.[k] !== aG.packChoices[k]);
    const addedSubVals = Object.keys(aG.subChoices || {})
      .filter(k => bG.subChoices?.[k] !== aG.subChoices[k])
      .map(k => aG.subChoices[k])
      .filter(Boolean);
    const totalAdded = addedPackKeys.length + addedSubVals.length;
    if (totalAdded > 0) {
      const sample = addedSubVals.slice(0, 3).join(", ");
      filled.push(
        totalAdded + " equipment choice" + (totalAdded === 1 ? "" : "s")
        + (sample ? (" (" + sample + (addedSubVals.length > 3 ? ", …" : "") + ")") : "")
      );
    }
  } else if (stepNum === 7) {
    const bA = beforeDraft.progression?.archetypes || {};
    const aA = afterDraft.progression?.archetypes || {};
    for (const [clsName, archName] of Object.entries(aA)) {
      if (archName && bA[clsName] !== archName) filled.push(archName);
    }
    if (JSON.stringify(beforeDraft.progression?.archetypeChoices || {}) !== JSON.stringify(afterDraft.progression?.archetypeChoices || {})) {
      filled.push("Archetype feature choices");
    }
  } else if (stepNum === 8) {
    const bS = beforeDraft.progression?.asiSlots || {};
    const aS = afterDraft.progression?.asiSlots || {};
    for (const [k, slot] of Object.entries(aS)) {
      if (!slot || JSON.stringify(bS[k]) === JSON.stringify(slot)) continue;
      if (slot.mode === "feat" && slot.featName) {
        filled.push(slot.featName + " feat");
      } else if (slot.asiSplit === "plus1" && slot.plus1a && slot.plus1b) {
        filled.push("+1 " + slot.plus1a + " / +1 " + slot.plus1b);
      } else if (slot.plus2) {
        filled.push("+2 " + slot.plus2);
      }
    }
  }

  const changed = JSON.stringify(beforeDraft) !== JSON.stringify(afterDraft);
  const summary = changed
    ? ("Quick-filled " + stepTitle + ": " + (filled.length ? filled.join(" · ") : "completed missing fields") + ".")
    : (stepTitle + " is already complete — no changes made.");
  return { changed, filled, summary };
}

/**
 * Pure, deterministic, step-scoped Quick-Fill API ("Quick-fill this page").
 * Auto-completes ONLY the requested Creator step (1..8) using the shared
 * metadata-driven buildProfile coherence engine without modifying any sibling
 * Creator pages.
 *
 * @param {object|null|undefined} partialDraft
 * @param {number} [stepNum] - Canonical Creator step number (1..8). Defaults to draft.step || 1.
 * @param {object} [options] - Optional { seed, species, className, level, background, archetype, name, abilityMode }
 * @returns {{ draft: object, step: number, changed: boolean, filled: string[], summary: string, buildProfile: object, loadoutSummary: object|null }|null}
 */
function quickBuildFillPage(partialDraft = null, stepNum = null, options = {}) {
  if (typeof createEmptyCreatorDraft !== "function") return null;
  const opts = options && typeof options === "object" ? options : {};
  const draft = _qbCloneDraft(partialDraft);
  if (!draft) return null;

  const targetStep = Number.isInteger(Number(stepNum)) && Number(stepNum) >= 1 && Number(stepNum) <= 8
    ? Number(stepNum)
    : (Number.isInteger(Number(draft.step)) && Number(draft.step) >= 1 && Number(draft.step) <= 8 ? Number(draft.step) : 1);

  const beforeSnapshot = _qbCloneDraft(draft);
  const hasExplicitSeed = opts.seed !== undefined && opts.seed !== null;
  const rng = _qbCreateRng(hasExplicitSeed ? opts.seed : 1138);

  const rawClasses = Array.isArray(partialDraft?.progression?.classes)
    ? partialDraft.progression.classes.filter(e => e && e.name)
    : [];
  const internalOpts = { ...opts, _rawClasses: rawClasses };

  // Resolve existing class & archetype read-only to derive buildProfile without mutating sibling pages
  let cls = typeof _crFindClass === "function" ? _crFindClass(draft.classL1?.name) : null;
  if (!cls && rawClasses.length && typeof _crFindClass === "function") {
    const startRaw = rawClasses.find(e => e.isStarting) || rawClasses[0];
    cls = _crFindClass(startRaw?.name);
  }
  let primaryArch = (cls && typeof _crFindArchetype === "function")
    ? _crFindArchetype(draft.progression?.archetypes?.[cls.name], cls.name)
    : null;
  let buildProfile = _qbDeriveBuildProfile(draft, cls, primaryArch, rng, hasExplicitSeed);
  let loadoutSummary = null;

  if (targetStep === 1) {
    if (opts.name && !String(draft.identity.name || "").trim()) draft.identity.name = String(opts.name).trim();
    if (opts.species && !String(draft.species.name || "").trim()) draft.species.name = String(opts.species).trim();
    const totalLevel = typeof creatorTotalLevel === "function" ? creatorTotalLevel(draft) : 1;
    const sp = _qbPickSpecies(draft, buildProfile, rng, hasExplicitSeed);
    _qbFillSpeciesHeritageAndTraits(draft, sp, buildProfile.statPriority, totalLevel, rng, hasExplicitSeed);
    _qbFillIdentity(draft, sp, rng);
    _qbFillSpeciesAsiOnly(draft, sp, buildProfile);
  } else if (targetStep === 2) {
    if (opts.className && !String(draft.classL1.name || "").trim()) draft.classL1.name = String(opts.className).trim();
    const classCatalog = typeof _crClassCatalog === "function" ? _crClassCatalog() : [];
    cls = typeof _crFindClass === "function" ? _crFindClass(draft.classL1?.name) : null;
    if (!cls && rawClasses.length && typeof _crFindClass === "function") {
      const startRaw = rawClasses.find(e => e.isStarting) || rawClasses[0];
      cls = _crFindClass(startRaw?.name);
    }
    if (!cls && classCatalog.length) {
      const classRng = hasExplicitSeed ? rng : _qbCreateRng(_qbNextAutoSeed());
      cls = classCatalog[_qbPickIndex(classCatalog.length, classRng)];
    }
    if (cls) {
      draft.classL1.name = cls.name;
      primaryArch = typeof _crFindArchetype === "function"
        ? _crFindArchetype(draft.progression?.archetypes?.[cls.name], cls.name)
        : null;
      buildProfile = _qbDeriveBuildProfile(draft, cls, primaryArch, rng, hasExplicitSeed);
      _qbFillClassAndSkills(draft, cls, buildProfile.statPriority, internalOpts, rng, hasExplicitSeed);
    }
  } else if (targetStep === 3) {
    const sp = typeof _crFindSpecies === "function" ? _crFindSpecies(draft.species?.name) : null;
    // Preserve draft.species verbatim so Step 3 never mutates sibling Step 1 state
    const speciesSnap = _qbCloneDraft({ species: draft.species }).species;
    const prevMode = draft.abilities?.mode || "pointBuy";
    if (prevMode === "manual") {
      const step3Check = typeof creatorStepValidation === "function" ? creatorStepValidation(draft, 3) : { valid: false };
      if (!step3Check.valid || !_qbHasUserAbilityScores(draft)) {
        const tmp = _qbCloneDraft(draft);
        tmp.abilities.mode = "pointBuy";
        _qbSolveAbilities(tmp, sp, buildProfile, { ...internalOpts, abilityMode: "pointBuy" });
        draft.abilities.mode = "manual";
        for (const ab of _QB_ABILITIES) draft.abilities.manual[ab] = tmp.abilities.pointBuy[ab];
      }
    } else {
      _qbSolveAbilities(draft, sp, buildProfile, internalOpts);
    }
    draft.species = speciesSnap;
  } else if (targetStep === 4) {
    if (opts.background && !String(draft.background.name || "").trim()) draft.background.name = String(opts.background).trim();
    _qbFillBackground(draft, cls, buildProfile, rng, hasExplicitSeed);
  } else if (targetStep === 7) {
    if (opts.archetype && cls) {
      const prog = typeof _ensureProgressionDraft === "function" ? _ensureProgressionDraft(draft) : draft.progression;
      if (!prog.archetypes[cls.name]) prog.archetypes[cls.name] = String(opts.archetype).trim();
    }
    const chosenArchs = _qbPickArchetypes(draft, rng, hasExplicitSeed);
    primaryArch = (cls && chosenArchs[cls.name]) || primaryArch;
    buildProfile = _qbDeriveBuildProfile(draft, cls, primaryArch, rng, hasExplicitSeed);
    _qbFillArchetypeChoices(draft, buildProfile.statPriority, rng, hasExplicitSeed);
  } else if (targetStep === 8) {
    _qbFillAsiSlots(draft, buildProfile, rng, hasExplicitSeed);
  } else if (targetStep === 5) {
    loadoutSummary = _qbExtractDraftLoadoutSummary(draft, cls);
    _qbFillStep5PowersAndOptions(draft, cls, buildProfile.statPriority, buildProfile, loadoutSummary, rng, hasExplicitSeed);
  } else if (targetStep === 6) {
    if (cls && draft.background?.equipmentMode !== "wealth") {
      loadoutSummary = _qbFillEquipment(draft, cls, buildProfile, rng, hasExplicitSeed);
    }
  }

  // Always remain on the requested step
  draft.step = targetStep;

  const { changed, filled, summary } = _qbSummarizePageFill(beforeSnapshot, draft, targetStep);
  return {
    draft,
    step: targetStep,
    changed,
    filled,
    summary,
    buildProfile,
    loadoutSummary
  };
}
