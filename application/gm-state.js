/* SW5e Character Viewer — Phase 7 GM State Schema, Multi-Encounter Storage & Per-Encounter Undo Stack
 * Lazy-loaded via loadLazyScript("application/gm-state.js"); strictly excluded from index.html, precached in sw.js.
 * Completely isolated from Player Character storage (sw5e-character-viewer:v1) and Player Play View.
 */

const GM_STORAGE_KEY = "sw5e-character-viewer:gm:v1";
const GM_WINDOW_NAME_PREFIX = "SW5E_GM_STATE_V1:";
const GM_SCHEMA_VERSION = 1;
const GM_ENCOUNTER_EXPORT_FORMAT = "sw5e-character-viewer-encounter";
const GM_ENCOUNTER_EXPORT_SCHEMA = 1;
const GM_HISTORY_LIMIT = 30;
const GM_COMBAT_LOG_LIMIT = 100;
const GM_SAVE_DEBOUNCE_MS = 180;

const GM_COMBATANT_KINDS = Object.freeze([
  "statblock",
  "linked-pc",
  "linked-companion",
  "placeholder",
  "deployable"
]);
const _GM_COMBATANT_KIND_SET = new Set(GM_COMBATANT_KINDS);

const GM_COMBATANT_SIDES = Object.freeze([
  "party",
  "enemy",
  "ally",
  "neutral"
]);
const _GM_COMBATANT_SIDE_SET = new Set(GM_COMBATANT_SIDES);

const GM_SURPRISE_RULE_MODES = Object.freeze([
  "sw5e-raw",
  "5e-2024"
]);
const _GM_SURPRISE_RULE_MODE_SET = new Set(GM_SURPRISE_RULE_MODES);

function normalizeGmSurpriseRuleMode(raw) {
  const clean = String(raw || "").trim().toLowerCase();
  return _GM_SURPRISE_RULE_MODE_SET.has(clean) ? clean : "sw5e-raw";
}

const GM_ABILITY_KEYS = Object.freeze([
  "Strength",
  "Dexterity",
  "Constitution",
  "Intelligence",
  "Wisdom",
  "Charisma"
]);

const GM_SHADOW_ACTOR_KEYS = Object.freeze([
  "hp",
  "maxHp",
  "tempHp",
  "ac",
  "saves",
  "passivePerception",
  "dexScore",
  "initiativeMod",
  "concentration",
  "reactionUsed",
  "conditions",
  "effects",
  "deathSaves",
  "legendaryActionsMax",
  "legendaryActionsRemaining",
  "rechargeSpent",
  "notes",
  "profile",
  "session"
]);

const _gmStatblockProfileCache = new WeakMap();

function _gmNormKey(name) {
  if (typeof normalizeName === "function") return normalizeName(name);
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function _gmAbilityMod(score) {
  const n = Number(score);
  return Math.floor(((Number.isFinite(n) ? n : 10) - 10) / 2);
}

function setActorExhaustion(session, level) {
  if (!_gmIsPlainObj(session)) return 0;
  const clamped = _gmNormalizeInt(level, 0, 0, 6);
  session.exhaustion = clamped;
  if (!Array.isArray(session.effects)) session.effects = [];
  const idx = session.effects.findIndex(e => _gmNormKey(e?.name) === "exhaustion");
  if (clamped <= 0) {
    if (idx >= 0) session.effects.splice(idx, 1);
  } else if (idx >= 0) {
    session.effects[idx].value = clamped;
    session.effects[idx].isCondition = true;
  } else {
    session.effects.push({ name: "Exhaustion", value: clamped, isCondition: true });
  }
  return clamped;
}

function _gmNormalizeActorSession(rawSession, defaults = {}) {
  const s = _gmIsPlainObj(rawSession) ? rawSession : {};
  const fallbackHp = _gmNormalizeInt(defaults.hp, _gmNormalizeInt(defaults.maxHp, 0, 0), 0);
  if (!Number.isFinite(Number(s.hp))) s.hp = fallbackHp;
  else s.hp = Math.max(0, Math.trunc(Number(s.hp)));

  const legacyTempHp = Number.isFinite(Number(s.tempHp)) ? Math.max(0, Math.trunc(Number(s.tempHp))) : 0;
  if (!Number.isFinite(Number(s.temp))) s.temp = legacyTempHp;
  else {
    s.temp = Math.max(0, Math.trunc(Number(s.temp)));
    if (s.temp === 0 && legacyTempHp > 0) s.temp = legacyTempHp;
  }
  if ("tempHp" in s) delete s.tempHp;
  if (typeof s.tempSource !== "string") s.tempSource = "";

  s.concentration = typeof s.concentration === "string" ? s.concentration : "";
  if (typeof s.reactionUsed !== "boolean") s.reactionUsed = false;
  if (!Number.isFinite(Number(s.forceUsed))) s.forceUsed = 0;
  else s.forceUsed = Math.max(0, Math.trunc(Number(s.forceUsed)));
  if (!Number.isFinite(Number(s.techUsed))) s.techUsed = 0;
  else s.techUsed = Math.max(0, Math.trunc(Number(s.techUsed)));
  if (!Number.isFinite(Number(s.tempForce))) s.tempForce = 0;
  else s.tempForce = Math.max(0, Math.trunc(Number(s.tempForce)));
  if (!Number.isFinite(Number(s.tempTech))) s.tempTech = 0;
  else s.tempTech = Math.max(0, Math.trunc(Number(s.tempTech)));
  if (typeof s.notes !== "string") s.notes = "";

  if (typeof defaultHighLevelCasting === "function") {
    s.highLevelCasting = defaultHighLevelCasting(s.highLevelCasting);
  } else if (!_gmIsPlainObj(s.highLevelCasting)) {
    s.highLevelCasting = { level4: false, level5: false, level6: false, level7: false, level8: false, level9: false };
  } else {
    for (const k of ["level4", "level5", "level6", "level7", "level8", "level9"]) {
      if (typeof s.highLevelCasting[k] !== "boolean") s.highLevelCasting[k] = false;
    }
  }
  if (!_gmIsPlainObj(s.spent)) s.spent = {};
  if (!_gmIsPlainObj(s.statModifiers)) s.statModifiers = {};
  if (!_gmIsPlainObj(s.death)) {
    s.death = { successes: 0, failures: 0 };
  } else {
    s.death.successes = _gmNormalizeInt(s.death.successes, 0, 0, 3);
    s.death.failures = _gmNormalizeInt(s.death.failures, 0, 0, 3);
  }
  if (!Array.isArray(s.effects)) s.effects = [];
  if (!_gmIsPlainObj(s.statblockState)) {
    s.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
  } else {
    if (!_gmIsPlainObj(s.statblockState.rechargeSpent)) s.statblockState.rechargeSpent = {};
    s.statblockState.legendaryUsed = _gmNormalizeInt(s.statblockState.legendaryUsed, 0, 0);
    if (!_gmIsPlainObj(s.statblockState.limitedSpent)) s.statblockState.limitedSpent = {};
    if (!_gmIsPlainObj(s.statblockState.componentHp)) s.statblockState.componentHp = {};
  }

  const exIdx = s.effects.findIndex(e => _gmNormKey(e?.name) === "exhaustion");
  const exFromEff = exIdx >= 0 && Number.isFinite(Number(s.effects[exIdx].value))
    ? _gmNormalizeInt(s.effects[exIdx].value, 1, 0, 6)
    : (exIdx >= 0 ? 1 : 0);
  const hasExplicitEx = Number.isFinite(Number(s.exhaustion));
  const exLevel = hasExplicitEx ? _gmNormalizeInt(s.exhaustion, 0, 0, 6) : exFromEff;
  setActorExhaustion(s, exLevel);
  return s;
}

function _gmHasLegacyShadowFields(raw) {
  if (!_gmIsPlainObj(raw)) return false;
  return (
    raw.hp !== undefined ||
    raw.tempHp !== undefined ||
    (Array.isArray(raw.conditions) && raw.conditions.length > 0) ||
    (Array.isArray(raw.effects) && raw.effects.length > 0) ||
    (_gmIsPlainObj(raw.deathSaves) && (Number(raw.deathSaves.successes) > 0 || Number(raw.deathSaves.failures) > 0 || Boolean(raw.deathSaves.stabilized))) ||
    raw.exhaustion !== undefined ||
    (typeof raw.concentration === "string" && raw.concentration.trim() !== "") ||
    raw.reactionUsed === true ||
    (_gmIsPlainObj(raw.rechargeSpent) && Object.keys(raw.rechargeSpent).length > 0) ||
    (Number.isFinite(Number(raw.legendaryActionsMax)) && Number.isFinite(Number(raw.legendaryActionsRemaining)) && Number(raw.legendaryActionsRemaining) < Number(raw.legendaryActionsMax)) ||
    (typeof raw.notes === "string" && raw.notes.trim() !== "")
  );
}

function _gmMigrateLegacyShadowFieldsToSession(raw, targetSession) {
  if (!_gmIsPlainObj(raw) || !_gmIsPlainObj(targetSession)) return false;
  let migrated = false;

  if (raw.hp !== undefined && raw.hp !== null && Number.isFinite(Number(raw.hp))) {
    targetSession.hp = Math.max(0, Math.trunc(Number(raw.hp)));
    migrated = true;
  }
  if (raw.tempHp !== undefined && raw.tempHp !== null && Number.isFinite(Number(raw.tempHp))) {
    const t = Math.max(0, Math.trunc(Number(raw.tempHp)));
    if (t > 0 || !Number.isFinite(Number(targetSession.temp))) {
      targetSession.temp = t;
      migrated = true;
    }
  }
  if ("tempHp" in targetSession) delete targetSession.tempHp;

  if (typeof raw.concentration === "string" && raw.concentration.trim()) {
    targetSession.concentration = raw.concentration.trim();
    migrated = true;
  }
  if (raw.reactionUsed === true) {
    targetSession.reactionUsed = true;
    migrated = true;
  }
  if (_gmIsPlainObj(raw.deathSaves)) {
    const succ = _gmNormalizeInt(raw.deathSaves.successes, 0, 0, 3);
    const fail = _gmNormalizeInt(raw.deathSaves.failures, 0, 0, 3);
    if (succ > 0 || fail > 0 || !_gmIsPlainObj(targetSession.death)) {
      targetSession.death = { successes: succ, failures: fail };
      migrated = true;
    }
  }

  if (!Array.isArray(targetSession.effects)) targetSession.effects = [];
  const seen = new Set(targetSession.effects.map(e => _gmNormKey(e?.name)).filter(Boolean));
  let migratedExhaustion = null;

  if (Array.isArray(raw.conditions)) {
    for (const rawCond of raw.conditions) {
      const nc = normalizeGmCondition(rawCond);
      if (!nc) continue;
      const nk = _gmNormKey(nc.name);
      if (nk === "exhaustion") {
        migratedExhaustion = Math.max(migratedExhaustion || 0, nc.level || 1);
        continue;
      }
      if (!seen.has(nk)) {
        seen.add(nk);
        const entry = {
          name: nc.name,
          value: nc.level || 1,
          isCondition: true,
          ...(nc.source ? { source: nc.source } : {}),
          ...(nc.note ? { note: nc.note } : {}),
          ...(nc.casterCombatantId ? { casterCombatantId: nc.casterCombatantId } : {}),
          ...(nc.durationSpec ? { durationSpec: _gmClone(nc.durationSpec) } : {}),
          ...(nc.save ? { save: _gmClone(nc.save) } : {})
        };
        targetSession.effects.push(entry);
        migrated = true;
      } else {
        const existing = targetSession.effects.find(e => _gmNormKey(e?.name) === nk);
        if (existing && existing.isCondition !== true) {
          existing.isCondition = true;
          migrated = true;
        }
      }
    }
  }

  if (Array.isArray(raw.effects)) {
    for (const rawEff of raw.effects) {
      const ne = normalizeGmEffect(rawEff);
      if (!ne) continue;
      const nk = _gmNormKey(ne.name);
      if (!seen.has(nk)) {
        seen.add(nk);
        targetSession.effects.push(_gmClone(ne));
        migrated = true;
      }
    }
  }

  if (raw.exhaustion !== undefined && raw.exhaustion !== null && Number.isFinite(Number(raw.exhaustion))) {
    const rawEx = _gmNormalizeInt(raw.exhaustion, 0, 0, 6);
    migratedExhaustion = migratedExhaustion === null ? rawEx : Math.max(migratedExhaustion, rawEx);
  }
  if (migratedExhaustion !== null) {
    setActorExhaustion(targetSession, migratedExhaustion);
    migrated = true;
  }

  if (!_gmIsPlainObj(targetSession.statblockState)) {
    targetSession.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
  }
  if (_gmIsPlainObj(raw.rechargeSpent)) {
    for (const [k, v] of Object.entries(raw.rechargeSpent)) {
      if (k && v) {
        targetSession.statblockState.rechargeSpent[String(k)] = true;
        migrated = true;
      }
    }
  }
  const hasCanonicalLegUsed = _gmIsPlainObj(raw.session?.statblockState)
    && raw.session.statblockState.legendaryUsed !== undefined
    && raw.session.statblockState.legendaryUsed !== null
    && Number.isFinite(Number(raw.session.statblockState.legendaryUsed));
  if (!hasCanonicalLegUsed && Number.isFinite(Number(raw.legendaryActionsMax)) && Number.isFinite(Number(raw.legendaryActionsRemaining))) {
    const legMax = Math.max(0, Math.trunc(Number(raw.legendaryActionsMax)));
    const legRem = Math.max(0, Math.min(legMax, Math.trunc(Number(raw.legendaryActionsRemaining))));
    if (legMax > 0 && legRem < legMax) {
      targetSession.statblockState.legendaryUsed = Math.max(
        _gmNormalizeInt(targetSession.statblockState.legendaryUsed, 0, 0),
        legMax - legRem
      );
      migrated = true;
    }
  }
  if (typeof raw.notes === "string" && raw.notes.trim() && !String(targetSession.notes || "").trim()) {
    targetSession.notes = raw.notes.trim();
    migrated = true;
  }
  return migrated;
}

function _gmFindCatalogStatblockById(statblockId) {
  if (!statblockId) return null;
  if (typeof SW5E_STATBLOCKS !== "undefined" && SW5E_STATBLOCKS) {
    if (Array.isArray(SW5E_STATBLOCKS)) {
      const found = SW5E_STATBLOCKS.find(sb => sb && sb.id === statblockId);
      if (found) return found;
    } else if (typeof SW5E_STATBLOCKS === "object" && SW5E_STATBLOCKS[statblockId]) {
      return SW5E_STATBLOCKS[statblockId];
    }
  }
  const slot = _gmLookupAppSlot(statblockId);
  if (slot?.character?.profile?.statblock) return slot.character.profile.statblock;
  return null;
}

function _gmBuildStatblockActorProfile(combatant) {
  if (!_gmIsPlainObj(combatant)) return null;
  const baseSb = _gmIsPlainObj(combatant.customStatblock)
    ? combatant.customStatblock
    : _gmFindCatalogStatblockById(combatant.statblockId);
  const overrides = _gmIsPlainObj(combatant.profileOverrides) ? combatant.profileOverrides : null;
  const isDemoCmb = Boolean(combatant.isDemoEphemeral) || (isGmDemoActive() && Boolean(_gmDemoState?.encounter?.combatants?.includes(combatant)));
  const sig = String(combatant.statblockId || "") + "|" +
    String(combatant.name || "") + "|" +
    (baseSb ? String(baseSb.id || baseSb.name || "sb") : "none") + "|" +
    (isDemoCmb ? "demo" : "live") + "|" +
    (overrides ? JSON.stringify(overrides) : "");

  const cached = _gmStatblockProfileCache.get(combatant);
  if (cached && cached.sig === sig && cached.baseSb === baseSb) {
    return cached.profile;
  }

  if (!baseSb && !overrides) return null;
  const sb = baseSb ? (overrides ? Object.assign({}, baseSb, overrides) : baseSb) : Object.assign({}, overrides);
  const scores = {};
  for (const ab of GM_ABILITY_KEYS) {
    const v = Number(sb.scores?.[ab]);
    scores[ab] = Number.isFinite(v) ? Math.max(1, Math.trunc(v)) : 10;
  }
  const maxHpDefault = Math.max(1, _gmNormalizeInt(sb.hp?.average ?? sb.hp, _gmNormalizeInt(combatant.maxHp, 10, 1), 1));
  const proficiency = Number.isFinite(Number(sb.proficiencyBonus ?? sb.proficiency))
    ? Math.max(2, Math.trunc(Number(sb.proficiencyBonus ?? sb.proficiency)))
    : 2;
  const forcePowers = [];
  const techPowers = [];
  const castBlocks = Array.isArray(sb.casting) ? sb.casting : (_gmIsPlainObj(sb.casting) ? [sb.casting] : []);
  for (const blk of castBlocks) {
    if (!_gmIsPlainObj(blk)) continue;
    const tiers = Array.isArray(blk.powers)
      ? blk.powers
      : Object.entries(blk.groups || {}).map(([tier, list]) => ({ tier, list }));
    for (const tier of tiers) {
      for (const pn of (Array.isArray(tier?.list) ? tier.list : [])) {
        if (!pn) continue;
        if (blk.kind === "tech") techPowers.push(String(pn));
        else forcePowers.push(String(pn));
      }
    }
  }

  const profile = {
    isStatblock: true,
    ...(isDemoCmb ? { isBuildLocked: true, isDemoEphemeral: true } : {}),
    name: String(combatant.name || sb.name || "Combatant").trim() || "Combatant",
    level: 1,
    proficiency,
    size: String(sb.size || "Medium"),
    hpOverride: maxHpDefault,
    maxHP: maxHpDefault,
    scores,
    baseScores: { ...scores },
    forcePowers: [...new Set(forcePowers)],
    techPowers: [...new Set(techPowers)],
    statblock: sb,
    species: String(sb.creatureType || ""),
    className: "",
    classes: [],
    training: {},
    expertise: {}
  };
  _gmStatblockProfileCache.set(combatant, { sig, baseSb, profile });
  return profile;
}

function resolveCombatantActor(combatant, opts = {}) {
  if (!_gmIsPlainObj(combatant)) return null;
  const kind = String(combatant.kind || "statblock").trim().toLowerCase();
  const slots = Array.isArray(opts.slots)
    ? opts.slots
    : ((typeof app === "object" && app && Array.isArray(app.slots)) ? app.slots : []);

  if (kind === "linked-pc") {
    const slot = combatant.slotId ? (slots.find(s => s && s.id === combatant.slotId) || null) : null;
    if (slot && _gmIsPlainObj(slot.character)) {
      return {
        kind: "linked-pc",
        profile: slot.character.profile || null,
        session: slot.character.session || null,
        ownerProfile: null,
        ownerSession: null,
        slot,
        companion: null,
        detached: false,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    if (_gmIsPlainObj(combatant.detachedActor)) {
      return {
        kind: "linked-pc",
        profile: combatant.detachedActor.profile || null,
        session: combatant.detachedActor.session || null,
        ownerProfile: null,
        ownerSession: null,
        slot: null,
        companion: null,
        detached: true,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    if (_gmIsPlainObj(combatant.profile) || _gmIsPlainObj(combatant.session)) {
      return {
        kind: "linked-pc",
        profile: combatant.profile || null,
        session: combatant.session || null,
        ownerProfile: null,
        ownerSession: null,
        slot: null,
        companion: null,
        detached: true,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    return {
      kind: "linked-pc",
      profile: null,
      session: null,
      ownerProfile: null,
      ownerSession: null,
      slot: null,
      companion: null,
      detached: true,
      isPlaceholder: false,
      placeholderStats: null,
      combatant
    };
  }

  if (kind === "linked-companion") {
    const slot = combatant.slotId ? (slots.find(s => s && s.id === combatant.slotId) || null) : null;
    const ownerChar = slot?.character || null;
    const ownerProfile = ownerChar?.profile || null;
    const ownerSession = ownerChar?.session || null;
    const comps = Array.isArray(ownerSession?.companions) ? ownerSession.companions : [];
    const comp = combatant.companionId
      ? (comps.find(c => c && c.id === combatant.companionId) || null)
      : null;
    if (comp) {
      if (typeof normalizeCompanionSession === "function") {
        normalizeCompanionSession(comp);
      } else {
        _gmNormalizeActorSession(comp);
      }
      const profile = typeof buildCompanionActorProfile === "function"
        ? buildCompanionActorProfile(comp, ownerProfile, ownerSession)
        : null;
      return {
        kind: "linked-companion",
        profile,
        session: comp,
        ownerProfile,
        ownerSession,
        slot,
        companion: comp,
        detached: false,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    if (_gmIsPlainObj(combatant.detachedActor)) {
      const dSession = combatant.detachedActor.session || null;
      const dProfile = combatant.detachedActor.profile || (dSession && typeof buildCompanionActorProfile === "function" ? buildCompanionActorProfile(dSession, null, null) : null);
      return {
        kind: "linked-companion",
        profile: dProfile,
        session: dSession,
        ownerProfile: null,
        ownerSession: null,
        slot: null,
        companion: dSession,
        detached: true,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    return {
      kind: "linked-companion",
      profile: combatant.profile || null,
      session: combatant.session || null,
      ownerProfile: null,
      ownerSession: null,
      slot: null,
      companion: null,
      detached: true,
      isPlaceholder: false,
      placeholderStats: null,
      combatant
    };
  }

  if (kind === "placeholder") {
    const ps = _gmIsPlainObj(combatant.placeholderStats)
      ? combatant.placeholderStats
      : {
          ac: _gmNormalizeInt(combatant.ac, 10, 0),
          maxHp: _gmNormalizeInt(combatant.maxHp, 20, 0),
          passivePerception: _gmNormalizeInt(combatant.passivePerception, 10, 0),
          dexScore: _gmNormalizeInt(combatant.dexScore, 10, 1, 30),
          initiativeMod: _gmNormalizeInt(combatant.initiativeMod, 0),
          saves: _gmNormalizeSavesMap(combatant.saves),
          level: _gmNormalizeNumOrNull(combatant.level)
        };
    if (!_gmIsPlainObj(combatant.session)) {
      combatant.session = _gmNormalizeActorSession({}, { hp: combatant.hp ?? ps.maxHp, maxHp: ps.maxHp });
    }
    return {
      kind: "placeholder",
      profile: null,
      session: combatant.session,
      ownerProfile: null,
      ownerSession: null,
      slot: null,
      companion: null,
      detached: false,
      isPlaceholder: true,
      placeholderStats: ps,
      combatant
    };
  }

  if (kind === "deployable") {
    const depId = String(combatant.deployableId || "").trim();
    const allCmbs = Array.isArray(opts.combatants)
      ? opts.combatants
      : (typeof opts.encounter === "object" && opts.encounter && Array.isArray(opts.encounter.combatants) ? opts.encounter.combatants : []);
    let ownerCombatant = null;
    let ownerActor = null;
    let ownerProfile = null;
    let ownerSession = null;
    let instance = null;

    if (combatant.ownerCombatantId) {
      ownerCombatant = allCmbs.find(c => c && c.id === combatant.ownerCombatantId) || null;
      if (ownerCombatant && String(ownerCombatant.kind || "").trim().toLowerCase() !== "deployable") {
        ownerActor = resolveCombatantActor(ownerCombatant, opts);
        ownerProfile = ownerActor?.profile || null;
        ownerSession = ownerActor?.session || null;
      }
    }
    if (!ownerSession && combatant.ownerSlotId) {
      const ownerSlot = slots.find(s => s && s.id === combatant.ownerSlotId) || null;
      const ownerChar = ownerSlot?.character || null;
      if (combatant.ownerCompanionId && Array.isArray(ownerChar?.session?.companions)) {
        const comp = ownerChar.session.companions.find(c => c && c.id === combatant.ownerCompanionId) || null;
        if (comp) {
          ownerProfile = comp;
          ownerSession = comp.session || null;
        }
      } else if (ownerChar) {
        ownerProfile = ownerChar.profile || null;
        ownerSession = ownerChar.session || null;
      }
    }
    if (ownerSession && Array.isArray(ownerSession.deployables) && depId) {
      instance = ownerSession.deployables.find(d => d && d.id === depId) || null;
    }
    if (instance) {
      return {
        kind: "deployable",
        profile: null,
        session: ownerSession,
        ownerProfile,
        ownerSession,
        ownerCombatant,
        slot: ownerActor?.slot || null,
        companion: ownerActor?.companion || null,
        deployable: instance,
        deployableId: depId,
        detached: false,
        isPlaceholder: false,
        placeholderStats: null,
        combatant
      };
    }
    const detachedDep = _gmIsPlainObj(combatant.detachedDeployable) ? combatant.detachedDeployable : null;
    return {
      kind: "deployable",
      profile: null,
      session: null,
      ownerProfile: null,
      ownerSession: null,
      ownerCombatant: null,
      slot: null,
      companion: null,
      deployable: detachedDep,
      deployableId: depId || String(detachedDep?.id || ""),
      detached: true,
      isPlaceholder: false,
      placeholderStats: null,
      combatant
    };
  }

  // statblock (catalog / homebrew)
  if (!_gmIsPlainObj(combatant.session)) {
    combatant.session = _gmNormalizeActorSession({}, { hp: combatant.hp, maxHp: combatant.maxHp });
  }
  const profile = _gmBuildStatblockActorProfile(combatant) || (_gmIsPlainObj(combatant.profile) ? combatant.profile : null);
  return {
    kind: "statblock",
    profile,
    session: combatant.session,
    ownerProfile: null,
    ownerSession: null,
    slot: null,
    companion: null,
    detached: false,
    isPlaceholder: false,
    placeholderStats: null,
    combatant
  };
}

function _gmApplyPartialProfileHpFallback(profile, rawMaxHp) {
  if (!profile || profile.hpOverride != null) return;
  const hasHpDice = profile.hpDice != null && profile.hpDice !== "" && Number.isFinite(Number(profile.hpDice)) && Number(profile.hpDice) > 0;
  if (hasHpDice) return;
  if (Number.isFinite(Number(rawMaxHp)) && Number(rawMaxHp) > 0) {
    profile.hpOverride = Math.trunc(Number(rawMaxHp));
  }
}

function getCombatantBaseMaxHp(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 1;
  if (actor.isPlaceholder) {
    return Math.max(1, _gmNormalizeInt(actor.placeholderStats?.maxHp, _gmNormalizeInt(combatant?.maxHp, 20, 1), 1));
  }
  const useDetachedCompHpFallback = actor.kind === "linked-companion" && actor.detached && !actor.companion?.statblock && actor.companion?.maxHpOverride == null && Number.isFinite(Number(actor.profile?.hpOverride)) && Number(actor.profile.hpOverride) > 0;
  if (actor.kind === "linked-companion" && actor.companion && !useDetachedCompHpFallback && typeof computeCompanionCoreStats === "function") {
    try {
      const core = computeCompanionCoreStats(actor.companion, actor.ownerProfile, actor.ownerSession);
      if (core && Number.isFinite(Number(core.effectiveMaxHp))) return Math.max(1, Math.trunc(Number(core.effectiveMaxHp)));
    } catch {}
  }
  if (actor.profile && actor.session) {
    if (typeof hitPointMaximum === "function") {
      try {
        const m = hitPointMaximum(actor.profile, actor.session);
        if (Number.isFinite(Number(m)) && Number(m) > 0) return Math.max(1, Math.trunc(Number(m)));
      } catch {}
    }
    if (typeof baseMaxHP === "function") {
      try {
        const m = baseMaxHP(actor.profile, actor.session);
        if (Number.isFinite(Number(m)) && Number(m) > 0) return Math.max(1, Math.trunc(Number(m)));
      } catch {}
    }
  }
  const fallback = Number(actor.profile?.hpOverride ?? actor.profile?.maxHP ?? actor.profile?.statblock?.hp?.average ?? combatant?.maxHp);
  return Number.isFinite(fallback) && fallback > 0 ? Math.max(1, Math.trunc(fallback)) : 10;
}

function getCombatantLiveMaxHp(combatant, opts = {}) {
  const baseMax = getCombatantBaseMaxHp(combatant, opts);
  if (opts && opts.ignorePenalty === true) return baseMax;
  const penalty = Math.max(0, _gmNormalizeInt(combatant?.maxHpPenalty, 0, 0));
  return penalty > 0 ? Math.max(0, baseMax - penalty) : baseMax;
}

function getCombatantLiveHp(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 0;
  let hpVal = null;
  if (actor.session && Number.isFinite(Number(actor.session.hp))) {
    hpVal = Math.max(0, Math.trunc(Number(actor.session.hp)));
  } else if (Number.isFinite(Number(combatant?.hp))) {
    hpVal = Math.max(0, Math.trunc(Number(combatant.hp)));
  } else {
    return getCombatantLiveMaxHp(combatant, opts);
  }
  const penalty = Math.max(0, _gmNormalizeInt(combatant?.maxHpPenalty, 0, 0));
  if (penalty > 0) {
    const effMax = getCombatantLiveMaxHp(combatant, opts);
    if (hpVal > effMax) hpVal = effMax;
  }
  return hpVal;
}

/**
 * Single source of truth for whether a GM combatant uses 0-HP death saving throws.
 * - PCs, Companions, and Party Placeholders always use death saves regardless of side.
 * - Statblocks default to false unless opted in via usesDeathSaves or combatTrait(usesDeathSaves).
 * - Bare statblocks without a resolved profile strictly return false (never pass null to actorUsesDeathSaves).
 */
function doesGmCombatantUseDeathSaves(combatant, opts = {}) {
  if (!combatant || typeof combatant !== "object") return false;
  const kind = String(combatant.kind || "statblock").trim().toLowerCase();
  if (kind === "linked-pc" || kind === "linked-companion" || kind === "placeholder") {
    return true;
  }
  if (combatant.usesDeathSaves === true || combatant.customStatblock?.usesDeathSaves === true) {
    return true;
  }
  const actor = opts.actor || (typeof resolveCombatantActor === "function" ? resolveCombatantActor(combatant, opts) : null);
  if (actor && actor.profile) {
    if (typeof actorUsesDeathSaves === "function") {
      return Boolean(actorUsesDeathSaves(actor.profile, actor.session || null));
    }
    const p = actor.profile;
    if (p.isCompanion === true || p.usesDeathSaves === true || p.statblock?.usesDeathSaves === true) {
      return true;
    }
    if (p.statblock) {
      const lists = [p.statblock.effects, ...(p.statblock.traits || []).map(t => t?.effects)];
      return lists.some(l => Array.isArray(l) && l.some(e => e?.type === "combatTrait" && e.kind === "usesDeathSaves"));
    }
  }
  return false;
}

function getCombatantLiveTempHp(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 0;
  if (actor.session && Number.isFinite(Number(actor.session.temp))) {
    return Math.max(0, Math.trunc(Number(actor.session.temp)));
  }
  if (Number.isFinite(Number(combatant?.tempHp))) return Math.max(0, Math.trunc(Number(combatant.tempHp)));
  return 0;
}

function getCombatantLiveAc(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 10;
  if (actor.isPlaceholder) {
    return _gmNormalizeInt(actor.placeholderStats?.ac, _gmNormalizeInt(combatant?.ac, 10, 0), 0);
  }
  if (actor.kind === "linked-companion" && actor.companion && typeof computeCompanionCoreStats === "function") {
    try {
      const core = computeCompanionCoreStats(actor.companion, actor.ownerProfile, actor.ownerSession);
      if (core && Number.isFinite(Number(core.effectiveAc))) return Math.max(1, Math.trunc(Number(core.effectiveAc)));
    } catch {}
  }
  if (actor.profile && actor.session && typeof armorStats === "function") {
    try {
      const a = armorStats(actor.profile, actor.session);
      if (a && Number.isFinite(Number(a.value))) return Math.max(0, Math.trunc(Number(a.value)));
    } catch {}
  }
  const fallback = Number(actor.profile?.ac ?? actor.profile?.statblock?.ac?.value ?? combatant?.ac);
  return Number.isFinite(fallback) ? Math.max(0, Math.trunc(fallback)) : 10;
}

function getCombatantLiveSaves(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  const out = {};
  if (!actor) {
    for (const ab of GM_ABILITY_KEYS) out[ab] = 0;
    return out;
  }
  if (actor.isPlaceholder) {
    return _gmNormalizeSavesMap(actor.placeholderStats?.saves || combatant?.saves);
  }
  const scores = (actor.profile && actor.session && typeof effectiveScores === "function")
    ? effectiveScores(actor.profile, actor.session)
    : (actor.profile?.scores || actor.profile?.statblock?.scores || {});
  for (const ab of GM_ABILITY_KEYS) {
    let val = null;
    if (actor.profile && actor.session && typeof savingThrowTotal === "function") {
      try {
        const st = savingThrowTotal(actor.profile, actor.session, ab);
        if (Number.isFinite(Number(st))) val = Math.trunc(Number(st));
      } catch {}
    }
    if (val === null) {
      const explicit = actor.profile?.statblock?.saves?.[ab];
      if (explicit !== undefined && explicit !== null && Number.isFinite(Number(explicit))) {
        val = Math.trunc(Number(explicit));
      } else if (combatant?.saves && Number.isFinite(Number(combatant.saves[ab]))) {
        val = Math.trunc(Number(combatant.saves[ab]));
      } else {
        val = _gmAbilityMod(scores?.[ab]);
      }
    }
    out[ab] = val;
  }
  return out;
}

function getCombatantLiveDexScore(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 10;
  if (actor.isPlaceholder) {
    return _gmNormalizeInt(actor.placeholderStats?.dexScore, _gmNormalizeInt(combatant?.dexScore, 10, 1, 30), 1, 30);
  }
  if (actor.profile && actor.session && typeof effectiveScores === "function") {
    try {
      const sc = effectiveScores(actor.profile, actor.session);
      if (sc && Number.isFinite(Number(sc.Dexterity))) return Math.max(1, Math.min(30, Math.trunc(Number(sc.Dexterity))));
    } catch {}
  }
  const rawDex = Number(actor.profile?.scores?.Dexterity ?? actor.profile?.statblock?.scores?.Dexterity ?? combatant?.dexScore);
  return Number.isFinite(rawDex) ? Math.max(1, Math.min(30, Math.trunc(rawDex))) : 10;
}

function getCombatantLiveInitiativeMod(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 0;
  if (actor.isPlaceholder) {
    return _gmNormalizeInt(actor.placeholderStats?.initiativeMod, _gmNormalizeInt(combatant?.initiativeMod, 0));
  }
  const dexMod = _gmAbilityMod(getCombatantLiveDexScore(combatant, opts));
  if (actor.profile && actor.session && typeof resolveInitiativeEffects === "function") {
    try {
      const scores = typeof effectiveScores === "function" ? effectiveScores(actor.profile, actor.session) : (actor.profile.scores || {});
      const conds = typeof conditionState === "function" ? conditionState(actor.session, actor.profile) : {};
      const traits = typeof passiveFeatureProfile === "function" ? passiveFeatureProfile(actor.profile, actor.session) : {};
      const effMods = typeof activeEffectModifiers === "function" ? activeEffectModifiers(actor.profile, actor.session) : {};
      const initEff = resolveInitiativeEffects(actor.profile, actor.session, conds) || {};
      const prof = Number(actor.profile.proficiency) || 2;
      let effInitMod = dexMod;
      for (const ov of (initEff.abilityOverrides || [])) {
        const ab = String(ov.ability || "");
        const isForceAb = ab.toLowerCase() === "forcecasting";
        const resolvedAb = isForceAb && typeof castingStats === "function"
          ? (castingStats(actor.profile, actor.session).forceAbility || "Wisdom")
          : ab;
        const cand = isForceAb
          ? Math.max(_gmAbilityMod(scores?.Wisdom), _gmAbilityMod(scores?.Charisma))
          : _gmAbilityMod(scores?.[resolvedAb]);
        if (ov.mode === "replace" || cand > effInitMod) effInitMod = cand;
      }
      const halfProfInit = ((traits.isSentinel || initEff.halfProficiency) && !traits.alert && !initEff.proficiency) ? Math.floor(prof / 2) : 0;
      const effInitProf = (traits.alert || initEff.proficiency) ? prof : halfProfInit;
      const effInitAbilityAdd = (initEff.abilityAdds || []).reduce((sum, a) => {
        const abMod = _gmAbilityMod(scores?.[a.ability]);
        return sum + Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, abMod);
      }, 0);
      const manualInitMod = Number(actor.session.statModifiers?.initiative) || 0;
      const initOverrideVal = actor.profile.initiativeOverride !== null && actor.profile.initiativeOverride !== undefined && Number.isFinite(Number(actor.profile.initiativeOverride))
        ? Math.trunc(Number(actor.profile.initiativeOverride))
        : null;
      return Math.trunc(
        (initOverrideVal !== null ? initOverrideVal : (effInitMod + effInitProf + (Number(actor.profile.initiativeBonus) || 0))) +
        (Number(effMods?.initiativeFlatBonus) || 0) +
        (Number(initEff?.bonus) || 0) +
        effInitAbilityAdd +
        manualInitMod
      );
    } catch {}
  }
  return dexMod + (Number(actor.session?.statModifiers?.initiative) || 0);
}

function getCombatantLivePassivePerception(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (!actor) return 10;
  if (actor.isPlaceholder) {
    return _gmNormalizeInt(actor.placeholderStats?.passivePerception, _gmNormalizeInt(combatant?.passivePerception, 10, 0), 0);
  }
  const sbPp = Number(actor.profile?.statblock?.senses?.passivePerception);
  if (actor.profile?.isStatblock && Number.isFinite(sbPp)) {
    return Math.max(0, Math.trunc(sbPp + (Number(actor.session?.statModifiers?.passivePerception) || 0)));
  }
  if (actor.profile && actor.session) {
    try {
      const scores = typeof effectiveScores === "function" ? effectiveScores(actor.profile, actor.session) : (actor.profile.scores || {});
      const conds = typeof conditionState === "function" ? conditionState(actor.session, actor.profile) : {};
      const traits = typeof passiveFeatureProfile === "function" ? passiveFeatureProfile(actor.profile, actor.session) : {};
      const prof = Number(actor.profile.proficiency) || 2;
      const percRank = Number(actor.profile.training?.Perception) || 0;
      const percSkEff = typeof resolveSkillEffects === "function"
        ? resolveSkillEffects(actor.profile, actor.session, "Perception", "Wisdom", conds)
        : null;
      const percPassiveBonus = percSkEff ? (Number(percSkEff.passiveBonus) || 0) : (Number(traits.passiveBonus) || 0);
      const halfProfPerc = (!percRank && (traits.isSentinel || percSkEff?.halfProficiency)) ? Math.floor(prof / 2) : 0;
      const wisMod = typeof effectiveModifier === "function"
        ? effectiveModifier(actor.profile, actor.session, "Wisdom", conds)
        : _gmAbilityMod(scores?.Wisdom);
      return Math.max(0, Math.trunc(10 + wisMod + percRank * prof + halfProfPerc + percPassiveBonus + (Number(actor.session.statModifiers?.passivePerception) || 0)));
    } catch {}
  }
  const wis = Number(actor.profile?.scores?.Wisdom ?? actor.profile?.statblock?.scores?.Wisdom);
  return Math.max(0, 10 + _gmAbilityMod(wis));
}

function getCombatantLiveConcentration(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (actor?.session && typeof actor.session.concentration === "string") {
    return actor.session.concentration.trim();
  }
  return String(combatant?.concentration || "").trim();
}

function getCombatantLiveEffects(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (actor?.session && Array.isArray(actor.session.effects)) {
    return actor.session.effects;
  }
  return Array.isArray(combatant?.effects) ? combatant.effects : [];
}

function getCombatantLiveConditions(combatant, opts = {}) {
  const effects = getCombatantLiveEffects(combatant, opts);
  return effects.filter(e => e && e.isCondition === true);
}

function getCombatantLiveExhaustion(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (actor?.session) {
    if (Number.isFinite(Number(actor.session.exhaustion))) {
      return _gmNormalizeInt(actor.session.exhaustion, 0, 0, 6);
    }
    const ex = (Array.isArray(actor.session.effects) ? actor.session.effects : []).find(e => _gmNormKey(e?.name) === "exhaustion");
    if (ex) return _gmNormalizeInt(ex.value, 1, 0, 6);
  }
  return 0;
}

function getCombatantLiveReactionUsed(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (actor?.session && typeof actor.session.reactionUsed === "boolean") {
    return actor.session.reactionUsed;
  }
  return Boolean(combatant?.turnEconomy?.reactionUsed ?? combatant?.reactionUsed);
}

function getCombatantLiveLegendaryActions(combatant, opts = {}) {
  if (!_gmIsPlainObj(combatant)) return { max: 0, used: 0, remaining: 0 };
  const actor = resolveCombatantActor(combatant, opts);
  let sb = combatant.customStatblock
    || actor?.profile?.statblock
    || actor?.slot?.statblock
    || actor?.slot?.character?.profile?.statblock
    || null;
  if (!sb && combatant.statblockId) {
    sb = _gmFindCatalogStatblockById(combatant.statblockId);
  }
  const sbMax = _gmNormalizeInt(sb?.legendary?.count, 0, 0);
  const rawCMax = _gmNormalizeInt(combatant.legendaryActionsMax, 0, 0);
  const max = Math.max(0, rawCMax > 0 ? rawCMax : sbMax);
  if (max <= 0) return { max: 0, used: 0, remaining: 0 };
  const st = actor?.session && _gmIsPlainObj(actor.session.statblockState)
    ? actor.session.statblockState
    : null;
  if (st && st.legendaryUsed !== undefined && st.legendaryUsed !== null && Number.isFinite(Number(st.legendaryUsed))) {
    const used = Math.max(0, Math.min(max, Math.trunc(Number(st.legendaryUsed))));
    return { max, used, remaining: max - used };
  }
  const hasLegacyRem = combatant.legendaryActionsRemaining !== undefined
    && combatant.legendaryActionsRemaining !== null
    && Number.isFinite(Number(combatant.legendaryActionsRemaining));
  const remaining = hasLegacyRem
    ? Math.max(0, Math.min(max, Math.trunc(Number(combatant.legendaryActionsRemaining))))
    : max;
  return { max, used: max - remaining, remaining };
}

function getCombatantLiveDeathSaves(combatant, opts = {}) {
  const actor = resolveCombatantActor(combatant, opts);
  if (actor?.session && _gmIsPlainObj(actor.session.death)) {
    return {
      successes: _gmNormalizeInt(actor.session.death.successes, 0, 0, 3),
      failures: _gmNormalizeInt(actor.session.death.failures, 0, 0, 3),
      stabilized: Boolean(actor.session.death.stabilized || _gmNormalizeInt(actor.session.death.successes, 0, 0, 3) >= 3)
    };
  }
  if (_gmIsPlainObj(combatant?.deathSaves)) {
    return {
      successes: _gmNormalizeInt(combatant.deathSaves.successes, 0, 0, 3),
      failures: _gmNormalizeInt(combatant.deathSaves.failures, 0, 0, 3),
      stabilized: Boolean(combatant.deathSaves.stabilized)
    };
  }
  return { successes: 0, failures: 0, stabilized: false };
}

const _GM_STORAGE_FALLBACK_NOTICES = Object.freeze(new Set([
  "GM encounters saved for this session — export your encounter to save permanently.",
  "GM encounters saved in tab memory — survives reload; export your encounter to keep permanently.",
  "Browser storage unavailable for GM encounters. Export your encounter to save."
]));

let _gmSaveSeqCounter = 0;
let _gmLastSavedAtMs = 0;
let _gmSaveTimer = null;
let _gmSavePending = false;
let _gmSaveWriteCount = 0;
let _gmSaveScheduledCount = 0;
let _gmNotice = "";
let _gmDemoState = null;
const _gmListeners = new Set();

function _gmIsPlainObj(v) {
  return Boolean(v && typeof v === "object" && !Array.isArray(v));
}

function _gmClone(v) {
  if (typeof structuredClone === "function") return structuredClone(v);
  return JSON.parse(JSON.stringify(v));
}

function _gmNewId(prefix = "gm") {
  if (typeof newID === "function") return prefix + "-" + newID();
  const rnd = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rnd}`;
}

function _gmParseTimestampMs(raw) {
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) return raw;
  if (typeof raw !== "string" || !raw.trim()) return 0;
  const ms = Date.parse(raw.trim());
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

function _gmNormalizeSaveSeq(raw) {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function _gmSyncFreshnessClock(store) {
  if (!store || typeof store !== "object") return;
  const seq = _gmNormalizeSaveSeq(store.saveSeq);
  if (seq > _gmSaveSeqCounter) _gmSaveSeqCounter = seq;
  const ms = _gmParseTimestampMs(store.savedAt);
  if (ms > _gmLastSavedAtMs) _gmLastSavedAtMs = ms;
}

function _gmNextSaveMeta() {
  const nowMs = Math.max(Date.now(), _gmLastSavedAtMs);
  _gmLastSavedAtMs = nowMs;
  _gmSaveSeqCounter += 1;
  const meta = {
    savedAt: new Date(nowMs).toISOString(),
    saveSeq: _gmSaveSeqCounter
  };
  if (typeof gmStore === "object" && gmStore) {
    gmStore.savedAt = meta.savedAt;
    gmStore.saveSeq = meta.saveSeq;
  }
  return meta;
}

function compareGmStoredStateFreshness(a, b) {
  const aMs = Number.isFinite(a?.savedAtMs) ? a.savedAtMs : _gmParseTimestampMs(a?.savedAt);
  const bMs = Number.isFinite(b?.savedAtMs) ? b.savedAtMs : _gmParseTimestampMs(b?.savedAt);
  if (aMs !== bMs) return aMs - bMs;
  const aSeq = _gmNormalizeSaveSeq(a?.saveSeq);
  const bSeq = _gmNormalizeSaveSeq(b?.saveSeq);
  if (aSeq !== bSeq) return aSeq - bSeq;
  const aTier = Number.isFinite(a?.tier) ? a.tier : 99;
  const bTier = Number.isFinite(b?.tier) ? b.tier : 99;
  return bTier - aTier;
}

function _gmNormalizeNumOrNull(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function _gmNormalizeInt(raw, fallback = 0, min = null, max = null) {
  const n = Number(raw);
  let out = Number.isFinite(n) ? Math.trunc(n) : fallback;
  if (min !== null && out < min) out = min;
  if (max !== null && out > max) out = max;
  return out;
}


function _gmNormalizeSavesMap(raw) {
  const src = _gmIsPlainObj(raw) ? raw : {};
  const out = {};
  for (const ab of GM_ABILITY_KEYS) {
    const n = Number(src[ab]);
    out[ab] = Number.isFinite(n) ? Math.trunc(n) : 0;
  }
  return out;
}

function normalizeGmCondition(raw) {
  if (typeof raw === "string") {
    const name = raw.trim();
    if (!name) return null;
    return {
      id: _gmNewId("cond"),
      name,
      source: "",
      casterCombatantId: null,
      durationSpec: null,
      remainingRounds: null,
      saveDc: null,
      saveAbility: "",
      note: ""
    };
  }
  if (!_gmIsPlainObj(raw)) return null;
  const name = String(raw.name || "").trim();
  if (!name) return null;
  const rawLevel = _gmNormalizeNumOrNull(raw.value ?? raw.level);
  const level = rawLevel !== null && Math.trunc(rawLevel) >= 1 ? Math.trunc(rawLevel) : null;
  const damageSpec = String(raw.damageSpec || "").trim();
  return {
    id: String(raw.id || "").trim() || _gmNewId("cond"),
    name,
    ...(level !== null ? { level, value: level } : {}),
    ...(damageSpec ? { damageSpec } : {}),
    source: String(raw.source || "").trim(),
    casterCombatantId: raw.casterCombatantId ? String(raw.casterCombatantId) : null,
    durationSpec: _gmIsPlainObj(raw.durationSpec) ? _gmClone(raw.durationSpec) : null,
    remainingRounds: _gmNormalizeNumOrNull(raw.remainingRounds),
    saveDc: _gmNormalizeNumOrNull(raw.saveDc),
    saveAbility: String(raw.saveAbility || "").trim(),
    note: String(raw.note || "").trim()
  };
}

function normalizeGmEffect(raw) {
  if (!_gmIsPlainObj(raw)) return null;
  const name = String(raw.name || "").trim();
  if (!name) return null;
  return {
    id: String(raw.id || "").trim() || _gmNewId("eff"),
    name,
    source: _gmIsPlainObj(raw.source) ? _gmClone(raw.source) : String(raw.source || "").trim(),
    casterCombatantId: raw.casterCombatantId ? String(raw.casterCombatantId) : null,
    targetCombatantIds: Array.isArray(raw.targetCombatantIds)
      ? Array.from(new Set(raw.targetCombatantIds.map(x => String(x || "").trim()).filter(Boolean)))
      : [],
    concentration: Boolean(raw.concentration),
    targetScope: String(raw.targetScope || "").trim(),
    auraRadius: String(raw.auraRadius || "").trim(),
    durationSpec: _gmIsPlainObj(raw.durationSpec) ? _gmClone(raw.durationSpec) : null,
    remainingRounds: _gmNormalizeNumOrNull(raw.remainingRounds),
    turnTriggers: Array.isArray(raw.turnTriggers) ? _gmClone(raw.turnTriggers) : [],
    ...(Array.isArray(raw.effects) && raw.effects.length ? { effects: _gmClone(raw.effects) } : {}),
    persistAtZeroHp: Boolean(raw.persistAtZeroHp),
    endOnCasterZeroHp: Boolean(raw.endOnCasterZeroHp),
    note: String(raw.note || "").trim()
  };
}

function normalizeGmSquad(raw) {
  if (!_gmIsPlainObj(raw)) return null;
  const id = String(raw.id || "").trim() || _gmNewId("sq");
  const name = String(raw.name || "").trim() || "Squad";
  const sideRaw = String(raw.side || "enemy").trim().toLowerCase();
  const side = _GM_COMBATANT_SIDE_SET.has(sideRaw) ? sideRaw : "enemy";
  return {
    id,
    name,
    side,
    initiative: _gmNormalizeNumOrNull(raw.initiative),
    initiativeMod: _gmNormalizeInt(raw.initiativeMod, 0),
    dexScore: _gmNormalizeInt(raw.dexScore, 10, 1, 30),
    waveId: raw.waveId ? String(raw.waveId) : null,
    collapsed: raw.collapsed !== false,
    sourceStatblockId: raw.sourceStatblockId ? String(raw.sourceStatblockId) : null,
    notes: String(raw.notes || "").trim()
  };
}

function normalizeGmWave(raw) {
  if (!_gmIsPlainObj(raw)) return null;
  const id = String(raw.id || "").trim() || _gmNewId("wave");
  const name = String(raw.name || "").trim() || "Reinforcement Wave";
  const deployed = Boolean(raw.deployed);
  return {
    id,
    name,
    triggerNote: String(raw.triggerNote || "").trim(),
    deployed,
    deployedAtRound: deployed ? _gmNormalizeNumOrNull(raw.deployedAtRound) : null,
    notes: String(raw.notes || "").trim()
  };
}

function createDefaultGmTurnEconomy(reactionUsed = false) {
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
    leveledTurnPowerCast: false,
    bonusPowerCast: false,
    leveledActionPowerCast: false,
    objectInteractionUsed: false,
    objectInteractionCount: 0,
    dashCount: 0,
    dashed: false,
    movementUsedFeet: 0,
    lairActionUsed: false,
    helpAdvantage: null,
    turnEvents: typeof createDefaultTurnEvents === "function"
      ? createDefaultTurnEvents()
      : {
          attackActionTaken: false,
          missedAttack: false,
          missedEnhancedShot: false,
          missedThrownAttack: false,
          missedVersatileTwoHanded: false,
          missedHeavyOrTwoHanded: false,
          critScored: false,
          killScored: false,
          actionPowerCast: false,
          actionForcePowerCast: false,
          actionTechPowerCast: false,
          weaponAttackPowerCast: false,
          dodgeTaken: false,
          disengageTaken: false,
          attackTradeoffForgoProficiency: false,
          attackTradeoffForgoAdvantage: false
        }
  };
}

function normalizeGmTurnEconomy(raw, fallbackReactionUsed = false) {
  const src = _gmIsPlainObj(raw) ? raw : {};
  const actionsSpent = _gmNormalizeInt(src.actionsSpent, 0, 0);
  const extraActionsGranted = _gmNormalizeInt(src.extraActionsGranted, 0, 0);
  const bonusActionsSpent = _gmNormalizeInt(src.bonusActionsSpent, 0, 0);
  const attacksUsedInAction = _gmNormalizeInt(src.attacksUsedInAction, 0, 0);
  const attackActionActive = Boolean(src.attackActionActive);
  const forgoneAttacks = _gmNormalizeInt(src.forgoneAttacks, 0, 0);
  const bonusMoveFeet = _gmNormalizeInt(src.bonusMoveFeet, 0, 0);
  const noOpportunityAttacksMoveFeet = _gmNormalizeInt(src.noOpportunityAttacksMoveFeet, 0, 0);
  const bonusUpgradeMoveFeet = _gmNormalizeInt(src.bonusUpgradeMoveFeet, 0, 0);
  const bonusUpgradeNoOaMoveFeet = _gmNormalizeInt(src.bonusUpgradeNoOaMoveFeet, 0, 0);
  const bonusAttacksUsed = _gmNormalizeInt(src.bonusAttacksUsed, 0, 0);
  const bonusAttackActive = Boolean(src.bonusAttackActive);
  const reactionUsed = src.reactionUsed !== undefined
    ? Boolean(src.reactionUsed)
    : Boolean(fallbackReactionUsed);
  const leveledActionPowerCast = Boolean(src.leveledActionPowerCast);
  const bonusPowerCast = Boolean(src.bonusPowerCast);
  const leveledTurnPowerCast = Boolean(src.leveledTurnPowerCast || leveledActionPowerCast);
  const objectInteractionCount = _gmNormalizeInt(src.objectInteractionCount, src.objectInteractionUsed ? 1 : 0, 0);
  const objectInteractionUsed = Boolean(src.objectInteractionUsed || objectInteractionCount > 0);
  const dashCount = _gmNormalizeInt(src.dashCount, src.dashed ? 1 : 0, 0);
  const helpAdvantage = typeof normalizeHelpAdvantage === "function"
    ? normalizeHelpAdvantage(src.helpAdvantage)
    : null;
  const rawTev = _gmIsPlainObj(src.turnEvents) ? src.turnEvents : {};
  const turnEvents = typeof normalizeTurnEvents === "function"
    ? normalizeTurnEvents(rawTev)
    : {
        attackActionTaken: Boolean(rawTev.attackActionTaken),
        missedAttack: Boolean(rawTev.missedAttack),
        missedEnhancedShot: Boolean(rawTev.missedEnhancedShot),
        missedThrownAttack: Boolean(rawTev.missedThrownAttack),
        missedVersatileTwoHanded: Boolean(rawTev.missedVersatileTwoHanded),
        missedHeavyOrTwoHanded: Boolean(rawTev.missedHeavyOrTwoHanded),
        critScored: Boolean(rawTev.critScored),
        killScored: Boolean(rawTev.killScored),
        actionPowerCast: Boolean(rawTev.actionPowerCast),
        actionForcePowerCast: Boolean(rawTev.actionForcePowerCast),
        actionTechPowerCast: Boolean(rawTev.actionTechPowerCast),
        weaponAttackPowerCast: Boolean(rawTev.weaponAttackPowerCast),
        dodgeTaken: Boolean(rawTev.dodgeTaken),
        disengageTaken: Boolean(rawTev.disengageTaken),
        attackTradeoffForgoProficiency: Boolean(rawTev.attackTradeoffForgoProficiency),
        attackTradeoffForgoAdvantage: Boolean(rawTev.attackTradeoffForgoAdvantage)
      };
  const out = {
    actionsSpent,
    extraActionsGranted,
    bonusActionsSpent,
    attacksUsedInAction,
    attackActionActive,
    forgoneAttacks,
    bonusMoveFeet,
    noOpportunityAttacksMoveFeet,
    bonusUpgradeMoveFeet,
    bonusUpgradeNoOaMoveFeet,
    bonusAttacksUsed,
    bonusAttackActive,
    reactionUsed,
    leveledTurnPowerCast,
    bonusPowerCast,
    leveledActionPowerCast,
    objectInteractionUsed,
    objectInteractionCount,
    dashCount,
    dashed: dashCount > 0,
    movementUsedFeet: _gmNormalizeInt(src.movementUsedFeet, 0, 0),
    lairActionUsed: Boolean(src.lairActionUsed),
    helpAdvantage,
    turnEvents
  };
  if (_gmIsPlainObj(src.freeObjectInteractionsUsed)) {
    const cleanFreeOi = {};
    for (const [k, v] of Object.entries(src.freeObjectInteractionsUsed)) {
      const key = String(k || "").trim();
      const n = _gmNormalizeInt(v, 0, 0);
      if (key && n > 0) cleanFreeOi[key] = n;
    }
    if (Object.keys(cleanFreeOi).length) out.freeObjectInteractionsUsed = cleanFreeOi;
  }
  if (src.reactionsSpentThisRound !== undefined) {
    const spentRx = _gmNormalizeInt(src.reactionsSpentThisRound, reactionUsed ? 1 : 0, 0);
    if (spentRx > 0) out.reactionsSpentThisRound = spentRx;
  }
  if (typeof src.lastReactionTurnStamp === "string" && src.lastReactionTurnStamp.trim()) {
    out.lastReactionTurnStamp = src.lastReactionTurnStamp.trim();
  }
  const reactionsUsedOnLastTurnStamp = _gmNormalizeInt(src.reactionsUsedOnLastTurnStamp, 0, 0);
  if (reactionsUsedOnLastTurnStamp > 0) {
    out.reactionsUsedOnLastTurnStamp = reactionsUsedOnLastTurnStamp;
  }
  if (src.dodgeExtraTurnReactionUsedThisRound) {
    out.dodgeExtraTurnReactionUsedThisRound = true;
  }
  if (_gmIsPlainObj(src.specialReactionsSpentByPool)) {
    const cleanPools = {};
    for (const [k, v] of Object.entries(src.specialReactionsSpentByPool)) {
      const key = String(k || "").trim();
      const n = _gmNormalizeInt(v, 0, 0);
      if (key && n > 0) cleanPools[key] = n;
    }
    if (Object.keys(cleanPools).length) out.specialReactionsSpentByPool = cleanPools;
  }
  if (_gmIsPlainObj(src.freeInterruptsUsedRound)) {
    const cleanRound = {};
    for (const [k, v] of Object.entries(src.freeInterruptsUsedRound)) {
      const n = _gmNormalizeInt(v, 0, 0);
      if (k && n > 0) cleanRound[String(k)] = n;
    }
    if (Object.keys(cleanRound).length) out.freeInterruptsUsedRound = cleanRound;
  }
  if (_gmIsPlainObj(src.freeInterruptsUsedTurn)) {
    const cleanTurn = {};
    for (const [k, v] of Object.entries(src.freeInterruptsUsedTurn)) {
      const s = String(v || "").trim();
      if (k && s) cleanTurn[String(k)] = s;
    }
    if (Object.keys(cleanTurn).length) out.freeInterruptsUsedTurn = cleanTurn;
  }
  if (Array.isArray(src.usedCadenceGroupsThisTurn)) {
    const cleanCad = Array.from(new Set(src.usedCadenceGroupsThisTurn.map(s => String(s || "").trim()).filter(Boolean)));
    if (cleanCad.length) out.usedCadenceGroupsThisTurn = cleanCad;
  }
  if (typeof src.multiattackBranchId === "string" && src.multiattackBranchId.trim()) {
    out.multiattackBranchId = src.multiattackBranchId.trim();
  }
  if (_gmIsPlainObj(src.multiattackQuotas)) {
    const cleanQuotas = {};
    for (const [k, v] of Object.entries(src.multiattackQuotas)) {
      const key = String(k || "").trim();
      if (!key || !_gmIsPlainObj(v)) continue;
      const max = _gmNormalizeInt(v.max, 1, 1);
      const spent = Math.min(max, _gmNormalizeInt(v.spent, 0, 0));
      cleanQuotas[key] = { spent, max };
    }
    if (Object.keys(cleanQuotas).length) out.multiattackQuotas = cleanQuotas;
  }
  return out;
}

function normalizeGmCombatant(raw, opts = {}) {
  if (!_gmIsPlainObj(raw)) return null;
  const kindRaw = String(raw.kind || "statblock").trim().toLowerCase();
  const kind = _GM_COMBATANT_KIND_SET.has(kindRaw) ? kindRaw : "statblock";
  const defaultSide = (kind === "linked-pc" || kind === "linked-companion" || kind === "placeholder")
    ? "party"
    : "enemy";
  const sideRaw = String(raw.side || defaultSide).trim().toLowerCase();
  const side = _GM_COMBATANT_SIDE_SET.has(sideRaw) ? sideRaw : defaultSide;

  const id = String(raw.id || "").trim() || _gmNewId("cmb");
  const name = String(raw.name || raw.profile?.name || raw.detachedActor?.profile?.name || "").trim() || (
    kind === "placeholder" ? "Player" : (kind === "linked-pc" ? "Party Member" : "Combatant")
  );

  const waveIds = opts.waveIds || null;
  const squadIds = opts.squadIds || null;
  const rawWaveId = raw.waveId ? String(raw.waveId) : null;
  const waveId = rawWaveId && (!waveIds || waveIds.has(rawWaveId)) ? rawWaveId : null;
  const rawSquadId = raw.squadId ? String(raw.squadId) : null;
  const squadId = rawSquadId && (!squadIds || squadIds.has(rawSquadId)) ? rawSquadId : null;

  const rawLevel = _gmNormalizeNumOrNull(raw.level);
  const level = rawLevel !== null && Math.trunc(rawLevel) >= 1 ? Math.min(20, Math.trunc(rawLevel)) : null;
  const rawCrVal = raw.cr !== undefined ? raw.cr : (raw.customStatblock?.cr ?? raw.profile?.statblock?.cr);
  const cr = typeof normalizeCrString === "function" ? normalizeCrString(rawCrVal) : (rawCrVal !== null && rawCrVal !== undefined && String(rawCrVal).trim() !== "" ? String(rawCrVal).trim() : null);
  const rawXpVal = _gmNormalizeNumOrNull(raw.xp !== undefined ? raw.xp : (raw.customStatblock?.xp ?? raw.profile?.statblock?.xp));
  const xp = rawXpVal !== null && rawXpVal >= 0 ? Math.trunc(rawXpVal) : null;

  const hasTopReaction = raw.reactionUsed !== undefined;
  const hasEconReaction = _gmIsPlainObj(raw.turnEconomy) && raw.turnEconomy.reactionUsed !== undefined;
  const unifiedReactionUsed = hasTopReaction
    ? Boolean(raw.reactionUsed)
    : (hasEconReaction ? Boolean(raw.turnEconomy.reactionUsed) : false);
  const turnEconomy = normalizeGmTurnEconomy(raw.turnEconomy, unifiedReactionUsed);
  turnEconomy.reactionUsed = unifiedReactionUsed;
  const dashCountThisTurn = Math.max(
    _gmNormalizeInt(raw.dashCountThisTurn, raw.dashedThisTurn ? 1 : 0, 0),
    _gmNormalizeInt(turnEconomy.dashCount, turnEconomy.dashed ? 1 : 0, 0)
  );
  turnEconomy.dashCount = dashCountThisTurn;
  turnEconomy.dashed = dashCountThisTurn > 0;

  const cover = (({ none: "none", "0": "none", onequarter: "oneQuarter", "one-quarter": "oneQuarter", "1/4": "oneQuarter", quarter: "oneQuarter", half: "half", "1/2": "half", threequarters: "threeQuarters", "three-quarters": "threeQuarters", "3/4": "threeQuarters", full: "full", total: "full" })[String(raw.cover || "").trim().toLowerCase().replace(/\s+/g, "")] || "none");
  const readiedAction = (typeof normalizeReadiedAction === "function")
    ? normalizeReadiedAction(raw.readiedAction || turnEconomy?.readiedAction || null)
    : ((_gmIsPlainObj(raw.readiedAction) && (String(raw.readiedAction.trigger || "").trim() || String(raw.readiedAction.actionName || "").trim()))
        ? {
            ...raw.readiedAction,
            trigger: String(raw.readiedAction.trigger || "").trim(),
            actionName: String(raw.readiedAction.actionName || "").trim(),
            setAtRound: _gmNormalizeInt(raw.readiedAction.setAtRound, 0, 0),
            ...(raw.readiedAction.isPower ? {
              isPower: true,
              powerName: String(raw.readiedAction.powerName || raw.readiedAction.actionName || "").trim(),
              powerType: String(raw.readiedAction.powerType || "").trim(),
              castLevel: _gmNormalizeInt(raw.readiedAction.castLevel, 0, 0, 9),
              concentrationName: String(raw.readiedAction.concentrationName || ("Readied: " + String(raw.readiedAction.powerName || raw.readiedAction.actionName || "").trim())).trim(),
              ...(raw.readiedAction.powerRequiresConcentration ? { powerRequiresConcentration: true } : {})
            } : {})
          }
        : null);
  const inAuraOverrides = _gmIsPlainObj(raw.inAuraOverrides)
    ? Object.fromEntries(Object.entries(raw.inAuraOverrides).filter(([k]) => Boolean(k)).map(([k, v]) => [String(k), Boolean(v)]))
    : {};
  const slotId = (kind === "linked-pc" || kind === "linked-companion") && raw.slotId ? String(raw.slotId) : null;
  const companionId = kind === "linked-companion" && raw.companionId ? String(raw.companionId) : null;
  const isDetached = Boolean(raw.detached) || _gmIsPlainObj(raw.detachedActor);

  // Strict single-backing-object separation for slot-backed or detached linked-pc / linked-companion
  const isStrictLinked = (kind === "linked-pc" && (Boolean(slotId) || isDetached)) ||
    (kind === "linked-companion" && ((Boolean(slotId) && Boolean(companionId)) || isDetached));

  if (isStrictLinked) {
    // One-time lossless legacy shadow-field migration into the live backing actor session
    if (opts.migrateLegacy !== false && !isDetached && _gmHasLegacyShadowFields(raw)) {
      const slot = _gmLookupAppSlot(slotId);
      if (kind === "linked-pc" && slot && _gmIsPlainObj(slot.character?.session)) {
        _gmMigrateLegacyShadowFieldsToSession(raw, slot.character.session);
      } else if (kind === "linked-companion" && slot && Array.isArray(slot.character?.session?.companions)) {
        const comp = slot.character.session.companions.find(c => c && c.id === companionId) || null;
        if (comp) {
          if (typeof normalizeCompanionSession === "function") normalizeCompanionSession(comp);
          _gmMigrateLegacyShadowFieldsToSession(raw, comp);
        }
      }
    }

    const detachedActor = _gmIsPlainObj(raw.detachedActor)
      ? {
          profile: _gmIsPlainObj(raw.detachedActor.profile) ? _gmClone(raw.detachedActor.profile) : null,
          session: _gmIsPlainObj(raw.detachedActor.session)
            ? _gmNormalizeActorSession(_gmClone(raw.detachedActor.session))
            : null
        }
      : null;

    if (detachedActor && detachedActor.profile) {
      _gmApplyPartialProfileHpFallback(detachedActor.profile, raw.maxHp);
    }
    if (detachedActor && detachedActor.session && opts.migrateLegacy !== false && _gmHasLegacyShadowFields(raw)) {
      _gmMigrateLegacyShadowFieldsToSession(raw, detachedActor.session);
    }

    const isDemoCmb = raw.isDemoEphemeral === true || opts.isDemoEphemeral === true;
    if (isDemoCmb && detachedActor) {
      if (_gmIsPlainObj(detachedActor.profile)) {
        detachedActor.profile.isBuildLocked = true;
        detachedActor.profile.isDemoEphemeral = true;
      }
      if (_gmIsPlainObj(detachedActor.session)) {
        detachedActor.session.isBuildLocked = true;
        detachedActor.session.isDemoEphemeral = true;
      }
    }

    const encounterNotes = String(raw.encounterNotes || "").trim();
    const linkedOut = {
      id,
      kind,
      slotId: isDemoCmb ? null : slotId,
      ...(kind === "linked-companion" ? { companionId } : {}),
      ...(isDetached || isDemoCmb ? { detached: true } : {}),
      ...(detachedActor ? { detachedActor } : {}),
      ...(isDemoCmb ? { isDemoEphemeral: true } : {}),
      name,
      side,
      initiative: _gmNormalizeNumOrNull(raw.initiative),
      ...(Number.isFinite(Number(raw.sortOrder)) ? { sortOrder: Math.trunc(Number(raw.sortOrder)) } : {}),
      squadId,
      squadMemberIndex: squadId ? _gmNormalizeNumOrNull(raw.squadMemberIndex) : null,
      waveId,
      staged: Boolean(raw.staged),
      defeated: Boolean(raw.defeated),
      acted: Boolean(raw.acted),
      surprised: Boolean(raw.surprised),
      ambushing: Boolean(raw.ambushing),
      hasActedInCombat: Boolean(raw.hasActedInCombat),
      initiativePhaseReactionSpent: Boolean(raw.initiativePhaseReactionSpent),
      cover,
      turnEconomy,
      readiedAction: readiedAction,
      dashCountThisTurn,
      dashedThisTurn: dashCountThisTurn > 0,
      disengagedThisTurn: Boolean(raw.disengagedThisTurn),
      guardedById: typeof raw.guardedById === "string" && raw.guardedById.trim() ? raw.guardedById.trim() : null,
      helpedAgainstTargetId: typeof raw.helpedAgainstTargetId === "string" && raw.helpedAgainstTargetId.trim() ? raw.helpedAgainstTargetId.trim() : null,
      helpedNoDisadvantage: Boolean(raw.helpedNoDisadvantage),
      grapplerId: typeof raw.grapplerId === "string" && raw.grapplerId.trim() ? raw.grapplerId.trim() : null,
      inAuraOverrides,
      ...(Array.isArray(raw.inAuraSourceIds) && raw.inAuraSourceIds.length ? { inAuraSourceIds: Array.from(new Set(raw.inAuraSourceIds.map(x => String(x || "").trim()).filter(Boolean))) } : {}),
      ...(_gmIsPlainObj(raw.lastTriggerChoice) ? { lastTriggerChoice: _gmClone(raw.lastTriggerChoice) } : {}),
      gmHidden: Boolean(raw.gmHidden),
      maxHpPenalty: _gmNormalizeInt(raw.maxHpPenalty, 0, 0),
      ...(kind === "linked-companion" ? { companionControlMode: raw.companionControlMode === "independent" ? "independent" : "shared-after-master", masterCommandedThisTurn: Boolean(raw.masterCommandedThisTurn) } : {}),
      ...(encounterNotes ? { encounterNotes } : {}),
      ...(level !== null ? { level } : {}),
      ...(cr !== null ? { cr } : {}),
      ...(xp !== null ? { xp } : {})
    };
    return linkedOut;
  }

  if (kind === "deployable") {
    const depId = String(raw.deployableId || raw.detachedDeployable?.id || "").trim();
    const ownerCombatantId = raw.ownerCombatantId ? String(raw.ownerCombatantId).trim() : null;
    const ownerSlotId = raw.ownerSlotId ? String(raw.ownerSlotId).trim() : null;
    const ownerCompanionId = raw.ownerCompanionId ? String(raw.ownerCompanionId).trim() : null;
    const detachedDep = _gmIsPlainObj(raw.detachedDeployable)
      ? (typeof normalizeDeployableRuntimeEntry === "function"
          ? normalizeDeployableRuntimeEntry(raw.detachedDeployable, 0)
          : _gmClone(raw.detachedDeployable))
      : null;
    const initTrigger = _gmIsPlainObj(raw.initiativeTrigger) ? _gmClone(raw.initiativeTrigger) : null;
    const encounterNotes = typeof raw.encounterNotes === "string" && raw.encounterNotes.trim() ? raw.encounterNotes.trim() : "";
    return {
      id,
      name: String(raw.name || detachedDep?.name || "Field Object").trim() || "Field Object",
      kind: "deployable",
      side: _GM_COMBATANT_SIDE_SET.has(String(raw.side || "").trim().toLowerCase()) ? String(raw.side).trim().toLowerCase() : "neutral",
      deployableId: depId || String(detachedDep?.id || ""),
      ownerCombatantId,
      ownerSlotId,
      ownerCompanionId,
      detached: Boolean(raw.detached || (!ownerCombatantId && !ownerSlotId)),
      ...(detachedDep ? { detachedDeployable: detachedDep } : {}),
      ...(initTrigger ? { initiativeTrigger: initTrigger } : {}),
      initiative: _gmNormalizeNumOrNull(raw.initiative),
      ...(Number.isFinite(Number(raw.sortOrder)) ? { sortOrder: Math.trunc(Number(raw.sortOrder)) } : {}),
      waveId,
      staged: Boolean(raw.staged),
      defeated: Boolean(raw.defeated),
      acted: Boolean(raw.acted),
      gmHidden: Boolean(raw.gmHidden),
      ...(encounterNotes ? { encounterNotes } : {})
    };
  }

  // Statblock, Placeholder, and legacy unbacked fixtures
  const maxHp = _gmNormalizeInt(raw.maxHp ?? raw.placeholderStats?.maxHp, kind === "placeholder" ? 20 : 10, 0);
  const rawHp = raw.hp !== undefined && raw.hp !== null
    ? Number(raw.hp)
    : (_gmIsPlainObj(raw.session) && Number.isFinite(Number(raw.session.hp)) ? Number(raw.session.hp) : maxHp);
  const hp = Number.isFinite(rawHp) ? Math.max(0, Math.min(maxHp > 0 ? maxHp : Math.max(0, Math.trunc(rawHp)), Math.trunc(rawHp))) : maxHp;
  const tempHp = _gmNormalizeInt(raw.tempHp ?? raw.session?.temp, 0, 0);
  const ac = _gmNormalizeInt(raw.ac ?? raw.placeholderStats?.ac, 10, 0);
  const rawLegMax = _gmNormalizeInt(raw.legendaryActionsMax, 0, 0);
  const sbLegMax = kind === "statblock"
    ? _gmNormalizeInt(
        raw.customStatblock?.legendary?.count ?? (raw.statblockId ? _gmFindCatalogStatblockById(raw.statblockId)?.legendary?.count : 0),
        0,
        0
      )
    : 0;
  const legendaryActionsMax = rawLegMax > 0 ? rawLegMax : sbLegMax;
  const legendaryActionsRemaining = raw.legendaryActionsRemaining !== undefined && raw.legendaryActionsRemaining !== null
    ? _gmNormalizeInt(raw.legendaryActionsRemaining, legendaryActionsMax, 0, legendaryActionsMax)
    : legendaryActionsMax;

  const conditions = Array.isArray(raw.conditions)
    ? raw.conditions.map(normalizeGmCondition).filter(Boolean)
    : [];
  const effects = Array.isArray(raw.effects)
    ? raw.effects.map(normalizeGmEffect).filter(Boolean)
    : [];

  const rechargeSpent = {};
  if (_gmIsPlainObj(raw.rechargeSpent)) {
    for (const [k, v] of Object.entries(raw.rechargeSpent)) {
      if (k && v) rechargeSpent[String(k)] = true;
    }
  }

  const saves = _gmNormalizeSavesMap(raw.saves ?? raw.placeholderStats?.saves);
  const passivePerception = _gmNormalizeInt(raw.passivePerception ?? raw.placeholderStats?.passivePerception, 10, 0);
  const dexScore = _gmNormalizeInt(raw.dexScore ?? raw.placeholderStats?.dexScore, 10, 1, 30);
  const initiativeMod = _gmNormalizeInt(raw.initiativeMod ?? raw.placeholderStats?.initiativeMod, 0);

  // Build / migrate canonical combatant.session for statblock & placeholder
  let canonicalSession = _gmIsPlainObj(raw.session) ? _gmClone(raw.session) : null;
  if (kind === "statblock" || kind === "placeholder") {
    canonicalSession = _gmNormalizeActorSession(canonicalSession || {}, { hp, maxHp });
    if (opts.migrateLegacy !== false && _gmHasLegacyShadowFields(raw)) {
      _gmMigrateLegacyShadowFieldsToSession(raw, canonicalSession);
    }
  }
  const syncedLegendaryActionsRemaining = (canonicalSession
    && _gmIsPlainObj(canonicalSession.statblockState)
    && canonicalSession.statblockState.legendaryUsed !== undefined
    && canonicalSession.statblockState.legendaryUsed !== null
    && Number.isFinite(Number(canonicalSession.statblockState.legendaryUsed)))
    ? Math.max(0, Math.min(legendaryActionsMax, legendaryActionsMax - Math.max(0, Math.trunc(Number(canonicalSession.statblockState.legendaryUsed)))))
    : legendaryActionsRemaining;

  const placeholderStats = kind === "placeholder"
    ? {
        ac,
        maxHp,
        passivePerception,
        dexScore,
        initiativeMod,
        saves: _gmClone(saves),
        ...(level !== null ? { level } : {})
      }
    : null;

  const base = {
    id,
    kind,
    name,
    side,
    initiative: _gmNormalizeNumOrNull(raw.initiative),
    ...(Number.isFinite(Number(raw.sortOrder)) ? { sortOrder: Math.trunc(Number(raw.sortOrder)) } : {}),
    initiativeMod,
    dexScore,
    squadId,
    squadMemberIndex: squadId ? _gmNormalizeNumOrNull(raw.squadMemberIndex) : null,
    waveId,
    staged: Boolean(raw.staged),
    defeated: Boolean(raw.defeated),
    acted: Boolean(raw.acted),
    surprised: Boolean(raw.surprised),
    ambushing: Boolean(raw.ambushing),
    hasActedInCombat: Boolean(raw.hasActedInCombat),
    initiativePhaseReactionSpent: Boolean(raw.initiativePhaseReactionSpent),
    reactionUsed: unifiedReactionUsed,
    turnEconomy,
    hp,
    maxHp,
    maxHpPenalty: _gmNormalizeInt(raw.maxHpPenalty, 0, 0),
    tempHp,
    deathSaves: _gmIsPlainObj(raw.deathSaves) ? { successes: _gmNormalizeInt(raw.deathSaves.successes, 0, 0, 3), failures: _gmNormalizeInt(raw.deathSaves.failures, 0, 0, 3), stabilized: Boolean(raw.deathSaves.stabilized) } : { successes: 0, failures: 0, stabilized: false },
    inAuraOverrides,
    ...(Array.isArray(raw.inAuraSourceIds) && raw.inAuraSourceIds.length ? { inAuraSourceIds: Array.from(new Set(raw.inAuraSourceIds.map(x => String(x || "").trim()).filter(Boolean))) } : {}),
    ...(_gmIsPlainObj(raw.lastTriggerChoice) ? { lastTriggerChoice: _gmClone(raw.lastTriggerChoice) } : {}),
    ac,
    cover,
    readiedAction: readiedAction,
    dashCountThisTurn,
    dashedThisTurn: dashCountThisTurn > 0,
    disengagedThisTurn: Boolean(raw.disengagedThisTurn),
    guardedById: typeof raw.guardedById === "string" && raw.guardedById.trim() ? raw.guardedById.trim() : null,
    helpedAgainstTargetId: typeof raw.helpedAgainstTargetId === "string" && raw.helpedAgainstTargetId.trim() ? raw.helpedAgainstTargetId.trim() : null,
    helpedNoDisadvantage: Boolean(raw.helpedNoDisadvantage),
    grapplerId: typeof raw.grapplerId === "string" && raw.grapplerId.trim() ? raw.grapplerId.trim() : null,
    passivePerception,
    saves,
    concentration: String(raw.concentration || "").trim(),
    conditions,
    effects,
    legendaryActionsMax,
    legendaryActionsRemaining: syncedLegendaryActionsRemaining,
    rechargeSpent,
    ...(Array.isArray(raw.rechargeAbilities) && raw.rechargeAbilities.length ? { rechargeAbilities: _gmClone(raw.rechargeAbilities) } : {}),
    ...(Array.isArray(raw.zeroHpStoppers) && raw.zeroHpStoppers.length ? { zeroHpStoppers: _gmClone(raw.zeroHpStoppers) } : {}),
    ...(level !== null ? { level } : {}),
    ...(cr !== null ? { cr } : {}),
    ...(xp !== null ? { xp } : {}),
    notes: String(raw.notes || "").trim(),
    gmHidden: Boolean(raw.gmHidden),
    ...(typeof raw.encounterNotes === "string" && raw.encounterNotes.trim() ? { encounterNotes: raw.encounterNotes.trim() } : {}),
    // Kind-specific references
    slotId,
    companionId,
    statblockId: kind === "statblock" && raw.statblockId ? String(raw.statblockId) : null,
    customStatblock: kind === "statblock" && _gmIsPlainObj(raw.customStatblock) ? _gmClone(raw.customStatblock) : null,
    ...(kind === "statblock" && _gmIsPlainObj(raw.profileOverrides) ? { profileOverrides: _gmClone(raw.profileOverrides) } : {}),
    ...(placeholderStats ? { placeholderStats } : {}),
    ...(raw.usesDeathSaves === true ? { usesDeathSaves: true } : {}),
    ...(raw.isDemoEphemeral === true || opts.isDemoEphemeral === true ? { isDemoEphemeral: true } : {}),
    profile: (kind === "statblock" && (raw.statblockId || _gmIsPlainObj(raw.customStatblock))) ? null : (_gmIsPlainObj(raw.profile) ? _gmClone(raw.profile) : null),
    session: canonicalSession
  };

  if (base.isDemoEphemeral && _gmIsPlainObj(base.session)) {
    base.session.isBuildLocked = true;
    base.session.isDemoEphemeral = true;
  }
  return base;
}

function normalizeGmCombatLogEntry(raw) {
  if (!_gmIsPlainObj(raw)) return null;
  const summary = String(raw.summary || "").trim();
  if (!summary) return null;
  const tsNum = Number(raw.ts);
  return {
    id: String(raw.id || "").trim() || _gmNewId("log"),
    round: _gmNormalizeInt(raw.round, 0, 0),
    turnLabel: String(raw.turnLabel || "").trim(),
    actorName: String(raw.actorName || "").trim(),
    summary,
    ts: Number.isFinite(tsNum) && tsNum > 0 ? Math.trunc(tsNum) : Date.now()
  };
}

function normalizeGmCombatLog(list) {
  if (!Array.isArray(list) || !list.length) return [];
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const norm = normalizeGmCombatLogEntry(item);
    if (!norm) continue;
    if (seen.has(norm.id)) norm.id = _gmNewId("log");
    seen.add(norm.id);
    out.push(norm);
  }
  return out.length > GM_COMBAT_LOG_LIMIT ? out.slice(out.length - GM_COMBAT_LOG_LIMIT) : out;
}

function _gmResolveActiveTurnLogContext(enc) {
  if (!enc || typeof enc !== "object") return { turnLabel: "Prep", actorName: "" };
  const key = typeof enc.activeTurnKey === "string" ? enc.activeTurnKey.trim() : "";
  if (!key) return { turnLabel: enc.started ? ("Round " + (Number(enc.round) || 1)) : "Prep", actorName: "" };
  const combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
  const squads = Array.isArray(enc.squads) ? enc.squads : [];
  if (key.startsWith("combatant:")) {
    const cid = key.slice("combatant:".length);
    const c = combatants.find(x => x && x.id === cid);
    const nm = c ? String(c.name || "Combatant") : "";
    return { turnLabel: nm || "Turn", actorName: nm };
  }
  if (key.startsWith("extra-r1:")) {
    const cid = key.slice("extra-r1:".length);
    const c = combatants.find(x => x && x.id === cid);
    const nm = c ? String(c.name || "Combatant") : "";
    return { turnLabel: nm ? (nm + " (2nd Turn)") : "2nd Turn", actorName: nm };
  }
  if (key.startsWith("squad:")) {
    const sid = key.slice("squad:".length);
    const sq = squads.find(x => x && x.id === sid);
    const nm = sq ? String(sq.name || "Squad") : "";
    return { turnLabel: nm || "Squad", actorName: nm };
  }
  if (key.startsWith("lair:")) {
    const cid = key.slice("lair:".length);
    const c = combatants.find(x => x && x.id === cid);
    const nm = c ? String(c.name || "Combatant") : "";
    return { turnLabel: nm ? (nm + " — Lair") : "Lair", actorName: nm };
  }
  return { turnLabel: "Turn", actorName: "" };
}

function normalizeGmEncounter(raw) {
  const src = _gmIsPlainObj(raw) ? raw : {};
  const nowIso = new Date().toISOString();
  const id = String(src.id || "").trim() || _gmNewId("enc");
  const name = String(src.name || "").trim() || "Untitled Encounter";
  const createdAt = _gmParseTimestampMs(src.createdAt) > 0 ? new Date(_gmParseTimestampMs(src.createdAt)).toISOString() : nowIso;
  const updatedAt = _gmParseTimestampMs(src.updatedAt) > 0 ? new Date(_gmParseTimestampMs(src.updatedAt)).toISOString() : createdAt;

  const waves = [];
  const seenWaveIds = new Set();
  if (Array.isArray(src.waves)) {
    for (const w of src.waves) {
      const nw = normalizeGmWave(w);
      if (!nw) continue;
      if (seenWaveIds.has(nw.id)) nw.id = _gmNewId("wave");
      seenWaveIds.add(nw.id);
      waves.push(nw);
    }
  }

  const squads = [];
  const seenSquadIds = new Set();
  if (Array.isArray(src.squads)) {
    for (const sq of src.squads) {
      const nsq = normalizeGmSquad(sq);
      if (!nsq) continue;
      if (seenSquadIds.has(nsq.id)) nsq.id = _gmNewId("sq");
      if (nsq.waveId && !seenWaveIds.has(nsq.waveId)) nsq.waveId = null;
      seenSquadIds.add(nsq.id);
      squads.push(nsq);
    }
  }

  const isDemoEphemeral = src.isDemoEphemeral === true;
  const demoId = isDemoEphemeral && typeof src.demoId === "string" && src.demoId.trim()
    ? src.demoId.trim()
    : null;

  const combatants = [];
  const seenCombatantIds = new Set();
  if (Array.isArray(src.combatants)) {
    for (const c of src.combatants) {
      const nc = normalizeGmCombatant(c, { waveIds: seenWaveIds, squadIds: seenSquadIds, isDemoEphemeral });
      if (!nc) continue;
      if (seenCombatantIds.has(nc.id)) nc.id = _gmNewId("cmb");
      seenCombatantIds.add(nc.id);
      combatants.push(nc);
    }
  }


  const round = _gmNormalizeInt(src.round, 0, 0);
  const started = Boolean(src.started) || round > 0;
  const inspectingCombatantId = src.inspectingCombatantId && seenCombatantIds.has(String(src.inspectingCombatantId))
    ? String(src.inspectingCombatantId)
    : null;

  let activeTurnKey = typeof src.activeTurnKey === "string" && src.activeTurnKey.trim()
    ? src.activeTurnKey.trim()
    : null;
  if (activeTurnKey) {
    if (activeTurnKey.startsWith("combatant:")) {
      const cid = activeTurnKey.slice("combatant:".length);
      if (!seenCombatantIds.has(cid)) activeTurnKey = null;
    } else if (activeTurnKey.startsWith("squad:")) {
      const sid = activeTurnKey.slice("squad:".length);
      if (!seenSquadIds.has(sid)) activeTurnKey = null;
    } else if (activeTurnKey.startsWith("lair:")) {
      const cid = activeTurnKey.slice("lair:".length);
      if (!seenCombatantIds.has(cid)) activeTurnKey = null;
    } else if (activeTurnKey.startsWith("extra-r1:")) {
      const cid = activeTurnKey.slice("extra-r1:".length);
      if (!seenCombatantIds.has(cid)) activeTurnKey = null;
    } else {
      activeTurnKey = null;
    }
  }

  return {
    id,
    name,
    ...(isDemoEphemeral ? { isDemoEphemeral: true } : {}),
    ...(demoId ? { demoId } : {}),
    createdAt,
    updatedAt,
    round,
    started,
    activeTurnKey,
    inspectingCombatantId,
    squads,
    waves,
    combatants,
    combatLog: normalizeGmCombatLog(src.combatLog),
    notes: String(src.notes || "").trim()
  };
}

function _normalizeGmHistoryEntry(raw) {
  if (!_gmIsPlainObj(raw) || !_gmIsPlainObj(raw.encounter)) return null;
  return {
    label: String(raw.label || "").trim() || "Change",
    encounter: normalizeGmEncounter(raw.encounter)
  };
}

function _createEmptyGmStore() {
  return {
    schema: GM_SCHEMA_VERSION,
    savedAt: "",
    saveSeq: 0,
    surpriseRuleMode: "sw5e-raw",
    flankingRuleEnabled: false,
    activeEncounterId: null,
    encounters: [],
    historyByEncounter: {}
  };
}

function parseGmStoredState(raw) {
  if (!raw) return null;
  let stored;
  try {
    stored = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!_gmIsPlainObj(stored)) return null;
  if (stored.schema !== GM_SCHEMA_VERSION || !Array.isArray(stored.encounters)) return null;

  const encounters = [];
  const seenEncIds = new Set();
  let maxUpdatedAtMs = 0;
  for (const rawEnc of stored.encounters) {
    if (!_gmIsPlainObj(rawEnc)) continue;
    const enc = normalizeGmEncounter(rawEnc);
    if (seenEncIds.has(enc.id)) enc.id = _gmNewId("enc");
    seenEncIds.add(enc.id);
    const ms = _gmParseTimestampMs(enc.updatedAt);
    if (ms > maxUpdatedAtMs) maxUpdatedAtMs = ms;
    encounters.push(enc);
  }

  const activeEncounterId = typeof stored.activeEncounterId === "string" && seenEncIds.has(stored.activeEncounterId)
    ? stored.activeEncounterId
    : (encounters[0] ? encounters[0].id : null);

  // historyByEncounter is strictly in-memory only (Pass 7.17z.0.1 localStorage hygiene)
  const historyByEncounter = {};

  const explicitSavedAtMs = _gmParseTimestampMs(stored.savedAt);
  const effectiveSavedAtMs = explicitSavedAtMs > 0 ? explicitSavedAtMs : maxUpdatedAtMs;
  const savedAt = effectiveSavedAtMs > 0 ? new Date(effectiveSavedAtMs).toISOString() : "";
  const saveSeq = _gmNormalizeSaveSeq(stored.saveSeq);

  return {
    schema: GM_SCHEMA_VERSION,
    savedAt,
    saveSeq,
    surpriseRuleMode: normalizeGmSurpriseRuleMode(stored.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(stored.flankingRuleEnabled),
    activeEncounterId,
    encounters,
    historyByEncounter
  };
}

function readGmSavedState() {
  const getters = [
    () => (typeof localStorage !== "undefined" ? localStorage.getItem(GM_STORAGE_KEY) : null),
    () => (typeof sessionStorage !== "undefined" ? sessionStorage.getItem(GM_STORAGE_KEY) : null),
    () => (typeof window !== "undefined" && typeof window.name === "string" && window.name.startsWith(GM_WINDOW_NAME_PREFIX)
      ? window.name.slice(GM_WINDOW_NAME_PREFIX.length) : null)
  ];
  let best = null;
  for (let tier = 0; tier < getters.length; tier++) {
    try {
      const parsed = parseGmStoredState(getters[tier]());
      if (!parsed) continue;
      const candidate = {
        state: parsed,
        savedAtMs: _gmParseTimestampMs(parsed.savedAt),
        saveSeq: _gmNormalizeSaveSeq(parsed.saveSeq),
        tier
      };
      if (!best || compareGmStoredStateFreshness(candidate, best) > 0) {
        best = candidate;
      }
    } catch {}
  }
  if (best) {
    _gmSyncFreshnessClock(best.state);
    return best.state;
  }
  return _createEmptyGmStore();
}

let gmStore = readGmSavedState();

function _ensureGmStore() {
  if (!_gmIsPlainObj(gmStore)) gmStore = _createEmptyGmStore();
  if (gmStore.schema !== GM_SCHEMA_VERSION) gmStore.schema = GM_SCHEMA_VERSION;
  gmStore.surpriseRuleMode = normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode);
  gmStore.flankingRuleEnabled = normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled);
  if (!Array.isArray(gmStore.encounters)) gmStore.encounters = [];
  if (!_gmIsPlainObj(gmStore.historyByEncounter)) gmStore.historyByEncounter = {};
  if (gmStore.activeEncounterId && !gmStore.encounters.some(e => e.id === gmStore.activeEncounterId)) {
    gmStore.activeEncounterId = gmStore.encounters[0] ? gmStore.encounters[0].id : null;
  }
}

function _clearGmFallbackStorageTiers(fromTier = 1) {
  if (fromTier <= 1) {
    try {
      if (typeof sessionStorage !== "undefined" &&
          (typeof localStorage === "undefined" || sessionStorage !== localStorage) &&
          typeof sessionStorage.removeItem === "function") {
        sessionStorage.removeItem(GM_STORAGE_KEY);
      }
    } catch {}
  }
  if (fromTier <= 2) {
    try {
      if (typeof window !== "undefined" &&
          typeof window.name === "string" &&
          window.name.startsWith(GM_WINDOW_NAME_PREFIX)) {
        window.name = "";
      }
    } catch {}
  }
}

function _clearGmStorageFallbackNotice() {
  if (_GM_STORAGE_FALLBACK_NOTICES.has(_gmNotice)) _gmNotice = "";
}

function _serializeGmStore(_keepHistory = null, meta = null) {
  _ensureGmStore();
  const saveMeta = _gmIsPlainObj(meta) && typeof meta.savedAt === "string"
    ? meta
    : _gmNextSaveMeta();
  // Strictly exclude historyByEncounter from persisted storage (in-memory only per Pass 7.17z.0.1)
  return JSON.stringify({
    schema: GM_SCHEMA_VERSION,
    savedAt: saveMeta.savedAt,
    saveSeq: _gmNormalizeSaveSeq(saveMeta.saveSeq),
    surpriseRuleMode: normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled),
    activeEncounterId: gmStore.activeEncounterId || null,
    encounters: gmStore.encounters
  });
}

function _writeGmStateToStorage() {
  _gmSaveWriteCount++;
  const meta = _gmNextSaveMeta();
  const payload = _serializeGmStore(null, meta);
  const slimPayload = keep => _serializeGmStore(keep, meta);

  // Tier 1: localStorage
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(GM_STORAGE_KEY, payload);
      _clearGmFallbackStorageTiers(1);
      _clearGmStorageFallbackNotice();
      return;
    }
  } catch (err) {
    const errName = String(err?.name || "");
    const isQuota = /quota/i.test(errName) || err?.code === 22 || err?.code === 1014;
    if (isQuota) {
      for (const keep of [5, 0]) {
        try {
          localStorage.setItem(GM_STORAGE_KEY, slimPayload(keep));
          _clearGmFallbackStorageTiers(1);
          _clearGmStorageFallbackNotice();
          return;
        } catch {}
      }
    }
  }

  // Tier 2: sessionStorage
  try {
    if (typeof sessionStorage !== "undefined") {
      for (const keep of [null, 5, 0]) {
        try {
          sessionStorage.setItem(GM_STORAGE_KEY, keep === null ? payload : slimPayload(keep));
          _clearGmFallbackStorageTiers(2);
          _gmNotice = "GM encounters saved for this session — export your encounter to save permanently.";
          return;
        } catch {}
      }
    }
  } catch {}

  // Tier 3: window.name (strictly guarded to never clobber Player SW5E_STATE_V1: or unrelated window.name)
  try {
    if (typeof window !== "undefined") {
      const existingName = typeof window.name === "string" ? window.name : "";
      const canUseWindowName = !existingName || existingName.startsWith(GM_WINDOW_NAME_PREFIX);
      if (canUseWindowName) {
        try {
          window.name = GM_WINDOW_NAME_PREFIX + payload;
          _gmNotice = "GM encounters saved in tab memory — survives reload; export your encounter to keep permanently.";
          return;
        } catch {
          window.name = GM_WINDOW_NAME_PREFIX + slimPayload(0);
          _gmNotice = "GM encounters saved in tab memory — survives reload; export your encounter to keep permanently.";
          return;
        }
      }
    }
  } catch {}

  _gmNotice = "Browser storage unavailable for GM encounters. Export your encounter to save.";
}

function flushGmSave() {
  if (isGmDemoActive()) return;
  if (_gmSaveTimer !== null && typeof clearTimeout === "function") {
    clearTimeout(_gmSaveTimer);
    _gmSaveTimer = null;
  }
  _gmSavePending = false;
  _writeGmStateToStorage();
}

function scheduleGmSave(delayMs = GM_SAVE_DEBOUNCE_MS) {
  if (isGmDemoActive()) return;
  _gmSaveScheduledCount++;
  _gmSavePending = true;
  if (typeof setTimeout === "function" && delayMs > 0) {
    if (_gmSaveTimer !== null && typeof clearTimeout === "function") clearTimeout(_gmSaveTimer);
    _gmSaveTimer = setTimeout(() => {
      _gmSaveTimer = null;
      if (_gmSavePending) flushGmSave();
    }, delayMs);
    return;
  }
  flushGmSave();
}

function saveGmState(opts = {}) {
  if (opts && opts.defer === true) {
    scheduleGmSave(typeof opts.delayMs === "number" ? opts.delayMs : GM_SAVE_DEBOUNCE_MS);
    return;
  }
  flushGmSave();
}

function getGmPersistenceStats() {
  return {
    writeCount: _gmSaveWriteCount,
    scheduledCount: _gmSaveScheduledCount,
    pending: _gmSavePending
  };
}

function getGmNotice() {
  return _gmNotice;
}

function getGmSurpriseRuleMode() {
  _ensureGmStore();
  if (isGmDemoActive() && _gmDemoState.surpriseRuleMode !== undefined) {
    return normalizeGmSurpriseRuleMode(_gmDemoState.surpriseRuleMode);
  }
  return normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode);
}

function setGmSurpriseRuleMode(mode, opts = {}) {
  _ensureGmStore();
  const nextMode = normalizeGmSurpriseRuleMode(mode);
  if (isGmDemoActive()) {
    const curMode = getGmSurpriseRuleMode();
    if (curMode === nextMode && opts.forceSave !== true) return nextMode;
    _gmDemoState.surpriseRuleMode = nextMode;
    _notifyGmListeners("surprise-rule-mode", _gmDemoState.encounter.id);
    return nextMode;
  }
  if (gmStore.surpriseRuleMode === nextMode && opts.forceSave !== true) {
    return nextMode;
  }
  gmStore.surpriseRuleMode = nextMode;
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("surprise-rule-mode", gmStore.activeEncounterId);
  return nextMode;
}

function normalizeGmFlankingRuleEnabled(raw) {
  return raw === true;
}

function getGmFlankingRuleEnabled() {
  _ensureGmStore();
  if (isGmDemoActive() && _gmDemoState.flankingRuleEnabled !== undefined) {
    return normalizeGmFlankingRuleEnabled(_gmDemoState.flankingRuleEnabled);
  }
  return normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled);
}

function setGmFlankingRuleEnabled(enabled, opts = {}) {
  _ensureGmStore();
  const nextVal = normalizeGmFlankingRuleEnabled(enabled);
  if (isGmDemoActive()) {
    const curVal = getGmFlankingRuleEnabled();
    if (curVal === nextVal && opts.forceSave !== true) return nextVal;
    _gmDemoState.flankingRuleEnabled = nextVal;
    _notifyGmListeners("flanking-rule-enabled", _gmDemoState.encounter.id);
    return nextVal;
  }
  if (gmStore.flankingRuleEnabled === nextVal && opts.forceSave !== true) {
    return nextVal;
  }
  gmStore.flankingRuleEnabled = nextVal;
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("flanking-rule-enabled", gmStore.activeEncounterId);
  return nextVal;
}

function subscribeGmState(listener) {
  if (typeof listener !== "function") return () => {};
  _gmListeners.add(listener);
  return () => _gmListeners.delete(listener);
}

function _notifyGmListeners(reason = "update", encounterId = null) {
  const payload = { reason, encounterId: encounterId || (isGmDemoActive() ? _gmDemoState.encounter.id : gmStore.activeEncounterId), notice: _gmNotice };
  for (const fn of _gmListeners) {
    try { fn(payload); } catch {}
  }
}

if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  const _flushGmIfPending = () => { if (_gmSavePending) flushGmSave(); };
  window.addEventListener("pagehide", _flushGmIfPending);
  window.addEventListener("beforeunload", _flushGmIfPending);
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && _gmSavePending) flushGmSave();
    });
  }
}

/* ---------- Ephemeral GM Demo Lifecycle (Zero Persistence) ---------- */

const GM_DEMO_ENCOUNTER_MODULE_PATH = "application/gm-demo-encounter.js";

function ensureGmDemoEncounterModuleLoaded() {
  if (typeof buildGmDemoEncounter === "function" && typeof listGmDemoEncounters === "function") {
    return Promise.resolve(true);
  }
  if (typeof loadLazyScript === "function") {
    return loadLazyScript(GM_DEMO_ENCOUNTER_MODULE_PATH).then(() => typeof buildGmDemoEncounter === "function");
  }
  return Promise.resolve(false);
}

function _gmResolveDemoEncounterSpec(encounterSpecOrBuilder, fallbackDemoId = null) {
  if (typeof encounterSpecOrBuilder === "function") {
    return encounterSpecOrBuilder(fallbackDemoId || undefined);
  }
  if (_gmIsPlainObj(encounterSpecOrBuilder)) {
    return _gmClone(encounterSpecOrBuilder);
  }
  const targetId = typeof encounterSpecOrBuilder === "string" && encounterSpecOrBuilder.trim()
    ? encounterSpecOrBuilder.trim()
    : (fallbackDemoId || "petranaki-arena");
  if (typeof buildGmDemoEncounter === "function") {
    return buildGmDemoEncounter(targetId);
  }
  return null;
}

function isGmDemoActive() {
  return Boolean(_gmDemoState && _gmDemoState.encounter);
}

function getGmDemoMeta() {
  if (!isGmDemoActive()) return null;
  return {
    active: true,
    demoId: _gmDemoState.demoId || _gmDemoState.encounter.demoId || null,
    encounterId: _gmDemoState.encounter.id,
    priorActiveEncounterId: _gmDemoState.priorActiveEncounterId || null,
    launchedFrom: _gmDemoState.launchedFrom || null
  };
}

function getGmDemoState() {
  if (!isGmDemoActive()) return null;
  return {
    active: true,
    demoId: _gmDemoState.demoId || _gmDemoState.encounter.demoId || null,
    encounterId: _gmDemoState.encounter.id,
    encounter: _gmDemoState.encounter,
    undoDepth: Array.isArray(_gmDemoState.history) ? _gmDemoState.history.length : 0,
    priorActiveEncounterId: _gmDemoState.priorActiveEncounterId || null,
    launchedFrom: _gmDemoState.launchedFrom || null
  };
}

function enterGmDemoEncounter(encounterSpecOrBuilder, opts = {}) {
  _ensureGmStore();
  const raw = _gmResolveDemoEncounterSpec(encounterSpecOrBuilder, opts.demoId || null);
  if (!raw || !_gmIsPlainObj(raw)) return null;
  const demoId = (typeof opts.demoId === "string" && opts.demoId.trim())
    ? opts.demoId.trim()
    : ((typeof raw.demoId === "string" && raw.demoId.trim()) ? raw.demoId.trim() : null);
  raw.isDemoEphemeral = true;
  if (demoId) raw.demoId = demoId;
  const enc = normalizeGmEncounter(raw);
  const priorActiveEncounterId = isGmDemoActive()
    ? (_gmDemoState.priorActiveEncounterId || null)
    : (gmStore.activeEncounterId || null);
  const launchedFrom = opts.launchedFrom !== undefined
    ? (opts.launchedFrom || null)
    : (isGmDemoActive() ? (_gmDemoState.launchedFrom || null) : null);
  _gmDemoState = {
    demoId: demoId || enc.demoId || null,
    encounter: enc,
    history: [],
    priorActiveEncounterId,
    launchedFrom,
    surpriseRuleMode: normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled)
  };
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Demo encounter: " + enc.name + " (not saved)");
  _notifyGmListeners("enter-demo", enc.id);
  return enc;
}

function resetGmDemoEncounter(encounterSpecOrBuilder, opts = {}) {
  _ensureGmStore();
  if (!isGmDemoActive() && !encounterSpecOrBuilder) return null;
  const priorActiveEncounterId = isGmDemoActive() ? (_gmDemoState.priorActiveEncounterId || null) : (gmStore.activeEncounterId || null);
  const launchedFrom = isGmDemoActive() ? (_gmDemoState.launchedFrom || null) : (opts.launchedFrom || null);
  const fallbackDemoId = opts.demoId || (isGmDemoActive() ? _gmDemoState.demoId : null);
  const raw = _gmResolveDemoEncounterSpec(encounterSpecOrBuilder, fallbackDemoId);
  if (!raw || !_gmIsPlainObj(raw)) return null;
  const demoId = (typeof opts.demoId === "string" && opts.demoId.trim())
    ? opts.demoId.trim()
    : ((typeof raw.demoId === "string" && raw.demoId.trim()) ? raw.demoId.trim() : fallbackDemoId);
  raw.isDemoEphemeral = true;
  if (demoId) raw.demoId = demoId;
  const enc = normalizeGmEncounter(raw);
  _gmDemoState = {
    demoId: demoId || enc.demoId || null,
    encounter: enc,
    history: [],
    priorActiveEncounterId,
    launchedFrom,
    surpriseRuleMode: normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled)
  };
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Reset demo encounter: " + enc.name);
  _notifyGmListeners("reset-demo", enc.id);
  return enc;
}

function exitGmDemoEncounter(opts = {}) {
  _ensureGmStore();
  if (!isGmDemoActive()) return null;
  const prior = _gmDemoState.priorActiveEncounterId || null;
  const restoredId = (prior && gmStore.encounters.some(e => e.id === prior))
    ? prior
    : (gmStore.encounters[0]?.id || null);
  gmStore.activeEncounterId = restoredId;
  _gmDemoState = null;
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : "";
  _notifyGmListeners("exit-demo", restoredId);
  return restoredId;
}

function buildGmDemoFullSheetTarget(enc, cmb, baseTarget = null) {
  const actor = resolveCombatantActor(cmb);
  const isDemo = Boolean(enc?.isDemoEphemeral || cmb?.isDemoEphemeral || isGmDemoActive());
  const base = _gmIsPlainObj(baseTarget) ? Object.assign({}, baseTarget) : {};
  if (actor && actor.profile) {
    if (isDemo) {
      actor.profile.isBuildLocked = true;
      actor.profile.isDemoEphemeral = true;
    }
  }
  if (actor && actor.session && isDemo) {
    actor.session.isBuildLocked = true;
    actor.session.isDemoEphemeral = true;
  }
  return Object.assign(base, {
    slot: isDemo ? null : (base.slot || actor?.slot || null),
    detached: isDemo ? true : Boolean(base.detached || actor?.detached),
    profile: actor?.profile || base.profile || null,
    session: actor?.session || base.session || null,
    ...(isDemo ? { isBuildLocked: true, isDemoEphemeral: true } : {})
  });
}

/* ---------- Multi-Encounter Lifecycle ---------- */

function listGmEncounters() {
  _ensureGmStore();
  const demoActive = isGmDemoActive();
  return gmStore.encounters.map(enc => ({
    id: enc.id,
    name: enc.name,
    round: enc.round,
    started: enc.started,
    combatantCount: enc.combatants.length,
    activeCombatantCount: enc.combatants.filter(c => !c.defeated && !c.staged).length,
    squadCount: enc.squads.length,
    waveCount: enc.waves.length,
    undoDepth: Array.isArray(gmStore.historyByEncounter[enc.id]) ? gmStore.historyByEncounter[enc.id].length : 0,
    updatedAt: enc.updatedAt,
    active: !demoActive && enc.id === gmStore.activeEncounterId
  }));
}

function getGmEncounterById(encounterId) {
  _ensureGmStore();
  if (!encounterId) return null;
  if (isGmDemoActive() && encounterId === _gmDemoState.encounter.id) {
    return _gmDemoState.encounter;
  }
  return gmStore.encounters.find(e => e.id === encounterId) || null;
}

function getActiveGmEncounter() {
  _ensureGmStore();
  if (isGmDemoActive()) return _gmDemoState.encounter;
  if (!gmStore.activeEncounterId) return null;
  return gmStore.encounters.find(e => e.id === gmStore.activeEncounterId) || null;
}

function createGmEncounter(spec = {}, opts = {}) {
  _ensureGmStore();
  const base = _gmIsPlainObj(spec) ? spec : { name: String(spec || "") };
  const enc = normalizeGmEncounter(base);
  while (gmStore.encounters.some(e => e.id === enc.id)) {
    enc.id = _gmNewId("enc");
  }
  gmStore.encounters.push(enc);
  if (opts.activate !== false) {
    if (isGmDemoActive()) _gmDemoState = null;
    gmStore.activeEncounterId = enc.id;
  }
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Created encounter " + enc.name);
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("create-encounter", enc.id);
  return enc;
}

function switchGmEncounter(encounterId, opts = {}) {
  _ensureGmStore();
  const target = gmStore.encounters.find(e => e.id === encounterId);
  if (!target) return null;
  const exitingDemo = isGmDemoActive();
  if (!exitingDemo && gmStore.activeEncounterId === target.id) return target;
  if (exitingDemo) _gmDemoState = null;
  gmStore.activeEncounterId = target.id;
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Switched to encounter " + target.name);
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("switch-encounter", target.id);
  return target;
}

function renameGmEncounter(encounterId, newName, opts = {}) {
  _ensureGmStore();
  const trimmed = String(newName || "").trim();
  if (!trimmed) return false;
  const target = gmStore.encounters.find(e => e.id === encounterId);
  if (!target) return false;
  target.name = trimmed;
  target.updatedAt = new Date().toISOString();
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Renamed encounter to " + trimmed);
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("rename-encounter", target.id);
  return true;
}

function duplicateGmEncounter(encounterId, opts = {}) {
  _ensureGmStore();
  const source = gmStore.encounters.find(e => e.id === encounterId);
  if (!source) return null;
  const clone = _gmClone(source);
  clone.id = _gmNewId("enc");
  clone.name = (opts.name && String(opts.name).trim()) || (source.name + " (Copy)");
  clone.createdAt = new Date().toISOString();
  clone.updatedAt = clone.createdAt;
  return createGmEncounter(clone, {
    activate: opts.activate !== false,
    notice: opts.notice !== undefined ? opts.notice : ("Duplicated encounter " + source.name),
    defer: opts.defer === true
  });
}

function suggestNextGmEncounterName(sourceName, existingEncounters = null) {
  const list = Array.isArray(existingEncounters)
    ? existingEncounters
    : (Array.isArray(gmStore?.encounters) ? gmStore.encounters : []);
  const used = new Set(list.map(e => String(e?.name || "").trim().toLowerCase()).filter(Boolean));
  const raw = String(sourceName || "").trim();
  if (!raw) {
    let n = list.length + 1;
    let cand = "Encounter " + n;
    while (used.has(cand.toLowerCase())) { n += 1; cand = "Encounter " + n; }
    return cand;
  }
  const m = raw.match(/^(.*?)(\d+)$/);
  if (m) {
    const prefix = m[1];
    let n = parseInt(m[2], 10) + 1;
    let cand = prefix + n;
    while (used.has(cand.toLowerCase())) { n += 1; cand = prefix + n; }
    return cand;
  }
  let n = 2;
  let cand = raw + " " + n;
  while (used.has(cand.toLowerCase())) { n += 1; cand = raw + " " + n; }
  return cand;
}

function _gmBuildChainedCombatantSpec(c, opts = {}) {
  if (!c) return null;
  const freshId = _gmNewId("cmb");
  const actor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(c) : null;
  const resetMeta = {
    id: freshId,
    side: c.side === "party" ? "party" : (c.side || "party"),
    initiative: null,
    squadId: null,
    squadMemberIndex: null,
    waveId: null,
    staged: false,
    defeated: false,
    acted: false,
    surprised: false,
    ambushing: false,
    hasActedInCombat: false,
    initiativePhaseReactionSpent: false,
    cover: "none",
    readiedAction: null,
    turnEconomy: typeof createDefaultGmTurnEconomy === "function" ? createDefaultGmTurnEconomy() : undefined,
    maxHpPenalty: _gmNormalizeInt(c.maxHpPenalty, 0, 0),
    inAuraOverrides: {}
  };

  if (c.kind === "linked-pc") {
    const slot = !c.detached && c.slotId ? _gmLookupAppSlot(c.slotId) : null;
    if (slot) {
      return {
        ...resetMeta,
        kind: "linked-pc",
        slotId: slot.id,
        name: String(slot.name || slot.character?.profile?.name || c.name || "Character").trim(),
        ...(c.level !== undefined && c.level !== null ? { level: c.level } : {})
      };
    }
    // Detached linked-pc preserves detachedActor snapshot with fresh ID
    const da = _gmIsPlainObj(c.detachedActor)
      ? _gmClone(c.detachedActor)
      : (actor && (actor.profile || actor.session)
          ? { profile: actor.profile ? _gmClone(actor.profile) : null, session: actor.session ? _gmClone(actor.session) : null }
          : null);
    return {
      ...resetMeta,
      kind: "linked-pc",
      slotId: c.slotId || null,
      detached: true,
      ...(da ? { detachedActor: da } : {}),
      name: String(c.name || da?.profile?.name || "Detached PC").trim(),
      ...(c.level !== undefined && c.level !== null ? { level: c.level } : {})
    };
  }

  if (c.kind === "linked-companion") {
    const slot = !c.detached && c.slotId ? _gmLookupAppSlot(c.slotId) : null;
    const comp = slot && c.companionId && Array.isArray(slot.character?.session?.companions)
      ? slot.character.session.companions.find(x => x && x.id === c.companionId) || null
      : null;
    if (slot && comp) {
      return {
        ...resetMeta,
        kind: "linked-companion",
        slotId: slot.id,
        companionId: comp.id,
        name: String(comp.name || c.name || "Companion").trim(),
        ...(c.companionControlMode ? { companionControlMode: c.companionControlMode } : {})
      };
    }
    const da = _gmIsPlainObj(c.detachedActor)
      ? _gmClone(c.detachedActor)
      : (actor && (actor.profile || actor.session)
          ? { profile: actor.profile ? _gmClone(actor.profile) : null, session: actor.session ? _gmClone(actor.session) : null }
          : null);
    return {
      ...resetMeta,
      kind: "linked-companion",
      slotId: c.slotId || null,
      companionId: c.companionId || null,
      detached: true,
      ...(da ? { detachedActor: da } : {}),
      name: String(c.name || da?.profile?.name || "Detached Companion").trim(),
      ...(c.companionControlMode ? { companionControlMode: c.companionControlMode } : {})
    };
  }

  if (c.kind === "placeholder") {
    return {
      ...resetMeta,
      kind: "placeholder",
      name: String(c.name || "Player Placeholder").trim(),
      ...(c.level !== undefined && c.level !== null ? { level: c.level } : {}),
      placeholderStats: _gmIsPlainObj(c.placeholderStats) ? _gmClone(c.placeholderStats) : undefined,
      session: _gmIsPlainObj(c.session) ? _gmClone(c.session) : undefined
    };
  }

  // Statblock (allied party statblock or surviving enemy if explicitly opted in)
  return {
    ...resetMeta,
    kind: "statblock",
    name: String(c.name || "Combatant").trim(),
    statblockId: c.statblockId || null,
    customStatblock: _gmIsPlainObj(c.customStatblock) ? _gmClone(c.customStatblock) : null,
    ...(_gmIsPlainObj(c.profileOverrides) ? { profileOverrides: _gmClone(c.profileOverrides) } : {}),
    ...(c.cr !== undefined && c.cr !== null ? { cr: c.cr } : {}),
    ...(c.xp !== undefined && c.xp !== null ? { xp: c.xp } : {}),
    session: _gmIsPlainObj(c.session) ? _gmClone(c.session) : undefined
  };
}

function previewChainNextGmEncounter(sourceEncounterId = null, opts = {}) {
  _ensureGmStore();
  const source = sourceEncounterId
    ? gmStore.encounters.find(e => e.id === sourceEncounterId) || null
    : getActiveGmEncounter();
  if (!source) {
    return {
      ok: false,
      reason: "No source encounter to chain from",
      sourceEncounter: null,
      suggestedName: suggestNextGmEncounterName("", gmStore.encounters),
      carriedParty: [],
      omittedEnemies: [],
      defeatedEnemiesCount: 0,
      survivingEnemiesCount: 0,
      detachedCount: 0
    };
  }
  const carriedParty = [];
  const omittedEnemies = [];
  let defeatedEnemiesCount = 0;
  let survivingEnemiesCount = 0;
  let detachedCount = 0;
  const includeSurvivingEnemies = Boolean(opts.includeSurvivingEnemies);

  for (const c of (Array.isArray(source.combatants) ? source.combatants : [])) {
    if (!c) continue;
    const liveHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(c) : (Number(c.hp) || 0);
    const liveMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 0);
    const actor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(c) : null;
    const usesDeathSaves = doesGmCombatantUseDeathSaves(c, { actor });
    const isKnockedOut = Boolean(actor?.session?.knockedOut || c.session?.knockedOut) && liveHp <= 0;
    const isDefeated = Boolean(c.defeated) || (!usesDeathSaves && !isKnockedOut && liveHp <= 0);
    const isDetached = Boolean(c.detached || actor?.detached);

    if (c.side === "party") {
      // Defeated allied statblocks are omitted; live party PCs, companions, and placeholders carry forward
      if (c.kind === "statblock" && isDefeated) {
        omittedEnemies.push({ id: c.id, name: c.name, kind: c.kind, side: c.side, defeated: true });
        defeatedEnemiesCount += 1;
        continue;
      }
      if (isDetached) detachedCount += 1;
      carriedParty.push({
        id: c.id,
        name: (actor && !isDetached && c.kind === "linked-pc" && actor.slot?.name)
          ? actor.slot.name
          : ((actor && !isDetached && c.kind === "linked-companion" && actor.companion?.name) ? actor.companion.name : c.name),
        kind: c.kind,
        side: c.side,
        detached: isDetached,
        hp: liveHp,
        maxHp: liveMaxHp,
        combatant: c
      });
    } else if (includeSurvivingEnemies && !isDefeated) {
      carriedParty.push({
        id: c.id,
        name: c.name,
        kind: c.kind,
        side: c.side,
        detached: isDetached,
        hp: liveHp,
        maxHp: liveMaxHp,
        combatant: c
      });
    } else {
      omittedEnemies.push({ id: c.id, name: c.name, kind: c.kind, side: c.side, defeated: isDefeated });
      if (isDefeated) defeatedEnemiesCount += 1;
      else survivingEnemiesCount += 1;
    }
  }

  return {
    ok: true,
    sourceEncounter: source,
    suggestedName: suggestNextGmEncounterName(source.name, gmStore.encounters),
    carriedParty,
    omittedEnemies,
    defeatedEnemiesCount,
    survivingEnemiesCount,
    detachedCount
  };
}

function chainNextGmEncounter(sourceEncounterId = null, opts = {}) {
  _ensureGmStore();
  // Allow calling chainNextGmEncounter(optsObj) when first arg is an options object
  let resolvedId = sourceEncounterId;
  let resolvedOpts = opts;
  if (_gmIsPlainObj(sourceEncounterId) && (opts === undefined || (Object.keys(opts || {}).length === 0))) {
    resolvedOpts = sourceEncounterId;
    resolvedId = resolvedOpts.sourceEncounterId || null;
  }
  const preview = previewChainNextGmEncounter(resolvedId, resolvedOpts);
  if (!preview.ok || !preview.sourceEncounter) {
    return {
      ok: false,
      reason: preview.reason || "No source encounter to chain from",
      encounter: null,
      carriedCount: 0,
      carriedIds: [],
      omittedEnemyCount: 0,
      defeatedEnemiesCount: 0,
      shortRestApplied: false,
      restedCount: 0
    };
  }

  const source = preview.sourceEncounter;
  const nextName = (resolvedOpts.name && String(resolvedOpts.name).trim()) || preview.suggestedName;
  const carriedSpecs = preview.carriedParty
    .map(item => _gmBuildChainedCombatantSpec(item.combatant, resolvedOpts))
    .filter(Boolean);

  const nowIso = new Date().toISOString();
  const created = createGmEncounter({
    id: _gmNewId("enc"),
    name: nextName,
    createdAt: nowIso,
    updatedAt: nowIso,
    round: 0,
    started: false,
    activeTurnKey: null,
    inspectingCombatantId: null,
    squads: [],
    waves: [],
    combatants: carriedSpecs,
    notes: ""
  }, {
    activate: resolvedOpts.activate !== false,
    notice: resolvedOpts.notice !== undefined
      ? resolvedOpts.notice
      : ("Chained next encounter " + nextName + " (" + carriedSpecs.length + " carried)"),
    defer: resolvedOpts.defer === true
  });

  let shortRestApplied = false;
  let restedCount = 0;
  if (resolvedOpts.shortRest === true && created && created.combatants.length > 0) {
    if (typeof shortRestGmEncounter === "function") {
      const restRes = shortRestGmEncounter({
        encounterId: created.id,
        side: "party",
        label: "Chain Short Rest: " + created.name
      });
      if (restRes && restRes.ok) {
        shortRestApplied = true;
        restedCount = Number(restRes.restedCount) || 0;
      }
    } else {
      // Fallback when gm-engine.js is not loaded in minimal unit tests
      let touchedAppSlots = false;
      for (const c of created.combatants) {
        if (c.side !== "party") continue;
        const actor = resolveCombatantActor(c);
        if (!actor || !actor.session) continue;
        if (c.kind === "linked-companion" && typeof shortRestCompanion === "function") {
          shortRestCompanion(actor.session);
          restedCount += 1;
          if (!actor.detached) touchedAppSlots = true;
        } else if (actor.profile && typeof shortRestOutcome === "function") {
          const out = shortRestOutcome(actor.profile, actor.session);
          if (out && out.session) {
            Object.assign(actor.session, out.session);
            restedCount += 1;
            if (!actor.detached && c.kind === "linked-pc") touchedAppSlots = true;
          }
        }
      }
      if (restedCount > 0) {
        shortRestApplied = true;
        if (touchedAppSlots && typeof scheduleSave === "function") scheduleSave();
        saveGmState({ defer: resolvedOpts.defer === true });
      }
    }
  }

  return {
    ok: true,
    encounter: created,
    sourceEncounterId: source.id,
    carriedCount: created.combatants.length,
    carriedIds: created.combatants.map(c => c.id),
    omittedEnemyCount: preview.omittedEnemies.length,
    defeatedEnemiesCount: preview.defeatedEnemiesCount,
    shortRestApplied,
    restedCount
  };
}

function deleteGmEncounter(encounterId, opts = {}) {
  _ensureGmStore();
  const idx = gmStore.encounters.findIndex(e => e.id === encounterId);
  if (idx < 0) return false;
  const [removed] = gmStore.encounters.splice(idx, 1);
  delete gmStore.historyByEncounter[removed.id];
  if (gmStore.activeEncounterId === removed.id) {
    const next = gmStore.encounters[idx] || gmStore.encounters[idx - 1] || gmStore.encounters[0] || null;
    gmStore.activeEncounterId = next ? next.id : null;
  }
  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Deleted encounter " + removed.name);
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("delete-encounter", gmStore.activeEncounterId);
  return true;
}

/* ---------- Per-Encounter Atomic Transactions & Undo Stack ---------- */

function _resolveTargetEncounter(encounterId) {
  _ensureGmStore();
  if (encounterId) {
    if (isGmDemoActive() && encounterId === _gmDemoState.encounter.id) {
      return _gmDemoState.encounter;
    }
    return gmStore.encounters.find(e => e.id === encounterId) || null;
  }
  return getActiveGmEncounter();
}

function getGmUndoStack(encounterId = null) {
  const enc = _resolveTargetEncounter(encounterId);
  if (!enc) return [];
  if (isGmDemoActive() && enc.id === _gmDemoState.encounter.id) {
    return Array.isArray(_gmDemoState.history) ? _gmDemoState.history : [];
  }
  const stack = gmStore.historyByEncounter[enc.id];
  return Array.isArray(stack) ? stack : [];
}

function canUndoGmEncounter(encounterId = null) {
  return getGmUndoStack(encounterId).length > 0;
}

function clearGmEncounterHistory(encounterId = null) {
  const enc = _resolveTargetEncounter(encounterId);
  if (!enc) return false;
  if (isGmDemoActive() && enc.id === _gmDemoState.encounter.id) {
    _gmDemoState.history = [];
    return true;
  }
  delete gmStore.historyByEncounter[enc.id];
  saveGmState({ defer: true });
  return true;
}

function _gmCollectEncounterLinkedSlotIds(enc, extraSlotIds = null) {
  const seen = new Set();
  const list = Array.isArray(enc?.combatants) ? enc.combatants : [];
  for (const c of list) {
    if (!c || c.detached) continue;
    const sid = typeof c.slotId === "string" ? c.slotId.trim() : "";
    if (sid) seen.add(sid);
  }
  if (Array.isArray(extraSlotIds)) {
    for (const raw of extraSlotIds) {
      const sid = typeof raw === "string" ? raw.trim() : "";
      if (sid) seen.add(sid);
    }
  }
  return Array.from(seen);
}

function _gmCaptureLinkedSlotPreSnapshots(slotIds) {
  const pre = new Map();
  if (!Array.isArray(slotIds) || !slotIds.length) return pre;
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) return pre;
  for (const slotId of slotIds) {
    const slot = app.slots.find(s => s && s.id === slotId);
    if (!slot || !slot.character || !slot.character.session) continue;
    try {
      pre.set(slotId, {
        slotId,
        beforeJson: JSON.stringify(slot.character.session),
        updatedAt: slot.updatedAt || null
      });
    } catch {}
  }
  return pre;
}

function _gmDiffLinkedSlotActorSnapshots(preSnapshots) {
  const actorSnapshots = {};
  let touchedCount = 0;
  if (!(preSnapshots instanceof Map) || !preSnapshots.size) return { actorSnapshots, touchedCount };
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) return { actorSnapshots, touchedCount };
  const nowIso = new Date().toISOString();
  for (const [slotId, entry] of preSnapshots.entries()) {
    const slot = app.slots.find(s => s && s.id === slotId);
    if (!slot || !slot.character || !slot.character.session) continue;
    let afterJson = "";
    try {
      afterJson = JSON.stringify(slot.character.session);
    } catch { continue; }
    if (afterJson !== entry.beforeJson) {
      try {
        actorSnapshots[slotId] = {
          slotId,
          session: JSON.parse(entry.beforeJson),
          updatedAt: entry.updatedAt
        };
        slot.updatedAt = nowIso;
        touchedCount += 1;
      } catch {}
    }
  }
  return { actorSnapshots, touchedCount };
}

function _gmRestoreActorSnapshots(actorSnapshots) {
  if (!_gmIsPlainObj(actorSnapshots)) return 0;
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) return 0;
  const nowIso = new Date().toISOString();
  let restoredCount = 0;
  for (const snap of Object.values(actorSnapshots)) {
    if (!snap || typeof snap.slotId !== "string" || !snap.session || typeof snap.session !== "object") continue;
    const restoredSession = _gmClone(snap.session);
    if (typeof restoreSlotSessionFromSnapshot === "function") {
      if (restoreSlotSessionFromSnapshot(snap.slotId, restoredSession)) restoredCount += 1;
      continue;
    }
    const slot = app.slots.find(s => s && s.id === snap.slotId);
    if (!slot || !slot.character) continue;
    slot.character.session = restoredSession;
    slot.updatedAt = nowIso;
    restoredCount += 1;
  }
  return restoredCount;
}

function transactGmEncounter(label, mutator, opts = {}) {
  _ensureGmStore();
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || typeof mutator !== "function") return null;

  const isDemoEnc = Boolean(enc.isDemoEphemeral) || (isGmDemoActive() && enc.id === _gmDemoState.encounter.id);
  const prevSnapshot = _gmClone(enc);
  const linkedSlotIds = isDemoEnc ? [] : _gmCollectEncounterLinkedSlotIds(enc, opts.slotIds);
  const preSlotSnapshots = isDemoEnc ? new Map() : _gmCaptureLinkedSlotPreSnapshots(linkedSlotIds);
  const draft = _gmClone(enc);
  const returned = mutator(draft);
  const nextRaw = _gmIsPlainObj(returned) ? returned : draft;
  nextRaw.id = enc.id;
  nextRaw.createdAt = enc.createdAt;
  nextRaw.updatedAt = new Date().toISOString();
  if (isDemoEnc) {
    nextRaw.isDemoEphemeral = true;
    const demoId = enc.demoId || _gmDemoState?.demoId || null;
    if (demoId) nextRaw.demoId = demoId;
  }
  const normalized = normalizeGmEncounter(nextRaw);
  const cleanLabel = String(label || "").trim() || "Encounter change";
  if (opts.recordLog !== false) {
    const logCtx = _gmResolveActiveTurnLogContext(normalized);
    const logEntry = normalizeGmCombatLogEntry({
      id: _gmNewId("log"),
      round: normalized.started ? (Number(normalized.round) || 1) : 0,
      turnLabel: typeof opts.turnLabel === "string" && opts.turnLabel.trim() ? opts.turnLabel.trim() : logCtx.turnLabel,
      actorName: typeof opts.actorName === "string" && opts.actorName.trim() ? opts.actorName.trim() : logCtx.actorName,
      summary: cleanLabel,
      ts: Date.now()
    });
    if (logEntry) {
      normalized.combatLog.push(logEntry);
      if (normalized.combatLog.length > GM_COMBAT_LOG_LIMIT) {
        normalized.combatLog = normalized.combatLog.slice(normalized.combatLog.length - GM_COMBAT_LOG_LIMIT);
      }
    }
  }

  if (isDemoEnc) {
    _gmDemoState.encounter = normalized;
    if (opts.recordUndo !== false) {
      if (!Array.isArray(_gmDemoState.history)) _gmDemoState.history = [];
      _gmDemoState.history.push({
        label: String(label || "").trim() || "Encounter change",
        encounter: prevSnapshot
      });
      if (_gmDemoState.history.length > GM_HISTORY_LIMIT) _gmDemoState.history.shift();
    }
    _gmNotice = opts.notice !== undefined ? String(opts.notice) : String(label || "");
    _notifyGmListeners("transact", enc.id);
    return normalized;
  }

  const idx = gmStore.encounters.findIndex(e => e.id === enc.id);
  gmStore.encounters[idx] = normalized;

  const diffRes = _gmDiffLinkedSlotActorSnapshots(preSlotSnapshots);
  const touchedCount = diffRes.touchedCount;
  const actorSnapshots = Object.assign(
    {},
    _gmIsPlainObj(opts.extraActorSnapshots) ? opts.extraActorSnapshots : {},
    diffRes.actorSnapshots
  );
  const hasActorSnapshots = Object.keys(actorSnapshots).length > 0;
  const createdSlotIds = Array.isArray(opts.createdSlotIds)
    ? opts.createdSlotIds.map(id => String(id || "").trim()).filter(Boolean)
    : [];

  if (opts.recordUndo !== false) {
    if (!Array.isArray(gmStore.historyByEncounter[enc.id])) {
      gmStore.historyByEncounter[enc.id] = [];
    }
    const stack = gmStore.historyByEncounter[enc.id];
    const entry = {
      label: String(label || "").trim() || "Encounter change",
      encounter: prevSnapshot
    };
    if (hasActorSnapshots) entry.actorSnapshots = actorSnapshots;
    if (createdSlotIds.length > 0) entry.createdSlotIds = createdSlotIds;
    stack.push(entry);
    if (stack.length > GM_HISTORY_LIMIT) stack.shift();
  }

  _gmNotice = opts.notice !== undefined ? String(opts.notice) : String(label || "");
  if (touchedCount > 0 || hasActorSnapshots || createdSlotIds.length > 0) {
    if (opts.defer === false && typeof save === "function") {
      try { save(); } catch {}
    } else if (typeof scheduleSave === "function") {
      try { scheduleSave(); } catch {}
    } else if (typeof save === "function") {
      try { save(); } catch {}
    }
  }
  saveGmState({ defer: opts.defer !== false });
  _notifyGmListeners("transact", enc.id);
  return normalized;
}

function undoGmEncounter(encounterId = null, opts = {}) {
  _ensureGmStore();
  const enc = _resolveTargetEncounter(encounterId);
  if (!enc) return null;

  const isDemoEnc = Boolean(enc.isDemoEphemeral) || (isGmDemoActive() && enc.id === _gmDemoState.encounter.id);
  if (isDemoEnc) {
    const stack = Array.isArray(_gmDemoState.history) ? _gmDemoState.history : [];
    if (!stack.length) return null;
    const previous = stack.pop();
    const prevRaw = _gmIsPlainObj(previous.encounter) ? _gmClone(previous.encounter) : {};
    prevRaw.isDemoEphemeral = true;
    const demoId = enc.demoId || _gmDemoState?.demoId || null;
    if (demoId) prevRaw.demoId = demoId;
    const restored = normalizeGmEncounter(prevRaw);
    restored.id = enc.id;
    _gmDemoState.encounter = restored;
    if (typeof syncMountedEncounterFromGm === "function") {
      try { syncMountedEncounterFromGm(enc.id, restored); } catch {}
    }
    _gmNotice = typeof formatUndoNotice === "function" ? formatUndoNotice(previous.label) : ("Undid " + String(previous.label || "change").toLowerCase());
    _notifyGmListeners("undo", enc.id);
    return restored;
  }

  const stack = gmStore.historyByEncounter[enc.id];
  if (!Array.isArray(stack) || !stack.length) return null;

  const previous = stack.pop();
  if (!stack.length) delete gmStore.historyByEncounter[enc.id];

  if (previous.removeEncounterOnUndo === true) {
    const idx = gmStore.encounters.findIndex(e => e.id === enc.id);
    if (idx >= 0) gmStore.encounters.splice(idx, 1);
    delete gmStore.historyByEncounter[enc.id];
    const prevActive = typeof previous.previousActiveEncounterId === "string"
      ? previous.previousActiveEncounterId
      : null;
    if (prevActive && gmStore.encounters.some(e => e.id === prevActive)) {
      gmStore.activeEncounterId = prevActive;
    } else {
      gmStore.activeEncounterId = gmStore.encounters[0]?.id || null;
    }
    const restoredSlotCount = previous.actorSnapshots
      ? _gmRestoreActorSnapshots(previous.actorSnapshots)
      : 0;
    const rollbackRes = Array.isArray(previous.createdSlotIds) && previous.createdSlotIds.length > 0
      ? _gmRollbackSlotsFallback(previous.createdSlotIds)
      : { removedCount: 0, removedSlotIds: [] };
    _gmNotice = typeof formatUndoNotice === "function" ? formatUndoNotice(previous.label, "encounter import") : ("Undid " + String(previous.label || "encounter import").toLowerCase());
    if (restoredSlotCount > 0 || rollbackRes.removedCount > 0) {
      if (typeof save === "function") {
        try { save(); } catch {}
      } else if (typeof scheduleSave === "function") {
        try { scheduleSave(); } catch {}
      }
    }
    saveGmState({ defer: opts.defer !== false });
    _notifyGmListeners("undo", gmStore.activeEncounterId);
    return {
      undoneImport: true,
      removedEncounterId: enc.id,
      restoredActiveEncounterId: gmStore.activeEncounterId,
      rolledBackSlotIds: rollbackRes.removedSlotIds
    };
  }

  const restored = normalizeGmEncounter(previous.encounter);
  restored.id = enc.id;
  const idx = gmStore.encounters.findIndex(e => e.id === enc.id);
  gmStore.encounters[idx] = restored;

  const restoredSlotCount = previous.actorSnapshots
    ? _gmRestoreActorSnapshots(previous.actorSnapshots)
    : 0;
  const rollbackRes = Array.isArray(previous.createdSlotIds) && previous.createdSlotIds.length > 0
    ? _gmRollbackSlotsFallback(previous.createdSlotIds)
    : { removedCount: 0, removedSlotIds: [] };

  if (typeof syncMountedEncounterFromGm === "function") {
    try { syncMountedEncounterFromGm(enc.id, restored); } catch {}
  }

  _gmNotice = typeof formatUndoNotice === "function" ? formatUndoNotice(previous.label) : ("Undid " + String(previous.label || "change").toLowerCase());
  if (restoredSlotCount > 0 || rollbackRes.removedCount > 0) {
    if (typeof save === "function") {
      try { save(); } catch {}
    } else if (typeof scheduleSave === "function") {
      try { scheduleSave(); } catch {}
    }
  }
  saveGmState({ defer: opts.defer !== false });
  _notifyGmListeners("undo", enc.id);
  return restored;
}

/* ---------- Roster, Squad & Wave Helpers ---------- */

function addGmCombatant(spec, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc) return null;
  let created = null;
  const label = opts.label || ("Add " + (String(spec?.name || spec?.profile?.name || "combatant").trim()));
  transactGmEncounter(label, draft => {
    const waveIds = new Set(draft.waves.map(w => w.id));
    const squadIds = new Set(draft.squads.map(s => s.id));
    const cmb = normalizeGmCombatant(spec, { waveIds, squadIds });
    if (!cmb) return draft;
    while (draft.combatants.some(c => c.id === cmb.id)) cmb.id = _gmNewId("cmb");
    // If assigned to an undeployed wave, mark staged unless explicitly overridden
    if (cmb.waveId && spec?.staged === undefined) {
      const wave = draft.waves.find(w => w.id === cmb.waveId);
      if (wave && !wave.deployed) cmb.staged = true;
    }
    draft.combatants.push(cmb);
    created = cmb;
    return draft;
  }, opts);
  return created;
}

function updateGmCombatant(combatantId, patchOrFn, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !combatantId) return null;
  let updated = null;
  const label = opts.label || "Update combatant";
  transactGmEncounter(label, draft => {
    const idx = draft.combatants.findIndex(c => c.id === combatantId);
    if (idx < 0) return draft;
    const current = draft.combatants[idx];
    const next = typeof patchOrFn === "function"
      ? (patchOrFn(current, draft) || current)
      : Object.assign({}, current, patchOrFn);
    if (_gmIsPlainObj(patchOrFn)) {
      if (Object.prototype.hasOwnProperty.call(patchOrFn, "reactionUsed") && !Object.prototype.hasOwnProperty.call(patchOrFn, "turnEconomy")) {
        next.turnEconomy = Object.assign(
          {},
          _gmIsPlainObj(next.turnEconomy) ? next.turnEconomy : createDefaultGmTurnEconomy(false),
          { reactionUsed: Boolean(patchOrFn.reactionUsed) }
        );
      } else if (Object.prototype.hasOwnProperty.call(patchOrFn, "turnEconomy") && !Object.prototype.hasOwnProperty.call(patchOrFn, "reactionUsed")) {
        if (_gmIsPlainObj(patchOrFn.turnEconomy) && patchOrFn.turnEconomy.reactionUsed !== undefined) {
          next.reactionUsed = Boolean(patchOrFn.turnEconomy.reactionUsed);
        }
      }
    }
    next.id = current.id;
    const waveIds = new Set(draft.waves.map(w => w.id));
    const squadIds = new Set(draft.squads.map(s => s.id));
    const norm = normalizeGmCombatant(next, { waveIds, squadIds });
    draft.combatants[idx] = norm;
    updated = norm;
    return draft;
  }, opts);
  return updated;
}

function removeGmCombatant(combatantId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !combatantId) return false;
  let removed = false;
  const target = enc.combatants.find(c => c.id === combatantId);
  if (!target) return false;
  const label = opts.label || ("Remove " + target.name);
  transactGmEncounter(label, draft => {
    const idx = draft.combatants.findIndex(c => c.id === combatantId);
    if (idx >= 0) {
      draft.combatants.splice(idx, 1);
      removed = true;
    }
    return draft;
  }, opts);
  return removed;
}

function createGmSquad(spec = {}, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc) return null;
  let createdSquad = null;
  const label = opts.label || ("Create squad " + String(spec?.name || "Squad").trim());
  transactGmEncounter(label, draft => {
    const sq = normalizeGmSquad(spec);
    while (draft.squads.some(s => s.id === sq.id)) sq.id = _gmNewId("sq");
    if (sq.waveId && !draft.waves.some(w => w.id === sq.waveId)) sq.waveId = null;
    draft.squads.push(sq);

    const memberIds = Array.isArray(spec.memberIds) ? spec.memberIds : [];
    let memberIndex = 1;
    for (const cid of memberIds) {
      const c = draft.combatants.find(x => x.id === cid);
      if (!c) continue;
      c.squadId = sq.id;
      c.squadMemberIndex = memberIndex++;
      if (sq.initiative !== null && sq.initiative !== undefined) c.initiative = sq.initiative;
      if (sq.waveId && !c.waveId) {
        c.waveId = sq.waveId;
        const w = draft.waves.find(x => x.id === sq.waveId);
        if (w && !w.deployed) c.staged = true;
      }
    }

    const members = Array.isArray(spec.members) ? spec.members : [];
    const waveIds = new Set(draft.waves.map(w => w.id));
    const squadIds = new Set(draft.squads.map(s => s.id));
    for (const mSpec of members) {
      const m = normalizeGmCombatant(Object.assign({}, mSpec, {
        side: mSpec?.side || sq.side,
        squadId: sq.id,
        squadMemberIndex: memberIndex++,
        waveId: mSpec?.waveId !== undefined ? mSpec.waveId : sq.waveId,
        initiative: sq.initiative
      }), { waveIds, squadIds });
      if (!m) continue;
      while (draft.combatants.some(c => c.id === m.id)) m.id = _gmNewId("cmb");
      if (m.waveId && mSpec?.staged === undefined) {
        const w = draft.waves.find(x => x.id === m.waveId);
        if (w && !w.deployed) m.staged = true;
      }
      draft.combatants.push(m);
    }

    createdSquad = sq;
    return draft;
  }, opts);
  return createdSquad;
}

function ungroupGmSquad(squadId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !squadId) return false;
  const sq = enc.squads.find(s => s.id === squadId);
  if (!sq) return false;
  transactGmEncounter(opts.label || ("Ungroup " + sq.name), draft => {
    const s = draft.squads.find(x => x.id === squadId);
    for (const c of draft.combatants) {
      if (c.squadId === squadId) {
        c.squadId = null;
        c.squadMemberIndex = null;
        if (c.initiative === null && s && s.initiative !== null) {
          c.initiative = s.initiative;
        }
      }
    }
    draft.squads = draft.squads.filter(x => x.id !== squadId);
    return draft;
  }, opts);
  return true;
}

function createGmWave(spec = {}, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc) return null;
  let createdWave = null;
  const label = opts.label || ("Add wave " + String(spec?.name || "Reinforcement Wave").trim());
  transactGmEncounter(label, draft => {
    const wave = normalizeGmWave(spec);
    while (draft.waves.some(w => w.id === wave.id)) wave.id = _gmNewId("wave");
    draft.waves.push(wave);
    createdWave = wave;
    return draft;
  }, opts);
  return createdWave;
}

function deployGmWave(waveId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !waveId) return false;
  const target = enc.waves.find(w => w.id === waveId);
  if (!target) return false;
  transactGmEncounter(opts.label || ("Deploy " + target.name), draft => {
    const wave = draft.waves.find(w => w.id === waveId);
    if (!wave) return draft;
    if (draft.started && typeof deployGmWaveWithInitiativePure === "function") {
      const res = deployGmWaveWithInitiativePure(draft, waveId, opts);
      return (res && res.ok && res.encounter) ? res.encounter : draft;
    }
    wave.deployed = true;
    wave.deployedAtRound = Math.max(1, draft.round || 1);
    for (const c of draft.combatants) {
      if (c.waveId === waveId) {
        c.staged = false;
        c.hasActedInCombat = false;
      }
    }
    return draft;
  }, opts);
  return true;
}


function _gmNextCopyName(baseName, existingNames) {
  const raw = String(baseName || "Combatant").trim() || "Combatant";
  const taken = new Set((Array.isArray(existingNames) ? existingNames : []).map(n => String(n || "").trim().toLowerCase()));
  const stripped = raw.replace(/\s+#\d+$/, "").trim() || raw;
  let num = 2;
  while (taken.has((stripped + " #" + num).toLowerCase())) {
    num += 1;
  }
  return stripped + " #" + num;
}

function duplicateGmCombatant(combatantId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !combatantId) return null;
  const source = enc.combatants.find(c => c.id === combatantId);
  if (!source) return null;

  let duplicated = null;
  transactGmEncounter(opts.label || ("Duplicate " + source.name), draft => {
    const src = draft.combatants.find(c => c.id === combatantId);
    if (!src) return draft;
    const copy = _gmClone(src);
    copy.id = _gmNewId("cmb");
    copy.name = _gmNextCopyName(src.name, draft.combatants.map(c => c.name));
    copy.squadId = null;
    copy.squadMemberIndex = null;
    copy.acted = false;
    copy.surprised = false;
    copy.ambushing = false;
    copy.hasActedInCombat = false;
    copy.initiativePhaseReactionSpent = false;
    copy.reactionUsed = false;
    copy.turnEconomy = createDefaultGmTurnEconomy(false);
    copy.dashCountThisTurn = 0;
    copy.dashedThisTurn = false;
    copy.disengagedThisTurn = false;
    copy.guardedById = null;
    copy.helpedAgainstTargetId = null;
    copy.helpedNoDisadvantage = false;
    copy.grapplerId = null;
    copy.defeated = false;
    copy.hp = copy.maxHp;
    copy.tempHp = 0;
    copy.legendaryActionsRemaining = copy.legendaryActionsMax;
    copy.rechargeSpent = {};
    copy.conditions = [];
    copy.effects = [];
    if (typeof _gmClearConcentrationOnObject === "function") {
      _gmClearConcentrationOnObject(copy, "", { reason: "prune", skipGmNotify: true });
    } else {
      delete copy.concentration;
    }
    const _resetSessionState = sess => {
      if (!_gmIsPlainObj(sess)) return;
      sess.hp = copy.maxHp;
      sess.temp = 0;
      sess.conditions = [];
      sess.effects = [];
      if (typeof endConcentration === "function") {
        endConcentration(sess, "", { reason: "prune", skipGmNotify: true });
      } else if (typeof _gmClearConcentrationOnObject === "function") {
        _gmClearConcentrationOnObject(sess, "", { reason: "prune", skipGmNotify: true });
      } else {
        delete sess.concentration;
      }
      if (_gmIsPlainObj(sess.statblockState)) {
        sess.statblockState.rechargeSpent = {};
        sess.statblockState.legendaryUsed = 0;
      }
    };
    const isLinkedActor = copy.kind === "linked-pc" || copy.kind === "linked-companion";
    if (isLinkedActor) {
      const resolvedSrc = typeof resolveCombatantActor === "function" ? resolveCombatantActor(src) : null;
      const clonedProfile = resolvedSrc && _gmIsPlainObj(resolvedSrc.profile)
        ? _gmClone(resolvedSrc.profile)
        : (_gmIsPlainObj(copy.detachedActor?.profile) ? _gmClone(copy.detachedActor.profile) : (_gmIsPlainObj(copy.profile) ? _gmClone(copy.profile) : null));
      const clonedSession = resolvedSrc && _gmIsPlainObj(resolvedSrc.session)
        ? _gmClone(resolvedSrc.session)
        : (_gmIsPlainObj(copy.detachedActor?.session) ? _gmClone(copy.detachedActor.session) : (_gmIsPlainObj(copy.session) ? _gmClone(copy.session) : {}));
      if (clonedProfile) clonedProfile.name = copy.name;
      if (_gmIsPlainObj(clonedSession)) {
        if (copy.kind === "linked-companion") clonedSession.name = copy.name;
        _resetSessionState(clonedSession);
      }
      copy.detached = true;
      copy.slotId = null;
      if (copy.kind === "linked-companion") copy.companionId = null;
      copy.detachedActor = { profile: clonedProfile, session: clonedSession };
      delete copy.profile;
      delete copy.session;
    } else if (_gmIsPlainObj(copy.session)) {
      copy.session.hp = copy.maxHp;
      copy.session.temp = 0;
      copy.session.conditions = [];
      copy.session.effects = [];
      if (typeof endConcentration === "function") {
        endConcentration(copy.session, "", { reason: "prune", skipGmNotify: true });
      } else if (typeof _gmClearConcentrationOnObject === "function") {
        _gmClearConcentrationOnObject(copy.session, "", { reason: "prune", skipGmNotify: true });
      } else {
        delete copy.session.concentration;
      }
      if (_gmIsPlainObj(copy.session.statblockState)) {
        copy.session.statblockState.rechargeSpent = {};
      }
    }
    const idx = draft.combatants.findIndex(c => c.id === combatantId);
    draft.combatants.splice(idx + 1, 0, copy);
    duplicated = copy;
    return draft;
  }, opts);

  return duplicated;
}


function setGmSquadCollapsed(squadId, collapsed, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !squadId) return null;
  const target = enc.squads.find(s => s.id === squadId);
  if (!target) return null;
  const nextCollapsed = Boolean(collapsed);
  const label = opts.label || ((nextCollapsed ? "Collapse " : "Expand ") + target.name);
  return transactGmEncounter(label, draft => {
    const sq = draft.squads.find(x => x.id === squadId);
    if (!sq) return draft;
    sq.collapsed = nextCollapsed;
    return draft;
  }, Object.assign({ recordUndo: false }, opts));
}


function assignGmCombatantWave(combatantId, waveId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !combatantId) return null;
  const target = enc.combatants.find(c => c.id === combatantId);
  if (!target) return null;
  const wave = waveId ? enc.waves.find(w => w.id === waveId) : null;
  const label = opts.label || (wave ? ("Stage " + target.name + " in " + wave.name) : ("Unstage " + target.name));
  return transactGmEncounter(label, draft => {
    const c = draft.combatants.find(x => x.id === combatantId);
    if (!c) return draft;
    const w = waveId ? draft.waves.find(x => x.id === waveId) : null;
    c.waveId = w ? w.id : null;
    c.staged = Boolean(w && !w.deployed);
    return draft;
  }, opts);
}

function assignGmSquadWave(squadId, waveId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !squadId) return null;
  const target = enc.squads.find(s => s.id === squadId);
  if (!target) return null;
  const wave = waveId ? enc.waves.find(w => w.id === waveId) : null;
  const label = opts.label || (wave ? ("Stage " + target.name + " in " + wave.name) : ("Unstage " + target.name));
  return transactGmEncounter(label, draft => {
    const sq = draft.squads.find(x => x.id === squadId);
    if (!sq) return draft;
    const w = waveId ? draft.waves.find(x => x.id === waveId) : null;
    sq.waveId = w ? w.id : null;
    for (const c of draft.combatants) {
      if (c.squadId === squadId) {
        c.waveId = w ? w.id : null;
        c.staged = Boolean(w && !w.deployed);
      }
    }
    return draft;
  }, opts);
}

function removeGmWave(waveId, opts = {}) {
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !waveId) return false;
  const target = enc.waves.find(w => w.id === waveId);
  if (!target || target.deployed) return false;
  transactGmEncounter(opts.label || ("Remove " + target.name), draft => {
    draft.waves = draft.waves.filter(w => w.id !== waveId);
    for (const sq of draft.squads) {
      if (sq.waveId === waveId) sq.waveId = null;
    }
    for (const c of draft.combatants) {
      if (c.waveId === waveId) {
        c.waveId = null;
        c.staged = false;
      }
    }
    return draft;
  }, opts);
  return true;
}

function resetGmStore(opts = {}) {
  gmStore = _createEmptyGmStore();
  _gmNotice = "";
  if (opts.persist !== false) {
    saveGmState({ defer: false });
  }
  _notifyGmListeners("reset", null);
  return gmStore;
}

/* ---------- Pass 7.19: Portable Single-File Encounter JSON Export & Import ---------- */

function buildGmEncounterExportFilename(encounter = null) {
  const rawName = String(encounter?.name || "encounter").trim().toLowerCase();
  const slug = rawName
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return "sw5e-encounter-" + (slug || "encounter") + ".json";
}

function _gmLookupAppSlot(slotId) {
  if (!slotId || typeof app !== "object" || !app || !Array.isArray(app.slots)) return null;
  return app.slots.find(s => s && s.id === slotId) || null;
}

function _gmIsCatalogStatblockId(statblockId) {
  if (!statblockId) return false;
  if (typeof SW5E_STATBLOCKS !== "undefined" && SW5E_STATBLOCKS) {
    if (Array.isArray(SW5E_STATBLOCKS)) {
      return SW5E_STATBLOCKS.some(sb => sb && sb.id === statblockId);
    }
    if (typeof SW5E_STATBLOCKS === "object") {
      return Boolean(SW5E_STATBLOCKS[statblockId]);
    }
  }
  return false;
}

function _gmHydrateCombatantForPortableExport(combatant) {
  if (!_gmIsPlainObj(combatant)) return combatant;
  const actor = resolveCombatantActor(combatant);
  const c = _gmClone(combatant);
  const kind = String(c.kind || "statblock").trim().toLowerCase();

  // Ensure custom/homebrew statblocks saved in app.slots are bundled when not already embedded
  if (kind === "statblock" && !c.customStatblock && c.statblockId && !_gmIsCatalogStatblockId(c.statblockId)) {
    const slot = _gmLookupAppSlot(c.statblockId);
    const sb = slot?.character?.profile?.statblock || null;
    if (_gmIsPlainObj(sb)) {
      c.customStatblock = _gmClone(sb);
    }
  }

  // Hydrate fresh portableActor from live resolveCombatantActor() across all 4 combatant kinds
  if (kind === "linked-pc") {
    const liveProfile = _gmIsPlainObj(actor?.profile) ? _gmClone(actor.profile) : null;
    const liveSession = _gmIsPlainObj(actor?.session) ? _gmClone(actor.session) : null;
    c.portableActor = {
      kind: "linked-pc",
      profile: liveProfile,
      session: liveSession,
      detached: Boolean(actor?.detached || c.detached)
    };
    // Mirror onto exported JSON copy for backward compatibility with pre-v744 consumers
    if (liveProfile) c.profile = _gmClone(liveProfile);
    if (liveSession) c.session = _gmClone(liveSession);
  } else if (kind === "linked-companion") {
    const liveProfile = _gmIsPlainObj(actor?.profile) ? _gmClone(actor.profile) : null;
    const liveSession = _gmIsPlainObj(actor?.session) ? _gmClone(actor.session) : null;
    const ownerName = String(actor?.ownerProfile?.name || "").trim() || null;
    c.portableActor = {
      kind: "linked-companion",
      profile: liveProfile,
      session: liveSession,
      ...(ownerName ? { ownerName } : {}),
      detached: Boolean(actor?.detached || c.detached)
    };
    if (liveProfile) c.profile = _gmClone(liveProfile);
    if (liveSession) c.session = _gmClone(liveSession);
  } else if (kind === "placeholder") {
    const livePs = _gmIsPlainObj(actor?.placeholderStats)
      ? _gmClone(actor.placeholderStats)
      : (_gmIsPlainObj(c.placeholderStats) ? _gmClone(c.placeholderStats) : null);
    const liveSession = _gmIsPlainObj(actor?.session)
      ? _gmClone(actor.session)
      : (_gmIsPlainObj(c.session) ? _gmClone(c.session) : null);
    if (livePs) c.placeholderStats = livePs;
    if (liveSession) c.session = liveSession;
    c.portableActor = {
      kind: "placeholder",
      placeholderStats: livePs ? _gmClone(livePs) : null,
      session: liveSession ? _gmClone(liveSession) : null
    };
  } else if (kind === "deployable") {
    const liveDep = _gmIsPlainObj(actor?.deployable)
      ? _gmClone(actor.deployable)
      : (_gmIsPlainObj(c.detachedDeployable) ? _gmClone(c.detachedDeployable) : null);
    if (liveDep) c.detachedDeployable = liveDep;
    c.portableActor = {
      kind: "deployable",
      deployable: liveDep ? _gmClone(liveDep) : null,
      ownerCombatantId: c.ownerCombatantId || null,
      ownerSlotId: c.ownerSlotId || null,
      detached: Boolean(actor?.detached || c.detached)
    };
  } else {
    // statblock (catalog / homebrew)
    const liveProfile = _gmIsPlainObj(actor?.profile) ? _gmClone(actor.profile) : null;
    const liveSession = _gmIsPlainObj(actor?.session)
      ? _gmClone(actor.session)
      : (_gmIsPlainObj(c.session) ? _gmClone(c.session) : null);
    if (liveSession) c.session = liveSession;
    c.portableActor = {
      kind: "statblock",
      profile: liveProfile,
      session: liveSession ? _gmClone(liveSession) : null
    };
  }
  return c;
}

/* ---------- Pass M7p.10c: Encounter Import <-> Character & Statblock Library Interconnect ---------- */

function _gmSlotClassAndLevel(profile, session = null) {
  const normName = _gmNormKey(profile?.name);
  const rawLevel = Number(profile?.level);
  const level = Number.isFinite(rawLevel) && rawLevel > 0 ? Math.trunc(rawLevel) : null;
  let normClass = "";
  let classLabel = "";
  if (Array.isArray(profile?.classes) && profile.classes.length > 0) {
    const names = profile.classes
      .map(c => String(c?.name || c?.className || "").trim())
      .filter(Boolean);
    if (names.length > 0) {
      classLabel = names.join(" / ");
      normClass = names.map(n => _gmNormKey(n)).sort().join("/");
    }
  }
  if (!normClass && profile?.className) {
    classLabel = String(profile.className).trim();
    normClass = _gmNormKey(classLabel);
  }
  const subtitleParts = [];
  if (level !== null) subtitleParts.push("Level " + level);
  if (classLabel) subtitleParts.push(classLabel);
  return {
    normName,
    normClass,
    level,
    classLabel,
    subtitle: subtitleParts.join(" ")
  };
}

function _gmBuildCustomStatblockSlotCharacter(sb, fallbackName = "") {
  if (!_gmIsPlainObj(sb)) return null;
  const sbClone = _gmClone(sb);
  const name = String(sbClone.name || fallbackName || "Custom Statblock").trim() || "Custom Statblock";
  sbClone.name = name;
  const scores = {};
  for (const ab of GM_ABILITY_KEYS) {
    const v = Number(sbClone.scores?.[ab]);
    scores[ab] = Number.isFinite(v) ? Math.max(1, Math.trunc(v)) : 10;
  }
  const maxHp = Math.max(1, _gmNormalizeInt(sbClone.hp?.average ?? sbClone.hp, 10, 1));
  return {
    profile: {
      id: String(sbClone.id || "").trim() || ("sb-" + _gmNewId("slot")),
      name,
      isStatblock: true,
      level: 1,
      maxHP: maxHp,
      hpOverride: maxHp,
      scores,
      baseScores: { ...scores },
      statblock: sbClone
    },
    session: {
      hp: maxHp,
      temp: 0
    }
  };
}

function _gmRegisterSlotsFallback(entries) {
  if (!Array.isArray(entries) || !entries.length) {
    return { createdSlots: [], createdSlotIds: [], idMap: new Map() };
  }
  if (typeof registerLibrarySlotsBatch === "function") {
    return registerLibrarySlotsBatch(entries, { persist: false, render: false });
  }
  if (typeof app !== "object" || !app) {
    return { createdSlots: [], createdSlotIds: [], idMap: new Map() };
  }
  if (!Array.isArray(app.slots)) app.slots = [];
  const existingIds = new Set(app.slots.map(s => s && s.id).filter(Boolean));
  const createdSlots = [];
  const createdSlotIds = [];
  const idMap = new Map();
  const nowIso = new Date().toISOString();

  for (const item of entries) {
    if (!_gmIsPlainObj(item)) continue;
    const ch = _gmIsPlainObj(item.character) ? _gmClone(item.character) : null;
    if (!ch || (!ch.profile && !ch.session)) continue;
    const prefId = String(item.preferredId || "").trim();
    let id = (prefId && !existingIds.has(prefId)) ? prefId : _gmNewId("slot");
    while (existingIds.has(id)) id = _gmNewId("slot");
    existingIds.add(id);
    const name = String(item.name || ch.profile?.name || "Unnamed character").trim() || "Unnamed character";
    const rec = { id, name, updatedAt: nowIso, character: ch };
    app.slots.push(rec);
    createdSlots.push(rec);
    createdSlotIds.push(id);
    if (prefId) idMap.set(prefId, id);
  }
  return { createdSlots, createdSlotIds, idMap };
}

function _gmRollbackSlotsFallback(slotIds) {
  if (!Array.isArray(slotIds) || !slotIds.length) {
    return { removedCount: 0, removedSlotIds: [] };
  }
  if (typeof rollbackRegisteredLibrarySlots === "function") {
    return rollbackRegisteredLibrarySlots(slotIds, { persist: false, render: false });
  }
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) {
    return { removedCount: 0, removedSlotIds: [] };
  }
  const idSet = new Set(slotIds.map(id => String(id || "").trim()).filter(Boolean));
  const removedSlotIds = [];
  for (let i = app.slots.length - 1; i >= 0; i--) {
    const s = app.slots[i];
    if (s && idSet.has(s.id)) {
      removedSlotIds.unshift(s.id);
      app.slots.splice(i, 1);
    }
  }
  return { removedCount: removedSlotIds.length, removedSlotIds };
}

function _gmExtractCombatantPortableData(raw) {
  const pa = _gmIsPlainObj(raw?.portableActor) ? raw.portableActor : null;
  const da = _gmIsPlainObj(raw?.detachedActor) ? raw.detachedActor : null;
  const fbProfile = _gmIsPlainObj(pa?.profile)
    ? pa.profile
    : (_gmIsPlainObj(da?.profile) ? da.profile : (_gmIsPlainObj(raw?.profile) ? raw.profile : null));
  const fbSession = _gmIsPlainObj(pa?.session)
    ? pa.session
    : (_gmIsPlainObj(da?.session) ? da.session : (_gmIsPlainObj(raw?.session) ? raw.session : null));
  return { pa, da, fbProfile, fbSession };
}

function _gmFindMatchingLibrarySlotForPc(profile, combatant, slots) {
  const pcSlots = (Array.isArray(slots) ? slots : [])
    .filter(s => s && _gmIsPlainObj(s.character) && !s.character.profile?.isStatblock);

  const rawSlotId = String(combatant?.slotId || "").trim();
  if (rawSlotId) {
    const exact = pcSlots.find(s => s.id === rawSlotId) || null;
    if (exact) {
      const meta = _gmSlotClassAndLevel(exact.character.profile, exact.character.session);
      return {
        matchType: "exact-slot",
        confidence: "exact",
        slot: exact,
        candidates: [{ slotId: exact.id, name: exact.name || exact.character.profile?.name || "Character", subtitle: meta.subtitle }]
      };
    }
  }

  const incoming = _gmSlotClassAndLevel(profile || { name: combatant?.name });
  if (!incoming.normName) {
    return { matchType: "none", confidence: "none", slot: null, candidates: [] };
  }

  const nameMatches = [];
  for (const s of pcSlots) {
    const sProfile = s.character.profile || {};
    const sm = _gmSlotClassAndLevel(sProfile, s.character.session);
    const slotNormName = sm.normName || _gmNormKey(s.name);
    if (slotNormName !== incoming.normName) continue;
    const classMatch = Boolean(incoming.normClass && sm.normClass && incoming.normClass === sm.normClass);
    const levelMatch = incoming.level !== null && sm.level !== null && incoming.level === sm.level;
    const missingClass = !incoming.normClass || !sm.normClass;
    const missingLevel = incoming.level === null || sm.level === null;
    let rank = 1; // name-only
    let confidence = "low";
    if ((classMatch && levelMatch) || (classMatch && missingLevel) || (levelMatch && missingClass)) {
      rank = 3;
      confidence = classMatch && levelMatch ? "high" : (classMatch ? "name-class" : "name-level");
    } else if (classMatch) {
      rank = 2;
      confidence = "name-class";
    }
    nameMatches.push({
      slot: s,
      rank,
      confidence,
      candidate: {
        slotId: s.id,
        name: s.name || sProfile.name || "Character",
        subtitle: sm.subtitle
      }
    });
  }

  if (!nameMatches.length) {
    return { matchType: "none", confidence: "none", slot: null, candidates: [] };
  }
  nameMatches.sort((a, b) => b.rank - a.rank);
  const best = nameMatches[0];
  const candidates = nameMatches.map(m => m.candidate);
  if (best.rank >= 2) {
    return {
      matchType: "duplicate-match",
      confidence: best.confidence,
      slot: best.slot,
      candidates
    };
  }
  return {
    matchType: "name-only",
    confidence: "low",
    slot: null,
    candidates
  };
}

function _gmFindMatchingLibrarySlotForStatblock(sb, statblockId, slots) {
  const sbSlots = (Array.isArray(slots) ? slots : [])
    .filter(s => s && _gmIsPlainObj(s.character) && s.character.profile?.isStatblock === true && _gmIsPlainObj(s.character.profile.statblock));

  const rawId = String(statblockId || "").trim();
  const sbId = String(sb?.id || "").trim();
  const exact = sbSlots.find(s =>
    (rawId && s.id === rawId) ||
    (sbId && (s.id === sbId || String(s.character.profile.statblock.id || "").trim() === sbId))
  ) || null;
  if (exact) {
    const slotSb = exact.character.profile.statblock;
    return {
      matchType: "exact-slot",
      confidence: "exact",
      slot: exact,
      candidates: [{ slotId: exact.id, name: exact.name || slotSb.name || "Statblock", subtitle: "CR " + (slotSb.cr ?? "0") }]
    };
  }

  const normName = _gmNormKey(sb?.name);
  if (!normName) {
    return { matchType: "none", confidence: "none", slot: null, candidates: [] };
  }
  const inCr = String(sb?.cr ?? "").trim().toLowerCase();
  const nameMatches = [];
  for (const s of sbSlots) {
    const slotSb = s.character.profile.statblock;
    const sName = _gmNormKey(slotSb.name || s.name);
    if (sName !== normName) continue;
    const sCr = String(slotSb.cr ?? "").trim().toLowerCase();
    const crMatch = Boolean(inCr && sCr && inCr === sCr) || (!inCr && !sCr);
    nameMatches.push({
      slot: s,
      rank: crMatch ? 3 : 1,
      confidence: crMatch ? "high" : "low",
      candidate: {
        slotId: s.id,
        name: s.name || slotSb.name || "Statblock",
        subtitle: "CR " + (slotSb.cr ?? "0")
      }
    });
  }
  if (!nameMatches.length) {
    return { matchType: "none", confidence: "none", slot: null, candidates: [] };
  }
  nameMatches.sort((a, b) => b.rank - a.rank);
  const best = nameMatches[0];
  const candidates = nameMatches.map(m => m.candidate);
  if (best.rank >= 2) {
    return {
      matchType: "duplicate-match",
      confidence: best.confidence,
      slot: best.slot,
      candidates
    };
  }
  return {
    matchType: "name-only",
    confidence: "low",
    slot: null,
    candidates
  };
}

function _gmStatblockDedupeKey(c, sb) {
  return String(sb?.id || c?.statblockId || sb?.name || "").trim().toLowerCase();
}

function planGmEncounterLibraryInterconnect(rawEnc, opts = {}) {
  const slots = Array.isArray(opts.slots)
    ? opts.slots
    : ((typeof app === "object" && app && Array.isArray(app.slots)) ? app.slots : []);
  const combatants = Array.isArray(rawEnc?.combatants) ? rawEnc.combatants : [];
  const entries = [];
  const pcEntryByOrigSlotId = new Map();
  const sbEntryByDedupeKey = new Map();

  // Pass 1: linked-pc and custom statblocks
  for (let i = 0; i < combatants.length; i++) {
    const c = combatants[i];
    if (!_gmIsPlainObj(c)) continue;
    const kind = String(c.kind || "statblock").trim().toLowerCase();
    const cId = String(c.id || ("idx_" + i));

    if (kind === "linked-pc") {
      const origSlotId = String(c.slotId || "").trim();
      if (origSlotId && pcEntryByOrigSlotId.has(origSlotId)) {
        pcEntryByOrigSlotId.get(origSlotId).combatantIds.push(cId);
        continue;
      }
      const { fbProfile, fbSession } = _gmExtractCombatantPortableData(c);
      const hasPortableData = Boolean(fbProfile || fbSession);
      const match = _gmFindMatchingLibrarySlotForPc(fbProfile, c, slots);
      const meta = _gmSlotClassAndLevel(fbProfile || { name: c.name }, fbSession);
      let defaultAction = "import-new";
      if (match.matchType === "exact-slot") defaultAction = "link-existing";
      else if (match.matchType === "duplicate-match") defaultAction = "match-existing";
      else if (!hasPortableData) defaultAction = "detached";

      const entry = {
        key: "pc:" + (origSlotId || cId),
        kind: "linked-pc",
        combatantIds: [cId],
        originalSlotId: origSlotId || null,
        name: String(fbProfile?.name || c.name || "Character").trim() || "Character",
        subtitle: meta.subtitle,
        hasPortableData,
        matchType: match.matchType,
        confidence: match.confidence,
        matchedSlotId: match.slot ? match.slot.id : null,
        matchedSlotName: match.slot ? (match.slot.name || match.slot.character?.profile?.name || "Character") : null,
        candidates: match.candidates,
        defaultAction
      };
      entries.push(entry);
      if (origSlotId) pcEntryByOrigSlotId.set(origSlotId, entry);
    } else if (kind === "statblock") {
      const pa = _gmIsPlainObj(c.portableActor) ? c.portableActor : null;
      const sb = _gmIsPlainObj(c.customStatblock)
        ? c.customStatblock
        : (_gmIsPlainObj(pa?.profile?.statblock) && (!c.statblockId || !_gmIsCatalogStatblockId(c.statblockId))
            ? pa.profile.statblock
            : null);
      if (!sb || (c.statblockId && _gmIsCatalogStatblockId(c.statblockId) && !c.customStatblock)) continue;
      const dedupeKey = _gmStatblockDedupeKey(c, sb);
      if (!dedupeKey) continue;
      if (sbEntryByDedupeKey.has(dedupeKey)) {
        sbEntryByDedupeKey.get(dedupeKey).combatantIds.push(cId);
        continue;
      }
      const match = _gmFindMatchingLibrarySlotForStatblock(sb, c.statblockId, slots);
      let defaultAction = "import-new";
      if (match.matchType === "exact-slot") defaultAction = "link-existing";
      else if (match.matchType === "duplicate-match") defaultAction = "match-existing";

      const entry = {
        key: "statblock:" + dedupeKey,
        kind: "statblock",
        dedupeKey,
        combatantIds: [cId],
        originalStatblockId: String(c.statblockId || sb.id || "").trim() || null,
        name: String(sb.name || c.name || "Custom Statblock").trim() || "Custom Statblock",
        subtitle: "CR " + (sb.cr ?? "0"),
        cr: sb.cr ?? "",
        hasPortableData: true,
        matchType: match.matchType,
        confidence: match.confidence,
        matchedSlotId: match.slot ? match.slot.id : null,
        matchedSlotName: match.slot ? (match.slot.name || match.slot.character?.profile?.statblock?.name || "Statblock") : null,
        candidates: match.candidates,
        defaultAction
      };
      entries.push(entry);
      sbEntryByDedupeKey.set(dedupeKey, entry);
    }
  }

  // Pass 2: linked-companion entries (resolved via owner PC)
  for (let i = 0; i < combatants.length; i++) {
    const c = combatants[i];
    if (!_gmIsPlainObj(c)) continue;
    if (String(c.kind || "").trim().toLowerCase() !== "linked-companion") continue;
    const cId = String(c.id || ("idx_" + i));
    const ownerSlotId = String(c.slotId || "").trim();
    const ownerPcEntry = ownerSlotId ? (pcEntryByOrigSlotId.get(ownerSlotId) || null) : null;
    const existingOwnerSlot = ownerSlotId
      ? (slots.find(s => s && s.id === ownerSlotId && _gmIsPlainObj(s.character)) || null)
      : null;
    const { fbProfile, fbSession } = _gmExtractCombatantPortableData(c);
    const hasOwner = Boolean((ownerPcEntry && ownerPcEntry.defaultAction !== "detached") || existingOwnerSlot);
    entries.push({
      key: "companion:" + (ownerSlotId || "orphan") + ":" + String(c.companionId || cId),
      kind: "linked-companion",
      combatantIds: [cId],
      ownerSlotId: ownerSlotId || null,
      ownerEntryKey: ownerPcEntry ? ownerPcEntry.key : null,
      companionId: String(c.companionId || "").trim() || null,
      name: String(fbProfile?.name || c.name || "Companion").trim() || "Companion",
      subtitle: ownerPcEntry ? ("Companion of " + ownerPcEntry.name) : (existingOwnerSlot ? ("Companion of " + (existingOwnerSlot.name || "PC")) : "Detached companion"),
      hasPortableData: Boolean(fbProfile || fbSession),
      matchType: existingOwnerSlot ? "exact-slot" : (ownerPcEntry ? ownerPcEntry.matchType : "none"),
      confidence: existingOwnerSlot ? "exact" : (ownerPcEntry ? ownerPcEntry.confidence : "none"),
      matchedSlotId: existingOwnerSlot ? existingOwnerSlot.id : (ownerPcEntry ? ownerPcEntry.matchedSlotId : null),
      matchedSlotName: existingOwnerSlot ? existingOwnerSlot.name : (ownerPcEntry ? ownerPcEntry.matchedSlotName : null),
      candidates: [],
      defaultAction: hasOwner ? "link-owner" : "detached"
    });
  }

  let linkExistingCount = 0;
  let matchExistingCount = 0;
  let importNewCount = 0;
  let detachedCount = 0;
  for (const e of entries) {
    if (e.kind === "linked-companion") {
      if (e.defaultAction === "detached") detachedCount += 1;
      continue;
    }
    if (e.defaultAction === "link-existing") linkExistingCount += 1;
    else if (e.defaultAction === "match-existing") matchExistingCount += 1;
    else if (e.defaultAction === "import-new") importNewCount += 1;
    else detachedCount += 1;
  }

  return {
    entries,
    summary: {
      linkExistingCount,
      matchExistingCount,
      importNewCount,
      detachedCount,
      totalCount: entries.length
    }
  };
}

function _gmReconcileImportedCombatant(raw, opts = {}) {
  if (!_gmIsPlainObj(raw)) return raw;
  const slots = Array.isArray(opts.slots)
    ? opts.slots
    : ((typeof app === "object" && app && Array.isArray(app.slots)) ? app.slots : []);
  const slotIdMap = opts.slotIdMap instanceof Map ? opts.slotIdMap : null;
  const combatantSlotIdMap = opts.combatantSlotIdMap instanceof Map ? opts.combatantSlotIdMap : null;
  const companionIdMap = opts.companionIdMap instanceof Map ? opts.companionIdMap : null;
  const forceLink = opts.forceLink === true;

  const origSlotId = typeof raw.slotId === "string" ? raw.slotId : "";
  const origCompId = typeof raw.companionId === "string" ? raw.companionId : "";
  if (combatantSlotIdMap && typeof raw.id === "string" && combatantSlotIdMap.has(raw.id)) {
    const mapped = combatantSlotIdMap.get(raw.id);
    if (raw.kind === "statblock") raw.statblockId = mapped;
    else raw.slotId = mapped;
  } else if (slotIdMap && slotIdMap.size) {
    if (typeof raw.slotId === "string" && slotIdMap.has(raw.slotId)) {
      raw.slotId = slotIdMap.get(raw.slotId);
    }
    if (raw.kind === "statblock" && typeof raw.statblockId === "string" && slotIdMap.has(raw.statblockId)) {
      raw.statblockId = slotIdMap.get(raw.statblockId);
    }
  }
  if (companionIdMap && raw.kind === "linked-companion") {
    const compKey = origSlotId + ":" + origCompId;
    if (companionIdMap.has(compKey)) {
      raw.companionId = companionIdMap.get(compKey);
    }
  }

  const kind = String(raw.kind || "statblock").trim().toLowerCase();
  const { pa, da, fbProfile, fbSession } = _gmExtractCombatantPortableData(raw);

  if (kind === "linked-pc") {
    const slot = raw.slotId
      ? (slots.find(s => s && s.id === raw.slotId && _gmIsPlainObj(s.character) && !s.character.profile?.isStatblock) || null)
      : null;
    if (slot && (!raw.detached || forceLink)) {
      delete raw.portableActor;
      delete raw.profile;
      delete raw.session;
      delete raw.detached;
      delete raw.detachedActor;
    } else {
      raw.detached = true;
      if (fbProfile || fbSession) {
        const dSession = fbSession ? _gmNormalizeActorSession(_gmClone(fbSession)) : null;
        if (dSession && _gmHasLegacyShadowFields(raw)) {
          _gmMigrateLegacyShadowFieldsToSession(raw, dSession);
        }
        raw.detachedActor = {
          profile: fbProfile ? _gmClone(fbProfile) : null,
          session: dSession
        };
      }
      delete raw.portableActor;
      delete raw.profile;
      delete raw.session;
    }
    return raw;
  }

  if (kind === "linked-companion") {
    const slot = raw.slotId
      ? (slots.find(s => s && s.id === raw.slotId && _gmIsPlainObj(s.character)) || null)
      : null;
    const comps = Array.isArray(slot?.character?.session?.companions) ? slot.character.session.companions : [];
    const comp = raw.companionId ? (comps.find(x => x && x.id === raw.companionId) || null) : null;
    if (comp && (!raw.detached || forceLink)) {
      delete raw.portableActor;
      delete raw.profile;
      delete raw.session;
      delete raw.detached;
      delete raw.detachedActor;
    } else {
      raw.detached = true;
      if (fbProfile || fbSession) {
        let dSession = null;
        if (fbSession) {
          dSession = typeof normalizeCompanionSession === "function"
            ? normalizeCompanionSession(_gmClone(fbSession))
            : _gmNormalizeActorSession(_gmClone(fbSession));
          if (_gmHasLegacyShadowFields(raw)) {
            _gmMigrateLegacyShadowFieldsToSession(raw, dSession);
          }
        }
        const dProfile = fbProfile
          ? _gmClone(fbProfile)
          : (dSession && typeof buildCompanionActorProfile === "function" ? buildCompanionActorProfile(dSession, null, null) : null);
        raw.detachedActor = {
          profile: dProfile,
          session: dSession
        };
      }
      delete raw.portableActor;
      delete raw.profile;
      delete raw.session;
    }
    return raw;
  }

  if (kind === "placeholder") {
    if (pa) {
      if (!_gmIsPlainObj(raw.placeholderStats) && _gmIsPlainObj(pa.placeholderStats)) {
        raw.placeholderStats = _gmClone(pa.placeholderStats);
      }
      if (!_gmIsPlainObj(raw.session) && _gmIsPlainObj(pa.session)) {
        raw.session = _gmClone(pa.session);
      }
    }
    delete raw.portableActor;
    return raw;
  }

  if (kind === "deployable") {
    if (pa) {
      if (!_gmIsPlainObj(raw.detachedDeployable) && _gmIsPlainObj(pa.deployable)) {
        raw.detachedDeployable = typeof normalizeDeployableRuntimeEntry === "function"
          ? normalizeDeployableRuntimeEntry(_gmClone(pa.deployable), 0)
          : _gmClone(pa.deployable);
      }
      if (!raw.ownerCombatantId && pa.ownerCombatantId) {
        raw.ownerCombatantId = String(pa.ownerCombatantId).trim();
      }
      if (!raw.ownerSlotId && pa.ownerSlotId) {
        raw.ownerSlotId = String(pa.ownerSlotId).trim();
      }
      if (!raw.initiativeTrigger && _gmIsPlainObj(pa.deployable?.initiativeTrigger)) {
        raw.initiativeTrigger = _gmClone(pa.deployable.initiativeTrigger);
      }
    }
    if (!raw.initiativeTrigger && _gmIsPlainObj(raw.detachedDeployable?.initiativeTrigger)) {
      raw.initiativeTrigger = _gmClone(raw.detachedDeployable.initiativeTrigger);
    }
    delete raw.portableActor;
    return raw;
  }

  // statblock
  if (pa) {
    if (!_gmIsPlainObj(raw.session) && _gmIsPlainObj(pa.session)) {
      raw.session = _gmClone(pa.session);
    }
    if (!raw.customStatblock && _gmIsPlainObj(pa.profile?.statblock) && (!raw.statblockId || !_gmIsCatalogStatblockId(raw.statblockId))) {
      raw.customStatblock = _gmClone(pa.profile.statblock);
    }
  }
  // When linked to a live custom statblock slot in app.slots, drop redundant inline customStatblock copy for single-backing-object parity
  if (forceLink && raw.statblockId && !_gmIsCatalogStatblockId(raw.statblockId)) {
    const sbSlot = slots.find(s => s && s.id === raw.statblockId && s.character?.profile?.isStatblock === true && _gmIsPlainObj(s.character.profile.statblock)) || null;
    if (sbSlot) {
      delete raw.customStatblock;
    }
  }
  delete raw.portableActor;
  return raw;
}

function _gmReconcileImportedEncounter(rawEnc, opts = {}) {
  if (!_gmIsPlainObj(rawEnc)) return rawEnc;
  if (Array.isArray(rawEnc.combatants)) {
    for (const c of rawEnc.combatants) {
      _gmReconcileImportedCombatant(c, opts);
    }
  }
  return rawEnc;
}

function _gmCollectBundledStatblocks(encounter) {
  const seen = new Map();
  const combatants = Array.isArray(encounter?.combatants) ? encounter.combatants : [];
  for (const c of combatants) {
    if (!_gmIsPlainObj(c?.customStatblock)) continue;
    const sb = c.customStatblock;
    const key = String(sb.id || c.statblockId || sb.name || "").trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.set(key, _gmClone(sb));
  }
  return Array.from(seen.values());
}

function exportGmEncounterObject(encounterId = null) {
  const enc = _resolveTargetEncounter(encounterId);
  if (!enc) return null;
  const cloned = normalizeGmEncounter(_gmClone(enc));
  cloned.combatants = cloned.combatants.map(_gmHydrateCombatantForPortableExport);
  const bundledStatblocks = _gmCollectBundledStatblocks(cloned);
  return {
    format: GM_ENCOUNTER_EXPORT_FORMAT,
    schema: GM_ENCOUNTER_EXPORT_SCHEMA,
    appVersion: typeof SW5E_APP_VERSION === "string" ? SW5E_APP_VERSION : "",
    exportedAt: new Date().toISOString(),
    encounter: cloned,
    bundledStatblocks
  };
}

function exportGmEncounterJSON(encounterId = null, opts = {}) {
  const payload = exportGmEncounterObject(encounterId);
  if (!payload) return null;
  return JSON.stringify(payload, null, opts.pretty === false ? 0 : 2);
}

function _gmSummarizeEncounterForImport(enc, payload = null, libraryPlan = null) {
  const combatants = Array.isArray(enc?.combatants) ? enc.combatants : [];
  const activeCombatantCount = combatants.filter(c => !c.defeated && !c.staged).length;
  const stagedCombatantCount = combatants.filter(c => c.staged).length;
  const defeatedCombatantCount = combatants.filter(c => c.defeated).length;
  const customStatblockCount = Math.max(
    _gmCollectBundledStatblocks(enc).length,
    Array.isArray(payload?.bundledStatblocks) ? payload.bundledStatblocks.length : 0
  );
  let activeEffectsCount = 0;
  for (const c of combatants) {
    const actor = resolveCombatantActor(c);
    const sessEffects = Array.isArray(actor?.session?.effects) ? actor.session.effects : null;
    if (sessEffects && sessEffects.length > 0) {
      activeEffectsCount += sessEffects.length;
    } else {
      if (Array.isArray(c.conditions)) activeEffectsCount += c.conditions.length;
      if (Array.isArray(c.effects)) activeEffectsCount += c.effects.length;
    }
  }
  const summary = {
    name: enc.name,
    round: enc.round,
    started: Boolean(enc.started),
    combatantCount: combatants.length,
    activeCombatantCount,
    stagedCombatantCount,
    defeatedCombatantCount,
    squadCount: Array.isArray(enc.squads) ? enc.squads.length : 0,
    waveCount: Array.isArray(enc.waves) ? enc.waves.length : 0,
    customStatblockCount,
    activeEffectsCount,
    appVersion: String(payload?.appVersion || "").trim(),
    exportedAt: String(payload?.exportedAt || "").trim()
  };
  if (libraryPlan && _gmIsPlainObj(libraryPlan.summary)) {
    summary.libraryInterconnect = _gmClone(libraryPlan.summary);
  }
  return summary;
}

function _gmAttachBundledStatblocksToRawEncounter(rawEnc, payload) {
  const bundledById = new Map();
  if (Array.isArray(payload?.bundledStatblocks)) {
    for (const sb of payload.bundledStatblocks) {
      if (!_gmIsPlainObj(sb)) continue;
      const key = String(sb.id || "").trim();
      if (key) bundledById.set(key, sb);
    }
  }
  if (Array.isArray(rawEnc?.combatants)) {
    for (const c of rawEnc.combatants) {
      if (_gmIsPlainObj(c) && c.kind === "statblock" && !c.customStatblock && c.statblockId && bundledById.has(String(c.statblockId))) {
        c.customStatblock = _gmClone(bundledById.get(String(c.statblockId)));
      }
    }
  }
  return rawEnc;
}

function parseGmEncounterImport(raw) {
  if (raw === null || raw === undefined || raw === "") {
    return { ok: false, error: "Provide an SW5e encounter JSON file or paste JSON content." };
  }
  let parsed = raw;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: false, error: "Provide an SW5e encounter JSON file or paste JSON content." };
    }
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return { ok: false, error: "Invalid JSON syntax. Check that the entire encounter JSON file was copied or selected." };
    }
  }
  if (!_gmIsPlainObj(parsed)) {
    return { ok: false, error: "Encounter import must be a JSON object." };
  }

  // Friendly format mismatch diagnostics
  if (parsed.format === "sw5e-character-viewer-library") {
    return { ok: false, error: "This is a Full Library backup file, not a single GM Encounter export." };
  }
  if (parsed.format === "sw5e-character-viewer-backup" || parsed.format === "sw5e-character-viewer" || (_gmIsPlainObj(parsed.profile) && _gmIsPlainObj(parsed.session)) || (_gmIsPlainObj(parsed.character?.profile) && _gmIsPlainObj(parsed.character?.session))) {
    return { ok: false, error: "This is a Player Character backup file, not a GM Encounter export. Use Import character instead." };
  }
  if (typeof parsed.builderVersion === "string" && Array.isArray(parsed.classes)) {
    return { ok: false, error: "This is an SW5e website character export, not a GM Encounter export. Use Import character instead." };
  }
  if (parsed.format !== GM_ENCOUNTER_EXPORT_FORMAT) {
    return { ok: false, error: "Unrecognized file format. Expected an SW5e GM Encounter JSON export." };
  }
  const schemaNum = Number(parsed.schema);
  if (!Number.isInteger(schemaNum) || schemaNum < 1) {
    return { ok: false, error: "Encounter export is missing a valid schema version." };
  }
  if (schemaNum > GM_ENCOUNTER_EXPORT_SCHEMA) {
    return { ok: false, error: "This encounter file uses a newer schema version (" + schemaNum + ") than this app supports." };
  }
  if (!_gmIsPlainObj(parsed.encounter)) {
    return { ok: false, error: "Encounter export is missing its encounter data object." };
  }

  const rawEnc = _gmAttachBundledStatblocksToRawEncounter(_gmClone(parsed.encounter), parsed);
  const libraryPlan = planGmEncounterLibraryInterconnect(rawEnc);
  _gmReconcileImportedEncounter(rawEnc, { registerInLibrary: false });
  const normalized = normalizeGmEncounter(rawEnc);
  const summary = _gmSummarizeEncounterForImport(normalized, parsed, libraryPlan);
  return {
    ok: true,
    payload: parsed,
    encounter: normalized,
    summary,
    libraryPlan
  };
}

function _remapGmEncounterIds(encounter, opts = {}) {
  const src = normalizeGmEncounter(_gmClone(encounter));
  const waveIdMap = new Map();
  const squadIdMap = new Map();
  const combatantIdMap = new Map();

  for (const w of src.waves) {
    const freshId = _gmNewId("wave");
    waveIdMap.set(w.id, freshId);
    w.id = freshId;
  }
  for (const sq of src.squads) {
    const freshId = _gmNewId("sq");
    squadIdMap.set(sq.id, freshId);
    sq.id = freshId;
    if (sq.waveId) sq.waveId = waveIdMap.get(sq.waveId) || null;
  }
  for (const c of src.combatants) {
    const freshId = _gmNewId("cmb");
    combatantIdMap.set(c.id, freshId);
    c.id = freshId;
    if (c.waveId) c.waveId = waveIdMap.get(c.waveId) || null;
    if (c.squadId) c.squadId = squadIdMap.get(c.squadId) || null;
  }

  function _remapSessionEffectsCombatantIds(sessObj) {
    if (!_gmIsPlainObj(sessObj) || !Array.isArray(sessObj.effects)) return;
    for (const eff of sessObj.effects) {
      if (!eff || typeof eff !== "object") continue;
      if (eff.casterCombatantId) {
        eff.casterCombatantId = combatantIdMap.get(eff.casterCombatantId) || null;
      }
      if (Array.isArray(eff.targetCombatantIds) && eff.targetCombatantIds.length) {
        eff.targetCombatantIds = eff.targetCombatantIds
          .map(tid => combatantIdMap.get(tid))
          .filter(Boolean);
      }
    }
  }

  const createdSlotIdSet = new Set(Array.isArray(opts.createdSlotIds) ? opts.createdSlotIds : []);

  // Second pass: remap cross-actor references inside conditions and effects
  for (const c of src.combatants) {
    if (Array.isArray(c.conditions)) {
      for (const cond of c.conditions) {
        cond.id = _gmNewId("cond");
        if (cond.casterCombatantId) {
          cond.casterCombatantId = combatantIdMap.get(cond.casterCombatantId) || null;
        }
      }
    }
    if (Array.isArray(c.effects)) {
      for (const eff of c.effects) {
        eff.id = _gmNewId("eff");
        if (eff.casterCombatantId) {
          eff.casterCombatantId = combatantIdMap.get(eff.casterCombatantId) || null;
        }
        if (Array.isArray(eff.targetCombatantIds) && eff.targetCombatantIds.length) {
          eff.targetCombatantIds = eff.targetCombatantIds
            .map(tid => combatantIdMap.get(tid))
            .filter(Boolean);
        }
      }
    }
    _remapSessionEffectsCombatantIds(c.session);
    _remapSessionEffectsCombatantIds(c.detachedActor?.session);
    // Remap cross-actor IDs inside newly-registered live library slot sessions (PC & companions)
    if (!c.detached && c.slotId && createdSlotIdSet.has(c.slotId)) {
      const actor = resolveCombatantActor(c);
      if (actor?.session) _remapSessionEffectsCombatantIds(actor.session);
    }
    if (Array.isArray(c.inAuraSourceIds) && c.inAuraSourceIds.length) {
      c.inAuraSourceIds = c.inAuraSourceIds.map(sid => combatantIdMap.get(sid)).filter(Boolean);
    }
    if (_gmIsPlainObj(c.inAuraOverrides)) {
      const remappedOverrides = {};
      for (const [k, v] of Object.entries(c.inAuraOverrides)) {
        const mappedKey = combatantIdMap.get(k) || k;
        remappedOverrides[mappedKey] = Boolean(v);
      }
      c.inAuraOverrides = remappedOverrides;
    }
  }

  if (src.inspectingCombatantId) {
    src.inspectingCombatantId = combatantIdMap.get(src.inspectingCombatantId) || null;
  }
  if (src.activeTurnKey) {
    if (src.activeTurnKey.startsWith("combatant:")) {
      const mapped = combatantIdMap.get(src.activeTurnKey.slice("combatant:".length));
      src.activeTurnKey = mapped ? ("combatant:" + mapped) : null;
    } else if (src.activeTurnKey.startsWith("squad:")) {
      const mapped = squadIdMap.get(src.activeTurnKey.slice("squad:".length));
      src.activeTurnKey = mapped ? ("squad:" + mapped) : null;
    } else if (src.activeTurnKey.startsWith("lair:")) {
      const mapped = combatantIdMap.get(src.activeTurnKey.slice("lair:".length));
      src.activeTurnKey = mapped ? ("lair:" + mapped) : null;
    }
  }

  if (opts.preserveEncounterId && opts.targetEncounterId) {
    src.id = String(opts.targetEncounterId);
  } else {
    src.id = _gmNewId("enc");
  }
  const nowIso = new Date().toISOString();
  if (!opts.preserveEncounterId) src.createdAt = nowIso;
  src.updatedAt = nowIso;
  return normalizeGmEncounter(src);
}

function _gmDedupeImportedEncounterName(baseName, existingEncounters) {
  const clean = String(baseName || "Imported Encounter").trim() || "Imported Encounter";
  const taken = new Set((Array.isArray(existingEncounters) ? existingEncounters : []).map(e => String(e?.name || "").trim().toLowerCase()));
  if (!taken.has(clean.toLowerCase())) return clean;
  const firstCandidate = clean + " (Imported)";
  if (!taken.has(firstCandidate.toLowerCase())) return firstCandidate;
  let n = 2;
  while (taken.has((clean + " (Imported " + n + ")").toLowerCase())) {
    n += 1;
  }
  return clean + " (Imported " + n + ")";
}

function _gmResolveLibraryDecision(entry, opts = {}) {
  const decisions = _gmIsPlainObj(opts.libraryDecisions) ? opts.libraryDecisions : null;
  const rawDec = decisions ? decisions[entry.key] : undefined;
  let action = entry.defaultAction;
  let targetSlotId = entry.matchedSlotId || null;

  if (typeof rawDec === "string" && rawDec.trim()) {
    action = rawDec.trim().toLowerCase();
  } else if (_gmIsPlainObj(rawDec)) {
    if (typeof rawDec.action === "string" && rawDec.action.trim()) {
      action = rawDec.action.trim().toLowerCase();
    }
    if (typeof rawDec.targetSlotId === "string" && rawDec.targetSlotId.trim()) {
      targetSlotId = rawDec.targetSlotId.trim();
    }
  } else if (entry.matchType === "duplicate-match" && typeof opts.duplicatePolicy === "string") {
    const pol = opts.duplicatePolicy.trim().toLowerCase();
    if (pol === "import-new" || pol === "match-existing") {
      action = pol;
    }
  }

  if ((action === "link-existing" || action === "match-existing") && !targetSlotId) {
    targetSlotId = entry.candidates?.[0]?.slotId || null;
  }
  if ((action === "link-existing" || action === "match-existing") && !targetSlotId) {
    action = entry.hasPortableData ? "import-new" : "detached";
  }
  if (action === "import-new" && !entry.hasPortableData) {
    action = "detached";
  }
  return { action, targetSlotId };
}

function _gmExecuteEncounterLibraryInterconnect(rawEnc, opts = {}) {
  const plan = planGmEncounterLibraryInterconnect(rawEnc);
  const combatants = Array.isArray(rawEnc?.combatants) ? rawEnc.combatants : [];
  const slotIdMap = new Map();
  const combatantSlotIdMap = new Map();
  const companionIdMap = new Map();
  const createdSlotIds = [];
  const linkedSlotIds = [];
  const matchedSlotIds = [];
  const detachedCombatantIds = [];
  const preMutatedSlotSnapshots = {};
  const batchEntries = [];
  const batchMeta = [];

  // Map combatants by id or synthetic idx key
  const combatantByKey = new Map();
  for (let i = 0; i < combatants.length; i++) {
    const c = combatants[i];
    if (!_gmIsPlainObj(c)) continue;
    const cKey = String(c.id || ("idx_" + i));
    combatantByKey.set(cKey, c);
  }

  // Group linked-companion combatants by their original ownerSlotId
  const companionsByOrigOwnerSlot = new Map();
  for (const c of combatants) {
    if (_gmIsPlainObj(c) && String(c.kind || "").trim().toLowerCase() === "linked-companion") {
      const ownerKey = String(c.slotId || "").trim();
      if (!ownerKey) continue;
      if (!companionsByOrigOwnerSlot.has(ownerKey)) companionsByOrigOwnerSlot.set(ownerKey, []);
      companionsByOrigOwnerSlot.get(ownerKey).push(c);
    }
  }

  const resolvedEntryActions = new Map();

  // Pass 1: Resolve PC & Custom Statblock decisions and stage batch slot creations
  for (const entry of plan.entries) {
    if (entry.kind === "linked-companion") continue;
    const { action, targetSlotId } = _gmResolveLibraryDecision(entry, opts);
    resolvedEntryActions.set(entry.key, { action, targetSlotId });

    if (action === "link-existing" || action === "match-existing") {
      if (entry.kind === "linked-pc") {
        if (entry.originalSlotId) slotIdMap.set(entry.originalSlotId, targetSlotId);
        for (const cId of entry.combatantIds) {
          const c = combatantByKey.get(cId);
          if (c) {
            c.slotId = targetSlotId;
            delete c.detached;
          }
          combatantSlotIdMap.set(cId, targetSlotId);
        }
      } else if (entry.kind === "statblock") {
        if (entry.originalStatblockId) slotIdMap.set(entry.originalStatblockId, targetSlotId);
        for (const cId of entry.combatantIds) {
          const c = combatantByKey.get(cId);
          if (c) c.statblockId = targetSlotId;
          combatantSlotIdMap.set(cId, targetSlotId);
        }
      }
      if (action === "match-existing") matchedSlotIds.push(targetSlotId);
      else linkedSlotIds.push(targetSlotId);
    } else if (action === "import-new") {
      const repCombatant = combatantByKey.get(entry.combatantIds[0]);
      if (!repCombatant) continue;

      if (entry.kind === "linked-pc") {
        const { fbProfile, fbSession } = _gmExtractCombatantPortableData(repCombatant);
        const pcProfile = fbProfile ? _gmClone(fbProfile) : { id: _gmNewId("pc"), name: entry.name, isStatblock: false };
        _gmApplyPartialProfileHpFallback(pcProfile, repCombatant.maxHp);
        const pcSession = fbSession ? _gmNormalizeActorSession(_gmClone(fbSession)) : _gmNormalizeActorSession({});
        if (_gmHasLegacyShadowFields(repCombatant)) {
          _gmMigrateLegacyShadowFieldsToSession(repCombatant, pcSession);
        }
        // Ensure any linked-companion combatants for this PC are present in pcSession.companions[]
        if (entry.originalSlotId && companionsByOrigOwnerSlot.has(entry.originalSlotId)) {
          if (!Array.isArray(pcSession.companions)) pcSession.companions = [];
          for (const compCmb of companionsByOrigOwnerSlot.get(entry.originalSlotId)) {
            const compId = String(compCmb.companionId || "").trim();
            const existingComp = compId ? pcSession.companions.find(x => x && x.id === compId) : null;
            if (!existingComp) {
              const { fbSession: compSess } = _gmExtractCombatantPortableData(compCmb);
              if (compSess) {
                const clonedComp = typeof normalizeCompanionSession === "function"
                  ? normalizeCompanionSession(_gmClone(compSess))
                  : _gmNormalizeActorSession(_gmClone(compSess));
                if (compId) clonedComp.id = compId;
                pcSession.companions.push(clonedComp);
              }
            }
          }
        }
        batchEntries.push({
          character: { profile: pcProfile, session: pcSession },
          preferredId: entry.originalSlotId || "",
          name: String(pcProfile.name || entry.name || "Character").trim()
        });
        batchMeta.push({ entry, kind: "linked-pc" });
      } else if (entry.kind === "statblock") {
        const pa = _gmIsPlainObj(repCombatant.portableActor) ? repCombatant.portableActor : null;
        const sb = _gmIsPlainObj(repCombatant.customStatblock)
          ? repCombatant.customStatblock
          : (_gmIsPlainObj(pa?.profile?.statblock) ? pa.profile.statblock : null);
        const sbChar = _gmBuildCustomStatblockSlotCharacter(sb, entry.name);
        if (!sbChar) continue;
        batchEntries.push({
          character: sbChar,
          preferredId: entry.originalStatblockId || "",
          name: sbChar.profile.name
        });
        batchMeta.push({ entry, kind: "statblock" });
      }
    } else {
      for (const cId of entry.combatantIds) {
        const c = combatantByKey.get(cId);
        if (c) c.detached = true;
        detachedCombatantIds.push(cId);
      }
    }
  }

  // Register batch atomically
  if (batchEntries.length > 0) {
    const batchRes = _gmRegisterSlotsFallback(batchEntries);
    for (let i = 0; i < batchRes.createdSlots.length; i++) {
      const rec = batchRes.createdSlots[i];
      const meta = batchMeta[i];
      if (!rec || !meta) continue;
      createdSlotIds.push(rec.id);
      const entry = meta.entry;
      resolvedEntryActions.set(entry.key, { action: "import-new", targetSlotId: rec.id });
      if (meta.kind === "linked-pc") {
        if (entry.originalSlotId) slotIdMap.set(entry.originalSlotId, rec.id);
        for (const cId of entry.combatantIds) {
          const c = combatantByKey.get(cId);
          if (c) {
            c.slotId = rec.id;
            delete c.detached;
          }
          combatantSlotIdMap.set(cId, rec.id);
        }
      } else if (meta.kind === "statblock") {
        if (entry.originalStatblockId) slotIdMap.set(entry.originalStatblockId, rec.id);
        for (const cId of entry.combatantIds) {
          const c = combatantByKey.get(cId);
          if (c) c.statblockId = rec.id;
          combatantSlotIdMap.set(cId, rec.id);
        }
      }
    }
  }

  // Pass 2: Resolve linked-companion combatants against their owner PC slot
  for (const entry of plan.entries) {
    if (entry.kind !== "linked-companion") continue;
    const cId = entry.combatantIds[0];
    const compCmb = combatantByKey.get(cId);
    if (!compCmb) continue;

    let resolvedOwnerSlotId = null;
    if (entry.ownerEntryKey && resolvedEntryActions.has(entry.ownerEntryKey)) {
      const ownerRes = resolvedEntryActions.get(entry.ownerEntryKey);
      if (ownerRes.action !== "detached" && ownerRes.targetSlotId) {
        resolvedOwnerSlotId = ownerRes.targetSlotId;
      }
    } else if (entry.ownerSlotId) {
      resolvedOwnerSlotId = slotIdMap.get(entry.ownerSlotId) || entry.ownerSlotId;
    }

    const ownerSlot = resolvedOwnerSlotId ? _gmLookupAppSlot(resolvedOwnerSlotId) : null;
    if (!ownerSlot || !_gmIsPlainObj(ownerSlot.character)) {
      compCmb.detached = true;
      detachedCombatantIds.push(cId);
      continue;
    }

    if (!_gmIsPlainObj(ownerSlot.character.session)) {
      ownerSlot.character.session = _gmNormalizeActorSession({});
    }
    if (!Array.isArray(ownerSlot.character.session.companions)) {
      ownerSlot.character.session.companions = [];
    }
    const comps = ownerSlot.character.session.companions;
    const origCompId = String(compCmb.companionId || "").trim();
    let matchedComp = origCompId ? (comps.find(x => x && x.id === origCompId) || null) : null;

    if (!matchedComp) {
      const normCompName = _gmNormKey(entry.name || compCmb.name);
      if (normCompName) {
        matchedComp = comps.find(x => x && _gmNormKey(x.name) === normCompName) || null;
      }
    }

    if (matchedComp) {
      compCmb.slotId = ownerSlot.id;
      compCmb.companionId = matchedComp.id;
      delete compCmb.detached;
      if (origCompId && matchedComp.id !== origCompId) {
        companionIdMap.set(String(entry.ownerSlotId || "") + ":" + origCompId, matchedComp.id);
      }
    } else {
      // Attach imported companion to matched existing PC slot (capturing pre-snapshot for Undo!)
      const { fbSession: compSess } = _gmExtractCombatantPortableData(compCmb);
      if (compSess) {
        if (!createdSlotIds.includes(ownerSlot.id) && !preMutatedSlotSnapshots[ownerSlot.id]) {
          preMutatedSlotSnapshots[ownerSlot.id] = {
            slotId: ownerSlot.id,
            session: _gmClone(ownerSlot.character.session),
            updatedAt: ownerSlot.updatedAt || null
          };
        }
        const clonedComp = typeof normalizeCompanionSession === "function"
          ? normalizeCompanionSession(_gmClone(compSess))
          : _gmNormalizeActorSession(_gmClone(compSess));
        if (origCompId) clonedComp.id = origCompId;
        else if (!clonedComp.id) clonedComp.id = _gmNewId("comp");
        comps.push(clonedComp);
        ownerSlot.updatedAt = new Date().toISOString();
        compCmb.slotId = ownerSlot.id;
        compCmb.companionId = clonedComp.id;
        delete compCmb.detached;
      } else {
        compCmb.detached = true;
        detachedCombatantIds.push(cId);
      }
    }
  }

  _gmReconcileImportedEncounter(rawEnc, {
    slotIdMap,
    combatantSlotIdMap,
    companionIdMap,
    forceLink: true,
    registerInLibrary: false
  });

  return {
    plan,
    createdSlotIds,
    linkedSlotIds,
    matchedSlotIds,
    detachedCombatantIds,
    preMutatedSlotSnapshots
  };
}

function importGmEncounterJSON(raw, opts = {}) {
  _ensureGmStore();
  const parsed = parseGmEncounterImport(raw);
  if (!parsed.ok) return parsed;

  const registerInLibrary = opts.registerInLibrary !== false;
  const rawEnc = _gmAttachBundledStatblocksToRawEncounter(_gmClone(parsed.payload.encounter), parsed.payload);

  let libraryResult = {
    createdSlotIds: [],
    linkedSlotIds: [],
    matchedSlotIds: [],
    detachedCombatantIds: [],
    preMutatedSlotSnapshots: {},
    plan: parsed.libraryPlan
  };

  if (registerInLibrary) {
    libraryResult = _gmExecuteEncounterLibraryInterconnect(rawEnc, opts);
  } else {
    _gmReconcileImportedEncounter(rawEnc, { registerInLibrary: false });
  }

  const normalizedReady = normalizeGmEncounter(rawEnc);
  const requestedMode = String(opts.mode || "new").trim().toLowerCase();
  const targetEnc = requestedMode === "replace"
    ? _resolveTargetEncounter(opts.targetEncounterId || null)
    : null;
  const effectiveMode = requestedMode === "replace" && targetEnc ? "replace" : "new";

  if (effectiveMode === "replace") {
    const remapped = _remapGmEncounterIds(normalizedReady, {
      preserveEncounterId: true,
      targetEncounterId: targetEnc.id,
      createdSlotIds: libraryResult.createdSlotIds
    });
    if (opts.name && String(opts.name).trim()) {
      remapped.name = String(opts.name).trim();
    }
    const resultEnc = transactGmEncounter(
      opts.label || ("Import encounter " + remapped.name),
      () => remapped,
      {
        encounterId: targetEnc.id,
        defer: opts.defer === true,
        notice: opts.notice !== undefined ? opts.notice : ("Replaced encounter with " + remapped.name),
        createdSlotIds: libraryResult.createdSlotIds,
        extraActorSnapshots: libraryResult.preMutatedSlotSnapshots
      }
    );
    return {
      ok: true,
      mode: "replace",
      encounter: resultEnc,
      summary: _gmSummarizeEncounterForImport(resultEnc, parsed.payload, libraryResult.plan),
      libraryResult: {
        createdSlotIds: libraryResult.createdSlotIds.slice(),
        linkedSlotIds: libraryResult.linkedSlotIds.slice(),
        matchedSlotIds: libraryResult.matchedSlotIds.slice(),
        detachedCombatantIds: libraryResult.detachedCombatantIds.slice()
      }
    };
  }

  const prevActiveEncounterId = gmStore.activeEncounterId || null;
  const remapped = _remapGmEncounterIds(normalizedReady, {
    preserveEncounterId: false,
    createdSlotIds: libraryResult.createdSlotIds
  });
  if (opts.name && String(opts.name).trim()) {
    remapped.name = String(opts.name).trim();
  } else if (opts.dedupeName !== false) {
    remapped.name = _gmDedupeImportedEncounterName(remapped.name, gmStore.encounters);
  }
  while (gmStore.encounters.some(e => e.id === remapped.id)) {
    remapped.id = _gmNewId("enc");
  }

  gmStore.encounters.push(remapped);
  if (opts.activate !== false) {
    if (isGmDemoActive()) _gmDemoState = null;
    gmStore.activeEncounterId = remapped.id;
  }

  if (opts.recordUndo !== false) {
    const undoEntry = {
      label: opts.label || ("Import encounter " + remapped.name),
      removeEncounterOnUndo: true,
      previousActiveEncounterId: prevActiveEncounterId
    };
    if (libraryResult.createdSlotIds.length > 0) {
      undoEntry.createdSlotIds = libraryResult.createdSlotIds.slice();
    }
    if (Object.keys(libraryResult.preMutatedSlotSnapshots).length > 0) {
      undoEntry.actorSnapshots = libraryResult.preMutatedSlotSnapshots;
    }
    gmStore.historyByEncounter[remapped.id] = [undoEntry];
  }

  _gmNotice = opts.notice !== undefined ? String(opts.notice) : ("Imported encounter " + remapped.name);
  if (libraryResult.createdSlotIds.length > 0 || Object.keys(libraryResult.preMutatedSlotSnapshots).length > 0) {
    if (opts.defer === false && typeof save === "function") {
      try { save(); } catch {}
    } else if (typeof scheduleSave === "function") {
      try { scheduleSave(); } catch {}
    } else if (typeof save === "function") {
      try { save(); } catch {}
    }
  }
  saveGmState({ defer: opts.defer === true });
  _notifyGmListeners("import-encounter", remapped.id);

  return {
    ok: true,
    mode: "new",
    encounter: remapped,
    summary: _gmSummarizeEncounterForImport(remapped, parsed.payload, libraryResult.plan),
    libraryResult: {
      createdSlotIds: libraryResult.createdSlotIds.slice(),
      linkedSlotIds: libraryResult.linkedSlotIds.slice(),
      matchedSlotIds: libraryResult.matchedSlotIds.slice(),
      detachedCombatantIds: libraryResult.detachedCombatantIds.slice()
    }
  };
}

function reconcileDetachedGmCombatantToLibrary(combatantId, opts = {}) {
  _ensureGmStore();
  const enc = _resolveTargetEncounter(opts.encounterId || null);
  if (!enc || !combatantId) return { ok: false, error: "Encounter or combatant not found." };
  const target = enc.combatants.find(c => c && c.id === combatantId);
  if (!target) return { ok: false, error: "Combatant not found." };

  const kind = String(target.kind || "statblock").trim().toLowerCase();
  const action = String(opts.action || "save-new").trim().toLowerCase();

  if (kind === "linked-pc") {
    if (action === "link-existing") {
      const slot = _gmLookupAppSlot(opts.targetSlotId);
      if (!slot || !_gmIsPlainObj(slot.character) || slot.character.profile?.isStatblock) {
        return { ok: false, error: "Target character slot not found." };
      }
      const updated = transactGmEncounter(
        opts.label || ("Link " + target.name + " to library"),
        draft => {
          const c = draft.combatants.find(x => x.id === combatantId);
          if (!c) return draft;
          c.slotId = slot.id;
          delete c.detached;
          delete c.detachedActor;
          delete c.profile;
          delete c.session;
          return draft;
        },
        { encounterId: enc.id, defer: opts.defer === true }
      );
      return { ok: true, action: "link-existing", slotId: slot.id, encounter: updated };
    }
    const { fbProfile, fbSession } = _gmExtractCombatantPortableData(target);
    if (!fbProfile && !fbSession) {
      return { ok: false, error: "No portable character data available to save to library." };
    }
    const pcProfile = fbProfile ? _gmClone(fbProfile) : { id: _gmNewId("pc"), name: target.name, isStatblock: false };
    const pcSession = fbSession ? _gmNormalizeActorSession(_gmClone(fbSession)) : _gmNormalizeActorSession({});
    const reg = _gmRegisterSlotsFallback([{
      character: { profile: pcProfile, session: pcSession },
      name: String(pcProfile.name || target.name || "Character").trim()
    }]);
    if (!reg.createdSlots.length) return { ok: false, error: "Could not create library slot." };
    const newSlot = reg.createdSlots[0];
    const updated = transactGmEncounter(
      opts.label || ("Save " + target.name + " to library"),
      draft => {
        const c = draft.combatants.find(x => x.id === combatantId);
        if (!c) return draft;
        c.slotId = newSlot.id;
        delete c.detached;
        delete c.detachedActor;
        delete c.profile;
        delete c.session;
        return draft;
      },
      { encounterId: enc.id, defer: opts.defer === true, createdSlotIds: reg.createdSlotIds }
    );
    return { ok: true, action: "save-new", slotId: newSlot.id, createdSlotIds: reg.createdSlotIds, encounter: updated };
  }

  if (kind === "statblock" && _gmIsPlainObj(target.customStatblock)) {
    if (action === "link-existing") {
      const slot = _gmLookupAppSlot(opts.targetSlotId);
      if (!slot || !slot.character?.profile?.isStatblock) {
        return { ok: false, error: "Target statblock slot not found." };
      }
      const updated = transactGmEncounter(
        opts.label || ("Link " + target.name + " to library"),
        draft => {
          const c = draft.combatants.find(x => x.id === combatantId);
          if (!c) return draft;
          c.statblockId = slot.id;
          delete c.customStatblock;
          return draft;
        },
        { encounterId: enc.id, defer: opts.defer === true }
      );
      return { ok: true, action: "link-existing", slotId: slot.id, encounter: updated };
    }
    const sbChar = _gmBuildCustomStatblockSlotCharacter(target.customStatblock, target.name);
    const reg = _gmRegisterSlotsFallback([{ character: sbChar, name: sbChar.profile.name }]);
    if (!reg.createdSlots.length) return { ok: false, error: "Could not create statblock library slot." };
    const newSlot = reg.createdSlots[0];
    const updated = transactGmEncounter(
      opts.label || ("Save " + target.name + " to library"),
      draft => {
        const c = draft.combatants.find(x => x.id === combatantId);
        if (!c) return draft;
        c.statblockId = newSlot.id;
        delete c.customStatblock;
        return draft;
      },
      { encounterId: enc.id, defer: opts.defer === true, createdSlotIds: reg.createdSlotIds }
    );
    return { ok: true, action: "save-new", slotId: newSlot.id, createdSlotIds: reg.createdSlotIds, encounter: updated };
  }

  return { ok: false, error: "Combatant cannot be reconciled to library." };
}

/* ---------- Pass 7.19a: Full-Library Backup Namespace Registration (gmEncounters) ---------- */

function exportGmBackupNamespaceData() {
  _ensureGmStore();
  const encounters = gmStore.encounters.map(enc => {
    const cloned = normalizeGmEncounter(_gmClone(enc));
    cloned.combatants = cloned.combatants.map(_gmHydrateCombatantForPortableExport);
    return cloned;
  });
  const activeEncounterId = gmStore.activeEncounterId && encounters.some(e => e.id === gmStore.activeEncounterId)
    ? gmStore.activeEncounterId
    : (encounters[0]?.id || null);
  return {
    schema: GM_SCHEMA_VERSION,
    surpriseRuleMode: normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled),
    activeEncounterId,
    encounters
  };
}

function summarizeGmBackupNamespaceData(data) {
  const encs = Array.isArray(data?.encounters) ? data.encounters.filter(_gmIsPlainObj) : [];
  let combatantCount = 0;
  let squadCount = 0;
  let waveCount = 0;
  for (const enc of encs) {
    if (Array.isArray(enc.combatants)) combatantCount += enc.combatants.length;
    if (Array.isArray(enc.squads)) squadCount += enc.squads.length;
    if (Array.isArray(enc.waves)) waveCount += enc.waves.length;
  }
  return {
    encounterCount: encs.length,
    combatantCount,
    squadCount,
    waveCount
  };
}

function captureGmBackupUndoSnapshot() {
  _ensureGmStore();
  return {
    schema: GM_SCHEMA_VERSION,
    surpriseRuleMode: normalizeGmSurpriseRuleMode(gmStore.surpriseRuleMode),
    flankingRuleEnabled: normalizeGmFlankingRuleEnabled(gmStore.flankingRuleEnabled),
    activeEncounterId: gmStore.activeEncounterId || null,
    encounters: _gmClone(gmStore.encounters),
    historyByEncounter: _gmClone(gmStore.historyByEncounter)
  };
}

function restoreGmBackupUndoSnapshot(snap) {
  _ensureGmStore();
  if (!_gmIsPlainObj(snap) || !Array.isArray(snap.encounters)) {
    gmStore = _createEmptyGmStore();
  } else {
    const encounters = snap.encounters.map(normalizeGmEncounter);
    const ids = new Set(encounters.map(e => e.id));
    gmStore.surpriseRuleMode = normalizeGmSurpriseRuleMode(snap.surpriseRuleMode);
    gmStore.flankingRuleEnabled = normalizeGmFlankingRuleEnabled(snap.flankingRuleEnabled);
    gmStore.encounters = encounters;
    gmStore.activeEncounterId = typeof snap.activeEncounterId === "string" && ids.has(snap.activeEncounterId)
      ? snap.activeEncounterId
      : (encounters[0]?.id || null);
    gmStore.historyByEncounter = _gmIsPlainObj(snap.historyByEncounter) ? _gmClone(snap.historyByEncounter) : {};
  }
  saveGmState({ defer: false });
  _notifyGmListeners("library-undo", gmStore.activeEncounterId);
}

function importGmBackupNamespaceData(data, opts = {}) {
  _ensureGmStore();
  const mode = String(opts.mode || "merge").trim().toLowerCase() === "replace" ? "replace" : "merge";
  const slotIdMap = opts.slotIdMap instanceof Map ? opts.slotIdMap : new Map();
  const incomingRaw = Array.isArray(data?.encounters) ? data.encounters.filter(_gmIsPlainObj) : [];

  if (mode === "replace") {
    const seenIds = new Set();
    const nextEncounters = [];
    for (const rawEnc of incomingRaw) {
      const prepped = _gmReconcileImportedEncounter(_gmClone(rawEnc), { slotIdMap, registerInLibrary: false });
      const norm = normalizeGmEncounter(prepped);
      if (seenIds.has(norm.id)) {
        norm.id = _gmNewId("enc");
      }
      seenIds.add(norm.id);
      nextEncounters.push(norm);
    }
    if (data?.surpriseRuleMode !== undefined) {
      gmStore.surpriseRuleMode = normalizeGmSurpriseRuleMode(data.surpriseRuleMode);
    }
    if (data?.flankingRuleEnabled !== undefined) {
      gmStore.flankingRuleEnabled = normalizeGmFlankingRuleEnabled(data.flankingRuleEnabled);
    }
    gmStore.encounters = nextEncounters;
    gmStore.historyByEncounter = {};
    gmStore.activeEncounterId = typeof data?.activeEncounterId === "string" && seenIds.has(data.activeEncounterId)
      ? data.activeEncounterId
      : (nextEncounters[0]?.id || null);
    saveGmState({ defer: false });
    _notifyGmListeners("library-import-replace", gmStore.activeEncounterId);
    return { importedCount: nextEncounters.length, totalCount: gmStore.encounters.length };
  }

  const existingIds = new Set(gmStore.encounters.map(e => e.id));
  let importedCount = 0;
  for (const rawEnc of incomingRaw) {
    const prepped = _gmReconcileImportedEncounter(_gmClone(rawEnc), { slotIdMap, registerInLibrary: false });
    let enc = normalizeGmEncounter(prepped);
    if (existingIds.has(enc.id)) {
      enc = _remapGmEncounterIds(enc, { preserveEncounterId: false });
      while (existingIds.has(enc.id)) {
        enc.id = _gmNewId("enc");
      }
    }
    existingIds.add(enc.id);
    enc.name = _gmDedupeImportedEncounterName(enc.name, gmStore.encounters);
    gmStore.encounters.push(enc);
    importedCount += 1;
  }
  if (!gmStore.activeEncounterId && gmStore.encounters.length) {
    gmStore.activeEncounterId = gmStore.encounters[0].id;
  }
  if (importedCount > 0) {
    saveGmState({ defer: false });
    _notifyGmListeners("library-import-merge", gmStore.activeEncounterId);
  }
  return { importedCount, totalCount: gmStore.encounters.length };
}

/* ---------- Pass 7.17z.0.6: Graceful Deleted-Slot Detachment ---------- */

function detachGmCombatantsForSlot(slotId, removedSlot = null) {
  const targetSlotId = String(slotId || "").trim();
  if (!targetSlotId) return { detachedCount: 0 };
  _ensureGmStore();
  let detachedCount = 0;
  const nowIso = new Date().toISOString();
  const slotObj = _gmIsPlainObj(removedSlot) ? removedSlot : _gmLookupAppSlot(targetSlotId);
  const ownerProfile = _gmIsPlainObj(slotObj?.character?.profile) ? slotObj.character.profile : null;
  const ownerSession = _gmIsPlainObj(slotObj?.character?.session) ? slotObj.character.session : null;

  for (const enc of gmStore.encounters) {
    if (!_gmIsPlainObj(enc) || !Array.isArray(enc.combatants)) continue;
    let encChanged = false;
    for (const c of enc.combatants) {
      if (!_gmIsPlainObj(c)) continue;
      if ((c.kind === "linked-pc" || c.kind === "linked-companion") && c.slotId === targetSlotId && !c.detached) {
        let detachedActor = _gmIsPlainObj(c.detachedActor) ? c.detachedActor : null;
        if (!detachedActor) {
          if (c.kind === "linked-pc" && (ownerProfile || ownerSession)) {
            detachedActor = {
              profile: ownerProfile ? _gmClone(ownerProfile) : null,
              session: ownerSession ? _gmNormalizeActorSession(_gmClone(ownerSession)) : null
            };
          } else if (c.kind === "linked-companion" && ownerSession) {
            const comps = Array.isArray(ownerSession.companions) ? ownerSession.companions : [];
            const comp = c.companionId ? (comps.find(x => x && x.id === c.companionId) || null) : null;
            if (comp) {
              const compClone = typeof normalizeCompanionSession === "function"
                ? normalizeCompanionSession(_gmClone(comp))
                : _gmNormalizeActorSession(_gmClone(comp));
              const compProfile = typeof buildCompanionActorProfile === "function"
                ? buildCompanionActorProfile(compClone, ownerProfile, ownerSession)
                : null;
              detachedActor = {
                profile: compProfile ? _gmClone(compProfile) : null,
                session: compClone
              };
            }
          }
        }
        c.detached = true;
        if (detachedActor) c.detachedActor = detachedActor;
        delete c.profile;
        delete c.session;
        delete c.portableActor;
        detachedCount += 1;
        encChanged = true;
      } else if (c.kind === "statblock" && c.statblockId === targetSlotId && !c.customStatblock && _gmIsPlainObj(ownerProfile?.statblock)) {
        c.customStatblock = _gmClone(ownerProfile.statblock);
        detachedCount += 1;
        encChanged = true;
      }
    }
    if (encChanged) {
      enc.updatedAt = nowIso;
    }
  }

  if (detachedCount > 0) {
    saveGmState({ defer: false });
    _notifyGmListeners("detach-slot", null);
  }
  return { detachedCount };
}

if (typeof registerAppStateBackupNamespace === "function") {
  registerAppStateBackupNamespace("gmEncounters", {
    label: "GM Encounters",
    exportData: exportGmBackupNamespaceData,
    importData: importGmBackupNamespaceData,
    summarizeData: summarizeGmBackupNamespaceData,
    captureUndoSnapshot: captureGmBackupUndoSnapshot,
    restoreUndoSnapshot: restoreGmBackupUndoSnapshot
  });
}
