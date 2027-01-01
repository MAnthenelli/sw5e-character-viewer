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

function _teProficiencyBonus(profile, fallback = 0) {
  if (!profile || typeof profile !== "object") return fallback;
  const direct = _teFiniteOrNull(profile.proficiency)
    ?? _teFiniteOrNull(profile.proficiencyBonus)
    ?? _teFiniteOrNull(profile.statblock?.pb)
    ?? _teFiniteOrNull(profile.statblock?.proficiency);
  if (direct !== null && direct > 0) return Math.trunc(direct);
  const lvl = _teFiniteOrNull(profile.level);
  if (lvl !== null && lvl > 0) return Math.ceil(lvl / 4) + 1;
  return fallback;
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
  if (raw === "attackforgo" || raw === "attack-forgo" || raw === "attack_forgo" || raw === "forgoattack") return "attackForgo";
  if (raw === "bonus" || raw === "bonus action" || raw === "bonusaction" || raw === "1 bonus action" || raw === "combat.bonus") return "bonus";
  if (raw === "bonusattack" || raw === "bonus-attack" || raw === "bonus_attack" || raw === "offhandattack" || raw === "offhand-attack") return "bonusAttack";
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
  if (raw === "lair" || raw === "lairaction" || raw === "lair_action" || raw === "lair-action") return "lair";
  if (raw === "movement" || raw === "move") return "movement";
  if (raw === "special" || raw === "free" || raw === "no action" || raw === "noaction" || raw === "combat.special") return "special";
  return "";
}

function _teInterpolate(text, profile, session, opts = null) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  if (profile) {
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
    if (typeof raw.statblockActionName === "string" && raw.statblockActionName.trim()) {
      out.statblockActionName = raw.statblockActionName.trim();
    }
    if (raw.isUnarmed === true) out.isUnarmed = true;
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

const _HELP_ADVANTAGE_KINDS = new Set(["weaponAttack", "abilityCheck"]);
function normalizeHelpAdvantage(raw) {
  if (!_teIsPlainObj(raw)) return null;
  const kind = String(raw.kind || "").trim();
  if (!_HELP_ADVANTAGE_KINDS.has(kind)) return null;
  const source = typeof raw.source === "string" && raw.source.trim() ? raw.source.trim() : "Help";
  const targetName = typeof raw.targetName === "string" ? raw.targetName.trim() : "";
  const grantedRound = Math.max(1, _teInt(raw.grantedRound, 1, 1));
  const expiresAt = typeof raw.expiresAt === "string" && raw.expiresAt.trim() ? raw.expiresAt.trim() : "startOfOwnNextTurn";
  return {
    kind,
    source,
    targetName,
    grantedRound,
    expiresAt,
    consumed: Boolean(raw.consumed)
  };
}

const TURN_EVENT_KEYS = (typeof VALID_TURN_CONDITION_TOKENS !== "undefined" && Array.isArray(VALID_TURN_CONDITION_TOKENS))
  ? VALID_TURN_CONDITION_TOKENS
  : Object.freeze([
      "attackActionTaken", "missedAttack", "missedEnhancedShot", "missedThrownAttack",
      "missedVersatileTwoHanded", "missedHeavyOrTwoHanded", "critScored", "killScored",
      "actionPowerCast", "actionForcePowerCast", "actionTechPowerCast", "weaponAttackPowerCast",
      "dodgeTaken", "disengageTaken", "attackTradeoffForgoProficiency", "attackTradeoffForgoAdvantage"
    ]);
const TURN_EVENT_KEY_SET = new Set(TURN_EVENT_KEYS);
const _TE_TURN_CONDITION_SCOPES = (typeof VALID_TURN_CONDITION_WEAPON_SCOPES !== "undefined" && Array.isArray(VALID_TURN_CONDITION_WEAPON_SCOPES))
  ? VALID_TURN_CONDITION_WEAPON_SCOPES
  : Object.freeze(["any", "melee", "ranged", "thrown", "unarmed"]);

function createDefaultTurnEvents() {
  const out = {};
  for (const k of TURN_EVENT_KEYS) out[k] = false;
  return out;
}

function normalizeTurnEvents(raw) {
  const src = _teIsPlainObj(raw) ? raw : {};
  const out = {};
  for (const k of TURN_EVENT_KEYS) out[k] = Boolean(src[k]);
  return out;
}

function _teNormalizeTurnCondition(raw) {
  return normalizeTurnCondition(raw);
}

const TURN_EVENT_REASON_LABELS = Object.freeze({
  attackActionTaken: "Attack action this turn",
  missedAttack: "missed attack this turn",
  missedEnhancedShot: "missed enhanced shot this turn",
  missedThrownAttack: "missed thrown attack this turn",
  missedVersatileTwoHanded: "missed two-handed versatile attack this turn",
  missedHeavyOrTwoHanded: "missed heavy or two-handed attack this turn",
  critScored: "critical hit this turn",
  killScored: "reduced a target to 0 Hit Points this turn",
  actionPowerCast: "Action power cast this turn",
  actionForcePowerCast: "Action Force power cast this turn",
  actionTechPowerCast: "Action Tech power cast this turn",
  weaponAttackPowerCast: "weapon-attack power cast this turn",
  dodgeTaken: "Dodge action this turn",
  disengageTaken: "Disengage action this turn",
  attackTradeoffForgoProficiency: "attack forgoing Proficiency Bonus this turn",
  attackTradeoffForgoAdvantage: "attack forgoing advantage this turn"
});

function recordTurnEventPure(rawTurnEconomy, eventOrEvents, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const list = Array.isArray(eventOrEvents) ? eventOrEvents : [eventOrEvents];
  const val = opts.value !== false;
  const recorded = [];
  const unknown = [];
  for (const rawKey of list) {
    const k = String(rawKey || "").trim();
    if (!k) continue;
    if (TURN_EVENT_KEY_SET.has(k)) {
      te.turnEvents[k] = val;
      recorded.push(k);
    } else {
      unknown.push(k);
    }
  }
  return { ok: unknown.length === 0 && recorded.length > 0, recorded, unknown, turnEconomy: te };
}

function evaluateTurnCondition(turnCondition, econ = null, ctx = {}) {
  const tc = _teNormalizeTurnCondition(turnCondition);
  if (!tc) return { met: true, reason: "" };
  const c = _teIsPlainObj(ctx) ? ctx : {};
  const e = _teIsPlainObj(econ) ? econ : {};
  if (Array.isArray(tc.invalidTokens) && tc.invalidTokens.length) {
    return { met: false, reason: "Requires valid turn condition" };
  }
  if (tc.weaponScope && !_TE_TURN_CONDITION_SCOPES.includes(tc.weaponScope)) {
    return { met: false, reason: "Requires valid weapon scope" };
  }
  const events = normalizeTurnEvents(e.turnEvents || c.turnEconomy?.turnEvents || e.events);

  if (Array.isArray(tc.allOf) && tc.allOf.length) {
    const missing = tc.allOf.filter(k => !events[k]);
    if (missing.length) {
      const labels = missing.map(k => TURN_EVENT_REASON_LABELS[k] || k);
      return { met: false, reason: "Requires " + labels.join(" and ") };
    }
  }
  if (Array.isArray(tc.anyOf) && tc.anyOf.length) {
    const matched = tc.anyOf.some(k => Boolean(events[k]));
    if (!matched) {
      const labels = tc.anyOf.map(k => TURN_EVENT_REASON_LABELS[k] || k);
      return {
        met: false,
        reason: labels.length === 1 ? ("Requires " + labels[0]) : ("Requires " + labels.join(" or "))
      };
    }
  }
  if (tc.requiresUnarmedEligible === true) {
    let eligible = c.unarmedEligible !== undefined ? c.unarmedEligible : e.unarmedEligible;
    if (eligible === undefined && c.profile) {
      eligible = isUnarmedBonusAttackEligible(c.profile, c.session || null);
    }
    if (eligible === false) {
      return { met: false, reason: "Requires unarmored and unshielded" };
    }
  }
  if (tc.weaponScope && tc.weaponScope !== "any") {
    const weaponInfo = c.weaponInfo || c.weapon || null;
    if (weaponInfo && !matchesTurnConditionWeaponScope(weaponInfo, tc.weaponScope)) {
      return { met: false, reason: "Requires " + tc.weaponScope + " weapon" };
    }
  }
  return { met: true, reason: "" };
}

function _isRoutedBonusGrantDynamicallyUnlocked(ga, profile, session) {
  if (!ga || ga.zone !== "bonus" || !ga.routedBonusToWeaponModal) return false;
  const tc = ga.turnCondition || ga.grant?.turnCondition || null;
  if (!tc) return false;
  const pc = session?.playerCombat;
  if (!pc || pc.active !== true || pc.phase === "betweenTurns") return false;
  const econ = resolveActorTurnEconomy(profile, session, pc.turnEconomy, { turnStamp: "pc:" + pc.turnSeq });
  if (!econ || !econ.canBonus) return false;
  const te = pc.turnEconomy || null;
  const keys = [ga.id, ga.canonicalKey, ga.name].filter(Boolean).map(k => String(k).trim());
  if (te?.freeInterruptsUsedTurn && keys.some(k => Number(te.freeInterruptsUsedTurn[k]) > 0)) return false;
  const res = evaluateTurnCondition(tc, econ, { profile, session, turnEconomy: te });
  return Boolean(res && res.met);
}

function resolveConditionalBonusAttackGrants(profile, session = null, opts = {}) {
  const grants = resolveGrantedActions(profile, session, opts);
  const unarmedEligible = isUnarmedBonusAttackEligible(profile, session);
  const o = _teIsPlainObj(opts) ? opts : {};
  const econ = o.econ || null;
  const turnEconomy = o.turnEconomy || null;
  const weaponInfo = o.weaponInfo || null;
  const out = [];
  for (const g of grants) {
    if (!g || g.zone !== "bonus") continue;
    if (!g.turnCondition && !g.wiredBonusAttack) continue;
    const turnConditionResult = g.turnCondition
      ? evaluateTurnCondition(g.turnCondition, econ, { unarmedEligible, weaponInfo, turnEconomy })
      : { met: true, reason: "" };
    out.push({
      ...g,
      isWiredBonusAttack: Boolean(g.wiredBonusAttack),
      turnConditionResult
    });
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
    forgoneAttacks: 0,
    bonusMoveFeet: 0,
    noOpportunityAttacksMoveFeet: 0,
    bonusUpgradeMoveFeet: 0,
    bonusUpgradeNoOaMoveFeet: 0,
    bonusAttacksUsed: 0,
    bonusAttackActive: false,
    reactionUsed: Boolean(reactionUsed),
    reactionsSpentThisRound: reactionUsed ? 1 : 0,
    lastReactionTurnStamp: "",
    reactionsUsedOnLastTurnStamp: 0,
    dodgeExtraTurnReactionUsedThisRound: false,
    objectInteractionUsed: false,
    objectInteractionCount: 0,
    leveledTurnPowerCast: false,
    bonusPowerCast: false,
    leveledActionPowerCast: false,
    dashCount: 0,
    dashed: false,
    disengaged: false,
    dodging: false,
    movementUsedFeet: 0,
    lairActionUsed: false,
    readiedAction: null,
    helpAdvantage: null,
    freeInterruptsUsedTurn: {},
    freeInterruptsUsedRound: {},
    turnEvents: createDefaultTurnEvents()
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
  const dashCount = _teInt(src.dashCount, src.dashed ? 1 : 0, 0);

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
    forgoneAttacks: _teInt(src.forgoneAttacks, 0, 0),
    bonusMoveFeet: _teInt(src.bonusMoveFeet, 0, 0),
    noOpportunityAttacksMoveFeet: _teInt(src.noOpportunityAttacksMoveFeet, 0, 0),
    bonusUpgradeMoveFeet: _teInt(src.bonusUpgradeMoveFeet, 0, 0),
    bonusUpgradeNoOaMoveFeet: _teInt(src.bonusUpgradeNoOaMoveFeet, 0, 0),
    bonusAttacksUsed: _teInt(src.bonusAttacksUsed, 0, 0),
    bonusAttackActive: Boolean(src.bonusAttackActive),
    reactionUsed,
    reactionsSpentThisRound: src.reactionsSpentThisRound !== undefined
      ? _teInt(src.reactionsSpentThisRound, reactionUsed ? 1 : 0, 0)
      : (reactionUsed ? 1 : 0),
    lastReactionTurnStamp: typeof src.lastReactionTurnStamp === "string" ? src.lastReactionTurnStamp.trim() : "",
    reactionsUsedOnLastTurnStamp: _teInt(src.reactionsUsedOnLastTurnStamp, 0, 0),
    dodgeExtraTurnReactionUsedThisRound: Boolean(src.dodgeExtraTurnReactionUsedThisRound),
    objectInteractionUsed,
    objectInteractionCount,
    leveledTurnPowerCast,
    bonusPowerCast,
    leveledActionPowerCast,
    dashCount,
    dashed: dashCount > 0,
    disengaged: Boolean(src.disengaged),
    dodging: Boolean(src.dodging),
    movementUsedFeet: _teInt(src.movementUsedFeet, 0, 0),
    lairActionUsed: Boolean(src.lairActionUsed),
    readiedAction: normalizeReadiedAction(src.readiedAction),
    helpAdvantage: normalizeHelpAdvantage(src.helpAdvantage),
    freeInterruptsUsedTurn: cleanCountMap(src.freeInterruptsUsedTurn),
    freeInterruptsUsedRound: cleanCountMap(src.freeInterruptsUsedRound),
    turnEvents: normalizeTurnEvents(src.turnEvents)
  };
  const specialSpent = cleanCountMap(src.specialReactionsSpentByPool);
  if (Object.keys(specialSpent).length) out.specialReactionsSpentByPool = specialSpent;
  const freeOiSpent = cleanCountMap(src.freeObjectInteractionsUsed);
  if (Object.keys(freeOiSpent).length) out.freeObjectInteractionsUsed = freeOiSpent;
  if (Array.isArray(src.usedCadenceGroupsThisTurn)) {
    const cleanCad = Array.from(new Set(src.usedCadenceGroupsThisTurn.map(s => String(s || "").trim()).filter(Boolean)));
    if (cleanCad.length) out.usedCadenceGroupsThisTurn = cleanCad;
  }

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
  const hasPrevReaction = Boolean(prev.reactionUsed || prev.reactionsSpentThisRound > 0);
  const preserveReaction = Boolean(opts?.preserveInitiativeReaction && hasPrevReaction);
  const next = createDefaultTurnEconomy(Boolean(preserveReaction && prev.reactionUsed));
  next.movementUsedFeet = 0;
  next.helpAdvantage = null;
  if (opts?.preserveLairAction) {
    next.lairActionUsed = Boolean(prev.lairActionUsed);
  }
  if (preserveReaction) {
    next.reactionsSpentThisRound = Math.max(prev.reactionUsed ? 1 : 0, prev.reactionsSpentThisRound || 0);
    next.lastReactionTurnStamp = prev.lastReactionTurnStamp || "";
    next.reactionsUsedOnLastTurnStamp = _teInt(prev.reactionsUsedOnLastTurnStamp, 0, 0);
    next.dodgeExtraTurnReactionUsedThisRound = Boolean(prev.dodgeExtraTurnReactionUsedThisRound);
  }
  if (opts?.preserveInitiativeReaction && prev.specialReactionsSpentByPool && Object.keys(prev.specialReactionsSpentByPool).length) {
    next.specialReactionsSpentByPool = _teClone(prev.specialReactionsSpentByPool);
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
  if (a === "endOfOwnTurn" || a === "endOfTargetTurn" || a === "untilStopMoving") return 1;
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
    } else if (anchor === "untilStopMoving" && (isBearerActing || isCasterActing)) {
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
        if ((ef.concentration || ef.fromConcentration)) {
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

  if (expiredForOnEnd.length) {
    for (const ef of expiredForOnEnd) {
      const res = applyEffectOnEndTriggers(nextSession, profile || null, ef, "expired", { seenKeys: seenOnEndKeys });
      if (Array.isArray(res) && res.length) onEndResults.push(...res);
    }
  }

  return { session: nextSession, expiredEffects, expiredConditions, onEndResults };
}

function expireMovementScopedEffectsPure(profile, session, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const expiredEffects = [];
  const onEndResults = [];
  if (!Array.isArray(nextSession.effects) || !nextSession.effects.length) {
    return { session: nextSession, expiredEffects, onEndResults };
  }

  const seenOnEndKeys = opts.seenOnEndKeys instanceof Set ? opts.seenOnEndKeys : new Set();
  const expiredForOnEnd = [];
  const kept = [];

  for (const ef of nextSession.effects) {
    if (!ef || typeof ef !== "object") continue;
    const anchor = String(ef.durationSpec?.anchor || "").trim();
    if (anchor === "untilStopMoving") {
      expiredEffects.push({
        id: ef.id || null,
        name: ef.name || "",
        source: ef.source || "",
        anchor: "untilStopMoving",
        boundary: "stopMoving"
      });
      expiredForOnEnd.push(ef);
      if (ef.concentration || ef.fromConcentration) {
        const liveConc = _teNormName(nextSession.concentration);
        const liveConc2 = _teNormName(nextSession.concentration2);
        const efNorm = _teNormName(ef.name);
        if (efNorm && (liveConc === efNorm || liveConc2 === efNorm)) {
          endConcentration(nextSession, ef.name, { reason: "expired", skipOnEnd: true, profile });
        }
      }
      _teClearDurationBoundTempHpOnSession(nextSession, ef.name);
    } else {
      kept.push(ef);
    }
  }

  nextSession.effects = kept;

  if (expiredForOnEnd.length) {
    for (const ef of expiredForOnEnd) {
      const res = applyEffectOnEndTriggers(nextSession, profile || null, ef, "expired", { seenKeys: seenOnEndKeys });
      if (Array.isArray(res) && res.length) onEndResults.push(...res);
    }
  }

  return { session: nextSession, expiredEffects, onEndResults };
}

/* ---------- 3. Turn Triggers Collection (Single Actor) ---------- */

function collectActorDueTurnTriggers(profile, session, timing = "startOfTurn", opts = {}) {
  if (!session || typeof session !== "object") return [];
  const due = [];
  const seen = new Set();
  const effects = Array.isArray(session.effects) ? session.effects : [];

  const interpTriggerNote = (tr, fallbackNote = "") => {
    if (tr) {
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
  if (timing === "startOfTurn" && profile) {
    const allEffs = collectCharacterEffects(profile, session) || [];
    const resList = characterResources(profile, session) || [];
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
  if (profile) {
    try {
      const cs = castingStats(profile, session || {});
      if (Array.isArray(cs?.forceKnown)) cs.forceKnown.forEach(add);
      if (Array.isArray(cs?.techKnown)) cs.techKnown.forEach(add);
    } catch {}
  }
  if (profile) {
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

  const allEffs = collectCharacterEffects(profile, nextSession) || [];

  // 1. Recharge resourcePool(recharge: "initiative")
  const initPoolIds = new Set();
  for (const ef of allEffs) {
    if (ef && ef.type === "resourcePool" && String(ef.recharge || "").toLowerCase() === "initiative" && ef.id) {
      initPoolIds.add(String(ef.id));
    }
  }
  const resList = characterResources(profile, nextSession) || [];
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

function _teCanonResourceKey(v) {
  return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function _teFindInitiativeResourcePool(resList, idOrPool, fallbackName = "") {
  if (!Array.isArray(resList) || !resList.length) return null;
  const want = String(idOrPool || "").trim();
  const wantLow = want.toLowerCase();
  if (wantLow === "force") return resList.find(r => r && r.id === "forcePoints") || null;
  if (wantLow === "tech") return resList.find(r => r && r.id === "techPoints") || null;
  if (wantLow === "superiority") return resList.find(r => r && r.id === "superiority") || null;
  if (wantLow === "focus") return resList.find(r => r && r.id === "focus") || null;
  if (wantLow === "rage") return resList.find(r => r && r.id === "rage") || null;
  if (want) {
    const exact = resList.find(r => r && r.id === want);
    if (exact) return exact;
    const wantCanon = _teCanonResourceKey(want);
    if (wantCanon) {
      const canonMatch = resList.find(r => r && _teCanonResourceKey(r.id) === wantCanon);
      if (canonMatch) return canonMatch;
    }
  }
  const nm = _teNormName(fallbackName);
  if (nm) return resList.find(r => r && _teNormName(r.label || r.name) === nm) || null;
  return null;
}

function _teMatchInitiativeNotConditions(session, profile, list, extraConditions) {
  if (!Array.isArray(list) || !list.length) return "";
  const sess = session || {};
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
  if (Array.isArray(extraConditions)) extraConditions.forEach(pushCond);
  const condState = conditionState(sess, profile);
  for (const raw of list) {
    const lbl = String(raw || "").trim();
    const key = lbl.toLowerCase();
    if (!key) continue;
    if (activeCondKeys.has(key) || (condState && condState[key])) return lbl;
  }
  return "";
}

function _teCheckInitiativePoolThresholds(obj, grant, remaining) {
  if (remaining === null || remaining === undefined) return "";
  const minPoolThreshold = obj?.minPoolRemaining ?? grant?.minPoolRemaining ?? obj?.when?.minPoolRemaining ?? grant?.when?.minPoolRemaining;
  const maxPoolThreshold = obj?.maxPoolRemaining ?? grant?.maxPoolRemaining ?? obj?.when?.maxPoolRemaining ?? grant?.when?.maxPoolRemaining;
  const belowPoolThreshold = obj?.whenPoolBelow ?? grant?.whenPoolBelow ?? obj?.when?.whenPoolBelow ?? grant?.when?.whenPoolBelow;
  const atMostPoolThreshold = obj?.whenPoolAtMost ?? grant?.whenPoolAtMost ?? obj?.when?.whenPoolAtMost ?? grant?.when?.whenPoolAtMost;
  if (minPoolThreshold !== undefined && remaining < Number(minPoolThreshold)) {
    return "Requires at least " + Number(minPoolThreshold) + " remaining";
  }
  if (maxPoolThreshold !== undefined && remaining > Number(maxPoolThreshold)) {
    return "Only usable at or below " + Number(maxPoolThreshold) + " remaining";
  }
  if (belowPoolThreshold !== undefined && remaining >= Number(belowPoolThreshold)) {
    return "Only usable below " + Number(belowPoolThreshold) + " remaining";
  }
  if (atMostPoolThreshold !== undefined && remaining > Number(atMostPoolThreshold)) {
    return "Only usable at or below " + Number(atMostPoolThreshold) + " remaining";
  }
  return "";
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
  const initialPhase = opts.initialPhase !== undefined
    ? String(opts.initialPhase || "onTurn").trim()
    : (sess.playerCombat?.active ? String(sess.playerCombat.phase || "onTurn").trim() : "onTurn");
  const isBetweenTurns = initialPhase === "betweenTurns";
  const includeFirstTurn = opts.includeFirstTurn !== false && round === 1 && !hasActed && !isBetweenTurns;
  const noSurprise = _teActorHasNoSurprise(profile, sess).noSurprise;
  const pcSurprised = Boolean(sess.playerCombat?.active && round === 1 && !hasActed && sess.playerCombat?.surprised);
  const effectiveSurprised = Boolean((opts.surprised !== undefined ? opts.surprised : pcSurprised) && !noSurprise);
  const econOpts = {
    ...opts,
    surprised: effectiveSurprised,
    ambushing: opts.ambushing !== undefined ? Boolean(opts.ambushing) : Boolean(sess.playerCombat?.ambushing)
  };
  const econ = opts.economy || resolveActorTurnEconomy(profile, sess, sess.playerCombat?.turnEconomy || null, econOpts);
  const isIncapacitatedLock = Boolean(econ.lockedOut && econ.lockCondition && econ.lockCondition !== "Surprised");
  const canReactNow = Boolean(econ.canReaction);

  const matchedNotCondition = list => _teMatchInitiativeNotConditions(sess, profile, list, opts.extraConditions);
  const resList = characterResources(profile, sess) || [];
  const findPool = (idOrPool, fallbackName = "") => _teFindInitiativeResourcePool(resList, idOrPool, fallbackName);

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

    let applicable = true;
    let inapplicableReason = "";
    let canAfford = canReactNow;
    let blockedReason = "";
    if (isIncapacitatedLock) {
      applicable = false;
      canAfford = false;
      inapplicableReason = econ.lockCondition + ": cannot take Reactions";
      blockedReason = inapplicableReason;
    } else if (effectiveSurprised) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "Cannot take a Reaction while Surprised";
      blockedReason = inapplicableReason;
    } else if (!canReactNow) {
      blockedReason = "Reaction unavailable";
    }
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
        applicable = false;
        canAfford = false;
        inapplicableReason = "No " + (pType === "tech" ? "Tech" : "Force") + " Points pool";
        blockedReason = inapplicableReason;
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
      requiresNotSurprised: true,
      requiresSurprised: false,
      applicable,
      inapplicableReason,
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
  const granted = resolveGrantedActions(profile, sess) || [];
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
    const requiresNotSurprised = Boolean(g.requiresNotSurprised || g.grant?.requiresNotSurprised);
    const requiresSurprised = Boolean(g.requiresSurprised || g.grant?.requiresSurprised);
    const pointPoolRaw = g.cost?.pointPool || g.cost?.pool || null;
    const pointPool = pointPoolRaw ? String(pointPoolRaw).trim().toLowerCase() : null;
    const isNamedPointPool = pointPool === "force" || pointPool === "tech" || pointPool === "superiority" || pointPool === "focus" || pointPool === "rage";
    const pointCost = isNamedPointPool ? Math.max(1, _teInt(g.cost?.amount ?? g.grant?.cost?.amount, 1)) : 0;
    const rawResourceId = g.linkedRes?.id || g.cost?.resourceId || g.grant?.cost?.resourceId || g.grant?.resourceId || null;
    const costAmount = Math.max(1, _teInt(g.cost?.amount ?? g.grant?.cost?.amount, 1));
    const poolObj = isNamedPointPool ? findPool(pointPool) : findPool(rawResourceId, g.name || g.title || "");
    const resolvedResourceId = (!isNamedPointPool && poolObj?.id) ? poolObj.id : (rawResourceId || null);
    const remaining = poolObj ? _teInt(poolObj.value, 0, 0) : (g.remaining !== undefined ? g.remaining : null);
    const max = poolObj ? _teInt(poolObj.max, 0, 0) : (g.max !== undefined ? g.max : null);

    let applicable = true;
    let inapplicableReason = "";
    let canAfford = true;
    let blockedReason = "";

    const notConds = g.when?.notConditions || g.grant?.when?.notConditions;
    const hitNotCond = matchedNotCondition(notConds);
    const thresholdErr = poolObj ? _teCheckInitiativePoolThresholds(g, g.grant, remaining) : "";

    if (isIncapacitatedLock) {
      applicable = false;
      canAfford = false;
      inapplicableReason = econ.lockCondition + ": cannot act";
      blockedReason = inapplicableReason;
    } else if (hitNotCond) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "Blocked while " + hitNotCond;
      blockedReason = inapplicableReason;
    } else if (requiresNotSurprised && effectiveSurprised) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "Cannot use while Surprised";
      blockedReason = inapplicableReason;
    } else if (requiresSurprised && !effectiveSurprised) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "Only usable when Surprised";
      blockedReason = inapplicableReason;
    } else if (isReaction && effectiveSurprised) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "Cannot take a Reaction while Surprised";
      blockedReason = inapplicableReason;
    } else if (isReaction && !canReactNow) {
      canAfford = false;
      blockedReason = "Reaction unavailable";
    } else if (isNamedPointPool && !poolObj) {
      applicable = false;
      canAfford = false;
      inapplicableReason = "No " + pointPool + " pool";
      blockedReason = inapplicableReason;
    } else if (thresholdErr) {
      applicable = false;
      canAfford = false;
      inapplicableReason = thresholdErr;
      blockedReason = inapplicableReason;
    }

    if (canAfford && isNamedPointPool && poolObj && remaining < pointCost) {
      canAfford = false;
      blockedReason = "Needs " + pointCost + " " + pointPool + " (" + remaining + " left)";
    } else if (canAfford && resolvedResourceId && !isNamedPointPool && poolObj && remaining < costAmount) {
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
      requiresNotSurprised,
      requiresSurprised,
      applicable,
      inapplicableReason,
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

/* ---------- 4b. Pure Initiative Roll-Math Projection & Shared Trigger Execution (Pass M7p.49d2) ---------- */

function _teParseInitDiceEntry(rawStr) {
  const raw = String(rawStr || "").trim();
  if (!raw) return null;
  let expr = raw;
  let source = "";
  const parenMatch = raw.match(/^([^()]+?)\s*\(([^()]+)\)\s*$/);
  if (parenMatch) {
    expr = parenMatch[1].trim();
    source = parenMatch[2].trim();
  }
  const neg = expr.startsWith("-") || expr.startsWith("\u2212");
  const body = expr.replace(/^[+\u2212-]\s*/, "").trim();
  if (!body) return null;
  const cleanDie = body.replace(/\s+/g, "");
  return {
    die: (neg ? "\u2212" : "+") + cleanDie,
    unsignedDie: cleanDie,
    neg,
    source,
    raw
  };
}

function _teActorHasNoSurprise(profile, session) {
  const sources = [];
  if (!profile || typeof profile !== "object") return { noSurprise: false, sources };
  const sess = session || {};
  let hasNoSurprise = false;
  const pushDistinctSource = (entry) => {
    const raw = (typeof entry.source === "string" ? entry.source : entry.source?.name) || entry.sourceObj?.name || entry.label || "";
    const cleaned = String(raw || "").trim();
    if (cleaned && !/^cannot be surprised\.?$/i.test(cleaned)) {
      sources.push(cleaned);
    }
  };
  if (typeof resolveDefenseEffects === "function") {
    const def = resolveDefenseEffects(profile, sess);
    for (const ct of (Array.isArray(def?.combatTraits) ? def.combatTraits : [])) {
      if (ct && ct.kind === "noSurprise") {
        hasNoSurprise = true;
        pushDistinctSource(ct);
      }
    }
  }
  if (!hasNoSurprise && typeof collectCharacterEffects === "function") {
    for (const ef of (collectCharacterEffects(profile, sess) || [])) {
      if (ef && ef.type === "combatTrait" && ef.kind === "noSurprise") {
        hasNoSurprise = true;
        pushDistinctSource(ef);
      }
    }
  }
  const seen = new Set();
  const deduped = [];
  for (const src of sources) {
    const key = src.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(src);
    }
  }
  return { noSurprise: hasNoSurprise, sources: deduped };
}

function _teSignedUnicode(n) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0;
  return v < 0 ? ("\u2212" + Math.abs(v)) : ("+" + v);
}

function _teFmtEqTerm(val, isFirst) {
  const v = Number.isFinite(Number(val)) ? Math.trunc(Number(val)) : 0;
  if (isFirst) return v < 0 ? ("\u2212" + Math.abs(v)) : ("+" + v);
  return v < 0 ? (" \u2212 " + Math.abs(v)) : (" + " + v);
}

const _TE_D20_REROLL_DOMAINS = new Set(["initiative", "check", "save", "attack", "castattack", "deathsave"]);

function _tePoolRerollMatchesDomain(ef, domain) {
  const dom = String(domain || "").trim().toLowerCase();
  const scope = String(ef?.scope || "").trim().toLowerCase();
  if (!dom) return true;
  if (scope === "d20") return _TE_D20_REROLL_DOMAINS.has(dom);
  if (scope === dom) return true;
  return false;
}

function _tePoolBlockedByActiveEffect(allEffects, session, poolId, isLuck) {
  const list = Array.isArray(session?.effects) ? session.effects : [];
  if (!list.length) return false;
  const wantId = String(poolId || "").trim().toLowerCase();
  const activeNames = new Set();
  for (const ef of list) {
    if (!ef) continue;
    if (Array.isArray(ef.blocksPoolIds) && ef.blocksPoolIds.some(id => {
      const bid = String(id || "").trim().toLowerCase();
      return bid && (bid === wantId || (isLuck && bid === "luck"));
    })) {
      return true;
    }
    const nm = _teNormName(ef.name || "");
    if (nm) activeNames.add(nm);
  }
  if (Array.isArray(allEffects)) {
    for (const ef of allEffects) {
      const ae = ef?.activeEffect;
      if (!ae || !Array.isArray(ae.blocksPoolIds)) continue;
      if (!ae.blocksPoolIds.some(id => {
        const bid = String(id || "").trim().toLowerCase();
        return bid && (bid === wantId || (isLuck && bid === "luck"));
      })) continue;
      if (activeNames.has(_teNormName(ae.name || ""))) return true;
    }
  }
  if (isLuck) {
    for (const ef of list) {
      if (!ef) continue;
      if (String(ef.name || "").trim().toLowerCase().includes("no luck")) return true;
    }
  }
  return false;
}

function _teSingularPoolUnit(poolName) {
  const clean = String(poolName || "Use").trim();
  if (/s$/i.test(clean) && !/ss$/i.test(clean)) return clean.slice(0, -1);
  return clean || "Use";
}

function resolveActorPoolRerollRules(profile, session, domain = "") {
  if (!profile || typeof profile !== "object") return [];
  const sess = session && typeof session === "object" ? session : {};
  const allEffects = typeof collectCharacterEffects === "function"
    ? (collectCharacterEffects(profile, sess) || [])
    : [];
  if (!allEffects.length) return [];

  const resList = typeof characterResources === "function"
    ? (characterResources(profile, sess) || [])
    : [];

  // Build map of paired actionGrants by (resourceId / normalized name) to read cost.amount if present
  const grantByRes = new Map();
  const grantByName = new Map();
  for (const ef of allEffects) {
    if (!ef || ef.type !== "actionGrant") continue;
    const rId = String(ef.resourceId || ef.cost?.resourceId || "").trim().toLowerCase();
    if (rId && !grantByRes.has(rId)) grantByRes.set(rId, ef);
    const nm = _teNormName(ef.name || ef.source?.name || "");
    if (nm && !grantByName.has(nm)) grantByName.set(nm, ef);
  }

  const out = [];
  const seen = new Set();
  for (const ef of allEffects) {
    if (!ef || ef.type !== "rerollRule" || ef.rerollKind !== "poolReroll") continue;
    if (!_tePoolRerollMatchesDomain(ef, domain)) continue;

    const srcObj = ef.source && typeof ef.source === "object" ? ef.source : null;
    const ruleName = String(ef.name || srcObj?.name || "Pool Reroll").trim();
    const rawResId = String(ef.resourceId || ef.cost?.resourceId || "").trim();
    const pairedGrant = (rawResId && grantByRes.get(rawResId.toLowerCase()))
      || grantByName.get(_teNormName(ruleName))
      || null;
    const pool = _teFindInitiativeResourcePool(resList, rawResId, ruleName);
    const poolId = String(pool?.id || rawResId || "").trim();
    if (!poolId && !pool) continue;

    const dedupeKey = `${poolId.toLowerCase()}|${_teNormName(ruleName)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const poolName = String(pool?.label || pool?.name || (poolId === "luck" ? "Luck Points" : ruleName)).trim();
    const max = Number.isFinite(Number(pool?.max)) ? Math.max(0, Math.trunc(Number(pool.max))) : 0;
    const spentVal = Math.max(0, Number(sess.spent?.[poolId]) || 0);
    const remaining = Number.isFinite(Number(pool?.value))
      ? Math.max(0, Math.trunc(Number(pool.value)))
      : Math.max(0, max - spentVal);
    const costAmount = Math.max(1, Math.trunc(Number(ef.cost?.amount ?? pairedGrant?.cost?.amount ?? 1) || 1));
    const isLuck = poolId.toLowerCase() === "luck" || _teCanonResourceKey(poolName).includes("luck");
    const displayPoolName = (isLuck && /^lucky$/i.test(poolName)) ? "Luck Points" : poolName;
    const unitLabel = _teSingularPoolUnit(displayPoolName);
    const pillLabel = String(ef.pillLabel || `Extra d20 (${costAmount} ${costAmount === 1 ? unitLabel : displayPoolName})`).trim();
    let shortActionLabel = pillLabel
      .replace(/^\d+\/day\s+/i, "")
      .replace(/\s+on\s+.*$/i, "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim();
    if (/^extra d20$/i.test(shortActionLabel)) shortActionLabel = "Extra d20";
    if (!shortActionLabel) shortActionLabel = "Extra d20";
    const buttonLabel = `Spend ${costAmount} ${costAmount === 1 ? unitLabel : displayPoolName} — ${shortActionLabel}`;

    let blocked = false;
    let blockedReason = "";
    if (_tePoolBlockedByActiveEffect(allEffects, sess, poolId, isLuck)) {
      blocked = true;
      blockedReason = "No Luck active (cannot use Luck Points until end of your next turn)";
    } else if (remaining < costAmount) {
      blocked = true;
      blockedReason = isLuck ? "No Luck Points remaining" : `No ${poolName} remaining`;
    }

    const source = srcObj
      ? { ...srcObj }
      : { kind: "feat", name: ruleName };

    out.push({
      id: `${poolId || _teNormName(ruleName)}:${_teNormName(ruleName)}`,
      name: ruleName,
      resourceId: rawResId || poolId,
      poolId,
      poolName: displayPoolName,
      remaining,
      max,
      costAmount,
      available: !blocked,
      blocked,
      blockedReason,
      buttonLabel,
      pillLabel,
      condition: String(ef.condition || "").trim(),
      mustUseNew: Boolean(ef.mustUseNew),
      scope: String(ef.scope || "").trim(),
      source,
      sourceObj: source,
      isLuck
    });
  }
  return out;
}

function spendActorPoolRerollPure(profile, session, ruleOrId, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const domain = String(opts.domain || "initiative").trim();
  const rules = resolveActorPoolRerollRules(profile, nextSession, domain);
  const wantId = typeof ruleOrId === "string" ? ruleOrId.trim() : String(ruleOrId?.id || ruleOrId?.poolId || ruleOrId?.resourceId || "").trim();
  const rule = rules.find(r =>
    r && (r.id === wantId || r.poolId === wantId || r.resourceId === wantId || (typeof ruleOrId === "object" && ruleOrId && r.poolId === ruleOrId.poolId))
  ) || null;
  if (!rule) {
    return { ok: false, blockedReason: "Pool reroll rule not found", nextSession };
  }
  if (rule.blocked || !rule.available) {
    return { ok: false, blockedReason: rule.blockedReason || "Unavailable", rule, nextSession };
  }
  nextSession.spent = (nextSession.spent && typeof nextSession.spent === "object") ? nextSession.spent : {};
  nextSession.spent[rule.poolId] = Math.max(0, Number(nextSession.spent[rule.poolId]) || 0) + rule.costAmount;
  const remainingAfter = Math.max(0, rule.remaining - rule.costAmount);
  return {
    ok: true,
    rule,
    poolId: rule.poolId,
    costAmount: rule.costAmount,
    remainingAfter,
    nextSession,
    message: `Spent ${rule.costAmount} ${rule.costAmount === 1 ? _teSingularPoolUnit(rule.poolName) : rule.poolName} — roll an extra d20 and choose which to use.`
  };
}

function _renderPoolRerollSection(parent, opts = {}) {
  const rules = Array.isArray(opts.rules) ? opts.rules : [];
  if (!rules.length) return null;
  const {
    id = "",
    prefix = "modal",
    profile = null,
    session = null,
    statusText = "",
    allowMutation = true,
    onSpend = null
  } = opts;
  const mk = (p, tag, cls, txt = "") => {
    const n = appendText(p, tag, txt);
    if (cls) n.className = cls;
    return n;
  };
  const sec = mk(parent, "section", "weaponRiderSection");
  if (id) sec.id = id;
  sec.setAttribute("aria-label", "Post-roll reroll options");
  const grp = mk(sec, "div", "weaponRiderGroup");
  grp.dataset.riderGroup = "poolRerolls";
  mk(grp, "div", "weaponRiderSubhead", "Post-Roll Rerolls");
  const listEl = mk(grp, "div", "weaponRiderList");
  for (const rule of rules) {
    const row = mk(listEl, "div", "weaponRiderRow");
    row.dataset[prefix + "PoolRerollId"] = rule.id;
    row.dataset[prefix + "PoolId"] = rule.poolId;
    const main = mk(row, "div", "weaponRiderMain");
    const head = mk(main, "div", "weaponRiderHead");
    const srcObj = rule.sourceObj || rule.source || { kind: "feat", name: rule.name };
    const titleEl = createRuleLink(rule.name, srcObj, { profile, session });
    if (titleEl && titleEl.classList) titleEl.classList.add("weaponRiderTitle");
    head.append(titleEl);
    const remText = rule.max > 0 ? `${rule.remaining}/${rule.max} left` : `${rule.remaining} left`;
    const costChip = mk(head, "span", "weaponRiderCost", remText);
    costChip.dataset[prefix + "PoolRemaining"] = rule.poolId;
    const sumParts = [];
    if (rule.blocked && rule.blockedReason) sumParts.push(rule.blockedReason);
    else if (rule.condition) sumParts.push(typeof formatModalTriggerLine === "function" ? formatModalTriggerLine(rule.condition) : rule.condition);
    if (sumParts.length) mk(main, "div", "weaponRiderSummary", sumParts.join(" \u00b7 "));
    const actWrap = mk(row, "div", "weaponRiderActions");
    const spendBtn = mk(actWrap, "button", "weaponRiderActionBtn", rule.buttonLabel);
    spendBtn.type = "button";
    spendBtn.dataset[prefix + "SpendPoolReroll"] = rule.poolId;
    if (rule.blocked || !rule.available || !allowMutation) {
      spendBtn.disabled = true;
      spendBtn.setAttribute("aria-label", `${rule.buttonLabel} (${rule.blockedReason || "Unavailable"})`);
    } else {
      spendBtn.setAttribute("aria-label", `${rule.buttonLabel} (${remText})`);
      spendBtn.addEventListener("click", () => {
        if (typeof onSpend === "function") onSpend(rule);
      });
    }
  }
  if (statusText) {
    const cueEl = mk(grp, "small", "actionGroupOptionCue muted", statusText);
    cueEl.dataset[prefix + "PoolRerollStatus"] = "true";
    cueEl.setAttribute("role", "status");
    cueEl.setAttribute("aria-live", "polite");
  }
  return sec;
}

function resolveInitiativeChoiceModifiers(profile, session, opts = {}) {
  const sess = session && typeof session === "object" ? session : {};
  if (!profile || typeof profile !== "object") return [];
  const all = typeof collectCharacterEffects === "function" ? (collectCharacterEffects(profile, sess) || []) : [];
  if (!all.length) return [];

  const traits = typeof characterTraits === "function" ? characterTraits(profile, sess) : {};
  const noSurpInfo = _teActorHasNoSurprise(profile, sess);
  const noSurprise = Boolean(noSurpInfo.noSurprise || traits?.alert);
  const effectiveSurprised = Boolean(opts.surprised && !noSurprise);
  const resList = typeof characterResources === "function" ? (characterResources(profile, sess) || []) : [];
  const supSize = (typeof superiorityStats === "function" ? superiorityStats(profile, sess)?.size : "") || "d4";

  const rawSel = opts.selectedInitiativeChoiceIds;
  const selIds = rawSel instanceof Set
    ? rawSel
    : new Set((Array.isArray(rawSel) ? rawSel : []).filter(Boolean).map(String));

  const seen = new Set();
  const out = [];

  for (const e of all) {
    if (!e || e.type !== "initiativeMod") continue;
    if (!e.cost && !e.optional) continue;

    const srcObj = e.source && typeof e.source === "object" ? e.source : null;
    const name = String(e.name || srcObj?.name || "Initiative Modifier").trim();
    const normKey = _teNormName(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "choice";
    const id = "init-choice:" + normKey;
    if (seen.has(id)) continue;
    seen.add(id);

    let dieFormula = "";
    if (e.die) {
      let dRaw = String(e.die).trim();
      dRaw = dRaw.replace(/\{supDie\}|\{superiorityDie\}/gi, supSize);
      if (typeof _teInterpolate === "function") dRaw = _teInterpolate(dRaw, profile, sess);
      dRaw = dRaw.replace(/^([+−-]?)d(\d+)/i, "$11d$2");
      if (dRaw && !/^[+−-]/.test(dRaw)) dRaw = "+" + dRaw;
      dieFormula = dRaw;
    }

    const flatBonus = Number.isFinite(Number(e.bonus)) ? Math.trunc(Number(e.bonus)) : 0;
    const advantage = Boolean(e.advantage);
    const requiresNotSurprised = Boolean(e.requiresNotSurprised);

    const costObj = e.cost && typeof e.cost === "object" ? e.cost : null;
    const poolKey = String(costObj?.pool || costObj?.resourceId || "").trim();
    const costAmount = costObj ? Math.max(1, _teInt(costObj.amount, 1, 1)) : 0;
    const poolObj = poolKey ? _teFindInitiativeResourcePool(resList, poolKey, name) : null;
    const poolId = String(poolObj?.id || poolKey || "").trim();
    const poolLabel = String(
      poolObj?.label || poolObj?.name ||
      (poolKey.toLowerCase() === "superiority" ? "Superiority Dice" :
        poolKey.toLowerCase() === "force" ? "Force Points" :
        poolKey.toLowerCase() === "tech" ? "Tech Points" :
        poolKey || name)
    ).trim();
    const remaining = poolObj
      ? (Number.isFinite(Number(poolObj.value)) ? _teInt(poolObj.value, 0, 0) : _teInt(poolObj.remaining, 0, 0))
      : 0;
    const max = poolObj ? _teInt(poolObj.max, 0, 0) : 0;

    let blocked = false;
    let blockedReason = "";
    if (requiresNotSurprised && effectiveSurprised) {
      blocked = true;
      blockedReason = "Unavailable while Surprised";
    } else if (costObj && costAmount > 0) {
      if (!poolObj) {
        blocked = true;
        blockedReason = poolLabel + " unavailable";
      } else if (remaining < costAmount) {
        blocked = true;
        const unitLabel = _teSingularPoolUnit(poolLabel);
        blockedReason = costAmount > 1
          ? ("Needs " + costAmount + " " + poolLabel + " (" + remaining + " left)")
          : ("No " + unitLabel + " remaining (0/" + max + " left)");
      }
    }

    let noteTxt = String(e.note || "").trim();
    if (noteTxt) {
      noteTxt = noteTxt.replace(/\{supDie\}|\{superiorityDie\}/gi, supSize);
      if (typeof _teInterpolate === "function") noteTxt = _teInterpolate(noteTxt, profile, sess);
    }

    const bonusDisplayParts = [];
    if (dieFormula) bonusDisplayParts.push(dieFormula);
    if (flatBonus !== 0) bonusDisplayParts.push(_teSignedUnicode(flatBonus));
    if (advantage) bonusDisplayParts.push("Advantage");
    const bonusDisplay = bonusDisplayParts.join(" · ");

    const costLabel = costObj && costAmount > 0
      ? (max > 0 ? (remaining + "/" + max + " left") : (remaining + " left"))
      : "";

    out.push({
      id,
      name,
      source: srcObj || { kind: "feature", name },
      dieFormula,
      flatBonus,
      advantage,
      bonusDisplay,
      cost: costObj,
      costAmount,
      costLabel,
      poolKey,
      poolId,
      poolLabel,
      remaining,
      max,
      requiresNotSurprised,
      blocked,
      blockedReason,
      available: !blocked,
      note: noteTxt,
      selected: Boolean(!blocked && selIds.has(id))
    });
  }

  return out;
}

function spendInitiativeChoiceModifiersPure(profile, session, selectedIds, opts = {}) {
  const spent = [];
  if (!profile || typeof profile !== "object" || !session || typeof session !== "object") {
    return { ok: false, spentCount: 0, spent };
  }
  const selIds = selectedIds instanceof Set
    ? selectedIds
    : new Set((Array.isArray(selectedIds) ? selectedIds : []).map(x => String(x || "").trim()).filter(Boolean));
  if (!selIds.size) return { ok: false, spentCount: 0, spent };
  const resolvedChoices = resolveInitiativeChoiceModifiers(profile, session, {
    surprised: Boolean(opts.surprised),
    selectedInitiativeChoiceIds: selIds
  });
  const poolRemByKey = new Map();
  for (const ch of resolvedChoices) {
    if (!ch || !ch.selected || ch.blocked) continue;
    if (ch.cost && ch.costAmount > 0) {
      const poolKind = String(ch.poolKey || "").trim().toLowerCase();
      const poolTrackKey = poolKind || String(ch.poolId || "").trim().toLowerCase();
      const amt = Math.max(1, _teInt(ch.costAmount, 1, 1));
      if (poolTrackKey) {
        const curRem = poolRemByKey.has(poolTrackKey)
          ? poolRemByKey.get(poolTrackKey)
          : _teInt(ch.remaining, 0, 0);
        if (curRem < amt) continue;
        poolRemByKey.set(poolTrackKey, curRem - amt);
      }
      if (poolKind === "force") {
        spendForcePoints(session, amt, 0, profile);
      } else if (poolKind === "tech") {
        spendTechPoints(session, amt, 0, profile);
      } else if (poolKind === "superiority") {
        session.superiorityUsed = (Number(session.superiorityUsed) || 0) + amt;
      } else if (poolKind === "focus") {
        session.spent = session.spent || {};
        session.spent.focus = (Number(session.spent.focus) || 0) + amt;
      } else if (poolKind === "rage") {
        session.spent = session.spent || {};
        session.spent.rage = (Number(session.spent.rage) || 0) + amt;
      } else {
        const spendKey = ch.poolId || ch.poolKey;
        if (spendKey) {
          session.spent = session.spent || {};
          session.spent[spendKey] = (Number(session.spent[spendKey]) || 0) + amt;
        }
      }
    }
    spent.push({
      id: ch.id,
      name: ch.name,
      dieFormula: ch.dieFormula,
      flatBonus: ch.flatBonus,
      advantage: ch.advantage,
      bonusDisplay: ch.bonusDisplay,
      costAmount: ch.costAmount,
      poolKey: ch.poolKey,
      poolId: ch.poolId
    });
  }
  return { ok: spent.length > 0, spentCount: spent.length, spent };
}

function projectInitiativeRollMath(profile, session, opts = {}) {
  const sess = session && typeof session === "object" ? session : {};
  const isSb = Boolean(profile?.isStatblock || (typeof isStatblockProfile === "function" && profile && isStatblockProfile(profile)));
  const cond = (profile && typeof conditionState === "function") ? conditionState(sess, profile) : {};
  const armor = (profile && !isSb && typeof armorStats === "function") ? armorStats(profile, sess) : null;
  const scores = (profile && typeof effectiveScores === "function")
    ? effectiveScores(profile, sess)
    : (profile?.scores || profile?.abilities || profile?.statblock?.abilities || {});
  const modOf = ab => {
    if (profile && typeof effectiveModifier === "function") return effectiveModifier(profile, sess, ab, cond);
    const sc = Number(scores?.[ab] ?? 10);
    return Math.floor((sc - 10) / 2);
  };

  const initEff = (profile && typeof resolveInitiativeEffects === "function")
    ? resolveInitiativeEffects(profile, sess)
    : { bonus: 0, advantage: false, advantageSources: [], proficiency: false, proficiencySources: [], halfProficiency: false, halfProficiencySources: [], abilityAdds: [], abilityOverrides: [], dice: [], notes: [], sources: [] };
  const traits = (profile && typeof characterTraits === "function") ? characterTraits(profile, sess) : {};
  const effMods = (profile && typeof activeEffectModifiers === "function") ? activeEffectModifiers(profile, sess) : {};
  const noSurpInfo = _teActorHasNoSurprise(profile, sess);
  const noSurprise = Boolean(noSurpInfo.noSurprise || traits?.alert);
  const noSurpriseSources = noSurpInfo.sources.slice();
  if (traits?.alert && !noSurpriseSources.some(src => src.toLowerCase() === "alert")) {
    noSurpriseSources.push("Alert");
  }

  const dexMod = modOf("Dexterity");
  let initAbility = "Dexterity";
  let effInitMod = dexMod;
  let overrideSource = "";
  for (const ov of (Array.isArray(initEff.abilityOverrides) ? initEff.abilityOverrides : [])) {
    const ab = String(ov?.ability || "").trim();
    if (!ab) continue;
    const isForceAb = ab.toLowerCase() === "forcecasting";
    let resolvedAb = ab;
    let cand = dexMod;
    if (isForceAb) {
      const wisM = modOf("Wisdom");
      const chaM = modOf("Charisma");
      const csAb = (typeof castingStats === "function") ? castingStats(profile, sess)?.forceAbility : "";
      if (csAb && csAb !== "Wisdom" && csAb !== "Charisma") {
        resolvedAb = csAb;
        cand = modOf(csAb);
      } else {
        resolvedAb = chaM > wisM ? "Charisma" : "Wisdom";
        cand = Math.max(wisM, chaM);
      }
    } else {
      cand = modOf(resolvedAb);
    }
    if (ov.mode === "replace" || cand > effInitMod) {
      effInitMod = cand;
      initAbility = resolvedAb;
      overrideSource = String(ov.source || "Feature");
    }
  }

  const prof = Math.max(0, _teInt(profile?.proficiency ?? profile?.statblock?.proficiency, 2));
  const hasFullProf = Boolean(!isSb && (traits?.alert || initEff.proficiency));
  const hasHalfProf = Boolean(!isSb && !hasFullProf && (traits?.isSentinel || initEff.halfProficiency));
  const effInitProf = hasFullProf ? prof : (hasHalfProf ? Math.floor(prof / 2) : 0);
  const proficiencyMode = hasFullProf ? "full" : (hasHalfProf ? "half" : "none");
  const proficiencySource = hasFullProf
    ? (initEff.proficiencySources?.[0]?.label || (traits?.alert ? "Alert" : "Proficiency"))
    : (hasHalfProf ? (initEff.halfProficiencySources?.[0]?.label || "Led by the Force") : "");

  const abilityAdds = [];
  let effInitAbilityAdd = 0;
  for (const a of (Array.isArray(initEff.abilityAdds) ? initEff.abilityAdds : [])) {
    if (!a || !a.ability) continue;
    const rawAbMod = modOf(a.ability);
    const val = Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, rawAbMod);
    effInitAbilityAdd += val;
    abilityAdds.push({ ability: String(a.ability), value: val, source: String(a.source || "Feature") });
  }

  const profileBonus = Number(profile?.initiativeBonus) || 0;
  const effFlatBonus = Number(effMods?.initiativeFlatBonus) || 0;
  const initEffBonus = Number(initEff.bonus) || 0;
  const manualInitMod = Number(sess.statModifiers?.initiative) || 0;
  const extraFlat = Number(opts.bonusFlat) || 0;

  // Consumable Roll Bonuses (M8p.31d): resolve for initiative domain (matches "initiative" and "check")
  // Note: typeof guards kept for isolated-VM gm-engine callers (e.g. phase7-pass7-4.cjs) without conditions.js/rules.js.
  const crbRes = typeof resolveConsumableRollBonuses === "function"
    ? resolveConsumableRollBonuses(profile, sess, { domain: "initiative" })
    : { eligible: [] };
  const crbEligible = Array.isArray(crbRes?.eligible) ? crbRes.eligible : [];
  const rawSelCrb = opts.selectedConsumableBonusIds;
  const selCrbIds = rawSelCrb instanceof Set
    ? rawSelCrb
    : new Set((Array.isArray(rawSelCrb) ? rawSelCrb : []).filter(Boolean).map(String));
  const selectedCrb = crbEligible.filter(it => it && it.id && selCrbIds.has(String(it.id)));
  const crbCalc = (selectedCrb.length && typeof computeSelectedConsumableRollBonuses === "function")
    ? computeSelectedConsumableRollBonuses(selectedCrb)
    : { flatBonus: 0, bonusDice: [], summaryLabel: "" };
  const crbFlatBonus = Number(crbCalc.flatBonus) || 0;

  // Choice-based initiativeMod options (M8p.63c — e.g. One Step Ahead)
  const initiativeChoices = resolveInitiativeChoiceModifiers(profile, sess, {
    surprised: Boolean(opts.surprised),
    selectedInitiativeChoiceIds: opts.selectedInitiativeChoiceIds
  });
  const selectedInitChoices = initiativeChoices.filter(c => c && c.selected);
  const initChoiceFlat = selectedInitChoices.reduce((sum, c) => sum + (Number(c.flatBonus) || 0), 0);

  let flatBonus = 0;
  let hasOverride = false;
  if (profile?.initiativeOverride !== undefined && profile?.initiativeOverride !== null) {
    hasOverride = true;
    flatBonus = Math.trunc(Number(profile.initiativeOverride) + effFlatBonus + initEffBonus + effInitAbilityAdd + manualInitMod + extraFlat + crbFlatBonus + initChoiceFlat);
  } else if (isSb && Number.isFinite(Number(profile?.statblock?.initiative))) {
    hasOverride = true;
    flatBonus = Math.trunc(Number(profile.statblock.initiative) + effFlatBonus + initEffBonus + effInitAbilityAdd + manualInitMod + extraFlat + crbFlatBonus + initChoiceFlat);
  } else {
    flatBonus = Math.trunc(effInitMod + effInitProf + profileBonus + effFlatBonus + initEffBonus + effInitAbilityAdd + manualInitMod + extraFlat + crbFlatBonus + initChoiceFlat);
  }

  // Parse bonus dice from resolveInitiativeEffects().dice (deduplicating CRB-backed sources) + selected CRB + opts.bonusDice
  const parsedDice = [];
  const hasCrbSpec = typeof resolveConsumableRollBonusSpec === "function";
  for (const rawD of (Array.isArray(initEff.dice) ? initEff.dice : [])) {
    const p = _teParseInitDiceEntry(rawD);
    if (p && !(hasCrbSpec && _isCrbSource(p.source))) parsedDice.push(p);
  }
  for (const it of selectedCrb) {
    if (it.dieFormula) {
      const p = _teParseInitDiceEntry(it.dieFormula + " (" + (it.label || it.effectName || "Bonus") + ")");
      if (p) parsedDice.push(p);
    }
  }
  for (const ch of selectedInitChoices) {
    if (ch.dieFormula) {
      const p = _teParseInitDiceEntry(ch.dieFormula + " (" + ch.name + ")");
      if (p) parsedDice.push(p);
    }
  }
  for (const rawD of (Array.isArray(opts.bonusDice) ? opts.bonusDice : [])) {
    const p = _teParseInitDiceEntry(rawD);
    if (p) parsedDice.push(p);
  }
  const bonusDiceTokens = parsedDice.map(d => d.die);

  const totalDisplay = typeof formatToHitDisplay === "function"
    ? formatToHitDisplay(flatBonus, bonusDiceTokens)
    : _teSignedUnicode(flatBonus);

  // Build canonical formulaRule, formulaEq & structured formulaSpec (CV-24 full ability names, Unicode minus)
  const ruleParts = [];
  const eqParts = [];
  const terms = [];
  if (hasOverride) {
    const baseVal = profile?.initiativeOverride !== undefined && profile?.initiativeOverride !== null
      ? Number(profile.initiativeOverride)
      : Number(profile?.statblock?.initiative || 0);
    ruleParts.push("Initiative Base");
    eqParts.push(_teFmtEqTerm(baseVal, true));
    terms.push({ label: (isSb && profile?.initiativeOverride == null) ? "Statblock Initiative" : "Override", value: baseVal, signed: true });
  } else {
    ruleParts.push(overrideSource ? (initAbility + " (" + overrideSource + ")") : initAbility);
    eqParts.push(_teFmtEqTerm(effInitMod, true));
    terms.push({ label: overrideSource ? (initAbility + " (" + overrideSource + ")") : initAbility, value: effInitMod, signed: true });
    if (effInitProf !== 0) {
      const profLabel = hasFullProf ? "Proficiency" : "\u00bd Proficiency";
      ruleParts.push(profLabel);
      eqParts.push(_teFmtEqTerm(effInitProf, false));
      const profSource = (!hasFullProf && traits?.isSentinel && !(initEff.halfProficiencySources?.[0]?.label))
        ? { kind: "classFeature", name: "Led by the Force", className: "Sentinel" }
        : (proficiencySource && proficiencySource !== "Proficiency" ? proficiencySource : null);
      terms.push({ label: profLabel, value: effInitProf, signed: true, ...(profSource ? { source: profSource } : {}) });
    }
    if (profileBonus !== 0) {
      ruleParts.push("Feature Bonus");
      eqParts.push(_teFmtEqTerm(profileBonus, false));
      terms.push({ label: "Feature Bonus", value: profileBonus, signed: true });
    }
  }
  for (const aa of abilityAdds) {
    ruleParts.push(aa.ability + (aa.source ? (" (" + aa.source + ")") : ""));
    eqParts.push(_teFmtEqTerm(aa.value, false));
    terms.push({ label: aa.ability, value: aa.value, signed: true, ...(aa.source ? { source: aa.source } : {}) });
  }
  if (effFlatBonus !== 0) {
    ruleParts.push("Active Effect");
    eqParts.push(_teFmtEqTerm(effFlatBonus, false));
    terms.push({ label: "Active effects", value: effFlatBonus, signed: true });
  }
  if (initEffBonus !== 0) {
    ruleParts.push("Initiative Bonus");
    eqParts.push(_teFmtEqTerm(initEffBonus, false));
    terms.push({ label: "Initiative bonus", value: initEffBonus, signed: true });
  }
  if (manualInitMod !== 0) {
    ruleParts.push("Manual modifier");
    eqParts.push(_teFmtEqTerm(manualInitMod, false));
    terms.push({ label: "Manual modifier", value: manualInitMod, signed: true });
  }
  if (extraFlat !== 0) {
    ruleParts.push("Situational");
    eqParts.push(_teFmtEqTerm(extraFlat, false));
    terms.push({ label: "Situational", value: extraFlat, signed: true });
  }
  for (const it of selectedCrb) {
    if (!it.dieFormula && Number.isFinite(Number(it.flatBonus)) && Number(it.flatBonus) !== 0) {
      const crbLabel = it.label || it.effectName || "Bonus";
      const crbVal = Math.trunc(Number(it.flatBonus));
      ruleParts.push(crbLabel);
      eqParts.push(_teFmtEqTerm(crbVal, false));
      terms.push({ label: crbLabel, value: crbVal, signed: true });
    }
  }
  for (const ch of selectedInitChoices) {
    if (Number.isFinite(Number(ch.flatBonus)) && Number(ch.flatBonus) !== 0) {
      const chVal = Math.trunc(Number(ch.flatBonus));
      ruleParts.push(ch.name);
      eqParts.push(_teFmtEqTerm(chVal, false));
      terms.push({ label: ch.name, value: chVal, signed: true, source: ch.name });
    }
  }
  for (const pd of parsedDice) {
    ruleParts.push(pd.source || pd.unsignedDie);
    eqParts.push((pd.neg ? " \u2212 " : " + ") + pd.unsignedDie);
    terms.push({ ...(pd.source ? { label: pd.source, source: pd.source } : {}), value: (pd.neg ? "\u2212" : "+") + pd.unsignedDie });
  }

  const formulaRule = ruleParts.join(" + ");
  const formulaEq = eqParts.join("");
  const formulaSpec = typeof buildFormulaSpec === "function"
    ? buildFormulaSpec({ label: "Initiative", rule: formulaRule, terms, total: totalDisplay })
    : { label: "Initiative", rule: formulaRule, terms, total: totalDisplay };

  // Roll mode: checkMode + effMods.initiativeAdv + initEff.advantage + 5.5e surprise/ambush + Inspiration
  const advSources = [];
  const disSources = [];
  const pushSplit = (arr, raw) => {
    if (!raw) return;
    const parts = Array.isArray(raw) ? raw : String(raw).split(/,\s*/);
    for (const s of parts) {
      const clean = String(s || "").trim();
      if (clean && !arr.includes(clean)) arr.push(clean);
    }
  };
  if (profile && typeof checkMode === "function") {
    const cm = checkMode(profile, sess, initAbility, null, armor);
    pushSplit(advSources, cm?.advantage);
    pushSplit(disSources, cm?.disadvantage);
  }
  if (effMods?.initiativeAdv) pushSplit(advSources, "Active power");
  if (initEff.advantage) {
    const srcList = (Array.isArray(initEff.advantageSources) && initEff.advantageSources.length)
      ? initEff.advantageSources
      : ["Feature"];
    pushSplit(advSources, srcList);
  }

  const surpriseRuleMode = String(opts.surpriseRuleMode || "sw5e-raw").trim();
  const surprised = Boolean(opts.surprised && !noSurprise);
  const ambushing = Boolean(opts.ambushing);
  if (surpriseRuleMode === "5.5e" || surpriseRuleMode === "5e-2024") {
    if (surprised) pushSplit(disSources, "Surprised (5.5e)");
    if (ambushing) pushSplit(advSources, "Ambushing (5.5e)");
  }

  const canInspire = typeof canSpendInspiration === "function" ? Boolean(canSpendInspiration(profile, sess)) : false;
  const spendInspiration = Boolean(opts.spendInspiration && canInspire);
  if (spendInspiration) pushSplit(advSources, "Inspiration");
  for (const ch of selectedInitChoices) {
    if (ch.advantage) pushSplit(advSources, ch.name);
  }

  const hasAdv = advSources.length > 0;
  const hasDis = disSources.length > 0;
  const rollMode = hasAdv && hasDis ? "straight" : (hasAdv ? "advantage" : (hasDis ? "disadvantage" : "normal"));
  const rollModeLabel = rollMode === "straight"
    ? ("Straight roll (" + advSources.join(", ") + " vs. " + disSources.join(", ") + ")")
    : (rollMode === "advantage"
      ? ("Advantage (" + advSources.join(", ") + ")")
      : (rollMode === "disadvantage"
        ? ("Disadvantage (" + disSources.join(", ") + ")")
        : "Normal roll"));

  return {
    ability: initAbility,
    abilityMod: effInitMod,
    proficiencyBonus: effInitProf,
    proficiencyMode,
    proficiencySource,
    abilityAdds,
    flatBonus,
    bonusDice: parsedDice,
    bonusDiceTokens,
    totalDisplay,
    formulaRule,
    formulaEq,
    formulaSpec,
    rollMode,
    rollModeLabel,
    advantage: hasAdv,
    disadvantage: hasDis,
    advantageSources: advSources,
    disadvantageSources: disSources,
    canSpendInspiration: canInspire,
    spendInspiration,
    noSurprise,
    noSurpriseSources,
    surprised,
    ambushing,
    surpriseRuleMode,
    consumableRollBonuses: crbEligible,
    selectedConsumableBonuses: selectedCrb,
    initiativeChoices,
    selectedInitiativeChoices: selectedInitChoices,
    poolRerollRules: resolveActorPoolRerollRules(profile, sess, "initiative"),
    notes: (Array.isArray(initEff.notes) ? initEff.notes : []).filter(n => {
      if (!initiativeChoices.length) return true;
      const nLow = String(n || "").toLowerCase();
      return !initiativeChoices.some(ch => ch && ch.name && nLow.includes("(" + ch.name.toLowerCase() + ")"));
    }),
    sources: Array.isArray(initEff.sources) ? [...initEff.sources] : []
  };
}

function executeActorInitiativeTriggerPure(profile, session, trigger, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  if (!trigger || typeof trigger !== "object") {
    return { ok: false, blockedReason: "Invalid trigger", nextSession };
  }
  const grant = trigger.grant || null;
  const pc = nextSession.playerCombat || null;
  const isSurprised = Boolean(opts.surprised !== undefined ? opts.surprised : pc?.surprised);
  const noSurprise = _teActorHasNoSurprise(profile, nextSession).noSurprise;
  const effectiveSurprised = Boolean(isSurprised && !noSurprise);
  const requiresNotSurprised = Boolean(trigger.requiresNotSurprised || grant?.requiresNotSurprised);
  const requiresSurprised = Boolean(trigger.requiresSurprised || grant?.requiresSurprised);

  // Check incapacitated / full lockout conditions (distinguishing Surprised from Incapacitated)
  const econ = resolveActorTurnEconomy(profile, nextSession, pc?.turnEconomy || null, {
    ...opts,
    surprised: effectiveSurprised
  });
  if (econ.lockedOut && econ.lockCondition && econ.lockCondition !== "Surprised") {
    return {
      ok: false,
      blockedReason: econ.lockCondition + ": cannot act",
      nextSession
    };
  }
  const notConds = trigger.when?.notConditions || grant?.when?.notConditions;
  const hitNotCond = _teMatchInitiativeNotConditions(nextSession, profile, notConds, opts.extraConditions);
  if (hitNotCond) {
    return { ok: false, blockedReason: "Blocked while " + hitNotCond, nextSession };
  }

  if ((requiresNotSurprised || trigger.isReaction) && effectiveSurprised) {
    return {
      ok: false,
      blockedReason: trigger.isReaction ? "Cannot take a Reaction while Surprised" : "Cannot use while Surprised",
      nextSession
    };
  }
  if (requiresSurprised && !effectiveSurprised) {
    return {
      ok: false,
      blockedReason: "Only usable when Surprised",
      nextSession
    };
  }

  // Canonical resource pool lookup for sufficiency, threshold & spend routing
  const resList = profile ? (characterResources(profile, nextSession) || []) : [];
  const findResPool = (idOrPool, fallbackName = "") => _teFindInitiativeResourcePool(resList, idOrPool, fallbackName);

  // Validate pool presence, thresholds, and sufficiency before mutating Reaction or resources
  const namedPoolKind = trigger.pointPool ? String(trigger.pointPool).trim().toLowerCase() : "";
  const isNamedPool = namedPoolKind === "force" || namedPoolKind === "tech" || namedPoolKind === "superiority" || namedPoolKind === "focus" || namedPoolKind === "rage";
  const resolvedPool = namedPoolKind
    ? findResPool(namedPoolKind)
    : (trigger.resourceId ? findResPool(trigger.resourceId, trigger.name || "") : null);

  if (isNamedPool && !resolvedPool) {
    return { ok: false, blockedReason: "No " + namedPoolKind + " pool", nextSession };
  }
  if (resolvedPool) {
    const thresholdErr = _teCheckInitiativePoolThresholds(trigger, grant, _teInt(resolvedPool.value, 0, 0));
    if (thresholdErr) {
      return { ok: false, blockedReason: thresholdErr, nextSession };
    }
  }
  if (namedPoolKind && Number(trigger.pointCost) > 0) {
    const amt = Math.max(1, _teInt(trigger.pointCost, 1, 1));
    if (resolvedPool && _teInt(resolvedPool.value, 0, 0) < amt) {
      return {
        ok: false,
        blockedReason: "Needs " + amt + " " + namedPoolKind + " (" + _teInt(resolvedPool.value, 0, 0) + " left)",
        nextSession
      };
    }
  } else if (trigger.resourceId) {
    const amt = Math.max(1, _teInt(trigger.costAmount ?? grant?.cost?.amount, 1, 1));
    if (resolvedPool && _teInt(resolvedPool.value, 0, 0) < amt) {
      return {
        ok: false,
        blockedReason: amt > 1 ? ("Needs " + amt + " uses (" + _teInt(resolvedPool.value, 0, 0) + " left)") : "No uses remaining",
        nextSession
      };
    }
  }

  // Spend Reaction if trigger requires a reaction
  if (trigger.isReaction) {
    if (pc?.turnEconomy) {
      const reactionsPerRound = Math.max(1, _teInt(opts.reactionsPerRound, 1, 1));
      const curRxSpent = Math.max(0, _teInt(pc.turnEconomy.reactionsSpentThisRound, (pc.turnEconomy.reactionUsed || nextSession.reactionUsed) ? 1 : 0));
      if (curRxSpent >= reactionsPerRound) {
        return { ok: false, blockedReason: "Reaction already spent", nextSession };
      }
      const spentRx = spendActorTurnSlotPure(pc.turnEconomy, "reaction", {
        turnStamp: "pc:" + _teInt(pc.turnSeq, 1, 1),
        reactionsPerRound
      });
      if (!spentRx || !spentRx.ok) {
        return { ok: false, blockedReason: spentRx?.reason || "Reaction unavailable", nextSession };
      }
      pc.turnEconomy = spentRx.turnEconomy;
      nextSession.reactionUsed = Boolean(spentRx.turnEconomy.reactionUsed);
    } else {
      if (nextSession.reactionUsed) {
        return { ok: false, blockedReason: "Reaction already spent", nextSession };
      }
      nextSession.reactionUsed = true;
    }
  }

  // Spend point pool or canonical linked resource
  if (trigger.pointPool && Number(trigger.pointCost) > 0) {
    const poolKind = String(trigger.pointPool).trim().toLowerCase();
    const amt = Math.max(1, _teInt(trigger.pointCost, 1, 1));
    if (poolKind === "force") {
      spendForcePoints(nextSession, amt, 0, profile);
    } else if (poolKind === "tech") {
      spendTechPoints(nextSession, amt, 0, profile);
    } else if (poolKind === "superiority") {
      nextSession.superiorityUsed = (Number(nextSession.superiorityUsed) || 0) + amt;
    } else if (poolKind === "focus") {
      // Canonical Focus storage in rules.js:focusStats() is session.spent.focus
      nextSession.spent = nextSession.spent || {};
      nextSession.spent.focus = (Number(nextSession.spent.focus) || 0) + amt;
    } else if (poolKind === "rage") {
      // Canonical Rage storage in rules.js:characterResources() is session.spent.rage
      nextSession.spent = nextSession.spent || {};
      nextSession.spent.rage = (Number(nextSession.spent.rage) || 0) + amt;
    } else {
      nextSession.spent = nextSession.spent || {};
      nextSession.spent[poolKind] = (Number(nextSession.spent[poolKind]) || 0) + amt;
    }
  } else if (trigger.resourceId) {
    const amt = Math.max(1, _teInt(trigger.costAmount ?? grant?.cost?.amount, 1, 1));
    const poolObj = findResPool(trigger.resourceId);
    const spendKey = (poolObj && poolObj.id) ? poolObj.id : String(trigger.resourceId);
    nextSession.spent = nextSession.spent || {};
    nextSession.spent[spendKey] = (Number(nextSession.spent[spendKey]) || 0) + amt;
  }

  const appliedTargets = [];
  let delegatedActionName = "";
  const targetScope = String(trigger.targetScope || grant?.targetScope || "self").trim();
  const targetCompIds = Array.isArray(opts.targetCompanionIds) ? opts.targetCompanionIds.map(String).filter(Boolean) : [];
  const includesSelf = opts.includesSelf !== undefined
    ? Boolean(opts.includesSelf)
    : (targetScope !== "allies" || !targetCompIds.length);

  // Handle delegated action triggers (e.g. Critical Analysis on Roll Initiative)
  let effectiveGrant = grant;
  if (grant?.resolutionKind === "delegated" && grant.delegateActionName) {
    const wantKey = _teNormName(grant.delegateActionName);
    const allGrants = resolveGrantedActions(profile, nextSession) || [];
    const match = allGrants.find(g => g && _teNormName(g.name || g.title) === wantKey);
    delegatedActionName = String(match?.name || grant.delegateActionName);
    if (match?.grant?.toggleEffect) effectiveGrant = match.grant;
  }

  const stampEffectOnTarget = (targetSess, targetProf, targetLabel, isCompanionTarget) => {
    if (!targetSess) return;
    if (effectiveGrant?.toggleEffect?.name && typeof applyToggleEffectGrant === "function") {
      applyToggleEffectGrant(targetSess, effectiveGrant, {
        profile: targetProf || profile,
        fallbackTitle: trigger.name || effectiveGrant.name || "Initiative Trigger"
      });
      if (isCompanionTarget && Array.isArray(targetSess.effects) && targetSess.effects.length) {
        const last = targetSess.effects[targetSess.effects.length - 1];
        if (last && typeof last === "object") {
          last.sourceActorId = "pc";
          if (!last.source) last.source = trigger.source?.name || trigger.name || "Ally";
        }
      }
      appliedTargets.push(targetLabel);
    } else if (isCompanionTarget || effectiveGrant?.resolutionKind === "selfToggle") {
      targetSess.effects = Array.isArray(targetSess.effects) ? targetSess.effects : [];
      const effName = String(trigger.name || effectiveGrant?.name || "Initiative Effect").trim();
      const normEff = _teNormName(effName);
      targetSess.effects = targetSess.effects.filter(e => !e || _teNormName(e.name) !== normEff);
      const entry = {
        id: (isCompanionTarget ? "init-ally-" : "init-self-") + normEff.replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36),
        name: effName,
        active: true,
        note: String(trigger.summary || ""),
        source: String(trigger.source?.name || effName),
        durationSpec: effectiveGrant?.durationSpec ? _teClone(effectiveGrant.durationSpec) : null
      };
      if (isCompanionTarget) entry.sourceActorId = "pc";
      else entry.target = "self";
      targetSess.effects.push(entry);
      appliedTargets.push(targetLabel);
    }
  };

  if (includesSelf) {
    stampEffectOnTarget(nextSession, profile, "Self", false);
  }
  if (targetCompIds.length && Array.isArray(nextSession.companions)) {
    for (const cid of targetCompIds) {
      const comp = nextSession.companions.find(c => c && String(c.id) === cid);
      if (!comp) continue;
      const compProf = comp.statblock ? { isStatblock: true, isCompanion: true, statblock: comp.statblock } : null;
      stampEffectOnTarget(comp, compProf, String(comp.name || "Companion"), true);
    }
  }

  // Auto-dismiss trigger prompt on playerCombat so it does not re-prompt in #playerTurnPromptBanner
  if (pc && trigger.id) {
    const cur = new Set(Array.isArray(pc.dismissedPromptIds) ? pc.dismissedPromptIds : []);
    cur.add(String(trigger.id));
    pc.dismissedPromptIds = [...cur];
  }

  const label = (effectiveGrant?.toggleEffect ? "Activated " : "Used ") + String(trigger.name || "Initiative Trigger")
    + (delegatedActionName ? (" (" + delegatedActionName + ")") : "")
    + (appliedTargets.length && targetCompIds.length ? (" -> " + appliedTargets.join(", ")) : "");

  return {
    ok: true,
    triggerId: String(trigger.id || ""),
    label,
    appliedTargets,
    delegatedActionName,
    nextSession
  };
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
    const lowerF = formula.toLowerCase();
    if (lowerF === "{prof}" || lowerF === "{proficiency}") {
      const pb = _teProficiencyBonus(profile, 2);
      if (Number.isFinite(pb) && pb > 0) return Math.trunc(pb);
    }
    const resolved = _teInterpolate(formula, profile, session);
    const parsed = Number.parseInt(String(resolved).trim(), 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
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
  if (isTech) {
    spendTechPoints(session, amt, 0, profile || null);
    return { spentTotal: amt };
  }
  if (!isTech) {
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
      endConcentration(session, targetName || "", {
      reason: opts.reason || "readiedRelease",
      profile: profile || null
    });
    return true;
}

function _teCheckReadiedPowerAffordability(profile, session, poolKey, cost) {
  const amt = Math.max(0, _teInt(cost, 0));
  if (!profile || !session || !poolKey || amt <= 0) return { ok: true, available: null, max: 0 };
  const isTech = String(poolKey || "").trim().toLowerCase() === "tech";
  const cs = castingStats(profile, session);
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
  let spentPoolType = "";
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
        spentPoolType = poolKey;
        powerPreSpent = true;
      } else if (spec?.powerPreSpent === true) {
        pointsSpent = ptCost;
        spentPoolType = poolKey;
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
    pointsSpent,
    poolType: spentPoolType || (isPower ? (powerType.toLowerCase() === "tech" ? "tech" : (powerType.toLowerCase() === "force" ? "force" : "")) : "")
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
  const pcSurprised = Boolean(
    sess.playerCombat?.active &&
    _teInt(sess.playerCombat.round, 1, 1) === 1 &&
    !sess.playerCombat.hasActedInCombat &&
    sess.playerCombat.surprised
  );
  const isSurprised = Boolean((opts.surprised !== undefined ? opts.surprised : pcSurprised) && !noSurprise);
  const isAmbushing = Boolean(
    (opts.ambushing !== undefined ? opts.ambushing : (sess.playerCombat?.active && _teInt(sess.playerCombat.round, 1, 1) === 1 && sess.playerCombat.ambushing))
  );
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

  // Off-hand / bonus-action extra attacks (Class 2)
  let offhandAttacksPerBonusAction = 1;
  const _offhandScopeSet = new Set();
  for (const ct of combatTraits) {
    if (ct && ct.kind === "offhandExtraAttack") {
      const val = _teInt(ct.value, 0);
      if (val > offhandAttacksPerBonusAction) offhandAttacksPerBonusAction = val;
      if (Array.isArray(ct.scopes)) {
        for (const sc of ct.scopes) {
          const norm = String(sc || "").trim().toLowerCase();
          if (norm) _offhandScopeSet.add(norm);
        }
      }
    }
  }
  const offhandExtraAttackScopes = Array.from(_offhandScopeSet);
  const bonusAttackActive = Boolean(
    !lockedOut &&
    te.bonusAttacksUsed < offhandAttacksPerBonusAction &&
    (te.bonusAttackActive || (te.bonusAttacksUsed > 0 && bonusActionsSpent > 0))
  );
  const bonusAttacksRemaining = bonusAttackActive
    ? Math.max(0, offhandAttacksPerBonusAction - te.bonusAttacksUsed)
    : (!lockedOut && bonusActionsRemaining > 0 ? offhandAttacksPerBonusAction : 0);
  const canContinueBonusAttack = Boolean(bonusAttackActive && te.bonusAttacksUsed < offhandAttacksPerBonusAction);
  const canBonusAttack = Boolean(!lockedOut && (canContinueBonusAttack || bonusActionsRemaining > 0));

  // Movement summary (computed ahead of reaction turn limits so Dodge suppression is resolved cleanly)
  const dashCount = _teInt(te.dashCount, te.dashed ? 1 : 0, 0);
  const dashMult = 1 + dashCount;
  const defaultImmobilized = Boolean(lockedOut);
  const movementUsedFeet = Math.max(0, _teInt(te.movementUsedFeet, 0, 0));
  let movement = { walk: 30, base: 30, effective: defaultImmobilized ? 0 : (30 * dashMult + te.bonusMoveFeet), bonusMoveFeet: te.bonusMoveFeet, noOpportunityAttacksMoveFeet: te.noOpportunityAttacksMoveFeet, dashCount, dashed: dashCount > 0, disengaged: te.disengaged, immobilized: defaultImmobilized, prone: Boolean(condState?.prone || activeCondKeys.has("prone")), slowedLevel: Number(condState?.slowedLevel || 0) };
  if (profile && typeof speedBreakdown === "function") {
    try {
      const sbData = speedBreakdown(profile, sess, condState);
      const walkVal = Number(sbData?.live ?? sbData?.effective ?? sbData?.walk ?? sbData?.total ?? 30);
      const baseVal = Number(sbData?.scaled ?? sbData?.base ?? walkVal);
      const effWalk = Number.isFinite(walkVal) ? Math.max(0, walkVal) : 30;
      const isImmob = effWalk <= 0 || lockedOut;
      movement = {
        walk: effWalk,
        base: Number.isFinite(baseVal) ? Math.max(0, baseVal) : effWalk,
        effective: isImmob ? 0 : (effWalk * dashMult + te.bonusMoveFeet),
        bonusMoveFeet: te.bonusMoveFeet,
        noOpportunityAttacksMoveFeet: te.noOpportunityAttacksMoveFeet,
        dashCount,
        dashed: dashCount > 0,
        disengaged: te.disengaged,
        immobilized: isImmob,
        prone: Boolean(condState?.prone || activeCondKeys.has("prone")),
        slowedLevel: Number(condState?.slowedLevel || 0)
      };
    } catch {}
  }
  const remainingFeet = Math.max(0, movement.effective - movementUsedFeet);
  movement.usedFeet = movementUsedFeet;
  movement.remainingFeet = remainingFeet;
  movement.maxFeet = movement.effective;
  movement.standCost = movement.immobilized ? 0 : resolveStandUpCostFeet(profile, sess, condState);
  const dodgeSuppressed = Boolean(
    lockedOut || condState?.incapacitated || condState?.speedZero || movement.walk <= 0 || movement.slowedLevel >= 4
  );
  const dodging = Boolean((te.dodging || activeCondKeys.has("dodging")) && !dodgeSuppressed);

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
  const dodgeExtraTurnReactionTraits = combatTraits.filter(tr => tr && tr.kind === "reactionMaxPerTurnOnDodge");
  const dodgeExtraTurnReactionTraitMax = dodgeExtraTurnReactionTraits.reduce((mx, tr) => {
    return Math.max(mx, _teInt(tr.value, 2, 1));
  }, 1);
  const dodgeExtraTurnReactionUsedThisRound = Boolean(te.dodgeExtraTurnReactionUsedThisRound);
  const dodgeExtraTurnReactionAvailable = Boolean(
    dodging && dodgeExtraTurnReactionTraits.length > 0 && !dodgeExtraTurnReactionUsedThisRound && dodgeExtraTurnReactionTraitMax > 1
  );
  const reactionsOnCurrentTurn = (curTurnStamp && lastReactionTurnStamp && curTurnStamp === lastReactionTurnStamp)
    ? Math.max(1, _teInt(te.reactionsUsedOnLastTurnStamp, 1, 0))
    : 0;
  const dodgeExtraTurnReactionUsedOnCurrentTurn = Boolean(
    dodging && dodgeExtraTurnReactionTraits.length > 0 && dodgeExtraTurnReactionUsedThisRound &&
    dodgeExtraTurnReactionTraitMax > 1 && curTurnStamp && lastReactionTurnStamp &&
    curTurnStamp === lastReactionTurnStamp && reactionsOnCurrentTurn >= 2
  );
  const maxReactionsPerTurn = (dodgeExtraTurnReactionAvailable || dodgeExtraTurnReactionUsedOnCurrentTurn)
    ? dodgeExtraTurnReactionTraitMax
    : 1;
  const oneReactionPerTrigger = maxReactionsPerTurn > 1
    ? dodgeExtraTurnReactionTraits.some(tr => tr.onePerTrigger !== false)
    : true;
  const reactionBlockedThisTurn = Boolean(
    curTurnStamp && lastReactionTurnStamp && curTurnStamp === lastReactionTurnStamp &&
    reactionsOnCurrentTurn >= maxReactionsPerTurn
  );
  const reactionTurnBlockReason = maxReactionsPerTurn > 1
    ? `Maximum ${maxReactionsPerTurn} reactions per turn (1 per trigger)`
    : "Maximum 1 reaction per turn (SW5e RAW).";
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
    if (reactionBlockedThisTurn) return { allowed: false, pool: null, reason: reactionTurnBlockReason };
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
    forgoneAttacks: te.forgoneAttacks,
    bonusMoveFeet: te.bonusMoveFeet,
    noOpportunityAttacksMoveFeet: te.noOpportunityAttacksMoveFeet,
    offhandAttacksPerBonusAction,
    offhandExtraAttackScopes,
    bonusAttacksUsed: te.bonusAttacksUsed,
    bonusAttacksRemaining,
    bonusAttackActive,
    canContinueBonusAttack,
    canBonusAttack,
    reactionUsed: te.reactionUsed,
    reactionsPerRound,
    reactionsSpentThisRound,
    reactionsRemainingThisRound,
    maxReactionsPerTurn,
    reactionsOnCurrentTurn,
    dodgeExtraTurnReactionAvailable,
    dodgeExtraTurnReactionUsedThisRound,
    oneReactionPerTrigger,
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
    surprised: isSurprised,
    noSurprise,
    ambushing: isAmbushing,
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
    dashCount,
    dashed: dashCount > 0,
    disengaged: te.disengaged,
    dodging,
    dodgeSuppressed,
    movementUsedFeet,
    movementRemainingFeet: remainingFeet,
    lairActionUsed: Boolean(te.lairActionUsed),
    readiedAction: resolvedReadiedAction,
    readiedActionDissipated,
    helpAdvantage: te.helpAdvantage ? _teClone(te.helpAdvantage) : null,
    hasActiveHelpWeaponAdvantage: Boolean(te.helpAdvantage && !te.helpAdvantage.consumed && te.helpAdvantage.kind === "weaponAttack"),
    hasActiveHelpCheckAdvantage: Boolean(te.helpAdvantage && !te.helpAdvantage.consumed && te.helpAdvantage.kind === "abilityCheck"),
    multiattackSpec,
    multiattackBranchId: multiattackState.activeBranchId,
    multiattackQuotas: _teClone(te.multiattackQuotas || {}),
    multiattackState,
    movement,
    turnEvents: _teClone(te.turnEvents)
  };
}

/* ---------- 5b. Pure Help Advantage Lifecycle Helpers ---------- */

function grantActorHelpAdvantagePure(rawTurnEconomy, opts = {}) {
  const te = normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const kind = String(opts?.kind || "").trim();
  if (!_HELP_ADVANTAGE_KINDS.has(kind)) {
    return { ok: false, reason: "invalid-kind", turnEconomy: te, helpAdvantage: te.helpAdvantage ? _teClone(te.helpAdvantage) : null };
  }
  const previous = te.helpAdvantage ? _teClone(te.helpAdvantage) : null;
  const granted = normalizeHelpAdvantage({
    kind,
    source: opts?.source || "Help",
    targetName: opts?.targetName || "",
    grantedRound: opts?.grantedRound || 1,
    expiresAt: opts?.expiresAt || "startOfOwnNextTurn",
    consumed: false
  });
  te.helpAdvantage = granted;
  return { ok: true, turnEconomy: te, helpAdvantage: _teClone(granted), previous };
}

function consumeActorHelpAdvantagePure(rawTurnEconomy, kind) {
  const te = normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const reqKind = String(kind || "").trim();
  if (!_HELP_ADVANTAGE_KINDS.has(reqKind)) {
    return { ok: false, reason: "invalid-kind", turnEconomy: te, helpAdvantage: te.helpAdvantage ? _teClone(te.helpAdvantage) : null };
  }
  if (!te.helpAdvantage) {
    return { ok: false, reason: "no-help-advantage", turnEconomy: te, helpAdvantage: null };
  }
  if (te.helpAdvantage.kind !== reqKind) {
    return { ok: false, reason: "kind-mismatch", turnEconomy: te, helpAdvantage: _teClone(te.helpAdvantage) };
  }
  if (te.helpAdvantage.consumed) {
    return { ok: false, reason: "already-consumed", turnEconomy: te, helpAdvantage: _teClone(te.helpAdvantage) };
  }
  const snapshot = _teClone(te.helpAdvantage);
  te.helpAdvantage = Object.assign({}, te.helpAdvantage, { consumed: true });
  return { ok: true, turnEconomy: te, helpAdvantage: _teClone(te.helpAdvantage), snapshot };
}

function refundActorHelpAdvantagePure(rawTurnEconomy, snapshot = null) {
  const te = normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  if (snapshot !== null && snapshot !== undefined) {
    te.helpAdvantage = normalizeHelpAdvantage(snapshot);
    return { ok: true, turnEconomy: te, helpAdvantage: te.helpAdvantage ? _teClone(te.helpAdvantage) : null };
  }
  if (!te.helpAdvantage) {
    return { ok: false, reason: "no-help-advantage", turnEconomy: te, helpAdvantage: null };
  }
  if (!te.helpAdvantage.consumed) {
    return { ok: false, reason: "not-consumed", turnEconomy: te, helpAdvantage: _teClone(te.helpAdvantage) };
  }
  te.helpAdvantage = Object.assign({}, te.helpAdvantage, { consumed: false });
  return { ok: true, turnEconomy: te, helpAdvantage: _teClone(te.helpAdvantage) };
}

function clearActorHelpAdvantagePure(rawTurnEconomy) {
  const te = normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const previous = te.helpAdvantage ? _teClone(te.helpAdvantage) : null;
  te.helpAdvantage = null;
  return { ok: true, turnEconomy: te, helpAdvantage: null, previous };
}

function resolveSessionHelpAdvantage(session) {
  if (!session || typeof session !== "object") return null;
  if (session.playerCombat?.active) {
    return normalizeHelpAdvantage(session.playerCombat.turnEconomy?.helpAdvantage);
  }
  return normalizeHelpAdvantage(session.tempHelpAdvantage);
}

function grantSessionHelpAdvantagePure(session, opts = {}) {
  const next = session && typeof session === "object" ? _teClone(session) : {};
  const inInit = Boolean(next.playerCombat?.active);
  if (inInit) {
    const res = grantActorHelpAdvantagePure(next.playerCombat.turnEconomy, {
      ...opts,
      grantedRound: opts?.grantedRound !== undefined ? opts.grantedRound : (Number(next.playerCombat.round) || 1)
    });
    if (!res.ok) return { ok: false, reason: res.reason, session: next, helpAdvantage: res.helpAdvantage };
    next.playerCombat.turnEconomy = res.turnEconomy;
    return { ok: true, session: next, helpAdvantage: res.helpAdvantage, previous: res.previous };
  }
  const kind = String(opts?.kind || "").trim();
  if (!_HELP_ADVANTAGE_KINDS.has(kind)) {
    return { ok: false, reason: "invalid-kind", session: next, helpAdvantage: normalizeHelpAdvantage(next.tempHelpAdvantage) };
  }
  const previous = normalizeHelpAdvantage(next.tempHelpAdvantage);
  const granted = normalizeHelpAdvantage({
    kind,
    source: opts?.source || "Help",
    targetName: opts?.targetName || "",
    grantedRound: opts?.grantedRound || 1,
    expiresAt: opts?.expiresAt || "startOfOwnNextTurn",
    consumed: false
  });
  next.tempHelpAdvantage = granted;
  return { ok: true, session: next, helpAdvantage: _teClone(granted), previous };
}

function consumeSessionHelpAdvantagePure(session, kind) {
  const next = session && typeof session === "object" ? _teClone(session) : {};
  if (next.playerCombat?.active) {
    const res = consumeActorHelpAdvantagePure(next.playerCombat.turnEconomy, kind);
    if (!res.ok) return { ok: false, reason: res.reason, session: next, helpAdvantage: res.helpAdvantage };
    next.playerCombat.turnEconomy = res.turnEconomy;
    return { ok: true, session: next, helpAdvantage: res.helpAdvantage, snapshot: res.snapshot };
  }
  const cur = normalizeHelpAdvantage(next.tempHelpAdvantage);
  const reqKind = String(kind || "").trim();
  if (!_HELP_ADVANTAGE_KINDS.has(reqKind)) return { ok: false, reason: "invalid-kind", session: next, helpAdvantage: cur };
  if (!cur) return { ok: false, reason: "no-help-advantage", session: next, helpAdvantage: null };
  if (cur.kind !== reqKind) return { ok: false, reason: "kind-mismatch", session: next, helpAdvantage: cur };
  if (cur.consumed) return { ok: false, reason: "already-consumed", session: next, helpAdvantage: cur };
  const snapshot = _teClone(cur);
  next.tempHelpAdvantage = Object.assign({}, cur, { consumed: true });
  return { ok: true, session: next, helpAdvantage: _teClone(next.tempHelpAdvantage), snapshot };
}

function refundSessionHelpAdvantagePure(session, snapshot = null) {
  const next = session && typeof session === "object" ? _teClone(session) : {};
  if (next.playerCombat?.active) {
    const res = refundActorHelpAdvantagePure(next.playerCombat.turnEconomy, snapshot);
    if (!res.ok) return { ok: false, reason: res.reason, session: next, helpAdvantage: res.helpAdvantage };
    next.playerCombat.turnEconomy = res.turnEconomy;
    return { ok: true, session: next, helpAdvantage: res.helpAdvantage };
  }
  if (snapshot !== null && snapshot !== undefined) {
    next.tempHelpAdvantage = normalizeHelpAdvantage(snapshot);
    return { ok: true, session: next, helpAdvantage: next.tempHelpAdvantage ? _teClone(next.tempHelpAdvantage) : null };
  }
  const cur = normalizeHelpAdvantage(next.tempHelpAdvantage);
  if (!cur) return { ok: false, reason: "no-help-advantage", session: next, helpAdvantage: null };
  if (!cur.consumed) return { ok: false, reason: "not-consumed", session: next, helpAdvantage: cur };
  next.tempHelpAdvantage = Object.assign({}, cur, { consumed: false });
  return { ok: true, session: next, helpAdvantage: _teClone(next.tempHelpAdvantage) };
}

function clearSessionHelpAdvantagePure(session) {
  const next = session && typeof session === "object" ? _teClone(session) : {};
  const previous = resolveSessionHelpAdvantage(next);
  if (next.playerCombat?.turnEconomy && typeof next.playerCombat.turnEconomy === "object") {
    next.playerCombat.turnEconomy = Object.assign({}, next.playerCombat.turnEconomy, { helpAdvantage: null });
  }
  next.tempHelpAdvantage = null;
  return { ok: true, session: next, helpAdvantage: null, previous };
}

/* ---------- 6. Pure Slot Spend & Refund Mutators ---------- */

function resolveActorAttackForgoGrants(profile, session) {
  if (!profile || !session) return [];
  const grants = resolveGrantedActions(profile, session);
  if (!Array.isArray(grants) || !grants.length) return [];
  const byKey = new Map();
  for (const ga of grants) {
    const af = ga?.grant?.attackForgo;
    if (!af || typeof af !== "object") continue;
    if (ga.conditionalUnavailable) continue;
    const rawName = String(ga.name || "Attack Sacrifice").trim();
    const shortName = rawName.replace(/\s*\([^)]*\)\s*$/, "").trim() || rawName;
    const key = String(ga.baseKey || shortName || ga.canonicalKey || ga.id || "").trim().toLowerCase();
    if (!key) continue;
    const up = ga.upgradedBy && ga.upgradedBy.newZone === "bonus" ? ga.upgradedBy : null;
    const movePerAttackFeet = Math.max(0, _teInt(af.movePerAttackFeet, 10, 0));
    const noOpportunityAttacks = Boolean(af.noOpportunityAttacks);
    const bonusUpgrade = up ? {
      sourceName: String(up.source?.name || ga.source?.name || ""),
      summary: String(up.summary || ga.summary || ""),
      moveFeet: movePerAttackFeet || 10,
      noOpportunityAttacks
    } : null;
    const existing = byKey.get(key);
    if (existing) {
      if (bonusUpgrade && !existing.bonusUpgrade) existing.bonusUpgrade = bonusUpgrade;
      if (movePerAttackFeet > existing.attackForgo.movePerAttackFeet) existing.attackForgo.movePerAttackFeet = movePerAttackFeet;
      if (noOpportunityAttacks) existing.attackForgo.noOpportunityAttacks = true;
      continue;
    }
    byKey.set(key, {
      id: String(ga.id || ga.canonicalKey || key),
      name: shortName,
      title: String(ga.title || rawName),
      sourceName: String(ga.source?.name || ""),
      attackForgo: {
        maxAttacks: af.maxAttacks !== undefined ? af.maxAttacks : "remaining",
        movePerAttackFeet,
        noOpportunityAttacks,
        requiresAttackAction: af.requiresAttackAction !== false
      },
      bonusUpgrade
    });
  }
  return Array.from(byKey.values());
}

function forgoActorAttacksPure(rawTurnEconomy, spec = null, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const s = _teIsPlainObj(spec) ? spec : {};
  const attacksPerAction = Math.max(1, _teInt(opts.attacksPerAction, 1));
  const actionsMax = 1 + _teInt(te.extraActionsGranted, 0, 0);
  const maxAttacks = opts.maxAttacks !== undefined ? opts.maxAttacks : (s.maxAttacks !== undefined ? s.maxAttacks : "remaining");
  const movePerAttackFeet = Math.max(0, _teInt(
    opts.movePerAttackFeet !== undefined ? opts.movePerAttackFeet : s.movePerAttackFeet,
    0,
    0
  ));
  const noOpportunityAttacks = Boolean(
    opts.noOpportunityAttacks !== undefined ? opts.noOpportunityAttacks : s.noOpportunityAttacks
  );

  if (opts.useBonusUpgrade) {
    if (te.bonusActionsSpent >= 1) {
      return { ok: false, reason: "no-bonus-action", slot: "attackForgo", forgoneCount: 0, gainedFeet: 0, noOpportunityAttacks, usedBonusUpgrade: true, turnEconomy: te };
    }
    te.bonusActionsSpent += 1;
    const gainedFeet = movePerAttackFeet;
    te.bonusMoveFeet += gainedFeet;
    te.bonusUpgradeMoveFeet += gainedFeet;
    if (noOpportunityAttacks) {
      te.noOpportunityAttacksMoveFeet += gainedFeet;
      te.bonusUpgradeNoOaMoveFeet += gainedFeet;
    }
    return {
      ok: true,
      slot: "attackForgo",
      forgoneCount: 0,
      gainedFeet,
      noOpportunityAttacks,
      usedBonusUpgrade: true,
      turnEconomy: te
    };
  }

  if (!te.attackActionActive && te.actionsSpent >= actionsMax) {
    return { ok: false, reason: "no-attacks-remaining", slot: "attackForgo", forgoneCount: 0, gainedFeet: 0, noOpportunityAttacks, turnEconomy: te };
  }
  const available = te.attackActionActive
    ? Math.max(0, attacksPerAction - te.attacksUsedInAction)
    : attacksPerAction;
  if (available <= 0) {
    return { ok: false, reason: "no-attacks-remaining", slot: "attackForgo", forgoneCount: 0, gainedFeet: 0, noOpportunityAttacks, turnEconomy: te };
  }

  let forgoneCount;
  if (maxAttacks === "all") {
    forgoneCount = available;
  } else if (typeof maxAttacks === "number" && Number.isFinite(maxAttacks)) {
    const cap = Math.max(1, Math.trunc(maxAttacks));
    const req = opts.count !== undefined ? Math.max(1, _teInt(opts.count, 1, 1)) : cap;
    forgoneCount = Math.min(available, cap, req);
  } else {
    forgoneCount = Math.min(available, Math.max(1, _teInt(opts.count, 1, 1)));
  }

  if (!te.attackActionActive) {
    te.actionsSpent += 1;
    te.attacksUsedInAction = 0;
  }
  te.attacksUsedInAction += forgoneCount;
  te.forgoneAttacks += forgoneCount;
  te.attackActionActive = te.attacksUsedInAction < attacksPerAction;

  const gainedFeet = forgoneCount * movePerAttackFeet;
  te.bonusMoveFeet += gainedFeet;
  if (noOpportunityAttacks) te.noOpportunityAttacksMoveFeet += gainedFeet;

  return {
    ok: true,
    slot: "attackForgo",
    forgoneCount,
    gainedFeet,
    noOpportunityAttacks,
    turnEconomy: te
  };
}

function spendActorTurnSlotPure(rawTurnEconomy, slot, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const normSlot = _teNormalizeSlot(slot);
  if (!normSlot || normSlot === "special") {
    return { ok: true, slot: normSlot || "special", turnEconomy: te };
  }

  const attacksPerAction = Math.max(1, _teInt(opts.attacksPerAction, 1));
  const offhandMax = Math.max(1, _teInt(opts.offhandAttacksPerBonusAction, 1));
  const reactionsPerRound = Math.max(1, _teInt(opts.reactionsPerRound, 1));
  const turnStamp = String(opts.turnStamp || "").trim();

  if (normSlot === "attackForgo") {
    return forgoActorAttacksPure(te, opts.attackForgo || null, { ...opts, mutateInPlace: Boolean(opts.mutateInPlace) });
  } else if (normSlot === "attack") {
    if (te.attackActionActive && te.attacksUsedInAction < attacksPerAction) {
      te.attacksUsedInAction += 1;
      if (te.attacksUsedInAction >= attacksPerAction) te.attackActionActive = false;
    } else {
      te.actionsSpent += 1;
      te.attacksUsedInAction = 1;
      te.attackActionActive = attacksPerAction > 1;
    }
    te.turnEvents.attackActionTaken = true;
  } else if (normSlot === "action") {
    te.actionsSpent += 1;
    if (opts.castLevel >= 1) {
      te.leveledActionPowerCast = true;
      te.leveledTurnPowerCast = true;
    }
    const _hasValidCastLevel = typeof opts.castLevel === "number" && Number.isFinite(opts.castLevel) && opts.castLevel >= 0;
    if (opts.isPowerCast || _hasValidCastLevel) {
      te.turnEvents.actionPowerCast = true;
      const pt = String(opts.powerType || "").trim().toLowerCase();
      if (pt === "force") te.turnEvents.actionForcePowerCast = true;
      if (pt === "tech") te.turnEvents.actionTechPowerCast = true;
      if (opts.isWeaponAttackPower) te.turnEvents.weaponAttackPowerCast = true;
    }
  } else if (normSlot === "bonusAttack") {
    if (te.bonusAttackActive && te.bonusAttacksUsed < offhandMax) {
      te.bonusAttacksUsed += 1;
      if (te.bonusAttacksUsed >= offhandMax) te.bonusAttackActive = false;
    } else {
      te.bonusActionsSpent += 1;
      te.bonusAttacksUsed = 1;
      te.bonusAttackActive = offhandMax > 1;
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
    if (turnStamp) {
      if (te.lastReactionTurnStamp === turnStamp) {
        te.reactionsUsedOnLastTurnStamp = Math.max(1, _teInt(te.reactionsUsedOnLastTurnStamp, 1, 0)) + 1;
      } else {
        te.lastReactionTurnStamp = turnStamp;
        te.reactionsUsedOnLastTurnStamp = 1;
      }
      if (te.reactionsUsedOnLastTurnStamp >= 2) te.dodgeExtraTurnReactionUsedThisRound = true;
    }
    te.reactionUsed = nextSpent >= reactionsPerRound;
  } else if (normSlot === "specialReaction") {
    const poolId = String(opts.poolId || "").trim();
    if (poolId) {
      if (!_teIsPlainObj(te.specialReactionsSpentByPool)) te.specialReactionsSpentByPool = {};
      te.specialReactionsSpentByPool[poolId] = _teInt(te.specialReactionsSpentByPool[poolId], 0, 0) + 1;
    }
    if (turnStamp) {
      if (te.lastReactionTurnStamp === turnStamp) {
        te.reactionsUsedOnLastTurnStamp = Math.max(1, _teInt(te.reactionsUsedOnLastTurnStamp, 1, 0)) + 1;
      } else {
        te.lastReactionTurnStamp = turnStamp;
        te.reactionsUsedOnLastTurnStamp = 1;
      }
      if (te.reactionsUsedOnLastTurnStamp >= 2) te.dodgeExtraTurnReactionUsedThisRound = true;
    }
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
    te.dashCount = _teInt(te.dashCount, te.dashed ? 1 : 0, 0) + 1;
    te.dashed = te.dashCount > 0;
  } else if (normSlot === "disengage") {
    te.disengaged = true;
    te.turnEvents.disengageTaken = true;
  } else if (normSlot === "dodge") {
    te.dodging = true;
    te.turnEvents.dodgeTaken = true;
  } else if (normSlot === "leveledPower") {
    te.leveledTurnPowerCast = true;
    te.leveledActionPowerCast = true;
    te.turnEvents.actionPowerCast = true;
    const pt = String(opts.powerType || "").trim().toLowerCase();
    if (pt === "force") te.turnEvents.actionForcePowerCast = true;
    if (pt === "tech") te.turnEvents.actionTechPowerCast = true;
    if (opts.isWeaponAttackPower) te.turnEvents.weaponAttackPowerCast = true;
  } else if (normSlot === "bonusPower") {
    te.bonusPowerCast = true;
    if (opts.castLevel >= 1) te.leveledTurnPowerCast = true;
  } else if (normSlot === "lair") {
    if (te.lairActionUsed && opts.force !== true) {
      return { ok: false, reason: "already-used", slot: "lair", turnEconomy: te };
    }
    te.lairActionUsed = true;
  } else if (normSlot === "movement") {
    const rawFeet = opts.feet !== undefined && opts.feet !== null ? Number(opts.feet) : NaN;
    if (!Number.isFinite(rawFeet) || Math.trunc(rawFeet) <= 0) {
      return { ok: false, reason: "invalid-movement-feet", slot: "movement", turnEconomy: te };
    }
    const addFeet = Math.trunc(rawFeet);
    const prevUsed = Math.max(0, _teInt(te.movementUsedFeet, 0, 0));
    const hasMax = opts.maxFeet !== undefined && opts.maxFeet !== null && Number.isFinite(Number(opts.maxFeet)) && Number(opts.maxFeet) >= 0;
    const maxFeet = hasMax ? Math.floor(Number(opts.maxFeet)) : Infinity;
    if (hasMax && opts.force !== true && prevUsed >= maxFeet) {
      return { ok: false, reason: "movement-exhausted", slot: "movement", movementUsedFeet: prevUsed, turnEconomy: te };
    }
    const nextFeet = hasMax && opts.force !== true ? Math.min(maxFeet, prevUsed + addFeet) : (prevUsed + addFeet);
    te.movementUsedFeet = nextFeet;
    return { ok: true, slot: "movement", spentFeet: nextFeet - prevUsed, movementUsedFeet: nextFeet, turnEconomy: te };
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
  if (normSlot === "attackForgo") {
    if (te.forgoneAttacks <= 0) {
      return { ok: false, reason: "nothing-to-refund", slot: "attackForgo", turnEconomy: te };
    }
    const count = Math.min(te.forgoneAttacks, Math.max(1, _teInt(opts.count, 1, 1)));
    const spec = _teIsPlainObj(opts.attackForgo) ? opts.attackForgo : {};
    const movePerAttackFeet = Math.max(0, _teInt(
      opts.movePerAttackFeet !== undefined ? opts.movePerAttackFeet : spec.movePerAttackFeet,
      0,
      0
    ));
    const noOpportunityAttacks = Boolean(
      opts.noOpportunityAttacks !== undefined ? opts.noOpportunityAttacks : spec.noOpportunityAttacks
    );
    te.forgoneAttacks = Math.max(0, te.forgoneAttacks - count);
    te.attacksUsedInAction = Math.max(0, te.attacksUsedInAction - count);
    if (te.attacksUsedInAction === 0) {
      te.attackActionActive = false;
      te.turnEvents.attackActionTaken = false;
      if (te.actionsSpent > 0) te.actionsSpent -= 1;
    } else {
      te.attackActionActive = true;
    }
    const lostFeet = count * movePerAttackFeet;
    te.bonusMoveFeet = Math.max(0, te.bonusMoveFeet - lostFeet);
    if (noOpportunityAttacks) te.noOpportunityAttacksMoveFeet = Math.max(0, te.noOpportunityAttacksMoveFeet - lostFeet);
    return { ok: true, slot: "attackForgo", refundedCount: count, lostFeet, turnEconomy: te };
  }
  if (normSlot === "attack") {
    if (te.attacksUsedInAction > 0) {
      te.attacksUsedInAction -= 1;
      if (te.attacksUsedInAction === 0) {
        te.attackActionActive = false;
        te.turnEvents.attackActionTaken = false;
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
      te.forgoneAttacks = 0;
      te.turnEvents.attackActionTaken = false;
      te.turnEvents.actionPowerCast = false;
      te.turnEvents.actionForcePowerCast = false;
      te.turnEvents.actionTechPowerCast = false;
      te.turnEvents.weaponAttackPowerCast = false;
      te.bonusMoveFeet = Math.min(te.bonusMoveFeet, te.bonusUpgradeMoveFeet);
      te.noOpportunityAttacksMoveFeet = Math.min(te.noOpportunityAttacksMoveFeet, te.bonusUpgradeNoOaMoveFeet);
      delete te.multiattackBranchId;
      delete te.multiattackQuotas;
    }
    return { ok: true, slot: "action", turnEconomy: te };
  }
  if (normSlot === "bonusAttack") {
    if (te.bonusAttacksUsed > 0) {
      te.bonusAttacksUsed -= 1;
      if (te.bonusAttacksUsed === 0) {
        te.bonusAttackActive = false;
        if (te.bonusActionsSpent > 0) te.bonusActionsSpent -= 1;
      } else {
        te.bonusAttackActive = true;
      }
      return { ok: true, slot: "bonusAttack", turnEconomy: te };
    }
    if (te.bonusActionsSpent > 0) {
      te.bonusActionsSpent -= 1;
      return { ok: true, slot: "bonusAttack", turnEconomy: te };
    }
    return { ok: false, reason: "nothing-to-refund", slot: "bonusAttack", turnEconomy: te };
  }
  if (normSlot === "bonus") {
    if (te.bonusActionsSpent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "bonus", turnEconomy: te };
    te.bonusActionsSpent -= 1;
    if (te.bonusActionsSpent === 0) {
      te.bonusPowerCast = false;
      te.bonusAttacksUsed = 0;
      te.bonusAttackActive = false;
      if (te.bonusUpgradeMoveFeet > 0) {
        te.bonusMoveFeet = Math.max(0, te.bonusMoveFeet - te.bonusUpgradeMoveFeet);
        te.bonusUpgradeMoveFeet = 0;
      }
      if (te.bonusUpgradeNoOaMoveFeet > 0) {
        te.noOpportunityAttacksMoveFeet = Math.max(0, te.noOpportunityAttacksMoveFeet - te.bonusUpgradeNoOaMoveFeet);
        te.bonusUpgradeNoOaMoveFeet = 0;
      }
    }
    return { ok: true, slot: "bonus", turnEconomy: te };
  }
  if (normSlot === "reaction") {
    const spent = Math.max(te.reactionUsed ? 1 : 0, _teInt(te.reactionsSpentThisRound, 0, 0));
    if (spent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "reaction", turnEconomy: te };
    te.reactionsSpentThisRound = Math.max(0, spent - 1);
    te.reactionUsed = false;
    const prevOnTurn = _teInt(te.reactionsUsedOnLastTurnStamp, 0, 0);
    if (prevOnTurn > 1) {
      te.reactionsUsedOnLastTurnStamp = prevOnTurn - 1;
      if (te.reactionsUsedOnLastTurnStamp < 2) te.dodgeExtraTurnReactionUsedThisRound = false;
    } else {
      te.reactionsUsedOnLastTurnStamp = 0;
      te.lastReactionTurnStamp = "";
    }
    return { ok: true, slot: "reaction", turnEconomy: te };
  }
  if (normSlot === "extraAction") {
    if (te.extraActionsGranted <= 0) return { ok: false, reason: "nothing-to-refund", slot: "extraAction", turnEconomy: te };
    te.extraActionsGranted -= 1;
    return { ok: true, slot: "extraAction", turnEconomy: te };
  }
  if (normSlot === "dash") {
    const curDash = _teInt(te.dashCount, te.dashed ? 1 : 0, 0);
    if (curDash <= 0) return { ok: false, reason: "nothing-to-refund", slot: "dash", turnEconomy: te };
    te.dashCount = Math.max(0, curDash - 1);
    te.dashed = te.dashCount > 0;
    return { ok: true, slot: "dash", turnEconomy: te };
  }
  if (normSlot === "disengage") {
    if (!te.disengaged) return { ok: false, reason: "nothing-to-refund", slot: "disengage", turnEconomy: te };
    te.disengaged = false;
    te.turnEvents.disengageTaken = false;
    return { ok: true, slot: "disengage", turnEconomy: te };
  }
  if (normSlot === "dodge") {
    if (!te.dodging) return { ok: false, reason: "nothing-to-refund", slot: "dodge", turnEconomy: te };
    te.dodging = false;
    te.turnEvents.dodgeTaken = false;
    return { ok: true, slot: "dodge", turnEconomy: te };
  }
  if (normSlot === "lair") {
    if (!te.lairActionUsed) return { ok: false, reason: "nothing-to-refund", slot: "lair", turnEconomy: te };
    te.lairActionUsed = false;
    return { ok: true, slot: "lair", turnEconomy: te };
  }
  if (normSlot === "movement") {
    const prevUsed = Math.max(0, _teInt(te.movementUsedFeet, 0, 0));
    if (prevUsed <= 0) return { ok: false, reason: "nothing-to-refund", slot: "movement", turnEconomy: te };
    if (opts.feet !== undefined && opts.feet !== null) {
      const refFeet = Math.max(0, _teInt(opts.feet, 0, 0));
      te.movementUsedFeet = Math.max(0, prevUsed - refFeet);
      return { ok: true, slot: "movement", refundedFeet: prevUsed - te.movementUsedFeet, movementUsedFeet: te.movementUsedFeet, turnEconomy: te };
    }
    te.movementUsedFeet = 0;
    return { ok: true, slot: "movement", refundedFeet: prevUsed, movementUsedFeet: 0, turnEconomy: te };
  }
  if (normSlot === "specialReaction") {
    const poolId = String(opts.poolId || "").trim();
    if (!poolId) return { ok: false, reason: "missing-pool-id", slot: "specialReaction", turnEconomy: te };
    const prevMap = _teIsPlainObj(te.specialReactionsSpentByPool) ? te.specialReactionsSpentByPool : null;
    const prevPoolSpent = prevMap ? _teInt(prevMap[poolId], 0, 0) : 0;
    if (prevPoolSpent <= 0) return { ok: false, reason: "nothing-to-refund", slot: "specialReaction", poolId, turnEconomy: te };
    const nextPoolSpent = Math.max(0, prevPoolSpent - 1);
    if (nextPoolSpent === 0) {
      delete prevMap[poolId];
      if (!Object.keys(prevMap).length) delete te.specialReactionsSpentByPool;
    } else {
      prevMap[poolId] = nextPoolSpent;
    }
    const anySpecialLeft = _teIsPlainObj(te.specialReactionsSpentByPool)
      ? Object.values(te.specialReactionsSpentByPool).some(v => _teInt(v, 0, 0) > 0)
      : false;
    const stdSpent = Math.max(te.reactionUsed ? 1 : 0, _teInt(te.reactionsSpentThisRound, 0, 0));
    const prevOnTurn = _teInt(te.reactionsUsedOnLastTurnStamp, 0, 0);
    if (prevOnTurn > 1) {
      te.reactionsUsedOnLastTurnStamp = prevOnTurn - 1;
      if (te.reactionsUsedOnLastTurnStamp < 2) te.dodgeExtraTurnReactionUsedThisRound = false;
    } else {
      te.reactionsUsedOnLastTurnStamp = 0;
      te.lastReactionTurnStamp = "";
    }
    if (stdSpent === 0 && !anySpecialLeft) {
      te.lastReactionTurnStamp = "";
      te.reactionsUsedOnLastTurnStamp = 0;
      te.dodgeExtraTurnReactionUsedThisRound = false;
    }
    return { ok: true, slot: "specialReaction", poolId, turnEconomy: te };
  }
  return { ok: false, reason: "invalid-slot", slot: normSlot || rawSlot, turnEconomy: te };
}

function setActorTurnSlotRemainingPure(rawTurnEconomy, slot, targetRemaining, opts = {}) {
  const normSlot = _teNormalizeSlot(slot);
  const currentRem = Math.max(0, _teInt(opts.currentRemaining, 0, 0));
  const maxRem = Math.max(currentRem, _teInt(opts.maxRemaining, currentRem, 1));
  const clampedTarget = Math.max(0, Math.min(maxRem, _teInt(targetRemaining, currentRem, 0)));
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const delta = clampedTarget - currentRem;
  if (delta === 0) return { ok: false, reason: "unchanged", slot: normSlot || slot, remaining: currentRem, turnEconomy: te };
  const steps = Math.abs(delta);
  const stepOpts = Object.assign({}, opts, { mutateInPlace: true });
  delete stepOpts.currentRemaining;
  delete stepOpts.maxRemaining;
  let lastRes = { ok: true, slot: normSlot || slot, turnEconomy: te };
  for (let i = 0; i < steps; i++) {
    const res = delta < 0
      ? spendActorTurnSlotPure(te, normSlot || slot, stepOpts)
      : refundActorTurnSlotPure(te, normSlot || slot, stepOpts);
    if (!res.ok) {
      if (i === 0) return res;
      break;
    }
    lastRes = res;
  }
  return Object.assign({}, lastRes, { remaining: clampedTarget, turnEconomy: te });
}

function setActorMovementUsedPure(rawTurnEconomy, feet, opts = {}) {
  const te = opts.mutateInPlace && _teIsPlainObj(rawTurnEconomy)
    ? Object.assign(rawTurnEconomy, normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy.reactionUsed)))
    : normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const prevFeet = Math.max(0, _teInt(te.movementUsedFeet, 0, 0));
  let nextFeet = Math.max(0, _teInt(feet, 0, 0));
  if (opts.maxFeet !== undefined && opts.maxFeet !== null && Number.isFinite(Number(opts.maxFeet)) && Number(opts.maxFeet) >= 0) {
    nextFeet = Math.min(Math.floor(Number(opts.maxFeet)), nextFeet);
  }
  const changed = nextFeet !== prevFeet;
  te.movementUsedFeet = nextFeet;
  return { ok: true, changed, slot: "movement", previousFeet: prevFeet, movementUsedFeet: nextFeet, turnEconomy: te };
}

function adjustActorMovementUsedPure(rawTurnEconomy, deltaFeet, opts = {}) {
  const te = normalizeTurnEconomy(rawTurnEconomy, Boolean(rawTurnEconomy?.reactionUsed));
  const prevFeet = Math.max(0, _teInt(te.movementUsedFeet, 0, 0));
  const delta = Number.isFinite(Number(deltaFeet)) ? Math.trunc(Number(deltaFeet)) : 0;
  return setActorMovementUsedPure(
    opts.mutateInPlace ? rawTurnEconomy : te,
    prevFeet + delta,
    opts
  );
}

function resolveMovementCostFeet(costSpec, walkFeet, opts = {}) {
  const liveWalk = Number.isFinite(Number(walkFeet)) ? Math.max(0, Math.floor(Number(walkFeet))) : 0;
  if (liveWalk <= 0) return 0;
  const spec = _teIsPlainObj(costSpec) ? costSpec : { kind: "halfSpeed" };
  const halfSpeed = Math.floor(liveWalk / 2);
  let cost = halfSpeed;
  if (spec.kind === "flat" && Number.isFinite(Number(spec.feet))) {
    cost = Math.max(0, Math.trunc(Number(spec.feet)));
  } else {
    cost = halfSpeed;
  }
  const overrideFeet = Number.isFinite(Number(opts.standFromProneFeet)) && Number(opts.standFromProneFeet) > 0
    ? Math.trunc(Number(opts.standFromProneFeet))
    : null;
  if (overrideFeet !== null) {
    cost = Math.min(cost, overrideFeet);
  }
  return Math.max(0, cost);
}

function resolveStandUpCostFeet(profile, session, conditions = null) {
  let sb = null;
  try {
    const condObj = conditions || conditionState(session || {}, profile || {});
    sb = speedBreakdown(profile || {}, session || {}, condObj);
  } catch {
    sb = null;
  }
  const rawWalk = sb ? Number(sb.live ?? sb.effective ?? sb.walk ?? sb.total) : 30;
  const liveWalk = Number.isFinite(rawWalk) ? Math.max(0, Math.floor(rawWalk)) : 30;
  if (liveWalk <= 0) return 0;
  return resolveMovementCostFeet({ kind: "halfSpeed" }, liveWalk, {
    standFromProneFeet: sb?.standFromProneFeet
  });
}

function canSpendActorMovement(econ, costFeet) {
  const mv = (_teIsPlainObj(econ) && _teIsPlainObj(econ.movement)) ? econ.movement : (_teIsPlainObj(econ) ? econ : {});
  const cost = Number.isFinite(Number(costFeet)) ? Math.max(0, Math.trunc(Number(costFeet))) : 0;
  const eff = Number.isFinite(Number(mv.effective)) ? Math.max(0, Number(mv.effective)) : (Number.isFinite(Number(mv.walk)) ? Math.max(0, Number(mv.walk)) : 0);
  const walk = Number.isFinite(Number(mv.walk)) ? Math.max(0, Number(mv.walk)) : eff;
  const immobilized = Boolean(mv.immobilized === true || eff <= 0 || walk <= 0);
  const remainingFeet = immobilized ? 0 : Math.max(0, Number.isFinite(Number(mv.remainingFeet)) ? Math.floor(Number(mv.remainingFeet)) : eff);
  if (immobilized) {
    return { ok: false, costFeet: cost, remainingFeet: 0, reason: "immobilized" };
  }
  if (remainingFeet < cost) {
    return { ok: false, costFeet: cost, remainingFeet, reason: "insufficient-movement" };
  }
  return { ok: true, costFeet: cost, remainingFeet, reason: null };
}

function spendStandUpMovementPure(profile, session, opts = {}) {
  const nextSession = opts.mutateInPlace ? (session || {}) : _teClone(session || {});
  const effects = Array.isArray(nextSession.effects) ? nextSession.effects : [];
  const proneIdx = effects.findIndex(ef => ef && _teNormName(ef.name) === "prone");
  if (proneIdx < 0) {
    return { ok: false, changed: false, reason: "not-prone", costFeet: 0, remainingFeet: null, session: nextSession };
  }
  const costFeet = resolveStandUpCostFeet(profile, nextSession, opts.conditions || null);
  if (costFeet <= 0) {
    return { ok: false, changed: false, reason: "immobilized", costFeet: 0, remainingFeet: 0, session: nextSession };
  }
  const inInitiative = Boolean(nextSession.playerCombat && nextSession.playerCombat.active);
  if (inInitiative) {
    const econ = opts.economy || resolveActorTurnEconomy(profile, nextSession, nextSession.playerCombat.turnEconomy || null, opts);
    const gate = canSpendActorMovement(econ, costFeet);
    if (!gate.ok) {
      return { ok: false, changed: false, reason: gate.reason, costFeet, remainingFeet: gate.remainingFeet, inInitiative: true, session: nextSession };
    }
    if (!nextSession.playerCombat.turnEconomy || !_teIsPlainObj(nextSession.playerCombat.turnEconomy)) {
      nextSession.playerCombat.turnEconomy = normalizeTurnEconomy(null, false);
    }
    const mvRes = adjustActorMovementUsedPure(nextSession.playerCombat.turnEconomy, costFeet, {
      maxFeet: econ.movement.effective,
      mutateInPlace: true
    });
    nextSession.effects.splice(proneIdx, 1);
    if (costFeet > 0 && econ.movement.effective > 0 && mvRes.movementUsedFeet >= econ.movement.effective) {
      expireMovementScopedEffectsPure(profile, nextSession, { mutateInPlace: true });
    }
    const remainingFeet = Math.max(0, econ.movement.effective - mvRes.movementUsedFeet);
    return {
      ok: true,
      changed: true,
      costFeet,
      movementUsedFeet: mvRes.movementUsedFeet,
      remainingFeet,
      inInitiative: true,
      session: nextSession,
      turnEconomy: nextSession.playerCombat.turnEconomy
    };
  }
  nextSession.effects.splice(proneIdx, 1);
  return {
    ok: true,
    changed: true,
    costFeet,
    movementUsedFeet: 0,
    remainingFeet: null,
    inInitiative: false,
    session: nextSession
  };
}

/* ---------- 7. Player Initiative Mode State-Transition Orchestrator ---------- */

function _teActorHasExtraFirstRoundTurn(profile, session) {
  if (!profile) return false;
  try {
    const traits = resolveDefenseEffects(profile, session || {})?.combatTraits || [];
    return traits.some(ct => ct && ct.kind === "extraFirstRoundTurn");
  } catch {
    return false;
  }
}

function _teRechargeTurnPoolsOnSession(profile, session) {
  const recharged = [];
  if (!profile || !session) return recharged;
  const all = collectCharacterEffects(profile, session) || [];
  const resList = characterResources(profile, session) || [];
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
    const noSurprise = _teActorHasNoSurprise(profile, nextSession).noSurprise;
    const isSurprised = Boolean(opts.surprised && !noSurprise);
    const isAmbushing = Boolean(opts.ambushing);
    const initialDismissed = Array.isArray(opts.dismissedPromptIds)
      ? [...new Set(opts.dismissedPromptIds.map(x => String(x || "").trim()).filter(Boolean))]
      : [];

    if (opts.spendInspiration && canSpendInspiration(profile, nextSession)) {
      nextSession.inspiration = false;
    }

    const consumedConsumableBonuses = [];
    let consumableBonusesReceipt = null;
    const rawSelCrb = opts.selectedConsumableBonusIds;
    const selCrbIds = rawSelCrb instanceof Set
      ? rawSelCrb
      : new Set((Array.isArray(rawSelCrb) ? rawSelCrb : []).filter(Boolean).map(String));
    if (selCrbIds.size) {
      const crbRes = resolveConsumableRollBonuses(profile, nextSession, { domain: "initiative" });
      const stagedCrb = (Array.isArray(crbRes?.eligible) ? crbRes.eligible : [])
        .filter(it => it && it.id && selCrbIds.has(String(it.id)));
      if (stagedCrb.length) {
        const cRes = consumeConsumableRollBonusesPure(nextSession, stagedCrb, { profile });
        if (cRes && cRes.consumedCount > 0) {
          consumableBonusesReceipt = cRes.receipt;
          const endedConcKeys = new Set(
            (Array.isArray(cRes.receipt?.endedConcentrations) ? cRes.receipt.endedConcentrations : [])
              .map(ec => normalizeName(ec?.powerName || ""))
              .filter(Boolean)
          );
          for (const cb of stagedCrb) {
            const key = normalizeName(cb.specEffectName || cb.effectName || cb.label || "");
            consumedConsumableBonuses.push({
              id: cb.id,
              label: cb.label || cb.effectName || "Bonus",
              bonusDisplay: cb.bonusDisplay || "",
              endedConcentration: endedConcKeys.has(key)
            });
          }
        }
      }
    }

    const initChoiceSpendRes = spendInitiativeChoiceModifiersPure(profile, nextSession, opts.selectedInitiativeChoiceIds, {
      surprised: isSurprised
    });
    const spentInitiativeChoices = initChoiceSpendRes.spent;

    const initialPhase = opts.initialPhase === "betweenTurns" ? "betweenTurns" : "onTurn";
    const preservePreEnterInitRx = Boolean(
      initialPhase === "betweenTurns" &&
      opts.preserveInitiativeReaction &&
      nextSession.reactionUsed
    );
    const initTurnEcon = createDefaultTurnEconomy(preservePreEnterInitRx);
    if (preservePreEnterInitRx) initTurnEcon.reactionsSpentThisRound = 1;
    nextSession.reactionUsed = preservePreEnterInitRx;
    nextSession.playerCombat = {
      active: true,
      round: 1,
      phase: initialPhase,
      firstTurnStarted: initialPhase === "onTurn",
      hasActedInCombat: false,
      extraFirstRoundTurnPending: hasExtraFirst,
      turnSeq: 1,
      showUnavailable: false,
      surprised: isSurprised,
      ambushing: isAmbushing,
      turnEconomy: initTurnEcon,
      readiedAction: null,
      dismissedPromptIds: initialDismissed,
      companions: companionsMap
    };
    nextSession.tempHelpAdvantage = null;

    const seedRes = seedActorCombatStartEffectsPure(profile, nextSession, { mutateInPlace: true });
    rechargedPools.push(...seedRes.rechargedPools);
    seededEffects.push(...seedRes.seededEffects);

    const executedTriggers = [];
    if (Array.isArray(opts.executeTriggers) && opts.executeTriggers.length) {
      const initItems = [];
      const firstTurnItems = [];
      for (const item of opts.executeTriggers) {
        if (!item) continue;
        const trigObj = item.trigger || item;
        if (String(trigObj?.event || "") === "onFirstTurn") firstTurnItems.push(item);
        else initItems.push(item);
      }
      const econBeforeInit = resolveActorTurnEconomy(profile, nextSession, nextSession.playerCombat.turnEconomy, {
        turnStamp: "pc:1",
        surprised: isSurprised,
        ambushing: isAmbushing
      });
      for (const item of initItems) {
        const trigObj = item.trigger || item;
        const execRes = executeActorInitiativeTriggerPure(profile, nextSession, trigObj, {
          mutateInPlace: true,
          surprised: isSurprised,
          reactionsPerRound: econBeforeInit?.reactionsPerRound || 1,
          includesSelf: item.includesSelf,
          targetCompanionIds: item.targetCompanionIds
        });
        if (execRes.ok) executedTriggers.push(execRes);
      }
      if (initialPhase === "onTurn") {
        nextSession.playerCombat.turnEconomy = resetActorTurnEconomyPure(nextSession.playerCombat.turnEconomy, {});
        nextSession.reactionUsed = Boolean(nextSession.playerCombat.turnEconomy.reactionUsed);
      }
      if (firstTurnItems.length) {
        const econAfterReset = resolveActorTurnEconomy(profile, nextSession, nextSession.playerCombat.turnEconomy, {
          turnStamp: "pc:1",
          surprised: isSurprised,
          ambushing: isAmbushing
        });
        for (const item of firstTurnItems) {
          const trigObj = item.trigger || item;
          const execRes = executeActorInitiativeTriggerPure(profile, nextSession, trigObj, {
            mutateInPlace: true,
            surprised: isSurprised,
            reactionsPerRound: econAfterReset?.reactionsPerRound || 1,
            includesSelf: item.includesSelf,
            targetCompanionIds: item.targetCompanionIds
          });
          if (execRes.ok) executedTriggers.push(execRes);
        }
      }
    }

    prompts = collectActorInitiativeTriggers(profile, nextSession, {
      round: 1,
      hasActedInCombat: false,
      initialPhase,
      surprised: isSurprised,
      includeFirstTurn: initialPhase === "onTurn"
    });

    const summaryBase = initialPhase === "betweenTurns"
      ? "Entered Initiative \u00b7 Round 1 (Between Turns)"
      : "Entered Initiative \u00b7 Round 1";
    const crbSummary = consumedConsumableBonuses.length
      ? (" \u00b7 Used " + consumedConsumableBonuses.map(cb => cb.label + (cb.bonusDisplay ? (" (" + cb.bonusDisplay + ")") : "") + (cb.endedConcentration ? " \u00b7 Concentration ended" : "")).join(", "))
      : "";
    const choiceSummary = spentInitiativeChoices.length
      ? (" \u00b7 Used " + spentInitiativeChoices.map(ch => ch.name + (ch.bonusDisplay ? (" (" + ch.bonusDisplay + ")") : "")).join(", "))
      : "";

    return {
      ok: true,
      action: "enter",
      nextSession,
      prompts,
      executedTriggers,
      expiredEffects,
      expiredConditions,
      onEndResults,
      rechargedPools,
      seededEffects,
      consumedConsumableBonuses,
      consumableBonusesReceipt,
      spentInitiativeChoices,
      summary: summaryBase + crbSummary + choiceSummary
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
    nextSession.tempHelpAdvantage = null;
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
    pc.surprised = false;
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
    const isDeferredFirstTurn = (
      _teInt(pc.round, 1, 1) === 1 &&
      pc.phase === "betweenTurns" &&
      !pc.hasActedInCombat &&
      pc.firstTurnStarted === false
    );
    let isExtraFirstRoundTurn = false;
    if (isDeferredFirstTurn) {
      pc.firstTurnStarted = true;
    } else if (pc.extraFirstRoundTurnPending && _teInt(pc.round, 1, 1) === 1) {
      pc.extraFirstRoundTurnPending = false;
      pc.firstTurnStarted = true;
      isExtraFirstRoundTurn = true;
    } else {
      pc.round = _teInt(pc.round, 1, 1) + 1;
      pc.firstTurnStarted = true;
    }
    pc.turnSeq = _teInt(pc.turnSeq, 1, 1) + 1;
    if (!isDeferredFirstTurn) {
      pc.surprised = false;
      if (!isExtraFirstRoundTurn) pc.ambushing = false;
    }
    pc.phase = "onTurn";
    const prevDismissed = new Set(Array.isArray(pc.dismissedPromptIds) ? pc.dismissedPromptIds.map(x => String(x || "").trim()).filter(Boolean) : []);
    pc.dismissedPromptIds = [];
    const expiredReadiedAction = normalizeReadiedAction(pc.turnEconomy?.readiedAction || pc.readiedAction);
    if (expiredReadiedAction && expiredReadiedAction.isPower === true) {
      _teReleaseReadiedHoldingConcentration(profile, nextSession, expiredReadiedAction, { reason: "readiedExpired" });
    }
    _teClearDodgingConditionOnSession(nextSession);
    pc.turnEconomy = resetActorTurnEconomyPure(pc.turnEconomy, {});
    pc.readiedAction = null;
    nextSession.reactionUsed = Boolean(pc.turnEconomy.reactionUsed);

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

    const startTurnPrompts = collectActorDueTurnTriggers(profile, nextSession, "startOfTurn");
    if (isDeferredFirstTurn) {
      const firstTurnPrompts = collectActorInitiativeTriggers(profile, nextSession, {
        round: 1,
        hasActedInCombat: false,
        initialPhase: "onTurn",
        surprised: Boolean(nextSession.playerCombat?.surprised),
        includeFirstTurn: true
      }).filter(t => t && t.event === "onFirstTurn" && (!t.id || !prevDismissed.has(String(t.id))));
      prompts = [...firstTurnPrompts, ...startTurnPrompts];
    } else {
      prompts = startTurnPrompts;
    }

    return {
      ok: true,
      action: "startTurn",
      isFirstTurnStart: isDeferredFirstTurn,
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
      summary: isDeferredFirstTurn
        ? "Start Turn · Round 1"
        : (isExtraFirstRoundTurn
          ? "Start Turn · Round 1 (Extra Turn)"
          : ("Start Turn · Round " + pc.round))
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

function evaluatePreCommitTurnEconomyGate(profile, session, slot, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const sess = session && typeof session === "object" ? session : {};
  const rawSlot = String(slot || "").trim();
  const slotLower = rawSlot.toLowerCase();
  const normSlot =
    slotLower === "replace-attack" ? "replace-attack" :
    slotLower === "attack" ? "attack" :
    slotLower === "action" ? "action" :
    slotLower === "bonusattack" || slotLower === "offhand" ? "bonusAttack" :
    slotLower === "bonus" ? "bonus" :
    slotLower === "specialreaction" ? "specialReaction" :
    slotLower === "reaction" ? "reaction" :
    slotLower === "special" || slotLower === "free" || slotLower === "out-of-combat" ? "free" :
    rawSlot;

  const costLabelMap = {
    action: "Action",
    attack: "Attack",
    "replace-attack": "Replace 1 attack",
    bonus: "Bonus Action",
    bonusAttack: "Bonus Action attack",
    reaction: "Reaction",
    specialReaction: "Reaction",
    free: "Free Action"
  };
  const costLabel = costLabelMap[normSlot] || (rawSlot ? rawSlot : "Free Action");

  if (o.skipTurnSlotSpend === true || normSlot === "free" || !normSlot) {
    return {
      active: false,
      allowed: true,
      blocked: false,
      reason: "",
      slot: normSlot || "free",
      costLabel,
      costSummary: "Turn cost: " + costLabel,
      remaining: null,
      max: null,
      econ: null
    };
  }

  const pcActive = Boolean(sess.playerCombat?.active === true);
  const suppliedTe = _teIsPlainObj(o.turnEconomy) ? o.turnEconomy : (_teIsPlainObj(o.economy) ? o.economy : null);
  const isActive = o.active !== undefined ? Boolean(o.active) : Boolean(pcActive || suppliedTe);
  if (!isActive) {
    return {
      active: false,
      allowed: true,
      blocked: false,
      reason: "",
      slot: normSlot,
      costLabel,
      costSummary: "Turn cost: " + costLabel + " (out of initiative)",
      remaining: null,
      max: null,
      econ: null
    };
  }

  const effectiveTe = suppliedTe || (pcActive && _teIsPlainObj(sess.playerCombat?.turnEconomy) ? sess.playerCombat.turnEconomy : {});
  const turnStamp = String(
    o.turnStamp ||
    (typeof o.getTurnStamp === "function" ? o.getTurnStamp() : "") ||
    (pcActive ? ("pc:" + (Number(sess.playerCombat?.turnSeq) || 1)) : "")
  ).trim();
  const econ = resolveActorTurnEconomy(profile, sess, effectiveTe, turnStamp ? { ...o, turnStamp } : o);

  if (o.bypassState === true) {
    return {
      active: true,
      allowed: true,
      blocked: false,
      bypassed: true,
      reason: "",
      slot: normSlot,
      costLabel,
      costSummary: "Turn cost: " + costLabel + " (bypassed)",
      remaining: null,
      max: null,
      econ
    };
  }

  const isOnTurn = o.isOnTurn !== undefined
    ? Boolean(o.isOnTurn)
    : (pcActive ? sess.playerCombat?.phase !== "betweenTurns" : true);
  const isReactionSlot = normSlot === "reaction" || normSlot === "specialReaction";

  if (econ?.lockedOut) {
    const lockReason = econ.lockReason || (econ.surprised ? "Surprised" : (econ.lockCondition || "Actions unavailable"));
    return {
      active: true,
      allowed: false,
      blocked: true,
      reason: lockReason,
      slot: normSlot,
      costLabel,
      costSummary: "Turn cost: " + costLabel + " (" + lockReason + ")",
      remaining: 0,
      max: null,
      econ
    };
  }

  if (!isReactionSlot && !isOnTurn) {
    const reason = "Off-turn — " + costLabel + " unavailable";
    return {
      active: true,
      allowed: false,
      blocked: true,
      reason,
      slot: normSlot,
      costLabel,
      costSummary: "Turn cost: " + costLabel + " (Off-turn)",
      remaining: 0,
      max: null,
      econ
    };
  }

  let allowed = true;
  let reason = "";
  let remaining = null;
  let max = null;
  let usedSpecialPool = false;
  let specialPoolId = "";

  if (normSlot === "action") {
    remaining = Math.max(0, Number(econ?.actionsRemaining ?? (effectiveTe?.actionsSpent ? 0 : 1)) || 0);
    max = Math.max(1, Number(econ?.actionsMax) || 1);
    allowed = Boolean(econ?.canAction && remaining > 0);
    if (!allowed) reason = "Action already spent";
  } else if (normSlot === "attack" || normSlot === "replace-attack") {
    const canCont = Boolean(econ?.canContinueAttackAction);
    const canAct = Boolean(econ?.canAction);
    const structSpec = Boolean(econ?.multiattackState?.hasStructuredSpec);
    allowed = structSpec ? Boolean(econ?.canAttack) : Boolean(canAct || canCont);
    if (econ?.attackActionActive && Number.isFinite(econ.attacksRemainingInAction)) {
      remaining = Math.max(0, Number(econ.attacksRemainingInAction));
      max = Math.max(1, Number(econ.attacksPerAction) || 1);
    } else {
      const actsRem = Math.max(0, Number(econ?.actionsRemaining ?? 0) || 0);
      const perAct = Math.max(1, Number(econ?.attacksPerAction) || 1);
      remaining = actsRem > 0 ? actsRem * perAct : 0;
      max = Math.max(1, Number(econ?.actionsMax) || 1) * perAct;
    }
    if (!allowed) {
      reason = econ?.attackActionActive ? "No attacks remaining in Attack action" : "Action already spent";
    }
  } else if (normSlot === "bonus") {
    remaining = Math.max(0, Number(econ?.bonusActionsRemaining ?? (effectiveTe?.bonusActionUsed ? 0 : 1)) || 0);
    max = Math.max(1, Number(econ?.bonusActionsMax) || 1);
    allowed = Boolean(econ?.canBonus && remaining > 0);
    if (!allowed) reason = "Bonus Action already spent";
  } else if (normSlot === "bonusAttack") {
    const canContBa = Boolean(econ?.canContinueBonusAttack);
    const canBa = Boolean(econ?.canBonus);
    allowed = Boolean(canBa || canContBa);
    if (econ?.bonusAttackActive && Number.isFinite(econ.bonusAttacksRemaining)) {
      remaining = Math.max(0, Number(econ.bonusAttacksRemaining));
      max = Math.max(1, Number(econ.offhandAttacksPerBonusAction) || 1);
    } else {
      const baRem = Math.max(0, Number(econ?.bonusActionsRemaining ?? 0) || 0);
      const perBa = Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1);
      remaining = baRem > 0 ? baRem * perBa : 0;
      max = Math.max(1, Number(econ?.bonusActionsMax) || 1) * perBa;
    }
    if (!allowed) reason = "Bonus Action already spent";
  } else if (isReactionSlot) {
    const rxPerRound = Math.max(1, Number(econ?.reactionsPerRound) || 1);
    const rxRem = Number.isFinite(econ?.reactionsRemainingThisRound)
      ? Math.max(0, Number(econ.reactionsRemainingThisRound))
      : (econ?.canReaction ? 1 : 0);
    max = rxPerRound;
    if (normSlot === "reaction" && econ?.canReaction && rxRem > 0) {
      allowed = true;
      remaining = rxRem;
    } else if (typeof econ?.canUseSpecialReaction === "function") {
      const spRes = econ.canUseSpecialReaction({
        actionName: o.actionName || "",
        name: o.actionName || "",
        scope: o.scope || (o.isOpportunityAttack ? "opportunityAttack" : "specificAction"),
        isOpportunityAttack: Boolean(o.isOpportunityAttack),
        triggerEvent: o.triggerEvent || "",
        poolId: o.poolId || ""
      });
      if (spRes?.allowed) {
        allowed = true;
        usedSpecialPool = true;
        specialPoolId = String(spRes.pool?.id || o.poolId || "");
        remaining = Math.max(1, Number(spRes.pool?.remaining ?? 1) || 1);
        max = Math.max(remaining, Number(spRes.pool?.max ?? remaining) || remaining);
      } else {
        allowed = false;
        remaining = 0;
      }
    } else {
      allowed = false;
      remaining = 0;
    }
    if (!allowed) {
      reason = econ?.noReactions
        ? "Reactions unavailable"
        : (econ?.reactionBlockedThisTurn ? "Reaction already used this turn" : "Reaction already spent");
    }
  }

  const effectiveRem = allowed ? remaining : 0;
  const costSummary = allowed
    ? ("Turn cost: " + costLabel + (remaining != null ? (" (" + remaining + " remaining)") : ""))
    : ("Turn cost: " + costLabel + " (0 remaining — " + reason + ")");

  return {
    active: true,
    allowed,
    blocked: !allowed,
    reason,
    slot: normSlot,
    costLabel,
    costSummary,
    remaining: effectiveRem,
    max,
    ...(usedSpecialPool ? { usedSpecialPool: true, specialPoolId } : {}),
    econ
  };
}

function resolveConsumableTurnSlot(profile, session, item, spec, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  if (o.turnSlot !== undefined && o.turnSlot !== null && String(o.turnSlot).trim() !== "") {
    const normExplicit = _teNormalizeSlot(o.turnSlot);
    if (normExplicit === "action" || normExplicit === "bonus" || normExplicit === "reaction") {
      return normExplicit;
    }
    return null;
  }
  if (!spec || typeof spec !== "object") return null;
  if (spec.combat === null || spec.combat === undefined || String(spec.combat).trim() === "") {
    return null;
  }
  const baseSlot = _teNormalizeSlot(spec.combat);
  if (baseSlot !== "action" && baseSlot !== "bonus" && baseSlot !== "reaction") {
    return null;
  }
  if (!profile || !session) return baseSlot;
  const rEff = typeof resolveResourceEffects === "function" ? resolveResourceEffects(profile, session) : null;
  const upgrades = Array.isArray(rEff?.actionUpgrades) ? rEff.actionUpgrades : [];
  const rule = item && typeof itemRule === "function" ? itemRule(item.name, item) : null;
  const isExplosive = Boolean(spec.explosive ? spec.explosive.explosiveEligible : rule?.category === "Explosive");
  const isGrenade = Boolean(spec.explosive && (spec.explosive.explosiveKind === "grenade" || spec.explosive.explosiveKind === "thermalDetonator"));
  const isPoison = Boolean(spec.poisonEligible);
  const isTraumaOrMedpac = Boolean(spec.traumakit || (spec.healing && spec.hitDieHealing && spec.creatureRestriction === "living"));
  if (isExplosive) {
    const reactUpg = upgrades.find(u => _teNormName(u.targetAction) === "throw grenades and set mines" && u.newZone === "reaction");
    if (reactUpg && typeof hasBonusAction === "function" && hasBonusAction(profile, session, "throw grenades and set mines", reactUpg.source?.name || "")) {
      return "reaction";
    }
    const bonusUpg = upgrades.find(u => _teNormName(u.targetAction) === "throw grenades and set mines" && u.newZone === "bonus")
      || (isGrenade ? upgrades.find(u => _teNormName(u.targetAction) === "throw grenades" && u.newZone === "bonus") : null);
    if (bonusUpg || (typeof hasBonusAction === "function" && hasBonusAction(profile, session, "throw grenades and set mines"))) {
      return "bonus";
    }
  }
  if (isPoison) {
    const reactUpg = upgrades.find(u => _teNormName(u.targetAction) === "apply poison" && u.newZone === "reaction");
    if (reactUpg && typeof hasBonusAction === "function" && hasBonusAction(profile, session, "apply poison", reactUpg.source?.name || "")) {
      return "reaction";
    }
    const bonusUpg = upgrades.find(u => _teNormName(u.targetAction) === "apply poison" && u.newZone === "bonus");
    if (bonusUpg || (typeof hasBonusAction === "function" && hasBonusAction(profile, session, "apply poison"))) {
      return "bonus";
    }
  }
  if (isTraumaOrMedpac) {
    const medBonus = upgrades.find(u => _teNormName(u.targetAction) === "use traumakit or medpac" && u.newZone === "bonus");
    if (medBonus) return "bonus";
  }
  return baseSlot;
}

function spendPlayerCombatTurnSlotPure(profile, nextSession, slot, opts = {}) {
  const pc = nextSession?.playerCombat;
  if (!pc?.active) return null;
  const rawSlot = String(slot || "").trim();
  if (!rawSlot || rawSlot === "special") return null;
  const rawSlotLower = rawSlot.toLowerCase();
  const normGateSlot = rawSlot === "replace-attack" ? "replace-attack" : rawSlot;
  if (opts.bypassState !== true && opts.enforceGate !== false &&
      (rawSlotLower === "action" || rawSlotLower === "attack" || rawSlotLower === "replace-attack" ||
       rawSlotLower === "bonus" || rawSlotLower === "bonusattack" || rawSlotLower === "offhand" ||
       rawSlotLower === "reaction" || rawSlotLower === "specialreaction")) {
    const gate = evaluatePreCommitTurnEconomyGate(profile, nextSession, normGateSlot, {
      ...opts,
      active: true,
      turnEconomy: pc.turnEconomy,
      turnStamp: opts.turnStamp || ("pc:" + (Number(pc.turnSeq) || 1))
    });
    if (gate && gate.blocked) {
      return {
        ok: false,
        blocked: true,
        reason: gate.reason || "Turn economy slot unavailable",
        slot: normGateSlot,
        turnEconomy: pc.turnEconomy
      };
    }
  }
  const r = resolveActorTurnEconomy(profile, nextSession, pc.turnEconomy);
  if ((rawSlot === "attack" || rawSlot === "replace-attack") && opts.attackCandidate && r?.multiattackState?.hasStructuredSpec) {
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
  const isOA = Boolean(opts.isOpportunityAttack);
  const isReactionPhase = rawSlotLower === "reaction" || String(opts.phase || "").trim().toLowerCase() === "reaction";
  let effectiveSlot = rawSlot === "replace-attack" ? "attack" : rawSlot;
  let effectivePoolId = opts.poolId || "";
  let usedSpecialReactionPoolId = "";
  if (isReactionPhase && isOA) {
    if (effectivePoolId) {
      effectiveSlot = "specialReaction";
      usedSpecialReactionPoolId = effectivePoolId;
    } else if (!r?.reactionAvailable || opts.preferSpecialReaction === true) {
      const spCheck = typeof r?.canUseSpecialReaction === "function"
        ? r.canUseSpecialReaction({ isOpportunityAttack: true, name: opts.actionName || "Opportunity Attack", scope: "opportunityAttack" })
        : { allowed: false, pool: null };
      if (spCheck?.allowed && spCheck.pool?.id) {
        effectiveSlot = "specialReaction";
        effectivePoolId = spCheck.pool.id;
        usedSpecialReactionPoolId = spCheck.pool.id;
      }
    }
  }
  const res = spendActorTurnSlotPure(pc.turnEconomy, effectiveSlot, {
    attacksPerAction: r?.attacksPerAction || 1,
    offhandAttacksPerBonusAction: r?.offhandAttacksPerBonusAction || 1,
    reactionsPerRound: r?.reactionsPerRound || 1,
    turnStamp: opts.turnStamp || ("pc:" + (Number(pc.turnSeq) || 1)),
    isPowerCast: Boolean(opts.isPowerCast),
    castLevel: opts.castLevel !== undefined ? Number(opts.castLevel) : undefined,
    poolId: effectivePoolId,
    ruleKey: opts.ruleKey || "",
    attackForgo: opts.attackForgo || null,
    count: opts.count,
    movePerAttackFeet: opts.movePerAttackFeet,
    noOpportunityAttacks: opts.noOpportunityAttacks,
    useBonusUpgrade: Boolean(opts.useBonusUpgrade)
  });
  pc.turnEconomy = res.turnEconomy;
  if (rawSlotLower === "reaction" && effectiveSlot === "reaction") {
    nextSession.reactionUsed = Boolean(res.turnEconomy.reactionUsed);
  }
  if (usedSpecialReactionPoolId) return { ...res, usedSpecialReactionPoolId };
  return res;
}

function resolveLegacyReactionGatePure(profile, session, rawTurnEconomy = null, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  if (o.bypassState === true) {
    return { exhausted: false, available: true, usedSpecialPool: false, specialPool: null, disabledTitle: "", reason: "", econ: null };
  }
  const sess = session && typeof session === "object" ? session : {};
  const gmTe = _teIsPlainObj(rawTurnEconomy) ? rawTurnEconomy : null;
  const pcActive = Boolean(sess.playerCombat?.active === true);
  const effectiveTe = gmTe || (pcActive && _teIsPlainObj(sess.playerCombat?.turnEconomy) ? sess.playerCombat.turnEconomy : null);
  if (!pcActive && !gmTe) {
    const spentFlag = Boolean(sess.reactionUsed);
    return {
      exhausted: spentFlag,
      available: !spentFlag,
      usedSpecialPool: false,
      specialPool: null,
      disabledTitle: spentFlag ? "Reaction already spent" : "",
      reason: spentFlag ? "Reaction already spent" : "",
      econ: null
    };
  }
  const resolvedTurnStamp = String(
    o.turnStamp ||
    (typeof o.getTurnStamp === "function" ? o.getTurnStamp() : "") ||
    (pcActive ? ("pc:" + (Number(sess.playerCombat?.turnSeq) || 1)) : "")
  ).trim();
  const econOpts = resolvedTurnStamp ? { ...o, turnStamp: resolvedTurnStamp } : o;
  const econ = resolveActorTurnEconomy(profile, sess, effectiveTe || {}, econOpts);
  if (econ?.reactionAvailable) {
    return { exhausted: false, available: true, usedSpecialPool: false, specialPool: null, disabledTitle: "", reason: "", econ };
  }
  const isSpecial = Boolean(o.isSpecialReaction || o.reactionKind === "special");
  if ((o.actionName || o.scope || isSpecial) && typeof econ?.canUseSpecialReaction === "function") {
    const sp = econ.canUseSpecialReaction({
      name: o.actionName || "",
      scope: o.scope || "specificAction",
      triggerEvent: o.triggerEvent || "",
      isOpportunityAttack: Boolean(o.isOpportunityAttack)
    });
    if (sp?.allowed) {
      return { exhausted: false, available: true, usedSpecialPool: true, specialPool: sp.pool || null, disabledTitle: "", reason: "", econ };
    }
  }
  if (isSpecial && econ?.anySpecialReactionAvailable) {
    return { exhausted: false, available: true, usedSpecialPool: true, specialPool: null, disabledTitle: "", reason: "", econ };
  }
  if (econ?.lockedOut || econ?.noReactions) {
    return { exhausted: false, available: false, usedSpecialPool: false, specialPool: null, disabledTitle: "", reason: econ.lockReason || "Reactions unavailable", econ };
  }
  const perTurnBlocked = Boolean(
    econ?.reactionBlockedThisTurn &&
    !effectiveTe?.reactionUsed &&
    !sess.reactionUsed &&
    (econ.reactionsRemainingThisRound === undefined || Number(econ.reactionsRemainingThisRound) > 0)
  );
  const spentExhausted = Boolean(
    !econ?.reactionAvailable ||
    sess.reactionUsed ||
    effectiveTe?.reactionUsed
  );
  return {
    exhausted: spentExhausted,
    available: !spentExhausted,
    usedSpecialPool: false,
    specialPool: null,
    disabledTitle: spentExhausted ? (perTurnBlocked ? "1 reaction/turn" : "Reaction already spent") : "",
    reason: spentExhausted ? (perTurnBlocked ? (econ?.reactionTurnBlockReason || "1 reaction/turn") : "Reaction already spent") : "",
    econ
  };
}

function spendLegacyReactionIfActivePure(profile, nextSession, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const sess = nextSession && typeof nextSession === "object" ? nextSession : null;
  if (!sess) return null;
  if (sess.playerCombat?.active === true) {
    return spendPlayerCombatTurnSlotPure(profile, sess, "reaction", o);
  }
  const gmTe = _teIsPlainObj(o.gmTurnEconomy) ? o.gmTurnEconomy : null;
  if (gmTe) {
    const turnStamp = String(o.turnStamp || (typeof o.getTurnStamp === "function" ? o.getTurnStamp() : "") || "").trim();
    const r = resolveActorTurnEconomy(profile, sess, gmTe, turnStamp ? { ...o, turnStamp } : o);
    const res = spendActorTurnSlotPure(gmTe, "reaction", {
      reactionsPerRound: r?.reactionsPerRound || 1,
      turnStamp,
      mutateInPlace: Boolean(o.mutateInPlace)
    });
    if (res?.turnEconomy) sess.reactionUsed = Boolean(res.turnEconomy.reactionUsed);
    return { ...res, mode: "gm" };
  }
  return null;
}


function resolveLegacyBonusGatePure(profile, session, rawTurnEconomy = null, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  if (o.bypassState === true) {
    return { exhausted: false, available: true, disabledTitle: "", reason: "", econ: null };
  }
  const sess = session && typeof session === "object" ? session : {};
  const gmTe = _teIsPlainObj(rawTurnEconomy) ? rawTurnEconomy : null;
  const pcActive = Boolean(sess.playerCombat?.active === true);
  const effectiveTe = gmTe || (pcActive && _teIsPlainObj(sess.playerCombat?.turnEconomy) ? sess.playerCombat.turnEconomy : null);
  if (!pcActive && !gmTe) {
    return { exhausted: false, available: true, disabledTitle: "", reason: "", econ: null };
  }
  const econ = resolveActorTurnEconomy(profile, sess, effectiveTe || {}, o);
  if (o.allowContinuation && econ?.canBonusAttack) {
    return { exhausted: false, available: true, disabledTitle: "", reason: "", econ };
  }
  if (econ?.lockedOut) {
    return { exhausted: false, available: false, disabledTitle: "", reason: econ.lockReason || "Actions unavailable", econ };
  }
  const remaining = typeof econ?.bonusActionsRemaining === "number"
    ? econ.bonusActionsRemaining
    : (effectiveTe?.bonusActionUsed ? 0 : 1);
  const spentExhausted = remaining <= 0 || econ?.canBonus === false || effectiveTe?.bonusActionUsed === true;
  return {
    exhausted: spentExhausted,
    available: !spentExhausted,
    disabledTitle: spentExhausted ? "Bonus Action already spent" : "",
    reason: spentExhausted ? "Bonus Action already spent" : "",
    econ
  };
}

function spendLegacyBonusIfActivePure(profile, nextSession, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const sess = nextSession && typeof nextSession === "object" ? nextSession : null;
  if (!sess) return null;
  if (sess.playerCombat?.active === true) {
    return spendPlayerCombatTurnSlotPure(profile, sess, "bonus", o);
  }
  const gmTe = _teIsPlainObj(o.gmTurnEconomy) ? o.gmTurnEconomy : null;
  if (gmTe) {
    const res = spendActorTurnSlotPure(gmTe, "bonus", {
      mutateInPlace: Boolean(o.mutateInPlace)
    });
    return { ...res, mode: "gm" };
  }
  return null;
}

function _teBoolMeta(val) {
  if (val === true || val === 1) return true;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    return s === "true" || s === "1";
  }
  return false;
}

function _teTriggerEventsMeta(meta) {
  if (!meta || typeof meta !== "object") return [];
  const raw = meta.triggerEvents !== undefined ? meta.triggerEvents : meta.triggerEvent;
  if (Array.isArray(raw)) {
    return raw.map(x => String(x || "").trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw.split(",").map(x => x.trim()).filter(Boolean);
  }
  return [];
}

function evaluateGrantInitiativeApplicability(grantMeta, ctx = {}) {
  const meta = _teIsPlainObj(grantMeta) ? grantMeta : {};
  const c = _teIsPlainObj(ctx) ? ctx : {};
  const pc = _teIsPlainObj(c.playerCombat) ? c.playerCombat : null;
  const inCombat = c.inCombat !== undefined ? Boolean(c.inCombat) : Boolean(pc?.active);
  if (!inCombat || _teBoolMeta(meta.isAlwaysVisible)) {
    return { applicable: true, reason: "", pill: "" };
  }
  if (_teBoolMeta(meta.outOfCombatOnly)) {
    return { applicable: false, reason: "Out of combat only", pill: "" };
  }

  const phase = String(c.phase || pc?.phase || "onTurn").trim();
  const isOnTurn = phase !== "betweenTurns";
  const round = _teInt(c.round ?? pc?.round, 1, 1);
  const hasActedInCombat = c.hasActedInCombat !== undefined
    ? Boolean(c.hasActedInCombat)
    : Boolean(pc?.hasActedInCombat);
  const econ = _teIsPlainObj(c.econ)
    ? c.econ
    : (_teIsPlainObj(c.economy) ? c.economy : null);
  const te = _teIsPlainObj(c.turnEconomy)
    ? c.turnEconomy
    : (_teIsPlainObj(pc?.turnEconomy) ? pc.turnEconomy : null);
  const surprised = c.surprised !== undefined
    ? Boolean(c.surprised)
    : Boolean(econ?.surprised || (pc?.active && round === 1 && !hasActedInCombat && pc?.surprised));

  if (_teBoolMeta(meta.requiresNotSurprised) && surprised) {
    return { applicable: false, reason: "Surprised", pill: "" };
  }

  const triggerEvents = _teTriggerEventsMeta(meta);
  if (triggerEvents.length > 0 && triggerEvents.every(ev => ev === "onRollInitiative" || ev === "onCombatStart")) {
    return { applicable: false, reason: "Initiative only", pill: "" };
  }

  const isFirstTurnOnly = _teBoolMeta(meta.firstTurnOnly) ||
    (triggerEvents.length > 0 && triggerEvents.every(ev => ev === "onFirstTurn"));
  if (isFirstTurnOnly) {
    if (round > 1 || hasActedInCombat) {
      return { applicable: false, reason: "First turn only", pill: "" };
    }
    if (!isOnTurn) {
      return { applicable: false, reason: "Off-turn", pill: "" };
    }
  }

  if (_teBoolMeta(meta.firstRoundOnly) && round > 1) {
    return { applicable: false, reason: "First round only", pill: "" };
  }

  const normCadence = String(meta.cadence || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  const grantKey = String(meta.freeInterruptKey || meta.grantKey || "").trim();
  if (grantKey && normCadence) {
    const turnMap = econ?.freeInterruptsUsedTurn || te?.freeInterruptsUsedTurn;
    const roundMap = econ?.freeInterruptsUsedRound || te?.freeInterruptsUsedRound;
    if ((normCadence === "onceperturn" || normCadence === "1/turn" || normCadence === "turn") &&
        _teIsPlainObj(turnMap) && _teInt(turnMap[grantKey], 0, 0) > 0) {
      return { applicable: false, reason: "Used this turn", pill: "" };
    }
    if ((normCadence === "onceperround" || normCadence === "1/round" || normCadence === "round") &&
        _teIsPlainObj(roundMap) && _teInt(roundMap[grantKey], 0, 0) > 0) {
      return { applicable: false, reason: "Used this round", pill: "" };
    }
  }

  const rawZone = String(meta.zone || "").trim().toLowerCase();
  const zone = rawZone === "freetriggers" || rawZone === "free"
    ? "special"
    : (_teNormalizeSlot(rawZone) || rawZone);

  if (zone === "action") {
    if (!isOnTurn) return { applicable: false, reason: "Off-turn", pill: "" };
    if (econ?.lockedOut) {
      return { applicable: false, reason: econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out"), pill: "" };
    }
    if (econ && !econ.canAction && !econ.canContinueAttackAction) {
      return { applicable: false, reason: "Action spent", pill: "" };
    }
    if (econ && !econ.canAction && econ.canContinueAttackAction) {
      return _teBoolMeta(meta.isWeaponOrAttack)
        ? { applicable: true, reason: "", pill: "" }
        : { applicable: false, reason: "Action spent", pill: "" };
    }
    if (econ?.bonusPowerCast && _teBoolMeta(meta.isPowerCast)) {
      return c.onlyLeveledActionPowers
        ? { applicable: false, reason: "Bonus power cast", pill: "" }
        : { applicable: true, reason: "", pill: "At-will only" };
    }
    return { applicable: true, reason: "", pill: "" };
  }

  if (zone === "bonus") {
    if (!isOnTurn) return { applicable: false, reason: "Off-turn", pill: "" };
    if (econ?.lockedOut) {
      return { applicable: false, reason: econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out"), pill: "" };
    }
    if (econ && !econ.canBonus) {
      if (econ.canContinueBonusAttack && _teBoolMeta(meta.isOffhandAttack)) {
        return { applicable: true, reason: "", pill: "" };
      }
      return { applicable: false, reason: "Bonus spent", pill: "" };
    }
    if (meta.turnCondition) {
      const tcRes = evaluateTurnCondition(meta.turnCondition, econ || { turnEvents: te?.turnEvents }, c);
      if (!tcRes.met) {
        return { applicable: false, reason: tcRes.reason || "Turn condition not met", pill: tcRes.reason || "" };
      }
    }
    return { applicable: true, reason: "", pill: "" };
  }

  if (zone === "reaction") {
    if (econ?.lockedOut) {
      return { applicable: false, reason: econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out"), pill: "" };
    }
    const maxRxLbl = Number(econ?.maxReactionsPerTurn) > 1
      ? `${econ.maxReactionsPerTurn} reactions/turn`
      : "1 reaction/turn";
    const rxPoolId = String(meta.reactionPoolId || "").trim();
    if (rxPoolId) {
      if (econ?.reactionBlockedThisTurn) {
        return { applicable: false, reason: maxRxLbl, pill: "" };
      }
      const pools = Array.isArray(econ?.specialReactionPools) ? econ.specialReactionPools : [];
      const matchPool = pools.find(p => p && (p.id === rxPoolId || p.poolId === rxPoolId));
      if (matchPool) {
        if (!matchPool.available) {
          return { applicable: false, reason: "Special reaction used", pill: "" };
        }
        return { applicable: true, reason: "", pill: "" };
      }
    }
    if (econ && !econ.canReaction) {
      return {
        applicable: false,
        reason: econ.surprised ? "Surprised" : ((econ.reactionBlockedThisTurn && !econ.reactionUsed && (econ.reactionsRemainingThisRound === undefined || Number(econ.reactionsRemainingThisRound) > 0)) ? maxRxLbl : "Reaction used"),
        pill: ""
      };
    }
    return { applicable: true, reason: "", pill: "" };
  }

  if (zone === "special") {
    if (_teBoolMeta(meta.isObjectInteraction)) {
      if (!isOnTurn) return { applicable: false, reason: "Off-turn", pill: "" };
    }
    if (econ?.lockedOut) {
      return { applicable: false, reason: econ.surprised ? "Surprised" : (econ.lockCondition || "Locked out"), pill: "" };
    }
    if (_teBoolMeta(meta.isObjectInteraction)) {
      const oiFullySpent = c.oiFullySpent !== undefined
        ? Boolean(c.oiFullySpent)
        : Boolean(econ ? !econ.objectInteractionAvailable : te?.objectInteractionUsed);
      if (oiFullySpent) return { applicable: false, reason: "Object Interaction used", pill: "" };
    }
    return { applicable: true, reason: "", pill: "" };
  }

  return { applicable: true, reason: "", pill: "" };
}

function isCombatTimingEligible(meta, combatTiming) {
  if (!meta || typeof meta !== "object") return true;
  if (!combatTiming || typeof combatTiming !== "object") return true;
  const inCombat = combatTiming.inCombat !== undefined
    ? Boolean(combatTiming.inCombat)
    : Boolean(combatTiming.active || combatTiming.started || Number(combatTiming.round) > 0);
  if (!inCombat) return true;

  const round = _teInt(combatTiming.round, 1, 1);
  const hasActedInCombat = Boolean(combatTiming.hasActedInCombat);
  const surprised = Boolean(combatTiming.surprised);

  if (_teBoolMeta(meta.outOfCombatOnly)) return false;
  if (_teBoolMeta(meta.requiresNotSurprised) && surprised) return false;
  if (_teBoolMeta(meta.firstRoundOnly) && round > 1) return false;
  const triggerEvents = _teTriggerEventsMeta(meta);
  if (triggerEvents.length > 0 && triggerEvents.every(ev => ev === "onRollInitiative" || ev === "onCombatStart")) {
    return false;
  }

  const isFirstTurnOnly = _teBoolMeta(meta.firstTurnOnly) ||
    (triggerEvents.length > 0 && triggerEvents.every(ev => ev === "onFirstTurn"));
  if (isFirstTurnOnly) {
    if (round > 1 || hasActedInCombat) return false;
    const phase = String(combatTiming.phase || "onTurn").trim();
    if (phase === "betweenTurns") return false;
  }

  const condKind = String(meta.conditionKind || "").trim().toLowerCase();
  if (condKind === "surprised") {
    if (combatTiming.anyTargetSurprised !== undefined) {
      if (!combatTiming.anyTargetSurprised) return false;
    } else if (combatTiming.targetSurprised !== undefined) {
      if (!combatTiming.targetSurprised) return false;
    } else if (round > 1) {
      return false;
    }
  }

  return true;
}

function _parseSaveDie(raw, src = "") {
 if (!raw) return null;
 const obj = typeof raw === "object", s = String(obj ? (raw.die || raw.dice || raw.value || "") : raw).trim();
 if (!s) return null;
 const neg = (obj && (raw.neg === true || raw.sign === "-" || raw.sign === "\u2212")) || s[0] === "-" || s[0] === "\u2212";
 const d = s.replace(/^[+\u2212-]\s*/, "").trim();
 if (!d) return null;
 const m = d.match(/^(\d*)d(\d+)$/i), count = m ? (m[1] ? +m[1] : 1) : 0, size = m ? +m[2] : 0;
 const unsignedDie = m ? (count + "d" + size) : d;
 return { die: (neg ? "\u2212" : "+") + unsignedDie, unsignedDie, neg, count, size, source: String((obj && raw.source) || src || "").trim() };
}
function _isCrbSource(src) {
 return Boolean(src && resolveConsumableRollBonusSpec(src));
}
function _filterOutCrbMods(mods, crbItems) {
 const list = Array.isArray(mods) ? mods : [];
 if (!list.length || !Array.isArray(crbItems) || !crbItems.length) return list;
 const activeKeys = new Set();
 for (const it of crbItems) {
  if (!it) continue;
  const k = normalizeName(it.effectKey || it.specEffectName || it.effectName || it.label || "");
  if (k) activeKeys.add(k);
 }
 if (!activeKeys.size) return list;
 return list.filter(m => {
  const sName = m?.source?.name || m?.label || "";
  if (!sName) return true;
  const sKey = normalizeName(sName);
  if (activeKeys.has(sKey)) return false;
  const sp = resolveConsumableRollBonusSpec(sName);
  return !(sp && activeKeys.has(normalizeName(sp.effectName || sName)));
 });
}
function projectSaveRollMath(profile, session = null, ability = "", opts = {}) {
 const ctx = resolveSaveModalContext(profile, session, ability, opts);
 if (!ctx) return null;
 const canonAbility = ctx.ability, sess = (session && typeof session === "object") ? session : {}, options = (opts && typeof opts === "object") ? opts : {};
 const cond = conditionState(sess, profile);
 const armor = armorStats(profile, sess);
 const st = savingThrowTotal(profile, sess, canonAbility, cond);
 const sm = saveMode(profile, sess, canonAbility, armor);
 const toSet = v => new Set(v instanceof Set ? v : (Array.isArray(v) ? v : []).filter(Boolean).map(String));
 const selSM = new Set([...toSet(options.selectedSaveModIds), ...toSet(options.includedSaveModIds), ...toSet(options.activeSaveModIds)]);
 const selCM = toSet(options.selectedConcentrationModIds), selTR = toSet(options.selectedPreRollTriggerIds);
 const optInt = v => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))) ? Math.trunc(Number(v)) : null;
 const sitFlat = optInt(options.situationalMod) ?? optInt(options.extraBonus) ?? optInt(options.manualMod) ?? 0;
 const advSources = [], disSources = [];
 const pushU = (a, raw) => { if (!raw) return; for (const p of (Array.isArray(raw) ? raw : String(raw).split(/,\s*/))) { const c = String(p || "").trim(); if (c && !a.includes(c)) a.push(c); } };
 pushU(advSources, sm?.advantage); pushU(disSources, sm?.disadvantage);
 const autoFail = Boolean(sm?.automatic), autoFailSources = [];
 if (autoFail && cond) { for (const [k, l] of [["paralyzed", "Paralyzed"], ["petrified", "Petrified"], ["stunned", "Stunned"], ["unconscious", "Unconscious"]]) if (cond[k]) autoFailSources.push(l); if (!autoFailSources.length) autoFailSources.push("Incapacitating condition"); }
 const diceEnts = (ctx.baseBonusDieEntries.length ? ctx.baseBonusDieEntries : ctx.baseBonusDice).map(d => _parseSaveDie(d, d?.source || "Effect")).filter(d => d && !_isCrbSource(d.source));
 const crbRes = resolveConsumableRollBonuses(profile, sess, { domain: "save" });
 const saveMods = _filterOutCrbMods(ctx.saveMods, crbRes.eligible);
 let noDis = Boolean(sm?.noDisadvantage), modDelta = 0, trigDelta = 0, activeSwap = null;
 const appliedSaveMods = [], appliedPreRollTriggers = [], extraTerms = [];
 for (const m of saveMods) {
  if (!selSM.has(m.id) && !(m.isConcentrationOnly && selCM.has(m.id)) && !(m.isConcentrationOnly && m.isUnconditional && ctx.isConcentration) && !(m.mode === "noDisadvantage" && m.isUnconditional)) continue;
  appliedSaveMods.push(m);
  const lbl = m.source?.name || m.pillLabel || "Modifier";
  if (m.mode === "advantage") pushU(advSources, lbl);
  else if (m.mode === "disadvantage") pushU(disSources, lbl);
  else if (m.mode === "noDisadvantage") noDis = true;
  else if ((m.mode === "bonus" || m.mode === "abilityAdd") && Number.isFinite(m.value) && m.value) { modDelta += m.value; extraTerms.push({ label: lbl, value: m.value, signed: true, source: m.source || null }); }
  else if (m.mode === "die" && m.die) { const p = _parseSaveDie(m.die, lbl); if (p) diceEnts.push(p); }
  else if (m.mode === "swap" && m.formula) { const sa = _normalizeSaveModalAbility(m.formula); if (sa) activeSwap = { ability: sa, source: lbl }; }
 }
 const seenT = new Set();
 for (const t of [...ctx.preRollTriggers, ...ctx.postRollTriggers, ...ctx.reactionTriggers]) {
  if (!t?.id || seenT.has(t.id) || !selTR.has(t.id)) continue; seenT.add(t.id);
  appliedPreRollTriggers.push(t);
  const lbl = t.name || t.source?.name || "Trigger";
  const sa = _normalizeSaveModalAbility(t.swapAbility || (t.modifierMode === "swap" ? t.ability : ""));
  if (sa) activeSwap = { ability: sa, source: lbl };
  const dc = t.bonusDie || t.die || (t.modifierMode === "die" ? t.value : "");
  if (dc) { const p = _parseSaveDie(dc, lbl); if (p) diceEnts.push(p); }
  const fc = Number.isFinite(t.bonusFlat) ? t.bonusFlat : (t.modifierMode === "bonus" && Number.isFinite(Number(t.value)) ? Number(t.value) : null);
  if (Number.isFinite(fc) && fc) { trigDelta += Math.trunc(fc); extraTerms.push({ label: lbl, value: Math.trunc(fc), signed: true, source: t.source || null }); }
  const aa = _normalizeSaveModalAbility(t.bonusAbility || (t.modifierMode === "abilityAdd" ? t.ability : ""));
  if (aa) {
   const v = effectiveModifier(profile, sess, aa, cond);
   if (v) { trigDelta += v; extraTerms.push({ label: aa + " (" + lbl + ")", value: v, signed: true, source: t.source || null }); }
  }
  if (t.grantAdvantage || t.modifierMode === "advantage") pushU(advSources, lbl);
  if (t.grantDisadvantage || t.modifierMode === "disadvantage") pushU(disSources, lbl);
 }
 const selCrb = toSet(options.selectedConsumableBonusIds);
 const appliedCrbItems = [];
 const seenCrbIds = new Set();
 for (const it of (Array.isArray(options.committedConsumableBonuses) ? options.committedConsumableBonuses : [])) {
  if (!it || !it.id || seenCrbIds.has(String(it.id))) continue;
  seenCrbIds.add(String(it.id));
  appliedCrbItems.push(it);
 }
 for (const it of crbRes.eligible) {
  if (!it?.id || seenCrbIds.has(String(it.id)) || !selCrb.has(String(it.id))) continue;
  seenCrbIds.add(String(it.id));
  appliedCrbItems.push(it);
 }
 if (appliedCrbItems.length) {
  const crbMath = computeSelectedConsumableRollBonuses(appliedCrbItems);
  if (crbMath.flatBonus) {
   modDelta += crbMath.flatBonus;
   for (const it of appliedCrbItems) {
    if (!it.dieFormula && Number.isFinite(Number(it.flatBonus)) && Number(it.flatBonus) !== 0) {
     extraTerms.push({ label: it.label || it.effectName, value: Math.trunc(Number(it.flatBonus)), signed: true, source: it.source || null });
    }
   }
  }
  for (const it of appliedCrbItems) {
   if (it.dieFormula) {
    const p = _parseSaveDie(it.dieFormula, it.label || it.effectName);
    if (p) diceEnts.push(p);
   }
  }
 }
 const rawED = options.extraDice ?? options.situationalDice ?? [];
 for (const d of (Array.isArray(rawED) ? rawED : (rawED ? [rawED] : []))) { const p = _parseSaveDie(d, "Situational"); if (p) diceEnts.push(p); }
 const expSwap = _normalizeSaveModalAbility(options.swapAbility || "");
 if (expSwap) activeSwap = { ability: expSwap, source: "Save Swap" };
 let swapAbility = "", substitutedFrom = st.substitutedFrom || "", swapDelta = 0, swapAbMod = null;
 if (activeSwap?.ability && activeSwap.ability !== canonAbility) {
  swapAbility = activeSwap.ability; substitutedFrom = swapAbility + (activeSwap.source ? (" (" + activeSwap.source + ")") : "");
  swapAbMod = effectiveModifier(profile, sess, swapAbility, cond);
  swapDelta = swapAbMod - (Number.isFinite(Number(st.baseMod)) ? Number(st.baseMod) : (effectiveModifier(profile, sess, canonAbility, cond)));
 }
 const inspirationAvailable = Boolean(ctx.inspiration?.available), useInspiration = Boolean(options.useInspiration && (inspirationAvailable || sess.inspiration === true));
 if (useInspiration) pushU(advSources, "Inspiration");
 if (noDis) disSources.length = 0;
 let cancelledByBoth = Boolean(advSources.length && disSources.length);
 let rollMode = cancelledByBoth ? "normal" : (advSources.length ? "advantage" : (disSources.length ? "disadvantage" : "normal"));
 const ov = String(options.rollModeOverride || options.rollMode || "").trim().toLowerCase();
 if (ov === "normal" || ov === "advantage" || ov === "disadvantage") { rollMode = ov; if (ov !== "normal") cancelledByBoth = false; }
 const projectedFlatTotal = Math.trunc(ctx.baseTotal + swapDelta + modDelta + trigDelta + sitFlat);
 const bonusDice = diceEnts.map(d => d.die);
 const totalDisplay = formatToHitDisplay(projectedFlatTotal, bonusDice);
 const formulaTerms = [..._buildSaveBaseTerms(profile, sess, canonAbility, st, cond, swapAbility, swapAbMod, swapDelta), ...extraTerms];
 if (sitFlat) formulaTerms.push({ label: "Situational", value: sitFlat, signed: true });
 for (const bd of diceEnts) formulaTerms.push({ label: bd.source || bd.unsignedDie, value: bd.die });
 const formulaRule = canonAbility + " Save" + (swapAbility ? (" (using " + swapAbility + ")") : "") + (ctx.isConcentration ? " (Concentration)" : "");
 const formulaEq = formulaTerms.map((t, i) => {
  const rs = typeof t.value === "number" ? _fmtSaveSignedTerm(t.value) : String(t.value || "").trim(), neg = rs[0] === "-" || rs[0] === "\u2212", av = rs.replace(/^[+\u2212-]\s*/, "");
  if (i === 0) { const lead = (neg ? "\u2212" : "+") + av; return t.label ? (t.label + " (" + lead + ")") : lead; }
  return (neg ? " \u2212 " : " + ") + (t.label ? (t.label + " (" + av + ")") : av);
 }).join("") + " = " + totalDisplay;
 const formulaSpec = { rule: formulaRule, terms: formulaTerms, equation: formulaEq, total: totalDisplay };
 const dmgRaw = (options.damageTaken !== null && options.damageTaken !== undefined && options.damageTaken !== "") ? Number(options.damageTaken) : NaN;
 const damageTaken = (Number.isFinite(dmgRaw) && dmgRaw >= 0) ? dmgRaw : null;
 const effectiveDc = (Number.isFinite(ctx.dc) && ctx.dc > 0) ? Math.trunc(ctx.dc) : ((ctx.isConcentration && Number.isFinite(ctx.concentrationDc) && ctx.concentrationDc > 0) ? Math.trunc(ctx.concentrationDc) : null);
 let needOnD20 = null, needOnD20Range = null, needLabel = "";
 if (autoFail) {
  needLabel = "Automatically fails" + (autoFailSources.length ? (" (" + autoFailSources.join(", ") + ")") : "");
 } else if (effectiveDc !== null) {
  needOnD20 = effectiveDc - projectedFlatTotal;
  let dMin = 0, dMax = 0, hasD = false;
  for (const bd of diceEnts) if (bd.count > 0 && bd.size > 0) { hasD = true; if (bd.neg) { dMin -= bd.count * bd.size; dMax -= bd.count; } else { dMin += bd.count; dMax += bd.count * bd.size; } }
  const lo = hasD ? (effectiveDc - (projectedFlatTotal + dMax)) : needOnD20, hi = hasD ? (effectiveDc - (projectedFlatTotal + dMin)) : needOnD20;
  needOnD20Range = { min: lo, max: hi };
  if (hi <= 1) needLabel = "Auto-succeeds (DC met)";
  else if (lo > 20) needLabel = "Impossible (needs " + lo + "+)";
  else { const cLo = Math.max(1, lo), cHi = Math.min(20, hi); needLabel = cLo === cHi ? ("Needs " + cLo + "+ on d20") : ("Needs " + cLo + "\u2013" + cHi + "+ on d20"); }
 }
 const hasPreRollReaction = ctx.reactionTriggers.some(t => !t.autoSucceedSave && (t.isPreRoll || t.triggerEvent === "onSave" || (Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onSave"))) && t.canAfford && t.canReact);
 const filteredCtx = saveMods.length === (ctx.saveMods || []).length ? ctx : { ...ctx, saveMods };
 const autoSkipPrepare = !(inspirationAvailable || saveMods.some(m => !m.isUnconditional || m.mode === "swap") || ctx.preRollTriggers.some(t => t.canAfford || t.swapAbility) || hasPreRollReaction || crbRes.eligible.length > 0 || (ctx.hasActiveConcentration && canonAbility === "Constitution"));
 return { ability: canonAbility, baseTotal: ctx.baseTotal, baseBonusDice: ctx.baseBonusDice, projectedFlatTotal, bonusDice, totalDisplay, rollMode, advSources, disSources, cancelledByBoth, autoFail, autoFailSources, isConcentration: ctx.isConcentration, hasActiveConcentration: ctx.hasActiveConcentration, activeConcentrations: ctx.activeConcentrations, dc: ctx.dc, damageTaken, concentrationDc: ctx.concentrationDc, effectiveDc, needOnD20, needOnD20Range, needLabel, swapAbility, substitutedFrom, inspirationAvailable, useInspiration, appliedSaveMods, appliedPreRollTriggers, consumableRollBonuses: crbRes.eligible, appliedConsumableRollBonuses: appliedCrbItems, rollFloors: ctx.rollFloors, rerollRules: ctx.rerollRules, formulaRule, formulaTerms, formulaEq, formulaSpec, autoSkipPrepare, context: filteredCtx };
}
function _normalizeCheckTarget(target) {
 const skillMap = (typeof skills === "object" && skills) ? skills : {};
 const skillKeys = Object.keys(skillMap);
 const findSkill = raw => {
  const n = normalizeName(raw);
  if (!n) return "";
  return skillKeys.find(k => normalizeName(k) === n) || "";
 };
 if (typeof target === "string") {
  const sk = findSkill(target);
  if (sk) return { kind: "skill", skill: sk, ability: skillMap[sk] };
  const ab = _normalizeSaveModalAbility(target);
  if (ab) return { kind: "ability", skill: "", ability: ab };
  return null;
 }
 if (!target || typeof target !== "object") return null;
 const kind = String(target.kind || "").trim().toLowerCase();
 if (kind === "skill") {
  const sk = findSkill(target.skill || target.name || "");
  return sk ? { kind: "skill", skill: sk, ability: skillMap[sk] } : null;
 }
 if (kind === "ability") {
  const ab = _normalizeSaveModalAbility(target.ability || target.name || "");
  return ab ? { kind: "ability", skill: "", ability: ab } : null;
 }
 if (target.skill) {
  const sk = findSkill(target.skill);
  if (sk) return { kind: "skill", skill: sk, ability: skillMap[sk] };
 }
 if (target.ability) {
  const ab = _normalizeSaveModalAbility(target.ability);
  if (ab) return { kind: "ability", skill: "", ability: ab };
 }
 return null;
}
function powerConcentrationStatus(power, profile, session = null) {
 const requiresConcentration = Boolean(power && (typeof power === "object" ? (power.concentration || power.requiresConcentration) : false));
 const sess = (session && typeof session === "object") ? session : {};
 const activeConcentrations = [sess.concentration, sess.concentration2]
  .map(v => String(v || "").trim())
  .filter(Boolean);
 const castEff = resolveCastingEffects(profile, sess);
 const maxConcurrentConcentration = Math.max(1, Number(castEff?.maxConcurrentConcentration) || 1);
 const pKey = normalizeName(typeof power === "object" ? (power?.name || "") : String(power || ""));
 const alreadyConcentratingThis = Boolean(pKey && activeConcentrations.some(c => normalizeName(c) === pKey));
 const willReplaceConcentration = Boolean(
  requiresConcentration &&
  !alreadyConcentratingThis &&
  activeConcentrations.length >= maxConcurrentConcentration
 );
 const replacedConcentration = willReplaceConcentration ? (activeConcentrations[0] || "") : "";
 return {
  requiresConcentration,
  activeConcentrations,
  maxConcurrentConcentration,
  willReplaceConcentration,
  replacedConcentration
 };
}

function _teCastingPeriodEligible(castingPeriod, activeTe, canReactNow) {
 const cp = String(castingPeriod || "Action").trim().toLowerCase().replace(/\s+/g, "");
 if (cp === "reaction") return Boolean(canReactNow);
 if (!activeTe) return true;
 if (cp === "action" || cp === "1action") return !Boolean(activeTe.actionUsed);
 if (cp === "bonusaction" || cp === "bonus" || cp === "1bonusaction") return !Boolean(activeTe.bonusUsed);
 if (cp === "free" || cp === "special") return true;
 return false;
}
function _teMatchCheckEffectEntry(e, ctxInfo, profile, sess, castLevel, choiceCfg) {
 if (!e || typeof e !== "object") return null;
 const { kind, canonSkill, normSkill, normActiveAb, normDefaultAb, trainingRank, modOf } = ctxInfo;
 if (e.type === "conditionalCheckMod") {
  const mode = String(e.mode || "note").trim();
  if (mode === "disadvantage") return null;
  const matchesAll = e.skills === "all";
  const matchesSkill = kind === "skill" && Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === normSkill);
  const matchesSingleAb = !e.skills && e.ability && (normalizeName(e.ability) === normActiveAb || normalizeName(e.ability) === normDefaultAb);
  const matchesMultiAb = !e.skills && Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === normActiveAb || normalizeName(a) === normDefaultAb);
  if (!matchesAll && !matchesSkill && !matchesSingleAb && !matchesMultiAb) return null;
  let scaledDie = "";
  let scaledNum = NaN;
  if (e.castScaling && typeof e.castScaling === "object") {
   const sv = resolveCastScalingValues(e.castScaling, castLevel, profile);
   if (sv && typeof sv === "object") {
    if (sv.die) scaledDie = String(sv.die).trim();
    else if (sv.value !== undefined && sv.value !== null) {
     const sn = Number(sv.value);
     if (Number.isFinite(sn)) scaledNum = sn;
     else scaledDie = String(sv.value).trim();
    }
   }
  }
  let val = Number.isFinite(scaledNum) ? scaledNum : (Number.isFinite(e.value) ? Number(e.value) : null);
  const fName = e.valueFormula || e.bonusFormula || "";
  if (mode === "bonus" && fName) {
   if (fName === "halfForceMod") val = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
   else if (fName === "wisChaMod") val = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
   else if (fName === "strMod") val = modOf("Strength");
   else if (fName === "caMod") val = Math.max(1, modOf(scholarCriticalAnalysisAbility(profile, sess)));
   else if (fName === "halfCaMod") val = Math.max(1, Math.floor(Math.max(1, modOf(scholarCriticalAnalysisAbility(profile, sess))) / 2));
  }
  let die = "";
  if (mode === "die") {
   const rawD = scaledDie || (e.value ? String(e.value) : "");
   let sd = rawD ? resolveScaledDieValue(rawD, e.scaling, e.source, profile) : "";
   if (sd && sd.includes("{supDie}")) sd = sd.replaceAll("{supDie}", superiorityStats(profile, sess)?.size || "d4");
   die = sd ? _interp(sd, profile, sess, _effectInterpOpts(e)).trim() : "";
   val = null;
  }
  let condTxt = "";
  if (e.scaledCondition || e.condition) {
   const baseCond = e.scaledCondition || e.condition || "";
   condTxt = e.castScaling ? formatCastScaledText(baseCond, e.castScaling, castLevel, profile) : String(baseCond);
   if (condTxt.includes("{supDie}")) condTxt = condTxt.replaceAll("{supDie}", superiorityStats(profile, sess)?.size || "d4");
   condTxt = _interp(condTxt, profile, sess, _effectInterpOpts(e)).trim();
  }
  const choicePrefix = String(e.when?.choicePrefix || "").trim();
  let choiceOption = "";
  if (choicePrefix && Array.isArray(choiceCfg?.options)) {
   const pLow = choicePrefix.toLowerCase();
   const hitOpt = choiceCfg.options.find(o => String(o || "").trim().toLowerCase().startsWith(pLow));
   if (!hitOpt) return null;
   choiceOption = String(hitOpt);
  }
  const pillLabel = mode === "advantage" ? "Advantage"
   : mode === "noDisadvantage" ? "No disadvantage"
   : mode === "expertise" ? "Expertise"
   : mode === "die" ? (die ? (/^[+\-\u2212]/.test(die) ? die : ("+" + die)) : "Bonus die")
   : mode === "bonus" ? (Number.isFinite(val) ? _fmtSaveSignedTerm(val) : "Bonus")
   : (condTxt || "Effect");
  return {
   mode,
   value: Number.isFinite(val) ? Math.trunc(val) : null,
   die,
   condition: condTxt,
   isUnconditional: !condTxt,
   choicePrefix,
   choiceOption,
   pillLabel,
   castScaling: e.castScaling || null,
   scaling: e.scaling || null,
   rawValue: e.value ?? null
  };
 }
 if (e.type === "proficiency" && (e.kind === "skill" || e.kind === "skillOrTool") && Number(e.rank) >= 2) {
  if (kind !== "skill" || trainingRank < 1 || trainingRank >= 2) return null;
  if (e.target === "$choice") {
   const optsList = Array.isArray(choiceCfg?.options) ? choiceCfg.options : [];
   const hitOpt = optsList.find(o => normalizeName(o) === normSkill);
   if (!hitOpt) return null;
   return {
    mode: "expertise",
    value: null,
    die: "",
    condition: "",
    isUnconditional: true,
    choicePrefix: "",
    choiceOption: String(hitOpt),
    pillLabel: "Expertise",
    castScaling: null,
    scaling: null,
    rawValue: null
   };
  }
  if (normalizeName(e.target) === normSkill) {
   return {
    mode: "expertise",
    value: null,
    die: "",
    condition: "",
    isUnconditional: true,
    choicePrefix: "",
    choiceOption: "",
    pillLabel: "Expertise",
    castScaling: null,
    scaling: null,
    rawValue: null
   };
  }
 }
 return null;
}
function _resolveCheckCastablePowers(profile, sess, ctxInfo, allEff) {
 const out = [];
 if (ctxInfo.cond?.incapacitated) return out;
 const known = knownPowerRecords(profile, "", sess);
 if (!Array.isArray(known) || !known.length) return out;
 const activeEffNames = new Set(
  (sess.effects || [])
   .filter(ef => ef && ef.active !== false && ef.name)
   .map(ef => normalizeName(ef.name))
 );
 for (const c of [sess.concentration, sess.concentration2]) {
  if (c) activeEffNames.add(normalizeName(c));
 }
 for (const ef of (allEff || [])) {
  if (ef?.source?.kind === "activePower" && ef.source?.name) {
   activeEffNames.add(normalizeName(ef.source.name));
  }
 }
 for (const power of known) {
  if (!power || typeof power !== "object" || !power.name) continue;
  const tScope = String(power.targetScope || "").trim();
  if (tScope && tScope !== "self" && tScope !== "selfOrAllies" && tScope !== "selfAndAllies") continue;
  if (power.effects?.targetDebuff === true) continue;
  const pKey = normalizeName(power.name);
  if (!pKey || activeEffNames.has(pKey)) continue;
  if (!powerBiologyEligibleForSelf(power, profile, sess)) continue;
  if (!_teCastingPeriodEligible(power.castingPeriod, ctxInfo.activeTe, ctxInfo.canReactNow)) continue;
  const aes = Array.isArray(power.activeEffects) ? power.activeEffects : [];
  if (!aes.length) continue;
  const castOptsAll = powerCastOptions(profile, sess, power) || [];
  const legalOpts = castOptsAll.filter(o => o && !o.disabled);
  if (!legalOpts.length) continue;
  const isInnateOnly = areCastOptionsInnateOnly(legalOpts);
  const focusStatus = castingFocusStatus(profile, sess, power, { isInnateOnly });
  if (focusStatus?.blocked) continue;
  const defaultOpt = legalOpts[0];
  const defaultCastLevel = Number.isFinite(Number(defaultOpt.level)) ? Number(defaultOpt.level) : (Number(power.level) || 0);
  const choiceKind = String(power.effects?.choiceKind || "").trim();
  const choiceCfg = choiceKind ? powerChoiceConfig(choiceKind, profile, sess) : null;
  const projectedEffects = [];
  const matchingChoices = [];
  for (const ae of aes) {
   const m = _teMatchCheckEffectEntry(ae, ctxInfo, profile, sess, defaultCastLevel, choiceCfg);
   if (!m) continue;
   projectedEffects.push(m);
   if (m.choiceOption && !matchingChoices.includes(m.choiceOption)) matchingChoices.push(m.choiceOption);
  }
  if (!projectedEffects.length) continue;
  const concInfo = powerConcentrationStatus(power, profile, sess);
  const summaryParts = [...new Set(projectedEffects.map(pe => pe.pillLabel).filter(Boolean))];
  out.push({
   id: "castPower:" + _slugifyRuleId(power.name),
   name: power.name,
   powerType: power.type || "Force",
   level: Number(power.level) || 0,
   castingPeriod: power.castingPeriod || "Action",
   castingPeriodText: power.castingPeriodText || power.castingPeriod || "1 action",
   targetScope: tScope || "self",
   castOptions: legalOpts,
   defaultCastOption: defaultOpt,
   castLevel: defaultCastLevel,
   pointCost: Number(defaultOpt.cost) || 0,
   freeCastId: defaultOpt.freeCastId || null,
   isInnateAtWill: Boolean(defaultOpt.isInnateAtWill),
   requiresConcentration: concInfo.requiresConcentration,
   willReplaceConcentration: concInfo.willReplaceConcentration,
   replacedConcentration: concInfo.replacedConcentration,
   choiceKind,
   choiceLabel: choiceCfg?.label || "",
   choiceOptions: matchingChoices,
   defaultChoice: matchingChoices[0] || "",
   projectedEffects,
   effectSummary: summaryParts.join(", "),
   source: { kind: "power", name: power.name, detail: (power.type || "Force") + ((Number(power.level) || 0) > 0 ? (" L" + power.level) : " At-Will") }
  });
 }
 return out;
}
function _resolveCheckActionGrants(profile, sess, ctxInfo, grantedActions, existingTriggerIds) {
 const out = [];
 if (ctxInfo.cond?.incapacitated || !Array.isArray(grantedActions) || !grantedActions.length) return out;
 const activeEffNames = new Set(
  (sess.effects || [])
   .filter(ef => ef && ef.active !== false && ef.name)
   .map(ef => normalizeName(ef.name))
 );
 for (const c of [sess.concentration, sess.concentration2]) {
  if (c) activeEffNames.add(normalizeName(c));
 }
 const candidates = [];
 for (const ga of grantedActions) {
  if (!ga || typeof ga !== "object" || !ga.id) continue;
  if (existingTriggerIds.has(ga.id)) continue;
  if (ga.source?.kind === "power" || ga.source?.kind === "activePower") continue;
  const tScope = String(ga.targetScope || "").trim();
  if (tScope === "hostile" || tScope === "none") continue;
  const rawToggle = ga.toggleEffect || ga.grant?.toggleEffect || null;
  const hasResourceOrConc = Boolean(
   ga.cost?.pool || ga.cost?.resourceId || ga.resourceId || ga.grant?.resourceId || ga.linkedRes || rawToggle?.concentration
  );
  if (!hasResourceOrConc) continue;
  const toggleName = String(rawToggle?.name || ga.activeEffect || ga.grant?.activeEffect || "").trim();
  if (!toggleName) continue;
  const tKey = normalizeName(toggleName);
  if (!tKey || activeEffNames.has(tKey)) continue;
  if (!_teCastingPeriodEligible(ga.zone, ctxInfo.activeTe, ctxInfo.canReactNow)) continue;
  const needAmt = Math.max(1, Number(ga.cost?.amount) || 1);
  const canAfford = ga.bypassResources
   ? true
   : (ga.remaining !== null && ga.remaining !== undefined
    ? (ga.remaining >= needAmt || Boolean(ga.usingFallbackCost && ga.fallbackAffordable))
    : Boolean(ga.available || ga.zoneBlocked));
  if (!canAfford) continue;
  candidates.push({ ga, toggleName, tKey });
 }
 if (!candidates.length) return out;
 const simEffects = [
  ...(Array.isArray(sess.effects) ? sess.effects : []),
  ...candidates.map(c => ({ name: c.toggleName, active: true, targetScope: "self", _checkGrantProbe: true }))
 ];
 const simSess = { ...sess, effects: simEffects };
 const simAll = collectCharacterEffects(profile, simSess);
 for (const { ga, toggleName, tKey } of candidates) {
  const projectedEffects = [];
  for (const e of simAll) {
   if (!e || typeof e !== "object") continue;
   const rawWhenAe = e.when?.activeEffect;
   const whenAeMatch = Array.isArray(rawWhenAe)
    ? rawWhenAe.some(v => normalizeName(v) === tKey)
    : normalizeName(rawWhenAe) === tKey;
   if (!whenAeMatch) continue;
   const m = _teMatchCheckEffectEntry(e, ctxInfo, profile, sess, 0, null);
   if (m) projectedEffects.push(m);
  }
  if (!projectedEffects.length) continue;
  const concInfo = powerConcentrationStatus(
   { name: toggleName, concentration: Boolean((ga.toggleEffect || ga.grant?.toggleEffect)?.concentration) },
   profile,
   sess
  );
  const summaryParts = [...new Set(projectedEffects.map(pe => pe.pillLabel).filter(Boolean))];
  out.push({
   id: "checkGrant:" + _slugifyRuleId(ga.id || ga.name),
   grantId: ga.id,
   name: ga.name,
   summary: ga.summary || "",
   zone: ga.zone || "free",
   toggleEffectName: toggleName,
   toggleEffect: (ga.toggleEffect || ga.grant?.toggleEffect) ? { ...(ga.toggleEffect || ga.grant?.toggleEffect) } : null,
   cost: ga.cost || null,
   resourceId: ga.linkedRes?.id || ga.cost?.resourceId || ga.resourceId || ga.grant?.resourceId || null,
   remainingUses: ga.remaining ?? null,
   maxUses: ga.max ?? null,
   canAfford: true,
   requiresConcentration: concInfo.requiresConcentration,
   willReplaceConcentration: concInfo.willReplaceConcentration,
   replacedConcentration: concInfo.replacedConcentration,
   projectedEffects,
   effectSummary: summaryParts.join(", "),
   source: _cloneSource(ga.source, ga.name || "Feature")
  });
 }
 return out;
}
function resolveCheckModalContext(profile, session = null, target = null, opts = {}) {
 if (!profile || typeof profile !== "object") return null;
 const normTarget = _normalizeCheckTarget(target);
 if (!normTarget) return null;
 const sess = (session && typeof session === "object") ? session : {};
 const options = (opts && typeof opts === "object") ? opts : {};
 const kind = normTarget.kind;
 const canonSkill = normTarget.skill;
 const defaultAbility = normTarget.ability;
 const dcNum = (options.dc !== null && options.dc !== undefined && options.dc !== "") ? Number(options.dc) : NaN;
 const dc = Number.isFinite(dcNum) ? dcNum : null;
 const showRouted = options.showRouted === true;
 const cond = conditionState(sess, profile);
 const scores = effectiveScores(profile, sess);
 const prof = _teProficiencyBonus(profile, 0);
 const modOf = ab => (cond)
  ? effectiveModifier(profile, sess, ab, cond)
  : (typeof modifier === "function" ? modifier(scores[ab] ?? 10) : 0);
 const allEff = collectCharacterEffects(profile, sess);
 const skEff = resolveSkillEffects(profile, sess, canonSkill, defaultAbility, cond);
 const validOptsOverride = options.abilityOverride ? _normalizeSaveModalAbility(options.abilityOverride) : "";
 const activeAbility = validOptsOverride || (kind === "skill" ? (skEff.effectiveAbility || defaultAbility) : defaultAbility);
 const abilityOverrides = [];
 if (kind === "skill") {
  const rawOverrides = [];
  const _resolveOverrideAb = abRaw => {
   if (abRaw === "$caAbility") return scholarCriticalAnalysisAbility(profile, sess);
   if (abRaw === "$focusAbility") return monkFocusAbility(profile, sess, true);
   if (abRaw === "$universalForceAbility") {
    const forceCands = ["Wisdom", "Charisma"];
    for (const ce of allEff) {
     if (ce && ce.type === "castingMod" && normalizeName(ce.powerType) === "force" && ce.abilityOverride && scores[ce.abilityOverride] !== undefined && !forceCands.includes(ce.abilityOverride)) {
      forceCands.push(ce.abilityOverride);
     }
    }
    return forceCands.reduce((best, ab) => (modOf(ab) > modOf(best) ? ab : best), forceCands[0]);
   }
   return _normalizeSaveModalAbility(abRaw) || "";
  };
  for (const e of allEff) {
   if (!e || e.type !== "skillAbilityOverride" || normalizeName(e.skill) !== normalizeName(canonSkill) || !e.ability) continue;
   const targetAb = _resolveOverrideAb(e.ability);
   if (!targetAb) continue;
   rawOverrides.push({
    ability: targetAb,
    mode: e.mode || "highest",
    mod: modOf(targetAb),
    isDefault: targetAb === defaultAbility,
    isSelected: targetAb === activeAbility,
    source: e.source?.name || "Effect"
   });
  }
  if (rawOverrides.length || (validOptsOverride && validOptsOverride !== defaultAbility)) {
   const seenOv = new Set();
   abilityOverrides.push({
    ability: defaultAbility,
    mode: "default",
    mod: modOf(defaultAbility),
    isDefault: true,
    isSelected: activeAbility === defaultAbility,
    source: "Default"
   });
   seenOv.add(defaultAbility);
   for (const ov of rawOverrides) {
    if (seenOv.has(ov.ability)) {
     const existing = abilityOverrides.find(x => x.ability === ov.ability);
     if (existing && ov.mode === "replace") existing.mode = "replace";
     continue;
    }
    seenOv.add(ov.ability);
    abilityOverrides.push(ov);
   }
   if (validOptsOverride && !seenOv.has(validOptsOverride)) {
    abilityOverrides.push({
     ability: validOptsOverride,
     mode: "override",
     mod: modOf(validOptsOverride),
     isDefault: false,
     isSelected: true,
     source: "Manual override"
    });
   }
  }
 }
 const baseRank = (kind === "skill")
  ? (Number(effectiveTraining(profile, sess)?.[canonSkill]) || 0)
  : 0;
 const isSentHalfProf = kind === "skill" && !baseRank && Boolean(characterTraits(profile, sess)?.isSentinel);
 const trainingRank = Math.max(baseRank, Number(skEff.profRank) || 0, (skEff.halfProficiency || isSentHalfProf) ? 0.5 : 0);
 const trainingLabel = trainingRank >= 2 ? "Expertise" : trainingRank >= 1 ? "Proficient" : trainingRank >= 0.5 ? "Half Proficient" : "Untrained";
 const trainingBonus = Math.floor(trainingRank * prof);
 const abMod = modOf(activeAbility);
 const skBonus = Number(skEff.bonus) || 0;
 const effMods = activeEffectModifiers(profile, sess);
 const effSkillBonus = kind === "skill" ? (Number(effMods?.skillBonuses?.[canonSkill]) || 0) : 0;
 const effAbBonus = Number(effMods?.abilityCheckBonuses?.[activeAbility]) || 0;
 const manualMod = kind === "skill"
  ? (Number(sess?.statModifiers?.["skill:" + canonSkill]) || 0)
  : (Number(sess?.statModifiers?.["check:" + defaultAbility]) || 0);
 let sbSkillDelta = 0;
 if (kind === "skill" && profile?.isStatblock && profile.statblock?.skills && Number.isFinite(profile.statblock.skills[canonSkill])) {
  const sbBaseCalc = (typeof modifier === "function" ? modifier(profile.scores?.[activeAbility] ?? 10) : 0) + baseRank * (profile.proficiency || 2);
  sbSkillDelta = profile.statblock.skills[canonSkill] - sbBaseCalc;
 }
 const skTw = (kind === "skill")
  ? resolveImportTweakStatDelta(profile, sess, "skill:" + canonSkill)
  : { bonus: 0, override: null, hasActive: false };
 const rawBaseSum = abMod + trainingBonus + skBonus + effSkillBonus + effAbBonus + sbSkillDelta;
 const baseTotal = Math.trunc((skTw.override !== null && skTw.override !== undefined) ? (skTw.override + manualMod) : (rawBaseSum + (skTw.bonus || 0) + manualMod));
 const rawDice = Array.isArray(skEff.bonusDice) ? skEff.bonusDice : [];
 const baseBonusDice = [];
 const baseBonusDieEntries = [];
 for (const d of rawDice) {
  if (!d) continue;
  const dieStr = String(typeof d === "object" ? (d.die || d.dice || "") : d).trim();
  if (!dieStr) continue;
  const normDie = /^[+\-\u2212]/.test(dieStr) ? dieStr : ("+" + dieStr);
  baseBonusDice.push(normDie);
  baseBonusDieEntries.push({ die: normDie, source: (typeof d === "object" && d.source) ? String(d.source) : "Effect" });
 }
 const displayTotal = formatToHitDisplay(baseTotal, baseBonusDice);
 const baseTerms = (skTw.override !== null && skTw.override !== undefined)
  ? [{ label: "Imported override", value: skTw.override, signed: true }]
  : [{ label: activeAbility, value: abMod, signed: true }];
 if (!(skTw.override !== null && skTw.override !== undefined)) {
  if (trainingBonus) baseTerms.push({ label: trainingLabel, value: trainingBonus, signed: true });
  if (skBonus) baseTerms.push({ label: "Effects", value: skBonus, signed: true });
  if (effSkillBonus) baseTerms.push({ label: "Maneuver / Effect", value: effSkillBonus, signed: true });
  if (effAbBonus) baseTerms.push({ label: "Active Effect", value: effAbBonus, signed: true });
  if (sbSkillDelta) baseTerms.push({ label: "Statblock", value: sbSkillDelta, signed: true });
  if (skTw.bonus) baseTerms.push({ label: "Imported tweak", value: skTw.bonus, signed: true });
 }
 if (manualMod) baseTerms.push({ label: "Manual", value: manualMod, signed: true });
 const baseFormula = [
  ...baseTerms.map(t => t.label + " " + _fmtSaveSignedTerm(t.value)),
  ...baseBonusDieEntries.map(e => (e.source ? e.source + " " : "") + e.die)
 ].join(" + ");
 const label = kind === "skill" ? (canonSkill + " (" + activeAbility + ")") : (activeAbility + " Check");
 const canReactNow = (typeof canReact === "function" ? Boolean(canReact(sess, profile)) : !Boolean(cond?.incapacitated))
  && !sess.reactionUsed && !sess.turnEconomy?.reactionUsed && !(sess.playerCombat?.active && sess.playerCombat?.turnEconomy?.reactionUsed);
 const inspCanSpend = Boolean(canSpendInspiration(profile, sess));
 const rawInspCount = (typeof sess.inspiration === "number" && Number.isFinite(sess.inspiration)) ? Math.max(0, Math.floor(sess.inspiration)) : (sess.inspiration === true ? 1 : 0);
 const inspiration = { available: inspCanSpend, count: inspCanSpend ? Math.max(1, rawInspCount) : 0, canSpend: inspCanSpend };
 const normSkill = normalizeName(canonSkill);
 const normActiveAb = normalizeName(activeAbility);
 const normDefaultAb = normalizeName(defaultAbility);
 const matchesAbilityList = abs => {
  if (!abs || abs === "all") return true;
  if (Array.isArray(abs)) return !abs.length || abs.some(a => { const na = normalizeName(a); return na === "all" || na === normActiveAb || na === normDefaultAb; });
  const na = normalizeName(abs);
  return !na || na === "all" || na === normActiveAb || na === normDefaultAb;
 };
 const _evalRollFloorExpr = rawMin => {
  if (Number.isFinite(rawMin) && rawMin > 0) return { val: Math.trunc(rawMin), isScoreExpr: false };
  const s = String(rawMin || "").trim().toLowerCase();
  if (!s) return { val: NaN, isScoreExpr: false };
  const lvl = Number(profile.level) || 1;
  if (s === "level") return { val: lvl, isScoreExpr: false };
  if (s === "ceil(level/2)") return { val: Math.ceil(lvl / 2), isScoreExpr: false };
  if (s === "floor(level/2)") return { val: Math.floor(lvl / 2), isScoreExpr: false };
  if (s === "prof" || s === "pb") return { val: prof, isScoreExpr: false };
  const scMatch = s.match(/^(\w+)\s+score$/i);
  if (scMatch) {
   const mAb = _normalizeSaveModalAbility(scMatch[1]);
   if (mAb) return { val: Number(scores[mAb] ?? 10) || 10, isScoreExpr: true };
  }
  const n = Number(s);
  return { val: (Number.isFinite(n) && n > 0) ? Math.trunc(n) : NaN, isScoreExpr: false };
 };
 const checkMods = [], rollFloors = [], rerollRules = [];
 const seenCM = new Set(), seenRF = new Set(), seenRR = new Set();
 const pushReroll = (rr, parentEff, srcObj, fallbackName) => {
  if (!rr || (rr.scope !== "skill" && rr.scope !== "check" && rr.scope !== "d20")) return;
  if (Array.isArray(rr.abilities) && rr.abilities.length && !matchesAbilityList(rr.abilities)) return;
  if (Array.isArray(rr.skills) && rr.skills.length) {
   if (kind !== "skill" || !rr.skills.some(s => normalizeName(s) === normSkill)) return;
  }
  const condTxt = rr.condition ? _interp(rr.condition, profile, sess, _effectInterpOpts(parentEff)).trim() : "";
  const featureName = rr.featureName || rr.traitName || fallbackName;
  const k = (rr.trigger || "") + "|" + (rr.rerollKind || "") + "|" + normalizeName(condTxt) + "|" + normalizeName(featureName);
  if (seenRR.has(k)) return;
  seenRR.add(k);
  rerollRules.push({
   id: "rerollRule:" + _slugifyRuleId(featureName) + ":" + rerollRules.length,
   trigger: rr.trigger || "",
   condition: condTxt,
   mustUseNew: Boolean(rr.mustUseNew),
   rerollKind: rr.rerollKind || "",
   cadence: rr.cadence || "",
   limit: rr.limit || "",
   pillLabel: formatRerollRuleLabel(rr, profile, sess),
   featureName,
   source: srcObj
  });
 };
 for (const e of allEff) {
  if (!e || typeof e !== "object") continue;
  const srcLabel = e.source?.name || "Effect";
  const srcObj = _cloneSource(e.source, srcLabel);
  if (e.type === "conditionalCheckMod") {
   const matchesAll = e.skills === "all";
   const matchesSkill = kind === "skill" && Array.isArray(e.skills) && e.skills.some(s => normalizeName(s) === normSkill);
   const matchesSingleAb = !e.skills && e.ability && (normalizeName(e.ability) === normActiveAb || normalizeName(e.ability) === normDefaultAb);
   const matchesMultiAb = !e.skills && Array.isArray(e.abilities) && e.abilities.some(a => normalizeName(a) === normActiveAb || normalizeName(a) === normDefaultAb);
   if (!matchesAll && !matchesSkill && !matchesSingleAb && !matchesMultiAb) continue;
   const isCond = Boolean(e.condition || e.scaledCondition);
   if (!isCond && (e.mode === "bonus" || e.mode === "die")) continue;
   if (e.mode === "die" && (e.source?.kind === "activePower" || Boolean(e.when?.activeEffect))) continue;
   const scaledRaw = _resolveEffectCastValue(e, profile);
   const scaledNum = scaledRaw !== null ? Number(scaledRaw) : NaN;
   let sizeBonusNum = NaN;
   if (e.bonusBySize && typeof e.bonusBySize === "object") {
    const rawSz = String(profile?.statblock?.size || profile?.size || sess?.size || "Medium").trim().toLowerCase();
    const hit = Object.entries(e.bonusBySize).find(([k, v]) => String(k).trim().toLowerCase() === rawSz && Number.isFinite(Number(v)));
    if (hit) sizeBonusNum = Number(hit[1]);
   }
   let val = Number.isFinite(scaledNum) ? scaledNum : (Number.isFinite(sizeBonusNum) ? sizeBonusNum : (Number.isFinite(e.value) ? e.value : null));
   const fName = e.valueFormula || e.bonusFormula || "";
   if (e.mode === "bonus" && fName) {
    if (fName === "halfForceMod") val = Math.max(1, Math.floor(Math.max(modOf("Wisdom"), modOf("Charisma")) / 2));
    else if (fName === "wisChaMod") val = Math.max(1, modOf("Wisdom"), modOf("Charisma"));
    else if (fName === "strMod") val = modOf("Strength");
    else if (fName === "caMod") {
     const caAb = scholarCriticalAnalysisAbility(profile, sess);
     val = Math.max(1, modOf(caAb));
    } else if (fName === "halfCaMod") {
     const caAb = scholarCriticalAnalysisAbility(profile, sess);
     val = Math.max(1, Math.floor(Math.max(1, modOf(caAb)) / 2));
    }
   }
   let die = "";
   if (e.mode === "die") {
    const rawD = scaledRaw || (e.value ? String(e.value) : "");
    let sd = rawD ? resolveScaledDieValue(rawD, e.scaling, e.source, profile) : "";
    if (sd && sd.includes("{supDie}")) {
     sd = sd.replaceAll("{supDie}", superiorityStats(profile, sess)?.size || "d4");
    }
    die = sd ? _interp(sd, profile, sess, _effectInterpOpts(e)).trim() : "";
    val = null;
   }
   let condTxt = "";
   if (e.condition || e.scaledCondition) {
    const ch = sess?.combatOptionChoices?.[srcLabel]?.[0] || "chosen-type";
    condTxt = _resolveEffectCastText(e, "scaledCondition", "condition", profile, sess, null, true).replaceAll("{choice}", ch);
    if (condTxt.includes("{supDie}")) {
     condTxt = condTxt.replaceAll("{supDie}", superiorityStats(profile, sess)?.size || "d4");
    }
    condTxt = _interp(condTxt, profile, sess, _effectInterpOpts(e)).trim();
   }
   const mode = e.mode || "note";
   const tone = mode === "disadvantage" ? "danger" : (mode === "advantage" || mode === "noDisadvantage" ? "accent" : "gold");
   const pillLabel = mode === "advantage" ? "Advantage"
    : mode === "disadvantage" ? "Disadvantage"
    : mode === "noDisadvantage" ? "No disadvantage"
    : mode === "expertise" ? "Expertise"
    : mode === "note" ? srcLabel
    : (die ? (/^[+\-\u2212]/.test(die) ? die : ("+" + die)) : (Number.isFinite(val) ? _fmtSaveSignedTerm(val) : srcLabel));
   const k = mode + "|" + String(val ?? "") + "|" + die + "|" + fName + "|" + normalizeName(condTxt) + "|" + normalizeName(srcLabel);
   if (seenCM.has(k)) continue;
   seenCM.add(k);
   checkMods.push({
    id: "checkMod:" + _slugifyRuleId(srcLabel) + ":" + checkMods.length,
    mode,
    value: Number.isFinite(val) ? val : null,
    die,
    formula: fName,
    condition: condTxt,
    skills: Array.isArray(e.skills) ? e.skills.slice() : (e.skills || null),
    ability: e.ability || null,
    pillLabel,
    tone,
    source: srcObj,
    isUnconditional: !isCond
   });
  } else if (e.type === "rollFloor") {
   const scopeStr = String(e.scope || "").trim();
   const abCheckScope = scopeStr.match(/^(\w+)\s+check$/i);
   let matched = false;
   let isTotalFloor = false;
   let floorAbilities = "all";
   if (scopeStr === "skill" || scopeStr === "d20" || scopeStr === "check") {
    if (e.ability && normalizeName(e.ability) !== normActiveAb && normalizeName(e.ability) !== normDefaultAb) continue;
    if (Array.isArray(e.abilities) && e.abilities.length && !matchesAbilityList(e.abilities)) continue;
    if (Array.isArray(e.skills) && e.skills.length && (kind !== "skill" || !e.skills.some(s => normalizeName(s) === normSkill))) continue;
    if (e.filter && (kind !== "skill" || normalizeName(e.filter) !== normSkill)) continue;
    if (e.requiresProficiency && trainingRank < 1) continue;
    matched = true;
    floorAbilities = Array.isArray(e.abilities) ? e.abilities.slice() : (e.ability ? [e.ability] : "all");
   } else if (abCheckScope) {
    const scAb = _normalizeSaveModalAbility(abCheckScope[1]);
    if (!scAb || (scAb !== activeAbility && scAb !== defaultAbility)) continue;
    matched = true;
    isTotalFloor = true;
    floorAbilities = [scAb];
   }
   if (!matched) continue;
   const evalRes = _evalRollFloorExpr(e.minRoll);
   if (!Number.isFinite(evalRes.val) || evalRes.val <= 0) continue;
   if (evalRes.isScoreExpr) isTotalFloor = true;
   const condTxt = e.condition ? _interp(e.condition, profile, sess, _effectInterpOpts(e)).trim() : "";
   const pillLabel = (isTotalFloor ? "Min total " : "Min d20 ") + evalRes.val;
   const k = scopeStr + "|" + evalRes.val + "|" + (isTotalFloor ? "1" : "0") + "|" + normalizeName(condTxt) + "|" + normalizeName(srcLabel);
   if (seenRF.has(k)) continue;
   seenRF.add(k);
   rollFloors.push({
    id: "rollFloor:" + _slugifyRuleId(srcLabel) + ":" + rollFloors.length,
    minRoll: evalRes.val,
    rawMinRoll: e.minRoll,
    isTotalFloor,
    condition: condTxt,
    skills: Array.isArray(e.skills) ? e.skills.slice() : (e.filter ? [e.filter] : null),
    abilities: floorAbilities,
    pillLabel,
    source: srcObj
   });
  } else if (e.type === "rerollRule") {
   pushReroll(e, e, srcObj, srcLabel);
  } else if (e.type === "actionGrant" && Array.isArray(e.effects)) {
   for (const ne of e.effects) if (ne?.type === "rerollRule") pushReroll(ne, e, srcObj, e.name || srcLabel);
  }
 }
 const preRollTriggers = [], postRollTriggers = [], reactionTriggers = [];
 const mathKeys = ["bonusDie", "bonusFlat", "bonusAbility", "swapAbility", "grantAdvantage", "grantDisadvantage", "modifierMode", "value", "ability", "die"];
 const grantedActionsList = resolveGrantedActions(profile, sess);
 for (const ga of grantedActionsList) {
  if (!ga || typeof ga !== "object") continue;
  const evs = Array.isArray(ga.triggerEvents) ? ga.triggerEvents : [];
  const hasOnCheck = evs.includes("onCheck");
  const hasOnFail = evs.includes("onFailedCheck");
  if ((!hasOnCheck && !hasOnFail) || ga.targetScope === "allies" || ga.targetScope === "hostile" || ga.triggerActor === "hostile" || ga.triggerActor === "ally") continue;
  if (ga.triggerScope) {
   const ns = String(ga.triggerScope).trim();
   const nsLow = ns.toLowerCase();
   if (nsLow === "nonproficient") {
    if (trainingRank >= 1) continue;
   } else {
    const scopeAb = _normalizeSaveModalAbility(ns);
    if (scopeAb) {
     if (scopeAb !== activeAbility && scopeAb !== defaultAbility) continue;
    } else if (typeof skills === "object" && skills && Object.keys(skills).some(sk => normalizeName(sk) === normalizeName(ns))) {
     if (kind !== "skill" || normalizeName(ns) !== normSkill) continue;
    }
   }
  }
  const needAmt = Math.max(1, Number(ga.cost?.amount) || 1);
  const canAfford = ga.bypassResources ? true : (ga.remaining !== null && ga.remaining !== undefined ? (ga.remaining >= needAmt || Boolean(ga.usingFallbackCost && ga.fallbackAffordable)) : Boolean(ga.available || ga.zoneBlocked));
  const baseT = {
   id: ga.id,
   name: ga.name,
   summary: ga.summary,
   triggerEvent: ga.triggerEvent,
   triggerEvents: evs.slice(),
   triggerScope: ga.triggerScope,
   triggerChoices: ga.triggerChoices || null,
   cost: ga.cost,
   resourceId: ga.linkedRes?.id || ga.cost?.resourceId || null,
   remainingUses: ga.remaining,
   maxUses: ga.max,
   canAfford,
   reactionModifierKind: ga.reactionModifierKind || null,
   routedToCheckModal: Boolean(ga.routedToCheckModal),
   source: ga.source
  };
  for (const mk of mathKeys) if (ga[mk] !== null && ga[mk] !== undefined && ga[mk] !== false) baseT[mk] = ga[mk];
  if (ga.zone === "reaction") {
   reactionTriggers.push({ ...baseT, zone: "reaction", requiresReaction: true, canReact: canReactNow, isPreRoll: hasOnCheck });
  } else if (ga.zone === "free") {
   const fe = { ...baseT, zone: "free", requiresReaction: false };
   if (hasOnCheck) preRollTriggers.push(fe);
   if (hasOnFail) postRollTriggers.push({ ...fe });
  }
 }
 const _pcm = new Set();
 for (const trig of [...preRollTriggers, ...postRollTriggers, ...reactionTriggers]) {
  const hasMath = Boolean(
   trig.bonusDie || trig.die || Number.isFinite(trig.bonusFlat) ||
   trig.bonusAbility || trig.swapAbility || trig.grantAdvantage ||
   trig.grantDisadvantage || trig.modifierMode
  );
  const hasActionCost = Boolean(
   trig.requiresReaction || trig.zone === "reaction" || trig.resourceId ||
   trig.cost?.resourceId || trig.cost?.pool || Number(trig.cost?.amount) > 0
  );
  if (!hasMath || !hasActionCost) continue;
  const key = normalizeName(trig.source?.name || trig.name || "");
  if (key) _pcm.add(key);
 }
 const cmOut = _pcm.size ? checkMods.filter(m => !_pcm.has(normalizeName(m.source?.name || ""))) : checkMods;
 const contextualNotes = [];
 for (const cn of resolveContextualNotes(profile, sess, "skills")) {
  if (!cn || typeof cn !== "object") continue;
  if (Array.isArray(cn.skills) && cn.skills.length) {
   if (kind !== "skill" || !cn.skills.some(s => normalizeName(s) === normSkill)) continue;
  }
  if (cn.abilities && !matchesAbilityList(cn.abilities)) continue;
  if (cn.ability) {
   const na = _normalizeSaveModalAbility(cn.ability);
   if (na && na !== activeAbility && na !== defaultAbility) continue;
  }
  if (!showRouted && cn.handledBy === "checkModal") continue;
  contextualNotes.push({
   id: "checkNote:" + _slugifyRuleId(cn.title || cn.source) + ":" + contextualNotes.length,
   title: cn.title,
   text: cn.text,
   pillLabel: cn.pillLabel || "",
   tone: cn.pillTone || "",
   skills: Array.isArray(cn.skills) ? cn.skills.slice() : null,
   abilities: Array.isArray(cn.abilities) ? cn.abilities.slice() : (cn.ability ? [cn.ability] : "all"),
   handledBy: cn.handledBy || "",
   source: _cloneSource(cn.sourceObj, cn.source)
  });
 }
 const activeTe = (options.turnEconomy && typeof options.turnEconomy === "object")
  ? options.turnEconomy
  : (sess.playerCombat?.active && sess.playerCombat?.turnEconomy && typeof sess.playerCombat.turnEconomy === "object"
   ? sess.playerCombat.turnEconomy
   : (sess.turnEconomy && typeof sess.turnEconomy === "object" ? sess.turnEconomy : null));
 const checkCtxInfo = { kind, canonSkill, normSkill, activeAbility, defaultAbility, normActiveAb, normDefaultAb, trainingRank, prof, cond, canReactNow, activeTe, modOf };
 const existingTriggerIds = new Set([...preRollTriggers, ...postRollTriggers, ...reactionTriggers].map(t => t?.id).filter(Boolean));
 const castablePowers = _resolveCheckCastablePowers(profile, sess, checkCtxInfo, allEff);
 const checkActionGrants = _resolveCheckActionGrants(profile, sess, checkCtxInfo, grantedActionsList, existingTriggerIds);
 return {
  kind,
  skill: canonSkill,
  ability: activeAbility,
  defaultAbility,
  abilityShort: activeAbility.slice(0, 3).toUpperCase(),
  label,
  trainingRank,
  trainingLabel,
  baseTotal,
  baseTerms,
  baseBonusDice,
  baseBonusDieEntries,
  displayTotal,
  baseFormula,
  manualMod,
  dc,
  canReact: canReactNow,
  inspiration,
  abilityOverrides,
  checkMods: cmOut,
  rollFloors,
  rerollRules,
  preRollTriggers,
  postRollTriggers,
  reactionTriggers,
  castablePowers,
  checkActionGrants,
  contextualNotes
 };
}
function projectCheckRollMath(profile, session = null, target = null, opts = {}) {
 const ctx = typeof resolveCheckModalContext === "function" ? resolveCheckModalContext(profile, session, target, opts) : null;
 if (!ctx) return null;
 const sess = (session && typeof session === "object") ? session : {}, options = (opts && typeof opts === "object") ? opts : {};
 const cond = conditionState(sess, profile);
 const armor = armorStats(profile, sess);
 const prof = _teProficiencyBonus(profile, 0);
 const cm = checkMode(profile, sess, ctx.ability, ctx.skill || "", armor);
 const toSet = v => new Set(v instanceof Set ? v : (Array.isArray(v) ? v : []).filter(Boolean).map(String));
 const selCM = new Set([...toSet(options.selectedCheckModIds), ...toSet(options.includedCheckModIds), ...toSet(options.activeCheckModIds)]);
 const selTR = toSet(options.selectedPreRollTriggerIds);
 const selCPMap = new Map();
 const _regSelCP = item => {
  if (!item) return;
  if (typeof item === "string") { const k = item.trim(); if (k) selCPMap.set(k, { choice: "", castLevel: null }); }
  else if (typeof item === "object") {
   const k = String(item.id || item.name || "").trim();
   if (k) selCPMap.set(k, { choice: String(item.choice || "").trim(), castLevel: Number.isFinite(Number(item.castLevel)) ? Number(item.castLevel) : null });
  }
 };
 for (const x of (Array.isArray(options.selectedCastablePowerIds) ? options.selectedCastablePowerIds : (options.selectedCastablePowerIds instanceof Set ? [...options.selectedCastablePowerIds] : []))) _regSelCP(x);
 for (const x of (Array.isArray(options.selectedCastablePowers) ? options.selectedCastablePowers : [])) _regSelCP(x);
 const selCG = new Set([...toSet(options.selectedCheckGrantIds), ...toSet(options.selectedCheckActionGrantIds)]);
 const optInt = v => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))) ? Math.trunc(Number(v)) : null;
 const sitFlat = optInt(options.situationalMod) ?? optInt(options.extraBonus) ?? optInt(options.manualMod) ?? 0;
 const advSources = [], disSources = [];
 const pushU = (a, raw) => { if (!raw) return; for (const p of (Array.isArray(raw) ? raw : String(raw).split(/,\s*/))) { const c = String(p || "").trim(); if (c && !a.includes(c)) a.push(c); } };
 pushU(advSources, cm?.advantage); pushU(disSources, cm?.disadvantage);
 const diceEnts = (ctx.baseBonusDieEntries.length ? ctx.baseBonusDieEntries : ctx.baseBonusDice).map(d => _parseSaveDie(d, d?.source || "Effect")).filter(d => d && !_isCrbSource(d.source));
 const crbRes = resolveConsumableRollBonuses(profile, sess, { domain: "check" });
 const checkMods = _filterOutCrbMods(ctx.checkMods, crbRes.eligible);
 let noDis = Boolean(cm?.noDisadvantage), modDelta = 0, trigDelta = 0, expertiseApplied = false;
 const appliedCheckMods = [], appliedPreRollTriggers = [], extraTerms = [];
 for (const m of checkMods) {
  if (!selCM.has(m.id) && !(m.mode === "noDisadvantage" && m.isUnconditional)) continue;
  appliedCheckMods.push(m);
  const lbl = m.source?.name || m.pillLabel || "Modifier";
  if (m.mode === "advantage") pushU(advSources, lbl);
  else if (m.mode === "disadvantage") pushU(disSources, lbl);
  else if (m.mode === "noDisadvantage") noDis = true;
  else if (m.mode === "bonus" && Number.isFinite(m.value) && m.value) { modDelta += Math.trunc(m.value); extraTerms.push({ label: lbl, value: Math.trunc(m.value), signed: true, source: m.source || null }); }
  else if (m.mode === "die" && m.die) { const p = _parseSaveDie(m.die, lbl); if (p) diceEnts.push(p); }
  else if (m.mode === "expertise" && !expertiseApplied && ctx.trainingRank < 2) {
   const expDelta = Math.floor(2 * prof) - Math.floor(ctx.trainingRank * prof);
   if (expDelta > 0) {
    modDelta += expDelta;
    extraTerms.push({ label: "Expertise (" + lbl + ")", value: expDelta, signed: true, source: m.source || null });
    expertiseApplied = true;
   }
  }
 }
 const seenT = new Set();
 for (const t of [...ctx.preRollTriggers, ...ctx.postRollTriggers, ...ctx.reactionTriggers]) {
  if (!t?.id || seenT.has(t.id) || !selTR.has(t.id)) continue; seenT.add(t.id);
  appliedPreRollTriggers.push(t);
  const lbl = t.name || t.source?.name || "Trigger";
  const dcDie = t.bonusDie || t.die || (t.modifierMode === "die" ? t.value : "");
  if (dcDie) { const p = _parseSaveDie(dcDie, lbl); if (p) diceEnts.push(p); }
  const fc = Number.isFinite(t.bonusFlat) ? t.bonusFlat : (t.modifierMode === "bonus" && Number.isFinite(Number(t.value)) ? Number(t.value) : null);
  if (Number.isFinite(fc) && fc) { trigDelta += Math.trunc(fc); extraTerms.push({ label: lbl, value: Math.trunc(fc), signed: true, source: t.source || null }); }
  const aa = _normalizeSaveModalAbility(t.bonusAbility || (t.modifierMode === "abilityAdd" ? t.ability : ""));
  if (aa) {
   const v = effectiveModifier(profile, sess, aa, cond);
   if (v) { trigDelta += v; extraTerms.push({ label: aa + " (" + lbl + ")", value: v, signed: true, source: t.source || null }); }
  }
  if (t.grantAdvantage || t.modifierMode === "advantage") pushU(advSources, lbl);
  if (t.grantDisadvantage || t.modifierMode === "disadvantage") pushU(disSources, lbl);
 }
 const appliedCastablePowers = [], appliedCheckGrants = [];
 const _applyProjectedEffectList = (effList, lbl, srcObj, chosenChoice, castLevelOverride) => {
  const choiceLow = String(chosenChoice || "").trim().toLowerCase();
  for (const pe of (effList || [])) {
   if (!pe) continue;
   if (pe.choicePrefix) {
    if (!choiceLow || !choiceLow.startsWith(pe.choicePrefix.toLowerCase())) continue;
   } else if (pe.choiceOption && choiceLow && normalizeName(pe.choiceOption) !== normalizeName(chosenChoice)) {
    continue;
   }
   if (pe.mode === "advantage") pushU(advSources, lbl);
   else if (pe.mode === "noDisadvantage") noDis = true;
   else if (pe.mode === "bonus" && Number.isFinite(pe.value) && pe.value) {
    modDelta += Math.trunc(pe.value);
    extraTerms.push({ label: lbl, value: Math.trunc(pe.value), signed: true, source: srcObj || null });
   } else if (pe.mode === "die") {
    let dieStr = pe.die || "";
    if (castLevelOverride !== null && pe.castScaling) {
     const sv = resolveCastScalingValues(pe.castScaling, castLevelOverride, profile);
     if (sv?.die) dieStr = String(sv.die).trim();
    }
    if (dieStr) { const p = _parseSaveDie(dieStr, lbl); if (p) diceEnts.push(p); }
   } else if (pe.mode === "expertise" && !expertiseApplied && ctx.trainingRank < 2) {
    const expDelta = Math.floor(2 * prof) - Math.floor(ctx.trainingRank * prof);
    if (expDelta > 0) {
     modDelta += expDelta;
     extraTerms.push({ label: "Expertise (" + lbl + ")", value: expDelta, signed: true, source: srcObj || null });
     expertiseApplied = true;
    }
   }
  }
 };
 for (const cp of (ctx.castablePowers || [])) {
  if (!cp) continue;
  const spec = selCPMap.get(cp.id) || selCPMap.get(cp.name) || null;
  if (!spec) continue;
  const effChoice = spec.choice || cp.defaultChoice || "";
  const effCastLevel = spec.castLevel !== null ? spec.castLevel : cp.castLevel;
  appliedCastablePowers.push({ ...cp, selectedChoice: effChoice, selectedCastLevel: effCastLevel });
  _applyProjectedEffectList(cp.projectedEffects, cp.name, cp.source, effChoice, effCastLevel);
 }
 for (const cg of (ctx.checkActionGrants || [])) {
  if (!cg || (!selCG.has(cg.id) && !selCG.has(cg.grantId))) continue;
  appliedCheckGrants.push(cg);
  _applyProjectedEffectList(cg.projectedEffects, cg.name, cg.source, "", null);
 }
 const selCrb = toSet(options.selectedConsumableBonusIds);
 const appliedCrbItems = [];
 const seenCrbIds = new Set();
 for (const it of (Array.isArray(options.committedConsumableBonuses) ? options.committedConsumableBonuses : [])) {
  if (!it || !it.id || seenCrbIds.has(String(it.id))) continue;
  seenCrbIds.add(String(it.id));
  appliedCrbItems.push(it);
 }
 for (const it of crbRes.eligible) {
  if (!it?.id || seenCrbIds.has(String(it.id)) || !selCrb.has(String(it.id))) continue;
  seenCrbIds.add(String(it.id));
  appliedCrbItems.push(it);
 }
 if (appliedCrbItems.length) {
  const crbMath = computeSelectedConsumableRollBonuses(appliedCrbItems);
  if (crbMath.flatBonus) {
   modDelta += crbMath.flatBonus;
   for (const it of appliedCrbItems) {
    if (!it.dieFormula && Number.isFinite(Number(it.flatBonus)) && Number(it.flatBonus) !== 0) {
     extraTerms.push({ label: it.label || it.effectName, value: Math.trunc(Number(it.flatBonus)), signed: true, source: it.source || null });
    }
   }
  }
  for (const it of appliedCrbItems) {
   if (it.dieFormula) {
    const p = _parseSaveDie(it.dieFormula, it.label || it.effectName);
    if (p) diceEnts.push(p);
   }
  }
 }
 const rawED = options.extraDice ?? options.situationalDice ?? [];
 for (const d of (Array.isArray(rawED) ? rawED : (rawED ? [rawED] : []))) { const p = _parseSaveDie(d, "Situational"); if (p) diceEnts.push(p); }
 const inspirationAvailable = Boolean(ctx.inspiration?.available), useInspiration = Boolean(options.useInspiration && (inspirationAvailable || sess.inspiration === true));
 if (useInspiration) pushU(advSources, "Inspiration");
 for (const src of (options.extraAdvSources || [])) pushU(advSources, src);
 for (const src of (options.extraDisSources || [])) pushU(disSources, src);
 for (const et of (options.extraTerms || [])) {
  const v = Math.trunc(Number(et?.value) || 0);
  if (v) { modDelta += v; extraTerms.push({ label: String(et.label || "Bonus"), value: v, signed: et.signed !== false, source: et.source || null }); }
 }
 if (noDis) disSources.length = 0;
 let cancelledByBoth = Boolean(advSources.length && disSources.length);
 let rollMode = cancelledByBoth ? "normal" : (advSources.length ? "advantage" : (disSources.length ? "disadvantage" : "normal"));
 const ov = String(options.rollModeOverride || options.rollMode || "").trim().toLowerCase();
 if (ov === "normal" || ov === "advantage" || ov === "disadvantage") { rollMode = ov; if (ov !== "normal") cancelledByBoth = false; }
 const projectedFlatTotal = Math.trunc(ctx.baseTotal + modDelta + trigDelta + sitFlat);
 const bonusDice = diceEnts.map(d => d.die);
 const totalDisplay = formatToHitDisplay(projectedFlatTotal, bonusDice);
 const formulaTerms = [...(Array.isArray(ctx.baseTerms) ? ctx.baseTerms.map(t => ({ ...t })) : []), ...extraTerms];
 if (sitFlat) formulaTerms.push({ label: "Situational", value: sitFlat, signed: true });
 for (const bd of diceEnts) formulaTerms.push({ label: bd.source || bd.unsignedDie, value: bd.die });
 const formulaRule = ctx.label;
 const formulaEq = formulaTerms.map((t, i) => {
  const rs = typeof t.value === "number" ? _fmtSaveSignedTerm(t.value) : String(t.value || "").trim(), neg = rs[0] === "-" || rs[0] === "\u2212", av = rs.replace(/^[+\u2212-]\s*/, "");
  if (i === 0) { const lead = (neg ? "\u2212" : "+") + av; return t.label ? (t.label + " (" + lead + ")") : lead; }
  return (neg ? " \u2212 " : " + ") + (t.label ? (t.label + " (" + av + ")") : av);
 }).join("") + " = " + totalDisplay;
 const formulaSpec = { rule: formulaRule, terms: formulaTerms, equation: formulaEq, total: totalDisplay };
 const effectiveDc = (Number.isFinite(ctx.dc) && ctx.dc > 0) ? Math.trunc(ctx.dc) : null;
 let needOnD20 = null, needOnD20Range = null, needLabel = "";
 if (effectiveDc !== null) {
  needOnD20 = effectiveDc - projectedFlatTotal;
  let dMin = 0, dMax = 0, hasD = false;
  for (const bd of diceEnts) if (bd.count > 0 && bd.size > 0) { hasD = true; if (bd.neg) { dMin -= bd.count * bd.size; dMax -= bd.count; } else { dMin += bd.count; dMax += bd.count * bd.size; } }
  const lo = hasD ? (effectiveDc - (projectedFlatTotal + dMax)) : needOnD20, hi = hasD ? (effectiveDc - (projectedFlatTotal + dMin)) : needOnD20;
  needOnD20Range = { min: lo, max: hi };
  if (hi <= 1) needLabel = "Auto-succeeds (DC met)";
  else if (lo > 20) needLabel = "Impossible (needs " + lo + "+)";
  else { const cLo = Math.max(1, lo), cHi = Math.min(20, hi); needLabel = cLo === cHi ? ("Needs " + cLo + "+ on d20") : ("Needs " + cLo + "\u2013" + cHi + "+ on d20"); }
 }
 let activeRollFloor = null;
 let _activeFloorEffTotal = -Infinity;
 for (const rf of ctx.rollFloors) {
  if (rf.condition || !Number.isFinite(rf.minRoll)) continue;
  const effMin = rf.isTotalFloor ? rf.minRoll : (rf.minRoll + projectedFlatTotal);
  if (!activeRollFloor || effMin > _activeFloorEffTotal) {
   activeRollFloor = rf;
   _activeFloorEffTotal = effMin;
  }
 }
 const hasPreRollReaction = ctx.reactionTriggers.some(t => (t.isPreRoll || t.triggerEvent === "onCheck" || (Array.isArray(t.triggerEvents) && t.triggerEvents.includes("onCheck"))) && t.canAfford && t.canReact);
 const filteredCtx = checkMods.length === (ctx.checkMods || []).length ? ctx : { ...ctx, checkMods };
 const autoSkipPrepare = !(
  inspirationAvailable ||
  checkMods.some(m => !m.isUnconditional || m.mode === "expertise") ||
  ctx.preRollTriggers.some(t => t.canAfford) ||
  hasPreRollReaction ||
  crbRes.eligible.length > 0 ||
  (ctx.castablePowers && ctx.castablePowers.length > 0) ||
  (ctx.checkActionGrants && ctx.checkActionGrants.length > 0) ||
  ctx.abilityOverrides.length > 1
 );
 return { ctx: filteredCtx, context: filteredCtx, kind: ctx.kind, skill: ctx.skill, ability: ctx.ability, baseTotal: ctx.baseTotal, baseBonusDice: ctx.baseBonusDice, projectedFlatTotal, bonusDice, totalDisplay, formulaRule, formulaTerms, formulaEq, formulaSpec, rollMode, advSources, disSources, cancelledByBoth, effectiveDc, needOnD20, needOnD20Range, needLabel, inspirationAvailable, useInspiration, appliedCheckMods, appliedPreRollTriggers, consumableRollBonuses: crbRes.eligible, appliedConsumableRollBonuses: appliedCrbItems, castablePowers: ctx.castablePowers || [], checkActionGrants: ctx.checkActionGrants || [], appliedCastablePowers, appliedCheckGrants, rollFloors: ctx.rollFloors, activeRollFloor, rerollRules: ctx.rerollRules, autoSkipPrepare };
}

function _classifyWeaponAttackPowerRollPhase(r, idx) {
  if (!r || typeof r !== "object") return "secondary";
  const p = String(r.phase || "").trim();
  if (p === "onHit" || p === "secondary") return p;
  if (r.kind === "reduction") return "secondary";
  if (r.trigger) return "secondary";
  return idx > 0 ? "secondary" : "onHit";
}

function _wapNormalizeDamageType(rawType, fallbackType) {
  const clean = String(rawType || "").trim().toLowerCase();
  if (!clean || clean === "weapon") {
    return String(fallbackType || "").trim().toLowerCase() || "kinetic";
  }
  return clean;
}

function _wapFormatToHit(toHit, attackBonusDice) {
  if (!Number.isFinite(Number(toHit))) return "";
  const n = Math.trunc(Number(toHit));
      return formatToHitDisplay(n, Array.isArray(attackBonusDice) ? attackBonusDice : []);
}

function _wapFormatGrouped(components) {
  const list = Array.isArray(components) ? components.filter(Boolean) : [];
  if (!list.length) return "";
      return formatGroupedDamageNotation(list, { includeType: true });
}

function _wapExtractStatblockHitsDamageComponents(atk) {
  const comps = [];
  const hits = Array.isArray(atk?.hits) ? atk.hits : (Array.isArray(atk?.damage) ? atk.damage : []);
  for (const h of hits) {
    if (!h || typeof h !== "object") continue;
    const count = Math.max(0, Math.trunc(Number(h.diceCount ?? h.dice ?? h.count) || 0));
    const die = Math.max(0, Math.trunc(Number(h.dieSize ?? h.die) || 0));
    const bonus = Math.trunc(Number(h.flat ?? h.bonus ?? h.mod) || 0);
    const terms = (count > 0 && die > 0) ? [{ count, die }] : [];
    if (!terms.length && bonus === 0) continue;
    comps.push({
      terms,
      bonus,
      damageType: String(h.damageType || h.type || "").trim().toLowerCase(),
      minRollPerDie: 0,
      doublesOnCrit: true,
      sourceKind: "weapon"
    });
  }
  return comps;
}

function _wapBuildPcWeaponDamageComponents(stats) {
  const comps = [];
  if (!stats || typeof stats !== "object") return comps;
  const dt = String(stats.type || stats.damageType || "kinetic").trim().toLowerCase();
  const count = Math.max(0, Math.trunc(Number(stats.dice) || 0));
  const die = Math.max(0, Math.trunc(Number(stats.die) || 0));
  const hasDice = count > 0 && die > 0;
  const bonus = hasDice
    ? Math.trunc(Number(stats.bonus) || 0)
    : Math.trunc(Number(stats.flat ?? stats.bonus) || 0);
  const terms = hasDice ? [{ count, die }] : [];
  if (terms.length || bonus !== 0) {
    comps.push({
      terms,
      bonus,
      damageType: dt,
      minRollPerDie: (!stats.minRollCondition && Number(stats.minRollPerDie) > 0) ? Math.trunc(Number(stats.minRollPerDie)) : 0,
      doublesOnCrit: true,
      sourceKind: "weapon"
    });
  }
  if (Array.isArray(stats.headlineExtraDice)) {
    for (const ex of stats.headlineExtraDice) {
      if (!ex || typeof ex !== "object") continue;
      const ec = Math.max(0, Math.trunc(Number(ex.dice ?? ex.count) || 0));
      const ed = Math.max(0, Math.trunc(Number(ex.die ?? ex.dieSize) || 0));
      const eb = Math.trunc(Number(ex.bonus ?? ex.flat) || 0);
      if ((ec > 0 && ed > 0) || eb !== 0) {
        comps.push({
          terms: (ec > 0 && ed > 0) ? [{ count: ec, die: ed }] : [],
          bonus: eb,
          damageType: String(ex.damageType || ex.type || dt).trim().toLowerCase(),
          minRollPerDie: 0,
          doublesOnCrit: true,
          sourceKind: "weaponExtra"
        });
      }
    }
  }
  return comps;
}

function _wapComponentAvg(comps) {
  let total = 0;
  for (const c of (comps || [])) {
    if (!c) continue;
    let avg = 0;
    for (const t of (c.terms || [])) {
      if (t && t.count > 0 && t.die > 0) avg += t.count * ((t.die + 1) / 2);
    }
    avg += Number(c.bonus) || 0;
    total += Math.floor(avg);
  }
  return Math.max(0, Math.trunc(total));
}

function _wapDoubleDiceComponents(comps, doubleAll = false) {
  return (comps || []).map(c => {
    if (!c) return null;
    const shouldDouble = doubleAll ? (c.doublesOnCrit !== false) : Boolean(c.doublesOnCrit);
    const terms = Array.isArray(c.terms)
      ? c.terms.map(t => ({
          ...t,
          count: shouldDouble ? (Math.max(0, Math.trunc(Number(t.count) || 0)) * 2) : Math.max(0, Math.trunc(Number(t.count) || 0))
        }))
      : [];
    return { ...c, terms };
  }).filter(Boolean);
}

function resolveEligibleWeaponsForPower(profile, session, power, opts = {}) {
  const empty = { eligible: [], attackMode: "", isStatblock: false, defaultWeapon: null, reason: "" };
  if (!power || typeof power !== "object" || power?.combat?.delivery !== "weapon_attack") {
    return empty;
  }
  const attackMode = String(power.combat.attackMode || "").trim().toLowerCase();
  if (attackMode !== "melee" && attackMode !== "ranged") {
    return { ...empty, attackMode, reason: "Unsupported weapon_attack mode" };
  }
  const sess = (session && typeof session === "object") ? session : {};
  const includeUnusable = Boolean(opts.includeUnusable);
  const raging = Boolean(sess.raging || (Array.isArray(sess.effects) && sess.effects.some(e => e && String(e.name || "").trim().toLowerCase() === "rage")));
  const isStatblock = Boolean(profile?.isStatblock || (profile?.statblock && Array.isArray(profile.statblock.actions)));
  const eligible = [];

  if (isStatblock) {
    const actions = Array.isArray(profile?.statblock?.actions) ? profile.statblock.actions : [];
    for (let ai = 0; ai < actions.length; ai++) {
      const action = actions[ai];
      if (!action || !action.attack || typeof action.attack !== "object") continue;
      const baseAtk = action.attack;
      const modes = Array.isArray(baseAtk.modes) && baseAtk.modes.length ? baseAtk.modes : [null];
      for (let mi = 0; mi < modes.length; mi++) {
        const modeObj = modes[mi];
        const effAtk = modeObj ? Object.assign({}, baseAtk, modeObj) : baseAtk;
        const kindLow = String(effAtk.kind || baseAtk.kind || "").trim().toLowerCase();
        // Exclude force/tech power attacks
        if (kindLow.includes("power") || kindLow.includes("force") || kindLow.includes("tech")) continue;
        const matchesMelee = kindLow.includes("melee");
        const matchesRanged = kindLow.includes("ranged");
        if (attackMode === "melee" && !matchesMelee) continue;
        if (attackMode === "ranged" && !matchesRanged) continue;
        const rawToHit = effAtk.toHit ?? effAtk.attackBonus ?? baseAtk.toHit ?? baseAtk.attackBonus;
        const toHit = Number.isFinite(Number(rawToHit)) ? Math.trunc(Number(rawToHit)) : null;
        const atkDice = Array.isArray(effAtk.attackBonusDice) ? effAtk.attackBonusDice : [];
        const comps = _wapExtractStatblockHitsDamageComponents(effAtk);
        const damageNotation = _wapFormatGrouped(comps);
        const damageType = comps[0]?.damageType || "";
        const modeLabel = modeObj && modeObj.label ? String(modeObj.label).trim() : "";
        const name = String(action.name || "Attack").trim() + (modeLabel ? (" (" + modeLabel + ")") : "");
        const key = "sb:" + ai + ":" + mi + ":" + attackMode;
        eligible.push({
          id: key,
          key,
          name,
          sourceKind: "statblock",
          action,
          attack: effAtk,
          mode: modeObj || null,
          isUnarmed: false,
          isThrownMode: false,
          attackMode,
          toHit,
          attackBonusDice: atkDice,
          toHitDisplay: toHit !== null ? _wapFormatToHit(toHit, atkDice) : "",
          hits: Array.isArray(effAtk.hits) ? effAtk.hits : [],
          damageComponents: comps,
          damageNotation,
          damageType,
          critMin: 20,
          unusableReason: ""
        });
      }
    }
    const defaultWeapon = eligible.find(c => !c.unusableReason) || null;
    return { eligible, attackMode, isStatblock: true, defaultWeapon, reason: defaultWeapon ? "" : ("No eligible " + attackMode + " weapon action") };
  }

  // PC & Companion actors
  const sourceKind = (profile?.isCompanion || profile?.companionOf || String(profile?.kind || "").toLowerCase() === "companion")
    ? "companion"
    : "pc";
  const equipped = Array.isArray(sess.equipped)
    ? sess.equipped
    : (Array.isArray(profile?.equipment) ? profile.equipment : []);

  for (let i = 0; i < equipped.length; i++) {
    const item = equipped[i];
    if (!item || typeof item !== "object") continue;
    if (!item.equipped || item.stored) continue;
    let ws = null;
          try {
        ws = weaponStats(profile, item, raging, sess);
      } catch {
        ws = null;
      }
    if (!ws || typeof ws !== "object") continue;
    const isThrownCapable = Boolean(
      ws.thrown ||
      ws.weaponProperties?.thrown ||
      (Array.isArray(item.properties) && item.properties.some(p => /^thrown\b/i.test(String(p || "").trim())))
    );
    let isThrownMode = false;
    let effectiveItem = item;
    if (attackMode === "melee") {
      const isMelee = Boolean(ws.melee || !ws.ranged);
      if (!isMelee) continue;
    } else {
      const isRanged = Boolean(ws.ranged);
      if (!isRanged && !isThrownCapable) continue;
      if (!isRanged && isThrownCapable) {
        isThrownMode = true;
        effectiveItem = { ...item, thrownMode: true };
                  try {
            const thrownWs = weaponStats(profile, effectiveItem, raging, sess);
            if (thrownWs && typeof thrownWs === "object") ws = thrownWs;
          } catch {
            // Keep base ws if thrown re-evaluation throws
          }
      }
    }
    const unusableReason = String(weaponUnusableReason(sess, effectiveItem, profile) || "").trim();
    if (unusableReason && !includeUnusable) continue;
    const toHit = Number.isFinite(Number(ws.toHit)) ? Math.trunc(Number(ws.toHit)) : null;
    const atkDice = Array.isArray(ws.attackBonusDice) ? ws.attackBonusDice : [];
    const comps = _wapBuildPcWeaponDamageComponents(ws);
    const key = String(item.id || ("wep:" + i + ":" + String(item.name || "weapon").trim().toLowerCase()));
    eligible.push({
      id: key,
      key,
      name: String(item.name || ws.name || "Weapon").trim(),
      sourceKind,
      item,
      stats: ws,
      isUnarmed: false,
      isThrownMode,
      attackMode,
      toHit,
      attackBonusDice: atkDice,
      toHitDisplay: ws.toHitDisplay || (toHit !== null ? _wapFormatToHit(toHit, atkDice) : ""),
      damageComponents: comps,
      damageNotation: _wapFormatGrouped(comps),
      damageType: String(ws.type || ws.damageType || "").trim().toLowerCase(),
      critMin: Number.isFinite(Number(ws.critMin)) ? Math.trunc(Number(ws.critMin)) : 20,
      unusableReason
    });
  }

  // Unarmed strike eligible for melee weapon attacks when hands are free OR as fallback when zero usable melee weapons are equipped
  if (attackMode === "melee") {
    const usableCount = eligible.filter(c => !c.unusableReason).length;
    const showUnarmed = (Boolean(shouldShowUnarmedStrikeAction(profile, sess)));
    if (showUnarmed || usableCount === 0) {
      let us = null;
      try {
        us = unarmedWeaponStats(profile, raging, sess);
      } catch {
        us = null;
      }
      if (us && typeof us === "object") {
        const toHit = Number.isFinite(Number(us.toHit)) ? Math.trunc(Number(us.toHit)) : null;
        const atkDice = Array.isArray(us.attackBonusDice) ? us.attackBonusDice : [];
        const comps = _wapBuildPcWeaponDamageComponents(us);
        eligible.push({
          id: "unarmed",
          key: "unarmed",
          name: String(us.name || "Unarmed strike").trim(),
          sourceKind,
          item: null,
          stats: us,
          isUnarmed: true,
          isThrownMode: false,
          attackMode: "melee",
          toHit,
          attackBonusDice: atkDice,
          toHitDisplay: us.toHitDisplay || (toHit !== null ? _wapFormatToHit(toHit, atkDice) : ""),
          damageComponents: comps,
          damageNotation: _wapFormatGrouped(comps),
          damageType: String(us.type || us.damageType || "kinetic").trim().toLowerCase(),
          critMin: Number.isFinite(Number(us.critMin)) ? Math.trunc(Number(us.critMin)) : 20,
          unusableReason: ""
        });
      }
    }
  }

  const defaultWeapon = eligible.find(c => !c.unusableReason && !c.isUnarmed)
    || eligible.find(c => !c.unusableReason)
    || null;
  return {
    eligible,
    attackMode,
    isStatblock: false,
    defaultWeapon,
    reason: defaultWeapon ? "" : ("No eligible " + attackMode + " weapon equipped")
  };
}

function buildWeaponAttackPowerFlowModel(profile, session, power, weaponCandidate = null, flowState = {}) {
  const fs = (flowState && typeof flowState === "object") ? flowState : {};
  if (!power || typeof power !== "object" || power?.combat?.delivery !== "weapon_attack") {
    return { valid: false, isWeaponAttackPower: false, reason: "Not a weapon_attack power" };
  }
  const sess = (session && typeof session === "object") ? session : {};
  const combat = power.combat || {};
  const attackMode = String(combat.attackMode || "").trim().toLowerCase();
  const baseLevel = Math.max(0, Math.trunc(Number(power.level) || 0));
  const castLevel = (fs.castLevel !== undefined && fs.castLevel !== null && Number.isFinite(Number(fs.castLevel)))
    ? Math.max(baseLevel, Math.trunc(Number(fs.castLevel)))
    : baseLevel;
  const casting = fs.casting || (profile ? castingStats(profile, sess) : null);
  const resolved = resolveEligibleWeaponsForPower(profile, sess, power, { includeUnusable: Boolean(fs.includeUnusable) });
  const eligibleWeapons = resolved.eligible;
  let selectedWeapon = weaponCandidate || null;
  if (!selectedWeapon && fs.selectedWeaponKey) {
    selectedWeapon = eligibleWeapons.find(c => c.key === fs.selectedWeaponKey || c.id === fs.selectedWeaponKey) || null;
  }
  if (!selectedWeapon) {
    selectedWeapon = resolved.defaultWeapon || null;
  }

  let powerStats = null;
  if (casting && profile) {
    try {
      powerStats = resolvePowerCombatStats(power, castLevel, casting, profile, sess);
    } catch {
      powerStats = null;
    }
  }
  const pNums = powerStats?.pNums || (casting
    ? powerCastingNumbers(casting, power, profile, sess)
    : null);

  // Build weapon base flow / stats
  let weaponFlow = null;
  let toHit = null;
  let attackBonusDice = [];
  let toHitDisplay = "";
  let critMin = 20;
  let rollMode = "normal";
  let baseWeaponComponents = [];
  let weaponDamageType = "";

  if (selectedWeapon) {
    if (selectedWeapon.sourceKind !== "statblock" && selectedWeapon.stats) {
      try {
        const flowItem = (selectedWeapon.isThrownMode && selectedWeapon.item)
          ? { ...selectedWeapon.item, thrownMode: true }
          : selectedWeapon.item;
        const wfsIn = (fs.weaponFlowState && typeof fs.weaponFlowState === "object") ? fs.weaponFlowState : {};
        weaponFlow = buildWeaponAttackFlowModel(profile, sess, flowItem, selectedWeapon.stats, {
          ...wfsIn,
          isCastFlow: true,
          thrownMode: Boolean(selectedWeapon.isThrownMode || wfsIn.thrownMode)
        });
      } catch {
        weaponFlow = null;
      }
    }
    toHit = Number.isFinite(Number(selectedWeapon.toHit)) ? Math.trunc(Number(selectedWeapon.toHit)) : null;
    attackBonusDice = Array.isArray(selectedWeapon.attackBonusDice) ? selectedWeapon.attackBonusDice.slice() : [];
    toHitDisplay = selectedWeapon.toHitDisplay || (toHit !== null ? _wapFormatToHit(toHit, attackBonusDice) : "");
    critMin = Number.isFinite(Number(selectedWeapon.critMin)) ? Math.trunc(Number(selectedWeapon.critMin)) : 20;
    rollMode = String(weaponFlow?.breakdown?.rollMode || weaponFlow?.preparePreview?.rollMode || "normal").trim().toLowerCase() || "normal";
    baseWeaponComponents = Array.isArray(selectedWeapon.damageComponents)
      ? selectedWeapon.damageComponents.map(c => ({ ...c, terms: (c.terms || []).map(t => ({ ...t })) }))
      : (selectedWeapon.sourceKind === "statblock"
        ? _wapExtractStatblockHitsDamageComponents(selectedWeapon.attack)
        : _wapBuildPcWeaponDamageComponents(selectedWeapon.stats));
    weaponDamageType = String(selectedWeapon.damageType || baseWeaponComponents[0]?.damageType || "kinetic").trim().toLowerCase();
  }

  // Partition power rolls by phase ("onHit" vs "secondary")
  let rawRolls = Array.isArray(powerStats?.rolls) ? powerStats.rolls : [];
  if (!rawRolls.length && Array.isArray(combat.rolls) && combat.rolls.length) {
          const charLvl = Math.max(1, Math.trunc(Number(profile?.level) || 1));
      const scores = (profile && typeof effectiveScores === "function")
        ? effectiveScores(profile, sess)
        : (profile?.scores || {});
      rawRolls = combat.rolls.map(r => {
        if (!r || typeof r !== "object") return r;
        try {
          return _scalePowerRoll(r, power, castLevel, charLvl, scores, pNums || {}, profile, sess);
        } catch {
          return r;
        }
      });
  }
  const onHitRolls = [];
  const secondaryRolls = [];
  for (let i = 0; i < rawRolls.length; i++) {
    const r = rawRolls[i];
    if (!r || typeof r !== "object") continue;
    const phase = _classifyWeaponAttackPowerRollPhase(r, i);
    const normR = { ...r, phase };
    if (phase === "secondary") secondaryRolls.push(normR);
    else onHitRolls.push(normR);
  }

  const activeTriggers = new Set(
    (Array.isArray(fs.activeSecondaryTriggers) ? fs.activeSecondaryTriggers : [])
      .map(t => String(t || "").trim())
      .filter(Boolean)
  );

  // Build combined hit & crit damage components
  const hitDamageComponents = baseWeaponComponents.slice();
  const critDamageComponents = _wapDoubleDiceComponents(baseWeaponComponents, true);

  const appendPowerRollComp = (r, isActiveSecondary) => {
    const count = Math.max(0, Math.trunc(Number(r.diceCount) || 0));
    const die = Math.max(0, Math.trunc(Number(r.dieSize) || 0));
    const bonus = Math.trunc(Number(r.flat) || 0) + Math.trunc(Number(r.modAdd) || 0) + Math.trunc(Number(r.extraBonus) || 0);
    if ((count <= 0 || die <= 0) && bonus === 0) return;
    if (r.kind === "healing" || r.kind === "tempHP" || r.kind === "reduction") return;
    const dt = _wapNormalizeDamageType(r.damageType, weaponDamageType);
    const terms = (count > 0 && die > 0) ? [{ count, die }] : [];
    const doubles = isActiveSecondary ? Boolean(r.doublesOnCrit) : true;
    const comp = {
      terms,
      bonus,
      damageType: dt,
      minRollPerDie: Math.max(0, Math.trunc(Number(r.minPerDie) || 0)),
      doublesOnCrit: doubles,
      sourceKind: isActiveSecondary ? "powerSecondary" : "powerOnHit",
      ...(r.trigger ? { trigger: r.trigger } : {}),
      ...(r.label ? { label: r.label } : {})
    };
    hitDamageComponents.push(comp);
    critDamageComponents.push({
      ...comp,
      terms: terms.map(t => ({ ...t, count: doubles ? (t.count * 2) : t.count }))
    });
  };

  for (const r of onHitRolls) appendPowerRollComp(r, false);
  for (const r of secondaryRolls) {
    if (r.trigger && activeTriggers.has(String(r.trigger).trim())) {
      appendPowerRollComp(r, true);
    }
  }

  const hitDamageNotation = _wapFormatGrouped(hitDamageComponents);
  const critDamageNotation = _wapFormatGrouped(critDamageComponents);
  const defaultDamage = _wapComponentAvg(hitDamageComponents);
  const critTotalAvg = _wapComponentAvg(critDamageComponents);
  const critBonusAmount = Math.max(0, critTotalAvg - defaultDamage);
  const damageTypes = Array.from(new Set(hitDamageComponents.map(c => c.damageType).filter(Boolean)));
  const primaryDamageType = damageTypes[0] || weaponDamageType || "";

  // Partition effects & conditions by triggerOn ("hit" vs "secondaryTrigger")
  const rawEffects = getPowerEffectList(power);
  const onHitEffects = [];
  const secondaryTriggerEffects = [];
  const onHitConditions = [];
  const seenCond = new Set();

  for (const ef of rawEffects) {
    if (!ef || typeof ef !== "object") continue;
    const trigOn = String(ef.triggerOn || "hit").trim();
    if (trigOn === "secondaryTrigger") {
      secondaryTriggerEffects.push(ef);
    } else {
      onHitEffects.push(ef);
      if (ef.type === "conditionRule" && ef.mode === "inflict") {
        const names = Array.isArray(ef.condition) ? ef.condition : [ef.condition];
        for (const cn of names) {
          const clean = String(cn || "").trim();
          if (clean && !seenCond.has(clean.toLowerCase())) {
            seenCond.add(clean.toLowerCase());
            onHitConditions.push(clean);
          }
        }
      }
    }
  }

  const onMiss = String(combat.onMiss || "none").trim().toLowerCase() || "none";
  const onHitSave = combat.saveAbility
    ? {
        ability: String(combat.saveAbility).trim(),
        dc: Number.isFinite(Number(pNums?.dc)) ? Math.trunc(Number(pNums.dc)) : null,
        effect: String(combat.saveEffect || "none").trim().toLowerCase()
      }
    : null;

  const outcome = String(fs.selectedOutcome || "").trim().toLowerCase();
  const isMiss = outcome === "miss";
  const isCrit = outcome === "crit" || outcome === "critical";
  const isHit = outcome === "hit" || isCrit;
  const outcomeGate = isMiss
    ? {
        appliesDamage: false,
        appliesOngoing: false,
        appliesActiveEffects: false,
        appliesConditions: false,
        appliesOnHitSave: false,
        activeDamageNotation: "",
        conditionsToApply: [],
        effectsToApply: []
      }
    : {
        appliesDamage: isHit || outcome === "",
        appliesOngoing: Boolean(power.ongoing),
        appliesActiveEffects: onHitEffects.length > 0,
        appliesConditions: onHitConditions.length > 0,
        appliesOnHitSave: Boolean(onHitSave),
        activeDamageNotation: isCrit ? critDamageNotation : hitDamageNotation,
        conditionsToApply: onHitConditions.slice(),
        effectsToApply: onHitEffects.slice()
      };

  const wfsForPipeline = (fs.weaponFlowState && typeof fs.weaponFlowState === "object") ? fs.weaponFlowState : {};
  const loadedAmmoPlan = weaponFlow?.resourcePlan || null;
  const loadedAmmoSummary = (loadedAmmoPlan && (loadedAmmoPlan.reloadCap > 0 || loadedAmmoPlan.perShotAmmoName || loadedAmmoPlan.manualAmmoCost))
    ? {
        reloadCap: loadedAmmoPlan.reloadCap || 0,
        loadedShots: loadedAmmoPlan.loadedShots ?? null,
        loadedAmmoSpend: loadedAmmoPlan.loadedAmmoSpend || 0,
        perShotAmmoName: loadedAmmoPlan.perShotAmmoName || "",
        perShotCarried: loadedAmmoPlan.perShotCarried ?? null,
        manualAmmoCost: Boolean(loadedAmmoPlan.manualAmmoCost)
      }
    : null;
  const preAttackRiders = Array.isArray(weaponFlow?.riderBuckets?.preAttack) ? weaponFlow.riderBuckets.preAttack : [];
  const onHitRiders = Array.isArray(weaponFlow?.riderBuckets?.onHit) ? weaponFlow.riderBuckets.onHit : [];
  const followUpRiders = Array.isArray(weaponFlow?.followUpRiders) ? weaponFlow.followUpRiders : [];
  const effectiveOutcome = isMiss ? "miss" : (isCrit ? "crit" : (isHit ? "hit" : ""));
  const pipelineFlowState = {
    ...wfsForPipeline,
    step: wfsForPipeline.step || fs.step || "prepare",
    outcome: effectiveOutcome,
    selectedDiceTradeoffs: (fs.selectedDiceTradeoffs && typeof fs.selectedDiceTradeoffs === "object")
      ? fs.selectedDiceTradeoffs
      : ((wfsForPipeline.selectedDiceTradeoffs && typeof wfsForPipeline.selectedDiceTradeoffs === "object") ? wfsForPipeline.selectedDiceTradeoffs : {}),
    selectedSaveAbilities: (fs.selectedSaveAbilities && typeof fs.selectedSaveAbilities === "object")
      ? fs.selectedSaveAbilities
      : ((wfsForPipeline.selectedSaveAbilities && typeof wfsForPipeline.selectedSaveAbilities === "object") ? wfsForPipeline.selectedSaveAbilities : {}),
    selectedDcFormulas: (fs.selectedDcFormulas && typeof fs.selectedDcFormulas === "object")
      ? fs.selectedDcFormulas
      : ((wfsForPipeline.selectedDcFormulas && typeof wfsForPipeline.selectedDcFormulas === "object") ? wfsForPipeline.selectedDcFormulas : {}),
    riderSaveOutcomes: (fs.riderSaveOutcomes && typeof fs.riderSaveOutcomes === "object")
      ? fs.riderSaveOutcomes
      : ((wfsForPipeline.riderSaveOutcomes && typeof wfsForPipeline.riderSaveOutcomes === "object") ? wfsForPipeline.riderSaveOutcomes : {}),
    contestOutcomes: (fs.contestOutcomes && typeof fs.contestOutcomes === "object")
      ? fs.contestOutcomes
      : ((wfsForPipeline.contestOutcomes && typeof wfsForPipeline.contestOutcomes === "object") ? wfsForPipeline.contestOutcomes : {}),
    activeDamageGrantKeys: Array.isArray(wfsForPipeline.activeDamageGrantKeys) ? wfsForPipeline.activeDamageGrantKeys : (Array.isArray(fs.activeDamageGrantKeys) ? fs.activeDamageGrantKeys : [])
  };
  const dynamicPipeline = planDynamicAttackPipeline(
    profile,
    sess,
    {
      item: selectedWeapon?.item || null,
      stats: selectedWeapon?.stats || null,
      riderBuckets: weaponFlow?.riderBuckets || { preAttack: preAttackRiders, onHit: onHitRiders },
      followUpRiders,
      prepareChoiceCount: 1,
      skipPrepareStep: false,
      skipOutcomeStep: false,
      skipResultStep: false,
      activeStep: pipelineFlowState.step,
      resultStep: {
        outcomeKind: "attack",
        selectedOutcome: effectiveOutcome,
        legalPostRollRiders: Array.isArray(weaponFlow?.resultStep?.legalPostRollRiders) ? weaponFlow.resultStep.legalPostRollRiders : [],
        hasPropertyOutcomes: Boolean(weaponFlow?.resultStep?.hasPropertyOutcomes),
        hasActivePoisons: Boolean(weaponFlow?.resultStep?.hasActivePoisons)
      },
      damageChange: weaponFlow?.damageChange,
      loadedAmmoSummary
    },
    pipelineFlowState,
    {
      item: selectedWeapon?.item || null,
      stats: selectedWeapon?.stats || null,
      selectedOutcome: effectiveOutcome,
      isCrit,
      damageRiders: fs.damageRiders || wfsForPipeline.damageRiders,
      selectedDiceTradeoffs: pipelineFlowState.selectedDiceTradeoffs,
      activeDamageGrantKeys: pipelineFlowState.activeDamageGrantKeys,
      loadedAmmoSummary
    }
  );
  const diceTradeoffOptions = Array.isArray(dynamicPipeline.diceTradeoffOptions) ? dynamicPipeline.diceTradeoffOptions : [];
  const activeDiceTradeoffs = Array.isArray(dynamicPipeline.activeDiceTradeoffs) ? dynamicPipeline.activeDiceTradeoffs : [];
  const variableSpendRiders = Array.isArray(dynamicPipeline.variableSpendRiders) ? dynamicPipeline.variableSpendRiders : [];
  const riderSaveItems = Array.isArray(dynamicPipeline.riderSaveItems) ? dynamicPipeline.riderSaveItems : [];
  const contestedPreRiders = Array.isArray(dynamicPipeline.contestedPreAttackRiders) ? dynamicPipeline.contestedPreAttackRiders : [];
  const contestedKeySet = new Set(contestedPreRiders.map(r => String(r?.key || r?.canonicalKey || r?.id || r?.name || "").trim()).filter(Boolean));
  const hasPreAttackContest = contestedPreRiders.length > 0;
  const hasPostHitDamageStep = Boolean(!isMiss && (diceTradeoffOptions.some(d => d.enabled) || variableSpendRiders.length > 0));
  const hasRiderSavesStep = Boolean(!isMiss && riderSaveItems.length > 0);
  const stepIds = [];
  if (hasPreAttackContest) stepIds.push("preAttackContest");
  stepIds.push("prepare");
  stepIds.push("outcome");
  if (hasPostHitDamageStep) stepIds.push("postHitDamage");
  if (hasRiderSavesStep) stepIds.push("riderSaves");
  stepIds.push("result");
  dynamicPipeline.stepIds = stepIds;
  const activeStepResolved = stepIds.includes(pipelineFlowState.step)
    ? pipelineFlowState.step
    : stepIds[0];
  dynamicPipeline.activeStep = activeStepResolved;
  const activeStepIdx = Math.max(0, stepIds.indexOf(activeStepResolved));
  const stepLabelMap = {
    preAttackContest: "Pre-Attack Contest",
    prepare: weaponFlow?.verbs?.step1Heading || "Prepare & Cast",
    outcome: "Roll & Outcome",
    postHitDamage: "Post-Hit Damage",
    riderSaves: "Rider Saves",
    result: "Resolve Result"
  };
  const outLabelMap = { hit: "Hit", crit: "Critical Hit", miss: "Miss" };
  const normBreadcrumbs = stepIds.map((id, idx) => ({
    id,
    index: idx + 1,
    label: stepLabelMap[id] || id,
    summary: id === "outcome" && effectiveOutcome
      ? (outLabelMap[effectiveOutcome] || effectiveOutcome)
      : (id === "postHitDamage" && activeDiceTradeoffs.length ? activeDiceTradeoffs.map(a => a.optionLabel).join(", ") : ""),
    status: idx < activeStepIdx ? "completed" : (idx === activeStepIdx ? "active" : "upcoming"),
    clickable: idx < activeStepIdx
  }));
  dynamicPipeline.breadcrumbs = normBreadcrumbs;
  dynamicPipeline.hasPostHitDamageChoices = hasPostHitDamageStep;
  dynamicPipeline.hasRiderSavesStep = hasRiderSavesStep;
  const backTarget = activeStepIdx > 0 ? stepIds[activeStepIdx - 1] : "";
  const activePipeline = {
    ...dynamicPipeline,
    stepIds,
    activeStep: activeStepResolved,
    contestedPreRiders,
    contestedKeySet,
    hasPreAttackContest,
    hasPostHitDamageStep,
    hasRiderSavesStep
  };

  return {
    valid: Boolean(selectedWeapon),
    isWeaponAttackPower: true,
    attackMode,
    eligibleWeapons,
    selectedWeapon,
    noEligibleWeapon: !selectedWeapon,
    weaponFlow,
    castLevel,
    baseLevel,
    powerStats,
    toHit,
    attackBonusDice,
    toHitDisplay,
    critMin,
    rollMode,
    onHitRolls,
    secondaryRolls,
    hitDamageComponents,
    critDamageComponents,
    hitDamageNotation,
    critDamageNotation,
    defaultDamage,
    critBonusAmount,
    primaryDamageType,
    damageTypes,
    onMiss,
    hitGated: onMiss === "none",
    onHitSave,
    onHitEffects,
    secondaryTriggerEffects,
    onHitConditions,
    outcome,
    outcomeGate,
    dynamicPipeline,
    activePipeline,
    stepIds: dynamicPipeline.stepIds.slice(),
    activeStep: activeStepResolved,
    breadcrumbs: normBreadcrumbs,
    backTarget,
    diceTradeoffOptions: dynamicPipeline.diceTradeoffOptions || [],
    activeDiceTradeoffs,
    riderSaveItems: dynamicPipeline.riderSaveItems || [],
    loadedAmmoSummary
  };
}

const WAP_TRIGGER_LABELS = {
  attackerHidden: "Hidden from target",
  targetMoves: "If target willingly moves",
  targetStaysStill: "If target doesn't move 5+ ft",
  targetSpeaks: "If target willingly speaks",
  targetTakesReaction: "If target willingly takes a reaction",
  targetForcesSave: "If target forces a saving throw",
  targetGrapple: "If target is grappled or grapples",
  hostileEndsTurnNear: "Hostile ends turn within 5 ft",
  targetTurnStart: "Start of target's turn",
  leapNearby: "Leaps to 2nd creature within 5 ft",
  shockedNearby: "Arcs to shocked creature within 30 ft",
  optionalSelfDamage: "Optional self + target unreducible damage",
  firstDamageDealt: "First damage target deals (reduction)"
};

function formatWapSecondaryRollSummary(r) {
  if (!r || typeof r !== "object") return "";
  const count = Math.max(0, Math.trunc(Number(r.diceCount) || 0));
  const die = Math.max(0, Math.trunc(Number(r.dieSize) || 0));
  const bonus = Math.trunc(Number(r.flat) || 0) + Math.trunc(Number(r.modAdd) || 0) + Math.trunc(Number(r.extraBonus) || 0);
  const amt = (count > 0 && die > 0)
    ? formatDiceFormula({ count, die, bonus })
    : (bonus !== 0 ? (bonus < 0 ? ("\u2212" + Math.abs(bonus)) : String(bonus)) : "");
  const dt = r.damageType && r.damageType !== "weapon" ? (" " + r.damageType) : "";
  const kindSuffix = r.kind === "reduction" ? " reduction" : "";
  return (amt + dt + kindSuffix).trim();
}

/* ---------- 12. Forgiving Weapon-Attack Modal Transaction & Refund Model (M8p.0c) ---------- */

const WEAPON_ATTACK_TX_SESSION_KEYS = Object.freeze([
  "playerCombat",
  "turnEconomy",
  "reactionUsed",
  "equipped",
  "inventory",
  "consumableEffects",
  "inspiration",
  "spent",
  "effects",
  "concentration",
  "concentration2",
  "forceUsed",
  "techUsed",
  "tempForce",
  "tempTech",
  "highLevelCasting",
  "superiorityUsed",
  "hitDice",
  "reckless",
  "temp",
  "tempSource",
  "tempHpSource",
  "weaponAttackStarted",
  "usedSharedCadenceGroups",
  "tempMaxPoolReductions"
]);

function _teCaptureWeaponAttackSessionSlice(session) {
  const s = _teIsPlainObj(session) ? session : {};
  const entries = {};
  const present = {};
  for (const key of WEAPON_ATTACK_TX_SESSION_KEYS) {
    const hasKey = Object.prototype.hasOwnProperty.call(s, key);
    present[key] = hasKey;
    if (hasKey) entries[key] = _teClone(s[key]);
  }
  return { entries, present };
}

function _teRestoreWeaponAttackSessionSlice(session, slice, opts = {}) {
  const next = opts.mutateInPlace && _teIsPlainObj(session) ? session : _teClone(_teIsPlainObj(session) ? session : {});
  if (!slice || !_teIsPlainObj(slice.present) || !_teIsPlainObj(slice.entries)) {
    return next;
  }
  for (const key of WEAPON_ATTACK_TX_SESSION_KEYS) {
    if (slice.present[key]) {
      next[key] = _teClone(slice.entries[key]);
    } else if (Object.prototype.hasOwnProperty.call(next, key)) {
      delete next[key];
    }
  }
  return next;
}

const DYNAMIC_ATTACK_STEP_ORDER = Object.freeze([
  "preAttackContest",
  "prepare",
  "outcome",
  "postHitDamage",
  "riderSaves",
  "result"
]);

const _WA_LEGACY_STEP_MIRRORS = Object.freeze({
  prepare: { snap: "step1Snapshot", mut: "step1Mutations" },
  outcome: { snap: "step2Snapshot", mut: "step2Mutations" },
  result: { snap: "step3Snapshot", mut: "step3Mutations" }
});

function _teNormalizeTxStepOrder(rawOrder) {
  if (!Array.isArray(rawOrder) || !rawOrder.length) return [...DYNAMIC_ATTACK_STEP_ORDER];
  const seen = new Set();
  const out = [];
  for (const s of rawOrder) {
    const id = String(s || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out.length ? out : [...DYNAMIC_ATTACK_STEP_ORDER];
}

function _teSyncLegacyTxMirrors(tx) {
  for (const [stepId, keys] of Object.entries(_WA_LEGACY_STEP_MIRRORS)) {
    tx[keys.snap] = Object.prototype.hasOwnProperty.call(tx.stepSnapshots, stepId) ? tx.stepSnapshots[stepId] : null;
    tx[keys.mut] = Math.max(0, _teInt(tx.stepMutations[stepId], 0, 0));
  }
  let total = 0;
  for (const k of Object.keys(tx.stepMutations)) {
    total += Math.max(0, _teInt(tx.stepMutations[k], 0, 0));
  }
  tx.undoCount = total;
}

function createWeaponAttackTransactionState(opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  return {
    committed: false,
    activeStep: String(o.activeStep || "prepare"),
    stepOrder: _teNormalizeTxStepOrder(o.stepOrder),
    stepSnapshots: {},
    stepMutations: {},
    step1Snapshot: null,
    step2Snapshot: null,
    step3Snapshot: null,
    step1Mutations: 0,
    step2Mutations: 0,
    step3Mutations: 0,
    undoCount: 0,
    committedAttackCount: 0
  };
}

function _teCloneWeaponAttackTxState(txState) {
  const base = createWeaponAttackTransactionState();
  if (!_teIsPlainObj(txState)) return base;
  const stepOrder = _teNormalizeTxStepOrder(txState.stepOrder);
  const stepSnapshots = {};
  if (_teIsPlainObj(txState.stepSnapshots)) {
    for (const [k, v] of Object.entries(txState.stepSnapshots)) {
      if (v) stepSnapshots[k] = _teClone(v);
    }
  }
  const stepMutations = {};
  if (_teIsPlainObj(txState.stepMutations)) {
    for (const [k, v] of Object.entries(txState.stepMutations)) {
      const n = Math.max(0, _teInt(v, 0, 0));
      if (n > 0) stepMutations[k] = n;
    }
  }
  for (const [stepId, keys] of Object.entries(_WA_LEGACY_STEP_MIRRORS)) {
    if (!Object.prototype.hasOwnProperty.call(stepSnapshots, stepId) && txState[keys.snap]) {
      stepSnapshots[stepId] = _teClone(txState[keys.snap]);
    }
    if (!Object.prototype.hasOwnProperty.call(stepMutations, stepId)) {
      const legacyN = Math.max(0, _teInt(txState[keys.mut], 0, 0));
      if (legacyN > 0) stepMutations[stepId] = legacyN;
    }
  }
  const cloned = {
    committed: Boolean(txState.committed),
    activeStep: String(txState.activeStep || "prepare"),
    stepOrder,
    stepSnapshots,
    stepMutations,
    step1Snapshot: null,
    step2Snapshot: null,
    step3Snapshot: null,
    step1Mutations: 0,
    step2Mutations: 0,
    step3Mutations: 0,
    undoCount: 0,
    committedAttackCount: Math.max(0, _teInt(txState.committedAttackCount, 0, 0))
  };
  _teSyncLegacyTxMirrors(cloned);
  return cloned;
}

function beginWeaponAttackStepCommitPure(session, txState, step = "prepare", opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const tx = o.mutateInPlace && _teIsPlainObj(txState) ? txState : _teCloneWeaponAttackTxState(txState);
  if (!_teIsPlainObj(tx.stepSnapshots)) tx.stepSnapshots = {};
  if (!_teIsPlainObj(tx.stepMutations)) tx.stepMutations = {};
  if (Array.isArray(o.stepOrder) && o.stepOrder.length) tx.stepOrder = _teNormalizeTxStepOrder(o.stepOrder);
  const order = _teNormalizeTxStepOrder(tx.stepOrder);
  const normStep = String(step || "prepare").trim();
  const stepIdx = order.indexOf(normStep);
  if (stepIdx < 0) {
    return { ok: false, reason: "invalid-step", step: normStep, snapshot: null, txState: tx };
  }
  const snap = _teCaptureWeaponAttackSessionSlice(session);
  if (normStep === "prepare") {
    for (let i = stepIdx; i < order.length; i++) {
      const id = order[i];
      delete tx.stepSnapshots[id];
      delete tx.stepMutations[id];
    }
    tx.stepSnapshots[normStep] = snap;
    tx.committed = true;
    tx.activeStep = String(o.nextStep || "outcome");
    _teSyncLegacyTxMirrors(tx);
    return { ok: true, step: normStep, snapshot: snap, txState: tx };
  }
  if (!tx.stepSnapshots[normStep] || o.forceReplace === true) {
    tx.stepSnapshots[normStep] = snap;
  }
  if (o.markCommitted !== false) tx.committed = true;
  tx.activeStep = String(o.nextStep || normStep);
  _teSyncLegacyTxMirrors(tx);
  return { ok: true, step: normStep, snapshot: tx.stepSnapshots[normStep], txState: tx };
}

function recordWeaponAttackStepMutationPure(txState, step = "prepare", opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const tx = o.mutateInPlace && _teIsPlainObj(txState) ? txState : _teCloneWeaponAttackTxState(txState);
  if (!_teIsPlainObj(tx.stepSnapshots)) tx.stepSnapshots = {};
  if (!_teIsPlainObj(tx.stepMutations)) tx.stepMutations = {};
  const order = _teNormalizeTxStepOrder(tx.stepOrder);
  const normStep = String(step || "prepare").trim();
  if (!order.includes(normStep)) {
    return { ok: false, reason: "invalid-step", txState: tx };
  }
  const delta = Math.max(1, _teInt(o.count, 1, 1));
  tx.stepMutations[normStep] = Math.max(0, _teInt(tx.stepMutations[normStep], 0, 0)) + delta;
  _teSyncLegacyTxMirrors(tx);
  return { ok: true, step: normStep, undoCount: tx.undoCount, txState: tx };
}

function rollbackWeaponAttackToStepPure(session, txState, targetStep = "prepare", opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const tx = o.mutateInPlace && _teIsPlainObj(txState) ? txState : _teCloneWeaponAttackTxState(txState);
  if (!_teIsPlainObj(tx.stepSnapshots)) tx.stepSnapshots = {};
  if (!_teIsPlainObj(tx.stepMutations)) tx.stepMutations = {};
  const order = _teNormalizeTxStepOrder(tx.stepOrder);
  const target = String(targetStep || "prepare").trim();
  const targetIdx = order.indexOf(target);

  if (targetIdx < 0) {
    return {
      ok: false,
      reason: "invalid-target-step",
      rolledBack: false,
      targetStep: target,
      exitedSteps: [],
      undoPopCount: 0,
      session: o.mutateInPlace && _teIsPlainObj(session) ? session : _teClone(_teIsPlainObj(session) ? session : {}),
      txState: tx
    };
  }

  const inclusiveRollback = o.inclusive === true || target === "prepare" || targetIdx === 0;
  const startExitIdx = inclusiveRollback ? targetIdx : targetIdx + 1;
  let restoreSnap = null;
  const exitedSteps = [];
  let undoPopCount = 0;

  for (let i = startExitIdx; i < order.length; i++) {
    const id = order[i];
    const hasSnap = Boolean(tx.stepSnapshots[id]);
    const mutCount = Math.max(0, _teInt(tx.stepMutations[id], 0, 0));
    if (!restoreSnap && hasSnap) restoreSnap = tx.stepSnapshots[id];
    if (hasSnap || mutCount > 0) exitedSteps.push(id);
    undoPopCount += mutCount;
    delete tx.stepSnapshots[id];
    delete tx.stepMutations[id];
  }

  const nextSession = restoreSnap
    ? _teRestoreWeaponAttackSessionSlice(session, restoreSnap, { mutateInPlace: Boolean(o.mutateInPlace) })
    : (o.mutateInPlace && _teIsPlainObj(session) ? session : _teClone(_teIsPlainObj(session) ? session : {}));

  let hasRemainingSnap = false;
  for (let i = 0; i < startExitIdx; i++) {
    if (tx.stepSnapshots[order[i]]) {
      hasRemainingSnap = true;
      break;
    }
  }
  tx.committed = hasRemainingSnap;
  tx.activeStep = target;
  _teSyncLegacyTxMirrors(tx);
  return {
    ok: true,
    rolledBack: Boolean(restoreSnap) || undoPopCount > 0,
    targetStep: target,
    exitedSteps,
    undoPopCount,
    session: nextSession,
    txState: tx
  };
}

function resetWeaponAttackTransactionForRepeatPure(txState, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const tx = o.mutateInPlace && _teIsPlainObj(txState) ? txState : _teCloneWeaponAttackTxState(txState);
  if (tx.committed) tx.committedAttackCount += 1;
  tx.committed = false;
  tx.activeStep = String(o.activeStep || "prepare");
  tx.stepSnapshots = {};
  tx.stepMutations = {};
  _teSyncLegacyTxMirrors(tx);
  return { ok: true, txState: tx };
}

function resolveWeaponAttackDismissPure(session, txState, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const tx = o.mutateInPlace && _teIsPlainObj(txState) ? txState : _teCloneWeaponAttackTxState(txState);
  if (!tx.committed) {
    const outSession = o.mutateInPlace && _teIsPlainObj(session) ? session : _teClone(_teIsPlainObj(session) ? session : {});
    return {
      ok: true,
      committed: false,
      mutated: false,
      refunded: false,
      exitedSteps: [],
      undoPopCount: 0,
      session: outSession,
      txState: tx
    };
  }
  if (o.refundIfCommitted === true) {
    const order = _teNormalizeTxStepOrder(tx.stepOrder);
    let firstCommittedStep = "prepare";
    for (const id of order) {
      if (tx.stepSnapshots && tx.stepSnapshots[id]) {
        firstCommittedStep = id;
        break;
      }
    }
    const rb = rollbackWeaponAttackToStepPure(session, tx, firstCommittedStep, { ...o, inclusive: true });
    return {
      ok: rb.ok,
      committed: false,
      mutated: rb.rolledBack,
      refunded: rb.rolledBack,
      exitedSteps: rb.exitedSteps || [],
      undoPopCount: rb.undoPopCount,
      session: rb.session,
      txState: rb.txState
    };
  }
  const outSession = o.mutateInPlace && _teIsPlainObj(session) ? session : _teClone(_teIsPlainObj(session) ? session : {});
  return {
    ok: true,
    committed: true,
    mutated: false,
    refunded: false,
    exitedSteps: [],
    undoPopCount: 0,
    session: outSession,
    txState: tx
  };
}

const VALID_ITEM_USE_ACTION_ZONES = Object.freeze(["action", "bonus", "reaction", "free", "minute", "hour", "downtime"]);
const _IU_SLOTS = { action: "actionUsed", bonus: "bonusActionUsed", reaction: "reactionUsed" };
const _IU_ABS = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };

function _normItemUseAbility(raw) {
 const k = String(raw || "").trim().toLowerCase();
 return _IU_ABS[k] || Object.values(_IU_ABS).find(a => a.toLowerCase() === k) || "";
}

function resolveToolProficiencyRank(profile, session = null, toolName = "") {
 const want = _normToolProfKey(toolName);
 const pb = profile && typeof profile === "object" ? _teProficiencyBonus(profile, 0) : 0;
 if (!want || !profile || typeof profile !== "object") {
  return { rank: 0, label: "Not Proficient", bonus: 0, sources: [] };
 }
 let rank = 0;
 const sources = [];
 const pushSrc = src => { const t = String(src || "").trim(); if (t && !sources.includes(t)) sources.push(t); };
 for (const entry of (characterProficiencies(profile, session)?.tools || [])) {
  const rawName = String(entry?.name || "").trim();
  if (!rawName) continue;
  if (_normToolProfKey(rawName.replace(/\s*\(Expertise\)$/i, "")) === want) {
   rank = Math.max(rank, /\(Expertise\)$/i.test(rawName) ? 2 : 1);
   pushSrc(entry?.source || "Proficiency");
  }
 }
 for (const e of collectCharacterEffects(profile, session)) {
  if (e?.type !== "proficiency" || (e.kind !== "tool" && e.kind !== "skillOrTool") || _normToolProfKey(e.target || "") !== want) continue;
  if (e.upgradeToExpertise && rank >= 1) { rank = 2; pushSrc(e.source?.name || "Effect"); }
  else if (Number(e.rank) > 0) { rank = Math.max(rank, Math.min(2, Number(e.rank))); pushSrc(e.source?.name || "Effect"); }
 }
 if (!rank && _hasToolProficiencyForWhen(toolName, profile, session)) { rank = 1; pushSrc("Proficiency"); }
 const label = rank >= 2 ? "Expertise" : (rank >= 1 ? "Proficient" : (rank > 0 ? "Half Proficient" : "Not Proficient"));
 return { rank, label, bonus: Math.floor(rank * pb), sources };
}

function resolveItemUseRule(profile, session = null, item = null, opts = null) {
 const empty = { itemName: "", itemId: "", rule: null, hasRule: false, activities: [] };
 if (!item) return empty;
 const sess = session && typeof session === "object" ? session : {};
 const o = opts && typeof opts === "object" ? opts : {};
 const hasP = Boolean(profile && typeof profile === "object");
 let it = typeof item === "object" ? item : null;
 const nm = typeof item === "string" ? item.trim() : String(item.name || item.baseName || "").trim();
 if (typeof item === "string" && nm) {
  it = (Array.isArray(sess.equipped) && sess.equipped.find(e => e && !e.stored && normalizeName(e.name) === normalizeName(nm))) || { name: nm };
 }
 if (!nm) return empty;
 const cat = itemRule(nm, it);
 const raw = [], seen = new Set();
 const addR = arr => { if (Array.isArray(arr)) for (const e of arr) if (e?.type === "itemUseRule" && !seen.has(e)) { seen.add(e); raw.push(e); } };
 addR(cat?.effects);
 if (it && it !== cat) {
  addR(it.effects);
  if (it.itemUseRule && typeof it.itemUseRule === "object" && !seen.has(it.itemUseRule)) raw.push({ type: "itemUseRule", ...it.itemUseRule });
 }
 if (!raw.length) return { ...empty, itemName: nm, itemId: String(it?.id || ""), rule: cat || null };
 const eCtx = { item: it, rule: cat || it, equipped: Boolean(it?.equipped), carried: !it?.stored };
 const byId = new Map(), order = [];
 for (const r of raw) {
  if (hasP && r.when && !evaluateEffectWhen(r.when, profile, sess, eCtx)) continue;
  for (const a of (Array.isArray(r.activities) ? r.activities : [])) {
   if (!a?.id || (hasP && a.when && !evaluateEffectWhen(a.when, profile, sess, eCtx))) continue;
   const id = String(a.id).trim();
   if (!byId.has(id)) order.push(id);
   byId.set(id, a);
  }
 }
 if (!order.length) return { ...empty, itemName: nm, itemId: String(it?.id || ""), rule: cat || null, hasRule: true };
 const trMap = hasP ? effectiveTraining(profile, sess) : {};
 const resList = hasP ? characterResources(profile, sess) : [];
 const te = o.turnEconomy || (sess.playerCombat?.inInitiative ? sess.playerCombat.turnEconomy : null);
 const trk = isEquipmentConsumptionTracked(sess);
 const rq = it?.quantity ?? it?.qty;
 const itemQty = Number.isFinite(Number(rq)) ? Math.max(0, Math.trunc(Number(rq))) : (Array.isArray(sess.equipped) ? carriedInventoryCount(sess, nm) : 1);
 const cMax = Math.max(0, Math.trunc(Number(it?.chargesMax) || Number(cat?.chargesMax) || 0));
 const hasExpChg = it?.charges !== undefined && it?.charges !== null && Number.isFinite(Number(it.charges));
 const cCur = hasExpChg ? Math.max(0, Math.trunc(Number(it.charges))) : (cMax > 0 ? cMax : null);
 const ip = str => str ? (hasP ? interpolateRuleTokens(str, profile, sess) : String(str)) : "";
 const activities = order.map(id => {
  const a = byId.get(id);
  const az = VALID_ITEM_USE_ACTION_ZONES.includes(a.actionZone) ? a.actionZone : "action";
  let chk = null;
  if (a.check && typeof a.check === "object") {
   const tp = String(a.check.toolProficiency || "").trim();
   const ti = tp ? resolveToolProficiencyRank(profile, sess, tp) : { rank: 0, label: "Not Proficient", bonus: 0, sources: [] };
   const rc = (Array.isArray(a.check.abilityChoices) ? a.check.abilityChoices : []).map(_normItemUseAbility).filter(Boolean);
   const dAb = _normItemUseAbility(a.check.ability) || rc[0] || "Intelligence";
   const abCh = rc.length ? (rc.includes(dAb) ? rc : [dAb, ...rc]) : [dAb];
   const ov = _normItemUseAbility(o.abilityOverride);
   const ab = (ov && (!rc.length || abCh.includes(ov))) ? ov : dAb;
   const sList = (Array.isArray(a.check.skillSynergies) ? a.check.skillSynergies : []).map(x => String(x || "").trim()).filter(Boolean);
   const syn = ti.rank >= 1 ? sList.filter(sk => Number(trMap[sk] || 0) >= 1) : [];
   const synAdv = syn.length > 0;
   const dcF = ip(a.check.dcFormula || "");
   const fDc = /^\d+$/.test(dcF.trim()) ? Number(dcF.trim()) : NaN;
   const dc = Number.isFinite(Number(a.check.dc)) ? Math.trunc(Number(a.check.dc)) : (Number.isFinite(fDc) ? fDc : null);
   const eT = ti.bonus ? [{ label: (tp || nm) + " (" + ti.label + ")", value: ti.bonus, signed: true }] : [];
   const eA = synAdv ? ["Skill Synergy (" + syn.join(", ") + ")"] : [];
    const proj = hasP ? projectCheckRollMath(profile, sess, { kind: "ability", ability: ab }, {
     dc, abilityOverride: ab, situationalMod: o.situationalMod || 0, useInspiration: Boolean(o.useInspiration),
     selectedCheckModIds: o.selectedCheckModIds, selectedPreRollTriggerIds: o.selectedPreRollTriggerIds,
     selectedConsumableBonusIds: o.selectedConsumableBonusIds,
     extraDice: o.extraDice, extraTerms: eT, extraAdvSources: eA
    }) : null;
    chk = {
     toolProficiency: tp, toolRank: ti.rank, toolRankLabel: ti.label, toolBonus: ti.bonus, toolSources: ti.sources,
     ability: ab, abilityChoices: abCh, skillSynergies: sList, synergySkills: syn, synergyAdvantage: synAdv,
     dc, dcFormula: dcF,
     contested: a.check.contested ? { opponentSkills: [...(a.check.contested.opponentSkills || [])], opponentAbility: _normItemUseAbility(a.check.contested.opponentAbility) } : null,
     notes: ip(a.check.notes || ""), projection: proj,
     totalDisplay: proj ? proj.totalDisplay : formatToHitDisplay(ti.bonus, []),
     rollMode: proj ? proj.rollMode : (synAdv ? "advantage" : "normal"),
     advSources: proj ? proj.advSources : eA, disSources: proj ? proj.disSources : []
    };
   }
   const rc = a.cost || {};
   const ts = (o.fromUseAnObject && (az === "action" || az === "free")) ? "action" : (rc.turnSlot || (_IU_SLOTS[az] ? az : null));
   const cIt = Boolean(rc.consumeItem), cQty = cIt ? Math.max(1, Math.trunc(Number(rc.consumeQty) || 1)) : 0;
   const chg = Math.max(0, Math.trunc(Number(rc.charges) || 0));
   const pid = String(rc.pool || "").trim(), pAmt = pid ? Math.max(1, Math.trunc(Number(rc.poolAmount) || 1)) : 0;
   const blk = [], wrn = [];
   if (a.requiresEquipped && !it?.equipped) blk.push("Must be equipped");
   if (chk?.toolProficiency && chk.toolRank < 1) (a.requiresProficiency ? blk : wrn).push((a.requiresProficiency ? "Requires proficiency with " : "Not proficient with ") + chk.toolProficiency);
   if (cIt && trk && itemQty < cQty) blk.push("Requires " + cQty + " " + nm + " (" + itemQty + " remaining)");
   if (chg > 0 && (cCur === null || cCur < chg)) blk.push("Requires " + chg + " charge(s) (" + (cCur === null ? 0 : cCur) + " remaining)");
   if (pid) { const pr = resList.find(r => r?.id === pid), pv = pr ? Number(pr.value || 0) : 0; if (!pr || pv < pAmt) blk.push("Insufficient " + (pr?.name || pid) + " (" + pv + " remaining)"); }
   if (te && ts && te[_IU_SLOTS[ts]]) blk.push((ts === "bonus" ? "Bonus Action" : (ts === "reaction" ? "Reaction" : "Action")) + " already spent this turn");
   if (a.restSpecialUse && sess.restToolSpecialUsed) blk.push("Already used a tool's rest special use this rest");
   const ro = a.outcome || {}, pH = ro.healFormula ? parseDiceFormula(ip(ro.healFormula)) : null;
   return {
    id, label: String(a.label || id).trim(), summary: ip(a.summary || ""), actionZone: az, check: chk,
    cost: { consumeItem: cIt, consumeQty: cQty, charges: chg, pool: pid, poolAmount: pAmt, turnSlot: ts },
    outcome: { successNote: ip(ro.successNote || ""), failNote: ip(ro.failNote || ""), applyEffect: ro.applyEffect ? { ...ro.applyEffect } : null, toggleEffect: ro.toggleEffect ? { ...ro.toggleEffect } : null, condition: String(ro.condition || "").trim(), healFormula: pH ? formatDiceFormula(pH) : "", healParsed: pH, delegateTo: String(ro.delegateTo || "").trim() },
    requiresEquipped: Boolean(a.requiresEquipped), requiresProficiency: Boolean(a.requiresProficiency), restSpecialUse: Boolean(a.restSpecialUse),
    ...(a.outOfCombatOnly === true ? { outOfCombatOnly: true } : {}),
    canUse: !blk.length, blockedReasons: blk, warnings: wrn
   };
  });
  return { itemName: nm, itemId: String(it?.id || ""), rule: cat || null, hasRule: true, itemQty, charges: cCur, chargesMax: cMax, activities };
 }

 function _cloneIuSession(s) {
  const o = s && typeof s === "object" ? s : {};
  return {
   ...o,
   equipped: (o.equipped || []).map(e => e && typeof e === "object" ? { ...e } : e),
   effects: (o.effects || []).map(e => e && typeof e === "object" ? { ...e } : e),
   conditions: (o.conditions || []).map(c => c && typeof c === "object" ? { ...c } : c),
   endedInnateConcentrations: Array.isArray(o.endedInnateConcentrations) ? o.endedInnateConcentrations.slice() : o.endedInnateConcentrations,
   deployables: Array.isArray(o.deployables) ? o.deployables.map(d => (d && typeof d === "object" ? { ...d } : d)) : o.deployables,
   spent: { ...(o.spent || {}) },
   highLevelCasting: o.highLevelCasting ? { ...o.highLevelCasting } : o.highLevelCasting,
   statblockState: o.statblockState && typeof o.statblockState === "object" ? { ...o.statblockState, rechargeSpent: o.statblockState.rechargeSpent ? { ...o.statblockState.rechargeSpent } : o.statblockState.rechargeSpent, limitedSpent: o.statblockState.limitedSpent ? { ...o.statblockState.limitedSpent } : o.statblockState.limitedSpent } : o.statblockState,
   playerCombat: o.playerCombat ? { ...o.playerCombat, turnEconomy: o.playerCombat.turnEconomy ? { ...o.playerCombat.turnEconomy } : o.playerCombat.turnEconomy } : o.playerCombat
  };
 }

 function _adjustIuResourcePool(ns, poolId, delta) {
  if (!ns || !poolId || !delta) return;
  if (poolId === "forcePoints") ns.forceUsed = Math.max(0, Number(ns.forceUsed || 0) + delta);
  else if (poolId === "techPoints") ns.techUsed = Math.max(0, Number(ns.techUsed || 0) + delta);
  else if (poolId === "superiority") ns.superiorityUsed = Math.max(0, Number(ns.superiorityUsed || 0) + delta);
  else if (poolId === "tempForce") ns.tempForce = Math.max(0, Number(ns.tempForce || 0) - delta);
  else if (poolId === "tempTech") ns.tempTech = Math.max(0, Number(ns.tempTech || 0) - delta);
  else if (poolId.startsWith("hlc:")) {
   if (!ns.highLevelCasting) ns.highLevelCasting = { level4: false, level5: false, level6: false, level7: false, level8: false, level9: false };
   ns.highLevelCasting[poolId.slice(4)] = delta > 0;
  } else if (poolId === "statblock:legendary") {
   if (!ns.statblockState || typeof ns.statblockState !== "object") ns.statblockState = {};
   ns.statblockState.legendaryUsed = Math.max(0, Number(ns.statblockState.legendaryUsed || 0) + delta);
  } else if (poolId.startsWith("statblock:rech:")) {
   if (!ns.statblockState || typeof ns.statblockState !== "object") ns.statblockState = {};
   if (!ns.statblockState.rechargeSpent) ns.statblockState.rechargeSpent = {};
   const rk = poolId.slice("statblock:rech:".length);
   if (delta > 0) ns.statblockState.rechargeSpent[rk] = true; else delete ns.statblockState.rechargeSpent[rk];
  } else if (poolId.startsWith("statblock:lim:")) {
   if (!ns.statblockState || typeof ns.statblockState !== "object") ns.statblockState = {};
   if (!ns.statblockState.limitedSpent) ns.statblockState.limitedSpent = {};
   const lk = poolId.slice("statblock:lim:".length);
   ns.statblockState.limitedSpent[lk] = Math.max(0, Number(ns.statblockState.limitedSpent[lk] || 0) + delta);
  } else {
   ns.spent[poolId] = Math.max(0, Number(ns.spent[poolId] || 0) + delta);
  }
 }

 function _findIuEquipIndex(eq, id, nm) {
  if (!Array.isArray(eq)) return -1;
  if (id) { const i = eq.findIndex(e => e && String(e.id || "") === String(id)); if (i >= 0) return i; }
  const t = normalizeName(nm);
  return t ? eq.findIndex(e => e && !e.stored && normalizeName(e.name) === t) : -1;
 }

 function createItemUsageFlowState(profile, session = null, item = null, opts = null) {
  const o = opts || {}, r = resolveItemUseRule(profile, session, item, o), acts = r.activities || [];
  const pre = String(o.preselectedActivityId || "").trim();
  const pk = (pre && acts.find(a => a.id === pre)) || (acts.length === 1 ? acts[0] : null);
  const hasSel = acts.length > 1 && !pre, hasChk = Boolean(pk?.check);
  const steps = [...(hasSel ? ["select"] : []), ...(!pk || hasChk ? ["check"] : []), "outcome"];
  return {
   itemName: r.itemName, itemId: r.itemId, fromUseAnObject: Boolean(o.fromUseAnObject),
   step: hasSel ? "select" : (hasChk ? "check" : "outcome"), steps, activities: acts,
   selectedActivityId: pk?.id || "", selectedAbility: pk?.check?.ability || "",
   useInspiration: Boolean(o.useInspiration),
   selectedCheckModIds: [...(o.selectedCheckModIds || [])],
   selectedPreRollTriggerIds: [...(o.selectedPreRollTriggerIds || [])],
   selectedConsumableBonusIds: [...(o.selectedConsumableBonusIds || [])],
   situationalMod: Math.trunc(Number(o.situationalMod) || 0),
   outcome: null, committed: false, spendLedger: null
  };
 }

 function applyItemUsageCommitPure(profile, session, flowState, commitOpts = null) {
  if (!flowState || typeof flowState !== "object") return { ok: false, error: "Missing flowState", session, flowState, turnEconomy: null };
  const o = commitOpts || {}, ns = _cloneIuSession(session);
  const eTe = o.turnEconomy ? { ...o.turnEconomy } : null;
  const te = eTe || (ns.playerCombat?.inInitiative ? ns.playerCombat.turnEconomy : null);
  const idx = _findIuEquipIndex(ns.equipped, flowState.itemId, flowState.itemName);
  const it = idx >= 0 ? ns.equipped[idx] : (o.item || { name: flowState.itemName, id: flowState.itemId });
  const useI = o.useInspiration !== undefined ? Boolean(o.useInspiration) : Boolean(flowState.useInspiration);
  const res = resolveItemUseRule(profile, ns, it, { abilityOverride: o.abilityOverride || flowState.selectedAbility, useInspiration: useI, selectedCheckModIds: flowState.selectedCheckModIds, selectedPreRollTriggerIds: flowState.selectedPreRollTriggerIds, selectedConsumableBonusIds: flowState.selectedConsumableBonusIds, situationalMod: flowState.situationalMod, fromUseAnObject: flowState.fromUseAnObject, turnEconomy: te });
  const act = res.activities.find(a => a.id === String(o.activityId || flowState.selectedActivityId || "").trim());
  if (!act || !act.canUse) return { ok: false, error: !act ? "Activity not found" : (act.blockedReasons[0] || "Blocked"), blockedReasons: act?.blockedReasons || [], session: ns, flowState, turnEconomy: eTe };
  const status = act.check ? (o.outcome === "failure" ? "failure" : "success") : "utility";
  const led = { itemIndex: idx, prevItem: idx >= 0 ? { ...ns.equipped[idx] } : null, itemRemoved: false, qtyConsumed: 0, chargesSpent: 0, poolId: "", poolSpent: 0, turnSlotSpent: null, turnSlotExternal: Boolean(eTe), inspirationSpent: false, restSpecialUseMarked: false, prevRestSpecialUsed: ns.restToolSpecialUsed || null, pushedEffects: [], toggledEffectPrev: null, addedCondition: "", consumableBonusesReceipt: null, consumedConsumableBonuses: [] };
  if (act.cost.consumeItem && isEquipmentConsumptionTracked(ns) && idx >= 0) {
   const q = Math.max(1, Math.trunc(Number(ns.equipped[idx].quantity ?? ns.equipped[idx].qty ?? 1)));
   led.qtyConsumed = act.cost.consumeQty;
   if (q > act.cost.consumeQty) {
    ns.equipped[idx].quantity = q - act.cost.consumeQty;
    if (ns.equipped[idx].qty !== undefined) ns.equipped[idx].qty = ns.equipped[idx].quantity;
    if (ns.equipped[idx].equippedQty !== undefined) { ns.equipped[idx].equippedQty = Math.min(ns.equipped[idx].equippedQty, ns.equipped[idx].quantity); ns.equipped[idx].equipped = ns.equipped[idx].equippedQty > 0; }
   } else { ns.equipped.splice(idx, 1); led.itemRemoved = true; }
  }
  if (act.cost.charges > 0 && idx >= 0 && !led.itemRemoved) {
   const c = Number.isFinite(Number(ns.equipped[idx].charges)) ? Math.trunc(Number(ns.equipped[idx].charges)) : res.chargesMax;
   ns.equipped[idx].charges = Math.max(0, c - act.cost.charges);
   led.chargesSpent = act.cost.charges;
  }
  if (act.cost.pool) { _adjustIuResourcePool(ns, act.cost.pool, act.cost.poolAmount); led.poolId = act.cost.pool; led.poolSpent = act.cost.poolAmount; }
  if (te && act.cost.turnSlot && !te[_IU_SLOTS[act.cost.turnSlot]]) { te[_IU_SLOTS[act.cost.turnSlot]] = true; led.turnSlotSpent = _IU_SLOTS[act.cost.turnSlot]; }
  if (useI && act.check && ns.inspiration === true) { ns.inspiration = false; led.inspirationSpent = true; }
  if (act.check && Array.isArray(flowState.selectedConsumableBonusIds) && flowState.selectedConsumableBonusIds.length) {
   const selCrbIds = new Set(flowState.selectedConsumableBonusIds.filter(Boolean).map(String));
   const eligibleCrb = Array.isArray(act.check.projection?.consumableRollBonuses)
    ? act.check.projection.consumableRollBonuses
    : (resolveConsumableRollBonuses(profile, ns, { domain: "check" }).eligible || []);
   const stagedCrb = eligibleCrb.filter(cb => cb && cb.id && selCrbIds.has(String(cb.id)));
   if (stagedCrb.length) {
    const cRes = consumeConsumableRollBonusesPure(ns, stagedCrb, { profile });
    if (cRes && cRes.consumedCount > 0) {
     led.consumableBonusesReceipt = cRes.receipt;
     const endedConcKeys = new Set(
      (Array.isArray(cRes.receipt?.endedConcentrations) ? cRes.receipt.endedConcentrations : [])
       .map(ec => normalizeName(ec?.powerName || ""))
       .filter(Boolean)
     );
     led.consumedConsumableBonuses = stagedCrb.map(cb => ({
      id: cb.id,
      label: cb.label || cb.effectName || "Bonus",
      bonusDisplay: cb.bonusDisplay || "",
      endedConcentration: endedConcKeys.has(normalizeName(cb.specEffectName || cb.effectName || cb.label || ""))
     }));
    }
   }
  }
  if (act.restSpecialUse) { ns.restToolSpecialUsed = { itemName: res.itemName, activityId: act.id }; led.restSpecialUseMarked = true; }
  if (status !== "failure") {
   const src = { kind: "equipment", name: res.itemName, detail: act.label };
   if (act.outcome.applyEffect) { const ef = { ...act.outcome.applyEffect, source: act.outcome.applyEffect.source || src }; ns.effects.push(ef); led.pushedEffects.push(ef); }
   if (act.outcome.toggleEffect) {
    const tn = normalizeName(act.outcome.toggleEffect.name || act.label);
    const ei = ns.effects.findIndex(e => e && normalizeName(e.name) === tn);
    if (ei >= 0) { led.toggledEffectPrev = { action: "removed", index: ei, entry: { ...ns.effects[ei] } }; ns.effects.splice(ei, 1); }
    else { const ef = { ...act.outcome.toggleEffect, name: act.outcome.toggleEffect.name || act.label, source: act.outcome.toggleEffect.source || src }; ns.effects.push(ef); led.toggledEffectPrev = { action: "added", entry: ef }; }
   }
   if (act.outcome.condition && !ns.conditions.some(c => normalizeName(typeof c === "string" ? c : c?.name) === normalizeName(act.outcome.condition))) { ns.conditions.push(act.outcome.condition); led.addedCondition = act.outcome.condition; }
  }
  return { ok: true, session: ns, flowState: { ...flowState, selectedActivityId: act.id, selectedAbility: act.check?.ability || flowState.selectedAbility, useInspiration: useI, step: "outcome", outcome: status, committed: true, spendLedger: led }, turnEconomy: eTe, activity: act, outcomeStatus: status };
 }

 function refundItemUsageStepPure(session, flowState, targetStep = null, opts = null) {
  const ns = _cloneIuSession(session), o = opts || {}, eTe = o.turnEconomy ? { ...o.turnEconomy } : null;
  if (!flowState || typeof flowState !== "object") return { refunded: false, session: ns, flowState, turnEconomy: eTe };
  const led = flowState.spendLedger, nextStep = targetStep || (flowState.steps?.[0] || "select");
  if (!flowState.committed || !led) return { refunded: false, session: ns, flowState: { ...flowState, step: nextStep, outcome: null, committed: false, spendLedger: null }, turnEconomy: eTe };
  if (led.prevItem && led.itemIndex >= 0) {
   if (led.itemRemoved) ns.equipped.splice(Math.min(led.itemIndex, ns.equipped.length), 0, { ...led.prevItem });
   else if (ns.equipped[led.itemIndex]) ns.equipped[led.itemIndex] = { ...led.prevItem };
  }
  if (led.poolId && led.poolSpent > 0) _adjustIuResourcePool(ns, led.poolId, -led.poolSpent);
  if (led.turnSlotSpent) { const te = led.turnSlotExternal ? eTe : ns.playerCombat?.turnEconomy; if (te) te[led.turnSlotSpent] = false; }
  if (led.inspirationSpent) ns.inspiration = true;
  if (led.consumableBonusesReceipt) refundConsumableRollBonusesPure(ns, led.consumableBonusesReceipt);
  if (led.restSpecialUseMarked) { if (led.prevRestSpecialUsed) ns.restToolSpecialUsed = led.prevRestSpecialUsed; else delete ns.restToolSpecialUsed; }
  for (const pe of (led.pushedEffects || [])) { for (let i = ns.effects.length - 1; i >= 0; i--) { const e = ns.effects[i]; if (e && e.name === pe.name && e.source?.name === pe.source?.name) { ns.effects.splice(i, 1); break; } } }
  if (led.toggledEffectPrev) {
   if (led.toggledEffectPrev.action === "added") { const i = ns.effects.findIndex(e => e && normalizeName(e.name) === normalizeName(led.toggledEffectPrev.entry?.name)); if (i >= 0) ns.effects.splice(i, 1); }
   else if (led.toggledEffectPrev.action === "removed" && led.toggledEffectPrev.entry) ns.effects.splice(Math.min(led.toggledEffectPrev.index, ns.effects.length), 0, { ...led.toggledEffectPrev.entry });
  }
  if (led.addedCondition) { const i = ns.conditions.findIndex(c => normalizeName(typeof c === "string" ? c : c?.name) === normalizeName(led.addedCondition)); if (i >= 0) ns.conditions.splice(i, 1); }
  return { refunded: true, session: ns, flowState: { ...flowState, step: nextStep, outcome: null, committed: false, spendLedger: null }, turnEconomy: eTe };
 }

/* ── Companion onPowerCast Reaction Power-Boost Resolver (Pass M8p.18e) ── */
function _teCompHasNoReactionCondition(comp) {
  if (!comp || typeof comp !== "object") return true;
  if (Number.isFinite(Number(comp.hp)) && comp.hp !== "" && comp.hp !== null && comp.hp !== undefined && Number(comp.hp) <= 0) {
    return true;
  }
  const lists = [
    Array.isArray(comp.conditions) ? comp.conditions : [],
    Array.isArray(comp.effects) ? comp.effects : []
  ];
  for (const list of lists) {
    for (const entry of list) {
      if (!entry) continue;
      if (typeof entry === "object" && entry.isCondition === false) continue;
      const raw = typeof entry === "string"
        ? entry
        : (entry.condition || entry.name || entry.id || "");
      const norm = String(raw).trim().toLowerCase();
      if (norm && TURN_ECONOMY_NO_REACTION_CONDITIONS.has(norm)) return true;
    }
  }
  return false;
}

function _teCompGetTurnEconomy(comp, session, opts = {}) {
  const cid = String(comp?.id || "");
  if (opts?.companionTurnEconomyById && cid && _teIsPlainObj(opts.companionTurnEconomyById[cid])) {
    return opts.companionTurnEconomyById[cid];
  }
  const pcComp = session?.playerCombat?.companions?.[cid];
  if (pcComp && _teIsPlainObj(pcComp.turnEconomy)) return pcComp.turnEconomy;
  return null;
}

function _teCompIsReactionAvailable(comp, session, opts = {}) {
  if (!comp || typeof comp !== "object") return false;
  if (comp.reactionUsed === true) return false;
  const te = _teCompGetTurnEconomy(comp, session, opts);
  if (te && te.reactionUsed === true) return false;
  return true;
}

function _teCompIterTraitEntries(comp) {
  const out = [];
  if (!comp || typeof comp !== "object") return out;
  const sb = comp.statblock && typeof comp.statblock === "object" ? comp.statblock : null;
  for (const t of (Array.isArray(sb?.traits) ? sb.traits : [])) {
    if (t && typeof t === "object") out.push({ entry: t, bucket: "trait" });
  }
  for (const r of (Array.isArray(sb?.reactions) ? sb.reactions : [])) {
    if (r && typeof r === "object") out.push({ entry: r, bucket: "reaction" });
  }
  for (const t of (Array.isArray(comp.traits) ? comp.traits : [])) {
    if (t && typeof t === "object") out.push({ entry: t, bucket: "trait" });
  }
  for (const r of (Array.isArray(comp.reactions) ? comp.reactions : [])) {
    if (r && typeof r === "object") out.push({ entry: r, bucket: "reaction" });
  }
  if (_teIsPlainObj(comp.selectedTraitSnapshots)) {
    for (const snap of Object.values(comp.selectedTraitSnapshots)) {
      if (snap && typeof snap === "object") out.push({ entry: snap, bucket: "selectedTrait" });
    }
  }
  return out;
}

function _teCompEvalWithinRange(comp, rangeFeet, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  if (o.withinRange !== undefined) return Boolean(o.withinRange);
  const compId = String(comp?.id || "");
  const distVal = o.distanceByCompanionId && compId && compId in o.distanceByCompanionId
    ? o.distanceByCompanionId[compId]
    : o.distanceFeet;
  if (distVal !== undefined && distVal !== null && distVal !== "" && Number.isFinite(Number(distVal)) && rangeFeet > 0) {
    return Number(distVal) <= rangeFeet;
  }
  return true;
}

function _teCompResolveBoostPool(profile, session, comp, entry, grant) {
  const resourceId = String(grant?.resourceId || grant?.cost?.resourceId || "").trim();
  const rawCost = grant?.cost?.amount;
  const costAmount = Number.isFinite(Number(rawCost)) ? Math.max(0, Number(rawCost)) : (resourceId ? 1 : 0);

  if (resourceId) {
    const ownerPools = profile ? (characterResources(profile, session) || []) : [];
    const ownerPool = _teFindInitiativeResourcePool(ownerPools, resourceId, grant?.name || "");
    if (ownerPool) {
      const canonicalId = String(ownerPool.id);
      const max = Math.max(0, Number(ownerPool.max) || 0);
      const spent = Math.max(0, Number(session?.spent?.[canonicalId] ?? session?.spent?.[resourceId]) || 0);
      const remaining = Number.isFinite(Number(ownerPool.remaining))
        ? Math.max(0, Number(ownerPool.remaining))
        : Math.max(0, max - spent);
      return {
        poolOwner: "owner",
        resourceId: canonicalId,
        poolName: String(ownerPool.name || grant?.name || canonicalId),
        limitedKey: "",
        poolStorage: "session.spent",
        max,
        spent,
        remaining,
        costAmount: Math.max(1, costAmount)
      };
    }

    const explicitMax = Number(grant?.maxUses ?? entry?.usesPerDay ?? entry?.uses ?? entry?.maxUses);
    const hasCompSpent = _teIsPlainObj(comp?.spent) && Object.prototype.hasOwnProperty.call(comp.spent, resourceId);
    const hasCompLim = _teIsPlainObj(comp?.limitedSpent) && Object.prototype.hasOwnProperty.call(comp.limitedSpent, resourceId);
    if (Number.isFinite(explicitMax) && explicitMax > 0 || hasCompSpent || hasCompLim) {
      const max = Number.isFinite(explicitMax) && explicitMax > 0 ? Math.floor(explicitMax) : null;
      const poolStorage = hasCompLim && !hasCompSpent ? "comp.limitedSpent" : "comp.spent";
      const spent = poolStorage === "comp.limitedSpent"
        ? Math.max(0, Number(comp?.limitedSpent?.[resourceId]) || 0)
        : Math.max(0, Number(comp?.spent?.[resourceId]) || 0);
      const remaining = max === null ? null : Math.max(0, max - spent);
      return {
        poolOwner: "companion",
        resourceId,
        poolName: String(entry?.name || grant?.name || resourceId),
        limitedKey: poolStorage === "comp.limitedSpent" ? resourceId : "",
        poolStorage,
        max,
        spent,
        remaining,
        costAmount: Math.max(1, costAmount)
      };
    }
  }

  const localMax = Number(grant?.maxUses ?? entry?.usesPerDay ?? entry?.uses ?? entry?.maxUses);
  if (Number.isFinite(localMax) && localMax > 0) {
    const limitedKey = String(entry?.id || normalizeName(entry?.name || grant?.name || "boost"));
    const max = Math.floor(localMax);
    const spent = Math.max(0, Number(comp?.limitedSpent?.[limitedKey]) || 0);
    return {
      poolOwner: "companion",
      resourceId: "",
      poolName: String(entry?.name || grant?.name || limitedKey),
      limitedKey,
      poolStorage: "comp.limitedSpent",
      max,
      spent,
      remaining: Math.max(0, max - spent),
      costAmount: Math.max(1, costAmount || 1)
    };
  }

  return {
    poolOwner: "none",
    resourceId: "",
    poolName: "",
    limitedKey: "",
    poolStorage: "none",
    max: null,
    spent: 0,
    remaining: null,
    costAmount: 0
  };
}

function collectCompanionOnPowerCastBoosts(profile, session, power, opts = {}) {
  if (!session || !power || !Array.isArray(session.companions) || !session.companions.length) return [];
  const o = opts && typeof opts === "object" ? opts : {};
  const effLvl = Number.isFinite(Number(o.castLevel)) ? Number(o.castLevel) : (Number(power.level) || 0);
  let rolls = Array.isArray(o.stats?.rolls) ? o.stats.rolls : null;
  if (!rolls && profile) {
    const computed = resolvePowerCombatStats(power, effLvl, castingStats(profile, session), profile, session);
    rolls = Array.isArray(computed?.rolls) ? computed.rolls : [];
  }
  if (!rolls) rolls = [];

  const out = [];
  const seen = new Set();

  for (const comp of session.companions) {
    if (!comp || typeof comp !== "object" || !comp.id) continue;
    const compId = String(comp.id);
    const compName = String(comp.name || "Companion");
    const hpDown = Number.isFinite(Number(comp.hp)) && comp.hp !== "" && comp.hp !== null && comp.hp !== undefined && Number(comp.hp) <= 0;
    const noRxCond = !hpDown && _teCompHasNoReactionCondition(comp);
    const reactionAvailable = _teCompIsReactionAvailable(comp, session, o);
    const bonded = comp.bonded !== false;

    for (const { entry, bucket } of _teCompIterTraitEntries(comp)) {
      const effects = Array.isArray(entry.effects) ? entry.effects : [];
      for (const ef of effects) {
        if (!ef || ef.type !== "actionGrant") continue;
        if (String(ef.zone || "").toLowerCase() !== "reaction") continue;
        const trig = ef.triggerEvent;
        const matchesOnPowerCast = Array.isArray(trig)
          ? trig.includes("onPowerCast")
          : trig === "onPowerCast";
        if (!matchesOnPowerCast) continue;
        if (!ef.castModifier || typeof ef.castModifier !== "object") continue;
        if (!matchesCastingScope(ef.castingScope, power, rolls, effLvl)) continue;

        const grantName = String(ef.name || entry.name || "Companion Boost");
        const dedupKey = `${compId}::${normalizeName(grantName)}`;
        if (seen.has(dedupKey)) continue;
        seen.add(dedupKey);

        const requiresBonded = Boolean(ef.requiresBonded);
        const rangeFeet = Number.isFinite(Number(ef.rangeFeet)) && Number(ef.rangeFeet) > 0
          ? Number(ef.rangeFeet)
          : (Number.isFinite(Number(comp.bondRadius)) && Number(comp.bondRadius) > 0 ? Number(comp.bondRadius) : 0);

        const withinRange = _teCompEvalWithinRange(comp, rangeFeet, o);

        const pool = _teCompResolveBoostPool(profile, session, comp, entry, ef);
        const exhausted = pool.remaining !== null && pool.remaining < pool.costAmount;

        let blockedReason = "";
        if (hpDown) blockedReason = "Companion is at 0 HP";
        else if (noRxCond) blockedReason = "Companion cannot take reactions";
        else if (requiresBonded && !bonded) blockedReason = "Companion is not bonded";
        else if (!withinRange) blockedReason = rangeFeet > 0 ? `Outside ${rangeFeet} ft. bond radius` : "Out of range";
        else if (!reactionAvailable) blockedReason = "Companion reaction already spent";
        else if (exhausted) blockedReason = "No uses remaining";

        const rawShort = String(ef.castModifier.shortEffect || ef.summary || "").trim();
        const shortEffect = (rawShort && profile)
          ? interpolateRuleTokens(rawShort, profile, session, { power, alignment: power.alignment || "" })
          : rawShort;
        const levelBonus = ef.castModifier.kind === "levelBonus"
          ? Math.max(1, Number(ef.castModifier.levelBonus) || 1)
          : 0;

        const desc = {
          id: `comp-boost:${compId}:${normalizeName(grantName)}`,
          companionId: compId,
          companionName: compName,
          grantName,
          traitName: String(entry.name || grantName),
          source: { kind: "companion", bucket, companionId: compId, companionName: compName, name: String(entry.name || grantName) },
          castModifier: _teClone(ef.castModifier),
          castingScope: ef.castingScope ? _teClone(ef.castingScope) : null,
          levelBonus,
          noExtraPoints: Boolean(ef.castModifier.noExtraPoints),
          canExceedMaxLevel: Boolean(ef.castModifier.canExceedMaxLevel),
          rangeFeet,
          requiresBonded,
          bonded,
          usesReaction: true,
          reactionAvailable,
          resourceId: pool.resourceId,
          poolOwner: pool.poolOwner,
          poolName: pool.poolName,
          poolStorage: pool.poolStorage,
          limitedKey: pool.limitedKey,
          remaining: pool.remaining,
          max: pool.max,
          costAmount: pool.costAmount,
          eligible: true,
          available: !blockedReason,
          blockedReason,
          shortEffect,
          summary: String(ef.summary || "")
        };
        if (o.availableOnly && !desc.available) continue;
        out.push(desc);
      }
    }
  }
  return out;
}

function spendCompanionOnPowerCastBoostPure(profile, session, boostOrId, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  const nextCompTeMap = _teIsPlainObj(o.companionTurnEconomyById)
    ? (o.mutateInPlace ? o.companionTurnEconomyById : _teClone(o.companionTurnEconomyById))
    : null;
  const effOpts = nextCompTeMap ? { ...o, companionTurnEconomyById: nextCompTeMap } : o;
  const fail = reason => ({
    ok: false,
    reason,
    session: nextSession,
    receipt: null,
    ...(nextCompTeMap ? { companionTurnEconomyById: nextCompTeMap } : {})
  });

  if (!nextSession || !Array.isArray(nextSession.companions)) {
    return fail("No companions available");
  }

  let boost = null;
  if (boostOrId && typeof boostOrId === "object") {
    const liveList = effOpts.power
      ? collectCompanionOnPowerCastBoosts(profile, nextSession, effOpts.power, effOpts)
      : null;
    const liveMatch = liveList ? liveList.find(b => b.id === boostOrId.id) : null;
    boost = liveMatch || boostOrId;
  } else if (typeof boostOrId === "string" && boostOrId.trim()) {
    if (!effOpts.power) {
      return fail("Power required to resolve boost ID");
    }
    boost = collectCompanionOnPowerCastBoosts(profile, nextSession, effOpts.power, effOpts).find(b => b.id === boostOrId.trim()) || null;
  }

  if (!boost || !boost.companionId) {
    return fail("Boost not found or ineligible");
  }
  if (Array.isArray(effOpts.alreadySpentIds) && effOpts.alreadySpentIds.includes(boost.id)) {
    return fail("Boost already spent");
  }

  const comp = nextSession.companions.find(c => c && String(c.id) === String(boost.companionId));
  if (!comp) {
    return fail("Companion not found");
  }

  if (boost.available === false) {
    return fail(boost.blockedReason || "Boost unavailable");
  }
  if (_teCompHasNoReactionCondition(comp)) {
    return fail("Companion cannot take reactions");
  }
  if (boost.requiresBonded && comp.bonded === false) {
    return fail("Companion is not bonded");
  }
  const effRange = Number.isFinite(Number(boost.rangeFeet)) && Number(boost.rangeFeet) > 0
    ? Number(boost.rangeFeet)
    : (Number.isFinite(Number(comp.bondRadius)) && Number(comp.bondRadius) > 0 ? Number(comp.bondRadius) : 0);
  if (!_teCompEvalWithinRange(comp, effRange, effOpts)) {
    return fail(effRange > 0 ? `Outside ${effRange} ft. bond radius` : "Out of range");
  }
  if (!_teCompIsReactionAvailable(comp, nextSession, effOpts)) {
    return fail("Companion reaction already spent");
  }

  const amount = Math.max(0, Number(boost.costAmount) || 0);
  const poolOwner = String(boost.poolOwner || "none");
  const resourceId = String(boost.resourceId || "");
  const limitedKey = String(boost.limitedKey || "");
  let poolStorage = String(boost.poolStorage || "none");
  let prevSpent = 0;

  if (poolOwner === "owner" && resourceId && amount > 0) {
    poolStorage = "session.spent";
    prevSpent = Math.max(0, Number(nextSession.spent?.[resourceId]) || 0);
    if (boost.max !== null && boost.max !== undefined && prevSpent + amount > Number(boost.max)) {
      return fail("No uses remaining");
    }
  } else if (poolOwner === "companion" && amount > 0) {
    if (poolStorage === "comp.spent" && resourceId) {
      prevSpent = Math.max(0, Number(comp.spent?.[resourceId]) || 0);
    } else {
      poolStorage = "comp.limitedSpent";
      const k = limitedKey || resourceId;
      prevSpent = Math.max(0, Number(comp.limitedSpent?.[k]) || 0);
    }
    if (boost.max !== null && boost.max !== undefined && prevSpent + amount > Number(boost.max)) {
      return fail("No uses remaining");
    }
  }

  const compTe = _teCompGetTurnEconomy(comp, nextSession, effOpts);
  const receipt = {
    applied: true,
    refunded: false,
    boostId: String(boost.id || ""),
    companionId: String(comp.id),
    grantName: String(boost.grantName || ""),
    usesReaction: true,
    prevReactionUsed: Boolean(comp.reactionUsed),
    hasCompTe: Boolean(compTe),
    prevCompTeReactionUsed: compTe ? Boolean(compTe.reactionUsed) : false,
    prevCompTeReactionsSpent: compTe ? Math.max(0, Number(compTe.reactionsSpentThisRound) || 0) : 0,
    poolOwner,
    poolStorage,
    resourceId,
    limitedKey,
    prevSpent,
    amountSpent: amount
  };

  // Atomic commit
  comp.reactionUsed = true;
  if (compTe) {
    compTe.reactionUsed = true;
    compTe.reactionsSpentThisRound = Math.max(0, Number(compTe.reactionsSpentThisRound) || 0) + 1;
  }
  if (poolOwner === "owner" && resourceId && amount > 0) {
    if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
    nextSession.spent[resourceId] = prevSpent + amount;
  } else if (poolOwner === "companion" && amount > 0) {
    if (poolStorage === "comp.spent" && resourceId) {
      if (!_teIsPlainObj(comp.spent)) comp.spent = {};
      comp.spent[resourceId] = prevSpent + amount;
    } else {
      const k = limitedKey || resourceId;
      if (k) {
        if (!_teIsPlainObj(comp.limitedSpent)) comp.limitedSpent = {};
        comp.limitedSpent[k] = prevSpent + amount;
      }
    }
  }

  return {
    ok: true,
    session: nextSession,
    receipt,
    boost,
    ...(nextCompTeMap ? { companionTurnEconomyById: nextCompTeMap } : {})
  };
}

function refundCompanionOnPowerCastBoostPure(session, receipt, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  const nextCompTeMap = _teIsPlainObj(o.companionTurnEconomyById)
    ? (o.mutateInPlace ? o.companionTurnEconomyById : _teClone(o.companionTurnEconomyById))
    : null;
  const effOpts = nextCompTeMap ? { ...o, companionTurnEconomyById: nextCompTeMap } : o;
  if (!session || !receipt || typeof receipt !== "object" || !receipt.applied) {
    return {
      ok: false,
      reason: "Missing or unapplied receipt",
      session: nextSession,
      refunded: false,
      ...(nextCompTeMap ? { companionTurnEconomyById: nextCompTeMap } : {})
    };
  }
  if (receipt.refunded) {
    return {
      ok: false,
      reason: "Receipt already refunded",
      session: nextSession,
      refunded: false,
      ...(nextCompTeMap ? { companionTurnEconomyById: nextCompTeMap } : {})
    };
  }

  const comp = Array.isArray(nextSession.companions)
    ? nextSession.companions.find(c => c && String(c.id) === String(receipt.companionId))
    : null;
  if (comp) {
    comp.reactionUsed = Boolean(receipt.prevReactionUsed);
    const compTe = _teCompGetTurnEconomy(comp, nextSession, effOpts);
    if (receipt.hasCompTe && compTe) {
      compTe.reactionUsed = Boolean(receipt.prevCompTeReactionUsed);
      compTe.reactionsSpentThisRound = Math.max(0, Number(receipt.prevCompTeReactionsSpent) || 0);
    }
  }

  if (receipt.amountSpent > 0) {
    if (receipt.poolOwner === "owner" && receipt.resourceId) {
      if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
      if (receipt.prevSpent > 0) nextSession.spent[receipt.resourceId] = receipt.prevSpent;
      else delete nextSession.spent[receipt.resourceId];
    } else if (receipt.poolOwner === "companion" && comp) {
      if (receipt.poolStorage === "comp.spent" && receipt.resourceId) {
        if (!_teIsPlainObj(comp.spent)) comp.spent = {};
        if (receipt.prevSpent > 0) comp.spent[receipt.resourceId] = receipt.prevSpent;
        else delete comp.spent[receipt.resourceId];
      } else {
        const k = receipt.limitedKey || receipt.resourceId;
        if (k) {
          if (!_teIsPlainObj(comp.limitedSpent)) comp.limitedSpent = {};
          if (receipt.prevSpent > 0) comp.limitedSpent[k] = receipt.prevSpent;
          else delete comp.limitedSpent[k];
        }
      }
    }
  }

  return {
    ok: true,
    session: nextSession,
    refunded: true,
    receipt: { ...receipt, refunded: true },
    ...(nextCompTeMap ? { companionTurnEconomyById: nextCompTeMap } : {})
  };
}

function _drPoolFieldForPool(pool) {
  const p = String(pool || "").trim().toLowerCase();
  if (p === "force" || p === "forcepoints") return "forceUsed";
  if (p === "tech" || p === "techpoints") return "techUsed";
  if (p === "superiority" || p === "superioritydice") return "superiorityUsed";
  if (p === "focus" || p === "focuspoints") return "focusUsed";
  return null;
}

function _drGetPoolRemaining(profile, sess, pool, resourceId) {
  const p = String(pool || "").trim().toLowerCase();
  if (p === "resource" && resourceId) {
    const spent = Math.max(0, Number(sess?.spent?.[resourceId]) || 0);
    const pools = profile ? characterResources(profile, sess) : [];
    const match = Array.isArray(pools) ? pools.find(pl => pl && pl.id === resourceId) : null;
    if (match && Number.isFinite(Number(match.max))) {
      return { remaining: Math.max(0, Number(match.max) - spent), max: Number(match.max), spent, storage: "spent", key: resourceId };
    }
    return { remaining: null, max: null, spent, storage: "spent", key: resourceId };
  }
  const field = _drPoolFieldForPool(p);
  if (field) {
    const spent = Math.max(0, Number(sess?.[field]) || 0);
    const pools = profile ? characterResources(profile, sess) : [];
    const matchId = field === "forceUsed" ? "forcePoints" : field === "techUsed" ? "techPoints" : field === "superiorityUsed" ? "superiorityDice" : "focusPoints";
    const match = Array.isArray(pools) ? pools.find(pl => pl && (pl.id === matchId || String(pl.id || "").toLowerCase() === p)) : null;
    if (match && Number.isFinite(Number(match.max))) {
      return { remaining: Math.max(0, Number(match.max) - spent), max: Number(match.max), spent, storage: "field", key: field };
    }
    return { remaining: null, max: null, spent, storage: "field", key: field };
  }
  return null;
}

function _drTriggerScopeMatches(grantScope, ctxScope) {
  const g = String(grantScope || "any").trim().toLowerCase();
  if (!ctxScope) return true;
  const c = String(ctxScope || "").trim().toLowerCase();
  if (!c || g === "any") return true;
  if (g === c) return true;
  if (g === "techpowerorfeature" && (c === "techpower" || c === "feature" || c === "techpowerorfeature")) return true;
  return false;
}

function _drBuildRequirementCues(dr, ga) {
  const cues = [];
  if (dr.requiresRageDamage) cues.push("Requires Rage damage");
  if (Array.isArray(dr.targetCreatureTypes) && dr.targetCreatureTypes.length) cues.push("Target: " + dr.targetCreatureTypes.join(" / "));
  if (dr.requiresQuarry) cues.push("Requires Quarry");
  if (dr.requiresHidden) cues.push("Requires Hidden");
  if (dr.requiresTargetLargerThanSelf) cues.push("Target larger than self");
  if (dr.requiresForceblade) cues.push("Requires Forceblade");
  if (dr.firstDamageOnTurn) cues.push("First damage on your turn");
  if (dr.requiresDamagedSinceLastTurn) cues.push("Damaged since last turn");
  if (dr.includesTempHP) cues.push("Includes temp HP");
  if (dr.extraFlatPrompt === "halfDamageTaken") cues.push("Add half damage taken");
  if (dr.sourceActor === "companion") cues.push("Companion / turret damage");
  if (Number.isFinite(Number(dr.maxRangeFeet)) && Number(dr.maxRangeFeet) > 0) cues.push(`Max range ${Number(dr.maxRangeFeet)} ft`);
  if (Number.isFinite(Number(dr.secondaryTargetRangeFeet)) && Number(dr.secondaryTargetRangeFeet) > 0) cues.push(`Secondary target within ${Number(dr.secondaryTargetRangeFeet)} ft`);
  if (dr.aoeSplash && Number.isFinite(Number(dr.aoeSplash.size))) cues.push(`${Number(dr.aoeSplash.size)}-ft ${String(dr.aoeSplash.shape || "radius")} splash`);
  if (dr.selfResistanceDuration) cues.push("Grants self resistance");
  if (ga.ownTurnOnly) cues.push("Own turn only");
  return cues;
}

function _drResolveDamageType(dmg, choices, primaryDamageType, requestedType = "", preserveTokenFallback = false) {
  const ch = Array.isArray(choices) ? choices.map(t => String(t || "").trim()).filter(Boolean) : [];
  const req = requestedType ? String(requestedType).trim() : "";
  if (req && (!ch.length || ch.some(t => t.toLowerCase() === req.toLowerCase()))) return req;
  const raw = (dmg && typeof dmg.damageType === "string") ? dmg.damageType.trim() : "";
  const rawLow = raw.toLowerCase();
  if (rawLow === "same" || rawLow === "weapon") {
    return primaryDamageType || (preserveTokenFallback ? rawLow : "");
  }
  if (ch.length) {
    if (raw && ch.some(t => t.toLowerCase() === rawLow)) return raw;
    return ch[0];
  }
  return raw;
}

function resolveDamageRiders(profile, session = null, ctx = {}, opts = {}) {
  if (!profile || typeof profile !== "object") return { eligible: [], all: [] };
  const sess = (session && typeof session === "object") ? session : {};
  const c = (ctx && typeof ctx === "object") ? ctx : {};
  const o = (opts && typeof opts === "object") ? opts : {};
  const hideUnavailable = Boolean(o.hideUnavailable);
  const te = (c.turnEconomy && typeof c.turnEconomy === "object")
    ? c.turnEconomy
    : ((sess.playerCombat && sess.playerCombat.turnEconomy && typeof sess.playerCombat.turnEconomy === "object")
      ? sess.playerCombat.turnEconomy
      : ((sess.turnEconomy && typeof sess.turnEconomy === "object") ? sess.turnEconomy : {}));
  const usedTurn = (te.freeInterruptsUsedTurn && typeof te.freeInterruptsUsedTurn === "object") ? te.freeInterruptsUsedTurn : {};
  const usedRound = (te.freeInterruptsUsedRound && typeof te.freeInterruptsUsedRound === "object") ? te.freeInterruptsUsedRound : {};

  const ctxScope = c.scope != null ? String(c.scope).trim() : "";
  const ctxDamageTypes = Array.isArray(c.damageTypes)
    ? c.damageTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
    : (c.primaryDamageType ? [String(c.primaryDamageType).trim().toLowerCase()] : []);
  const primaryDamageType = c.primaryDamageType ? String(c.primaryDamageType).trim() : (ctxDamageTypes[0] || "");
  const ctxPowerTier = c.powerTier != null ? String(c.powerTier).trim().toLowerCase() : "";
  const ctxPowerDelivery = c.powerDelivery != null ? String(c.powerDelivery).trim().toLowerCase() : "";
  const ctxTriggerSource = c.triggerSource != null ? String(c.triggerSource).trim().toLowerCase() : "";
  const ctxTargetType = c.targetCreatureType != null ? String(c.targetCreatureType).trim().toLowerCase() : "";

  const granted = resolveGrantedActions(profile, sess, { hideUnavailable: false });
  const all = [];
  const eligible = [];
  const seenKeys = new Set();

  for (const ga of granted) {
    if (!ga || !ga.routedDamageRider || !ga.damageRider) continue;
    const dr = ga.damageRider;
    const cKey = ga.canonicalKey || canonicalActionKey(ga.name || ga.title || "");
    if (!cKey || seenKeys.has(cKey)) continue;
    seenKeys.add(cKey);

    const scopeOk = _drTriggerScopeMatches(ga.triggerScope, ctxScope);
    const triggerDmgTypes = Array.isArray(ga.triggerDamageTypes)
      ? ga.triggerDamageTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
      : [];
    const dmgTypeOk = !triggerDmgTypes.length || !ctxDamageTypes.length || triggerDmgTypes.some(t => ctxDamageTypes.includes(t));
    const tierOk = !dr.powerTier || !ctxPowerTier || String(dr.powerTier).trim().toLowerCase() === ctxPowerTier;
    const deliveryOk = !Array.isArray(dr.powerDelivery) || !dr.powerDelivery.length || !ctxPowerDelivery || dr.powerDelivery.some(d => String(d || "").trim().toLowerCase() === ctxPowerDelivery);
    const srcOk = !Array.isArray(dr.triggerSources) || !dr.triggerSources.length || !ctxTriggerSource || dr.triggerSources.some(s => String(s || "").trim().toLowerCase() === ctxTriggerSource);
    const ownTurnOk = !ga.ownTurnOnly || c.isOwnTurn !== false;

    const targetTypes = Array.isArray(dr.targetCreatureTypes)
      ? dr.targetCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
      : [];
    const targetTypeMatches = !targetTypes.length || !ctxTargetType ? null : targetTypes.includes(ctxTargetType);

    const cadence = String(ga.grant?.cadence || ga.cadence || "unlimited").trim();
    let cadenceExhausted = false;
    if (cadence === "oncePerTurn" && Number(usedTurn[cKey] || 0) >= 1) cadenceExhausted = true;
    if (cadence === "oncePerRound" && Number(usedRound[cKey] || 0) >= 1) cadenceExhausted = true;

    const dualResource = dr.dualResource ? { ...dr.dualResource } : null;
    let available = Boolean(ga.available);
    let disabledReason = ga.disabledReason || "";
    if (cadenceExhausted) {
      available = false;
      disabledReason = cadence === "oncePerTurn" ? "Already used this turn (1/turn)" : "Already used this round (1/round)";
    } else if (!ownTurnOk) {
      available = false;
      disabledReason = "Own turn only";
    } else if (targetTypeMatches === false) {
      available = false;
      disabledReason = "Requires target type: " + dr.targetCreatureTypes.join(" / ");
    } else if (available && dualResource && dualResource.resourceId) {
      const dResId = String(dualResource.resourceId).trim();
      const dAmt = Math.max(0, Math.trunc(Number(dualResource.amount) || 1));
      if (dAmt > 0) {
        const dInfo = _drGetPoolRemaining(profile, sess, "resource", dResId);
        if (dInfo && dInfo.remaining !== null && dInfo.remaining < dAmt) {
          available = false;
          disabledReason = `Insufficient resource (${dResId})`;
        }
      }
    }

    const matchesContext = scopeOk && dmgTypeOk && tierOk && deliveryOk && srcOk && ownTurnOk && targetTypeMatches !== false;
    const dmgSpec = ga.damage && typeof ga.damage === "object" ? { ...ga.damage } : null;
    const drChoices = Array.isArray(dr.damageTypeChoices) ? dr.damageTypeChoices : null;
    const resolvedDamageType = dmgSpec
      ? _drResolveDamageType(dmgSpec, drChoices, primaryDamageType, "", true)
      : "";
    const costObj = (ga.cost && ga.linkedRes?.id && ga.cost.pool === ga.linkedRes.id)
      ? { ...ga.cost, pool: "resource", resourceId: ga.cost.resourceId || ga.linkedRes.id }
      : (ga.cost ? { ...ga.cost } : null);
    const resourceId = ga.grant?.resourceId || costObj?.resourceId || ga.linkedRes?.id || null;
    const cues = _drBuildRequirementCues(dr, ga);

    const entry = {
      id: ga.id,
      kind: "actionGrant",
      canonicalKey: cKey,
      name: ga.name,
      title: ga.title,
      zone: ga.zone,
      summary: ga.summary || "",
      source: ga.source ? { ...ga.source } : null,
      triggerScope: ga.triggerScope || "any",
      triggerDamageTypes: triggerDmgTypes,
      ownTurnOnly: Boolean(ga.ownTurnOnly),
      maxRangeFeet: ga.maxRangeFeet || null,
      cadence,
      cadenceExhausted,
      cost: costObj,
      resourceId,
      dualResource,
      damage: dmgSpec,
      resolvedDamageType,
      damageTypeChoices: Array.isArray(dr.damageTypeChoices) ? [...dr.damageTypeChoices] : null,
      doublesOnCrit: Boolean(dmgSpec?.doublesOnCrit),
      extraFlatPrompt: dr.extraFlatPrompt || null,
      damageRider: { ...dr },
      routedDamageRider: true,
      routedToDamageModal: Boolean(ga.routedToDamageModal),
      routedBonusToWeaponModal: Boolean(ga.routedBonusToWeaponModal),
      targetTypeMatches,
      matchesContext,
      cues,
      requirementCue: cues.join(" \u00b7 "),
      available,
      disabledReason,
      remaining: ga.remaining,
      max: ga.max,
      grant: ga.grant || null
    };
    all.push(entry);
    if (matchesContext && (!hideUnavailable || available)) eligible.push(entry);
  }
  return { eligible, all };
}

function applyDamageRiderSpendPure(profile, session, rider, opts = {}) {
  const o = (opts && typeof opts === "object") ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  const fail = reason => ({ ok: false, reason, session: nextSession, receipt: null });
  if (!rider || typeof rider !== "object") return fail("Missing damage rider");
  const cKey = rider.canonicalKey || canonicalActionKey(rider.name || rider.title || "");
  if (!cKey) return fail("Missing rider key");

  const teTarget = (nextSession.playerCombat && nextSession.playerCombat.turnEconomy && typeof nextSession.playerCombat.turnEconomy === "object")
    ? nextSession.playerCombat.turnEconomy
    : ((nextSession.turnEconomy && typeof nextSession.turnEconomy === "object") ? nextSession.turnEconomy : null);
  const cadence = String(rider.cadence || "unlimited").trim();
  if (teTarget) {
    if (cadence === "oncePerTurn" && Number(teTarget.freeInterruptsUsedTurn?.[cKey] || 0) >= 1) {
      return fail("Already used this turn (1/turn)");
    }
    if (cadence === "oncePerRound" && Number(teTarget.freeInterruptsUsedRound?.[cKey] || 0) >= 1) {
      return fail("Already used this round (1/round)");
    }
  }

  const planned = [];
  const pointsSpent = Math.max(1, Math.trunc(Number(o.pointsSpent) || Number(rider.cost?.amount) || 1));
  if (rider.cost && typeof rider.cost === "object" && rider.cost.pool) {
    const pool = String(rider.cost.pool).trim();
    const resId = rider.cost.resourceId || rider.resourceId || null;
    let maxAmt = null;
    if (rider.cost.maxAmount !== undefined && rider.cost.maxAmount !== null && rider.cost.maxAmount !== "") {
      const rawMax = (typeof rider.cost.maxAmount === "string" && /\{[^}]+\}/.test(rider.cost.maxAmount) && profile)
        ? interpolateRuleTokens(rider.cost.maxAmount, profile, nextSession)
        : rider.cost.maxAmount;
      const parsedMax = Number(rawMax);
      if (Number.isFinite(parsedMax)) maxAmt = Math.trunc(parsedMax);
    }
    const amt = (rider.cost.maxAmount !== undefined) ? pointsSpent : Math.max(0, Math.trunc(Number(rider.cost.amount) || 0));
    if (maxAmt !== null && amt > maxAmt) return fail(`Exceeds max spend (${maxAmt})`);
    if (amt > 0) {
      const info = _drGetPoolRemaining(profile, nextSession, pool, resId);
      if (info) {
        if (info.remaining !== null && info.remaining < amt) return fail(`Insufficient ${pool}${resId ? ` (${resId})` : ""}`);
        planned.push({ storage: info.storage, key: info.key, prevValue: info.spent, delta: amt });
      }
    }
  }
  if (rider.dualResource && typeof rider.dualResource === "object" && rider.dualResource.resourceId) {
    const dResId = String(rider.dualResource.resourceId).trim();
    const dAmt = Math.max(0, Math.trunc(Number(rider.dualResource.amount) || 1));
    if (dAmt > 0) {
      const dInfo = _drGetPoolRemaining(profile, nextSession, "resource", dResId);
      if (dInfo) {
        if (dInfo.remaining !== null && dInfo.remaining < dAmt) return fail(`Insufficient resource (${dResId})`);
        planned.push({ storage: dInfo.storage, key: dInfo.key, prevValue: dInfo.spent, delta: dAmt });
      }
    }
  }

  const spentEntries = [];
  for (const p of planned) {
    if (p.storage === "spent") {
      if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
      const hadKey = Object.prototype.hasOwnProperty.call(nextSession.spent, p.key);
      nextSession.spent[p.key] = p.prevValue + p.delta;
      spentEntries.push({ storage: p.storage, key: p.key, prevValue: p.prevValue, hadKey, delta: p.delta });
    } else if (p.storage === "field") {
      const hadKey = Object.prototype.hasOwnProperty.call(nextSession, p.key);
      nextSession[p.key] = p.prevValue + p.delta;
      spentEntries.push({ storage: p.storage, key: p.key, prevValue: p.prevValue, hadKey, delta: p.delta });
    }
  }
  let teDelta = null;
  if (teTarget && (cadence === "oncePerTurn" || cadence === "oncePerRound")) {
    const tePath = (nextSession.playerCombat && nextSession.playerCombat.turnEconomy === teTarget) ? "playerCombat" : "root";
    const prevTurn = Number(teTarget.freeInterruptsUsedTurn?.[cKey] || 0);
    const prevRound = Number(teTarget.freeInterruptsUsedRound?.[cKey] || 0);
    if (cadence === "oncePerTurn") {
      if (!_teIsPlainObj(teTarget.freeInterruptsUsedTurn)) teTarget.freeInterruptsUsedTurn = {};
      teTarget.freeInterruptsUsedTurn[cKey] = prevTurn + 1;
    }
    if (cadence === "oncePerRound") {
      if (!_teIsPlainObj(teTarget.freeInterruptsUsedRound)) teTarget.freeInterruptsUsedRound = {};
      teTarget.freeInterruptsUsedRound[cKey] = prevRound + 1;
    }
    teDelta = { tePath, key: cKey, cadence, prevTurn, prevRound };
  }
  return {
    ok: true,
    session: nextSession,
    receipt: { applied: true, refunded: false, riderKey: cKey, riderName: String(rider.name || ""), spentEntries, teDelta }
  };
}

function refundDamageRiderSpendPure(session, receipt, opts = {}) {
  const o = (opts && typeof opts === "object") ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  if (!session || !receipt || typeof receipt !== "object" || !receipt.applied) {
    return { ok: false, reason: "Missing or unapplied receipt", session: nextSession, refunded: false };
  }
  if (receipt.refunded) {
    return { ok: false, reason: "Receipt already refunded", session: nextSession, refunded: false };
  }
  const entries = Array.isArray(receipt.spentEntries) ? receipt.spentEntries : [];
  for (const e of entries) {
    if (!e || !e.key) continue;
    if (e.storage === "spent") {
      if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
      if (e.hadKey && e.prevValue > 0) nextSession.spent[e.key] = e.prevValue;
      else delete nextSession.spent[e.key];
    } else if (e.storage === "field") {
      if (e.hadKey) nextSession[e.key] = e.prevValue;
      else delete nextSession[e.key];
    }
  }
  if (receipt.teDelta && receipt.teDelta.key) {
    const teTarget = receipt.teDelta.tePath === "playerCombat"
      ? nextSession.playerCombat?.turnEconomy
      : nextSession.turnEconomy;
    if (teTarget && typeof teTarget === "object") {
      const k = receipt.teDelta.key;
      if (receipt.teDelta.cadence === "oncePerTurn" && _teIsPlainObj(teTarget.freeInterruptsUsedTurn)) {
        if (receipt.teDelta.prevTurn > 0) teTarget.freeInterruptsUsedTurn[k] = receipt.teDelta.prevTurn;
        else delete teTarget.freeInterruptsUsedTurn[k];
      }
      if (receipt.teDelta.cadence === "oncePerRound" && _teIsPlainObj(teTarget.freeInterruptsUsedRound)) {
        if (receipt.teDelta.prevRound > 0) teTarget.freeInterruptsUsedRound[k] = receipt.teDelta.prevRound;
        else delete teTarget.freeInterruptsUsedRound[k];
      }
    }
  }
  return { ok: true, session: nextSession, refunded: true, receipt: { ...receipt, refunded: true } };
}

function computeSelectedDamageRiderModifiers(profile, session, selectedRiders, ctx = {}, opts = {}) {
  const list = Array.isArray(selectedRiders) ? selectedRiders : (selectedRiders ? [selectedRiders] : []);
  const c = (ctx && typeof ctx === "object") ? ctx : {};
  const isCrit = Boolean(c.isCrit);
  const primaryDamageType = c.primaryDamageType ? String(c.primaryDamageType).trim() : "";
  const components = [];
  const riderSummaries = [];
  const critDoubledKeys = [];
  const unresolvedFormulas = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rider = (item.rider && typeof item.rider === "object") ? item.rider : item;
    const dmg = (rider.damage && typeof rider.damage === "object") ? rider.damage : null;
    const dr = (rider.damageRider && typeof rider.damageRider === "object") ? rider.damageRider : {};
    const cKey = rider.canonicalKey || String(rider.name || "").trim().toLowerCase();
    const pointsSpent = Math.max(1, Math.trunc(Number(item.pointsSpent) || Number(rider.cost?.amount) || 1));
    const choices = Array.isArray(dr.damageTypeChoices)
      ? dr.damageTypeChoices.map(t => String(t || "").trim()).filter(Boolean)
      : (Array.isArray(rider.damageTypeChoices) ? rider.damageTypeChoices.map(t => String(t || "").trim()).filter(Boolean) : []);
    const requestedType = item.chosenDamageType ? String(item.chosenDamageType).trim() : "";
    const damageType = _drResolveDamageType(dmg, choices, primaryDamageType, requestedType, false);

    const doublesOnCrit = Boolean(dmg?.doublesOnCrit);
    const critMult = (isCrit && doublesOnCrit) ? 2 : 1;
    const terms = [];
    let bonus = 0;

    if (dmg) {
      if (dmg.scaling && dmg.scaling.mode === "perPointSpent" && Number(dmg.scaling.dicePerPoint) > 0 && Number(dmg.scaling.dieSize) > 0) {
        const count = Math.trunc(Number(dmg.scaling.dicePerPoint)) * pointsSpent * critMult;
        const die = Math.trunc(Number(dmg.scaling.dieSize));
        if (count > 0 && die > 0) terms.push({ count, die });
        if (Number.isFinite(Number(dmg.flat)) && Number(dmg.flat) !== 0) bonus += Math.trunc(Number(dmg.flat));
      } else if (Number.isInteger(Number(dmg.diceCount)) && Number(dmg.diceCount) > 0 && Number.isInteger(Number(dmg.dieSize)) && Number(dmg.dieSize) > 0) {
        terms.push({ count: Math.trunc(Number(dmg.diceCount)) * critMult, die: Math.trunc(Number(dmg.dieSize)) });
        if (Number.isFinite(Number(dmg.flat)) && Number(dmg.flat) !== 0) bonus += Math.trunc(Number(dmg.flat));
      } else if (typeof dmg.formula === "string" && dmg.formula.trim()) {
        const rawInterp = profile ? interpolateRuleTokens(dmg.formula, profile, session || {}) : dmg.formula;
        const cleaned = String(rawInterp || "").trim();
        if (/^\d+$/.test(cleaned)) {
          bonus += Math.trunc(Number(cleaned));
        } else if (!/\{[^}]+\}/.test(cleaned)) {
          try {
            const normalizedFormula = cleaned.replace(/(^|[+\-\u2212]\s*)d(\d+)\b/gi, "$11d$2");
            const parsed = parseDiceFormula(normalizedFormula);
            if (Array.isArray(parsed.terms) && parsed.terms.length) {
              for (const t of parsed.terms) {
                if (t && t.count > 0 && t.die > 0) terms.push({ count: t.count * critMult, die: t.die });
              }
            } else if (parsed.count > 0 && parsed.die > 0) {
              terms.push({ count: parsed.count * critMult, die: parsed.die });
            }
            if (Number.isFinite(parsed.bonus) && parsed.bonus !== 0) bonus += Math.trunc(parsed.bonus);
          } catch (_err) {
            unresolvedFormulas.push({ key: cKey, name: String(rider.name || ""), formula: cleaned });
          }
        } else {
          unresolvedFormulas.push({ key: cKey, name: String(rider.name || ""), formula: cleaned });
        }
      }
    }

    const extraFlat = Number(item.extraFlatAmount);
    if ((dr.extraFlatPrompt || rider.extraFlatPrompt) && Number.isFinite(extraFlat) && extraFlat > 0) {
      bonus += Math.trunc(extraFlat);
    }

    if (terms.length || bonus !== 0) {
      components.push({ terms, bonus, damageType });
      if (critMult === 2 && terms.length) critDoubledKeys.push(cKey);
      const formatted = formatDiceFormula({
        count: terms[0] ? terms[0].count : 0,
        die: terms[0] ? terms[0].die : 0,
        bonus,
        terms
      });
      riderSummaries.push({
        key: cKey,
        name: String(rider.name || ""),
        damageType,
        notation: damageType ? `${formatted} ${damageType}` : formatted,
        doublesOnCrit,
        critDoubled: Boolean(critMult === 2 && terms.length)
      });
    }
  }
  return { components, riderSummaries, critDoubledKeys, unresolvedFormulas };
}

function formatDamageRiderAdjustedDamage(baseComponentsOrNotation, riderMods, opts = {}) {
  const baseComps = [];
  if (Array.isArray(baseComponentsOrNotation)) {
    for (const c of baseComponentsOrNotation) {
      if (c && typeof c === "object") baseComps.push(c);
    }
  } else if (typeof baseComponentsOrNotation === "string" && baseComponentsOrNotation.trim()) {
    const s = baseComponentsOrNotation.trim();
    const m = s.match(/^([^\s]+(?:\s*[+\-\u2212]\s*\d+)?)\s*(.*)$/);
    const formulaPart = m ? m[1] : s;
    const typePart = m ? m[2].trim() : "";
    try {
      const parsed = parseDiceFormula(formulaPart);
      baseComps.push({ count: parsed.count, die: parsed.die, bonus: parsed.bonus, terms: parsed.terms, damageType: typePart });
    } catch (_err) {
      const extra = (riderMods && Array.isArray(riderMods.components) && riderMods.components.length)
        ? formatGroupedDamageNotation(riderMods.components, opts)
        : "";
      return extra ? `${s} + ${extra}` : s;
    }
  }
  const extraComps = (riderMods && Array.isArray(riderMods.components)) ? riderMods.components : [];
  return formatGroupedDamageNotation([...baseComps, ...extraComps], opts);
}

// Pass M8p.32b: Pure standalone contestedCheck resolver, Succeeded/Failed gate & lossless Undo
function resolveStandaloneContestedCheckPlan(profile = null, session = null, grant = null, opts = {}) {
  const sess = (session && typeof session === "object") ? session : {};
  const o = (opts && typeof opts === "object") ? opts : {};
  const g = (grant && typeof grant === "object") ? grant : null;
  const rawCc = g?.contestedCheck || null;
  const cc = rawCc ? resolveContestedCheckMeta(rawCc, profile, sess) : null;
  const empty = {
    hasContestedCheck: false,
    contestedCheck: null,
    optional: false,
    selectedActorSkill: "",
    actorBonus: null,
    actorBonusDisplay: "",
    opponentLabel: "",
    opponentAdvantageCondition: null,
    contestLine: "",
    outcome: null,
    outcomeLabel: "",
    canExecute: false,
    blockedReason: "No contested check metadata.",
    costPool: null,
    costStorage: null,
    costKey: null,
    resourceId: null,
    resourceCost: 0,
    resourceRemaining: null,
    spendOnFail: true,
    onSuccess: { toggleEffect: null, riders: [], condition: null, targetDebuff: null, damage: null, delegateTo: null, summary: "" },
    onFail: { onFailEffect: null, onFailCondition: null, onFailEndEffect: null, cooldownNote: null, preview: "" }
  };
  if (!cc) return empty;
  const skOpts = Array.isArray(cc.actorSkillOptions) ? cc.actorSkillOptions : [];
  let selectedActorSkill = cc.actorSkill || "";
  let actorBonus = cc.actorBonus;
  let actorBonusDisplay = cc.actorBonusDisplay || "";
  const chosen = o.actorSkill
    ? skOpts.find(x => normalizeName(x?.skill) === normalizeName(o.actorSkill))
    : (!selectedActorSkill && skOpts.length
      ? skOpts.reduce((acc, cur) => (!acc || (cur.bonus !== null && (acc.bonus === null || cur.bonus > acc.bonus)) ? cur : acc), null)
      : null);
  if (chosen) {
    selectedActorSkill = chosen.skill || selectedActorSkill;
    actorBonus = chosen.bonus;
    actorBonusDisplay = chosen.display || "";
  }
  const fmtSk = x => [x.ability, x.skill, x.display].filter(Boolean).join(" ");
  const actorPart = chosen
    ? fmtSk(chosen)
    : (skOpts.length ? skOpts.map(fmtSk).filter(Boolean).join(" / ") : [cc.actorAbility, cc.actorSkill, cc.actorBonusDisplay].filter(Boolean).join(" "));
  const oppPart = cc.opponentLabel || (cc.opponentSkills?.length ? cc.opponentSkills.join(" or ") : (cc.opponentAbility || ""));
  const contestLine = (actorPart ? `Contest: ${actorPart}${oppPart ? ` vs ${oppPart}` : ""}` : (oppPart ? `Contest vs ${oppPart}` : ""))
    + (cc.opponentAdvantageCondition ? ` · Target has advantage — ${cc.opponentAdvantageCondition}` : "");
  const outcome = _normalizeContestOutcomeValue(o.outcome);
  const outcomeLabel = outcome === "succeeded" ? "Succeeded" : (outcome === "failed" ? "Failed" : "");
  const rawPool = String(o.costPool || g?.cost?.pool || "").trim().toLowerCase();
  const resourceId = String(o.resourceId || g?.cost?.resourceId || g?.resourceId || g?.linkedRes?.id || "").trim() || null;
  const costPool = rawPool || (resourceId ? "resource" : null);
  const hasPoolCost = Boolean(resourceId || (costPool && costPool !== "resource"));
  const resourceCost = hasPoolCost ? Math.max(0, Number.isFinite(Number(o.resourceCost ?? g?.cost?.amount)) ? Number(o.resourceCost ?? g?.cost?.amount) : 1) : 0;
  let resourceRemaining = null;
  let costStorage = resourceId ? "spent" : null;
  let costKey = resourceId || null;
  if (hasPoolCost) {
    const poolInfo = _drGetPoolRemaining(profile, sess, costPool || "resource", resourceId);
    if (poolInfo) {
      costStorage = poolInfo.storage;
      costKey = poolInfo.key;
      if (poolInfo.remaining !== null) resourceRemaining = poolInfo.remaining;
    }
    if (resourceRemaining === null) {
      const resObj = resourceId ? ((profile ? characterResources(profile, sess) : []).find(r => r && r.id === resourceId) || g?.linkedRes || null) : null;
      const maxVal = Number.isFinite(Number(resObj?.max)) ? Number(resObj.max) : (Number.isFinite(Number(o.resourceMax)) ? Number(o.resourceMax) : null);
      const usedVal = costStorage === "field" ? Math.max(0, Number(sess[costKey]) || 0) : Math.max(0, Number(sess.spent?.[costKey]) || 0);
      if (maxVal !== null) resourceRemaining = Math.max(0, maxVal - usedVal);
      else if (Number.isFinite(Number(resObj?.remaining))) resourceRemaining = Math.max(0, Number(resObj.remaining));
    }
  }
  let blockedReason = "";
  if (o.requireOutcome !== false && !outcome) {
    blockedReason = "Choose Succeeded or Failed to resolve the contested check.";
  } else if (hasPoolCost && resourceCost > 0 && resourceRemaining !== null && resourceRemaining < resourceCost) {
    blockedReason = "No uses remaining.";
  }
  const failEff = cc.onFailEffect || null;
  const failEffLabel = typeof failEff === "object" && failEff ? String(failEff.name || failEff.note || "").trim() : String(failEff || "").trim();
  const preview = [
    cc.onFailEndEffect ? `Ends ${cc.onFailEndEffect}` : "",
    cc.onFailCondition ? `Applies ${cc.onFailCondition}` : "",
    failEffLabel,
    cc.cooldownNote ? `Cooldown: ${cc.cooldownNote}` : ""
  ].filter(Boolean).join(" · ");
  return {
    ...empty,
    hasContestedCheck: true,
    contestedCheck: cc,
    optional: Boolean(cc.optional),
    selectedActorSkill,
    actorBonus,
    actorBonusDisplay,
    opponentLabel: cc.opponentLabel || "",
    opponentAdvantageCondition: cc.opponentAdvantageCondition || null,
    contestLine,
    outcome,
    outcomeLabel,
    canExecute: !blockedReason,
    blockedReason,
    costPool,
    costStorage,
    costKey,
    resourceId,
    resourceCost,
    resourceRemaining,
    spendOnFail: o.spendOnFail !== false && g?.spendOnFail !== false,
    onSuccess: {
      toggleEffect: g?.toggleEffect?.name ? { ...g.toggleEffect } : null,
      riders: Array.isArray(g?.riders) ? g.riders.slice() : [],
      condition: g?.condition || null,
      targetDebuff: g?.targetDebuff || null,
      damage: g?.damage || null,
      delegateTo: g?.delegateTo || null,
      summary: String(g?.summary || "")
    },
    onFail: {
      onFailEffect: failEff,
      onFailCondition: cc.onFailCondition || null,
      onFailEndEffect: cc.onFailEndEffect || null,
      cooldownNote: cc.cooldownNote || null,
      preview
    }
  };
}

function applyStandaloneContestedCheckPure(profile = null, session = null, grant = null, opts = {}) {
  const plan = resolveStandaloneContestedCheckPlan(profile, session, grant, opts);
  const base = {
    applied: false,
    blockedReason: plan.blockedReason || "Invalid session.",
    outcome: plan.outcome,
    outcomeLabel: plan.outcomeLabel,
    plan,
    receipt: null,
    summary: "",
    effectsAdded: [],
    effectsRemoved: [],
    conditionsAdded: [],
    resourceSpent: null,
    cooldownNote: plan.onFail.cooldownNote || null
  };
  if (!plan.canExecute || !session || typeof session !== "object") return base;
  const g = (grant && typeof grant === "object") ? grant : {};
  const grantName = String(g.name || g.title || g.source?.name || "Contested Check").trim();
  const srcObj = g.source ? { source: g.source } : {};
  const receipt = { outcome: plan.outcome, resourceSpent: null, addedEffects: [], replacedEffects: [], removedEffects: [] };
  const effectsAdded = [];
  const effectsRemoved = [];
  const conditionsAdded = [];
  if (!Array.isArray(session.effects)) session.effects = [];
  if (plan.costKey && plan.resourceCost > 0 && (plan.outcome === "succeeded" || plan.spendOnFail !== false)) {
    if (plan.costStorage === "field") {
      const hadKey = Object.prototype.hasOwnProperty.call(session, plan.costKey);
      const prevUsed = Number(session[plan.costKey]) || 0;
      const nextUsed = prevUsed + plan.resourceCost;
      session[plan.costKey] = nextUsed;
      receipt.resourceSpent = { storage: "field", key: plan.costKey, id: plan.resourceId || plan.costPool || plan.costKey, hadKey, prevUsed, nextUsed, cost: plan.resourceCost };
    } else {
      if (!session.spent || typeof session.spent !== "object") session.spent = {};
      const hadKey = Object.prototype.hasOwnProperty.call(session.spent, plan.costKey);
      const prevUsed = Number(session.spent[plan.costKey]) || 0;
      const nextUsed = prevUsed + plan.resourceCost;
      session.spent[plan.costKey] = nextUsed;
      receipt.resourceSpent = { storage: "spent", key: plan.costKey, id: plan.resourceId || plan.costKey, hadKey, prevUsed, nextUsed, cost: plan.resourceCost };
    }
  }
  const makeEff = (name, note, durationSpec) => ({
    id: newID(),
    name,
    note,
    persistent: false,
    fromActionGrant: true,
    ...(durationSpec ? { durationSpec } : {}),
    ...srcObj
  });
  const hasEff = name => session.effects.some(e => normalizeName(e?.name) === normalizeName(name));
  if ((plan.outcome === "succeeded" || (plan.optional && plan.outcome === "failed")) && plan.onSuccess.toggleEffect?.name) {
    const te = plan.onSuccess.toggleEffect;
    const effName = String(te.name).trim();
    const entry = makeEff(effName, te.note ? _riderInterpolateString(String(te.note), profile, session, null) : "", te.durationSpec || g.durationSpec);
    const idx = session.effects.findIndex(e => normalizeName(e?.name) === normalizeName(effName));
    if (idx >= 0) {
      receipt.replacedEffects.push({ index: idx, prevEntry: session.effects[idx], newId: entry.id, name: effName });
      session.effects[idx] = entry;
    } else {
      session.effects.push(entry);
      receipt.addedEffects.push({ id: entry.id, name: effName });
    }
    effectsAdded.push(effName);
  }
  if (plan.outcome === "failed") {
    const f = plan.onFail;
    if (f.onFailEndEffect) {
      const targetNorm = normalizeName(f.onFailEndEffect);
      for (let i = session.effects.length - 1; i >= 0; i--) {
        if (normalizeName(session.effects[i]?.name) === targetNorm) {
          const rem = session.effects.splice(i, 1)[0];
          receipt.removedEffects.push({ index: i, entry: rem });
          effectsRemoved.push(String(rem?.name || f.onFailEndEffect));
        }
      }
    }
    if (f.onFailCondition) {
      const condName = String(f.onFailCondition).trim();
      if (condName && !hasEff(condName)) {
        const ce = conditionEntry(condName, 1, false, {
          id: newID(),
          note: `Failed contested check (${grantName})`,
          persistent: false,
          fromActionGrant: true,
          ...srcObj
        });
        session.effects.push(ce);
        receipt.addedEffects.push({ id: ce.id, name: condName });
        conditionsAdded.push(condName);
      }
    }
    if (f.onFailEffect) {
      const isObj = typeof f.onFailEffect === "object" && f.onFailEffect !== null;
      const failName = String(isObj ? (f.onFailEffect.name || "") : f.onFailEffect).trim();
      if (failName && !hasEff(failName)) {
        const failNote = isObj && f.onFailEffect.note
          ? _riderInterpolateString(String(f.onFailEffect.note), profile, session, null)
          : `Failed contested check (${grantName})`;
        const fe = makeEff(failName, failNote, isObj ? f.onFailEffect.durationSpec : null);
        session.effects.push(fe);
        receipt.addedEffects.push({ id: fe.id, name: failName });
        effectsAdded.push(failName);
      }
    }
  }
  const summary = [
    `${grantName}: ${plan.outcomeLabel}`,
    effectsAdded.length ? `Applied ${effectsAdded.join(", ")}` : "",
    conditionsAdded.length ? `Condition: ${conditionsAdded.join(", ")}` : "",
    effectsRemoved.length ? `Ended ${effectsRemoved.join(", ")}` : "",
    plan.outcome === "failed" && plan.onFail.cooldownNote ? plan.onFail.cooldownNote : ""
  ].filter(Boolean).join(" · ");
  return {
    ...base,
    applied: true,
    blockedReason: "",
    receipt,
    summary,
    effectsAdded,
    effectsRemoved,
    conditionsAdded,
    resourceSpent: receipt.resourceSpent,
    cooldownNote: plan.outcome === "failed" ? (plan.onFail.cooldownNote || null) : null
  };
}

function undoStandaloneContestedCheckPure(session = null, receipt = null) {
  if (!session || typeof session !== "object" || !receipt || typeof receipt !== "object") {
    return { undone: false, restoredResource: null, removedAddedEffects: 0, restoredEffects: 0 };
  }
  let restoredResource = null;
  let removedAddedEffects = 0;
  let restoredEffects = 0;
  if (receipt.resourceSpent && (receipt.resourceSpent.key || receipt.resourceSpent.id)) {
    const rs = receipt.resourceSpent;
    const k = rs.key || rs.id;
    if (rs.storage === "field") {
      if (rs.hadKey) session[k] = rs.prevUsed;
      else delete session[k];
      restoredResource = { id: rs.id || k, key: k, storage: "field", restoredUsed: rs.prevUsed };
    } else if (session.spent && typeof session.spent === "object") {
      if (rs.hadKey) session.spent[k] = rs.prevUsed;
      else delete session.spent[k];
      restoredResource = { id: rs.id || k, key: k, storage: "spent", restoredUsed: rs.prevUsed };
    }
  }
  if (!Array.isArray(session.effects)) session.effects = [];
  for (const a of (receipt.addedEffects || [])) {
    const i = session.effects.findIndex(e => (a.id && e?.id === a.id) || normalizeName(e?.name) === normalizeName(a.name));
    if (i >= 0) {
      session.effects.splice(i, 1);
      removedAddedEffects++;
    }
  }
  for (const r of (receipt.replacedEffects || [])) {
    const i = session.effects.findIndex(e => (r.newId && e?.id === r.newId) || normalizeName(e?.name) === normalizeName(r.name));
    if (i >= 0) {
      session.effects[i] = r.prevEntry;
      restoredEffects++;
    } else if (r.prevEntry) {
      session.effects.push(r.prevEntry);
      restoredEffects++;
    }
  }
  for (const rem of (receipt.removedEffects || []).slice().sort((a, b) => (a.index || 0) - (b.index || 0))) {
    if (rem?.entry) {
      session.effects.splice(Math.min(Math.max(0, Number(rem.index) || 0), session.effects.length), 0, rem.entry);
      restoredEffects++;
    }
  }
  return { undone: true, restoredResource, removedAddedEffects, restoredEffects };
}

function matchesDelegateWeaponScope(weaponStatsOrInfo, scope) {
  const normScope = normalizeDelegateWeaponScope(scope);
  if (normScope === "any") return true;
  if (!weaponStatsOrInfo || typeof weaponStatsOrInfo !== "object") return false;
  const info = (weaponStatsOrInfo.stats && typeof weaponStatsOrInfo.stats === "object")
    ? weaponStatsOrInfo.stats
    : weaponStatsOrInfo;
  const isUnarmed = Boolean(weaponStatsOrInfo.isUnarmed || info.isUnarmed || info.unarmed);
  if (normScope === "unarmed") return isUnarmed;
  if (normScope === "melee") return Boolean(info.melee || String(info.attackType || info.mode || "").toLowerCase() === "melee");
  if (normScope === "ranged") return Boolean(info.ranged || String(info.attackType || info.mode || "").toLowerCase() === "ranged");
  return true;
}

function resolveDelegatedWeaponCandidates(profile, session, scope, opts = {}) {
  const normScope = normalizeDelegateWeaponScope(scope);
  const o = (opts && typeof opts === "object") ? opts : {};
  if (Array.isArray(o.candidates)) {
    const filtered = o.candidates.filter(c => matchesDelegateWeaponScope(c, normScope));
    if (!filtered.length && (normScope === "melee" || normScope === "any") && o.unarmedCandidate) {
      return [o.unarmedCandidate];
    }
    return filtered;
  }
  if (!profile || !session) return [];
  const raging = o.raging !== undefined ? Boolean(o.raging) : Boolean(session.rage);
  const armor = o.armor || armorStats(profile, session);
  const makeUnarmedCandidate = () => {
    const uStats = o.unarmed || weaponStats(profile, "unarmed", raging, session) || unarmedWeaponStats(profile, raging, session);
    if (uStats && armor && uStats.armorPenalty === undefined) uStats.armorPenalty = armor.nonproficient;
    return { item: null, name: "Unarmed strike", stats: uStats, isUnarmed: true, usable: true };
  };
  if (normScope === "unarmed") return [makeUnarmedCandidate()];
  const equippedList = Array.isArray(o.weapons)
    ? o.weapons
    : (Array.isArray(session.equipped) ? session.equipped : [])
      .filter(item => item && item.equipped && weaponStats(profile, item, raging, session) && canUseWeapon(session, item, profile));
  const conjuredList = Array.isArray(o.conjuredWeapons)
    ? o.conjuredWeapons
    : resolveConjuredWeapons(profile, session, raging);
  const allWeapons = [...equippedList, ...conjuredList.map(cw => cw?.item).filter(Boolean)];
  const candidates = [];
  for (const item of allWeapons) {
    const stats = weaponStats(profile, item, raging, session);
    if (!stats) continue;
    stats.armorPenalty = armor?.nonproficient;
    if (!matchesDelegateWeaponScope(stats, normScope)) continue;
    candidates.push({ item, name: item.name, stats, isUnarmed: false, usable: true });
  }
  if (!candidates.length && (normScope === "melee" || normScope === "any")) {
    return [makeUnarmedCandidate()];
  }
  return candidates;
}

function _dwaExtractGrant(grantOrManeuver) {
  if (!grantOrManeuver || typeof grantOrManeuver !== "object") return { ag: null, parent: null };
  if (grantOrManeuver.grant && typeof grantOrManeuver.grant === "object" && grantOrManeuver.grant.delegateTo === "weaponAttack") {
    return { ag: grantOrManeuver.grant, parent: grantOrManeuver };
  }
  if (grantOrManeuver.delegateTo === "weaponAttack") {
    return { ag: grantOrManeuver, parent: grantOrManeuver.grant || null };
  }
  if (Array.isArray(grantOrManeuver.effects)) {
    const found = grantOrManeuver.effects.find(e => e && e.type === "actionGrant" && e.delegateTo === "weaponAttack");
    if (found) return { ag: found, parent: grantOrManeuver };
  }
  return { ag: grantOrManeuver, parent: null };
}

function _dwaActorBlockedReason(actor) {
  if (actor === "ally") return "Executed by an ally's reaction (not your weapon attack)";
  if (actor === "companion") return "Executed by your companion's reaction (not your weapon attack)";
  if (actor === "other") return "Executed by the triggering creature (not your weapon attack)";
  if (actor === "spirit") return "Executed by your spirit's reaction (not your weapon attack)";
  return "";
}

function isSelfExecutedDelegatedWeaponAttack(grant) {
  const { ag, parent } = _dwaExtractGrant(grant);
  const isDelegated = Boolean(ag && ag.delegateTo === "weaponAttack");
  const rawActor = (ag && ag.delegateActor) || (parent && parent.delegateActor) || "";
  const delegateActor = isDelegated ? normalizeDelegateActor(rawActor) : null;
  const isSelfExecuted = Boolean(isDelegated && (delegateActor === "self" || delegateActor === "self+companion"));
  const isAllyOrOtherDelegated = Boolean(isDelegated && !isSelfExecuted);
  const blockedReason = isAllyOrOtherDelegated ? _dwaActorBlockedReason(delegateActor) : "";
  return { isDelegated, delegateActor, isSelfExecuted, isAllyOrOtherDelegated, blockedReason };
}

function _dwaInterpolateFormula(raw, profile, session, effectiveSupDie, freeD4Fallback) {
  const rawStr = String(raw ?? "").trim();
  if (!rawStr) return "";
  let expr = rawStr;
  if (freeD4Fallback && effectiveSupDie) {
    const dieTok = String(effectiveSupDie).trim();
    expr = expr.replace(/\{(?:supDie|superiorityDie)\}/gi, dieTok);
  }
  if (profile && expr.includes("{")) {
    expr = interpolateRuleTokens(expr, profile, session);
  }
  expr = String(expr || "").trim();
  if (!expr) return "";
  try {
    const parsed = parseDiceFormula(expr, { allowSuffix: true });
    if (parsed && ((parsed.count > 0 && parsed.die > 0) || parsed.flat !== 0)) {
      return formatDiceFormula(parsed);
    }
  } catch {}
  return expr;
}

function _dwaBuildBonusDamage(ag, profile, session, effectiveSupDie, freeD4Fallback) {
  const dmg = ag && ag.damage && typeof ag.damage === "object" ? ag.damage : null;
  if (!dmg) return null;
  let rawFormula = "";
  if (typeof dmg.formula === "string" && dmg.formula.trim()) {
    rawFormula = dmg.formula.trim();
  } else if (dmg.diceCount || dmg.dieSize || dmg.flat) {
    const parts = [];
    const cnt = Number(dmg.diceCount) || 0;
    const size = String(dmg.dieSize || "").trim();
    if (cnt > 0 && size) {
      parts.push(size.startsWith("{") || size.toLowerCase().startsWith("d") ? `${cnt}${size}` : `${cnt}d${size}`);
    }
    const flat = Number(dmg.flat) || 0;
    if (flat !== 0) parts.push(flat > 0 ? `+ ${flat}` : `- ${Math.abs(flat)}`);
    rawFormula = parts.join(" ");
  }
  const formula = _dwaInterpolateFormula(rawFormula, profile, session, effectiveSupDie, freeD4Fallback);
  if (!formula) return null;
  return {
    formula,
    rawFormula,
    damageType: String(dmg.damageType || "weapon").trim() || "weapon",
    doublesOnCrit: Boolean(dmg.doublesOnCrit)
  };
}

function _dwaNormalizeCostSpec(profile, session, ag, baseName, opts = {}) {
  const rawCost = (ag && ag.cost && typeof ag.cost === "object") ? ag.cost : null;
  const legacyResId = String((ag && (ag.resourceId || ag.linkedRes)) || "").trim();
  let pool = rawCost && rawCost.pool ? String(rawCost.pool).trim() : "";
  let resourceId = String((rawCost && rawCost.resourceId) || legacyResId || "").trim() || null;
  let amount = 0;
  if (pool) {
    amount = rawCost.amount !== undefined && rawCost.amount !== null ? Math.max(0, Math.trunc(Number(rawCost.amount) || 0)) : 1;
  } else if (resourceId) {
    pool = "resource";
    amount = 1;
  }
  const base = {
    pool: pool || null,
    amount,
    maxAmount: (rawCost && rawCost.maxAmount !== undefined) ? rawCost.maxAmount : null,
    resourceId,
    storage: "none",
    key: null,
    remaining: null,
    max: null,
    affordable: true,
    disabledReason: "",
    freeD4Fallback: false,
    freeD4Source: "",
    freeD4Label: "",
    hasAnyFreeD4: false,
    effectiveSupDie: null,
    freeD4State: null
  };
  if (!pool || amount <= 0) return base;

  const pLow = pool.toLowerCase();
  if (pLow === "superiority" || pLow === "superioritydice") {
    const freeState = resolveManeuverFreeD4State(profile, session, baseName);
    const supRem = Math.max(0, Number(freeState.sup?.remaining) || 0);
    const supMax = Math.max(0, Number(freeState.sup?.max) || 0);
    const normalDie = freeState.sup?.size ? String(freeState.sup.size) : "d4";
    const prefFree = Boolean(opts.freeD4Preference && freeState.hasAnyFreeD4);
    const useFree = prefFree || Boolean(freeState.freeD4Fallback && supRem < amount);
    base.freeD4State = freeState;
    base.hasAnyFreeD4 = Boolean(freeState.hasAnyFreeD4);
    if (useFree) {
      base.freeD4Fallback = true;
      base.freeD4Source = freeState.freeD4Source;
      base.freeD4Label = freeState.freeD4Label;
      base.effectiveSupDie = "d4";
      if (freeState.freeD4Source === "knowledgeUnbound") {
        base.storage = "none";
        base.key = null;
        base.remaining = null;
        base.max = null;
        base.affordable = true;
      } else if (freeState.freeD4Source === "superiorityMastery") {
        base.storage = "spent";
        base.key = "superiority_mastery_d4";
        base.remaining = freeState.masteryFreeLeft;
        base.max = freeState.masteryFreeMax;
        base.affordable = freeState.masteryFreeLeft >= 1;
        if (!base.affordable) base.disabledReason = "No free d4 (Superiority Mastery) uses remaining";
      } else if (freeState.freeD4Source === "splashFighter") {
        base.storage = "spent";
        base.key = "splash_fighter_superiority";
        base.remaining = freeState.splashFighterLeft;
        base.max = freeState.splashMax;
        base.affordable = freeState.splashFighterLeft >= 1;
        if (!base.affordable) base.disabledReason = "No free d4 (Splashclass) uses remaining";
      }
      return base;
    }
    base.storage = "field";
    base.key = "superiorityUsed";
    base.remaining = supRem;
    base.max = supMax;
    base.effectiveSupDie = normalDie;
    base.affordable = supRem >= amount;
    if (!base.affordable) base.disabledReason = "No superiority dice remaining";
    return base;
  }

  if (pLow === "force" || pLow === "forcepoints" || pLow === "tech" || pLow === "techpoints" || pLow === "focus" || pLow === "focuspoints" || pLow === "resource") {
    const info = _drGetPoolRemaining(profile, session, pLow, resourceId);
    if (info) {
      base.storage = info.storage;
      base.key = info.key;
      base.remaining = info.remaining;
      base.max = info.max;
      base.affordable = info.remaining === null ? true : info.remaining >= amount;
      if (!base.affordable) base.disabledReason = `Insufficient ${pool}${resourceId ? ` (${resourceId})` : ""}`;
    } else if (pLow === "resource" && resourceId) {
      const spent = Math.max(0, Number(session?.spent?.[resourceId]) || 0);
      base.storage = "spent";
      base.key = resourceId;
      base.remaining = null;
      base.max = null;
      base.spent = spent;
      base.affordable = true;
    }
    return base;
  }

  if (pLow === "hitdice" || pLow === "legendary") {
    base.storage = "custom";
    base.key = pLow;
    if (pLow === "legendary" && Number.isFinite(Number(opts.legendaryRemaining))) {
      base.remaining = Math.max(0, Number(opts.legendaryRemaining));
      base.affordable = base.remaining >= amount;
      if (!base.affordable) base.disabledReason = "Insufficient legendary actions";
    }
    return base;
  }

  return base;
}

function resolveDelegatedWeaponAttackSpec(profile, session, grantOrManeuver, opts = {}) {
  const o = (opts && typeof opts === "object") ? opts : {};
  const { ag, parent } = _dwaExtractGrant(grantOrManeuver);
  if (!ag || typeof ag !== "object") {
    return {
      isDelegated: false,
      delegateActor: null,
      isSelfExecuted: false,
      isAllyOrOtherDelegated: false,
      launchable: false,
      blockedReason: "Missing delegated weapon-attack grant",
      delegateWeaponScope: "any",
      candidates: [],
      costSpec: _dwaNormalizeCostSpec(profile, session, null, "", o),
      modifiers: { bonusDamage: null, attackBonus: 0, attackBonusDie: null, attackBonusDisplay: null, rollModeMod: null, onHit: [], weaponRider: null, turnCondition: null, triggerEvent: null, triggerScope: null }
    };
  }
  const baseName = String(o.baseName || ag.name || parent?.name || ag.title || "").trim();
  const displayName = String(o.displayName || ag.title || ag.name || parent?.name || baseName).trim();
  const cKey = ag.canonicalKey || parent?.canonicalKey || canonicalActionKey(baseName || displayName);
  const zone = String(o.zone || ag.zone || parent?.zone || "special").trim().toLowerCase() || "special";
  const actorInfo = isSelfExecutedDelegatedWeaponAttack(ag);
  const delegateWeaponScope = normalizeDelegateWeaponScope(ag.delegateWeaponScope || parent?.delegateWeaponScope || o.delegateWeaponScope);
  const candidates = resolveDelegatedWeaponCandidates(profile, session, delegateWeaponScope, o);
  const costSpec = _dwaNormalizeCostSpec(profile, session, ag, baseName, o);

  const bonusDamage = _dwaBuildBonusDamage(ag, profile, session, costSpec.effectiveSupDie, costSpec.freeD4Fallback);
  const attackBonus = Number.isFinite(Number(ag.attackBonus)) ? Math.trunc(Number(ag.attackBonus)) : 0;
  const rawAttackBonusDie = ag.attackBonusDie ? String(ag.attackBonusDie).trim() : "";
  const attackBonusDie = rawAttackBonusDie
    ? (_dwaInterpolateFormula(rawAttackBonusDie, profile, session, costSpec.effectiveSupDie, costSpec.freeD4Fallback) || null)
    : null;
  const attackBonusDisplay = (attackBonus !== 0 || attackBonusDie)
    ? formatToHitDisplay(attackBonus, attackBonusDie ? [attackBonusDie] : [])
    : null;

  let rollModeMod = null;
  const rawMode = String(ag.rollModeMod || ag.rollMode || "").trim().toLowerCase();
  if (rawMode === "advantage" || rawMode === "disadvantage") rollModeMod = rawMode;
  else if (ag.grantAdvantage) rollModeMod = "advantage";
  else if (ag.grantDisadvantage) rollModeMod = "disadvantage";

  const onHit = [];
  if (Array.isArray(ag.riders)) {
    for (const r of ag.riders) {
      if (!r || typeof r !== "object") continue;
      const timing = String(r.timing || "onHit").trim().toLowerCase();
      if (timing !== "onhit") continue;
      const note = r.note || r.summary || r.description || "";
      onHit.push({
        ...r,
        note: note ? _dwaInterpolateFormula(note, profile, session, costSpec.effectiveSupDie, costSpec.freeD4Fallback) : ""
      });
    }
  }
  if (ag.onHit) {
    if (Array.isArray(ag.onHit)) {
      for (const item of ag.onHit) onHit.push(item);
    } else {
      onHit.push(ag.onHit);
    }
  }
  if (ag.save && typeof ag.save === "object") onHit.push({ kind: "save", save: ag.save });
  if (ag.condition) onHit.push({ kind: "condition", condition: ag.condition });

  const cadence = String(ag.cadence || "unlimited").trim();
  let blockedReason = "";
  if (!actorInfo.isDelegated) blockedReason = "Not a delegated weapon attack";
  else if (!actorInfo.isSelfExecuted) blockedReason = actorInfo.blockedReason;
  else if (!costSpec.affordable) blockedReason = costSpec.disabledReason || "Insufficient resource";
  else if (!candidates.length) blockedReason = `No eligible ${delegateWeaponScope} weapon equipped`;

  const launchable = Boolean(actorInfo.isDelegated && actorInfo.isSelfExecuted && costSpec.affordable && candidates.length > 0);
  return {
    name: displayName,
    baseName,
    canonicalKey: cKey,
    zone,
    cadence,
    isDelegated: actorInfo.isDelegated,
    delegateActor: actorInfo.delegateActor,
    isSelfExecuted: actorInfo.isSelfExecuted,
    isAllyOrOtherDelegated: actorInfo.isAllyOrOtherDelegated,
    launchable,
    blockedReason,
    delegateWeaponScope,
    candidates,
    costSpec,
    modifiers: {
      bonusDamage,
      attackBonus,
      attackBonusDie,
      attackBonusDisplay,
      rollModeMod,
      onHit,
      weaponRider: ag.weaponRider || null,
      turnCondition: ag.turnCondition || null,
      triggerEvent: ag.triggerEvent || null,
      triggerScope: ag.triggerScope || null
    },
    source: ag.source || parent?.source || null,
    summary: ag.summary || parent?.summary || ""
  };
}

function applyDelegatedWeaponAttackSpendPure(profile, session, resolvedSpec, opts = {}) {
  const o = (opts && typeof opts === "object") ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  const fail = reason => ({ ok: false, reason, session: nextSession, receipt: null });
  if (!resolvedSpec || typeof resolvedSpec !== "object") return fail("Missing delegated weapon-attack spec");
  if (!resolvedSpec.isDelegated) return fail("Not a delegated weapon attack");
  if (!resolvedSpec.isSelfExecuted && !o.allowNonSelf) {
    return fail(resolvedSpec.blockedReason || "Delegated weapon attack is not self-executed");
  }
  const cKey = resolvedSpec.canonicalKey || canonicalActionKey(resolvedSpec.baseName || resolvedSpec.name || "");
  const cs = resolvedSpec.costSpec || {};
  if (cs.pool && cs.amount > 0 && cs.affordable === false) {
    return fail(cs.disabledReason || `Insufficient ${cs.pool}`);
  }

  const hasExternalTe = Boolean(o.turnEconomy && typeof o.turnEconomy === "object");
  const teTarget = hasExternalTe
    ? (o.mutateInPlace ? o.turnEconomy : _teClone(o.turnEconomy))
    : ((nextSession.playerCombat && nextSession.playerCombat.turnEconomy && typeof nextSession.playerCombat.turnEconomy === "object")
      ? nextSession.playerCombat.turnEconomy
      : ((nextSession.turnEconomy && typeof nextSession.turnEconomy === "object") ? nextSession.turnEconomy : null));
  const tePath = hasExternalTe
    ? "external"
    : ((nextSession.playerCombat && nextSession.playerCombat.turnEconomy === teTarget) ? "playerCombat" : "root");
  const cadence = String(resolvedSpec.cadence || "unlimited").trim();
  if (teTarget && cKey) {
    if (cadence === "oncePerTurn" && Number(teTarget.freeInterruptsUsedTurn?.[cKey] || 0) >= 1) {
      return fail("Already used this turn (1/turn)");
    }
    if (cadence === "oncePerRound" && Number(teTarget.freeInterruptsUsedRound?.[cKey] || 0) >= 1) {
      return fail("Already used this round (1/round)");
    }
  }

  const spentEntries = [];
  if (cs.pool && cs.amount > 0 && cs.storage !== "none" && cs.storage !== "custom" && cs.key) {
    const delta = cs.freeD4Fallback ? 1 : Math.max(1, Math.trunc(Number(cs.amount) || 1));
    if (cs.storage === "spent") {
      if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
      const hadKey = Object.prototype.hasOwnProperty.call(nextSession.spent, cs.key);
      const prevValue = Math.max(0, Number(nextSession.spent[cs.key]) || 0);
      nextSession.spent[cs.key] = prevValue + delta;
      spentEntries.push({ storage: "spent", key: cs.key, prevValue, hadKey, delta });
    } else if (cs.storage === "field") {
      const hadKey = Object.prototype.hasOwnProperty.call(nextSession, cs.key);
      const prevValue = Math.max(0, Number(nextSession[cs.key]) || 0);
      nextSession[cs.key] = prevValue + delta;
      spentEntries.push({ storage: "field", key: cs.key, prevValue, hadKey, delta });
    }
  }

  let turnSlotDelta = null;
  if (o.spendTurnSlot && teTarget && resolvedSpec.zone && resolvedSpec.zone !== "special") {
    const prevTurnEconomy = _teClone(teTarget);
    const slotRes = spendActorTurnSlotPure(teTarget, resolvedSpec.zone, { ...o, mutateInPlace: true });
    if (slotRes && slotRes.ok === false) {
      for (const e of spentEntries) {
        if (e.storage === "spent") {
          if (e.hadKey) nextSession.spent[e.key] = e.prevValue;
          else delete nextSession.spent[e.key];
        } else if (e.storage === "field") {
          if (e.hadKey) nextSession[e.key] = e.prevValue;
          else delete nextSession[e.key];
        }
      }
      return fail(slotRes.reason || `Cannot spend ${resolvedSpec.zone} slot`);
    }
    turnSlotDelta = { tePath, slot: resolvedSpec.zone, prevTurnEconomy };
  }

  let teDelta = null;
  if (teTarget && cKey && (cadence === "oncePerTurn" || cadence === "oncePerRound")) {
    const prevTurn = Number(teTarget.freeInterruptsUsedTurn?.[cKey] || 0);
    const prevRound = Number(teTarget.freeInterruptsUsedRound?.[cKey] || 0);
    if (cadence === "oncePerTurn") {
      if (!_teIsPlainObj(teTarget.freeInterruptsUsedTurn)) teTarget.freeInterruptsUsedTurn = {};
      teTarget.freeInterruptsUsedTurn[cKey] = prevTurn + 1;
    }
    if (cadence === "oncePerRound") {
      if (!_teIsPlainObj(teTarget.freeInterruptsUsedRound)) teTarget.freeInterruptsUsedRound = {};
      teTarget.freeInterruptsUsedRound[cKey] = prevRound + 1;
    }
    teDelta = { tePath, key: cKey, cadence, prevTurn, prevRound };
  }

  return {
    ok: true,
    session: nextSession,
    turnEconomy: teTarget,
    receipt: {
      applied: true,
      refunded: false,
      key: cKey,
      name: resolvedSpec.name || "",
      freeD4Fallback: Boolean(cs.freeD4Fallback),
      freeD4Source: cs.freeD4Source || "",
      spentEntries,
      teDelta,
      turnSlotDelta
    }
  };
}

function refundDelegatedWeaponAttackSpendPure(session, receipt, opts = {}) {
  const o = (opts && typeof opts === "object") ? opts : {};
  const nextSession = o.mutateInPlace ? (session || {}) : _teClone(session || {});
  if (!session || !receipt || typeof receipt !== "object" || !receipt.applied) {
    return { ok: false, reason: "Missing or unapplied receipt", session: nextSession, refunded: false };
  }
  if (receipt.refunded) {
    return { ok: false, reason: "Receipt already refunded", session: nextSession, refunded: false };
  }
  const entries = Array.isArray(receipt.spentEntries) ? receipt.spentEntries : [];
  for (const e of entries) {
    if (!e || !e.key) continue;
    if (e.storage === "spent") {
      if (!_teIsPlainObj(nextSession.spent)) nextSession.spent = {};
      if (e.hadKey) nextSession.spent[e.key] = e.prevValue;
      else delete nextSession.spent[e.key];
    } else if (e.storage === "field") {
      if (e.hadKey) nextSession[e.key] = e.prevValue;
      else delete nextSession[e.key];
    }
  }
  const extTeTarget = (o.turnEconomy && typeof o.turnEconomy === "object")
    ? (o.mutateInPlace ? o.turnEconomy : _teClone(o.turnEconomy))
    : null;
  const resolveTe = path => {
    if (path === "external") return extTeTarget;
    if (path === "playerCombat") return nextSession.playerCombat?.turnEconomy || null;
    return nextSession.turnEconomy || null;
  };
  if (receipt.turnSlotDelta && receipt.turnSlotDelta.prevTurnEconomy) {
    const teTarget = resolveTe(receipt.turnSlotDelta.tePath);
    if (teTarget && typeof teTarget === "object") {
      for (const k of Object.keys(teTarget)) delete teTarget[k];
      Object.assign(teTarget, _teClone(receipt.turnSlotDelta.prevTurnEconomy));
    }
  }
  if (receipt.teDelta && receipt.teDelta.key) {
    const teTarget = resolveTe(receipt.teDelta.tePath);
    if (teTarget && typeof teTarget === "object") {
      const k = receipt.teDelta.key;
      if (receipt.teDelta.cadence === "oncePerTurn" && _teIsPlainObj(teTarget.freeInterruptsUsedTurn)) {
        if (receipt.teDelta.prevTurn > 0) teTarget.freeInterruptsUsedTurn[k] = receipt.teDelta.prevTurn;
        else delete teTarget.freeInterruptsUsedTurn[k];
      }
      if (receipt.teDelta.cadence === "oncePerRound" && _teIsPlainObj(teTarget.freeInterruptsUsedRound)) {
        if (receipt.teDelta.prevRound > 0) teTarget.freeInterruptsUsedRound[k] = receipt.teDelta.prevRound;
        else delete teTarget.freeInterruptsUsedRound[k];
      }
    }
  }
  const outTe = extTeTarget || resolveTe(receipt.turnSlotDelta?.tePath || receipt.teDelta?.tePath || "playerCombat");
  return { ok: true, session: nextSession, turnEconomy: outTe, refunded: true, receipt: { ...receipt, refunded: true } };
}


/* ---------- 13. Shared Dynamic N-Step Attack Pipeline Engine (M8p.52c) ---------- */

const _DAP_STEP_LABELS = Object.freeze({
  preAttackContest: "Contest",
  prepare: "Prepare",
  outcome: "Outcome",
  postHitDamage: "Damage",
  riderSaves: "Saves",
  result: "Result"
});

const _DAP_DAMAGING_OUTCOMES = new Set(["hit", "crit", "failedSave", "failedSaveMax"]);
const _DAP_NON_DAMAGING_OUTCOMES = new Set(["miss", "saved", "failed"]);

const _DAP_TARGET_REQ_LABELS = Object.freeze({
  grappledBySelf: "Target grappled by you",
  appropriatePhysiology: "Appropriate physiology",
  within15ft: "Target within 15 ft"
});

function _dapToPoolKey(raw) {
  return String(raw || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function _dapResolveDcToken(formula, profile, session) {
  const raw = String(formula || "").trim();
  if (!raw) return null;
  const interpolated = raw.includes("{") && profile && typeof profile === "object"
    ? interpolateRuleTokens(raw, profile, session)
    : raw;
  const match = String(interpolated || "").match(/-?\d+/);
  const num = match ? Number(match[0]) : NaN;
  const value = Number.isFinite(num) ? Math.trunc(num) : null;
  const abilityMatch = raw.match(/\{dc([A-Za-z]{3})\}/i);
  const abilityCode = abilityMatch ? abilityMatch[1].toUpperCase() : "";
  return {
    formula: raw,
    value,
    abilityCode,
    label: value !== null ? ("DC " + value + (abilityCode ? (" (" + abilityCode + ")") : "")) : raw
  };
}

function _dapExtractWeaponProperties(item, stats) {
  const out = new Set();
  const addProp = p => {
    const raw = (p && typeof p === "object") ? (p.name || p.id || p.key || "") : p;
    const norm = String(raw || "").trim().toLowerCase();
    if (norm) out.add(norm);
  };
  for (const src of [item?.properties, stats?.properties, item?.weaponProperties, stats?.weaponProperties]) {
    if (Array.isArray(src)) src.forEach(addProp);
  }
  if (stats?.finesse || item?.finesse) out.add("finesse");
  if (stats?.light || item?.light) out.add("light");
  if (stats?.heavy || item?.heavy) out.add("heavy");
  if (stats?.ranged || item?.ranged) out.add("ranged");
  return out;
}

function _dapEvaluateArmorGate(profile, session, requiredClear) {
  if (!requiredClear) return { ok: true, reason: "" };
  if (!profile || typeof profile !== "object" || !profile.scores) return { ok: true, reason: "" };
  const arm = armorStats(profile, session || {});
  if (!arm || typeof arm !== "object") return { ok: true, reason: "" };
  const armorTier = String(arm.armor?.armor || "").trim().toLowerCase();
  const hasMediumOrHeavyArmor = Boolean(arm.heavy || armorTier === "medium" || armorTier === "heavy");
  let shieldTier = "";
  if (arm.shield && typeof arm.shield === "object") {
    shieldTier = (typeof shieldTierOf === "function")
      ? String(shieldTierOf(arm.shield) || "").trim().toLowerCase()
      : ((Number(arm.shield.ac) >= 3 || /heavy/i.test(arm.shield.name || "")) ? "heavy" : ((Number(arm.shield.ac) === 2 || /medium/i.test(arm.shield.name || "")) ? "medium" : "light"));
  }
  const hasMediumOrHeavyShield = shieldTier === "medium" || shieldTier === "heavy";
  if (hasMediumOrHeavyArmor) return { ok: false, reason: "Requires no medium or heavy armor" };
  if (hasMediumOrHeavyShield) return { ok: false, reason: "Requires no medium or heavy shield" };
  return { ok: true, reason: "" };
}

function _dapExtractFormulaFromDamageSpec(damageSpec, profile, session) {
  if (!damageSpec || typeof damageSpec !== "object") return "";
  if (damageSpec.formula) {
    const raw = String(damageSpec.formula).trim();
    return raw.includes("{") && profile && typeof profile === "object"
      ? interpolateRuleTokens(raw, profile, session)
      : raw;
  }
  if (Array.isArray(damageSpec.scaling) && damageSpec.scaling.length && profile && typeof profile === "object") {
    const lvl = Math.max(1, Math.trunc(Number(profile.level) || 1));
    let best = null;
    for (const row of damageSpec.scaling) {
      if (!row || typeof row !== "object") continue;
      const minLvl = Math.trunc(Number(row.level ?? row.minLevel ?? 1) || 1);
      if (minLvl <= lvl && (!best || minLvl >= Math.trunc(Number(best.level ?? best.minLevel ?? 1) || 1))) {
        best = row;
      }
    }
    if (best) {
      if (best.formula) {
        const raw = String(best.formula).trim();
        return raw.includes("{") ? interpolateRuleTokens(raw, profile, session) : raw;
      }
      const c = Math.max(0, Math.trunc(Number(best.diceCount ?? best.count) || 0));
      const d = Math.max(0, Math.trunc(Number(best.dieSize ?? best.die) || 0));
      if (c > 0 && d > 0) return formatDiceFormula({ count: c, die: d, bonus: Number(best.bonus) || 0 });
    }
  }
  const count = Math.max(0, Math.trunc(Number(damageSpec.diceCount ?? damageSpec.count) || 0));
  const die = Math.max(0, Math.trunc(Number(damageSpec.dieSize ?? damageSpec.die) || 0));
  if (count > 0 && die > 0) {
    return formatDiceFormula({ count, die, bonus: Number(damageSpec.bonus) || 0 });
  }
  return "";
}

function _dapMatchSourcePoolEntry(entry, poolKey) {
  if (!entry || !poolKey) return false;
  const candidates = [
    entry.canonicalKey,
    entry.id,
    entry.name,
    entry.title,
    entry.actionFamily,
    entry.actionGroup?.id,
    entry.grant?.actionFamily,
    entry.grant?.sourcePool
  ];
  for (const c of candidates) {
    const ck = _dapToPoolKey(c);
    if (!ck) continue;
    if (ck === poolKey || (poolKey.length >= 4 && ck.startsWith(poolKey)) || (ck.length >= 4 && poolKey.startsWith(ck))) return true;
  }
  return false;
}

function _dapResolveSourcePoolInfo(profile, session, sourcePool, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const poolKey = _dapToPoolKey(sourcePool);
  if (!poolKey) return { poolKey: "", diceCount: 0, dieSize: 0, bonus: 0, formula: "", damageType: "", doublesOnCrit: true, active: false, sourceName: "" };

  const activeKeys = o.activeDamageGrantKeys instanceof Set
    ? o.activeDamageGrantKeys
    : new Set(Array.isArray(o.activeDamageGrantKeys) ? o.activeDamageGrantKeys.map(k => String(k || "").trim()).filter(Boolean) : []);

  const poolCandidates = [];
  const pushList = list => { if (Array.isArray(list)) for (const x of list) if (x) poolCandidates.push(x); };
  pushList(o.sourcePoolCandidates);
  pushList(o.onHitRiders);
  pushList(o.damageRiders);
  if (!poolCandidates.length && profile && typeof profile === "object") {
    const granted = resolveGrantedActions(profile, session || {}, { hideUnavailable: false });
    pushList(granted);
  }

  let matched = null;
  for (const entry of poolCandidates) {
    if (_dapMatchSourcePoolEntry(entry, poolKey)) {
      matched = entry;
      break;
    }
  }
  if (!matched && o.sourcePoolDiceOverride && Number.isFinite(Number(o.sourcePoolDiceOverride[sourcePool]))) {
    const c = Math.max(0, Math.trunc(Number(o.sourcePoolDiceOverride[sourcePool])));
    const die = Math.max(0, Math.trunc(Number(o.sourcePoolDieOverride?.[sourcePool]) || 6));
    return {
      poolKey,
      diceCount: c,
      dieSize: die,
      bonus: 0,
      formula: c > 0 ? formatDiceFormula({ count: c, die, bonus: 0 }) : "",
      damageType: String(o.defaultDamageType || "").trim().toLowerCase(),
      doublesOnCrit: true,
      active: activeKeys.size === 0 ? c > 0 : activeKeys.has(sourcePool),
      sourceName: String(sourcePool)
    };
  }
  if (!matched) {
    return { poolKey, diceCount: 0, dieSize: 0, bonus: 0, formula: "", damageType: "", doublesOnCrit: true, active: false, sourceName: "" };
  }

  const dmgSpec = matched.damage || matched.grant?.damage || null;
  const formula = _dapExtractFormulaFromDamageSpec(dmgSpec, profile, session);
  const parsed = formula ? parseDiceFormula(formula) : null;
  const firstTerm = parsed?.terms?.[0] || null;
  const diceCount = Math.max(0, Math.trunc(Number(firstTerm?.count ?? dmgSpec?.diceCount ?? dmgSpec?.count) || 0));
  const dieSize = Math.max(0, Math.trunc(Number(firstTerm?.die ?? dmgSpec?.dieSize ?? dmgSpec?.die) || 0));
  const bonus = Math.trunc(Number(parsed?.bonus ?? dmgSpec?.bonus) || 0);
  const entryKey = String(matched.canonicalKey || matched.key || matched.id || "").trim();
  const isActive = activeKeys.size > 0
    ? (activeKeys.has(entryKey) || activeKeys.has(String(matched.id || "")) || activeKeys.has(sourcePool))
    : Boolean(matched.active || matched.available !== false);

  return {
    poolKey,
    diceCount,
    dieSize,
    bonus,
    formula: diceCount > 0 && dieSize > 0 ? formatDiceFormula({ count: diceCount, die: dieSize, bonus }) : "",
    damageType: String(dmgSpec?.damageType || dmgSpec?.type || "").trim().toLowerCase(),
    doublesOnCrit: dmgSpec?.doublesOnCrit !== false,
    active: isActive,
    sourceName: String(matched.name || matched.sourceName || sourcePool)
  };
}

function projectDiceTradeoffDamage(poolInfo, diceTradeoff, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const pool = _teIsPlainObj(poolInfo) ? poolInfo : { diceCount: 0, dieSize: 0, bonus: 0, damageType: "", doublesOnCrit: true };
  const dt = _teIsPlainObj(diceTradeoff) ? diceTradeoff : null;
  const isCrit = Boolean(o.isCrit);
  const selectedOption = _teIsPlainObj(o.selectedOption) ? o.selectedOption : null;
  const baseDice = Math.max(0, Math.trunc(Number(pool.diceCount) || 0));
  const dieSize = Math.max(0, Math.trunc(Number(pool.dieSize) || 0));
  const bonus = Math.trunc(Number(pool.bonus) || 0);
  const doublesOnCrit = pool.doublesOnCrit !== false;

  let deductedDice = 0;
  if (dt) {
    if (dt.mode === "all") deductedDice = baseDice;
    else if (dt.mode === "variable") deductedDice = Math.min(baseDice, Math.max(0, Math.trunc(Number(o.variableDiceCount) || 0)));
    else deductedDice = Math.min(baseDice, Math.max(0, Math.trunc(Number(dt.forgoDiceCount) || 0)));
  }

  const remainingBaseDice = Math.max(0, baseDice - deductedDice);
  const effectiveBaseDice = (isCrit && doublesOnCrit) ? baseDice * 2 : baseDice;
  const effectiveRemainingDice = (isCrit && doublesOnCrit) ? remainingBaseDice * 2 : remainingBaseDice;
  const remainingFormula = (effectiveRemainingDice > 0 && dieSize > 0)
    ? formatDiceFormula({ count: effectiveRemainingDice, die: dieSize, bonus })
    : (bonus !== 0 ? formatDiceFormula({ count: 0, die: 0, bonus }) : "0");
  const rollsEffect = Boolean(selectedOption?.rollsForgoneDice || dt?.rollForgoneDiceForEffect);
  const effectRollFormula = (rollsEffect && deductedDice > 0 && dieSize > 0)
    ? formatDiceFormula({ count: deductedDice, die: dieSize, bonus: 0 })
    : "";

  let projectedDamageText = remainingFormula;
  if (o.weaponStats && typeof o.weaponStats === "object") {
    const extraDamageTerms = [];
    if (effectiveRemainingDice > 0 && dieSize > 0) {
      extraDamageTerms.push({
        terms: [{ count: remainingBaseDice, die: dieSize }],
        bonus,
        damageType: String(pool.damageType || o.weaponStats.type || "").trim().toLowerCase(),
        doublesOnCrit
      });
    }
    projectedDamageText = formatWeaponRiderAdjustedDamage(
      o.weaponStats,
      { extraDamageTerms },
      {
        isCrit,
        diceMultiplier: o.diceMultiplier,
        damageChange: o.damageChange,
        hasSpecialNoDice: o.hasSpecialNoDice
      }
    );
  }

  return {
    baseDice,
    effectiveBaseDice,
    deductedDice,
    remainingBaseDice,
    remainingDice: effectiveRemainingDice,
    dieSize,
    remainingFormula,
    rollsForgoneDice: rollsEffect,
    effectRollFormula,
    projectedDamageText
  };
}

function resolveDiceTradeoffOptions(profile, session = null, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const sess = _teIsPlainObj(session) ? session : {};
  const entries = [];
  const seenKeys = new Set();

  const collect = list => {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (!entry || typeof entry !== "object") continue;
      const grant = (entry.grant && typeof entry.grant === "object") ? entry.grant : entry;
      const dt = (grant.diceTradeoff && typeof grant.diceTradeoff === "object") ? grant.diceTradeoff : null;
      if (!dt || !Array.isArray(dt.options) || !dt.options.length) continue;
      const key = String(entry.key || entry.canonicalKey || entry.id || grant.name || entry.name || "").trim();
      if (!key || seenKeys.has(key)) continue;
      seenKeys.add(key);
      entries.push({ entry, grant, dt, key });
    }
  };

  collect(o.onHitRiders);
  collect(o.preAttackRiders);
  collect(o.damageRiders);
  if (!entries.length && profile && typeof profile === "object") {
    collect(resolveGrantedActions(profile, sess, { hideUnavailable: false }));
  }

  const weaponProps = _dapExtractWeaponProperties(o.item, o.stats);
  const armorGateCache = {};
  const te = _teIsPlainObj(sess.playerCombat?.turnEconomy)
    ? sess.playerCombat.turnEconomy
    : (_teIsPlainObj(sess.turnEconomy) ? sess.turnEconomy : null);
  const bonusRemaining = te && Number.isFinite(Number(te.bonusActionsRemaining))
    ? Math.max(0, Math.trunc(Number(te.bonusActionsRemaining)))
    : null;

  const results = [];
  for (const { entry, grant, dt, key } of entries) {
    const sourcePool = String(dt.sourcePool || "").trim();
    const poolInfo = _dapResolveSourcePoolInfo(profile, sess, sourcePool, o);
    const mode = dt.mode === "all" ? "all" : (dt.mode === "variable" ? "variable" : "fixed");
    const minSourceDice = Math.max(0, Math.trunc(Number(dt.minSourceDice) || (mode === "fixed" ? (Number(dt.forgoDiceCount) || 1) : 1)));
    const forgoDiceCount = mode === "all" ? poolInfo.diceCount : Math.max(0, Math.trunc(Number(dt.forgoDiceCount) || 0));

    // Structural gate: mode==="all" grants on bonus/non-active pool hits bypass active-pool requirement
    const isNonActivePoolBypass = mode === "all" && (grant.zone === "bonus" || Boolean(entry.consumesBonusAction || grant.weaponRider?.consumesBonusAction));
    const poolActiveOk = isNonActivePoolBypass ? true : poolInfo.active;

    let enabled = entry.available !== false;
    let disabledReason = String(entry.disabledReason || "");
    if (enabled && poolInfo.diceCount < minSourceDice) {
      enabled = false;
      disabledReason = `Requires ${minSourceDice}+ ${sourcePool || "source"} dice (have ${poolInfo.diceCount})`;
    }
    if (enabled && !poolActiveOk) {
      enabled = false;
      disabledReason = `Requires active ${poolInfo.sourceName || sourcePool}`;
    }
    if (enabled && Array.isArray(dt.weaponPropertyGate) && dt.weaponPropertyGate.length) {
      const hasProp = dt.weaponPropertyGate.some(p => weaponProps.has(String(p || "").trim().toLowerCase()));
      if (!hasProp) {
        enabled = false;
        disabledReason = "Requires weapon property: " + dt.weaponPropertyGate.join(" or ");
      }
    }
    if (enabled && dt.noMediumOrHeavyArmorOrShield) {
      if (!armorGateCache.res) armorGateCache.res = _dapEvaluateArmorGate(profile, sess, true);
      if (!armorGateCache.res.ok) {
        enabled = false;
        disabledReason = armorGateCache.res.reason;
      }
    }
    const consumesBonus = Boolean(entry.consumesBonusAction || grant.weaponRider?.consumesBonusAction);
    if (enabled && consumesBonus && bonusRemaining !== null && bonusRemaining <= 0 && !o.ignoreTurnEconomy) {
      enabled = false;
      disabledReason = "Bonus Action already spent";
    }

    const dcResolved = dt.dcFormula ? _dapResolveDcToken(dt.dcFormula, profile, sess) : null;
    const dcChoicesResolved = Array.isArray(dt.dcFormulaChoices)
      ? dt.dcFormulaChoices.map(f => _dapResolveDcToken(f, profile, sess)).filter(Boolean)
      : [];
    const ridersArr = Array.isArray(grant.riders) ? grant.riders : (Array.isArray(entry.riders) ? entry.riders : []);
    const targetReqCue = dt.targetRequirement ? (_DAP_TARGET_REQ_LABELS[dt.targetRequirement] || String(dt.targetRequirement)) : "";

    const options = dt.options.map(opt => {
      const rIdx = Number.isInteger(opt.riderIndex) ? opt.riderIndex : -1;
      const riderSpec = rIdx >= 0 && rIdx < ridersArr.length ? ridersArr[rIdx] : null;
      const saveSpec = (riderSpec && riderSpec.save && typeof riderSpec.save === "object") ? riderSpec.save : null;
      const saveAbilityChoices = Array.isArray(opt.saveAbilityChoices) ? [...opt.saveAbilityChoices] : [];
      const requiresSave = Boolean(saveSpec || saveAbilityChoices.length > 0 || dcChoicesResolved.length > 0);
      const rollsForgone = Boolean(opt.rollsForgoneDice || dt.rollForgoneDiceForEffect);
      const effectRollFormula = (rollsForgone && forgoDiceCount > 0 && poolInfo.dieSize > 0)
        ? formatDiceFormula({ count: forgoDiceCount, die: poolInfo.dieSize, bonus: 0 })
        : "";
      return {
        id: String(opt.id || ""),
        label: String(opt.label || opt.id || ""),
        riderIndex: rIdx,
        requiresSave,
        saveAbility: saveSpec?.ability || (saveAbilityChoices[0] || ""),
        saveAbilityChoices,
        saveSpec,
        dcFormula: saveSpec?.dcFormula || dt.dcFormula || (dcChoicesResolved[0]?.formula || ""),
        dcValue: saveSpec?.dcFormula
          ? (_dapResolveDcToken(saveSpec.dcFormula, profile, sess)?.value ?? dcResolved?.value ?? null)
          : (dcResolved?.value ?? null),
        dcChoices: dcChoicesResolved,
        rollsForgoneDice: rollsForgone,
        effectRollFormula,
        secondaryTarget: opt.secondaryTarget ? _teClone(opt.secondaryTarget) : null,
        allyEffect: Boolean(opt.allyEffect),
        note: String(riderSpec?.note || riderSpec?.effect || "")
      };
    });

    results.push({
      key,
      name: String(grant.name || entry.name || key),
      zone: String(grant.zone || entry.zone || "free"),
      sourcePool,
      sourcePoolInfo: poolInfo,
      mode,
      forgoDiceCount,
      minSourceDice,
      consumesBonusAction: consumesBonus,
      targetRequirement: dt.targetRequirement || null,
      targetRequirementLabel: targetReqCue,
      weaponPropertyGate: Array.isArray(dt.weaponPropertyGate) ? [...dt.weaponPropertyGate] : [],
      noMediumOrHeavyArmorOrShield: Boolean(dt.noMediumOrHeavyArmorOrShield),
      dc: dcResolved,
      dcChoices: dcChoicesResolved,
      rollForgoneDiceForEffect: Boolean(dt.rollForgoneDiceForEffect),
      enabled,
      disabledReason,
      options
    });
  }
  return results;
}

function planDynamicAttackPipeline(profile, session = null, flowModel = null, flowState = null, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const fm = _teIsPlainObj(flowModel) ? flowModel : {};
  const fs = _teIsPlainObj(flowState) ? flowState : {};
  const buckets = _teIsPlainObj(fm.riderBuckets) ? fm.riderBuckets : (_teIsPlainObj(o.riderBuckets) ? o.riderBuckets : {});

  const preAttackRiders = Array.isArray(buckets.preAttack) ? buckets.preAttack : (Array.isArray(o.preAttackRiders) ? o.preAttackRiders : []);
  const onHitRiders = Array.isArray(buckets.onHit) ? buckets.onHit : (Array.isArray(o.onHitRiders) ? o.onHitRiders : []);
  const followUpRiders = Array.isArray(fm.followUpRiders) ? fm.followUpRiders : (Array.isArray(o.followUpRiders) ? o.followUpRiders : []);

  const contestedPreAttackRiders = preAttackRiders.filter(r => r && r.contestedCheck && typeof r.contestedCheck === "object");
  const hasPreAttackContest = contestedPreAttackRiders.length > 0;

  const selectedOutcome = String(o.selectedOutcome ?? fs.outcome ?? fm.resultStep?.selectedOutcome ?? "").trim();
  const isCrit = selectedOutcome === "crit" || Boolean(o.isCrit);
  const isDamagingOutcome = selectedOutcome === "" || _DAP_DAMAGING_OUTCOMES.has(selectedOutcome);
  const isExplicitNonDamaging = selectedOutcome !== "" && _DAP_NON_DAMAGING_OUTCOMES.has(selectedOutcome);

  const selectedTradeoffsMap = _teIsPlainObj(fs.selectedDiceTradeoffs) ? fs.selectedDiceTradeoffs : (_teIsPlainObj(o.selectedDiceTradeoffs) ? o.selectedDiceTradeoffs : {});
  const diceTradeoffOptions = resolveDiceTradeoffOptions(profile, session, {
    ...o,
    item: o.item || fm.item,
    stats: o.stats || fm.stats,
    preAttackRiders,
    onHitRiders,
    damageRiders: o.damageRiders,
    activeDamageGrantKeys: fs.activeDamageGrantKeys || o.activeDamageGrantKeys
  });

  const activeDiceTradeoffs = [];
  let primaryDamageProjection = null;
  for (const dtEntry of diceTradeoffOptions) {
    const selOptId = String(selectedTradeoffsMap[dtEntry.key] || "").trim();
    if (!selOptId || !dtEntry.enabled) continue;
    const selOpt = dtEntry.options.find(opt => opt.id === selOptId);
    if (!selOpt) continue;
    const proj = projectDiceTradeoffDamage(dtEntry.sourcePoolInfo, dtEntry, {
      isCrit,
      selectedOption: selOpt,
      weaponStats: o.stats || fm.stats,
      diceMultiplier: o.diceMultiplier,
      damageChange: fm.damageChange ?? o.damageChange,
      hasSpecialNoDice: o.hasSpecialNoDice
    });
    activeDiceTradeoffs.push({
      key: dtEntry.key,
      name: dtEntry.name,
      optionId: selOpt.id,
      optionLabel: selOpt.label,
      option: selOpt,
      dc: dtEntry.dc,
      dcChoices: dtEntry.dcChoices,
      projection: proj
    });
    if (!primaryDamageProjection) primaryDamageProjection = proj;
  }

  const variableSpendRiders = onHitRiders.filter(r => {
    const c = r?.cost || r?.grant?.cost;
    return Boolean(c && (c.perPointSpent || Number(c.dicePerPoint) > 0));
  });
  const hasPostHitDamageChoices = !isExplicitNonDamaging && (
    (Array.isArray(fm.resultStep?.legalPostRollRiders) && fm.resultStep.legalPostRollRiders.length > 0) ||
    onHitRiders.length > 0 ||
    diceTradeoffOptions.some(d => d.enabled) ||
    variableSpendRiders.length > 0
  );

  // Rider saves & follow-ups
  const riderSaveItems = [];
  for (const act of activeDiceTradeoffs) {
    if (act.option.requiresSave) {
      riderSaveItems.push({
        key: act.key + ":" + act.optionId,
        sourceName: act.name + " — " + act.optionLabel,
        saveAbility: act.option.saveAbility,
        saveAbilityChoices: act.option.saveAbilityChoices,
        dcValue: act.option.dcValue,
        dcFormula: act.option.dcFormula,
        dcChoices: act.option.dcChoices,
        secondaryTarget: act.option.secondaryTarget,
        note: act.option.note
      });
    }
  }
  const hasPropertySave = Boolean(fm.resultStep?.hasPropertyOutcomes || fm.resultStep?.hasActivePoisons);
  const eligibleFollowUps = followUpRiders.filter(r => r && r.available !== false);
  const hasRiderSavesStep = !isExplicitNonDamaging && (
    riderSaveItems.length > 0 ||
    eligibleFollowUps.length > 0 ||
    (hasPropertySave && Boolean(selectedOutcome && isDamagingOutcome))
  );

  const nonContestedPreCount = preAttackRiders.length - contestedPreAttackRiders.length;
  const hasPrepareChoices = Boolean(
    !fm.skipPrepareStep && (
      (Number(fm.prepareChoiceCount) || 0) > 0 ||
      nonContestedPreCount > 0 ||
      (Array.isArray(fm.modeChoices) && fm.modeChoices.length > 1) ||
      Boolean(fm.hasTradeoffs) ||
      Boolean(fm.canSpendInspiration) ||
      Boolean(fm.skipPrepareStep === false && (fm.prepareChoiceCount !== undefined || fm.modeChoices !== undefined))
    )
  );
  const skipPrepareStep = Boolean(fm.skipPrepareStep) || (!hasPrepareChoices && !fm.prepareWarnings?.length && !fm.prepareBlocks?.length);
  const skipOutcomeStep = Boolean(fm.skipOutcomeStep || fm.resultStep?.outcomeKind === "auto");
  const skipResultStep = Boolean(fm.skipResultStep);

  const stepIds = [];
  if (hasPreAttackContest) stepIds.push("preAttackContest");
  if (!skipPrepareStep) stepIds.push("prepare");
  if (!skipOutcomeStep) stepIds.push("outcome");
  if (hasPostHitDamageChoices) stepIds.push("postHitDamage");
  if (hasRiderSavesStep) stepIds.push("riderSaves");
  if (!skipResultStep) stepIds.push("result");
  if (!stepIds.length) stepIds.push("result");

  const activeStep = String(fs.step || fm.activeStep || stepIds[0]).trim();
  const activeIdx = Math.max(0, stepIds.indexOf(activeStep));
  const breadcrumbs = stepIds.map((id, idx) => ({
    id,
    index: idx,
    label: _DAP_STEP_LABELS[id] || id,
    summary: id === "postHitDamage" && activeDiceTradeoffs.length
      ? activeDiceTradeoffs.map(a => a.optionLabel).join(", ")
      : (id === "outcome" && selectedOutcome ? selectedOutcome : ""),
    status: idx < activeIdx ? "done" : (idx === activeIdx ? "active" : "upcoming"),
    clickable: idx < activeIdx
  }));

  const phaseIsolation = {};
  for (const id of DYNAMIC_ATTACK_STEP_ORDER) {
    phaseIsolation[id] = stepIds.includes(id) && activeStep === id;
  }

  return {
    stepIds,
    activeStep: stepIds.includes(activeStep) ? activeStep : stepIds[0],
    breadcrumbs,
    phaseIsolation,
    skippedSteps: DYNAMIC_ATTACK_STEP_ORDER.filter(id => !stepIds.includes(id)),
    skipPrepareStep,
    skipOutcomeStep,
    skipResultStep,
    hasPreAttackContest,
    contestedPreAttackRiders,
    hasPostHitDamageChoices,
    hasRiderSavesStep,
    diceTradeoffOptions,
    activeDiceTradeoffs,
    variableSpendRiders,
    riderSaveItems,
    followUpItems: eligibleFollowUps,
    damageProjection: primaryDamageProjection,
    loadedAmmoSummary: o.loadedAmmoSummary || fm.loadedAmmoSummary || null
  };
}

function resolveDynamicAttackNextStep(pipeline, currentStep = "") {
  const steps = Array.isArray(pipeline?.stepIds) ? pipeline.stepIds : [];
  if (!steps.length) return "done";
  const cur = String(currentStep || pipeline?.activeStep || steps[0]).trim();
  const idx = steps.indexOf(cur);
  if (idx < 0) return steps[0];
  return idx + 1 < steps.length ? steps[idx + 1] : "done";
}

function resolveDynamicAttackBackTarget(pipeline, currentStep = "") {
  const steps = Array.isArray(pipeline?.stepIds) ? pipeline.stepIds : [];
  if (!steps.length) return "";
  const cur = String(currentStep || pipeline?.activeStep || steps[0]).trim();
  const idx = steps.indexOf(cur);
  return idx > 0 ? steps[idx - 1] : "";
}

function transitionDynamicAttackStepPure(flowState, pipeline, targetStep, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const src = _teIsPlainObj(flowState) ? flowState : {};
  const st = o.mutateInPlace ? src : _teClone(src);
  const steps = Array.isArray(pipeline?.stepIds) ? pipeline.stepIds : [...DYNAMIC_ATTACK_STEP_ORDER];
  const target = String(targetStep || "").trim();
  if (!steps.includes(target)) {
    return { ok: false, reason: "invalid-step", step: String(st.step || steps[0] || "prepare"), flowState: st };
  }
  const prevStep = String(st.step || steps[0] || "prepare").trim();
  const prevIdx = steps.indexOf(prevStep);
  const targetIdx = steps.indexOf(target);
  const direction = targetIdx < prevIdx ? "back" : (targetIdx > prevIdx ? "forward" : "stay");

  if (target === "result" && o.outcome !== undefined) {
    st.outcome = String(o.outcome || "");
  }
  if (direction === "back") {
    if (target === "preAttackContest") {
      st.committed = false;
      st.outcome = "";
      st.selectedDiceTradeoffs = {};
      st.selectedSaveAbilities = {};
      st.selectedDcFormulas = {};
      st.riderSaveOutcomes = {};
      st.contestOutcomes = {};
    } else if (target === "prepare") {
      st.committed = false;
      st.outcome = "";
      st.selectedDiceTradeoffs = {};
      st.selectedSaveAbilities = {};
      st.selectedDcFormulas = {};
      st.riderSaveOutcomes = {};
    } else if (target === "outcome") {
      st.outcome = "";
      st.selectedDiceTradeoffs = {};
      st.selectedSaveAbilities = {};
      st.selectedDcFormulas = {};
      st.riderSaveOutcomes = {};
    } else if (target === "postHitDamage") {
      st.riderSaveOutcomes = {};
    }
  }
  st.step = target;
  if (direction === "forward" && target !== "preAttackContest" && target !== "prepare") {
    st.committed = true;
  }
  return { ok: true, step: target, prevStep, direction, flowState: st };
}

/* ---------- Unified Secondary-Check & Casting-Rider Contract (Pass M8p.59b, S02) ---------- */

function normalizeCastingRiderLedger(raw) {
  const out = { powers: {}, creatures: {} };
  if (!_teIsPlainObj(raw)) return out;
  for (const bucket of ["powers", "creatures"]) {
    const srcBucket = raw[bucket];
    if (!_teIsPlainObj(srcBucket)) continue;
    for (const [rawKey, rawMap] of Object.entries(srcBucket)) {
      const normKey = _teNormName(rawKey);
      if (!normKey || !_teIsPlainObj(rawMap)) continue;
      let entry = null;
      for (const [riderId, val] of Object.entries(rawMap)) {
        const rid = String(riderId || "").trim();
        if (!rid || val !== true) continue;
        if (!entry) entry = {};
        entry[rid] = true;
      }
      if (entry) out[bucket][normKey] = entry;
    }
  }
  return out;
}

function resetCastingRiderLedgerPure(session, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const prevLedger = normalizeCastingRiderLedger(session?.castingRiderLedger);
  const changed = Object.keys(prevLedger.powers).length > 0 || Object.keys(prevLedger.creatures).length > 0;
  const ledger = { powers: {}, creatures: {} };
  const hasSess = _teIsPlainObj(session);
  const nextSession = hasSess ? (o.mutateInPlace ? session : _teClone(session)) : null;
  if (nextSession) nextSession.castingRiderLedger = ledger;
  return { nextSession, ledger, changed };
}

function markCastingRiderUsedPure(session, powerName, creatureKey, riderId, opts = {}) {
  const o = _teIsPlainObj(opts) ? opts : {};
  const perPower = o.perPower !== false;
  const perCreature = Boolean(o.perCreature);
  const rid = String(riderId || "").trim();
  const normPower = _teNormName(powerName);
  const normCreature = _teNormName(creatureKey);
  const hasSess = _teIsPlainObj(session);
  const nextSession = hasSess ? (o.mutateInPlace ? session : _teClone(session)) : null;
  const ledger = normalizeCastingRiderLedger(nextSession?.castingRiderLedger);
  let changed = false;
  if (rid && perPower && normPower) {
    if (!ledger.powers[normPower]) ledger.powers[normPower] = {};
    if (ledger.powers[normPower][rid] !== true) {
      ledger.powers[normPower][rid] = true;
      changed = true;
    }
  }
  if (rid && perCreature && normCreature) {
    if (!ledger.creatures[normCreature]) ledger.creatures[normCreature] = {};
    if (ledger.creatures[normCreature][rid] !== true) {
      ledger.creatures[normCreature][rid] = true;
      changed = true;
    }
  }
  if (nextSession) nextSession.castingRiderLedger = ledger;
  return { nextSession, ledger, changed };
}

function _teEvalRiderMaxDice(formula, pb) {
  const safePb = Math.max(1, Number(pb) || 2);
  if (typeof formula === "number" && Number.isFinite(formula)) return Math.max(1, Math.trunc(formula));
  const f = String(formula || "").trim();
  if (f === "halfProfUp") return Math.max(1, Math.ceil(safePb / 2));
  if (f === "halfProf") return Math.max(1, Math.floor(safePb / 2));
  if (f === "prof") return Math.max(1, Math.trunc(safePb));
  const parsed = Number(f);
  return Number.isFinite(parsed) && parsed > 0 ? Math.max(1, Math.trunc(parsed)) : null;
}

function resolveCastingRiderState(profile, session, powerName, creatureKey, opts = {}) {
  const sess = _teIsPlainObj(session) ? session : {};
  const o = _teIsPlainObj(opts) ? opts : {};
  const ledger = normalizeCastingRiderLedger(sess.castingRiderLedger);
  if (!profile || typeof profile !== "object") {
    return { riders: [], ledger, hasGatedRiders: false, available: false };
  }
  const normPower = _teNormName(powerName);
  const normCreature = _teNormName(creatureKey);
  const wantType = String(o.powerType || "").trim().toLowerCase();
  const pb = Math.max(1, Number(proficiencyBonusBreakdown(profile, sess)?.total) || Number(profile.proficiency) || 2);
  const castEff = resolveCastingEffects(profile, sess);
  const mods = Array.isArray(castEff?.castingModifiers) ? castEff.castingModifiers : [];
  const riders = [];
  for (const m of mods) {
    if (!m || !_teIsPlainObj(m.riderGate)) continue;
    const modType = String(m.powerType || "").trim().toLowerCase();
    if (wantType && modType && modType !== "all" && modType !== wantType) continue;
    const gate = m.riderGate;
    const sourceName = String(m.sourceName || m.source?.name || "Casting Rider").trim();
    const riderId = String(gate.riderId || m.riderId || _teNormName(sourceName) || "casting_rider")
      .replace(/[^a-z0-9_:-]+/g, "_");
    const powerUsed = Boolean(gate.perPower && normPower && ledger.powers[normPower]?.[riderId] === true);
    const creatureUsed = Boolean(gate.perCreature && normCreature && ledger.creatures[normCreature]?.[riderId] === true);
    const diePowerUsed = Boolean(
      gate.dieOverride?.perPower && normPower && ledger.powers[normPower]?.[riderId + ":die"] === true
    );
    const available = !(powerUsed || creatureUsed);
    let blockedReason = "";
    if (powerUsed) blockedReason = "Already used for this power since last rest";
    else if (creatureUsed) blockedReason = "Already used on this creature since last rest";
    const maxDice = gate.dieOverride ? _teEvalRiderMaxDice(gate.dieOverride.maxDiceFormula, pb) : null;
    riders.push({
      riderId,
      sourceName,
      powerType: m.powerType || "all",
      gate,
      powerUsed,
      creatureUsed,
      diePowerUsed,
      available,
      blockedReason,
      maxDice
    });
  }
  return {
    riders,
    ledger,
    hasGatedRiders: riders.length > 0,
    available: riders.some(r => r.available)
  };
}

function buildSecondaryCheckPromptSpec(profile, session, kind, ctx = {}) {
  const sess = _teIsPlainObj(session) ? session : {};
  const c = _teIsPlainObj(ctx) ? ctx : {};
  const hasProfile = Boolean(profile && typeof profile === "object");

  if (kind === "counterCast") {
    const power = _teIsPlainObj(c.power)
      ? c.power
      : (typeof c.power === "string" && c.power.trim() ? powerRule(c.power.trim()) : null);
    const enemyLevel = Math.max(0, Math.min(9, Math.trunc(Number(c.enemyPowerLevel ?? 0) || 0)));
    const baseAuto = Math.max(0, Math.trunc(Number(power?.autoCounterMaxLevel ?? 3) || 3));
    const castLevel = Math.max(0, Math.trunc(Number(c.castLevel ?? power?.level ?? baseAuto) || baseAuto));
    const autoThreshold = Math.max(baseAuto, castLevel);
    const autoSuccess = enemyLevel <= autoThreshold;
    const dc = autoSuccess ? null : (10 + enemyLevel);
    const counterType = String(power?.counterPowerType || power?.type || c.counterPowerType || "Force").trim().toLowerCase();
    const cs = hasProfile ? castingStats(profile, sess) : null;
    const fcCtx = (counterType !== "tech" && hasProfile)
      ? resolveForceCastingContext(profile, sess, { power, casting: cs })
      : null;
    const ability = counterType === "tech"
      ? (cs?.techAbility || "Intelligence")
      : (fcCtx?.ability || cs?.forceAbility || "Wisdom");
    const poolRerolls = hasProfile ? resolveActorPoolRerollRules(profile, sess, "check") : [];
    const sourceName = String(power?.name || c.sourceName || "");
    return {
      kind: "counterCast",
      title: sourceName ? `Counter-Cast: ${sourceName}` : "Counter-Cast Check",
      ability,
      dc,
      autoSuccess,
      autoThreshold,
      enemyPowerLevel: enemyLevel,
      castLevel,
      sourceName,
      reactions: [],
      poolRerolls
    };
  }

  if (kind === "concentrationSave") {
    const srcPowers = Array.isArray(c.sourcePowers)
      ? c.sourcePowers.filter(Boolean).map(String)
      : activeConcentrations(sess);
    const isDualConcentration = srcPowers.length >= 2;
    const damage = Math.max(0, Math.trunc(Number(c.damage ?? 0) || 0));
    const combinedLevels = srcPowers.reduce((sum, nm) => sum + (Number(powerRule(nm)?.level) || 0), 0);
    const rawDc = isDualConcentration
      ? Math.max(10 + combinedLevels, Math.floor(damage / 2))
      : Math.max(10, Math.floor(damage / 2));
    const allEff = hasProfile ? (collectCharacterEffects(profile, sess) || []) : [];
    const autoSuccess = allEff.some(e => e && e.type === "concentrationMod" && e.cannotBreak === true);
    const dc = autoSuccess ? null : rawDc;
    const saveCtx = hasProfile
      ? resolveSaveModalContext(profile, sess, "Constitution", { isConcentration: true, damageTaken: damage })
      : null;
    const reactions = [];
    const seen = new Set();
    const triggers = [
      ...(Array.isArray(saveCtx?.autoSucceedTriggers) ? saveCtx.autoSucceedTriggers.map(t => (t && typeof t === "object" ? { ...t, autoSucceedSave: true } : t)) : []),
      ...(Array.isArray(saveCtx?.reactionTriggers) ? saveCtx.reactionTriggers : [])
    ];
    for (const t of triggers) {
      if (!t || typeof t !== "object") continue;
      if (!t.autoSucceedSave && String(t.triggerScope || "").trim().toLowerCase() !== "concentration") continue;
      const key = String(t.id || _teNormName(t.name || ""));
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const canReactOk = t.requiresReaction === false ? true : Boolean(t.canReact ?? saveCtx?.canReact);
      const canAfford = Boolean(t.canAfford);
      const available = canReactOk && canAfford;
      let blockedReason = "";
      if (!canReactOk) blockedReason = "Reaction already used";
      else if (!canAfford) blockedReason = "Insufficient resources";
      const poolId = t.cost?.pool && t.cost.pool !== "resource"
        ? String(t.cost.pool)
        : String(t.cost?.resourceId || t.resourceId || t.cost?.pool || "");
      reactions.push({
        id: String(t.id || key),
        name: String(t.name || ""),
        poolId,
        costAmount: Math.max(1, Number(t.cost?.amount) || 1),
        autoSucceedSave: Boolean(t.autoSucceedSave),
        available,
        blockedReason
      });
    }
    const poolRerolls = hasProfile ? resolveActorPoolRerollRules(profile, sess, "save") : [];
    return {
      kind: "concentrationSave",
      title: isDualConcentration ? "Dual Concentration Save" : "Concentration Save",
      ability: "Constitution",
      dc,
      autoSuccess,
      isDualConcentration,
      sourcePowers: srcPowers.slice(),
      sourceName: String(c.sourceName || ""),
      reactions,
      poolRerolls
    };
  }

  if (kind === "deathSave") {
    const hpEff = hasProfile ? resolveHpEffects(profile, sess) : null;
    const poolRerolls = hasProfile ? resolveActorPoolRerollRules(profile, sess, "save") : [];
    return {
      kind: "deathSave",
      title: "Death Saving Throw",
      ability: "",
      dc: 10,
      autoSuccess: false,
      deathSaveAdvantage: Boolean(hpEff?.deathSaveAdvantage),
      deathSaveBonus: Number(hpEff?.deathSaveBonus) || 0,
      sourceName: String(c.sourceName || ""),
      reactions: [],
      poolRerolls
    };
  }

  if (kind === "zeroHpTransition") {
    const stoppers = hasProfile
      ? resolveZeroHpStoppers(profile, sess)
      : { all: [], ready: [], readyAuto: [], readyPrompt: [] };
    const usesDeathSaves = hasProfile ? Boolean(actorUsesDeathSaves(profile, sess)) : false;
    const killedOutright = Boolean(c.killedOutright);
    const nonLethal = Boolean(c.nonLethal);
    const rawPromptStoppers = Array.isArray(c.promptStoppers) ? c.promptStoppers : (stoppers?.all || []).filter(s => s && s.mode === "prompt");
    const autoSuccess = c.autoStopperTriggered !== undefined
      ? Boolean(c.autoStopperTriggered)
      : Boolean(!nonLethal && (stoppers?.readyAuto || []).some(s => !killedOutright || s.allowMassiveDamage));
    const reactions = rawPromptStoppers.map(s => {
      const eligible = Boolean(s.ready) && (!killedOutright || Boolean(s.allowMassiveDamage));
      let blockedReason = "";
      if (killedOutright && !s.allowMassiveDamage) blockedReason = "Massive damage instant death";
      else if (!s.ready) blockedReason = "No uses remaining";
      return {
        id: String(s.resourceId || _teNormName(s.name || "zero_hp_stopper")),
        name: String(s.name || ""),
        poolId: String(s.pointPool || s.resourceId || ""),
        costAmount: s.pointCost === "all" ? 1 : Math.max(1, Number(s.pointCost) || 1),
        autoSucceedSave: false,
        available: eligible,
        blockedReason
      };
    });
    return {
      kind: "zeroHpTransition",
      title: "Zero Hit Points",
      ability: "",
      dc: null,
      autoSuccess,
      usesDeathSaves,
      nonLethal,
      killedOutright,
      excessDamage: Math.max(0, Math.trunc(Number(c.excessDamage ?? 0) || 0)),
      maxHp: Math.max(0, Math.trunc(Number(c.maxHp ?? 0) || 0)),
      sourceName: String(c.sourceName || ""),
      reactions,
      poolRerolls: []
    };
  }

  return {
    kind: String(kind || ""),
    title: "Secondary Check",
    ability: "",
    dc: null,
    autoSuccess: false,
    sourceName: String(c.sourceName || ""),
    reactions: [],
    poolRerolls: []
  };
}

