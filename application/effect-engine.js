"use strict";
/**
 * SW5e Character Viewer — Unified Open-Primitive Effect Engine (Step 0C)
 * Implements docs/effect-primitives.md:
 *   - Single collector `collectCharacterEffects(profile, session)` across all character sources
 *   - Automatic expansion of `innateActiveEffect` powers without concentration or point cost
 *   - Generic subsystem resolvers consumed by rules.js, conditions.js, casting.js, and skills.js
 *   - Unified structured effects[] collector across all 22 rule-element kinds
 */

let _inEvaluateMinAbility = false;
function _resolveScoresForWhen(profile, session, ctx = {}) {
  if (!ctx?.collectedEffects && !_inEvaluateMinAbility && typeof effectiveScores === "function") {
    _inEvaluateMinAbility = true;
    try {
      return effectiveScores(profile, session) || {};
    } finally {
      _inEvaluateMinAbility = false;
    }
  }
  if (typeof computeEffectiveScores === "function") {
    return computeEffectiveScores(profile, session, {
      collectedEffects: Array.isArray(ctx?.collectedEffects) ? ctx.collectedEffects : []
    }) || {};
  }
  return profile?.baseScores || profile?.scores || {};
}


function _normToolProfKey(name) {
  let s = String(name || "").replace(/\s*\(Expertise\)\s*$/i, "").trim();
  if (!s) return "";
  s = s.replace(/[’']/g, "'").replace(/\bkits\b/gi, "kit").replace(/\bartificer'?s tools\b/gi, "Artificer's implements");
  return typeof normalizeName === "function" ? normalizeName(s) : s.toLowerCase();
}

function _hasToolProficiencyForWhen(toolName, profile, session, ctx = {}) {
  const want = _normToolProfKey(toolName);
  if (!want) return false;
  const checkList = list => {
    for (const raw of (list || [])) {
      if (!raw) continue;
      const k = _normToolProfKey(raw);
      if (k === want) return true;
      // Handle comma/semicolon-delimited legacy strings
      if (/[;,]/.test(String(raw))) {
        for (const part of String(raw).split(/[;,]/)) {
          if (_normToolProfKey(part) === want) return true;
        }
      }
    }
    return false;
  };
  // 1. Already-collected effects (Steps 1-6: species, background, class, archetype, customizations, feats)
  if (Array.isArray(ctx?.collectedEffects)) {
    for (const e of ctx.collectedEffects) {
      if (e && e.type === "proficiency" && (e.kind === "tool" || e.kind === "skillOrTool") && e.target) {
        if (_normToolProfKey(e.target) === want) return true;
      }
    }
  }
  // 2. Classes (starting + multiclass)
  const clsEntries = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
  for (const cEntry of clsEntries) {
    const cRec = cEntry?.record;
    if (!cRec) continue;
    if (cEntry.isStarting) {
      const clsTools = Array.isArray(cRec.toolProficiencies) ? cRec.toolProficiencies
        : (Array.isArray(cRec.toolProficienciesList) ? cRec.toolProficienciesList : (cRec.toolProficiencies ? [cRec.toolProficiencies] : []));
      const concreteClsTools = clsTools.filter(t => typeof isRawProficiencyPlaceholder !== "function" || !isRawProficiencyPlaceholder(t));
      if (checkList(concreteClsTools)) return true;
      if (session?.startingClassToolChoice && checkList([session.startingClassToolChoice])) return true;
    } else {
      if (checkList(cRec.multiclassProficiencies)) return true;
      const mcMap = session?.multiclassProficiencyChoices || {};
      const mcKey = Object.keys(mcMap).find(k => _effNorm(k) === _effNorm(cRec.name));
      if (mcKey && Array.isArray(mcMap[mcKey]?.tools) && checkList(mcMap[mcKey].tools)) return true;
    }
  }
  // 3. Background choices & fixed tool proficiencies
  const bg = typeof backgroundRecord === "function" ? backgroundRecord(profile?.background) : null;
  if (bg) {
    const bgChoices = session?.backgroundChoices || {};
    for (const picks of Object.values(bgChoices)) {
      if (Array.isArray(picks) && checkList(picks)) return true;
    }
    if (bg.toolProficiencies && checkList([bg.toolProficiencies])) return true;
  }
  // 4. Custom proficiencies on profile
  if (checkList(profile?.customProficiencies)) return true;
  // 5. Feat choices (single or multiChoice)
  for (const feat of (session?.feats || [])) {
    if (!feat) continue;
    const picks = Array.isArray(feat.multiChoice) && feat.multiChoice.length ? feat.multiChoice : (feat.choice ? [feat.choice] : []);
    if (checkList(picks)) return true;
  }
  // 6. Customization & species trait choices
  for (const picks of Object.values(session?.classOptionChoices || {})) {
    if (Array.isArray(picks) && checkList(picks)) return true;
  }
  for (const picks of Object.values(session?.speciesTraitChoices || {})) {
    if (Array.isArray(picks) && checkList(picks)) return true;
  }
  return false;
}

let _inNoZeroHpCheck = false;
function evaluateEffectWhen(when, profile, session, ctx = {}) {
  if (!when || typeof when !== "object") return true;
  const totalLvl = Number(profile?.level || 1);
  const gateLvl = ctx.classLevel !== undefined ? Number(ctx.classLevel) : totalLvl;
  if (when.minLevel !== undefined && gateLvl < when.minLevel) return false;
  if (when.maxLevel !== undefined && gateLvl > when.maxLevel) return false;
  if (when.totalMinLevel !== undefined && totalLvl < when.totalMinLevel) return false;
  if (when.className) {
    const hasMatch = typeof hasClass === "function"
      ? hasClass(profile, when.className)
      : normalizeName(profile?.className) === normalizeName(when.className);
    if (!hasMatch) return false;
  }
  if (when.minClassLevel !== undefined) {
    const targetCls = when.className || ctx.className || "";
    const clsLvl = targetCls && typeof classLevelOf === "function"
      ? classLevelOf(profile, targetCls)
      : (ctx.classLevel !== undefined ? Number(ctx.classLevel) : totalLvl);
    if (clsLvl < when.minClassLevel) return false;
  }
  if (when.activeEffect) {
    const canonOf = n => (typeof lightsaberFormRule === "function" && lightsaberFormRule(n)?.name) || n;
    const required = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
    const effs = session?.effects || [];
    for (const reqName of required) {
      const target = normalizeName(canonOf(reqName));
      const active = effs.some(e =>
        normalizeName(canonOf(e.name)) === target &&
        (!when.activeEffectTarget || (e.targetScope || "self") === when.activeEffectTarget)
      );
      if (!active) return false;
    }
  }
  if (when.notActiveEffect) {
    const canonOf = n => (typeof lightsaberFormRule === "function" && lightsaberFormRule(n)?.name) || n;
    const target = normalizeName(canonOf(when.notActiveEffect));
    const active = (session?.effects || []).some(e => normalizeName(canonOf(e.name)) === target);
    if (active) return false;
  }
  if (when.noShield === true && session) {
    const hasUnanchored = typeof equippedUnanchoredShield === "function"
      ? Boolean(equippedUnanchoredShield(session))
      : (session.equipped || []).some(eq => eq.equipped && !eq.anchored && typeof equipmentGroup === "function" && typeof itemRule === "function" && equipmentGroup(itemRule(eq.name, eq)) === "shield");
    if (hasUnanchored) return false;
  }
  if (when.monkMartialArts === true) {
    const isMonkCls = typeof hasClass === "function" ? hasClass(profile, "Monk") : normalizeName(profile?.className) === "monk";
    if (!isMonkCls) return false;
    if (session) {
      const hasSh = typeof equippedUnanchoredShield === "function" ? Boolean(equippedUnanchoredShield(session)) : false;
      if (hasSh) return false;
      const eqArm = typeof equippedRule === "function" ? equippedRule(session, "armor") : null;
      if (eqArm) {
        const allowedTiers = new Set();
        let hasAllowed = false;
        const scanAllowed = effs => {
          for (const ef of (effs || [])) {
            if (ef?.type === "combatTrait" && ef.kind === "monkArmorAllowed") {
              hasAllowed = true;
              for (const tr of (ef.armorTiers || ["Light", "Medium"])) allowedTiers.add(tr);
            }
          }
        };
        scanAllowed(ctx?.collectedEffects);
        for (const optName of (session.classOptions || [])) {
          if (typeof classOptionRule === "function") scanAllowed(classOptionRule(optName)?.effects);
        }
        const clsList = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
        for (const c of clsList) {
          const aName = c.archetype || session.approaches?.[c.name] || "";
          if (aName && typeof archetypeRecord === "function") scanAllowed(archetypeRecord(aName, c.name)?.effects);
        }
        if (!hasAllowed || !allowedTiers.has(eqArm.armor)) return false;
      }
    }
  }
  if (when.noArmor === true && session) {
    const hasArmor = (session.equipped || []).some(eq =>
      eq.equipped && typeof equipmentGroup === "function" && typeof itemRule === "function" &&
      equipmentGroup(itemRule(eq.name, eq)) === "armor"
    );
    if (hasArmor) return false;
  }
  if (when.noHeavyArmor === true && session) {
    const hasHeavy = (session.equipped || []).some(eq => {
      if (!eq || !eq.equipped || typeof equipmentGroup !== "function" || typeof itemRule !== "function") return false;
      const r = itemRule(eq.name, eq);
      return r && equipmentGroup(r) === "armor" && r.armor === "Heavy";
    });
    if (hasHeavy) return false;
  }
  if (when.noMediumOrHeavyArmor === true && session) {
    const hasMedHeavy = (session.equipped || []).some(eq => {
      if (!eq || !eq.equipped || typeof equipmentGroup !== "function" || typeof itemRule !== "function") return false;
      const r = itemRule(eq.name, eq);
      return r && equipmentGroup(r) === "armor" && (r.armor === "Medium" || r.armor === "Heavy");
    });
    if (hasMedHeavy) return false;
  }
  if (when.noMediumOrHeavyShield === true && session) {
    const hasMedHeavyShield = (session.equipped || []).some(eq => {
      if (!eq || !eq.equipped || eq.anchored || typeof equipmentGroup !== "function" || typeof itemRule !== "function") return false;
      const r = itemRule(eq.name, eq);
      if (!r || equipmentGroup(r) !== "shield") return false;
      const tier = typeof shieldTierOf === "function"
        ? shieldTierOf(r)
        : ((Number(r.ac) >= 3 || /heavy/i.test(r.name || "")) ? "Heavy" : (Number(r.ac) === 2 || /medium/i.test(r.name || "")) ? "Medium" : "Light");
      return tier === "Medium" || tier === "Heavy";
    });
    if (hasMedHeavyShield) return false;
  }
  if (when.state) {
    const _isRaging = Boolean(session?.rage);
    const _isSubHigh = Boolean(Array.isArray(session?.consumableEffects) && session.consumableEffects.some(ce => ce?.substance?.phase === "high"));
    const _hasTempHp = (Number(session?.temp) || 0) > 0;
    if (when.state === "raging" && !_isRaging) return false;
    if (when.state === "concentrating" && !session?.concentration) return false;
    if (when.state === "concentratingForce") {
      if (!session?.concentration) return false;
      if (typeof powerRule === "function") {
        const concPwr = powerRule(session.concentration);
        if (concPwr && concPwr.type === "Tech") return false;
      }
    }
    if (when.state === "hasTempHp" && !_hasTempHp) return false;
    if (when.state === "substanceHigh" && !_isSubHigh) return false;
    if (when.state === "ragingOrSubstanceHigh" && !(_isRaging || _isSubHigh)) return false;
    if (when.state === "ragingXorSubstanceHigh" && !(_isRaging !== _isSubHigh)) return false;
    if (when.state === "ragingAndSubstanceHigh" && !(_isRaging && _isSubHigh)) return false;
  }
  if (when.forceAffinity && normalizeName(session?.forceAffinity) !== normalizeName(when.forceAffinity)) return false;
  if (Array.isArray(when.notConditions) && when.notConditions.length && session) {
    const activeConds = new Set((session.effects || []).map(e => normalizeName(e.name)));
    let hasControlPain = activeConds.has("control pain");
    if (!hasControlPain && (Number(session.hp) === 0 || (Number(session.death?.failures) || 0) >= 3) && profile && !_inNoZeroHpCheck && typeof resolveDefenseEffects === "function") {
      _inNoZeroHpCheck = true;
      try {
        hasControlPain = (resolveDefenseEffects(profile, session).combatTraits || []).some(ct => ct.kind === "noZeroHpUnconscious");
      } finally {
        _inNoZeroHpCheck = false;
      }
    }
    const immuneToExh = activeConds.has("immune to exhaustion");
    const isZeroHpUnconscious = Number(session.hp) === 0 && !hasControlPain;
    const isExhDead = !immuneToExh && (Number(session.exhaustion) || 0) >= 6;
    const isDeathFailDead = !hasControlPain && (Number(session.death?.failures) || 0) >= 3;
    const isUnconscious = activeConds.has("unconscious") || isZeroHpUnconscious;
    const isDead = activeConds.has("dead") || isExhDead || isDeathFailDead;
    const hasIncap = activeConds.has("incapacitated") || activeConds.has("paralyzed") || activeConds.has("petrified") || activeConds.has("stunned") || isUnconscious || isDead;
    for (const nc of when.notConditions) {
      const k = normalizeName(nc);
      if (activeConds.has(k)) return false;
      if (k === "unconscious" && isUnconscious) return false;
      if (k === "dead" && isDead) return false;
      if (k === "prone" && isUnconscious) return false;
      if (k === "incapacitated" && hasIncap) return false;
      if ((k === "blinded" || k === "deafened") && (isUnconscious || isDead)) return false;
    }
  }
  if (when.equipped === true && ctx.equipped === false) return false;
  if (when.carried === true && ctx.carried !== true) return false;
  if (when.proficientWithTool) {
    const targetTool = when.proficientWithTool === true ? (ctx.rule?.name || ctx.item?.name || "") : String(when.proficientWithTool);
    if (!_hasToolProficiencyForWhen(targetTool, profile, session, ctx)) return false;
  }
  if (when.minAbilityScore && typeof when.minAbilityScore === "object") {
    const sc = _resolveScoresForWhen(profile, session, ctx);
    for (const [ab, minVal] of Object.entries(when.minAbilityScore)) {
      if (!Number.isFinite(Number(minVal))) continue;
      if (Number(sc[ab] ?? 10) < Number(minVal)) return false;
    }
  }
  if (when.wieldingProficientWeaponGroup && session && typeof wieldingProficientWeaponGroup === "function") {
    if (!wieldingProficientWeaponGroup(profile, session, when.wieldingProficientWeaponGroup, { noRecurse: true, collectedEffects: ctx.collectedEffects })) return false;
  }
  if (when.wieldingProficientWeapon === true) {
    if (!session || typeof wieldingProficientWeapon !== "function" || !wieldingProficientWeapon(profile, session, { noRecurse: true, collectedEffects: ctx.collectedEffects })) return false;
  }
  const choiceList = [];
  if (ctx.choice) choiceList.push(String(ctx.choice));
  if (Array.isArray(ctx.choices)) for (const ch of ctx.choices) if (ch) choiceList.push(String(ch));
  if (when.activeEffect && Array.isArray(session?.effects) && session.effects.length) {
    const canonOf = n => (typeof lightsaberFormRule === "function" && lightsaberFormRule(n)?.name) || n;
    const required = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
    for (const reqName of required) {
      const target = normalizeName(canonOf(reqName));
      const matchedEff = session.effects.find(e =>
        normalizeName(canonOf(e?.name)) === target &&
        (!when.activeEffectTarget || (e.targetScope || "self") === when.activeEffectTarget)
      );
      if (matchedEff?.choice) choiceList.push(String(matchedEff.choice));
    }
  }
  if (when.hasChoice === true && choiceList.length === 0) return false;
  if (when.choice) {
    const want = normalizeName(when.choice);
    if (!choiceList.some(c => normalizeName(c) === want)) return false;
  }
  if (when.choicePrefix) {
    const want = String(when.choicePrefix).toLowerCase();
    if (!choiceList.some(c => c.toLowerCase().startsWith(want))) return false;
  }
  return true;
}

function _substituteChoice(val, choiceStr) {
  if (typeof val === "string") {
    if (!val.includes("$choice")) return val;
    if (choiceStr) return val.replace(/\$choice/g, choiceStr);
    return val.replace(/\s*\(\$choice\)/g, "").replace(/\$choice/g, "chosen");
  }
  if (Array.isArray(val)) return val.map(v => _substituteChoice(v, choiceStr));
  if (val && typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) out[k] = _substituteChoice(v, choiceStr);
    return out;
  }
  return val;
}

const RUNTIME_ACTION_WHEN_KEYS = Object.freeze([
  "state",
  "activeEffect",
  "activeEffectTarget",
  "notActiveEffect",
  "notConditions",
  "noHeavyArmor",
  "noShield",
  "noArmor",
  "noMediumOrHeavyArmor",
  "noMediumOrHeavyShield",
  "monkMartialArts"
]);
const _RUNTIME_ACTION_WHEN_SET = new Set(RUNTIME_ACTION_WHEN_KEYS);
let _unavailableActionGrantSink = null;
let _deferredMinAbilitySink = null;

function _hasRuntimeActionWhenKeys(when) {
  if (!when || typeof when !== "object") return false;
  for (const k of RUNTIME_ACTION_WHEN_KEYS) {
    if (when[k] !== undefined) return true;
  }
  return false;
}

function _stripRuntimeActionWhenKeys(when) {
  if (!when || typeof when !== "object") return null;
  const out = {};
  let hasAny = false;
  for (const [k, v] of Object.entries(when)) {
    if (_RUNTIME_ACTION_WHEN_SET.has(k)) continue;
    out[k] = v;
    hasAny = true;
  }
  return hasAny ? out : null;
}

function _pushEffects(out, effects, source, profile, session, ctx = {}) {
  if (!Array.isArray(effects) || !effects.length) return;
  const choiceList = [];
  if (ctx.choice) choiceList.push(String(ctx.choice));
  if (Array.isArray(ctx.choices)) for (const ch of ctx.choices) if (ch) choiceList.push(String(ch));
  for (const eff of effects) {
    if (!eff || !eff.type) continue;
    const evalCtx = ctx.collectedEffects ? ctx : { ...ctx, collectedEffects: out };
    let targetOut = out;
    let runtimeGateUnmet = false;
    if (!evaluateEffectWhen(eff.when, profile, session, evalCtx)) {
      if (_deferredMinAbilitySink && eff.when?.minAbilityScore) {
        _deferredMinAbilitySink.push({ eff, source, ctx });
        continue;
      }
      if (_unavailableActionGrantSink && eff.type === "actionGrant" && _hasRuntimeActionWhenKeys(eff.when)) {
        const structuralWhen = _stripRuntimeActionWhenKeys(eff.when);
        if (evaluateEffectWhen(structuralWhen, profile, session, evalCtx)) {
          targetOut = _unavailableActionGrantSink;
          runtimeGateUnmet = true;
        } else {
          continue;
        }
      } else {
        continue;
      }
    }
    if (eff.when?.choicePrefix && choiceList.length) {
      const pref = String(eff.when.choicePrefix).toLowerCase();
      const matched = choiceList.filter(c => c.toLowerCase().startsWith(pref));
      if (matched.length && JSON.stringify(eff).includes("$choice")) {
        for (const m of matched) {
          const stripped = m.slice(eff.when.choicePrefix.length).trim();
          if (!stripped) continue;
          const resolved = _substituteChoice(eff, stripped);
          if (resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") {
            const chKey = normalizeName(stripped);
            const isSkill = typeof skills !== "undefined" && Object.keys(skills).some(sk => normalizeName(sk) === chKey);
            resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
          }
          targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
        }
        continue;
      }
    }
    if (eff.forEachChoice && choiceList.length) {
      const seenChoices = new Set();
      for (const ch of choiceList) {
        const chKey = normalizeName(ch);
        if (!chKey || seenChoices.has(chKey)) continue;
        seenChoices.add(chKey);
        const resolved = _substituteChoice(eff, ch);
        if (resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") {
          const isSkill = typeof skills !== "undefined" && Object.keys(skills).some(sk => normalizeName(sk) === chKey);
          resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
        }
        if (resolved.type === "defense" && typeof resolved.damageType === "string") {
          resolved.damageType = resolved.damageType.toLowerCase();
        }
        targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
      }
      continue;
    }
    const resolved = _substituteChoice(eff, ctx.choice ? String(ctx.choice) : "");
    if ((resolved.kind === "skillOrTool" || resolved.kind === "skillOrLanguage") && ctx.choice) {
      const chKey = normalizeName(ctx.choice);
      const isSkill = typeof skills !== "undefined" && Object.keys(skills).some(sk => normalizeName(sk) === chKey);
      resolved.kind = isSkill ? "skill" : (resolved.kind === "skillOrLanguage" ? "language" : "tool");
    }
    if (resolved.type === "combatOptionGrant") {
      if (resolved.fromChoiceCorrespondingMastery) {
        let grantedMastery = "";
        const gateNames = Array.isArray(eff.when?.activeEffect)
          ? eff.when.activeEffect.map(normalizeName).filter(Boolean)
          : (eff.when?.activeEffect ? [normalizeName(eff.when.activeEffect)] : []);
        const activeEff = gateNames.length
          ? (session?.effects || []).find(e =>
              gateNames.includes(normalizeName(e?.name)) &&
              (!eff.when?.activeEffectTarget || (e.targetScope || "self") === eff.when.activeEffectTarget)
            )
          : null;
        if (activeEff?.choice && typeof fightingMasteryRule === "function") {
          const fallbackRule = fightingMasteryRule(activeEff.choice, { allowBare: true });
          if (fallbackRule) grantedMastery = fallbackRule.name;
        }
        if (!grantedMastery && ctx.choice && typeof fightingStyleRule === "function") {
          const styleRule = fightingStyleRule(ctx.choice, { allowBare: true });
          if (styleRule?.correspondingMastery) grantedMastery = styleRule.correspondingMastery;
        }
        if (!grantedMastery) continue;
        resolved.option = grantedMastery;
      } else if (!resolved.option && ctx.choice) {
        if (resolved.kind === "fightingStyle" && typeof fightingStyleRule === "function") {
          const r = fightingStyleRule(ctx.choice, { allowBare: true });
          if (r) resolved.option = r.name;
        } else if (resolved.kind === "fightingMastery" && typeof fightingMasteryRule === "function") {
          const r = fightingMasteryRule(ctx.choice, { allowBare: true });
          if (r) resolved.option = r.name;
        } else if (resolved.kind === "lightsaberForm" && typeof lightsaberFormRule === "function") {
          const r = lightsaberFormRule(ctx.choice, { allowBare: true });
          if (r) resolved.option = r.name;
        }
      }
    }
    targetOut.push(runtimeGateUnmet ? { ...resolved, source, _runtimeGateUnmet: true } : { ...resolved, source });
  }
}

let _renderEffectCache = null;
function withEffectCache(fn) {
  if (_renderEffectCache) return fn();
  _renderEffectCache = new Map();
  try { return fn(); }
  finally { _renderEffectCache = null; }
}
function _cachedFor(key, profile, session, compute) {
  if (!_renderEffectCache) return compute();
  let byP = _renderEffectCache.get(key);
  if (!byP) { byP = new Map(); _renderEffectCache.set(key, byP); }
  const pk = profile || null;
  let byS = byP.get(pk);
  if (!byS) { byS = new Map(); byP.set(pk, byS); }
  const sk = session || null;
  if (byS.has(sk)) return byS.get(sk);
  const val = compute();
  byS.set(sk, val);
  return val;
}
function _debounceFn(fn, waitMs = 120) {
  let timer = null;
  return function(...args) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; fn.apply(this, args); }, waitMs);
  };
}
let _classOptionByNorm = null;
function _findClassOptionFast(optName) {
  if (typeof SW5E_CLASS_OPTIONS === "undefined") return null;
  if (!_classOptionByNorm) {
    _classOptionByNorm = new Map();
    for (const o of SW5E_CLASS_OPTIONS) _classOptionByNorm.set(normalizeName(o.name), o);
  }
  return _classOptionByNorm.get(normalizeName(optName)) || null;
}

function collectCharacterEffects(profile, session = null) {
  return _cachedFor("collect", profile, session, () => _collectCharacterEffectsUncached(profile, session));
}
function _collectCharacterEffectsUncached(profile, session = null) {
  const out = [];
  if (!profile) return out;
  const _prevDeferredMinAbility = _deferredMinAbilitySink;
  let _deferredMinAbility = [];
  _deferredMinAbilitySink = _deferredMinAbility;
  try {

  const _flattenChoiceMap = map => {
    const res = [];
    if (!map || typeof map !== "object") return res;
    for (const [key, val] of Object.entries(map)) {
      const items = Array.isArray(val) ? val : (val ? [val] : []);
      for (const item of items) {
        const s = String(item || "").trim();
        if (!s) continue;
        res.push(s);
        if (key && !s.toLowerCase().startsWith(String(key).toLowerCase() + ":")) {
          res.push(key + ": " + s);
        }
      }
    }
    return res;
  };

  // 1. Species
  if (typeof speciesRecord === "function") {
    const sp = speciesRecord(profile.species);
    if (sp?.effects) {
      const spMapChoices = _flattenChoiceMap(session?.speciesTraitChoices);
      const spChoice = session?.speciesChoice || profile?.speciesChoice || spMapChoices[0] || "";
      _pushEffects(out, sp.effects, { kind: "species", name: sp.name, detail: spChoice ? `Species (${spChoice})` : "Species" }, profile, session, { choice: spChoice, choices: spMapChoices });
    }
  }

  // 2. Background
  if (typeof backgroundRecord === "function") {
    const bg = backgroundRecord(profile.background);
    if (bg?.effects) {
      const bgMapChoices = _flattenChoiceMap(session?.backgroundChoices);
      const bgChoice = bgMapChoices[0] || "";
      _pushEffects(out, bg.effects, { kind: "background", name: bg.name, detail: "Background" }, profile, session, { choice: bgChoice, choices: bgMapChoices });
    }
  }

  // 3. Class & Archetype (supports multiclass: gates each class/archetype against its own class level)
  const clsEntries = typeof characterClasses === "function"
    ? characterClasses(profile, session)
    : (profile.className && typeof classRecord === "function"
      ? [{
          name: profile.className,
          levels: Number(profile.level) || 1,
          archetype: session?.approach || profile.approach || "",
          isStarting: true,
          record: classRecord(profile.className),
          archetypeRecord: typeof archetypeRecord === "function" ? archetypeRecord(session?.approach || profile.approach, profile.className) : null
        }]
      : []);
  const clsChoice = session?.classChoice || profile?.classChoice || "";
  const clsChoices = Array.isArray(session?.classChoices) ? session.classChoices : (Array.isArray(profile?.classChoices) ? profile.classChoices : []);
  const archFeatureChoices = _flattenChoiceMap(session?.archetypeFeatureChoices);
  const baseArchChoices = Array.isArray(session?.archetypeChoices) ? session.archetypeChoices : (Array.isArray(profile?.archetypeChoices) ? profile.archetypeChoices : []);
  const archChoices = [...baseArchChoices, ...archFeatureChoices];
  const archChoice = session?.archetypeChoice || profile?.archetypeChoice || archFeatureChoices[0] || "";
  let hasUnarmoredDefense = false;
  for (const entry of clsEntries) {
    const cls = entry.record;
    const classCtx = { className: entry.name, classLevel: entry.levels, isStartingClass: entry.isStarting };
    if (cls?.effects) {
      // SW5e Ch. 6: If you already have Unarmored Defense from an earlier class, you cannot gain it again from another class.
      const clsEffs = hasUnarmoredDefense
        ? cls.effects.filter(ef => !(ef?.type === "acFormula" && ef?.requiresUnarmored))
        : cls.effects;
      const beforeLen = out.length;
      _pushEffects(
        out,
        clsEffs,
        { kind: "class", name: cls.name, detail: clsChoice ? `Class (${clsChoice})` : "Class" },
        profile,
        session,
        { ...classCtx, choice: clsChoice, choices: clsChoices }
      );
      if (!hasUnarmoredDefense && out.slice(beforeLen).some(ef => ef?.type === "acFormula" && ef?.requiresUnarmored)) {
        hasUnarmoredDefense = true;
      }
    }
    const arch = entry.archetypeRecord;
    if (arch?.effects) {
      const archBefore = out.length;
      const archSrc = { kind: "archetype", name: arch.name, className: entry.name, detail: archChoice ? `Archetype (${archChoice})` : "Archetype" };
      _pushEffects(
        out,
        arch.effects,
        archSrc,
        profile,
        session,
        { ...classCtx, choice: archChoice, choices: archChoices }
      );
      const savedMap = session?.archetypeFeatureChoices || {};
      const expanded = [];
      for (let i = archBefore; i < out.length; i++) {
        const ef = out[i];
        if (ef?.type === "weaponRule" && ef.kind === "chosenMonkWeapons" && Array.isArray(ef.params?.choiceFeatureNames)) {
          for (const fn of ef.params.choiceFeatureNames) {
            const picks = Array.isArray(savedMap[fn]) ? savedMap[fn] : [];
            for (const pk of picks) {
              const wName = String(pk || "").trim();
              if (!wName) continue;
              expanded.push({ type: "proficiency", kind: "weapon", target: wName, source: archSrc });
              expanded.push({ type: "weaponRule", kind: "chosenMonkWeapons", params: { weapon: wName }, source: archSrc });
            }
          }
        }
      }
      for (const ex of expanded) out.push(ex);
    }
  }

  // 4. Feats (preserves per-instance index for repeatable feats)
  const featList = Array.isArray(session?.feats) ? session.feats : (profile.selectedFeats || []);
  for (let i = 0; i < featList.length; i++) {
    const f = featList[i];
    const fname = typeof f === "string" ? f : f?.name;
    if (!fname || typeof featRule !== "function") continue;
    const rule = featRule(fname);
    if (rule?.effects) {
      const fMulti = (typeof f === "object" && Array.isArray(f?.multiChoice)) ? f.multiChoice.filter(Boolean) : [];
      const hasNonAbilityChoice = Boolean(rule?.extraChoiceSpec || rule?.choiceSpec);
      const fChoice = (typeof f === "object" && f) ? (f.choice || (fMulti.length === 1 ? fMulti[0] : (fMulti.length > 1 ? fMulti.join(", ") : "")) || (hasNonAbilityChoice ? "" : (f.abilityChoice || ""))) : "";
      const fChoices = (typeof f === "object" && Array.isArray(f?.powersChoice)) ? f.powersChoice : [];
      _pushEffects(
        out,
        rule.effects,
        { kind: "feat", name: rule.name, detail: fChoice ? `Feat (${fChoice})` : "Feat", instanceIndex: i, abilityChoice: f?.abilityChoice || "", choice: fChoice, multiChoice: fMulti },
        profile,
        session,
        { choice: fChoice, choices: fChoices }
      );
    }
  }

  // 5. Class Options & Improvements
  if (typeof SW5E_CLASS_OPTIONS !== "undefined" && Array.isArray(session?.classOptions)) {
    const _seenClassOptNames = new Set();
    for (const optName of session.classOptions) {
      const opt = _findClassOptionFast(optName);
      const normOpt = normalizeName(opt?.name || optName);
      if (_seenClassOptNames.has(normOpt)) continue;
      _seenClassOptNames.add(normOpt);
      const rawOptChoice = session?.classOptionChoices?.[opt?.name || optName] ?? session?.classOptionChoices?.[optName];
      let optChoices = Array.isArray(rawOptChoice) ? rawOptChoice.filter(Boolean).map(String) : (rawOptChoice ? [String(rawOptChoice)] : []);
      if (!optChoices.length && opt?.choiceSpec?.kind === "damageTypes" && Array.isArray(profile?.dewback) && profile.dewback.length) {
        optChoices = profile.dewback.filter(Boolean).map(String);
      }
      const optChoice = optChoices[0] || "";
      const optSrc = { kind: "classOption", name: opt?.name || optName, ...(opt?.className ? { className: opt.className } : {}), detail: optChoice ? `Class Option (${optChoice})` : "Class Option" };
      if (opt?.effects) {
        _pushEffects(out, opt.effects, optSrc, profile, session, { choice: optChoice, choices: optChoices });
      }
    }
  }
  if (typeof SW5E_CLASS_IMPROVEMENTS !== "undefined") {
    const ciTargets = new Map();
    const ciParents = new Map();
    const addCiTarget = (rawKey, parentSrc = null) => {
      if (!rawKey) return;
      const nk = normalizeName(rawKey);
      const rec = SW5E_CLASS_IMPROVEMENTS.find(ci => normalizeName(ci.className) === nk || normalizeName(ci.label) === nk);
      if (rec) {
        const key = normalizeName(rec.className);
        ciTargets.set(key, rec);
        if (parentSrc && !ciParents.has(key)) ciParents.set(key, parentSrc);
      }
    };
    if (session?.classImprovementEnabled && profile?.className) addCiTarget(profile.className);
    if (Array.isArray(profile?.classImprovements)) profile.classImprovements.forEach(k => addCiTarget(k));
    if (Array.isArray(session?.classImprovements)) session.classImprovements.forEach(k => addCiTarget(k));
    for (const f of featList) {
      const fRule = typeof featRule === "function" ? featRule(typeof f === "string" ? f : f?.name) : null;
      if (fRule?.extraChoiceSpec?.kind === "classImprovement") {
        const picks = [
          ...(Array.isArray(f?.multiChoice) ? f.multiChoice : []),
          ...(f?.choice ? [f.choice] : [])
        ].filter(Boolean);
        const parentFeat = { kind: "feat", name: fRule.name };
        picks.forEach(k => addCiTarget(k, parentFeat));
      }
    }
    for (const [ciKey, ciRec] of ciTargets.entries()) {
      const ciPrereqMet = typeof checkImprovementPrerequisite === "function"
        ? checkImprovementPrerequisite(profile, session, ciRec).met
        : (profile?.level || 1) >= 3;
      if (ciPrereqMet && ciRec?.effects) {
        const ciParent = ciParents.get(ciKey) || (ciRec.className ? { kind: "class", name: ciRec.className } : null);
        _pushEffects(out, ciRec.effects, { kind: "classImprovement", name: ciRec.label || `${ciRec.className} Improvement`, detail: "Class Improvement", ...(ciParent ? { parent: ciParent } : {}) }, profile, session);
      }
    }
  }
  // 5b. Multiclass / Splashclass Improvements & Weapon Focus / Supremacy
  const mcNames = new Set([
    ...(Array.isArray(profile?.multiclassImprovements) ? profile.multiclassImprovements : []),
    ...(Array.isArray(session?.multiclassImprovements) ? session.multiclassImprovements : [])
  ]);
  const scNames = new Set([
    ...(Array.isArray(profile?.splashclassImprovements) ? profile.splashclassImprovements : []),
    ...(Array.isArray(session?.splashclassImprovements) ? session.splashclassImprovements : [])
  ]);
  const wfNames = new Set([
    ...(Array.isArray(profile?.weaponFocuses) ? profile.weaponFocuses : []),
    ...(Array.isArray(session?.weaponFocuses) ? session.weaponFocuses : [])
  ]);
  const wsNames = new Set([
    ...(Array.isArray(profile?.weaponSupremacies) ? profile.weaponSupremacies : []),
    ...(Array.isArray(session?.weaponSupremacies) ? session.weaponSupremacies : [])
  ]);
  const mcParents = new Map();
  const scParents = new Map();
  const wfParents = new Map();
  const wsParents = new Map();
  const combatOptParents = new Map();
  for (const f of featList) {
    const fn = normalizeName(typeof f === "string" ? f : f?.name);
    const ch = (typeof f === "object" && f) ? (f.choice || "") : "";
    const mChoices = (typeof f === "object" && Array.isArray(f?.multiChoice)) ? f.multiChoice.filter(Boolean) : [];
    const fRule = typeof featRule === "function" ? featRule(fn) : null;
    const fExtraKind = fRule?.extraChoiceSpec?.kind || "";
    const fck = typeof featChoiceKind === "function" ? featChoiceKind(fRule) : "";
    const pFeat = fRule ? { kind: "feat", name: fRule.name } : null;
    if (fExtraKind === "multiclassImprovements") {
      const picks = mChoices.length ? mChoices : (ch ? [ch] : []);
      picks.forEach(c => { mcNames.add(c); if (pFeat) mcParents.set(normalizeName(c), pFeat); });
    } else if (ch) {
      if (fck === "class") { scNames.add(ch); if (pFeat) scParents.set(normalizeName(ch), pFeat); }
      else if (fck === "weaponFocus") { wfNames.add(ch); if (pFeat) wfParents.set(normalizeName(ch), pFeat); }
      else if (fck === "weaponSupremacy") { wsNames.add(ch); if (pFeat) wsParents.set(normalizeName(ch), pFeat); }
      else if (["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(fck) && pFeat) {
        combatOptParents.set(fck + ":" + normalizeName(ch), pFeat);
      }
    }
    if (pFeat && mChoices.length && ["fightingStyle", "fightingMastery", "lightsaberForm", "maneuver"].includes(fck)) {
      mChoices.forEach(c => combatOptParents.set(fck + ":" + normalizeName(c), pFeat));
    }
  }
  if (typeof SW5E_MULTICLASS_IMPROVEMENTS !== "undefined") {
    for (const nm of mcNames) {
      const rec = SW5E_MULTICLASS_IMPROVEMENTS.find(x => normalizeName(x.className || x.name) === normalizeName(nm));
      const mcPrereqMet = !rec || typeof checkImprovementPrerequisite !== "function"
        ? true
        : checkImprovementPrerequisite(profile, session, rec, { collectedEffects: out }).met;
      const mcParent = mcParents.get(normalizeName(nm)) || mcParents.get(normalizeName(rec?.className || "")) || null;
      if (mcPrereqMet && rec?.effects) _pushEffects(out, rec.effects, { kind: "multiclassImprovement", name: `${rec.className || rec.name} Multiclass Improvement`, detail: "Multiclass Improvement", ...(mcParent ? { parent: mcParent } : {}) }, profile, session);
    }
  }
  if (typeof SW5E_SPLASHCLASS_IMPROVEMENTS !== "undefined") {
    for (const nm of scNames) {
      const rec = SW5E_SPLASHCLASS_IMPROVEMENTS.find(x => normalizeName(x.className || x.name) === normalizeName(nm));
      const scPrereqMet = !rec || typeof checkImprovementPrerequisite !== "function"
        ? true
        : checkImprovementPrerequisite(profile, session, rec, { collectedEffects: out }).met;
      const scParent = scParents.get(normalizeName(nm)) || scParents.get(normalizeName(rec?.className || "")) || null;
      if (scPrereqMet && rec?.effects) _pushEffects(out, rec.effects, { kind: "splashclassImprovement", name: `${rec.className || rec.name} Splashclass Improvement`, detail: "Splashclass Improvement", ...(scParent ? { parent: scParent } : {}) }, profile, session);
    }
  }
  if (typeof SW5E_WEAPON_FOCUSES !== "undefined") {
    for (const nm of wfNames) {
      const rec = typeof weaponFocusRule === "function"
        ? weaponFocusRule(nm, { allowBare: true })
        : SW5E_WEAPON_FOCUSES.find(x => normalizeName(x.name) === normalizeName(nm));
      const wfParent = wfParents.get(normalizeName(nm)) || wfParents.get(normalizeName(rec?.name || "")) || wfParents.get(normalizeName(rec?.group || "")) || null;
      if (rec?.effects) _pushEffects(out, rec.effects, { kind: "weaponFocus", name: rec.name, detail: "Weapon Focus", ...(wfParent ? { parent: wfParent } : {}) }, profile, session, { collectedEffects: out });
    }
  }
  if (typeof SW5E_WEAPON_SUPREMACIES !== "undefined") {
    for (const nm of wsNames) {
      const rec = typeof weaponSupremacyRule === "function"
        ? weaponSupremacyRule(nm, { allowBare: true })
        : SW5E_WEAPON_SUPREMACIES.find(x => normalizeName(x.name) === normalizeName(nm));
      const wsParent = wsParents.get(normalizeName(nm)) || wsParents.get(normalizeName(rec?.name || "")) || wsParents.get(normalizeName(rec?.group || "")) || null;
      if (rec?.effects) _pushEffects(out, rec.effects, { kind: "weaponSupremacy", name: rec.name, detail: "Weapon Supremacy", ...(wsParent ? { parent: wsParent } : {}) }, profile, session, { collectedEffects: out });
    }
  }

  // 6. Combat Options (Fighting Styles, Masteries, Lightsaber Forms, Maneuvers)
  if (typeof ownedCombatOptions === "function") {
    const _prevBusy = ownedCombatOptions._busy;
    ownedCombatOptions._busy = true;
    let co;
    try { co = ownedCombatOptions(profile, session); }
    finally { ownedCombatOptions._busy = _prevBusy; }
    const styleMap = new Map((co?.styles || []).map(x => [normalizeName(x.name), x]));
    const masteryMap = new Map((co?.masteries || []).map(x => [normalizeName(x.name), x]));
    const formMap = new Map((co?.forms || []).map(x => [normalizeName(x.name), x]));
    const tempCombatOptKeys = new Set();
    for (const e of out) {
      if (e?.type !== "combatOptionGrant" || !e.option) continue;
      const optName = String(e.option).trim();
      if (!optName) continue;
      const grantParent = e.source?.kind && e.source?.name ? { kind: e.source.kind, name: e.source.name } : null;
      if (e.kind === "fightingStyle" && typeof fightingStyleRule === "function") {
        const r = fightingStyleRule(optName, { allowBare: true });
        if (r) {
          const nk = normalizeName(r.name);
          if (!styleMap.has(nk)) {
            styleMap.set(nk, r);
            if (e.temporary) tempCombatOptKeys.add("fightingStyle:" + nk);
          } else if (!e.temporary) {
            tempCombatOptKeys.delete("fightingStyle:" + nk);
          }
          if (grantParent && !combatOptParents.has("fightingStyle:" + nk)) combatOptParents.set("fightingStyle:" + nk, grantParent);
        }
      } else if (e.kind === "fightingMastery" && typeof fightingMasteryRule === "function") {
        const r = fightingMasteryRule(optName, { allowBare: true });
        if (r) {
          const nk = normalizeName(r.name);
          if (!masteryMap.has(nk)) {
            masteryMap.set(nk, r);
            if (e.temporary) tempCombatOptKeys.add("fightingMastery:" + nk);
          } else if (!e.temporary) {
            tempCombatOptKeys.delete("fightingMastery:" + nk);
          }
          if (grantParent && !combatOptParents.has("fightingMastery:" + nk)) combatOptParents.set("fightingMastery:" + nk, grantParent);
        }
      } else if (e.kind === "lightsaberForm" && typeof lightsaberFormRule === "function") {
        const r = lightsaberFormRule(optName, { allowBare: true });
        if (r) {
          const nk = normalizeName(r.name);
          if (!formMap.has(nk)) {
            formMap.set(nk, r);
            if (e.temporary) tempCombatOptKeys.add("lightsaberForm:" + nk);
          } else if (!e.temporary) {
            tempCombatOptKeys.delete("lightsaberForm:" + nk);
          }
          if (grantParent && !combatOptParents.has("lightsaberForm:" + nk)) combatOptParents.set("lightsaberForm:" + nk, grantParent);
        }
      }
    }
    for (const [kind, list] of [
      ["fightingStyle", [...styleMap.values()]],
      ["fightingMastery", [...masteryMap.values()]],
      ["lightsaberForm", [...formMap.values()]],
      ["maneuver", (Array.isArray(session?.maneuvers) ? session.maneuvers : (profile?.maneuvers || [])).map(n => typeof maneuverRule === "function" ? maneuverRule(n) : null).filter(Boolean)]
    ]) {
      for (const item of list) {
        if (item?.effects) {
          const itemKey = kind + ":" + normalizeName(item.name);
          const coParent = combatOptParents.get(itemKey) || null;
          const isTempOpt = tempCombatOptKeys.has(itemKey);
          const effList = isTempOpt
            ? item.effects.map(ef => (ef?.type === "combatOptionGrant" && !ef.temporary) ? { ...ef, temporary: true } : ef)
            : item.effects;
          _pushEffects(out, effList, { kind, name: item.name, detail: kind, ...(coParent ? { parent: coParent } : {}) }, profile, session);
        }
      }
    }
  }

  // 7. Equipped Items & Weapon/Armor Properties
  if (Array.isArray(session?.equipped) && typeof itemRule === "function") {
    for (const eq of session.equipped) {
      if (eq.stored) continue;
      const { rule: r } = activeWeaponRule(eq);
      if (!r) continue;
      const itemSrc = { kind: "equipment", name: eq.name, itemId: eq.id, detail: r.category || "Equipment" };
      const itemEffects = eq.equipped ? r.effects : (r.effects || []).filter(effect => effect?.when?.carried === true);
      if (itemEffects?.length) _pushEffects(out, itemEffects, itemSrc, profile, session, { equipped: Boolean(eq.equipped), carried: true, item: eq, rule: r, collectedEffects: out });
      const lookupProp = (list, name) => {
        if (!list) return null;
        if (Array.isArray(list)) return list.find(x => normalizeName(x.name) === normalizeName(name)) || null;
        return list[name] || null;
      };
      const weaponProperties = r.category === "Weapon" ? weaponPropertyProfile(r.properties) : null;
      for (const rawProp of r.properties || []) {
        const { parenthetical: parenVal, number: paramVal, name: pName } = parsePropertySpec(rawProp);
        const isArmorOrShield = r.category === "Armor" || r.armor === "Shield";
        const propRec = isArmorOrShield
          ? (lookupProp(typeof SW5E_ARMOR_PROPERTIES !== "undefined" ? SW5E_ARMOR_PROPERTIES : null, pName)
             || lookupProp(typeof SW5E_WEAPON_PROPERTIES !== "undefined" ? SW5E_WEAPON_PROPERTIES : null, pName))
          : (lookupProp(typeof SW5E_WEAPON_PROPERTIES !== "undefined" ? SW5E_WEAPON_PROPERTIES : null, pName)
             || lookupProp(typeof SW5E_ARMOR_PROPERTIES !== "undefined" ? SW5E_ARMOR_PROPERTIES : null, pName));
        const effects = eq.equipped ? propRec?.effects : propRec?.effects?.filter(effect => effect.when?.carried);
        if (effects?.length) {
          const pNorm = normalizeName(pName);
          const isIlluminationProp = propRec.effects?.some(e => e.type === "weaponRule" && e.kind === "illumination");
          if (isIlluminationProp && weaponProperties?.light?.suppress) continue;
          // Bulky on Medium armor is suppressed by structured ignoreBulkyMediumArmor or unlocked Medium armorExpertProgressive mastery
          if (isArmorOrShield && pNorm === "bulky" && r.armor === "Medium") {
            let suppressBulky = out.some(ef => ef.type === "combatTrait" && ef.kind === "ignoreBulkyMediumArmor");
            if (!suppressBulky) {
              const progCount = out.filter(ef => ef.type === "combatTrait" && ef.kind === "armorExpertProgressive").length;
              if (progCount > 0) {
                const baseProfs = new Set();
                const clsArmorList = typeof characterClasses === "function"
                  ? characterClasses(profile, session).flatMap(en => en.isStarting ? (en.record?.armorProficiencies || []) : (en.record?.multiclassProficiencies || []))
                  : (typeof classRecord === "function" ? (classRecord(profile?.className)?.armorProficiencies || []) : []);
                for (const ap of [...clsArmorList, ...(profile?.armorProficiencies || [])]) {
                  if (/all armor/i.test(ap)) { baseProfs.add("Light"); baseProfs.add("Medium"); baseProfs.add("Heavy"); }
                  else if (/light/i.test(ap)) baseProfs.add("Light");
                  else if (/medium/i.test(ap)) baseProfs.add("Medium");
                  else if (/heavy/i.test(ap)) baseProfs.add("Heavy");
                }
                for (const ef of out) {
                  if (ef.type === "proficiency" && ef.kind === "armor" && ef.target) {
                    if (/all/i.test(ef.target)) { baseProfs.add("Light"); baseProfs.add("Medium"); baseProfs.add("Heavy"); }
                    else if (/light/i.test(ef.target)) baseProfs.add("Light");
                    else if (/medium/i.test(ef.target)) baseProfs.add("Medium");
                    else if (/heavy/i.test(ef.target)) baseProfs.add("Heavy");
                  }
                }
                for (let pi = 0; pi < progCount; pi++) {
                  const hadLight = baseProfs.has("Light");
                  const hadMed = baseProfs.has("Medium");
                  if (!hadLight) baseProfs.add("Light");
                  if (hadLight) {
                    if (!hadMed) baseProfs.add("Medium");
                    else suppressBulky = true;
                  }
                }
              }
            }
            if (suppressBulky) continue;
          }
          // Structured armor-only vs shield-only gating from catalog metadata
          if (isArmorOrShield && propRec.appliesTo === "armor" && r.armor === "Shield") continue;
          if (isArmorOrShield && propRec.appliesTo === "shield" && r.armor !== "Shield") continue;
          // While a shield is anchored, you gain no benefit from it (only Anchor cover, Lightweight weight, and Lambent light remain)
          if (isArmorOrShield && r.armor === "Shield" && eq.anchored && pNorm !== "anchor" && pNorm !== "lightweight" && pNorm !== "lambent") continue;
          const effParam = (paramVal !== null && Number.isFinite(paramVal))
            ? paramVal
            : (propRec.defaultParam !== undefined ? propRec.defaultParam : paramVal);
          const effParen = parenVal || propRec.defaultParen || "";
          const propSrc = { kind: "property", propertyKind: isArmorOrShield ? "armorProperty" : "weaponProperty", name: propRec.name, detail: eq.name + " (" + rawProp + ")", rawProperty: rawProp, itemName: eq.name, itemId: eq.id, parent: { kind: "equipment", name: eq.name, itemId: eq.id } };
          const propCtx = { equipped: Boolean(eq.equipped), carried: true, item: eq, rule: r, rawProperty: rawProp };
          if (isArmorOrShield && propRec.suitEffects) {
            const parenSuits = parenVal ? parenVal.split(/[,;/]+/).map(s => s.trim()).filter(Boolean) : [];
            const chosenSuits = !parenSuits.length && Array.isArray(eq.impermeableSuits) ? eq.impermeableSuits.filter(Boolean) : [];
            const suitList = parenSuits.length ? parenSuits : chosenSuits;
            const impEffs = [];
            const appliedKeys = new Set();
            for (const suitRaw of suitList) {
              const sn = normalizeName(suitRaw);
              for (const [suitKey, suitArr] of Object.entries(propRec.suitEffects)) {
                if (sn.includes(suitKey)) {
                  if (!appliedKeys.has(suitKey)) {
                    appliedKeys.add(suitKey);
                    for (const se of suitArr) impEffs.push({ ...se });
                  }
                  break;
                }
              }
            }
            const noteText = suitList.length
              ? `Includes ${effParam} environmental suit function(s) (${suitList.join(", ")}) plus 4 hours oxygen capacity.`
              : `Includes ${effParam} GM-chosen environmental suit function(s) plus 4 hours oxygen capacity.`;
            impEffs.push({ type: "contextualNote", surface: "defenses", title: "Impermeable Environmental Suit", text: noteText });
            _pushEffects(out, impEffs, propSrc, profile, session, propCtx);
          } else {
            const resolvedEffects = effects
              .map(effect => resolvePropertyTokens(effect, effParam, effParen));
            if (isArmorOrShield && pNorm === "lambent" && eq.lambentActive) {
              resolvedEffects.push(
                { type: "conditionalCheckMod", skills: ["Stealth"], mode: "disadvantage", condition: "relying on sight while shield light is active" },
                { type: "contextualNote", surface: "defenses", title: "Lambent Light Active", text: "Sheds bright light in a 5-foot radius and dim light for an additional 5 feet." }
              );
            }
            _pushEffects(out, resolvedEffects, propSrc, profile, session, propCtx);
          }
        }
      }
    }
  }

  // 7b. Statblock Structured Effects (Pass 5R.0: traits, actions, bonusActions, reactions, legendary, lair, components, top-level)
  if (profile?.isStatblock && profile?.statblock && typeof profile.statblock === "object") {
    const sb = profile.statblock;
    const sbName = sb.name || profile.name || "Statblock";
    const sbId = sb.id || "";
    const pushSbEntry = (entry, sectionKey, sectionLabel, sbPrefix = "", idx = -1) => {
      if (!entry || !Array.isArray(entry.effects) || !entry.effects.length) return;
      const entryName = entry.name || sbName;
      const sbKey = (sbPrefix && idx >= 0)
        ? (typeof statblockItemKey === "function"
          ? statblockItemKey(sbPrefix, entry.name, idx)
          : `${sbPrefix}:${String(entry.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || idx}:${idx}`)
        : "";
      const src = {
        kind: "statblock",
        name: entryName,
        detail: `${sectionLabel} (${sbName})`,
        statblockId: sbId,
        statblockName: sbName,
        section: sectionKey,
        ...(sbKey ? { sbKey } : {})
      };
      const normalized = entry.effects.map(ef => {
        if (!ef || typeof ef !== "object") return ef;
        if (ef.type === "actionGrant" || ef.type === "conditionRule") {
          return {
            ...(entry.cadence && !ef.cadence ? { cadence: entry.cadence } : {}),
            ...(entry.reactionKind && !ef.reactionKind ? { reactionKind: entry.reactionKind } : {}),
            ...(entry.rechargeMin && !ef.rechargeMin ? { rechargeMin: entry.rechargeMin } : {}),
            ...(entry.durationSpec && !ef.durationSpec ? { durationSpec: entry.durationSpec } : {}),
            ...(Array.isArray(entry.turnTriggers) && entry.turnTriggers.length && !ef.turnTriggers ? { turnTriggers: entry.turnTriggers } : {}),
            ...ef
          };
        }
        return ef;
      });
      _pushEffects(out, normalized, src, profile, session, { statblock: sb, statblockEntry: entry, section: sectionKey });
    };
    if (Array.isArray(sb.effects) && sb.effects.length) {
      _pushEffects(
        out,
        sb.effects,
        { kind: "statblock", name: sbName, detail: "Statblock", statblockId: sbId, statblockName: sbName, section: "statblock" },
        profile,
        session,
        { statblock: sb, section: "statblock" }
      );
    }
    (sb.traits || []).forEach((tr, idx) => pushSbEntry(tr, "trait", "Trait", "trait", idx));
    (sb.actions || []).forEach((act, idx) => pushSbEntry(act, "action", "Action", "act", idx));
    (sb.bonusActions || []).forEach((ba, idx) => pushSbEntry(ba, "bonusAction", "Bonus Action", "bonus", idx));
    (sb.reactions || []).forEach((rx, idx) => pushSbEntry(rx, "reaction", "Reaction", "react", idx));
    (sb.legendary?.actions || []).forEach((la, idx) => pushSbEntry(la, "legendary", "Legendary Action", "leg", idx));
    (sb.lair?.actions || []).forEach((lr, idx) => pushSbEntry(lr, "lair", "Lair Action", "lair", idx));
    for (const comp of (sb.components || [])) {
      if (Array.isArray(comp?.effects) && comp.effects.length) {
        pushSbEntry(comp, "component", "Component");
      }
      for (const tr of (comp?.traits || [])) pushSbEntry(tr, "componentTrait", `${comp.name || "Component"} Trait`);
      for (const act of (comp?.actions || [])) pushSbEntry(act, "componentAction", `${comp.name || "Component"} Action`);
    }
  }

  // 8. Active Effects (manual/cast ongoing powers and active-effect-gated maneuvers)
  const expandedPowers = new Set();
  const ownedManeuverSet = new Set(
    (Array.isArray(session?.maneuvers) ? session.maneuvers : (profile?.maneuvers || [])).map(n => normalizeName(n))
  );
  if (Array.isArray(session?.effects) && typeof powerRule === "function") {
    for (const e of session.effects) {
      const p = powerRule(e.name);
      if (!p && typeof maneuverRule === "function") {
        const mn = maneuverRule(e.name);
        if (mn && Array.isArray(mn.effects) && !ownedManeuverSet.has(normalizeName(mn.name))) {
          const activeOnly = mn.effects.filter(ef => ef && ef.type !== "actionGrant" && ef.when?.activeEffect);
          if (activeOnly.length) {
            _pushEffects(out, activeOnly, { kind: "maneuver", name: mn.name, detail: "maneuver" }, profile, session);
          }
        }
        continue;
      }
      const rawEffs = Array.isArray(p?.activeEffects) ? p.activeEffects : (Array.isArray(p?.effects) ? p.effects : null);
      if (rawEffs) {
        const isStandby = Boolean((e.perTurnCharges || p?.effects?.charges?.perTurn) && e.surgeActive === false);
        const isCasterTargetDebuff = Boolean(p?.effects?.targetDebuff && e.fromConcentration);
        let pEffs = isStandby
          ? rawEffs.filter(x => x && (x.type === "actionGrant" || x.type === "resourcePool"))
          : rawEffs;
        if (isCasterTargetDebuff) {
          pEffs = pEffs.filter(x => {
            if (!x) return false;
            if ((x.type === "conditionalCheckMod" || x.type === "saveMod") && x.mode === "disadvantage") return false;
            if (x.type === "defense" || x.type === "combatTrait") return false;
            return true;
          });
        }
        expandedPowers.add(normalizeName(p.name));
        _pushEffects(
          out,
          pEffs,
          { kind: "activePower", name: p.name, detail: e.choice ? `Active power (${e.choice})` : "Active power", castLevel: Number.isFinite(e.castLevel) ? e.castLevel : (p.level || 0) },
          profile,
          session,
          { choice: e.choice || "", choices: Array.isArray(e.choices) ? e.choices : [] }
        );
      }
    }
  }

  // 8b. Active Consumable Effects (e.g., Antitoxkit poison-save advantage, Substance high/low)
  if (Array.isArray(session?.consumableEffects)) {
    for (const ce of session.consumableEffects) {
      if (!ce || !Array.isArray(ce.effects) || !ce.effects.length) continue;
      const ceSrc = ce.source || { kind: "equipment", name: ce.name, detail: "Consumable" };
      _pushEffects(out, ce.effects, ceSrc, profile, session, { consumableEffect: ce });
    }
  }

  // 9. Optional runtime test/character extra effects (supports A/B testing & custom features)
  if (Array.isArray(profile.extraEffects)) {
    _pushEffects(out, profile.extraEffects, { kind: "custom", name: "Custom Effect", detail: "Custom" }, profile, session);
  }
  if (Array.isArray(session?.extraEffects)) {
    _pushEffects(out, session.extraEffects, { kind: "custom", name: "Session Effect", detail: "Custom" }, profile, session);
  }

  // 10. Pass 2: Expand `innateActiveEffect` powers automatically (without concentration or points)
  const innateEffects = out.filter(e => e.type === "innateActiveEffect" && e.power);
  if (innateEffects.length && typeof powerRule === "function") {
    for (const ie of innateEffects) {
      const key = normalizeName(ie.power);
      if (!key || expandedPowers.has(key)) continue;
      expandedPowers.add(key);
      const p = powerRule(ie.power);
      const pEffs = Array.isArray(p?.activeEffects) ? p.activeEffects : (Array.isArray(p?.effects) ? p.effects : null);
      if (pEffs) {
        _pushEffects(
          out,
          pEffs,
          { kind: "innatePower", name: p.name, detail: `Innate (${ie.source?.name || "Trait"})`, ...(ie.source ? { parent: ie.source } : {}) },
          profile,
          session
        );
      }
    }
  }

  // 11. Re-evaluate any minAbilityScore-gated effects that failed before later abilityFloor/abilityBonus/active-effect sources were collected
  if (_deferredMinAbility.length) {
    let pending = _deferredMinAbility;
    for (let pass = 0; pass < 2 && pending.length; pass++) {
      const nextPending = [];
      const beforeLen = out.length;
      _deferredMinAbilitySink = pass === 0 ? nextPending : null;
      for (const item of pending) {
        _pushEffects(out, [item.eff], item.source, profile, session, item.ctx);
      }
      if (!nextPending.length) break;
      const addedAbilityEff = out.slice(beforeLen).some(e =>
        e && (e.type === "abilityBonus" || e.type === "abilityFloor" || e.type === "abilityCapRaise" || (e.type === "combatTrait" && e.kind === "scholarAbilityOverride"))
      );
      if (!addedAbilityEff && !_unavailableActionGrantSink) break;
      pending = nextPending;
    }
  }

  return out;
  } finally {
    _deferredMinAbilitySink = _prevDeferredMinAbility;
  }
}

function resolveInnateActiveEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const seen = new Set();
  const list = [];
  for (const e of all) {
    if (e.type !== "innateActiveEffect" || !e.power) continue;
    const key = normalizeName(e.power);
    if (seen.has(key)) continue;
    seen.add(key);
    list.push({
      name: e.power,
      power: e.power,
      innate: true,
      permanent: e.permanent !== false, noConcentration: Boolean(e.noConcentration),
      concentration: false,
      source: e.source
    });
  }
  return list;
}

function resolveGrantedPowers(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const byName = new Map();
  const force = [];
  const tech = [];
  const nonCountingSet = new Set();

  for (const e of all) {
    if (e.type !== "grantPower" || !e.power) continue;
    const key = normalizeName(e.power);
    if (!key) continue;
    const rule = typeof powerRule === "function" ? powerRule(e.power) : null;
    const pType = e.powerType
      ? (String(e.powerType).toLowerCase() === "tech" ? "Tech" : "Force")
      : (rule?.type || "Force");
    const countsAgainstKnown = e.countsAgainstKnown === true;
    if (!countsAgainstKnown) nonCountingSet.add(key);

    let resolvedCastAb = e.castingAbility || "";
    if (!resolvedCastAb && typeof e.castingAbilityFromChoice === "string" && e.castingAbilityFromChoice.trim() && session?.archetypeFeatureChoices) {
      const wantPrefix = e.castingAbilityFromChoice.trim();
      const featKey = wantPrefix.replace(/:\s*$/, "").trim();
      const chosenList = session.archetypeFeatureChoices[featKey]
        || Object.entries(session.archetypeFeatureChoices).find(([k]) => normalizeName(k) === normalizeName(featKey))?.[1]
        || [];
      const firstPick = Array.isArray(chosenList) ? chosenList.find(Boolean) : "";
      if (firstPick) {
        const rawPick = String(firstPick).trim();
        const colonIdx = rawPick.indexOf(":");
        const cleaned = colonIdx > 0 && normalizeName(rawPick.slice(0, colonIdx)) === normalizeName(featKey)
          ? rawPick.slice(colonIdx + 1).trim()
          : rawPick;
        if (["Wisdom", "Charisma", "Intelligence"].includes(cleaned)) resolvedCastAb = cleaned;
      }
    }

    if (!byName.has(key)) {
      const entry = {
        name: rule?.name || e.power,
        type: pType,
        countsAgainstKnown,
        castingAbility: resolvedCastAb,
        atWill: Boolean(e.atWill),
        freeCasts: e.freeCasts || 0,
        recharge: e.recharge || "",
        sources: [e.source]
      };
      byName.set(key, entry);
      if (pType === "Tech") tech.push(entry);
      else force.push(entry);
    } else {
      const existing = byName.get(key);
      if (!countsAgainstKnown) existing.countsAgainstKnown = false;
      if (e.atWill) existing.atWill = true;
      if (resolvedCastAb && !existing.castingAbility) existing.castingAbility = resolvedCastAb;
      existing.sources.push(e.source);
    }
  }

  return { force, tech, all: [...force, ...tech], nonCountingSet, byName };
}

function resolveAbilityEffectsFromList(effectsList) {
  const all = Array.isArray(effectsList) ? effectsList : [];
  const abilityNames = typeof abilities !== "undefined" ? abilities : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
  const normFn = typeof normalizeName === "function" ? normalizeName : (s => String(s || "").trim().toLowerCase());
  const isNum = v => v !== null && v !== undefined && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v));
  const bonuses = {};
  const floors = {};
  const scoreOverrides = {};
  const caps = {};
  const capDeltas = {};
  let scholarRancorAb = "";
  const _schOverride = all.find(e => e && e.type === "combatTrait" && e.kind === "scholarAbilityOverride" && e.ability);
  if (_schOverride) {
    const normAb = normFn(_schOverride.ability);
    if (normAb === "wisdom") scholarRancorAb = "Wisdom";
    else if (normAb === "charisma") scholarRancorAb = "Charisma";
  }
  const mapAb = (e, ab) => (scholarRancorAb && ab === "Intelligence" && e.source?.kind === "class" && normFn(e.source?.name) === "scholar")
    ? scholarRancorAb : ab;
  for (const e of all) {
    if (!e || !e.type) continue;
    if (e.type === "abilityBonus" && e.ability && isNum(e.value)) {
      const ab = mapAb(e, e.ability);
      bonuses[ab] = (bonuses[ab] || 0) + Number(e.value);
    } else if (e.type === "abilityFloor" && e.ability && isNum(e.floor)) {
      const ab = mapAb(e, e.ability);
      floors[ab] = Math.max(floors[ab] || 0, Number(e.floor));
    } else if (e.type === "abilityFloor" && e.ability && e.floor === "$caScore") {
      const ab = mapAb(e, e.ability);
      scoreOverrides[ab] = { target: "$caScore", exact: Boolean(e.exact) };
    } else if (e.type === "abilityCapRaise") {
      const targets = e.ability === "all" ? abilityNames : (e.ability ? [mapAb(e, e.ability)] : []);
      if (isNum(e.cap)) {
        for (const ab of targets) {
          caps[ab] = Math.max(caps[ab] || 20, Number(e.cap));
        }
      }
      if (isNum(e.capDelta)) {
        for (const ab of targets) {
          capDeltas[ab] = (capDeltas[ab] || 0) + Number(e.capDelta);
        }
      }
    }
  }
  for (const ab of Object.keys(capDeltas)) {
    caps[ab] = (caps[ab] || 20) + capDeltas[ab];
  }
  return { bonuses, floors, scoreOverrides, caps, scholarAbilityOverride: _schOverride ? _schOverride.ability : null };
}

function resolveAbilityEffects(profile, session = null) {
  return resolveAbilityEffectsFromList(collectCharacterEffects(profile, session));
}

function resolveSkillEffects(profile, session, skillName, defaultAbility, conditions = null) {
  profile = profile || { baseScores: {}, scores: {} };
  const all = collectCharacterEffects(profile, session);
  const scores = effectiveScores(profile, session);
  const modOf = ab => (conditions && typeof effectiveModifier === "function")
    ? effectiveModifier(profile, session, ab, conditions)
    : modifier(scores[ab]);

  let effectiveAbility = defaultAbility;
  let overrideSource = "";
  let bestMod = modOf(defaultAbility);
  let forced = false;

  const advantage = [];
  const disadvantage = [];
  const conditional = [];
  const localConditional = [];
  let bonus = 0;
  let passiveBonus = 0;
  let rollFloor = 0;
  let rollFloorSource = "";
  let totalFloor = 0;
  let totalFloorSource = "";
  let profRank = 0;
  let halfProficiency = false;

  const _ignoreObtrusive = all.some(x => x.type === "combatTrait" && x.kind === "ignoreObtrusiveShield");
  for (const e of all) {
    const srcLabel = e.source?.name || "Effect";
    if (_ignoreObtrusive && e.suppressibleBy === "ignoreObtrusiveShield") continue;
    if (e.type === "skillAbilityOverride" && normalizeName(e.skill) === normalizeName(skillName) && e.ability) {
      let targetAb = e.ability;
      if (e.ability === "$caAbility") {
        targetAb = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
      } else if (e.ability === "$focusAbility") {
        targetAb = typeof monkFocusAbility === "function" ? monkFocusAbility(profile, session, true) : "Wisdom";
      } else if (e.ability === "$universalForceAbility") {
        const forceCands = ["Wisdom", "Charisma"];
        for (const ce of all) {
          if (ce.type === "castingMod" && normalizeName(ce.powerType) === "force" && ce.abilityOverride && scores[ce.abilityOverride] !== undefined && !forceCands.includes(ce.abilityOverride)) {
            forceCands.push(ce.abilityOverride);
          }
        }
        targetAb = forceCands.reduce((best, ab) => (modOf(ab) > modOf(best) ? ab : best), forceCands[0]);
      }
      const altMod = modOf(targetAb);
      if (e.mode === "replace") {
        effectiveAbility = targetAb;
        overrideSource = srcLabel;
        bestMod = altMod;
        forced = true;
      } else if (!forced && altMod > bestMod) {
        effectiveAbility = targetAb;
        overrideSource = srcLabel;
        bestMod = altMod;
      }
    } else if (e.type === "conditionalCheckMod") {
      const matchesSkill = e.skills === "all" || (Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === normalizeName(skillName)));
      const matchesAb = !e.skills && e.ability && normalizeName(e.ability) === normalizeName(defaultAbility);
      if (!matchesSkill && !matchesAb) continue;
      if (!e.condition) {
        if (e.mode === "advantage") advantage.push(srcLabel);
        else if (e.mode === "disadvantage") disadvantage.push(srcLabel);
        else if (e.mode === "bonus") {
          if (Number.isFinite(e.value)) bonus += e.value;
          else if (e.bonusFormula === "halfForceMod") bonus += Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
          else if (e.bonusFormula === "wisChaMod") bonus += Math.max(1, modOf("Wisdom"), modOf("Charisma"));
        }
      } else {
        let bonusVal = e.value || 0;
        if (e.mode === "bonus" && (e.valueFormula === "halfForceMod" || e.bonusFormula === "halfForceMod")) {
          bonusVal = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
        } else if (e.mode === "bonus" && (e.valueFormula === "wisChaMod" || e.bonusFormula === "wisChaMod")) {
          bonusVal = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
        } else if (e.mode === "bonus" && (e.valueFormula === "strMod" || e.bonusFormula === "strMod")) {
          bonusVal = modOf("Strength");
        } else if (e.mode === "bonus" && (e.valueFormula === "caMod" || e.bonusFormula === "caMod")) {
          const caAb = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
          bonusVal = Math.max(1, modOf(caAb));
        }
        let dieVal = (e.mode === "die" && e.value) ? String(e.value) : "";
        let condText = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(e.condition), profile, session) : String(e.condition);
        if (dieVal.includes("{supDie}") || condText.includes("{supDie}")) {
          const sDie = (typeof superiorityStats === "function" && superiorityStats(profile, session)?.size) || "d4";
          dieVal = dieVal.replaceAll("{supDie}", sDie);
          condText = condText.replaceAll("{supDie}", sDie);
        }
        const prefix = e.mode === "advantage" ? "Advantage"
          : e.mode === "disadvantage" ? "Disadvantage"
          : e.mode === "expertise" ? "Expertise"
          : e.mode === "noDisadvantage" ? "No disadvantage"
          : e.mode === "note" ? "Note"
          : e.mode === "bonus" ? signed(bonusVal)
          : (dieVal ? `+${dieVal}` : "Modifier");
        const _isBroadSkill = isBroadSkillEffect(e);
        if (!mergePropertyModifier(conditional, prefix + ": " + condText, e, all)) {
          const msg = prefix + ": " + condText + " (" + srcLabel + ")";
          conditional.push(msg);
          if (!_isBroadSkill) localConditional.push(msg);
        } else if (!_isBroadSkill) {
          mergePropertyModifier(localConditional, prefix + ": " + condText, e, all);
        }
      }
    } else if (e.type === "proficiency" && e.kind === "skill") {
      if (e.when?.ability && normalizeName(e.when.ability) !== normalizeName(defaultAbility)) continue;
      if (e.target === "all" || normalizeName(e.target) === normalizeName(skillName)) {
        if (e.rank === 0.5) halfProficiency = true;
        else if (Number.isFinite(e.rank)) profRank = Math.max(profRank, e.rank);
      }
    } else if (e.type === "rollFloor" && (e.scope === "skill" || e.scope === "d20")) {
      if (e.ability && normalizeName(e.ability) !== normalizeName(defaultAbility)) continue;
      if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(defaultAbility))) continue;
      if (Array.isArray(e.skills) && e.skills.length && !e.skills.some(sk => normalizeName(sk) === normalizeName(skillName))) continue;
      if (Number.isFinite(e.minRoll) && !e.condition) {
        if (!e.filter || normalizeName(e.filter) === normalizeName(skillName)) {
          const profOk = !e.requiresProficiency || (typeof effectiveTraining === "function" ? (effectiveTraining(profile, session)?.[skillName] >= 1) : true);
          if (profOk && e.minRoll > rollFloor) {
            rollFloor = e.minRoll;
            rollFloorSource = (e.source?.kind === "class" && e.requiresProficiency) ? "Reliable Talent" : srcLabel;
          }
        }
      } else if (e.condition) {
        const condTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.condition, profile, session) : e.condition;
        const cleanCond = String(condTxt || "").replace(/\.+$/, "");
        const msg = (Number.isFinite(e.minRoll) && e.minRoll > 0)
          ? `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`
          : `${condTxt} (${srcLabel})`;
        conditional.push(msg);
        if (!isBroadSkillEffect(e)) localConditional.push(msg);
      }
    } else if (e.type === "rollFloor" && normalizeName(e.scope) === "strength check" && normalizeName(defaultAbility) === "strength") {
      const floorVal = normalizeName(e.minRoll) === "strength score" ? Number(scores.Strength || 10) : Number(e.minRoll);
      if (Number.isFinite(floorVal) && floorVal > totalFloor) {
        totalFloor = floorVal;
        totalFloorSource = srcLabel === "Berserker" ? "Indomitable Might" : srcLabel;
      }
    } else if (e.type === "rerollRule" && (e.scope === "skill" || e.scope === "d20")) {
      const abMatches = !Array.isArray(e.abilities) || !e.abilities.length
        || e.abilities.some(a => normalizeName(a) === normalizeName(defaultAbility) || normalizeName(a) === normalizeName(effectiveAbility));
      const skMatches = !Array.isArray(e.skills) || !e.skills.length
        || e.skills.some(s => normalizeName(s) === normalizeName(skillName));
      if (abMatches && skMatches) {
        const parts = [e.trigger, e.condition].filter(Boolean).join(": ");
        const msg = `${srcLabel}: ${parts || "reroll ability check"}`;
        conditional.push(msg);
        if (!isBroadSkillEffect(e)) localConditional.push(msg);
      }
    } else if (e.type === "passiveMod" && normalizeName(e.skill) === normalizeName(skillName) && Number.isFinite(e.bonus)) {
      passiveBonus += e.bonus;
    } else if (e.type === "contextualNote" && e.surface === "skills") {
      if (Array.isArray(e.skills) && e.skills.length && e.skills.some(s => normalizeName(s) === normalizeName(skillName))) {
        const txt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.text, profile, session) : e.text;
        const sameTitle = e.title && normalizeName(e.title) === normalizeName(srcLabel);
        const msg = sameTitle ? `${e.title}: ${txt}` : `${e.title ? e.title + ": " : ""}${txt} (${srcLabel})`;
        conditional.push(msg);
        if (!isBroadSkillEffect(e)) localConditional.push(msg);
      }
    }
  }

  return {
    effectiveAbility,
    overrideSource,
    bonus,
    advantage,
    disadvantage,
    conditional,
    localConditional,
    rollFloor,
    rollFloorSource,
    totalFloor,
    totalFloorSource,
    passiveBonus,
    profRank,
    halfProficiency
  };
}

function mergePropertyModifier(conditional, text, effect, all, suffix = "") {
  if (!effect.groupPropertySources || effect.source?.kind !== "property" || !effect.source.itemName) return false;
  const names = all.filter(other => other.type === effect.type && other.source?.kind === "property" &&
    other.source.name === effect.source.name && other.mode === effect.mode && other.condition === effect.condition &&
    other.value === effect.value).map(other => other.source.itemName).filter(Boolean);
  const message = text + " (" + [...new Set(names)].join(", ") + " · " + effect.source.name + ")" + suffix;
  if (!conditional.includes(message)) conditional.push(message);
  return true;
}

function resolveSaveEffects(profile, session, ability) {
  const all = collectCharacterEffects(profile, session);
  let bonus = 0;
  const advantage = [];
  const disadvantage = [];
  const conditional = [];
  const localConditional = [];
  let rollFloor = 0;
  let rollFloorSource = "";
  let concentrationAdv = false;
  let concentrationBonus = 0;
  let concentrationRollFloor = 0;
  let halfPositiveMod = false;
  const swapAbilities = [];

  for (const e of all) {
    const srcLabel = e.source?.name || "Effect";
    if (e.type === "saveMod") {
      const matches = e.abilities === "all" || (Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === normalizeName(ability) || normalizeName(a) === "all"));
      if (!matches) continue;
      if (e.shieldAcBonus) {
        const arm = typeof armorStats === "function" ? armorStats(profile, session) : null;
        const shBonus = arm ? (Number(arm.shieldBonus) || 0) : (Number(typeof equippedRule === "function" ? equippedRule(session, "shield")?.ac : 0) || 0);
        const cSt = typeof conditionState === "function" ? conditionState(session, profile) : null;
        if (shBonus > 0 && !(cSt && cSt.incapacitated)) {
          const msg = `${srcLabel}: +${shBonus} shield bonus to ${ability} saves vs powers and harmful effects.`;
          conditional.push(msg);
          localConditional.push(msg);
        }
        continue;
      }
      if (!e.condition) {
        if (e.mode === "advantage") advantage.push(srcLabel);
        else if (e.mode === "disadvantage") disadvantage.push(srcLabel);
        else if (e.mode === "bonus" && Number.isFinite(e.value)) bonus += e.value;
        else if (e.mode === "abilityAdd" && e.ability) {
          const scSave = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
          const rawAbMod = typeof modifier === "function" ? modifier(scSave[e.ability] || 10) : Math.floor(((scSave[e.ability] || 10) - 10) / 2);
          const minV = Number.isFinite(e.minValue) ? e.minValue : 0;
          const addV = Math.max(minV, rawAbMod);
          if (addV !== 0) bonus += addV;
        } else if (e.mode === "swap" && e.ability) {
          const swapAb = e.ability === "$focusAbility"
            ? (typeof monkFocusAbility === "function" ? monkFocusAbility(profile, session, true) : "Wisdom")
            : (e.ability === "$caAbility"
              ? (typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence")
              : e.ability);
          if (swapAb) swapAbilities.push({ ability: swapAb, source: srcLabel });
        }
      } else {
        const rawDieStr = (e.mode === "die" && e.value)
          ? (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(e.value), profile, session) : String(e.value)).trim()
          : "";
        const diePrefix = rawDieStr ? (/^[+\-−]/.test(rawDieStr) ? rawDieStr : ("+" + rawDieStr)) : "";
        if (e.mode === "halfPositiveMod") {
          halfPositiveMod = true;
          const msg = `Half positive ${ability} modifier (rounded down) on ${ability} saves (${srcLabel}).`;
          conditional.push(msg);
          localConditional.push(msg);
          continue;
        }
        let abAddPrefix = "";
        if (e.mode === "abilityAdd" && e.ability) {
          const scSave = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
          const rawAbMod = typeof modifier === "function" ? modifier(scSave[e.ability] || 10) : Math.floor(((scSave[e.ability] || 10) - 10) / 2);
          const minV = Number.isFinite(e.minValue) ? e.minValue : 0;
          abAddPrefix = signed(Math.max(minV, rawAbMod));
        }
        const prefix = e.mode === "advantage" ? "Advantage"
          : e.mode === "disadvantage" ? "Disadvantage"
          : e.mode === "noDisadvantage" ? "No disadvantage"
          : e.mode === "swap" ? "Substitute"
          : (abAddPrefix || diePrefix || (Number.isFinite(e.value) ? signed(e.value) : "Modifier"));
        const chosenType = session?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
        let condTxt = String(e.condition || "").replaceAll("{choice}", chosenType);
        if (typeof interpolateRuleTokens === "function") condTxt = interpolateRuleTokens(condTxt, profile, session);
        const hasParen = /\([^)]+\)\s*$/.test(condTxt);
        const _isBroadSave = isBroadSaveEffect(e);
        if (!mergePropertyModifier(conditional, prefix + " on " + ability + " saves: " + condTxt, e, all, ".")) {
          const msg = prefix + " on " + ability + " saves: " + condTxt + (hasParen ? "" : " (" + srcLabel + ")") + ".";
          conditional.push(msg);
          if (!_isBroadSave) localConditional.push(msg);
        } else if (!_isBroadSave) {
          mergePropertyModifier(localConditional, prefix + " on " + ability + " saves: " + condTxt, e, all, ".");
        }
      }
    } else if (e.type === "concentrationMod" && normalizeName(ability) === "constitution") {
      if (e.advantage) {
        concentrationAdv = true;
        const msg = `Advantage on Constitution saves to maintain concentration (${srcLabel}).`;
        conditional.push(msg);
        localConditional.push(msg);
      }
      let concBonus = Number.isFinite(e.bonus) ? e.bonus : 0;
      if (!Number.isFinite(e.bonus) && typeof effectiveScores === "function" && typeof modifier === "function") {
        if (e.formula === "forceModMin1") {
          const sc = effectiveScores(profile, session);
          concBonus = Math.max(1, modifier(sc.Wisdom), modifier(sc.Charisma));
        } else if (e.formula === "intMod") {
          const sc = effectiveScores(profile, session);
          concBonus = modifier(sc.Intelligence);
        }
      }
      if (concBonus) {
        concentrationBonus += concBonus;
        if (!e.note) {
          const fmt = concBonus > 0 ? `+${concBonus}` : `\u2212${Math.abs(concBonus)}`;
          const msg = `${fmt} bonus on Constitution saves to maintain concentration (${srcLabel}).`;
          conditional.push(msg);
          localConditional.push(msg);
        }
      }
      if (e.note) {
        const noteTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.note, profile, session) : e.note;
        const msg = `${noteTxt} (${srcLabel}).`;
        conditional.push(msg);
        localConditional.push(msg);
      }
    } else if (e.type === "contextualNote" && e.surface === "saves") {
      if (Array.isArray(e.abilities) && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
      const rawTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.text, profile, session) : e.text;
      const cleanTxt = String(rawTxt || "").replace(/\.+\s*$/, "");
      const titleHasSrc = Boolean(e.title && normalizeName(e.title).startsWith(normalizeName(srcLabel)));
      const msg = titleHasSrc ? `${e.title}: ${cleanTxt}.` : `${e.title ? e.title + ": " : ""}${cleanTxt} (${srcLabel}).`;
      conditional.push(msg);
      if (!isBroadSaveEffect(e)) localConditional.push(msg);
    } else if (e.type === "rollFloor" && (e.scope === "save" || e.scope === "d20") && Number.isFinite(e.minRoll) && e.minRoll > 0) {
      if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
      if (!e.condition) {
        if (e.minRoll > rollFloor) {
          rollFloor = e.minRoll;
          rollFloorSource = srcLabel;
        }
      } else {
        const condTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.condition, profile, session) : e.condition;
        const cleanCond = String(condTxt || "").replace(/\.+$/, "");
        const msg = `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`;
        conditional.push(msg);
        if (!isBroadSaveEffect(e)) localConditional.push(msg);
      }
    } else if (e.type === "rollFloor" && e.scope === "concentration" && normalizeName(ability) === "constitution" && Number.isFinite(e.minRoll) && e.minRoll > 0) {
      const condTxt = e.condition
        ? (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.condition, profile, session) : String(e.condition))
        : "Constitution saving throws to maintain concentration";
      const cleanCond = String(condTxt || "").replace(/\.+$/, "");
      const msg = `Treat d20 rolls below ${e.minRoll} as ${e.minRoll} ${/^(?:while|when|if)\b/i.test(cleanCond) ? cleanCond : ("on " + cleanCond)} (${srcLabel}).`;
      conditional.push(msg);
      localConditional.push(msg);
      if (e.minRoll > concentrationRollFloor) concentrationRollFloor = e.minRoll;
    } else if (e.type === "rerollRule" && (e.scope === "save" || e.scope === "d20")) {
      if (Array.isArray(e.abilities) && e.abilities.length && !e.abilities.some(a => normalizeName(a) === normalizeName(ability))) continue;
      const lbl = (e.source?.kind === "class" && normalizeName(srcLabel) === "monk") ? "Diamond Soul" : srcLabel;
      const parts = [e.trigger, e.condition].filter(Boolean).join(": ");
      const msg = `${lbl}: ${parts || "reroll failed saving throw"}.`;
      conditional.push(msg);
      if (!isBroadSaveEffect(e)) localConditional.push(msg);
    }
  }

  return { bonus, advantage, disadvantage, conditional, localConditional, rollFloor, rollFloorSource, concentrationAdv, concentrationBonus, concentrationRollFloor, halfPositiveMod, swapAbilities };
}

function resolveDefenseEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const resistances = [];
  const immunities = [];
  const vulnerabilities = [];
  const damageReductions = [];
  const conditionImmunities = [];
  const conditionRules = [];
  const senses = [];
  const speeds = [];
  const acFormulas = [];
  const acBonuses = [];
  const combatTraits = [];
  const biologyRules = [];
  let carryMultiplier = 1;
  const weightMultipliers = [];

  for (const e of all) {
    const srcLabel = e.source?.name || "Effect";
    if (e.type === "defense" && e.damageType) {
      const defCond = (e.condition && typeof interpolateRuleTokens === "function") ? interpolateRuleTokens(e.condition, profile, session) : (e.condition || "");
      if (e.kind === "resistance") resistances.push({ damageType: e.damageType, condition: defCond, source: srcLabel, sourceObj: e.source || null });
      else if (e.kind === "immunity") immunities.push({ damageType: e.damageType, condition: defCond, source: srcLabel, sourceObj: e.source || null });
      else if (e.kind === "vulnerability") vulnerabilities.push({ damageType: e.damageType, condition: defCond, source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "damageReduction") {
      damageReductions.push({ ...e, source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "conditionImmunity" && e.condition) {
      conditionImmunities.push({ condition: e.condition, mode: e.mode || "immune", source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "conditionRule" && e.condition) {
      const condList = Array.isArray(e.condition) ? e.condition.filter(Boolean) : [e.condition];
      const noteTxt = (e.note && typeof interpolateRuleTokens === "function")
        ? interpolateRuleTokens(e.note, profile, session)
        : (e.note || "");
      const ruleEntry = { ...e, conditions: condList, note: noteTxt, source: srcLabel, sourceObj: e.source || null };
      conditionRules.push(ruleEntry);
      if (e.mode === "immunity" || e.mode === "advantage") {
        const mappedMode = e.mode === "advantage" ? "advantage" : "immune";
        for (const cName of condList) {
          conditionImmunities.push({ condition: cName, mode: mappedMode, source: srcLabel, sourceObj: e.source || null });
        }
      }
    } else if (e.type === "sense" && e.kind) {
      senses.push({ kind: e.kind, range: e.range || 0, rangePerProf: e.rangePerProf || 0, extendRange: e.extendRange || 0, extend: Boolean(e.extend), halfStack: Boolean(e.halfStack), note: e.note || "", source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "speed") {
      speeds.push({ ...e, source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "acFormula") {
      acFormulas.push({ ...e, source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "acBonus" && (Number.isFinite(e.value) || e.formula === "halfForceMod" || e.formula === "forceModMin1" || e.formula === "halfChaMod" || e.formula === "halfCaMod" || e.formula === "caMod" || e.formula === "halfProf" || e.valueFromEffect)) {
      let val = e.value;
      let abilityOptions = null;
      if (!Number.isFinite(val) && e.valueFromEffect && session) {
        const effKey = normalizeName(e.valueFromEffect);
        const match = (session.effects || []).find(ef => normalizeName(ef.name) === effKey);
        if (match && !acBonuses.some(ab => ab._effectKey === effKey)) {
          val = Math.max(1, Number(match.value) || 1);
          acBonuses.push({ value: val, condition: e.condition || "", source: e.label || srcLabel, sourceObj: e.source || null, _effectKey: effKey });
        }
        continue;
      }
      if (!Number.isFinite(val) && e.formula === "halfForceMod" && typeof effectiveScores === "function" && typeof modifier === "function") {
        const sc = effectiveScores(profile, session);
        val = Math.max(1, Math.floor(Math.max(modifier(sc.Wisdom), modifier(sc.Charisma)) / 2));
      }
      if (!Number.isFinite(val) && e.formula === "forceModMin1" && typeof effectiveScores === "function" && typeof modifier === "function") {
        const sc = effectiveScores(profile, session);
        const wisVal = Math.max(1, modifier(sc.Wisdom));
        const chaVal = Math.max(1, modifier(sc.Charisma));
        val = Math.max(wisVal, chaVal);
        abilityOptions = [
          { ability: "Wisdom", value: wisVal },
          { ability: "Charisma", value: chaVal }
        ];
      }
      if (!Number.isFinite(val) && e.formula === "halfChaMod" && typeof effectiveScores === "function" && typeof modifier === "function") {
        const sc = effectiveScores(profile, session);
        const chaHalf = Math.max(0, Math.floor(modifier(sc.Charisma || 10) / 2));
        val = chaHalf;
        abilityOptions = [{ ability: "Charisma", value: chaHalf }];
      }
      if (!Number.isFinite(val) && e.formula === "halfCaMod" && typeof effectiveScores === "function" && typeof modifier === "function") {
        const sc = effectiveScores(profile, session);
        const caAb = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
        val = Math.max(1, Math.floor(Math.max(1, modifier(sc[caAb])) / 2));
        abilityOptions = [{ ability: caAb, value: val }];
      }
      if (!Number.isFinite(val) && e.formula === "caMod" && typeof effectiveScores === "function" && typeof modifier === "function") {
        const sc = effectiveScores(profile, session);
        const caAb = typeof scholarCriticalAnalysisAbility === "function" ? scholarCriticalAnalysisAbility(profile, session) : "Intelligence";
        val = Math.max(1, modifier(sc[caAb]));
        abilityOptions = [{ ability: caAb, value: val }];
      }
      if (!Number.isFinite(val) && e.formula === "halfProf") {
        val = Math.max(1, Math.floor((Number(profile?.proficiency) || 2) / 2));
      }
      if (Number.isFinite(val)) {
        const entry = {
          value: val,
          condition: e.condition || "",
          source: e.label || srcLabel,
          sourceObj: e.source || null,
          ...(e.stackGroup ? { stackGroup: e.stackGroup } : {}),
          ...(e.excludeFormulaAbilities ? { excludeFormulaAbilities: true } : {}),
          ...(abilityOptions ? { abilityOptions } : {})
        };
        if (e.stackGroup) {
          const prevIdx = acBonuses.findIndex(b => b.stackGroup === e.stackGroup);
          if (prevIdx >= 0) {
            if (val > acBonuses[prevIdx].value) acBonuses[prevIdx] = entry;
          } else {
            acBonuses.push(entry);
          }
        } else {
          acBonuses.push(entry);
        }
      }
    } else if (e.type === "combatTrait") {
      combatTraits.push({ ...e, source: srcLabel, sourceObj: e.source || null });
    } else if (e.type === "biologyRule") {
      biologyRules.push({ ...e, source: srcLabel });
    } else if (e.type === "sizeMod" && Number.isFinite(e.carryMultiplier)) {
      if (e.carryMultiplier === 2) carryMultiplier = carryMultiplier >= 2 ? 3 : 2;
      else carryMultiplier *= e.carryMultiplier;
    } else if (e.type === "weightMultiplier" && Number.isFinite(e.multiplier)) {
      weightMultipliers.push({
        target: e.target || "selfItem",
        multiplier: e.multiplier,
        maxItemWeight: Number.isFinite(e.maxItemWeight) ? e.maxItemWeight : null,
        maxCount: Number.isFinite(e.maxCount) ? e.maxCount : null,
        itemId: e.source?.itemId || "",
        itemName: e.source?.itemName || e.source?.name || "",
        source: srcLabel,
        sourceObj: e.source || null
      });
    }
  }

  const hasTinyTerror = combatTraits.some(ct => ct.kind === "tinyTerror");
  const removesUndersized = combatTraits.some(ct => ct.kind === "removeUndersized");
  let filteredCombatTraits = hasTinyTerror
    ? combatTraits.filter(ct => ct.kind !== "pintsized" && ct.kind !== "puny")
    : [...combatTraits];
  if (hasTinyTerror && !removesUndersized && !filteredCombatTraits.some(ct => ct.kind === "undersized")) {
    filteredCombatTraits.push({
      type: "combatTrait",
      kind: "undersized",
      note: "Undersized: no heavy shields or non-light two-handed martial weapons; versatile martial weapons require two hands",
      source: "Tiny Terror"
    });
  }
  if (removesUndersized) {
    filteredCombatTraits = filteredCombatTraits.filter(ct => ct.kind !== "undersized");
  }
  return {
    resistances, immunities, vulnerabilities, damageReductions, conditionImmunities, conditionRules,
    senses, speeds, acFormulas, acBonuses, combatTraits: filteredCombatTraits, biologyRules,
    carryMultiplier, weightMultipliers
  };
}

function resolveResourceEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const pools = [];
  const multiclassScales = [];
  const actionGrants = [];
  const actionUpgrades = [];
  const pointPoolMods = [];
  for (const e of all) {
    if (e.type === "resourcePool") pools.push(e);
    else if (e.type === "multiclassScale") multiclassScales.push(e);
    else if (e.type === "actionGrant") actionGrants.push(e);
    else if (e.type === "actionUpgrade") actionUpgrades.push(e);
    else if (e.type === "pointPoolMod") pointPoolMods.push(e);
  }
  return { pools, multiclassScales, actionGrants, actionUpgrades, pointPoolMods };
}

function _formatRuntimeStateRequirement(stateKey) {
  switch (String(stateKey || "").trim()) {
    case "raging": return "Requires Rage";
    case "concentrating": return "Requires Concentration";
    case "concentratingForce": return "Requires Force Concentration";
    case "hasTempHp": return "Requires Temp HP";
    case "substanceHigh": return "Requires Substance High";
    case "ragingOrSubstanceHigh": return "Requires Rage or Substance High";
    case "ragingXorSubstanceHigh": return "Requires Rage or Substance High (not both)";
    case "ragingAndSubstanceHigh": return "Requires Rage and Substance High";
    default: return stateKey ? ("Requires " + stateKey) : "";
  }
}

function evaluateActionGrantRuntimeGate(ag, profile, session = null, ctx = {}) {
  const reasons = [];
  const addReason = msg => {
    const s = String(msg || "").trim();
    if (s && !reasons.includes(s)) reasons.push(s);
  };
  if (!ag || typeof ag !== "object") return { met: true, reasons, reason: "" };
  const when = ag.when && typeof ag.when === "object" ? ag.when : {};

  const reqStates = [];
  if (ag.requiresState) reqStates.push(String(ag.requiresState).trim());
  if (when.state && !reqStates.includes(String(when.state).trim())) reqStates.push(String(when.state).trim());
  for (const st of reqStates) {
    if (!st) continue;
    if (!evaluateEffectWhen({ state: st }, profile, session, ctx)) {
      addReason(_formatRuntimeStateRequirement(st));
    }
  }

  if (when.activeEffect) {
    const reqList = Array.isArray(when.activeEffect) ? when.activeEffect : [when.activeEffect];
    for (const reqName of reqList) {
      if (!reqName) continue;
      const singleWhen = when.activeEffectTarget
        ? { activeEffect: reqName, activeEffectTarget: when.activeEffectTarget }
        : { activeEffect: reqName };
      if (!evaluateEffectWhen(singleWhen, profile, session, ctx)) {
        addReason("Requires " + String(reqName));
      }
    }
  }

  if (when.notActiveEffect) {
    const blockedList = Array.isArray(when.notActiveEffect) ? when.notActiveEffect : [when.notActiveEffect];
    const activeBlocking = blockedList.filter(name => name && !evaluateEffectWhen({ notActiveEffect: name }, profile, session, ctx));
    if (activeBlocking.length) {
      addReason("Unavailable while " + activeBlocking.join(" / ") + " is active");
    }
  }

  if (Array.isArray(when.notConditions) && when.notConditions.length) {
    if (!evaluateEffectWhen({ notConditions: when.notConditions }, profile, session, ctx)) {
      const blocking = when.notConditions.filter(nc => !evaluateEffectWhen({ notConditions: [nc] }, profile, session, ctx));
      addReason("Unavailable while " + (blocking.length ? blocking.join(" / ") : when.notConditions.join(" / ")));
    }
  }

  if (ag.blockedByHeavyArmor || when.noHeavyArmor === true) {
    const allowsHeavyRage = ag.toggleMode === "rage" && Boolean(
      profile && session && typeof resolveDefenseEffects === "function" &&
      resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "rageInHeavyArmor")
    );
    if (!allowsHeavyRage && !evaluateEffectWhen({ noHeavyArmor: true }, profile, session, ctx)) {
      addReason("Blocked by heavy armor");
    }
  }

  if (ag.blockedByShield || when.noShield === true) {
    if (!evaluateEffectWhen({ noShield: true }, profile, session, ctx)) {
      addReason("Blocked by equipped shield");
    }
  }

  if (when.noArmor === true && !evaluateEffectWhen({ noArmor: true }, profile, session, ctx)) {
    addReason("Requires no armor");
  }
  if (when.noMediumOrHeavyArmor === true && !evaluateEffectWhen({ noMediumOrHeavyArmor: true }, profile, session, ctx)) {
    addReason("Requires light or no armor");
  }
  if (when.noMediumOrHeavyShield === true && !evaluateEffectWhen({ noMediumOrHeavyShield: true }, profile, session, ctx)) {
    addReason("Blocked by medium or heavy shield");
  }
  if (when.monkMartialArts === true && !evaluateEffectWhen({ monkMartialArts: true }, profile, session, ctx)) {
    addReason("Requires Martial Arts");
  }

  return {
    met: reasons.length === 0,
    reasons,
    reason: reasons.join(" · ")
  };
}

function _isActionGrantActiveToggle(ag, session) {
  if (!ag || !session) return false;
  if (ag.toggleMode === "rage") return Boolean(session.rage);
  if (ag.toggleEffect && typeof ag.toggleEffect === "object" && ag.toggleEffect.name) {
    const names = [ag.toggleEffect.name, ...(Array.isArray(ag.toggleEffect.aliases) ? ag.toggleEffect.aliases : [])]
      .map(n => normalizeName(n))
      .filter(Boolean);
    return (session.effects || []).some(e => names.includes(normalizeName(e?.name)));
  }
  return false;
}

function collectUnavailableConditionalActionGrants(profile, session = null) {
  if (!profile) return [];
  return _cachedFor("unavailActionGrants", profile, session, () => {
    const sink = [];
    const prev = _unavailableActionGrantSink;
    _unavailableActionGrantSink = sink;
    try {
      _collectCharacterEffectsUncached(profile, session);
    } finally {
      _unavailableActionGrantSink = prev;
    }
    return sink;
  });
}

function resolveDisplayActionGrants(profile, session = null, opts = {}) {
  if (!profile) return [];
  const hideUnavailable = opts.hideUnavailable !== undefined
    ? Boolean(opts.hideUnavailable)
    : (typeof getHideUnavailableConditionalActions === "function" ? getHideUnavailableConditionalActions() : true);
  const resEff = resolveResourceEffects(profile, session);
  const activeGrants = resEff.actionGrants || [];
  const out = [];
  const seenKeys = new Set();
  const grantKey = ag => normalizeName(ag?.name || ag?.source?.name || "") + "::" + _normalizeGrantedActionZone(ag?.zone);

  for (const ag of activeGrants) {
    const gate = evaluateActionGrantRuntimeGate(ag, profile, session);
    const activeToggle = _isActionGrantActiveToggle(ag, session);
    if (!gate.met && !activeToggle && hideUnavailable) continue;
    const key = grantKey(ag);
    seenKeys.add(key);
    out.push({
      ...ag,
      _runtimeGate: gate,
      _conditionalUnavailable: Boolean(!gate.met && !activeToggle)
    });
  }

  if (!hideUnavailable) {
    const unavail = collectUnavailableConditionalActionGrants(profile, session);
    for (const ag of unavail) {
      const key = grantKey(ag);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      const gate = evaluateActionGrantRuntimeGate(ag, profile, session);
      const activeToggle = _isActionGrantActiveToggle(ag, session);
      out.push({
        ...ag,
        _runtimeGate: gate,
        _conditionalUnavailable: Boolean(!gate.met && !activeToggle)
      });
    }
  }

  return out;
}

function canonicalActionKey(name) {
  return normalizeName(String(name || "").replace(/\s*\[[^\]]+\]\s*$/, ""));
}

function canonicalActionBaseKey(name) {
  return normalizeName(
    String(name || "")
      .replace(/\s*·.*$/g, "")
      .replace(/\s*\[[^\]]*\]/g, "")
      .replace(/\s*\([^)]*\)/g, "")
  );
}

function _slugActionToken(value) {
  return normalizeName(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function _normalizeGrantedActionZone(rawZone) {
  const z = normalizeName(rawZone);
  if (z === "action") return "action";
  if (z === "bonus" || z === "bonusaction" || z === "bonus action") return "bonus";
  if (z === "reaction") return "reaction";
  return "free";
}

function _cleanGrantedActionTitle(rawTitle, srcName) {
  let t = String(rawTitle || srcName || "Action").trim();
  if (srcName) {
    const esc = String(srcName).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    t = t.replace(new RegExp("\\s*\\(" + esc + "\\)\\s*$", "i"), "").trim();
  }
  return t || srcName || "Action";
}

function buildGrantedActionId(grant, effectiveZone = "") {
  const src = grant?.source && typeof grant.source === "object" ? grant.source : {};
  const srcKind = _slugActionToken(src.kind || "feature") || "feature";
  const srcToken = _slugActionToken(src.statblockId || src.name || grant?.name || "action") || "action";
  const nameToken = _slugActionToken(grant?.name || src.name || "action") || "action";
  const zone = _normalizeGrantedActionZone(effectiveZone || grant?.zone);
  const resToken = grant?.resourceId ? (":" + _slugActionToken(grant.resourceId)) : "";
  return `grant:${srcKind}:${srcToken}:${nameToken}:${zone}${resToken}`;
}

function resolveGrantedActions(profile, session = null, opts = {}) {
  if (!profile || typeof profile !== "object") return [];
  const sess = (session && typeof session === "object") ? session : {};
  const resEff = resolveResourceEffects(profile, sess);
  const displayGrants = resolveDisplayActionGrants(profile, sess, opts);
  const allResList = typeof characterResources === "function" ? characterResources(profile, sess) : [];
  const cond = typeof conditionState === "function" ? conditionState(sess) : { incapacitated: false };
  const blocked = Boolean(cond?.incapacitated);
  const canReactNow = typeof canReact === "function" ? canReact(sess) : !blocked;
  const armor = typeof armorStats === "function" ? armorStats(profile, sess) : { heavy: false, shield: false, shieldAnchored: false };
  const casting = typeof castingStats === "function"
    ? castingStats(profile, sess)
    : { forceTotalRemaining: 0, forceMax: 0, techTotalRemaining: 0, techMax: 0 };
  const focusPoolRes = allResList.find(r => r && r.id === "focus") || null;
  const allowsHeavyRage = Boolean(
    typeof resolveDefenseEffects === "function" &&
    (resolveDefenseEffects(profile, sess).combatTraits || []).some(ct => ct.kind === "rageInHeavyArmor")
  );
  const hasUnanchoredShield = typeof equippedUnanchoredShield === "function"
    ? equippedUnanchoredShield(sess)
    : Boolean(armor.shield && !armor.shieldAnchored);

  const wsUpgradeMap = new Map();
  for (const au of (resEff.actionUpgrades || [])) {
    if (au.source?.kind === "weaponSupremacy" && au.targetAction && au.newZone) {
      wsUpgradeMap.set(normalizeName(au.targetAction), au);
    }
  }

  const out = [];
  const seenIds = new Set();

  for (const ag of displayGrants) {
    if (!ag || typeof ag !== "object") continue;
    const srcName = ag.source?.name || "";
    const rawName = ag.name || srcName || "";
    const canonicalKey = canonicalActionKey(rawName);
    if (!canonicalKey) continue;
    const baseKey = canonicalActionBaseKey(rawName);
    const wsUpgrade = (ag.source?.kind === "weaponFocus" && baseKey) ? (wsUpgradeMap.get(baseKey) || null) : null;
    const rawZone = wsUpgrade ? wsUpgrade.newZone : (ag.zone || "special");
    const zone = _normalizeGrantedActionZone(rawZone);
    const id = buildGrantedActionId(ag, zone);
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    let linkedRes = ag.resourceId ? (allResList.find(r => r && r.id === ag.resourceId) || null) : null;
    let linkedEff = null;
    if (!linkedRes && srcName) {
      linkedEff = (sess.effects || []).find(e => normalizeName(e?.name) === normalizeName(srcName) && Number(e?.chargesMax) > 0) || null;
      if (linkedEff) {
        linkedRes = allResList.find(r => r && r.id === "effCharge:" + linkedEff.id) || {
          id: "effCharge:" + linkedEff.id,
          value: Number(linkedEff.charges) || 0,
          max: Number(linkedEff.chargesMax) || 1
        };
      }
    }
    const secondaryRes = ag.secondaryResourceId ? (allResList.find(r => r && r.id === ag.secondaryResourceId) || null) : null;

    const agCostPool = ag.cost && typeof ag.cost === "object" ? String(ag.cost.pool || "").toLowerCase() : "";
    const agCostAmt = ag.cost && typeof ag.cost === "object" ? (Number(ag.cost.amount) || 0) : 0;
    const agCostMaxAmt = ag.cost && typeof ag.cost === "object" ? Math.max(agCostAmt, Number(ag.cost.maxAmount) || agCostAmt) : agCostAmt;
    const hasPointCost = (agCostPool === "force" || agCostPool === "tech" || agCostPool === "focus") && agCostAmt > 0;
    const hasVariablePointCost = hasPointCost && agCostMaxAmt > agCostAmt;
    const pointPoolRem = agCostPool === "force"
      ? (Number(casting.forceTotalRemaining) || 0)
      : (agCostPool === "tech"
        ? (Number(casting.techTotalRemaining) || 0)
        : (agCostPool === "focus" ? (Number(focusPoolRes?.value) || 0) : 0));
    const pointPoolMax = agCostPool === "force"
      ? (Number(casting.forceMax) || 0)
      : (agCostPool === "tech"
        ? (Number(casting.techMax) || 0)
        : (agCostPool === "focus" ? (Number(focusPoolRes?.max) || 0) : 0));

    const canSpend = Boolean(linkedRes && linkedRes.id);
    const isSpendHitDieClear = ag.effect === "spendHitDieClear";
    const isSpendHitDie = ag.effect === "spendHitDie";
    const isApplyTempHP = ag.effect === "applyTempHP";
    const isRegainForce = ag.effect === "regainForce";
    const isRollHeal = ag.effect === "rollHeal";
    const isRollTempExhaust = ag.effect === "rollTempHPAndReduceExhaustion";
    const isHiddenToggle = ag.effect === "Hidden";
    const clearConds = Array.isArray(ag.clearConditions) ? ag.clearConditions : [];
    const isFreeClearConds = ag.effect === "clearConditions" && !canSpend && clearConds.length > 0;
    const isPickNonProfSave = ag.effect === "pickNonProfSave";

    const cleanTitleBase = _cleanGrantedActionTitle(rawName, srcName);
    const title = typeof appendReactionKindToTitle === "function"
      ? appendReactionKindToTitle(cleanTitleBase, ag.reactionKind, false)
      : cleanTitleBase;
    const activePickSaveEff = isPickNonProfSave
      ? ((sess.effects || []).find(e => normalizeName(e?.name) === normalizeName(title)) || null)
      : null;
    const isSurgeActive = Boolean(linkedEff?.perTurnCharges && linkedEff.surgeActive);

    const isToggleRage = ag.toggleMode === "rage";
    const toggleEffNames = ag.toggleEffect?.name
      ? [ag.toggleEffect.name, ...(ag.toggleEffect.aliases || [])].map(normalizeName)
      : [];
    const isToggleEffect = toggleEffNames.length > 0;
    const toggleActive = _isActionGrantActiveToggle(ag, sess);
    const isResourceToggle = canSpend && (isToggleRage || isToggleEffect);
    const isFreeToggle = !canSpend && isToggleEffect;

    const itemBlockReason = (!toggleActive && ag.consumesItem?.name && typeof missingRequiredItemReason === "function")
      ? missingRequiredItemReason(sess, ag.consumesItem.name, ag.consumesItem.count || 1)
      : "";
    const poisonBlockReason = (ag.poisonApply?.mode === "carriedPoison" && typeof missingPoisonItemReason === "function")
      ? missingPoisonItemReason(sess)
      : "";
    const missingItemBlocked = Boolean(itemBlockReason || poisonBlockReason);

    const heavyArmorBlocked = Boolean(ag.blockedByHeavyArmor && armor.heavy && !(isToggleRage && allowsHeavyRage));
    const shieldBlocked = Boolean(ag.blockedByShield && hasUnanchoredShield);
    const rechargeMinVal = Number(ag.rechargeMin) || 0;
    const rechargeSpent = (() => {
      if (!(rechargeMinVal > 0)) return false;
      const rMap = sess.statblockState?.rechargeSpent;
      if (!rMap || typeof rMap !== "object") return false;
      const sbKey = ag.source?.sbKey || "";
      if (sbKey && rMap[sbKey]) return true;
      if (rMap[id] || rMap[rawName] || rMap[canonicalKey]) return true;
      return false;
    })();
    const rechargeBlocked = Boolean(rechargeSpent && !toggleActive);
    const runtimeGate = ag._runtimeGate || evaluateActionGrantRuntimeGate(ag, profile, sess);
    const runtimeGateBlocked = Boolean(ag._conditionalUnavailable || (!runtimeGate.met && !toggleActive));
    const runtimeGateCue = runtimeGateBlocked ? (runtimeGate.reason || "") : "";
    const zoneBlocked = zone === "reaction" ? !canReactNow : (zone === "free" ? false : blocked);
    const hasClearableCond = isFreeClearConds
      ? (sess.effects || []).some(e => clearConds.some(c => normalizeName(c) === normalizeName(e?.name)))
      : true;

    const isDisabled = (isSpendHitDie || isSpendHitDieClear)
      ? (zoneBlocked || (sess.hitDice || 0) <= 0)
      : (isFreeClearConds ? (zoneBlocked || !hasClearableCond)
      : (isPickNonProfSave ? blocked
      : (isRollHeal ? (zoneBlocked || rechargeBlocked || (canSpend && linkedRes.value <= 0) || (hasPointCost && pointPoolRem < agCostAmt) || missingItemBlocked)
      : (isRollTempExhaust ? (zoneBlocked || rechargeBlocked || (canSpend && linkedRes.value <= 0) || missingItemBlocked)
      : ((isApplyTempHP || isRegainForce) ? (zoneBlocked || rechargeBlocked || (canSpend && linkedRes.value <= 0) || (ag.secondaryResourceId && (!secondaryRes || secondaryRes.value <= 0)) || missingItemBlocked)
      : (isFreeToggle ? (toggleActive ? false : (zoneBlocked || rechargeBlocked || shieldBlocked || missingItemBlocked || (hasPointCost && pointPoolRem < agCostAmt)))
      : (isResourceToggle
        ? (toggleActive ? zoneBlocked : (zoneBlocked || rechargeBlocked || heavyArmorBlocked || shieldBlocked || missingItemBlocked || linkedRes.value <= 0))
      : (hasPointCost && canSpend && !isResourceToggle ? (zoneBlocked || rechargeBlocked || missingItemBlocked || linkedRes.value < agCostAmt || pointPoolRem < agCostAmt)
      : (hasPointCost && !canSpend ? (zoneBlocked || rechargeBlocked || missingItemBlocked || pointPoolRem < agCostAmt)
      : (isHiddenToggle && !canSpend ? (zoneBlocked || rechargeBlocked || missingItemBlocked || runtimeGateBlocked)
        : (canSpend ? (isSurgeActive ? false : (zoneBlocked || rechargeBlocked || missingItemBlocked || runtimeGateBlocked || linkedRes.value <= 0))
          : ((zone === "free" ? false : zoneBlocked) || rechargeBlocked || missingItemBlocked || runtimeGateBlocked))))))))))));

    const available = !(isDisabled || runtimeGateBlocked);
    let disabledReason = "";
    if (!available) {
      if (runtimeGateCue) disabledReason = runtimeGateCue;
      else if (itemBlockReason) disabledReason = itemBlockReason;
      else if (poisonBlockReason) disabledReason = poisonBlockReason;
      else if (zoneBlocked) disabledReason = zone === "reaction" ? (blocked ? "Incapacitated" : "Reaction unavailable") : "Incapacitated";
      else if (rechargeBlocked) disabledReason = `Spent (Recharge ${rechargeMinVal >= 6 ? "6" : (rechargeMinVal + "–6")})`;
      else if (heavyArmorBlocked) disabledReason = "Blocked by heavy armor";
      else if (shieldBlocked) disabledReason = "Blocked by equipped shield";
      else if ((isSpendHitDie || isSpendHitDieClear) && (sess.hitDice || 0) <= 0) disabledReason = "No Hit Dice remaining";
      else if (isFreeClearConds && !hasClearableCond) disabledReason = "No matching condition active";
      else if (hasPointCost && pointPoolRem < agCostAmt) {
        const poolWord = agCostPool === "force" ? "Force" : (agCostPool === "tech" ? "Tech" : "Focus");
        disabledReason = `Needs ${agCostAmt} ${poolWord} ${agCostAmt === 1 ? "point" : "points"} (${pointPoolRem} left)`;
      } else if (canSpend && linkedRes.value < (hasPointCost && !isResourceToggle ? agCostAmt : 1)) {
        disabledReason = "No uses remaining";
      } else if (ag.secondaryResourceId && (!secondaryRes || secondaryRes.value <= 0)) {
        disabledReason = "No secondary uses remaining";
      } else {
        disabledReason = "Unavailable";
      }
    }

    let remaining = null;
    let max = null;
    let spent = 0;
    if (canSpend) {
      remaining = Math.max(0, Number(linkedRes.value) || 0);
      max = Math.max(0, Number(linkedRes.max) || 0);
      spent = Math.max(0, max - remaining);
    } else if (hasPointCost) {
      remaining = Math.max(0, Number(pointPoolRem) || 0);
      max = Math.max(0, Number(pointPoolMax) || 0);
      spent = Math.max(0, max - remaining);
    } else if (isSpendHitDie || isSpendHitDieClear) {
      remaining = Math.max(0, Number(sess.hitDice) || 0);
      max = Math.max(0, Number(profile.level) || 0);
      spent = Math.max(0, max - remaining);
    } else if (rechargeMinVal > 0) {
      max = 1;
      remaining = rechargeSpent ? 0 : 1;
      spent = rechargeSpent ? 1 : 0;
    }

    const active = Boolean(
      toggleActive ||
      isSurgeActive ||
      activePickSaveEff ||
      (isHiddenToggle && !canSpend && (sess.effects || []).some(e => normalizeName(e?.name) === "hidden"))
    );

    const cost = {
      pool: hasPointCost ? agCostPool : (canSpend ? linkedRes.id : ((isSpendHitDie || isSpendHitDieClear) ? "hitDice" : null)),
      pointPool: hasPointCost ? agCostPool : null,
      amount: hasPointCost ? agCostAmt : (canSpend ? 1 : ((isSpendHitDie || isSpendHitDieClear) ? 1 : 0)),
      maxAmount: hasPointCost ? agCostMaxAmt : (canSpend ? 1 : ((isSpendHitDie || isSpendHitDieClear) ? 1 : 0)),
      variable: hasVariablePointCost,
      dicePerPoint: ag.cost?.dicePerPoint || null,
      resourceId: linkedRes?.id || ag.resourceId || null,
      secondaryResourceId: ag.secondaryResourceId || null,
      cadence: ag.cadence || null,
      recharge: linkedRes?.resetOn || linkedRes?.recharge || (ag.rechargeMin ? ("recharge:" + ag.rechargeMin) : null),
      rechargeMin: Number(ag.rechargeMin) || 0,
      charges: linkedRes ? {
        id: linkedRes.id,
        remaining: Math.max(0, Number(linkedRes.value) || 0),
        max: Math.max(0, Number(linkedRes.max) || 0),
        spent: Math.max(0, (Number(linkedRes.max) || 0) - (Number(linkedRes.value) || 0)),
        perTurn: Boolean(linkedEff?.perTurnCharges)
      } : null,
      consumesItem: ag.consumesItem?.name
        ? { name: ag.consumesItem.name, count: Math.max(1, Number(ag.consumesItem.count) || 1) }
        : null
    };

    out.push({
      id,
      canonicalKey,
      baseKey,
      sourceKey: normalizeName(srcName),
      name: rawName,
      title,
      zone,
      rawZone,
      source: ag.source ? { ...ag.source } : { kind: "feature", name: rawName, detail: "" },
      summary: String(ag.summary || ""),
      cost,
      available,
      disabledReason,
      remaining,
      max,
      spent,
      active,
      conditionalUnavailable: runtimeGateBlocked,
      requirementCue: runtimeGateCue,
      itemBlockReason,
      poisonBlockReason,
      zoneBlocked,
      heavyArmorBlocked,
      shieldBlocked,
      reactionKind: ag.reactionKind || (zone === "reaction" ? "standard" : ""),
      durationSpec: ag.durationSpec || null,
      turnTriggers: Array.isArray(ag.turnTriggers) ? ag.turnTriggers : [],
      targetScope: ag.targetScope || null,
      auraRadius: ag.auraRadius || null,
      upgradedBy: wsUpgrade,
      linkedRes,
      linkedEff,
      secondaryRes,
      pointPoolRem,
      runtimeGate,
      grant: ag
    });
  }

  return out;
}

// ============================================================================
// Step 0B Full Resolver Coverage & Surface / Primitive Registry
// ============================================================================

const VALID_CONTEXTUAL_SURFACES = Object.freeze([
  "skills", "saves", "attacks",
  "combat.action", "combat.bonus", "combat.reaction", "combat.special",
  "defenses", "rests", "casting"
]);

const SUPPORTED_PRIMITIVE_TYPES = Object.freeze([
  // A. Power & Casting
  "grantPower", "innateActiveEffect", "castingMod", "castingModifier", "pointPoolMod", "concentrationMod", "castingRestriction",
  // B. Ability, Skill, Save & Passive
  "abilityBonus", "abilityFloor", "abilityCapRaise", "proficiency", "skillAbilityOverride",
  "conditionalCheckMod", "saveMod", "rollFloor", "rerollRule", "passiveMod",
  // C. Defense, HP, Movement, Sense & Body
  "acFormula", "acBonus", "hpMod", "zeroHpStopper", "speed", "sense", "defense", "damageReduction",
  "conditionImmunity", "conditionRule", "combatTrait", "sizeMod", "weightMultiplier", "biologyRule",
  // D. Combat, Weapon, Armor & Action
  "initiativeMod", "attackDamageMod", "critMod", "weaponRule", "consumableRule", "actionGrant", "actionUpgrade", "crossFeatureTrigger",
  // E. Resources, Progression & Companions
  "resourcePool", "multiclassScale", "combatOptionGrant", "attunementMod", "companionGrant",
  // F. Contextual Surface
  "contextualNote"
]);

function resolveConditionRules(profile, session = null) {
  return resolveDefenseEffects(profile, session).conditionRules || [];
}

function resolveZeroHpStoppers(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const rawStoppers = all.filter(e => e.type === "zeroHpStopper");
  if (!rawStoppers.length) return { all: [], ready: [], readyAuto: [], readyPrompt: [] };
  const hasScores = Boolean(profile && profile.scores);
  const resList = (session && hasScores && typeof characterResources === "function") ? characterResources(profile, session) : [];
  const resById = new Map(resList.map(r => [r.id, r]));
  const cast = (session && hasScores && typeof castingStats === "function") ? castingStats(profile, session) : null;
  const spent = session?.spent || {};
  const effs = Array.isArray(session?.effects) ? session.effects : [];
  const out = [];
  const seen = new Set();

  for (const e of all) {
    if (e.type !== "zeroHpStopper") continue;
    const srcName = e.source?.name || e.name || "Feature";
    const name = e.name || srcName;
    const key = normalizeName(name) + "|" + (e.resourceId || "") + "|" + (e.consumeEffect || "") + "|" + (e.pointPool || "");
    if (seen.has(key)) continue;
    seen.add(key);

    let ready = true;
    let remaining = null;
    let maxUses = null;
    let availablePoints = null;
    let currentSaveDC = null;

    if (e.resourceId) {
      const r = resById.get(e.resourceId);
      maxUses = r ? Math.max(0, Number(r.max) || 0) : 1;
      if (r && (String(e.resourceId).startsWith("statblock:lim:") || String(e.resourceId).startsWith("statblock:rech:"))) {
        remaining = Math.max(0, Number(r.value) || 0);
      } else {
        const used = Math.max(0, Number(spent[e.resourceId]) || 0);
        remaining = Math.max(0, maxUses - used);
      }
      ready = remaining > 0;
    } else if (e.consumeEffect) {
      ready = effs.some(ef => normalizeName(ef.name) === normalizeName(e.consumeEffect));
    } else if (e.pointPool) {
      if (e.pointPool === "force") {
        const maxP = Math.max(0, Number(cast?.forceMax) || 0);
        availablePoints = Number.isFinite(cast?.forceTotalRemaining)
          ? Math.max(0, cast.forceTotalRemaining)
          : Math.max(0, maxP - (Number(session?.forceUsed) || 0));
      } else if (e.pointPool === "tech") {
        const maxP = Math.max(0, Number(cast?.techMax) || 0);
        availablePoints = Number.isFinite(cast?.techTotalRemaining)
          ? Math.max(0, cast.techTotalRemaining)
          : Math.max(0, maxP - (Number(session?.techUsed) || 0));
      } else if (e.pointPool === "focus") {
        const fpRes = resById.get("focus") || resById.get("focusPoints");
        const monkLvl = typeof classLevelOf === "function" ? classLevelOf(profile, "Monk") : (normalizeName(profile?.className) === "monk" ? (Number(profile?.level) || 0) : 0);
        const maxP = fpRes ? Math.max(0, Number(fpRes.max) || 0) : (monkLvl >= 2 ? monkLvl : 0);
        const usedP = fpRes ? (Number(spent[fpRes.id]) || 0) : (Number(spent.focus) || 0);
        availablePoints = Math.max(0, maxP - usedP);
      } else {
        availablePoints = 0;
      }
      const need = e.pointCost === "all" ? 1 : Math.max(1, Number(e.pointCost) || 1);
      ready = availablePoints >= need;
    }

    if (e.saveDCBase) {
      const uses = e.saveCountKey ? (Number(spent[e.saveCountKey]) || 0) : 0;
      currentSaveDC = Number(e.saveDCBase) + uses * (Number(e.saveDCIncrement) || 5);
    }

    const mode = e.mode === "prompt" ? "prompt" : "auto";
    const priority = Number.isFinite(Number(e.priority))
      ? Number(e.priority)
      : (e.consumeEffect && mode === "auto" ? 10 : mode === "auto" ? 20 : 30);

    const note = typeof interpolateRuleTokens === "function"
      ? interpolateRuleTokens(e.note || "", profile, session)
      : (e.note || "");

    out.push({
      name,
      mode,
      priority,
      ready,
      resourceId: e.resourceId || "",
      consumeEffect: e.consumeEffect || "",
      pointPool: e.pointPool || "",
      pointCost: e.pointCost ?? null,
      saveAbility: e.saveAbility || "",
      saveDCBase: e.saveDCBase || null,
      saveDCIncrement: e.saveDCIncrement || 5,
      saveCountKey: e.saveCountKey || "",
      currentSaveDC,
      allowMassiveDamage: Boolean(e.allowMassiveDamage),
      remaining,
      maxUses,
      availablePoints,
      note,
      source: srcName,
      sourceObj: e.source || null
    });
  }

  out.sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
  const ready = out.filter(s => s.ready);
  return {
    all: out,
    ready,
    readyAuto: ready.filter(s => s.mode === "auto"),
    readyPrompt: ready.filter(s => s.mode === "prompt")
  };
}

function resolveContextualNotes(profile, session = null, surface = "") {
  const all = collectCharacterEffects(profile, session);
  const want = String(surface || "").trim();
  const out = [];
  const seen = new Set();
  for (const e of all) {
    if (e.type !== "contextualNote") continue;
    if (want && e.surface !== want) continue;
    const srcLabel = e.source?.name || "Effect";
    const key = `${e.surface}|${e.title || ""}|${e.text || ""}|${srcLabel}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const evalText = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.text || "", profile, session) : (e.text || "");
    const evalPillLabel = e.pillLabel
      ? (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(e.pillLabel), profile, session) : String(e.pillLabel)).trim()
      : "";
    out.push({
      surface: e.surface,
      title: e.title || srcLabel,
      text: evalText,
      rawText: e.text || "",
      pillLabel: evalPillLabel,
      pillTone: e.pillTone || "",
      skills: e.skills || null,
      ability: e.ability || "",
      castingScope: e.castingScope || null,
      restKind: e.restKind || "",
      source: srcLabel,
      sourceKind: e.source?.kind || "",
      sourceObj: e.source || null,
      cadence: e.cadence || "",
      rechargeMin: e.rechargeMin || 0,
      durationSpec: e.durationSpec || null,
      turnTriggers: Array.isArray(e.turnTriggers) ? e.turnTriggers : null
    });
  }
  return out;
}

const _ABILITY_SKILL_COUNTS = { strength: 1, dexterity: 3, constitution: 0, intelligence: 5, wisdom: 5, charisma: 4 };

function isBroadSaveEffect(e) {
  if (!e || typeof e !== "object") return false;
  if (e.abilities === "all") return true;
  if (Array.isArray(e.abilities) && e.abilities.length) {
    return e.abilities.some(a => normalizeName(a) === "all") || e.abilities.length >= 3;
  }
  return !e.abilities;
}

function isBroadSkillEffect(e) {
  if (!e || typeof e !== "object") return false;
  if (e.skills === "all") return true;
  if (Array.isArray(e.skills) && e.skills.length) {
    return e.skills.some(s => normalizeName(s) === "all") || e.skills.length >= 3;
  }
  if (e.filter) return false;
  if (e.ability) return (_ABILITY_SKILL_COUNTS[normalizeName(e.ability)] || 0) >= 3;
  if (Array.isArray(e.abilities) && e.abilities.length) {
    const cnt = e.abilities.reduce((sum, a) => sum + (_ABILITY_SKILL_COUNTS[normalizeName(a)] || 0), 0);
    return cnt >= 3;
  }
  return true;
}

function isStandalonePassiveRollFloorNote(cn, allEffects) {
  if (!cn || !Array.isArray(allEffects) || !allEffects.length) return false;
  const srcName = normalizeName(cn.source || cn.sourceObj?.name || "");
  const srcKind = normalizeName(cn.sourceKind || cn.sourceObj?.kind || "");
  if (!srcName) return false;
  const sameSource = allEffects.filter(ef =>
    normalizeName(ef.source?.name || "") === srcName &&
    (!srcKind || normalizeName(ef.source?.kind || "") === srcKind)
  );
  const hasUncondSupFloor = sameSource.some(ef => ef.type === "rollFloor" && ef.scope === "superiorityDie" && !ef.condition);
  if (hasUncondSupFloor && (cn.surface === "combat.special" || cn.surface === "attacks")) {
    const hasActionable = sameSource.some(ef => ef.type === "actionGrant" || ef.type === "combatTrait" || ef.type === "attackDamageMod" || ef.type === "critMod");
    if (!hasActionable) return true;
  }
  const hasUncondSkillFloor = sameSource.some(ef => ef.type === "rollFloor" && ef.scope === "skill" && !ef.condition && Number.isFinite(ef.minRoll));
  if (hasUncondSkillFloor && cn.surface === "skills" && (!Array.isArray(cn.skills) || !cn.skills.length) && !cn.restKind) {
    return true;
  }
  return false;
}

function _compactSituationalPillLabel(prefix, condText, scopeTag = "") {
  const rawCond = String(condText || "").trim();
  const isWhileCond = /^(?:while|when|if)\s+/i.test(rawCond);
  let clean = rawCond
    .replace(/\s*\([^)]*\)\s*$/g, "")
    .replace(/^(?:against|vs\.?|to avoid being|to avoid|avoiding|on|when|while|if|made to|related to)\s+/i, "")
    .replace(/\.+$/, "")
    .trim();
  if (clean.length > 28) {
    const cut = clean.slice(0, 28);
    const sp = cut.lastIndexOf(" ");
    clean = (sp > 14 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, "") + "…";
  }
  const sep = prefix.endsWith(":") ? " " : (isWhileCond ? " · " : " vs ");
  const core = clean ? (prefix + sep + clean) : prefix;
  return scopeTag ? (core + " (" + scopeTag + ")") : core;
}

function _pushMergedSituational(list, item) {
  const key = (item.tone || "neutral") + "|" + normalizeName(item.appliesTo) + "|" + normalizeName(item.detail);
  const existing = list.find(x => x._key === key);
  if (existing) {
    for (const s of (item.sources || [])) {
      if (!existing.sources.some(es => normalizeName(es.name) === normalizeName(s.name))) {
        existing.sources.push(s);
      }
    }
    return;
  }
  list.push({ ...item, _key: key });
}

function _interpolatePillLabel(raw, profile, session) {
  const str = String(raw || "").trim();
  if (!str) return "";
  return (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(str, profile, session) : str).trim();
}

function _rerollPillLabel(e, profile, session, scopeWord) {
  if (e && e.pillLabel) {
    const explicit = _interpolatePillLabel(e.pillLabel, profile, session);
    if (explicit) return explicit;
  }
  const trig = String(e?.trigger || "").trim();
  const trigLow = trig.toLowerCase();
  const lim = e?.limit ? (" (" + String(e.limit).trim() + ")") : "";
  if (trigLow === "nat1") return "Reroll nat 1" + lim;
  if (trigLow === "roll7") return "Reroll nat 7" + lim;
  if (trigLow === "advantage" || trigLow === "onadvantage") {
    const abTag = Array.isArray(e?.abilities) && e.abilities.length
      ? (" (" + e.abilities.map(a => a.slice(0, 3).toUpperCase()).join("/") + ")")
      : "";
    return "Reroll 1 adv die" + abTag + lim;
  }
  if (trigLow === "onfail" || /fail/i.test(trigLow)) {
    return "Reroll failed " + (scopeWord || "roll") + lim;
  }
  const cond = e?.condition ? _interpolatePillLabel(e.condition, profile, session) : "";
  if (cond) return _compactSituationalPillLabel("Reroll:", cond);
  return "Reroll " + (scopeWord || "roll") + lim;
}

function _saveNotePillLabel(e, cleanTxt, profile, session) {
  if (e && e.pillLabel) {
    const explicit = _interpolatePillLabel(e.pillLabel, profile, session);
    if (explicit) return explicit;
  }
  let fallback = String(cleanTxt || "").split(/[.;]/)[0].trim();
  if (fallback.length > 36) {
    const cut = fallback.slice(0, 36);
    const sp = cut.lastIndexOf(" ");
    fallback = (sp > 16 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, "") + "…";
  }
  return fallback || (e?.title || "Save modifier");
}

function resolveBroadSaveModifiers(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const out = [];
  const narrowRibbonRe = /addiction|substance|\baging\b|death saving throws|unenhanced exhaustion|extreme (?:cold|heat)/i;
  for (const e of all) {
    const srcLabel = e.source?.name || "Effect";
    const srcObj = e.source ? { ...e.source, name: srcLabel, kind: e.source.kind || "", detail: e.source.detail || "", itemName: e.source.itemName || "" } : { name: srcLabel, kind: "" };
    const effectiveSrc = (e.source?.kind === "property" && e.source.itemName)
      ? { name: e.source.name, kind: "property", ...(e.source.propertyKind ? { propertyKind: e.source.propertyKind } : {}), itemName: e.source.itemName }
      : srcObj;
    if (e.type === "saveMod" && e.condition && e.mode !== "halfPositiveMod" && !e.shieldAcBonus && isBroadSaveEffect(e)) {
      const chosenType = session?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
      let condTxt = String(e.condition || "").replaceAll("{choice}", chosenType);
      if (typeof interpolateRuleTokens === "function") condTxt = interpolateRuleTokens(condTxt, profile, session);
      if (narrowRibbonRe.test(condTxt)) continue;
      const appliesTo = (e.abilities === "all" || (Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === "all")))
        ? "All saving throws"
        : (Array.isArray(e.abilities) ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws");
      const scopeTag = appliesTo === "All saving throws" ? "" : (Array.isArray(e.abilities) ? e.abilities.map(a => a.slice(0, 3).toUpperCase()).join("/") : "");
      const tone = (e.mode === "advantage" || e.mode === "noDisadvantage") ? "adv" : e.mode === "disadvantage" ? "disadv" : "neutral";
      const diePrefix = (e.mode === "die" && e.value)
        ? ("+" + (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(e.value), profile, session) : String(e.value)))
        : "";
      let abAddPrefix = "";
      if (e.mode === "abilityAdd" && e.ability) {
        const scS = (profile && typeof effectiveScores === "function") ? effectiveScores(profile, session) : (profile?.scores || {});
        const rawM = typeof modifier === "function" ? modifier(scS[e.ability] || 10) : Math.floor(((scS[e.ability] || 10) - 10) / 2);
        const addV = Math.max(Number.isFinite(e.minValue) ? e.minValue : 0, rawM);
        abAddPrefix = signed(addV);
      }
      const shortPrefix = e.mode === "advantage" ? "Adv"
        : e.mode === "disadvantage" ? "Disadv"
        : e.mode === "noDisadvantage" ? "No disadv:"
        : e.mode === "swap" ? "Swap:"
        : (abAddPrefix || diePrefix || (Number.isFinite(e.value) ? signed(e.value) : "Mod:"));
      const fullPrefix = e.mode === "advantage" ? "Advantage"
        : e.mode === "disadvantage" ? "Disadvantage"
        : e.mode === "noDisadvantage" ? "No disadvantage"
        : e.mode === "swap" ? "Substitute ability"
        : (abAddPrefix ? (abAddPrefix + " (" + e.ability + ")") : (diePrefix || (Number.isFinite(e.value) ? signed(e.value) : "Modifier")));
      _pushMergedSituational(out, {
        id: "save:" + out.length,
        label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel(shortPrefix, condTxt, scopeTag),
        tone,
        appliesTo,
        detail: fullPrefix + " — " + condTxt.replace(/\.+$/, "") + ".",
        sources: [effectiveSrc]
      });
    } else if (e.type === "rollFloor" && (e.scope === "save" || e.scope === "d20") && e.condition && Number.isFinite(e.minRoll) && e.minRoll > 0 && isBroadSaveEffect(e)) {
      const condTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.condition, profile, session) : String(e.condition);
      const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
      _pushMergedSituational(out, {
        id: "save:" + out.length,
        label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel("Min " + e.minRoll, condTxt),
        tone: "neutral",
        appliesTo,
        detail: "Treat d20 rolls below " + e.minRoll + " as " + e.minRoll + (/^(?:while|when|if)\b/i.test(condTxt) ? " " : " on ") + condTxt.replace(/\.+$/, "") + ".",
        sources: [effectiveSrc]
      });
    } else if (e.type === "rerollRule" && (e.scope === "save" || e.scope === "d20") && isBroadSaveEffect(e)) {
      const isDiamondSoul = e.source?.kind === "class" && normalizeName(srcLabel) === "monk";
      const parts = [e.trigger, e.condition].filter(Boolean).join(": ");
      const rawDet = (parts || "Reroll failed saving throw").replace(/\.+$/, "");
      const detStr = rawDet ? (rawDet.charAt(0).toUpperCase() + rawDet.slice(1) + ".") : "Reroll failed saving throw.";
      const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
      _pushMergedSituational(out, {
        id: "save:" + out.length,
        label: _rerollPillLabel(e, profile, session, "save"),
        tone: "adv",
        appliesTo,
        detail: detStr,
        sources: [isDiamondSoul ? { name: "Diamond Soul", kind: "classFeature", className: "Monk" } : effectiveSrc]
      });
    } else if (e.type === "contextualNote" && e.surface === "saves" && isBroadSaveEffect(e)) {
      if (out.some(x => x.sources.some(s => normalizeName(s.name) === normalizeName(srcLabel) || (e.title && normalizeName(s.name) === normalizeName(e.title))))) continue;
      const rawTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.text, profile, session) : String(e.text || "");
      const cleanTxt = rawTxt.replace(/\.+\s*$/, "");
      if (!cleanTxt || narrowRibbonRe.test(cleanTxt)) continue;
      const appliesTo = Array.isArray(e.abilities) && e.abilities.length ? (e.abilities.map(a => a.slice(0, 3).toUpperCase()).join(", ") + " saving throws") : "All saving throws";
      const saveNoteSrc = (e.source?.kind === "class" && e.title && normalizeName(e.title) !== normalizeName(srcLabel))
        ? { name: e.title, kind: "classFeature", className: srcLabel }
        : (e.source ? { ...e.source, name: e.title || srcLabel, kind: e.source.kind || "" } : { name: e.title || srcLabel, kind: "" });
      const noteTone = (e.pillTone === "adv" || e.pillTone === "disadv") ? e.pillTone : "neutral";
      _pushMergedSituational(out, {
        id: "save:" + out.length,
        label: _saveNotePillLabel(e, cleanTxt, profile, session),
        tone: noteTone,
        appliesTo,
        detail: cleanTxt + ".",
        sources: [saveNoteSrc]
      });
    }
  }
  return out.map(({ _key, ...rest }) => rest);
}

function resolveBroadSkillModifiers(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const out = [];
  const c = (session && typeof conditionState === "function") ? conditionState(session, profile) : {};
  const effMods = (profile && session && typeof activeEffectModifiers === "function") ? activeEffectModifiers(profile, session) : {};
  const sc = (profile && typeof effectiveScores === "function") ? effectiveScores(profile, session) : (profile?.scores || {});
  const modOf = ab => typeof modifier === "function" ? modifier(sc[ab] || 10) : Math.floor(((sc[ab] || 10) - 10) / 2);

  for (const e of all) {
    const srcLabel = e.source?.name || "Effect";
    const effectiveSrc = (e.source?.kind === "property" && e.source.itemName)
      ? { name: e.source.name, kind: "property", ...(e.source.propertyKind ? { propertyKind: e.source.propertyKind } : {}), itemName: e.source.itemName }
      : (e.source ? { ...e.source, name: srcLabel, kind: e.source.kind || "" } : { name: srcLabel, kind: "" });
    if (e.type === "conditionalCheckMod" && e.condition && isBroadSkillEffect(e)) {
      let bonusVal = e.value || 0;
      if (e.mode === "bonus" && (e.valueFormula === "halfForceMod" || e.bonusFormula === "halfForceMod")) {
        bonusVal = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
      } else if (e.mode === "bonus" && (e.valueFormula === "wisChaMod" || e.bonusFormula === "wisChaMod")) {
        bonusVal = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
      }
      let condTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(e.condition), profile, session) : String(e.condition);
      const appliesTo = (e.skills === "all" || (Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === "all")))
        ? "All skill checks"
        : (Array.isArray(e.skills) && e.skills.length)
          ? (e.skills.join(", ") + " (" + e.skills.length + " skills)")
          : (e.ability ? (e.ability + " checks (" + (_ABILITY_SKILL_COUNTS[normalizeName(e.ability)] || 0) + " skills)") : "All skill checks");
      const scopeTag = (!e.skills && e.ability) ? e.ability.slice(0, 3).toUpperCase() : "";
      const tone = (e.mode === "advantage" || e.mode === "expertise" || e.mode === "noDisadvantage") ? "adv"
        : e.mode === "disadvantage" ? "disadv" : "neutral";
      const shortPrefix = e.mode === "advantage" ? "Adv"
        : e.mode === "disadvantage" ? "Disadv"
        : e.mode === "expertise" ? "Exp:"
        : e.mode === "noDisadvantage" ? "No disadv:"
        : e.mode === "bonus" ? signed(bonusVal)
        : (e.mode === "die" && e.value ? ("+" + String(e.value)) : "Mod:");
      const fullPrefix = e.mode === "advantage" ? "Advantage"
        : e.mode === "disadvantage" ? "Disadvantage"
        : e.mode === "expertise" ? "Expertise"
        : e.mode === "noDisadvantage" ? "No disadvantage"
        : e.mode === "bonus" ? signed(bonusVal)
        : (e.mode === "die" && e.value ? ("+" + String(e.value)) : "Modifier");
      _pushMergedSituational(out, {
        id: "skill:" + out.length,
        label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel(shortPrefix, condTxt, scopeTag),
        tone,
        appliesTo,
        detail: fullPrefix + " — " + condTxt.replace(/\.+$/, "") + ".",
        sources: [effectiveSrc]
      });
    } else if (e.type === "rollFloor" && (e.scope === "skill" || e.scope === "d20") && e.condition && isBroadSkillEffect(e)) {
      const condTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.condition, profile, session) : String(e.condition);
      const abList = Array.isArray(e.abilities) && e.abilities.length ? e.abilities : (e.ability ? [e.ability] : []);
      const appliesTo = abList.length === 1
        ? (abList[0] + " checks (" + (_ABILITY_SKILL_COUNTS[normalizeName(abList[0])] || 0) + " skills)")
        : (abList.length > 1 ? (abList.join(", ") + " checks") : "All skill checks");
      const scopeTag = abList.length ? abList.map(a => a.slice(0, 3).toUpperCase()).join("/") : "";
      const hasMinNum = Number.isFinite(e.minRoll) && e.minRoll > 0;
      const cleanCond = condTxt.replace(/\.+$/, "");
      _pushMergedSituational(out, {
        id: "skill:" + out.length,
        label: _interpolatePillLabel(e.pillLabel, profile, session) || _compactSituationalPillLabel(hasMinNum ? ("Min " + e.minRoll) : "Min roll:", condTxt, scopeTag),
        tone: "neutral",
        appliesTo,
        detail: hasMinNum
          ? ("Treat d20 rolls below " + e.minRoll + " as " + e.minRoll + (/^(?:while|when|if)\b/i.test(cleanCond) ? " " : " on ") + cleanCond + ".")
          : (cleanCond + "."),
        sources: [effectiveSrc]
      });
    } else if (e.type === "rerollRule" && (e.scope === "skill" || e.scope === "d20") && isBroadSkillEffect(e)) {
      const parts = [e.trigger, e.condition].filter(Boolean).join(": ");
      const appliesTo = Array.isArray(e.abilities) && e.abilities.length
        ? (e.abilities.join(", ") + " checks")
        : "All skill checks";
      _pushMergedSituational(out, {
        id: "skill:" + out.length,
        label: _rerollPillLabel(e, profile, session, "check"),
        tone: "adv",
        appliesTo,
        detail: (parts || "Reroll ability check").replace(/\.+$/, "") + ".",
        sources: [effectiveSrc]
      });
    }
  }
  if (c.sightBlocked) {
    _pushMergedSituational(out, {
      id: "skill:" + out.length,
      label: "Sight checks fail",
      tone: "disadv",
      appliesTo: "All sight-based checks",
      detail: "Checks requiring sight automatically fail.",
      sources: [{ name: "Blinded", kind: "condition" }]
    });
  }
  if (c.deafened) {
    _pushMergedSituational(out, {
      id: "skill:" + out.length,
      label: "Hearing checks fail",
      tone: "disadv",
      appliesTo: "All hearing-based checks",
      detail: "Checks requiring hearing automatically fail.",
      sources: [{ name: "Deafened", kind: "condition" }]
    });
  }
  return out.map(({ _key, ...rest }) => rest);
}

function resolveGeneralSkillNotes(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  return resolveContextualNotes(profile, session, "skills")
    .filter(n => (!Array.isArray(n.skills) || !n.skills.length) && !isStandalonePassiveRollFloorNote(n, all));
}

function resolveHpEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const lvl = profile?.level || 1;
  let perLevel = 0;
  let flat = 0;
  let hitDieMin = 0;
  const hitDieAbilityOverrides = [];
  for (const e of all) {
    if (e.type === "hpMod" && Array.isArray(e.hitDieAbilityOverride)) {
      for (const ab of e.hitDieAbilityOverride) if (ab && !hitDieAbilityOverrides.includes(ab)) hitDieAbilityOverrides.push(ab);
    }
  }
  const tempHPFormulas = [];
  const healingMods = [];
  let deathSaveBonus = 0;
  const deathSaveSources = [];
  const deathSaveSourceObjs = [];
  let deathSaveAdvantage = false;
  const deathSaveAdvantageSources = [];
  const deathSaveAdvantageSourceObjs = [];
  const sources = [];
  for (const e of all) {
    if (e.type !== "hpMod") continue;
    const src = e.source?.name || "Effect";
    const kind = e.source?.kind || "";
    if (Number.isFinite(e.perLevel)) {
      if (e.perClassLevel && e.source?.className && typeof classLevelOf === "function") {
        const clsLvl = classLevelOf(profile, e.source.className);
        const bonus = e.perLevel * clsLvl;
        flat += bonus;
        sources.push({ kind, name: src, flat: bonus, perClassLevel: e.perLevel, classLevel: clsLvl, sourceObj: e.source || null });
      } else {
        perLevel += e.perLevel;
        sources.push({ kind, name: src, perLevel: e.perLevel, sourceObj: e.source || null });
      }
    }
    if (Number.isFinite(e.flat)) {
      const castLvl = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : (e.baseLevel || 1);
      const flatVal = e.flat + (Number.isFinite(e.flatPerUpcast) ? Math.max(0, castLvl - (e.baseLevel || 1)) * e.flatPerUpcast : 0);
      flat += flatVal;
      sources.push({ kind, name: src, flat: flatVal, sourceObj: e.source || null });
    }
    if (Number.isFinite(e.hitDieMin)) {
      hitDieMin = Math.max(hitDieMin, e.hitDieMin);
    } else if (typeof e.hitDieMin === "string" && /2\s*\*\s*CON_mod/i.test(e.hitDieMin)) {
      const scores = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
      let conM = typeof modifier === "function" ? modifier(scores.Constitution || 10) : Math.floor(((scores.Constitution || 10) - 10) / 2);
      for (const ab of hitDieAbilityOverrides) {
        const alt = typeof modifier === "function" ? modifier(scores[ab] || 10) : Math.floor(((scores[ab] || 10) - 10) / 2);
        if (alt > conM) conM = alt;
      }
      hitDieMin = Math.max(hitDieMin, Math.max(2, 2 * conM));
    }
    if (e.tempHPFormula) tempHPFormulas.push({ formula: e.tempHPFormula, trigger: e.trigger || "", condition: e.condition || "", source: src });
    if (e.healingMod) {
      let computedMin = 0;
      if (/(?:floor\(level\/2\)|half your level)/i.test(String(e.healingMod)) && /(?:con_mod|constitution modifier)/i.test(String(e.healingMod))) {
        const scH = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
        const conMH = typeof modifier === "function" ? modifier(scH.Constitution || 10) : Math.floor(((scH.Constitution || 10) - 10) / 2);
        computedMin = Math.max(1, Math.floor(lvl / 2) + conMH);
      }
      healingMods.push({ mod: e.healingMod, computedMin, source: src, sourceObj: e.source || null });
    }
    if (e.deathSaveAbility) {
      const scD = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
      const abVal = scD[e.deathSaveAbility] || 10;
      const abMod = typeof modifier === "function" ? modifier(abVal) : Math.floor((abVal - 10) / 2);
      deathSaveBonus += abMod;
      deathSaveSources.push(src);
      deathSaveSourceObjs.push(e.source || { name: src });
    }
    if (e.deathSaveAdvantage) {
      deathSaveAdvantage = true;
      deathSaveAdvantageSources.push(src);
      deathSaveAdvantageSourceObjs.push(e.source || { name: src });
    }
  }
  const allSaveProfEff = all.find(e => e.type === "proficiency" && e.kind === "save" && String(e.target || "").toLowerCase() === "all");
  if (allSaveProfEff) {
    const profVal = Number(profile?.proficiency || 2);
    const rawSrc = allSaveProfEff.source?.name || "Effect";
    const isDiamondSoul = allSaveProfEff.source?.kind === "class" && normalizeName(rawSrc) === "monk";
    deathSaveBonus += profVal;
    deathSaveSources.push(isDiamondSoul ? "Diamond Soul" : rawSrc);
    deathSaveSourceObjs.push(isDiamondSoul ? { kind: "classFeature", name: "Diamond Soul", className: "Monk" } : (allSaveProfEff.source || { name: rawSrc }));
  }
  const enhancedHealingMin = healingMods.reduce((m, h) => Math.max(m, h.computedMin || 0), 0);
  return { perLevel, flat, totalBonus: perLevel * lvl + flat, hitDieMin, hitDieAbilityOverrides, tempHPFormulas, healingMods, enhancedHealingMin, deathSaveBonus, deathSaveSources, deathSaveSourceObjs, deathSaveAdvantage, deathSaveAdvantageSources, deathSaveAdvantageSourceObjs, sources };
}

function resolveInitiativeEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  let bonus = 0;
  let advantage = false;
  const advantageSources = [];
  let proficiency = false;
  const proficiencySources = [];
  let halfProficiency = false;
  const halfProficiencySources = [];
  const abilityAdds = [];
  const abilityOverrides = [];
  const dice = [];
  const notes = [];
  const sources = [];
  for (const e of all) {
    if (e.type !== "initiativeMod") continue;
    const src = e.source?.name || "Effect";
    if (Number.isFinite(e.bonus)) {
      bonus += e.bonus;
      sources.push(`${src} (${signed(e.bonus)})`);
    }
    if (e.advantage) {
      advantage = true;
      const advLbl = (e.source?.kind === "class" && normalizeName(src) === "berserker") ? "Feral Impulse" : src;
      advantageSources.push(advLbl);
      sources.push(`${advLbl} (Advantage)`);
    }
    if (e.proficiency) {
      proficiency = true;
      proficiencySources.push({ label: src, source: e.source || src });
      sources.push(`${src} (Proficiency)`);
    }
    if (e.halfProficiency) {
      halfProficiency = true;
      halfProficiencySources.push({ label: src, source: e.source || src });
      sources.push(`${src} (½ Proficiency)`);
    }
    if (e.abilityAdd) {
      abilityAdds.push({ ability: e.abilityAdd, source: src, ...(Number.isFinite(e.minBonus) ? { minBonus: e.minBonus } : {}) });
      sources.push(`${src} (+${e.abilityAdd})`);
    }
    if (e.abilityOverride) {
      abilityOverrides.push({ ability: e.abilityOverride, mode: e.mode || "highest", source: src });
      sources.push(`${src} (${e.abilityOverride})`);
    }
    if (e.die) {
      dice.push(`${e.die} (${src})`);
      sources.push(`${src} (${e.die})`);
    }
    if (e.note) {
      const noteTxt = typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(e.note, profile, session) : e.note;
      notes.push(`${noteTxt} (${src})`);
    }
  }
  return { bonus, advantage, advantageSources, proficiency, proficiencySources, halfProficiency, halfProficiencySources, abilityAdds, abilityOverrides, dice, notes, sources };
}

function resolveCombatEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const weaponRules = [];
  const attackDamageMods = [];
  const critMods = [];
  const rerollRules = [];
  const combatOptionGrants = [];
  const companionGrants = [];
  for (const e of all) {
    const src = e.source?.name || "Effect";
    if (e.type === "weaponRule") weaponRules.push({ ...e, sourceName: src });
    else if (e.type === "attackDamageMod") {
      const modItem = { ...e, sourceName: src };
      if (Array.isArray(e.upcastSteps) && e.upcastSteps.length) {
        const cLvl = Number.isFinite(e.source?.castLevel) ? e.source.castLevel : 0;
        let stepVal = null;
        for (const [reqLvl, val] of e.upcastSteps) {
          if (cLvl >= reqLvl) stepVal = val;
        }
        if (Number.isFinite(stepVal)) {
          if (Number.isFinite(modItem.attackBonus)) modItem.attackBonus = stepVal;
          if (Number.isFinite(modItem.damageBonus)) modItem.damageBonus = stepVal;
          if (Number.isFinite(e.upcastExtraDiceSize) && e.upcastExtraDiceSize > 0 && typeof modItem.extraDice === "string") {
            const parsedExtra = parseDiceFormula(modItem.extraDice, { allowSuffix: true });
            modItem.extraDice = formatDiceFormula({
              ...parsedExtra,
              count: stepVal,
              die: e.upcastExtraDiceSize
            });
          }
        }
      }
      attackDamageMods.push(modItem);
    }
    else if (e.type === "critMod") critMods.push({ ...e, sourceName: src });
    else if (e.type === "rerollRule") rerollRules.push({ ...e, sourceName: src });
    else if (e.type === "combatOptionGrant") combatOptionGrants.push({ ...e, sourceName: src });
    else if (e.type === "companionGrant") companionGrants.push({ ...e, sourceName: src });
  }
  return { weaponRules, attackDamageMods, critMods, rerollRules, combatOptionGrants, companionGrants };
}

function resolveCastingEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  let forceDCBonus = 0;
  let forceAttackBonus = 0;
  let techDCBonus = 0;
  let techAttackBonus = 0;
  let forceMaxBonus = 0;
  let techMaxBonus = 0;
  let focusMaxBonus = 0;
  const castingUnlocks = [];
  let forceAbilityOverride = "";
  let forceAbilityReplace = false;
  const forceAbilityReplaces = {};
  let techAbilityOverride = "";
  let techAbilityReplace = false;
  let maxConcurrentConcentration = 1;
  let dualConcentrationNote = "";
  let dualConcentrationSource = "";
  const dualConcentrationTriggers = [];
  const itemDCMods = [];
  const restrictions = [];
  const castingModifiers = [];
  const notes = resolveContextualNotes(profile, session, "casting");

  for (const e of all) {
    const src = e.source?.name || "Effect";
    if (e.type === "castingMod") {
      const pt = String(e.powerType || "").toLowerCase();
      if (pt === "item") {
        itemDCMods.push({ ...e, sourceName: src });
      } else {
        if (e.unlocksCasting) {
          castingUnlocks.push({ ...e, powerType: pt || "force", sourceName: src });
        }
        if (!pt || pt === "force" || pt === "all") {
          if (Number.isFinite(e.dcBonus)) forceDCBonus += e.dcBonus;
          if (Number.isFinite(e.attackBonus)) forceAttackBonus += e.attackBonus;
          if (e.abilityOverride) {
            if (e.replaces && ["Wisdom", "Charisma"].includes(e.replaces)) {
              forceAbilityReplaces[e.replaces] = e.abilityOverride;
            } else {
              forceAbilityOverride = e.abilityOverride;
            }
            if (e.replace === true) forceAbilityReplace = true;
          }
        }
        if (!pt || pt === "tech" || pt === "all") {
          if (Number.isFinite(e.dcBonus)) techDCBonus += e.dcBonus;
          if (Number.isFinite(e.attackBonus)) techAttackBonus += e.attackBonus;
          if (e.abilityOverride) {
            techAbilityOverride = e.abilityOverride;
            if (e.replace === true) techAbilityReplace = true;
          }
        }
      }
    } else if (e.type === "castingModifier") {
      const evalText = (typeof e.text === "string" && typeof interpolateRuleTokens === "function")
        ? interpolateRuleTokens(e.text, profile, session)
        : e.text;
      castingModifiers.push({ ...e, text: evalText, sourceName: src });
    } else if (e.type === "pointPoolMod") {
      const pool = String(e.pool || "").toLowerCase();
      if (Number.isFinite(e.maxBonus)) {
        if (pool === "force") forceMaxBonus += e.maxBonus;
        else if (pool === "tech") techMaxBonus += e.maxBonus;
        else if (pool === "focus") focusMaxBonus += e.maxBonus;
      } else if (pool === "focus" && e.maxBonus === "halfForceModMin1") {
        const sc = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile?.scores || {});
        const wM = typeof modifier === "function" ? modifier(sc.Wisdom ?? 10) : 0;
        const cM = typeof modifier === "function" ? modifier(sc.Charisma ?? 10) : 0;
        focusMaxBonus += Math.max(1, Math.floor(Math.max(wM, cM) / 2));
      }
    } else if (e.type === "concentrationMod" && Number.isFinite(e.maxConcurrent)) {
      maxConcurrentConcentration = Math.max(maxConcurrentConcentration, e.maxConcurrent);
      if (e.maxConcurrent >= 2) {
        if (e.note && !dualConcentrationNote) dualConcentrationNote = e.note;
        if (!dualConcentrationSource) dualConcentrationSource = src;
        if (Array.isArray(e.turnTriggers)) {
          for (const tr of e.turnTriggers) {
            if (tr && tr.note) dualConcentrationTriggers.push({ ...tr, source: src, fromDualConcentration: true });
          }
        }
      }
    } else if (e.type === "castingRestriction") {
      restrictions.push({ kind: e.kind || "restriction", permanent: Boolean(e.permanent), note: e.note || e.kind || "", source: src });
    }
  }
  const removesForceInsensitive = all.some(e => e.type === "combatTrait" && e.kind === "removeForceInsensitive");
  const removesTechImpaired = all.some(e => e.type === "combatTrait" && e.kind === "removeTechImpaired");
  const filteredRestrictions = restrictions.filter(r => {
    if (removesForceInsensitive && r.kind === "forceInsensitive" && !r.permanent) return false;
    if (removesTechImpaired && r.kind === "techInsensitive" && !r.permanent) return false;
    return true;
  });
  return {
    forceDCBonus, forceAttackBonus, techDCBonus, techAttackBonus,
    forceMaxBonus, techMaxBonus, focusMaxBonus, castingUnlocks,
    forceAbilityOverride, forceAbilityReplace, forceAbilityReplaces, techAbilityOverride, techAbilityReplace, maxConcurrentConcentration,
    dualConcentrationNote, dualConcentrationSource, dualConcentrationTriggers,
    itemDCMods, restrictions: filteredRestrictions, castingModifiers, notes
  };
}

function resolveAttunementEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  let slotDelta = 0;
  let modSlotDelta = 0;
  const sources = [];
  for (const e of all) {
    if (e.type !== "attunementMod") continue;
    const src = e.source?.name || "Effect";
    if (Number.isFinite(e.slotDelta)) {
      slotDelta += e.slotDelta;
      sources.push(`${src} (${signed(e.slotDelta)} attunement)`);
    }
    if (Number.isFinite(e.modSlotDelta)) {
      modSlotDelta += e.modSlotDelta;
      sources.push(`${src} (${signed(e.modSlotDelta)} mod slots)`);
    }
  }
  return { slotDelta, modSlotDelta, sources };
}

function resolveProficiencyEffects(profile, session = null) {
  const all = collectCharacterEffects(profile, session);
  const out = { skills: [], saves: [], weapons: [], armors: [], tools: [], languages: [] };
  const map = { skill: "skills", save: "saves", weapon: "weapons", armor: "armors", tool: "tools", language: "languages" };
  for (const e of all) {
    if (e.type !== "proficiency" || !e.target) continue;
    const bucket = map[String(e.kind || "").toLowerCase()];
    if (!bucket) continue;
    out[bucket].push({ target: e.target, rank: e.rank ?? 1, upgradeToExpertise: Boolean(e.upgradeToExpertise), existingOnly: Boolean(e.existingOnly), ...(Array.isArray(e.upgradeIfAlreadyHave) ? { upgradeIfAlreadyHave: e.upgradeIfAlreadyHave, upgradeTarget: e.upgradeTarget || "" } : {}), source: e.source?.name || "Effect" });
  }
  return out;
}

function resolveConsumableRules(profile, session = null) {
  const all = collectCharacterEffects(profile, session).filter(e => e.type === "consumableRule");
  const traumakitEnhancements = all.filter(e => e.kind === "traumakitEnhancement");
  return { all, traumakitEnhancements };
}

function resolveCrossFeatureTriggers(profile, session, targetName = "") {
  if (!profile || !session) return [];
  const normTarget = targetName ? normalizeName(targetName) : "";
  const all = collectCharacterEffects(profile, session);
  const out = [];
  for (const e of all) {
    if (e.type !== "crossFeatureTrigger") continue;
    const targets = Array.isArray(e.triggerOn) ? e.triggerOn : (e.triggerOn ? [e.triggerOn] : []);
    if (normTarget && !targets.some(t => normalizeName(t) === normTarget)) continue;
    out.push({
      ...e,
      triggerOn: targets,
      sourceName: e.source?.name || e.label || "Feature"
    });
  }
  return out;
}

function resolveRestTriggerChoices(profile, session, restKind = "") {
  if (!profile || !session || profile.isStatblock) return [];
  const kindNorm = String(restKind || "").toLowerCase();
  const out = [];
  const seen = new Set();
  const classes = typeof characterClasses === "function"
    ? characterClasses(profile, session)
    : (profile.className ? [{ name: profile.className, levels: Number(profile.level) || 1, archetype: session.approach || profile.approach || "" }] : []);
  const classLevelMap = new Map();
  for (const c of classes) {
    if (c?.name) classLevelMap.set(normalizeName(c.name), Number(c.levels || c.level) || 0);
  }
  let cachedScores = null;
  const getScores = () => {
    if (!cachedScores) cachedScores = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile.scores || {});
    return cachedScores;
  };
  const evalSwapCount = (rt) => {
    if (!rt.optionalSwap) return 0;
    if (rt.swapCountFormula === "halfIntModFloor0") {
      const sc = getScores();
      const intMod = typeof modifier === "function" ? modifier(sc.Intelligence) : Math.floor(((Number(sc.Intelligence) || 10) - 10) / 2);
      return Math.max(0, Math.floor(intMod / 2));
    }
    if (rt.swapCountByRestKind && typeof rt.swapCountByRestKind === "object") {
      if (kindNorm && Number.isFinite(Number(rt.swapCountByRestKind[kindNorm]))) {
        return Math.max(0, Number(rt.swapCountByRestKind[kindNorm]));
      }
      const vals = Object.values(rt.swapCountByRestKind).map(Number).filter(Number.isFinite);
      if (vals.length) return Math.max(0, ...vals);
    }
    if (Number.isFinite(Number(rt.swapCount))) return Math.max(0, Number(rt.swapCount));
    return 1;
  };
  const evalBonus = (rt, clsLvl) => {
    if (rt.bonusFormula === "infuseBonus") {
      return clsLvl >= 15 ? 3 : clsLvl >= 10 ? 2 : 1;
    }
    return Number.isFinite(Number(rt.bonus)) ? Number(rt.bonus) : 0;
  };
  const pushTrigger = (baseSpec, rt, meta) => {
    if (!rt || !Array.isArray(rt.restKinds) || !rt.restKinds.length) return;
    const minLvl = Number(baseSpec.unlockLevel || baseSpec.minLevel) || 1;
    const maxLvl = Number(baseSpec.maxLevel) || 0;
    if (meta.clsLvl < minLvl) return;
    if (maxLvl > 0 && meta.clsLvl > maxLvl) return;
    if (kindNorm && !rt.restKinds.some(rk => String(rk).toLowerCase() === kindNorm)) return;
    const optionalSwap = Boolean(rt.optionalSwap);
    const maxSwaps = optionalSwap ? evalSwapCount(rt) : 0;
    if (optionalSwap && maxSwaps <= 0) return;
    const rollMode = rt.rollMode || (rt.dieSides ? "rollTable" : "swap");
    const rollCount = rollMode === "recordRolls" ? Math.max(1, Number(rt.rollCount) || 1) : 0;
    const targetPool = rt.targetPool || (meta.sourceKind === "classOption" ? "classOptionChoice" : "archetypeChoice");
    const featureName = baseSpec.featureName || meta.sourceName;
    const key = normalizeName(meta.sourceName + ":" + featureName);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      ...baseSpec,
      featureName,
      sourceKind: meta.sourceKind,
      sourceName: meta.sourceName,
      archetypeName: meta.archetypeName || meta.sourceName,
      className: meta.className || "",
      optionalSwap,
      rollMode,
      maxSwaps,
      rollCount,
      targetPool,
      infuseBonus: evalBonus(rt, meta.clsLvl),
      restTrigger: rt
    });
  };

  for (const c of classes) {
    const clsName = c.name || "";
    const clsLvl = Number(c.levels || c.level) || 0;
    const clsRec = typeof classRecord === "function" ? classRecord(clsName) : null;
    if (clsRec && Array.isArray(clsRec.restTriggers)) {
      for (const spec of clsRec.restTriggers) {
        pushTrigger(spec, spec?.restTrigger, {
          sourceKind: "class",
          sourceName: clsRec.name,
          archetypeName: clsRec.name,
          className: clsRec.name,
          clsLvl
        });
      }
    }
    const archName = (c.archetype || session.approaches?.[clsName] || "").trim();
    if (!archName) continue;
    const arch = typeof archetypeRecord === "function" ? archetypeRecord(archName, clsName) : null;
    if (!arch) continue;
    for (const spec of (Array.isArray(arch.choiceSpecs) ? arch.choiceSpecs : [])) {
      if (spec?.restTrigger) {
        pushTrigger(spec, spec.restTrigger, {
          sourceKind: "archetype",
          sourceName: arch.name,
          archetypeName: arch.name,
          className: clsName,
          clsLvl
        });
      }
    }
    for (const spec of (Array.isArray(arch.restTriggers) ? arch.restTriggers : [])) {
      if (spec?.restTrigger) {
        pushTrigger(spec, spec.restTrigger, {
          sourceKind: "archetype",
          sourceName: arch.name,
          archetypeName: arch.name,
          className: clsName,
          clsLvl
        });
      }
    }
  }

  for (const optName of (Array.isArray(session.classOptions) ? session.classOptions : [])) {
    const opt = typeof classOptionRule === "function" ? classOptionRule(optName) : null;
    if (!opt) continue;
    const clsName = opt.className || "";
    const clsLvl = clsName ? (classLevelMap.get(normalizeName(clsName)) || Number(profile.level) || 1) : (Number(profile.level) || 1);
    const optMinLvl = Number(opt.minLevel) || 1;
    if (clsLvl < optMinLvl) continue;
    if (opt.choiceSpec?.restTrigger) {
      pushTrigger({ ...opt.choiceSpec, featureName: opt.name }, opt.choiceSpec.restTrigger, {
        sourceKind: "classOption",
        sourceName: opt.name,
        archetypeName: opt.name,
        className: clsName,
        clsLvl
      });
    }
    for (const spec of (Array.isArray(opt.restTriggers) ? opt.restTriggers : [])) {
      if (spec?.restTrigger) {
        pushTrigger(spec, spec.restTrigger, {
          sourceKind: "classOption",
          sourceName: opt.name,
          archetypeName: opt.name,
          className: clsName,
          clsLvl
        });
      }
    }
  }

  return out;
}

function resolveInfusedEquipmentBonus(profile, session, item) {
  if (!profile || !session || !item || profile.isStatblock) return null;
  const inf = session.infusedItem;
  if (!inf || typeof inf !== "object") return null;
  const matches = (inf.itemId != null && item.id != null && String(inf.itemId) === String(item.id))
    || (inf.itemName && item.name && normalizeName(inf.itemName) === normalizeName(item.name));
  if (!matches) return null;
  const specs = resolveRestTriggerChoices(profile, session, "");
  const spec = specs.find(s => s.targetPool === "infuseEquipment");
  if (!spec) return null;
  const bonus = Number(spec.infuseBonus) || Number(inf.bonus) || 0;
  if (bonus <= 0) return null;
  return { bonus, sourceName: spec.featureName || "Infuse Item" };
}

// ============================================================================
// Maintenance M6e: Dynamic Action / Bonus Action / Reaction Info Resolver
// Pure, null-safe, structured-effects-only (zero prose regex / zero hardcoded names)
// ============================================================================

const SW5E_BASE_ACTION_DEFS = Object.freeze({
  action: [
    { id: "attack", name: "Attack", text: "Make one melee or ranged weapon attack (or more with **Extra Attack**). You can replace any melee attack with a **Grapple** or **Shove**." },
    { id: "cast a power", name: "Cast a Power", text: "Cast a known Force or Tech power with a casting time of **1 action**. At-will powers cost 0 points; leveled powers cost **1 + power level** points." },
    { id: "dash", name: "Dash", text: "Gain extra movement equal to your current speed for this turn (after applying any speed modifiers)." },
    { id: "disengage", name: "Disengage", text: "Your movement does not provoke opportunity attacks for the rest of this turn." },
    { id: "dodge", name: "Dodge", text: "Until the start of your next turn, attack rolls against you have **disadvantage** if you can see the attacker, and you have **advantage** on Dexterity saving throws (ends if incapacitated or speed drops to 0)." },
    { id: "guard", name: "Guard", text: "Choose an ally within 5 feet. Until the start of your next turn, attack rolls against that ally have **disadvantage** if you can see the attacker. If an attack would hit them, you can instead take the hit yourself (no action) for maximum damage." },
    { id: "help", name: "Help", text: "Give an ally **advantage** on their next ability check, or distract a creature within 5 feet so the next attack roll against it before your next turn has advantage." },
    { id: "hide", name: "Hide", text: "Make a Dexterity (Stealth) check to become hidden from creatures that cannot see you clearly." },
    { id: "ready", name: "Ready", text: "Prepare an action (or move up to your speed) to trigger as a **reaction** when a specified circumstance occurs before the start of your next turn." },
    { id: "search", name: "Search", text: "Devote your attention to finding something with a Wisdom (Perception) or Intelligence (Investigation) check." },
    { id: "use an object", name: "Use an Object", text: "Interact with a second object on your turn (your first simple object interaction is free) or use an item that requires an action." },
    { id: "grapple & shove", name: "Grapple & Shove", text: "Replace one melee attack with a **Grapple** (Athletics contested by target's Athletics or Acrobatics) or **Shove** (Athletics contested to knock prone or push 5 ft)." }
  ],
  bonus: [
    { id: "one bonus action", name: "One Bonus Action", text: "You can take a bonus action only when a feature, power, weapon property, or customization says so—at most **one** per turn." },
    { id: "two-weapon fighting", name: "Two-Weapon Fighting", text: "After taking the Attack action with a **light** weapon in one hand, use a bonus action to attack with a different **light** weapon in your other hand (no ability modifier on the **damage roll** unless negative)." },
    { id: "double-weapon fighting", name: "Double-Weapon Fighting", text: "After taking the Attack action with a **light** and **double** weapon in two hands, use a bonus action to attack with the other end (no ability modifier on the **attack roll** unless negative)." },
    { id: "bonus action powers", name: "Bonus Action Powers", text: "If you cast a Force or Tech power with a casting time of 1 bonus action, you can't cast another power during the same turn except an **at-will** power with a casting time of 1 action." }
  ],
  reaction: [
    { id: "one reaction", name: "One Reaction", text: "An instant response to a trigger on your turn or another creature's. Once used, you can't take another reaction until the **start of your next turn**." },
    { id: "opportunity attack", name: "Opportunity Attack", text: "When a hostile creature you can see moves out of your reach, use your reaction to make one melee attack against it right before it leaves your reach." },
    { id: "ready & powers", name: "Ready & Powers", text: "Triggers set with the **Ready** action, plus powers and features with a **Reaction** timing, consume your reaction." }
  ],
  upgradable: [
    { id: "apply poison", name: "Apply Poison", text: "Coat a compatible weapon or up to 3 pieces of ammunition with a carried poison (normally requires 1 action)." },
    { id: "throw grenades and set mines", name: "Throw Grenades & Set Mines", text: "Throw a grenade or arm and place a mine (normally requires 1 action)." },
    { id: "use traumakit or medpac", name: "Use Traumakit or Medpac", text: "Use a traumakit or medpac to stabilize or heal a creature (normally requires 1 action)." },
    { id: "controlled beast melee attack", name: "Mount Melee Attack", text: "While mounted on a controlled beast, command your beast to make a single melee attack against a creature within its reach." },
    { id: "vehicle action", name: "Vehicle Action", text: "While mounted on a vehicle, take a vehicle action (you can't take the same action twice in one turn)." }
  ]
});

const _BASE_ACTION_ALIASES = Object.freeze({
  "grapple": "grapple & shove",
  "shove": "grapple & shove",
  "trip": "grapple & shove",
  "grapple/shove": "grapple & shove",
  "grapple & shove": "grapple & shove",
  "applying poison": "apply poison",
  "apply poison": "apply poison",
  "throw grenades": "throw grenades and set mines",
  "throwing grenades and setting mines": "throw grenades and set mines",
  "throw grenades and set mines": "throw grenades and set mines",
  "use traumakit or medpac": "use traumakit or medpac",
  "controlled beast melee attack": "controlled beast melee attack",
  "while mounted on a controlled beast, having your beast make a single melee attack against a creature within its reach": "controlled beast melee attack",
  "vehicle action": "vehicle action",
  "while mounted on a vehicle, taking a vehicle action (you can't take the same action twice in one turn)": "vehicle action"
});

const _BASE_ACTION_ORDER = [
  "dash", "disengage", "hide", "dodge", "guard", "help", "search", "use an object",
  "apply poison", "throw grenades and set mines", "use traumakit or medpac",
  "controlled beast melee attack", "vehicle action", "attack", "cast a power", "ready", "grapple & shove"
];

function _canonicalBaseActionId(raw) {
  const norm = typeof normalizeName === "function" ? normalizeName(raw) : String(raw || "").trim().toLowerCase();
  if (!norm) return "";
  if (_BASE_ACTION_ALIASES[norm]) return _BASE_ACTION_ALIASES[norm];
  for (const list of [SW5E_BASE_ACTION_DEFS.action, SW5E_BASE_ACTION_DEFS.bonus, SW5E_BASE_ACTION_DEFS.reaction, SW5E_BASE_ACTION_DEFS.upgradable]) {
    if (list.some(d => d.id === norm)) return norm;
  }
  return "";
}

function _baseActionDefById(id) {
  for (const list of [SW5E_BASE_ACTION_DEFS.action, SW5E_BASE_ACTION_DEFS.bonus, SW5E_BASE_ACTION_DEFS.reaction, SW5E_BASE_ACTION_DEFS.upgradable]) {
    const hit = list.find(d => d.id === id);
    if (hit) return hit;
  }
  return null;
}

function _resolveActionRuleSource(effect, profile, session) {
  const src = effect?.source || null;
  const featName = effect?.featureName || (src?.kind === "class" ? (effect?.title || effect?.name || "") : "");
  const tryResolve = ref => {
    if (!ref || typeof resolveRuleElement !== "function") return null;
    try { return resolveRuleElement(ref, profile, session); } catch { return null; }
  };
  if (src?.kind === "class" && featName && normalizeName(featName) !== normalizeName(src.name)) {
    const cf = { kind: "classFeature", name: featName, className: src.name };
    if (tryResolve(cf)) return { label: featName, source: cf };
  }
  if (src?.kind === "archetype" && featName && normalizeName(featName) !== normalizeName(src.name)) {
    const af = { kind: "archetypeFeature", name: featName, archetypeName: src.name };
    if (tryResolve(af)) return { label: featName, source: af };
  }
  if (src?.name) {
    const label = effect?.featureName || effect?.title || effect?.name || src.name;
    const displayLabel = (src.kind === "class" || src.kind === "archetype") && label && normalizeName(label) !== normalizeName(src.name)
      ? label
      : src.name;
    return { label: displayLabel, source: src };
  }
  return { label: effect?.title || effect?.name || "Feature", source: null };
}

function resolveActionEconomyInfo(profile, session = null) {
  const cloneBase = list => list.map(d => ({ ...d, upgradedZone: null, grantedBy: [], modifiers: [] }));
  const actionItems = cloneBase(SW5E_BASE_ACTION_DEFS.action);
  const bonusBase = cloneBase(SW5E_BASE_ACTION_DEFS.bonus);
  const reactionBase = cloneBase(SW5E_BASE_ACTION_DEFS.reaction);
  if (!profile && !session) {
    return { action: actionItems, bonus: bonusBase, reaction: reactionBase, bonusUpgrades: [], reactionUpgrades: [] };
  }

  const all = collectCharacterEffects(profile, session);
  const interp = s => (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(s || ""), profile, session) : String(s || ""));
  const modMap = new Map(); // actionId -> Array<{ label, source, text }>
  const modSeen = new Set();
  const addMod = (rawAction, label, source, rawText) => {
    const id = _canonicalBaseActionId(rawAction);
    const text = interp(rawText).trim();
    if (!id || !text) return;
    const key = id + "|" + normalizeName(label) + "|" + normalizeName(text);
    if (modSeen.has(key)) return;
    modSeen.add(key);
    if (!modMap.has(id)) modMap.set(id, []);
    modMap.get(id).push({ label: String(label || "Feature"), source: source || null, text });
  };

  // Track which (sourceName, actionId) pairs have a bonus-action upgrade (for bonus -> reaction escalation gating)
  const bonusPairsBySource = new Set();
  for (const e of all) {
    if (e.type !== "actionUpgrade") continue;
    const id = _canonicalBaseActionId(e.targetAction);
    if (!id || e.newZone !== "bonus") continue;
    bonusPairsBySource.add(normalizeName(e.source?.name || "") + "|" + id);
  }

  const bonusUpgradeMap = new Map();    // actionId -> { id, name, grantedBy: [] }
  const reactionUpgradeMap = new Map(); // actionId -> { id, name, grantedBy: [] }
  const pushUpgrade = (map, id, ref) => {
    const def = _baseActionDefById(id);
    if (!def) return;
    if (!map.has(id)) map.set(id, { id, name: def.name, grantedBy: [] });
    const entry = map.get(id);
    if (!entry.grantedBy.some(g => normalizeName(g.label) === normalizeName(ref.label))) {
      entry.grantedBy.push(ref);
    }
  };

  for (const e of all) {
    if (!e || !e.type) continue;
    const ref = _resolveActionRuleSource(e, profile, session);

    if (e.type === "actionUpgrade") {
      const id = _canonicalBaseActionId(e.targetAction);
      if (!id) continue;
      if (e.newZone === "bonus") {
        pushUpgrade(bonusUpgradeMap, id, ref);
        addMod(id, ref.label, ref.source, e.summary || "Available as a bonus action.");
      } else if (e.newZone === "reaction") {
        const srcNorm = normalizeName(e.source?.name || "");
        const isEscalation = bonusPairsBySource.has(srcNorm + "|" + id) || e.source?.kind === "fightingStyle" || e.source?.kind === "fightingMastery";
        const eligible = !isEscalation || (typeof hasBonusAction === "function" && hasBonusAction(profile, session, e.targetAction, e.source?.name || ""));
        if (eligible) {
          pushUpgrade(reactionUpgradeMap, id, ref);
          addMod(id, ref.label, ref.source, e.summary || "Available as a reaction on your turn.");
        }
      }
      if (Array.isArray(e.modifiesActions)) {
        for (const ma of e.modifiesActions) {
          addMod(ma, ref.label, ref.source, e.summary || e.note || "");
        }
      }
      continue;
    }

    if (Array.isArray(e.modifiesActions) && e.modifiesActions.length) {
      const txt = e.actionModNote || e.summary || e.text || e.note || e.condition || "";
      for (const ma of e.modifiesActions) {
        addMod(ma, ref.label, ref.source, txt);
      }
    }

    if (e.type === "combatTrait") {
      if (e.kind === "extraAttack" && Number(e.value) >= 2) {
        const eaLabel = Number(e.value) >= 4 ? "Master of Combat" : (Number(e.value) === 3 ? "Greater Extra Attack" : "Extra Attack");
        const eaRef = _resolveActionRuleSource({ ...e, featureName: eaLabel }, profile, session);
        addMod("attack", eaRef.label, eaRef.source, "Make " + Number(e.value) + " attacks whenever you take the Attack action on your turn.");
      } else if (e.kind === "mobileSkirmish") {
        addMod("dash", ref.label, ref.source, "Difficult terrain does not cost extra movement on this turn.");
        addMod("opportunity attack", ref.label, ref.source, "Making a melee attack against a creature prevents it from making opportunity attacks against you for the rest of the turn.");
      } else if (e.kind === "oaDisadvantage") {
        addMod("opportunity attack", ref.label, ref.source, e.note || "Opportunity attacks against you have disadvantage.");
      } else if (e.kind === "forcedMoveAdvantage") {
        addMod("grapple & shove", ref.label, ref.source, e.note || "Advantage on ability checks and attack rolls to forcefully move a creature (+5 ft distance).");
      } else if (e.kind === "noCloseRangedDisadv") {
        addMod("attack", ref.label, ref.source, e.note || "Being within 5 feet of a hostile creature does not impose disadvantage on your ranged attack rolls.");
      } else if (e.kind === "noLongRangeDisadv") {
        addMod("attack", ref.label, ref.source, e.note || "Attacking at long range does not impose disadvantage on your ranged weapon attacks.");
      } else if (e.kind === "noCloseRangePowerDisadv") {
        addMod("cast a power", ref.label, ref.source, e.note || "Being within 5 feet of a hostile creature does not impose disadvantage on your ranged power attacks.");
      } else if (e.kind === "noUnseenAttackDisadv") {
        addMod("attack", ref.label, ref.source, e.note || "Attacking an unseen creature does not impose disadvantage.");
      } else if (e.kind === "coverReduction") {
        addMod("attack", ref.label, ref.source, e.note || ("Attacks reduce partial cover by " + (Number(e.value) || 1) + " step(s)."));
      }
    } else if (e.type === "speed" && e.ignoreDifficultTerrain) {
      addMod("dash", ref.label, ref.source, "Ignore difficult terrain.");
    } else if (e.type === "castingRestriction" && e.kind === "noCastOrConcWhileRaging") {
      addMod("cast a power", ref.label, ref.source, e.note || "Cannot cast or concentrate on powers while raging.");
    }
  }

  // Live active state cues from session.effects
  const activeEffs = Array.isArray(session?.effects) ? session.effects : [];
  if (activeEffs.some(ef => normalizeName(ef?.name) === "hidden")) {
    addMod("hide", "Hidden", null, "Currently active: incoming attacks have disadvantage and your outgoing attacks have advantage.");
    addMod("attack", "Hidden", null, "Currently active: advantage on outgoing attack rolls against creatures that cannot see you.");
  }
  if (activeEffs.some(ef => normalizeName(ef?.name) === "dodging")) {
    addMod("dodge", "Dodging", null, "Currently active: incoming attacks have disadvantage and you have advantage on Dexterity saving throws.");
  }
  if (session && typeof canReact === "function" && !canReact(session)) {
    addMod("one reaction", "Condition", null, "Reactions are currently blocked by an active condition.");
  }

  const attachMods = item => {
    item.modifiers = (modMap.get(item.id) || []).slice();
    return item;
  };
  const sortUpgrades = map => [...map.values()].sort((a, b) => {
    const ia = _BASE_ACTION_ORDER.indexOf(a.id);
    const ib = _BASE_ACTION_ORDER.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib) || a.name.localeCompare(b.name);
  });

  const bonusUpgrades = sortUpgrades(bonusUpgradeMap);
  const reactionUpgrades = sortUpgrades(reactionUpgradeMap);

  const action = actionItems.map(attachMods);
  const bonus = [
    attachMods(bonusBase[0]),
    ...bonusUpgrades.map(u => {
      const def = _baseActionDefById(u.id);
      return attachMods({ ...def, upgradedZone: "bonus", grantedBy: u.grantedBy.slice(), modifiers: [] });
    }),
    ...bonusBase.slice(1).map(attachMods)
  ];
  const reaction = [
    ...reactionBase.map(attachMods),
    ...reactionUpgrades.map(u => {
      const def = _baseActionDefById(u.id);
      return attachMods({ ...def, upgradedZone: "reaction", grantedBy: u.grantedBy.slice(), modifiers: [] });
    })
  ];

  return { action, bonus, reaction, bonusUpgrades, reactionUpgrades };
}

/* ============================================================================
   Pass 5R.69g: Pure Statblock & Companion Combat Trait Surface Routing
   Zero runtime prose regex scraping, zero hardcoded trait/monster name checks.
   Driven strictly by structured effects[] primitives.
   ============================================================================ */

const _SB_TRAIT_ALWAYS_SURFACED_TYPES = new Set([
  "saveMod", "conditionalCheckMod", "skillAbilityOverride", "passiveMod", "proficiency",
  "defense", "damageReduction", "sense",
  "acFormula", "acBonus", "speed", "initiativeMod", "sizeMod", "biologyRule",
  "abilityBonus", "abilityFloor", "abilityCapRaise", "weightMultiplier", "attunementMod",
  "actionUpgrade", "innateActiveEffect", "grantPower", "pointPoolMod"
]);

const _SB_TRAIT_SURFACED_COMBAT_TRAITS = new Set([
  "oaDisadvantage", "incomingCritReduction", "regulatedRerollMaxDamage", "noIncomingAdvantage",
  "maxDexAC", "dexCap3", "ignoreHeavyArmorStr"
]);

function classifyStatblockTrait(trait, profile = null, session = null) {
  if (!trait || typeof trait !== "object") {
    return { placement: "special", actionGrant: null, activeEffs: [], surfacedBy: [] };
  }
  const rawEffs = Array.isArray(trait.effects) ? trait.effects.filter(e => e && e.type) : [];
  const activeEffs = [];
  for (const ef of rawEffs) {
    if (typeof evaluateEffectWhen === "function" && !evaluateEffectWhen(ef.when, profile, session, { statblock: profile?.statblock, statblockEntry: trait })) {
      continue;
    }
    activeEffs.push(ef);
  }

  // 1. Route traits with an actionGrant targeting action / bonus / reaction into that column
  const activeGrant = activeEffs.find(e => e.type === "actionGrant") || null;
  const declaredGrant = activeGrant || rawEffs.find(e => e.type === "actionGrant") || null;
  const grantZone = String(declaredGrant?.zone || "").toLowerCase();
  if (declaredGrant && (grantZone === "action" || grantZone === "bonus" || grantZone === "reaction")) {
    return { placement: grantZone, actionGrant: activeGrant || declaredGrant, activeEffs, surfacedBy: ["actionGrant:" + grantZone] };
  }

  // 2. Traits with no structured effects[], recharge, or own turnTriggers stay visible in Special
  const hasRecharge = Boolean(Number(declaredGrant?.rechargeMin || trait.rechargeMin) > 0);
  const hasOwnTurnTrig = Array.isArray(trait.turnTriggers) && trait.turnTriggers.length > 0;
  if (!rawEffs.length || hasRecharge || hasOwnTurnTrig) {
    return { placement: "special", actionGrant: activeGrant, activeEffs, surfacedBy: [] };
  }

  // 3. Suppress traits whose structured effects[] are 100% surfaced on Saves, Skills, #defense, Dashboard, or .headingTrigger popovers
  const hasZeroHp = rawEffs.some(e => e.type === "zeroHpStopper");
  const hasSavePill = rawEffs.some(e => e.type === "contextualNote" && e.surface === "saves" && Boolean(e.pillLabel));
  const surfacedBy = [];
  const allSurfaced = rawEffs.every(ef => {
    if (ef.type === "zeroHpStopper") { surfacedBy.push("defense:zeroHpStopper"); return true; }
    if (ef.type === "resourcePool") {
      if (hasZeroHp) { surfacedBy.push("resources:zeroHpStopper"); return true; }
      return false;
    }
    if (_SB_TRAIT_ALWAYS_SURFACED_TYPES.has(ef.type)) {
      surfacedBy.push(ef.type);
      return true;
    }
    if (ef.type === "hpMod") {
      if (!(ef.turnTriggers && ef.turnTriggers.length) && !ef.healingMod && !ef.tempHPFormula) {
        surfacedBy.push("dashboard:hpMod");
        return true;
      }
      return false;
    }
    if (ef.type === "conditionImmunity") {
      if (ef.mode !== "advantage") { surfacedBy.push("defense:conditionImmunity"); return true; }
      return false;
    }
    if (ef.type === "conditionRule") {
      if (ef.mode === "immunity") { surfacedBy.push("defense:conditionRule"); return true; }
      return false;
    }
    if (ef.type === "combatTrait") {
      if (_SB_TRAIT_SURFACED_COMBAT_TRAITS.has(ef.kind)) { surfacedBy.push("defense:" + ef.kind); return true; }
      return false;
    }
    if (ef.type === "rerollRule") {
      if (ef.pillLabel && (ef.scope === "save" || ef.scope === "skill" || ef.scope === "d20")) {
        surfacedBy.push("situational:rerollRule");
        return true;
      }
      return false;
    }
    if (ef.type === "contextualNote") {
      if (ef.surface === "saves") { surfacedBy.push("saves:contextualNote"); return true; }
      if (ef.surface === "defenses" && (Boolean(ef.pillLabel) || hasSavePill)) {
        surfacedBy.push("defense:contextualNote");
        return true;
      }
      return false;
    }
    return false;
  });

  if (allSurfaced) {
    return { placement: "suppressed", actionGrant: null, activeEffs, surfacedBy };
  }
  return { placement: "special", actionGrant: activeGrant, activeEffs, surfacedBy: [] };
}

function formatStatblockTraitSummary(trait, profile = null, session = null) {
  if (!trait || typeof trait !== "object") return "";
  const interp = s => {
    const str = String(s || "").trim();
    if (!str) return "";
    return typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(str, profile, session) : str;
  };
  const effs = Array.isArray(trait.effects) ? trait.effects.filter(e => e && e.type) : [];
  const ag = effs.find(e => e.type === "actionGrant" && e.summary);
  if (ag) return interp(ag.summary);
  const cn = effs.find(e => e.type === "contextualNote" && e.text);
  if (cn) return interp(cn.text);
  const hp = effs.find(e => e.type === "hpMod" && (e.healingMod || e.note));
  if (hp) return interp(hp.healingMod || hp.note);
  const ct = effs.find(e => e.type === "combatTrait" && e.note);
  if (ct) return interp(ct.note);
  const rr = effs.find(e => e.type === "rerollRule" && (e.note || e.pillLabel));
  if (rr) return interp(rr.note || rr.pillLabel);
  const clean = String(trait.text || "").replace(/\*+/g, "").trim();
  if (clean.length <= 160) return clean;
  const cut = clean.slice(0, 157);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut) + "…";
}
