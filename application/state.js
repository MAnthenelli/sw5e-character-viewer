const SW5E_APP_VERSION = "v646";
const storageKey = "sw5e-character-viewer:v1";
const historyLimit = 30;
const SAVE_DEBOUNCE_MS = 180;
let storageIssue = "";

function _deepEqual(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") {
    return Number.isNaN(a) && Number.isNaN(b);
  }
  const aArr = Array.isArray(a);
  if (aArr !== Array.isArray(b)) return false;
  if (aArr) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!_deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (let i = 0; i < aKeys.length; i++) {
    const k = aKeys[i];
    if (!Object.prototype.hasOwnProperty.call(b, k) || !_deepEqual(a[k], b[k])) return false;
  }
  return true;
}

const COMBAT_HP_KEYS = Object.freeze(new Set(["hp", "temp", "tempSource", "death"]));
const COMBAT_MANA_ONLY_KEYS = Object.freeze(new Set([
  "forceUsed", "techUsed", "tempForce", "tempTech", "tempForcePoints", "tempTechPoints",
  "highLevelCasting", "hitDice", "hitDiceByDie"
]));
const COMBAT_ACTION_RESOURCE_KEYS = Object.freeze(new Set([
  "spent", "focusUsed", "superiorityUsed", "statblockState"
]));
const COMBAT_EFFECT_KEYS = Object.freeze(new Set([
  "effects", "concentration", "concentration2", "rage", "reckless"
]));
const COMBAT_PARTIAL_SESSION_KEYS = Object.freeze(new Set([
  ...COMBAT_HP_KEYS,
  ...COMBAT_MANA_ONLY_KEYS,
  ...COMBAT_ACTION_RESOURCE_KEYS,
  ...COMBAT_EFFECT_KEYS,
  "inspiration",
  "_lastConcentrationPrompt"
]));
const AUDIT_EXEMPT_SESSION_KEYS = Object.freeze(new Set([
  ...COMBAT_PARTIAL_SESSION_KEYS,
  "exhaustion",
  "reactionUsed",
  "notes",
  "credits",
  "ammo",
  "faction",
  "customPalette",
  "factionSymbol",
  "factionSymbolLayout",
  "uiDecorators",
  "portrait",
  "companions",
  "encumbranceMode",
  "consumeGear",
  "combatTab"
]));
const _SKILL_AFFECTING_EFFECT_TYPES = Object.freeze(new Set([
  "abilityBonus", "abilityFloor", "abilityCapRaise", "proficiency",
  "skillAbilityOverride", "conditionalCheckMod", "rollFloor", "rerollRule", "passiveMod"
]));
const _ACTION_AFFECTING_EFFECT_TYPES = Object.freeze(new Set([
  "actionGrant", "actionUpgrade", "attackDamageMod", "critMod", "weaponRule",
  "castingMod", "castingModifier", "castingRestriction", "combatOptionGrant"
]));

function _actorHasTempHpGatedEffects(profile, session) {
  if (!profile || !session || typeof collectCharacterEffects !== "function") return false;
  const probeWithTemp = { ...session, temp: Math.max(1, Number(session.temp) || 1) };
  const probeNoTemp = { ...session, temp: 0 };
  const run = () => {
    const a = collectCharacterEffects(profile, probeWithTemp);
    const b = collectCharacterEffects(profile, probeNoTemp);
    return a.length !== b.length;
  };
  return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}

function _actorHasZeroHpStopperMatchingChange(profile, prevSess, nextSess, changedKeys) {
  if (!profile || !nextSess || typeof collectCharacterEffects !== "function") return false;
  const run = () => {
    const effs = collectCharacterEffects(profile, nextSess);
    const stoppers = effs.filter(e => e && e.type === "zeroHpStopper");
    if (!stoppers.length) return false;
    for (const st of stoppers) {
      if (st.resourceId && changedKeys.has("spent")) {
        const pVal = Number(prevSess?.spent?.[st.resourceId]) || 0;
        const nVal = Number(nextSess?.spent?.[st.resourceId]) || 0;
        if (pVal !== nVal) return true;
      }
      if (st.pointPool === "force" && (changedKeys.has("forceUsed") || changedKeys.has("tempForce") || changedKeys.has("tempForcePoints"))) return true;
      if (st.pointPool === "tech" && (changedKeys.has("techUsed") || changedKeys.has("tempTech") || changedKeys.has("tempTechPoints"))) return true;
      if (st.pointPool === "focus" && (changedKeys.has("focusUsed") || changedKeys.has("spent"))) return true;
    }
    return false;
  };
  return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}

function _actorHasActionAffordabilityBoundaryCrossing(profile, prevSess, nextSess, changedKeys) {
  if (!profile || !prevSess || !nextSess || typeof collectCharacterEffects !== "function") return false;
  const touchedForce = changedKeys.has("forceUsed") || changedKeys.has("tempForce") || changedKeys.has("tempForcePoints");
  const touchedTech = changedKeys.has("techUsed") || changedKeys.has("tempTech") || changedKeys.has("tempTechPoints");
  const touchedHitDice = changedKeys.has("hitDice") || changedKeys.has("hitDiceByDie");
  if (!touchedForce && !touchedTech && !touchedHitDice) return false;
  const run = () => {
    const effs = collectCharacterEffects(profile, nextSess);
    const grants = effs.filter(e => e && e.type === "actionGrant");
    if (!grants.length) return false;
    if (touchedHitDice) {
      const prevHd = (Number(prevSess.hitDice) || 0) > 0;
      const nextHd = (Number(nextSess.hitDice) || 0) > 0;
      if (prevHd !== nextHd && grants.some(g => g.effect === "spendHitDie" || g.effect === "spendHitDieClear")) {
        return true;
      }
    }
    if ((touchedForce || touchedTech) && typeof castingStats === "function") {
      const prevCast = castingStats(profile, prevSess);
      const nextCast = castingStats(profile, nextSess);
      for (const ag of grants) {
        const pool = ag.cost && typeof ag.cost === "object" ? String(ag.cost.pool || "").toLowerCase() : "";
        const amt = ag.cost && typeof ag.cost === "object" ? (Number(ag.cost.amount) || 0) : 0;
        if (amt <= 0) continue;
        if (pool === "force" && touchedForce) {
          if (((prevCast.forceTotalRemaining || 0) < amt) !== ((nextCast.forceTotalRemaining || 0) < amt)) return true;
        } else if (pool === "tech" && touchedTech) {
          if (((prevCast.techTotalRemaining || 0) < amt) !== ((nextCast.techTotalRemaining || 0) < amt)) return true;
        }
      }
    }
    return false;
  };
  return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}

function _skillsStateSignature(profile, session) {
  const run = () => {
    const scores = typeof effectiveScores === "function" ? effectiveScores(profile, session) : null;
    const c = typeof conditionState === "function" ? conditionState(session, profile) : null;
    const effMods = typeof activeEffectModifiers === "function" ? activeEffectModifiers(profile, session) : null;
    const broad = typeof resolveBroadSkillModifiers === "function" ? resolveBroadSkillModifiers(profile, session) : [];
    const effs = typeof collectCharacterEffects === "function"
      ? collectCharacterEffects(profile, session).filter(e =>
          e && (_SKILL_AFFECTING_EFFECT_TYPES.has(e.type) || (e.type === "contextualNote" && e.surface === "skills"))
        )
      : [];
    return JSON.stringify({
      scores,
      cond: c ? {
        poisoned: Boolean(c.poisoned),
        frightened: Boolean(c.frightened),
        blinded: Boolean(c.blinded),
        deafened: Boolean(c.deafened),
        shocked: Boolean(c.shocked),
        incapacitated: Boolean(c.incapacitated),
        paralyzed: Boolean(c.paralyzed),
        petrified: Boolean(c.petrified),
        stunned: Boolean(c.stunned),
        unconscious: Boolean(c.unconscious),
        dead: Boolean(c.dead),
        exhaustion: Number(c.exhaustion) || 0,
        rage: Boolean(session?.rage)
      } : null,
      effMods: effMods ? {
        checkAdv: effMods.checkAdv || "",
        checkDisadv: effMods.checkDisadv || "",
        checkBonus: effMods.checkBonus || "",
        skillMods: effMods.skillMods || null
      } : null,
      broad: broad.map(b => b.label + "|" + b.appliesTo + "|" + b.detail),
      effs: effs.map(e => [e.type, e.skill || e.ability || "", e.mode || "", e.value ?? "", e.minRoll ?? "", e.condition || "", e.title || "", e.text || ""])
    });
  };
  return typeof withEffectCache === "function" ? withEffectCache(run) : run();
}

function _actionsStateAffectedByEffectChange(prevChar, nextChar, changedKeys) {
  if (changedKeys.has("rage") || changedKeys.has("reckless")) return true;
  const pProf = prevChar.profile, pSess = prevChar.session;
  const nProf = nextChar.profile, nSess = nextChar.session;
  const runPrev = () => ({
    canAct: typeof canAct === "function" ? canAct(pSess, pProf) : true,
    canReact: typeof canReact === "function" ? canReact(pSess, pProf) : true,
    cond: typeof conditionState === "function" ? conditionState(pSess, pProf) : null,
    effMods: typeof activeEffectModifiers === "function" ? activeEffectModifiers(pProf, pSess) : null,
    effs: typeof collectCharacterEffects === "function" ? collectCharacterEffects(pProf, pSess) : []
  });
  const runNext = () => ({
    canAct: typeof canAct === "function" ? canAct(nSess, nProf) : true,
    canReact: typeof canReact === "function" ? canReact(nSess, nProf) : true,
    cond: typeof conditionState === "function" ? conditionState(nSess, nProf) : null,
    effMods: typeof activeEffectModifiers === "function" ? activeEffectModifiers(nProf, nSess) : null,
    effs: typeof collectCharacterEffects === "function" ? collectCharacterEffects(nProf, nSess) : []
  });
  const a = typeof withEffectCache === "function" ? withEffectCache(runPrev) : runPrev();
  const b = typeof withEffectCache === "function" ? withEffectCache(runNext) : runNext();
  if (a.canAct !== b.canAct || a.canReact !== b.canReact) return true;
  if (a.cond && b.cond) {
    const actionCondKeys = ["blinded", "invisible", "poisoned", "prone", "restrained", "frightened", "stunned", "paralyzed", "petrified", "unconscious", "incapacitated", "shocked", "weakened", "dead"];
    for (const k of actionCondKeys) {
      if (Boolean(a.cond[k]) !== Boolean(b.cond[k])) return true;
    }
  }
  const atkSig = m => m ? JSON.stringify({
    atkAdv: m.attackAdv, atkDisadv: m.attackDisadv, atkBonus: m.attackBonus,
    dmgBonus: m.damageBonus, dmgDice: m.damageDice, critMin: m.critMin,
    castDc: m.castDcBonus, castAtk: m.castAttackBonus
  }) : "";
  if (atkSig(a.effMods) !== atkSig(b.effMods)) return true;

  // Check if any action-relevant primitive changed between prev & next
  const actionProj = list => list
    .filter(e => e && (_ACTION_AFFECTING_EFFECT_TYPES.has(e.type) || (e.type === "contextualNote" && (e.surface === "attacks" || String(e.surface || "").startsWith("combat.")))))
    .map(e => [e.type, e.name || "", e.option || "", e.zone || "", e.summary || "", e.attackBonus ?? "", e.damageBonus ?? "", e.extraDice || "", e.critMin ?? "", e.toggleEffect?.name || ""]);
  if (!_deepEqual(actionProj(a.effs), actionProj(b.effs))) return true;

  // Check if any toggled or mutated session.effects / concentration entry affects #action-economy
  const norm = typeof normalizeName === "function" ? normalizeName : s => String(s || "").trim().toLowerCase();
  const prevEffArr = Array.isArray(pSess.effects) ? pSess.effects : [];
  const nextEffArr = Array.isArray(nSess.effects) ? nSess.effects : [];
  const prevNames = new Set(prevEffArr.map(e => norm(e?.name)));
  const nextNames = new Set(nextEffArr.map(e => norm(e?.name)));
  const toggledNames = new Set();
  for (const nm of prevNames) if (nm && !nextNames.has(nm)) toggledNames.add(nm);
  for (const nm of nextNames) if (nm && !prevNames.has(nm)) toggledNames.add(nm);

  // Detect same-name effect mutations (e.g., selfOrAllies targetScope flip, pickNonProfSave choice change, charges/surgeActive)
  const mutatedNames = new Set();
  const effMetaSig = e => JSON.stringify([e?.choice || "", e?.targetScope || "", e?.auraRadius || "", e?.charges ?? "", Boolean(e?.surgeActive)]);
  const prevByName = new Map();
  for (const e of prevEffArr) {
    const nm = norm(e?.name);
    if (!nm) continue;
    if (!prevByName.has(nm)) prevByName.set(nm, []);
    prevByName.get(nm).push(effMetaSig(e));
  }
  const nextByName = new Map();
  for (const e of nextEffArr) {
    const nm = norm(e?.name);
    if (!nm) continue;
    if (!nextByName.has(nm)) nextByName.set(nm, []);
    nextByName.get(nm).push(effMetaSig(e));
  }
  for (const [nm, sigs] of prevByName.entries()) {
    if (nextByName.has(nm) && !_deepEqual(sigs, nextByName.get(nm))) mutatedNames.add(nm);
  }

  // Check concentration / concentration2 changes even when session.effects names did not change
  const concChanged = norm(pSess.concentration) !== norm(nSess.concentration) ||
    norm(pSess.concentration2) !== norm(nSess.concentration2);
  const changedEffectNames = new Set([...toggledNames, ...mutatedNames]);
  if (!concChanged && !changedEffectNames.size) return false;
  for (const e of [...(pSess.effects || []), ...(nSess.effects || [])]) {
    const en = norm(e?.name);
    if (!en || !changedEffectNames.has(en)) continue;
    const sk = String(e?.source?.kind || "");
    if (sk === "fightingStyle" || sk === "fightingMastery") return true;
    const sn = norm(e?.source?.name);
    if (sn) changedEffectNames.add(sn);
  }

  const allActionGrants = [
    ...a.effs,
    ...b.effs,
    ...(typeof collectUnavailableConditionalActionGrants === "function"
      ? [
          ...(typeof withEffectCache === "function" ? withEffectCache(() => collectUnavailableConditionalActionGrants(pProf, pSess)) : collectUnavailableConditionalActionGrants(pProf, pSess)),
          ...(typeof withEffectCache === "function" ? withEffectCache(() => collectUnavailableConditionalActionGrants(nProf, nSess)) : collectUnavailableConditionalActionGrants(nProf, nSess))
        ]
      : [])
  ].filter(e => e && e.type === "actionGrant");

  if (concChanged) {
    for (const ag of allActionGrants) {
      if (ag.requiresState === "concentrating" || ag.requiresState === "concentratingForce" ||
          ag.when?.state === "concentrating" || ag.when?.state === "concentratingForce") return true;
    }
  }
  if (changedEffectNames.size) {
    for (const ag of allActionGrants) {
      const agNames = [
        ag.toggleEffect?.name,
        ...(Array.isArray(ag.toggleEffect?.aliases) ? ag.toggleEffect.aliases : []),
        typeof ag.activeEffect === "string" ? ag.activeEffect : ag.activeEffect?.name,
        ag.name,
        ag.source?.name
      ].map(norm).filter(Boolean);
      if (agNames.some(nm => changedEffectNames.has(nm))) return true;
      const wList = [
        ...(Array.isArray(ag.when?.activeEffect) ? ag.when.activeEffect : (ag.when?.activeEffect ? [ag.when.activeEffect] : [])),
        ...(Array.isArray(ag.when?.notActiveEffect) ? ag.when.notActiveEffect : (ag.when?.notActiveEffect ? [ag.when.notActiveEffect] : []))
      ].map(norm).filter(Boolean);
      if (wList.some(nm => toggledNames.has(nm))) return true;
      if (Array.isArray(ag.clearConditions) && ag.clearConditions.some(c => toggledNames.has(norm(c)))) return true;
    }
  }
  return false;
}

function classifyRenderScope(prevChar, nextChar) {
  if (!prevChar || !nextChar || !prevChar.profile || !nextChar.profile) return { full: true };
  if (prevChar.profile.id !== nextChar.profile.id || !_deepEqual(prevChar.profile, nextChar.profile)) {
    return { full: true };
  }
  const prevSess = prevChar.session || {};
  const nextSess = nextChar.session || {};
  const changedKeys = new Set();
  const allKeys = new Set([...Object.keys(prevSess), ...Object.keys(nextSess)]);
  for (const k of allKeys) {
    if (!_deepEqual(prevSess[k], nextSess[k])) changedKeys.add(k);
  }
  if (!changedKeys.size) {
    return { full: false, healthOnly: false, health: false, deathPips: false, effects: false, actions: false, resources: false, skills: false, binder: false, companions: false };
  }
  for (const k of changedKeys) {
    if (!COMBAT_PARTIAL_SESSION_KEYS.has(k)) return { full: true };
  }

  const scope = {
    full: false,
    healthOnly: false,
    health: false,
    deathPips: false,
    effects: false,
    actions: false,
    resources: false,
    skills: false,
    binder: false,
    companions: false
  };

  let touchedHp = false;
  let touchedManaOnly = false;
  let touchedActionRes = false;
  let touchedEffects = false;

  for (const k of changedKeys) {
    if (COMBAT_HP_KEYS.has(k)) touchedHp = true;
    else if (COMBAT_MANA_ONLY_KEYS.has(k)) touchedManaOnly = true;
    else if (COMBAT_ACTION_RESOURCE_KEYS.has(k)) touchedActionRes = true;
    else if (COMBAT_EFFECT_KEYS.has(k)) touchedEffects = true;
    else if (k === "inspiration") scope.health = true;
  }

  if (touchedHp) {
    const crossedZeroHp = (Number(prevSess.hp) > 0) !== (Number(nextSess.hp) > 0);
    const crossedDead = ((Number(prevSess.death?.failures) || 0) >= 3) !== ((Number(nextSess.death?.failures) || 0) >= 3);
    const crossedTempHp = (Number(prevSess.temp) > 0) !== (Number(nextSess.temp) > 0);
    if (crossedZeroHp || crossedDead) {
      scope.effects = true;
      scope.health = true;
      scope.actions = true;
      scope.resources = true;
      scope.skills = true;
    } else if (crossedTempHp && _actorHasTempHpGatedEffects(nextChar.profile, nextSess)) {
      scope.effects = true;
      scope.health = true;
      scope.actions = true;
      scope.skills = true;
    } else {
      scope.healthOnly = true;
      if (changedKeys.has("death")) scope.deathPips = true;
    }
  }

  if (touchedManaOnly || touchedActionRes) {
    scope.resources = true;
    if (touchedActionRes) scope.actions = true;
    if (!scope.actions && touchedManaOnly && _actorHasActionAffordabilityBoundaryCrossing(nextChar.profile, prevSess, nextSess, changedKeys)) {
      scope.actions = true;
    }
    if (changedKeys.has("statblockState") && nextChar.profile.isStatblock) {
      scope.binder = true;
    }
    if (_actorHasZeroHpStopperMatchingChange(nextChar.profile, prevSess, nextSess, changedKeys)) {
      scope.health = true;
    }
  }

  if (touchedEffects) {
    scope.effects = true;
    scope.health = true;
    const prevEffs = Array.isArray(prevSess.effects) ? prevSess.effects : [];
    const nextEffs = Array.isArray(nextSess.effects) ? nextSess.effects : [];
    const hasChargeEffectChange = prevEffs.some(e => e && (e.chargesMax || e.perTurnCharges)) !== nextEffs.some(e => e && (e.chargesMax || e.perTurnCharges)) ||
      prevEffs.some((e, i) => (e?.chargesMax || e?.perTurnCharges) && !_deepEqual(e, nextEffs[i])) ||
      nextEffs.some(e => (e?.chargesMax || e?.perTurnCharges) && !prevEffs.some(p => _deepEqual(p, e)));
    if (hasChargeEffectChange) { scope.resources = true; scope.actions = true; }
    if (typeof collectCharacterEffects === "function") {
      const prevCol = typeof withEffectCache === "function"
        ? withEffectCache(() => collectCharacterEffects(prevChar.profile, prevSess))
        : collectCharacterEffects(prevChar.profile, prevSess);
      const nextCol = typeof withEffectCache === "function"
        ? withEffectCache(() => collectCharacterEffects(nextChar.profile, nextSess))
        : collectCharacterEffects(nextChar.profile, nextSess);
      const combatOptProj = list => list
        .filter(e => e && e.type === "combatOptionGrant")
        .map(e => [e.kind || "", e.option || "", Boolean(e.temporary), e.count ?? "", e.superiorityDice ?? "", e.ifAlreadyHaveDice ?? ""]);
      if (!_deepEqual(combatOptProj(prevCol), combatOptProj(nextCol))) {
        scope.binder = true;
        scope.actions = true;
      }
      if (!scope.resources) {
        const resProj = list => list
          .filter(e => e && (
            e.type === "resourcePool" ||
            e.type === "pointPoolMod" ||
            (e.type === "combatOptionGrant" && (e.superiorityDice !== undefined || e.ifAlreadyHaveDice !== undefined || e.dieScaling))
          ))
          .map(e => [e.type, e.id || "", e.name || "", e.max ?? "", e.die || "", e.pool || "", e.maxBonus ?? "", e.superiorityDice ?? "", e.ifAlreadyHaveDice ?? "", e.dieScaling || ""]);
        if (!_deepEqual(resProj(prevCol), resProj(nextCol))) {
          scope.resources = true;
        }
      }
    }
    if (!scope.skills && _skillsStateSignature(prevChar.profile, prevSess) !== _skillsStateSignature(nextChar.profile, nextSess)) {
      scope.skills = true;
    }
    if (!scope.actions && _actionsStateAffectedByEffectChange(prevChar, nextChar, changedKeys)) {
      scope.actions = true;
    }
  }

  if (scope.health) scope.healthOnly = false;
  if (scope.resources) scope.deathPips = false;
  return scope;
}

function _didBuildOrInventoryChange(prevChar, nextChar) {
  if (!prevChar || !nextChar) return true;
  if (!_deepEqual(prevChar.profile, nextChar.profile)) return true;
  const prevSess = prevChar.session || {};
  const nextSess = nextChar.session || {};
  const keys = new Set([...Object.keys(prevSess), ...Object.keys(nextSess)]);
  for (const k of keys) {
    if (AUDIT_EXEMPT_SESSION_KEYS.has(k)) continue;
    if (!_deepEqual(prevSess[k], nextSess[k])) return true;
  }
  return false;
}

function _diffPlainObject(baseObj, targetObj) {
  const base = _isPlainSessionObj(baseObj) ? baseObj : {};
  const target = _isPlainSessionObj(targetObj) ? targetObj : {};
  const set = {};
  const del = [];
  for (const k of Object.keys(target)) {
    if (!Object.prototype.hasOwnProperty.call(base, k) || !_deepEqual(base[k], target[k])) {
      set[k] = target[k];
    }
  }
  for (const k of Object.keys(base)) {
    if (!Object.prototype.hasOwnProperty.call(target, k)) {
      del.push(k);
    }
  }
  return { set, del };
}

function _compactHistoryForStorage(hist, activeChar) {
  if (!Array.isArray(hist) || !hist.length) return [];
  const out = new Array(hist.length);
  let refChar = activeChar && activeChar.profile && activeChar.session ? activeChar : null;
  for (let i = hist.length - 1; i >= 0; i--) {
    const entry = hist[i];
    if (!entry || typeof entry !== "object") {
      out[i] = entry;
      continue;
    }
    if (entry.slotUndo || !entry.character || !entry.character.profile || !entry.character.session || !refChar) {
      out[i] = entry;
      refChar = entry.character && entry.character.profile && entry.character.session ? entry.character : null;
      continue;
    }
    const prev = entry.character;
    const sDiff = _diffPlainObject(refChar.session, prev.session);
    const sameProfile = _deepEqual(refChar.profile, prev.profile);
    const compactEntry = {
      label: entry.label || "",
      compact: sameProfile ? 1 : 2,
      sSet: sDiff.set
    };
    if (sDiff.del.length) compactEntry.sDel = sDiff.del;
    if (!sameProfile) {
      const pDiff = _diffPlainObject(refChar.profile, prev.profile);
      compactEntry.pSet = pDiff.set;
      if (pDiff.del.length) compactEntry.pDel = pDiff.del;
    }
    if (typeof entry.previousTheme === "string") compactEntry.previousTheme = entry.previousTheme;
    if (typeof entry.previousLight === "boolean") compactEntry.previousLight = entry.previousLight;
    out[i] = compactEntry;
    refChar = prev;
  }
  return out;
}

function _expandHistoryFromStorage(rawHist, activeChar) {
  if (!Array.isArray(rawHist) || !rawHist.length) return [];
  const out = new Array(rawHist.length);
  let refChar = activeChar && activeChar.profile && activeChar.session ? activeChar : null;
  for (let i = rawHist.length - 1; i >= 0; i--) {
    const entry = rawHist[i];
    if (!entry || typeof entry !== "object") continue;
    if (entry.slotUndo) {
      out[i] = entry;
      refChar = entry.slotUndo.previousCharacter && entry.slotUndo.previousCharacter.profile && entry.slotUndo.previousCharacter.session
        ? entry.slotUndo.previousCharacter
        : null;
      continue;
    }
    if (entry.compact === 1 || entry.compact === 2) {
      if (!refChar || !refChar.profile || !refChar.session) continue;
      const reconstructed = structuredClone(refChar);
      if (entry.compact === 2) {
        if (Array.isArray(entry.pDel)) {
          for (const k of entry.pDel) delete reconstructed.profile[k];
        }
        if (_isPlainSessionObj(entry.pSet)) {
          for (const [k, v] of Object.entries(entry.pSet)) {
            reconstructed.profile[k] = structuredClone(v);
          }
        }
      }
      if (Array.isArray(entry.sDel)) {
        for (const k of entry.sDel) delete reconstructed.session[k];
      }
      if (_isPlainSessionObj(entry.sSet)) {
        for (const [k, v] of Object.entries(entry.sSet)) {
          reconstructed.session[k] = structuredClone(v);
        }
      }
      const expanded = { label: entry.label || "", character: reconstructed };
      if (typeof entry.previousTheme === "string") expanded.previousTheme = entry.previousTheme;
      if (typeof entry.previousLight === "boolean") expanded.previousLight = entry.previousLight;
      out[i] = expanded;
      refChar = reconstructed;
      continue;
    }
    out[i] = entry;
    refChar = entry.character && entry.character.profile && entry.character.session ? entry.character : null;
  }
  return out.filter(Boolean);
}

const _isPlainSessionObj = v => Boolean(v && typeof v === "object" && !Array.isArray(v));
const _isFiniteNum = v => typeof v === "number" && Number.isFinite(v);

const DEFAULT_BASE_THEME = "starfield";
const DEFAULT_ABILITY_DISPLAY_MODE = "mod-first";
const ABILITY_DISPLAY_MODES = Object.freeze(["mod-first", "score-first"]);
const DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS = true;
const DEFAULT_ALIGNMENT_FORCE_COLOR = true;
const DEFAULT_SHEET_WIDTH = "standard";
const SHEET_WIDTH_PRESETS = Object.freeze([
  Object.freeze({ id: "compact", label: "Compact", maxWidth: "980px", summary: "Narrower 980px reading column for focused play" }),
  Object.freeze({ id: "standard", label: "Standard", maxWidth: "1190px", summary: "Balanced 1190px layout (default)" }),
  Object.freeze({ id: "wide", label: "Wide", maxWidth: "1440px", summary: "Roomier 1440px canvas for wide desktop monitors" }),
  Object.freeze({ id: "full", label: "Full", maxWidth: "100%", summary: "Edge-to-edge desktop width with minimal side margins" })
]);
const _SHEET_WIDTH_MAP = new Map(SHEET_WIDTH_PRESETS.map(p => [p.id, p]));
const DEFAULT_ENCUMBRANCE_MODE = "standard";
const DEFAULT_FACTION_SYMBOL = "match";
const SW5E_SYMBOL_POSITIONS = Object.freeze([
  Object.freeze({ id: "top-left", label: "Top left" }),
  Object.freeze({ id: "top-right", label: "Top right" }),
  Object.freeze({ id: "center", label: "Center" }),
  Object.freeze({ id: "bottom-left", label: "Bottom left" }),
  Object.freeze({ id: "bottom-right", label: "Bottom right" })
]);
const SW5E_SYMBOL_SIZES = Object.freeze([
  Object.freeze({ id: "sm", label: "Small", desktopPx: 96, mobilePx: 64 }),
  Object.freeze({ id: "md", label: "Medium", desktopPx: 144, mobilePx: 92 }),
  Object.freeze({ id: "lg", label: "Large", desktopPx: 200, mobilePx: 124 }),
  Object.freeze({ id: "xl", label: "Extra Large", desktopPx: 260, mobilePx: 156 })
]);
const _SYMBOL_POSITION_SET = new Set(SW5E_SYMBOL_POSITIONS.map(p => p.id));
const _SYMBOL_SIZE_SET = new Set(SW5E_SYMBOL_SIZES.map(s => s.id));
const DEFAULT_FACTION_SYMBOL_LAYOUT = Object.freeze({ position: "top-right", size: "md" });
const ENCUMBRANCE_MODES = Object.freeze(["standard", "variant"]);

const BASE_THEMES = Object.freeze([
  Object.freeze({ id: "dark", label: "Dark", summary: "Clean high-contrast dark slate", ready: true }),
  Object.freeze({ id: "light", label: "Light", summary: "Clean high-contrast daylight paper", ready: true }),
  Object.freeze({ id: "starfield", label: "Default", summary: "Deep-space starfield & translucent panels", ready: true }),
  Object.freeze({ id: "holopad", label: "Holopad", summary: "Chamfered datapad & holotable coordinate grid", ready: true }),
  Object.freeze({ id: "ship-hud", label: "Ship HUD", summary: "Tactical cockpit wireframe display & targeting reticles", ready: true })
]);

const FACTION_SKINS = Object.freeze([
  Object.freeze({ id: "", label: "None (Default)", summary: "No faction skin overlay", crestUrl: "", swatches: Object.freeze({ dark: Object.freeze(["#141c23", "#76c1f8", "#eab95c"]), light: Object.freeze(["#ffffff", "#0c5f96", "#8a5e00"]) }), ready: true }),
  Object.freeze({ id: "old-republic", label: "Old Republic", summary: "Deep Coruscant navy, holo-blue & Senate gold", crestUrl: "assets/factions/old-republic.svg", swatches: Object.freeze({ dark: Object.freeze(["#0f1a2e", "#7ac7ff", "#ecc066"]), light: Object.freeze(["#fafcff", "#0b5a96", "#8f630c"]) }), ready: true }),
  Object.freeze({ id: "galactic-republic", label: "Galactic Republic", summary: "Titanium slate, armor steel & Clone crimson", crestUrl: "assets/factions/galactic-republic.svg", swatches: Object.freeze({ dark: Object.freeze(["#161b22", "#76c4ff", "#c62e38"]), light: Object.freeze(["#fcfdff", "#0d5898", "#ac202a"]) }), ready: true }),
  Object.freeze({ id: "sith-empire", label: "Sith Empire", summary: "Cold obsidian-gunmetal, Imperial red & steel-white", crestUrl: "assets/factions/sith-empire.svg", swatches: Object.freeze({ dark: Object.freeze(["#101217", "#92ccf8", "#d62630"]), light: Object.freeze(["#f9fafc", "#0e5492", "#b01822"]) }), ready: true }),
  Object.freeze({ id: "jedi-order", label: "Jedi Order", summary: "Calm temple slate, parchment-gold & saber cyan/emerald", crestUrl: "assets/factions/jedi-order.svg", swatches: Object.freeze({ dark: Object.freeze(["#151b21", "#6ed6e8", "#daba72"]), light: Object.freeze(["#fcfbf7", "#0b667a", "#9a721c"]) }), ready: true }),
  Object.freeze({ id: "sith", label: "Sith", summary: "Deep obsidian, Sith crimson & ember gold", crestUrl: "assets/factions/sith.svg", swatches: Object.freeze({ dark: Object.freeze(["#140c0f", "#ff8680", "#d82430"]), light: Object.freeze(["#fdfaf9", "#a21822", "#845208"]) }), ready: true }),
  Object.freeze({ id: "mandalorian", label: "Mandalorian", summary: "Brushed beskar gunmetal, tarnished silver & forge-orange/sage-teal", crestUrl: "assets/factions/mandalorian.svg", swatches: Object.freeze({ dark: Object.freeze(["#171b1f", "#6ecac0", "#ec8436"]), light: Object.freeze(["#f6f8f9", "#126c66", "#9c480a"]) }), ready: true }),
  Object.freeze({ id: "bounty-hunter", label: "Bounty Hunter / Guild", summary: "Weathered olive-charcoal, amber-ochre & rust with chain-code strip", crestUrl: "assets/factions/bounty-hunter-house-benelex.svg", aurebeshDecode: true, swatches: Object.freeze({ dark: Object.freeze(["#171a15", "#e8b858", "#e0a844"]), light: Object.freeze(["#f8f7f2", "#804e08", "#923e0e"]) }), ready: true }),
  Object.freeze({ id: "hutt-cartel", label: "Hutt Cartel", summary: "Smoky plum-charcoal, tarnished gold & cantina-jade with credit-chip pips", crestUrl: "assets/factions/hutt-cartel.svg", swatches: Object.freeze({ dark: Object.freeze(["#1a121c", "#68d6b2", "#cea856"]), light: Object.freeze(["#faf6f8", "#106c56", "#84560c"]) }), ready: true }),
  Object.freeze({ id: "galactic-empire", label: "Galactic Empire", summary: "Imperial gunmetal, crisp crimson & stark military corners with rank-plaque pips", crestUrl: "assets/factions/galactic-empire.svg", swatches: Object.freeze({ dark: Object.freeze(["#14171c", "#78c6fa", "#d0242e"]), light: Object.freeze(["#f8fafc", "#105c96", "#86560a"]) }), ready: true }),
  Object.freeze({ id: "rebel-alliance", label: "Rebel Alliance", summary: "Olive-charcoal, flightsuit orange & field-stencil corners with domino pips", crestUrl: "assets/factions/rebel-alliance.svg", swatches: Object.freeze({ dark: Object.freeze(["#161b16", "#7cc8f8", "#e86c2a"]), light: Object.freeze(["#f9f9f4", "#0e5e94", "#865408"]) }), ready: true }),
  Object.freeze({ id: "cis", label: "Confederacy of Independent Systems", summary: "Navy-slate, droid-console cyan & amber with angled separatist corners and 60° hex pips", crestUrl: "assets/factions/cis.svg", swatches: Object.freeze({ dark: Object.freeze(["#0f1724", "#5ed4f6", "#4acef2"]), light: Object.freeze(["#f6fafe", "#08608a", "#8a5204"]) }), ready: true }),
  Object.freeze({ id: "new-republic", label: "New Republic", summary: "Midnight-navy, cobalt & gold with diplomatic corners and command-dot pips", crestUrl: "assets/factions/new-republic.svg", swatches: Object.freeze({ dark: Object.freeze(["#0d1528", "#76b2ff", "#5698f8"]), light: Object.freeze(["#f7faff", "#144ea6", "#865606"]) }), ready: true }),
  Object.freeze({ id: "first-order", label: "First Order", summary: "Obsidian, crimson & chrome with razor-edged corners and cuff-bar pips", crestUrl: "assets/factions/first-order.svg", swatches: Object.freeze({ dark: Object.freeze(["#0e0f13", "#86c4fc", "#e01e2c"]), light: Object.freeze(["#fafbfd", "#124e98", "#885604"]) }), ready: true }),
  Object.freeze({ id: "resistance", label: "Resistance", summary: "Weathered olive, burnt orange & patchwork-bracket corners with field-cell pips", crestUrl: "assets/factions/resistance.svg", swatches: Object.freeze({ dark: Object.freeze(["#1a1a13", "#7ecaf6", "#de5c22"]), light: Object.freeze(["#fbf9f2", "#105c92", "#865206"]) }), ready: true }),
  Object.freeze({ id: "fulcrum", label: "Fulcrum", summary: "Indigo-slate, saber white & cyan with covert-ops corners and chevron-node pips", crestUrl: "assets/factions/fulcrum.svg", swatches: Object.freeze({ dark: Object.freeze(["#111523", "#68daf6", "#5cd4f2"]), light: Object.freeze(["#f8fafe", "#0a608a", "#845408"]) }), ready: true }),
  Object.freeze({ id: "galactic-senate", label: "Galactic Senate", summary: "Midnight-blue, royal blue & bronze with classical architectural corners and rotunda-arc pips", crestUrl: "assets/factions/galactic-senate.svg", swatches: Object.freeze({ dark: Object.freeze(["#0e1526", "#78b8fc", "#ce985c"]), light: Object.freeze(["#f9fafd", "#1852a8", "#845212"]) }), ready: true }),
  Object.freeze({ id: "black-sun", label: "Black Sun", summary: "Obsidian-indigo, emerald & gold with syndicate faceted corners and solar-ray pips", crestUrl: "assets/factions/black-sun.svg", swatches: Object.freeze({ dark: Object.freeze(["#100f1f", "#5ed6a8", "#2ecc8a"]), light: Object.freeze(["#f9f8fd", "#0c6c4c", "#84560c"]) }), ready: true }),
  Object.freeze({ id: "crimson-dawn", label: "Crimson Dawn", summary: "Velvet-burgundy, blood-crimson & gold with luxe underworld corners and crescent-node pips", crestUrl: "assets/factions/crimson-dawn.svg", swatches: Object.freeze({ dark: Object.freeze(["#1c0c12", "#f492a0", "#ce243a"]), light: Object.freeze(["#fef9fa", "#9c1830", "#84540c"]) }), ready: true }),
  Object.freeze({ id: "pyke-syndicate", label: "Pyke Syndicate", summary: "Mine-obsidian & amber-kessoline with mask-slit beveled corners and crystalline spice-cell pips", crestUrl: "assets/factions/pyke-syndicate.svg", swatches: Object.freeze({ dark: Object.freeze(["#16130f", "#f6b248", "#ec9a2a"]), light: Object.freeze(["#fdfbf6", "#924e0a", "#7c520a"]) }), ready: true }),
  Object.freeze({ id: "chiss-ascendancy", label: "Chiss Ascendancy", summary: "Glacial-navy, ice-cyan & crimson with strict 90° minimalist corners and precision-grid pips", crestUrl: "assets/factions/chiss-ascendancy.svg", swatches: Object.freeze({ dark: Object.freeze(["#0d1522", "#66daf6", "#58d4f4"]), light: Object.freeze(["#f8fbff", "#065e86", "#7e5206"]) }), ready: true }),
  Object.freeze({ id: "eternal-empire", label: "Eternal Empire", summary: "Spire-charcoal, royal gold & cyan with Zakuul art-deco filigree corners and gilded-spire pips", crestUrl: "assets/factions/eternal-empire.svg", swatches: Object.freeze({ dark: Object.freeze(["#12141a", "#58daee", "#e6ba4c"]), light: Object.freeze(["#fcfaf6", "#08627a", "#7c5408"]) }), ready: true }),
  Object.freeze({ id: "inquisitorius", label: "Inquisitorius", summary: "Abyssal-black, crimson & chrome with gothic-cut corners and inquisitor-notch pips", crestUrl: "assets/factions/galactic-empire.svg", swatches: Object.freeze({ dark: Object.freeze(["#0f0e13", "#b8cee8", "#e02638"]), light: Object.freeze(["#fafafc", "#204a76", "#7c5006"]) }), ready: true }),
  Object.freeze({ id: "trade-federation", label: "Trade Federation", summary: "Ledger-slate, bronze & teal with corporate-ledger corners and tally-bar pips", crestUrl: "assets/factions/trade-federation.svg", swatches: Object.freeze({ dark: Object.freeze(["#12181e", "#58d2cc", "#ce944c"]), light: Object.freeze(["#fbfcfb", "#0c6866", "#7e5210"]) }), ready: true })
]);

const _BASE_THEME_SET = new Set(BASE_THEMES.map(t => t.id));
const _FACTION_SKIN_SET = new Set(FACTION_SKINS.map(f => f.id));
const _FACTION_SKIN_MAP = new Map(FACTION_SKINS.map(f => [f.id, f]));

function normalizeBaseTheme(raw, fallbackLight = false) {
  const s = String(raw || "").trim().toLowerCase();
  if (s === "default") return DEFAULT_BASE_THEME;
  if (_BASE_THEME_SET.has(s)) return s;
  return fallbackLight ? "light" : DEFAULT_BASE_THEME;
}

function normalizeFactionSkin(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "none" || s === "default") return "";
  return _FACTION_SKIN_SET.has(s) ? s : "";
}

function getFactionSkinById(raw) {
  const id = normalizeFactionSkin(raw);
  return _FACTION_SKIN_MAP.get(id) || null;
}

const DEFAULT_CUSTOM_PALETTE = Object.freeze({ primary: "", trim: "", secondary: "" });
const CUSTOM_PALETTE_SLOTS = Object.freeze([
  Object.freeze({ key: "primary", label: "Interactive Accent", summary: "Links, active tabs, focus rings & primary buttons", minRatio: 4.5, ratioLabel: "4.5:1 AA text" }),
  Object.freeze({ key: "trim", label: "Trim & Crest", summary: "Header borders, faction watermark & decorative accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" }),
  Object.freeze({ key: "secondary", label: "Secondary Highlight", summary: "Theme chrome highlights, reticles & secondary accents", minRatio: 3.0, ratioLabel: "3.0:1 AA UI" })
]);

function normalizeHexColor(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return "#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  return "";
}

function normalizeCustomPalette(raw) {
  const srcObj = raw && typeof raw === "object" ? raw : {};
  return {
    primary: normalizeHexColor(srcObj.primary),
    trim: normalizeHexColor(srcObj.trim),
    secondary: normalizeHexColor(srcObj.secondary)
  };
}

function hasCustomPalette(raw) {
  const cp = normalizeCustomPalette(raw);
  return Boolean(cp.primary || cp.trim || cp.secondary);
}

function hexToRgb(hex) {
  const norm = normalizeHexColor(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16)
  };
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(Number(v) || 0)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, "0")).join("");
}

function _rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return { h, s, l };
}

function _hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
  };
}

function relativeLuminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const lin = v => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

function wcagContrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function enforceWcagContrast(fgHex, bgHex, minRatio = 4.5) {
  const originalHex = normalizeHexColor(fgHex);
  if (!originalHex) return { hex: "", adjusted: false, ratio: 0, originalHex: "" };
  const targetRatio = Math.max(1, Number(minRatio) || 4.5);
  const bgs = (Array.isArray(bgHex) ? bgHex : [bgHex]).map(normalizeHexColor).filter(Boolean);
  if (!bgs.length) {
    return { hex: originalHex, adjusted: false, ratio: 21, originalHex };
  }
  const minContrast = hex => Math.min(...bgs.map(bg => wcagContrastRatio(hex, bg)));
  const initialRatio = minContrast(originalHex);
  if (initialRatio >= targetRatio) {
    return { hex: originalHex, adjusted: false, ratio: Number(initialRatio.toFixed(2)), originalHex };
  }
  const rgb = hexToRgb(originalHex);
  const hsl = _rgbToHsl(rgb.r, rgb.g, rgb.b);
  const avgBgLum = bgs.reduce((acc, b) => acc + relativeLuminance(b), 0) / bgs.length;
  const goLighter = avgBgLum < 0.5;
  let lo = goLighter ? hsl.l : 0;
  let hi = goLighter ? 1 : hsl.l;
  let bestHex = goLighter ? "#ffffff" : "#000000";
  let bestRatio = minContrast(bestHex);
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const cRgb = _hslToRgb(hsl.h, hsl.s, mid);
    const cHex = rgbToHex(cRgb.r, cRgb.g, cRgb.b);
    const r = minContrast(cHex);
    if (r >= targetRatio) {
      bestHex = cHex;
      bestRatio = r;
      if (goLighter) hi = mid;
      else lo = mid;
    } else {
      if (goLighter) lo = mid;
      else hi = mid;
    }
  }
  return { hex: bestHex, adjusted: true, ratio: Number(bestRatio.toFixed(2)), originalHex };
}

function resolvePaletteSurfaceHexes(factionId, isLight) {
  const meta = getFactionSkinById(factionId) || getFactionSkinById("");
  const tuple = meta && meta.swatches ? (isLight ? meta.swatches.light : meta.swatches.dark) : null;
  const panelHex = (tuple && tuple[0]) || (isLight ? "#ffffff" : "#141c23");
  const surfaceHex = isLight ? "#f5f8fa" : "#19232c";
  return [panelHex, surfaceHex];
}

function getFactionSwatchTuple(factionId, isLight) {
  const meta = getFactionSkinById(factionId) || getFactionSkinById("");
  if (meta && meta.swatches) {
    return isLight ? meta.swatches.light : meta.swatches.dark;
  }
  return isLight ? ["#ffffff", "#0c5f96", "#8a5e00"] : ["#141c23", "#76c1f8", "#eab95c"];
}

function normalizeAbilityDisplayMode(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return ABILITY_DISPLAY_MODES.includes(s) ? s : DEFAULT_ABILITY_DISPLAY_MODE;
}

function getAbilityDisplayMode() {
  return normalizeAbilityDisplayMode(typeof app === "object" && app ? app.abilityDisplayMode : DEFAULT_ABILITY_DISPLAY_MODE);
}

function setAbilityDisplayMode(mode, opts = {}) {
  const next = normalizeAbilityDisplayMode(mode);
  if (typeof app === "object" && app) {
    app.abilityDisplayMode = next;
  }
  if (opts.save !== false && typeof save === "function") save();
  if (opts.render !== false && typeof render === "function") render();
  return next;
}

function normalizeHideUnavailableConditionalActions(raw) {
  if (raw === false || raw === "false" || raw === 0) return false;
  return DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS;
}

function getHideUnavailableConditionalActions() {
  return normalizeHideUnavailableConditionalActions(
    typeof app === "object" && app ? app.hideUnavailableConditionalActions : DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS
  );
}

function setHideUnavailableConditionalActions(value, opts = {}) {
  const next = normalizeHideUnavailableConditionalActions(value);
  if (typeof app === "object" && app) {
    app.hideUnavailableConditionalActions = next;
  }
  if (opts.save !== false && typeof save === "function") save();
  if (opts.render !== false && typeof render === "function") render();
  return next;
}

function normalizeEncumbranceMode(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return s === "variant" ? "variant" : DEFAULT_ENCUMBRANCE_MODE;
}

function normalizeAlignmentForceColor(raw) {
  if (raw === false || raw === "false" || raw === 0) return false;
  return DEFAULT_ALIGNMENT_FORCE_COLOR;
}

function getAlignmentForceColor() {
  return normalizeAlignmentForceColor(
    typeof app === "object" && app ? app.alignmentForceColor : DEFAULT_ALIGNMENT_FORCE_COLOR
  );
}

function setAlignmentForceColor(value, opts = {}) {
  const next = normalizeAlignmentForceColor(value);
  if (typeof app === "object" && app) {
    app.alignmentForceColor = next;
  }
  if (opts.save !== false && typeof save === "function") save();
  if (opts.render !== false && typeof render === "function") render();
  return next;
}

function normalizeSheetWidth(raw) {
  const s = String(raw || "").trim().toLowerCase();
  return _SHEET_WIDTH_MAP.has(s) ? s : DEFAULT_SHEET_WIDTH;
}

function getSheetWidthPreset(raw) {
  return _SHEET_WIDTH_MAP.get(normalizeSheetWidth(raw)) || _SHEET_WIDTH_MAP.get(DEFAULT_SHEET_WIDTH);
}

function getSheetWidth() {
  return normalizeSheetWidth(typeof app === "object" && app ? app.sheetWidth : DEFAULT_SHEET_WIDTH);
}

function setSheetWidth(mode, opts = {}) {
  const next = normalizeSheetWidth(mode);
  if (typeof app === "object" && app) {
    app.sheetWidth = next;
  }
  if (opts.save !== false && typeof save === "function") save();
  if (opts.render !== false && typeof render === "function") render();
  return next;
}

const SW5E_HEADER_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered sheet header" }),
  Object.freeze({ id: "class-emblem", label: "Class Emblem", summary: "Tinted SW5e class crest across top, sheet, and binder headers" }),
  Object.freeze({ id: "holo-rule", label: "Datapad Rule", summary: "Stepped Star Wars datapad hairline rule across sheet headers" }),
  Object.freeze({ id: "telemetry-bar", label: "Tactical Strip", summary: "Bridge-console command strip and top datum accent rails" })
]);

const SW5E_PANEL_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard uncluttered panel frames" }),
  Object.freeze({ id: "corner-notches", label: "Corner Brackets", summary: "Crisp 4-corner L-brackets and accent-tipped section dividers" }),
  Object.freeze({ id: "datapad-bezel", label: "Datapad Bezel", summary: "Recessed top rail, bevel caps, and center-weighted dividers" }),
  Object.freeze({ id: "holo-trim", label: "Holo Trim", summary: "Tinted perimeter rim, subtle edge glow, and dual-tone hairlines" })
]);

const SW5E_PORTRAIT_DECORATORS = Object.freeze([
  Object.freeze({ id: "none", label: "Clean (Default)", summary: "Standard portrait without extra frame" }),
  Object.freeze({ id: "holo-ring", label: "Holo Ring", summary: "Crisp double-ring accent border around portrait" }),
  Object.freeze({ id: "targeting-brackets", label: "Reticle Brackets", summary: "L-shaped tactical corner brackets around portrait" }),
  Object.freeze({ id: "gilded-crest", label: "Crest Halo", summary: "Warm gilded double-ring halo around portrait" })
]);

const SW5E_CLASS_THEME_PRESETS = Object.freeze([
  Object.freeze({ id: "berserker", label: "Berserker", baseTheme: "ship-hud", faction: "mandalorian", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/berserker.svg", summary: "Ship HUD · Mandalorian · Tactical Strip & Reticle" }),
  Object.freeze({ id: "consular", label: "Consular", baseTheme: "starfield", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/consular.svg", summary: "Default · Jedi Order · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "engineer", label: "Engineer", baseTheme: "holopad", faction: "galactic-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/engineer.svg", summary: "Holopad · Galactic Republic · Datapad Rule & Reticle" }),
  Object.freeze({ id: "fighter", label: "Fighter", baseTheme: "ship-hud", faction: "rebel-alliance", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/fighter.svg", summary: "Ship HUD · Rebel Alliance · Tactical Strip & Reticle" }),
  Object.freeze({ id: "guardian", label: "Guardian", baseTheme: "starfield", faction: "old-republic", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/guardian.svg", summary: "Default · Old Republic · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "monk", label: "Monk", baseTheme: "holopad", faction: "jedi-order", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "holo-ring", iconUrl: "assets/classes/monk.svg", summary: "Holopad · Jedi Order · Class Emblem & Holo Ring" }),
  Object.freeze({ id: "operative", label: "Operative", baseTheme: "holopad", faction: "fulcrum", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/operative.svg", summary: "Holopad · Fulcrum · Datapad Rule & Holo Ring" }),
  Object.freeze({ id: "scholar", label: "Scholar", baseTheme: "holopad", faction: "galactic-senate", headerAccent: "class-emblem", panelFlair: "holo-trim", portraitFrame: "gilded-crest", iconUrl: "assets/classes/scholar.svg", summary: "Holopad · Galactic Senate · Class Emblem & Crest Halo" }),
  Object.freeze({ id: "scout", label: "Scout", baseTheme: "ship-hud", faction: "bounty-hunter", headerAccent: "telemetry-bar", panelFlair: "corner-notches", portraitFrame: "targeting-brackets", iconUrl: "assets/classes/scout.svg", summary: "Ship HUD · Bounty Hunter · Tactical Strip & Reticle" }),
  Object.freeze({ id: "sentinel", label: "Sentinel", baseTheme: "starfield", faction: "new-republic", headerAccent: "holo-rule", panelFlair: "datapad-bezel", portraitFrame: "holo-ring", iconUrl: "assets/classes/sentinel.svg", summary: "Default · New Republic · Datapad Rule & Holo Ring" })
]);

const _HEADER_DECORATOR_SET = new Set(SW5E_HEADER_DECORATORS.map(d => d.id));
const _PANEL_DECORATOR_SET = new Set(SW5E_PANEL_DECORATORS.map(d => d.id));
const _PORTRAIT_DECORATOR_SET = new Set(SW5E_PORTRAIT_DECORATORS.map(d => d.id));
const _HEADER_DECORATOR_ORDER = Object.freeze(SW5E_HEADER_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const _PANEL_DECORATOR_ORDER = Object.freeze(SW5E_PANEL_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const _PORTRAIT_DECORATOR_ORDER = Object.freeze(SW5E_PORTRAIT_DECORATORS.map(d => d.id).filter(id => id !== "none"));
const PORTRAIT_MUTEX_RING_IDS = Object.freeze(["holo-ring", "gilded-crest"]);
const _PORTRAIT_MUTEX_RING_SET = new Set(PORTRAIT_MUTEX_RING_IDS);
const _CLASS_THEME_PRESET_MAP = new Map(SW5E_CLASS_THEME_PRESETS.map(p => [p.id, p]));

function normalizeHeaderDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _HEADER_DECORATOR_SET.has(s) ? s : "none";
}

function normalizePanelDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _PANEL_DECORATOR_SET.has(s) ? s : "none";
}

function normalizePortraitDecorator(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "default") return "none";
  return _PORTRAIT_DECORATOR_SET.has(s) ? s : "none";
}

function _normalizeDecoratorArray(rawList, legacySingle, normalizeFn, canonicalOrder, mutexSet) {
  const collected = [];
  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      const id = normalizeFn(item);
      if (id === "none") continue;
      if (mutexSet && mutexSet.has(id)) {
        for (let i = collected.length - 1; i >= 0; i--) {
          if (mutexSet.has(collected[i])) collected.splice(i, 1);
        }
      }
      if (!collected.includes(id)) collected.push(id);
    }
  } else if (legacySingle !== undefined && legacySingle !== null) {
    const id = normalizeFn(legacySingle);
    if (id !== "none") collected.push(id);
  }
  const picked = new Set(collected);
  return canonicalOrder.filter(id => picked.has(id));
}

function normalizeUiDecorators(raw) {
  if (!_isPlainSessionObj(raw)) {
    return {
      headerAccents: [],
      panelFlairs: [],
      portraitFrames: [],
      headerAccent: "none",
      panelFlair: "none",
      portraitFrame: "none"
    };
  }
  const headerAccents = _normalizeDecoratorArray(raw.headerAccents, raw.headerAccent, normalizeHeaderDecorator, _HEADER_DECORATOR_ORDER, null);
  const panelFlairs = _normalizeDecoratorArray(raw.panelFlairs, raw.panelFlair, normalizePanelDecorator, _PANEL_DECORATOR_ORDER, null);
  const portraitFrames = _normalizeDecoratorArray(raw.portraitFrames, raw.portraitFrame, normalizePortraitDecorator, _PORTRAIT_DECORATOR_ORDER, _PORTRAIT_MUTEX_RING_SET);
  return {
    headerAccents,
    panelFlairs,
    portraitFrames,
    headerAccent: headerAccents[0] || "none",
    panelFlair: panelFlairs[0] || "none",
    portraitFrame: portraitFrames[0] || "none"
  };
}

function toggleUiDecorator(current, axis, rawId) {
  const norm = normalizeUiDecorators(current);
  const axisKey = String(axis || "").trim().toLowerCase();
  let targetKey = null;
  let normalizeFn = null;
  let mutexSet = null;
  if (axisKey === "header" || axisKey === "headeraccents" || axisKey === "headeraccent") {
    targetKey = "headerAccents";
    normalizeFn = normalizeHeaderDecorator;
  } else if (axisKey === "panel" || axisKey === "panelflairs" || axisKey === "panelflair") {
    targetKey = "panelFlairs";
    normalizeFn = normalizePanelDecorator;
  } else if (axisKey === "portrait" || axisKey === "portraitframes" || axisKey === "portraitframe") {
    targetKey = "portraitFrames";
    normalizeFn = normalizePortraitDecorator;
    mutexSet = _PORTRAIT_MUTEX_RING_SET;
  } else {
    return norm;
  }
  const token = String(rawId || "").trim().toLowerCase();
  const next = {
    headerAccents: norm.headerAccents.slice(),
    panelFlairs: norm.panelFlairs.slice(),
    portraitFrames: norm.portraitFrames.slice()
  };
  if (!token || token === "none" || token === "clear" || token === "default") {
    next[targetKey] = [];
    return normalizeUiDecorators(next);
  }
  const id = normalizeFn(token);
  if (id === "none") return norm;
  const arr = next[targetKey];
  const idx = arr.indexOf(id);
  if (idx >= 0) {
    arr.splice(idx, 1);
  } else {
    if (mutexSet && mutexSet.has(id)) {
      for (let i = arr.length - 1; i >= 0; i--) {
        if (mutexSet.has(arr[i])) arr.splice(i, 1);
      }
    }
    arr.push(id);
  }
  return normalizeUiDecorators(next);
}

function getClassThemePresetById(raw) {
  const key = String(raw || "").trim().toLowerCase();
  return key ? (_CLASS_THEME_PRESET_MAP.get(key) || null) : null;
}

function resolveClassThemePreset(profile, session) {
  if (!profile || profile.isStatblock) return null;
  const primaryName = (Array.isArray(profile.classes) && profile.classes[0]?.name) || profile.className || "";
  return getClassThemePresetById(primaryName);
}


const SW5E_CANONICAL_ALIGNMENTS = Object.freeze([
  "Lawful Light", "Neutral Light", "Chaotic Light",
  "Lawful Balanced", "Neutral Balanced", "Chaotic Balanced",
  "Lawful Dark", "Neutral Dark", "Chaotic Dark"
]);

const SW5E_ALIGNMENT_ROLL_TABLES = Object.freeze({
  morality: Object.freeze([
    { min: 1, max: 2, label: "Light", summary: "Usually the needs of others outweigh my own" },
    { min: 3, max: 4, label: "Dark", summary: "Usually my needs outweigh others'" },
    { min: 5, max: 6, label: "Balanced", summary: "Usually circumstances dictate whose needs are more important" }
  ]),
  society: Object.freeze([
    { min: 1, max: 2, label: "Lawful", summary: "The means are as important as the end" },
    { min: 3, max: 4, label: "Chaotic", summary: "The ends justify the means" },
    { min: 5, max: 6, label: "Neutral", summary: "Either the ends or the means may be more important, depending" }
  ])
});

function rollSw5eAlignment(rng = Math.random) {
  const rollD6 = () => 1 + Math.floor(rng() * 6);
  const moralityRoll = rollD6();
  const societyRoll = rollD6();
  const mRow = SW5E_ALIGNMENT_ROLL_TABLES.morality.find(r => moralityRoll >= r.min && moralityRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.morality[2];
  const sRow = SW5E_ALIGNMENT_ROLL_TABLES.society.find(r => societyRoll >= r.min && societyRoll <= r.max) || SW5E_ALIGNMENT_ROLL_TABLES.society[2];
  return {
    alignment: sRow.label + " " + mRow.label,
    morality: mRow.label,
    society: sRow.label,
    moralityRoll,
    societyRoll
  };
}

const CHARACTERISTIC_KEY_MAP = Object.freeze({
  alignment: "alignment",
  gender: "gender",
  sex: "gender",
  "sex / gender": "gender",
  placeofbirth: "placeOfBirth",
  "place of birth": "placeOfBirth",
  age: "age",
  height: "height",
  weight: "weight",
  eyes: "eyes",
  skin: "skin",
  hair: "hair",
  appearance: "appearance",
  personalitytraits: "personalityTraits",
  "personality traits": "personalityTraits",
  personality: "personalityTraits",
  ideals: "ideals",
  ideal: "ideals",
  bonds: "bonds",
  bond: "bonds",
  flaws: "flaws",
  flaw: "flaws",
  backstory: "backstory"
});

const CHARACTERISTIC_ORDER = Object.freeze([
  "alignment", "gender", "placeOfBirth", "age", "height", "weight",
  "eyes", "skin", "hair", "appearance", "personalityTraits",
  "ideals", "bonds", "flaws", "backstory"
]);

const CHARACTERISTIC_LABELS = Object.freeze({
  alignment: "Alignment",
  gender: "Sex / Gender",
  placeOfBirth: "Place of Birth",
  age: "Age",
  height: "Height",
  weight: "Weight",
  eyes: "Eyes",
  skin: "Skin",
  hair: "Hair",
  appearance: "Appearance",
  personalityTraits: "Personality Traits",
  ideals: "Ideals",
  bonds: "Bonds",
  flaws: "Flaws",
  backstory: "Backstory"
});

function normalizeCharacteristics(raw) {
  if (!_isPlainSessionObj(raw)) return {};
  const out = {};
  const entries = Object.entries(raw);
  // First pass: preserve already-canonical camelCase keys
  for (const [k, v] of entries) {
    if (typeof v !== "string") continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    if (CHARACTERISTIC_ORDER.includes(k)) {
      out[k] = trimmed;
    }
  }
  // Second pass: map legacy/Title Case SW5e Website Builder keys without clobbering canonical values
  for (const [k, v] of entries) {
    if (typeof v !== "string") continue;
    const trimmed = v.trim();
    if (!trimmed) continue;
    if (CHARACTERISTIC_ORDER.includes(k)) continue;
    const normKey = k.trim().toLowerCase().replace(/\s+/g, " ");
    const mapped = CHARACTERISTIC_KEY_MAP[normKey] || CHARACTERISTIC_KEY_MAP[normKey.replace(/\s+/g, "")];
    if (mapped) {
      if (!out[mapped]) out[mapped] = trimmed;
    } else {
      out[k.trim()] = trimmed;
    }
  }
  return out;
}

let fallbackID = 0;
const newID = () => globalThis.crypto?.randomUUID?.() || Date.now() + "-" + (++fallbackID);

const SW5E_PORTRAIT_SOURCES = Object.freeze(["auto", "archetype", "class", "species", "preset", "artwork", "custom"]);
const SW5E_PORTRAIT_SHAPES = Object.freeze(["circle", "rounded"]);
const SW5E_PORTRAIT_PRESET_CATEGORIES = Object.freeze([
  Object.freeze({ id: "all", label: "All" }),
  Object.freeze({ id: "faction", label: "Factions" }),
  Object.freeze({ id: "faction-bonus", label: "Bonus Crests" }),
  Object.freeze({ id: "class", label: "Classes" })
]);
const SW5E_PORTRAIT_PRESETS = Object.freeze([
  // 23 Primary Faction Crests (assets/factions/)
  Object.freeze({ id: "faction:black-sun", label: "Black Sun", category: "faction", url: "assets/factions/black-sun.svg" }),
  Object.freeze({ id: "faction:bounty-hunter-batuu", label: "Bounty Hunters (Batuu)", category: "faction", url: "assets/factions/bounty-hunter-batuu.svg" }),
  Object.freeze({ id: "faction:bounty-hunter-house-benelex", label: "House Benelex", category: "faction", url: "assets/factions/bounty-hunter-house-benelex.svg" }),
  Object.freeze({ id: "faction:chiss-ascendancy", label: "Chiss Ascendancy", category: "faction", url: "assets/factions/chiss-ascendancy.svg" }),
  Object.freeze({ id: "faction:cis", label: "CIS (Separatists)", category: "faction", url: "assets/factions/cis.svg" }),
  Object.freeze({ id: "faction:crimson-dawn", label: "Crimson Dawn", category: "faction", url: "assets/factions/crimson-dawn.svg" }),
  Object.freeze({ id: "faction:eternal-empire", label: "Eternal Empire", category: "faction", url: "assets/factions/eternal-empire.svg" }),
  Object.freeze({ id: "faction:first-order", label: "First Order", category: "faction", url: "assets/factions/first-order.svg" }),
  Object.freeze({ id: "faction:fulcrum", label: "Fulcrum", category: "faction", url: "assets/factions/fulcrum.svg" }),
  Object.freeze({ id: "faction:galactic-empire", label: "Galactic Empire", category: "faction", url: "assets/factions/galactic-empire.svg" }),
  Object.freeze({ id: "faction:galactic-republic", label: "Galactic Republic", category: "faction", url: "assets/factions/galactic-republic.svg" }),
  Object.freeze({ id: "faction:galactic-senate", label: "Galactic Senate", category: "faction", url: "assets/factions/galactic-senate.svg" }),
  Object.freeze({ id: "faction:hutt-cartel", label: "Hutt Cartel", category: "faction", url: "assets/factions/hutt-cartel.svg" }),
  Object.freeze({ id: "faction:jedi-order", label: "Jedi Order", category: "faction", url: "assets/factions/jedi-order.svg" }),
  Object.freeze({ id: "faction:mandalorian", label: "Mandalorian", category: "faction", url: "assets/factions/mandalorian.svg" }),
  Object.freeze({ id: "faction:new-republic", label: "New Republic", category: "faction", url: "assets/factions/new-republic.svg" }),
  Object.freeze({ id: "faction:old-republic", label: "Old Republic", category: "faction", url: "assets/factions/old-republic.svg" }),
  Object.freeze({ id: "faction:pyke-syndicate", label: "Pyke Syndicate", category: "faction", url: "assets/factions/pyke-syndicate.svg" }),
  Object.freeze({ id: "faction:rebel-alliance", label: "Rebel Alliance", category: "faction", url: "assets/factions/rebel-alliance.svg" }),
  Object.freeze({ id: "faction:resistance", label: "Resistance", category: "faction", url: "assets/factions/resistance.svg" }),
  Object.freeze({ id: "faction:sith", label: "Sith", category: "faction", url: "assets/factions/sith.svg" }),
  Object.freeze({ id: "faction:sith-empire", label: "Sith Empire", category: "faction", url: "assets/factions/sith-empire.svg" }),
  Object.freeze({ id: "faction:trade-federation", label: "Trade Federation", category: "faction", url: "assets/factions/trade-federation.svg" }),
  // 14 Bonus Faction Crests (assets/factions/bonus/)
  Object.freeze({ id: "faction-bonus:clan-mudhorn", label: "Clan Mudhorn", category: "faction-bonus", url: "assets/factions/bonus/clan-mudhorn.svg" }),
  Object.freeze({ id: "faction-bonus:clan-vizsla", label: "Clan Vizsla", category: "faction-bonus", url: "assets/factions/bonus/clan-vizsla.svg" }),
  Object.freeze({ id: "faction-bonus:clan-wren", label: "Clan Wren", category: "faction-bonus", url: "assets/factions/bonus/clan-wren.svg" }),
  Object.freeze({ id: "faction-bonus:corporate-sector-authority", label: "Corporate Sector Authority", category: "faction-bonus", url: "assets/factions/bonus/corporate-sector-authority.svg" }),
  Object.freeze({ id: "faction-bonus:czerka-corporation", label: "Czerka Corporation", category: "faction-bonus", url: "assets/factions/bonus/czerka-corporation.svg" }),
  Object.freeze({ id: "faction-bonus:inferno-squad", label: "Inferno Squad", category: "faction-bonus", url: "assets/factions/bonus/inferno-squad.svg" }),
  Object.freeze({ id: "faction-bonus:jedi-order-sw5e", label: "Jedi Order (SW5e)", category: "faction-bonus", url: "assets/factions/bonus/jedi-order-sw5e.svg" }),
  Object.freeze({ id: "faction-bonus:nihil", label: "Nihil", category: "faction-bonus", url: "assets/factions/bonus/nihil.svg" }),
  Object.freeze({ id: "faction-bonus:nite-owls", label: "Nite Owls", category: "faction-bonus", url: "assets/factions/bonus/nite-owls.svg" }),
  Object.freeze({ id: "faction-bonus:rogue-squadron", label: "Rogue Squadron", category: "faction-bonus", url: "assets/factions/bonus/rogue-squadron.svg" }),
  Object.freeze({ id: "faction-bonus:shadow-collective", label: "Shadow Collective", category: "faction-bonus", url: "assets/factions/bonus/shadow-collective.svg" }),
  Object.freeze({ id: "faction-bonus:the-exchange", label: "The Exchange", category: "faction-bonus", url: "assets/factions/bonus/the-exchange.svg" }),
  Object.freeze({ id: "faction-bonus:wolfpack", label: "Wolfpack", category: "faction-bonus", url: "assets/factions/bonus/wolfpack.svg" }),
  Object.freeze({ id: "faction-bonus:zann-consortium", label: "Zann Consortium", category: "faction-bonus", url: "assets/factions/bonus/zann-consortium.svg" }),
  // 10 SW5e Class Icons (assets/classes/)
  Object.freeze({ id: "class:berserker", label: "Berserker", category: "class", url: "assets/classes/berserker.svg" }),
  Object.freeze({ id: "class:consular", label: "Consular", category: "class", url: "assets/classes/consular.svg" }),
  Object.freeze({ id: "class:engineer", label: "Engineer", category: "class", url: "assets/classes/engineer.svg" }),
  Object.freeze({ id: "class:fighter", label: "Fighter", category: "class", url: "assets/classes/fighter.svg" }),
  Object.freeze({ id: "class:guardian", label: "Guardian", category: "class", url: "assets/classes/guardian.svg" }),
  Object.freeze({ id: "class:monk", label: "Monk", category: "class", url: "assets/classes/monk.svg" }),
  Object.freeze({ id: "class:operative", label: "Operative", category: "class", url: "assets/classes/operative.svg" }),
  Object.freeze({ id: "class:scholar", label: "Scholar", category: "class", url: "assets/classes/scholar.svg" }),
  Object.freeze({ id: "class:scout", label: "Scout", category: "class", url: "assets/classes/scout.svg" }),
  Object.freeze({ id: "class:sentinel", label: "Sentinel", category: "class", url: "assets/classes/sentinel.svg" })
]);
const _SW5E_PORTRAIT_PRESET_MAP = new Map(SW5E_PORTRAIT_PRESETS.map(p => [p.id, p]));

function getPortraitPresetById(id) {
  const key = typeof id === "string" ? id.trim().toLowerCase() : "";
  return key ? (_SW5E_PORTRAIT_PRESET_MAP.get(key) || null) : null;
}

const SW5E_FACTION_SYMBOLS = Object.freeze([
  Object.freeze({ id: "match", label: "Match palette", category: "special", url: "" }),
  Object.freeze({ id: "none", label: "None", category: "special", url: "" }),
  ...SW5E_PORTRAIT_PRESETS
]);
const _FACTION_SYMBOL_MAP = new Map(SW5E_FACTION_SYMBOLS.map(s => [s.id, s]));
const _FACTION_URL_TO_PRESET_ID = new Map(SW5E_PORTRAIT_PRESETS.map(p => [p.url, p.id]));

function normalizeFactionSymbol(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s || s === "match" || s === "default" || s === "auto") return DEFAULT_FACTION_SYMBOL;
  if (s === "none" || s === "off") return "none";
  if (_SW5E_PORTRAIT_PRESET_MAP.has(s)) return s;
  if (_FACTION_SKIN_MAP.has(s)) {
    const skin = _FACTION_SKIN_MAP.get(s);
    const mapped = skin && skin.crestUrl ? _FACTION_URL_TO_PRESET_ID.get(skin.crestUrl) : "";
    if (mapped) return mapped;
  }
  if (_CLASS_THEME_PRESET_MAP.has(s)) {
    const clsId = "class:" + s;
    if (_SW5E_PORTRAIT_PRESET_MAP.has(clsId)) return clsId;
  }
  return DEFAULT_FACTION_SYMBOL;
}

function getFactionSymbolById(raw) {
  const id = normalizeFactionSymbol(raw);
  return _FACTION_SYMBOL_MAP.get(id) || _FACTION_SYMBOL_MAP.get(DEFAULT_FACTION_SYMBOL) || null;
}

function normalizeFactionSymbolLayout(raw) {
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const rawPos = typeof src.position === "string" ? src.position.trim().toLowerCase() : "";
  const rawSize = typeof src.size === "string" ? src.size.trim().toLowerCase() : "";
  return {
    position: _SYMBOL_POSITION_SET.has(rawPos) ? rawPos : DEFAULT_FACTION_SYMBOL_LAYOUT.position,
    size: _SYMBOL_SIZE_SET.has(rawSize) ? rawSize : DEFAULT_FACTION_SYMBOL_LAYOUT.size
  };
}

function resolveFactionSymbol(faction, factionSymbol) {
  const f = normalizeFactionSkin(faction);
  const sym = normalizeFactionSymbol(factionSymbol);
  const paletteMeta = f ? getFactionSkinById(f) : null;
  if (sym === "none") {
    return { mode: "none", id: "", label: "None", url: "", aurebeshDecode: false };
  }
  if (sym === "match") {
    if (paletteMeta && paletteMeta.id && paletteMeta.ready && paletteMeta.crestUrl) {
      return {
        mode: "match",
        id: paletteMeta.id,
        label: paletteMeta.label,
        url: paletteMeta.crestUrl,
        aurebeshDecode: Boolean(paletteMeta.aurebeshDecode)
      };
    }
    return { mode: "match", id: "", label: "None", url: "", aurebeshDecode: false };
  }
  const preset = getPortraitPresetById(sym);
  if (preset && preset.url) {
    return {
      mode: "custom",
      id: preset.id,
      label: preset.label,
      url: preset.url,
      aurebeshDecode: Boolean(paletteMeta && paletteMeta.aurebeshDecode)
    };
  }
  return { mode: "none", id: "", label: "None", url: "", aurebeshDecode: false };
}

function normalizePortraitPresetId(raw) {
  const found = getPortraitPresetById(raw);
  return found ? found.id : "";
}

function normalizePortraitArtworkUrl(raw) {
  if (typeof raw !== "string") return "";
  const cleaned = raw.trim().replace(/\\/g, "/");
  if (!cleaned || cleaned.includes("..") || /^https?:/i.test(cleaned)) return "";
  return /^assets\/artwork\/[a-z0-9_-]+\/[a-z0-9_.-]+\.(?:webp|png|jpe?g)$/i.test(cleaned) ? cleaned : "";
}

const SW5E_PORTRAIT_LIMITS = Object.freeze({
  maxDimension: 384,
  minDimension: 160,
  maxDataUrlChars: 160000,
  maxInputFileBytes: 15 * 1024 * 1024,
  webpQuality: 0.82,
  jpegQuality: 0.84,
  minQuality: 0.45
});
const SW5E_PORTRAIT_DEFAULTS = Object.freeze({
  source: "auto",
  shape: "circle",
  zoom: 1,
  focalX: 50,
  focalY: 20,
  imageIndex: 0,
  presetId: "",
  artworkUrl: "",
  artworkLabel: "",
  customDataUrl: ""
});

function estimatePortraitDataUrlBytes(dataUrl) {
  if (typeof dataUrl !== "string") return 0;
  const comma = dataUrl.indexOf(";base64,");
  if (comma < 0) return 0;
  const b64 = dataUrl.slice(comma + 8).trim();
  if (!b64) return 0;
  const pad = b64.endsWith("==") ? 2 : (b64.endsWith("=") ? 1 : 0);
  return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
}

function normalizePortraitConfig(raw) {
  const src = _isPlainSessionObj(raw) ? raw : {};
  const rawSource = typeof src.source === "string" ? src.source.trim().toLowerCase() : "";
  const rawShape = typeof src.shape === "string" ? src.shape.trim().toLowerCase() : "";
  const shape = SW5E_PORTRAIT_SHAPES.includes(rawShape) ? rawShape : SW5E_PORTRAIT_DEFAULTS.shape;
  const numZoom = Number(src.zoom);
  const zoom = Number.isFinite(numZoom)
    ? Math.round(Math.min(2.5, Math.max(1, numZoom)) * 100) / 100
    : SW5E_PORTRAIT_DEFAULTS.zoom;
  const numX = Number(src.focalX);
  const focalX = Number.isFinite(numX)
    ? Math.round(Math.min(100, Math.max(0, numX)))
    : SW5E_PORTRAIT_DEFAULTS.focalX;
  const numY = Number(src.focalY);
  const focalY = Number.isFinite(numY)
    ? Math.round(Math.min(100, Math.max(0, numY)))
    : SW5E_PORTRAIT_DEFAULTS.focalY;
  const numIdx = Number(src.imageIndex);
  const imageIndex = Number.isInteger(numIdx) && numIdx >= 0 ? numIdx : 0;
  const presetId = normalizePortraitPresetId(src.presetId);
  const artworkUrl = normalizePortraitArtworkUrl(src.artworkUrl);
  const rawArtLabel = typeof src.artworkLabel === "string" ? src.artworkLabel.trim() : "";
  const artworkLabel = artworkUrl && rawArtLabel ? rawArtLabel.slice(0, 80) : "";
  const rawCustom = typeof src.customDataUrl === "string" ? src.customDataUrl.trim() : "";
  const customDataUrl = (
    rawCustom.length <= SW5E_PORTRAIT_LIMITS.maxDataUrlChars &&
    /^data:image\/(?:webp|png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i.test(rawCustom)
  ) ? rawCustom : "";
  let source = SW5E_PORTRAIT_SOURCES.includes(rawSource) ? rawSource : SW5E_PORTRAIT_DEFAULTS.source;
  if (source === "custom" && !customDataUrl) source = SW5E_PORTRAIT_DEFAULTS.source;
  if (source === "preset" && !presetId) source = SW5E_PORTRAIT_DEFAULTS.source;
  if (source === "artwork" && !artworkUrl) source = SW5E_PORTRAIT_DEFAULTS.source;
  return { source, shape, zoom, focalX, focalY, imageIndex, presetId, artworkUrl, artworkLabel, customDataUrl };
}

function hasCustomPortraitConfig(raw) {
  if (!_isPlainSessionObj(raw)) return false;
  const cfg = normalizePortraitConfig(raw);
  const def = SW5E_PORTRAIT_DEFAULTS;
  return Boolean(
    cfg.customDataUrl ||
    cfg.presetId ||
    cfg.artworkUrl ||
    cfg.source !== def.source ||
    cfg.shape !== def.shape ||
    cfg.zoom !== def.zoom ||
    cfg.focalX !== def.focalX ||
    cfg.focalY !== def.focalY ||
    cfg.imageIndex !== def.imageIndex
  );
}


const SW5E_IMPORT_TWEAK_STATUSES = Object.freeze(["pending", "kept", "removed"]);
const SW5E_IMPORT_TWEAK_MATCH_KINDS = Object.freeze(["already_calculated", "possible_rule_match", "manual"]);

function normalizeImportTweakRecord(raw, idx = 0) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : ("tweak-" + idx);
  const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "stat";
  const target = typeof raw.target === "string" ? raw.target.trim() : "";
  const field = typeof raw.field === "string" && raw.field.trim() ? raw.field.trim() : "bonus";
  const mode = raw.mode === "override" ? "override" : "bonus";
  const rawVal = raw.value;
  let value = 0;
  if (typeof rawVal === "number" && Number.isFinite(rawVal)) value = rawVal;
  else if (typeof rawVal === "string" && rawVal.trim()) value = rawVal.trim();
  else return null;
  const status = SW5E_IMPORT_TWEAK_STATUSES.includes(raw.status) ? raw.status : "pending";
  const matchKind = SW5E_IMPORT_TWEAK_MATCH_KINDS.includes(raw.matchKind) ? raw.matchKind : "manual";
  const matchedSources = Array.isArray(raw.matchedSources)
    ? raw.matchedSources
        .filter(s => s && typeof s === "object" && typeof s.name === "string" && s.name.trim())
        .map(s => ({
          kind: typeof s.kind === "string" ? s.kind.trim() : "",
          name: s.name.trim(),
          detail: typeof s.detail === "string" ? s.detail.trim() : "",
          ...(Number.isFinite(Number(s.effectValue)) ? { effectValue: Number(s.effectValue) } : {})
        }))
    : [];
  const out = {
    id,
    category,
    target,
    field,
    mode,
    value,
    statKey: typeof raw.statKey === "string" ? raw.statKey.trim() : "",
    itemId: typeof raw.itemId === "string" ? raw.itemId.trim() : "",
    elementKey: typeof raw.elementKey === "string" ? raw.elementKey.trim() : "",
    label: typeof raw.label === "string" && raw.label.trim() ? raw.label.trim() : (target || id),
    status,
    matchKind,
    matchSummary: typeof raw.matchSummary === "string" ? raw.matchSummary.trim() : "",
    matchedSources
  };
  if (Number.isFinite(Number(raw.rawValue))) out.rawValue = Number(raw.rawValue);
  return out;
}

function defaultHighLevelCasting(raw) {
  const src = _isPlainSessionObj(raw) ? raw : {};
  return {
    level4: Boolean(src.level4),
    level5: Boolean(src.level5),
    level6: Boolean(src.level6),
    level7: Boolean(src.level7),
    level8: Boolean(src.level8),
    level9: Boolean(src.level9)
  };
}

function applySharedSessionDefaults(session) {
  if (!session || typeof session !== "object") return session;
  // Numeric counters & pools (preserve explicit 0)
  if (!_isFiniteNum(session.hp)) session.hp = 0;
  if (!_isFiniteNum(session.temp)) session.temp = 0;
  if (!_isFiniteNum(session.credits)) session.credits = 0;
  if (!_isFiniteNum(session.exhaustion)) session.exhaustion = 0;
  if (!_isFiniteNum(session.forceUsed)) session.forceUsed = 0;
  if (!_isFiniteNum(session.techUsed)) session.techUsed = 0;
  if (!_isFiniteNum(session.tempForce)) session.tempForce = 0;
  if (!_isFiniteNum(session.tempTech)) session.tempTech = 0;
  if (!_isFiniteNum(session.superiorityUsed)) session.superiorityUsed = 0;
  // Boolean flags (preserve explicit false)
  if (typeof session.inspiration !== "boolean") session.inspiration = false;
  if (typeof session.trackEquipmentConsumption !== "boolean") session.trackEquipmentConsumption = true;
  session.encumbranceMode = normalizeEncumbranceMode(session.encumbranceMode);
  if (typeof session.classImprovementEnabled !== "boolean") session.classImprovementEnabled = false;
  if (typeof session.reckless !== "boolean") session.reckless = false;
  // String choices & active labels (preserve explicit "")
  if (typeof session.tempSource !== "string") session.tempSource = "";
  if (typeof session.approach !== "string") session.approach = "";
  if (typeof session.concentration !== "string") session.concentration = "";
  if (typeof session.sizeOverride !== "string") session.sizeOverride = "";
  if (typeof session.classChoice !== "string") session.classChoice = "";
  if (typeof session.channelForceChoice !== "string") session.channelForceChoice = "";
  if (typeof session.signaturePower !== "string") session.signaturePower = "";
  if (typeof session.forceAffinity !== "string") session.forceAffinity = "";
  // Nullable active state
  if (session.rage === undefined) session.rage = null;
  // Collections (arrays)
  if (!Array.isArray(session.equipped)) {
    session.equipped = [];
  } else {
    session.equipped = session.equipped
      .filter(it => it && typeof it === "object")
      .map(it => {
        if (it.attackBonus !== undefined && !_isFiniteNum(Number(it.attackBonus))) it.attackBonus = 0;
        else if (it.attackBonus !== undefined) it.attackBonus = Number(it.attackBonus);
        if (it.damageBonus !== undefined && !_isFiniteNum(Number(it.damageBonus))) it.damageBonus = 0;
        else if (it.damageBonus !== undefined) it.damageBonus = Number(it.damageBonus);
        if (it.acBonus !== undefined && !_isFiniteNum(Number(it.acBonus))) it.acBonus = 0;
        else if (it.acBonus !== undefined) it.acBonus = Number(it.acBonus);
        if (it.saveBonus !== undefined && !_isFiniteNum(Number(it.saveBonus))) it.saveBonus = 0;
        else if (it.saveBonus !== undefined) it.saveBonus = Number(it.saveBonus);
        if (it.toHitOverride !== undefined && it.toHitOverride !== null) {
          it.toHitOverride = _isFiniteNum(Number(it.toHitOverride)) ? Number(it.toHitOverride) : null;
        }
        if (it.damageOverride !== undefined && it.damageOverride !== null && typeof it.damageOverride !== "string") {
          it.damageOverride = String(it.damageOverride);
        }
        if (it.customNote !== undefined && typeof it.customNote !== "string") {
          it.customNote = "";
        }
        return it;
      });
  }
  if (!Array.isArray(session.feats)) session.feats = [];
  if (!Array.isArray(session.powers)) session.powers = [];
  if (!Array.isArray(session.maneuvers)) session.maneuvers = [];
  if (!Array.isArray(session.fightingStyles)) session.fightingStyles = [];
  if (!Array.isArray(session.fightingMasteries)) session.fightingMasteries = [];
  if (!Array.isArray(session.lightsaberForms)) session.lightsaberForms = [];
  if (!Array.isArray(session.weaponFocuses)) session.weaponFocuses = [];
  if (!Array.isArray(session.weaponSupremacies)) session.weaponSupremacies = [];
  if (!Array.isArray(session.classOptions)) session.classOptions = [];
  if (!Array.isArray(session.multiclassImprovements)) session.multiclassImprovements = [];
  if (!Array.isArray(session.effects)) session.effects = [];
  if (!Array.isArray(session.consumableEffects)) session.consumableEffects = [];
  if (!Array.isArray(session.levelHistory)) session.levelHistory = [];
  session.faction = normalizeFactionSkin(session.faction);
  session.customPalette = normalizeCustomPalette(session.customPalette);
  session.factionSymbol = normalizeFactionSymbol(session.factionSymbol);
  session.factionSymbolLayout = normalizeFactionSymbolLayout(session.factionSymbolLayout);
  session.uiDecorators = normalizeUiDecorators(session.uiDecorators);
  if (!Array.isArray(session.importTweaks)) {
    session.importTweaks = [];
  } else {
    session.importTweaks = session.importTweaks.map((tw, idx) => normalizeImportTweakRecord(tw, idx)).filter(Boolean);
  }
  if (!Array.isArray(session.companions)) {
    session.companions = [];
  } else {
    session.companions = session.companions
      .filter(c => c && typeof c === "object")
      .map((c, idx) => {
        if (!c.id || typeof c.id !== "string") c.id = "comp-" + idx;
        if (typeof c.name !== "string" || !c.name.trim()) c.name = String(c.statblock?.name || "Companion");
        if (!Array.isArray(c.conditions)) c.conditions = [];
        if (!Array.isArray(c.effects)) c.effects = [];
        if (!_isPlainSessionObj(c.rechargeSpent)) c.rechargeSpent = {};
        if (!_isPlainSessionObj(c.limitedSpent)) c.limitedSpent = {};
        if (!_isPlainSessionObj(c.spent)) c.spent = {};
        if (!_isPlainSessionObj(c.statModifiers)) c.statModifiers = {};
        if (typeof c.reactionUsed !== "boolean") c.reactionUsed = false;
        if (!_isFiniteNum(c.temp)) c.temp = 0;
        if (!_isFiniteNum(c.forceUsed)) c.forceUsed = 0;
        if (!_isFiniteNum(c.techUsed)) c.techUsed = 0;
        if (typeof c.concentration !== "string") c.concentration = "";
        if (!Array.isArray(c.selectedTraits)) {
          c.selectedTraits = [];
        } else {
          c.selectedTraits = c.selectedTraits.filter(x => typeof x === "string" && x.trim()).map(x => x.trim());
        }
        if (!_isPlainSessionObj(c.selectedTraitSnapshots)) c.selectedTraitSnapshots = {};
        if (c.overPbPenalty !== undefined && c.overPbPenalty !== null) {
          if (!_isPlainSessionObj(c.overPbPenalty) || !c.overPbPenalty.pool || !_isFiniteNum(c.overPbPenalty.amountPerTrait)) {
            c.overPbPenalty = null;
          }
        }
        c.portrait = normalizePortraitConfig(c.portrait);
        return c;
      });
  }
  // Maps (plain objects)
  if (!_isPlainSessionObj(session.approaches)) session.approaches = {};
  if (!_isPlainSessionObj(session.spent)) session.spent = {};
  const _normalizeChoiceMapArrays = (raw) => {
    if (!_isPlainSessionObj(raw)) return {};
    for (const [k, v] of Object.entries(raw)) {
      if (Array.isArray(v)) continue;
      if (typeof v === "string") {
        const trimmed = v.trim();
        if (trimmed) raw[k] = [trimmed];
        else delete raw[k];
      } else if (v == null) {
        delete raw[k];
      }
    }
    return raw;
  };
  session.classOptionChoices = _normalizeChoiceMapArrays(session.classOptionChoices);
  session.combatOptionChoices = _normalizeChoiceMapArrays(session.combatOptionChoices);
  session.speciesTraitChoices = _normalizeChoiceMapArrays(session.speciesTraitChoices);
  session.backgroundChoices = _normalizeChoiceMapArrays(session.backgroundChoices);
  session.archetypeFeatureChoices = _normalizeChoiceMapArrays(session.archetypeFeatureChoices);
  if (!_isPlainSessionObj(session.multiclassProficiencyChoices)) session.multiclassProficiencyChoices = {};
  if (typeof session.startingClassToolChoice !== "string") session.startingClassToolChoice = "";
  if (!_isPlainSessionObj(session.abilityAdjustments)) session.abilityAdjustments = {};
  if (!_isPlainSessionObj(session.skillOverrides)) session.skillOverrides = {};
  if (!_isPlainSessionObj(session.statModifiers)) session.statModifiers = {};
  if (!_isPlainSessionObj(session.elementOverrides)) session.elementOverrides = {};
  if (!_isPlainSessionObj(session.restRollValues)) session.restRollValues = {};
  if (session.infusedItem !== undefined && session.infusedItem !== null && !_isPlainSessionObj(session.infusedItem)) {
    session.infusedItem = null;
  }
  if (session.statblockState !== undefined && !_isPlainSessionObj(session.statblockState)) {
    session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
  }
  // Structured sub-objects
  if (!_isPlainSessionObj(session.death)) {
    session.death = { successes: 0, failures: 0 };
  } else {
    if (!_isFiniteNum(session.death.successes)) session.death.successes = 0;
    if (!_isFiniteNum(session.death.failures)) session.death.failures = 0;
  }
  if (!_isPlainSessionObj(session.highLevelCasting)) {
    session.highLevelCasting = defaultHighLevelCasting();
  } else {
    for (const k of ["level4", "level5", "level6", "level7", "level8", "level9"]) {
      if (typeof session.highLevelCasting[k] !== "boolean") session.highLevelCasting[k] = false;
    }
  }
  session.portrait = normalizePortraitConfig(session.portrait);
  return session;
}

function normalizeLoadedCharacter(character) {
  if (!character?.profile || !character?.session) return null;
  const {profile, session} = character;
  if (!profile.baseScores) profile.baseScores = {...(profile.scores || {})};
  if (!Array.isArray(profile.classes) || !profile.classes.length) {
    if (profile.className) {
      const baseRec = typeof classRecord === "function" ? classRecord(profile.className) : null;
      profile.classes = [{
        name: profile.className,
        levels: Number(profile.level) || 1,
        archetype: session.approach || profile.approach || "",
        hitDie: profile.hitDie || baseRec?.hitDie || 8,
        archetypeFlavor: profile.archetypeFlavor || baseRec?.archetypeFlavorName || "Archetype",
        isStarting: true
      }];
    } else {
      profile.classes = [];
    }
  } else if (!profile.isStatblock) {
    const cleanedClasses = [];
    for (const rawC of profile.classes) {
      if (!rawC || !rawC.name) continue;
      const cRec = typeof classRecord === "function" ? classRecord(rawC.name) : null;
      cleanedClasses.push({
        ...rawC,
        name: cRec?.name || String(rawC.name).trim(),
        levels: Math.max(1, Math.round(Number(rawC.levels ?? rawC.level) || 1)),
        hitDie: Number(rawC.hitDie || cRec?.hitDie) || 8,
        archetypeFlavor: rawC.archetypeFlavor || cRec?.archetypeFlavorName || "Archetype",
        isStarting: Boolean(rawC.isStarting)
      });
    }
    if (cleanedClasses.length) {
      let startIdx = cleanedClasses.findIndex(c => c.isStarting);
      if (startIdx < 0) startIdx = 0;
      const startingEntry = cleanedClasses.splice(startIdx, 1)[0];
      startingEntry.isStarting = true;
      for (const sec of cleanedClasses) sec.isStarting = false;
      profile.classes = [startingEntry, ...cleanedClasses];
      profile.className = startingEntry.name;
      profile.hitDie = startingEntry.hitDie;
      if (profile.archetypeFlavor !== undefined || profile.classes.length > 1) {
        profile.archetypeFlavor = startingEntry.archetypeFlavor;
      }
      if (profile.classes.length > 1) {
        const sumLevels = profile.classes.reduce((s, c) => s + c.levels, 0);
        profile.level = Math.max(1, Math.min(20, sumLevels));
      } else if (!Number.isFinite(Number(profile.level)) || Number(profile.level) < 1) {
        profile.level = Math.max(1, Math.min(20, startingEntry.levels));
      }
      if (profile.proficiency !== undefined || profile.classes.length > 1) {
        profile.proficiency = Math.floor((Math.max(1, Number(profile.level) || 1) - 1) / 4) + 2;
      }
    }
  }
  if (!profile.baseTraining) profile.baseTraining = {...(profile.training || {})};
  if (!profile.explicitTraining) profile.explicitTraining = {};
  profile.characteristics = normalizeCharacteristics(profile.characteristics);
  if (typeof profile.notes !== "string") profile.notes = "";
  if (!Array.isArray(profile.customLanguages)) profile.customLanguages = [];
  if (!Array.isArray(profile.customProficiencies)) profile.customProficiencies = [];
  if (typeof profile.speciesHalfHumanParent === "string") {
    const hhTrim = profile.speciesHalfHumanParent.trim();
    if (hhTrim) profile.speciesHalfHumanParent = hhTrim;
    else delete profile.speciesHalfHumanParent;
  } else if (profile.speciesHalfHumanParent !== undefined) {
    delete profile.speciesHalfHumanParent;
  }
  if (_isPlainSessionObj(profile.speciesAsi)) {
    const cleanAsi = {};
    for (const ab of ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]) {
      const v = Number(profile.speciesAsi[ab]);
      if (Number.isFinite(v) && v > 0) cleanAsi[ab] = Math.round(v);
    }
    if (Object.keys(cleanAsi).length) profile.speciesAsi = cleanAsi;
    else delete profile.speciesAsi;
  } else if (profile.speciesAsi !== undefined) {
    delete profile.speciesAsi;
  }
  if (_isPlainSessionObj(profile.backgroundFeature)) {
    const bfName = typeof profile.backgroundFeature.name === "string" ? profile.backgroundFeature.name.trim() : "";
    if (bfName) {
      profile.backgroundFeature = {
        name: bfName,
        text: typeof profile.backgroundFeature.text === "string" ? profile.backgroundFeature.text : ""
      };
    } else {
      profile.backgroundFeature = null;
    }
  }

  // Legacy session migrations whose fallbacks derive from profile (must run before shared defaults)
  if (!Array.isArray(session.powers)) {
    session.powers = [...new Set([
      ...(profile.forcePowers || []),
      ...(profile.customForcePowers || []),
      ...(profile.techPowers || []),
      ...(profile.customTechPowers || [])
    ])];
  }
  if (!Array.isArray(session.maneuvers)) session.maneuvers = [...(profile.maneuvers || [])];
  if (typeof session.forceAffinity !== "string") {
    const cfNames = (profile.customFeatures || []).map(f => String(f.name || "").toLowerCase());
    session.forceAffinity = cfNames.some(n => /\bashla\b/.test(n)) ? "Ashla"
      : cfNames.some(n => /\bbendu\b/.test(n)) ? "Bendu"
      : cfNames.some(n => /\bbogan\b/.test(n)) ? "Bogan" : "";
  }
  {
    const totals = {};
    for (const c of profile.classes) {
      const key = "d" + (c.hitDie || (typeof classRecord === "function" ? classRecord(c.name)?.hitDie : 8) || 8);
      totals[key] = (totals[key] || 0) + (Number(c.levels || c.level) || 0);
    }
    if (!Object.keys(totals).length && profile?.isStatblock && profile?.statblock && typeof hitDiceMaxByDie === "function") {
      for (const hd of hitDiceMaxByDie(profile)) {
        totals[hd.key] = hd.max;
      }
    }
    if (!_isPlainSessionObj(session.hitDiceByDie)) {
      if (Object.keys(totals).length === 1 && _isFiniteNum(session.hitDice)) {
        const onlyKey = Object.keys(totals)[0];
        session.hitDiceByDie = { [onlyKey]: clamp(session.hitDice, 0, totals[onlyKey]) };
      } else if (Object.keys(totals).length) {
        session.hitDiceByDie = { ...totals };
      } else {
        session.hitDiceByDie = {};
      }
    } else if (!profile.isStatblock && Object.keys(totals).length) {
      for (const existingKey of Object.keys(session.hitDiceByDie)) {
        if (!(existingKey in totals)) delete session.hitDiceByDie[existingKey];
      }
      let hdSum = 0;
      for (const [k, maxVal] of Object.entries(totals)) {
        const prevVal = Number(session.hitDiceByDie[k]);
        const clampedVal = Number.isFinite(prevVal) ? Math.max(0, Math.min(maxVal, Math.floor(prevVal))) : maxVal;
        session.hitDiceByDie[k] = clampedVal;
        hdSum += clampedVal;
      }
      session.hitDice = hdSum;
    }
  }

  // Apply shared session defaults (identical between fresh import and reload/restore)
  applySharedSessionDefaults(session);

  // Post-default legacy migrations
  if (session.approach && profile.className && !session.approaches[profile.className]) {
    session.approaches[profile.className] = session.approach;
  }
  if (!_isFiniteNum(session.hitDice)) {
    session.hitDice = Object.values(session.hitDiceByDie).reduce((s, n) => s + (_isFiniteNum(n) ? n : 0), 0);
  }
  for (const item of session.equipped) {
    // Turn and attack scope cannot be recovered from the old persisted toggles.
    delete item.defensiveActive;
    delete item.direActive;
  }
  if (typeof reconcileCharacterChoices === "function") reconcileCharacterChoices(profile, session, { markReconciled: true });
  return character;
}

const windowNamePrefix = "SW5E_STATE_V1:";

function _slotDisplayName(character, fallback = "Unnamed character") {
  const raw = String(character?.profile?.name || "").trim();
  return raw || fallback;
}

function formatCharacterSlotSubtitle(character) {
  if (!character?.profile) return "";
  const { profile, session } = character;
  if (profile.isStatblock && profile.statblock) {
    const sb = profile.statblock;
    const baseType = String(sb.creatureType || "").trim();
    const typePart = baseType ? (baseType + (sb.subtype ? " (" + sb.subtype + ")" : "")) : (sb.subtype ? String(sb.subtype) : "");
    const typeLine = [sb.size, typePart].filter(Boolean).join(" ");
    return "CR " + (sb.cr ?? "0") + (typeLine ? " · " + typeLine : "");
  }
  const parts = [];
  if (Number.isFinite(Number(profile.level)) && Number(profile.level) > 0) {
    parts.push("Level " + Number(profile.level));
  }
  if (profile.species) parts.push(String(profile.species));
  const mc = typeof characterClasses === "function" ? characterClasses(profile, session) : [];
  const clsDisp = typeof formatClassSummary === "function"
    ? formatClassSummary(profile, session)
    : (profile.className || "");
  if (mc.length > 1 && clsDisp) {
    return (parts.length ? parts.join(" ") + " · " : "") + clsDisp;
  }
  if (profile.className) parts.push(String(profile.className));
  return parts.join(" ");
}

function _makeSlotRecord(character, opts = {}) {
  const normalized = normalizeLoadedCharacter(character);
  if (!normalized) return null;
  const now = opts.updatedAt || new Date().toISOString();
  const id = String(opts.id || "").trim() || ("slot-" + newID());
  const name = String(opts.name || "").trim() || _slotDisplayName(normalized);
  return {
    id,
    name,
    updatedAt: now,
    character: normalized
  };
}

let _saveSeqCounter = 0;
let _lastSavedAtMs = 0;

function _parseTimestampMs(raw) {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== "string" || !raw.trim()) return 0;
  const ms = Date.parse(raw.trim());
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

function _normalizeSaveSeq(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function _syncSaveFreshnessClock(state) {
  if (!state || typeof state !== "object") return;
  const seq = _normalizeSaveSeq(state.saveSeq);
  if (seq > _saveSeqCounter) _saveSeqCounter = seq;
  const ms = _parseTimestampMs(state.savedAt);
  if (ms > _lastSavedAtMs) _lastSavedAtMs = ms;
}

function _nextSaveMeta() {
  const nowMs = Math.max(Date.now(), _lastSavedAtMs);
  _lastSavedAtMs = nowMs;
  _saveSeqCounter += 1;
  const meta = {
    savedAt: new Date(nowMs).toISOString(),
    saveSeq: _saveSeqCounter
  };
  if (typeof app === "object" && app) {
    app.savedAt = meta.savedAt;
    app.saveSeq = meta.saveSeq;
  }
  return meta;
}

function compareStoredStateFreshness(a, b) {
  const aMs = Number.isFinite(a?.savedAtMs) ? a.savedAtMs : _parseTimestampMs(a?.savedAt);
  const bMs = Number.isFinite(b?.savedAtMs) ? b.savedAtMs : _parseTimestampMs(b?.savedAt);
  if (aMs !== bMs) return aMs - bMs;
  const aSeq = _normalizeSaveSeq(a?.saveSeq);
  const bSeq = _normalizeSaveSeq(b?.saveSeq);
  if (aSeq !== bSeq) return aSeq - bSeq;
  const aTier = Number.isFinite(a?.tier) ? a.tier : 99;
  const bTier = Number.isFinite(b?.tier) ? b.tier : 99;
  return bTier - aTier;
}

function parseStoredState(raw) {
  if (!raw) return null;
  let stored;
  try {
    stored = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return null;

  // Schema 2: multi-character local slot store
  if (stored.schema === 2 && Array.isArray(stored.slots) && Array.isArray(stored.history)) {
    const slots = [];
    const seenIds = new Set();
    let maxSlotUpdatedAtMs = 0;
    for (const rawSlot of stored.slots) {
      if (!rawSlot || !rawSlot.character?.profile || !rawSlot.character?.session) continue;
      const rawSlotMs = _parseTimestampMs(rawSlot.updatedAt);
      if (rawSlotMs > maxSlotUpdatedAtMs) maxSlotUpdatedAtMs = rawSlotMs;
      const rec = _makeSlotRecord(rawSlot.character, {
        id: rawSlot.id && !seenIds.has(String(rawSlot.id)) ? String(rawSlot.id) : ("slot-" + newID()),
        name: rawSlot.name,
        updatedAt: rawSlot.updatedAt
      });
      if (!rec) continue;
      seenIds.add(rec.id);
      slots.push(rec);
    }
    let activeSlotId = typeof stored.activeSlotId === "string" && slots.some(s => s.id === stored.activeSlotId)
      ? stored.activeSlotId
      : null;
    let activeChar = activeSlotId ? slots.find(s => s.id === activeSlotId).character : null;
    // Preserve in-memory app.character mutations when parseStoredState(JSON.stringify(app)) is called
    if (stored.character && stored.character.profile && stored.character.session) {
      const normTop = normalizeLoadedCharacter(stored.character);
      if (normTop) {
        if (activeSlotId) {
          const target = slots.find(s => s.id === activeSlotId);
          target.character = normTop;
          target.name = _slotDisplayName(normTop, target.name);
          activeChar = normTop;
        } else {
          const created = _makeSlotRecord(normTop);
          slots.push(created);
          activeSlotId = created.id;
          activeChar = created.character;
        }
      }
    }
    const explicitSavedAtMs = _parseTimestampMs(stored.savedAt);
    const effectiveSavedAtMs = explicitSavedAtMs > 0 ? explicitSavedAtMs : maxSlotUpdatedAtMs;
    const savedAt = effectiveSavedAtMs > 0 ? new Date(effectiveSavedAtMs).toISOString() : "";
    const saveSeq = _normalizeSaveSeq(stored.saveSeq);
    const theme = normalizeBaseTheme(stored.theme, Boolean(stored.light));
    const abilityDisplayMode = normalizeAbilityDisplayMode(stored.abilityDisplayMode);
    const hideUnavailableConditionalActions = normalizeHideUnavailableConditionalActions(stored.hideUnavailableConditionalActions);
    const alignmentForceColor = normalizeAlignmentForceColor(stored.alignmentForceColor);
    const sheetWidth = normalizeSheetWidth(stored.sheetWidth);
    return {
      schema: 2,
      savedAt,
      saveSeq,
      activeSlotId,
      slots,
      character: activeChar,
      history: _expandHistoryFromStorage(stored.history, activeChar),
      theme,
      light: theme === "light",
      abilityDisplayMode,
      hideUnavailableConditionalActions,
      alignmentForceColor,
      sheetWidth
    };
  }

  // Schema 1 (legacy single-character save): seamlessly migrate into slot store without data loss
  if (stored.schema === 1 && Array.isArray(stored.history) &&
      (!stored.character || (stored.character.profile && stored.character.session))) {
    const normalized = normalizeLoadedCharacter(stored.character);
    const slots = [];
    let activeSlotId = null;
    if (normalized) {
      const migrated = _makeSlotRecord(normalized, {
        id: normalized.profile?.id ? ("slot-" + String(normalized.profile.id)) : ("slot-" + newID())
      });
      if (migrated) {
        slots.push(migrated);
        activeSlotId = migrated.id;
      }
    }
    const explicitSavedAtMs = _parseTimestampMs(stored.savedAt) || _parseTimestampMs(stored.updatedAt);
    const savedAt = explicitSavedAtMs > 0 ? new Date(explicitSavedAtMs).toISOString() : "";
    const saveSeq = _normalizeSaveSeq(stored.saveSeq);
    const theme = normalizeBaseTheme(stored.theme, Boolean(stored.light));
    const abilityDisplayMode = normalizeAbilityDisplayMode(stored.abilityDisplayMode);
    const hideUnavailableConditionalActions = normalizeHideUnavailableConditionalActions(stored.hideUnavailableConditionalActions);
    const alignmentForceColor = normalizeAlignmentForceColor(stored.alignmentForceColor);
    const sheetWidth = normalizeSheetWidth(stored.sheetWidth);
    return {
      schema: 2,
      savedAt,
      saveSeq,
      activeSlotId,
      slots,
      character: activeSlotId ? slots[0].character : null,
      history: stored.history,
      theme,
      light: theme === "light",
      abilityDisplayMode,
      hideUnavailableConditionalActions,
      alignmentForceColor,
      sheetWidth
    };
  }
  return null;
}

function readSavedState() {
  const getters = [
    () => (typeof localStorage !== "undefined" ? localStorage.getItem(storageKey) : null),
    () => (typeof sessionStorage !== "undefined" ? sessionStorage.getItem(storageKey) : null),
    () => (typeof window !== "undefined" && typeof window.name === "string" && window.name.startsWith(windowNamePrefix)
      ? window.name.slice(windowNamePrefix.length) : null)
  ];
  let best = null;
  for (let tier = 0; tier < getters.length; tier++) {
    try {
      const parsed = parseStoredState(getters[tier]());
      if (!parsed) continue;
      const candidate = {
        state: parsed,
        savedAtMs: _parseTimestampMs(parsed.savedAt),
        saveSeq: _normalizeSaveSeq(parsed.saveSeq),
        tier
      };
      if (!best || compareStoredStateFreshness(candidate, best) > 0) {
        best = candidate;
      }
    } catch {}
  }
  if (best) {
    _syncSaveFreshnessClock(best.state);
    return best.state;
  }
  return { schema: 2, savedAt: "", saveSeq: 0, activeSlotId: null, slots: [], character: null, history: [], theme: DEFAULT_BASE_THEME, light: false, abilityDisplayMode: DEFAULT_ABILITY_DISPLAY_MODE, hideUnavailableConditionalActions: DEFAULT_HIDE_UNAVAILABLE_CONDITIONAL_ACTIONS, alignmentForceColor: DEFAULT_ALIGNMENT_FORCE_COLOR, sheetWidth: DEFAULT_SHEET_WIDTH };
}

let app = readSavedState();
let notice = storageIssue;

function _ensureSlotsState() {
  if (!Array.isArray(app.slots)) app.slots = [];
  if (app.schema !== 2) app.schema = 2;
  if (app.activeSlotId && !app.slots.some(s => s.id === app.activeSlotId)) {
    app.activeSlotId = null;
  }
}

function syncActiveSlot() {
  _ensureSlotsState();
  if (!app.character) {
    app.activeSlotId = null;
    return null;
  }
  let slot = app.activeSlotId ? app.slots.find(s => s.id === app.activeSlotId) : null;
  if (!slot) {
    slot = _makeSlotRecord(app.character);
    if (!slot) return null;
    app.slots.push(slot);
    app.activeSlotId = slot.id;
    app.character = slot.character;
    return slot;
  }
  slot.character = app.character;
  const profName = String(app.character?.profile?.name || "").trim();
  if (profName) slot.name = profName;
  slot.updatedAt = new Date().toISOString();
  return slot;
}

let _saveTimer = null;
let _savePending = false;
let _saveWriteCount = 0;
let _saveScheduledCount = 0;

function getPersistenceStats() {
  return {
    writeCount: _saveWriteCount,
    scheduledCount: _saveScheduledCount,
    pending: _savePending
  };
}

function _clearFallbackStorageTiers(fromTier = 1) {
  if (fromTier <= 1) {
    try {
      if (typeof sessionStorage !== "undefined" && (typeof localStorage === "undefined" || sessionStorage !== localStorage) && typeof sessionStorage.removeItem === "function") {
        sessionStorage.removeItem(storageKey);
      }
    } catch {}
  }
  if (fromTier <= 2) {
    try {
      if (typeof window !== "undefined" && typeof window.name === "string" && window.name.startsWith(windowNamePrefix)) {
        window.name = "";
      }
    } catch {}
  }
}

function _serializeApp(keepHistory = null, meta = null) {
  syncActiveSlot();
  const saveMeta = meta && typeof meta === "object" && typeof meta.savedAt === "string"
    ? meta
    : _nextSaveMeta();
  const rawHist = keepHistory === null
    ? (app.history || [])
    : (keepHistory > 0 ? (app.history || []).slice(-keepHistory) : []);
  const hist = _compactHistoryForStorage(rawHist, app.character);
  const theme = normalizeBaseTheme(app.theme, Boolean(app.light));
  const abilityDisplayMode = normalizeAbilityDisplayMode(app.abilityDisplayMode);
  const hideUnavailableConditionalActions = normalizeHideUnavailableConditionalActions(app.hideUnavailableConditionalActions);
  const alignmentForceColor = normalizeAlignmentForceColor(app.alignmentForceColor);
  const sheetWidth = normalizeSheetWidth(app.sheetWidth);
  return JSON.stringify({
    schema: 2,
    savedAt: saveMeta.savedAt,
    saveSeq: _normalizeSaveSeq(saveMeta.saveSeq),
    activeSlotId: app.activeSlotId || null,
    slots: app.slots,
    history: hist,
    theme,
    light: theme === "light",
    abilityDisplayMode,
    hideUnavailableConditionalActions,
    alignmentForceColor,
    sheetWidth
  });
}

const _STORAGE_FALLBACK_NOTICES = Object.freeze(new Set([
  "Saved for this session — use Sheet ▾ → Export character to save permanently.",
  "Saved in tab memory — survives reload; use Export character to keep permanently.",
  "Browser storage unavailable (browser storage restricted). Use Export character to save."
]));

function _clearStorageFallbackNotice() {
  if (_STORAGE_FALLBACK_NOTICES.has(notice)) notice = "";
}

function _writeStateToStorage() {
  _saveWriteCount++;
  const meta = _nextSaveMeta();
  const payload = _serializeApp(null, meta);
  const slimPayload = keep => _serializeApp(keep, meta);
  try {
    localStorage.setItem(storageKey, payload);
    _clearFallbackStorageTiers(1);
    _clearStorageFallbackNotice();
    return;
  } catch (err) {
    const errName = String(err?.name || "");
    const isQuota = /quota/i.test(errName) || err?.code === 22 || err?.code === 1014;
    if (isQuota) {
      for (const keep of [5, 0]) {
        try {
          localStorage.setItem(storageKey, slimPayload(keep));
          _clearFallbackStorageTiers(1);
          _clearStorageFallbackNotice();
          return;
        } catch {}
      }
    }
  }
  // Fallback Tier 2: sessionStorage (survives reload in this tab)
  try {
    if (typeof sessionStorage !== "undefined") {
      for (const keep of [null, 5, 0]) {
        try {
          sessionStorage.setItem(storageKey, keep === null ? payload : slimPayload(keep));
          _clearFallbackStorageTiers(2);
          notice = "Saved for this session — use Sheet ▾ → Export character to save permanently.";
          return;
        } catch {}
      }
    }
  } catch {}
  // Fallback Tier 3: window.name (survives reload even on strict file:// where localStorage & sessionStorage are blocked)
  try {
    if (typeof window !== "undefined") {
      window.name = windowNamePrefix + payload;
      notice = "Saved in tab memory — survives reload; use Export character to keep permanently.";
      return;
    }
  } catch {
    try {
      if (typeof window !== "undefined") {
        window.name = windowNamePrefix + slimPayload(0);
        notice = "Saved in tab memory — survives reload; use Export character to keep permanently.";
        return;
      }
    } catch {}
  }
  notice = "Browser storage unavailable (browser storage restricted). Use Export character to save.";
}

function flushSave() {
  if (_saveTimer !== null && typeof clearTimeout === "function") {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
  _savePending = false;
  _writeStateToStorage();
}

function scheduleSave(delayMs = SAVE_DEBOUNCE_MS) {
  _saveScheduledCount++;
  _savePending = true;
  if (typeof setTimeout === "function" && delayMs > 0) {
    if (_saveTimer !== null && typeof clearTimeout === "function") clearTimeout(_saveTimer);
    _saveTimer = setTimeout(() => {
      _saveTimer = null;
      if (_savePending) flushSave();
    }, delayMs);
    return;
  }
  flushSave();
}

function save(opts = {}) {
  if (opts && opts.defer === true) {
    scheduleSave(typeof opts.delayMs === "number" ? opts.delayMs : SAVE_DEBOUNCE_MS);
    return;
  }
  flushSave();
}

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  const _flushIfPending = () => { if (_savePending) flushSave(); };
  window.addEventListener("pagehide", _flushIfPending);
  window.addEventListener("beforeunload", _flushIfPending);
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && _savePending) flushSave();
    });
  }
}

function listCharacterSlots() {
  _ensureSlotsState();
  return app.slots.map(slot => ({
    id: slot.id,
    name: slot.name || _slotDisplayName(slot.character),
    subtitle: formatCharacterSlotSubtitle(slot.character),
    level: Number(slot.character?.profile?.level) || 0,
    isStatblock: Boolean(slot.character?.profile?.isStatblock),
    portrait: typeof resolveCharacterPortrait === "function"
      ? resolveCharacterPortrait(slot.character?.profile, slot.character?.session)
      : null,
    updatedAt: slot.updatedAt || "",
    active: slot.id === app.activeSlotId
  }));
}

function getActiveCharacterSlot() {
  _ensureSlotsState();
  if (!app.activeSlotId) return null;
  return app.slots.find(s => s.id === app.activeSlotId) || null;
}

function createCharacterSlot(character, opts = {}) {
  _ensureSlotsState();
  if (app.activeSlotId) syncActiveSlot();
  const activate = opts.activate !== false;
  const rec = _makeSlotRecord(structuredClone(character), { name: opts.name });
  if (!rec) return null;
  app.slots.push(rec);
  if (activate) {
    app.activeSlotId = rec.id;
    app.character = rec.character;
    app.history = [];
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  }
  if (opts.notice !== undefined) {
    notice = opts.notice;
  } else if (activate) {
    notice = "Saved character " + rec.name;
  }
  save();
  if (opts.render !== false && typeof render === "function") render();
  return rec;
}

function createCharacterSlotsBatch(characters, opts = {}) {
  _ensureSlotsState();
  if (!Array.isArray(characters) || !characters.length) return [];
  if (app.activeSlotId) syncActiveSlot();
  const prevSlotId = app.activeSlotId || null;
  const prevChar = app.character ? structuredClone(app.character) : null;
  const created = [];
  for (const ch of characters) {
    if (!ch || typeof ch !== "object") continue;
    const rec = _makeSlotRecord(structuredClone(ch));
    if (!rec) continue;
    app.slots.push(rec);
    created.push(rec);
  }
  if (!created.length) return [];
  const activate = opts.activate !== false;
  const activateIdx = Number.isInteger(opts.activateIndex) && opts.activateIndex >= 0 && opts.activateIndex < created.length
    ? opts.activateIndex
    : 0;
  if (activate) {
    app.activeSlotId = created[activateIdx].id;
    app.character = created[activateIdx].character;
    app.history = [];
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  }
  if (opts.recordUndo !== false) {
    const undoLabel = opts.undoLabel || (created.length === 1
      ? ("Import statblock: " + created[0].name)
      : ("Import " + created.length + " statblocks"));
    app.history.push({
      label: undoLabel,
      slotUndo: {
        createdSlotIds: created.map(r => r.id),
        previousSlotId: prevSlotId,
        previousCharacter: prevChar
      }
    });
    if (app.history.length > historyLimit) app.history.shift();
  }
  const finalNotice = opts.notice !== undefined
    ? opts.notice
    : (created.length === 1
      ? ("Saved character " + created[0].name)
      : ("Imported " + created.length + " statblocks into saved slots"));
  notice = finalNotice;
  save();
  if (opts.notice !== undefined) notice = finalNotice;
  if (opts.render !== false && typeof render === "function") render();
  return created;
}

function switchCharacterSlot(slotId) {
  _ensureSlotsState();
  syncActiveSlot();
  const target = app.slots.find(s => s.id === slotId);
  if (!target) return false;
  if (app.activeSlotId === target.id && app.character === target.character) {
    return true;
  }
  app.activeSlotId = target.id;
  app.character = target.character;
  app.history = [];
  if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  target.updatedAt = new Date().toISOString();
  notice = "Switched to " + (target.name || _slotDisplayName(target.character));
  save();
  if (typeof render === "function") render();
  return true;
}

function renameCharacterSlot(slotId, newName) {
  _ensureSlotsState();
  const trimmed = String(newName || "").trim();
  if (!trimmed) return false;
  const target = app.slots.find(s => s.id === slotId);
  if (!target) return false;
  target.name = trimmed;
  if (target.character?.profile) target.character.profile.name = trimmed;
  target.updatedAt = new Date().toISOString();
  if (target.id === app.activeSlotId && app.character?.profile) {
    app.character.profile.name = trimmed;
  }
  notice = "Renamed character to " + trimmed;
  save();
  if (typeof render === "function") render();
  return true;
}

function duplicateCharacterSlot(slotId, opts = {}) {
  _ensureSlotsState();
  syncActiveSlot();
  const source = app.slots.find(s => s.id === slotId);
  if (!source) return null;
  const clone = structuredClone(source.character);
  const baseName = source.name || _slotDisplayName(clone);
  const copyName = baseName + " (Copy)";
  if (clone.profile) {
    clone.profile.name = copyName;
    clone.profile.id = newID();
  }
  const activate = opts.activate !== false;
  return createCharacterSlot(clone, {
    activate,
    name: copyName,
    notice: "Duplicated " + baseName,
    render: opts.render
  });
}

function deleteCharacterSlot(slotId) {
  _ensureSlotsState();
  const idx = app.slots.findIndex(s => s.id === slotId);
  if (idx < 0) return false;
  const [removed] = app.slots.splice(idx, 1);
  const removedName = removed.name || _slotDisplayName(removed.character);
  if (app.activeSlotId === slotId) {
    const next = app.slots[idx] || app.slots[idx - 1] || app.slots[0] || null;
    app.activeSlotId = next ? next.id : null;
    app.character = next ? next.character : null;
    app.history = [];
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  }
  notice = "Deleted " + removedName;
  save();
  if (typeof render === "function") render();
  return true;
}

function closeActiveCharacter() {
  _ensureSlotsState();
  syncActiveSlot();
  app.activeSlotId = null;
  app.character = null;
  app.history = [];
  if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  notice = "";
  save();
  if (typeof render === "function") render();
}

function transact(label, change) {
  const previous = app.character;
  const nextChar = change(structuredClone(app.character));
  const auditDirty = _didBuildOrInventoryChange(previous, nextChar);
  app.character = nextChar;
  app.history.push({ label, character: previous });
  if (app.history.length > historyLimit) app.history.shift();
  const concNote = app.character?.session?._lastConcentrationPrompt;
  if (concNote) delete app.character.session._lastConcentrationPrompt;
  notice = concNote ? (label + " · " + concNote) : label;
  if (auditDirty) {
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  } else if (typeof carryForwardCharacterAuditCache === "function") {
    carryForwardCharacterAuditCache(previous, nextChar);
  }
  const renderScope = classifyRenderScope(previous, nextChar);
  syncActiveSlot();
  scheduleSave();
  if (typeof render === "function") render(renderScope);
}

function update(label, change) {
  transact(label, character => {
    change(character.session, character.profile);
    if (typeof pruneStaleEffects === "function") pruneStaleEffects(character.profile, character.session);
    character.session.hp = Math.min(character.session.hp, hitPointMaximum(character.profile, character.session));
    if (conditionState(character.session, character.profile).dead) {
      endRage(character.session);
      if (typeof endConcentration === "function") endConcentration(character.session);
    }
    return character;
  });
}

function undo() {
  const previous = app.history.pop();
  if (!previous) return;
  if (previous.slotUndo) {
    _ensureSlotsState();
    const { createdSlotId, createdSlotIds, previousSlotId, previousCharacter } = previous.slotUndo;
    const idsToRemove = Array.isArray(createdSlotIds)
      ? createdSlotIds
      : (createdSlotId ? [createdSlotId] : []);
    for (const rid of idsToRemove) {
      const idx = app.slots.findIndex(s => s.id === rid);
      if (idx >= 0) app.slots.splice(idx, 1);
    }
    const prevSlot = previousSlotId ? app.slots.find(s => s.id === previousSlotId) : null;
    app.activeSlotId = prevSlot ? prevSlot.id : null;
    app.character = prevSlot ? prevSlot.character : (previousCharacter || null);
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
    notice = "Undid " + previous.label.toLowerCase();
    save();
    if (typeof render === "function") render();
    return;
  }
  const currentChar = app.character;
  const restoredChar = previous.character;
  const auditDirty = _didBuildOrInventoryChange(currentChar, restoredChar);
  app.character = restoredChar;
  if (typeof previous.previousTheme === "string") {
    app.theme = normalizeBaseTheme(previous.previousTheme, Boolean(previous.previousLight));
    app.light = app.theme === "light";
  }
  if (auditDirty) {
    if (typeof markCharacterAuditDirty === "function") markCharacterAuditDirty();
  } else if (typeof carryForwardCharacterAuditCache === "function") {
    carryForwardCharacterAuditCache(currentChar, restoredChar);
  }
  const themeChanged = typeof previous.previousTheme === "string";
  const renderScope = themeChanged ? { full: true } : classifyRenderScope(currentChar, restoredChar);
  notice = "Undid " + previous.label.toLowerCase();
  syncActiveSlot();
  scheduleSave();
  if (typeof render === "function") render(renderScope);
}

function exportStateJSON() {
  if (!app.character) return "";
  return JSON.stringify({
    format: "sw5e-character-viewer-backup",
    schema: 1,
    exportedAt: new Date().toISOString(),
    character: app.character
  }, null, 2);
}
