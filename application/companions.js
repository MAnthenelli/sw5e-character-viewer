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
  if (typeof normalizeCompanionKind === "function") return normalizeCompanionKind(rawKind);
  const s = String(rawKind || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!s) return "custom";
  if (s === "tracker_droid" || s === "trackerdroid" || (s.includes("tracker") && s.includes("droid"))) return "tracker_droid";
  if (s === "droid" || s.includes("droid")) return "droid";
  if (s === "turret" || s.includes("turret")) return "turret";
  if (s === "beast" || s.includes("beast")) return "beast";
  if (s === "humanoid" || s.includes("humanoid")) return "humanoid";
  return "custom";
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
    _compTraitsCatalogPromise = (typeof loadLazyScript === "function"
      ? loadLazyScript("catalogs/companion-traits.js")
      : Promise.resolve())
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
    ? (typeof isPrerequisitesDisabled === "function" && isPrerequisitesDisabled(ownerProfile, ownerSession))
    : (live && typeof live.ignorePrerequisites === "boolean"
        ? live.ignorePrerequisites
        : (companion && typeof companion.ignorePrerequisites === "boolean"
            ? companion.ignorePrerequisites
            : (typeof isPrerequisitesDisabled === "function" && isPrerequisitesDisabled(null, null))));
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
      ...(typeof resolveCompanionSelectedTraits === "function" ? resolveCompanionSelectedTraits(companion) : [])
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
  if (typeof computeCompanionCoreStats === "function") {
    const core = computeCompanionCoreStats(companion, profile, session);
    if (core && Number.isFinite(Number(core.effectiveMaxHp))) return Number(core.effectiveMaxHp);
  }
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
      const spec = typeof companionTraitSubChoiceSpec === "function" ? companionTraitSubChoiceSpec(tr) : null;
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
  if (typeof computeCompanionFollowerProgression === "function") {
    return computeCompanionFollowerProgression(level, opts);
  }
  const lvl = Math.max(1, Math.min(20, Math.floor(Number(level) || 1)));
  const pb = Math.floor((lvl - 1) / 4) + 2;
  const baseTraits = 2 + Math.floor((lvl - 1) / 4);
  const extraTraits = Math.max(0, Math.floor(Number(opts?.extraTraits) || 0));
  const totalTraits = baseTraits + extraTraits;
  const hasCompanionFreedom = lvl >= 10;
  return {
    level: lvl,
    pb,
    baseTraits,
    extraTraits,
    totalTraits,
    traitsOverPb: Math.max(0, totalTraits - pb),
    hasHelpful: lvl >= 2,
    hasCompanionClass: lvl >= 3,
    classFeatureCount: [3, 7, 11, 15, 18].filter(n => lvl >= n).length,
    asiCount: [4, 8, 12, 16, 19].filter(n => lvl >= n).length,
    expertiseCount: lvl >= 14 ? 2 : (lvl >= 6 ? 1 : 0),
    hasCompanionFreedom,
    hasFeat: lvl >= 10,
    hasCapstone: lvl >= 20,
    bondRadius: Number.isFinite(Number(opts?.bondRadius)) && Number(opts.bondRadius) > 0
      ? Number(opts.bondRadius)
      : (lvl >= 17 ? 60 : lvl >= 11 ? 30 : 10),
    actionEconomyMode: hasCompanionFreedom ? "independent" : "bonusActionDirected",
    actionEconomySummary: hasCompanionFreedom
      ? "Companion Freedom (L10+): acts independently without requiring your bonus action."
      : "Requires your bonus action to direct; otherwise can only take Dash, Dodge, Disengage, Guard, or Hide.",
    initiativeRule: "Both you and your companion roll initiative and act together on the lesser result."
  };
}

function _compComputeMaxHp(companion, profile = null, opts = {}) {
  if (typeof computeCompanionMaxHp === "function") {
    return computeCompanionMaxHp(companion, profile, opts);
  }
  const sb = companion?.statblock || {};
  const isPc = Boolean(profile && !profile.isStatblock);
  const scaleWithPc = Boolean(companion?.scaleWithPc && isPc);
  const pcLevel = isPc ? Math.max(1, Math.min(20, Math.floor(Number(profile.level) || 1))) : 1;
  const sm = (companion?.statModifiers && typeof companion.statModifiers === "object") ? companion.statModifiers : {};
  const manualHpMax = Number(sm.hpMax) || 0;
  if (companion?.hpScalingMode === "hitDie") {
    const dieSize = Math.max(4, Math.min(12, Math.floor(Number(companion.hitDieSize) || 6)));
    const effCon = Number.isFinite(opts?.effectiveCon)
      ? Number(opts.effectiveCon)
      : Math.max(1, (Number(sb.scores?.Constitution) || 10) + (Number(sm["ability:Constitution"]) || 0));
    const conMod = companionAbilityMod(effCon);
    const level = scaleWithPc ? pcLevel : 1;
    const avgPerLevel = Math.floor(dieSize / 2) + 1;
    const level1Hp = Math.max(1, dieSize + conMod);
    const perHigherLevel = Math.max(1, avgPerLevel + conMod);
    const higherLevels = Math.max(0, level - 1);
    const baseTotal = level1Hp + higherLevels * perHigherLevel;
    const maxHp = Math.max(1, baseTotal + manualHpMax);
    const conStr = conMod >= 0 ? `+ ${conMod}` : `\u2212 ${Math.abs(conMod)}`;
    const manualStr = manualHpMax ? (manualHpMax > 0 ? ` + ${manualHpMax}` : ` \u2212 ${Math.abs(manualHpMax)}`) : "";
    const formulaNote = higherLevels > 0
      ? `${level}d${dieSize}: (${dieSize} ${conStr}) + ${higherLevels} × (${avgPerLevel} ${conStr})${manualStr} = ${maxHp}`
      : `1d${dieSize}: ${dieSize} ${conStr}${manualStr} = ${maxHp}`;
    return { mode: "hitDie", maxHp, baseHp: baseTotal, hitDieSize: dieSize, level, conMod, avgPerLevel, level1Hp, perHigherLevel, manualHpMax, hitDiceNotation: `${level}d${dieSize}`, formulaNote };
  }
  const baseHp = Math.max(1, Number(sb.hp?.average) || 1);
  const hpPerPcLevel = scaleWithPc ? Math.max(0, Number(companion?.hpPerPcLevel) || 0) : 0;
  const maxHp = Math.max(1, baseHp + (hpPerPcLevel > 0 ? pcLevel * hpPerPcLevel : 0) + manualHpMax);
  const manualStr = manualHpMax ? (manualHpMax > 0 ? ` + ${manualHpMax}` : ` \u2212 ${Math.abs(manualHpMax)}`) : "";
  const formulaNote = hpPerPcLevel > 0
    ? `Base ${baseHp} + ${pcLevel} × ${hpPerPcLevel}${manualStr} = ${maxHp}`
    : (sb.hp?.formula ? `${baseHp} (${sb.hp.formula})${manualStr}` : `${maxHp} HP`);
  return { mode: "flat", maxHp, baseHp, hitDieSize: 0, level: pcLevel, conMod: 0, avgPerLevel: 0, level1Hp: baseHp, perHigherLevel: hpPerPcLevel, manualHpMax, hitDiceNotation: sb.hp?.formula || "", formulaNote };
}

function _compAdjustHitDamage(hit, modDelta) {
  if (!hit || !modDelta) return hit;
  const next = { ...hit };
  const baseAvg = Number(hit.average);
  if (Number.isFinite(baseAvg)) next.average = Math.max(1, baseAvg + modDelta);
  const f = String(hit.formula || "").trim();
  if (f) {
    const parsed = parseDiceFormula(f);
    if (parsed.count === 0) {
      parsed.bonus = Math.max(1, parsed.bonus + modDelta);
    } else {
      parsed.bonus += modDelta;
    }
    next.formula = formatDiceFormula(parsed);
  }
  return next;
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
  const sc = (profile && !profile.isStatblock && typeof effectiveScores === "function")
    ? effectiveScores(profile, session)
    : (profile?.scores || {});
  const pb = Number(profile?.proficiency) || (Math.floor(((Number(profile?.level) || 1) - 1) / 4) + 2);
  if (f === "halfCaMod" || f === "caMod") {
    const caAb = typeof scholarCriticalAnalysisAbility === "function"
      ? scholarCriticalAnalysisAbility(profile, session)
      : "Intelligence";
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
  if (typeof resolveCombatEffects !== "function") return [];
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
    const scalingNote = (noteWithChoice && typeof interpolateRuleTokens === "function")
      ? interpolateRuleTokens(noteWithChoice, profile, session)
      : noteWithChoice;
    const dedupeKey = `${sourceName.toLowerCase()}|${resolvedKind.toLowerCase()}|${name.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const interp = str => (str && typeof interpolateRuleTokens === "function")
      ? interpolateRuleTokens(String(str), profile, session)
      : String(str || "");
    let gateLevel = pcLevel;
    if (g.source?.kind === "archetype" && typeof classLevelOf === "function") {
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

function buildCompanionTemplateFromGrant(grant, profile, session) {
  const rawKind = _compNormalizeKind(grant?.kind || "custom");
  const pcLevel = Math.max(1, Math.min(20, Number(profile?.level) || 1));
  const pcPb = Number(profile?.proficiency) || (Math.floor((pcLevel - 1) / 4) + 2);
  const pcScores = (profile && !profile.isStatblock && typeof effectiveScores === "function")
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
      text: `${atkKind === "ranged" ? "Ranged" : "Melee"} Weapon Attack: ${companionSigned(toHit)} to hit, ${distLabel}, one target. Hit: ${avg} (${formula}) ${dmgType} damage.${extraText ? " " + extraText : ""}`,
      attack: {
        kind: atkKind,
        ability,
        toHit,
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
          text: "Does not need to eat or drink, does not require a tech focus to cast tech powers, cannot use force powers (Force Insensitive), and spends 3 hours in maintenance mode during a long rest (disadvantage on Perception).",
          effects: [
            {
              type: "biologyRule",
              kind: "droid",
              note: "Does not need to eat or drink; requires no tech focus; 3-hour Maintenance Mode during long rests."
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
              condition: "while in 3-hour maintenance mode during a long rest",
              pillLabel: "Disadv Perception (maintenance)"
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
          text: "Valid target of the tracker droid interface tech power. Does not need to eat or drink, requires no tech focus, cannot wear or integrate armor, cannot use force powers (Force Insensitive), and uses 3-hour Maintenance Mode during long rests.",
          effects: [
            {
              type: "biologyRule",
              kind: "droid",
              note: "Valid target of tracker droid interface; does not eat or drink; 3-hour Maintenance Mode during long rests."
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
              condition: "while in 3-hour maintenance mode during a long rest",
              pillLabel: "Disadv Perception (maintenance)"
            },
            {
              type: "contextualNote",
              surface: "defenses",
              title: "No Armor",
              text: "Cannot wear or integrate armor (AC 10 + Dexterity modifier)."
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

  const natureSpec = typeof companionNatureSpec === "function" ? companionNatureSpec(rawKind) : null;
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
  const tempRec = {
    kind,
    scaleWithPc,
    hpScalingMode,
    hitDieSize,
    hpPerPcLevel,
    statblock: sb,
    statModifiers: opts.statModifiers && typeof opts.statModifiers === "object" ? { ...opts.statModifiers } : {}
  };
  const initMaxHp = _compComputeMaxHp(tempRec, { level: pcLevel, isStatblock: false }).maxHp;

  const id = String(opts.id || "").trim() || ("comp-" + (typeof newID === "function" ? newID() : Date.now() + "-" + Math.random().toString(36).slice(2, 7)));
  return {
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
    hp: Number.isFinite(Number(opts.hp)) ? Math.max(0, Number(opts.hp)) : initMaxHp,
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
    concentration: String(opts.concentration || ""),
    notes: String(opts.notes || ""),
    portrait: typeof normalizePortraitConfig === "function"
      ? normalizePortraitConfig(opts.portrait)
      : { source: "auto", shape: "circle", zoom: 1, focalX: 50, focalY: 20, imageIndex: 0, presetId: "", artworkUrl: "", artworkLabel: "", customDataUrl: "" }
  };
}

function computeCompanionLiveStats(companion, profile = null, session = null) {
  if (!companion || typeof companion !== "object") return null;
  const sb = companion.statblock || {};
  const isPc = Boolean(profile && !profile.isStatblock);
  const core = typeof computeCompanionCoreStats === "function"
    ? computeCompanionCoreStats(companion, profile, session)
    : null;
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
  const mergedTraitsForEff = Array.isArray(effSynSb?.traits) ? effSynSb.traits : [];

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

  if (typeof resolveInitiativeEffects === "function") {
    const initEff = resolveInitiativeEffects(effSynProfile, effSynSession);
    if (Number.isFinite(Number(initEff?.bonus))) effectInitBonus += Number(initEff.bonus);
  }
  if (typeof resolveSaveEffects === "function") {
    for (const ab of COMPANION_ABILITIES) {
      const svEff = resolveSaveEffects(effSynProfile, effSynSession, ab);
      effectSaveBonus[ab] = Number(svEff?.bonus) || 0;
    }
  }
  if (typeof resolveCombatEffects === "function") {
    const cmbEff = resolveCombatEffects(effSynProfile, effSynSession);
    for (const am of (cmbEff?.attackDamageMods || [])) {
      if (!am) continue;
      const sc = String(am.scope || "all").toLowerCase();
      const atkB = Number.isFinite(Number(am.attackBonus)) ? Number(am.attackBonus) : 0;
      const dmgB = Number.isFinite(Number(am.damageBonus)) ? Number(am.damageBonus) : 0;
      if (sc === "all") { effectAttackAll += atkB; effectDamageAll += dmgB; }
      else if (sc === "melee") { effectAttackMelee += atkB; effectDamageMelee += dmgB; }
      else if (sc === "ranged") { effectAttackRanged += atkB; effectDamageRanged += dmgB; }
    }
  }
  for (const ef of (Array.isArray(allEff) ? allEff : [])) {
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
  if (typeof resolveResourceEffects === "function") {
    const rEff = resolveResourceEffects(effSynProfile, effSynSession);
    for (const p of (rEff?.pools || [])) {
      if (!p || !p.id) continue;
      const evalMax = typeof evaluateResourceMax === "function"
        ? evaluateResourceMax(p.max, effSynProfile, effectiveScoresMap, null, p.min)
        : Number(p.max);
      if (Number.isFinite(evalMax) && evalMax > 0) structuredPoolMap.set(p.id, { ...p, max: evalMax });
    }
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
        const atkAb = scaledAttack.ability && COMPANION_ABILITIES.includes(scaledAttack.ability) ? scaledAttack.ability : "";
        const atkAbDelta = atkAb ? (abModDelta[atkAb] || 0) : 0;
        const atkKind = String(scaledAttack.kind || "").toLowerCase();
        const effAtk = effectAttackAll + (atkKind === "melee" ? effectAttackMelee : (atkKind === "ranged" ? effectAttackRanged : 0));
        const effDmg = effectDamageAll + (atkKind === "melee" ? effectDamageMelee : (atkKind === "ranged" ? effectDamageRanged : 0));
        scaledAttack.baseToHit = Number(scaledAttack.toHit);
        scaledAttack.effectAttackBonus = effAtk;
        scaledAttack.effectDamageBonus = effDmg;
        scaledAttack.toHit = Number(scaledAttack.toHit) + pbDelta + atkAbDelta + effAtk;
        const totalDmgDelta = atkAbDelta + effDmg;
        if (totalDmgDelta && Array.isArray(scaledAttack.hits) && scaledAttack.hits.length) {
          scaledAttack.hits = scaledAttack.hits.map((h, hIdx) => hIdx === 0 ? _compAdjustHitDamage(h, totalDmgDelta) : h);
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

  // Apply selected trait weapon upgrades (Size dice, finesse, ranged natural weapon, reach)
  const rawActionsList = (Array.isArray(sb.actions) ? sb.actions : []).map(a => structuredClone(a));
  const selWeaponRules = [];
  for (const st of selectedTraitList) {
    for (const ef of (Array.isArray(st.effects) ? st.effects : [])) {
      if (ef?.type === "weaponRule") selWeaponRules.push(ef);
    }
  }
  const hasNatFinesse = selWeaponRules.some(w => w.kind === "naturalWeapon" && w.params?.finesse);
  const natRangedRule = selWeaponRules.find(w => w.kind === "naturalWeapon" && w.params?.ranged);
  const natReachRule = selWeaponRules.find(w => w.kind === "naturalWeapon" && w.params?.reach);
  const upgradeHitDie = (act, newDie) => {
    if (!act?.attack?.hits?.length || !newDie) return;
    const h0 = act.attack.hits[0];
    const parsed = parseDiceFormula(String(h0.formula || ""));
    const count = parsed.count > 0 ? parsed.count : 1;
    const terms = parsed.terms.length > 1
      ? [{ count, die: newDie }, ...parsed.terms.slice(1)]
      : [{ count, die: newDie }];
    const upgraded = { ...parsed, count, die: newDie, terms };
    const avgDice = Math.ceil(terms.reduce((sum, t) => sum + (t.count * (t.die + 1)) / 2, 0));
    h0.average = Math.max(1, avgDice + upgraded.bonus);
    h0.formula = formatDiceFormula(upgraded);
  };
  for (const act of rawActionsList) {
    const nm = String(act?.name || "").toLowerCase();
    if (naturalWeaponDieOverride && nm.includes("natural weapon")) {
      upgradeHitDie(act, naturalWeaponDieOverride);
    }
    if (shockprodDieOverride && nm.includes("shockprod")) {
      upgradeHitDie(act, shockprodDieOverride);
    }
    if (turretVibroDieOverride && nm.includes("vibroweapon")) {
      upgradeHitDie(act, turretVibroDieOverride);
    }
    if (turretBlasterDieOverride && nm.includes("blaster")) {
      upgradeHitDie(act, turretBlasterDieOverride);
    }
    if (hasNatFinesse && nm.includes("natural weapon") && act.attack) {
      const dexMod = companionAbilityMod(effectiveScoresMap.Dexterity);
      const strMod = companionAbilityMod(effectiveScoresMap.Strength);
      if (dexMod > strMod && act.attack.ability === "Strength") {
        act.attack.ability = "Dexterity";
        act.attack.toHit = (Number(act.attack.toHit) || 0) + (dexMod - strMod);
        if (Array.isArray(act.attack.hits) && act.attack.hits.length) {
          act.attack.hits[0] = _compAdjustHitDamage(act.attack.hits[0], dexMod - strMod);
        }
      }
    }
    if (natReachRule && nm.includes("natural weapon") && act.attack) {
      act.attack.reach = "10 ft.";
    }
  }
  if (natRangedRule) {
    const rName = natRangedRule.params?.name || "Natural Ranged Weapon";
    if (!rawActionsList.some(a => _compNormName(a?.name) === _compNormName(rName))) {
      const dexMod = companionAbilityMod(effectiveScoresMap.Dexterity);
      const die = shockprodDieOverride || naturalWeaponDieOverride || (companion.kind === "tracker_droid" ? 0 : 4);
      const dmgType = natRangedRule.params?.damageType || "kinetic";
      const rng = `${natRangedRule.params?.rangeNormal || 30}/${natRangedRule.params?.rangeLong || 90} ft.`;
      const hitObj = die > 0
        ? { average: Math.max(1, Math.floor(die / 2) + 1 + dexMod), formula: formatDiceFormula({ count: 1, die, bonus: dexMod }), damageType: dmgType }
        : { average: Math.max(1, 1 + dexMod), formula: formatDiceFormula({ count: 0, die: 0, bonus: Math.max(1, 1 + dexMod) }), damageType: dmgType };
      rawActionsList.push({
        name: rName,
        text: `Ranged Weapon Attack: ${companionSigned(dexMod + basePb)} to hit, range ${rng}, one target. Hit: ${hitObj.average} (${hitObj.formula}) ${dmgType} damage.`,
        attack: { kind: "ranged", ability: "Dexterity", toHit: dexMod + basePb, range: rng, hits: [hitObj] }
      });
    }
  }

  // Inject verbatim Follower L2 Helpful bonus action for Hit-Die SW5e companions if not already present
  const rawBonusActions = Array.isArray(sb.bonusActions) ? [...sb.bonusActions] : [];
  if (hpScalingMode === "hitDie" && progression.hasHelpful && !rawBonusActions.some(b => String(b?.name || "").toLowerCase() === "helpful")) {
    rawBonusActions.push({
      name: "Helpful",
      cadence: "unlimited",
      text: "Follower (2nd level): Your companion can take the Help action as a bonus action, but it can only help you in this way."
    });
  }

  let forceMax = 0;
  let techMax = 0;
  const casting = (Array.isArray(sb.casting) ? sb.casting : []).map(blk => {
    const pts = Number.isFinite(Number(blk.points)) && Number(blk.points) > 0 ? Number(blk.points) : 0;
    if (!blk.innate && pts > 0) {
      if (blk.kind === "tech") techMax = Math.max(techMax, pts);
      else forceMax = Math.max(forceMax, pts);
    }
    const castAb = blk.ability && COMPANION_ABILITIES.includes(blk.ability) ? blk.ability : "";
    const castAbDelta = castAb ? (abModDelta[castAb] || 0) : 0;
    return {
      ...blk,
      effectiveSaveDC: Number.isFinite(Number(blk.saveDC)) ? Number(blk.saveDC) + pbDelta + castAbDelta : null,
      effectiveAttackBonus: Number.isFinite(Number(blk.attackBonus)) ? Number(blk.attackBonus) + pbDelta + castAbDelta : null
    };
  });
  const forceUsed = Math.max(0, Math.min(forceMax, Number(companion.forceUsed) || 0));
  const techUsed = Math.max(0, Math.min(techMax, Number(companion.techUsed) || 0));
  const forceRemaining = Math.max(0, forceMax - forceUsed);
  const techRemaining = Math.max(0, techMax - techUsed);
  const concentration = canAct ? String(companion.concentration || "") : "";

  const rawNote = String(companion.grantScalingNote || "").trim();
  const interpolatedScalingNote = (rawNote && isPc && typeof interpolateRuleTokens === "function")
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
    defEff,
    baseAc,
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
    effectSenses,
    traitBudget,
    selectedTraits: selectedTraitList,
    ignorePrerequisites: typeof isPrerequisitesDisabled === "function" ? isPrerequisitesDisabled(profile, session) : false,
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
  return session.companions.length < before;
}

function _compEndConcentration(companion, targetName = "") {
  if (!companion) return;
  if (typeof endConcentration === "function") {
    endConcentration(companion, targetName);
  }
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
    if (curTemp > 0 && prevTempHpSource && typeof endTempHpBoundEffectsIfDepleted === "function") {
      endTempHpBoundEffectsIfDepleted(opts.synProfile || opts.profile || null, companion, prevTempHpSource, { reason: "expired", depletionKind: "depleted" });
    }
  }
  const rem = dmg - absorbed;
  const curHp = Math.min(maxHp, Math.max(0, Number(companion.hp) || 0));
  companion.hp = Math.max(0, curHp - rem);
  let triggeredStopper = null;
  if (curHp > 0 && companion.hp === 0 && typeof resolveZeroHpStoppers === "function") {
    const excessDamage = Math.max(0, rem - curHp);
    const killedOutright = maxHp > 0 && excessDamage >= maxHp;
    const syn = (opts.synProfile && opts.synSession)
      ? { profile: opts.synProfile, session: opts.synSession }
      : _compBuildSyntheticActor(companion, opts.profile || null, opts.session || null);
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
        if (typeof clearDurationBoundTempHpIfMatching === "function") clearDurationBoundTempHpIfMatching(companion, s.consumeEffect);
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
  if (typeof setSessionTempHp === "function") {
    setSessionTempHp(companion, val, opts);
    return;
  }
  if (val > Math.max(0, Number(companion.temp) || 0)) {
    companion.temp = val;
    companion.tempSource = String(opts?.name || opts?.effectName || "").trim();
    companion.tempHpSource = null;
  }
}

function toggleCompanionCondition(companion, condName) {
  if (!companion || !condName) return;
  if (!Array.isArray(companion.conditions)) companion.conditions = [];
  const idx = companion.conditions.indexOf(condName);
  if (idx >= 0) companion.conditions.splice(idx, 1);
  else {
    companion.conditions.push(condName);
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

function _compSafeId(id) {
  return String(id || "").replace(/[^a-zA-Z0-9_-]/g, "_");
}

function _compEscAttr(val) {
  return typeof escapeCssAttrValue === "function"
    ? escapeCssAttrValue(val)
    : String(val ?? "").replace(/["\\]/g, "\\$&");
}

function _compFocusEl(el, opts = {}) {
  if (typeof focusVisibleElement === "function") return focusVisibleElement(el, opts);
  if (!el || !el.isConnected || el.disabled || el.hidden || typeof el.focus !== "function") return false;
  try { el.focus({ preventScroll: opts.preventScroll !== false }); return true; } catch { return false; }
}

function _captureCompanionModalFocus(body) {
  const active = typeof document !== "undefined" ? document.activeElement : null;
  if (!body || !active || !body.contains(active)) return null;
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
    const atkStats = (profile && typeof computeStatblockAttackStats === "function")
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
  if (!parts.length && typeof formatStatblockTraitSummary === "function") {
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
  if (typeof showInfo !== "function" || !item) return;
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
  if (rKind && typeof formatReactionKindTiming === "function") {
    facts.push(["Timing", formatReactionKindTiming(rKind)]);
  }
  const rechMin = Number(actionGrant?.rechargeMin || item.rechargeMin) || 0;
  const cad = actionGrant?.cadence || item.cadence || "";
  if (rechMin) facts.push(["Recharge", `Roll d6 at start of turn; recharges on ${rechMin}–6`]);
  else if (cad && cad !== "unlimited") {
    const cLbl = typeof formatCadenceLabel === "function" ? formatCadenceLabel(cad, rechMin) : cad;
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
    const atkStats = (synProfile && typeof computeStatblockAttackStats === "function")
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
  if (condRules.length && typeof renderConditionRuleLinks === "function") {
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
  if (sbObj?.name && typeof createRuleLink === "function") {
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
      <button type="button" id="closeCompanionModal" class="dialogClose" aria-label="Close companions panel">×</button>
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

  if (typeof wireDialogDismissal === "function") {
    wireDialogDismissal(dlg, getElementById("closeCompanionModal"));
  }
  getElementById("compUndoBtn")?.addEventListener("click", () => {
    if (typeof undo === "function") undo();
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
      if (onCloseCb) {
        try { onCloseCb(); } catch (_) {}
      }
      const fallbackEl =
        (fallbackId ? getElementById(fallbackId) : null) ||
        (fallbackCompId ? document.querySelector(`#companionBar .compBarChip[data-companion-id="${_compEscAttr(fallbackCompId)}"]`) : null) ||
        getElementById("openCompanionBarBtn") ||
        getElementById("sheetMenuBtn");
      if (typeof restoreDialogFocus === "function") {
        restoreDialogFocus(trig, fallbackEl);
      } else {
        _compFocusEl(trig) || _compFocusEl(fallbackEl);
      }
    }
  });
  return dlg;
}

function _compAttachFromStatblock(sb, opts = {}) {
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
    pcLevel
  });
  _activeCompanionId = rec.id;
  update("Attached companion: " + rec.name, s => {
    attachCompanionToSession(s, rec);
  });
  openCompanionsModal(_compOriginTrigger, { companionId: rec.id, preserveOrigin: true });
}

function _compRenderActionSection(parent, heading, entries, comp, live, opts = {}) {
  const castTriggers = Array.isArray(opts.castTriggers) ? opts.castTriggers : [];
  if (!entries.length && !castTriggers.length) return;
  const sec = appendText(parent, "section", "");
  sec.className = "compSection";
  const h4 = appendText(sec, "h4", "");
  h4.className = "compSectionTitle";
  if (typeof opts.onHeadingClick === "function") {
    const hBtn = appendText(h4, "button", heading);
    hBtn.type = "button";
    hBtn.className = "headingTrigger";
    hBtn.setAttribute("aria-haspopup", "dialog");
    hBtn.setAttribute("aria-label", opts.headingAriaLabel || (heading + " rules"));
    hBtn.addEventListener("click", ev => opts.onHeadingClick(ev.currentTarget));
  } else {
    h4.textContent = heading;
  }

  const isReaction = Boolean(opts.isReaction);

  for (const entry of entries) {
    const item = entry.item || {};
    const hasInteractive = Boolean(entry.isRecharge || entry.limMax > 0 || entry.toggleEffect || (entry.resourceId && entry.resMax > 0) || isReaction);

    const displayTitle = isReaction && !(item.name && /reaction/i.test(item.name)) ? `${item.name} (Reaction)` : item.name;
    const summary = _compFormatActionSummary(entry, opts.synProfile || null, opts.synSession || null);
    const hasAttackMath = Boolean(
      entry.scaledAttack &&
      (Number.isFinite(Number(entry.scaledAttack.toHit)) || (Array.isArray(entry.scaledAttack.hits) && entry.scaledAttack.hits.length)) &&
      typeof showStatblockAttackMathPopover === "function"
    );
    const onSummaryClick = hasAttackMath
      ? ev => showStatblockAttackMathPopover(ev.currentTarget, displayTitle, { ...item, attack: entry.scaledAttack }, {
          profile: opts.synProfile || null,
          session: opts.synSession || null,
          attackStats: (opts.synProfile && typeof computeStatblockAttackStats === "function")
            ? computeStatblockAttackStats({ ...item, attack: entry.scaledAttack }, opts.synProfile, opts.synSession)
            : null,
          baseToHit: entry.scaledAttack.baseToHit,
          pbDelta: live.pbDelta,
          basePb: live.basePb,
          effectivePb: live.effectivePb,
          onFullRules: () => _compOpenDetailModal(displayTitle, item, heading, ev.currentTarget, { profile: opts.synProfile, session: opts.synSession, scaledAttack: entry.scaledAttack })
        })
      : null;

    const wrap = appendText(sec, "div", "");
    wrap.className = "swAction compActionRow";
    wrap.dataset.compActionKey = entry.key;
    const { actions: right } = createRuleElementRow(wrap, {
      name: displayTitle,
      summary: summary || "",
      details: ev => _compOpenDetailModal(displayTitle, item, heading, ev.currentTarget, { profile: opts.synProfile, session: opts.synSession, scaledAttack: entry.scaledAttack }),
      onSummaryClick,
      summaryTitle: "View attack & damage formula",
      rowClass: "swActionRow",
      actionsClass: "rowActions swActionRight",
      alwaysCreateActions: hasInteractive
    });

    if (hasInteractive && right) {
      if (entry.isRecharge) {
        if (!entry.rechargeSpent) {
          const useBtn = appendText(right, "button", "Use");
          useBtn.type = "button";
          useBtn.className = "swActionUseBtn";
          useBtn.dataset.compActionKey = entry.key;
          useBtn.dataset.compActionRole = "use";
          useBtn.disabled = !live.canAct;
          if (!live.canAct) useBtn.title = live.incapacitatedReason || "Cannot act right now";
          useBtn.addEventListener("click", () => {
            update(`Used ${comp.name}: ${item.name}`, s => {
              updateCompanionInSession(s, comp.id, c => spendCompanionRecharge(c, entry.key));
            });
            _renderCompanionModal();
          });
        } else {
          const rMin = entry.rechargeMin || item.rechargeMin || 5;
          const rollBtn = appendText(right, "button", `Roll d6 (${rMin}–6)`);
          rollBtn.type = "button";
          rollBtn.className = "restPrimary sbRechargeBtn";
          rollBtn.dataset.compRechargeKey = entry.key;
          rollBtn.dataset.compActionKey = entry.key;
          rollBtn.dataset.compActionRole = "recharge";
          rollBtn.addEventListener("click", () => {
            const roll = Math.floor(Math.random() * 6) + 1;
            const ok = roll >= rMin;
            update(
              ok ? `${comp.name}: ${item.name} recharged (rolled ${roll})` : `${comp.name}: ${item.name} did not recharge (rolled ${roll})`,
              s => {
                updateCompanionInSession(s, comp.id, c => rollCompanionRecharge(c, entry.key, rMin, roll));
              }
            );
            _renderCompanionModal();
          });
        }
      } else if (entry.limMax > 0) {
        const useBtn = appendText(right, "button", "Use");
        useBtn.type = "button";
        useBtn.className = "swActionUseBtn";
        useBtn.dataset.compActionKey = entry.key;
        useBtn.dataset.compActionRole = "use";
        const blocked = isReaction ? !live.canReact : !live.canAct;
        useBtn.disabled = blocked || entry.limRem <= 0;
        if (blocked) useBtn.title = isReaction ? live.reactionBlockedReason : live.incapacitatedReason;
        else if (entry.limRem <= 0) useBtn.title = "No uses remaining";
        useBtn.addEventListener("click", () => {
          update(`Used ${comp.name}: ${item.name}`, s => {
            updateCompanionInSession(s, comp.id, c => {
              spendCompanionLimited(c, entry.key, entry.limMax);
              if (isReaction) c.reactionUsed = true;
            });
          });
          _renderCompanionModal();
        });
        if (entry.limSpent > 0) {
          const rstBtn = appendText(right, "button", "Reset");
          rstBtn.type = "button";
          rstBtn.dataset.compActionKey = entry.key;
          rstBtn.dataset.compActionRole = "reset";
          rstBtn.addEventListener("click", () => {
            update(`Restored ${comp.name}: ${item.name}`, s => {
              updateCompanionInSession(s, comp.id, c => restoreCompanionLimited(c, entry.key));
            });
            _renderCompanionModal();
          });
        }
      } else if (entry.toggleEffect) {
        const isActive = Boolean(entry.isToggleActive);
        const togBtn = appendText(right, "button", isActive ? "End" : "Activate");
        togBtn.type = "button";
        togBtn.className = isActive ? "swActionUseBtn is-active" : "swActionUseBtn";
        togBtn.dataset.compActionKey = entry.key;
        togBtn.dataset.compActionRole = "toggle";
        togBtn.setAttribute("aria-pressed", String(isActive));
        const noRes = Boolean(entry.resourceId && entry.resMax > 0 && entry.resRem <= 0);
        const blocked = !isActive && ((isReaction ? !live.canReact : !live.canAct) || noRes);
        togBtn.disabled = blocked;
        if (blocked) togBtn.title = noRes ? "No uses remaining" : (isReaction ? live.reactionBlockedReason : live.incapacitatedReason);
        togBtn.addEventListener("click", () => {
          const effName = entry.toggleName || item.name || "Effect";
          const normEff = normalizeName(effName);
          update(`${isActive ? "Ended" : "Activated"} ${comp.name}: ${effName}`, s => {
            updateCompanionInSession(s, comp.id, c => {
              if (!Array.isArray(c.effects)) c.effects = [];
              if (isActive) {
                if (typeof removeMatchingSessionEffects === "function") {
                  removeMatchingSessionEffects(c, [effName], { reason: "end", concentration: true, concentrationName: effName });
                } else {
                  c.effects = c.effects.filter(e => e && normalizeName(e.name) !== normEff);
                  if (typeof endConcentration === "function") endConcentration(c, effName, { reason: "end" });
                  if (typeof clearDurationBoundTempHpIfMatching === "function") clearDurationBoundTempHpIfMatching(c, effName);
                }
              } else {
                const tHp = Number(entry.toggleEffect?.tempHP);
                if (Number.isFinite(tHp) && tHp > 0 && typeof setSessionTempHp === "function") {
                  setSessionTempHp(c, tHp, {
                    name: effName,
                    effectName: effName,
                    durationBound: Boolean(entry.toggleEffect?.tempHPDurationBound || entry.actionGrant?.damage?.tempHPDurationBound || (typeof isEffectTempHpDurationBound === "function" && isEffectTempHpDurationBound(effName)))
                  });
                }
                const isConc = Boolean(entry.toggleEffect.concentration);
                if (isConc) {
                  _compEndConcentration(c);
                  c.concentration = effName;
                }
                c.effects = c.effects.filter(e => e && normalizeName(e.name) !== normEff);
                const ag = entry.actionGrant || {};
                const dur = ag.durationSpec || item.durationSpec || null;
                const trigs = [
                  ...(Array.isArray(ag.turnTriggers) ? ag.turnTriggers : []),
                  ...(Array.isArray(item.turnTriggers) ? item.turnTriggers : [])
                ];
                c.effects.push({
                  id: "comp-tog-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
                  name: effName,
                  value: 1,
                  note: String(entry.toggleEffect.note || ag.summary || "").trim(),
                  fromConcentration: isConc,
                  ...(dur ? { durationSpec: structuredClone(dur) } : {}),
                  ...(trigs.length ? { turnTriggers: structuredClone(trigs) } : {}),
                  source: { kind: "statblock", name: comp.statblock?.name || comp.name, statblockId: comp.statblock?.id || "" }
                });
                if (entry.resourceId && entry.resMax > 0) {
                  if (!c.spent || typeof c.spent !== "object") c.spent = {};
                  c.spent[entry.resourceId] = Math.min(entry.resMax, (Number(c.spent[entry.resourceId]) || 0) + 1);
                }
                if (isReaction) c.reactionUsed = true;
              }
            });
          });
          _renderCompanionModal();
        });
      } else if (entry.resourceId && entry.resMax > 0) {
        const useBtn = appendText(right, "button", "Use");
        useBtn.type = "button";
        useBtn.className = "swActionUseBtn";
        useBtn.dataset.compActionKey = entry.key;
        useBtn.dataset.compActionRole = "use";
        const blocked = isReaction ? !live.canReact : !live.canAct;
        useBtn.disabled = blocked || entry.resRem <= 0;
        if (blocked) useBtn.title = isReaction ? live.reactionBlockedReason : live.incapacitatedReason;
        else if (entry.resRem <= 0) useBtn.title = "No uses remaining";
        useBtn.addEventListener("click", () => {
          update(`Used ${comp.name}: ${item.name}`, s => {
            updateCompanionInSession(s, comp.id, c => {
              if (!c.spent || typeof c.spent !== "object") c.spent = {};
              c.spent[entry.resourceId] = Math.min(entry.resMax, (Number(c.spent[entry.resourceId]) || 0) + 1);
              if (isReaction) c.reactionUsed = true;
            });
          });
          _renderCompanionModal();
        });
      } else if (isReaction) {
        const useBtn = appendText(right, "button", "Use");
        useBtn.type = "button";
        useBtn.className = "swActionUseBtn";
        useBtn.dataset.compActionKey = entry.key;
        useBtn.dataset.compActionRole = "use";
        useBtn.disabled = !live.canReact;
        if (!live.canReact) useBtn.title = live.reactionBlockedReason || "Cannot take reactions right now";
        useBtn.addEventListener("click", () => {
          update(`Used ${comp.name} reaction: ${item.name}`, s => {
            updateCompanionInSession(s, comp.id, c => { c.reactionUsed = true; });
          });
          _renderCompanionModal();
        });
      }
    }
  }

  for (const ct of castTriggers) {
    const entry = actionEntry(sec, ct.title, ct.summary, {
      use: ev => ct.onCast(ev.currentTarget),
      useLabel: "Cast",
      disabled: Boolean(ct.disabled),
      disabledTitle: ct.disabledReason || "",
      details: ev => ct.onInspect(ev?.currentTarget || null)
    });
    if (entry) {
      entry.classList.add("compActionRow", "compCastTriggerRow");
      entry.dataset.compCastZone = ct.zone;
      entry.dataset.compCastType = ct.powerType;
    }
  }
}


function _compBuildSyntheticActor(comp, pcProfile, pcSession) {
  const live = computeCompanionLiveStats(comp, pcProfile, pcSession);
  const sb = structuredClone(comp.statblock || {});
  sb.proficiencyBonus = live.effectivePb;
  if (live.effectiveSize) sb.size = live.effectiveSize;
  if (Array.isArray(live.selectedTraits) && live.selectedTraits.length) {
    sb.traits = [...(Array.isArray(sb.traits) ? sb.traits : []), ...live.selectedTraits];
  }
  sb.casting = live.casting.map(blk => ({
    ...blk,
    saveDC: blk.effectiveSaveDC !== null ? blk.effectiveSaveDC : blk.saveDC,
    attackBonus: blk.effectiveAttackBonus !== null ? blk.effectiveAttackBonus : blk.attackBonus
  }));
  const forcePowers = [];
  const techPowers = [];
  for (const blk of sb.casting) {
    const tiers = Array.isArray(blk.powers) && blk.powers.length
      ? blk.powers
      : Object.entries(blk.groups || {}).map(([tier, list]) => ({ tier, list }));
    for (const tier of tiers) {
      for (const pn of (tier.list || [])) {
        if (blk.kind === "tech") techPowers.push(pn);
        else forcePowers.push(pn);
      }
    }
  }
  const synProfile = {
    isStatblock: true,
    name: comp.name || sb.name || "Companion",
    level: Math.max(1, Number(pcProfile?.level) || 1),
    proficiency: live.effectivePb,
    scores: { ...(live.baseScores || sb.scores || { Strength: 10, Dexterity: 10, Constitution: 10, Intelligence: 10, Wisdom: 10, Charisma: 10 }) },
    forcePowers: [...new Set(forcePowers)],
    techPowers: [...new Set(techPowers)],
    statblock: sb
  };
  const synSpent = { ...(comp.spent && typeof comp.spent === "object" ? comp.spent : {}) };
  for (const [k, v] of Object.entries(comp.limitedSpent || {})) {
    if (k.startsWith("sbInnate:")) synSpent[k] = Number(v) || 0;
  }
  const synSession = {
    hp: live.hp,
    temp: live.temp,
    tempSource: typeof comp.tempSource === "string" ? comp.tempSource : "",
    tempHpSource: comp.tempHpSource ? structuredClone(comp.tempHpSource) : null,
    forceUsed: live.forceUsed,
    techUsed: live.techUsed,
    tempForce: 0,
    tempTech: 0,
    concentration: live.concentration,
    concentration2: "",
    effects: (() => {
      const merged = [];
      const seenNames = new Set();
      for (const ef of (Array.isArray(comp.effects) ? comp.effects : [])) {
        if (!ef || !ef.name) continue;
        merged.push(structuredClone(ef));
        seenNames.add(normalizeName(ef.name));
      }
      for (const cn of live.conditions) {
        const nk = _compNormName(cn);
        if (!nk || seenNames.has(nk)) continue;
        seenNames.add(nk);
        merged.push({ name: cn, value: 1, _syntheticCompCondition: true });
      }
      return merged;
    })(),
    spent: synSpent,
    statModifiers: structuredClone(comp.statModifiers || {}),
    statblockState: {
      rechargeSpent: { ...(comp.rechargeSpent || {}) },
      legendaryUsed: 0,
      limitedSpent: { ...(comp.limitedSpent || {}) },
      componentHp: {}
    },
    highLevelCasting: {}
  };
  return { profile: synProfile, session: synSession, live };
}

function _compMakeActorBridge(comp, pcProfile, pcSession) {
  return {
    companionId: comp.id,
    trackReaction: true,
    getActor: () => {
      const curPc = app?.character;
      const curComp = (curPc?.session?.companions || []).find(c => c && c.id === comp.id) || comp;
      const built = _compBuildSyntheticActor(curComp, curPc?.profile || pcProfile, curPc?.session || pcSession);
      return { profile: built.profile, session: built.session };
    },
    update: (label, mutator) => {
      const actorLabel = label && !String(label).startsWith(comp.name) ? `${comp.name}: ${label}` : (label || `${comp.name} updated`);
      update(actorLabel, s => {
        updateCompanionInSession(s, comp.id, c => {
          const curPc = app?.character;
          const syn = _compBuildSyntheticActor(c, curPc?.profile || pcProfile, s || curPc?.session || pcSession);
          const next = syn.session;
          mutator(next, syn.profile);
          c.hp = next.hp;
          c.temp = next.temp;
          if (next.tempSource !== undefined) c.tempSource = next.tempSource;
          if (next.tempHpSource !== undefined) c.tempHpSource = next.tempHpSource ? structuredClone(next.tempHpSource) : null;
          c.forceUsed = Number(next.forceUsed) || 0;
          c.techUsed = Number(next.techUsed) || 0;
          c.concentration = next.concentration || "";
          if (next.reactionUsed !== undefined) c.reactionUsed = Boolean(next.reactionUsed);
          if (next.spent && typeof next.spent === "object") {
            if (!c.limitedSpent || typeof c.limitedSpent !== "object") c.limitedSpent = {};
            if (!c.spent || typeof c.spent !== "object") c.spent = {};
            for (const [k, v] of Object.entries(next.spent)) {
              if (k.startsWith("sbInnate:")) c.limitedSpent[k] = Math.max(0, Number(v) || 0);
              else c.spent[k] = Math.max(0, Number(v) || 0);
            }
          }
          if (Array.isArray(next.effects)) {
            c.effects = next.effects.filter(ef => ef && ef.name && !ef._syntheticCompCondition);
          }
        });
      });
    },
    undo: () => { if (typeof undo === "function") undo(); },
    onAfterCast: () => _renderCompanionModal(),
    onEndConcentration: (targetName = "") => {
      update(`Ended ${comp.name} concentration`, s => {
        updateCompanionInSession(s, comp.id, c => _compEndConcentration(c, targetName));
      });
      _renderCompanionModal();
    },
    onAfterUndo: () => _renderCompanionModal(),
    getCloseFocusFallback: (zone = "", powerType = "") => {
      const modal = getElementById("companionModal");
      if (!modal || !modal.open) return null;
      if (zone && powerType) {
        const exact = modal.querySelector(`.compCastTriggerRow[data-comp-cast-zone="${_compEscAttr(zone)}"][data-comp-cast-type="${_compEscAttr(powerType)}"] .swActionUseBtn:not([disabled])`);
        if (exact) return exact;
      }
      if (zone) {
        const byZone = modal.querySelector(`.compCastTriggerRow[data-comp-cast-zone="${_compEscAttr(zone)}"] .swActionUseBtn:not([disabled])`);
        if (byZone) return byZone;
      }
      return modal.querySelector(".compCastTriggerRow .swActionUseBtn:not([disabled])")
        || modal.querySelector(".compCastTriggerRow .rowTrigger")
        || getElementById("companionModalTitle");
    }
  };
}

function _compRenderCastingStatusStrip(runner, comp, live) {
  if (!live.casting.length) return;
  const strip = appendText(runner, "div", "");
  strip.id = "compCastingStatus";
  strip.className = "compCastingStatus";

  const poolRow = appendText(strip, "div", "");
  poolRow.className = "sbCastPoolRow";
  for (const blk of live.casting) {
    const isTech = blk.kind === "tech";
    const lbl = (blk.innate ? "Innate " : "") + (isTech ? "Tech" : "Force");
    const bits = [];
    if (blk.effectiveSaveDC !== null) bits.push(`DC ${blk.effectiveSaveDC}`);
    if (blk.effectiveAttackBonus !== null) bits.push(`${companionSigned(blk.effectiveAttackBonus)} to hit`);
    if (!blk.innate && Number.isFinite(Number(blk.points)) && Number(blk.points) > 0) {
      const rem = isTech ? live.techRemaining : live.forceRemaining;
      const max = isTech ? live.techMax : live.forceMax;
      const pill = appendText(poolRow, "span", `${rem} / ${max} ${isTech ? "TP" : "FP"}${bits.length ? " · " + bits.join(" · ") : ""}`);
      pill.className = "sbCastPoolBadge " + (isTech ? "is-tech" : "is-force");
    } else {
      const pill = appendText(poolRow, "span", `${lbl}${bits.length ? " · " + bits.join(" · ") : ""}`);
      pill.className = "sbCastPoolBadge " + (isTech ? "is-tech" : "is-force");
    }
  }

  const hasSpentInnate = Object.keys(comp.limitedSpent || {}).some(k => k.startsWith("sbInnate:") && Number(comp.limitedSpent[k]) > 0);
  if (live.forceUsed > 0 || live.techUsed > 0 || hasSpentInnate) {
    const rstBtn = appendText(poolRow, "button", "Restore casting pools");
    rstBtn.type = "button";
    rstBtn.id = "compResetCastingBtn";
    rstBtn.className = "sbResetBtn";
    rstBtn.addEventListener("click", () => {
      update(`Restored ${comp.name} casting pools`, s => {
        updateCompanionInSession(s, comp.id, c => {
          c.forceUsed = 0;
          c.techUsed = 0;
          if (c.limitedSpent) {
            for (const k of Object.keys(c.limitedSpent)) {
              if (k.startsWith("sbInnate:")) delete c.limitedSpent[k];
            }
          }
        });
      });
      _renderCompanionModal();
    });
  }

}

function _compBuildCastingTriggers(comp, live, pcProfile, pcSession) {
  const byZone = { Action: [], BonusAction: [], Reaction: [], Special: [] };
  if (!live.casting.length || typeof knownPowerRecords !== "function") return { byZone };
  const syn = _compBuildSyntheticActor(comp, pcProfile, pcSession);
  const synCasting = typeof castingStats === "function" ? castingStats(syn.profile, syn.session) : null;
  if (!synCasting) return { byZone };
  const innateInfo = typeof statblockInnateCastingUses === "function"
    ? statblockInnateCastingUses(syn.profile, syn.session)
    : { byName: new Map(), pools: [], atWillSet: new Set() };
  const bridge = _compMakeActorBridge(comp, pcProfile, pcSession);

  const timingDefs = [
    {
      zone: "Action",
      timingLabel: "1 Action",
      rule: "At-will powers cost 0 points. Leveled powers spend Force or Tech Points equal to **1 + power level** (or innate per-day uses when listed as Innate).",
      disabled: !live.canAct,
      disabledReason: live.incapacitatedReason || "Cannot cast right now"
    },
    {
      zone: "BonusAction",
      timingLabel: "1 Bonus Action",
      rule: "**SW5e Bonus Action Rule (Player's Handbook Ch. 10):** You can only cast one 1st-level or higher power using your action or bonus action on each of your turns.",
      disabled: !live.canAct,
      disabledReason: live.incapacitatedReason || "Cannot cast right now"
    },
    {
      zone: "Reaction",
      timingLabel: "1 Reaction",
      rule: "Cast immediately in response to the power's stated trigger. Regains reaction at the start of its next turn.",
      disabled: !live.canReact,
      disabledReason: live.reactionBlockedReason || "Cannot take reactions right now"
    },
    {
      zone: "Special",
      timingLabel: "Longer casting time",
      rule: "Powers with longer casting times (1 minute, 10 minutes, 1 hour) or special triggers.",
      disabled: !live.canAct,
      disabledReason: live.incapacitatedReason || "Cannot cast right now"
    }
  ];

  const timingBucket = p => {
    const cp = String(p?.castingPeriod || "");
    if (cp === "Action" || cp === "BonusAction" || cp === "Reaction") return cp;
    return "Special";
  };

  for (const powerType of ["Force", "Tech"]) {
    const typedPowers = knownPowerRecords(syn.profile, powerType, syn.session);
    if (!typedPowers.length) continue;
    const isTech = powerType === "Tech";
    const dc = isTech ? synCasting.techDC : synCasting.forceDC;
    const atk = isTech ? synCasting.techAttack : synCasting.forceAttack;
    const poolMax = isTech ? synCasting.techMax : synCasting.forceMax;
    const poolRem = isTech ? synCasting.techRemaining : synCasting.forceRemaining;
    const poolSummary = poolMax > 0
      ? (poolRem + "/" + poolMax + (isTech ? " TP" : " FP"))
      : "Innate";
    const title = "Cast a " + powerType + " Power";

    for (const def of timingDefs) {
      const bucket = typedPowers.filter(p => timingBucket(p) === def.zone);
      if (!bucket.length) continue;
      const innateInBucket = bucket
        .map(p => innateInfo.byName.get(normalizeName(p.name)))
        .filter(Boolean);
      const parts = [
        bucket.length + " known",
        "DC " + dc + " · " + companionSigned(atk),
        poolSummary
      ];
      if (innateInBucket.length) {
        const remSum = innateInBucket.reduce((s, e) => s + e.remaining, 0);
        const maxSum = innateInBucket.reduce((s, e) => s + e.max, 0);
        parts.push(remSum + "/" + maxSum + " innate");
      }
      byZone[def.zone].push({
        zone: def.zone,
        powerType,
        title,
        summary: parts.join(" · "),
        disabled: def.disabled,
        disabledReason: def.disabledReason,
        onCast: triggerEl => {
          if (typeof openCastChooser === "function") {
            openCastChooser(def.zone, triggerEl, "", { powerType, actorAdapter: bridge });
          }
        },
        onInspect: (triggerEl = null) => {
          const poolLabel = poolMax > 0 ? (poolRem + "/" + poolMax + " " + powerType + " Points") : "Innate casting";
          const facts = [
            ["Companion", comp.name],
            ["Casting Time", def.timingLabel],
            [powerType + "casting", "DC " + dc + " · " + companionSigned(atk) + " attack · " + poolLabel]
          ];
          const sorted = [...bucket].sort((a, b) => (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name));
          showInfo(comp.name + " — " + title, facts, def.rule, {
            readOnly: true,
            trigger: triggerEl || null,
            afterRender: body => {
              if (sorted.length) {
                const h3 = appendText(body, "h3", "Known " + title + " (" + sorted.length + ")");
                h3.className = "infoSubHead";
                const ul = appendText(body, "ul", "");
                ul.className = "infoLinkList";
                for (const p of sorted) {
                  const li = appendText(ul, "li", "");
                  const pKey = normalizeName(p.name);
                  const innateEntry = innateInfo.byName.get(pKey);
                  const lvl = p.level ? "L" + p.level : "At-will";
                  const conc = p.concentration ? " · Concentration" : "";
                  const cost = innateEntry
                    ? (" · " + innateEntry.remaining + "/" + innateEntry.max + " innate")
                    : (p.level && poolMax > 0 ? (" · " + powerPointCost(p.level) + " points") : "");
                  if (typeof createRuleLink === "function") {
                    li.append(createRuleLink(p.name, { kind: "power", name: p.name }, { profile: syn.profile, session: syn.session, push: true }));
                  } else {
                    appendText(li, "strong", p.name);
                  }
                  li.append(document.createTextNode(" (" + lvl + cost + conc + ")"));
                }
              }
              if (!def.disabled) {
                const bar = appendText(body, "div", "");
                bar.className = "row wrap";
                bar.style.marginTop = "12px";
                const castNow = appendText(bar, "button", "Open Cast dialog");
                castNow.type = "button";
                castNow.className = "primary";
                castNow.addEventListener("click", () => {
                  getElementById("infoModal")?.close();
                  if (typeof openCastChooser === "function") {
                    openCastChooser(def.zone, document.activeElement, "", { powerType, actorAdapter: bridge });
                  }
                });
              }
            }
          });
        }
      });
    }
  }
  return { byZone };
}

function _compRenderActiveStatus(runner, comp, live, syn) {
  const compEffects = Array.isArray(comp.effects) ? comp.effects : [];
  const conds = Array.isArray(live.conditions) ? live.conditions : [];
  const concName = live.concentration || "";
  const concNorm = concName ? normalizeName(concName) : "";
  const condSet = new Set(conds.map(normalizeName));

  const sec = appendText(runner, "section", "");
  sec.id = "compActiveStatus";
  sec.className = "compSection compActiveStatus";

  const head = appendText(sec, "div", "");
  head.className = "compCondHead";
  const h4 = appendText(head, "h4", "Active effects");
  h4.className = "compSectionTitle";
  const cntSpan = appendText(h4, "span", "");
  cntSpan.id = "compEffectsCount";
  cntSpan.className = "muted";

  const listWrap = appendText(sec, "div", "");
  listWrap.id = "compConditionList";
  listWrap.className = "compActiveList";

  let count = 0;
  const makeEffectCard = (id, name, noteText, toneClass = "") => {
    const card = appendText(listWrap, "article", "");
    card.className = "activeEffectCard compEffectCard" + (toneClass ? " " + toneClass : "");
    card.dataset.entry = id;
    const head = appendText(card, "div", "");
    head.className = "activeEffectHead";
    const nameEl = appendText(head, "b", name);
    nameEl.className = "activeEffectName";
    if (noteText) appendText(head, "span", noteText).className = "entryNote";
    count++;
    return card;
  };
  const addFullRules = (bar, labelName, cb) => {
    const b = appendText(bar, "button", "Full rules");
    b.type = "button";
    b.className = "fullRulesBtn";
    b.setAttribute("aria-label", "Full rules for " + labelName);
    b.addEventListener("click", ev => cb(ev.currentTarget));
    return b;
  };

  // 1. Standalone Concentration row ONLY if no matching entry in comp.effects (exact PC merge parity)
  const hasMergedConcRow = Boolean(concNorm && compEffects.some(e => e && normalizeName(e.name) === concNorm));
  if (concName && !hasMergedConcRow) {
    const pRule = typeof powerRule === "function" ? powerRule(concName) : null;
    const det = makeEffectCard("concentration", "Concentrating", concName, "is-concentration");
    if (pRule?.duration) appendText(det, "p", pRule.duration);
    const bar = appendText(det, "div", "");
    bar.className = "row wrap effectActions";
    if (pRule && typeof showPowerInfo === "function") {
      addFullRules(bar, pRule.name, trig => showPowerInfo(pRule, { trigger: trig }));
    }
    const dropBtn = appendText(bar, "button", "Drop concentration");
    dropBtn.type = "button";
    dropBtn.dataset.compEffectKey = "concentration";
    dropBtn.dataset.compEffectAction = "drop";
    dropBtn.addEventListener("click", () => {
      update(`Ended ${comp.name} concentration on ${concName}`, s => {
        updateCompanionInSession(s, comp.id, c => _compEndConcentration(c, concName));
      });
      _renderCompanionModal();
    });
  }

  // 2. Structured comp.effects (merged Concentration + Power rows, ongoing powers, statblock effects)
  const renderedEffectNames = new Set();
  for (const ef of compEffects) {
    if (!ef || !ef.name) continue;
    const efNorm = normalizeName(ef.name);
    renderedEffectNames.add(efNorm);
    const isConcRow = Boolean(concNorm && efNorm === concNorm);
    const pRule = typeof powerRule === "function" ? powerRule(ef.name) : null;
    const durText = ef.durationSpec && typeof formatDurationSpec === "function" ? formatDurationSpec(ef.durationSpec) : "";
    const pSum = (pRule?.effects && typeof summarizePowerEffects === "function")
      ? summarizePowerEffects(pRule.effects, ef.choice || (ef.choices || []).join(", "), ef.castLevel)
      : "";
    const parts = [pSum, ef.note].filter(Boolean);
    if (isConcRow && !parts.some(p => /concentration/i.test(String(p)))) parts.push("Concentration");
    if (durText && (typeof isDurationDuplicated !== "function" || !isDurationDuplicated(durText, parts))) parts.push(durText);

    const det = makeEffectCard("eff:" + efNorm, ef.name, parts.join(" · "), isConcRow ? "is-concentration" : "");
    if (pRule?.effects?.notes?.length) {
      appendText(det, "p", pRule.effects.notes.join(" · "));
    }
    for (const trig of (Array.isArray(ef.turnTriggers) ? ef.turnTriggers : [])) {
      const cue = typeof formatTurnTriggerCue === "function" ? formatTurnTriggerCue(trig, syn.profile, syn.session) : null;
      if (!cue || !cue.note) continue;
      const tp = appendText(det, "p", "");
      tp.className = "effectTrigger";
      appendText(tp, "strong", cue.label + ": ");
      tp.appendChild(document.createTextNode(cue.note));
    }
    const bar = appendText(det, "div", "");
    bar.className = "row wrap effectActions";
    if (pRule && typeof showPowerInfo === "function") {
      addFullRules(bar, ef.name, trig => showPowerInfo(pRule, { trigger: trig }));
    } else if (ef.source && typeof openRuleElement === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(ef.source, syn.profile, syn.session, { skipChain: true })) {
      addFullRules(bar, ef.name, trig => openRuleElement(ef.source, { profile: syn.profile, session: syn.session, trigger: trig }));
    }
    if (isConcRow) {
      const dropBtn = appendText(bar, "button", "Drop concentration");
      dropBtn.type = "button";
      dropBtn.dataset.compEffectKey = "eff:" + efNorm;
      dropBtn.dataset.compEffectAction = "drop";
      dropBtn.addEventListener("click", () => {
        update(`Ended ${comp.name} concentration on ${ef.name}`, s => {
          updateCompanionInSession(s, comp.id, c => _compEndConcentration(c, ef.name));
        });
        _renderCompanionModal();
      });
    }
    const remBtn = appendText(bar, "button", "Remove");
    remBtn.type = "button";
    remBtn.dataset.compEffectKey = "eff:" + efNorm;
    remBtn.dataset.compEffectAction = "remove";
    remBtn.setAttribute("aria-label", "Remove " + ef.name);
    remBtn.addEventListener("click", () => {
      update(`Removed ${ef.name} from ${comp.name}`, s => {
        updateCompanionInSession(s, comp.id, c => {
          if (ef.id && typeof removeSessionEffect === "function") {
            removeSessionEffect(c, ef.id, { reason: "end" });
            if (Array.isArray(c.effects)) {
              c.effects = c.effects.filter(item => normalizeName(item.name) !== efNorm);
            }
          } else if (typeof removeMatchingSessionEffects === "function") {
            removeMatchingSessionEffects(c, [ef.name], { reason: "end", concentration: Boolean(ef.fromConcentration), concentrationName: ef.name });
          } else {
            if (Array.isArray(c.effects)) {
              c.effects = c.effects.filter(item => item.id !== ef.id && normalizeName(item.name) !== efNorm);
            }
            if (ef.fromConcentration && typeof endConcentration === "function") {
              endConcentration(c, ef.name, { reason: "end" });
            }
            if (typeof clearDurationBoundTempHpIfMatching === "function") {
              clearDurationBoundTempHpIfMatching(c, ef.name);
            }
          }
        });
      });
      _renderCompanionModal();
    });
  }

  // 3. Active conditions from comp.conditions (skipping any already rendered in comp.effects)
  const immList = (syn.profile?.statblock?.conditionImmunities || []).map(x => String(x || "").toLowerCase());
  for (const cond of conds) {
    const cNorm = normalizeName(cond);
    if (!cNorm || renderedEffectNames.has(cNorm)) continue;
    const suppressed = immList.includes(cond.toLowerCase());
    const det = makeEffectCard("cond:" + cNorm, cond, suppressed ? "Immune" : "");
    const condDef = typeof effectCatalogByName !== "undefined" ? effectCatalogByName.get(cond.toLowerCase()) : null;
    if (condDef?.preview) appendText(det, "p", condDef.preview);
    const bar = appendText(det, "div", "");
    bar.className = "row wrap effectActions";
    if (typeof SW5E_CONDITIONS !== "undefined" && SW5E_CONDITIONS[cond] && typeof openRuleElement === "function") {
      addFullRules(bar, cond, trig => openRuleElement({ kind: "condition", name: cond }, { profile: syn.profile, session: syn.session, trigger: trig }));
    }
    if (cond === "Prone" && !suppressed) {
      const standBtn = appendText(bar, "button", "Stand up");
      standBtn.type = "button";
      standBtn.dataset.compEffectKey = "cond:" + cNorm;
      standBtn.dataset.compEffectAction = "stand";
      standBtn.addEventListener("click", () => {
        update(`${comp.name} stood up`, s => {
          updateCompanionInSession(s, comp.id, c => toggleCompanionCondition(c, "Prone"));
        });
        _renderCompanionModal();
      });
    }
    const remBtn = appendText(bar, "button", "Remove");
    remBtn.type = "button";
    remBtn.dataset.compEffectKey = "cond:" + cNorm;
    remBtn.dataset.compEffectAction = "remove";
    remBtn.setAttribute("aria-label", "Remove " + cond);
    remBtn.addEventListener("click", () => {
      update(`Removed ${cond} from ${comp.name}`, s => {
        updateCompanionInSession(s, comp.id, c => toggleCompanionCondition(c, cond));
      });
      _renderCompanionModal();
    });
  }

  cntSpan.textContent = count ? ` (${count})` : "";
  sec.hidden = count === 0;
}

function _compOpenStatModifier(compId, compName, opts) {
  if (typeof openStatModifierModal !== "function") return;
  const statKey = opts.statKey;
  const unit = opts.unit || "";
  const getCurrentComp = () => {
    const list = app?.character?.session?.companions || [];
    return list.find(c => c && c.id === compId) || null;
  };
  openStatModifierModal({
    title: compName + " — " + opts.title,
    statKey,
    step: opts.step || 1,
    unit,
    trigger: opts.trigger || null,
    noteText: opts.noteText || "",
    getMod: () => {
      const cur = getCurrentComp();
      return Number(cur?.statModifiers?.[statKey]) || 0;
    },
    getFormula: typeof opts.getFormula === "function" ? () => {
      const cur = getCurrentComp();
      if (!cur || !app?.character) return null;
      const curLive = computeCompanionLiveStats(cur, app.character.profile, app.character.session);
      return opts.getFormula(cur, curLive);
    } : null,
    getFacts: typeof opts.getFacts === "function" ? () => {
      const cur = getCurrentComp();
      if (!cur || !app?.character) return [];
      const curLive = computeCompanionLiveStats(cur, app.character.profile, app.character.session);
      return opts.getFacts(cur, curLive);
    } : null,
    onAdjust: delta => {
      update(`Adjusted ${compName} ${opts.title} (${companionSigned(delta)}${unit})`, s => {
        updateCompanionInSession(s, compId, c => {
          if (!c.statModifiers || typeof c.statModifiers !== "object") c.statModifiers = {};
          const nextV = (Number(c.statModifiers[statKey]) || 0) + delta;
          if (nextV === 0) delete c.statModifiers[statKey];
          else c.statModifiers[statKey] = nextV;
          if (statKey === "hpMax") {
            const nl = computeCompanionLiveStats(c, app.character.profile, s);
            if (nl && c.hp > nl.effectiveMaxHp) c.hp = nl.effectiveMaxHp;
          }
        });
      });
      _renderCompanionModal();
    },
    onReset: () => {
      update(`Reset ${compName} ${opts.title} modifier`, s => {
        updateCompanionInSession(s, compId, c => {
          if (c.statModifiers) delete c.statModifiers[statKey];
          if (statKey === "hpMax") {
            const nl = computeCompanionLiveStats(c, app.character.profile, s);
            if (nl && c.hp > nl.effectiveMaxHp) c.hp = nl.effectiveMaxHp;
          }
        });
      });
      _renderCompanionModal();
    }
  });
}

function _compRenderResources(runner, comp, live, syn, pcProfile, pcSession) {
  const sec = appendText(runner, "section", "");
  sec.id = "compResources";
  sec.className = "compSection compResources";

  const h4 = appendText(sec, "h4", "");
  h4.className = "compSectionTitle";
  const hBtn = appendText(h4, "button", "Resources");
  hBtn.type = "button";
  hBtn.id = "compResourcesHeading";
  hBtn.className = "headingTrigger";
  hBtn.setAttribute("aria-haspopup", "dialog");
  hBtn.setAttribute("aria-label", "Companion resources and rests reference");
  hBtn.addEventListener("click", ev => {
    if (typeof showMathPopover !== "function") return;
    showMathPopover(ev.currentTarget, "Resources & Rests", [
      ["SR tag", "Recharges on a Short Rest (1 hr) or Long Rest (8 hr) — includes Tech Points and short-rest abilities"],
      ["LR tag", "Recharges on a Long Rest (8 hr) — includes Force Points, innate per-day powers, and daily abilities"],
      ["Trigger tag", "Recharges on a start-of-turn d6 roll or on a Short/Long Rest"]
    ], "Tap any pip or +/− control to track spending; use Short rest or Long rest below to recover this companion's pools.");
  });

  const rowsWrap = appendText(sec, "div", "");
  rowsWrap.id = "compResourceRows";
  rowsWrap.className = "compResourceRows";

  let renderedCount = 0;

  // 1. Continuous --mana-* bars for Force Points and Tech Points (exact PC #resources parity)
  const compForceTone = typeof resolveActorForceAlignmentTone === "function"
    ? resolveActorForceAlignmentTone({
        characteristics: {
          alignment: comp?.statblock?.alignment || syn?.profile?.statblock?.alignment || syn?.profile?.characteristics?.alignment || ""
        }
      }, null)
    : "light";
  const renderManaBar = (kind, label, value, max) => {
    const isForce = kind === "force";
    const unit = isForce ? "FP" : "TP";
    const block = appendText(rowsWrap, "div", "");
    block.className = "resourceManaBlock " + (isForce ? "is-force" : "is-tech");
    block.dataset.compResourceBlock = isForce ? "forcePoints" : "techPoints";
    block.dataset.compResourceId = isForce ? "forcePoints" : "techPoints";
    if (isForce && compForceTone) block.dataset.forceAlignment = compForceTone;

    const head = appendText(block, "div", "");
    head.className = "resourceManaHead";
    const nameEl = appendText(head, "span", label);
    nameEl.className = "resourceName";
    const rTag = appendText(nameEl, "small", isForce ? "LR" : "SR");
    rTag.className = "resourceRecharge";
    rTag.title = isForce ? "Recharges on Long Rest" : "Recharges on Short or Long Rest";
    appendText(head, "b", `${value} / ${max} ${unit}`).className = "resourceCount";

    const bar = appendText(block, "div", "");
    bar.className = "manaBar " + (isForce ? "is-force" : "is-tech");
    if (isForce && compForceTone) bar.dataset.forceAlignment = compForceTone;
    const fill = appendText(bar, "i", "");
    fill.style.width = (max > 0 ? Math.min(100, (value / max) * 100) : 0) + "%";

    const controls = appendText(block, "div", "");
    controls.className = "resourcePoolControls";
    for (const delta of [-5, -1, 1, 5]) {
      const target = Math.max(0, Math.min(max, value + delta));
      const b = appendText(controls, "button", delta > 0 ? ("+" + delta) : ("−" + Math.abs(delta)));
      b.type = "button";
      b.disabled = target === value;
      b.setAttribute("aria-label", `${delta > 0 ? "Add" : "Spend"} ${Math.abs(delta)} ${label}`);
      b.addEventListener("click", () => {
        update(`Updated ${comp.name} ${label}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            if (isForce) c.forceUsed = Math.max(0, max - target);
            else c.techUsed = Math.max(0, max - target);
          });
        });
        _renderCompanionModal();
      });
    }
    renderedCount++;
  };

  if (live.forceMax > 0) renderManaBar("force", "Force Points", live.forceRemaining, live.forceMax);
  if (live.techMax > 0) renderManaBar("tech", "Tech Points", live.techRemaining, live.techMax);

  // 2. Interactive pip rows for Recharge, Limited-use, Innate per-day, and structured resourcePool
  const renderPipRow = (poolId, label, value, max, recharge, onSet, opts = {}) => {
    const row = appendText(rowsWrap, "div", "");
    const isPool = max > 10;
    const isWrapped = !isPool && (max >= 5 || (max >= 3 && String(label || "").length > 18));
    const powerType = String(opts?.powerType || "").trim().toLowerCase();
    const isForcePip = powerType === "force";
    const pipKindCls = isForcePip ? "is-force-pip" : powerType === "tech" ? "is-tech-pip" : "";
    const rowForceTone = isForcePip && compForceTone ? compForceTone : "";
    row.className = isPool ? "resourceRow resourcePoolRow" : isWrapped ? "resourceRow resourceWrappedPips" : "resourceRow";
    row.dataset.compResourceId = poolId;
    if (rowForceTone) row.dataset.forceAlignment = rowForceTone;

    const nameEl = appendText(row, "span", label);
    nameEl.className = "resourceName";
    const rCode = recharge === "short" ? "SR" : (recharge === "long" ? "LR" : (recharge === "trigger" ? "Trigger" : ""));
    if (rCode) {
      const rTag = appendText(nameEl, "small", rCode);
      rTag.className = "resourceRecharge";
      rTag.title = rCode === "SR" ? "Recharges on Short or Long Rest" : rCode === "LR" ? "Recharges on Long Rest" : "Recharges on d6 roll or rest";
    }

    const buildPips = () => {
      const wrap = document.createElement("div");
      if (isPool) {
        wrap.className = "resourcePoolControls";
        for (const delta of [-5, -1, 1, 5]) {
          const target = Math.max(0, Math.min(max, value + delta));
          const b = appendText(wrap, "button", delta > 0 ? ("+" + delta) : ("−" + Math.abs(delta)));
          b.type = "button";
          b.disabled = target === value;
          b.setAttribute("aria-label", `${delta > 0 ? "Add" : "Spend"} ${Math.abs(delta)} ${label}`);
          b.addEventListener("click", () => onSet(target));
        }
        return wrap;
      }
      wrap.className = "pips";
      if (rowForceTone) wrap.dataset.forceAlignment = rowForceTone;
      wrap.setAttribute("role", "group");
      wrap.setAttribute("aria-label", `${label} charges (${value} of ${max})`);
      for (let idx = 1; idx <= max; idx++) {
        const isFilled = idx <= value;
        const nextVal = idx === value ? idx - 1 : idx;
        const lbl = `Set ${label} to ${nextVal} of ${max}`;
        const b = appendText(wrap, "button", "");
        b.type = "button";
        b.className = ["pip", isFilled ? "on" : "", pipKindCls].filter(Boolean).join(" ");
        if (rowForceTone) b.dataset.forceAlignment = rowForceTone;
        b.setAttribute("aria-label", lbl);
        b.setAttribute("aria-pressed", String(isFilled));
        b.title = (isFilled ? "Filled · " : "Empty · ") + lbl;
        b.dataset.value = String(nextVal);
        b.addEventListener("click", () => onSet(nextVal));
      }
      return wrap;
    };

    if (isPool || isWrapped) {
      appendText(row, "b", `${value}/${max}`).className = "resourceCount";
      row.append(buildPips());
    } else {
      row.append(buildPips());
      appendText(row, "b", `${value}/${max}`).className = "resourceCount";
    }
    renderedCount++;
  };

  const seenPoolIds = new Set();
  const allEntries = [...live.traits, ...live.actions, ...live.bonusActions, ...live.reactions];
  for (const entry of allEntries) {
    const item = entry.item || {};
    if (entry.isRecharge) {
      const pid = "rech:" + entry.key;
      if (seenPoolIds.has(pid)) continue;
      seenPoolIds.add(pid);
      renderPipRow(pid, item.name || "Recharge ability", entry.rechargeSpent ? 0 : 1, 1, "trigger", nextVal => {
        update(`Updated ${comp.name}: ${item.name}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            if (!c.rechargeSpent || typeof c.rechargeSpent !== "object") c.rechargeSpent = {};
            if (nextVal <= 0) c.rechargeSpent[entry.key] = true;
            else delete c.rechargeSpent[entry.key];
          });
        });
        _renderCompanionModal();
      });
    } else if (entry.limMax > 0) {
      const pid = "lim:" + entry.key;
      if (seenPoolIds.has(pid)) continue;
      seenPoolIds.add(pid);
      const rch = item.cadence === "oncePerShortRest" ? "short" : "long";
      renderPipRow(pid, item.name || "Limited ability", entry.limRem, entry.limMax, rch, nextVal => {
        update(`Updated ${comp.name}: ${item.name}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            if (!c.limitedSpent || typeof c.limitedSpent !== "object") c.limitedSpent = {};
            const spentNext = Math.max(0, Math.min(entry.limMax, entry.limMax - nextVal));
            if (spentNext === 0) delete c.limitedSpent[entry.key];
            else c.limitedSpent[entry.key] = spentNext;
          });
        });
        _renderCompanionModal();
      });
    }
  }

  // Innate per-day casting pools (sbInnate:*)
  if (typeof statblockInnateCastingUses === "function" && live.casting.length) {
    const innateInfo = statblockInnateCastingUses(syn.profile, syn.session);
    for (const ip of (innateInfo?.pools || [])) {
      if (seenPoolIds.has(ip.id)) continue;
      seenPoolIds.add(ip.id);
      renderPipRow(ip.id, `${ip.name} (${ip.tierLabel})`, ip.remaining, ip.max, "long", nextVal => {
        update(`Updated ${comp.name}: ${ip.name}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            if (!c.limitedSpent || typeof c.limitedSpent !== "object") c.limitedSpent = {};
            const spentNext = Math.max(0, Math.min(ip.max, ip.max - nextVal));
            if (spentNext === 0) delete c.limitedSpent[ip.id];
            else c.limitedSpent[ip.id] = spentNext;
          });
        });
        _renderCompanionModal();
      }, { powerType: String(ip.kind || "").toLowerCase() });
    }
  }

  // Structured resourcePool effects on companion statblock
  if (typeof resolveResourceEffects === "function") {
    const resEff = resolveResourceEffects(syn.profile, syn.session);
    for (const pool of (resEff?.pools || [])) {
      if (!pool?.id || seenPoolIds.has(pool.id)) continue;
      const evalMax = typeof evaluateResourceMax === "function"
        ? evaluateResourceMax(pool.max, syn.profile, live?.effectiveScores || null, null, pool.min)
        : Number(pool.max);
      if (!Number.isFinite(evalMax) || evalMax <= 0) continue;
      seenPoolIds.add(pool.id);
      const curSpent = Math.max(0, Math.min(evalMax, Number(comp.spent?.[pool.id]) || 0));
      const curRem = Math.max(0, evalMax - curSpent);
      const poolPt = typeof resolveResourcePowerType === "function"
        ? resolveResourcePowerType(pool, syn.profile, syn.session)
        : String(pool.powerType || "").toLowerCase();
      renderPipRow(pool.id, pool.name || pool.id, curRem, evalMax, pool.recharge || "long", nextVal => {
        update(`Updated ${comp.name}: ${pool.name || pool.id}`, s => {
          updateCompanionInSession(s, comp.id, c => {
            if (!c.spent || typeof c.spent !== "object") c.spent = {};
            c.spent[pool.id] = Math.max(0, Math.min(evalMax, evalMax - nextVal));
          });
        });
        _renderCompanionModal();
      }, { powerType: poolPt });
    }
  }

  if (!renderedCount) {
    appendText(rowsWrap, "p", "No finite rest resources.").className = "muted";
  }

  // 3. Companion Short Rest & Long Rest buttons (exact PC .restRow parity)
  const restRow = appendText(sec, "div", "");
  restRow.className = "restRow compRestRow";
  const srBtn = appendText(restRow, "button", "Short rest");
  srBtn.type = "button";
  srBtn.id = "compShortRestBtn";
  srBtn.addEventListener("click", () => {
    update(`${comp.name} took a short rest`, s => {
      updateCompanionInSession(s, comp.id, c => {
        if (typeof shortRestCompanion === "function") shortRestCompanion(c, pcProfile);
      });
    });
    _renderCompanionModal();
  });
  const lrBtn = appendText(restRow, "button", "Long rest");
  lrBtn.type = "button";
  lrBtn.id = "compLongRestBtn";
  lrBtn.addEventListener("click", () => {
    update(`${comp.name} took a long rest`, s => {
      updateCompanionInSession(s, comp.id, c => {
        if (typeof longRestCompanion === "function") longRestCompanion(c, pcProfile, s);
      });
    });
    _renderCompanionModal();
  });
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
    : (typeof loadLazyScript === "function" ? loadLazyScript("application/global-search.js") : Promise.resolve());
  return loadGs.then(() => openSection()).catch(() => false);
}

function _renderCompanionModal(renderOpts = {}) {
  const dlg = getElementById("companionModal");
  const body = getElementById("companionModalBody");
  const subEl = getElementById("companionModalSub");
  const statusEl = getElementById("companionFooterStatus");
  if (!dlg || !body || !app?.character || app.character.profile?.isStatblock) return;

  const { profile, session } = app.character;
  const companions = Array.isArray(session.companions) ? session.companions : [];
  const grants = resolvePcCompanionGrants(profile, session);
  const pcLevel = Math.max(1, Number(profile.level) || 1);
  const pcPb = Number(profile.proficiency) || (Math.floor((pcLevel - 1) / 4) + 2);

  if (subEl) {
    subEl.textContent = `${profile.name || "Character"} · Level ${pcLevel} · Proficiency +${pcPb}`;
  }
  if (statusEl) {
    statusEl.textContent = companions.length
      ? `${companions.length} companion${companions.length === 1 ? "" : "s"} attached`
      : "No companions attached yet";
  }
  const compUndoBtn = getElementById("compUndoBtn");
  if (compUndoBtn) {
    const lastHist = Array.isArray(app?.history) && app.history.length ? app.history[app.history.length - 1] : null;
    compUndoBtn.disabled = !lastHist;
    if (lastHist) {
      compUndoBtn.setAttribute("aria-label", "Undo: " + lastHist.label);
      compUndoBtn.removeAttribute("title");
    } else {
      compUndoBtn.setAttribute("aria-label", "Undo");
      compUndoBtn.title = "Nothing to undo";
    }
  }

  // Ensure valid active selection
  let activeComp = companions.find(c => c.id === _activeCompanionId) || null;
  if (!activeComp && companions.length) {
    activeComp = companions[0];
    _activeCompanionId = activeComp.id;
  } else if (!companions.length) {
    _activeCompanionId = "";
  }

  const prevFocus = dlg.open ? _captureCompanionModalFocus(body) : null;
  const prevScrollTop = (dlg.open && !renderOpts?.focusTabId) ? body.scrollTop : 0;

  body.replaceChildren();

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
    if (typeof openStatblockBrowserShell === "function") {
      openStatblockBrowserShell(_compOriginTrigger, {
        actionLabel: "Attach companion",
        onSelect: sb => _compAttachFromStatblock(sb, { sourceType: "catalog" }),
        onCancel: returnToCompanions
      });
    }
  });

  const newBtn = appendText(toolbar, "button", "New custom companion");
  newBtn.type = "button";
  newBtn.id = "compNewCustomBtn";
  newBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    if (typeof openStatblockCreatorShell === "function") {
      openStatblockCreatorShell(_compOriginTrigger, {
        actionLabel: "Attach companion",
        onSave: sb => _compAttachFromStatblock(sb, { sourceType: "creator" }),
        onCancel: returnToCompanions
      });
    }
  });

  const importBtn = appendText(toolbar, "button", "Import statblock");
  importBtn.type = "button";
  importBtn.id = "compImportStatblockBtn";
  importBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    if (typeof openStatblockImportShell === "function") {
      openStatblockImportShell(_compOriginTrigger, {
        actionLabel: "Attach companion",
        onImport: sb => _compAttachFromStatblock(sb, { sourceType: "import" }),
        onCancel: returnToCompanions
      });
    }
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
      if (typeof resolveCompanionArtwork === "function" && typeof createArtworkFigure === "function") {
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
      if (typeof createRuleLink === "function" && typeof resolveRuleElement === "function" && resolveRuleElement(grant.sourceName, profile, session, { skipChain: true })) {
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

  const switcher = appendText(body, "div", "");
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
      const tabVisual = (tabArt && tabArt.isPortraitConfigured && typeof createPortraitElement === "function")
        ? createPortraitElement(tabArt, { variant: "companionChip", decorative: true })
        : (tabArt && typeof createArtworkFigure === "function"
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
  if (typeof wireRovingKeyNav === "function") {
    wireRovingKeyNav(switcher, {
      itemSelector: ".compSwitchTab",
      orientation: "horizontal",
      wrap: true,
      onSelect: selectSwitchTab
    });
  }

  // ── 4. Active Companion Runner ──
  const comp = activeComp;
  const sb = comp.statblock || {};
  const syn = _compBuildSyntheticActor(comp, profile, session);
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
  if (typeof resolveCompanionArtwork === "function") {
    const compArt = resolveCompanionArtwork(comp);
    const artSlot = appendText(identityWrap, "div", "");
    artSlot.id = "compRunnerArtwork";
    artSlot.className = "compRunnerArt";
    const portraitBtn = document.createElement("button");
    portraitBtn.type = "button";
    portraitBtn.id = "compSheetPortraitBtn";
    portraitBtn.className = "pcPortraitTrigger compPortraitTrigger";
    portraitBtn.setAttribute("aria-haspopup", "dialog");
    portraitBtn.setAttribute("aria-label", "Customize " + (comp.name || "companion") + " portrait");
    const artVisual = (compArt && compArt.isPortraitConfigured && typeof createPortraitElement === "function")
      ? createPortraitElement(compArt, { variant: "companionSheet", decorative: true })
      : (compArt && typeof createArtworkFigure === "function"
          ? createArtworkFigure(compArt, {
              variant: "companionSheet",
              onAllFailed: () => { artSlot.hidden = true; }
            })
          : null);
    if (artVisual) {
      portraitBtn.append(artVisual);
      portraitBtn.addEventListener("click", ev => {
        if (typeof openPortraitModal === "function") {
          openPortraitModal(ev.currentTarget, { actorType: "companion", companionId: comp.id });
        }
      });
      artSlot.append(portraitBtn);
    } else {
      artSlot.hidden = true;
    }
  }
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
    if (typeof showInfo !== "function") return;
    const condImmNode = (Array.isArray(sb.conditionImmunities) && sb.conditionImmunities.length && typeof renderSourceLinks === "function")
      ? renderSourceLinks(sb.conditionImmunities.map(ci => {
          const cap = String(ci || "").trim();
          const titled = cap ? cap.charAt(0).toUpperCase() + cap.slice(1) : "";
          return { label: cap, source: { kind: "condition", name: titled || cap } };
        }), { profile: syn.profile, session: syn.session, push: true })
      : "";
    const grantedByNode = (comp.grantSource && typeof createRuleLink === "function")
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
      afterRender: typeof renderStatblockTraitsList === "function"
        ? body => renderStatblockTraitsList(body, sb, syn.profile, syn.session)
        : null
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

  const editBtn = appendText(headBtns, "button", "Edit statblock");
  editBtn.type = "button";
  editBtn.id = "compEditStatblockBtn";
  editBtn.addEventListener("click", () => {
    dlg._skipTriggerFocus = true;
    dlg.close();
    if (typeof openStatblockCreatorShell === "function") {
      openStatblockCreatorShell(_compOriginTrigger, {
        statblock: structuredClone(comp.statblock),
        actionLabel: "Save companion",
        onSave: updatedSb => {
          update("Updated companion: " + updatedSb.name, s => {
            updateCompanionInSession(s, comp.id, c => {
              c.statblock = updatedSb;
              c.name = updatedSb.name || c.name;
              const nextLive = computeCompanionLiveStats(c, app.character.profile, s);
              if (nextLive && c.hp > nextLive.effectiveMaxHp) c.hp = nextLive.effectiveMaxHp;
            });
          });
          openCompanionsModal(_compOriginTrigger, { companionId: comp.id, preserveOrigin: true });
        },
        onCancel: returnToCompanions
      });
    }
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
      `PB ${companionSigned(live.effectivePb)}`,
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
      live.scaleWithPc ? `Auto-scaled to PC (PB ${companionSigned(live.effectivePb)})` : `Statblock base (PB ${companionSigned(live.effectivePb)})`,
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
    const penEl = appendText(summaryMain, "div", `Legal over-PB tradeoff (+${live.traitBudget.overPbCount} trait${live.traitBudget.overPbCount === 1 ? "" : "s"}): ${live.traitBudget.overPbPenaltyLabel}`);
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

  const syncPbBtn = appendText(scaleBar, "button", `Sync PC PB (${companionSigned(live.effectivePb)})`);
  syncPbBtn.type = "button";
  syncPbBtn.id = "compScalePbToggle";
  syncPbBtn.className = "pickerChip" + (comp.scaleWithPc ? " is-selected" : "");
  syncPbBtn.setAttribute("aria-pressed", String(Boolean(comp.scaleWithPc)));
  syncPbBtn.addEventListener("click", () => {
    update(`Toggled PB scaling for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => {
        c.scaleWithPc = !c.scaleWithPc;
        const nextL = computeCompanionLiveStats(c, app.character.profile, s);
        if (nextL && c.hp > nextL.effectiveMaxHp) c.hp = nextL.effectiveMaxHp;
      });
    });
    _renderCompanionModal();
  });

  const scaleAcBtn = appendText(scaleBar, "button", "Scale AC (+PB)");
  scaleAcBtn.type = "button";
  scaleAcBtn.id = "compScaleAcToggle";
  const acFixedToPcInt = live.acMode === "pcIntelligence";
  scaleAcBtn.className = "pickerChip" + (!acFixedToPcInt && comp.scaleWithPc && comp.scaleAcWithPb ? " is-selected" : "");
  scaleAcBtn.setAttribute("aria-pressed", String(Boolean(!acFixedToPcInt && comp.scaleWithPc && comp.scaleAcWithPb)));
  scaleAcBtn.disabled = !comp.scaleWithPc || acFixedToPcInt;
  if (acFixedToPcInt) scaleAcBtn.title = "AC uses creator's Intelligence score";
  else if (!comp.scaleWithPc) scaleAcBtn.title = "Enable Sync PC PB first";
  scaleAcBtn.addEventListener("click", () => {
    update(`Toggled AC scaling for ${comp.name}`, s => {
      updateCompanionInSession(s, comp.id, c => { c.scaleAcWithPb = !c.scaleAcWithPb; });
    });
    _renderCompanionModal();
  });

  if (live.hpScalingMode === "hitDie") {
    const hdBadge = appendText(scaleBar, "span", `Hit Dice ${live.hitDiceNotation}`);
    hdBadge.className = "compKindBadge compHitDieBadge";
    hdBadge.id = "compHitDieBadge";
  } else {
    const hpScaleWrap = appendText(scaleBar, "label", "");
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
          const oldMax = computeCompanionLiveStats(c, app.character.profile, s)?.effectiveMaxHp || 1;
          c.hpPerPcLevel = nextVal;
          const newMax = computeCompanionLiveStats(c, app.character.profile, s)?.effectiveMaxHp || 1;
          if (c.hp === oldMax) c.hp = newMax;
          else if (c.hp > newMax) c.hp = newMax;
        });
      });
      _renderCompanionModal();
    });
    hpScaleWrap.append(hpPerInput);
  }

  if (live.pbDelta !== 0 || live.hpPerPcLevel > 0 || live.hpScalingMode === "hitDie") {
    const scaleReadout = [];
    if (live.pbDelta !== 0) scaleReadout.push(`PB ${companionSigned(live.basePb)} → ${companionSigned(live.effectivePb)} (${companionSigned(live.pbDelta)})`);
    if (live.hpPerPcLevel > 0 || live.hpScalingMode === "hitDie") scaleReadout.push(live.hpFormulaNote);
    appendText(scaleBar, "span", scaleReadout.join(" · ")).className = "muted compScaleReadout";
  }

  // 4c. Vitals Grid (Clickable AC, Speed, Initiative, Proficiency, Reaction) + Health Controls
  const vitals = appendText(runner, "div", "");
  vitals.className = "compVitalsGrid";

  const mkStatTileBtn = ({ label, val, sub = "", statKey = "", adjusted = false, onClick }) => {
    const t = appendText(vitals, "button", "");
    t.type = "button";
    t.className = "compVitalTile compVitalBtn" + (adjusted ? " is-adjusted" : "");
    if (statKey) t.dataset.compStat = statKey;
    t.setAttribute("aria-haspopup", "dialog");
    t.setAttribute("aria-label", `${label} ${val}${adjusted ? " (adjusted)" : ""}. Inspect formula or adjust.`);
    appendText(t, "span", label).className = "compVitalLabel";
    const strongEl = appendText(t, "strong", val);
    strongEl.className = "compVitalVal";
    if (adjusted) {
      const mark = appendText(strongEl, "span", "*");
      mark.className = "adjustedMark";
      mark.setAttribute("aria-hidden", "true");
    }
    if (sub) appendText(t, "small", sub).className = "muted";
    t.addEventListener("click", onClick);
    return t;
  };

  mkStatTileBtn({
    label: "AC",
    val: String(live.effectiveAc),
    sub: live.acSource,
    statKey: "ac",
    adjusted: live.manualAc !== 0,
    onClick: ev => _compOpenStatModifier(comp.id, comp.name, {
      title: "Armor Class",
      statKey: "ac",
      step: 1,
      trigger: ev.currentTarget,
      getFormula: (c, l) => {
        if (l.acMode === "pcIntelligence") {
          const terms = [{ label: "Creator INT", value: String(l.baseAc) }];
          if (l.effectAcBonus) terms.push({ label: "Effects", value: companionSigned(l.effectAcBonus), signed: true });
          if (l.manualAc) terms.push({ label: "Manual", value: companionSigned(l.manualAc), signed: true });
          return { rule: "Creator Intelligence Score" + (l.effectAcBonus ? " + Effects" : "") + (l.manualAc ? " + Manual" : ""), terms, total: String(l.effectiveAc) };
        }
        if (l.acMode === "unarmored") {
          const dexM = companionAbilityMod(l.effectiveScores.Dexterity);
          const terms = [{ label: "Base", value: "10" }, { label: "DEX", value: companionSigned(dexM), signed: true }];
          if (l.acDelta) terms.push({ label: "PB Scaling", value: companionSigned(l.acDelta), signed: true });
          if (l.effectAcBonus) terms.push({ label: "Effects", value: companionSigned(l.effectAcBonus), signed: true });
          if (l.manualAc) terms.push({ label: "Manual", value: companionSigned(l.manualAc), signed: true });
          return { rule: "10 + Dexterity Modifier" + (l.acDelta ? " + PB Delta" : "") + (l.effectAcBonus ? " + Effects" : "") + (l.manualAc ? " + Manual" : ""), terms, total: String(l.effectiveAc) };
        }
        const terms = [{ label: l.acSource || "Base AC", value: String(l.baseAc) }];
        if (l.acDelta) terms.push({ label: "PB Scaling", value: companionSigned(l.acDelta), signed: true });
        if (l.effectAcBonus) terms.push({ label: "Effects", value: companionSigned(l.effectAcBonus), signed: true });
        if (l.manualAc) terms.push({ label: "Manual", value: companionSigned(l.manualAc), signed: true });
        return { rule: "Base AC" + (l.acDelta ? " + PB Delta" : "") + (l.effectAcBonus ? " + Effects" : "") + (l.manualAc ? " + Manual" : ""), terms, total: String(l.effectiveAc) };
      },
      getFacts: (c, l) => [
        ["Base AC", `${l.baseAc}${l.acSource ? ` (${l.acSource})` : ""}`],
        ["PB AC Scaling", c.scaleWithPc && c.scaleAcWithPb ? `Enabled (${companionSigned(l.acDelta)})` : "Off"]
      ]
    })
  });

  const speedDisplay = (live.manualSpeed !== 0 || live.effectSpeedBonus !== 0 || (live.effectiveSpeedText && live.effectiveSpeedText.includes(",")) || live.effectiveWalk !== (Number(sb.speed?.walk) || 30))
    ? (live.effectiveSpeedText || `${live.effectiveWalk} ft.`)
    : (sb.speed?.raw || `${live.effectiveWalk} ft.`);
  mkStatTileBtn({
    label: "Speed",
    val: speedDisplay,
    sub: live.manualSpeed !== 0 ? `Base ${live.baseWalk} ft.` : "",
    statKey: "speed",
    adjusted: live.manualSpeed !== 0,
    onClick: ev => _compOpenStatModifier(comp.id, comp.name, {
      title: "Speed",
      statKey: "speed",
      step: 5,
      unit: " ft",
      trigger: ev.currentTarget,
      getFormula: (c, l) => {
        const terms = [{ label: "Base", value: l.baseWalk + " ft" }];
        if (l.effectSpeedBonus) terms.push({ label: "Effects", value: companionSigned(l.effectSpeedBonus) + " ft" });
        if (l.manualSpeed) terms.push({ label: "Manual", value: companionSigned(l.manualSpeed) + " ft" });
        return { rule: "Statblock Base" + (l.effectSpeedBonus ? " + Effects" : "") + " + Manual", terms, total: l.effectiveWalk + " ft" };
      },
      getFacts: (c, l) => [
        ["Walking speed", `${l.effectiveWalk} ft. (base ${l.baseWalk} ft.)`],
        ["All speeds", c.statblock?.speed?.raw || `${l.baseWalk} ft.`]
      ]
    })
  });

  mkStatTileBtn({
    label: "Initiative",
    val: companionSigned(live.effectiveInit),
    statKey: "initiative",
    adjusted: live.manualInit !== 0,
    onClick: ev => _compOpenStatModifier(comp.id, comp.name, {
      title: "Initiative",
      statKey: "initiative",
      step: 1,
      trigger: ev.currentTarget,
      getFormula: (c, l) => {
        const terms = [{ label: "DEX", value: companionSigned(l.baseInit), signed: true }];
        if (l.effectInitBonus) terms.push({ label: "Effects", value: companionSigned(l.effectInitBonus), signed: true });
        if (l.manualInit) terms.push({ label: "Manual", value: companionSigned(l.manualInit), signed: true });
        return { rule: "Dexterity Modifier" + (l.effectInitBonus ? " + Effects" : "") + " + Manual", terms, total: companionSigned(l.effectiveInit) };
      },
      getFacts: (c, l) => [
        ["Dexterity", `${l.effectiveScores.Dexterity} (${companionSigned(l.baseInit)})`]
      ]
    })
  });

  mkStatTileBtn({
    label: "Proficiency",
    val: companionSigned(live.effectivePb),
    sub: live.scaleWithPc ? "Synced to PC" : "Statblock base",
    onClick: ev => {
      if (typeof showMathPopover !== "function") return;
      showMathPopover(ev.currentTarget, `${comp.name} — Proficiency Bonus`, [
        ["Statblock Base PB", companionSigned(live.basePb)],
        ["PC Sync", live.scaleWithPc ? `Active (PC PB ${companionSigned(live.pcPb)}, delta ${companionSigned(live.pbDelta)})` : "Off"]
      ], "Applied to proficient saves, skills, attacks, and power DCs.", [], {
        rule: live.scaleWithPc ? "Synced to Player Character Proficiency Bonus" : "Statblock Base Proficiency Bonus",
        equation: live.scaleWithPc ? `Base ${companionSigned(live.basePb)} ${companionSigned(live.pbDelta)}` : `Base ${companionSigned(live.basePb)}`,
        total: companionSigned(live.effectivePb)
      });
    }
  });

  const reactTile = appendText(vitals, "div", "");
  reactTile.className = "compVitalTile";
  appendText(reactTile, "span", "Reaction").className = "compVitalLabel";
  const reactBtn = appendText(reactTile, "button", comp.reactionUsed ? "Used" : "Ready");
  reactBtn.type = "button";
  reactBtn.id = "compReactionToggle";
  reactBtn.className = "compReactionBtn" + (comp.reactionUsed ? " is-used" : "");
  reactBtn.setAttribute("aria-pressed", String(Boolean(comp.reactionUsed)));
  const reactHardBlocked = !live.canAct || live.conditions.includes("Shocked");
  reactBtn.disabled = reactHardBlocked;
  if (reactHardBlocked) reactBtn.title = live.reactionBlockedReason || "Cannot take reactions";
  reactBtn.addEventListener("click", () => {
    update(`Toggled ${comp.name} reaction`, s => {
      updateCompanionInSession(s, comp.id, c => toggleCompanionReaction(c));
    });
    _renderCompanionModal();
  });

  // Health box
  const hpBox = appendText(runner, "div", "");
  hpBox.className = "compHealthBox";
  const hpTop = appendText(hpBox, "div", "");
  hpTop.className = "compHpReadoutRow";
  const hpNum = appendText(hpTop, "button", `${live.hp} / ${live.effectiveMaxHp}${live.manualHpMax ? " *" : ""} HP`);
  hpNum.type = "button";
  hpNum.id = "compHpReadout";
  hpNum.className = "detailName hpReadoutBtn compHpNum" + (live.manualHpMax ? " is-adjusted" : "");
  hpNum.dataset.compStat = "hpMax";
  hpNum.setAttribute("aria-haspopup", "dialog");
  hpNum.setAttribute("aria-label", `Hit points ${live.hp} of ${live.effectiveMaxHp}${live.manualHpMax ? " (adjusted)" : ""}. Inspect or adjust maximum HP.`);
  hpNum.addEventListener("click", ev => _compOpenStatModifier(comp.id, comp.name, {
    title: "Maximum Hit Points",
    statKey: "hpMax",
    step: 1,
    unit: " HP",
    trigger: ev.currentTarget,
    getFormula: (c, l) => {
      if (l.hpScalingMode === "hitDie") {
        const terms = [{ label: `Hit Dice (${l.hitDiceNotation})`, value: String(l.baseHp) }];
        if (l.effectHpBonus) terms.push({ label: "Effects", value: companionSigned(l.effectHpBonus), signed: true });
        if (l.manualHpMax) terms.push({ label: "Manual", value: companionSigned(l.manualHpMax), signed: true });
        return { rule: "1st-Level Max Hit Die + CON + Higher Levels (Avg + CON)" + (l.effectHpBonus ? " + Effects" : "") + (l.manualHpMax ? " + Manual" : ""), terms, total: `${l.effectiveMaxHp} HP` };
      }
      const terms = [{ label: "Base HP", value: String(l.baseHp) }];
      if (l.hpPerPcLevel > 0) terms.push({ label: `${l.pcLevel}×${l.hpPerPcLevel} PC Level`, value: companionSigned(l.pcLevel * l.hpPerPcLevel), signed: true });
      if (l.effectHpBonus) terms.push({ label: "Effects", value: companionSigned(l.effectHpBonus), signed: true });
      if (l.manualHpMax) terms.push({ label: "Manual", value: companionSigned(l.manualHpMax), signed: true });
      return { rule: "Base HP + PC Level Scaling" + (l.effectHpBonus ? " + Effects" : "") + (l.manualHpMax ? " + Manual" : ""), terms, total: `${l.effectiveMaxHp} HP` };
    },
    getFacts: (c, l) => [
      ["Current HP", `${l.hp} / ${l.effectiveMaxHp}`],
      ["Base Formula", c.statblock?.hp?.formula || String(l.baseHp)],
      ...(l.temp > 0 ? [["Temporary HP", String(l.temp)]] : [])
    ]
  }));
  if (live.temp > 0) {
    const tmpBadge = appendText(hpTop, "span", `+${live.temp} temp`);
    tmpBadge.id = "compTempReadout";
    tmpBadge.className = "compTempBadge";
  }
  appendText(hpTop, "span", live.hpFormulaNote).className = "muted compHpFormula";

  const hpTrack = appendText(hpBox, "div", "");
  hpTrack.className = "bar";
  const hpFill = appendText(hpTrack, "i", "");
  const hpPct = Math.round((live.hp / Math.max(1, live.effectiveMaxHp)) * 100);
  hpFill.style.width = hpPct + "%";
  const compHpState = hpPct <= 25 ? "low" : (hpPct <= 50 ? "mid" : "ok");
  hpTrack.dataset.hpState = compHpState;
  if (compHpState === "low") hpFill.className = "is-low";
  else if (compHpState === "mid") hpFill.className = "is-mid";

  const hpCtrl = appendText(hpBox, "div", "");
  hpCtrl.className = "row wrap compHpControls";
  const amtLbl = appendText(hpCtrl, "label", "");
  amtLbl.className = "compHpAmtLabel";
  appendText(amtLbl, "span", "Amount");
  const amtInput = document.createElement("input");
  amtInput.type = "number";
  amtInput.id = "compHpAmount";
  amtInput.min = "0";
  amtInput.value = _compHpAmountVal;
  amtInput.addEventListener("input", () => { _compHpAmountVal = amtInput.value; });
  amtLbl.append(amtInput);

  const dmgBtn = appendText(hpCtrl, "button", "Damage");
  dmgBtn.type = "button";
  dmgBtn.id = "compDamageBtn";
  dmgBtn.className = "hpDamage";
  dmgBtn.addEventListener("click", () => {
    const v = Math.max(0, Math.floor(Number(amtInput.value) || 0));
    if (!v) return;
    let stopperNote = "";
    let tempEndNote = "";
    update(`${comp.name} took ${v} damage`, s => {
      updateCompanionInSession(s, comp.id, c => {
        delete c._lastTempHpEndedNotice;
        const res = applyCompanionDamage(c, v, live.effectiveMaxHp, { profile, session: s });
        if (res?.triggeredStopper?.name) stopperNote = res.triggeredStopper.name;
        if (c._lastTempHpEndedNotice) {
          tempEndNote = c._lastTempHpEndedNotice;
          delete c._lastTempHpEndedNotice;
        }
      });
    });
    if ((stopperNote || tempEndNote) && Array.isArray(app?.history) && app.history.length) {
      const parts = [`${comp.name} took ${v} damage`];
      if (stopperNote) parts.push(`${stopperNote} kept at 1 HP`);
      if (tempEndNote) parts.push(tempEndNote);
      const msg = parts.join(" · ");
      app.history[app.history.length - 1].label = msg;
      if (typeof notice !== "undefined") notice = msg;
    }
    _renderCompanionModal();
  });

  const healBtn = appendText(hpCtrl, "button", "Heal");
  healBtn.type = "button";
  healBtn.id = "compHealBtn";
  healBtn.className = "hpHeal";
  healBtn.addEventListener("click", () => {
    const v = Math.max(0, Math.floor(Number(amtInput.value) || 0));
    if (!v) return;
    update(`${comp.name} healed ${v} HP`, s => {
      updateCompanionInSession(s, comp.id, c => applyCompanionHealing(c, v, live.effectiveMaxHp));
    });
    _renderCompanionModal();
  });

  const tempBtn = appendText(hpCtrl, "button", "+ Temp HP");
  tempBtn.type = "button";
  tempBtn.id = "compTempBtn";
  tempBtn.addEventListener("click", () => {
    const v = Math.max(0, Math.floor(Number(amtInput.value) || 0));
    if (!v) return;
    let tempEndNote = "";
    update(`${comp.name} gained ${v} temp HP`, s => {
      updateCompanionInSession(s, comp.id, c => {
        delete c._lastTempHpEndedNotice;
        applyCompanionTempHp(c, v, { profile });
        if (c._lastTempHpEndedNotice) {
          tempEndNote = c._lastTempHpEndedNotice;
          delete c._lastTempHpEndedNotice;
        }
      });
    });
    if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
    _renderCompanionModal();
  });

  if (live.temp > 0) {
    const clrTempBtn = appendText(hpCtrl, "button", "Clear temp");
    clrTempBtn.type = "button";
    clrTempBtn.id = "compClearTempBtn";
    clrTempBtn.addEventListener("click", () => {
      let tempEndNote = "";
      update(`Cleared ${comp.name} temp HP`, s => {
        updateCompanionInSession(s, comp.id, c => {
          delete c._lastTempHpEndedNotice;
          if (typeof setSessionTempHp === "function") setSessionTempHp(c, 0, { force: true, profile });
          else { c.temp = 0; c.tempSource = ""; c.tempHpSource = null; }
          if (c._lastTempHpEndedNotice) {
            tempEndNote = c._lastTempHpEndedNotice;
            delete c._lastTempHpEndedNotice;
          }
        });
      });
      if (tempEndNote && typeof notice !== "undefined") notice = tempEndNote;
      _renderCompanionModal();
    });
  }

  // 4c-ii. Defense Pills (#compDefense — Exact PC Parity via renderDefensePills)
  const compDefEl = appendText(runner, "div", "");
  compDefEl.id = "compDefense";
  compDefEl.className = "defense compDefense";
  if (typeof renderDefensePills === "function") {
    renderDefensePills(compDefEl, syn.profile, syn.session, {
      skipEncumbrance: true,
      onDropConcentration: cName => {
        update(`Ended ${comp.name} concentration on ${cName}`, s => {
          updateCompanionInSession(s, comp.id, c => _compEndConcentration(c, cName));
        });
        _renderCompanionModal();
      },
      onDropAllConcentration: () => {
        update(`Ended ${comp.name} concentration`, s => {
          updateCompanionInSession(s, comp.id, c => _compEndConcentration(c));
        });
        _renderCompanionModal();
      }
    });
  } else {
    compDefEl.hidden = true;
  }

  // 4c-iii. Active Effects & Merged Concentration (Open Cards, Exact PC #activeStatus Parity)
  _compRenderActiveStatus(runner, comp, live, syn);

  // 4d. Conditions Strip
  const condSec = appendText(runner, "section", "");
  condSec.className = "compSection";
  const condHead = appendText(condSec, "div", "");
  condHead.className = "compCondHead";
  appendText(condHead, "h4", "Conditions").className = "compSectionTitle";
  if (live.incapacitatedReason) {
    appendText(condHead, "span", live.incapacitatedReason).className = "conditionHint";
  }
  const condChips = appendText(condSec, "div", "");
  condChips.id = "compConditionChips";
  condChips.className = "pickerChips";
  for (const cond of COMPANION_CONDITIONS) {
    const isOn = live.conditions.includes(cond);
    const chip = appendText(condChips, "button", cond);
    chip.type = "button";
    chip.className = "pickerChip" + (isOn ? " is-selected" : "");
    chip.setAttribute("aria-pressed", String(isOn));
    chip.dataset.condition = cond;
    chip.addEventListener("click", () => {
      update(`${isOn ? "Removed" : "Applied"} ${cond} on ${comp.name}`, s => {
        updateCompanionInSession(s, comp.id, c => toggleCompanionCondition(c, cond));
      });
      _renderCompanionModal();
    });
  }

  // 4e. Clickable Mutable Ability Scores, Saving Throws & Skills (Exact PC Inspector Parity)
  const abGrid = appendText(runner, "div", "");
  abGrid.className = "compAbilityGrid";
  for (const ab of COMPANION_ABILITIES) {
    const sc = live.effectiveScores[ab];
    const mod = companionAbilityMod(sc);
    const abAdj = Number(live.statModifiers["ability:" + ab]) || 0;
    const tile = appendText(abGrid, "button", "");
    tile.type = "button";
    tile.className = "compAbilityTile compAbilityBtn" + (abAdj ? " is-adjusted" : "");
    tile.dataset.compStat = "ability:" + ab;
    tile.setAttribute("aria-haspopup", "dialog");
    tile.setAttribute("aria-label", `${ab} ${companionSigned(mod)}, score ${sc}${abAdj ? " (adjusted)" : ""}. Inspect formula or adjust.`);
    appendText(tile, "span", ab.slice(0, 3).toUpperCase()).className = "compAbilityLabel";
    const modEl = appendText(tile, "strong", companionSigned(mod));
    modEl.className = "compAbilityMod";
    if (abAdj) {
      const mark = appendText(modEl, "span", "*");
      mark.className = "adjustedMark";
      mark.setAttribute("aria-hidden", "true");
    }
    appendText(tile, "small", String(sc)).className = "muted";
    tile.addEventListener("click", ev => _compOpenStatModifier(comp.id, comp.name, {
      title: ab + " score",
      statKey: "ability:" + ab,
      step: 1,
      trigger: ev.currentTarget,
      getFormula: (c, l) => {
        const bVal = l.baseScores[ab];
        const eVal = l.effectiveScores[ab];
        const adj = Number(l.statModifiers["ability:" + ab]) || 0;
        const terms = [{ label: "Base", value: String(bVal) }];
        if (adj) terms.push({ label: "Manual", value: companionSigned(adj), signed: true });
        return [
          { label: "Score", rule: "Base + Manual", terms, total: String(eVal) },
          { label: "Modifier", rule: "floor((Score − 10) / 2)", equation: `floor((${eVal} − 10) / 2)`, total: companionSigned(companionAbilityMod(eVal)) }
        ];
      },
      getFacts: (c, l) => [
        ["Base score", String(l.baseScores[ab])],
        ["Current modifier", companionSigned(companionAbilityMod(l.effectiveScores[ab]))]
      ]
    }));
  }

  // Saving Throws grid (all 6 abilities clickable & mutable)
  const savesSec = appendText(runner, "div", "");
  savesSec.className = "compStatStrip";
  appendText(savesSec, "span", "Saving throws").className = "compSectionTitle";
  const saveGrid = appendText(savesSec, "div", "");
  saveGrid.id = "compSaveGrid";
  saveGrid.className = "compSaveGrid";
  for (const ab of COMPANION_ABILITIES) {
    const sv = live.allSaves[ab];
    const btn = appendText(saveGrid, "button", "");
    btn.type = "button";
    btn.className = "compStatChip" + (sv.proficient ? " is-proficient" : "") + (sv.manual ? " is-adjusted" : "");
    btn.dataset.compStat = "save:" + ab;
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-label", `${ab} saving throw ${companionSigned(sv.total)}${sv.proficient ? " (Proficient)" : ""}${sv.manual ? " (adjusted)" : ""}. Inspect formula or adjust.`);
    appendText(btn, "span", `${ab.slice(0, 3).toUpperCase()} ${companionSigned(sv.total)}`);
    if (sv.manual) {
      const mk = appendText(btn, "span", "*");
      mk.className = "adjustedMark";
      mk.setAttribute("aria-hidden", "true");
    }
    if (sv.proficient) {
      const tag = appendText(btn, "small", "P");
      tag.className = "saveProfTag";
      tag.title = "Proficient";
    }
    btn.addEventListener("click", ev => _compOpenStatModifier(comp.id, comp.name, {
      title: ab + " saving throw",
      statKey: "save:" + ab,
      step: 1,
      trigger: ev.currentTarget,
      getFormula: (c, l) => {
        const sNow = l.allSaves[ab];
        const terms = sNow.proficient
          ? [{ label: "Statblock Save", value: companionSigned(sNow.sbBase), signed: true }]
          : [{ label: ab.slice(0, 3).toUpperCase(), value: companionSigned(sNow.baseMod), signed: true }];
        if (sNow.proficient && l.pbDelta) terms.push({ label: "PB Sync", value: companionSigned(l.pbDelta), signed: true });
        const abDeltaNow = companionAbilityMod(l.effectiveScores[ab]) - companionAbilityMod(l.baseScores[ab]);
        if (sNow.proficient && abDeltaNow) terms.push({ label: ab.slice(0, 3).toUpperCase() + " Adj", value: companionSigned(abDeltaNow), signed: true });
        if (sNow.effectBonus) terms.push({ label: "Effects", value: companionSigned(sNow.effectBonus), signed: true });
        if (sNow.manual) terms.push({ label: "Manual", value: companionSigned(sNow.manual), signed: true });
        return { rule: "1d20 + Ability Mod + Proficiency (if any)" + (sNow.effectBonus ? " + Effects" : "") + " + Manual", terms, total: companionSigned(sNow.total) };
      },
      getFacts: (c, l) => {
        const sNow = l.allSaves[ab];
        return [
          ["Training", sNow.proficient ? "Proficient" : "Not proficient"],
          ["Ability modifier", `${ab} (${companionSigned(sNow.baseMod)})`]
        ];
      }
    }));
  }
  if (typeof resolveBroadSaveModifiers === "function" && typeof renderSituationalStrip === "function") {
    const compSaveStrip = appendText(savesSec, "div", "");
    compSaveStrip.id = "compSaveSituationalStrip";
    compSaveStrip.className = "situationalStrip compSituationalStrip";
    renderSituationalStrip(compSaveStrip, resolveBroadSaveModifiers(syn.profile, syn.session), syn.profile, syn.session);
  }

  // Skills strip (clickable & mutable)
  const skillEntries = Object.entries(live.skills);
  if (skillEntries.length) {
    const skSec = appendText(runner, "div", "");
    skSec.className = "compStatStrip";
    appendText(skSec, "span", "Skills").className = "compSectionTitle";
    const skGrid = appendText(skSec, "div", "");
    skGrid.id = "compSkillGrid";
    skGrid.className = "compSkillChips";
    for (const [sk, val] of skillEntries) {
      const manualSk = Number(live.statModifiers["skill:" + sk]) || 0;
      const btn = appendText(skGrid, "button", "");
      btn.type = "button";
      btn.className = "compStatChip is-proficient" + (manualSk ? " is-adjusted" : "");
      btn.dataset.compStat = "skill:" + sk;
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-label", `${sk} ${companionSigned(val)}${manualSk ? " (adjusted)" : ""}. Inspect formula or adjust.`);
      appendText(btn, "span", `${sk} ${companionSigned(val)}`);
      if (manualSk) {
        const mk = appendText(btn, "span", "*");
        mk.className = "adjustedMark";
        mk.setAttribute("aria-hidden", "true");
      }
      btn.addEventListener("click", ev => _compOpenStatModifier(comp.id, comp.name, {
        title: sk,
        statKey: "skill:" + sk,
        step: 1,
        trigger: ev.currentTarget,
        getFormula: (c, l) => {
          const hasSbSk = c.statblock?.skills && Number.isFinite(Number(c.statblock.skills[sk]));
          const baseSk = hasSbSk ? Number(c.statblock.skills[sk]) : 0;
          const curVal = l.skills[sk];
          const mSk = Number(l.statModifiers["skill:" + sk]) || 0;
          const effSk = Number(l.skillEffectBonuses?.[sk]) || 0;
          const govAb = (typeof skills !== "undefined" && skills?.[sk]) || "";
          const terms = hasSbSk
            ? [{ label: "Statblock Skill", value: companionSigned(baseSk), signed: true }]
            : [{ label: "Base", value: companionSigned(curVal - effSk - mSk), signed: true }];
          if (hasSbSk && l.pbDelta) terms.push({ label: "PB Sync", value: companionSigned(l.pbDelta), signed: true });
          const abD = (hasSbSk && govAb) ? (companionAbilityMod(l.effectiveScores[govAb]) - companionAbilityMod(l.baseScores[govAb])) : 0;
          if (abD) terms.push({ label: govAb.slice(0, 3).toUpperCase() + " Adj", value: companionSigned(abD), signed: true });
          if (effSk) terms.push({ label: "Effects", value: companionSigned(effSk), signed: true });
          if (mSk) terms.push({ label: "Manual", value: companionSigned(mSk), signed: true });
          return { rule: "1d20 + Skill + Scaling" + (effSk ? " + Effects" : "") + " + Manual", terms, total: companionSigned(curVal) };
        },
        getFacts: (c, l) => {
          const govAb = (typeof skills !== "undefined" && skills?.[sk]) || "";
          return [
            ...(govAb ? [["Governing ability", `${govAb} (${companionSigned(companionAbilityMod(l.effectiveScores[govAb]))})`]] : []),
            ["Base statblock bonus", companionSigned(Number(c.statblock?.skills?.[sk]) || 0)]
          ];
        }
      }));
    }
    if (typeof resolveBroadSkillModifiers === "function" && typeof renderSituationalStrip === "function") {
      const compSkillStrip = appendText(skSec, "div", "");
      compSkillStrip.id = "compSkillSituationalStrip";
      compSkillStrip.className = "situationalStrip compSituationalStrip";
      renderSituationalStrip(compSkillStrip, resolveBroadSkillModifiers(syn.profile, syn.session), syn.profile, syn.session);
    }
  } else if (typeof resolveBroadSkillModifiers === "function" && typeof renderSituationalStrip === "function") {
    const broadSk = resolveBroadSkillModifiers(syn.profile, syn.session);
    if (broadSk.length) {
      const skSec = appendText(runner, "div", "");
      skSec.className = "compStatStrip";
      appendText(skSec, "span", "Skills").className = "compSectionTitle";
      const compSkillStrip = appendText(skSec, "div", "");
      compSkillStrip.id = "compSkillSituationalStrip";
      compSkillStrip.className = "situationalStrip compSituationalStrip";
      renderSituationalStrip(compSkillStrip, broadSk, syn.profile, syn.session);
    }
  }

  if (sb.languages?.length) {
    const dl = appendText(runner, "dl", "");
    dl.className = "infoFacts compFacts";
    const row = appendText(dl, "div", "");
    if (sb.languages.join(", ").length > 34) row.className = "is-wide";
    appendText(row, "dt", "Languages");
    appendText(row, "dd", sb.languages.join(", "));
  }

  // 4f. Combat Capabilities Grouped by Action Economy (Actions, Bonus Actions, Reactions, Special)
  const combatSec = appendText(runner, "section", "");
  combatSec.id = "compCombatSection";
  combatSec.className = "compSection compCombatSection";
  const combatHead = appendText(combatSec, "div", "");
  combatHead.className = "compCombatHead";
  appendText(combatHead, "h4", "Combat capabilities").className = "compSectionTitle";
  if (live.hpScalingMode === "hitDie" && live.progression) {
    const cueTxt = live.progression.hasCompanionFreedom
      ? "Acts independently"
      : (live.progression.hasHelpful ? "Bonus action to direct · Helpful (BA)" : "Bonus action to direct");
    appendText(combatHead, "span", cueTxt).className = "compActionCue";
  }

  const compCast = live.casting.length ? _compBuildCastingTriggers(comp, live, profile, session) : null;
  if (live.casting.length) {
    _compRenderCastingStatusStrip(combatSec, comp, live);
  }
  const compSeenNames = new Set([
    ...live.actions.map(e => normalizeName(e.item?.name)),
    ...live.bonusActions.map(e => normalizeName(e.item?.name)),
    ...live.reactions.map(e => normalizeName(e.item?.name))
  ]);
  const compActions = [...live.actions];
  const compBonus = [...live.bonusActions];
  const compReactions = [...live.reactions];
  const compSpecialTraits = [];
  for (const tEntry of live.traits) {
    const normT = normalizeName(tEntry.item?.name);
    if (compSeenNames.has(normT)) continue;
    compSeenNames.add(normT);
    const route = typeof classifyStatblockTrait === "function"
      ? classifyStatblockTrait(tEntry.item, syn.profile, syn.session)
      : { placement: "special" };
    if (route.placement === "suppressed") continue;
    if (route.placement === "action") compActions.push(tEntry);
    else if (route.placement === "bonus") compBonus.push(tEntry);
    else if (route.placement === "reaction") compReactions.push(tEntry);
    else if (tEntry.isRecharge || tEntry.limMax > 0 || tEntry.toggleEffect || (tEntry.resourceId && tEntry.resMax > 0)) {
      compSpecialTraits.push(tEntry);
    }
  }
  _compRenderActionSection(combatSec, "Actions", compActions, comp, live, {
    castTriggers: compCast?.byZone.Action,
    synProfile: syn.profile,
    synSession: syn.session,
    headingAriaLabel: "Standard combat actions reference",
    onHeadingClick: trig => typeof showStandardActionsDialog === "function" && showStandardActionsDialog(trig, syn.profile, syn.session)
  });
  _compRenderActionSection(combatSec, "Bonus actions", compBonus, comp, live, {
    castTriggers: compCast?.byZone.BonusAction,
    synProfile: syn.profile,
    synSession: syn.session,
    headingAriaLabel: "How bonus actions work",
    onHeadingClick: trig => typeof showBonusActionInfoDialog === "function" && showBonusActionInfoDialog(trig, syn.profile, syn.session)
  });
  _compRenderActionSection(combatSec, "Reactions", compReactions, comp, live, {
    isReaction: true,
    castTriggers: compCast?.byZone.Reaction,
    synProfile: syn.profile,
    synSession: syn.session,
    headingAriaLabel: "How reactions work",
    onHeadingClick: trig => typeof showReactionInfoDialog === "function" && showReactionInfoDialog(trig, syn.profile, syn.session)
  });
  if (compSpecialTraits.length || compCast?.byZone.Special?.length) {
    _compRenderActionSection(combatSec, "Free Action", compSpecialTraits, comp, live, {
      castTriggers: compCast?.byZone.Special,
      synProfile: syn.profile,
      synSession: syn.session
    });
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
          if (ef.mode === "halfProficiency") pushTag("½ PB non-prof saves");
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
          pushTag(`${ef.target} ${ef.kind === "armor" ? "armor prof" : "prof"}`);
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
          const sc = String(ef.scope || "attack").toLowerCase();
          pushTag(sc === "skill" ? "Skill Reroll" : (sc === "save" ? "Save Reroll" : "Attack Reroll"));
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

    const subChoiceResults = typeof evaluateCompanionTraitSubChoices === "function"
      ? evaluateCompanionTraitSubChoices(comp)
      : [];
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
          const rmBtn = appendText(tagRow, "button", "Remove");
          rmBtn.type = "button";
          rmBtn.className = "compTraitRemoveBtn";
          rmBtn.dataset.removeTraitId = item._selectedTraitId;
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
        const interpTxt = typeof interpolateRuleTokens === "function"
          ? interpolateRuleTokens(cleanTxt, profile, session)
          : cleanTxt;
        appendText(card, "p", interpTxt).className = "compTraitText";
      }
    }
  }

  // 4g. Companion Resources & Rests (#compResources — Exact PC #resources Parity)
  _compRenderResources(runner, comp, live, syn, profile, session);
  if (prevScrollTop > 0) body.scrollTop = prevScrollTop;
  if (dlg.open) {
    _restoreCompanionModalFocus(body, prevFocus, renderOpts);
  }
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
      <button type="button" id="closeCompTraitPicker" class="dialogClose" aria-label="Close Companion Traits picker">×</button>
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
  if (typeof wireDialogDismissal === "function") {
    wireDialogDismissal(dlg, dlg.querySelector("#closeCompTraitPicker"));
  }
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
    if (typeof restoreDialogFocus === "function") {
      restoreDialogFocus(trig, fallback);
    } else {
      _compFocusEl(trig) || _compFocusEl(fallback);
    }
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
  const baseCore = typeof computeCompanionCoreStats === "function"
    ? computeCompanionCoreStats({ ...comp, selectedTraits: [], selectedTraitSnapshots: {} }, profile, session)
    : null;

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
      ? `Over PB (+${tb.overPbCount})`
      : `Legal over-PB tradeoff (+${tb.overPbCount})`;
    const pen = appendText(budgetBar, "span", `${labelPrefix}: ${tb.overPbPenaltyLabel}`);
    pen.id = "compTraitPickerPenalty";
    pen.className = "compOverPbPenalty";
  } else if (tb.overPbPenalty && tb.extraTraits > 0) {
    const unitLbl = typeof _formatCompanionOverPbPenaltyLabel === "function"
      ? _formatCompanionOverPbPenaltyLabel(1, tb.overPbPenalty)
      : "";
    if (unitLbl) {
      const hintEl = appendText(budgetBar, "span", `Optional over-PB bond slots (${tb.extraTraits}): ${unitLbl} each above PB (${tb.pb})`);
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

  if (typeof createSearchablePicker === "function") {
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
}

function openCompanionTraitPickerModal(compId, trigger = null, opts = {}) {
  const dlg = _ensureCompanionTraitPickerModal();
  dlg._trigger = trigger || document.activeElement || null;
  dlg._onClose = typeof opts?.onClose === "function" ? opts.onClose : null;
  return ensureCompanionTraitsCatalog().then(() => {
    _renderCompanionTraitPicker(compId);
    if (!dlg.open) dlg.showModal();
    getElementById("compTraitPickerTitle")?.focus();
  });
}

function _openCompanionTraitPicker(compId, trigger = null, opts = {}) {
  return openCompanionTraitPickerModal(compId, trigger, opts);
}

function openCompanionTraitChoicePicker(compId, traitId, trigger = null, opts = {}) {
  if (!app?.character || app.character.profile?.isStatblock) return Promise.resolve();
  const needAudit = typeof SW5E_ALL_TOOLS === "undefined" || typeof SW5E_LANGUAGES === "undefined";
  const loadAudit = needAudit && typeof loadLazyScript === "function"
    ? loadLazyScript("application/character-audit.js").catch(() => {})
    : Promise.resolve();
  return Promise.all([ensureCompanionTraitsCatalog(), loadAudit]).then(() => {
    const { profile, session } = app.character;
    const comp = (Array.isArray(session?.companions) ? session.companions : []).find(c => c && c.id === compId);
    if (!comp) return;
    const subChoices = typeof evaluateCompanionTraitSubChoices === "function"
      ? evaluateCompanionTraitSubChoices(comp)
      : [];
    const sc = subChoices.find(s => s && s.traitId === traitId);
    if (!sc) return;

    const allSkills = typeof SKILLS !== "undefined" && Array.isArray(SKILLS)
      ? SKILLS.map(s => (typeof s === "string" ? s : s.name)).filter(Boolean)
      : (typeof SKILL_METADATA !== "undefined" ? Object.keys(SKILL_METADATA) : []);
    const skillSet = new Set(allSkills);
    const allTools = typeof SW5E_ALL_TOOLS !== "undefined" && Array.isArray(SW5E_ALL_TOOLS) ? SW5E_ALL_TOOLS : [];
    const allLangs = typeof SW5E_LANGUAGES !== "undefined" && Array.isArray(SW5E_LANGUAGES) ? SW5E_LANGUAGES : [];

    let options = [];
    if (sc.kind === "skillOrTool") {
      options = [...new Set([...allSkills, ...allTools])];
    } else if (sc.kind === "language") {
      options = [...allLangs];
    } else if (sc.kind === "skill") {
      options = [...allSkills];
    } else if (sc.kind === "tool") {
      options = [...allTools];
    } else {
      options = [...new Set([...allSkills, ...allTools, ...allLangs])];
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

    if (typeof createSearchablePicker === "function") {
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
    }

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
  if (!app?.character || app.character.profile?.isStatblock) return;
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
  _renderCompanionModal();
  if (!dlg.open) dlg.showModal();
  const hasAnySelected = (Array.isArray(app?.character?.session?.companions) ? app.character.session.companions : [])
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
