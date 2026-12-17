/* ============================================================================
 * SW5e Character Viewer — Shared Pure Turn-Economy & Initiative Engine
 * Lazy-loaded (excluded from index.html, precached in sw.js).
 * Zero DOM reads, zero global app.character reads, null-safe.
 * Shared by Player Initiative Mode (session.playerCombat) and GM Combat Tracker.
 * ============================================================================ */

const TURN_ECONOMY_DURATION_UNIT_ROUNDS = Object.freeze({
  round: 1,
  minute: 10,
  hour: 600,
  day: 14400
});

const TURN_ECONOMY_FULL_LOCKOUT_CONDITIONS = Object.freeze([
  { key: "dead", label: "Dead" },
  { key: "unconscious", label: "Unconscious" },
  { key: "paralyzed", label: "Paralyzed" },
  { key: "petrified", label: "Petrified" },
  { key: "stunned", label: "Stunned" },
  { key: "incapacitated", label: "Incapacitated" }
]);

const TURN_ECONOMY_NO_REACTION_CONDITIONS = Object.freeze(new Set([
  "dead",
  "unconscious",
  "paralyzed",
  "petrified",
  "stunned",
  "incapacitated",
  "shocked"
]));

function _teClone(val) {
  if (val === null || val === undefined || typeof val !== "object") return val;
  if (typeof structuredClone === "function") {
    try { return structuredClone(val); } catch {}
  }
  return JSON.parse(JSON.stringify(val));
}

function _teIsPlainObj(v) {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function _teInt(v, fallback = 0, min = null) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  const t = Math.trunc(n);
  return min !== null ? Math.max(min, t) : t;
}

function _teFiniteOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function _teNormName(raw) {
  if (typeof normalizeName === "function") return normalizeName(raw);
  return String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _teNormalizeTriggerEventList(raw) {
  if (Array.isArray(raw)) {
    return raw.map(x => String(x || "").trim()).filter(Boolean);
  }
  const s = String(raw || "").trim();
  return s ? [s] : [];
}

function _teNormalizeSlot(slot) {
  const raw = String(slot || "").trim().toLowerCase();
  if (!raw) return "";
  if (raw === "action" || raw === "actions" || raw === "1 action" || raw === "combat.action") return "action";
  if (raw === "attack" || raw === "attacks" || raw === "weapon" || raw === "weapon-attack") return "attack";
  if (raw === "bonus" || raw === "bonus action" || raw === "bonusaction" || raw === "1 bonus action" || raw === "combat.bonus") return "bonus";
  if (raw === "reaction" || raw === "reactions" || raw === "1 reaction" || raw === "combat.reaction") return "reaction";
  if (raw === "extraaction" || raw === "extra-action" || raw === "extra_action" || raw === "actionsurge" || raw === "action surge") return "extraAction";
  if (raw === "objectinteraction" || raw === "object_interaction" || raw === "object-interaction" || raw === "oi") return "objectInteraction";
  if (raw === "freeoi" || raw === "free_oi" || raw === "free-oi") return "freeOi";
  if (raw === "specialreaction" || raw === "special_reaction" || raw === "special-reaction") return "specialReaction";
  if (raw === "dash") return "dash";
  if (raw === "disengage") return "disengage";
  if (raw === "leveledpower" || raw === "leveled_power") return "leveledPower";
  if (raw === "bonuspower" || raw === "bonus_power") return "bonusPower";
  if (raw === "special" || raw === "free" || raw === "no action" || raw === "noaction" || raw === "combat.special") return "special";
  return "";
}

function _teInterpolate(text, profile, session, opts = null) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  if (typeof interpolateRuleTokens === "function" && profile) {
    try { return interpolateRuleTokens(raw, profile, session || {}, opts || undefined); } catch {}
  }
  return raw;
}

/* ---------- 1. Canonical Turn-Economy Factory & Normalizer ---------- */

function createDefaultTurnEconomy(reactionUsed = false) {
  return {
    actionsSpent: 0,
    extraActionsGranted: 0,
    bonusActionsSpent: 0,
    attacksUsedInAction: 0,
    attackActionActive: false,
    reactionUsed: Boolean(reactionUsed),
    reactionsSpentThisRound: reactionUsed ? 1 : 0,
    lastReactionTurnStamp: "",
    objectInteractionUsed: false,
    objectInteractionCount: 0,
    leveledTurnPowerCast: false,
    bonusPowerCast: false,
    leveledActionPowerCast: false,
    dashed: false,
    disengaged: false,
    freeInterruptsUsedTurn: {},
    freeInterruptsUsedRound: {}
  };
}

function normalizeTurnEconomy(raw, fallbackReactionUsed = false) {
  const src = _teIsPlainObj(raw) ? raw : {};
  const reactionUsed = src.reactionUsed !== undefined
    ? Boolean(src.reactionUsed)
    : Boolean(fallbackReactionUsed);
  const leveledActionPowerCast = Boolean(src.leveledActionPowerCast);
  const bonusPowerCast = Boolean(src.bonusPowerCast);
  const leveledTurnPowerCast = Boolean(src.leveledTurnPowerCast || leveledActionPowerCast);
  const objectInteractionCount = _teInt(src.objectInteractionCount, src.objectInteractionUsed ? 1 : 0, 0);
  const objectInteractionUsed = Boolean(src.objectInteractionUsed || objectInteractionCount > 0);

  const cleanCountMap = obj => {
    const out = {};
    if (!_teIsPlainObj(obj)) return out;
    for (const [k, v] of Object.entries(obj)) {
      const key = String(k || "").trim();
      const n = _teInt(v, 0, 0);
      if (key && n > 0) out[key] = n;
    }
    return out;
  };

  const out = {
    actionsSpent: _teInt(src.actionsSpent, 0, 0),
    extraActionsGranted: _teInt(src.extraActionsGranted, 0, 0),
    bonusActionsSpent: _teInt(src.bonusActionsSpent, 0, 0),
    attacksUsedInAction: _teInt(src.attacksUsedInAction, 0, 0),
    attackActionActive: Boolean(src.attackActionActive),
    reactionUsed,
    reactionsSpentThisRound: src.reactionsSpentThisRound !== undefined
      ? _teInt(src.reactionsSpentThisRound, reactionUsed ? 1 : 0, 0)
      : (reactionUsed ? 1 : 0),
    lastReactionTurnStamp: typeof src.lastReactionTurnStamp === "string" ? src.lastReactionTurnStamp.trim() : "",
    objectInteractionUsed,
    objectInteractionCount,
    leveledTurnPowerCast,
    bonusPowerCast,
    leveledActionPowerCast,
    dashed: Boolean(src.dashed),
    disengaged: Boolean(src.disengaged),
    freeInterruptsUsedTurn: cleanCountMap(src.freeInterruptsUsedTurn),
    freeInterruptsUsedRound: cleanCountMap(src.freeInterruptsUsedRound)
  };
  const specialSpent = cleanCountMap(src.specialReactionsSpentByPool);
  if (Object.keys(specialSpent).length) out.specialReactionsSpentByPool = specialSpent;
  const freeOiSpent = cleanCountMap(src.freeObjectInteractionsUsed);
  if (Object.keys(freeOiSpent).length) out.freeObjectInteractionsUsed = freeOiSpent;

  if (typeof src.multiattackBranchId === "string" && src.multiattackBranchId.trim()) {
    out.multiattackBranchId = src.multiattackBranchId.trim();
  }
  if (_teIsPlainObj(src.multiattackQuotas)) {
    const cleanQ = {};
    for (const [k, v] of Object.entries(src.multiattackQuotas)) {
      const key = String(k || "").trim();
      if (!key) continue;
      if (_teIsPlainObj(v)) {
        cleanQ[key] = { spent: _teInt(v.spent, 0, 0), max: _teInt(v.max, 0, 0) };
      } else {
        const n = _teInt(v, -1);
        if (n >= 0) cleanQ[key] = n;
      }
    }
    if (Object.keys(cleanQ).length) out.multiattackQuotas = cleanQ;
  }
  return out;
}

function resetActorTurnEconomyPure(rawTurnEconomy = null, opts = {}) {
  const prev = normalizeTurnEconomy(rawTurnEconomy, false);
  const preserveReaction = Boolean(opts?.preserveInitiativeReaction && prev.reactionUsed);
  const next = createDefaultTurnEconomy(preserveReaction);
  if (preserveReaction) {
    next.reactionsSpentThisRound = Math.max(1, prev.reactionsSpentThisRound || 1);
    next.lastReactionTurnStamp = prev.lastReactionTurnStamp || "";
  }
  return next;
}

/* ---------- 2. Shared durationSpec Evaluation & Single-Actor Ticking ---------- */

function durationSpecToRounds(durationSpec) {
  if (!durationSpec || typeof durationSpec !== "object") return null;
  const isTimedConc = durationSpec.anchor === "concentration" && Number(durationSpec.value) > 0 && Boolean(durationSpec.unit);
  if (durationSpec.anchor !== "timed" && !isTimedConc) return null;
  const val = Number(durationSpec.value);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = String(durationSpec.unit || "").trim().toLowerCase().replace(/s$/, "");
  const mult = TURN_ECONOMY_DURATION_UNIT_ROUNDS[unit];
  if (!mult) return null;
  return Math.max(1, Math.round(val * mult));
}

function initialRemainingRounds(durationSpec, isOwnTurnNow = false) {
  if (!durationSpec || typeof durationSpec !== "object") return null;
  const a = durationSpec.anchor;
  if (!a) return null;
  if (a === "timed" || (a === "concentration" && Number(durationSpec.value) > 0 && durationSpec.unit)) {
    return durationSpecToRounds(durationSpec);
  }
  if (a === "endOfOwnTurn" || a === "endOfTargetTurn") return 1;
  if (a === "startOfOwnNextTurn" || a === "startOfTargetNextTurn" || a === "startOfSourceNextTurn") return 1;
  if (a === "endOfOwnNextTurn" || a === "endOfTargetNextTurn" || a === "endOfSourceNextTurn") {
    return isOwnTurnNow ? 2 : 1;
  }
  return null;
}

function evaluateDurationTickItem(item, bearerId, actingIdSet, allCombatantIdSet, boundary) {
  const spec = item && typeof item === "object" ? item.durationSpec : null;
  if (!spec || typeof spec !== "object") return { expired: false, changed: false };
  const anchor = String(spec.anchor || "").trim();
  const hasTimedConcentration = anchor === "concentration" && Number(spec.value) > 0 && Boolean(spec.unit);
  if (!anchor || anchor === "instant" || anchor === "onUse" || anchor === "permanent" ||
      (anchor === "concentration" && !hasTimedConcentration) || anchor === "untilShortRest" ||
      anchor === "untilShortOrLongRest" || anchor === "untilLongRest") {
    return { expired: false, changed: false };
  }

  const allSet = allCombatantIdSet instanceof Set ? allCombatantIdSet : new Set();
  const actingSet = actingIdSet instanceof Set ? actingIdSet : new Set();
  const casterId = item.casterCombatantId && allSet.has(item.casterCombatantId)
    ? item.casterCombatantId
    : bearerId;

  const isBearerActing = actingSet.has(bearerId);
  const isCasterActing = actingSet.has(casterId);

  let shouldTick = false;
  if (boundary === "endOfTurn") {
    if ((anchor === "endOfOwnTurn" || anchor === "endOfTargetTurn" ||
         anchor === "endOfOwnNextTurn" || anchor === "endOfTargetNextTurn") && isBearerActing) {
      shouldTick = true;
    } else if (anchor === "endOfSourceNextTurn" && isCasterActing) {
      shouldTick = true;
    }
  } else if (boundary === "startOfTurn") {
    if ((anchor === "startOfOwnNextTurn" || anchor === "startOfTargetNextTurn") && isBearerActing) {
      shouldTick = true;
    } else if (anchor === "startOfSourceNextTurn" && isCasterActing) {
      shouldTick = true;
    } else if ((anchor === "timed" || hasTimedConcentration) && isCasterActing) {
      shouldTick = true;
    }
  }

  if (!shouldTick) return { expired: false, changed: false };

  let rem = _teFiniteOrNull(item.remainingRounds);
  if (rem === null) {
    if (anchor === "timed" || hasTimedConcentration) {
      rem = durationSpecToRounds(spec);
    } else {
      rem = 1;
    }
  }
  if (rem === null) return { expired: false, changed: false };

  const nextRem = Math.trunc(rem) - 1;
  item.remainingRounds = Math.max(0, nextRem);
  if (nextRem <= 0) {
    return { expired: true, changed: true, anchor };
  }
  return { expired: false, changed: true, anchor };
}

function _teClearDurationBoundTempHpOnSession(session, effectName) {
  if (!session || typeof session !== "object" || !effectName) return false;
  const want = _teNormName(effectName);
  if (!want) return false;
  const srcObj = session.tempHpSource;
  const matchesObj = Boolean(
    srcObj && typeof srcObj === "object" && srcObj.durationBound === true &&
    _teNormName(srcObj.name) === want
  );
  const matchesLegacy = Boolean(
    !srcObj && session.temp > 0 && session.tempSource && _teNormName(session.tempSource) === want
  );
  if (!matchesObj && !matchesLegacy) return false;
  session.temp = 0;
  session.tempSource = "";
  session.tempHpSource = null;
  return true;
}

function tickActorSessionEffectsPure(profile, session, boundary = "startOfTurn", opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const expiredEffects = [];
  const expiredConditions = [];
  const onEndResults = [];
  if (boundary !== "startOfTurn" && boundary !== "endOfTurn") {
    return { session: nextSession, expiredEffects, expiredConditions, onEndResults };
  }
  if (!Array.isArray(nextSession.effects) || !nextSession.effects.length) {
    return { session: nextSession, expiredEffects, expiredConditions, onEndResults };
  }

  const actorId = String(opts.actorId || "self");
  const actingIdSet = new Set([actorId]);
  const allIdSet = new Set([actorId]);
  const seenOnEndKeys = opts.seenOnEndKeys instanceof Set ? opts.seenOnEndKeys : new Set();
  const expiredForOnEnd = [];
  const kept = [];

  for (const ef of nextSession.effects) {
    if (!ef || typeof ef !== "object") continue;
    const tick = evaluateDurationTickItem(ef, actorId, actingIdSet, allIdSet, boundary);
    if (tick.expired) {
      if (ef.isCondition === true) {
        expiredConditions.push({
          id: ef.id || null,
          name: ef.name || "",
          source: ef.source || "",
          anchor: tick.anchor,
          boundary
        });
      } else {
        expiredEffects.push({
          id: ef.id || null,
          name: ef.name || "",
          source: ef.source || "",
          anchor: tick.anchor,
          boundary
        });
        expiredForOnEnd.push(ef);
        if ((ef.concentration || ef.fromConcentration) && typeof endConcentration === "function") {
          const liveConc = _teNormName(nextSession.concentration);
          const liveConc2 = _teNormName(nextSession.concentration2);
          const efNorm = _teNormName(ef.name);
          if (efNorm && (liveConc === efNorm || liveConc2 === efNorm)) {
            endConcentration(nextSession, ef.name, { reason: "expired", skipOnEnd: true, profile });
          }
        }
        _teClearDurationBoundTempHpOnSession(nextSession, ef.name);
      }
    } else {
      kept.push(ef);
    }
  }

  nextSession.effects = kept;

  if (expiredForOnEnd.length && typeof applyEffectOnEndTriggers === "function") {
    for (const ef of expiredForOnEnd) {
      const res = applyEffectOnEndTriggers(nextSession, profile || null, ef, "expired", { seenKeys: seenOnEndKeys });
      if (Array.isArray(res) && res.length) onEndResults.push(...res);
    }
  }

  return { session: nextSession, expiredEffects, expiredConditions, onEndResults };
}

/* ---------- 3. Turn Triggers Collection (Single Actor) ---------- */

function collectActorDueTurnTriggers(profile, session, timing = "startOfTurn", opts = {}) {
  if (!session || typeof session !== "object") return [];
  const due = [];
  const seen = new Set();
  const effects = Array.isArray(session.effects) ? session.effects : [];

  const interpTriggerNote = (tr, fallbackNote = "") => {
    if (typeof resolveTurnTriggerText === "function" && tr) {
      try {
        const s = resolveTurnTriggerText(tr, profile || null, session, opts);
        if (s) return s;
      } catch {}
    }
    return _teInterpolate(tr?.note || fallbackNote || "", profile, session, opts);
  };

  for (const ef of effects) {
    if (!ef || typeof ef !== "object") continue;

    // 1. Direct turnTriggers[] on active effects or conditions
    if (Array.isArray(ef.turnTriggers) && ef.turnTriggers.length) {
      for (const tr of ef.turnTriggers) {
        if (!tr || tr.timing !== timing) continue;
        const note = interpTriggerNote(tr, ef.note || "");
        const dedupeKey = [_teNormName(ef.name), timing, tr.kind || "", _teNormName(note)].join("|");
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        due.push({
          id: "turn-trig:" + _teNormName(ef.name) + ":" + timing + ":" + (tr.kind || "prompt"),
          effectId: ef.id || null,
          effectName: ef.name || "",
          source: ef.source || { kind: ef.isCondition ? "condition" : "effect", name: ef.name || "" },
          timing,
          actor: tr.actor || "self",
          kind: tr.kind || "prompt",
          inArea: Boolean(tr.inArea),
          save: tr.save ? _teClone(tr.save) : null,
          formula: tr.formula ? _teInterpolate(tr.formula, profile, session, opts) : "",
          damageType: tr.damageType ? String(tr.damageType).trim().toLowerCase() : "",
          endOnSuccess: Boolean(tr.endOnSuccess),
          note
        });
      }
    }

    // 2. Catalog-backed condition turnTriggers[] & Ignited fire damage at endOfTurn
    if (ef.isCondition === true) {
      const cName = String(ef.name || "").trim();
      const cNorm = cName.toLowerCase();
      if (timing === "endOfTurn" && cNorm === "ignited") {
        const dmgSpec = String(ef.damageSpec || "").trim();
        const numVal = _teFiniteOrNull(ef.value ?? ef.level ?? ef.ignitedLevel);
        const formula = dmgSpec || (numVal !== null && numVal >= 1 ? String(Math.trunc(numVal)) : "1");
        const note = "End of turn: takes " + formula + " fire damage (Ignited). Target or ally within 5 ft can use an Action to douse.";
        const dedupeKey = ["ignited", "endOfTurn", "damage", _teNormName(formula)].join("|");
        if (!seen.has(dedupeKey)) {
          seen.add(dedupeKey);
          due.push({
            id: "turn-trig:ignited:endOfTurn",
            effectId: ef.id || null,
            effectName: "Ignited",
            conditionName: "Ignited",
            source: { kind: "condition", name: "Ignited" },
            timing: "endOfTurn",
            actor: "self",
            kind: "damage",
            inArea: false,
            save: null,
            formula,
            damageType: "fire",
            endOnSuccess: false,
            canDouse: true,
            note
          });
        }
      }
      if (typeof SW5E_CONDITIONS !== "undefined" && Array.isArray(SW5E_CONDITIONS)) {
        const condRec = SW5E_CONDITIONS.find(c => c && _teNormName(c.name) === _teNormName(cName));
        if (condRec && Array.isArray(condRec.turnTriggers)) {
          for (const tr of condRec.turnTriggers) {
            if (!tr || tr.timing !== timing) continue;
            const note = interpTriggerNote(tr, condRec.summary || "");
            const dedupeKey = [_teNormName(cName), timing, tr.kind || "", _teNormName(note)].join("|");
            if (seen.has(dedupeKey)) continue;
            seen.add(dedupeKey);
            due.push({
              id: "turn-trig:cond:" + _teNormName(cName) + ":" + timing + ":" + (tr.kind || "prompt"),
              effectId: ef.id || null,
              effectName: cName,
              conditionName: cName,
              source: { kind: "condition", name: cName },
              timing,
              actor: tr.actor || "self",
              kind: tr.kind || "prompt",
              inArea: Boolean(tr.inArea),
              save: tr.save ? _teClone(tr.save) : null,
              formula: tr.formula ? _teInterpolate(tr.formula, profile, session, opts) : "",
              damageType: tr.damageType ? String(tr.damageType).trim().toLowerCase() : "",
              endOnSuccess: Boolean(tr.endOnSuccess),
              note
            });
          }
        }
      }
    }
  }

  // 3. Start-of-turn resourcePool recharge reminders ("zeroMove" pools with spent > 0)
  if (timing === "startOfTurn" && profile && typeof collectCharacterEffects === "function") {
    const allEffs = collectCharacterEffects(profile, session) || [];
    const resList = typeof characterResources === "function" ? (characterResources(profile, session) || []) : [];
    const resById = new Map(resList.filter(r => r && r.id).map(r => [r.id, r]));
    for (const ef of allEffs) {
      if (!ef || ef.type !== "resourcePool" || !ef.id) continue;
      const rch = String(ef.recharge || "").trim();
      if (rch !== "zeroMove") continue;
      const pool = resById.get(ef.id);
      const spent = Number(session.spent?.[ef.id]) || 0;
      const isDepleted = pool ? (Number(pool.value) < Number(pool.max)) : (spent > 0);
      if (!isDepleted) continue;
      const label = String(pool?.label || ef.name || ef.id).trim();
      const dedupeKey = ["pool-recharge", ef.id, "zeroMove"].join("|");
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      due.push({
        id: "turn-trig:zeroMove:" + ef.id,
        effectId: null,
        effectName: label,
        resourceId: ef.id,
        recharge: "zeroMove",
        source: ef.source || { kind: "feature", name: label },
        timing: "startOfTurn",
        actor: "self",
        kind: "resourceRecharge",
        inArea: false,
        save: null,
        formula: "",
        damageType: "",
        endOnSuccess: false,
        note: _teInterpolate(ef.rechargeNote || (label + ": if you didn't move on your previous turn, you can recharge this pool."), profile, session, opts)
      });
    }
  }

  return due;
}

/* ---------- 4. Combat-Start Seeding & Initiative Triggers ---------- */

function _teCollectKnownPowerNames(profile, session) {
  const names = new Set();
  const add = raw => {
    const s = String(typeof raw === "string" ? raw : (raw?.name || raw?.power || "")).trim();
    if (s) names.add(s);
  };
  if (Array.isArray(profile?.forcePowers)) profile.forcePowers.forEach(add);
  if (Array.isArray(profile?.techPowers)) profile.techPowers.forEach(add);
  if (Array.isArray(session?.forcePowers)) session.forcePowers.forEach(add);
  if (Array.isArray(session?.techPowers)) session.techPowers.forEach(add);
  if (Array.isArray(session?.customPowers)) session.customPowers.forEach(add);
  if (profile && typeof castingStats === "function") {
    try {
      const cs = castingStats(profile, session || {});
      if (Array.isArray(cs?.forceKnown)) cs.forceKnown.forEach(add);
      if (Array.isArray(cs?.techKnown)) cs.techKnown.forEach(add);
    } catch {}
  }
  if (profile && typeof collectCharacterEffects === "function") {
    const all = collectCharacterEffects(profile, session || {}) || [];
    for (const ef of all) {
      if (ef && ef.type === "grantPower" && ef.power) add(ef.power);
    }
  }
  return Array.from(names);
}

function _teLookupPower(powerName) {
  const want = _teNormName(powerName);
  if (!want) return null;
  if (typeof powerRule === "function") {
    const p = powerRule(powerName);
    if (p) return p;
  }
  if (typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS)) {
    return SW5E_POWERS.find(p => p && _teNormName(p.name) === want) || null;
  }
  return null;
}

function seedActorCombatStartEffectsPure(profile, session, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const rechargedPools = [];
  const seededEffects = [];
  if (!profile || typeof profile !== "object") {
    return { session: nextSession, rechargedPools, seededEffects };
  }

  if (!nextSession.spent || typeof nextSession.spent !== "object") nextSession.spent = {};
  if (!Array.isArray(nextSession.effects)) nextSession.effects = [];

  const allEffs = typeof collectCharacterEffects === "function"
    ? (collectCharacterEffects(profile, nextSession) || [])
    : [];

  // 1. Recharge resourcePool(recharge: "initiative")
  const initPoolIds = new Set();
  for (const ef of allEffs) {
    if (ef && ef.type === "resourcePool" && String(ef.recharge || "").toLowerCase() === "initiative" && ef.id) {
      initPoolIds.add(String(ef.id));
    }
  }
  const resList = typeof characterResources === "function" ? (characterResources(profile, nextSession) || []) : [];
  for (const pool of resList) {
    if (!pool || !pool.id) continue;
    const isInit = initPoolIds.has(pool.id) || String(pool.resetOn || pool.recharge || "").toLowerCase() === "initiative";
    if (!isInit) continue;
    const prevVal = Number(pool.value);
    const maxVal = Number(pool.max);
    if (Number.isFinite(prevVal) && Number.isFinite(maxVal) && prevVal < maxVal) {
      if (typeof resetResourcePool === "function") {
        resetResourcePool(nextSession, pool.id);
      } else {
        nextSession.spent[pool.id] = 0;
      }
      rechargedPools.push({
        poolId: pool.id,
        label: String(pool.label || pool.id),
        previousValue: prevVal,
        value: maxVal,
        max: maxVal
      });
    }
  }

  // 2. Seed innateActiveEffect(permanent: false, activeAtCombatStart: true)
  const existingNames = new Set(
    nextSession.effects
      .filter(e => e && !e.isCondition && e.name)
      .map(e => _teNormName(e.name))
  );
  for (const ef of allEffs) {
    if (!ef || ef.type !== "innateActiveEffect" || !ef.power) continue;
    const permanent = ef.permanent !== false;
    const activeAtCombatStart = ef.activeAtCombatStart !== undefined ? Boolean(ef.activeAtCombatStart) : permanent;
    if (permanent || !activeAtCombatStart) continue;
    const normP = _teNormName(ef.power);
    if (!normP || existingNames.has(normP)) continue;
    existingNames.add(normP);
    const pRec = _teLookupPower(ef.power);
    const durSpec = pRec?.durationSpec ? _teClone(pRec.durationSpec) : null;
    const entry = {
      id: "init-innate:" + normP,
      name: String(pRec?.name || ef.power),
      innate: true,
      fromCombatStart: true,
      concentration: Boolean(ef.usesConcentration),
      source: ef.source ? _teClone(ef.source) : { kind: "power", name: String(ef.power) },
      note: _teInterpolate(ef.note || pRec?.effects?.notes?.[0] || "", profile, nextSession),
      durationSpec: durSpec,
      remainingRounds: durSpec ? initialRemainingRounds(durSpec, true) : null,
      turnTriggers: Array.isArray(pRec?.turnTriggers) ? _teClone(pRec.turnTriggers) : []
    };
    nextSession.effects.push(entry);
    seededEffects.push({
      id: entry.id,
      name: entry.name,
      source: entry.source
    });
  }

  return { session: nextSession, rechargedPools, seededEffects };
}

function collectActorInitiativeTriggers(profile, session, opts = {}) {
  if (!profile || typeof profile !== "object") return [];
  const sess = session || {};
  const triggers = [];
  const seenIds = new Set();
  const round = _teInt(opts.round ?? sess.playerCombat?.round, 1, 1);
  const hasActed = opts.hasActedInCombat !== undefined
    ? Boolean(opts.hasActedInCombat)
    : Boolean(sess.playerCombat?.hasActedInCombat);
  const includeFirstTurn = opts.includeFirstTurn !== false && round === 1 && !hasActed;
  const econ = opts.economy || resolveActorTurnEconomy(profile, sess, sess.playerCombat?.turnEconomy || null, opts);
  const canReactNow = Boolean(econ.canReaction);

  const resList = typeof characterResources === "function" ? (characterResources(profile, sess) || []) : [];
  const findPool = (idOrPool, fallbackName = "") => {
    const want = String(idOrPool || "").trim();
    if (want === "force") return resList.find(r => r && r.id === "forcePoints") || null;
    if (want === "tech") return resList.find(r => r && r.id === "techPoints") || null;
    if (want === "superiority") return resList.find(r => r && r.id === "superiority") || null;
    if (want) {
      const exact = resList.find(r => r && r.id === want);
      if (exact) return exact;
    }
    const nm = _teNormName(fallbackName);
    if (nm) return resList.find(r => r && _teNormName(r.label || r.name) === nm) || null;
    return null;
  };

  // 1. Known reaction powers with triggerEvent: onRollInitiative | onCombatStart
  for (const pName of _teCollectKnownPowerNames(profile, sess)) {
    const p = _teLookupPower(pName);
    if (!p) continue;
    if (String(p.castingPeriod || "").trim().toLowerCase() !== "reaction") continue;
    const evs = _teNormalizeTriggerEventList(p.triggerEvent);
    if (!evs.includes("onRollInitiative") && !evs.includes("onCombatStart")) continue;
    const tid = "init-power:" + _teNormName(p.name);
    if (seenIds.has(tid)) continue;
    seenIds.add(tid);

    const pType = String(p.type || "Force").toLowerCase() === "tech" ? "tech" : "force";
    const pLevel = Math.max(0, _teInt(p.level, 0));
    const pointCost = pLevel > 0 ? (pLevel + 1) : 0;
    const poolObj = pointCost > 0 ? findPool(pType) : null;
    const innatePool = resList.find(pl =>
      pl && (pl.kind === "innate" || String(pl.id || "").startsWith("innate:")) && _teNormName(pl.label || pl.name) === _teNormName(p.name)
    ) || null;

    let canAfford = canReactNow;
    let blockedReason = canReactNow ? "" : "Reaction unavailable";
    let usingInnate = false;
    let remaining = poolObj ? _teInt(poolObj.value, 0, 0) : (innatePool ? _teInt(innatePool.value, 0, 0) : null);
    let max = poolObj ? _teInt(poolObj.max, 0, 0) : (innatePool ? _teInt(innatePool.max, 0, 0) : null);

    if (canAfford && pointCost > 0) {
      if (innatePool && innatePool.value > 0 && (!poolObj || poolObj.value < pointCost)) {
        usingInnate = true;
        remaining = _teInt(innatePool.value, 0, 0);
        max = _teInt(innatePool.max, 0, 0);
      } else if (poolObj) {
        if (poolObj.value < pointCost) {
          canAfford = false;
          blockedReason = "Needs " + pointCost + " " + (pType === "tech" ? "Tech" : "Force") + " (" + poolObj.value + " left)";
        }
      } else if (innatePool) {
        usingInnate = true;
        if (innatePool.value <= 0) {
          canAfford = false;
          blockedReason = "No innate uses remaining";
        }
      } else {
        canAfford = false;
        blockedReason = "No " + (pType === "tech" ? "Tech" : "Force") + " Points pool";
      }
    }

    const costParts = ["Reaction"];
    if (usingInnate && innatePool) costParts.push("1 innate (" + remaining + "/" + max + ")");
    else if (pointCost > 0) costParts.push(pointCost + " " + (pType === "tech" ? "TP" : "FP"));

    triggers.push({
      id: tid,
      kind: "reactionPower",
      event: evs.includes("onRollInitiative") ? "onRollInitiative" : "onCombatStart",
      name: String(p.name),
      powerName: String(p.name),
      powerType: pType,
      powerLevel: pLevel,
      summary: _teInterpolate(String(p.effects?.notes?.[0] || p.description || ""), profile, sess),
      source: { kind: "power", name: String(p.name), detail: pType === "tech" ? "Tech Power" : "Force Power" },
      isReaction: true,
      targetScope: String(p.targetScope || (p.combat?.isSelfRange ? "self" : "selfOrAllies")).trim(),
      pointPool: usingInnate ? null : (pointCost > 0 ? pType : null),
      pointCost: usingInnate ? 0 : pointCost,
      resourceId: usingInnate && innatePool ? innatePool.id : null,
      remaining,
      max,
      canAfford,
      blockedReason,
      costLabel: costParts.join(" · "),
      concentration: Boolean(p.concentration),
      durationSpec: p.durationSpec ? _teClone(p.durationSpec) : null,
      turnTriggers: Array.isArray(p.turnTriggers) ? _teClone(p.turnTriggers) : []
    });
  }

  // 2. Granted Actions / Reactions / Free Features with onRollInitiative | onCombatStart | onFirstTurn
  const granted = typeof resolveGrantedActions === "function" ? (resolveGrantedActions(profile, sess) || []) : [];
  for (const g of granted) {
    if (!g || typeof g !== "object") continue;
    const evs = Array.isArray(g.triggerEvents) && g.triggerEvents.length
      ? g.triggerEvents
      : _teNormalizeTriggerEventList(g.triggerEvent || g.grant?.triggerEvent);
    const isInitEv = evs.includes("onRollInitiative") || evs.includes("onCombatStart");
    const isFirstTurnEv = includeFirstTurn && evs.includes("onFirstTurn");
    if (!isInitEv && !isFirstTurnEv) continue;

    const tid = "init-grant:" + (g.id || _teNormName(g.name || g.title));
    if (seenIds.has(tid)) continue;
    seenIds.add(tid);

    const isReaction = g.zone === "reaction" || g.rawZone === "reaction";
    const pointPool = g.cost?.pointPool || g.cost?.pool || null;
    const isNamedPointPool = pointPool === "force" || pointPool === "tech" || pointPool === "superiority" || pointPool === "focus";
    const pointCost = isNamedPointPool ? Math.max(1, _teInt(g.cost?.amount, 1)) : 0;
    const resourceId = g.linkedRes?.id || g.cost?.resourceId || g.grant?.cost?.resourceId || g.grant?.resourceId || null;
    const costAmount = Math.max(1, _teInt(g.cost?.amount ?? g.grant?.cost?.amount, 1));
    const poolObj = isNamedPointPool ? findPool(pointPool) : findPool(resourceId, g.name || g.title || "");
    const resolvedResourceId = resourceId || (!isNamedPointPool && poolObj ? poolObj.id : null);
    const remaining = poolObj ? _teInt(poolObj.value, 0, 0) : (g.remaining !== undefined ? g.remaining : null);
    const max = poolObj ? _teInt(poolObj.max, 0, 0) : (g.max !== undefined ? g.max : null);

    let canAfford = true;
    let blockedReason = "";
    if (isReaction && !canReactNow) {
      canAfford = false;
      blockedReason = "Reaction unavailable";
    } else if (isNamedPointPool && poolObj && remaining < pointCost) {
      canAfford = false;
      blockedReason = "Needs " + pointCost + " " + pointPool + " (" + remaining + " left)";
    } else if (resolvedResourceId && !isNamedPointPool && poolObj && remaining < costAmount) {
      canAfford = false;
      blockedReason = costAmount > 1 ? ("Needs " + costAmount + " uses (" + remaining + " left)") : "No uses remaining";
    }

    const costParts = [];
    if (isReaction) costParts.push("Reaction");
    if (isNamedPointPool) costParts.push(pointCost + " " + pointPool);
    else if (resolvedResourceId && max !== null) costParts.push(remaining + "/" + max + " left");
    if (!costParts.length) costParts.push("Free");

    const ev = evs.includes("onRollInitiative")
      ? "onRollInitiative"
      : (evs.includes("onCombatStart") ? "onCombatStart" : "onFirstTurn");

    triggers.push({
      id: tid,
      kind: "actionGrant",
      event: ev,
      name: String(g.name || g.title || "Feature"),
      summary: _teInterpolate(String(g.summary || g.grant?.summary || ""), profile, sess),
      source: g.source ? _teClone(g.source) : { kind: "feature", name: String(g.name || "Feature") },
      isReaction,
      zone: g.zone || g.rawZone || "special",
      targetScope: String(g.targetScope || g.grant?.targetScope || "self").trim(),
      pointPool: isNamedPointPool ? pointPool : null,
      pointCost,
      costAmount,
      resourceId: resolvedResourceId,
      remaining,
      max,
      canAfford,
      blockedReason,
      costLabel: costParts.join(" · "),
      grant: g.grant ? _teClone(g.grant) : null
    });
  }

  return triggers;
}

/* ---------- 5. Shared Pure Turn-Economy Evaluator ---------- */

function _teEvalSpecialReactionPoolCount(tr, profile, session) {
  if (!tr || typeof tr !== "object") return 1;
  const cadence = String(tr.cadence || "perRound").trim();
  if (cadence === "everyOtherTurn") return 1;
  if (Number.isFinite(Number(tr.count)) && Number(tr.count) > 0) {
    return Math.max(1, Math.trunc(Number(tr.count)));
  }
  const formula = String(tr.countFormula || "").trim();
  if (formula) {
    const resolved = _teInterpolate(formula, profile, session);
    const parsed = Number.parseInt(String(resolved).trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    const lowerF = formula.toLowerCase();
    if (lowerF === "{prof}" || lowerF === "{proficiency}") {
      const pb = (typeof proficiencyBonus === "function" && profile)
        ? Number(proficiencyBonus(profile))
        : Number(profile?.proficiencyBonus || profile?.statblock?.pb || 2);
      if (Number.isFinite(pb) && pb > 0) return Math.trunc(pb);
    }
  }
  return 1;
}

function _teMatchesSpecialReactionPool(pool, actionOrOpts) {
  if (!pool || typeof pool !== "object" || !actionOrOpts || typeof actionOrOpts !== "object") return false;
  const scope = String(pool.scope || "").trim();
  const allowedActionsNorm = (Array.isArray(pool.allowedActions) ? pool.allowedActions : [])
    .map(a => _teNormName(a)).filter(Boolean);
  const allowedTriggersNorm = (Array.isArray(pool.allowedTriggerEvents) ? pool.allowedTriggerEvents : [])
    .map(t => String(t || "").trim().toLowerCase()).filter(Boolean);
  const candNames = [
    actionOrOpts.name,
    actionOrOpts.actionName,
    actionOrOpts.powerName,
    actionOrOpts.source?.name
  ].map(n => _teNormName(n)).filter(Boolean);

  const matchesAllowedAction = () => allowedActionsNorm.length > 0 && candNames.some(cn => allowedActionsNorm.includes(cn));

  if (scope === "opportunityAttack") {
    if (actionOrOpts.isOpportunityAttack === true) return true;
    if (String(actionOrOpts.scope || "").trim() === "opportunityAttack") return true;
    if (Array.isArray(actionOrOpts.modifiesActions) && actionOrOpts.modifiesActions.some(m => _teNormName(m) === "opportunity attack")) return true;
    if (candNames.includes("opportunity attack")) return true;
    return matchesAllowedAction();
  }
  if (scope === "specificAction") return matchesAllowedAction();
  if (scope === "triggerEvent") {
    if (!allowedTriggersNorm.length) return false;
    const rawTrig = actionOrOpts.triggerEvent;
    const trigs = Array.isArray(rawTrig) ? rawTrig : (rawTrig ? [rawTrig] : []);
    return trigs.some(t => allowedTriggersNorm.includes(String(t || "").trim().toLowerCase()));
  }
  return false;
}

function resolveActorTurnEconomy(profile, session, rawTurnEconomy = null, opts = {}) {
  const sess = session && typeof session === "object" ? session : {};
  const rawTe = _teIsPlainObj(rawTurnEconomy)
    ? rawTurnEconomy
    : (_teIsPlainObj(sess.playerCombat?.turnEconomy) ? sess.playerCombat.turnEconomy : {});
  const topReaction = Boolean(sess.reactionUsed || rawTe.reactionUsed);
  const te = normalizeTurnEconomy(rawTe, topReaction);
  te.reactionUsed = topReaction;

  // Conditions
  const activeCondKeys = new Set();
  const pushCond = raw => {
    const nm = String(typeof raw === "string" ? raw : (raw?.name || "")).trim().toLowerCase();
    if (nm) activeCondKeys.add(nm);
  };
  if (Array.isArray(sess.effects)) {
    for (const ef of sess.effects) {
      if (ef && ef.isCondition === true) pushCond(ef);
    }
  }
  if (Array.isArray(sess.conditions)) sess.conditions.forEach(pushCond);
  if (Array.isArray(opts.extraConditions)) opts.extraConditions.forEach(pushCond);

  const condState = (typeof conditionState === "function")
    ? conditionState(sess, profile || null)
    : null;

  let lockCondition = "";
  let lockReason = "";
  if (opts.defeated) {
    lockCondition = "Defeated";
    lockReason = "Defeated: cannot take actions, bonus actions, or reactions.";
  } else if (opts.staged) {
    lockCondition = "Staged";
    lockReason = "Staged in reinforcement wave: deploy before taking actions.";
  } else {
    for (const entry of TURN_ECONOMY_FULL_LOCKOUT_CONDITIONS) {
      if (activeCondKeys.has(entry.key) || (condState && condState[entry.key])) {
        lockCondition = entry.label;
        lockReason = entry.label + ": cannot take actions, bonus actions, or reactions.";
        break;
      }
    }
  }

  const defenseEffects = (profile && typeof resolveDefenseEffects === "function")
    ? resolveDefenseEffects(profile, sess)
    : null;
  const combatTraits = Array.isArray(defenseEffects?.combatTraits) ? defenseEffects.combatTraits : [];
  const noSurprise = combatTraits.some(ct => ct && ct.kind === "noSurprise");
  const isSurprised = Boolean(opts.surprised && !noSurprise);
  if (!lockCondition && isSurprised && (opts.surpriseRuleMode || "sw5e-raw") === "sw5e-raw") {
    lockCondition = "Surprised";
    lockReason = "Surprised — no Action, Bonus Action, Movement, or Reaction until end of Turn 1";
  }

  const lockedOut = Boolean(lockCondition);
  const shocked = Boolean(activeCondKeys.has("shocked") || condState?.shocked);
  const shockedReactionChoice = combatTraits.some(ct => ct && ct.kind === "shockedReactionChoice");
  let noReactions = Boolean(lockedOut || (condState && condState.noReactions));
  if (!noReactions && shocked && !shockedReactionChoice) noReactions = true;
  if (!noReactions) {
    for (const k of activeCondKeys) {
      if (k === "shocked" && shockedReactionChoice) continue;
      if (TURN_ECONOMY_NO_REACTION_CONDITIONS.has(k)) {
        noReactions = true;
        break;
      }
    }
  }

  // Attacks per action
  let attacksPerAction = Math.max(1, _teInt(profile?.attacks, 1));
  for (const ct of combatTraits) {
    if (ct && ct.kind === "extraAttack") {
      const val = _teInt(ct.value, 0);
      if (val > attacksPerAction) attacksPerAction = val;
    }
  }
  if (profile && typeof archetypePassiveSummary === "function") {
    try {
      if (archetypePassiveSummary(profile, sess)?.extraAttack && attacksPerAction < 2) attacksPerAction = 2;
    } catch {}
  }
  const sb = profile?.statblock || null;
  let hasMultiattack = false;
  let multiattackName = "";
  if (sb && Array.isArray(sb.actions)) {
    const maList = sb.actions.filter(a => a && a.isMultiattack);
    if (maList.length) {
      hasMultiattack = true;
      multiattackName = String(maList[0].name || "Multiattack");
      for (const ma of maList) {
        const explicitCount = _teInt(ma.attackCount ?? ma.multiattackCount, 0);
        if (explicitCount >= 2) {
          attacksPerAction = Math.max(attacksPerAction, explicitCount);
        } else {
          let structuredCount = 0;
          for (const ef of (Array.isArray(ma.effects) ? ma.effects : [])) {
            if (ef && ef.type === "combatTrait" && ef.kind === "extraAttack" && Number.isFinite(Number(ef.value))) {
              structuredCount = Math.max(structuredCount, Math.trunc(Number(ef.value)));
            }
          }
          attacksPerAction = Math.max(attacksPerAction, structuredCount >= 2 ? structuredCount : 2);
        }
      }
    }
  }

  // Actions & Bonus Actions
  const actionsBase = 1;
  const actionsMax = actionsBase + te.extraActionsGranted;
  const actionsSpent = te.actionsSpent;
  let actionsRemaining = Math.max(0, actionsMax - actionsSpent);

  const bonusActionsMax = 1;
  const bonusActionsSpent = te.bonusActionsSpent;
  let bonusActionsRemaining = Math.max(0, bonusActionsMax - bonusActionsSpent);

  let actionBlockedByShocked = false;
  let bonusBlockedByShocked = false;
  if (shocked && !lockedOut) {
    if (actionsSpent > 0) {
      bonusBlockedByShocked = true;
      bonusActionsRemaining = 0;
    }
    if (bonusActionsSpent > 0) {
      actionBlockedByShocked = true;
      actionsRemaining = 0;
    }
  }
  if (lockedOut) {
    actionsRemaining = 0;
    bonusActionsRemaining = 0;
  }

  const attackActionActive = Boolean(te.attackActionActive && !lockedOut && te.attacksUsedInAction < attacksPerAction);
  const attacksRemainingInAction = attackActionActive ? Math.max(0, attacksPerAction - te.attacksUsedInAction) : 0;
  const canContinueAttackAction = Boolean(attackActionActive && attacksRemainingInAction > 0);
  const canStartAttackAction = Boolean(!lockedOut && actionsRemaining > 0);
  const canAttack = Boolean(canContinueAttackAction || canStartAttackAction);

  // Reactions & Special Reaction Pools
  const extraReactionsPerRound = combatTraits.reduce((acc, tr) => {
    if (tr && tr.kind === "extraReactionPerRound") return acc + Math.max(0, _teInt(tr.value, 1));
    return acc;
  }, 0);
  const reactionsPerRound = 1 + extraReactionsPerRound;
  const reactionsSpentThisRound = Number.isFinite(Number(rawTe.reactionsSpentThisRound))
    ? Math.max(te.reactionUsed ? 1 : 0, Math.trunc(Number(rawTe.reactionsSpentThisRound)))
    : (te.reactionUsed ? 1 : 0);
  const reactionsRemainingThisRound = Math.max(0, reactionsPerRound - reactionsSpentThisRound);
  const curTurnStamp = String(
    opts.turnStamp !== undefined
      ? opts.turnStamp
      : (sess.playerCombat?.active ? ("pc:" + _teInt(sess.playerCombat.turnSeq, 1, 1)) : "")
  ).trim();
  const lastReactionTurnStamp = String(te.lastReactionTurnStamp || "").trim();
  const reactionBlockedThisTurn = Boolean(curTurnStamp && lastReactionTurnStamp && curTurnStamp === lastReactionTurnStamp);
  const reactionAvailable = Boolean(
    !lockedOut && !noReactions && !reactionBlockedThisTurn &&
    reactionsRemainingThisRound > 0 && !(reactionsPerRound <= 1 && te.reactionUsed)
  );

  const isOwnTurn = opts.isOwnTurn !== undefined
    ? Boolean(opts.isOwnTurn)
    : (sess.playerCombat?.phase !== "betweenTurns");
  const specialReactionPools = [];
  const seenPools = new Set();
  for (const tr of combatTraits) {
    if (!tr || tr.kind !== "specialReactionPool") continue;
    const scopeRaw = String(tr.scope || "specificAction").trim();
    const scope = (scopeRaw === "opportunityAttack" || scopeRaw === "specificAction" || scopeRaw === "triggerEvent")
      ? scopeRaw
      : "specificAction";
    const cadence = String(tr.cadence || "perRound").trim() === "everyOtherTurn" ? "everyOtherTurn" : "perRound";
    const label = String(tr.label || tr.source?.name || tr.source || "Special Reaction").trim();
    const id = String(tr.id || ("srp:" + _teNormName(label).replace(/[^a-z0-9]+/g, "-"))).trim();
    if (seenPools.has(id)) continue;
    seenPools.add(id);
    const max = _teEvalSpecialReactionPoolCount(tr, profile, sess);
    const spent = cadence === "everyOtherTurn"
      ? ((reactionBlockedThisTurn || _teInt(te.specialReactionsSpentByPool && te.specialReactionsSpentByPool[id], 0, 0) > 0) ? 1 : 0)
      : _teInt(te.specialReactionsSpentByPool && te.specialReactionsSpentByPool[id], 0, 0);
    const remaining = cadence === "everyOtherTurn"
      ? (isOwnTurn ? 0 : Math.max(0, 1 - spent))
      : Math.max(0, max - spent);
    const available = Boolean(!lockedOut && !noReactions && !reactionBlockedThisTurn && remaining > 0 && !(cadence === "everyOtherTurn" && isOwnTurn));
    specialReactionPools.push({
      id,
      label,
      scope,
      cadence,
      max: cadence === "everyOtherTurn" ? 1 : max,
      spent,
      remaining,
      available,
      allowedActions: Array.isArray(tr.allowedActions) ? tr.allowedActions.slice() : [],
      allowedTriggerEvents: Array.isArray(tr.allowedTriggerEvents) ? tr.allowedTriggerEvents.slice() : [],
      note: _teInterpolate(tr.note || "", profile, sess)
    });
  }

  const hasSpecialReactionPools = specialReactionPools.length > 0;
  const specialReactionsRemainingTotal = specialReactionPools.reduce((s, p) => s + Math.max(0, p.remaining), 0);
  const anySpecialReactionAvailable = specialReactionPools.some(p => p.available);
  const canUseSpecialReaction = actionOrOpts => {
    if (!actionOrOpts || typeof actionOrOpts !== "object") {
      return { allowed: false, pool: null, reason: "No reaction action specified." };
    }
    if (lockedOut) return { allowed: false, pool: null, reason: lockReason || "Cannot take reactions." };
    if (noReactions) return { allowed: false, pool: null, reason: shocked ? "Shocked: cannot take reactions." : "Reactions unavailable due to active condition." };
    if (reactionBlockedThisTurn) return { allowed: false, pool: null, reason: "Maximum 1 reaction per turn (SW5e RAW)." };
    let firstMatched = null;
    for (const pool of specialReactionPools) {
      if (!_teMatchesSpecialReactionPool(pool, actionOrOpts)) continue;
      if (!firstMatched) firstMatched = pool;
      if (pool.available) return { allowed: true, pool, reason: "" };
    }
    if (firstMatched) return { allowed: false, pool: firstMatched, reason: firstMatched.label + " unavailable." };
    return { allowed: false, pool: null, reason: "No matching special reaction pool." };
  };

  // Extra Action (Action Surge)
  let hasExtraActionFeature = false;
  let extraActionPoolId = null;
  let extraActionUsesRemaining = 0;
  let extraActionUsesMax = 0;
  if (profile && typeof characterResources === "function") {
    const resList = characterResources(profile, sess) || [];
    const surgePool = resList.find(p => p && (p.id === "actionSurge" || p.extraAction === true)) || null;
    if (surgePool) {
      hasExtraActionFeature = true;
      extraActionPoolId = surgePool.id;
      extraActionUsesRemaining = _teInt(surgePool.value, 0, 0);
      extraActionUsesMax = _teInt(surgePool.max, 0, 0);
    }
  }
  const canGrantExtraActionThisTurn = Boolean(
    !lockedOut && hasExtraActionFeature && extraActionUsesRemaining > 0 && te.extraActionsGranted < 1
  );

  // Movement summary
  let movement = { walk: 30, base: 30, effective: 30, dashed: te.dashed, disengaged: te.disengaged, immobilized: false, prone: Boolean(condState?.prone || activeCondKeys.has("prone")), slowedLevel: Number(condState?.slowedLevel || 0) };
  if (profile && typeof speedBreakdown === "function") {
    try {
      const sbData = speedBreakdown(profile, sess);
      const walkVal = Number(sbData?.effective ?? sbData?.walk ?? sbData?.total ?? 30);
      const baseVal = Number(sbData?.base ?? walkVal);
      const effWalk = Number.isFinite(walkVal) ? Math.max(0, walkVal) : 30;
      movement = {
        walk: effWalk,
        base: Number.isFinite(baseVal) ? Math.max(0, baseVal) : effWalk,
        effective: te.dashed ? effWalk * 2 : effWalk,
        dashed: te.dashed,
        disengaged: te.disengaged,
        immobilized: effWalk <= 0 || lockedOut,
        prone: Boolean(condState?.prone || activeCondKeys.has("prone")),
        slowedLevel: Number(condState?.slowedLevel || 0)
      };
    } catch {}
  }

  return {
    actionsBase,
    extraActionsGranted: te.extraActionsGranted,
    actionsMax,
    actionsSpent,
    actionsRemaining,
    bonusActionsMax,
    bonusActionsSpent,
    bonusActionsRemaining,
    attacksPerAction,
    attacksUsedInAction: te.attacksUsedInAction,
    attackActionActive,
    attacksRemainingInAction,
    canContinueAttackAction,
    canStartAttackAction,
    canAttack,
    reactionUsed: te.reactionUsed,
    reactionsPerRound,
    reactionsSpentThisRound,
    reactionsRemainingThisRound,
    reactionBlockedThisTurn,
    reactionAvailable,
    specialReactionPools,
    hasSpecialReactionPools,
    specialReactionsRemainingTotal,
    anySpecialReactionAvailable,
    canUseSpecialReaction,
    canAction: Boolean(!lockedOut && actionsRemaining > 0),
    canBonus: Boolean(!lockedOut && bonusActionsRemaining > 0),
    canReaction: reactionAvailable,
    canSpecial: !lockedOut,
    lockedOut,
    lockCondition,
    lockReason,
    shocked,
    shockedReactionChoice,
    actionBlockedByShocked,
    bonusBlockedByShocked,
    noReactions,
    hasExtraActionFeature,
    extraActionPoolId,
    extraActionUsesRemaining,
    extraActionUsesMax,
    canGrantExtraActionThisTurn,
    hasMultiattack,
    multiattackName,
    leveledTurnPowerCast: te.leveledTurnPowerCast,
    bonusPowerCast: te.bonusPowerCast,
    leveledActionPowerCast: te.leveledActionPowerCast,
    actionPowerRestrictedToAtWill: Boolean(te.bonusPowerCast || te.leveledTurnPowerCast || te.leveledActionPowerCast),
    objectInteractionUsed: te.objectInteractionUsed,
    objectInteractionCount: te.objectInteractionCount,
    objectInteractionAvailable: Boolean(!lockedOut && !te.objectInteractionUsed),
    freeObjectInteractionsUsed: _teClone(te.freeObjectInteractionsUsed),
    dashed: te.dashed,
    disengaged: te.disengaged,
    movement
  };
}

/* ---------- 6. Pure Slot Spend & Refund Mutators ---------- */

function spendActorTurnSlotPure(rawTurnEconomy, slot, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const normSlot = _teNormalizeSlot(slot);
  if (!normSlot || normSlot === "special") {
    return { ok: true, slot: normSlot || "special", turnEconomy: te };
  }

  const attacksPerAction = Math.max(1, _teInt(opts.attacksPerAction, 1));
  const reactionsPerRound = Math.max(1, _teInt(opts.reactionsPerRound, 1));
  const turnStamp = String(opts.turnStamp || "").trim();

  if (normSlot === "attack") {
    if (te.attackActionActive && te.attacksUsedInAction < attacksPerAction) {
      te.attacksUsedInAction += 1;
      if (te.attacksUsedInAction >= attacksPerAction) te.attackActionActive = false;
    } else {
      te.actionsSpent += 1;
      te.attacksUsedInAction = 1;
      te.attackActionActive = attacksPerAction > 1;
    }
  } else if (normSlot === "action") {
    te.actionsSpent += 1;
    if (opts.castLevel >= 1) {
      te.leveledActionPowerCast = true;
      te.leveledTurnPowerCast = true;
    }
  } else if (normSlot === "bonus") {
    te.bonusActionsSpent += 1;
    if (opts.isPowerCast || opts.castLevel >= 0 && opts.castLevel !== undefined) {
      te.bonusPowerCast = true;
      if (opts.castLevel >= 1) te.leveledTurnPowerCast = true;
    }
  } else if (normSlot === "reaction") {
    const nextSpent = Math.max(0, _teInt(te.reactionsSpentThisRound, te.reactionUsed ? 1 : 0)) + 1;
    te.reactionsSpentThisRound = nextSpent;
    if (turnStamp) te.lastReactionTurnStamp = turnStamp;
    te.reactionUsed = nextSpent >= reactionsPerRound;
  } else if (normSlot === "specialReaction") {
    const poolId = String(opts.poolId || "").trim();
    if (poolId) {
      if (!_teIsPlainObj(te.specialReactionsSpentByPool)) te.specialReactionsSpentByPool = {};
      te.specialReactionsSpentByPool[poolId] = _teInt(te.specialReactionsSpentByPool[poolId], 0, 0) + 1;
    }
    if (turnStamp) te.lastReactionTurnStamp = turnStamp;
  } else if (normSlot === "objectInteraction") {
    te.objectInteractionUsed = true;
    te.objectInteractionCount = _teInt(te.objectInteractionCount, 0, 0) + 1;
  } else if (normSlot === "freeOi") {
    const ruleKey = String(opts.ruleKey || "").trim();
    if (ruleKey) {
      if (!_teIsPlainObj(te.freeObjectInteractionsUsed)) te.freeObjectInteractionsUsed = {};
      te.freeObjectInteractionsUsed[ruleKey] = _teInt(te.freeObjectInteractionsUsed[ruleKey], 0, 0) + 1;
    }
  } else if (normSlot === "extraAction") {
    te.extraActionsGranted = _teInt(te.extraActionsGranted, 0, 0) + 1;
  } else if (normSlot === "dash") {
    te.dashed = true;
  } else if (normSlot === "disengage") {
    te.disengaged = true;
  } else if (normSlot === "leveledPower") {
    te.leveledTurnPowerCast = true;
    te.leveledActionPowerCast = true;
  } else if (normSlot === "bonusPower") {
    te.bonusPowerCast = true;
    if (opts.castLevel >= 1) te.leveledTurnPowerCast = true;
  }

  return { ok: true, slot: normSlot, turnEconomy: te };
}

function refundActorTurnSlotPure(rawTurnEconomy, slot, opts = {}) {
  const rawSlot = String(slot || "").trim().toLowerCase();
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));

  if (rawSlot === "all" || rawSlot === "reset") {
    const fresh = createDefaultTurnEconomy(false);
    if (opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)) {
      Object.assign(rawTurnEconomy, fresh);
      return { ok: true, slot: "all", turnEconomy: rawTurnEconomy };
    }
    return { ok: true, slot: "all", turnEconomy: fresh };
  }

  const normSlot = _teNormalizeSlot(slot);
  if (normSlot === "objectInteraction") {
    if (!te.objectInteractionUsed && te.objectInteractionCount <= 0 && !Object.keys(te.freeObjectInteractionsUsed).length) {
      return { ok: false, reason: "nothing-to-refund", slot: "objectInteraction", turnEconomy: te };
    }
    te.objectInteractionUsed = false;
    te.objectInteractionCount = 0;
    te.freeObjectInteractionsUsed = {};
    return { ok: true, slot: "objectInteraction", turnEconomy: te };
  }
  if (normSlot === "attack") {
    if (te.attacksUsedInAction > 0) {
      te.attacksUsedInAction -= 1;
      if (te.attacksUsedInAction === 0) {
        te.attackActionActive = false;
        if (te.actionsSpent > 0) te.actionsSpent -= 1;
      } else {
        te.attackActionActive = true;
      }
      return { ok: true, slot: "attack", turnEconomy: te };
    }
    if (te.actionsSpent > 0) {
      te.actionsSpent -= 1;
      return { ok: true, slot: "attack", turnEconomy: te };
    }
    return { ok: false, reason: "nothing-to-refund", slot: "attack", turnEconomy: te };
  }
  if (normSlot === "action") {
    if (te.actionsSpent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "action", turnEconomy: te };
    te.actionsSpent -= 1;
    if (te.actionsSpent === 0) {
      te.attacksUsedInAction = 0;
      te.attackActionActive = false;
    }
    return { ok: true, slot: "action", turnEconomy: te };
  }
  if (normSlot === "bonus") {
    if (te.bonusActionsSpent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "bonus", turnEconomy: te };
    te.bonusActionsSpent -= 1;
    if (te.bonusActionsSpent === 0) te.bonusPowerCast = false;
    return { ok: true, slot: "bonus", turnEconomy: te };
  }
  if (normSlot === "reaction") {
    const spent = Math.max(te.reactionUsed ? 1 : 0, _teInt(te.reactionsSpentThisRound, 0, 0));
    if (spent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "reaction", turnEconomy: te };
    te.reactionsSpentThisRound = Math.max(0, spent - 1);
    te.reactionUsed = false;
    if (te.reactionsSpentThisRound === 0) te.lastReactionTurnStamp = "";
    return { ok: true, slot: "reaction", turnEconomy: te };
  }
  if (normSlot === "extraAction") {
    if (te.extraActionsGranted <= 0) return { ok: false, reason: "nothing-to-refund", slot: "extraAction", turnEconomy: te };
    te.extraActionsGranted -= 1;
    return { ok: true, slot: "extraAction", turnEconomy: te };
  }
  return { ok: false, reason: "invalid-slot", slot: normSlot || rawSlot, turnEconomy: te };
}

/* ---------- 7. Player Initiative Mode State-Transition Orchestrator ---------- */

function _teActorHasExtraFirstRoundTurn(profile, session) {
  if (!profile || typeof resolveDefenseEffects !== "function") return false;
  try {
    const traits = resolveDefenseEffects(profile, session || {})?.combatTraits || [];
    return traits.some(ct => ct && ct.kind === "extraFirstRoundTurn");
  } catch {
    return false;
  }
}

function _teRechargeTurnPoolsOnSession(profile, session) {
  const recharged = [];
  if (!profile || !session || typeof collectCharacterEffects !== "function") return recharged;
  const all = collectCharacterEffects(profile, session) || [];
  const resList = typeof characterResources === "function" ? (characterResources(profile, session) || []) : [];
  const turnPoolIds = new Set();
  for (const ef of all) {
    if (ef && ef.type === "resourcePool" && String(ef.recharge || "").toLowerCase() === "turn" && ef.id) {
      turnPoolIds.add(String(ef.id));
    }
  }
  for (const pool of resList) {
    if (!pool || !pool.id) continue;
    if (!turnPoolIds.has(pool.id) && String(pool.resetOn || pool.recharge || "").toLowerCase() !== "turn") continue;
    const prevVal = Number(pool.value);
    const maxVal = Number(pool.max);
    if (Number.isFinite(prevVal) && Number.isFinite(maxVal) && prevVal < maxVal) {
      if (typeof resetResourcePool === "function") resetResourcePool(session, pool.id);
      else if (session.spent && typeof session.spent === "object") session.spent[pool.id] = 0;
      recharged.push({ poolId: pool.id, label: String(pool.label || pool.id), previousValue: prevVal, value: maxVal, max: maxVal });
    }
  }
  return recharged;
}

function resolvePlayerInitiativeTransitions(profile, session, action, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const act = String(action || "").trim();
  const expiredEffects = [];
  const expiredConditions = [];
  const onEndResults = [];
  const rechargedPools = [];
  const seededEffects = [];
  let prompts = [];

  if (act === "enter") {
    const hasExtraFirst = _teActorHasExtraFirstRoundTurn(profile, nextSession);
    const companionsMap = {};
    if (Array.isArray(nextSession.companions)) {
      for (const comp of nextSession.companions) {
        if (!comp || typeof comp !== "object" || !comp.id) continue;
        comp.reactionUsed = false;
        companionsMap[String(comp.id)] = {
          hasActedInCombat: false,
          turnEconomy: createDefaultTurnEconomy(false)
        };
      }
    }
    nextSession.reactionUsed = false;
    nextSession.playerCombat = {
      active: true,
      round: 1,
      phase: "onTurn",
      hasActedInCombat: false,
      extraFirstRoundTurnPending: hasExtraFirst,
      turnSeq: 1,
      showUnavailable: false,
      turnEconomy: createDefaultTurnEconomy(false),
      dismissedPromptIds: [],
      companions: companionsMap
    };

    const seedRes = seedActorCombatStartEffectsPure(profile, nextSession, { mutateInPlace: true });
    rechargedPools.push(...seedRes.rechargedPools);
    seededEffects.push(...seedRes.seededEffects);

    prompts = collectActorInitiativeTriggers(profile, nextSession, {
      round: 1,
      hasActedInCombat: false,
      includeFirstTurn: true
    });

    return {
      ok: true,
      action: "enter",
      nextSession,
      prompts,
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      summary: "Entered Initiative · Round 1"
    };
  }

  if (act === "exit") {
    nextSession.playerCombat = null;
    nextSession.reactionUsed = false;
    if (Array.isArray(nextSession.companions)) {
      for (const comp of nextSession.companions) {
        if (comp && typeof comp === "object") comp.reactionUsed = false;
      }
    }
    return {
      ok: true,
      action: "exit",
      nextSession,
      prompts: [],
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      summary: "Exited Combat"
    };
  }

  const pc = nextSession.playerCombat;
  if (!pc || typeof pc !== "object" || !pc.active) {
    return {
      ok: false,
      reason: "not-in-initiative",
      action: act,
      nextSession,
      prompts: [],
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      summary: ""
    };
  }

  if (act === "endTurn") {
    // Collect endOfTurn triggers BEFORE ticking endOfOwnTurn expirations (matches gm-engine.js L1148-1151)
    prompts = collectActorDueTurnTriggers(profile, nextSession, "endOfTurn");

    const tickRes = tickActorSessionEffectsPure(profile, nextSession, "endOfTurn", { mutateInPlace: true });
    expiredEffects.push(...tickRes.expiredEffects);
    expiredConditions.push(...tickRes.expiredConditions);
    onEndResults.push(...tickRes.onEndResults);

    if (Array.isArray(nextSession.companions)) {
      for (const comp of nextSession.companions) {
        if (!comp || typeof comp !== "object") continue;
        if (Array.isArray(comp.effects) && comp.effects.length) {
          const cTick = tickActorSessionEffectsPure(comp.statblock ? { isStatblock: true, isCompanion: true, statblock: comp.statblock } : null, comp, "endOfTurn", { mutateInPlace: true, actorId: String(comp.id || "comp") });
          expiredEffects.push(...cTick.expiredEffects.map(e => Object.assign({ companionId: comp.id, companionName: comp.name || "Companion" }, e)));
          expiredConditions.push(...cTick.expiredConditions.map(e => Object.assign({ companionId: comp.id, companionName: comp.name || "Companion" }, e)));
        }
        if (comp.id && pc.companions && pc.companions[comp.id]) {
          pc.companions[comp.id].hasActedInCombat = true;
        }
      }
    }

    pc.hasActedInCombat = true;
    pc.phase = "betweenTurns";
    pc.dismissedPromptIds = [];

    return {
      ok: true,
      action: "endTurn",
      nextSession,
      prompts,
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      summary: "End Turn · Round " + _teInt(pc.round, 1, 1)
    };
  }

  if (act === "startTurn") {
    let isExtraFirstRoundTurn = false;
    if (pc.extraFirstRoundTurnPending && _teInt(pc.round, 1, 1) === 1) {
      pc.extraFirstRoundTurnPending = false;
      isExtraFirstRoundTurn = true;
    } else {
      pc.round = _teInt(pc.round, 1, 1) + 1;
    }
    pc.turnSeq = _teInt(pc.turnSeq, 1, 1) + 1;
    pc.phase = "onTurn";
    pc.dismissedPromptIds = [];
    pc.turnEconomy = resetActorTurnEconomyPure(pc.turnEconomy);
    nextSession.reactionUsed = false;

    rechargedPools.push(..._teRechargeTurnPoolsOnSession(profile, nextSession));

    const tickRes = tickActorSessionEffectsPure(profile, nextSession, "startOfTurn", { mutateInPlace: true });
    expiredEffects.push(...tickRes.expiredEffects);
    expiredConditions.push(...tickRes.expiredConditions);
    onEndResults.push(...tickRes.onEndResults);

    if (!pc.companions || typeof pc.companions !== "object") pc.companions = {};
    if (Array.isArray(nextSession.companions)) {
      for (const comp of nextSession.companions) {
        if (!comp || typeof comp !== "object" || !comp.id) continue;
        comp.reactionUsed = false;
        const cid = String(comp.id);
        const prevComp = pc.companions[cid] || { hasActedInCombat: false };
        pc.companions[cid] = {
          hasActedInCombat: Boolean(prevComp.hasActedInCombat),
          turnEconomy: createDefaultTurnEconomy(false)
        };
        if (Array.isArray(comp.effects) && comp.effects.length) {
          const cTick = tickActorSessionEffectsPure(comp.statblock ? { isStatblock: true, isCompanion: true, statblock: comp.statblock } : null, comp, "startOfTurn", { mutateInPlace: true, actorId: cid });
          expiredEffects.push(...cTick.expiredEffects.map(e => Object.assign({ companionId: cid, companionName: comp.name || "Companion" }, e)));
          expiredConditions.push(...cTick.expiredConditions.map(e => Object.assign({ companionId: cid, companionName: comp.name || "Companion" }, e)));
        }
      }
    }

    prompts = collectActorDueTurnTriggers(profile, nextSession, "startOfTurn");

    return {
      ok: true,
      action: "startTurn",
      isExtraFirstRoundTurn,
      nextSession,
      prompts,
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      summary: isExtraFirstRoundTurn
        ? "Start Turn · Round 1 (Extra Turn)"
        : ("Start Turn · Round " + pc.round)
    };
  }

  return {
    ok: false,
    reason: "unknown-action",
    action: act,
    nextSession,
    prompts: [],
    expiredEffects,
    expiredConditions,
    onEndResults,
    rechargedPools,
    seededEffects,
    summary: ""
  };
}
