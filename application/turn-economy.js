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

const TURN_ECONOMY_READIED_ACTION_KINDS = Object.freeze([
  "weapon",
  "power",
  "actionGrant",
  "standard"
]);

const TURN_ECONOMY_MULTIATTACK_STEP_CATEGORIES = Object.freeze([
  "melee",
  "ranged",
  "forcePower",
  "techPower",
  "anyPower",
  "anyAttack"
]);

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
  if (raw === "dodge") return "dodge";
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

function normalizeReadiedAction(raw) {
  if (!_teIsPlainObj(raw)) return null;
  const rawKind = String(raw.kind || "").trim();
  const isPowerHint = rawKind === "power" || raw.isPower === true || Boolean(String(raw.powerName || "").trim());
  let kind = TURN_ECONOMY_READIED_ACTION_KINDS.includes(rawKind)
    ? rawKind
    : (isPowerHint
      ? "power"
      : ((raw.weaponId || raw.weaponName)
        ? "weapon"
        : ((raw.actionGrantId || raw.actionGrantName) ? "actionGrant" : "standard")));
  const isPower = kind === "power" || raw.isPower === true;
  if (isPower) kind = "power";

  const trigger = String(raw.trigger || "").trim();
  const fallbackName = String(
    raw.actionName || raw.powerName || raw.weaponName || raw.actionGrantName || raw.standardActionId || ""
  ).trim();
  if (!trigger && !fallbackName) return null;

  const actionName = fallbackName || (isPower ? "Readied Power" : "Readied Action");
  const out = {
    kind,
    trigger: trigger || "When triggered",
    actionName,
    setAtRound: Math.max(0, _teInt(raw.setAtRound, 0)),
    isPower
  };

  if (kind === "weapon") {
    if (typeof raw.weaponId === "string" && raw.weaponId.trim()) out.weaponId = raw.weaponId.trim();
    out.weaponName = String(raw.weaponName || actionName).trim();
    if (typeof raw.attackMode === "string" && raw.attackMode.trim()) out.attackMode = raw.attackMode.trim();
  } else if (kind === "actionGrant") {
    if (typeof raw.actionGrantId === "string" && raw.actionGrantId.trim()) out.actionGrantId = raw.actionGrantId.trim();
    out.actionGrantName = String(raw.actionGrantName || actionName).trim();
  } else if (kind === "standard") {
    if (typeof raw.standardActionId === "string" && raw.standardActionId.trim()) {
      out.standardActionId = raw.standardActionId.trim();
    }
  }

  if (isPower) {
    const powerName = String(raw.powerName || actionName || "Readied Power").trim();
    const castLevel = Math.max(0, _teInt(raw.castLevel ?? raw.level, 0));
    const powerPreSpent = raw.powerPreSpent !== undefined ? Boolean(raw.powerPreSpent) : (castLevel >= 1);
    const pointCost = Number.isFinite(Number(raw.pointCost))
      ? Math.max(0, Math.trunc(Number(raw.pointCost)))
      : (powerPreSpent && castLevel >= 1 ? (castLevel + 1) : 0);
    const concentrationId = String(raw.concentrationId || raw.concentrationName || ("Readied: " + powerName)).trim();
    const concentrationName = String(raw.concentrationName || concentrationId).trim();
    out.actionName = powerName;
    out.powerName = powerName;
    out.powerType = String(raw.powerType || "").trim();
    out.castLevel = castLevel;
    out.powerRequiresConcentration = Boolean(raw.powerRequiresConcentration);
    out.powerPreSpent = powerPreSpent;
    out.pointCost = pointCost;
    out.concentrationId = concentrationId;
    out.concentrationName = concentrationName;
    if (typeof raw.castingPeriod === "string" && raw.castingPeriod.trim()) {
      out.castingPeriod = raw.castingPeriod.trim();
    }
  } else {
    out.powerPreSpent = false;
    out.concentrationId = "";
  }

  return out;
}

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
    dodging: false,
    readiedAction: null,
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
    dodging: Boolean(src.dodging),
    readiedAction: normalizeReadiedAction(src.readiedAction),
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

/* ---------- 5b. Shared Pure Multiattack Spec & Quota Engine ---------- */

function _teNormMultiattackName(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, "")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function _teFormatMultiattackStepLabel(step) {
  if (!step || typeof step !== "object") return "Attack";
  const c = Math.max(1, _teInt(step.count, 1));
  const prefix = c > 1 ? (c + "× ") : "";
  const base = step.actionName
    ? String(step.actionName)
    : (Array.isArray(step.actionNames) && step.actionNames.length
      ? step.actionNames.join(" / ")
      : ({
          melee: "Melee Attack",
          ranged: "Ranged Attack",
          forcePower: "Force Power",
          techPower: "Tech Power",
          anyPower: "Power",
          anyAttack: "Attack"
        }[step.category] || "Attack"));
  return prefix + base + (step.optional ? " (opt.)" : "");
}

function resolveActorMultiattackSpec(profile) {
  const sb = (profile && _teIsPlainObj(profile.statblock))
    ? profile.statblock
    : ((profile && Array.isArray(profile.actions)) ? profile : null);
  const actions = (sb && Array.isArray(sb.actions)) ? sb.actions : [];
  const multiattackActions = actions.filter(a => a && a.isMultiattack);
  if (!multiattackActions.length) {
    return {
      hasMultiattack: false,
      hasStructuredSpec: false,
      actionName: "",
      attackCount: 1,
      modes: []
    };
  }
  let attackCount = 1;
  const modes = [];
  const seenModeIds = new Set();
  for (const ma of multiattackActions) {
    const ec = _teInt(ma.attackCount ?? ma.multiattackCount, 0);
    if (ec > attackCount) attackCount = ec;
    const rawModes = Array.isArray(ma.multiattackSpec?.modes) ? ma.multiattackSpec.modes : [];
    for (let mIdx = 0; mIdx < rawModes.length; mIdx++) {
      const rm = rawModes[mIdx];
      if (!rm || typeof rm !== "object" || !Array.isArray(rm.steps) || !rm.steps.length) continue;
      let id = String(rm.id || ("mode_" + (modes.length + 1))).trim();
      if (!id) id = "mode_" + (modes.length + 1);
      if (seenModeIds.has(id)) id = id + "_" + (modes.length + 1);
      seenModeIds.add(id);
      const steps = [];
      let requiredTotal = 0;
      let allTotal = 0;
      for (let sIdx = 0; sIdx < rm.steps.length; sIdx++) {
        const rs = rm.steps[sIdx];
        if (!rs || typeof rs !== "object") continue;
        const count = Math.max(1, _teInt(rs.count, 1));
        const stepObj = {
          key: "step_" + sIdx,
          stepIndex: sIdx,
          count,
          optional: Boolean(rs.optional),
          ...(rs.conditional ? { conditional: String(rs.conditional) } : {})
        };
        if (typeof rs.actionName === "string" && rs.actionName.trim()) {
          stepObj.actionName = rs.actionName.trim();
        } else if (Array.isArray(rs.actionNames) && rs.actionNames.length) {
          stepObj.actionNames = rs.actionNames.map(x => String(x || "").trim()).filter(Boolean);
        } else if (typeof rs.category === "string" && TURN_ECONOMY_MULTIATTACK_STEP_CATEGORIES.includes(rs.category)) {
          stepObj.category = rs.category;
        } else {
          continue;
        }
        stepObj.label = _teFormatMultiattackStepLabel(stepObj);
        steps.push(stepObj);
        allTotal += count;
        if (!stepObj.optional) requiredTotal += count;
      }
      if (!steps.length) continue;
      const totalCount = requiredTotal > 0 ? requiredTotal : allTotal;
      if (totalCount > attackCount) attackCount = totalCount;
      modes.push({
        id,
        label: String(rm.label || steps.map(s => s.label).join(" + ")).trim(),
        steps,
        totalCount,
        allTotal
      });
    }
  }
  return {
    hasMultiattack: true,
    hasStructuredSpec: modes.length > 0,
    actionName: String(multiattackActions[0].name || "Multiattack"),
    attackCount: Math.max(2, attackCount),
    modes
  };
}

function matchActorMultiattackStep(step, candidate) {
  if (!step || typeof step !== "object" || !candidate || typeof candidate !== "object") return false;
  const candNameRaw = String(candidate.actionName || candidate.name || "").trim();
  const candNorm = _teNormMultiattackName(candNameRaw);
  const candExact = candNameRaw.toLowerCase();

  if (step.actionName) {
    const stepExact = String(step.actionName).trim().toLowerCase();
    const stepNorm = _teNormMultiattackName(step.actionName);
    return Boolean((candExact && candExact === stepExact) || (candNorm && stepNorm && candNorm === stepNorm));
  }
  if (Array.isArray(step.actionNames) && step.actionNames.length) {
    return step.actionNames.some(an => {
      const sExact = String(an || "").trim().toLowerCase();
      const sNorm = _teNormMultiattackName(an);
      return Boolean((candExact && candExact === sExact) || (candNorm && sNorm && candNorm === sNorm));
    });
  }
  if (step.category) {
    const atkKind = String(candidate.attackKind || candidate.kind || "").trim();
    const powType = String(candidate.powerType || "").trim().toLowerCase();
    const candCat = String(candidate.category || "").trim();
    if (candCat && candCat === step.category) return true;
    if (step.category === "melee") {
      return atkKind === "meleeWeapon" || atkKind === "meleePower" || atkKind === "melee";
    }
    if (step.category === "ranged") {
      return atkKind === "rangedWeapon" || atkKind === "rangedPower" || atkKind === "ranged";
    }
    if (step.category === "forcePower") {
      return powType === "force" || (candidate.isPower === true && powType === "force");
    }
    if (step.category === "techPower") {
      return powType === "tech" || (candidate.isPower === true && powType === "tech");
    }
    if (step.category === "anyPower") {
      return candidate.isPower === true || powType === "force" || powType === "tech";
    }
    if (step.category === "anyAttack") {
      return candidate.isAttack === true || Boolean(atkKind) || candCat === "melee" || candCat === "ranged";
    }
  }
  return false;
}

function resolveActorMultiattackState(profile, rawTurnEconomy = null) {
  const spec = resolveActorMultiattackSpec(profile);
  const rawTe = _teIsPlainObj(rawTurnEconomy) ? rawTurnEconomy : {};
  const activeBranchId = (typeof rawTe.multiattackBranchId === "string" && rawTe.multiattackBranchId.trim())
    ? rawTe.multiattackBranchId.trim()
    : null;
  const activeMode = activeBranchId
    ? (spec.modes.find(m => m.id === activeBranchId) || null)
    : null;
  const storedQuotas = _teIsPlainObj(rawTe.multiattackQuotas) ? rawTe.multiattackQuotas : {};

  const quotas = [];
  let totalMax = 0;
  let totalSpent = 0;
  let totalRemaining = 0;
  let requiredRemaining = 0;

  if (activeMode) {
    for (const st of activeMode.steps) {
      const stored = storedQuotas[st.key];
      const max = Math.max(1, _teInt(_teIsPlainObj(stored) ? stored.max : undefined, st.count));
      const spent = Math.min(max, Math.max(0, _teInt(_teIsPlainObj(stored) ? stored.spent : stored, 0)));
      const remaining = Math.max(0, max - spent);
      quotas.push({
        key: st.key,
        stepIndex: st.stepIndex,
        label: st.label,
        ...(st.actionName ? { actionName: st.actionName } : {}),
        ...(st.actionNames ? { actionNames: [...st.actionNames] } : {}),
        ...(st.category ? { category: st.category } : {}),
        count: max,
        spent,
        remaining,
        optional: Boolean(st.optional),
        ...(st.conditional ? { conditional: st.conditional } : {})
      });
      totalMax += max;
      totalSpent += spent;
      totalRemaining += remaining;
      if (!st.optional) requiredRemaining += remaining;
    }
  }

  return {
    hasMultiattack: spec.hasMultiattack,
    hasStructuredSpec: spec.hasStructuredSpec,
    actionName: spec.actionName,
    attackCount: spec.attackCount,
    modes: spec.modes,
    activeBranchId: activeMode ? activeMode.id : null,
    activeMode,
    quotas,
    totalMax,
    totalSpent,
    totalRemaining,
    requiredRemaining,
    hasRemainingQuota: Boolean(activeMode && totalRemaining > 0),
    canContinueMultiattack: Boolean(activeMode && totalRemaining > 0)
  };
}

function selectActorMultiattackBranchPure(profile, rawTurnEconomy, branchId, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const spec = resolveActorMultiattackSpec(profile);
  if (!spec.hasStructuredSpec) {
    return { ok: false, reason: "no-structured-multiattack", turnEconomy: te };
  }
  const targetId = String(branchId || "").trim();
  const mode = spec.modes.find(m => m.id === targetId) || null;
  if (!mode) {
    return { ok: false, reason: "invalid-branch-id", branchId: targetId, turnEconomy: te };
  }
  const alreadyInMulti = Boolean(te.multiattackBranchId && te.attackActionActive);
  if (!alreadyInMulti && opts.spendAction !== false) {
    if (opts.session) {
      const econ = resolveActorTurnEconomy(profile, opts.session, te, opts);
      if (!econ.canAction && opts.force !== true) {
        return {
          ok: false,
          reason: econ.lockedOut ? "locked-out" : "action-unavailable",
          blockedReason: econ.lockReason || "Action already spent",
          turnEconomy: te,
          economy: econ
        };
      }
    } else if (opts.force !== true) {
      const actionsMax = 1 + _teInt(te.extraActionsGranted, 0, 0);
      if (te.actionsSpent >= actionsMax) {
        return {
          ok: false,
          reason: "action-unavailable",
          blockedReason: "Action already spent",
          turnEconomy: te
        };
      }
    }
    te.actionsSpent += 1;
  }
  const quotas = {};
  for (const st of mode.steps) {
    quotas[st.key] = { spent: 0, max: st.count };
  }
  te.multiattackBranchId = mode.id;
  te.multiattackQuotas = quotas;
  te.attacksUsedInAction = 0;
  te.attackActionActive = true;
  return {
    ok: true,
    branchId: mode.id,
    mode,
    turnEconomy: te,
    multiattackState: resolveActorMultiattackState(profile, te)
  };
}

function spendActorMultiattackQuotaStepPure(profile, rawTurnEconomy, stepKeyOrCandidate, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const maState = resolveActorMultiattackState(profile, te);
  if (!maState.activeMode) {
    return { ok: false, reason: "no-active-branch", turnEconomy: te };
  }
  let matched = null;
  if (typeof stepKeyOrCandidate === "string") {
    matched = maState.quotas.find(q => q.key === stepKeyOrCandidate) || null;
  } else if (stepKeyOrCandidate && typeof stepKeyOrCandidate === "object") {
    matched = maState.quotas.find(q => q.remaining > 0 && matchActorMultiattackStep(q, stepKeyOrCandidate))
      || maState.quotas.find(q => matchActorMultiattackStep(q, stepKeyOrCandidate))
      || null;
  }
  if (!matched) {
    return { ok: false, reason: "no-matching-step", branchId: maState.activeBranchId, turnEconomy: te };
  }
  if (matched.remaining <= 0 && opts.force !== true) {
    return {
      ok: false,
      reason: "quota-exhausted",
      branchId: maState.activeBranchId,
      stepKey: matched.key,
      turnEconomy: te
    };
  }
  if (!_teIsPlainObj(te.multiattackQuotas)) {
    te.multiattackQuotas = {};
    for (const q of maState.quotas) te.multiattackQuotas[q.key] = { spent: q.spent, max: q.count };
  }
  const entry = _teIsPlainObj(te.multiattackQuotas[matched.key])
    ? te.multiattackQuotas[matched.key]
    : { spent: matched.spent, max: matched.count };
  entry.spent = Math.min(entry.max, _teInt(entry.spent, 0, 0) + 1);
  te.multiattackQuotas[matched.key] = entry;
  te.attacksUsedInAction = Object.values(te.multiattackQuotas).reduce((sum, q) => sum + _teInt(_teIsPlainObj(q) ? q.spent : q, 0, 0), 0);
  const afterState = resolveActorMultiattackState(profile, te);
  te.attackActionActive = afterState.totalRemaining > 0;
  return {
    ok: true,
    branchId: maState.activeBranchId,
    stepKey: matched.key,
    turnEconomy: te,
    multiattackState: afterState
  };
}

function refundActorMultiattackQuotaStepPure(profile, rawTurnEconomy, stepKey, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const maState = resolveActorMultiattackState(profile, te);
  if (!maState.activeMode) {
    return { ok: false, reason: "no-active-branch", turnEconomy: te };
  }
  const key = String(stepKey || "").trim();
  const matched = maState.quotas.find(q => q.key === key) || null;
  if (!matched || matched.spent <= 0) {
    return {
      ok: false,
      reason: "nothing-to-refund",
      branchId: maState.activeBranchId,
      stepKey: key,
      turnEconomy: te
    };
  }
  if (!_teIsPlainObj(te.multiattackQuotas)) {
    te.multiattackQuotas = {};
    for (const q of maState.quotas) te.multiattackQuotas[q.key] = { spent: q.spent, max: q.count };
  }
  const entry = _teIsPlainObj(te.multiattackQuotas[key])
    ? te.multiattackQuotas[key]
    : { spent: matched.spent, max: matched.count };
  entry.spent = Math.max(0, _teInt(entry.spent, 0, 0) - 1);
  te.multiattackQuotas[key] = entry;
  te.attacksUsedInAction = Object.values(te.multiattackQuotas).reduce((sum, q) => sum + _teInt(_teIsPlainObj(q) ? q.spent : q, 0, 0), 0);
  te.attackActionActive = true;
  return {
    ok: true,
    branchId: maState.activeBranchId,
    stepKey: key,
    turnEconomy: te,
    multiattackState: resolveActorMultiattackState(profile, te)
  };
}

/* ---------- 5c. Shared Pure Ready-Action Engine (SW5e PHB Ch. 9) ---------- */

function _teLookupPowerCatalogEntry(powerName) {
  const key = _teNormName(powerName);
  if (!key) return null;
  const list = (typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS))
    ? SW5E_POWERS
    : (typeof globalThis !== "undefined" && Array.isArray(globalThis.SW5E_POWERS) ? globalThis.SW5E_POWERS : []);
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p && _teNormName(p.name) === key) return p;
  }
  return null;
}

function _teIsOneActionCastingPeriod(rawPeriod) {
  const s = String(rawPeriod || "").trim().toLowerCase();
  if (!s) return true;
  if (s === "1 action" || s === "action" || s.startsWith("1 action")) return true;
  return false;
}

function _teSpendPowerPointsOnSession(profile, session, poolKey, cost) {
  const amt = Math.max(0, _teInt(cost, 0));
  if (!session || typeof session !== "object" || amt <= 0) {
    return { spentTotal: 0, fromTemp: 0, fromPool: 0 };
  }
  const isTech = String(poolKey || "").trim().toLowerCase() === "tech";
  if (isTech && typeof spendTechPoints === "function") {
    spendTechPoints(session, amt, 0, profile || null);
    return { spentTotal: amt };
  }
  if (!isTech && typeof spendForcePoints === "function") {
    spendForcePoints(session, amt, 0, profile || null);
    return { spentTotal: amt };
  }
  const tempKey = isTech ? "tempTech" : "tempForce";
  const usedKey = isTech ? "techUsed" : "forceUsed";
  const curTemp = Math.max(0, _teInt(session[tempKey], 0));
  const fromTemp = Math.min(amt, curTemp);
  const fromPool = amt - fromTemp;
  session[tempKey] = Math.max(0, curTemp - fromTemp);
  session[usedKey] = Math.max(0, _teInt(session[usedKey], 0)) + fromPool;
  return { spentTotal: amt, fromTemp, fromPool };
}

function _teClearConcentrationOnSession(profile, session, targetName = "", opts = {}) {
  if (!session || typeof session !== "object") return false;
  if (typeof endConcentration === "function") {
    endConcentration(session, targetName || "", {
      reason: opts.reason || "readiedRelease",
      profile: profile || null
    });
    return true;
  }
  const emptyConc = "";
  const tKey = _teNormName(targetName);
  if (!tKey) {
    session.concentration = emptyConc;
    if (Object.prototype.hasOwnProperty.call(session, "concentration2")) session.concentration2 = emptyConc;
    return true;
  }
  if (_teNormName(session.concentration || "") === tKey) {
    session.concentration = (session.concentration2 && _teNormName(session.concentration2) !== tKey) ? session.concentration2 : emptyConc;
    if (Object.prototype.hasOwnProperty.call(session, "concentration2")) session.concentration2 = emptyConc;
    return true;
  }
  if (_teNormName(session.concentration2 || "") === tKey) {
    session.concentration2 = emptyConc;
    return true;
  }
  return false;
}

function _teCheckReadiedPowerAffordability(profile, session, poolKey, cost) {
  const amt = Math.max(0, _teInt(cost, 0));
  if (!profile || !session || !poolKey || amt <= 0) return { ok: true, available: null, max: 0 };
  const isTech = String(poolKey || "").trim().toLowerCase() === "tech";
  const cs = (typeof castingStats === "function") ? castingStats(profile, session) : null;
  const maxPts = cs ? Math.max(0, _teInt(isTech ? cs.techMax : cs.forceMax, 0)) : 0;
  if (maxPts <= 0) return { ok: true, available: null, max: 0 };
  const usedPts = Math.max(0, _teInt(session[isTech ? "techUsed" : "forceUsed"], 0));
  const tempPts = Math.max(0, _teInt(session[isTech ? "tempTech" : "tempForce"], 0));
  const available = Math.max(0, maxPts - usedPts) + tempPts;
  return { ok: available >= amt, available, max: maxPts };
}

function _teHasConcentrationMatch(session, expectedKey) {
  if (!session || typeof session !== "object") return false;
  const live1 = _teNormName(session.concentration || "");
  const live2 = _teNormName(session.concentration2 || "");
  if (!expectedKey) return Boolean(live1 || live2);
  return Boolean((live1 && live1 === expectedKey) || (live2 && live2 === expectedKey));
}

function _teReleaseReadiedHoldingConcentration(profile, session, readiedAction, opts = {}) {
  if (!session || typeof session !== "object" || !readiedAction || readiedAction.isPower !== true) return false;
  const expectedId = String(readiedAction.concentrationId || readiedAction.concentrationName || "").trim();
  const expectedKey = _teNormName(expectedId);
  if (!_teHasConcentrationMatch(session, expectedKey)) return false;
  return _teClearConcentrationOnSession(profile, session, expectedId || session.concentration || session.concentration2, opts);
}

function _teClearDodgingConditionOnSession(session) {
  if (!session || !Array.isArray(session.effects) || !session.effects.length) return false;
  const before = session.effects.length;
  session.effects = session.effects.filter(ef => !(ef && ef.isCondition === true && _teNormName(ef.name) === "dodging"));
  return session.effects.length !== before;
}

function setActorReadiedActionPure(profile, session, rawTurnEconomy, spec = {}, opts = {}) {
  const nextSess = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const srcTe = _teIsPlainObj(rawTurnEconomy)
    ? rawTurnEconomy
    : (_teIsPlainObj(nextSess.playerCombat?.turnEconomy) ? nextSess.playerCombat.turnEconomy : {});
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(srcTe, Boolean(srcTe.reactionUsed || nextSess.reactionUsed));

  const trigger = String(spec?.trigger || "").trim();
  const rawActionName = String(
    spec?.actionName || spec?.powerName || spec?.weaponName || spec?.actionGrantName || spec?.standardActionId || ""
  ).trim();
  if (!trigger && !rawActionName) {
    return { ok: false, reason: "empty-readied-action", session: nextSess, turnEconomy: te };
  }

  const rawKind = String(spec?.kind || "").trim();
  const isPower = rawKind === "power" || spec?.isPower === true;
  const kind = isPower
    ? "power"
    : (TURN_ECONOMY_READIED_ACTION_KINDS.includes(rawKind)
      ? rawKind
      : ((spec?.weaponId || spec?.weaponName)
        ? "weapon"
        : ((spec?.actionGrantId || spec?.actionGrantName) ? "actionGrant" : "standard")));

  let powerEntry = null;
  let powerName = "";
  let powerType = "";
  let castLevel = 0;
  let powerRequiresConcentration = false;
  let castingPeriod = "";
  if (isPower) {
    powerName = String(spec?.powerName || rawActionName || "Readied Power").trim();
    powerEntry = _teLookupPowerCatalogEntry(powerName);
    powerType = String(spec?.powerType || powerEntry?.type || "").trim();
    castLevel = Math.max(0, _teInt(spec?.castLevel ?? spec?.level ?? powerEntry?.level, 0));
    powerRequiresConcentration = Boolean(spec?.powerRequiresConcentration ?? powerEntry?.concentration);
    castingPeriod = String(spec?.castingPeriod || powerEntry?.castingPeriod || powerEntry?.castingTime || "").trim();
    if (opts.allowAnyCastingPeriod !== true && castingPeriod && !_teIsOneActionCastingPeriod(castingPeriod)) {
      return {
        ok: false,
        reason: "invalid-readied-power-casting-period",
        blockedReason: "Only 1-action powers can be readied (SW5e PHB Ch. 9).",
        castingPeriod,
        session: nextSess,
        turnEconomy: te
      };
    }
    const willSpendPts = castLevel >= 1 && spec?.spendPoints !== false && spec?.powerPreSpent !== false;
    if (willSpendPts && opts.force !== true) {
      const checkCost = Number.isFinite(Number(spec?.pointCost)) ? Math.max(0, Math.trunc(Number(spec.pointCost))) : (castLevel + 1);
      const checkPool = powerType.toLowerCase() === "tech" ? "tech" : (powerType.toLowerCase() === "force" ? "force" : "");
      if (checkPool && checkCost > 0) {
        const afford = _teCheckReadiedPowerAffordability(profile, nextSess, checkPool, checkCost);
        if (!afford.ok) {
          return {
            ok: false,
            reason: "insufficient-power-points",
            blockedReason: "Needs " + checkCost + " " + (checkPool === "tech" ? "Tech" : "Force") + " Points (" + afford.available + " available).",
            pointCost: checkCost,
            pointsAvailable: afford.available,
            session: nextSess,
            turnEconomy: te
          };
        }
      }
    }
  }

  if (opts.spendAction !== false) {
    const econ = resolveActorTurnEconomy(profile, nextSess, te, opts);
    if (!econ.canAction && opts.force !== true) {
      return {
        ok: false,
        reason: econ.lockedOut ? "locked-out" : "action-slot-unavailable",
        blockedReason: econ.lockReason || "Action already spent",
        session: nextSess,
        turnEconomy: te,
        economy: econ
      };
    }
    spendActorTurnSlotPure(te, "action", { mutateInPlace: true });
  }

  let brokenPriorConcentration = null;
  let pointsSpent = 0;
  let readiedAction = null;
  const setAtRound = Math.max(0, _teInt(spec?.setAtRound ?? opts.round ?? nextSess.playerCombat?.round, 0));

  if (isPower) {
    const concentrationId = String(spec?.concentrationId || spec?.concentrationName || ("Readied: " + powerName)).trim();
    const prevConc = String(nextSess.concentration || "").trim();
    if (prevConc) {
      brokenPriorConcentration = prevConc;
      _teClearConcentrationOnSession(profile, nextSess, "", { reason: "concentrationBreak" });
    }
    nextSess.concentration = concentrationId;

    const shouldSpendPoints = castLevel >= 1 && spec?.spendPoints !== false && spec?.powerPreSpent !== false;
    let powerPreSpent = false;
    if (shouldSpendPoints) {
      const ptCost = Number.isFinite(Number(spec?.pointCost))
        ? Math.max(0, Math.trunc(Number(spec.pointCost)))
        : (castLevel + 1);
      const poolKey = powerType.toLowerCase() === "tech"
        ? "tech"
        : (powerType.toLowerCase() === "force" ? "force" : "");
      if (poolKey && ptCost > 0) {
        _teSpendPowerPointsOnSession(profile, nextSess, poolKey, ptCost);
        pointsSpent = ptCost;
        powerPreSpent = true;
      } else if (spec?.powerPreSpent === true) {
        pointsSpent = ptCost;
        powerPreSpent = true;
      }
    }
    if (castLevel >= 1) {
      te.leveledActionPowerCast = true;
      te.leveledTurnPowerCast = true;
    }

    readiedAction = normalizeReadiedAction({
      ...spec,
      kind: "power",
      trigger: trigger || "When triggered",
      actionName: powerName,
      setAtRound,
      isPower: true,
      powerName,
      powerType,
      castLevel,
      powerRequiresConcentration,
      powerPreSpent,
      pointCost: pointsSpent,
      concentrationId,
      concentrationName: concentrationId,
      castingPeriod
    });
  } else {
    const prevReadied = normalizeReadiedAction(te.readiedAction || nextSess.playerCombat?.readiedAction);
    if (prevReadied && prevReadied.isPower === true) {
      _teReleaseReadiedHoldingConcentration(profile, nextSess, prevReadied, { reason: "readiedReplaced" });
    }
    readiedAction = normalizeReadiedAction({
      ...spec,
      kind,
      trigger: trigger || "When triggered",
      actionName: rawActionName || "Readied Action",
      setAtRound,
      isPower: false
    });
  }

  te.readiedAction = readiedAction;
  if (_teIsPlainObj(nextSess.playerCombat) && opts.syncPlayerCombat !== false) {
    if (!opts.mutateInPlace || !_teIsPlainObj(rawTurnEconomy)) {
      nextSess.playerCombat.turnEconomy = te;
    }
    nextSess.playerCombat.readiedAction = _teClone(readiedAction);
  }

  return {
    ok: true,
    session: nextSess,
    turnEconomy: te,
    readiedAction: _teClone(readiedAction),
    brokenPriorConcentration,
    pointsSpent
  };
}

function clearActorReadiedActionPure(session, rawTurnEconomy, opts = {}) {
  const nextSess = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const srcTe = _teIsPlainObj(rawTurnEconomy)
    ? rawTurnEconomy
    : (_teIsPlainObj(nextSess.playerCombat?.turnEconomy) ? nextSess.playerCombat.turnEconomy : {});
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(srcTe, Boolean(srcTe.reactionUsed || nextSess.reactionUsed));

  const prev = normalizeReadiedAction(te.readiedAction || nextSess.playerCombat?.readiedAction);
  te.readiedAction = null;
  if (_teIsPlainObj(nextSess.playerCombat) && opts.syncPlayerCombat !== false) {
    if (!opts.mutateInPlace || !_teIsPlainObj(rawTurnEconomy)) {
      nextSess.playerCombat.turnEconomy = te;
    }
    nextSess.playerCombat.readiedAction = null;
  }

  let concentrationReleased = false;
  if (prev && prev.isPower === true && opts.releaseConcentration !== false) {
    concentrationReleased = _teReleaseReadiedHoldingConcentration(
      opts.profile || null,
      nextSess,
      prev,
      { reason: opts.reason || "readiedCleared" }
    );
  }

  return {
    ok: true,
    session: nextSess,
    turnEconomy: te,
    previousReadiedAction: prev ? _teClone(prev) : null,
    concentrationReleased
  };
}

function dissipateReadiedPowerOnConcentrationBreakPure(session, rawTurnEconomy, targetName = "", opts = {}) {
  const nextSess = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const srcTe = _teIsPlainObj(rawTurnEconomy)
    ? rawTurnEconomy
    : (_teIsPlainObj(nextSess.playerCombat?.turnEconomy) ? nextSess.playerCombat.turnEconomy : {});
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(srcTe, Boolean(srcTe.reactionUsed || nextSess.reactionUsed));

  const ra = normalizeReadiedAction(te.readiedAction || nextSess.playerCombat?.readiedAction);
  if (!ra || ra.isPower !== true) {
    return { dissipated: false, readiedAction: null, session: nextSess, turnEconomy: te };
  }

  const targetKey = _teNormName(targetName);
  const rdConcIdKey = _teNormName(ra.concentrationId || "");
  const rdConcNameKey = _teNormName(ra.concentrationName || "");
  const rdPowKey = _teNormName(ra.powerName || "");
  const rdActKey = _teNormName(ra.actionName || "");

  if (!targetKey || targetKey === rdConcIdKey || targetKey === rdConcNameKey || targetKey === rdPowKey || targetKey === rdActKey) {
    te.readiedAction = null;
    if (_teIsPlainObj(nextSess.playerCombat) && opts.syncPlayerCombat !== false) {
      if (!opts.mutateInPlace || !_teIsPlainObj(rawTurnEconomy)) {
        nextSess.playerCombat.turnEconomy = te;
      }
      nextSess.playerCombat.readiedAction = null;
    }
    if (opts.clearSessionConcentration === true) {
      _teReleaseReadiedHoldingConcentration(opts.profile || null, nextSess, ra, { reason: "concentrationBreak" });
    }
    return {
      dissipated: true,
      readiedAction: _teClone(ra),
      session: nextSess,
      turnEconomy: te
    };
  }

  return { dissipated: false, readiedAction: _teClone(ra), session: nextSess, turnEconomy: te };
}

function triggerActorReadiedActionPure(profile, session, rawTurnEconomy, opts = {}) {
  const nextSess = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const srcTe = _teIsPlainObj(rawTurnEconomy)
    ? rawTurnEconomy
    : (_teIsPlainObj(nextSess.playerCombat?.turnEconomy) ? nextSess.playerCombat.turnEconomy : {});
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(srcTe, Boolean(srcTe.reactionUsed || nextSess.reactionUsed));

  const prev = normalizeReadiedAction(te.readiedAction || nextSess.playerCombat?.readiedAction);
  if (!prev) {
    return { ok: false, reason: "no-readied-action", session: nextSess, turnEconomy: te };
  }

  const econ = resolveActorTurnEconomy(profile, nextSess, te, opts);
  if (!econ.canReaction && opts.force !== true) {
    const reason = econ.reactionUsed
      ? "reaction-already-used"
      : (econ.reactionBlockedThisTurn ? "reaction-already-used-this-turn" : "reaction-blocked");
    return {
      ok: false,
      reason,
      blockedReason: econ.lockReason || (econ.reactionUsed ? "Reaction already used" : "Cannot take reactions"),
      session: nextSess,
      turnEconomy: te,
      economy: econ
    };
  }

  if (prev.isPower === true) {
    const expectedConc = _teNormName(prev.concentrationId || prev.concentrationName || "");
    if (expectedConc && !_teHasConcentrationMatch(nextSess, expectedConc)) {
      te.readiedAction = null;
      if (_teIsPlainObj(nextSess.playerCombat) && opts.syncPlayerCombat !== false) {
        if (!opts.mutateInPlace || !_teIsPlainObj(rawTurnEconomy)) {
          nextSess.playerCombat.turnEconomy = te;
        }
        nextSess.playerCombat.readiedAction = null;
      }
      return {
        ok: false,
        reason: "readied-power-concentration-lost",
        blockedReason: "Concentration on the readied power was lost; the power dissipated.",
        dissipatedReadiedPower: _teClone(prev),
        session: nextSess,
        turnEconomy: te
      };
    }
  }

  const turnStamp = opts.turnStamp !== undefined
    ? String(opts.turnStamp || "").trim()
    : (nextSess.playerCombat?.active ? ("pc:" + _teInt(nextSess.playerCombat.turnSeq, 1, 1)) : "");
  spendActorTurnSlotPure(te, "reaction", {
    mutateInPlace: true,
    reactionsPerRound: econ.reactionsPerRound,
    turnStamp
  });
  nextSess.reactionUsed = Boolean(te.reactionUsed);

  te.readiedAction = null;
  if (_teIsPlainObj(nextSess.playerCombat) && opts.syncPlayerCombat !== false) {
    if (!opts.mutateInPlace || !_teIsPlainObj(rawTurnEconomy)) {
      nextSess.playerCombat.turnEconomy = te;
    }
    nextSess.playerCombat.readiedAction = null;
  }

  let concentrationReleased = false;
  if (prev.isPower === true) {
    const expectedKey = _teNormName(prev.concentrationId || prev.concentrationName || "");
    if (prev.powerRequiresConcentration) {
      const nextConcName = prev.powerName || prev.actionName || "";
      if (expectedKey && _teNormName(nextSess.concentration2 || "") === expectedKey && _teNormName(nextSess.concentration || "") !== expectedKey) {
        nextSess.concentration2 = nextConcName;
      } else {
        nextSess.concentration = nextConcName;
      }
    } else {
      const released = _teReleaseReadiedHoldingConcentration(profile, nextSess, prev, { reason: "readiedTriggered" });
      if (!released && expectedKey && _teHasConcentrationMatch(nextSess, expectedKey)) {
        _teClearConcentrationOnSession(profile, nextSess, prev.concentrationId || prev.concentrationName || "", { reason: "readiedTriggered" });
      }
      concentrationReleased = true;
    }
  }

  const skipPowerPointSpend = Boolean(prev.isPower && prev.powerPreSpent);
  const executionMeta = {
    isReadiedReaction: true,
    singleActionOnly: true,
    allowExtraAttack: false,
    allowMultiattack: false,
    skipPowerPointSpend
  };

  return {
    ok: true,
    session: nextSess,
    turnEconomy: te,
    triggeredAction: _teClone(prev),
    concentrationReleased,
    isReadiedReaction: true,
    singleActionOnly: true,
    allowExtraAttack: false,
    allowMultiattack: false,
    skipPowerPointSpend,
    executionMeta
  };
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

  const multiattackSpec = resolveActorMultiattackSpec(profile);
  const multiattackState = resolveActorMultiattackState(profile, te);
  let resolvedReadiedAction = normalizeReadiedAction(te.readiedAction || sess.playerCombat?.readiedAction);
  let readiedActionDissipated = false;
  if (resolvedReadiedAction && resolvedReadiedAction.isPower === true) {
    const expectedConcKey = _teNormName(resolvedReadiedAction.concentrationId || resolvedReadiedAction.concentrationName || "");
    if (expectedConcKey && !_teHasConcentrationMatch(sess, expectedConcKey)) {
      resolvedReadiedAction = null;
      readiedActionDissipated = true;
    }
  }
  const dodgeSuppressed = Boolean(
    lockedOut || condState?.incapacitated || condState?.speedZero || movement.walk <= 0 || movement.slowedLevel >= 4
  );
  const dodging = Boolean((te.dodging || activeCondKeys.has("dodging")) && !dodgeSuppressed);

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
    dodging,
    dodgeSuppressed,
    readiedAction: resolvedReadiedAction,
    readiedActionDissipated,
    multiattackSpec,
    multiattackBranchId: multiattackState.activeBranchId,
    multiattackQuotas: _teClone(te.multiattackQuotas || {}),
    multiattackState,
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
  } else if (normSlot === "dodge") {
    te.dodging = true;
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
      delete rawTurnEconomy.multiattackBranchId;
      delete rawTurnEconomy.multiattackQuotas;
      delete rawTurnEconomy.specialReactionsSpentByPool;
      delete rawTurnEconomy.freeObjectInteractionsUsed;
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
      delete te.multiattackBranchId;
      delete te.multiattackQuotas;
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
  if (normSlot === "dash") {
    if (!te.dashed) return { ok: false, reason: "nothing-to-refund", slot: "dash", turnEconomy: te };
    te.dashed = false;
    return { ok: true, slot: "dash", turnEconomy: te };
  }
  if (normSlot === "disengage") {
    if (!te.disengaged) return { ok: false, reason: "nothing-to-refund", slot: "disengage", turnEconomy: te };
    te.disengaged = false;
    return { ok: true, slot: "disengage", turnEconomy: te };
  }
  if (normSlot === "dodge") {
    if (!te.dodging) return { ok: false, reason: "nothing-to-refund", slot: "dodge", turnEconomy: te };
    te.dodging = false;
    return { ok: true, slot: "dodge", turnEconomy: te };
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
          turnEconomy: createDefaultTurnEconomy(false),
          readiedAction: null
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
      readiedAction: null,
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
    const exitReadied = normalizeReadiedAction(nextSession.playerCombat?.turnEconomy?.readiedAction || nextSession.playerCombat?.readiedAction);
    if (exitReadied && exitReadied.isPower === true) {
      _teReleaseReadiedHoldingConcentration(profile, nextSession, exitReadied, { reason: "combatExit" });
    }
    _teClearDodgingConditionOnSession(nextSession);
    if (Array.isArray(nextSession.companions)) {
      for (const comp of nextSession.companions) {
        if (!comp || typeof comp !== "object") continue;
        const cid = comp.id ? String(comp.id) : "";
        const compPc = cid && nextSession.playerCombat?.companions ? nextSession.playerCombat.companions[cid] : null;
        const compReadied = normalizeReadiedAction(compPc?.turnEconomy?.readiedAction || compPc?.readiedAction);
        if (compReadied && compReadied.isPower === true) {
          _teReleaseReadiedHoldingConcentration(comp.statblock ? { isStatblock: true, isCompanion: true, statblock: comp.statblock } : null, comp, compReadied, { reason: "combatExit" });
        }
        _teClearDodgingConditionOnSession(comp);
        comp.reactionUsed = false;
      }
    }
    nextSession.playerCombat = null;
    nextSession.reactionUsed = false;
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
    const expiredReadiedAction = normalizeReadiedAction(pc.turnEconomy?.readiedAction || pc.readiedAction);
    if (expiredReadiedAction && expiredReadiedAction.isPower === true) {
      _teReleaseReadiedHoldingConcentration(profile, nextSession, expiredReadiedAction, { reason: "readiedExpired" });
    }
    _teClearDodgingConditionOnSession(nextSession);
    pc.turnEconomy = resetActorTurnEconomyPure(pc.turnEconomy);
    pc.readiedAction = null;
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
        const prevCompReadied = normalizeReadiedAction(prevComp.turnEconomy?.readiedAction || prevComp.readiedAction);
        if (prevCompReadied && prevCompReadied.isPower === true) {
          _teReleaseReadiedHoldingConcentration(comp.statblock ? { isStatblock: true, isCompanion: true, statblock: comp.statblock } : null, comp, prevCompReadied, { reason: "readiedExpired" });
        }
        _teClearDodgingConditionOnSession(comp);
        pc.companions[cid] = {
          hasActedInCombat: Boolean(prevComp.hasActedInCombat),
          turnEconomy: createDefaultTurnEconomy(false),
          readiedAction: null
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
      expiredReadiedAction,
      readiedActionCleared: Boolean(expiredReadiedAction),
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

function spendPlayerCombatTurnSlotPure(profile, nextSession, slot, opts = {}) {
  const pc = nextSession?.playerCombat;
  if (!pc?.active) return null;
  const rawSlot = String(slot || "").trim();
  if (!rawSlot || rawSlot === "special") return null;
  const r = resolveActorTurnEconomy(profile, nextSession, pc.turnEconomy);
  if (rawSlot === "attack" && opts.attackCandidate && r?.multiattackState?.hasStructuredSpec) {
    let t = pc.turnEconomy;
    const bid = r.multiattackState.activeBranchId || r.multiattackState.modes?.[0]?.id;
    if ((!t?.attackActionActive || !r.multiattackState.activeMode) && bid) {
      const b = selectActorMultiattackBranchPure(profile, t, bid, { session: nextSession, spendAction: true });
      if (b?.ok) t = b.turnEconomy;
    }
    const m = spendActorMultiattackQuotaStepPure(profile, t, opts.attackCandidate);
    if (m?.ok) {
      pc.turnEconomy = m.turnEconomy;
      return m;
    }
  }
  const res = spendActorTurnSlotPure(pc.turnEconomy, rawSlot, {
    attacksPerAction: r?.attacksPerAction || 1,
    reactionsPerRound: r?.reactionsPerRound || 1,
    turnStamp: "pc:" + (Number(pc.turnSeq) || 1),
    isPowerCast: Boolean(opts.isPowerCast),
    castLevel: opts.castLevel !== undefined ? Number(opts.castLevel) : undefined,
    poolId: opts.poolId || "",
    ruleKey: opts.ruleKey || ""
  });
  pc.turnEconomy = res.turnEconomy;
  if (rawSlot.toLowerCase() === "reaction") nextSession.reactionUsed = Boolean(res.turnEconomy.reactionUsed);
  return res;
}
