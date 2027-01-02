/* ============================================================================
   Phase 6.3: Lazy-Loaded PC Companion UI/UX Integration (v183)
   Attach, customize, scale, and run companions (Droid, Beast, Turret, Humanoid,
   Summons, Catalog, Homebrew, or Imported Statblocks) directly from a PC sheet
   without losing PC state.
   Strictly excluded from static <script> tags in index.html, loaded on demand
   via loadLazyScript(), and precached in sw.js shell for offline PWA play.
   ============================================================================ */

const COMPANION_CONDITIONS = [
  "Blinded", "Charmed", "Deafened", "Frightened", "Grappled",
  "Incapacitated", "Paralyzed", "Petrified", "Poisoned",
  "Prone", "Restrained", "Shocked", "Stunned", "Unconscious"
];

const COMPANION_INCAPACITATING = new Set([
  "Incapacitated", "Paralyzed", "Petrified", "Stunned", "Unconscious"
]);

const COMPANION_ABILITIES = [
  "Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"
];

function companionSigned(n) {
  const num = Number(n) || 0;
  return num >= 0 ? "+" + num : "\u2212" + Math.abs(num);
}

function companionAbilityMod(score) {
  const s = Number(score);
  return Math.floor(((Number.isFinite(s) ? s : 10) - 10) / 2);
}

function _compNormName(s) {
  return typeof normalizeName === "function"
    ? normalizeName(s)
    : String(s || "").trim().toLowerCase();
}

function companionEntryKey(prefix, name, idx) {
  const slug = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `${prefix}:${slug || idx}:${idx}`;
}

function _compActionGrantOf(item) {
  if (!item || !Array.isArray(item.effects)) return null;
  return item.effects.find(e => e && e.type === "actionGrant") || null;
}

function _compLimitedMax(item) {
  if (!item || typeof item !== "object") return 0;
  if (Number.isInteger(item.usesPerDay) && item.usesPerDay > 0) return item.usesPerDay;
  if (Number.isInteger(item.uses) && item.uses > 0) return item.uses;
  const ag = _compActionGrantOf(item);
  const cad = item.cadence || ag?.cadence || "";
  if (cad === "oncePerShortRest" || cad === "oncePerLongRest" || cad === "perDay") return 1;
  return 0;
}

function _compRechargeMin(item) {
  if (!item || typeof item !== "object") return 0;
  const ag = _compActionGrantOf(item);
  const v = Number(item.rechargeMin || ag?.rechargeMin) || 0;
  return (v >= 2 && v <= 6) ? v : 0;
}

function _compNormalizeSource(raw) {
  const s = String(raw || "").trim();
  if (!s) return "Homebrew";
  if (/^phb$/i.test(s)) return "Player's Handbook";
  if (/^wh$/i.test(s)) return "Wretched Hives";
  if (/^ec$/i.test(s)) return "Expanded Content";
  if (/^snv$|^s&v$/i.test(s)) return "Scum and Villainy";
  if (/^sotg$/i.test(s)) return "Starships of the Galaxy";
  return s;
}

function _compNormalizeKind(rawKind) {
  return normalizeCompanionKind(rawKind);
}

function _compKindDisplayLabel(kind) {
  const k = _compNormalizeKind(kind);
  if (k === "tracker_droid") return "Tracker Droid";
  if (k === "droid") return "Droid";
  if (k === "beast") return "Beast";
  if (k === "turret") return "Turret";
  if (k === "humanoid") return "Humanoid";
  const raw = String(kind || "").trim();
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "Companion";
}

let _compTraitsCatalogPromise = null;
function ensureCompanionTraitsCatalog() {
  if (typeof SW5E_COMPANION_TRAITS !== "undefined" && Array.isArray(SW5E_COMPANION_TRAITS)) {
    return Promise.resolve(SW5E_COMPANION_TRAITS);
  }
  if (!_compTraitsCatalogPromise) {
    _compTraitsCatalogPromise = (loadLazyScript("catalogs/companion-traits.js"))
      .then(() => (typeof SW5E_COMPANION_TRAITS !== "undefined" ? SW5E_COMPANION_TRAITS : []))
      .catch(() => {
        _compTraitsCatalogPromise = null;
        return [];
      });
  }
  return _compTraitsCatalogPromise;
}

function _compLookupTraitById(traitId, kind = "", snapshots = null) {
  const id = String(traitId || "").trim();
  if (!id) return null;
  if (typeof findCompanionTrait === "function") {
    const found = findCompanionTrait(id, kind);
    if (found) return found;
  }
  if (snapshots && typeof snapshots === "object" && snapshots[id]) {
    return snapshots[id];
  }
  return null;
}

function checkCompanionTraitPrerequisite(trait, companion, live, ownerProfile = null, ownerSession = null) {
  if (!trait || typeof trait !== "object") return { met: false, reason: "Invalid trait" };
  const _prereqBypassed = (ownerProfile !== null || ownerSession !== null)
    ? (isPrerequisitesDisabled(ownerProfile, ownerSession))
    : (live && typeof live.ignorePrerequisites === "boolean"
        ? live.ignorePrerequisites
        : (companion && typeof companion.ignorePrerequisites === "boolean"
            ? companion.ignorePrerequisites
            : (isPrerequisitesDisabled(null, null))));
  if (_prereqBypassed) return { met: true, reason: "", bypassed: true };
  const pre = trait.prerequisite;
  if (!pre || typeof pre !== "object") return { met: true, reason: "" };
  const lvl = Number(live?.progression?.level) || 1;
  if (Number.isFinite(Number(pre.minLevel)) && lvl < Number(pre.minLevel)) {
    return { met: false, reason: `Requires Level ${pre.minLevel} (currently Level ${lvl})` };
  }
  const selectedIds = Array.isArray(companion?.selectedTraits) ? companion.selectedTraits : [];
  if (pre.requiresTrait && !selectedIds.includes(pre.requiresTrait)) {
    const reqRec = _compLookupTraitById(pre.requiresTrait, companion?.kind);
    return { met: false, reason: `Requires ${reqRec?.name || trait.prerequisiteText || pre.requiresTrait}` };
  }
  if (Array.isArray(pre.requiresAnyTrait) && pre.requiresAnyTrait.length && !pre.requiresAnyTrait.some(id => selectedIds.includes(id))) {
    return { met: false, reason: `Requires ${trait.prerequisiteText || "prerequisite trait"}` };
  }
  if (pre.requiresSize) {
    const curSize = String(live?.effectiveSize || companion?.statblock?.size || "Medium").trim().toLowerCase();
    if (curSize !== String(pre.requiresSize).trim().toLowerCase()) {
      return { met: false, reason: `Requires Size: ${pre.requiresSize} (currently ${live?.effectiveSize || companion?.statblock?.size || "Medium"})` };
    }
  }
  if (pre.minAbility && typeof pre.minAbility === "object") {
    for (const [ab, minScore] of Object.entries(pre.minAbility)) {
      const curScore = Number(live?.effectiveScores?.[ab] ?? companion?.statblock?.scores?.[ab] ?? 10);
      if (curScore < Number(minScore)) {
        return { met: false, reason: `Requires ${ab} ${minScore} (currently ${curScore})` };
      }
    }
  }
  if (pre.requiresArmorProf) {
    const reqTier = String(pre.requiresArmorProf).trim().toLowerCase();
    const allTraits = [
      ...(Array.isArray(companion?.statblock?.traits) ? companion.statblock.traits : []),
      ...(resolveCompanionSelectedTraits(companion))
    ];
    const armorProfs = new Set();
    for (const tr of allTraits) {
      for (const ef of (Array.isArray(tr?.effects) ? tr.effects : [])) {
        if (ef?.type === "proficiency" && ef.kind === "armor" && ef.target) {
          armorProfs.add(String(ef.target).trim().toLowerCase());
        }
      }
    }
    if (!armorProfs.has(reqTier) && !armorProfs.has("all")) {
      return { met: false, reason: `Requires proficiency with ${reqTier} armor` };
    }
  }
  return { met: true, reason: "" };
}

function syncCompanionHpForMaxHpChange(companion, prevMaxHp, nextMaxHp) {
  if (!companion || typeof companion !== "object") return 0;
  const prevMax = Math.max(1, Math.trunc(Number(prevMaxHp) || 0));
  const nextMax = Math.max(1, Math.trunc(Number(nextMaxHp) || 0));
  const delta = nextMax - prevMax;
  if (companion.hp == null || companion.hp === "" || !Number.isFinite(Number(companion.hp))) {
    companion.hp = nextMax;
    return delta;
  }
  if (delta > 0) {
    companion.hp = Math.min(nextMax, Math.max(0, Number(companion.hp) + delta));
  } else if (Number(companion.hp) > nextMax) {
    companion.hp = nextMax;
  }
  return delta;
}

function _compCurrentMaxHp(companion, profile = null, session = null) {
  if (!companion || typeof companion !== "object") return 0;
  const core = computeCompanionCoreStats(companion, profile, session);
  if (core && Number.isFinite(Number(core.effectiveMaxHp))) return Number(core.effectiveMaxHp);
  if (typeof computeCompanionLiveStats === "function") {
    const live = computeCompanionLiveStats(companion, profile, session);
    if (live && Number.isFinite(Number(live.effectiveMaxHp))) return Number(live.effectiveMaxHp);
  }
  return 0;
}

function addCompanionSelectedTrait(companion, trait, profile = null, session = null) {
  if (!companion || !trait || !trait.id) return false;
  if (!Array.isArray(companion.selectedTraits)) companion.selectedTraits = [];
  if (!companion.selectedTraitSnapshots || typeof companion.selectedTraitSnapshots !== "object") {
    companion.selectedTraitSnapshots = {};
  }
  const curCount = companion.selectedTraits.filter(id => id === trait.id).length;
  if (!trait.repeatable && curCount >= 1) return false;
  if (trait.repeatable && Number.isFinite(Number(trait.maxCount)) && curCount >= Number(trait.maxCount)) return false;
  const prevMax = profile ? _compCurrentMaxHp(companion, profile, session) : 0;
  companion.selectedTraits.push(trait.id);
  companion.selectedTraitSnapshots[trait.id] = {
    id: trait.id,
    name: trait.name,
    nature: trait.nature,
    category: trait.category || "",
    source: trait.source || "Expanded Content",
    summary: trait.summary || "",
    text: trait.text || "",
    effects: Array.isArray(trait.effects) ? structuredClone(trait.effects) : [],
    ...(trait.choiceSpec ? { choiceSpec: structuredClone(trait.choiceSpec) } : {}),
    ...(trait.sizeStep ? { sizeStep: structuredClone(trait.sizeStep) } : {}),
    ...(trait.hitDieStepUp ? { hitDieStepUp: true } : {})
  };
  if (profile) {
    const nextMax = _compCurrentMaxHp(companion, profile, session);
    if (prevMax > 0 && nextMax > 0) syncCompanionHpForMaxHpChange(companion, prevMax, nextMax);
  }
  return true;
}

function removeCompanionSelectedTrait(companion, traitId, instanceIdx = -1, profile = null, session = null) {
  if (!companion || !Array.isArray(companion.selectedTraits)) return false;
  let idx = -1;
  if (Number.isInteger(instanceIdx) && instanceIdx >= 0 && instanceIdx < companion.selectedTraits.length && companion.selectedTraits[instanceIdx] === traitId) {
    idx = instanceIdx;
  } else {
    idx = companion.selectedTraits.lastIndexOf(traitId);
  }
  if (idx < 0) return false;
  const prevMax = profile ? _compCurrentMaxHp(companion, profile, session) : 0;
  companion.selectedTraits.splice(idx, 1);
  if (companion.selectedTraitSnapshots && !companion.selectedTraits.includes(traitId)) {
    delete companion.selectedTraitSnapshots[traitId];
  }
  if (companion.traitChoices && typeof companion.traitChoices === "object" && Object.prototype.hasOwnProperty.call(companion.traitChoices, traitId)) {
    const remainingCount = companion.selectedTraits.filter(id => id === traitId).length;
    if (remainingCount === 0) {
      delete companion.traitChoices[traitId];
    } else if (Array.isArray(companion.traitChoices[traitId])) {
      const tr = _compLookupTraitById(traitId, companion.kind, companion.selectedTraitSnapshots);
      const spec = companionTraitSubChoiceSpec(tr);
      const maxAllowed = remainingCount * (spec ? spec.count : 1);
      if (companion.traitChoices[traitId].length > maxAllowed) {
        companion.traitChoices[traitId] = companion.traitChoices[traitId].slice(0, maxAllowed);
      }
    }
  }
  if (profile) {
    const nextMax = _compCurrentMaxHp(companion, profile, session);
    if (prevMax > 0 && nextMax > 0) syncCompanionHpForMaxHpChange(companion, prevMax, nextMax);
  }
  return true;
}

function _compFollowerProgression(level, opts = {}) {
  return computeCompanionFollowerProgression(level, opts);
}

function _compComputeMaxHp(companion, profile = null, opts = {}) {
  return computeCompanionMaxHp(companion, profile, opts);
}

function _compResolveGrantChoice(grant, session) {
  const rawKind = String(grant?.kind || "").trim();
  if (rawKind !== "$choice") return _compNormalizeKind(rawKind);
  const srcName = String(grant?.sourceName || "").toLowerCase();
  const feats = Array.isArray(session?.feats) ? session.feats : [];
  for (const f of feats) {
    if (!f || typeof f !== "object") continue;
    if (String(f.name || "").toLowerCase() === srcName && f.choice) {
      return _compNormalizeKind(f.choice);
    }
  }
  return "custom";
}

function _compEvalPcFormula(formula, profile, session) {
  const f = String(formula || "").trim();
  if (!f) return 0;
  const sc = (profile && !profile.isStatblock)
    ? effectiveScores(profile, session)
    : (profile?.scores || {});
  const pb = Number(profile?.proficiency) || (Math.floor(((Number(profile?.level) || 1) - 1) / 4) + 2);
  if (f === "halfCaMod" || f === "caMod") {
    const caAb = scholarCriticalAnalysisAbility(profile, session);
    const caMod = companionAbilityMod(sc[caAb] ?? 10);
    return f === "caMod" ? Math.max(1, caMod) : Math.max(1, Math.floor(caMod / 2));
  }
  if (f === "halfProf") return Math.max(1, Math.floor(pb / 2));
  if (f === "prof") return pb;
  if (f === "halfIntMod") return Math.max(1, Math.floor(companionAbilityMod(sc.Intelligence ?? 10) / 2));
  const num = Number(f);
  return Number.isFinite(num) ? num : 0;
}

function resolvePcCompanionGrants(profile, session) {
  if (!profile || profile.isStatblock) return [];
  const raw = resolveCombatEffects(profile, session)?.companionGrants || [];
  const pcLevel = Math.max(1, Math.min(20, Number(profile?.level) || 1));
  const seen = new Set();
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const g = raw[i];
    if (!g || typeof g !== "object") continue;
    const resolvedKind = _compResolveGrantChoice(g, session);
    const kindLabel = _compKindDisplayLabel(resolvedKind);
    let name = String(g.name || "").trim() || (kindLabel + " Companion");
    if (name.includes("$choice")) {
      name = name.replace(/\$choice/g, kindLabel);
    }
    const sourceName = String(g.sourceName || g.source?.name || "Feature").trim();
    const rawNote = String(g.scalingNote || "").trim();
    const noteWithChoice = rawNote.includes("$choice") ? rawNote.replace(/\$choice/g, kindLabel) : rawNote;
    const scalingNote = (noteWithChoice)
      ? interpolateRuleTokens(noteWithChoice, profile, session)
      : noteWithChoice;
    const dedupeKey = `${sourceName.toLowerCase()}|${resolvedKind.toLowerCase()}|${name.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const interp = str => (str)
      ? interpolateRuleTokens(String(str), profile, session)
      : String(str || "");
    let gateLevel = pcLevel;
    if (g.source?.kind === "archetype") {
      let archCls = String(g.source?.className || "").trim();
      if (!archCls && typeof SW5E_ARCHETYPES !== "undefined" && Array.isArray(SW5E_ARCHETYPES)) {
        const matchedArch = SW5E_ARCHETYPES.find(a => a && a.name === sourceName);
        if (matchedArch?.className) archCls = matchedArch.className;
      }
      if (archCls) {
        const clsLvl = Number(classLevelOf(profile, archCls)) || 0;
        if (clsLvl > 0) gateLevel = clsLvl;
      }
    }
    const resolvedTraits = [];
    for (const ct of (Array.isArray(g.companionTraits) ? g.companionTraits : [])) {
      if (!ct || !ct.name) continue;
      if (Number.isFinite(Number(ct.minLevel)) && gateLevel < Number(ct.minLevel)) continue;
      const cloned = structuredClone(ct);
      delete cloned.minLevel;
      if (cloned.text) cloned.text = interp(cloned.text);
      if (Array.isArray(cloned.effects)) {
        cloned.effects = cloned.effects.map(ef => {
          if (!ef || typeof ef !== "object") return ef;
          const nextEf = { ...ef };
          if (nextEf.valueFormula && !Number.isFinite(Number(nextEf.value))) {
            nextEf.value = _compEvalPcFormula(nextEf.valueFormula, profile, session);
            delete nextEf.valueFormula;
          }
          if (nextEf.attackBonusFormula && !Number.isFinite(Number(nextEf.attackBonus))) {
            nextEf.attackBonus = _compEvalPcFormula(nextEf.attackBonusFormula, profile, session);
            delete nextEf.attackBonusFormula;
          }
          if (nextEf.damageBonusFormula && !Number.isFinite(Number(nextEf.damageBonus))) {
            nextEf.damageBonus = _compEvalPcFormula(nextEf.damageBonusFormula, profile, session);
            delete nextEf.damageBonusFormula;
          }
          if (nextEf.note) nextEf.note = interp(nextEf.note);
          if (nextEf.text) nextEf.text = interp(nextEf.text);
          if (nextEf.summary) nextEf.summary = interp(nextEf.summary);
          if (nextEf.toggleEffect?.note) nextEf.toggleEffect.note = interp(nextEf.toggleEffect.note);
          return nextEf;
        });
      }
      resolvedTraits.push(cloned);
    }

    out.push({
      id: `grant-${i}-${resolvedKind.replace(/[^a-z0-9]+/g, "-")}`,
      kind: resolvedKind,
      kindLabel,
      name,
      sourceName,
      rawScalingNote: noteWithChoice,
      scalingNote,
      hitDieSize: Number.isFinite(Number(g.hitDieSize)) && Number(g.hitDieSize) > 0 ? Number(g.hitDieSize) : 0,
      extraTraits: Number.isFinite(Number(g.extraTraits)) && Number(g.extraTraits) >= 0 ? Number(g.extraTraits) : 0,
      bondRadius: Number.isFinite(Number(g.bondRadius)) && Number(g.bondRadius) > 0 ? Number(g.bondRadius) : 0,
      telepathyRange: Number.isFinite(Number(g.telepathyRange)) && Number(g.telepathyRange) > 0 ? Number(g.telepathyRange) : 0,
      acMode: String(g.acMode || ""),
      overPbPenalty: (g.overPbPenalty && typeof g.overPbPenalty === "object" && g.overPbPenalty.pool)
        ? { pool: String(g.overPbPenalty.pool), amountPerTrait: Number(g.overPbPenalty.amountPerTrait) || 1 }
        : null,
      companionTraits: resolvedTraits
    });
  }
  return out;
}

function resolveCompanionLiveGrant(companion, ownerProfile = null, ownerSession = null) {
  if (!companion || typeof companion !== "object" || !ownerProfile || ownerProfile.isStatblock) return null;
  const grants = resolvePcCompanionGrants(ownerProfile, ownerSession);
  if (!grants.length) return null;
  return matchBuildCompanionGrant(companion, grants);
}

function applyLiveCompanionGrantTraits(companion, ownerProfile = null, ownerSession = null, baseTraits = [], baseSenses = undefined) {
  const list = Array.isArray(baseTraits) ? baseTraits : [];
  const baseTelepathy = Number(companion?.telepathyRange) > 0 ? Number(companion.telepathyRange) : 0;
  const matchedGrant = resolveCompanionLiveGrant(companion, ownerProfile, ownerSession);
  if (!matchedGrant) {
    return {
      grant: null,
      traits: [...list],
      senses: baseSenses,
      effectiveTelepathyRange: baseTelepathy
    };
  }
  const effectiveTelepathyRange = Math.max(baseTelepathy, Number(matchedGrant.telepathyRange) > 0 ? Number(matchedGrant.telepathyRange) : 0);
  const liveMap = new Map();
  if (matchedGrant.scalingNote) {
    liveMap.set(_compNormName("Companion Bond"), {
      name: "Companion Bond",
      text: matchedGrant.scalingNote,
      cadence: "unlimited",
      effects: [{ type: "contextualNote", surface: "combat.special", title: "Companion Bond", text: matchedGrant.scalingNote }]
    });
  }
  if (effectiveTelepathyRange > 0) {
    liveMap.set(_compNormName("Telepathic Bond"), {
      name: "Telepathic Bond",
      text: `Communicates telepathically with its bonded character within ${effectiveTelepathyRange} feet.`,
      cadence: "unlimited",
      effects: [{ type: "sense", kind: "telepathy", range: effectiveTelepathyRange }]
    });
  }
  for (const ct of (Array.isArray(matchedGrant.companionTraits) ? matchedGrant.companionTraits : [])) {
    if (!ct || !ct.name) continue;
    liveMap.set(_compNormName(ct.name), structuredClone(ct));
  }
  const consumed = new Set();
  const nextTraits = [];
  for (const tr of list) {
    const key = tr && tr.name ? _compNormName(tr.name) : "";
    if (key && liveMap.has(key)) {
      if (!consumed.has(key)) {
        nextTraits.push(structuredClone(liveMap.get(key)));
        consumed.add(key);
      }
      continue;
    }
    nextTraits.push(tr);
  }
  for (const [key, liveTr] of liveMap.entries()) {
    if (!consumed.has(key)) {
      nextTraits.push(structuredClone(liveTr));
      consumed.add(key);
    }
  }
  let nextSenses = baseSenses;
  if (effectiveTelepathyRange > 0) {
    const srcSenses = (baseSenses && typeof baseSenses === "object") ? baseSenses : {};
    const clonedSenses = { ...srcSenses, telepathy: effectiveTelepathyRange };
    const rawStr = String(srcSenses.raw || "").trim();
    if (/telepathy\s+\d+\s*ft\.?/i.test(rawStr)) {
      clonedSenses.raw = rawStr.replace(/telepathy\s+\d+\s*ft\.?/i, `telepathy ${effectiveTelepathyRange} ft.`);
    } else if (rawStr) {
      clonedSenses.raw = `telepathy ${effectiveTelepathyRange} ft., ${rawStr}`;
    } else {
      clonedSenses.raw = `telepathy ${effectiveTelepathyRange} ft.`;
    }
    nextSenses = clonedSenses;
  }
  return {
    grant: matchedGrant,
    traits: nextTraits,
    senses: nextSenses,
    effectiveTelepathyRange
  };
}

function buildCompanionTemplateFromGrant(grant, profile, session) {
  const rawKind = _compNormalizeKind(grant?.kind || "custom");
  const pcLevel = Math.max(1, Math.min(20, Number(profile?.level) || 1));
  const pcPb = Number(profile?.proficiency) || (Math.floor((pcLevel - 1) / 4) + 2);
  const pcScores = (profile && !profile.isStatblock)
    ? effectiveScores(profile, session)
    : (profile?.scores || {});
  const pcInt = Number.isFinite(Number(pcScores?.Intelligence)) ? Math.max(1, Number(pcScores.Intelligence)) : 14;
  const name = String(grant?.name || "Companion").trim() || "Companion";

  const makeWeaponAction = (atkName, atkKind, ability, rangeOrReach, dieCount, dieSize, dmgType, extraText = "") => {
    const abScore = scores[ability] || 10;
    const abMod = companionAbilityMod(abScore);
    const toHit = abMod + pcPb;
    const avg = dieCount > 0 && dieSize > 1
      ? Math.max(1, Math.floor(dieCount * (dieSize + 1) / 2) + abMod)
      : Math.max(1, dieCount + abMod);
    const baseDice = dieSize > 1 ? `${dieCount}d${dieSize}` : String(dieCount);
    const formula = abMod === 0 ? baseDice : `${baseDice} ${abMod > 0 ? "+" : "\u2212"} ${Math.abs(abMod)}`;
    const distLabel = atkKind === "ranged" ? `range ${rangeOrReach}` : `reach ${rangeOrReach}`;
    return {
      name: atkName,
      isMultiattack: false,
      cadence: "unlimited",
      baseTemplateWeapon: true,
      text: `${atkKind === "ranged" ? "Ranged" : "Melee"} Weapon Attack: ${companionSigned(toHit)} to hit, ${distLabel}, one target. Hit: ${avg} (${formula}) ${dmgType} damage.${extraText ? " " + extraText : ""}`,
      attack: {
        kind: atkKind,
        ability,
        toHit,
        baseDieCount: dieCount,
        baseDieSize: dieSize,
        reach: atkKind === "melee" ? rangeOrReach : "",
        range: atkKind === "ranged" ? rangeOrReach : "",
        target: "one target",
        hits: [{ average: avg, formula, damageType: dmgType }]
      }
    };
  };

  // Verbatim SW5e Expanded Content Companion Nature base templates
  const templates = {
    beast: {
      encounterForm: "Beasts and Monstrosities",
      functionalFamily: "Companions",
      size: "Tiny",
      creatureType: "beast",
      hitDieSize: 4,
      acMode: "unarmored",
      acSource: "unarmored (10 + Dexterity)",
      speed: { walk: 20, raw: "20 ft." },
      scores: { Strength: 14, Dexterity: 16, Constitution: 12, Intelligence: 6, Wisdom: 10, Charisma: 8 },
      saves: {},
      skills: {},
      damageResistances: [],
      damageVulnerabilities: [],
      damageImmunities: [],
      conditionImmunities: [],
      languages: ["understands simple commands in two languages and hand signals (cannot speak)"],
      extraTraits: [
        {
          name: "Barding & Natural Weapon",
          cadence: "unlimited",
          text: "Requires armor proficiency to wear barding (must be upgraded if size increases). Proficient with its natural weapon (1d4 kinetic damage).",
          effects: [
            { type: "weaponRule", kind: "naturalWeapon", params: { name: "Natural Weapon", dieCount: 1, dieSize: 4, damageType: "kinetic", proficient: true } },
            { type: "contextualNote", surface: "defenses", title: "Barding", text: "Requires armor proficiency to wear barding (must be upgraded if size increases)." }
          ]
        }
      ],
      buildActions: () => [
        makeWeaponAction("Natural Weapon", "melee", "Strength", "5 ft.", 1, 4, "kinetic", "Claws, bite, or similar natural weapon.")
      ]
    },
    droid: {
      encounterForm: "Droids",
      functionalFamily: "Companions",
      size: "Small",
      creatureType: "droid",
      subtype: "Class II",
      hitDieSize: 6,
      acMode: "unarmored",
      acSource: "unarmored (10 + Dexterity)",
      speed: { walk: 25, raw: "25 ft." },
      scores: { Strength: 10, Dexterity: 14, Constitution: 14, Intelligence: 16, Wisdom: 12, Charisma: 8 },
      saves: {},
      skills: { Technology: companionAbilityMod(16) + pcPb },
      damageResistances: ["necrotic", "poison", "psychic"],
      damageVulnerabilities: ["ion"],
      damageImmunities: [],
      conditionImmunities: ["poisoned", "diseased"],
      languages: ["Binary", "understands Galactic Basic and one other language (cannot speak)"],
      extraTraits: [
        {
          name: "Droid Vulnerabilities",
          cadence: "unlimited",
          text: "Vulnerable to ion damage and has disadvantage on saving throws against effects that deal ion or lightning damage.",
          effects: [
            {
              type: "saveMod",
              abilities: "all",
              mode: "disadvantage",
              condition: "against effects that deal ion or lightning damage",
              pillLabel: "Disadv vs ion/lightning"
            }
          ]
        },
        {
          name: "Droid Systems & Maintenance Mode",
          cadence: "unlimited",
          text: "Does not need to eat or drink, does not require a tech focus to cast tech powers, cannot use force powers (Force Insensitive), and spends 3 hours in maintenance mode during a Long Rest (disadvantage on Perception).",
          effects: [
            {
              type: "biologyRule",
              kind: "droid",
              note: "Does not need to eat or drink; requires no tech focus; 3-hour Maintenance Mode during Long Rests."
            },
            {
              type: "castingRestriction",
              kind: "forceInsensitive",
              note: "Cannot use force powers or take levels in forcecasting classes."
            },
            {
              type: "conditionalCheckMod",
              skills: ["Perception"],
              mode: "disadvantage",
              condition: "while in 3-hour maintenance mode during a Long Rest",
              pillLabel: "Disadv Perception (maintenance)"
            },
            {
              type: "contextualNote",
              surface: "rests",
              restKind: "long",
              title: "Maintenance Mode",
              text: "Spend 3 hours performing routine maintenance during a Long Rest (disadvantage on Wisdom (Perception) checks)."
            }
          ]
        }
      ],
      buildActions: () => [
        makeWeaponAction("Shock Prod", "melee", "Dexterity", "5 ft.", 1, 6, "lightning")
      ]
    },
    tracker_droid: {
      encounterForm: "Droids",
      functionalFamily: "Companions",
      size: "Tiny",
      creatureType: "droid",
      subtype: "Tracker",
      hitDieSize: 4,
      acMode: "unarmored",
      acSource: "unarmored (10 + Dexterity; cannot wear armor)",
      speed: { walk: 20, raw: "20 ft." },
      scores: { Strength: 6, Dexterity: 16, Constitution: 12, Intelligence: 14, Wisdom: 10, Charisma: 8 },
      saves: {},
      skills: { Perception: companionAbilityMod(10) + pcPb, Stealth: companionAbilityMod(16) + pcPb },
      damageResistances: ["necrotic", "poison", "psychic"],
      damageVulnerabilities: ["ion"],
      damageImmunities: [],
      conditionImmunities: ["poisoned", "diseased"],
      languages: ["Binary", "understands Galactic Basic and one other language (cannot speak)"],
      extraTraits: [
        {
          name: "Droid Vulnerabilities",
          cadence: "unlimited",
          text: "Vulnerable to ion damage and has disadvantage on saving throws against effects that deal ion or lightning damage.",
          effects: [
            {
              type: "saveMod",
              abilities: "all",
              mode: "disadvantage",
              condition: "against effects that deal ion or lightning damage",
              pillLabel: "Disadv vs ion/lightning"
            }
          ]
        },
        {
          name: "Droid Systems & Tracker Interface",
          cadence: "unlimited",
          text: "Valid target of the tracker droid interface tech power. Does not need to eat or drink, requires no tech focus, cannot wear or integrate armor, cannot use force powers (Force Insensitive), and uses 3-hour Maintenance Mode during Long Rests.",
          effects: [
            {
              type: "biologyRule",
              kind: "droid",
              note: "Valid target of tracker droid interface; does not eat or drink; 3-hour Maintenance Mode during Long Rests."
            },
            {
              type: "castingRestriction",
              kind: "forceInsensitive",
              note: "Cannot use force powers or take levels in forcecasting classes."
            },
            {
              type: "conditionalCheckMod",
              skills: ["Perception"],
              mode: "disadvantage",
              condition: "while in 3-hour maintenance mode during a Long Rest",
              pillLabel: "Disadv Perception (maintenance)"
            },
            {
              type: "contextualNote",
              surface: "defenses",
              title: "No Armor",
              text: "Cannot wear or integrate armor (AC 10 + Dexterity modifier)."
            },
            {
              type: "contextualNote",
              surface: "rests",
              restKind: "long",
              title: "Maintenance Mode",
              text: "Spend 3 hours performing routine maintenance during a Long Rest (disadvantage on Wisdom (Perception) checks)."
            }
          ]
        }
      ],
      buildActions: () => [
        makeWeaponAction("Integrated Shockprod", "melee", "Dexterity", "5 ft.", 1, 1, "lightning", "Finesse; cannot be removed while conscious.")
      ]
    },
    turret: {
      encounterForm: "Vehicles and Emplacements",
      functionalFamily: "Companions",
      size: "Small",
      creatureType: "construct",
      subtype: "Turret",
      hitDieSize: 6,
      acMode: "pcIntelligence",
      acSource: "uses creator's Intelligence score",
      speed: { walk: 25, raw: "25 ft. (deployed); equals creator's speed (undeployed, no actions)" },
      scores: { Strength: 12, Dexterity: 16, Constitution: 14, Intelligence: pcInt, Wisdom: 8, Charisma: 6 },
      saves: {},
      skills: {},
      damageResistances: ["necrotic", "poison", "psychic"],
      damageVulnerabilities: ["ion"],
      damageImmunities: [],
      conditionImmunities: ["poisoned", "diseased"],
      languages: ["—"],
      extraTraits: [
        {
          name: "Turret Vulnerabilities",
          cadence: "unlimited",
          text: "Vulnerable to ion damage and has disadvantage on saving throws against effects that deal ion or lightning damage.",
          effects: [
            {
              type: "saveMod",
              abilities: "all",
              mode: "disadvantage",
              condition: "against effects that deal ion or lightning damage",
              pillLabel: "Disadv vs ion/lightning"
            }
          ]
        },
        {
          name: "Turret Systems & Remote Control",
          cadence: "unlimited",
          text: "Deploy or undeploy on your turn (no action required; takes effect at start of your next turn). Remote control range 120 ft. (takes no actions if you are incapacitated or absent). Cannot reload itself; does not eat or drink; requires no tech focus; Force Insensitive.",
          effects: [
            {
              type: "biologyRule",
              kind: "droid",
              note: "Does not need to eat or drink; requires no tech focus; remote controlled within 120 ft."
            },
            {
              type: "castingRestriction",
              kind: "forceInsensitive",
              note: "Cannot use force powers or take levels in forcecasting classes."
            },
            {
              type: "contextualNote",
              surface: "combat.special",
              title: "Deployment & Remote Control",
              text: "Deploy or undeploy on creator's turn (takes effect at start of creator's next turn); remote control 120 ft.; cannot reload itself."
            }
          ]
        }
      ],
      buildActions: () => [
        makeWeaponAction("Integrated Vibroweapon", "melee", "Strength", "5 ft.", 1, 8, "kinetic", "Cannot be removed while not disabled."),
        makeWeaponAction("Integrated Blaster", "ranged", "Dexterity", "100/400 ft.", 1, 6, "energy", "Reload 20 (power cells or slug cartridges; kinetic or energy damage). Cannot reload itself.")
      ]
    },
    humanoid: {
      encounterForm: "Humanoids",
      functionalFamily: "Companions",
      size: "Medium",
      creatureType: "humanoid",
      hitDieSize: 8,
      acMode: "unarmored",
      acSource: "unarmored (10 + Dexterity)",
      speed: { walk: 30, raw: "30 ft." },
      scores: { Strength: 12, Dexterity: 16, Constitution: 14, Intelligence: 10, Wisdom: 14, Charisma: 8 },
      saves: {},
      skills: {},
      damageResistances: [],
      damageVulnerabilities: [],
      damageImmunities: [],
      conditionImmunities: [],
      languages: ["Galactic Basic", "one additional language"],
      extraTraits: [
        {
          name: "Armored",
          cadence: "unlimited",
          text: "Proficient in light armor (upgrades to medium, heavy, or a skill/tool if already proficient).",
          effects: [
            { type: "proficiency", kind: "armor", target: "Light", upgradeIfAlreadyHave: ["Light"], upgradeTarget: "Medium" }
          ]
        }
      ],
      buildActions: () => [
        makeWeaponAction("Blaster / Vibroweapon Strike", "melee", "Dexterity", "5 ft.", 1, 8, "energy")
      ]
    }
  };

  const preset = templates[rawKind] || templates.humanoid;
  const scores = { ...preset.scores };
  const hitDieSize = Number(grant?.hitDieSize) > 0 ? Number(grant.hitDieSize) : preset.hitDieSize;
  const acMode = grant?.acMode || preset.acMode;
  const baseAcVal = acMode === "pcIntelligence"
    ? scores.Intelligence
    : (10 + companionAbilityMod(scores.Dexterity));
  const conMod = companionAbilityMod(scores.Constitution);
  const avgPerLevel = Math.floor(hitDieSize / 2) + 1;
  const initHp = Math.max(1, hitDieSize + conMod) + Math.max(0, pcLevel - 1) * Math.max(1, avgPerLevel + conMod);
  const passivePerc = 10 + companionAbilityMod(scores.Wisdom) + (Number.isFinite(preset.skills?.Perception) ? pcPb : 0);
  const senses = {
    passivePerception: passivePerc,
    raw: `passive Perception ${passivePerc}`
  };
  const telepathyRange = Number(grant?.telepathyRange) > 0 ? Number(grant.telepathyRange) : 0;
  if (telepathyRange > 0) {
    senses.telepathy = telepathyRange;
    senses.raw = `telepathy ${telepathyRange} ft., ${senses.raw}`;
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "companion";
  const traits = [];
  if (grant?.scalingNote) {
    traits.push({
      name: "Companion Bond",
      text: grant.scalingNote,
      cadence: "unlimited",
      effects: [{ type: "contextualNote", surface: "combat.special", title: "Companion Bond", text: grant.scalingNote }]
    });
  }
  if (telepathyRange > 0) {
    traits.push({
      name: "Telepathic Bond",
      text: `Communicates telepathically with its bonded character within ${telepathyRange} feet.`,
      cadence: "unlimited",
      effects: [{ type: "sense", kind: "telepathy", range: telepathyRange }]
    });
  }
  for (const ct of (Array.isArray(grant?.companionTraits) ? grant.companionTraits : [])) {
    if (ct && ct.name && !traits.some(x => _compNormName(x.name) === _compNormName(ct.name))) {
      traits.push(structuredClone(ct));
    }
  }
  for (const t of (preset.extraTraits || [])) {
    traits.push(structuredClone(t));
  }

  const natureSpec = companionNatureSpec(rawKind);
  const statblock = {
    id: `comp-tpl-${slug}`,
    name,
    source: "Expanded Content",
    imageUrl: String(natureSpec?.imageUrl || ""),
    encounterForm: preset.encounterForm,
    functionalFamily: preset.functionalFamily,
    subFamily: grant?.sourceName || "Companion",
    size: preset.size,
    creatureType: preset.creatureType,
    subtype: preset.subtype || "",
    alignment: "unaligned",
    cr: "—",
    crNumeric: 0,
    xp: 0,
    proficiencyBonus: pcPb,
    ac: { value: baseAcVal, source: preset.acSource },
    hp: { average: initHp, formula: formatDiceFormula({ count: pcLevel, die: hitDieSize, bonus: conMod * pcLevel }) },
    speed: { ...preset.speed },
    scores,
    saves: { ...preset.saves },
    skills: { ...preset.skills },
    damageVulnerabilities: [...preset.damageVulnerabilities],
    damageResistances: [...preset.damageResistances],
    damageImmunities: [...preset.damageImmunities],
    conditionImmunities: [...preset.conditionImmunities],
    senses,
    languages: [...preset.languages],
    traits,
    actions: preset.buildActions(),
    bonusActions: [],
    reactions: [],
    legendary: null,
    lair: null,
    casting: [],
    components: [],
    notes: grant?.sourceName
      ? `Granted by ${grant.sourceName} (SW5e Expanded Content Companion rules). Customize stats, class, and traits via Edit statblock.`
      : ""
  };

  return {
    statblock,
    hpPerPcLevel: 0,
    hpScalingMode: "hitDie",
    hitDieSize,
    acMode,
    extraTraits: Number(grant?.extraTraits) || 0,
    bondRadius: Number(grant?.bondRadius) || 0,
    telepathyRange,
    overPbPenalty: (grant?.overPbPenalty && typeof grant.overPbPenalty === "object" && grant.overPbPenalty.pool)
      ? { pool: String(grant.overPbPenalty.pool), amountPerTrait: Number(grant.overPbPenalty.amountPerTrait) || 1 }
      : null
  };
}

function createCompanionRecord(statblock, opts = {}) {
  const sb = structuredClone(statblock || {});
  if (!sb.name) sb.name = "Companion";
  sb.source = _compNormalizeSource(sb.source);
  if (!sb.ac || typeof sb.ac !== "object") sb.ac = { value: 10, source: "" };
  if (!sb.hp || typeof sb.hp !== "object") sb.hp = { average: 10, formula: "" };
  if (!sb.scores || typeof sb.scores !== "object") {
    sb.scores = { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 };
  }
  if (!Number.isFinite(Number(sb.proficiencyBonus))) sb.proficiencyBonus = 2;

  const scaleWithPc = opts.scaleWithPc !== undefined ? Boolean(opts.scaleWithPc) : true;
  const scaleAcWithPb = Boolean(opts.scaleAcWithPb);
  const hpScalingMode = opts.hpScalingMode === "hitDie" ? "hitDie" : "flat";
  const hitDieSize = hpScalingMode === "hitDie"
    ? Math.max(4, Math.min(12, Math.floor(Number(opts.hitDieSize) || 6)))
    : 0;
  const acMode = (opts.acMode === "pcIntelligence" || opts.acMode === "unarmored") ? opts.acMode : "statblock";
  const hpPerPcLevel = hpScalingMode === "hitDie" ? 0 : Math.max(0, Number(opts.hpPerPcLevel) || 0);
  const pcLevel = Math.max(1, Number(opts.pcLevel) || 1);

  const inferKind = () => {
    if (opts.kind) return _compNormalizeKind(opts.kind);
    const ct = String(sb.creatureType || "").toLowerCase();
    const st = String(sb.subtype || "").toLowerCase();
    const ef = String(sb.encounterForm || "").toLowerCase();
    if (st.includes("tracker") && ct.includes("droid")) return "tracker_droid";
    if (ct.includes("droid") || ef.includes("droid")) return "droid";
    if (ct.includes("beast") || ct.includes("monstrosity") || ef.includes("beast")) return "beast";
    if (ef.includes("vehicle") || ef.includes("emplacement") || ct.includes("construct")) return "turret";
    if (ct.includes("humanoid") || ef.includes("humanoid")) return "humanoid";
    return "custom";
  };

  const kind = inferKind();
  const id = String(opts.id || "").trim() || ("comp-" + (typeof newID === "function" ? newID() : Date.now() + "-" + Math.random().toString(36).slice(2, 7)));
  const rec = {
    id,
    name: String(opts.name || sb.name || "Companion").trim() || "Companion",
    kind,
    sourceType: String(opts.sourceType || "custom"),
    grantSource: String(opts.grantSource || ""),
    grantScalingNote: String(opts.grantScalingNote || ""),
    scaleWithPc,
    scaleAcWithPb,
    hpScalingMode,
    hitDieSize,
    acMode,
    extraTraits: Math.max(0, Math.floor(Number(opts.extraTraits) || 0)),
    overPbPenalty: (opts.overPbPenalty && typeof opts.overPbPenalty === "object" && opts.overPbPenalty.pool)
      ? { pool: String(opts.overPbPenalty.pool), amountPerTrait: Number(opts.overPbPenalty.amountPerTrait) || 1 }
      : null,
    selectedTraits: Array.isArray(opts.selectedTraits) ? opts.selectedTraits.filter(x => typeof x === "string" && x.trim()) : [],
    selectedTraitSnapshots: (opts.selectedTraitSnapshots && typeof opts.selectedTraitSnapshots === "object") ? structuredClone(opts.selectedTraitSnapshots) : {},
    traitChoices: (opts.traitChoices && typeof opts.traitChoices === "object") ? structuredClone(opts.traitChoices) : {},
    bondRadius: Math.max(0, Math.floor(Number(opts.bondRadius) || 0)),
    telepathyRange: Math.max(0, Math.floor(Number(opts.telepathyRange) || 0)),
    hpPerPcLevel,
    statblock: sb,
    hp: 0,
    temp: Math.max(0, Number(opts.temp) || 0),
    conditions: Array.isArray(opts.conditions) ? [...new Set(opts.conditions.map(String))] : [],
    effects: Array.isArray(opts.effects) ? structuredClone(opts.effects) : [],
    reactionUsed: Boolean(opts.reactionUsed),
    rechargeSpent: opts.rechargeSpent && typeof opts.rechargeSpent === "object" ? { ...opts.rechargeSpent } : {},
    limitedSpent: opts.limitedSpent && typeof opts.limitedSpent === "object" ? { ...opts.limitedSpent } : {},
    spent: opts.spent && typeof opts.spent === "object" ? { ...opts.spent } : {},
    statModifiers: opts.statModifiers && typeof opts.statModifiers === "object" ? { ...opts.statModifiers } : {},
    forceUsed: Math.max(0, Number(opts.forceUsed) || 0),
    techUsed: Math.max(0, Number(opts.techUsed) || 0),
    hitDiceSpent: Number.isFinite(Number(opts.hitDiceSpent)) ? Math.max(0, Math.trunc(Number(opts.hitDiceSpent))) : 0,
    concentration: String(opts.concentration || ""),
    notes: String(opts.notes || ""),
    portrait: normalizePortraitConfig(opts.portrait)
  };

  const ownerProfileForInit = (opts.ownerProfile && typeof opts.ownerProfile === "object")
    ? opts.ownerProfile
    : { level: pcLevel, isStatblock: false };
  const ownerSessionForInit = (opts.ownerSession && typeof opts.ownerSession === "object")
    ? opts.ownerSession
    : null;
  let initMaxHp = NaN;
  try {
    const core = computeCompanionCoreStats(rec, ownerProfileForInit, ownerSessionForInit);
    if (core && Number.isFinite(Number(core.effectiveMaxHp)) && Number(core.effectiveMaxHp) > 0) {
      initMaxHp = Math.max(1, Math.trunc(Number(core.effectiveMaxHp)));
    }
  } catch {}
  if (!Number.isFinite(initMaxHp)) {
    initMaxHp = _compComputeMaxHp(rec, ownerProfileForInit).maxHp;
  }
  const hasExplicitHp = opts.hp !== null && opts.hp !== undefined && opts.hp !== "" && typeof opts.hp !== "boolean" && String(opts.hp).trim() !== "" && Number.isFinite(Number(opts.hp));
  rec.hp = hasExplicitHp ? Math.max(0, Number(opts.hp)) : initMaxHp;
  return rec;
}

function computeCompanionLiveStats(companion, profile = null, session = null) {
  if (!companion || typeof companion !== "object") return null;
  const sb = companion.statblock || {};
  const isPc = Boolean(profile && !profile.isStatblock);
  const core = computeCompanionCoreStats(companion, profile, session);
  if (!core) return null;

  const {
    pcLevel,
    pcPb,
    basePb,
    effectivePb,
    pbDelta,
    scaleWithPc,
    acMode,
    hpScalingMode,
    sm,
    baseScores,
    effectiveScores: effectiveScoresMap,
    effectAbilityBonus,
    abModDelta,
    selectedTraits: selectedTraitList,
    effectiveSize,
    effectiveHitDieSize,
    sizeWalkOverride,
    naturalWeaponDieOverride,
    shockprodDieOverride,
    turretVibroDieOverride,
    turretBlasterDieOverride,
    effSynSb,
    effSynProfile,
    effSynSession,
    allEff,
    defEff,
    effectAcBonus,
    bestAcFormulaVal,
    bestAcFormulaLabel,
    baseAc,
    effectiveAcSource,
    acDelta,
    manualAc,
    effectiveAc,
    effectHpBonus,
    hpInfo,
    baseHp,
    hpPerPcLevel,
    manualHpMax,
    effectiveMaxHp,
    hpFormulaNote,
    baseWalk,
    effectSpeedBonus,
    manualSpeed,
    effectiveWalk,
    effectiveSpeedText,
    effectSenses,
    progression: coreProgression,
    traitBudget: coreTraitBudget
  } = core;
  const baseMergedTraits = Array.isArray(effSynSb?.traits) ? effSynSb.traits : [];
  const liveGrantOverlay = applyLiveCompanionGrantTraits(companion, profile, session, baseMergedTraits, sb.senses);
  const mergedTraitsForEff = liveGrantOverlay.traits;
  const liveEffSynSb = liveGrantOverlay.grant
    ? { ...effSynSb, traits: mergedTraitsForEff }
    : effSynSb;
  const liveEffSynProfile = liveGrantOverlay.grant
    ? { ...effSynProfile, statblock: liveEffSynSb }
    : effSynProfile;
  const liveAllEff = liveGrantOverlay.grant && typeof collectCharacterEffects === "function"
    ? collectCharacterEffects(liveEffSynProfile, effSynSession)
    : allEff;
  const liveDefEff = liveGrantOverlay.grant && typeof resolveDefenseEffects === "function"
    ? resolveDefenseEffects(liveEffSynProfile, effSynSession)
    : defEff;
  const liveEffectSenses = (() => {
    const base = Array.isArray(effectSenses) ? effectSenses.map(s => ({ ...s })) : [];
    const tele = liveGrantOverlay.effectiveTelepathyRange;
    if (tele > 0) {
      const idx = base.findIndex(s => s && String(s.kind || "").toLowerCase() === "telepathy");
      if (idx >= 0) base[idx].range = Math.max(Number(base[idx].range) || 0, tele);
      else base.push({ kind: "telepathy", range: tele });
    }
    return base;
  })();

  let effectInitBonus = 0;
  const effectSaveBonus = {};
  const effectSaveProfs = new Set();
  let hasHalfProfNonProfSaves = false;
  const effectSkillProfs = new Map();
  const effectSkillBonuses = {};
  let effectAllSkillsBonus = 0;
  let effectAttackAll = 0;
  let effectDamageAll = 0;
  let effectAttackMelee = 0;
  let effectDamageMelee = 0;
  let effectAttackRanged = 0;
  let effectDamageRanged = 0;
  const structuredPoolMap = new Map();

  const initEff = resolveInitiativeEffects(liveEffSynProfile, effSynSession);
  if (Number.isFinite(Number(initEff?.bonus))) effectInitBonus += Number(initEff.bonus);
  if (initEff?.proficiency) effectInitBonus += effectivePb;
  else if (initEff?.halfProficiency) effectInitBonus += Math.floor(effectivePb / 2);
  for (const ab of COMPANION_ABILITIES) {
    const svEff = resolveSaveEffects(liveEffSynProfile, effSynSession, ab);
    effectSaveBonus[ab] = Number(svEff?.bonus) || 0;
  }
  const cmbEff = resolveCombatEffects(liveEffSynProfile, effSynSession);
  for (const am of (cmbEff?.attackDamageMods || [])) {
    if (!am) continue;
    const sc = String(am.scope || "all").toLowerCase();
    const atkB = Number.isFinite(Number(am.attackBonus)) ? Number(am.attackBonus) : 0;
    const dmgB = Number.isFinite(Number(am.damageBonus)) ? Number(am.damageBonus) : 0;
    if (sc === "all") { effectAttackAll += atkB; effectDamageAll += dmgB; }
    else if (sc === "melee") { effectAttackMelee += atkB; effectDamageMelee += dmgB; }
    else if (sc === "ranged") { effectAttackRanged += atkB; effectDamageRanged += dmgB; }
  }
  for (const ef of (Array.isArray(liveAllEff) ? liveAllEff : [])) {
    if (!ef || !ef.type) continue;
    if (ef.type === "saveMod" && ef.mode === "halfProficiency" && !ef.condition) {
      hasHalfProfNonProfSaves = true;
    } else if (ef.type === "proficiency" && ef.kind === "save" && ef.target) {
      for (const ab of COMPANION_ABILITIES) {
        if (_compNormName(ab) === _compNormName(ef.target)) effectSaveProfs.add(ab);
      }
    } else if (ef.type === "proficiency" && ef.kind === "skill" && ef.target) {
      const rank = Math.max(1, Number(ef.rank) || 1);
      const cur = effectSkillProfs.get(ef.target) || 0;
      if (rank > cur) effectSkillProfs.set(ef.target, rank);
    } else if (ef.type === "conditionalCheckMod" && ef.mode === "bonus" && !ef.condition && Number.isFinite(Number(ef.value))) {
      const val = Number(ef.value);
      if (ef.skills === "all") effectAllSkillsBonus += val;
      else if (Array.isArray(ef.skills)) {
        for (const skName of ef.skills) {
          effectSkillBonuses[skName] = (effectSkillBonuses[skName] || 0) + val;
        }
      }
    }
  }
  const rEff = resolveResourceEffects(liveEffSynProfile, effSynSession);
  for (const p of (rEff?.pools || [])) {
    if (!p || !p.id) continue;
    const evalMax = evaluateResourceMax(p.max, liveEffSynProfile, effectiveScoresMap, null, p.min);
    if (Number.isFinite(evalMax) && evalMax > 0) structuredPoolMap.set(p.id, { ...p, max: evalMax });
  }

  const progression = coreProgression || _compFollowerProgression(scaleWithPc ? pcLevel : 1, {
    extraTraits: companion.extraTraits || 0,
    bondRadius: companion.bondRadius || 0
  });
  const traitBudget = coreTraitBudget;
  const baseInit = companionAbilityMod(effectiveScoresMap.Dexterity);
  const manualInit = Number(sm.initiative) || 0;
  const effectiveInit = baseInit + effectInitBonus + manualInit;

  const hp = Math.max(0, Math.min(effectiveMaxHp, Number.isFinite(Number(companion.hp)) ? Number(companion.hp) : effectiveMaxHp));
  const temp = Math.max(0, Number(companion.temp) || 0);

  const conds = Array.isArray(companion.conditions) ? companion.conditions : [];
  const condSet = new Set(conds);
  const incapList = conds.filter(c => COMPANION_INCAPACITATING.has(c));
  const isZeroHp = hp <= 0;
  const canAct = incapList.length === 0 && !isZeroHp;
  const isShocked = condSet.has("Shocked");
  const canReact = canAct && !isShocked && !companion.reactionUsed;
  const incapacitatedReason = isZeroHp
    ? "Companion is at 0 HP"
    : (incapList.length ? `Blocked by ${incapList.join(", ")}` : "");
  const reactionBlockedReason = !canAct
    ? incapacitatedReason
    : (isShocked ? "Blocked by Shocked" : (companion.reactionUsed ? "Reaction already used this round" : ""));

  const saves = {};
  const allSaves = {};
  for (const ab of COMPANION_ABILITIES) {
    const hasListed = Boolean(sb.saves && Number.isFinite(Number(sb.saves[ab])));
    const isProf = hasListed || effectSaveProfs.has(ab);
    const manualSave = Number(sm["save:" + ab]) || 0;
    const halfPbSv = (!isProf && hasHalfProfNonProfSaves) ? Math.floor(effectivePb / 2) : 0;
    const effSv = (Number(effectSaveBonus[ab]) || 0) + halfPbSv;
    const baseMod = companionAbilityMod(effectiveScoresMap[ab]);
    const total = hasListed
      ? (Number(sb.saves[ab]) + pbDelta + (abModDelta[ab] || 0) + effSv + manualSave)
      : (baseMod + (effectSaveProfs.has(ab) ? effectivePb : 0) + effSv + manualSave);
    allSaves[ab] = {
      total,
      baseMod,
      proficient: isProf,
      sbBase: hasListed ? Number(sb.saves[ab]) : (effectSaveProfs.has(ab) ? baseMod + effectivePb : null),
      effectBonus: effSv,
      manual: manualSave
    };
    if (isProf || manualSave !== 0 || effSv !== 0) saves[ab] = total;
  }
  const skillMap = (typeof skills !== "undefined" && skills && typeof skills === "object") ? skills : {};
  const skillsOut = {};
  const skillEffectBonusesOut = {};
  for (const [sk, val] of Object.entries(sb.skills || {})) {
    if (!Number.isFinite(Number(val))) continue;
    const govAb = skillMap[sk] || "";
    const manualSk = Number(sm["skill:" + sk]) || 0;
    const effSk = (effectSkillBonuses[sk] || 0) + effectAllSkillsBonus;
    if (effSk) skillEffectBonusesOut[sk] = effSk;
    skillsOut[sk] = Number(val) + pbDelta + (govAb ? (abModDelta[govAb] || 0) : 0) + effSk + manualSk;
  }
  for (const [sk, rank] of effectSkillProfs.entries()) {
    if (Object.prototype.hasOwnProperty.call(skillsOut, sk)) continue;
    const govAb = skillMap[sk] || "";
    const baseAbMod = govAb ? companionAbilityMod(effectiveScoresMap[govAb]) : 0;
    const manualSk = Number(sm["skill:" + sk]) || 0;
    const effSk = (effectSkillBonuses[sk] || 0) + effectAllSkillsBonus;
    if (effSk) skillEffectBonusesOut[sk] = effSk;
    skillsOut[sk] = baseAbMod + effectivePb * rank + effSk + manualSk;
  }

  const scaleActionList = (list, prefix) => {
    const arr = Array.isArray(list) ? list : [];
    const ordered = prefix === "act"
      ? [...arr.filter(a => a?.isMultiattack), ...arr.filter(a => !a?.isMultiattack)]
      : arr;
    return ordered.map((item, idx) => {
      const key = companionEntryKey(prefix, item?.name, idx);
      const ag = _compActionGrantOf(item);
      const limMax = _compLimitedMax(item);
      const limSpent = Math.max(0, Number(companion.limitedSpent?.[key]) || 0);
      const limRem = Math.max(0, limMax - limSpent);
      const rechargeMin = _compRechargeMin(item);
      const isRecharge = rechargeMin > 0;
      const rechargeSpent = Boolean(companion.rechargeSpent?.[key]);
      const toggleEffect = ag?.toggleEffect && typeof ag.toggleEffect === "object"
        ? ag.toggleEffect
        : (ag?.effect === "Invisible" ? { name: "Invisible", note: String(ag.summary || "").trim() } : null);
      const toggleName = toggleEffect ? String(toggleEffect.name || item?.name || "").trim() : "";
      const isToggleActive = Boolean(toggleName && (Array.isArray(companion.effects) ? companion.effects : []).some(e => e && _compNormName(e.name) === _compNormName(toggleName)));
      const resourceId = (!isRecharge && limMax === 0 && ag?.resourceId && structuredPoolMap.has(ag.resourceId)) ? ag.resourceId : "";
      const resPool = resourceId ? structuredPoolMap.get(resourceId) : null;
      const resMax = resPool ? Math.max(0, Number(resPool.max) || 0) : 0;
      const resSpent = resPool ? Math.max(0, Math.min(resMax, Number(companion.spent?.[resourceId]) || 0)) : 0;
      const resRem = Math.max(0, resMax - resSpent);
      let scaledAttack = item?.attack ? structuredClone(item.attack) : null;
      if (scaledAttack && Number.isFinite(Number(scaledAttack.toHit))) {
        const alreadyPreScaled = prefix === "act" && Array.isArray(core?.scaledActions);
        const atkAb = scaledAttack.ability && COMPANION_ABILITIES.includes(scaledAttack.ability) ? scaledAttack.ability : "";
        const atkAbDelta = alreadyPreScaled ? 0 : (atkAb ? (abModDelta[atkAb] || 0) : 0);
        const atkKind = String(scaledAttack.kind || "").toLowerCase();
        const effAtk = effectAttackAll + (atkKind === "melee" ? effectAttackMelee : (atkKind === "ranged" ? effectAttackRanged : 0));
        const effDmg = effectDamageAll + (atkKind === "melee" ? effectDamageMelee : (atkKind === "ranged" ? effectDamageRanged : 0));
        if (!Number.isFinite(Number(scaledAttack.baseToHit))) scaledAttack.baseToHit = Number(scaledAttack.toHit);
        scaledAttack.effectAttackBonus = effAtk;
        scaledAttack.effectDamageBonus = effDmg;
        scaledAttack.toHit = Number(scaledAttack.toHit) + (alreadyPreScaled ? 0 : pbDelta) + atkAbDelta + effAtk;
        const totalDmgDelta = atkAbDelta + effDmg;
        if (totalDmgDelta && Array.isArray(scaledAttack.hits) && scaledAttack.hits.length) {
          scaledAttack.hits = scaledAttack.hits.map((h, hIdx) => hIdx === 0 ? (_compAdjustHitDamageFormula(h, totalDmgDelta)) : h);
        }
      }
      return {
        item,
        key,
        limMax,
        limSpent,
        limRem,
        rechargeMin,
        isRecharge,
        rechargeSpent,
        actionGrant: ag,
        toggleEffect,
        toggleName,
        isToggleActive,
        resourceId,
        resMax,
        resSpent,
        resRem,
        scaledAttack
      };
    });
  };

  // Pass M7p.39w.3: Consume canonical scaled actions & bonusActions produced by computeCompanionCoreStats()
  // -> buildCompanionScaledActions() (shared identically with buildCompanionActorProfile()).
  const rawActionsList = Array.isArray(core?.scaledActions)
    ? core.scaledActions.map(a => structuredClone(a))
    : (Array.isArray(sb.actions) ? sb.actions : []).map(a => structuredClone(a));
  const rawBonusActions = Array.isArray(core?.scaledBonusActions)
    ? core.scaledBonusActions.map(b => structuredClone(b))
    : (Array.isArray(sb.bonusActions) ? sb.bonusActions : []).map(b => structuredClone(b));

  let traitForcePoolBonus = 0;
  let traitTechPoolBonus = 0;
  for (const ef of (Array.isArray(allEff) ? allEff : [])) {
    if (!ef || ef.type !== "pointPoolMod" || !Number.isFinite(Number(ef.maxBonus)) || Number(ef.maxBonus) <= 0) continue;
    if (String(ef.pool || "").toLowerCase() === "tech") traitTechPoolBonus += Math.trunc(Number(ef.maxBonus));
    else if (String(ef.pool || "").toLowerCase() === "force") traitForcePoolBonus += Math.trunc(Number(ef.maxBonus));
  }
  let forceMax = 0;
  let techMax = 0;
  let appliedTraitForce = false;
  let appliedTraitTech = false;
  const casting = (Array.isArray(sb.casting) ? sb.casting : []).map(blk => {
    let pts = Number.isFinite(Number(blk.points)) && Number(blk.points) > 0 ? Number(blk.points) : 0;
    if (!blk.innate) {
      if (blk.kind === "tech" && traitTechPoolBonus > 0 && !appliedTraitTech) {
        pts += traitTechPoolBonus;
        appliedTraitTech = true;
      } else if (blk.kind !== "tech" && traitForcePoolBonus > 0 && !appliedTraitForce) {
        pts += traitForcePoolBonus;
        appliedTraitForce = true;
      }
      if (pts > 0) {
        if (blk.kind === "tech") techMax = Math.max(techMax, pts);
        else forceMax = Math.max(forceMax, pts);
      }
    }
    const castAb = blk.ability && COMPANION_ABILITIES.includes(blk.ability) ? blk.ability : "";
    const castAbDelta = castAb ? (abModDelta[castAb] || 0) : 0;
    return {
      ...blk,
      points: !blk.innate && pts > 0 ? pts : blk.points,
      effectiveSaveDC: Number.isFinite(Number(blk.saveDC)) ? Number(blk.saveDC) + pbDelta + castAbDelta : null,
      effectiveAttackBonus: Number.isFinite(Number(blk.attackBonus)) ? Number(blk.attackBonus) + pbDelta + castAbDelta : null
    };
  });
  if (traitForcePoolBonus > 0 && !appliedTraitForce) forceMax += traitForcePoolBonus;
  if (traitTechPoolBonus > 0 && !appliedTraitTech) techMax += traitTechPoolBonus;
  const forceUsed = Math.max(0, Math.min(forceMax, Number(companion.forceUsed) || 0));
  const techUsed = Math.max(0, Math.min(techMax, Number(companion.techUsed) || 0));
  const forceRemaining = Math.max(0, forceMax - forceUsed);
  const techRemaining = Math.max(0, techMax - techUsed);
  const concentration = canAct ? String(companion.concentration || "") : "";

  const rawSbAc = Number(sb.ac?.value) || 10;
  const unadjBaseAc = acMode === "pcIntelligence"
    ? effectiveScoresMap.Intelligence
    : (acMode === "unarmored" ? (10 + Math.floor(((Number(effectiveScoresMap.Dexterity) || 10) - 10) / 2)) : rawSbAc);
  const acFormulaSuperseded = Boolean(
    acMode !== "pcIntelligence" &&
    Number(bestAcFormulaVal) > unadjBaseAc &&
    String(bestAcFormulaLabel || "").trim()
  );

  const rawNote = String(liveGrantOverlay?.grant?.rawScalingNote || companion.grantScalingNote || "").trim();
  const interpolatedScalingNote = (rawNote && isPc)
    ? interpolateRuleTokens(rawNote, profile, session)
    : rawNote;

  return {
    pcLevel,
    pcPb,
    basePb,
    effectivePb,
    pbDelta,
    scaleWithPc,
    hpScalingMode,
    hitDieSize: hpInfo.hitDieSize,
    hitDiceNotation: hpInfo.hitDiceNotation,
    acMode,
    progression,
    statModifiers: sm,
    baseScores,
    effectiveScores: effectiveScoresMap,
    effectAbilityBonus,
    defEff: liveDefEff,
    baseAc,
    bestAcFormulaVal: Number(bestAcFormulaVal) || 0,
    bestAcFormulaLabel: String(bestAcFormulaLabel || ""),
    acFormulaSuperseded,
    acDelta,
    effectAcBonus,
    manualAc,
    effectiveAc,
    acSource: effectiveAcSource,
    baseHp,
    hpPerPcLevel,
    effectHpBonus,
    manualHpMax,
    effectiveMaxHp,
    hpFormulaNote,
    baseWalk,
    effectSpeedBonus,
    manualSpeed,
    effectiveWalk,
    effectiveSpeedText,
    effectiveSize,
    handCapacity: typeof actorHandCapacity === "function"
      ? actorHandCapacity(liveEffSynProfile, effSynSession)
      : (typeof resolveHandCapacity === "function" ? resolveHandCapacity(liveEffSynProfile, effSynSession).capacity : 2),
    effectSenses: liveEffectSenses,
    traitBudget,
    selectedTraits: selectedTraitList,
    ignorePrerequisites: isPrerequisitesDisabled(profile, session),
    baseInit,
    effectInitBonus,
    manualInit,
    effectiveInit,
    hp,
    temp,
    conditions: conds,
    effects: Array.isArray(companion.effects) ? companion.effects : [],
    canAct,
    canReact,
    incapacitatedReason,
    reactionBlockedReason,
    saves,
    allSaves,
    skills: skillsOut,
    skillEffectBonuses: skillEffectBonusesOut,
    effectAllSkillsBonus,
    actions: scaleActionList(rawActionsList, "act"),
    bonusActions: scaleActionList(rawBonusActions, "bonus"),
    reactions: scaleActionList(sb.reactions, "react"),
    traits: scaleActionList(mergedTraitsForEff, "trait"),
    casting,
    forceMax,
    forceUsed,
    forceRemaining,
    techMax,
    techUsed,
    techRemaining,
    concentration,
    telepathyRange: liveGrantOverlay?.effectiveTelepathyRange || (Number(companion.telepathyRange) > 0 ? Number(companion.telepathyRange) : 0),
    interpolatedScalingNote
  };
}

// ── Pure State Mutators (Undo-safe when invoked inside update()) ─────────────

function attachCompanionToSession(session, companion) {
  if (!session || typeof session !== "object") return null;
  if (!Array.isArray(session.companions)) session.companions = [];
  const rec = structuredClone(companion);
  session.companions.push(rec);
  return rec;
}

function updateCompanionInSession(session, companionId, updater) {
  if (!session || !Array.isArray(session.companions)) return null;
  const target = session.companions.find(c => c && c.id === companionId);
  if (!target) return null;
  if (typeof updater === "function") updater(target);
  return target;
}

function removeCompanionFromSession(session, companionId) {
  if (!session || !Array.isArray(session.companions)) return false;
  const before = session.companions.length;
  session.companions = session.companions.filter(c => c && c.id !== companionId);
  const removed = session.companions.length < before;
  if (removed && Array.isArray(session.effects) && session.effects.length) {
    const orphanedConcNames = [];
    for (const ef of session.effects) {
      if (!ef || !Array.isArray(ef.ownerTargetCompanionIds)) continue;
      if (!ef.ownerTargetCompanionIds.includes(companionId)) continue;
      ef.ownerTargetCompanionIds = ef.ownerTargetCompanionIds.filter(id => id !== companionId);
      const isConc = Boolean(ef.fromConcentration || ef.concentration);
      if (isConc && ef.targetScope === "allies" && ef.ownerTargetCompanionIds.length === 0 && !ef.includesExternalAlly && ef.name) {
        orphanedConcNames.push(ef.name);
      }
    }
    if (orphanedConcNames.length) {
      for (const concName of orphanedConcNames) {
        endConcentration(session, concName, { reason: "detach" });
      }
    }
  }
  return removed;
}

// ── Companion-Aware Ally Targeting Engine (Pass M7p.14) ──────────────────────

function _allyCollectActorConditions(actorSession) {
  if (!actorSession || typeof actorSession !== "object") return [];
  const out = [];
  const seen = new Set();
  const pushCond = raw => {
    const label = String(raw || "").trim();
    if (!label) return;
    const key = _compNormName(label);
    if (!key || seen.has(key)) return;
    seen.add(key);
    out.push(label);
  };
  if (Array.isArray(actorSession.conditions)) {
    for (const c of actorSession.conditions) pushCond(c);
  }
  if (Array.isArray(actorSession.effects)) {
    for (const e of actorSession.effects) {
      if (e && e.isCondition === true && e.name) pushCond(e.name);
    }
  }
  return out;
}

function _allyNormalizeCreatureTypeFilter(spec) {
  const raw = String(spec?.creatureTypeFilter || "").trim().toLowerCase();
  if (raw === "living" || raw === "organic") return "living";
  if (raw === "droidorconstruct" || raw === "droid_or_construct" || raw === "droid" || raw === "construct") return "droidOrConstruct";
  if (Array.isArray(spec?.targetCreatureTypes) && spec.targetCreatureTypes.length) {
    const lowered = spec.targetCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
    const hasDroidOrConstruct = lowered.some(t => t === "droid" || t === "construct");
    const hasLiving = lowered.some(t => t !== "droid" && t !== "construct");
    if (hasDroidOrConstruct && !hasLiving) return "droidOrConstruct";
    if (hasLiving && !hasDroidOrConstruct) return "living";
  }
  return "";
}

function _allyClassifyCompanionCreatureType(companion) {
  const nature = String(companion?.nature || "").trim().toLowerCase();
  const kind = String(companion?.kind || "").trim().toLowerCase();
  const sbType = String(companion?.statblock?.creatureType || companion?.statblock?.type || "").trim().toLowerCase();
  const isDroid = nature === "droid" || nature === "tracker_droid" || kind === "droid" || kind === "tracker_droid" || sbType.includes("droid");
  const isConstruct = !isDroid && (nature === "turret" || nature === "construct" || kind === "turret" || kind === "construct" || sbType.includes("construct") || sbType.includes("turret"));
  const isDroidOrConstruct = isDroid || isConstruct;
  const creatureType = isDroid ? "droid" : (isConstruct ? "construct" : (sbType || nature || kind || "creature"));
  return { isDroid, isConstruct, isDroidOrConstruct, creatureType };
}

function _allyClassifySelfCreatureType(profile, session) {
  if (!profile || typeof profile !== "object") {
    return { isDroid: false, isConstruct: false, isDroidOrConstruct: false, creatureType: "humanoid" };
  }
  if (profile.isStatblock) {
    const sbType = String(profile.creatureType || profile.type || "").trim().toLowerCase();
    const isDroid = sbType.includes("droid");
    const isConstruct = !isDroid && (sbType.includes("construct") || sbType.includes("turret"));
    return { isDroid, isConstruct, isDroidOrConstruct: isDroid || isConstruct, creatureType: isDroid ? "droid" : (isConstruct ? "construct" : (sbType || "creature")) };
  }
  let selfIsDroidOrConstruct = false;
  let isDroid = false;
  if (typeof isDroidOrConstruct === "function") {
    selfIsDroidOrConstruct = Boolean(isDroidOrConstruct(profile));
    isDroid = selfIsDroidOrConstruct && !/\bconstruct\b/i.test(String(profile.species || ""));
  } else {
    const bio = resolveDefenseEffects(profile, session)?.biologyRules || [];
    isDroid = bio.some(b => b && b.kind === "droid");
    const isConstructBio = !isDroid && bio.some(b => b && b.kind === "construct");
    selfIsDroidOrConstruct = isDroid || isConstructBio;
  }
  const isConstruct = selfIsDroidOrConstruct && !isDroid;
  return { isDroid, isConstruct, isDroidOrConstruct: selfIsDroidOrConstruct, creatureType: isDroid ? "droid" : (isConstruct ? "construct" : "humanoid") };
}

function _allyEvaluateCreatureEligibility(creatureInfo, filter) {
  if (filter === "living" && creatureInfo.isDroidOrConstruct) {
    return {
      eligible: false,
      warning: creatureInfo.isDroid ? "Droid — living targets only" : "Construct — living targets only"
    };
  }
  if (filter === "droidOrConstruct" && !creatureInfo.isDroidOrConstruct) {
    return {
      eligible: false,
      warning: "Organic — droids/constructs only"
    };
  }
  return { eligible: true, warning: "" };
}

function resolveAllyTargetingRecipients(profile, session, spec = {}) {
  const safeSpec = (spec && typeof spec === "object") ? spec : {};
  const rawScope = String(safeSpec.targetScope || "").trim();
  const targetScope = rawScope || "selfOrAllies";
  const allowSelf = typeof safeSpec.allowSelf === "boolean"
    ? safeSpec.allowSelf
    : (targetScope !== "allies" && targetScope !== "none");
  const allowAllies = typeof safeSpec.allowAllies === "boolean"
    ? safeSpec.allowAllies
    : (targetScope !== "self" && targetScope !== "none");
  const allowExternalAlly = allowAllies && (safeSpec.allowExternalAlly !== false);
  const multiSelect = typeof safeSpec.multiSelect === "boolean"
    ? safeSpec.multiSelect
    : (targetScope === "selfAndAllies");
  const creatureTypeFilter = _allyNormalizeCreatureTypeFilter(safeSpec);
  const cleanseKeySet = new Set(
    (Array.isArray(safeSpec.cleanseConditions) ? safeSpec.cleanseConditions : [])
      .map(c => _compNormName(c))
      .filter(Boolean)
  );

  const recipients = [];

  if (allowSelf) {
    const selfMaxHp = (profile)
      ? Math.max(0, Math.trunc(Number(hitPointMaximum(profile, session)) || 0))
      : Math.max(0, Math.trunc(Number(profile?.maxHp || profile?.hp?.average) || 0));
    const selfHp = Number.isFinite(Number(session?.hp))
      ? Math.max(0, Math.trunc(Number(session.hp)))
      : selfMaxHp;
    const selfTemp = Math.max(0, Math.trunc(Number(session?.temp) || 0));
    const selfConditions = _allyCollectActorConditions(session);
    const selfMatchingCleanse = cleanseKeySet.size
      ? selfConditions.filter(cn => cleanseKeySet.has(_compNormName(cn)))
      : [];
    const selfCreature = _allyClassifySelfCreatureType(profile, session);
    const selfElig = _allyEvaluateCreatureEligibility(selfCreature, creatureTypeFilter);
    recipients.push({
      id: "self",
      kind: "self",
      label: "Self",
      name: String(profile?.name || "Self").trim() || "Self",
      creatureType: selfCreature.creatureType,
      isDroidOrConstruct: selfCreature.isDroidOrConstruct,
      hp: selfHp,
      maxHp: selfMaxHp,
      temp: selfTemp,
      activeConditions: selfConditions,
      matchingCleanseConditions: selfMatchingCleanse,
      eligible: selfElig.eligible,
      warning: selfElig.warning
    });
  }

  const rawCompanions = Array.isArray(session?.companions)
    ? session.companions.filter(c => c && typeof c === "object")
    : [];
  const hasCompanions = rawCompanions.length > 0;

  if (allowAllies && hasCompanions) {
    for (let i = 0; i < rawCompanions.length; i++) {
      const c = rawCompanions[i];
      const core = computeCompanionCoreStats(c, profile, session);
      const compMaxHp = Math.max(1, Math.trunc(Number(core?.effectiveMaxHp || c?.statblock?.hp?.average) || 1));
      const compHp = Number.isFinite(Number(c.hp))
        ? Math.max(0, Math.trunc(Number(c.hp)))
        : compMaxHp;
      const compTemp = Math.max(0, Math.trunc(Number(c.temp) || 0));
      const compConditions = _allyCollectActorConditions(c);
      const compMatchingCleanse = cleanseKeySet.size
        ? compConditions.filter(cn => cleanseKeySet.has(_compNormName(cn)))
        : [];
      const compCreature = _allyClassifyCompanionCreatureType(c);
      const compElig = _allyEvaluateCreatureEligibility(compCreature, creatureTypeFilter);
      const compId = String(c.id || `comp-${i}`);
      const compName = String(c.name || c.statblock?.name || "Companion").trim() || "Companion";
      recipients.push({
        id: compId,
        kind: "companion",
        companionId: compId,
        label: compName,
        name: compName,
        creatureType: compCreature.creatureType,
        isDroidOrConstruct: compCreature.isDroidOrConstruct,
        hp: compHp,
        maxHp: compMaxHp,
        temp: compTemp,
        activeConditions: compConditions,
        matchingCleanseConditions: compMatchingCleanse,
        eligible: compElig.eligible,
        warning: compElig.warning
      });
    }
  }

  if (allowExternalAlly) {
    recipients.push({
      id: "external",
      kind: "external",
      label: "Other ally (external)",
      name: "Other ally",
      creatureType: "any",
      isDroidOrConstruct: false,
      hp: null,
      maxHp: null,
      temp: 0,
      activeConditions: [],
      matchingCleanseConditions: [],
      eligible: true,
      warning: ""
    });
  }

  let defaultSelectedIds = [];
  if (multiSelect) {
    defaultSelectedIds = recipients
      .filter(r => r.eligible && r.kind !== "external")
      .map(r => r.id);
    if (!defaultSelectedIds.length) {
      const ext = recipients.find(r => r.id === "external" && r.eligible);
      if (ext) defaultSelectedIds = [ext.id];
    }
  } else {
    const requested = String(safeSpec.defaultRecipientId || "").trim();
    const matchedReq = requested ? recipients.find(r => r.id === requested && r.eligible) : null;
    if (matchedReq) {
      defaultSelectedIds = [matchedReq.id];
    } else {
      const selfRec = recipients.find(r => r.kind === "self" && r.eligible);
      if (selfRec) {
        defaultSelectedIds = [selfRec.id];
      } else {
        const firstEligible = recipients.find(r => r.eligible);
        if (firstEligible) defaultSelectedIds = [firstEligible.id];
      }
    }
  }

  return {
    recipients,
    hasCompanions,
    multiSelect,
    defaultSelectedIds
  };
}

function _allyInterpolateCasterText(text, pcProfile, pcSession, opts) {
  const str = String(text || "");
  if (!str || !pcProfile) return str;
  try {
    return interpolateRuleTokens(str, pcProfile, pcSession, opts);
  } catch {
    return str;
  }
}

function applyAllyTargetedOutcomeToCompanion(companion, pcProfile, pcSession, outcome = {}) {
  const emptyRes = {
    applied: false,
    healed: 0,
    tempHpApplied: false,
    maxHpDelta: 0,
    cleansedConditions: [],
    effectApplied: null,
    deathSavesCleared: false
  };
  if (!companion || typeof companion !== "object" || !outcome || typeof outcome !== "object") {
    return emptyRes;
  }
  if (!Array.isArray(companion.effects)) companion.effects = [];
  if (!Array.isArray(companion.conditions)) companion.conditions = [];

  const compProfile = buildCompanionActorProfile(companion, pcProfile, pcSession);

  let effectApplied = null;
  let healed = 0;
  let tempHpApplied = false;
  let maxHpDelta = 0;
  let deathSavesCleared = false;
  const cleansedConditions = [];

  // 1. Active buff / power / maneuver effect (apply first so hpMod effects reflect in max HP)
  if (outcome.effectEntry && typeof outcome.effectEntry === "object" && String(outcome.effectEntry.name || "").trim()) {
    const cloned = structuredClone(outcome.effectEntry);
    const pRuleForOwner = (cloned.source?.kind !== "maneuver" && typeof powerRule === "function")
      ? powerRule(cloned.name)
      : null;
    const interpOpts = {
      ...(pRuleForOwner ? { power: pRuleForOwner, alignment: pRuleForOwner.alignment || "" } : {}),
      ...(cloned.choice ? { choice: cloned.choice } : {}),
      ...(Number.isFinite(Number(cloned.castLevel)) ? { castLevel: Number(cloned.castLevel) } : {}),
      ...(cloned.value !== undefined ? { value: cloned.value } : {}),
      ...(cloned.source ? { source: cloned.source } : {}),
      entry: cloned
    };
    if (typeof cloned.note === "string" && cloned.note) {
      cloned.note = _allyInterpolateCasterText(cloned.note, pcProfile, pcSession, interpOpts);
    }
    if (typeof cloned.summary === "string" && cloned.summary) {
      cloned.summary = _allyInterpolateCasterText(cloned.summary, pcProfile, pcSession, interpOpts);
    }
    if (typeof cloned.activeNote === "string" && cloned.activeNote) {
      cloned.activeNote = _allyInterpolateCasterText(cloned.activeNote, pcProfile, pcSession, interpOpts);
    }
    if (Array.isArray(cloned.turnTriggers)) {
      cloned.turnTriggers = cloned.turnTriggers.map(tr => {
        if (!tr || typeof tr !== "object") return tr;
        return typeof tr.note === "string" && tr.note
          ? { ...tr, note: _allyInterpolateCasterText(tr.note, pcProfile, pcSession, interpOpts) }
          : tr;
      });
    }

    if (!cloned.id || typeof cloned.id !== "string") {
      cloned.id = "eff-" + (typeof newID === "function" ? newID() : (Date.now() + "-" + Math.random().toString(36).slice(2, 7)));
    }
    cloned.fromOwnerCast = true;
    cloned.ownerName = String(outcome.ownerName || pcProfile?.name || "Owner").trim() || "Owner";
    cloned.ownerEffectId = String(outcome.ownerEffectId || cloned.ownerEffectId || "").trim();
    cloned.fromOwnerConcentration = Boolean(outcome.isConcentration);
    cloned.ownerConcentrationName = outcome.isConcentration
      ? String(outcome.ownerConcentrationName || cloned.name || "").trim()
      : "";
    cloned.fromConcentration = false;
    cloned.concentration = false;
    cloned.targetScope = "self";
    if (pRuleForOwner && pcProfile) {
      try {
        const ownerNotes = resolvePowerActiveEffectReadout(pRuleForOwner, cloned, pcProfile, pcSession);
        if (Array.isArray(ownerNotes) && ownerNotes.length) cloned.ownerActiveNotes = ownerNotes;
      } catch {}
      try {
        let fMod = null;
        const fCtx = resolveForceCastingContext(pcProfile, pcSession, pRuleForOwner.alignment || "");
        if (fCtx && Number.isFinite(Number(fCtx.mod))) fMod = Number(fCtx.mod);
        if ((fMod === null) && typeof modifier === "function") {
          const fAb = castingStats(pcProfile, pcSession)?.forceAbility || "Wisdom";
          fMod = modifier(effectiveScores(pcProfile, pcSession)?.[fAb]);
        }
        if (Number.isFinite(fMod)) cloned.ownerForceModMin1 = Math.max(1, Math.trunc(fMod));
      } catch {}
    }

    const effKey = _compNormName(cloned.name);
    companion.effects = companion.effects.filter(e => !(e && e.fromOwnerCast === true && _compNormName(e.name) === effKey));
    companion.effects.push(cloned);
    effectApplied = cloned;

    if (pcSession && Array.isArray(pcSession.effects) && cloned.ownerEffectId && companion.id) {
      const pcEf = pcSession.effects.find(e => e && e.id === cloned.ownerEffectId);
      if (pcEf) {
        if (!Array.isArray(pcEf.ownerTargetCompanionIds)) pcEf.ownerTargetCompanionIds = [];
        if (!pcEf.ownerTargetCompanionIds.includes(companion.id)) {
          pcEf.ownerTargetCompanionIds.push(companion.id);
        }
      }
    }
  }

  // 2. Max HP delta (e.g., Aid / Force Affinity: Ashla)
  const rawMaxHpDelta = Math.max(0, Math.floor(Number(outcome.maxHpDelta) || 0));
  if (rawMaxHpDelta > 0) {
    const core = computeCompanionCoreStats(companion, pcProfile, pcSession);
    const baseAvg = Math.max(1, Math.trunc(Number(companion.statblock?.hp?.average) || 1));
    const updatedMaxHp = Math.max(1, Math.trunc(Number(core?.effectiveMaxHp) || (baseAvg + rawMaxHpDelta)));
    const prevHp = Math.max(0, Math.trunc(Number(companion.hp) || 0));
    companion.hp = Math.min(updatedMaxHp, prevHp + rawMaxHpDelta);
    maxHpDelta = rawMaxHpDelta;
    if (prevHp === 0 && companion.hp > 0 && companion.death && typeof companion.death === "object") {
      companion.death = { successes: 0, failures: 0 };
      deathSavesCleared = true;
    }
  }

  // 3. Healing
  const rawHeal = Math.max(0, Math.floor(Number(outcome.healAmount) || 0));
  if (rawHeal > 0) {
    const prevHp = Math.max(0, Math.trunc(Number(companion.hp) || 0));
    const core = computeCompanionCoreStats(companion, pcProfile, pcSession);
    const liveMaxHp = Math.max(1, Math.trunc(Number(core?.effectiveMaxHp || companion.statblock?.hp?.average) || 1));
    applyCompanionHealing(companion, rawHeal, liveMaxHp);
    healed = Math.max(0, (Math.trunc(Number(companion.hp) || 0)) - prevHp);
    if (prevHp === 0 && companion.hp > 0 && companion.death && typeof companion.death === "object") {
      companion.death = { successes: 0, failures: 0 };
      deathSavesCleared = true;
    }
  }

  // 4. Temp HP
  const rawTemp = Math.max(0, Math.floor(Number(outcome.tempHpAmount) || 0));
  if (rawTemp > 0) {
    const prevTemp = Math.max(0, Math.trunc(Number(companion.temp) || 0));
    const tempName = String(outcome.tempHpName || outcome.effectEntry?.name || "").trim();
    const tempEffectName = String(outcome.tempHpEffectName || outcome.effectEntry?.name || tempName).trim();
    const tempOpts = {
      name: tempName,
      effectName: tempEffectName,
      ...(typeof outcome.tempHpDurationBound === "boolean" ? { durationBound: outcome.tempHpDurationBound } : {}),
      ...(typeof outcome.endsWhenTempHpDepleted === "boolean" ? { endsWhenTempHpDepleted: outcome.endsWhenTempHpDepleted } : {}),
      ...(outcome.forceTempHp ? { force: true } : {}),
      profile: compProfile
    };
    applyCompanionTempHp(companion, rawTemp, tempOpts);
    tempHpApplied = Math.trunc(Number(companion.temp) || 0) > prevTemp || Boolean(outcome.forceTempHp);
  }

  // 5. Condition / toxin cleanse
  if (Array.isArray(outcome.cleanseConditions) && outcome.cleanseConditions.length) {
    const cleanseAll = Boolean(outcome.cleanseAll);
    const targetKeys = new Set(outcome.cleanseConditions.map(c => _compNormName(c)).filter(Boolean));
    const activeConds = _allyCollectActorConditions(companion);
    for (const condLabel of activeConds) {
      const nk = _compNormName(condLabel);
      if (!targetKeys.has(nk)) continue;
      companion.conditions = companion.conditions.filter(c => _compNormName(c) !== nk);
      companion.effects = companion.effects.filter(e => !(e && e.isCondition === true && _compNormName(e.name) === nk));
      cleansedConditions.push(condLabel);
      if (!cleanseAll) break;
    }
  }

  return {
    applied: Boolean(healed > 0 || tempHpApplied || maxHpDelta > 0 || cleansedConditions.length > 0 || effectApplied),
    healed,
    tempHpApplied,
    maxHpDelta,
    cleansedConditions,
    effectApplied,
    deathSavesCleared
  };
}

function formatAllyRecipientSelectionSummary(selectedRecipients) {
  const list = Array.isArray(selectedRecipients) ? selectedRecipients.filter(Boolean) : [];
  if (!list.length) return "Ally";
  if (list.length === 1) return list[0].kind === "self" ? "Self" : (list[0].name || list[0].label || "Ally");
  if (list.length === 2) {
    return list.map(r => r.kind === "self" ? "Self" : (r.name || r.label || "Ally")).join(" + ");
  }
  const first = list[0].kind === "self" ? "Self" : (list[0].name || list[0].label || "Ally");
  return first + " + " + (list.length - 1) + " more";
}

function renderAllyRecipientPicker(container, recipientModel, opts = {}) {
  const model = (recipientModel && typeof recipientModel === "object")
    ? recipientModel
    : { recipients: [], hasCompanions: false, multiSelect: false, defaultSelectedIds: [] };
  const recipients = Array.isArray(model.recipients) ? model.recipients : [];
  const multiSelect = Boolean(typeof opts.multiSelect === "boolean" ? opts.multiSelect : model.multiSelect);
  const requireAtLeastOne = opts.requireAtLeastOne !== false;
  const disableIneligible = Boolean(opts.disableIneligible);
  const externalLabel = typeof opts.externalLabel === "string" && opts.externalLabel.trim()
    ? opts.externalLabel.trim()
    : "";

  const validIdSet = new Set(recipients.map(r => r.id));
  const initialRaw = Array.isArray(opts.selectedIds)
    ? opts.selectedIds
    : (Array.isArray(model.defaultSelectedIds) ? model.defaultSelectedIds : []);
  let selectedIds = initialRaw.filter(id => validIdSet.has(id));
  if (!selectedIds.length && recipients.length) {
    const firstElig = recipients.find(r => r.eligible) || recipients[0];
    if (firstElig) selectedIds = [firstElig.id];
  }
  if (!multiSelect && selectedIds.length > 1) {
    selectedIds = [selectedIds[0]];
  }

  const root = document.createElement("div");
  root.className = "allyTargetPicker";
  root.dataset.multiSelect = String(multiSelect);
  root.setAttribute("role", "group");
  const headingText = typeof opts.label === "string"
    ? opts.label
    : (multiSelect ? "Recipients (select all that apply)" : "Recipient");
  root.setAttribute("aria-label", headingText || "Recipient");

  if (headingText) {
    const lbl = document.createElement("div");
    lbl.className = "allyTargetLabel";
    lbl.textContent = headingText;
    root.append(lbl);
  }

  const list = document.createElement("div");
  list.className = "allyTargetList";
  root.append(list);

  const chipMap = new Map();

  const getSelectedRecipients = () => recipients.filter(r => selectedIds.includes(r.id));

  const syncDom = () => {
    for (const [id, btn] of chipMap.entries()) {
      const pressed = selectedIds.includes(id);
      btn.setAttribute("aria-pressed", String(pressed));
    }
  };

  const notify = () => {
    if (typeof opts.onChange === "function") {
      opts.onChange([...selectedIds], getSelectedRecipients());
    }
  };

  for (const rec of recipients) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "allyTargetChip" + (!rec.eligible ? " is-ineligible" : "");
    btn.dataset.recipientId = String(rec.id);
    btn.dataset.recipientKind = String(rec.kind || "");
    if (!rec.eligible && disableIneligible) {
      btn.disabled = true;
    }

    const topLine = document.createElement("span");
    topLine.className = "allyTargetName";
    topLine.textContent = (rec.kind === "external" && externalLabel) ? externalLabel : (rec.label || rec.name || "Target");
    btn.append(topLine);

    if (rec.kind === "self" || rec.kind === "companion") {
      const meta = document.createElement("span");
      meta.className = "allyTargetMeta";
      const maxHp = Math.max(0, Number(rec.maxHp) || 0);
      const hp = Math.max(0, Number(rec.hp) || 0);
      const hpSpan = document.createElement("span");
      let hpTone = "";
      if (maxHp > 0) {
        if (hp <= 0) hpTone = " is-zero";
        else if (hp <= maxHp * 0.25) hpTone = " is-low";
        else if (hp <= maxHp * 0.5) hpTone = " is-mid";
      }
      hpSpan.className = "allyTargetHp" + hpTone;
      hpSpan.textContent = maxHp > 0 ? (hp + "/" + maxHp + " HP") : (hp + " HP");
      meta.append(hpSpan);

      const tempVal = Math.max(0, Number(rec.temp) || 0);
      if (tempVal > 0) {
        const tempSpan = document.createElement("span");
        tempSpan.className = "allyTargetTemp";
        tempSpan.textContent = "+" + tempVal + " temp";
        meta.append(tempSpan);
      }

      const cleanseList = Array.isArray(rec.matchingCleanseConditions) ? rec.matchingCleanseConditions : [];
      const activeList = Array.isArray(rec.activeConditions) ? rec.activeConditions : [];
      const shownConds = cleanseList.length ? cleanseList : activeList.slice(0, 2);
      for (const cond of shownConds) {
        const cSpan = document.createElement("span");
        cSpan.className = "allyTargetCond" + (cleanseList.length ? " is-cleanse" : "");
        cSpan.textContent = cond;
        meta.append(cSpan);
      }
      btn.append(meta);
    }

    if (!rec.eligible && rec.warning) {
      const warn = document.createElement("span");
      warn.className = "allyTargetWarn";
      warn.textContent = rec.warning;
      btn.append(warn);
    }

    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      if (multiSelect) {
        if (selectedIds.includes(rec.id)) {
          if (requireAtLeastOne && selectedIds.length <= 1) return;
          selectedIds = selectedIds.filter(x => x !== rec.id);
        } else {
          selectedIds = [...selectedIds, rec.id];
        }
      } else {
        if (selectedIds.length === 1 && selectedIds[0] === rec.id) return;
        selectedIds = [rec.id];
      }
      syncDom();
      notify();
    });

    chipMap.set(rec.id, btn);
    list.append(btn);
  }

  syncDom();
  if (container && typeof container.append === "function") {
    container.append(root);
  }

  return {
    root,
    getSelectedIds: () => [...selectedIds],
    getSelectedRecipients,
    setSelectedIds: (ids) => {
      const nextIds = (Array.isArray(ids) ? ids : []).filter(id => validIdSet.has(id));
      if (!nextIds.length && requireAtLeastOne) return;
      selectedIds = multiSelect ? nextIds : nextIds.slice(0, 1);
      syncDom();
      notify();
    },
    isSelfSelected: () => selectedIds.includes("self"),
    isExternalSelected: () => selectedIds.includes("external"),
    hasCompanionSelected: () => getSelectedRecipients().some(r => r.kind === "companion")
  };
}

function _compEndConcentration(companion, targetName = "") {
  if (!companion) return;
  endConcentration(companion, targetName);
}

function applyCompanionDamage(companion, amount, maxHp, opts = {}) {
  const dmg = Math.max(0, Math.floor(Number(amount) || 0));
  if (!companion || dmg <= 0) return { hp: Number(companion?.hp) || 0, temp: Number(companion?.temp) || 0, triggeredStopper: null };
  const curTemp = Math.max(0, Number(companion.temp) || 0);
  const prevTempHpSource = curTemp > 0 ? companion.tempHpSource : null;
  const absorbed = Math.min(curTemp, dmg);
  companion.temp = curTemp - absorbed;
  if (companion.temp <= 0) {
    companion.tempSource = "";
    companion.tempHpSource = null;
    if (curTemp > 0 && prevTempHpSource) {
      endTempHpBoundEffectsIfDepleted(opts.synProfile || opts.profile || null, companion, prevTempHpSource, { reason: "expired", depletionKind: "depleted" });
    }
  }
  const rem = dmg - absorbed;
  const curHp = Math.min(maxHp, Math.max(0, Number(companion.hp) || 0));
  companion.hp = Math.max(0, curHp - rem);
  let triggeredStopper = null;
  if (curHp > 0 && companion.hp === 0) {
    const excessDamage = Math.max(0, rem - curHp);
    const killedOutright = maxHp > 0 && excessDamage >= maxHp;
    const syn = (opts.synProfile && opts.synSession)
      ? { profile: opts.synProfile, session: opts.synSession }
      : createCompanionPlaySurfaceContext(companion, opts.profile || null, opts.session || null);
    const stoppers = resolveZeroHpStoppers(syn.profile, syn.session);
    const autoEligible = (stoppers?.readyAuto || []).filter(s => !killedOutright || s.allowMassiveDamage);
    if (autoEligible.length > 0) {
      const s = autoEligible[0];
      companion.hp = 1;
      if (s.resourceId) {
        const rid = String(s.resourceId);
        if (rid.startsWith("statblock:lim:")) {
          const sbKey = rid.slice("statblock:lim:".length);
          if (!companion.limitedSpent || typeof companion.limitedSpent !== "object") companion.limitedSpent = {};
          companion.limitedSpent[sbKey] = (Number(companion.limitedSpent[sbKey]) || 0) + 1;
        } else if (rid.startsWith("statblock:rech:")) {
          const sbKey = rid.slice("statblock:rech:".length);
          if (!companion.rechargeSpent || typeof companion.rechargeSpent !== "object") companion.rechargeSpent = {};
          companion.rechargeSpent[sbKey] = true;
        } else {
          if (!companion.spent || typeof companion.spent !== "object") companion.spent = {};
          companion.spent[rid] = (Number(companion.spent[rid]) || 0) + 1;
        }
      }
      if (s.consumeEffect && Array.isArray(companion.effects)) {
        companion.effects = companion.effects.filter(ef => ef && _compNormName(ef.name) !== _compNormName(s.consumeEffect));
        clearDurationBoundTempHpIfMatching(companion, s.consumeEffect);
      }
      triggeredStopper = { name: s.name, source: s.source, note: s.note };
    }
  }
  if (companion.hp <= 0) _compEndConcentration(companion);
  return { hp: companion.hp, temp: companion.temp, triggeredStopper };
}

function applyCompanionHealing(companion, amount, maxHp) {
  const heal = Math.max(0, Math.floor(Number(amount) || 0));
  if (!companion || heal <= 0) return;
  const curHp = Math.max(0, Number(companion.hp) || 0);
  companion.hp = Math.min(Math.max(1, Number(maxHp) || 1), curHp + heal);
}

function applyCompanionTempHp(companion, amount, opts = null) {
  const val = Math.max(0, Math.floor(Number(amount) || 0));
  if (!companion || val <= 0) return;
  setSessionTempHp(companion, val, opts);
  return;
}

function toggleCompanionCondition(companion, condName) {
  if (!companion || !condName) return;
  if (!Array.isArray(companion.conditions)) companion.conditions = [];
  if (!Array.isArray(companion.effects)) companion.effects = [];
  const idx = companion.conditions.indexOf(condName);
  const nk = _compNormName(condName);
  if (idx >= 0) {
    companion.conditions.splice(idx, 1);
    companion.effects = companion.effects.filter(ef => !(ef && _compNormName(ef.name) === nk && ef.isCondition === true));
  } else {
    companion.conditions.push(condName);
    if (!companion.effects.some(ef => ef && _compNormName(ef.name) === nk)) {
      companion.effects.push({ name: condName, value: 1, isCondition: true });
    }
    if (COMPANION_INCAPACITATING.has(condName)) _compEndConcentration(companion);
  }
}

function toggleCompanionReaction(companion) {
  if (!companion) return;
  companion.reactionUsed = !companion.reactionUsed;
}

function spendCompanionRecharge(companion, key) {
  if (!companion || !key) return;
  if (!companion.rechargeSpent || typeof companion.rechargeSpent !== "object") companion.rechargeSpent = {};
  companion.rechargeSpent[key] = true;
}

function rollCompanionRecharge(companion, key, rechargeMin, rollOverride = null) {
  const minVal = Math.max(2, Math.min(6, Number(rechargeMin) || 5));
  const roll = Number.isInteger(rollOverride) ? rollOverride : (Math.floor(Math.random() * 6) + 1);
  const recharged = roll >= minVal;
  if (recharged && companion?.rechargeSpent) {
    delete companion.rechargeSpent[key];
  }
  return { roll, recharged, minVal };
}

function spendCompanionLimited(companion, key, maxUses) {
  if (!companion || !key) return;
  if (!companion.limitedSpent || typeof companion.limitedSpent !== "object") companion.limitedSpent = {};
  const cur = Math.max(0, Number(companion.limitedSpent[key]) || 0);
  companion.limitedSpent[key] = Math.min(Math.max(1, Number(maxUses) || 1), cur + 1);
}

function restoreCompanionLimited(companion, key) {
  if (!companion?.limitedSpent || !key) return;
  delete companion.limitedSpent[key];
}

// ── UI Controller (#companionModal) ──────────────────────────────────────────

let _activeCompanionId = "";
let _compHpAmountVal = "5";
let _compOriginTrigger = null;
let _compOriginTriggerId = "";
let _compOriginCompanionId = "";
let _compScalingSetupOpen = false;
let _compModalMode = "play"; // "play" | "manage" (Pass M7p.10)
let _compEphemeralOwner = null; // Optional { profile, session, hostMutate, onAfterChange?, playOnly?, undo? } for ephemeral hosts (Pass M7p.12 / 8S.5)

function _compSafeId(id) {
  return String(id || "").replace(/[^a-zA-Z0-9_-]/g, "_");
}

function _compEscAttr(val) {
  return escapeCssAttrValue(val);
}

function _compFocusEl(el, opts = {}) {
  return focusVisibleElement(el, opts);
}

function _captureCompanionModalFocus(body) {
  const active = typeof document !== "undefined" ? document.activeElement : null;
  if (!body || !active || !body.contains(active)) return null;
  if (active.dataset?.surfaceSlot) {
    return {
      kind: "playSlot",
      slot: active.dataset.surfaceSlot,
      selectionStart: typeof active.selectionStart === "number" ? active.selectionStart : undefined,
      selectionEnd: typeof active.selectionEnd === "number" ? active.selectionEnd : undefined
    };
  }
  const playHost = body.querySelector("#compPlaySurfaceHost");
  if (playHost && playHost.contains(active)) {
    const resItem = active.closest ? active.closest("#compPlaySurfaceHost [data-surface-slot='resources'] .resourceManaBlock, #compPlaySurfaceHost [data-surface-slot='resources'] .item, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceCard, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceRow") : null;
    if (resItem) {
      const allRes = [...playHost.querySelectorAll("[data-surface-slot='resources'] .resourceManaBlock, [data-surface-slot='resources'] .item, [data-surface-slot='resources'] .resourceCard, [data-surface-slot='resources'] .resourceRow")];
      const resIdx = allRes.indexOf(resItem);
      if (active.classList.contains("pip")) {
        const pips = [...resItem.querySelectorAll(".pip")];
        return { kind: "playResPip", resIdx, pipIdx: pips.indexOf(active) };
      }
      if (active.closest(".resourcePoolControls")) {
        const btns = [...resItem.querySelectorAll(".resourcePoolControls button")];
        return { kind: "playResPoolBtn", resIdx, btnIdx: btns.indexOf(active) };
      }
    }
    const actionRow = active.closest ? active.closest(".swActionRow, .item") : null;
    if (actionRow && (active.classList.contains("swActionUseBtn") || active.closest(".rowActions, .swActionRight"))) {
      const rawTitle = actionRow.dataset.actionKey || actionRow.dataset.actionName || actionRow.querySelector(".rowTrigger, strong, .actionName")?.textContent?.trim() || actionRow.textContent?.trim().slice(0, 32) || "";
      const rowKey = rawTitle.replace(/\s+/g, " ").slice(0, 24);
      if (rowKey) return { kind: "playActionUse", rowKey };
    }
    const ariaLbl = active.getAttribute("aria-label") || "";
    const slotAncestor = active.closest ? active.closest("[data-surface-slot]") : null;
    if (ariaLbl && slotAncestor?.dataset?.surfaceSlot) {
      return { kind: "playSlotAria", slot: slotAncestor.dataset.surfaceSlot, ariaLabel: ariaLbl };
    }
  }
  const resRow = active.closest ? active.closest("[data-comp-resource-id]") : null;
  if (resRow) {
    const resId = resRow.dataset.compResourceId || "";
    if (active.classList.contains("pip")) {
      const pips = [...resRow.querySelectorAll(".pip")];
      return { kind: "resourcePip", resId, index: pips.indexOf(active) };
    }
    if (active.closest(".resourcePoolControls")) {
      const btns = [...resRow.querySelectorAll(".resourcePoolControls button")];
      return { kind: "resourcePoolBtn", resId, index: btns.indexOf(active) };
    }
  }
  if (active.id) {
    return {
      kind: "id",
      id: active.id,
      selectionStart: typeof active.selectionStart === "number" ? active.selectionStart : undefined,
      selectionEnd: typeof active.selectionEnd === "number" ? active.selectionEnd : undefined
    };
  }
  if (active.dataset?.companionId && active.classList.contains("compSwitchTab")) {
    return { kind: "switchTab", companionId: active.dataset.companionId };
  }
  if (active.dataset?.condition) {
    return { kind: "condition", condition: active.dataset.condition };
  }
  if (active.dataset?.compStat) {
    return { kind: "compStat", stat: active.dataset.compStat };
  }
  if (active.dataset?.removeTraitId) {
    return { kind: "removeTrait", traitId: active.dataset.removeTraitId };
  }
  if (active.dataset?.grantId) {
    return { kind: "grant", grantId: active.dataset.grantId };
  }
  if (active.dataset?.compActionKey) {
    return { kind: "compAction", key: active.dataset.compActionKey, role: active.dataset.compActionRole || "use" };
  }
  if (active.dataset?.compEffectKey) {
    return { kind: "compEffect", key: active.dataset.compEffectKey, action: active.dataset.compEffectAction || "remove" };
  }
  return null;
}

function _restoreCompanionModalFocus(body, captured, renderOpts = {}) {
  if (!body) return false;
  if (renderOpts?.focusTabId) {
    const tab = body.querySelector(`.compSwitchTab[data-companion-id="${_compEscAttr(renderOpts.focusTabId)}"]`);
    if (_compFocusEl(tab)) return true;
  }
  if (renderOpts?.focusFallbackId) {
    if (_compFocusEl(getElementById(renderOpts.focusFallbackId))) return true;
  }
  if (!captured) return false;
  if (captured.kind === "playSlot") {
    const el = body.querySelector(`[data-surface-slot="${_compEscAttr(captured.slot)}"]`);
    if (el && !el.hidden && !el.disabled && _compFocusEl(el, { selectionStart: captured.selectionStart, selectionEnd: captured.selectionEnd })) return true;
    if (captured.slot === "clearTemp") {
      return _compFocusEl(body.querySelector('[data-surface-slot="addTemp"]'));
    }
    return false;
  }
  if (captured.kind === "playResPip") {
    const allRes = [...body.querySelectorAll("#compPlaySurfaceHost [data-surface-slot='resources'] .resourceManaBlock, #compPlaySurfaceHost [data-surface-slot='resources'] .item, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceCard, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceRow")];
    const row = allRes[captured.resIdx];
    const pips = row ? [...row.querySelectorAll(".pip")] : [];
    const target = pips[captured.pipIdx] || pips[Math.max(0, captured.pipIdx - 1)] || pips[0];
    return _compFocusEl(target);
  }
  if (captured.kind === "playResPoolBtn") {
    const allRes = [...body.querySelectorAll("#compPlaySurfaceHost [data-surface-slot='resources'] .resourceManaBlock, #compPlaySurfaceHost [data-surface-slot='resources'] .item, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceCard, #compPlaySurfaceHost [data-surface-slot='resources'] .resourceRow")];
    const row = allRes[captured.resIdx];
    const btns = row ? [...row.querySelectorAll(".resourcePoolControls button")] : [];
    const btn = (btns[captured.btnIdx] && !btns[captured.btnIdx].disabled) ? btns[captured.btnIdx] : (btns.find(b => !b.disabled) || btns[0]);
    return _compFocusEl(btn);
  }
  if (captured.kind === "playActionUse") {
    const rows = [...body.querySelectorAll("#compPlaySurfaceHost .swActionRow, #compPlaySurfaceHost .item")];
    const normKey = r => (r.dataset.actionKey || r.dataset.actionName || r.querySelector(".rowTrigger, strong, .actionName")?.textContent?.trim() || r.textContent?.trim().slice(0, 32) || "").replace(/\s+/g, " ").slice(0, 24);
    const match = rows.find(r => normKey(r) === captured.rowKey) || rows.find(r => normKey(r).startsWith(captured.rowKey.slice(0, 12)));
    const btn = match?.querySelector(".sbRechargeBtn:not([disabled]), .swActionUseBtn:not([disabled]), .rowActions button:not([disabled]), .swActionRight button:not([disabled])") || match?.querySelector(".rowTrigger");
    if (_compFocusEl(btn)) return true;
  }
  if (captured.kind === "playSlotAria") {
    const slotEl = body.querySelector(`#compPlaySurfaceHost [data-surface-slot="${_compEscAttr(captured.slot)}"]`);
    const target = slotEl ? slotEl.querySelector(`[aria-label="${_compEscAttr(captured.ariaLabel)}"]`) : null;
    if (target && !target.disabled && !target.hidden && _compFocusEl(target)) return true;
  }
  if (captured.kind === "id") {
    const el = getElementById(captured.id);
    if (_compFocusEl(el, { selectionStart: captured.selectionStart, selectionEnd: captured.selectionEnd })) return true;
    if (captured.id === "compClearTempBtn") return _compFocusEl(getElementById("compTempBtn"));
    if (captured.id === "compScaleAcToggle" || captured.id === "compHpPerLevelInput") return _compFocusEl(getElementById("compScalePbToggle"));
    if (captured.id === "compResetCastingBtn") {
      return _compFocusEl(body.querySelector(".compCastTriggerRow .swActionUseBtn:not([disabled])"))
        || _compFocusEl(getElementById("compShortRestBtn"))
        || _compFocusEl(getElementById("companionModalTitle"));
    }
    if (captured.id === "compRemoveBtn") {
      return _compFocusEl(body.querySelector(".compSwitchTab.is-selected"))
        || _compFocusEl(getElementById("compBrowseStatblocksBtn"))
        || _compFocusEl(getElementById("companionModalTitle"));
    }
    return false;
  }
  if (captured.kind === "switchTab") {
    return _compFocusEl(body.querySelector(`.compSwitchTab[data-companion-id="${_compEscAttr(captured.companionId)}"]`))
      || _compFocusEl(body.querySelector(".compSwitchTab.is-selected"));
  }
  if (captured.kind === "condition") {
    return _compFocusEl(body.querySelector(`#compConditionChips [data-condition="${_compEscAttr(captured.condition)}"]`));
  }
  if (captured.kind === "compStat") {
    return _compFocusEl(body.querySelector(`[data-comp-stat="${_compEscAttr(captured.stat)}"]`));
  }
  if (captured.kind === "removeTrait") {
    return _compFocusEl(body.querySelector(`.compTraitRemoveBtn[data-remove-trait-id="${_compEscAttr(captured.traitId)}"]`))
      || _compFocusEl(body.querySelector(".compTraitRemoveBtn"))
      || _compFocusEl(getElementById("compChooseTraitsBtn"));
  }
  if (captured.kind === "grant") {
    return _compFocusEl(body.querySelector(`[data-grant-id="${_compEscAttr(captured.grantId)}"]`));
  }
  if (captured.kind === "resourcePip") {
    const row = body.querySelector(`[data-comp-resource-id="${_compEscAttr(captured.resId)}"]`);
    const pips = row ? [...row.querySelectorAll(".pip")] : [];
    return _compFocusEl(pips[captured.index] || pips[0]);
  }
  if (captured.kind === "resourcePoolBtn") {
    const row = body.querySelector(`[data-comp-resource-id="${_compEscAttr(captured.resId)}"]`);
    const btns = row ? [...row.querySelectorAll(".resourcePoolControls button")] : [];
    return _compFocusEl(btns[captured.index]) || _compFocusEl(btns.find(b => !b.disabled));
  }
  if (captured.kind === "compAction") {
    const keySel = _compEscAttr(captured.key);
    const roleSel = _compEscAttr(captured.role);
    return _compFocusEl(body.querySelector(`button[data-comp-action-key="${keySel}"][data-comp-action-role="${roleSel}"]`))
      || _compFocusEl(body.querySelector(`button[data-comp-action-key="${keySel}"]`))
      || _compFocusEl(body.querySelector(`.compActionRow[data-comp-action-key="${keySel}"] .rowTrigger`))
      || _compFocusEl(body.querySelector("#compCombatSection .rowTrigger"))
      || _compFocusEl(getElementById("companionModalTitle"));
  }
  if (captured.kind === "compEffect") {
    const keySel = _compEscAttr(captured.key);
    const actSel = _compEscAttr(captured.action);
    return _compFocusEl(body.querySelector(`[data-comp-effect-key="${keySel}"][data-comp-effect-action="${actSel}"]`))
      || _compFocusEl(body.querySelector(`[data-comp-effect-key="${keySel}"]`))
      || _compFocusEl(body.querySelector("#compActiveStatus .effectActions button:not([disabled])"))
      || _compFocusEl(body.querySelector("#compCombatSection .compCastTriggerRow .swActionUseBtn:not([disabled])"))
      || _compFocusEl(getElementById("companionModalTitle"));
  }
  return false;
}

function _compFormatActionSummary(entry, profile = null, session = null) {
  const item = entry.item || {};
  const parts = [];
  if (entry.scaledAttack) {
    const a = entry.scaledAttack;
    const baseForStats = (Number.isFinite(Number(a.toHit)) && Number.isFinite(Number(a.effectAttackBonus)) && Number(a.effectAttackBonus) !== 0)
      ? { ...a, toHit: Number(a.toHit) - Number(a.effectAttackBonus) }
      : a;
    const atkStats = (profile)
      ? computeStatblockAttackStats({ ...item, attack: baseForStats }, profile, session)
      : null;
    const hitDisp = (atkStats && atkStats.toHitDisplay) ? atkStats.toHitDisplay : (Number.isFinite(a.toHit) ? companionSigned(a.toHit) : "");
    if (hitDisp) parts.push(`${hitDisp} to hit`);
    if (a.reach) parts.push(`reach ${a.reach}`);
    else if (a.range) parts.push(`range ${a.range}`);
    if (Array.isArray(a.hits) && a.hits.length) {
      parts.push(a.hits.map(h => `${h.average} (${h.formula})${h.damageType ? " " + h.damageType : ""}`).join(" + "));
    }
  }
  if (!parts.length) {
    const tSum = formatStatblockTraitSummary(item, profile, session);
    if (tSum) parts.push(tSum);
  }
  if (!parts.length && item.text) {
    const clean = String(item.text).replace(/\*+/g, "").trim();
    parts.push(clean.length > 160 ? clean.slice(0, 157) + "…" : clean);
  }
  let summary = parts.join(" · ");
  const rechMin = entry.rechargeMin || item.rechargeMin || 0;
  if (entry.isRecharge && rechMin) {
    if (entry.rechargeSpent) {
      const stripped = summary.replace(/^Recharge\s+\d+(?:[–-]6)?\s*·\s*/i, "");
      summary = `Spent · Recharges on ${rechMin}–6` + (stripped ? " · " + stripped : "");
    } else if (!/recharge\s+\d/i.test(item.name || "") && !/recharge\s+\d/i.test(summary)) {
      summary = `Recharge ${rechMin}–6` + (summary ? " · " + summary : "");
    }
  } else if (entry.limMax > 0) {
    summary = `${entry.limRem}/${entry.limMax} left` + (summary ? " · " + summary : "");
  } else if (entry.resourceId && entry.resMax > 0) {
    summary = `${entry.resRem}/${entry.resMax} left` + (summary ? " · " + summary : "");
  }
  return summary;
}

function _compOpenDetailModal(title, item, categoryLabel, trigger, opts = {}) {
  if (!item) return;
  const synProfile = opts.profile || null;
  const synSession = opts.session || null;
  const effs = Array.isArray(item.effects) ? item.effects : [];
  const condRules = effs.filter(e => e && e.type === "conditionRule" && e.condition);
  const actionGrant = effs.find(e => e && e.type === "actionGrant") || null;
  const zeroHpStoppers = effs.filter(e => e && e.type === "zeroHpStopper");
  const durationSpec = actionGrant?.durationSpec || item.durationSpec || condRules.find(c => c.durationSpec)?.durationSpec || null;
  const turnTriggers = [
    ...(Array.isArray(actionGrant?.turnTriggers) ? actionGrant.turnTriggers : []),
    ...(Array.isArray(item.turnTriggers) ? item.turnTriggers : []),
    ...condRules.flatMap(cr => Array.isArray(cr.turnTriggers) ? cr.turnTriggers : [])
  ].filter(t => t && t.timing && t.note);

  const facts = [];
  if (categoryLabel) facts.push(["Type", categoryLabel]);
  const rKind = actionGrant?.reactionKind || item.reactionKind || "";
  if (rKind) {
    facts.push(["Timing", formatReactionKindTiming(rKind)]);
  }
  const rechMin = Number(actionGrant?.rechargeMin || item.rechargeMin) || 0;
  const cad = actionGrant?.cadence || item.cadence || "";
  if (rechMin) facts.push(["Recharge", `Roll d6 at start of turn; recharges on ${rechMin}–6`]);
  else if (cad && cad !== "unlimited") {
    const cLbl = formatCadenceLabel(cad, rechMin);
    if (cLbl) facts.push(["Cadence", cLbl]);
  }
  if (durationSpec && typeof formatDurationSpec === "function") {
    const durLabel = formatDurationSpec(durationSpec);
    if (durLabel) facts.push(["Duration", durLabel]);
  }
  const atk = opts.scaledAttack || item.attack || null;
  if (atk) {
    const atkForStats = (Number.isFinite(Number(atk.toHit)) && Number.isFinite(Number(atk.effectAttackBonus)) && Number(atk.effectAttackBonus) !== 0)
      ? { ...atk, toHit: Number(atk.toHit) - Number(atk.effectAttackBonus) }
      : atk;
    const atkStats = (synProfile)
      ? computeStatblockAttackStats({ ...item, attack: atkForStats }, synProfile, synSession)
      : null;
    if (Number.isFinite(Number(atk.toHit))) {
      const hitDisp = (atkStats && atkStats.toHitDisplay) ? atkStats.toHitDisplay : companionSigned(atk.toHit);
      const baseSuffix = Number.isFinite(Number(atk.baseToHit)) && atk.baseToHit !== atk.toHit
        ? ` (base ${companionSigned(atk.baseToHit)})`
        : "";
      facts.push(["Attack", hitDisp + " to hit" + baseSuffix]);
    }
    if (atk.reach) facts.push(["Reach", atk.reach]);
    if (atk.range) facts.push(["Range", atk.range]);
    if (atk.target) facts.push(["Target", atk.target]);
    if (Array.isArray(atk.hits) && atk.hits.length) {
      facts.push(["Hit", atk.hits.map(h => `${h.average} (${h.formula})${h.damageType ? " " + h.damageType + " damage" : ""}`).join(" plus ")]);
    }
  }
  if (condRules.length) {
    const crNode = renderConditionRuleLinks(condRules, { profile: synProfile, session: synSession, push: true });
    if (crNode) facts.push(["Condition Rule", crNode]);
  }
  if (turnTriggers.length && typeof formatTurnTriggerCue === "function") {
    const seenT = new Set();
    const cues = [];
    for (const t of turnTriggers) {
      const c = formatTurnTriggerCue(t, synProfile, synSession);
      if (!c || !c.note) continue;
      const k = (c.label + "|" + c.note).toLowerCase();
      if (seenT.has(k)) continue;
      seenT.add(k);
      cues.push(`${c.label}: ${c.note}`);
    }
    if (cues.length) facts.push(["Turn Triggers", cues.join(" · ")]);
  }
  if (zeroHpStoppers.length) {
    facts.push(["0 HP Stopper", zeroHpStoppers.map(z => `${z.name || title} (${z.mode === "prompt" ? "Prompt" : "Auto"} at 0 HP)`).join("; ")]);
  }
  const sbObj = synProfile?.statblock || null;
  if (sbObj?.name) {
    facts.push(["Granted by", createRuleLink(synProfile.name || sbObj.name, { kind: "statblock", name: sbObj.name, statblockId: sbObj.id || "", section: "statblock" }, { profile: synProfile, session: synSession, push: true })]);
  }
  const cleanText = String(item.text || "").replace(/\*+/g, "").trim();
  showInfo(title, facts, cleanText, { readOnly: true, navKey: "statblock:" + normalizeName(title), trigger: trigger || null });
}

function _ensureCompanionModal() {
  let dlg = getElementById("companionModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "companionModal";
  dlg.className = "sheetDialog modalCatalog companionModal";
  dlg.setAttribute("aria-labelledby", "companionModalTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader companionHeader">
      <div class="creatorTitleWrap">
        <h2 id="companionModalTitle" tabindex="-1">Companions</h2>
        <div id="companionModalSub" class="muted creatorHeaderSub"></div>
      </div>
      <div class="compHeaderActions">
        <button type="button" id="compModeSwitchBtn" class="compModeSwitchBtn" hidden>Manage &amp; Traits</button>
        <button type="button" id="closeCompanionModal" class="dialogClose" aria-label="Close companions panel"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      </div>
    </header>
    <div id="companionModalBody" class="dialogBody companionBody"></div>
    <footer class="row wrap dialogFooter companionFooter">
      <span id="companionFooterStatus" class="muted"></span>
      <div class="row wrap companionFooterActions">
        <button type="button" id="compUndoBtn" disabled>Undo</button>
        <button type="button" id="companionDoneBtn" class="restPrimary">Done</button>
      </div>
    </footer>
  `;
  document.body.append(dlg);

  wireDialogDismissal(dlg, getElementById("closeCompanionModal"));
  getElementById("compModeSwitchBtn")?.addEventListener("click", () => {
    if (isActorBuildLocked(_compEphemeralOwner || undefined)) return;
    const nextMode = _compModalMode === "play" ? "manage" : "play";
    _compModalMode = nextMode;
    _renderCompanionModal({ focusFallbackId: "compModeSwitchBtn" });
  });
  getElementById("compUndoBtn")?.addEventListener("click", () => {
    if (_compEphemeralOwner) {
      if (typeof _compEphemeralOwner.undo === "function") {
        _compEphemeralOwner.undo();
        if (dlg.open) _renderCompanionModal();
      }
      return;
    }
    undo();
  });
  getElementById("companionDoneBtn").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const skip = Boolean(dlg._skipTriggerFocus);
    dlg._skipTriggerFocus = false;
    const trig = dlg._trigger || _compOriginTrigger;
    const onCloseCb = typeof dlg._onClose === "function" ? dlg._onClose : null;
    dlg._trigger = null;
    if (!skip) {
      dlg._onClose = null;
      const fallbackId = _compOriginTriggerId;
      const fallbackCompId = _compOriginCompanionId;
      _compOriginTrigger = null;
      _compOriginTriggerId = "";
      _compOriginCompanionId = "";
      _compScalingSetupOpen = false;
      _compEphemeralOwner = null;
      if (onCloseCb) {
        try { onCloseCb(); } catch (_) {}
      }
      const fallbackEl =
        (fallbackId ? getElementById(fallbackId) : null) ||
        (fallbackCompId ? document.querySelector(`#companionBar .compBarChip[data-companion-id="${_compEscAttr(fallbackCompId)}"]`) : null) ||
        getElementById("openCompanionBarBtn") ||
        getElementById("sheetMenuBtn");
      restoreDialogFocus(trig, fallbackEl);
    }
  });
  return dlg;
}

function _compAttachFromStatblock(sb, opts = {}) {
  if (isActorBuildLocked(_compEphemeralOwner || undefined)) return;
  if (!app?.character || app.character.profile?.isStatblock) return;
  const pcLevel = Math.max(1, Number(app.character.profile?.level) || 1);
  const rec = createCompanionRecord(sb, {
    sourceType: opts.sourceType || "catalog",
    kind: opts.kind,
    grantSource: opts.grantSource || "",
    grantScalingNote: opts.grantScalingNote || "",
    scaleWithPc: opts.scaleWithPc !== undefined ? opts.scaleWithPc : true,
    hpScalingMode: opts.hpScalingMode || "flat",
    hitDieSize: opts.hitDieSize || 0,
    acMode: opts.acMode || "statblock",
    extraTraits: opts.extraTraits || 0,
    overPbPenalty: opts.overPbPenalty || null,
    bondRadius: opts.bondRadius || 0,
    telepathyRange: opts.telepathyRange || 0,
    hpPerPcLevel: opts.hpPerPcLevel || 0,
    ...(opts.scaleAcWithPb !== undefined ? { scaleAcWithPb: opts.scaleAcWithPb } : {}),
    ...(Array.isArray(opts.selectedTraits) ? { selectedTraits: opts.selectedTraits } : {}),
    ...(opts.selectedTraitSnapshots && typeof opts.selectedTraitSnapshots === "object" ? { selectedTraitSnapshots: opts.selectedTraitSnapshots } : {}),
    ...(opts.traitChoices && typeof opts.traitChoices === "object" ? { traitChoices: opts.traitChoices } : {}),
    pcLevel,
    ownerProfile: app.character.profile,
    ownerSession: app.character.session
  });
  _activeCompanionId = rec.id;
  update("Attached companion: " + rec.name, s => {
    attachCompanionToSession(s, rec);
  });
  openCompanionsModal(_compOriginTrigger, { companionId: rec.id, preserveOrigin: true });
}

/**
 * Pure single-backing-object context & adapter factory for Companion Play View,
 * #castDialog, and ephemeral Landing Showcase (8S.5) hosts.
 * Normalizes comp in place via normalizeCompanionSession(), projects a fresh
 * derived profile via buildCompanionActorProfile(), and passes session: comp
 * directly with zero copy-back cloning.
 */
function createCompanionPlaySurfaceContext(comp, pcProfile = null, pcSession = null, opts = {}) {
  if (!comp || typeof comp !== "object") return null;
  const options = opts && typeof opts === "object" ? opts : {};
  const isEphemeral = typeof options.hostMutate === "function";

  const resolveOwner = () => {
    if (typeof options.resolveOwner === "function") {
      const resolved = options.resolveOwner();
      if (resolved && typeof resolved === "object") {
        return { profile: resolved.profile || pcProfile, session: resolved.session || pcSession };
      }
    }
    if (!isEphemeral && typeof app !== "undefined" && app?.character) {
      return {
        profile: app.character.profile || pcProfile,
        session: app.character.session || pcSession
      };
    }
    return { profile: pcProfile, session: pcSession };
  };

  const resolveLiveCompanion = (overrideSession = null) => {
    if (typeof options.resolveLiveCompanion === "function") {
      const found = options.resolveLiveCompanion(overrideSession);
      if (found && typeof found === "object") return found;
    }
    const sess = overrideSession || resolveOwner().session;
    if (sess && Array.isArray(sess.companions)) {
      const matched = sess.companions.find(c => c && c.id === comp.id);
      if (matched) return matched;
    }
    return comp;
  };

  const normalizeLive = (targetComp, ownerP, ownerS) => {
    const idx = Array.isArray(ownerS?.companions) ? Math.max(0, ownerS.companions.indexOf(targetComp)) : 0;
    normalizeCompanionSession(targetComp, idx, ownerP, ownerS);
    return targetComp;
  };

  const projectProfile = (targetComp, ownerP, ownerS) => {
    return buildCompanionActorProfile(targetComp, ownerP, ownerS);
  };

  const initOwner = resolveOwner();
  normalizeLive(comp, initOwner.profile, initOwner.session);
  const profile = projectProfile(comp, initOwner.profile, initOwner.session);
  const live = computeCompanionLiveStats(comp, initOwner.profile, initOwner.session);

  const runAfterChange = () => {
    if (typeof options.onAfterChange === "function") {
      options.onAfterChange();
    } else if (!isEphemeral && typeof _renderCompanionModal === "function") {
      const modal = typeof getElementById === "function" ? getElementById("companionModal") : null;
      if (modal && modal.open) _renderCompanionModal();
    }
  };

  const getActor = () => {
    const owner = resolveOwner();
    const liveComp = resolveLiveCompanion(owner.session);
    normalizeLive(liveComp, owner.profile, owner.session);
    return {
      profile: projectProfile(liveComp, owner.profile, owner.session),
      session: liveComp
    };
  };

  const mutate = (label, mutator) => {
    const actorLabel = label && !String(label).startsWith(comp.name)
      ? (comp.name + ": " + label)
      : (label || (comp.name + " updated"));
    if (isEphemeral) {
      return options.hostMutate(actorLabel, () => {
        const owner = resolveOwner();
        const liveComp = resolveLiveCompanion(owner.session);
        normalizeLive(liveComp, owner.profile, owner.session);
        const liveProfile = projectProfile(liveComp, owner.profile, owner.session);
        const _prevEq = new Map((liveComp.equipped || []).filter(e => e && typeof e === "object").map(e => [e, { equipped: Boolean(e.equipped), equippedQty: e.equippedQty }]));
        if (typeof mutator === "function") mutator(liveComp, liveProfile);
        normalizeEquippedQuantities(liveComp, _prevEq);
        normalizeLive(liveComp, owner.profile, owner.session);
      });
    }
    const runHostUpdate = () => update(actorLabel, s => {
      updateCompanionInSession(s, comp.id, c => {
        const owner = resolveOwner();
        const ownerP = owner.profile;
        normalizeLive(c, ownerP, s);
        const liveProfile = projectProfile(c, ownerP, s);
        const _prevEq = new Map((c.equipped || []).filter(e => e && typeof e === "object").map(e => [e, { equipped: Boolean(e.equipped), equippedQty: e.equippedQty }]));
        if (typeof mutator === "function") mutator(c, liveProfile);
        normalizeEquippedQuantities(c, _prevEq);
        normalizeLive(c, ownerP, s);
      });
    });
    return typeof withoutPlaySurfaceContext === "function"
      ? withoutPlaySurfaceContext(runHostUpdate)
      : runHostUpdate();
  };

  const endCompConcentration = (targetName = "") => {
    mutate("Ended " + comp.name + " concentration", c => {
      endConcentration(c, targetName);
    });
    runAfterChange();
  };

  const shortRest = () => {
    const run = () => {
      mutate(comp.name + " took a Short Rest", c => {
        const owner = resolveOwner();
        if (typeof shortRestCompanion === "function") shortRestCompanion(c, owner.profile);
      });
      runAfterChange();
    };
    if (typeof shortRestCompanion !== "function") {
      return ensureRestsLoaded().then(run);
    }
    run();
  };

  const longRest = () => {
    const run = () => {
      mutate(comp.name + " took a Long Rest", c => {
        const owner = resolveOwner();
        if (typeof longRestCompanion === "function") longRestCompanion(c, owner.profile, owner.session);
        else endConcentration(c, "", { reason: "rest" });
      });
      runAfterChange();
    };
    if (typeof longRestCompanion !== "function") {
      return ensureRestsLoaded().then(run);
    }
    run();
  };

  const getCloseFocusFallback = (zone = "", powerType = "") => {
    if (typeof options.getCloseFocusFallback === "function") {
      return options.getCloseFocusFallback(zone, powerType);
    }
    const modal = typeof getElementById === "function" ? getElementById("companionModal") : null;
    if (!modal || !modal.open) return null;
    if (zone && powerType) {
      const exact = modal.querySelector('.sbCastActionRow[data-cast-zone="' + _compEscAttr(zone) + '"][data-cast-type="' + _compEscAttr(powerType) + '"] .swActionUseBtn:not([disabled])')
        || modal.querySelector('.compCastTriggerRow[data-comp-cast-zone="' + _compEscAttr(zone) + '"][data-comp-cast-type="' + _compEscAttr(powerType) + '"] .swActionUseBtn:not([disabled])');
      if (exact) return exact;
    }
    if (zone) {
      const byZone = modal.querySelector('.sbCastActionRow[data-cast-zone="' + _compEscAttr(zone) + '"] .swActionUseBtn:not([disabled])')
        || modal.querySelector('.compCastTriggerRow[data-comp-cast-zone="' + _compEscAttr(zone) + '"] .swActionUseBtn:not([disabled])');
      if (byZone) return byZone;
    }
    return modal.querySelector(".sbCastActionRow .swActionUseBtn:not([disabled])")
      || modal.querySelector("#compPlaySurfaceHost .swActionUseBtn:not([disabled])")
      || (typeof getElementById === "function" ? getElementById("companionModalTitle") : null);
  };

  const actorAdapter = {
    companionId: comp.id,
    trackReaction: true,
    getActor,
    update: (label, mutator) => mutate(label, mutator),
    undo: () => {
      if (typeof options.undo === "function") options.undo();
      else if (!isEphemeral) undo();
    },
    onAfterCast: () => {
      if (typeof options.onAfterCast === "function") options.onAfterCast();
      else runAfterChange();
    },
    onAfterEquipmentChange: () => {
      if (typeof options.onAfterEquipmentChange === "function") options.onAfterEquipmentChange();
      else runAfterChange();
    },
    onEndConcentration: (targetName = "") => endCompConcentration(targetName),
    onAfterUndo: () => {
      if (typeof options.onAfterUndo === "function") options.onAfterUndo();
      else runAfterChange();
    },
    getCloseFocusFallback
  };

  const hostAdapter = {
    surfaceId: "companion:" + comp.id,
    allowMutation: options.allowMutation !== false,
    allowStatOverride: Boolean(options.allowStatOverride),
    showTabs: options.showTabs !== false,
    showSkillsTab: options.showSkillsTab !== false,
    showAbilitiesTab: options.showAbilitiesTab !== false,
    showHealthControls: options.showHealthControls !== false,
    showActiveEffects: options.showActiveEffects !== false,
    showResources: options.showResources !== false,
    showRests: options.showRests !== false,
    showPortrait: options.showPortrait !== false,
    showIdentityHeader: options.showIdentityHeader !== false,
    compact: Boolean(options.compact),
    className: String(options.className || "compPlaySurface").trim(),
    getActor,
    mutate: (label, mutator) => {
      mutate(label, mutator);
      if (isEphemeral || typeof options.onAfterChange === "function") runAfterChange();
    },
    undo: (!isEphemeral || typeof options.undo === "function")
      ? () => {
          if (typeof options.undo === "function") options.undo();
          else if (!isEphemeral) undo();
          runAfterChange();
        }
      : null,
    onRest: kind => (kind === "short" ? shortRest() : longRest()),
    onCastPower: (zone, triggerEl, powerNameOrOpts, extraOpts = {}) => {
      if (powerNameOrOpts && typeof powerNameOrOpts === "object") {
        openCastChooser(zone, triggerEl, powerNameOrOpts.powerName || "", { ...powerNameOrOpts, actorAdapter });
      } else if (typeof powerNameOrOpts === "string" && powerNameOrOpts) {
        openCastChooser(zone, triggerEl, powerNameOrOpts, { ...extraOpts, actorAdapter });
      } else {
        openCastChooser(zone, triggerEl, "", { ...extraOpts, actorAdapter });
      }
    },
    onOpenEffects: typeof options.onOpenEffects === "function"
      ? options.onOpenEffects
      : ((triggerEl, ctxOpts = {}) => {
          const openActorEditor = () => {
            openConditionEditorForActor({
              trigger: triggerEl,
              getActor,
              mutate: (label, fn) => {
                mutate(label, fn);
                if (isEphemeral || typeof options.onAfterChange === "function") runAfterChange();
              },
              title: (comp.name || "Companion") + " · Active Effects",
              onClose: () => {
                if (isEphemeral || typeof options.onAfterChange === "function") runAfterChange();
              }
            });
          };
          if (typeof openConditionEditorForActor === "function") {
            openActorEditor();
          } else {
            ensureActiveEffectsLoaded().then(ok => {
              if (ok && typeof openConditionEditorForActor === "function") openActorEditor();
            });
          }
        }),
    onPortraitClick: typeof options.onPortraitClick === "function" ? options.onPortraitClick : null,
    onIdentityClick: typeof options.onIdentityClick === "function" ? options.onIdentityClick : null,
    onInspectRule: typeof options.onInspectRule === "function" ? options.onInspectRule : null,
    onAfterRender: typeof options.onAfterRender === "function" ? options.onAfterRender : null
  };

  return {
    companionId: comp.id,
    profile,
    session: comp,
    live,
    isEphemeral,
    getActor,
    mutate,
    endConcentration: endCompConcentration,
    shortRest,
    longRest,
    actorAdapter,
    hostAdapter
  };
}

function _compOpenCompanionRules(trigger = null) {
  const openSection = () => {
    if (typeof ensureSourcebooksLoaded !== "function") return Promise.resolve(false);
    return ensureSourcebooksLoaded().then(() => {
      const list = typeof SW5E_SOURCEBOOK_SECTIONS !== "undefined" && Array.isArray(SW5E_SOURCEBOOK_SECTIONS) ? SW5E_SOURCEBOOK_SECTIONS : [];
      const entry = list.find(e => e && e.id === "ec:customization:companions:overview-and-progression")
        || list.find(e => e && String(e.id || "").startsWith("ec:customization:companions:"));
      if (entry && typeof openSourcebookSection === "function") {
        openSourcebookSection(entry, { push: false, trigger: trigger || null });
        return true;
      }
      return false;
    });
  };
  const loadGs = (typeof openSourcebookSection === "function" && typeof ensureSourcebooksLoaded === "function")
    ? Promise.resolve()
    : (loadLazyScript("application/global-search.js"));
  return loadGs.then(() => openSection()).catch(() => false);
}

function _compBuildPortraitSlot(comp, opts = {}) {
  if (typeof resolveCompanionArtwork !== "function") return null;
  const readOnly = Boolean(opts?.readOnly);
  const compArt = resolveCompanionArtwork(comp);
  const artSlot = document.createElement("div");
  artSlot.id = "compRunnerArtwork";
  artSlot.className = "compRunnerArt";
  artSlot.dataset.companionId = String(comp.id || "");
  artSlot.dataset.portraitKey = JSON.stringify(comp.portrait || compArt?.src || "");
  const effectiveReadOnly = Boolean(readOnly || isActorBuildLocked(_compEphemeralOwner || undefined));
  artSlot.dataset.portraitReadOnly = effectiveReadOnly ? "true" : "false";
  const artVisual = (compArt && compArt.isPortraitConfigured)
    ? createPortraitElement(compArt, { variant: "companionSheet", decorative: true })
    : (compArt
        ? createArtworkFigure(compArt, {
            variant: "companionSheet",
            framed: !compArt.isFallback,
            onAllFailed: () => { artSlot.hidden = true; }
          })
        : null);
  if (artVisual) {
    if (effectiveReadOnly) {
      artSlot.append(artVisual);
    } else {
      const portraitBtn = document.createElement("button");
      portraitBtn.type = "button";
      portraitBtn.id = "compSheetPortraitBtn";
      portraitBtn.className = "pcPortraitTrigger compPortraitTrigger";
      portraitBtn.setAttribute("aria-haspopup", "dialog");
      portraitBtn.setAttribute("aria-label", "Customize " + (comp.name || "companion") + " portrait");
      portraitBtn.append(artVisual);
      portraitBtn.addEventListener("click", ev => {
        openPortraitModal(ev.currentTarget, { actorType: "companion", companionId: comp.id });
      });
      artSlot.append(portraitBtn);
    }
  } else {
    artSlot.hidden = true;
  }
  return artSlot;
}

function _compRenderSwitcher(container, companions, activeComp, profile, session) {
  const switcher = appendText(container, "div", "");
  switcher.id = "compSwitcher";
  switcher.className = "compSwitcher";
  switcher.setAttribute("role", "tablist");
  switcher.setAttribute("aria-label", "Attached companions");

  let activeSwitchTabId = "";
  for (const c of companions) {
    const cLive = computeCompanionLiveStats(c, profile, session);
    const isSel = c.id === activeComp.id;
    const tabId = "compSwitchTab_" + _compSafeId(c.id);
    if (isSel) activeSwitchTabId = tabId;
    const tab = appendText(switcher, "button", "");
    tab.type = "button";
    tab.id = tabId;
    tab.className = "compSwitchTab" + (isSel ? " is-selected" : "");
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(isSel));
    tab.setAttribute("aria-controls", "compRunner");
    tab.tabIndex = isSel ? 0 : -1;
    tab.dataset.companionId = c.id;
    if (typeof resolveCompanionArtwork === "function") {
      const tabArt = resolveCompanionArtwork(c);
      const tabVisual = (tabArt && tabArt.isPortraitConfigured)
        ? createPortraitElement(tabArt, { variant: "companionChip", decorative: true })
        : (tabArt
            ? createArtworkFigure(tabArt, { variant: "companionChip", decorative: true })
            : null);
      if (tabVisual) tab.append(tabVisual);
    }
    appendText(tab, "span", c.name).className = "compSwitchName";
    appendText(tab, "span", `${cLive.hp}/${cLive.effectiveMaxHp} HP`).className = "compSwitchHp";
    tab.addEventListener("click", () => {
      _compScalingSetupOpen = false;
      _activeCompanionId = c.id;
      _renderCompanionModal({ focusTabId: c.id });
    });
  }
  const selectSwitchTab = (tab) => {
    const nextId = tab?.dataset?.companionId;
    if (!nextId) return;
    _compScalingSetupOpen = false;
    _activeCompanionId = nextId;
    _renderCompanionModal({ focusTabId: nextId });
  };
  wireRovingKeyNav(switcher, {
    itemSelector: ".compSwitchTab",
    orientation: "horizontal",
    wrap: true,
    onSelect: selectSwitchTab
  });
  return { switcher, activeSwitchTabId };
}

function _renderCompanionModal(renderOpts = {}) {
  const dlg = getElementById("companionModal");
  const body = getElementById("companionModalBody");
  const titleEl = getElementById("companionModalTitle");
  const subEl = getElementById("companionModalSub");
  const statusEl = getElementById("companionFooterStatus");
  const modeBtn = getElementById("compModeSwitchBtn");
  const ephemeralOwner = (_compEphemeralOwner && typeof _compEphemeralOwner === "object") ? _compEphemeralOwner : null;
  const owner = ephemeralOwner || (app?.character && !app.character.profile?.isStatblock ? app.character : null);
  if (!dlg || !body || !owner) return;

  const { profile, session } = owner;
  const companions = Array.isArray(session?.companions) ? session.companions : [];
  const grants = ephemeralOwner ? [] : resolvePcCompanionGrants(profile, session);
  const pcLevel = Math.max(1, Number(profile?.level) || 1);
  const pcPb = Number(profile?.proficiency) || (Math.floor((pcLevel - 1) / 4) + 2);

  // Ensure valid active selection
  let activeComp = companions.find(c => c.id === _activeCompanionId) || null;
  if (!activeComp && companions.length) {
    activeComp = companions[0];
    _activeCompanionId = activeComp.id;
  } else if (!companions.length) {
    _activeCompanionId = "";
  }

  // Resolve effective mode: Play View when companions exist & mode === "play" (or build-locked / ephemeral playOnly), else Manage
  const isEphemeralPlayOnly = Boolean(ephemeralOwner && ephemeralOwner.playOnly !== false);
  const isBuildLocked = Boolean(isEphemeralPlayOnly || isActorBuildLocked(ephemeralOwner || undefined));
  const effectiveMode = (companions.length && (isBuildLocked || _compModalMode === "play")) ? "play" : "manage";
  dlg.dataset.companionMode = effectiveMode;
  dlg.dataset.companionEphemeral = ephemeralOwner ? "true" : "false";

  if (titleEl) {
    titleEl.textContent = (effectiveMode === "play" && activeComp)
      ? (activeComp.name || "Companion")
      : "Manage Companions";
  }
  if (subEl) {
    if (effectiveMode === "play" && activeComp) {
      subEl.textContent = `${_compKindDisplayLabel(activeComp.kind)} · ${profile?.name || "Character"} (Proficiency Bonus +${pcPb})`;
    } else {
      subEl.textContent = `${profile?.name || "Character"} · Level ${pcLevel} · Proficiency +${pcPb}`;
    }
  }
  if (modeBtn) {
    modeBtn.hidden = !companions.length || isBuildLocked;
    if (!modeBtn.hidden) {
      modeBtn.textContent = effectiveMode === "play" ? "Manage & Traits" : "← Play View";
      modeBtn.setAttribute("aria-label", effectiveMode === "play" ? "Switch to Manage & Traits view" : "Return to Companion Play View");
    }
  }
  if (statusEl) {
    statusEl.textContent = companions.length
      ? `${companions.length} companion${companions.length === 1 ? "" : "s"} attached`
      : "No companions attached yet";
  }
  const compUndoBtn = getElementById("compUndoBtn");
  if (compUndoBtn) {
    if (ephemeralOwner) {
      const canEphemeralUndo = typeof ephemeralOwner.undo === "function" && (typeof ephemeralOwner.canUndo !== "function" || Boolean(ephemeralOwner.canUndo()));
      compUndoBtn.disabled = !canEphemeralUndo;
      compUndoBtn.setAttribute("aria-label", "Undo");
    } else {
      const lastHist = Array.isArray(app?.history) && app.history.length ? app.history[app.history.length - 1] : null;
      compUndoBtn.disabled = !lastHist;
      if (lastHist) {
        compUndoBtn.setAttribute("aria-label", "Undo: " + lastHist.label);
      } else {
        compUndoBtn.setAttribute("aria-label", "Undo");
      }
    }
  }

  const prevFocus = dlg.open ? _captureCompanionModalFocus(body) : null;
  const prevScrollTop = (dlg.open && !renderOpts?.focusTabId) ? body.scrollTop : 0;

  // ── PLAY MODE: Dedicated Companion Play View Surface (renderPlayViewSurface() Reuse) ──
  if (effectiveMode === "play" && activeComp && typeof renderPlayViewSurface === "function") {
    let playShell = body.querySelector(":scope > .compPlayShell");
    let switcherSlot = playShell?.querySelector(":scope > .compPlaySwitcherSlot") || null;
    let runner = playShell?.querySelector(":scope > #compRunner") || null;
    let playHost = runner?.querySelector(":scope > #compPlaySurfaceHost") || null;
    let rulesFooter = playShell?.querySelector(":scope > .compPlayMetaBar") || null;

    if (!playShell || !switcherSlot || !runner || !playHost) {
      body.replaceChildren();
      playShell = appendText(body, "div", "");
      playShell.className = "compPlayShell";
      switcherSlot = appendText(playShell, "div", "");
      switcherSlot.className = "compPlaySwitcherSlot";
      runner = appendText(playShell, "div", "");
      runner.id = "compRunner";
      runner.className = "compRunner compRunnerPlay";
      runner.setAttribute("role", "tabpanel");
      playHost = appendText(runner, "div", "");
      playHost.id = "compPlaySurfaceHost";
      playHost.className = "compPlaySurfaceHost";
      rulesFooter = appendText(playShell, "div", "");
      rulesFooter.className = "compPlayMetaBar";
    }

    switcherSlot.replaceChildren();
    const { activeSwitchTabId } = _compRenderSwitcher(switcherSlot, companions, activeComp, profile, session);
    if (activeSwitchTabId) runner.setAttribute("aria-labelledby", activeSwitchTabId);
    else runner.removeAttribute("aria-labelledby");

    const comp = activeComp;
    const syn = createCompanionPlaySurfaceContext(comp, profile, session, {
      showPortrait: false,
      allowStatOverride: true,
      className: "compPlaySurface",
      hostMutate: ephemeralOwner && typeof ephemeralOwner.hostMutate === "function" ? ephemeralOwner.hostMutate : undefined,
      undo: ephemeralOwner && typeof ephemeralOwner.undo === "function" ? ephemeralOwner.undo : undefined,
      resolveOwner: ephemeralOwner ? () => ({ profile: ephemeralOwner.profile, session: ephemeralOwner.session }) : undefined,
      onAfterChange: ephemeralOwner ? () => {
        if (typeof ephemeralOwner.onAfterChange === "function") ephemeralOwner.onAfterChange();
        const m = getElementById("companionModal");
        if (m && m.open) _renderCompanionModal();
      } : undefined,
      onAfterRender: handle => {
        const hero = handle?.root?.querySelector(".dashboardFormHead") || null;
        if (!hero) return;
        const existingArt = hero.querySelector("#compRunnerArtwork");
        const desiredKey = JSON.stringify(comp.portrait || (typeof resolveCompanionArtwork === "function" ? resolveCompanionArtwork(comp)?.src : "") || "");
        const desiredReadOnly = ephemeralOwner ? "true" : "false";
        if (!existingArt || existingArt.dataset.companionId !== String(comp.id || "") || existingArt.dataset.portraitKey !== desiredKey || existingArt.dataset.portraitReadOnly !== desiredReadOnly) {
          existingArt?.remove();
          const newArt = _compBuildPortraitSlot(comp, { readOnly: Boolean(ephemeralOwner) });
          if (newArt) hero.prepend(newArt);
        }
      }
    });

    renderPlayViewSurface(playHost, syn.profile, syn.session, syn.hostAdapter);

    // Compact bottom rules link & scaling summary badge
    rulesFooter.replaceChildren();
    const live = syn.live;
    if (live?.hpScalingMode === "hitDie" && live.progression) {
      const prog = live.progression;
      const metaText = `Level ${prog.level} Follower · Hit Dice ${live.hitDiceNotation} · ${live.traitBudget?.selectedCount || 0}/${prog.totalTraits} traits`;
      appendText(rulesFooter, "span", metaText).className = "muted compPlayMetaNote";
    } else if (live?.scaleWithPc) {
      appendText(rulesFooter, "span", `Synced to PC (Proficiency Bonus ${companionSigned(live.effectivePb)})`).className = "muted compPlayMetaNote";
    }
    const rulesLink = appendText(rulesFooter, "button", "Expanded Content — Companions");
    rulesLink.type = "button";
    rulesLink.id = "compRulesLink";
    rulesLink.className = "ruleLink compRulesLink";
    rulesLink.setAttribute("aria-haspopup", "dialog");
    rulesLink.addEventListener("click", ev => _compOpenCompanionRules(ev.currentTarget));

    if (prevScrollTop > 0) body.scrollTop = prevScrollTop;
    if (dlg.open) {
      _restoreCompanionModalFocus(body, prevFocus, renderOpts);
    }
    return;
  }

  // ── MANAGE MODE: Attach Toolbar, Build Grants, Scaling & Setup, and Traits ──
  body.replaceChildren();
  if (isBuildLocked) {
    appendText(body, "p", "Companion management is locked on this demo sheet.").className = "muted";
    return;
  }
  // ── 1. Top Attach Toolbar ──
  const toolbar = appendText(body, "div", "");
  toolbar.className = "compAttachBar row wrap";

  const browseBtn = appendText(toolbar, "button", "Browse statblocks");
  browseBtn.type = "button";
  browseBtn.id = "compBrowseStatblocksBtn";
  const returnToCompanions = () => openCompanionsModal(_compOriginTrigger, { companionId: _activeCompanionId, preserveOrigin: true });
  browseBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    openStatblockBrowserShell(_compOriginTrigger, {
      actionLabel: "Attach companion",
      onSelect: sb => _compAttachFromStatblock(sb, { sourceType: "catalog" }),
      onCancel: returnToCompanions
    });
  });

  const newBtn = appendText(toolbar, "button", "New custom companion");
  newBtn.type = "button";
  newBtn.id = "compNewCustomBtn";
  newBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    openStatblockCreatorShell(_compOriginTrigger, {
      actionLabel: "Attach companion",
      onSave: sb => _compAttachFromStatblock(sb, { sourceType: "creator" }),
      onCancel: returnToCompanions
    });
  });

  const importBtn = appendText(toolbar, "button", "Import statblock");
  importBtn.type = "button";
  importBtn.id = "compImportStatblockBtn";
  importBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    openStatblockImportShell(_compOriginTrigger, {
      actionLabel: "Attach companion",
      onImport: sb => _compAttachFromStatblock(sb, { sourceType: "import" }),
      onCancel: returnToCompanions
    });
  });

  // ── 2. Build-Granted Companions (companionGrant effects[]) ──
  if (grants.length) {
    const grantsBox = appendText(body, "section", "");
    grantsBox.id = "compGrantsWrap";
    grantsBox.className = "compGrantsBox";
    appendText(grantsBox, "h3", "Granted by your build").className = "compGroupLabel";
    for (const grant of grants) {
      const alreadyCount = companions.filter(c => c.grantSource === grant.sourceName && c.kind === grant.kind).length;
      const gRow = appendText(grantsBox, "div", "");
      gRow.className = "item swActionRow compGrantRow";

      const lead = appendText(gRow, "div", "");
      lead.className = "compGrantLead";
      if (typeof resolveCompanionArtwork === "function") {
        const grantArt = resolveCompanionArtwork({ kind: grant.kind, name: grant.name });
        const grantFig = grantArt ? createArtworkFigure(grantArt, { variant: "companionGrant", decorative: true }) : null;
        if (grantFig) lead.append(grantFig);
      }
      const left = appendText(lead, "div", "");
      left.className = "rowStatic";
      const titleLine = appendText(left, "div", "");
      titleLine.className = "compGrantTitleLine";
      appendText(titleLine, "strong", grant.name);
      const grantSrcBadge = appendText(titleLine, "span", "");
      grantSrcBadge.className = "compKindBadge";
      if (resolveRuleElement(grant.sourceName, profile, session, { skipChain: true })) {
        grantSrcBadge.append(createRuleLink(grant.sourceName, grant.sourceName, { profile, session }));
      } else {
        grantSrcBadge.textContent = grant.sourceName;
      }
      if (grant.scalingNote) {
        appendText(left, "small", grant.scalingNote).className = "muted";
      }

      const right = appendText(gRow, "div", "");
      right.className = "rowActions swActionRight";
      gRow.dataset.grantSource = grant.sourceName || "";
      gRow.dataset.grantKind = grant.kind || "";
      const attachBtn = appendText(right, "button", alreadyCount ? "Attach another" : "Attach");
      attachBtn.type = "button";
      attachBtn.className = alreadyCount ? "" : "restPrimary";
      attachBtn.dataset.grantId = grant.id;
      attachBtn.dataset.grantSource = grant.sourceName || "";
      attachBtn.dataset.grantKind = grant.kind || "";
      attachBtn.addEventListener("click", () => {
        const tpl = buildCompanionTemplateFromGrant(grant, profile, session);
        _compAttachFromStatblock(tpl.statblock, {
          sourceType: "grant",
          kind: grant.kind,
          grantSource: grant.sourceName,
          grantScalingNote: grant.rawScalingNote,
          scaleWithPc: true,
          hpScalingMode: tpl.hpScalingMode,
          hitDieSize: tpl.hitDieSize,
          acMode: tpl.acMode,
          extraTraits: tpl.extraTraits,
          overPbPenalty: tpl.overPbPenalty || grant.overPbPenalty || null,
          bondRadius: tpl.bondRadius,
          telepathyRange: tpl.telepathyRange,
          hpPerPcLevel: tpl.hpPerPcLevel
        });
      });
    }
  }


  // ── 3. Attached Companion Switcher ──
  if (!companions.length) {
    const empty = appendText(body, "p", "Attach a companion from your build features above, browse the 458-entry Statblock Library, build a custom companion, or import a statblock.");
    empty.className = "muted compEmptyMsg";
    return;
  }

  const { activeSwitchTabId } = _compRenderSwitcher(body, companions, activeComp, profile, session);

  // ── 4. Active Companion Runner ──
  const comp = activeComp;
  const sb = comp.statblock || {};
  const syn = createCompanionPlaySurfaceContext(comp, profile, session);
  const live = syn.live;

  const runner = appendText(body, "div", "");
  runner.id = "compRunner";
  runner.className = "compRunner";
  runner.setAttribute("role", "tabpanel");
  if (activeSwitchTabId) runner.setAttribute("aria-labelledby", activeSwitchTabId);

  // 4a. Identity & actions header
  const head = appendText(runner, "div", "");
  head.className = "compRunnerHead";
  const identityWrap = appendText(head, "div", "");
  identityWrap.className = "compRunnerIdentity";
  const manageArtSlot = _compBuildPortraitSlot(comp, { readOnly: false });
  if (manageArtSlot) identityWrap.append(manageArtSlot);
  const idBlock = appendText(identityWrap, "div", "");
  idBlock.className = "compIdentityBlock";
  const nameLine = appendText(idBlock, "div", "");
  nameLine.className = "compNameLine";
  const compTitleH3 = appendText(nameLine, "h3", "");
  const compTitleTrig = appendText(compTitleH3, "button", comp.name);
  compTitleTrig.type = "button";
  compTitleTrig.id = "compIdentityTitleBtn";
  compTitleTrig.className = "headingTrigger";
  compTitleTrig.setAttribute("aria-haspopup", "dialog");
  compTitleTrig.setAttribute("aria-label", "Companion details");
  compTitleTrig.addEventListener("click", () => {
    const condImmNode = (Array.isArray(sb.conditionImmunities) && sb.conditionImmunities.length)
      ? renderSourceLinks(sb.conditionImmunities.map(ci => {
          const cap = String(ci || "").trim();
          const titled = cap ? cap.charAt(0).toUpperCase() + cap.slice(1) : "";
          return { label: cap, source: { kind: "condition", name: titled || cap } };
        }), { profile: syn.profile, session: syn.session, push: true })
      : "";
    const grantedByNode = (comp.grantSource)
      ? createRuleLink(comp.grantSource, comp.grantSource, { profile, session, push: true })
      : "";
    const infoFacts = [
      ["Challenge", sb.cr !== undefined ? `CR ${sb.cr} (${(sb.xp || 0).toLocaleString()} XP)` : ""],
      ["Proficiency Bonus", companionSigned(live.effectivePb) + (live.scaleWithPc ? " (Synced to PC)" : "")],
      ["Creature", [live.effectiveSize || sb.size, [sb.creatureType, sb.subtype ? `(${sb.subtype})` : ""].filter(Boolean).join(" "), sb.alignment].filter(Boolean).join(" · ")],
      ["Armor Class", String(live.effectiveAc) + (live.acSource ? ` (${live.acSource})` : "")],
      ["Hit Points", `${live.hp} / ${live.effectiveMaxHp} (${live.hpFormulaNote})`],
      ["Speed", live.effectiveSpeedText || sb.speed?.raw || "30 ft."],
      ["Senses", _compFormatMergedSenses(sb, live) || "—"],
      ["Languages", (sb.languages && sb.languages.length) ? sb.languages.join(", ") : "—"],
      ["Condition Immunities", condImmNode],
      ["Granted by", grantedByNode],
      ["Source", _compNormalizeSource(sb.source)]
    ].filter(([, v]) => Boolean(v));
    showInfo(comp.name, infoFacts, sb.notes || "", {
      readOnly: true,
      navKey: "statblock:" + normalizeName(comp.name),
      artwork: typeof resolveCompanionArtwork === "function" ? resolveCompanionArtwork(comp) : null,
      afterRender: body => {
        const infoSb = syn.profile?.statblock || sb;
        renderStatblockTraitsList(
          body,
          typeof withResolvedRangeTierTraits === "function" ? withResolvedRangeTierTraits(infoSb, syn.profile, syn.session) : infoSb,
          syn.profile,
          syn.session
        );
      }
    });
  });
  appendText(nameLine, "span", _compKindDisplayLabel(comp.kind)).className = "compKindBadge";
  const metaParts = [
    [live.effectiveSize || sb.size, [sb.creatureType, sb.subtype ? `(${sb.subtype})` : ""].filter(Boolean).join(" ")].filter(Boolean).join(" "),
    sb.cr !== undefined ? `CR ${sb.cr}` : "",
    _compNormalizeSource(sb.source)
  ].filter(Boolean);
  appendText(idBlock, "div", metaParts.join(" · ")).className = "muted compMetaLine";

  const headBtns = appendText(head, "div", "");
  headBtns.className = "row wrap compHeadBtns";

  const portraitCustomizeBtn = appendText(headBtns, "button", "Customize portrait");
  portraitCustomizeBtn.type = "button";
  portraitCustomizeBtn.id = "compCustomizePortraitBtn";
  portraitCustomizeBtn.setAttribute("aria-haspopup", "dialog");
  portraitCustomizeBtn.addEventListener("click", ev => {
    openPortraitModal(ev.currentTarget, { actorType: "companion", companionId: comp.id });
  });

  const editBtn = appendText(headBtns, "button", "Edit statblock");
  editBtn.type = "button";
  editBtn.id = "compEditStatblockBtn";
  editBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    openStatblockCreatorShell(_compOriginTrigger, {
      statblock: structuredClone(comp.statblock),
      actionLabel: "Save companion",
      onSave: updatedSb => {
        update("Updated companion: " + updatedSb.name, s => {
          updateCompanionInSession(s, comp.id, c => {
            const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
            c.statblock = updatedSb;
            c.name = updatedSb.name || c.name;
            const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
            syncCompanionHpForMaxHpChange(c, oldMax, newMax);
          });
        });
        openCompanionsModal(_compOriginTrigger, { companionId: comp.id, preserveOrigin: true });
      },
      onCancel: returnToCompanions
    });
  });

  const removeBtn = appendText(headBtns, "button", "Remove");
  removeBtn.type = "button";
  removeBtn.id = "compRemoveBtn";
  removeBtn.className = "dangerBtn";
  removeBtn.addEventListener("click", () => {
    const removedName = comp.name;
    update("Removed companion: " + removedName, s => {
      removeCompanionFromSession(s, comp.id);
    });
    _activeCompanionId = "";
    _renderCompanionModal();
  });

  // 4b. Automatic Nature-Driven Scaling Summary + 1-Click Rules Link (overrides tucked in Scaling & Setup)
  const scaleSummary = appendText(runner, "div", "");
  scaleSummary.id = "compScalingSummary";
  scaleSummary.className = "compScalingSummary";

  const summaryMain = appendText(scaleSummary, "div", "");
  summaryMain.className = "compScalingSummaryMain";

  if (live.hpScalingMode === "hitDie" && live.progression) {
    const prog = live.progression;
    const progBits = [
      `Level ${prog.level} Follower`,
      `Proficiency Bonus ${companionSigned(live.effectivePb)}`,
      `Hit Dice ${live.hitDiceNotation}`,
      `${prog.totalTraits} trait${prog.totalTraits === 1 ? "" : "s"} (${live.traitBudget?.selectedCount || 0} selected${prog.extraTraits ? `; ${prog.baseTraits} base + ${prog.extraTraits} bond` : ""})`,
      prog.hasCompanionFreedom ? "Companion Freedom (acts independently)" : "Direct with Bonus Action",
      `Bond ${prog.bondRadius} ft.`,
      `Shared Initiative`
    ];
    const progLine = appendText(summaryMain, "div", progBits.join(" · "));
    progLine.id = "compFollowerMeta";
    progLine.className = "compScalingSummaryLine";
  } else {
    const customBits = [
      live.scaleWithPc ? `Auto-scaled to PC (Proficiency Bonus ${companionSigned(live.effectivePb)})` : `Statblock base (Proficiency Bonus ${companionSigned(live.effectivePb)})`,
      ...(live.hpPerPcLevel > 0 ? [`+${live.hpPerPcLevel} HP/PC level`] : []),
      ...(live.scaleWithPc && live.acDelta ? [`AC ${companionSigned(live.acDelta)}`] : [])
    ];
    const customLine = appendText(summaryMain, "div", customBits.join(" · "));
    customLine.className = "compScalingSummaryLine";
  }

  if (live.traitBudget?.overBudget > 0) {
    const overTxt = `Over max traits (+${live.traitBudget.overBudget} over cap)` +
      (live.traitBudget.overPbPenaltyLabel ? ` · ${live.traitBudget.overPbPenaltyLabel}` : "");
    const penEl = appendText(summaryMain, "div", overTxt);
    penEl.id = "compOverPbPenalty";
    penEl.className = "compTraitOverCapBadge";
  } else if (live.traitBudget?.overPbPenaltyLabel) {
    const penEl = appendText(summaryMain, "div", `Legal over Proficiency Bonus tradeoff (+${live.traitBudget.overPbCount} trait${live.traitBudget.overPbCount === 1 ? "" : "s"}): ${live.traitBudget.overPbPenaltyLabel}`);
    penEl.id = "compOverPbPenalty";
    penEl.className = "compOverPbPenalty";
  }
  if (live.interpolatedScalingNote) {
    const noteSub = appendText(summaryMain, "div", live.interpolatedScalingNote);
    noteSub.className = "compScalingSubNote muted";
  }

  const rulesLink = appendText(scaleSummary, "button", "Expanded Content — Companions");
  rulesLink.type = "button";
  rulesLink.id = "compRulesLink";
  rulesLink.className = "ruleLink compRulesLink";
  rulesLink.setAttribute("aria-haspopup", "dialog");
  rulesLink.addEventListener("click", ev => _compOpenCompanionRules(ev.currentTarget));

  // Manual Scaling & Setup overrides (collapsed utility drawer, zero <details>)
  const setupDrawer = appendText(runner, "div", "");
  setupDrawer.id = "compScalingSetup";
  setupDrawer.className = "compScalingSetup";
  const setupSum = appendText(setupDrawer, "button", _compScalingSetupOpen ? "Scaling & Setup ▴" : "Scaling & Setup ▾");
  setupSum.type = "button";
  setupSum.id = "compScalingSetupBtn";
  setupSum.className = "compScalingSetupSummary";
  setupSum.setAttribute("aria-expanded", String(Boolean(_compScalingSetupOpen)));
  setupSum.setAttribute("aria-controls", "compScalingSetupBody");

  const scaleBar = appendText(setupDrawer, "div", "");
  scaleBar.id = "compScalingSetupBody";
  scaleBar.className = "compScalingSetupBody";
  scaleBar.hidden = !_compScalingSetupOpen;

  setupSum.addEventListener("click", () => {
    const nextOpen = scaleBar.hidden;
    _compScalingSetupOpen = nextOpen;
    scaleBar.hidden = !nextOpen;
    setupSum.setAttribute("aria-expanded", String(nextOpen));
    setupSum.textContent = nextOpen ? "Scaling & Setup ▴" : "Scaling & Setup ▾";
  });

  const setupGrid = appendText(scaleBar, "div", "");
  setupGrid.className = "compSetupGrid";

  // Row 1: Companion Nature (kind)
  const kindRow = appendText(setupGrid, "div", "");
  kindRow.className = "compSetupRow";
  appendText(kindRow, "span", "Nature").className = "compSetupLabel";
  const kindChips = appendText(kindRow, "div", "");
  kindChips.className = "compSetupChips";
  kindChips.setAttribute("role", "group");
  kindChips.setAttribute("aria-label", "Companion nature");
  const curKind = _compNormalizeKind(comp.kind) || "custom";
  const kindOptions = [
    { key: "beast", label: "Beast", defaultDie: 4 },
    { key: "droid", label: "Droid", defaultDie: 6 },
    { key: "humanoid", label: "Humanoid", defaultDie: 8 },
    { key: "tracker_droid", label: "Tracker Droid", defaultDie: 4 },
    { key: "turret", label: "Turret", defaultDie: 6 },
    { key: "custom", label: "Custom", defaultDie: 0 }
  ];
  for (const kOpt of kindOptions) {
    const kBtn = appendText(kindChips, "button", kOpt.label);
    kBtn.type = "button";
    kBtn.id = "compKindBtn_" + kOpt.key;
    kBtn.dataset.compKind = kOpt.key;
    const isKindSel = curKind === kOpt.key || (kOpt.key === "custom" && !["beast", "droid", "humanoid", "tracker_droid", "turret"].includes(curKind));
    kBtn.className = "pickerChip" + (isKindSel ? " is-selected" : "");
    kBtn.setAttribute("aria-pressed", String(isKindSel));
    kBtn.addEventListener("click", () => {
      if (isKindSel) return;
      update(`Set ${comp.name} nature to ${kOpt.label}`, s => {
        updateCompanionInSession(s, comp.id, c => {
          const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
          c.kind = kOpt.key;
          if (kOpt.defaultDie > 0 && (!c.hitDieSize || Number(c.hitDieSize) <= 0)) {
            c.hitDieSize = kOpt.defaultDie;
          }
          const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
          syncCompanionHpForMaxHpChange(c, oldMax, newMax);
        });
      });
      _renderCompanionModal();
    });
  }

  // Row 2: Proficiency & AC Scaling
  const pbRow = appendText(setupGrid, "div", "");
  pbRow.className = "compSetupRow";
  appendText(pbRow, "span", "Scaling").className = "compSetupLabel";
  const pbChips = appendText(pbRow, "div", "");
  pbChips.className = "compSetupChips";

  const syncPbBtn = appendText(pbChips, "button", `Sync PC Proficiency Bonus (${companionSigned(live.effectivePb)})`);
  syncPbBtn.type = "button";
  syncPbBtn.id = "compScalePbToggle";
  syncPbBtn.className = "pickerChip" + (comp.scaleWithPc ? " is-selected" : "");
  syncPbBtn.setAttribute("aria-pressed", String(Boolean(comp.scaleWithPc)));
  syncPbBtn.addEventListener("click", () => {
    update(`Toggled Proficiency Bonus scaling for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => {
        const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        c.scaleWithPc = !c.scaleWithPc;
        const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        syncCompanionHpForMaxHpChange(c, oldMax, newMax);
      });
    });
    _renderCompanionModal();
  });

  const scaleAcBtn = appendText(pbChips, "button", "Scale AC (+Proficiency Bonus)");
  scaleAcBtn.type = "button";
  scaleAcBtn.id = "compScaleAcToggle";
  const acFixedToPcInt = live.acMode === "pcIntelligence";
  scaleAcBtn.className = "pickerChip" + (!acFixedToPcInt && comp.scaleWithPc && comp.scaleAcWithPb ? " is-selected" : "");
  scaleAcBtn.setAttribute("aria-pressed", String(Boolean(!acFixedToPcInt && comp.scaleWithPc && comp.scaleAcWithPb)));
  scaleAcBtn.disabled = !comp.scaleWithPc || acFixedToPcInt;
  scaleAcBtn.addEventListener("click", () => {
    update(`Toggled AC scaling for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => { c.scaleAcWithPb = !c.scaleAcWithPb; });
    });
    _renderCompanionModal();
  });

  // Row 3: HP Scaling Mode (Follower Hit Dice vs Flat)
  const hpRow = appendText(setupGrid, "div", "");
  hpRow.className = "compSetupRow";
  appendText(hpRow, "span", "HP scaling").className = "compSetupLabel";
  const hpChips = appendText(hpRow, "div", "");
  hpChips.className = "compSetupChips";

  const isHitDieMode = live.hpScalingMode === "hitDie";
  const hpHitDieBtn = appendText(hpChips, "button", "Follower Hit Dice");
  hpHitDieBtn.type = "button";
  hpHitDieBtn.id = "compHpModeHitDieBtn";
  hpHitDieBtn.className = "pickerChip" + (isHitDieMode ? " is-selected" : "");
  hpHitDieBtn.setAttribute("aria-pressed", String(isHitDieMode));
  hpHitDieBtn.addEventListener("click", () => {
    if (isHitDieMode) return;
    update(`Set ${comp.name} HP scaling to Follower Hit Dice`, s => {
      updateCompanionInSession(s, comp.id, c => {
        const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        c.hpScalingMode = "hitDie";
        if (!c.hitDieSize || Number(c.hitDieSize) <= 0) c.hitDieSize = 6;
        const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        syncCompanionHpForMaxHpChange(c, oldMax, newMax);
      });
    });
    _renderCompanionModal();
  });

  const hpFlatBtn = appendText(hpChips, "button", "Flat + per level");
  hpFlatBtn.type = "button";
  hpFlatBtn.id = "compHpModeFlatBtn";
  hpFlatBtn.className = "pickerChip" + (!isHitDieMode ? " is-selected" : "");
  hpFlatBtn.setAttribute("aria-pressed", String(!isHitDieMode));
  hpFlatBtn.addEventListener("click", () => {
    if (!isHitDieMode) return;
    update(`Set ${comp.name} HP scaling to Flat`, s => {
      updateCompanionInSession(s, comp.id, c => {
        const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        c.hpScalingMode = "flat";
        const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
        syncCompanionHpForMaxHpChange(c, oldMax, newMax);
      });
    });
    _renderCompanionModal();
  });

  if (isHitDieMode) {
    const baseDie = Math.max(4, Math.min(12, Math.floor(Number(comp.hitDieSize) || 6)));
    const effDie = Math.max(4, Math.min(12, Math.floor(Number(live.hitDieSize) || baseDie)));
    const isHitDieStepped = effDie !== baseDie;
    for (const dSize of [4, 6, 8, 10, 12]) {
      const dBtn = appendText(hpChips, "button", `d${dSize}`);
      dBtn.type = "button";
      dBtn.id = `compHitDieBtn_${dSize}`;
      const isEffSel = effDie === dSize;
      dBtn.className = "pickerChip compDieChip" + (isEffSel ? " is-selected" : "");
      dBtn.setAttribute("aria-pressed", String(isEffSel));
      dBtn.dataset.baseDie = String(baseDie);
      dBtn.dataset.effectiveDie = String(effDie);
      dBtn.addEventListener("click", () => {
        if (isEffSel || baseDie === dSize) return;
        update(`Set ${comp.name} Hit Die to d${dSize}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
            c.hitDieSize = dSize;
            const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
            syncCompanionHpForMaxHpChange(c, oldMax, newMax);
          });
        });
        _renderCompanionModal();
      });
    }
    const hdLabel = isHitDieStepped
      ? `Hit Dice ${live.hitDiceNotation} (base d${baseDie})`
      : `Hit Dice ${live.hitDiceNotation}`;
    const hdBadge = appendText(hpChips, "span", hdLabel);
    hdBadge.className = "compKindBadge compHitDieBadge";
    hdBadge.id = "compHitDieBadge";
    hdBadge.dataset.baseDie = String(baseDie);
    hdBadge.dataset.effectiveDie = String(effDie);
  } else {
    const hpScaleWrap = appendText(hpChips, "label", "");
    hpScaleWrap.className = "compHpScaleField";
    appendText(hpScaleWrap, "span", "HP / PC level");
    const hpPerInput = document.createElement("input");
    hpPerInput.type = "number";
    hpPerInput.id = "compHpPerLevelInput";
    hpPerInput.min = "0";
    hpPerInput.max = "20";
    hpPerInput.value = String(comp.hpPerPcLevel || 0);
    hpPerInput.disabled = !comp.scaleWithPc;
    hpPerInput.addEventListener("change", () => {
      const nextVal = Math.max(0, Math.min(20, Math.floor(Number(hpPerInput.value) || 0)));
      update(`Updated HP scaling for ${comp.name}`, s => {
        updateCompanionInSession(s, comp.id, c => {
          const oldMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
          c.hpPerPcLevel = nextVal;
          const newMax = _compCurrentMaxHp(c, app.character.profile, s) || 1;
          syncCompanionHpForMaxHpChange(c, oldMax, newMax);
        });
      });
      _renderCompanionModal();
    });
    hpScaleWrap.append(hpPerInput);
  }

  // Row 4: AC Mode
  const acRow = appendText(setupGrid, "div", "");
  acRow.className = "compSetupRow";
  appendText(acRow, "span", "AC mode").className = "compSetupLabel";
  const acChips = appendText(acRow, "div", "");
  acChips.className = "compSetupChips";
  acChips.setAttribute("role", "group");
  acChips.setAttribute("aria-label", "Companion armor class mode");
  const curAcMode = (live.acMode === "pcIntelligence" || live.acMode === "unarmored") ? live.acMode : "statblock";
  const activeAcSource = String(live.acSource || "").trim();
  const acFormulaSuperseded = Boolean(live.acFormulaSuperseded && activeAcSource);
  for (const acOpt of [
    { key: "statblock", label: "Statblock AC" },
    { key: "unarmored", label: "Unarmored (10 + Dexterity)" },
    { key: "pcIntelligence", label: "Creator's Intelligence" }
  ]) {
    const aBtn = appendText(acChips, "button", acOpt.label);
    aBtn.type = "button";
    aBtn.id = "compAcModeBtn_" + acOpt.key;
    aBtn.dataset.acMode = acOpt.key;
    const isBaseMode = curAcMode === acOpt.key;
    const isAcActive = !acFormulaSuperseded && isBaseMode;
    aBtn.className = "pickerChip" + (isAcActive ? " is-selected" : "");
    aBtn.setAttribute("aria-pressed", String(isAcActive));
    aBtn.addEventListener("click", () => {
      if (isBaseMode) return;
      update(`Set ${comp.name} AC mode to ${acOpt.label}`, s => {
        updateCompanionInSession(s, comp.id, c => { c.acMode = acOpt.key; });
      });
      _renderCompanionModal();
    });
  }
  if (acFormulaSuperseded) {
    const fBtn = appendText(acChips, "button", activeAcSource);
    fBtn.type = "button";
    fBtn.id = "compAcModeBtn_formula";
    fBtn.dataset.acMode = "formula";
    fBtn.dataset.acSource = activeAcSource;
    fBtn.className = "pickerChip is-selected";
    fBtn.setAttribute("aria-pressed", "true");
    fBtn.addEventListener("click", ev => {
      const matchedTrait = resolveCompanionSelectedTraits(comp).find(t => _compNormName(t?.name) === _compNormName(activeAcSource));
      if (matchedTrait) {
        openRuleElement({ kind: "companionTrait", name: matchedTrait.name }, { trigger: ev.currentTarget, profile, session });
        return;
      }
      showMathPopover(
        ev.currentTarget,
        `${activeAcSource} (Active Armor Class)`,
        [
          ["Formula AC", String(live.bestAcFormulaVal)],
          ["Effective AC", String(live.effectiveAc)]
        ],
        "Active Armor Class formula supersedes the selected base AC mode. Select Creator's Intelligence or remove the granting trait or armor to change."
      );
    });
  }

  // Row 5: Bond Radius & Telepathy Range
  const rangeRow = appendText(setupGrid, "div", "");
  rangeRow.className = "compSetupRow";
  appendText(rangeRow, "span", "Bond & senses").className = "compSetupLabel";
  const rangeFields = appendText(rangeRow, "div", "");
  rangeFields.className = "compSetupChips";

  const bondWrap = appendText(rangeFields, "label", "");
  bondWrap.className = "compHpScaleField";
  appendText(bondWrap, "span", "Bond radius (ft.)");
  const bondInput = document.createElement("input");
  bondInput.type = "number";
  bondInput.id = "compBondRadiusInput";
  bondInput.min = "0";
  bondInput.max = "500";
  bondInput.step = "5";
  bondInput.value = String(Number(comp.bondRadius) || 0);
  bondInput.addEventListener("change", () => {
    const nextBond = Math.max(0, Math.min(500, Math.floor(Number(bondInput.value) || 0)));
    update(`Updated bond radius for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => { c.bondRadius = nextBond; });
    });
    _renderCompanionModal();
  });
  bondWrap.append(bondInput);

  const teleWrap = appendText(rangeFields, "label", "");
  teleWrap.className = "compHpScaleField";
  appendText(teleWrap, "span", "Telepathy (ft.)");
  const teleInput = document.createElement("input");
  teleInput.type = "number";
  teleInput.id = "compTelepathyRangeInput";
  teleInput.min = "0";
  teleInput.max = "500";
  teleInput.step = "5";
  teleInput.value = String(Number(comp.telepathyRange) || 0);
  teleInput.addEventListener("change", () => {
    const nextTele = Math.max(0, Math.min(500, Math.floor(Number(teleInput.value) || 0)));
    update(`Updated telepathy range for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => { c.telepathyRange = nextTele; });
    });
    _renderCompanionModal();
  });
  teleWrap.append(teleInput);

  const scaleReadout = [];
  if (live.pbDelta !== 0) scaleReadout.push(`Proficiency Bonus ${companionSigned(live.basePb)} → ${companionSigned(live.effectivePb)} (${companionSigned(live.pbDelta)})`);
  if (live.hpPerPcLevel > 0 || live.hpScalingMode === "hitDie") scaleReadout.push(live.hpFormulaNote);
  if (acFixedToPcInt) scaleReadout.push("Scale AC (+Proficiency Bonus) disabled: AC uses creator's Intelligence");
  else if (!comp.scaleWithPc) scaleReadout.push("Enable Sync PC Proficiency Bonus to scale AC or HP/level");
  if (scaleReadout.length) {
    appendText(scaleBar, "span", scaleReadout.join(" · ")).className = "muted compScaleReadout";
  }

  // 4f-ii. Unlocked & Selected Companion Traits (Legible at-a-glance cards + Click-to-Inspect Trait Picker, zero <details>)
  const canPickTraits = ["beast", "droid", "humanoid", "tracker_droid", "turret"].includes(comp.kind);
  if (live.traits.length || canPickTraits) {
    const traitsSec = appendText(runner, "section", "");
    traitsSec.id = "compTraitsSection";
    traitsSec.className = "compSection compTraitsSection";
    const traitsHead = appendText(traitsSec, "div", "");
    traitsHead.className = "compTraitsHead";
    appendText(traitsHead, "h4", `Traits (${live.traits.length})`).className = "compSectionTitle";
    if (canPickTraits && live.traitBudget) {
      const tb = live.traitBudget;
      const budgetControls = appendText(traitsHead, "div", "");
      budgetControls.className = "compTraitsHeadControls";
      const budgetLabel = tb.overBudget > 0
        ? `${tb.selectedCount} / ${tb.totalTraits} chosen · ${tb.overBudget} over cap`
        : (`${tb.selectedCount} / ${tb.totalTraits} chosen` + (tb.overPbPenaltyLabel ? ` · ${tb.overPbPenaltyLabel}` : ""));
      const budgetBadge = appendText(budgetControls, "span", budgetLabel);
      budgetBadge.id = "compTraitBudgetBadge";
      budgetBadge.className = "compTraitBudgetBadge" + (tb.overBudget > 0 ? " is-overcap" : (tb.overPbCount > 0 ? " is-attention" : ""));
      const chooseBtn = appendText(budgetControls, "button", tb.selectedCount ? "Manage traits" : "Choose traits");
      chooseBtn.type = "button";
      chooseBtn.id = "compChooseTraitsBtn";
      chooseBtn.className = "compChooseTraitsBtn";
      chooseBtn.setAttribute("aria-haspopup", "dialog");
      chooseBtn.addEventListener("click", ev => _openCompanionTraitPicker(comp.id, ev.currentTarget));
    }
    const traitsList = appendText(traitsSec, "div", "");
    traitsList.id = "compTraitsList";
    traitsList.className = "compTraitsList";

    const summarizeTraitTags = trait => {
      const effs = Array.isArray(trait?.effects) ? trait.effects : [];
      const tags = [];
      const seenT = new Set();
      const pushTag = (label, tone = "info") => {
        const k = label.toLowerCase();
        if (!label || seenT.has(k)) return;
        seenT.add(k);
        tags.push({ label, tone });
      };
      for (const ef of effs) {
        if (!ef || !ef.type) continue;
        if (ef.type === "acBonus" && Number.isFinite(Number(ef.value))) {
          pushTag(`AC ${companionSigned(ef.value)}`);
        } else if (ef.type === "hpMod" && Number.isFinite(Number(ef.flat))) {
          pushTag(`HP ${companionSigned(ef.flat)}`);
        } else if (ef.type === "attackDamageMod") {
          if (Number.isFinite(Number(ef.attackBonus)) && Number(ef.attackBonus) !== 0) pushTag(`Attacks ${companionSigned(ef.attackBonus)}`);
          if (Number.isFinite(Number(ef.damageBonus)) && Number(ef.damageBonus) !== 0) pushTag(`Damage ${companionSigned(ef.damageBonus)}`);
        } else if (ef.type === "saveMod") {
          if (ef.mode === "halfProficiency") pushTag("½ Proficiency Bonus non-proficient saves");
          else if (ef.mode === "bonus" && Number.isFinite(Number(ef.value))) pushTag(`Saves ${companionSigned(ef.value)}`);
          else if (ef.mode === "advantage") pushTag(ef.pillLabel || "Adv on saves");
          else if (ef.mode === "noDisadvantage") pushTag(ef.pillLabel || "No disadv on saves");
          else if (ef.mode === "disadvantage") pushTag(ef.pillLabel || "Disadv on saves", "attention");
        } else if (ef.type === "conditionalCheckMod") {
          if (ef.mode === "bonus" && Number.isFinite(Number(ef.value))) pushTag(`Skills ${companionSigned(ef.value)}`);
          else if (ef.mode === "advantage") pushTag(ef.pillLabel || (Array.isArray(ef.skills) && ef.skills.length === 1 ? `Adv ${ef.skills[0]}` : "Adv on checks"));
          else if (ef.mode === "disadvantage") pushTag(ef.pillLabel || (Array.isArray(ef.skills) && ef.skills.length === 1 ? `Disadv ${ef.skills[0]}` : "Disadv on checks"), "attention");
        } else if (ef.type === "speed") {
          if (Number.isFinite(Number(ef.multiplier)) && Number(ef.multiplier) > 1) pushTag(`${ef.multiplier}× speed`);
          else if (Number.isFinite(Number(ef.bonus)) && Number(ef.bonus) !== 0) pushTag(`Speed ${companionSigned(ef.bonus)} ft.`);
        } else if (ef.type === "critMod" && Number.isFinite(Number(ef.critMin))) {
          pushTag(`Crit ${ef.critMin}–20`);
        } else if (ef.type === "proficiency" && ef.target) {
          pushTag(`${ef.target} ${ef.kind === "armor" ? "armor proficiency" : "proficiency"}`);
        } else if (ef.type === "sense" && ef.kind) {
          const cap = ef.kind.charAt(0).toUpperCase() + ef.kind.slice(1);
          pushTag(ef.range ? `${cap} ${ef.range} ft.` : cap);
        } else if (ef.type === "castingRestriction" && ef.kind === "forceInsensitive") {
          pushTag("Force Insensitive", "attention");
        } else if (ef.type === "biologyRule" && ef.kind === "droid") {
          pushTag("Droid Systems");
        } else if (ef.type === "weaponRule" && ef.kind === "naturalWeapon") {
          pushTag("Natural Weapon");
        } else if (ef.type === "weaponRule" && ef.kind === "enhancedStrikes") {
          pushTag("Enhanced Strikes");
        } else if (ef.type === "rerollRule") {
          pushTag(formatCompanionRerollTagLabel(ef));
        } else if (ef.type === "zeroHpStopper") {
          pushTag("0 HP → 1 HP");
        } else if (ef.type === "defense" && ef.damageType) {
          pushTag(`${ef.kind === "immunity" ? "Immune" : "Resist"} ${ef.damageType}`);
        } else if (ef.type === "actionGrant" && ef.zone) {
          const zLbl = ef.zone === "bonus" ? "Bonus Action" : (ef.zone === "reaction" ? "Reaction" : (ef.zone === "action" ? "Action" : "Special"));
          pushTag(zLbl);
        }
      }
      return tags;
    };

    const subChoiceResults = evaluateCompanionTraitSubChoices(comp);
    const subChoiceByTraitId = new Map(subChoiceResults.map(sc => [sc.traitId, sc]));
    const renderedSubChoiceIds = new Set();

    for (const tEntry of live.traits) {
      const item = tEntry.item || {};
      const card = appendText(traitsList, "article", "");
      card.className = "compTraitCard";
      card.dataset.traitName = item.name || "";

      const tHead = appendText(card, "div", "");
      tHead.className = "compTraitHead";
      const trig = appendText(tHead, "button", item.name || "Trait");
      trig.type = "button";
      trig.className = "rowTrigger compTraitTrigger";
      trig.addEventListener("click", ev => _compOpenDetailModal(item.name || "Trait", item, "Trait", ev.currentTarget, { profile: syn.profile, session: syn.session }));

      const tags = summarizeTraitTags(item);
      const isSelectedTrait = Boolean(item._selectedTraitId);
      if (tags.length || isSelectedTrait) {
        const tagRow = appendText(tHead, "div", "");
        tagRow.className = "compTraitTags";
        if (isSelectedTrait) {
          const selSpan = appendText(tagRow, "span", "Chosen");
          selSpan.className = "compTraitTag is-chosen";
        }
        for (const tg of tags) {
          const span = appendText(tagRow, "span", tg.label);
          span.className = "compTraitTag" + (tg.tone === "attention" ? " is-attention" : "");
        }
        const subChoice = isSelectedTrait && !renderedSubChoiceIds.has(item._selectedTraitId)
          ? (subChoiceByTraitId.get(item._selectedTraitId) || null)
          : null;
        if (subChoice) {
          renderedSubChoiceIds.add(item._selectedTraitId);
          for (const pickedVal of subChoice.selectedChoices) {
            const cSpan = appendText(tagRow, "span", pickedVal);
            cSpan.className = "compTraitTag is-chosen";
          }
          if (subChoice.overCap > 0) {
            const ovSpan = appendText(tagRow, "span", `${subChoice.overCap} over cap`);
            ovSpan.className = "compTraitTag is-attention";
          } else if (subChoice.remaining > 0) {
            const remSpan = appendText(tagRow, "span", subChoice.remaining === 1 ? "Needs choice" : `${subChoice.remaining} choices needed`);
            remSpan.className = "compTraitTag is-attention";
          }
          const chBtn = appendText(tagRow, "button", subChoice.selectedChoices.length && subChoice.remaining === 0 && subChoice.overCap === 0 ? "Change choice" : "Choose");
          chBtn.type = "button";
          chBtn.className = "compTraitChoiceBtn";
          chBtn.dataset.traitChoiceId = item._selectedTraitId;
          chBtn.setAttribute("aria-haspopup", "dialog");
          chBtn.addEventListener("click", ev => {
            openCompanionTraitChoicePicker(comp.id, item._selectedTraitId, ev.currentTarget, {
              onComplete: () => _renderCompanionModal()
            });
          });
        }
        if (isSelectedTrait) {
          const rmBtn = document.createElement("button");
          rmBtn.type = "button";
          rmBtn.className = "compTraitRemoveBtn";
          rmBtn.dataset.removeTraitId = item._selectedTraitId;
          rmBtn.setAttribute("aria-label", `Remove ${item.name || "trait"}`);
          rmBtn.append(createDialogCloseIcon());
          tagRow.append(rmBtn);
          rmBtn.addEventListener("click", () => {
            const tName = item.name || "Trait";
            update(`Removed ${tName} from ${comp.name}`, s => {
              updateCompanionInSession(s, comp.id, c => {
                removeCompanionSelectedTrait(c, item._selectedTraitId, item._selectedInstanceIdx, app.character.profile, s);
              });
            });
            _renderCompanionModal();
          });
        }
      }

      if (item.text) {
        const cleanTxt = String(item.text).replace(/\*+/g, "").trim();
        const interpTxt = interpolateRuleTokens(cleanTxt, profile, session);
        const hasRangeTiers = Array.isArray(item.effects) && item.effects.some(e => Array.isArray(e?.rangeTiers) && e.rangeTiers.length > 0);
        if (hasRangeTiers && typeof resolveLevelScalingRangeTier !== "function" && typeof loadLazyScript === "function" && !window._sw5eCompRangeTierSheetLoading) {
          window._sw5eCompRangeTierSheetLoading = true;
          loadLazyScript("application/statblock-sheet.js").then(() => {
            window._sw5eCompRangeTierSheetLoading = false;
            const m = document.getElementById("companionModal");
            if (m && m.open) _renderCompanionModal();
          }).catch(() => { window._sw5eCompRangeTierSheetLoading = false; });
        }
        const tierInfo = typeof resolveLevelScalingRangeTier === "function"
          ? resolveLevelScalingRangeTier(item, { isCompanion: true, level: live.pcLevel }, comp)
          : null;
        const displayTxt = tierInfo?.distance ? `Current: ${tierInfo.distance} · ${interpTxt}` : interpTxt;
        appendText(card, "p", displayTxt).className = "compTraitText";
      }
    }
  }


  const invSec = appendText(body, "section", "");
  invSec.id = "compInventorySection";
  invSec.className = "compSection compTraitsSection";
  invSec.setAttribute("aria-label", "Companion Inventory");
  const invHead = appendText(invSec, "div", "");
  invHead.className = "compTraitsHead";
  appendText(invHead, "h3", "Inventory & Equipment").className = "compSectionTitle";
  const invC = appendText(invHead, "div", "");
  invC.className = "compTraitsHeadControls";
  const cEq = Array.isArray(comp.equipped) ? comp.equipped : [];
  const cProf = buildCompanionActorProfile(comp, profile, session);
  const hInfo = typeof resolveHandCapacity === "function" ? resolveHandCapacity(cProf, comp) : null;
  const hCap = hInfo ? hInfo.capacity : (typeof actorHandCapacity === "function" ? actorHandCapacity(cProf, comp) : 2);
  const hUsed = actorHandsUsed(cProf, comp);
  const hBypassed = Boolean(hInfo?.bypassed);
  const hOverridden = Boolean(hInfo?.overridden);
  const hB = appendText(invC, "span", hBypassed ? `${hUsed} hands (Bypassed)*` : `${hUsed} / ${hCap}${hOverridden ? "*" : ""} hands`);
  hB.id = "compHandCapacityBadge";
  hB.className = "compTraitBudgetBadge" + (hBypassed ? " is-adjusted" : (hUsed > hCap ? " is-overcap" : (hOverridden ? " is-adjusted" : "")));
  const addB = appendText(invC, "button", "+ Add Item");
  addB.type = "button";
  addB.id = "compAddItemBtn";
  addB.className = "compTraitChoiceBtn";
  addB.setAttribute("aria-haspopup", "dialog");
  addB.addEventListener("click", ev => openCompanionItemPicker(comp.id, ev.currentTarget));
  const mutInv = (lbl, fn) => {
    update(lbl, s => updateCompanionInSession(s, comp.id, c => {
      c.equipped = Array.isArray(c.equipped) ? c.equipped : [];
      fn(c);
    }));
    _renderCompanionModal();
  };
  if (!cEq.length) {
    appendText(invSec, "p", "No equipment or consumables carried. Add weapons, armor, medpacs, grenades, or gear.").className = "muted";
  } else {
    for (const eq of cEq) {
      if (!eq?.name) continue;
      const qty = Math.max(1, Number(eq.quantity !== undefined ? eq.quantity : eq.qty) || 1);
      const eqRule = typeof itemRule === "function" ? itemRule(eq.name, eq) : null;
      const eqGroup = equipmentGroup(eqRule);
      const isEq = Boolean(eqGroup || eq.weapon || eq.armor || eq.shield);
      const matchEq = x => (eq.id && x?.id === eq.id) || normalizeName(x?.name) === normalizeName(eq.name);
      const rw = appendText(invSec, "div", "");
      rw.className = "swAction";
      rw.dataset.compInvItemId = eq.id || eq.name;
      const { actions: rt } = createRuleElementRow(rw, {
        name: eq.name,
        summary: [eq.category || eqRule?.category, isEq ? (eq.equipped ? "Equipped" : "Carried") : "", qty > 1 ? "×" + qty : ""].filter(Boolean).join(" · "),
        details: ev => {
          openRuleElement({ kind: "equipment", name: eq.name }, { trigger: ev.currentTarget, profile, session });
        },
        rowClass: "swActionRow",
        actionsClass: "rowActions swActionRight",
        alwaysCreateActions: true
      });
      if (rt) {
        const st = appendText(rt, "span", "");
        st.className = "invQtyStepper";
        const mkQ = (t, a, d) => {
          const b = appendText(st, "button", t);
          b.type = "button";
          b.className = "invQtyBtn";
          b.setAttribute("aria-label", a);
          b.addEventListener("click", () => mutInv(`Adjusted ${eq.name} quantity on ${comp.name}`, c => {
            const f = c.equipped.find(matchEq);
            if (!f) return;
            const cur = Math.max(1, Number(f.quantity !== undefined ? f.quantity : f.qty) || 1);
            if (cur + d >= 1) {
              f.quantity = cur + d;
              normalizeEquipmentEntry(f);
            } else {
              c.equipped = c.equipped.filter(x => x !== f);
            }
          }));
        };
        mkQ("−", `Decrease ${eq.name} quantity`, -1);
        appendText(st, "span", String(qty)).className = "invQtyVal";
        mkQ("+", `Increase ${eq.name} quantity`, 1);
        if (isEq) {
          const eb = appendText(rt, "button", eq.equipped ? "Unequip" : "Equip");
          eb.type = "button";
          eb.className = "swActionUseBtn" + (eq.equipped ? " is-active" : "");
          eb.setAttribute("aria-pressed", String(Boolean(eq.equipped)));
          eb.addEventListener("click", () => {
            const nx = !eq.equipped;
            mutInv(`${nx ? "Equipped" : "Unequipped"} ${eq.name} on ${comp.name}`, c => {
              const f = c.equipped.find(matchEq);
              if (f) toggleCompanionEquipmentEntry(c, f, nx, eqRule);
            });
          });
        }
        const rb = document.createElement("button");
        rb.type = "button";
        rb.className = "compTraitRemoveBtn";
        rb.setAttribute("aria-label", `Remove ${eq.name || "item"}`);
        rb.append(createDialogCloseIcon());
        rt.append(rb);
        rb.addEventListener("click", () => mutInv(`Removed ${eq.name} from ${comp.name}`, c => {
          c.equipped = c.equipped.filter(x => !matchEq(x));
        }));
      }
    }
  }

  if (prevScrollTop > 0) body.scrollTop = prevScrollTop;
  if (dlg.open) {
    _restoreCompanionModalFocus(body, prevFocus, renderOpts);
  }
}

function toggleCompanionEquipmentEntry(comp, targetEntry, equip, rule = null) {
  if (!comp || !targetEntry) return { entry: null, unequippedNames: [] };
  if (!Array.isArray(comp.equipped)) comp.equipped = [];
  const resolvedRule = rule || (typeof itemRule === "function" ? itemRule(targetEntry.name, targetEntry) : null);
  if (equip) {
    if (typeof equipEquipmentEntry === "function") {
      return equipEquipmentEntry(comp, targetEntry, resolvedRule);
    }
    const group = equipmentGroup(resolvedRule);
    const singleActiveGroup = group === "armor" || group === "shield" || group === "focus";
    const unequippedNames = [];
    if (singleActiveGroup) {
      for (const other of comp.equipped) {
        if (!other || other === targetEntry || (targetEntry.id != null && other.id === targetEntry.id) || !other.equipped) continue;
        const otherRule = typeof itemRule === "function" ? itemRule(other.name, other) : null;
        if (equipmentGroup(otherRule) === group) {
          const prevOther = { equipped: other.equipped, equippedQty: other.equippedQty };
          other.equipped = false;
          other.equippedQty = 0;
          normalizeEquipmentEntry(other, prevOther);
          if (other.name) unequippedNames.push(other.name);
        }
      }
    }
    const prev = { equipped: targetEntry.equipped, equippedQty: targetEntry.equippedQty };
    targetEntry.equipped = true;
    targetEntry.equippedQty = singleActiveGroup ? 1 : Math.max(1, Number(targetEntry.equippedQty) || 1);
    normalizeEquipmentEntry(targetEntry, prev);
    return { entry: targetEntry, unequippedNames };
  }
  const prev = { equipped: targetEntry.equipped, equippedQty: targetEntry.equippedQty };
  targetEntry.equipped = false;
  targetEntry.equippedQty = 0;
  normalizeEquipmentEntry(targetEntry, prev);
  return { entry: targetEntry, unequippedNames: [] };
}

function _ensureCompanionTraitPickerModal() {
  let dlg = getElementById("compTraitPickerModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "compTraitPickerModal";
  dlg.className = "sheetDialog modalCatalog compTraitPickerModal";
  dlg.setAttribute("aria-labelledby", "compTraitPickerTitle");
  dlg.innerHTML = `
    <header class="top dialogHeader companionHeader">
      <div class="creatorTitleWrap">
        <h2 id="compTraitPickerTitle" tabindex="-1">Companion Traits</h2>
        <div id="compTraitPickerSub" class="muted creatorHeaderSub"></div>
      </div>
      <button type="button" id="closeCompTraitPicker" class="dialogClose" aria-label="Close Companion Traits picker"><svg class="dialogCloseIcon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M4 4L12 12M12 4L4 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    </header>
    <div id="compTraitPickerBudget" class="compTraitPickerBudget"></div>
    <div id="compTraitPickerPreview" class="compTraitPickerPreview" role="status" aria-live="polite"></div>
    <div id="compTraitPickerBody" class="dialogBody compTraitPickerBody"></div>
    <footer class="row wrap dialogFooter companionFooter">
      <span id="compTraitPickerFooterHint" class="muted">Click any trait to inspect its rules.</span>
      <div class="row wrap companionFooterActions">
        <button type="button" id="compTraitPickerDoneBtn" class="restPrimary">Done</button>
      </div>
    </footer>
  `;
  wireDialogDismissal(dlg, dlg.querySelector("#closeCompTraitPicker"));
  dlg.querySelector("#compTraitPickerDoneBtn").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => {
    const trig = dlg._trigger;
    const onCloseCb = typeof dlg._onClose === "function" ? dlg._onClose : null;
    dlg._trigger = null;
    dlg._onClose = null;
    if (onCloseCb) {
      try { onCloseCb(); } catch (_) {}
    }
    const fallback = getElementById("compChooseTraitsBtn") || getElementById("companionModalTitle");
    restoreDialogFocus(trig, fallback);
  });
  document.body.append(dlg);
  return dlg;
}

function _compFormatMergedSenses(sb, live) {
  const senseLabels = {
    darkvision: "Darkvision",
    enhancedDarkvision: "Enhanced Darkvision",
    blindsight: "Blindsight",
    blindsense: "Blindsense",
    tremorsense: "Tremorsense",
    truesight: "Truesight",
    telepathy: "Telepathy",
    senseInvisible: "Sense Invisible"
  };
  const labelToKind = new Map(Object.entries(senseLabels).map(([k, v]) => [v.toLowerCase(), k]));
  const senseRanges = new Map();
  const senseOrder = [];
  const otherParts = [];
  const seenOther = new Set();
  const recordSense = (kind, range) => {
    const r = Number(range) || 0;
    if (!senseRanges.has(kind)) senseOrder.push(kind);
    senseRanges.set(kind, Math.max(senseRanges.get(kind) || 0, r));
  };
  const sbSenses = sb?.senses && typeof sb.senses === "object" ? sb.senses : {};
  for (const kind of Object.keys(senseLabels)) {
    if (Number(sbSenses[kind]) > 0) recordSense(kind, Number(sbSenses[kind]));
  }
  const rawSenses = String(sbSenses.raw || "").trim();
  if (rawSenses) {
    for (const seg of rawSenses.split(",").map(s => s.trim()).filter(Boolean)) {
      const m = seg.match(/^(enhanced darkvision|darkvision|blindsight|blindsense|tremorsense|truesight|telepathy|sense invisible)(?:\s+(\d+)\s*ft\.?)?$/i);
      if (m) {
        const kind = labelToKind.get(m[1].toLowerCase());
        if (kind) {
          recordSense(kind, m[2] ? Number(m[2]) : 0);
          continue;
        }
      }
      const k = seg.toLowerCase();
      if (!seenOther.has(k)) {
        seenOther.add(k);
        otherParts.push(seg);
      }
    }
  }
  for (const sn of (Array.isArray(live?.effectSenses) ? live.effectSenses : [])) {
    if (!sn || !sn.kind) continue;
    const rng = Number(sn.range) || 0;
    if (senseRanges.has(sn.kind)) {
      const cur = senseRanges.get(sn.kind) || 0;
      if (sn.extend && rng > 0) {
        const addRng = Number(sn.extendRange) || rng;
        senseRanges.set(sn.kind, cur + addRng);
      } else if (rng > cur) {
        senseRanges.set(sn.kind, rng);
      }
    } else {
      recordSense(sn.kind, rng);
    }
  }
  const parts = [];
  for (const kind of senseOrder) {
    const lbl = senseLabels[kind] || kind;
    const rng = senseRanges.get(kind) || 0;
    parts.push(rng > 0 ? `${lbl} ${rng} ft.` : lbl);
  }
  parts.push(...otherParts);
  return parts.join(", ");
}

function _compRenderTraitPickerPreview(previewEl, comp, live, profile, session) {
  if (!previewEl || !comp || !live) return;
  previewEl.innerHTML = "";
  const baseCore = computeCompanionCoreStats({ ...comp, selectedTraits: [], selectedTraitSnapshots: {} }, profile, session);

  const addChip = (label, value, boosted = false, id = "") => {
    const chip = document.createElement("span");
    chip.className = "compTraitPreviewChip" + (boosted ? " is-boosted" : "");
    if (id) chip.id = id;
    const lbl = appendText(chip, "span", label);
    lbl.className = "compTraitPreviewLabel";
    const val = appendText(chip, "strong", value);
    val.className = "compTraitPreviewVal";
    previewEl.append(chip);
  };

  const acBoosted = Boolean(baseCore && live.effectiveAc !== baseCore.effectiveAc);
  addChip("AC", String(live.effectiveAc), acBoosted, "compPreviewAc");

  const hpVal = live.hpScalingMode === "hitDie" && live.hitDiceNotation
    ? `${live.hp}/${live.effectiveMaxHp} (${live.hitDiceNotation})`
    : `${live.hp}/${live.effectiveMaxHp}`;
  const hpBoosted = Boolean(baseCore && (live.effectiveMaxHp !== baseCore.effectiveMaxHp || live.hitDieSize !== baseCore.hpInfo?.hitDieSize));
  addChip("HP", hpVal, hpBoosted, "compPreviewHp");

  const sizeBoosted = Boolean(baseCore && live.effectiveSize !== baseCore.effectiveSize);
  addChip("Size", live.effectiveSize || "Medium", sizeBoosted, "compPreviewSize");

  const speedBoosted = Boolean(baseCore && live.effectiveSpeedText !== baseCore.effectiveSpeedText);
  addChip("Speed", live.effectiveSpeedText || "30 ft.", speedBoosted, "compPreviewSpeed");

  // Ability score boosts from selected traits
  const abShort = { Strength: "STR", Dexterity: "DEX", Constitution: "CON", Intelligence: "INT", Wisdom: "WIS", Charisma: "CHA" };
  const abChanged = [];
  if (baseCore && live.effectiveScores) {
    for (const ab of COMPANION_ABILITIES) {
      if (live.effectiveScores[ab] !== baseCore.effectiveScores?.[ab]) {
        abChanged.push(`${abShort[ab]} ${live.effectiveScores[ab]}`);
      }
    }
  }
  if (abChanged.length) {
    addChip("Abilities", abChanged.join(", "), true, "compPreviewAbilities");
  }

  // Senses (merged base + trait)
  const sensesTxt = _compFormatMergedSenses(comp.statblock, live);
  const baseSensesCount = Array.isArray(baseCore?.effectSenses) ? baseCore.effectSenses.length : 0;
  const curSensesCount = Array.isArray(live.effectSenses) ? live.effectSenses.length : 0;
  if (sensesTxt) {
    addChip("Senses", sensesTxt, curSensesCount > baseSensesCount, "compPreviewSenses");
  }

  // Defenses (resistances / immunities from trait effects)
  const defItems = [];
  const resList = Array.isArray(live.defEff?.resistances) ? live.defEff.resistances : [];
  const immList = Array.isArray(live.defEff?.immunities) ? live.defEff.immunities : [];
  const condImmList = Array.isArray(live.defEff?.conditionImmunities) ? live.defEff.conditionImmunities : [];
  const baseResCount = Array.isArray(baseCore?.defEff?.resistances) ? baseCore.defEff.resistances.length : 0;
  const baseImmCount = Array.isArray(baseCore?.defEff?.immunities) ? baseCore.defEff.immunities.length : 0;
  const baseCondImmCount = Array.isArray(baseCore?.defEff?.conditionImmunities) ? baseCore.defEff.conditionImmunities.length : 0;
  const fmtDef = r => {
    if (!r || typeof r === "string") return String(r || "");
    const dt = String(r.damageType || "").trim();
    const sf = (r.sourceFilter && r.sourceFilter !== "any") ? String(r.sourceFilter).trim() : "";
    const qual = r.condition ? String(r.condition).trim() : sf;
    return qual ? `${dt} (${qual})` : dt;
  };
  if (resList.length) defItems.push(`Resist: ${resList.map(fmtDef).join(", ")}`);
  if (immList.length) defItems.push(`Immune: ${immList.map(fmtDef).join(", ")}`);
  if (condImmList.length) defItems.push(`Cond Imm: ${condImmList.map(c => c.condition || c).join(", ")}`);
  if (defItems.length) {
    const defBoosted = (resList.length > baseResCount) || (immList.length > baseImmCount) || (condImmList.length > baseCondImmCount);
    addChip("Defenses", defItems.join(" · "), defBoosted, "compPreviewDefenses");
  }

  // Trait-granted actions count
  const traitActionCount = (Array.isArray(live.selectedTraits) ? live.selectedTraits : []).reduce((acc, tr) => {
    const cnt = (Array.isArray(tr?.effects) ? tr.effects : []).filter(ef => ef && ef.type === "actionGrant").length;
    return acc + cnt;
  }, 0);
  if (traitActionCount > 0) {
    addChip("Trait actions", `+${traitActionCount}`, true, "compPreviewActions");
  }
}

function _renderCompanionTraitPicker(compId) {
  const dlg = _ensureCompanionTraitPickerModal();
  const profile = app?.character?.profile;
  const session = app?.character?.session;
  const comp = (Array.isArray(session?.companions) ? session.companions : []).find(c => c && c.id === compId);
  if (!comp) {
    if (dlg.open) dlg.close();
    return;
  }
  const live = computeCompanionLiveStats(comp, profile, session);
  const kindLabel = _compKindDisplayLabel(comp.kind);
  const tb = live.traitBudget;

  getElementById("compTraitPickerTitle").textContent = `${kindLabel} Companion Traits`;
  getElementById("compTraitPickerSub").textContent = `${comp.name} · Expanded Content — Companions`;

  const budgetBar = getElementById("compTraitPickerBudget");
  budgetBar.innerHTML = "";
  const slotLine = appendText(
    budgetBar,
    "span",
    `Selected ${tb.selectedCount} / ${tb.totalTraits} trait${tb.totalTraits === 1 ? "" : "s"}` +
      (tb.extraTraits ? ` (${tb.baseTraits} base + ${tb.extraTraits} bond)` : "")
  );
  slotLine.className = "compTraitPickerSlots";
  if (tb.overBudget > 0) {
    const overEl = appendText(budgetBar, "span", `Over max by ${tb.overBudget} — remove ${tb.overBudget} trait${tb.overBudget === 1 ? "" : "s"}`);
    overEl.id = "compTraitPickerOverCap";
    overEl.className = "compTraitOverCapBadge";
  } else if (tb.baseRemaining > 0) {
    const remEl = appendText(budgetBar, "span", `${tb.baseRemaining} base trait${tb.baseRemaining === 1 ? "" : "s"} remaining`);
    remEl.id = "compTraitPickerRemaining";
    remEl.className = "compTraitBaseRemainingHint";
  }
  if (tb.overPbPenaltyLabel) {
    const labelPrefix = tb.overBudget > 0
      ? `Over Proficiency Bonus (+${tb.overPbCount})`
      : `Legal over Proficiency Bonus tradeoff (+${tb.overPbCount})`;
    const pen = appendText(budgetBar, "span", `${labelPrefix}: ${tb.overPbPenaltyLabel}`);
    pen.id = "compTraitPickerPenalty";
    pen.className = "compOverPbPenalty";
  } else if (tb.overPbPenalty && tb.extraTraits > 0) {
    const unitLbl = _formatCompanionOverPbPenaltyLabel(1, tb.overPbPenalty);
    if (unitLbl) {
      const hintEl = appendText(budgetBar, "span", `Optional over Proficiency Bonus bond slots (${tb.extraTraits}): ${unitLbl} each above Proficiency Bonus (${tb.pb})`);
      hintEl.id = "compTraitPickerTradeoffHint";
      hintEl.className = "muted compTraitPickerHint";
    }
  }

  _compRenderTraitPickerPreview(getElementById("compTraitPickerPreview"), comp, live, profile, session);

  const body = getElementById("compTraitPickerBody");
  const prevSearchEl = body.querySelector(".pickerSearch");
  const prevSearchQuery = prevSearchEl?.value || "";
  const prevActiveCat = body.querySelector('.pickerChip[aria-pressed="true"]')?.textContent || "";
  const prevListScroll = body.querySelector(".pickerList")?.scrollTop || 0;
  const prevInspectOpt = body.querySelector(".pickerRow.is-inspecting")?.dataset?.opt || "";
  const activeEl = typeof document !== "undefined" ? document.activeElement : null;
  let prevPickerFocus = null;
  if (dlg.open && activeEl && body.contains(activeEl)) {
    if (activeEl.dataset?.pickerAction) {
      prevPickerFocus = {
        kind: "action",
        action: activeEl.dataset.pickerAction,
        opt: activeEl.dataset?.opt || activeEl.closest(".pickerRow")?.dataset?.opt || ""
      };
    } else if (activeEl.classList.contains("pickerSelectBtn")) {
      prevPickerFocus = { kind: "select", opt: activeEl.dataset?.opt || activeEl.closest(".pickerRow")?.dataset?.opt || "" };
    } else if (activeEl.classList.contains("pickerOptionBtn")) {
      prevPickerFocus = { kind: "option", opt: activeEl.closest(".pickerRow")?.dataset?.opt || "" };
    } else if (activeEl.classList.contains("pickerSearch")) {
      prevPickerFocus = {
        kind: "search",
        selectionStart: typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : undefined,
        selectionEnd: typeof activeEl.selectionEnd === "number" ? activeEl.selectionEnd : undefined
      };
    } else if (activeEl.classList.contains("pickerChip")) {
      prevPickerFocus = { kind: "chip", text: activeEl.textContent || "" };
    }
  }
  body.innerHTML = "";

  const catalogTraits = typeof companionTraitsForKind === "function" ? companionTraitsForKind(comp.kind) : [];
  if (!catalogTraits.length) {
    appendText(body, "p", "No selectable Companion Traits catalog entries available for this nature.").className = "muted";
    return;
  }

  const selectedIds = Array.isArray(comp.selectedTraits) ? comp.selectedTraits : [];
  const countMap = new Map();
  for (const id of selectedIds) countMap.set(id, (countMap.get(id) || 0) + 1);

  const addTrait = (traitId) => {
    const tr = catalogTraits.find(x => x.id === traitId);
    if (!tr) return;
    const curCount = countMap.get(traitId) || 0;
    const maxAllowed = tr.repeatable ? (Number(tr.maxCount) || 99) : 1;
    if (curCount >= maxAllowed) return;
    const preCheck = checkCompanionTraitPrerequisite(tr, comp, live, app.character?.profile || null, app.character?.session || null);
    if (!preCheck.met) return;
    update(`Added ${tr.name} to ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => {
        addCompanionSelectedTrait(c, tr, app.character.profile, s);
      });
    });
    _renderCompanionModal();
    _renderCompanionTraitPicker(comp.id);
  };

  const removeTrait = (traitId) => {
    const tr = catalogTraits.find(x => x.id === traitId);
    if (!tr) return;
    const curCount = countMap.get(traitId) || 0;
    if (curCount <= 0) return;
    update(`Removed ${tr.name} from ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => {
        removeCompanionSelectedTrait(c, tr.id, -1, app.character.profile, s);
      });
    });
    _renderCompanionModal();
    _renderCompanionTraitPicker(comp.id);
  };

  const picker = createSearchablePicker({
    options: catalogTraits.map(tr => tr.id),
    selected: [...new Set(selectedIds)],
    multi: true,
    maxSelect: Infinity,
    placeholder: `Search ${kindLabel.toLowerCase()} traits`,
    addLabel: "Add",
    removeLabel: "Remove",
    getCount: id => countMap.get(id) || 0,
    canAdd: (id, cnt) => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return false;
      if (cnt <= 0) return true;
      return Boolean(tr.repeatable) && cnt < (Number(tr.maxCount) || 99);
    },
    getLabel: id => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return id;
      const cnt = countMap.get(id) || 0;
      return (tr.repeatable && cnt > 1) ? `${tr.name} (×${cnt})` : tr.name;
    },
    getCategory: id => catalogTraits.find(x => x.id === id)?.category || "General",
    getSummary: id => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return "";
      const pre = tr.prerequisiteText ? `Prereq: ${tr.prerequisiteText} · ` : "";
      return pre + (tr.summary || "");
    },
    getSearchText: id => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return id;
      return [tr.name, tr.category, tr.prerequisiteText || "", tr.summary, tr.text].join(" ");
    },
    getPreview: id => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return "";
      const pre = checkCompanionTraitPrerequisite(tr, comp, live, app.character?.profile || null, app.character?.session || null);
      const lines = [];
      lines.push(`${tr.category} · ${tr.source}`);
      if (tr.prerequisiteText) {
        lines.push(`Prerequisite: ${tr.prerequisiteText}${pre.met ? "" : ` — ${pre.reason}`}`);
      }
      if (tr.repeatable) {
        const cnt = countMap.get(id) || 0;
        lines.push(`Repeatable${tr.maxCount ? ` (max ${tr.maxCount})` : ""}${cnt ? ` · Currently chosen ×${cnt}` : ""}`);
      }
      lines.push(tr.text || tr.summary || "");
      return lines.join("\n");
    },
    isDisabled: id => {
      const tr = catalogTraits.find(x => x.id === id);
      if (!tr) return "Unavailable";
      const cnt = countMap.get(id) || 0;
      if (cnt > 0) return false;
      const pre = checkCompanionTraitPrerequisite(tr, comp, live, app.character?.profile || null, app.character?.session || null);
      if (!pre.met) return pre.reason;
      return false;
    },
    onAdd: id => addTrait(id),
    onRemove: id => removeTrait(id)
  });
  body.append(picker.element || picker);
  if (prevActiveCat && prevActiveCat !== "All") {
    const matchChip = [...body.querySelectorAll(".pickerChip")].find(c => c.textContent === prevActiveCat);
    if (matchChip) matchChip.click();
  }
  if (prevSearchQuery) {
    const nextSearch = body.querySelector(".pickerSearch");
    if (nextSearch) {
      nextSearch.value = prevSearchQuery;
      nextSearch.dispatchEvent(new Event("input"));
    }
  }
  if (prevInspectOpt) {
    const inspBtn = body.querySelector(`.pickerRow[data-opt="${_compEscAttr(prevInspectOpt)}"] .pickerOptionBtn`);
    if (inspBtn) inspBtn.click();
  }
  const nextList = body.querySelector(".pickerList");
  if (nextList && prevListScroll > 0) nextList.scrollTop = prevListScroll;
  if (prevPickerFocus) {
    if (prevPickerFocus.kind === "action" && prevPickerFocus.opt) {
      const esc = _compEscAttr(prevPickerFocus.opt);
      const actBtn = body.querySelector(`.pickerRow[data-opt="${esc}"] button[data-picker-action="${prevPickerFocus.action}"]`);
      const selBtn = body.querySelector(`.pickerSelectBtn[data-opt="${esc}"]`);
      const optBtn = body.querySelector(`.pickerRow[data-opt="${esc}"] .pickerOptionBtn`);
      _compFocusEl(actBtn) || _compFocusEl(selBtn) || _compFocusEl(optBtn) || _compFocusEl(body.querySelector(".pickerSearch"));
    } else if (prevPickerFocus.kind === "select" && prevPickerFocus.opt) {
      const esc = _compEscAttr(prevPickerFocus.opt);
      const selBtn = body.querySelector(`.pickerSelectBtn[data-opt="${esc}"]`);
      const optBtn = body.querySelector(`.pickerRow[data-opt="${esc}"] .pickerOptionBtn`);
      _compFocusEl(selBtn) || _compFocusEl(optBtn) || _compFocusEl(body.querySelector(".pickerSearch"));
    } else if (prevPickerFocus.kind === "option" && prevPickerFocus.opt) {
      const optBtn = body.querySelector(`.pickerRow[data-opt="${_compEscAttr(prevPickerFocus.opt)}"] .pickerOptionBtn`);
      _compFocusEl(optBtn) || _compFocusEl(body.querySelector(".pickerSearch"));
    } else if (prevPickerFocus.kind === "search") {
      _compFocusEl(body.querySelector(".pickerSearch"), {
        selectionStart: prevPickerFocus.selectionStart,
        selectionEnd: prevPickerFocus.selectionEnd
      });
    } else if (prevPickerFocus.kind === "chip") {
      const chip = [...body.querySelectorAll(".pickerChip")].find(c => c.textContent === prevPickerFocus.text);
      _compFocusEl(chip);
    }
  }
}

function openCompanionTraitPickerModal(compId, trigger = null, opts = {}) {
  if (isActorBuildLocked(_compEphemeralOwner || undefined)) return Promise.resolve();
  const dlg = _ensureCompanionTraitPickerModal();
  dlg._trigger = trigger || document.activeElement || null;
  dlg._onClose = typeof opts?.onClose === "function" ? opts.onClose : null;
  return ensureCompanionTraitsCatalog().then(() => {
    _renderCompanionTraitPicker(compId);
    if (!dlg.open) dlg.showModal();
    getElementById("compTraitPickerTitle")?.focus();
  });
}

function formatCompanionRerollTagLabel(ef) {
  if (!ef || typeof ef !== "object") return "Reroll";
  const custom = typeof ef.pillLabel === "string" ? ef.pillLabel.trim() : "";
  if (custom) return custom;
  const sc = String(ef.scope || "").trim().toLowerCase();
  if (sc === "skill") return "Skill Reroll";
  if (sc === "save") return "Save Reroll";
  if (sc === "tool") return "Tool Reroll";
  if (sc === "damage") return "Damage Reroll";
  if (sc === "power") {
    return String(ef.trigger || "").trim().toLowerCase() === "onheal"
      ? "Healing Reroll"
      : "Power Reroll";
  }
  if (sc === "check") return "Check Reroll";
  if (sc === "initiative") return "Initiative Reroll";
  if (sc === "d20") return "d20 Reroll";
  if (sc === "attack") return "Attack Reroll";
  return "Reroll";
}

function _openCompanionTraitPicker(compId, trigger = null, opts = {}) {
  return openCompanionTraitPickerModal(compId, trigger, opts);
}

function openCompanionTraitChoicePicker(compId, traitId, trigger = null, opts = {}) {
  if (isActorBuildLocked(_compEphemeralOwner || undefined)) return Promise.resolve();
  if (!app?.character || app.character.profile?.isStatblock) return Promise.resolve();
  const needAudit = typeof SW5E_ALL_TOOLS === "undefined" || typeof SW5E_LANGUAGES === "undefined";
  const loadAudit = needAudit
    ? loadLazyScript("application/character-audit.js").catch(() => {})
    : Promise.resolve();
  return Promise.all([ensureCompanionTraitsCatalog(), loadAudit]).then(() => {
    const { profile, session } = app.character;
    const comp = (Array.isArray(session?.companions) ? session.companions : []).find(c => c && c.id === compId);
    if (!comp) return;
    const subChoices = evaluateCompanionTraitSubChoices(comp);
    const sc = subChoices.find(s => s && s.traitId === traitId);
    if (!sc) return;

    const allSkills = Object.keys(SKILL_METADATA);
    const skillSet = new Set(allSkills);
    const allTools = typeof SW5E_ALL_TOOLS !== "undefined" && Array.isArray(SW5E_ALL_TOOLS) ? SW5E_ALL_TOOLS : [];
    const allLangs = typeof SW5E_LANGUAGES !== "undefined" && Array.isArray(SW5E_LANGUAGES) ? SW5E_LANGUAGES : [];
    const compKnownLangs = [
      ...(Array.isArray(comp.languages) ? comp.languages : []),
      ...subChoices
        .filter(other => other && other.traitId !== traitId && other.kind === "language")
        .flatMap(other => Array.isArray(other.selectedChoices) ? other.selectedChoices : [])
    ];
    const selectableLangs = resolveSelectableLanguages(null, null, sc.selectedChoices, { basePool: allLangs, extraKnown: compKnownLangs });

    let options = [];
    if (sc.kind === "skillOrTool") {
      options = [...new Set([...allSkills, ...allTools])];
    } else if (sc.kind === "language") {
      options = [...selectableLangs];
    } else if (sc.kind === "skill") {
      options = [...allSkills];
    } else if (sc.kind === "tool") {
      options = [...allTools];
    } else {
      options = [...new Set([...allSkills, ...allTools, ...selectableLangs])];
    }
    for (const existing of sc.selectedChoices) {
      if (existing && !options.includes(existing)) options.push(existing);
    }

    const { dialog, form, body, confirm } = createModalFrame(`${comp.name} · ${sc.traitName}`, trigger, { size: "reading" });
    dialog.id = "compTraitChoiceModal";
    confirm.textContent = "Save choices";

    let picked = [...sc.selectedChoices];
    const intro = appendText(
      body,
      "p",
      `Choose ${sc.requiredCount} ${sc.label.toLowerCase()}${sc.requiredCount === 1 ? "" : "s"} for ${comp.name}'s ${sc.traitName} trait.`
    );
    intro.className = "muted";

    const statusEl = appendText(body, "p", "");
    statusEl.id = "compTraitChoiceStatus";
    statusEl.className = "muted";
    const updateStatus = () => {
      const over = Math.max(0, picked.length - sc.requiredCount);
      statusEl.textContent = over > 0
        ? `Selected ${picked.length} of ${sc.requiredCount} — remove ${over} choice${over === 1 ? "" : "s"} to save`
        : (`Selected ${picked.length} of ${sc.requiredCount}` + (picked.length ? `: ${picked.join(", ")}` : ""));
      confirm.disabled = picked.length > sc.requiredCount;
    };
    updateStatus();

    const picker = createSearchablePicker({
      options,
      selected: [...picked],
      multi: true,
      maxSelect: sc.requiredCount,
      placeholder: sc.kind === "language" ? "Search languages" : "Search skills or tools",
      getCategory: opt => {
        if (sc.kind === "language") return "";
        return skillSet.has(opt) ? "Skills" : "Tools";
      },
      getSummary: opt => {
        if (skillSet.has(opt) && typeof SKILL_METADATA !== "undefined" && SKILL_METADATA[opt]) {
          const meta = SKILL_METADATA[opt];
          return `${meta.ability} · ${meta.summary}`;
        }
        if (sc.kind === "language") return "Language proficiency";
        return "Tool proficiency";
      },
      getPreview: opt => {
        if (skillSet.has(opt) && typeof SKILL_METADATA !== "undefined" && SKILL_METADATA[opt]) {
          const meta = SKILL_METADATA[opt];
          return `${opt} (${meta.ability})\n${meta.summary}`;
        }
        if (sc.kind === "language") return `${opt} — Language proficiency for ${comp.name}.`;
        return `${opt} — Tool proficiency for ${comp.name}.`;
      },
      onSelect: (_opt, nextSelected) => {
        picked = Array.isArray(nextSelected) ? nextSelected.filter(Boolean) : [];
        updateStatus();
      },
      profile,
      session
    });
    body.append(picker.element || picker);

    form.addEventListener("submit", ev => {
      ev.preventDefault();
      if (picked.length > sc.requiredCount) return;
      dialog.close();
      update(`Updated ${comp.name} · ${sc.traitName} choices`, s => {
        updateCompanionInSession(s, comp.id, c => {
          if (!c.traitChoices || typeof c.traitChoices !== "object") c.traitChoices = {};
          if (picked.length) c.traitChoices[traitId] = [...picked];
          else delete c.traitChoices[traitId];
        });
      });
      const compDlg = getElementById("companionModal");
      if (compDlg && compDlg.open) _renderCompanionModal();
      if (typeof opts?.onComplete === "function") opts.onComplete();
    });
    dialog.showModal();
    body.querySelector(".pickerSearch")?.focus();
  });
}

function openCompanionsModal(trigger = null, opts = {}) {
  if (opts?.ephemeralOwner && typeof opts.ephemeralOwner === "object") {
    _compEphemeralOwner = opts.ephemeralOwner;
  } else if (!opts?.preserveOrigin) {
    _compEphemeralOwner = null;
  }
  const ownerLocked = isActorBuildLocked(_compEphemeralOwner || undefined);
  if (!_compEphemeralOwner && (!app?.character || app.character.profile?.isStatblock)) return;
  const ownerCompanionsCheck = _compEphemeralOwner ? _compEphemeralOwner.session?.companions : app?.character?.session?.companions;
  if (ownerLocked && !(Array.isArray(ownerCompanionsCheck) && ownerCompanionsCheck.length)) return;
  const dlg = _ensureCompanionModal();
  if (opts?.preserveOrigin && _compOriginTrigger) {
    dlg._trigger = _compOriginTrigger;
  } else {
    const resolvedTrig = trigger || document.activeElement || null;
    dlg._trigger = resolvedTrig;
    _compOriginTrigger = resolvedTrig;
    _compOriginTriggerId = resolvedTrig?.id || "";
    _compOriginCompanionId = resolvedTrig?.dataset?.companionId || "";
    dlg._onClose = typeof opts?.onClose === "function" ? opts.onClose : null;
  }
  if (opts?.companionId) {
    _activeCompanionId = String(opts.companionId);
  }
  if (ownerLocked) {
    _compModalMode = "play";
  } else if (opts?.mode === "manage" || opts?.focusGrantSource || opts?.focusGrantKind) {
    _compModalMode = "manage";
  } else if (opts?.mode === "play") {
    _compModalMode = "play";
  } else if (!opts?.preserveOrigin) {
    _compModalMode = "play";
  }
  _renderCompanionModal();
  if (!dlg.open) dlg.showModal();
  const ownerCompanions = _compEphemeralOwner ? _compEphemeralOwner.session?.companions : app?.character?.session?.companions;
  const hasAnySelected = (Array.isArray(ownerCompanions) ? ownerCompanions : [])
    .some(c => Array.isArray(c?.selectedTraits) && c.selectedTraits.length > 0);
  if (hasAnySelected && typeof SW5E_COMPANION_TRAITS === "undefined") {
    ensureCompanionTraitsCatalog().then(() => {
      if (dlg.open) _renderCompanionModal();
    });
  }
  if (opts?.focusGrantSource || opts?.focusGrantKind) {
    const norm = s => (typeof normalizeName === "function" ? normalizeName(s) : String(s || "").trim().toLowerCase());
    const wantSrc = norm(opts.focusGrantSource || "");
    const wantKind = String(opts.focusGrantKind || "").trim().toLowerCase();
    const rows = [...dlg.querySelectorAll("#compGrantsWrap .compGrantRow")];
    const matchRow = rows.find(r =>
      (!wantSrc || norm(r.dataset.grantSource || "") === wantSrc) &&
      (!wantKind || String(r.dataset.grantKind || "").toLowerCase() === wantKind)
    ) || rows[0] || null;
    if (matchRow) {
      matchRow.classList.add("is-audit-focus");
      matchRow.scrollIntoView({ block: "nearest" });
      const attachBtn = matchRow.querySelector("button[data-grant-id]");
      if (attachBtn) {
        attachBtn.focus();
        return;
      }
    }
  }
  getElementById("companionModalTitle")?.focus();
}

async function openCompanionItemPicker(companionId, triggerEl = null) {
  if (isActorBuildLocked(_compEphemeralOwner || undefined)) return;
  try { await ensureLazyCatalogs(["equipment"]); } catch { /* ignore */ }
  const getLiveComp = () => (app.character?.session?.companions || []).find(c => c?.id === companionId) || null;
  const comp = getLiveComp();
  if (!comp) return;
  const cat = typeof SW5E_EQUIPMENT !== "undefined"
    ? (Array.isArray(SW5E_EQUIPMENT) ? SW5E_EQUIPMENT : Object.values(SW5E_EQUIPMENT || {}))
    : [];
  if (!cat.length) return;

  const { dialog, body, actions } = createModalFrame(`Add Item to ${comp.name}`, triggerEl, { size: "catalog" });
  dialog.id = "compItemPickerModal";
  const byN = new Map();
  for (const it of cat) {
    if (it?.name && !byN.has(it.name)) byN.set(it.name, it);
  }

  const picker = createSearchablePicker({
    options: [...byN.keys()].sort((a, b) => a.localeCompare(b)),
    placeholder: "Search weapons, armor, medpacs, grenades, gear",
    addLabel: "Add",
    removeLabel: "Remove",
    getCategory: n => byN.get(n)?.category || byN.get(n)?.type || "Gear",
    getSummary: n => {
      const it = byN.get(n);
      if (!it) return "";
      const parts = [];
      if (it.damage) parts.push(it.damage + (it.damageType ? " " + it.damageType : ""));
      if (it.ac) parts.push("AC " + it.ac);
      if (it.cost) parts.push(it.cost + " cr");
      if (!parts.length && it.description) parts.push(String(it.description).slice(0, 90));
      return parts.join(" · ");
    },
    getPreview: n => {
      const it = byN.get(n);
      if (!it) return "";
      const lines = [];
      if (it.category || it.type) lines.push(it.category || it.type);
      if (it.damage) lines.push("Damage: " + it.damage + (it.damageType ? " " + it.damageType : ""));
      if (Array.isArray(it.properties) && it.properties.length) lines.push("Properties: " + it.properties.join(", "));
      if (it.ac) lines.push("AC: " + it.ac);
      if (it.description) lines.push(String(it.description));
      return lines.join("\n");
    },
    getCount: n => {
      const live = getLiveComp();
      const ex = (live?.equipped || []).find(x => normalizeName(x?.name) === normalizeName(n));
      return ex ? Math.max(1, Number(ex.quantity !== undefined ? ex.quantity : ex.qty) || 1) : 0;
    },
    canAdd: () => true,
    onAdd: name => {
      const rec = byN.get(name);
      const live = getLiveComp();
      if (!rec || !live) return;
      update(`Added ${rec.name} to ${live.name}`, s => updateCompanionInSession(s, companionId, c => {
        c.equipped = Array.isArray(c.equipped) ? c.equipped : [];
        const ex = c.equipped.find(x => normalizeName(x?.name) === normalizeName(rec.name));
        if (ex) {
          ex.quantity = Math.max(1, Number(ex.quantity !== undefined ? ex.quantity : ex.qty) || 1) + 1;
          normalizeEquipmentEntry(ex);
        } else {
          const entry = {
            id: "comp_eq_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
            name: rec.name,
            category: rec.category || rec.type || "Adventuring Gear",
            quantity: 1,
            equipped: false
          };
          normalizeEquipmentEntry(entry);
          c.equipped.push(entry);
        }
      }));
      _renderCompanionModal();
      if (typeof picker.setValue === "function") picker.setValue([]);
    },
    onRemove: name => {
      const live = getLiveComp();
      if (!live) return;
      update(`Removed ${name} from ${live.name}`, s => updateCompanionInSession(s, companionId, c => {
        c.equipped = Array.isArray(c.equipped) ? c.equipped : [];
        const ex = c.equipped.find(x => normalizeName(x?.name) === normalizeName(name));
        if (!ex) return;
        const cur = Math.max(1, Number(ex.quantity !== undefined ? ex.quantity : ex.qty) || 1);
        if (cur > 1) {
          ex.quantity = cur - 1;
          normalizeEquipmentEntry(ex);
        } else {
          c.equipped = c.equipped.filter(x => x !== ex);
        }
      }));
      _renderCompanionModal();
      if (typeof picker.setValue === "function") picker.setValue([]);
    }
  });
  body.append(picker.element);
  const doneBtn = appendText(actions, "button", "Done");
  doneBtn.type = "button";
  doneBtn.className = "restPrimary";
  doneBtn.addEventListener("click", () => dialog.close());
  dialog.showModal();
}
