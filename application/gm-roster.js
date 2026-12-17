/* SW5e Character Viewer — Phase 7 Encounter Switcher, Roster, Squads, Zones & Reinforcement Waves
 * Pass 7.4 + Pass 7.5: Lazy-loaded via loadLazyScript("application/gm-roster.js"); strictly excluded from
 * index.html cold load, precached in sw.js deferredShell.
 * Hooks into #gmRosterSlot via registerGmPaneRenderer("roster", renderGmRosterPane).
 * Pure & null-safe (never reads global active player character); lazy-loads catalogs/statblocks.js on demand.
 */

const _gmRosterUi = {
  addOpen: false,
  addTab: "placeholder", // "placeholder" | "binder" | "statblock"
  renameOpen: false,
  deleteConfirmId: null,
  phSide: "party",
  binderSide: "party",
  sbSide: "enemy",
  sbSourceFilter: "all", // "all" | "official" | "homebrew"
  sbQuery: "",
  sbPreviewKey: "",
  sbLoading: false,
  sbLoadError: "",
  // Pass 7.5: Squad spawning, Zones, Grouping & Staged Reinforcement Waves
  sbSpawnCount: 1, // 1 = solo, 2..20 = shared-initiative squad
  sbTargetZone: "",
  sbTargetWaveId: "",
  zonesOpen: false,
  wavesOpen: false,
  newWaveName: "",
  newWaveTrigger: "",
  newWaveZone: "",
  groupMode: false,
  groupSelectedIds: [],
  groupSquadName: "",
  editingZoneKey: "", // "combatant:<id>" | "squad:<id>" | "wave:<id>"
  reconcilingDetachedId: "",
  reconcileSearch: "",
  editingSideKey: "", // "combatant:<id>" | "squad:<id>"
  stagingWaveId: "", // waveId currently showing inline "Stage existing units" picker
  // Pass 7.17a: Live SW5e Encounter Difficulty readout state
  diffExpanded: false,
  diffIncludeStaged: false
};

/* ---------- Pure Helper Functions (Testable Without DOM / active player character) ---------- */

function _gmRosterSigned(n) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0;
  return v < 0 ? ("\u2212" + Math.abs(v)) : ("+" + v);
}

function _gmRosterDexMod(score) {
  if (typeof gmDexModifierFromScore === "function") return gmDexModifierFromScore(score);
  const s = Number.isFinite(Number(score)) ? Math.max(1, Math.min(30, Math.trunc(Number(score)))) : 10;
  return Math.floor((s - 10) / 2);
}

function _gmRosterClone(val) {
  if (typeof _gmClone === "function") return _gmClone(val);
  if (typeof structuredClone === "function") return structuredClone(val);
  return JSON.parse(JSON.stringify(val));
}

function _gmRosterNextCopyName(baseName, existingNames) {
  if (typeof _gmNextCopyName === "function") return _gmNextCopyName(baseName, existingNames);
  const raw = String(baseName || "Combatant").trim() || "Combatant";
  const taken = new Set((Array.isArray(existingNames) ? existingNames : []).map(n => String(n || "").trim().toLowerCase()));
  const stripped = raw.replace(/\s+#\d+$/, "").trim() || raw;
  let num = 2;
  while (taken.has((stripped + " #" + num).toLowerCase())) {
    num += 1;
  }
  return stripped + " #" + num;
}

function _gmRosterNextSquadName(baseName, existingNames) {
  const raw = String(baseName || "Squad").trim() || "Squad";
  const taken = new Set((Array.isArray(existingNames) ? existingNames : []).map(n => String(n || "").trim().toLowerCase()));
  if (!taken.has(raw.toLowerCase())) return raw;
  let num = 2;
  while (taken.has((raw + " " + num).toLowerCase())) {
    num += 1;
  }
  return raw + " " + num;
}

function _gmRosterClampSquadCount(raw, fallback = 4) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(2, Math.min(20, Math.trunc(n)));
}

function buildGmCombatantFromPlaceholder(spec = {}) {
  const name = String(spec.name || "").trim() || "Player";
  const sideRaw = String(spec.side || "party").trim().toLowerCase();
  const side = (sideRaw === "party" || sideRaw === "ally" || sideRaw === "neutral" || sideRaw === "enemy")
    ? sideRaw
    : "party";
  const ac = Number.isFinite(Number(spec.ac)) ? Math.max(0, Math.trunc(Number(spec.ac))) : 14;
  const maxHp = Number.isFinite(Number(spec.maxHp)) ? Math.max(1, Math.trunc(Number(spec.maxHp))) : 24;
  const hp = spec.hp !== undefined && spec.hp !== null && spec.hp !== "" && Number.isFinite(Number(spec.hp))
    ? Math.max(0, Math.min(maxHp, Math.trunc(Number(spec.hp))))
    : maxHp;
  const initMod = Number.isFinite(Number(spec.initiativeMod)) ? Math.trunc(Number(spec.initiativeMod)) : 0;
  const dexScore = Number.isFinite(Number(spec.dexScore))
    ? Math.max(1, Math.min(30, Math.trunc(Number(spec.dexScore))))
    : Math.max(1, Math.min(30, 10 + initMod * 2));
  const initiative = (spec.initiative !== undefined && spec.initiative !== null && spec.initiative !== "" && Number.isFinite(Number(spec.initiative)))
    ? Math.trunc(Number(spec.initiative))
    : null;
  const passivePerception = Number.isFinite(Number(spec.passivePerception))
    ? Math.max(0, Math.trunc(Number(spec.passivePerception)))
    : 10;
  const rawLevel = spec.level !== undefined && spec.level !== null && spec.level !== ""
    ? Number(spec.level)
    : null;
  const level = rawLevel !== null && Number.isFinite(rawLevel) && Math.trunc(rawLevel) >= 1
    ? Math.min(20, Math.trunc(rawLevel))
    : null;

  return {
    kind: "placeholder",
    name,
    side,
    ...(level !== null ? { level } : {}),
    ac,
    hp,
    maxHp,
    tempHp: 0,
    dexScore,
    initiativeMod: initMod,
    initiative,
    passivePerception,
    zone: String(spec.zone || "").trim(),
    waveId: spec.waveId ? String(spec.waveId) : null,
    notes: String(spec.notes || "").trim()
  };
}

function buildGmCombatantFromLinkedPc(slot, opts = {}) {
  if (!slot || !slot.character || !slot.character.profile) return null;
  const sideRaw = String(opts?.side || "party").trim().toLowerCase();
  const side = ["party", "ally", "enemy", "neutral"].includes(sideRaw) ? sideRaw : "party";
  const profile = _gmRosterClone(slot.character.profile);
  const session = _gmRosterClone(slot.character.session || {});
  const scores = typeof effectiveScores === "function"
    ? effectiveScores(profile, session)
    : (profile.scores || profile.baseScores || {});
  const dexScore = Number.isFinite(Number(scores?.Dexterity)) ? Math.trunc(Number(scores.Dexterity)) : 10;
  const wisScore = Number.isFinite(Number(scores?.Wisdom)) ? Math.trunc(Number(scores.Wisdom)) : 10;

  let ac = 10 + _gmRosterDexMod(dexScore);
  if (typeof armorStats === "function") {
    try {
      const a = armorStats(profile, session);
      if (a && Number.isFinite(Number(a.value))) ac = Math.trunc(Number(a.value));
    } catch {}
  }

  let maxHp = 10;
  if (typeof hitPointMaximum === "function") {
    try {
      const m = hitPointMaximum(profile, session);
      if (Number.isFinite(Number(m))) maxHp = Math.max(1, Math.trunc(Number(m)));
    } catch {}
  } else if (typeof baseMaxHP === "function") {
    try {
      const m = baseMaxHP(profile, session);
      if (Number.isFinite(Number(m))) maxHp = Math.max(1, Math.trunc(Number(m)));
    } catch {}
  }
  const hp = Number.isFinite(Number(session.hp))
    ? Math.max(0, Math.min(maxHp, Math.trunc(Number(session.hp))))
    : maxHp;
  const rawTemp = session.temp !== undefined && session.temp !== null ? session.temp : session.tempHp;
  const tempHp = Number.isFinite(Number(rawTemp)) ? Math.max(0, Math.trunc(Number(rawTemp))) : 0;

  const conds = typeof conditionFlags === "function" ? conditionFlags(session) : {};
  const traits = typeof passiveFeatureProfile === "function" ? passiveFeatureProfile(profile, session) : {};
  const effMods = typeof activeEffectModifiers === "function" ? activeEffectModifiers(profile, session) : {};
  const initEff = typeof resolveInitiativeEffects === "function"
    ? resolveInitiativeEffects(profile, session, conds)
    : { bonus: 0, abilityOverrides: [], abilityAdds: [], proficiency: false, halfProficiency: false };
  const prof = Number(profile.proficiency) || 2;

  let effInitMod = _gmRosterDexMod(dexScore);
  for (const ov of (initEff.abilityOverrides || [])) {
    const ab = String(ov.ability || "");
    const isForceAb = ab.toLowerCase() === "forcecasting";
    const resolvedAb = isForceAb && typeof castingStats === "function"
      ? (castingStats(profile, session).forceAbility || "Wisdom")
      : ab;
    const cand = isForceAb
      ? Math.max(_gmRosterDexMod(scores?.Wisdom), _gmRosterDexMod(scores?.Charisma))
      : _gmRosterDexMod(scores?.[resolvedAb]);
    if (ov.mode === "replace" || cand > effInitMod) effInitMod = cand;
  }
  const halfProfInit = ((traits.isSentinel || initEff.halfProficiency) && !traits.alert && !initEff.proficiency) ? Math.floor(prof / 2) : 0;
  const effInitProf = (traits.alert || initEff.proficiency) ? prof : halfProfInit;
  const effInitAbilityAdd = (initEff.abilityAdds || []).reduce((sum, a) => {
    const abMod = _gmRosterDexMod(scores?.[a.ability]);
    return sum + Math.max(Number.isFinite(a.minBonus) ? a.minBonus : -Infinity, abMod);
  }, 0);
  const manualInitMod = Number(session.statModifiers?.initiative) || 0;
  const initOverrideVal = profile.initiativeOverride !== null && profile.initiativeOverride !== undefined && Number.isFinite(Number(profile.initiativeOverride))
    ? Math.trunc(Number(profile.initiativeOverride))
    : null;
  const initiativeMod = Math.trunc(
    (initOverrideVal !== null ? initOverrideVal : (effInitMod + effInitProf + (Number(profile.initiativeBonus) || 0))) +
    (Number(effMods?.initiativeFlatBonus) || 0) +
    (Number(initEff?.bonus) || 0) +
    effInitAbilityAdd +
    manualInitMod
  );

  const saves = {};
  const abKeys = typeof GM_ABILITY_KEYS !== "undefined"
    ? GM_ABILITY_KEYS
    : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
  for (const ab of abKeys) {
    let val = _gmRosterDexMod(scores?.[ab]);
    if (typeof savingThrowTotal === "function") {
      try {
        const st = savingThrowTotal(profile, session, ab);
        if (Number.isFinite(Number(st))) val = Math.trunc(Number(st));
      } catch {}
    }
    saves[ab] = val;
  }

  const percRank = Number(profile.training?.Perception) || 0;
  const percSkEff = typeof resolveSkillEffects === "function"
    ? resolveSkillEffects(profile, session, "Perception", "Wisdom", conds)
    : null;
  const percPassiveBonus = percSkEff ? (Number(percSkEff.passiveBonus) || 0) : (Number(traits.passiveBonus) || 0);
  const halfProfPerc = (!percRank && (traits.isSentinel || percSkEff?.halfProficiency)) ? Math.floor(prof / 2) : 0;
  const wisMod = typeof effectiveModifier === "function" ? effectiveModifier(profile, session, "Wisdom", conds) : _gmRosterDexMod(wisScore);
  const passivePerception = Math.trunc(10 + wisMod + percRank * prof + halfProfPerc + percPassiveBonus + (Number(session.statModifiers?.passivePerception) || 0));

  const isDetached = Boolean(opts?.detached);
  const resolvedName = String(opts?.name || slot.name || profile.name || "Party Member").trim();
  if (isDetached) {
    profile.name = resolvedName;
    if (opts?.resetCombatState) {
      session.hp = maxHp;
      session.temp = 0;
      session.conditions = [];
      session.effects = [];
      if (typeof endConcentration === "function") {
        endConcentration(session, "", { reason: "prune", skipGmNotify: true });
      } else {
        delete session.concentration;
      }
    }
    return {
      kind: "linked-pc",
      slotId: null,
      detached: true,
      detachedActor: { profile, session },
      name: resolvedName,
      side,
      ac,
      hp: opts?.resetCombatState ? maxHp : hp,
      maxHp,
      tempHp: opts?.resetCombatState ? 0 : tempHp,
      dexScore,
      initiativeMod,
      initiative: null,
      passivePerception,
      saves,
      concentration: opts?.resetCombatState ? "" : String(session.concentration || "").trim()
    };
  }

  return {
    kind: "linked-pc",
    slotId: String(slot.id || ""),
    name: resolvedName,
    side,
    ac,
    hp,
    maxHp,
    tempHp,
    dexScore,
    initiativeMod,
    initiative: null,
    passivePerception,
    saves,
    concentration: String(session.concentration || "").trim(),
    profile,
    session
  };
}

function buildGmCombatantFromLinkedCompanion(slot, companion, opts = {}) {
  if (!slot || !companion || typeof companion !== "object") return null;
  const sideRaw = String(opts?.side || "party").trim().toLowerCase();
  const side = ["party", "ally", "enemy", "neutral"].includes(sideRaw) ? sideRaw : "party";
  const ownerProfile = slot.character?.profile || null;
  const ownerSession = slot.character?.session || null;
  let core = null;
  if (typeof computeCompanionCoreStats === "function") {
    try {
      core = computeCompanionCoreStats(companion, ownerProfile, ownerSession);
    } catch {}
  }
  const sb = companion.statblock || {};
  const scores = core?.effectiveScores || sb.scores || {};
  const dexScore = Number.isFinite(Number(scores?.Dexterity)) ? Math.trunc(Number(scores.Dexterity)) : 10;
  const ac = Number.isFinite(Number(core?.ac)) ? Math.trunc(Number(core.ac)) : (Number(sb.ac?.value) || 12);
  const maxHp = Number.isFinite(Number(core?.maxHp)) ? Math.max(1, Math.trunc(Number(core.maxHp))) : Math.max(1, Number(sb.hp?.average) || 10);
  const hp = Number.isFinite(Number(companion.hp))
    ? Math.max(0, Math.min(maxHp, Math.trunc(Number(companion.hp))))
    : maxHp;
  const rawCompTemp = companion.temp !== undefined && companion.temp !== null ? companion.temp : companion.tempHp;
  const tempHp = Number.isFinite(Number(rawCompTemp)) ? Math.max(0, Math.trunc(Number(rawCompTemp))) : 0;
  const saves = {};
  const abKeys = typeof GM_ABILITY_KEYS !== "undefined"
    ? GM_ABILITY_KEYS
    : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
  for (const ab of abKeys) {
    const sv = core?.saves?.[ab] ?? sb.saves?.[ab] ?? _gmRosterDexMod(scores?.[ab]);
    saves[ab] = Number.isFinite(Number(sv)) ? Math.trunc(Number(sv)) : 0;
  }
  const passivePerception = Number.isFinite(Number(sb.senses?.passivePerception))
    ? Math.trunc(Number(sb.senses.passivePerception))
    : (10 + _gmRosterDexMod(scores?.Wisdom));

  return {
    kind: "linked-companion",
    slotId: String(slot.id || ""),
    companionId: String(companion.id || ""),
    name: String(companion.name || sb.name || "Companion").trim(),
    side,
    ac,
    hp,
    maxHp,
    tempHp,
    dexScore,
    initiativeMod: _gmRosterDexMod(dexScore),
    initiative: null,
    passivePerception,
    saves,
    concentration: String(companion.concentration || "").trim()
  };
}

function buildGmCombatantFromStatblock(sb, opts = {}) {
  if (!sb || typeof sb !== "object") return null;
  const isHomebrew = Boolean(opts.homebrew);
  const sideRaw = String(opts.side || "enemy").trim().toLowerCase();
  const side = (sideRaw === "party" || sideRaw === "ally" || sideRaw === "neutral" || sideRaw === "enemy")
    ? sideRaw
    : "enemy";

  const scores = sb.scores || {};
  const dexScore = Number.isFinite(Number(scores.Dexterity)) ? Math.max(1, Math.min(30, Math.trunc(Number(scores.Dexterity)))) : 10;
  const ac = Number.isFinite(Number(sb.ac?.value)) ? Math.max(0, Math.trunc(Number(sb.ac.value))) : (Number.isFinite(Number(sb.ac)) ? Math.trunc(Number(sb.ac)) : 12);
  const maxHp = Number.isFinite(Number(sb.hp?.average)) ? Math.max(1, Math.trunc(Number(sb.hp.average))) : (Number.isFinite(Number(sb.hp)) ? Math.max(1, Math.trunc(Number(sb.hp))) : 10);
  const saves = {};
  const abKeys = typeof GM_ABILITY_KEYS !== "undefined"
    ? GM_ABILITY_KEYS
    : ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"];
  for (const ab of abKeys) {
    const explicit = sb.saves && sb.saves[ab] !== undefined && sb.saves[ab] !== null ? Number(sb.saves[ab]) : null;
    saves[ab] = explicit !== null && Number.isFinite(explicit) ? Math.trunc(explicit) : _gmRosterDexMod(scores[ab]);
  }
  const passivePerception = Number.isFinite(Number(sb.senses?.passivePerception))
    ? Math.trunc(Number(sb.senses.passivePerception))
    : (10 + _gmRosterDexMod(scores.Wisdom));
  const legendaryMax = Number.isFinite(Number(sb.legendary?.count)) ? Math.max(0, Math.trunc(Number(sb.legendary.count))) : 0;
  const normCr = typeof normalizeGmCrString === "function"
    ? normalizeGmCrString(sb.cr)
    : (sb.cr !== undefined && sb.cr !== null && String(sb.cr).trim() !== "" ? String(sb.cr).trim() : null);
  const rawSbXp = sb.xp !== undefined && sb.xp !== null && sb.xp !== "" && Number.isFinite(Number(sb.xp))
    ? Math.max(0, Math.trunc(Number(sb.xp)))
    : (typeof gmXpForCr === "function" ? gmXpForCr(normCr) : null);

  const spec = {
    kind: "statblock",
    name: String(opts.name || sb.name || "Statblock").trim(),
    side,
    ...(normCr !== null ? { cr: normCr } : {}),
    ...(rawSbXp !== null ? { xp: rawSbXp } : {}),
    ac,
    hp: maxHp,
    maxHp,
    tempHp: 0,
    dexScore,
    initiativeMod: _gmRosterDexMod(dexScore),
    initiative: (opts.initiative !== undefined && opts.initiative !== null && opts.initiative !== "" && Number.isFinite(Number(opts.initiative)))
      ? Math.trunc(Number(opts.initiative))
      : null,
    passivePerception,
    saves,
    zone: String(opts.zone || "").trim(),
    waveId: opts.waveId ? String(opts.waveId) : null,
    legendaryActionsMax: legendaryMax,
    legendaryActionsRemaining: legendaryMax,
    statblockId: opts.statblockSlotId ? String(opts.statblockSlotId) : (!isHomebrew && sb.id ? String(sb.id) : null),
    customStatblock: (!opts.statblockSlotId && isHomebrew) ? _gmRosterClone(sb) : null
  };

  if (typeof resolveGmCombatantRechargeAbilities === "function") {
    const tempProbe = { customStatblock: sb, statblockId: spec.statblockId };
    const recharges = resolveGmCombatantRechargeAbilities(tempProbe);
    if (Array.isArray(recharges) && recharges.length) {
      spec.rechargeAbilities = recharges;
    }
  }
  return spec;
}

function listAvailableGmBinderSources() {
  const slots = (typeof app !== "undefined" && app && Array.isArray(app.slots)) ? app.slots : [];
  const pcs = [];
  const companions = [];
  const homebrewStatblocks = [];

  for (const slot of slots) {
    if (!slot || !slot.character || !slot.character.profile) continue;
    const prof = slot.character.profile;
    const sess = slot.character.session || {};
    if (prof.isStatblock) {
      const sb = prof.statblock || null;
      if (sb) {
        homebrewStatblocks.push({
          slotId: slot.id,
          key: "hb:" + slot.id,
          name: String(slot.name || sb.name || prof.name || "Custom Statblock"),
          source: String(sb.source || "Homebrew"),
          cr: sb.cr !== undefined && sb.cr !== null ? String(sb.cr) : "—",
          ac: Number.isFinite(Number(sb.ac?.value)) ? Math.trunc(Number(sb.ac.value)) : 12,
          hp: Number.isFinite(Number(sb.hp?.average)) ? Math.trunc(Number(sb.hp.average)) : 10,
          creatureType: String(sb.creatureType || ""),
          statblock: sb,
          homebrew: true
        });
      }
      continue;
    }

    const builtPc = buildGmCombatantFromLinkedPc(slot);
    if (builtPc) {
      pcs.push({
        slotId: slot.id,
        name: builtPc.name,
        subtitle: typeof formatCharacterSlotSubtitle === "function"
          ? formatCharacterSlotSubtitle(slot.character)
          : ("Level " + (prof.level || 1) + " " + (prof.className || "")).trim(),
        ac: builtPc.ac,
        hp: builtPc.hp,
        maxHp: builtPc.maxHp,
        initiativeMod: builtPc.initiativeMod,
        slot
      });
    }

    const compList = Array.isArray(sess.companions) ? sess.companions : [];
    for (const comp of compList) {
      const builtComp = buildGmCombatantFromLinkedCompanion(slot, comp);
      if (!builtComp) continue;
      companions.push({
        slotId: slot.id,
        companionId: builtComp.companionId,
        ownerName: String(slot.name || prof.name || "PC"),
        name: builtComp.name,
        ac: builtComp.ac,
        hp: builtComp.hp,
        maxHp: builtComp.maxHp,
        initiativeMod: builtComp.initiativeMod,
        slot,
        companion: comp
      });
    }
  }

  return { pcs, companions, homebrewStatblocks };
}

function _gmResolveRosterEncounter(opts = {}) {
  if (typeof getGmEncounterById === "function" && opts.encounterId) {
    return getGmEncounterById(opts.encounterId);
  }
  return typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
}

/* ---------- Pass 7.5: Squad Spawning, Grouping, Zone Tagging & Wave Staging Helpers ---------- */

function spawnGmSquadFromStatblock(sb, opts = {}) {
  const enc = _gmResolveRosterEncounter(opts);
  if (!enc || !sb || typeof sb !== "object" || typeof createGmSquad !== "function") return null;

  const count = _gmRosterClampSquadCount(opts.count, 4);
  const isHomebrew = Boolean(opts.homebrew);
  const sideRaw = String(opts.side || "enemy").trim().toLowerCase();
  const side = (sideRaw === "party" || sideRaw === "ally" || sideRaw === "neutral" || sideRaw === "enemy")
    ? sideRaw
    : "enemy";

  const baseName = String(opts.baseName || sb.name || "Combatant").trim() || "Combatant";
  const wave = opts.waveId ? enc.waves.find(w => w.id === opts.waveId) : null;
  const zone = String(opts.zone || (wave ? wave.zone : "") || "").trim();
  const squadName = String(opts.name || "").trim() ||
    _gmRosterNextSquadName(baseName + " Squad", enc.squads.map(s => s.name));

  const template = buildGmCombatantFromStatblock(sb, {
    homebrew: isHomebrew,
    side,
    zone,
    waveId: wave ? wave.id : null,
    initiative: opts.initiative
  });
  if (!template) return null;

  const members = [];
  for (let i = 1; i <= count; i++) {
    const m = _gmRosterClone(template);
    m.name = baseName + " #" + i;
    members.push(m);
  }

  return createGmSquad({
    name: squadName,
    side,
    initiative: template.initiative,
    initiativeMod: template.initiativeMod,
    dexScore: template.dexScore,
    zone,
    waveId: wave ? wave.id : null,
    sourceStatblockId: !isHomebrew && sb.id ? String(sb.id) : null,
    members
  }, Object.assign({}, opts, {
    label: opts.label || ("Spawn " + squadName + " (\u00d7" + count + ")")
  }));
}

function groupSoloCombatantsIntoSquad(combatantIds, opts = {}) {
  const enc = _gmResolveRosterEncounter(opts);
  if (!enc || !Array.isArray(combatantIds) || typeof createGmSquad !== "function") return null;

  const uniqueIds = Array.from(new Set(combatantIds.map(x => String(x || "").trim()).filter(Boolean)));
  const targets = uniqueIds
    .map(id => enc.combatants.find(c => c.id === id && !c.squadId))
    .filter(Boolean);
  if (targets.length < 2) return null;

  const first = targets[0];
  const side = String(opts.side || first.side || "enemy");
  let bestInit = null;
  let bestDex = 10;
  let bestMod = null;
  let commonZone = "";
  let commonWaveId = null;

  for (const c of targets) {
    if (c.initiative !== null && c.initiative !== undefined && Number.isFinite(Number(c.initiative))) {
      if (bestInit === null || Number(c.initiative) > bestInit) bestInit = Number(c.initiative);
    }
    const liveDex = typeof getCombatantLiveDexScore === "function" ? getCombatantLiveDexScore(c) : Number(c.dexScore);
    if (Number.isFinite(liveDex) && liveDex > bestDex) bestDex = liveDex;
    const liveMod = typeof getCombatantLiveInitiativeMod === "function" ? getCombatantLiveInitiativeMod(c) : Number(c.initiativeMod);
    if (Number.isFinite(liveMod)) {
      if (bestMod === null || liveMod > bestMod) bestMod = liveMod;
    }
    if (!commonZone && c.zone) commonZone = c.zone;
    if (!commonWaveId && c.waveId) commonWaveId = c.waveId;
  }

  const baseLabel = first.name.replace(/\s+#\d+$/, "").trim() || "Squad";
  const squadName = String(opts.name || "").trim() ||
    _gmRosterNextSquadName(baseLabel + " Squad", enc.squads.map(s => s.name));
  const zone = String(opts.zone !== undefined ? opts.zone : commonZone).trim();
  const waveId = opts.waveId !== undefined ? (opts.waveId || null) : commonWaveId;

  const sq = createGmSquad({
    name: squadName,
    side,
    initiative: opts.initiative !== undefined ? opts.initiative : bestInit,
    initiativeMod: bestMod !== null ? bestMod : _gmRosterDexMod(bestDex),
    dexScore: bestDex,
    zone,
    waveId,
    sourceStatblockId: first.statblockId || null,
    memberIds: targets.map(t => t.id)
  }, Object.assign({}, opts, {
    label: opts.label || ("Group " + targets.length + " combatants into " + squadName)
  }));

  return sq;
}

/* ---------- Statblock Catalog Lazy-Load & Filtering ---------- */

function _gmCollectStatblockCandidates() {
  const { homebrewStatblocks } = listAvailableGmBinderSources();
  const official = (typeof SW5E_STATBLOCKS !== "undefined" && Array.isArray(SW5E_STATBLOCKS))
    ? SW5E_STATBLOCKS.map(sb => ({
      key: "off:" + sb.id,
      name: String(sb.name || "Statblock"),
      source: String(sb.source || "Scum and Villainy"),
      cr: sb.cr !== undefined && sb.cr !== null ? String(sb.cr) : "—",
      ac: Number.isFinite(Number(sb.ac?.value)) ? Math.trunc(Number(sb.ac.value)) : 12,
      hp: Number.isFinite(Number(sb.hp?.average)) ? Math.trunc(Number(sb.hp.average)) : 10,
      creatureType: String(sb.creatureType || ""),
      statblock: sb,
      homebrew: false
    }))
    : [];

  if (_gmRosterUi.sbSourceFilter === "homebrew") return homebrewStatblocks;
  if (_gmRosterUi.sbSourceFilter === "official") return official;
  return homebrewStatblocks.concat(official);
}

function _gmFilterStatblockCandidates(all) {
  const q = String(_gmRosterUi.sbQuery || "").trim().toLowerCase();
  if (!q) return all;
  const tokens = q.split(/\s+/).filter(Boolean);
  return all.filter(item => {
    const hay = (item.name + " " + item.creatureType + " cr " + item.cr + " " + item.source).toLowerCase();
    return tokens.every(t => hay.includes(t));
  });
}

function _gmEnsureStatblockCatalogForRoster() {
  if (typeof SW5E_STATBLOCKS !== "undefined" && Array.isArray(SW5E_STATBLOCKS)) {
    _gmRosterUi.sbLoading = false;
    _gmRosterUi.sbLoadError = "";
    return Promise.resolve();
  }
  if (_gmRosterUi.sbLoading) return Promise.resolve();
  _gmRosterUi.sbLoading = true;
  _gmRosterUi.sbLoadError = "";
  const loader = typeof ensureLazyCatalogs === "function"
    ? ensureLazyCatalogs("statblocks")
    : (typeof loadLazyScript === "function" ? loadLazyScript("catalogs/statblocks.js") : Promise.reject(new Error("Lazy loader unavailable")));
  return loader.then(() => {
    _gmRosterUi.sbLoading = false;
    _gmRosterUi.sbLoadError = "";
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  }).catch(() => {
    _gmRosterUi.sbLoading = false;
    _gmRosterUi.sbLoadError = "Unable to load official statblock catalog offline.";
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
}

/* ---------- Pass 7.17e: Direct Mode-Preserving GM Import Bridges ---------- */

function openGmImportStatblock(trigger = null) {
  const trig = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
  if (typeof openStatblockImportShell === "function") {
    return openStatblockImportShell(trig);
  }
  if (typeof openStatblockImportModal === "function") {
    openStatblockImportModal(trig);
    return Promise.resolve();
  }
  return Promise.resolve();
}

function openGmImportCharacter(trigger = null) {
  const trig = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
  const fileInput = typeof getElementById === "function"
    ? getElementById("characterFile")
    : (typeof document !== "undefined" ? document.getElementById("characterFile") : null);
  if (!fileInput) return false;
  fileInput._gmImportTrigger = trig;
  fileInput.click();
  return true;
}

function _gmEnsureStatblockRegisteredInLibrary(sb, opts = {}) {
  if (!sb || typeof sb !== "object") return null;
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) return null;
  const preferredSlotId = opts.slotId ? String(opts.slotId).trim() : "";
  if (preferredSlotId) {
    const exact = app.slots.find(s => s && s.id === preferredSlotId && s.character?.profile?.isStatblock);
    if (exact) return exact;
  }
  const normName = String(sb.name || "").trim().toLowerCase();
  const normCr = String(sb.cr ?? "").trim().toLowerCase();
  const existing = app.slots.find(s => {
    if (!s || !s.character?.profile?.isStatblock) return false;
    const sSb = s.character.profile.statblock || null;
    if (!sSb) return false;
    if (sb.id && (s.id === sb.id || sSb.id === sb.id)) return true;
    return normName && String(sSb.name || s.name || "").trim().toLowerCase() === normName
      && String(sSb.cr ?? "").trim().toLowerCase() === normCr;
  });
  if (existing) return existing;

  const clonedSb = _gmRosterClone(sb);
  const charObj = typeof statblockToCharacter === "function"
    ? statblockToCharacter(clonedSb)
    : (typeof _gmBuildCustomStatblockSlotCharacter === "function"
        ? _gmBuildCustomStatblockSlotCharacter(clonedSb, clonedSb.name)
        : {
            profile: {
              id: "sb_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
              name: String(clonedSb.name || "Custom Statblock").trim() || "Custom Statblock",
              isStatblock: true,
              statblock: clonedSb
            },
            session: {
              hp: Number.isFinite(Number(clonedSb.hp?.average)) ? Math.max(1, Math.trunc(Number(clonedSb.hp.average))) : 10,
              temp: 0,
              effects: [],
              spent: {},
              limitedSpent: {},
              rechargeSpent: {}
            }
          });

  if (typeof registerLibrarySlotsBatch === "function") {
    const res = registerLibrarySlotsBatch([{
      preferredId: preferredSlotId || String(clonedSb.id || "").trim() || "",
      character: charObj,
      name: charObj.profile.name
    }], { persist: true });
    if (res && Array.isArray(res.createdSlots) && res.createdSlots.length) {
      return res.createdSlots[0];
    }
  }
  if (typeof createCharacterSlot === "function") {
    const rec = createCharacterSlot(charObj, { activate: false, render: false });
    if (rec) return rec;
  }
  return null;
}

function _gmEnsureCharacterSlotRegisteredInLibrary(slot) {
  if (!slot || !slot.character || !slot.character.profile) return slot;
  if (typeof app !== "object" || !app || !Array.isArray(app.slots)) return slot;
  if (slot.id) {
    const existing = app.slots.find(s => s && s.id === slot.id);
    if (existing) return existing;
  }
  const slotName = String(slot.name || slot.character.profile.name || "Character").trim() || "Character";
  if (typeof registerLibrarySlotsBatch === "function") {
    const res = registerLibrarySlotsBatch([{
      preferredId: slot.id || "",
      character: _gmRosterClone(slot.character),
      name: slotName
    }], { persist: true });
    if (res && Array.isArray(res.createdSlots) && res.createdSlots.length) {
      return res.createdSlots[0];
    }
  }
  if (typeof createCharacterSlot === "function") {
    const rec = createCharacterSlot(_gmRosterClone(slot.character), { activate: false, render: false });
    if (rec) return rec;
  }
  return slot;
}

function addImportedStatblocksToGmEncounter(statblocks, opts = {}) {
  const enc = _gmResolveRosterEncounter(opts);
  if (!enc || !Array.isArray(statblocks) || !statblocks.length || typeof addGmCombatant !== "function") {
    return { added: [], encounterName: enc ? enc.name : "", registeredSlotIds: [] };
  }
  const side = opts.side || _gmRosterUi.sbSide || "enemy";
  const targetZone = opts.zone !== undefined
    ? String(opts.zone || "").trim()
    : (enc.zones.includes(_gmRosterUi.sbTargetZone) ? _gmRosterUi.sbTargetZone : "");
  const targetWave = opts.waveId !== undefined
    ? (opts.waveId || null)
    : (enc.waves.find(w => w.id === _gmRosterUi.sbTargetWaveId && !w.deployed)?.id || null);
  const existingNames = enc.combatants.map(c => c.name);
  const added = [];
  const registeredSlotIds = [];
  for (let i = 0; i < statblocks.length; i++) {
    const sb = statblocks[i];
    if (!sb || typeof sb !== "object") continue;
    const libSlot = _gmEnsureStatblockRegisteredInLibrary(sb, {
      slotId: Array.isArray(opts.slotIds) ? opts.slotIds[i] : null
    });
    if (libSlot && libSlot.id) registeredSlotIds.push(libSlot.id);
    const spec = buildGmCombatantFromStatblock(sb, {
      homebrew: !libSlot,
      statblockSlotId: libSlot ? libSlot.id : "",
      side,
      zone: targetZone,
      waveId: targetWave
    });
    if (!spec) continue;
    if (existingNames.some(n => n.toLowerCase() === spec.name.toLowerCase())) {
      spec.name = _gmRosterNextCopyName(spec.name, existingNames);
    }
    const created = addGmCombatant(spec);
    if (created) {
      existingNames.push(created.name || spec.name);
      added.push(created);
    }
  }
  return { added, encounterName: enc.name, registeredSlotIds };
}

function addImportedCharacterSlotToGmEncounter(slot, opts = {}) {
  const enc = _gmResolveRosterEncounter(opts);
  if (!enc || !slot || !slot.character || !slot.character.profile || typeof addGmCombatant !== "function") {
    return { added: null, encounterName: enc ? enc.name : "", registeredSlotId: null };
  }
  const registeredSlot = _gmEnsureCharacterSlotRegisteredInLibrary(slot) || slot;
  let spec = null;
  if (registeredSlot.character.profile.isStatblock && registeredSlot.character.profile.statblock) {
    spec = buildGmCombatantFromStatblock(registeredSlot.character.profile.statblock, {
      homebrew: !registeredSlot.id,
      statblockSlotId: registeredSlot.id || "",
      side: opts.side || _gmRosterUi.sbSide || "enemy"
    });
  } else {
    spec = buildGmCombatantFromLinkedPc(registeredSlot, {
      side: opts.side || _gmRosterUi.binderSide || "party"
    });
  }
  if (!spec) return { added: null, encounterName: enc ? enc.name : "", registeredSlotId: registeredSlot.id || null };
  const existingNames = enc.combatants.map(c => c.name);
  if (existingNames.some(n => n.toLowerCase() === spec.name.toLowerCase())) {
    spec.name = _gmRosterNextCopyName(spec.name, existingNames);
  }
  const created = addGmCombatant(spec);
  return { added: created || null, encounterName: enc.name, registeredSlotId: registeredSlot.id || null };
}

/* ---------- UI Rendering (#gmRosterSlot) ---------- */

function _gmEl(tag, attrs = null, children = null) {
  if (typeof _gmUiEl === "function") return _gmUiEl(tag, attrs, children);
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") el.className = String(v);
      else if (k === "textContent") el.textContent = String(v);
      else if (k === "hidden") el.hidden = Boolean(v);
      else if (k === "disabled") el.disabled = Boolean(v);
      else el.setAttribute(k, v === true ? "" : String(v));
    }
  }
  if (Array.isArray(children)) {
    for (const c of children) {
      if (c === null || c === undefined || c === false) continue;
      el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
  } else if (typeof children === "string") {
    el.textContent = children;
  } else if (children) {
    el.appendChild(children);
  }
  return el;
}

function _gmRosterNotify(msg) {
  if (typeof _syncHostTopBarAndFeedback === "function") {
    _syncHostTopBarAndFeedback(msg);
  } else if (typeof showGmWorkspaceNotice === "function" && msg) {
    showGmWorkspaceNotice(msg);
  }
}

function _gmKindLabel(kind) {
  if (kind === "linked-pc") return "PC";
  if (kind === "linked-companion") return "Companion";
  if (kind === "placeholder") return "Placeholder";
  return "Statblock";
}

function _renderSidePillGroup(currentSide, onSelect, idPrefix) {
  const sides = [
    { id: "party", label: "Party" },
    { id: "enemy", label: "Enemy" },
    { id: "ally", label: "Ally" },
    { id: "neutral", label: "Neutral" }
  ];
  return _gmEl("div", { className: "gmSidePills", role: "group", "aria-label": "Combatant side" }, sides.map(s => {
    const active = currentSide === s.id;
    const btn = _gmEl("button", {
      type: "button",
      id: idPrefix ? (idPrefix + "-" + s.id) : null,
      className: "gmFilterPill" + (active ? " is-selected" : ""),
      "aria-pressed": String(active)
    }, s.label);
    btn.addEventListener("click", () => onSelect(s.id));
    return btn;
  }));
}

function _renderZoneChoicePills(zones, currentZone, onSelect, labelText = "Zone") {
  const opts = [{ id: "", label: "No zone" }].concat(zones.map(z => ({ id: z, label: z })));
  return _gmEl("div", { className: "gmInlineChoiceBar", role: "group", "aria-label": labelText }, [
    _gmEl("span", { className: "gmFieldLabel" }, labelText),
    _gmEl("div", { className: "gmSidePills" }, opts.map(o => {
      const active = (currentZone || "") === o.id;
      const btn = _gmEl("button", {
        type: "button",
        className: "gmFilterPill" + (active ? " is-selected" : ""),
        "data-zone-choice": o.id,
        "aria-pressed": String(active)
      }, o.label);
      btn.addEventListener("click", () => onSelect(o.id));
      return btn;
    }))
  ]);
}

function _renderEncounterSwitcherBar(enc) {
  const encounters = typeof listGmEncounters === "function" ? listGmEncounters() : [];
  const pillsWrap = _gmEl("div", { id: "gmEncounterList", className: "gmEncPillList", role: "group", "aria-label": "Encounters" });

  for (const item of encounters) {
    const pill = _gmEl("button", {
      type: "button",
      className: "gmEncPill" + (item.active ? " is-selected" : ""),
      "data-encounter-id": item.id,
      "aria-pressed": String(item.active)
    }, [
      _gmEl("span", { className: "gmEncPillName" }, item.name),
      _gmEl("span", { className: "gmEncPillCount" }, String(item.combatantCount))
    ]);
    pill.addEventListener("click", () => {
      if (item.active) return;
      _gmRosterUi.renameOpen = false;
      _gmRosterUi.deleteConfirmId = null;
      _gmRosterUi.groupMode = false;
      _gmRosterUi.groupSelectedIds = [];
      _gmRosterUi.editingZoneKey = "";
      _gmRosterUi.stagingWaveId = "";
      _gmRosterUi.sbTargetZone = "";
      _gmRosterUi.sbTargetWaveId = "";
      if (typeof switchGmEncounter === "function") {
        switchGmEncounter(item.id);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Switched to " + item.name + ".");
      }
    });
    pillsWrap.appendChild(pill);
  }

  const newBtn = _gmEl("button", {
    type: "button",
    id: "gmSwitchNewEncBtn",
    className: "gmMiniBtn"
  }, "+ New");
  newBtn.addEventListener("click", () => {
    if (typeof createGmEncounter !== "function") return;
    _gmRosterUi.renameOpen = false;
    _gmRosterUi.deleteConfirmId = null;
    _gmRosterUi.groupMode = false;
    _gmRosterUi.groupSelectedIds = [];
    const nextNum = encounters.length + 1;
    const created = createGmEncounter({ name: "Encounter " + nextNum });
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    _gmRosterNotify("Created encounter " + created.name + ".");
  });

  const renameBtn = _gmEl("button", {
    type: "button",
    id: "gmRenameEncBtn",
    className: "gmMiniBtn" + (_gmRosterUi.renameOpen ? " is-selected" : ""),
    "aria-expanded": String(_gmRosterUi.renameOpen)
  }, "Rename");
  renameBtn.addEventListener("click", () => {
    _gmRosterUi.renameOpen = !_gmRosterUi.renameOpen;
    _gmRosterUi.deleteConfirmId = null;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    if (_gmRosterUi.renameOpen) {
      const inp = document.getElementById("gmRenameEncInput");
      if (inp) { inp.focus(); inp.select(); }
    }
  });

  const dupBtn = _gmEl("button", {
    type: "button",
    id: "gmDuplicateEncBtn",
    className: "gmMiniBtn"
  }, "Duplicate");
  dupBtn.addEventListener("click", () => {
    if (typeof duplicateGmEncounter !== "function") return;
    _gmRosterUi.renameOpen = false;
    _gmRosterUi.deleteConfirmId = null;
    const copy = duplicateGmEncounter(enc.id);
    if (copy) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Duplicated encounter as " + copy.name + ".");
    }
  });

  const delBtn = _gmEl("button", {
    type: "button",
    id: "gmDeleteEncBtn",
    className: "gmMiniBtn gmDangerBtn"
  }, "Delete");
  delBtn.addEventListener("click", () => {
    _gmRosterUi.renameOpen = false;
    _gmRosterUi.deleteConfirmId = _gmRosterUi.deleteConfirmId === enc.id ? null : enc.id;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const bar = _gmEl("div", { id: "gmEncounterSwitcher", className: "gmEncBar" }, [
    _gmEl("div", { className: "gmEncBarRow" }, [
      pillsWrap,
      _gmEl("div", { className: "gmEncActions" }, [newBtn, renameBtn, dupBtn, delBtn])
    ])
  ]);

  if (_gmRosterUi.renameOpen) {
    const input = _gmEl("input", {
      type: "text",
      id: "gmRenameEncInput",
      className: "gmTextInput",
      value: enc.name,
      "aria-label": "Encounter name"
    });
    const saveBtn = _gmEl("button", { type: "submit", id: "gmRenameEncSaveBtn", className: "gmPrimaryBtn gmCompactBtn" }, "Save");
    const cancelBtn = _gmEl("button", { type: "button", className: "gmMiniBtn" }, "Cancel");
    cancelBtn.addEventListener("click", () => {
      _gmRosterUi.renameOpen = false;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    const form = _gmEl("form", { id: "gmRenameEncForm", className: "gmEncInlineForm" }, [input, saveBtn, cancelBtn]);
    form.addEventListener("submit", ev => {
      ev.preventDefault();
      const val = String(input.value || "").trim();
      if (!val) return;
      if (typeof renameGmEncounter === "function") {
        renameGmEncounter(enc.id, val);
        _gmRosterUi.renameOpen = false;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Renamed encounter to " + val + ".");
      }
    });
    bar.appendChild(form);
  }

  if (_gmRosterUi.deleteConfirmId === enc.id) {
    const confirmBtn = _gmEl("button", {
      type: "button",
      id: "gmDeleteEncConfirmBtn",
      className: "gmMiniBtn gmDangerBtn is-solid"
    }, "Confirm delete");
    confirmBtn.addEventListener("click", () => {
      const deadName = enc.name;
      _gmRosterUi.deleteConfirmId = null;
      if (typeof deleteGmEncounter === "function") {
        deleteGmEncounter(enc.id);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Deleted encounter " + deadName + ".");
      }
    });
    const cancelDel = _gmEl("button", { type: "button", className: "gmMiniBtn" }, "Cancel");
    cancelDel.addEventListener("click", () => {
      _gmRosterUi.deleteConfirmId = null;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    bar.appendChild(_gmEl("div", { id: "gmDeleteEncConfirm", className: "gmEncConfirmRow" }, [
      _gmEl("span", { className: "gmEncConfirmText" }, "Delete \"" + enc.name + "\"? This removes its combatants and undo history."),
      _gmEl("div", { className: "gmEncActions" }, [confirmBtn, cancelDel])
    ]));
  }

  return bar;
}

function _renderStatblockResultsInto(container, enc) {
  container.replaceChildren();
  if (_gmRosterUi.sbLoading) {
    container.appendChild(_gmEl("p", { className: "gmRosterHint" }, "Loading SW5e statblock catalog\u2026"));
    return;
  }
  if (_gmRosterUi.sbLoadError) {
    container.appendChild(_gmEl("p", { className: "gmRosterError" }, _gmRosterUi.sbLoadError));
    return;
  }

  const all = _gmCollectStatblockCandidates();
  const filtered = _gmFilterStatblockCandidates(all);

  if (!filtered.length) {
    container.appendChild(_gmEl("p", { className: "gmRosterHint" },
      _gmRosterUi.sbSourceFilter === "homebrew"
        ? "No saved homebrew statblocks in Binder yet."
        : "No statblocks match your search."));
    return;
  }

  const previewItem = filtered.find(x => x.key === _gmRosterUi.sbPreviewKey) || filtered[0];
  if (previewItem) {
    _gmRosterUi.sbPreviewKey = previewItem.key;
    const sb = previewItem.statblock;
    const dexMod = _gmRosterDexMod(sb.scores?.Dexterity);
    const legStr = sb.legendary?.count ? (" \u00b7 " + sb.legendary.count + " Legendary") : "";
    container.appendChild(_gmEl("div", { id: "gmSbPreviewBar", className: "gmSbPreviewBar" }, [
      _gmEl("div", { className: "gmSbPreviewTitle" }, [
        _gmEl("strong", null, previewItem.name),
        _gmEl("span", { className: "gmTag" }, "CR " + previewItem.cr),
        previewItem.homebrew ? _gmEl("span", { className: "gmTag is-inspecting" }, "Homebrew") : null
      ]),
      _gmEl("div", { className: "gmSbPreviewMeta" },
        "AC " + previewItem.ac + " \u00b7 HP " + previewItem.hp + " \u00b7 Init " + _gmRosterSigned(dexMod) +
        (previewItem.creatureType ? (" \u00b7 " + previewItem.creatureType) : "") +
        " \u00b7 " + previewItem.source + legStr)
    ]));
  }

  const spawnCount = Math.max(1, Math.min(20, Math.trunc(Number(_gmRosterUi.sbSpawnCount) || 1)));
  const targetZone = enc.zones.includes(_gmRosterUi.sbTargetZone) ? _gmRosterUi.sbTargetZone : "";
  const targetWave = enc.waves.find(w => w.id === _gmRosterUi.sbTargetWaveId && !w.deployed) || null;

  const cap = 35;
  const shown = filtered.slice(0, cap);
  const list = _gmEl("div", { id: "gmSbPickerList", className: "gmPickerList", role: "list" });

  for (const item of shown) {
    const isSelected = item.key === _gmRosterUi.sbPreviewKey;
    const trigger = _gmEl("button", {
      type: "button",
      className: "gmPickerTrigger" + (isSelected ? " is-selected" : ""),
      "aria-pressed": String(isSelected)
    }, [
      _gmEl("span", { className: "gmPickerTitle" }, item.name),
      _gmEl("span", { className: "gmPickerMeta" }, "CR " + item.cr + " \u00b7 AC " + item.ac + " \u00b7 HP " + item.hp + " \u00b7 " + item.source)
    ]);
    trigger.addEventListener("click", () => {
      _gmRosterUi.sbPreviewKey = item.key;
      _renderStatblockResultsInto(container, enc);
    });

    const addLabel = spawnCount >= 2 ? ("Spawn \u00d7" + spawnCount) : "Add";
    const addBtn = _gmEl("button", {
      type: "button",
      className: "gmMiniBtn gmAddActionBtn",
      "data-statblock-key": item.key
    }, addLabel);
    addBtn.addEventListener("click", () => {
      if (spawnCount >= 2) {
        const sq = spawnGmSquadFromStatblock(item.statblock, {
          homebrew: item.homebrew,
          side: _gmRosterUi.sbSide,
          count: spawnCount,
          zone: targetZone,
          waveId: targetWave ? targetWave.id : null
        });
        if (sq) {
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Spawned " + sq.name + " (\u00d7" + spawnCount + ")" + (targetWave ? (" in " + targetWave.name) : "") + ".");
        }
        return;
      }

      if (typeof addGmCombatant !== "function") return;
      const spec = buildGmCombatantFromStatblock(item.statblock, {
        homebrew: item.homebrew,
        side: _gmRosterUi.sbSide,
        zone: targetZone || (targetWave ? targetWave.zone : ""),
        waveId: targetWave ? targetWave.id : null
      });
      if (!spec) return;
      const existingNames = enc.combatants.map(c => c.name);
      if (existingNames.some(n => n.toLowerCase() === spec.name.toLowerCase())) {
        spec.name = _gmRosterNextCopyName(spec.name, existingNames);
      }
      const created = addGmCombatant(spec);
      if (created) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Added " + created.name + (targetWave ? (" to " + targetWave.name) : "") + ".");
      }
    });

    list.appendChild(_gmEl("div", { className: "gmPickerRow", role: "listitem" }, [trigger, addBtn]));
  }

  container.appendChild(list);
  if (filtered.length > cap) {
    container.appendChild(_gmEl("p", { className: "gmRosterHint" },
      "Showing " + cap + " of " + filtered.length + " statblocks \u2014 refine your search to narrow results."));
  }
}

function _renderAddCombatantPanel(enc) {
  const tabs = [
    { id: "placeholder", label: "Player Placeholder" },
    { id: "binder", label: "Binder PC / Companion" },
    { id: "statblock", label: "Statblock / Squad" }
  ];

  const tabBar = _gmEl("div", { className: "gmAddTabs", role: "tablist", "aria-label": "Combatant source" }, tabs.map(t => {
    const active = _gmRosterUi.addTab === t.id;
    const btn = _gmEl("button", {
      type: "button",
      id: "gmAddTab-" + t.id,
      role: "tab",
      className: "gmFilterPill" + (active ? " is-selected" : ""),
      "aria-selected": String(active)
    }, t.label);
    btn.addEventListener("click", () => {
      _gmRosterUi.addTab = t.id;
      if (t.id === "statblock") {
        _gmEnsureStatblockCatalogForRoster();
      }
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    return btn;
  }));

  const body = _gmEl("div", { className: "gmAddBody" });

  if (_gmRosterUi.addTab === "placeholder") {
    const nameIn = _gmEl("input", { type: "text", id: "gmPhName", className: "gmTextInput", placeholder: "e.g. Han Solo", required: true });
    const levelIn = _gmEl("input", { type: "number", id: "gmPhLevel", className: "gmNumInput", placeholder: "1\u201320", min: "1", max: "20" });
    const acIn = _gmEl("input", { type: "number", id: "gmPhAc", className: "gmNumInput", value: "14", min: "0", max: "40" });
    const hpIn = _gmEl("input", { type: "number", id: "gmPhMaxHp", className: "gmNumInput", value: "28", min: "1", max: "999" });
    const modIn = _gmEl("input", { type: "number", id: "gmPhInitMod", className: "gmNumInput", value: "2", min: "-10", max: "30" });
    const initIn = _gmEl("input", { type: "number", id: "gmPhInit", className: "gmNumInput", placeholder: "\u2014", min: "-10", max: "50" });

    const sideGroup = _renderSidePillGroup(_gmRosterUi.phSide, nextSide => {
      _gmRosterUi.phSide = nextSide;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }, "gmPhSide");

    const submitBtn = _gmEl("button", {
      type: "submit",
      id: "gmAddPlaceholderSubmitBtn",
      className: "gmPrimaryBtn gmCompactBtn"
    }, "Add to encounter");

    const form = _gmEl("form", { id: "gmAddPlaceholderForm", className: "gmAddForm" }, [
      _gmEl("div", { className: "gmFormRow" }, [
        _gmEl("label", { className: "gmField gmFieldGrow", for: "gmPhName" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Name"),
          nameIn
        ]),
        _gmEl("div", { className: "gmField" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Side"),
          sideGroup
        ])
      ]),
      _gmEl("div", { className: "gmFormNumGrid" }, [
        _gmEl("label", { className: "gmField", for: "gmPhLevel" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Level"),
          levelIn
        ]),
        _gmEl("label", { className: "gmField", for: "gmPhAc" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "AC"),
          acIn
        ]),
        _gmEl("label", { className: "gmField", for: "gmPhMaxHp" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Max HP"),
          hpIn
        ]),
        _gmEl("label", { className: "gmField", for: "gmPhInitMod" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Init Mod"),
          modIn
        ]),
        _gmEl("label", { className: "gmField", for: "gmPhInit" }, [
          _gmEl("span", { className: "gmFieldLabel" }, "Initiative"),
          initIn
        ])
      ]),
      _gmEl("div", { className: "gmFormActions" }, [submitBtn])
    ]);

    form.addEventListener("submit", ev => {
      ev.preventDefault();
      if (typeof addGmCombatant !== "function") return;
      const spec = buildGmCombatantFromPlaceholder({
        name: nameIn.value,
        side: _gmRosterUi.phSide,
        level: levelIn.value,
        ac: acIn.value,
        maxHp: hpIn.value,
        initiativeMod: modIn.value,
        initiative: initIn.value
      });
      const created = addGmCombatant(spec);
      if (created) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Added " + created.name + ".");
      }
    });
    body.appendChild(form);
  } else if (_gmRosterUi.addTab === "binder") {
    const { pcs, companions } = listAvailableGmBinderSources();
    const binderImportBtn = _gmEl("button", {
      type: "button",
      id: "gmBinderImportCharBtn",
      className: "gmMiniBtn gmAddActionBtn"
    }, "Import character");
    binderImportBtn.addEventListener("click", () => openGmImportCharacter(binderImportBtn));
    body.appendChild(_gmEl("div", { className: "gmRosterImportBar" }, [
      _gmEl("span", { className: "gmRosterHint" },
        pcs.length || companions.length
          ? "Add a saved character or companion, or import a JSON file directly into GM Mode."
          : "No saved characters or companions in your library yet. Import a character JSON or add a Player Placeholder."),
      binderImportBtn
    ]));
    if (pcs.length || companions.length) {
      const binderSideBar = _renderSidePillGroup(_gmRosterUi.binderSide, nextSide => {
        _gmRosterUi.binderSide = nextSide;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }, "gmBinderSide");
      body.appendChild(_gmEl("div", { id: "gmBinderSideBar", className: "gmInlineChoiceBar" }, [
        _gmEl("span", { className: "gmFieldLabel" }, "Add as side"),
        binderSideBar
      ]));
      const list = _gmEl("div", { id: "gmBinderPickerList", className: "gmPickerList", role: "list" });
      for (const pc of pcs) {
        const alreadyIn = enc.combatants.some(c => c.kind === "linked-pc" && !c.detached && c.slotId === pc.slotId);
        const addBtn = _gmEl("button", {
          type: "button",
          className: "gmMiniBtn gmAddActionBtn",
          "data-binder-slot-id": pc.slotId,
          "data-binder-add-mode": alreadyIn ? "copy" : "live"
        }, alreadyIn ? "Add copy" : "Add PC");
        addBtn.addEventListener("click", () => {
          if (typeof addGmCombatant !== "function") return;
          const copyName = alreadyIn
            ? _gmRosterNextCopyName(pc.name, enc.combatants.map(c => c.name))
            : null;
          const spec = buildGmCombatantFromLinkedPc(pc.slot, {
            side: _gmRosterUi.binderSide,
            detached: alreadyIn,
            name: copyName
          });
          if (!spec) return;
          const created = addGmCombatant(spec);
          if (created) {
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            const sideTxt = typeof _gmSideLabel === "function" ? _gmSideLabel(created.side) : created.side;
            _gmRosterNotify(
              alreadyIn
                ? ("Added independent copy " + created.name + " (" + sideTxt + "; detached from live sheet).")
                : ("Added " + created.name + " (" + sideTxt + ") from Binder.")
            );
          }
        });
        list.appendChild(_gmEl("div", { className: "gmPickerRow", role: "listitem" }, [
          _gmEl("div", { className: "gmPickerStatic" }, [
            _gmEl("span", { className: "gmPickerTitle" }, pc.name),
            _gmEl("span", { className: "gmPickerMeta" },
              (pc.subtitle ? (pc.subtitle + " \u00b7 ") : "") +
              "AC " + pc.ac + " \u00b7 HP " + pc.hp + "/" + pc.maxHp + " \u00b7 Init " + _gmRosterSigned(pc.initiativeMod) +
              (alreadyIn ? " \u00b7 In encounter (copy is independent)" : ""))
          ]),
          addBtn
        ]));
      }
      for (const comp of companions) {
        const addBtn = _gmEl("button", {
          type: "button",
          className: "gmMiniBtn gmAddActionBtn",
          "data-binder-companion-id": comp.companionId
        }, "Add companion");
        addBtn.addEventListener("click", () => {
          if (typeof addGmCombatant !== "function") return;
          const spec = buildGmCombatantFromLinkedCompanion(comp.slot, comp.companion, { side: _gmRosterUi.binderSide });
          if (!spec) return;
          const created = addGmCombatant(spec);
          if (created) {
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            const sideTxt = typeof _gmSideLabel === "function" ? _gmSideLabel(created.side) : created.side;
            _gmRosterNotify("Added companion " + created.name + " (" + sideTxt + ").");
          }
        });
        list.appendChild(_gmEl("div", { className: "gmPickerRow", role: "listitem" }, [
          _gmEl("div", { className: "gmPickerStatic" }, [
            _gmEl("span", { className: "gmPickerTitle" }, comp.name + " (Companion of " + comp.ownerName + ")"),
            _gmEl("span", { className: "gmPickerMeta" },
              "AC " + comp.ac + " \u00b7 HP " + comp.hp + "/" + comp.maxHp + " \u00b7 Init " + _gmRosterSigned(comp.initiativeMod))
          ]),
          addBtn
        ]));
      }
      body.appendChild(list);
    }
  } else {
    // Statblock / Squad tab (lazy-loads catalogs/statblocks.js on demand)
    if (typeof SW5E_STATBLOCKS === "undefined" && !_gmRosterUi.sbLoading && !_gmRosterUi.sbLoadError) {
      _gmEnsureStatblockCatalogForRoster();
    }
    const resultsHost = _gmEl("div", { id: "gmSbResultsWrap", className: "gmSbResultsWrap" });
    const searchIn = _gmEl("input", {
      type: "search",
      id: "gmSbSearchInput",
      className: "gmTextInput",
      value: _gmRosterUi.sbQuery,
      placeholder: "Search official & homebrew statblocks (name, CR, type)\u2026",
      "aria-label": "Search statblocks"
    });
    searchIn.addEventListener("input", () => {
      _gmRosterUi.sbQuery = searchIn.value;
      _renderStatblockResultsInto(resultsHost, enc);
    });

    const sourceFilters = [
      { id: "all", label: "All" },
      { id: "official", label: "Official" },
      { id: "homebrew", label: "Homebrew" }
    ];
    const sourceBar = _gmEl("div", { className: "gmSidePills", role: "group", "aria-label": "Statblock source filter" }, sourceFilters.map(f => {
      const active = _gmRosterUi.sbSourceFilter === f.id;
      const btn = _gmEl("button", {
        type: "button",
        id: "gmSbFilter-" + f.id,
        className: "gmFilterPill" + (active ? " is-selected" : ""),
        "aria-pressed": String(active)
      }, f.label);
      btn.addEventListener("click", () => {
        _gmRosterUi.sbSourceFilter = f.id;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      return btn;
    }));

    const sideBar = _renderSidePillGroup(_gmRosterUi.sbSide, nextSide => {
      _gmRosterUi.sbSide = nextSide;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }, "gmSbSide");

    // Pass 7.5: Squad Spawn Count bar (Solo x1 or Squad x2..x20)
    const curCount = Math.max(1, Math.min(20, Math.trunc(Number(_gmRosterUi.sbSpawnCount) || 1)));
    const presets = [
      { n: 1, label: "Solo" },
      { n: 2, label: "\u00d72" },
      { n: 4, label: "\u00d74" },
      { n: 6, label: "\u00d76" },
      { n: 8, label: "\u00d78" }
    ];
    const countInput = _gmEl("input", {
      type: "number",
      id: "gmSbSpawnCount",
      className: "gmInitInput gmSpawnCountInput",
      value: String(curCount),
      min: "1",
      max: "20",
      "aria-label": "Spawn count (1 for solo, 2 to 20 for squad)"
    });
    countInput.addEventListener("change", () => {
      const n = Number(countInput.value);
      _gmRosterUi.sbSpawnCount = Number.isFinite(n) ? Math.max(1, Math.min(20, Math.trunc(n))) : 1;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });

    const spawnBar = _gmEl("div", { id: "gmSbSpawnBar", className: "gmSpawnBar" }, [
      _gmEl("span", { className: "gmFieldLabel" }, curCount >= 2 ? ("Squad (\u00d7" + curCount + ")") : "Spawn"),
      _gmEl("div", { className: "gmSidePills", role: "group", "aria-label": "Squad spawn count" }, presets.map(p => {
        const active = curCount === p.n;
        const btn = _gmEl("button", {
          type: "button",
          id: "gmSbCount-" + p.n,
          className: "gmFilterPill" + (active ? " is-selected" : ""),
          "aria-pressed": String(active)
        }, p.label);
        btn.addEventListener("click", () => {
          _gmRosterUi.sbSpawnCount = p.n;
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        });
        return btn;
      })),
      countInput
    ]);

    const sbImportBtn = _gmEl("button", {
      type: "button",
      id: "gmSbImportBtn",
      className: "gmMiniBtn gmAddActionBtn"
    }, "Import statblock");
    sbImportBtn.addEventListener("click", () => openGmImportStatblock(sbImportBtn));

    const toolbarChildren = [
      _gmEl("div", { className: "gmSbSearchRow" }, [searchIn, sbImportBtn]),
      _gmEl("div", { className: "gmSbFilterRow" }, [sourceBar, sideBar]),
      spawnBar
    ];

    if (enc.zones.length) {
      toolbarChildren.push(_renderZoneChoicePills(enc.zones, _gmRosterUi.sbTargetZone, nextZ => {
        _gmRosterUi.sbTargetZone = nextZ;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }, "Zone"));
    }

    const undeployedWaves = enc.waves.filter(w => !w.deployed);
    if (undeployedWaves.length) {
      const waveOpts = [{ id: "", label: "Live now" }].concat(undeployedWaves.map(w => ({ id: w.id, label: w.name })));
      toolbarChildren.push(_gmEl("div", { className: "gmInlineChoiceBar", role: "group", "aria-label": "Target reinforcement wave" }, [
        _gmEl("span", { className: "gmFieldLabel" }, "Stage in"),
        _gmEl("div", { className: "gmSidePills" }, waveOpts.map(wo => {
          const active = (_gmRosterUi.sbTargetWaveId || "") === wo.id;
          const btn = _gmEl("button", {
            type: "button",
            className: "gmFilterPill" + (active ? " is-selected" : ""),
            "data-sb-wave-target": wo.id,
            "aria-pressed": String(active)
          }, wo.label);
          btn.addEventListener("click", () => {
            _gmRosterUi.sbTargetWaveId = wo.id;
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          });
          return btn;
        }))
      ]));
    }

    body.appendChild(_gmEl("div", { className: "gmSbToolbar" }, toolbarChildren));
    _renderStatblockResultsInto(resultsHost, enc);
    body.appendChild(resultsHost);
  }

  return _gmEl("div", { id: "gmAddCombatantPanel", className: "gmAddPanel" }, [tabBar, body]);
}

function _renderZonesPanel(enc) {
  const input = _gmEl("input", {
    type: "text",
    id: "gmNewZoneInput",
    className: "gmTextInput",
    placeholder: "e.g. Hangar Bay, Upper Catwalk",
    "aria-label": "New zone name"
  });
  const addBtn = _gmEl("button", {
    type: "submit",
    id: "gmAddZoneBtn",
    className: "gmPrimaryBtn gmCompactBtn"
  }, "Add zone");
  const form = _gmEl("form", { id: "gmAddZoneForm", className: "gmZoneForm" }, [input, addBtn]);
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const val = String(input.value || "").trim();
    if (!val || typeof addGmZone !== "function") return;
    addGmZone(val);
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    _gmRosterNotify("Added zone " + val + ".");
  });

  const chips = enc.zones.length
    ? _gmEl("div", { id: "gmZoneChipList", className: "gmZoneChipList", role: "list" }, enc.zones.map(z => {
      const rmBtn = _gmEl("button", {
        type: "button",
        className: "gmZoneRemoveBtn",
        "data-remove-zone": z,
        "aria-label": "Remove zone " + z
      }, "\u00d7");
      rmBtn.addEventListener("click", () => {
        if (typeof removeGmZone !== "function") return;
        if (_gmRosterUi.sbTargetZone === z) _gmRosterUi.sbTargetZone = "";
        if (_gmRosterUi.newWaveZone === z) _gmRosterUi.newWaveZone = "";
        removeGmZone(z);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Removed zone " + z + ".");
      });
      return _gmEl("span", { className: "gmZoneChip", role: "listitem" }, [
        _gmEl("span", null, z),
        rmBtn
      ]);
    }))
    : _gmEl("p", { className: "gmRosterHint" }, "No zones yet. Add optional encounter areas to tag squads, combatants, and reinforcement waves.");

  return _gmEl("div", { id: "gmZonesPanel", className: "gmSubPanel" }, [
    _gmEl("div", { className: "gmSubPanelHead" }, [
      _gmEl("strong", { className: "gmSubPanelTitle" }, "Zones"),
      _gmEl("span", { className: "gmTag" }, String(enc.zones.length))
    ]),
    form,
    chips
  ]);
}

function _renderSquadRosterRow(enc, sq, members) {
  const sideLabel = typeof _gmSideLabel === "function" ? _gmSideLabel(sq.side) : sq.side;
  const sideClass = sq.side === "party" || sq.side === "ally"
    ? "gmTag is-party"
    : (sq.side === "enemy" ? "gmTag is-enemy" : "gmTag");

  const resolved = typeof resolveGmSquadInitiative === "function"
    ? resolveGmSquadInitiative(sq, members)
    : { initiative: sq.initiative, initiativeMod: sq.initiativeMod, dexScore: sq.dexScore };
  const activeCount = members.filter(m => !m.defeated && !m.staged).length;
  const first = members[0] || null;
  const zoneKey = "squad:" + sq.id;
  const editingZone = _gmRosterUi.editingZoneKey === zoneKey;
  const editingSide = _gmRosterUi.editingSideKey === zoneKey;

  const initInput = _gmEl("input", {
    type: "number",
    className: "gmInitInput",
    value: resolved.initiative !== null && resolved.initiative !== undefined ? String(resolved.initiative) : "",
    placeholder: "\u2014",
    min: "-10",
    max: "60",
    "data-squad-init-id": sq.id,
    "aria-label": "Shared initiative for " + sq.name
  });
  const commitInit = () => {
    const raw = String(initInput.value || "").trim();
    const nextVal = raw === "" ? null : Number(raw);
    if (nextVal !== null && !Number.isFinite(nextVal)) return;
    if (nextVal === resolved.initiative) return;
    if (typeof setGmSquadInitiative === "function") {
      setGmSquadInitiative(sq.id, nextVal);
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Updated initiative for " + sq.name + ".");
    }
  };
  initInput.addEventListener("change", commitInit);
  initInput.addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      commitInit();
    }
  });

  const actions = [
    _gmEl("label", { className: "gmInitField" }, [
      _gmEl("span", { className: "gmInitFieldLabel" }, "Init"),
      initInput
    ])
  ];

  const sideBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn" + (editingSide ? " is-selected" : ""),
    "data-edit-squad-side-id": sq.id,
    "aria-expanded": String(editingSide),
    "aria-label": "Change side for " + sq.name + " (currently " + sideLabel + ")"
  }, "Side: " + sideLabel);
  sideBtn.addEventListener("click", () => {
    _gmRosterUi.editingSideKey = editingSide ? "" : zoneKey;
    if (_gmRosterUi.editingSideKey) _gmRosterUi.editingZoneKey = "";
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
  actions.push(sideBtn);

  if (enc.zones.length) {
    const zBtn = _gmEl("button", {
      type: "button",
      className: "gmMiniBtn" + (editingZone ? " is-selected" : ""),
      "data-edit-squad-zone-id": sq.id,
      "aria-expanded": String(editingZone)
    }, sq.zone ? ("Zone: " + sq.zone) : "Zone");
    zBtn.addEventListener("click", () => {
      _gmRosterUi.editingZoneKey = editingZone ? "" : zoneKey;
      if (_gmRosterUi.editingZoneKey) _gmRosterUi.editingSideKey = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    actions.push(zBtn);
  }

  const sqSrBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn gmRestMiniBtn",
    "data-short-rest-squad-id": sq.id,
    "aria-label": "Short rest for " + sq.name,
    title: "Short rest"
  }, "SR");
  sqSrBtn.addEventListener("click", () => {
    if (typeof shortRestGmSquad !== "function") return;
    const res = shortRestGmSquad(sq.id);
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Short rest applied to " + sq.name + ".");
    }
  });

  const sqLrBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn gmRestMiniBtn",
    "data-long-rest-squad-id": sq.id,
    "aria-label": "Long rest for " + sq.name,
    title: "Long rest"
  }, "LR");
  sqLrBtn.addEventListener("click", () => {
    if (typeof longRestGmSquad !== "function") return;
    const res = longRestGmSquad(sq.id);
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Long rest applied to " + sq.name + ".");
    }
  });
  actions.push(sqSrBtn, sqLrBtn);

  const ungroupBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn",
    "data-ungroup-squad-id": sq.id
  }, "Ungroup");
  ungroupBtn.addEventListener("click", () => {
    if (typeof ungroupGmSquad !== "function") return;
    const sqName = sq.name;
    if (ungroupGmSquad(sq.id)) {
      if (_gmRosterUi.editingZoneKey === zoneKey) _gmRosterUi.editingZoneKey = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Ungrouped " + sqName + " into solo combatants.");
    }
  });
  actions.push(ungroupBtn);

  const metaParts = [];
  const firstCrXp = first && typeof resolveGmCombatantCrXp === "function" ? resolveGmCombatantCrXp(first) : null;
  if (firstCrXp && firstCrXp.cr !== null) metaParts.push("CR " + firstCrXp.cr);
  if (first) metaParts.push("AC " + first.ac + " \u00b7 HP " + first.maxHp);
  metaParts.push("Init " + _gmRosterSigned(resolved.initiativeMod));
  metaParts.push(activeCount + "/" + members.length + " active");

  const squadTurnKey = typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(sq.id) : ("squad:" + sq.id);
  const canInspectSquad = activeCount > 0;
  const isSquadPreviewing = Boolean(
    canInspectSquad &&
    !enc.started &&
    typeof getGmPrepPreviewTurnKey === "function" &&
    getGmPrepPreviewTurnKey(enc) === squadTurnKey
  );
  const squadNameBtn = _gmEl("button", {
    type: "button",
    className: "gmRosterNameBtn" + (canInspectSquad ? "" : " is-disabled") + (isSquadPreviewing ? " is-previewing" : ""),
    "data-gm-inspect-turn": canInspectSquad ? squadTurnKey : null,
    "aria-current": isSquadPreviewing ? "true" : null,
    "aria-label": !canInspectSquad ? (sq.name + " (no active squad members in turn order)") : null,
    disabled: !canInspectSquad
  }, sq.name);
  if (canInspectSquad) {
    squadNameBtn.addEventListener("click", () => {
      if (typeof inspectGmCombatantTurnView === "function") {
        inspectGmCombatantTurnView(squadTurnKey, { openTurnView: true, closeRosterDrawer: true });
      } else if (typeof setGmInspectedTurnKey === "function") {
        setGmInspectedTurnKey(squadTurnKey);
      }
    });
  }

  const rowBody = [
    _gmEl("div", { className: "gmRosterRowMain" }, [
      _gmEl("div", { className: "gmRosterRowInfo" }, [
        _gmEl("div", { className: "gmRosterRowTop" }, [
          squadNameBtn,
          _gmEl("span", { className: sideClass }, sideLabel),
          _gmEl("span", { className: "gmTag is-inspecting" }, "Squad \u00d7" + members.length),
          !canInspectSquad ? _gmEl("span", { className: "gmTag is-muted", "data-gm-roster-status-cue": "no-active-squad" }, "No active members") : null,
          sq.zone ? _gmEl("span", { className: "gmTag" }, sq.zone) : null
        ]),
        _gmEl("div", { className: "gmRosterMeta" }, metaParts.join(" \u00b7 "))
      ]),
      _gmEl("div", { className: "gmRosterRowActions" }, actions)
    ])
  ];

  if (editingSide) {
    rowBody.push(_gmEl("div", {
      className: "gmInlineChoiceBar",
      "data-gm-roster-side-editor": sq.id
    }, [
      _gmEl("span", { className: "gmFieldLabel" }, "Change side"),
      _renderSidePillGroup(sq.side, nextSide => {
        _gmRosterUi.editingSideKey = "";
        if (typeof setGmSquadSide === "function") {
          const res = setGmSquadSide(sq.id, nextSide);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          if (res && res.ok) {
            const nextLbl = typeof _gmSideLabel === "function" ? _gmSideLabel(nextSide) : nextSide;
            _gmRosterNotify("Changed " + sq.name + " side to " + nextLbl + ".");
          }
        }
      }, "gmRosterSqSide-" + sq.id)
    ]));
  }

  if (editingZone && enc.zones.length) {
    rowBody.push(_renderZoneChoicePills(enc.zones, sq.zone, nextZone => {
      setGmSquadZone(sq.id, nextZone);
      _gmRosterUi.editingZoneKey = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify(nextZone ? ("Tagged " + sq.name + " in " + nextZone + ".") : ("Cleared zone on " + sq.name + "."));
    }, "Assign zone"));
  }

  return _gmEl("div", {
    className: "gmRosterRow gmSquadRosterRow",
    role: "listitem",
    "data-roster-squad-id": sq.id
  }, rowBody);
}

function _renderSoloRosterRow(enc, c) {
  const sideLabel = typeof _gmSideLabel === "function" ? _gmSideLabel(c.side) : c.side;
  const sideClass = c.side === "party" || c.side === "ally"
    ? "gmTag is-party"
    : (c.side === "enemy" ? "gmTag is-enemy" : "gmTag");
  const zoneKey = "combatant:" + c.id;
  const editingZone = _gmRosterUi.editingZoneKey === zoneKey;
  const editingSide = _gmRosterUi.editingSideKey === zoneKey;
  const isGroupSelected = _gmRosterUi.groupMode && _gmRosterUi.groupSelectedIds.includes(c.id);

  const initInput = _gmEl("input", {
    type: "number",
    className: "gmInitInput",
    value: c.initiative !== null && c.initiative !== undefined ? String(c.initiative) : "",
    placeholder: "\u2014",
    min: "-10",
    max: "60",
    "data-combatant-init-id": c.id,
    "aria-label": "Initiative for " + c.name
  });
  const commitInit = () => {
    const raw = String(initInput.value || "").trim();
    const nextVal = raw === "" ? null : Number(raw);
    if (nextVal !== null && !Number.isFinite(nextVal)) return;
    if (nextVal === c.initiative) return;
    if (typeof setGmCombatantInitiative === "function") {
      setGmCombatantInitiative(c.id, nextVal);
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Updated initiative for " + c.name + ".");
    }
  };
  initInput.addEventListener("change", commitInit);
  initInput.addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      commitInit();
    }
  });

  const actions = [];

  if (_gmRosterUi.groupMode) {
    const selBtn = _gmEl("button", {
      type: "button",
      className: "gmMiniBtn" + (isGroupSelected ? " is-selected" : ""),
      "data-group-select-id": c.id,
      "aria-pressed": String(isGroupSelected)
    }, isGroupSelected ? "Selected" : "Select");
    selBtn.addEventListener("click", () => {
      if (isGroupSelected) {
        _gmRosterUi.groupSelectedIds = _gmRosterUi.groupSelectedIds.filter(id => id !== c.id);
      } else {
        _gmRosterUi.groupSelectedIds = _gmRosterUi.groupSelectedIds.concat([c.id]);
      }
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    actions.push(selBtn);
  }

  if (c.kind === "placeholder" && c.side === "party") {
    const lvlInput = _gmEl("input", {
      type: "number",
      className: "gmInitInput gmLevelInput",
      value: c.level !== undefined && c.level !== null ? String(c.level) : "",
      placeholder: "\u2014",
      min: "1",
      max: "20",
      "data-combatant-level-id": c.id,
      "aria-label": "Level for " + c.name
    });
    const commitLvl = () => {
      const raw = String(lvlInput.value || "").trim();
      const nextVal = raw === "" ? null : Number(raw);
      if (nextVal !== null && (!Number.isFinite(nextVal) || Math.trunc(nextVal) < 1)) return;
      const clamped = nextVal !== null ? Math.min(20, Math.trunc(nextVal)) : null;
      if (clamped === (c.level ?? null)) return;
      if (typeof setGmCombatantLevel === "function") {
        setGmCombatantLevel(c.id, clamped);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify(clamped !== null ? ("Set " + c.name + " to Level " + clamped + ".") : ("Cleared level on " + c.name + "."));
      }
    };
    lvlInput.addEventListener("change", commitLvl);
    lvlInput.addEventListener("keydown", ev => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        commitLvl();
      }
    });
    actions.push(_gmEl("label", { className: "gmInitField" }, [
      _gmEl("span", { className: "gmInitFieldLabel" }, "Lvl"),
      lvlInput
    ]));
  }

  actions.push(_gmEl("label", { className: "gmInitField" }, [
    _gmEl("span", { className: "gmInitFieldLabel" }, "Init"),
    initInput
  ]));

  const sideBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn" + (editingSide ? " is-selected" : ""),
    "data-edit-combatant-side-id": c.id,
    "aria-expanded": String(editingSide),
    "aria-label": "Change side for " + c.name + " (currently " + sideLabel + ")"
  }, "Side: " + sideLabel);
  sideBtn.addEventListener("click", () => {
    _gmRosterUi.editingSideKey = editingSide ? "" : zoneKey;
    if (_gmRosterUi.editingSideKey) _gmRosterUi.editingZoneKey = "";
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
  actions.push(sideBtn);

  if (enc.zones.length) {
    const zBtn = _gmEl("button", {
      type: "button",
      className: "gmMiniBtn" + (editingZone ? " is-selected" : ""),
      "data-edit-combatant-zone-id": c.id,
      "aria-expanded": String(editingZone)
    }, c.zone ? ("Zone: " + c.zone) : "Zone");
    zBtn.addEventListener("click", () => {
      _gmRosterUi.editingZoneKey = editingZone ? "" : zoneKey;
      if (_gmRosterUi.editingZoneKey) _gmRosterUi.editingSideKey = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    actions.push(zBtn);
  }

  const srBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn gmRestMiniBtn",
    "data-short-rest-combatant-id": c.id,
    "aria-label": "Short rest for " + c.name,
    title: "Short rest"
  }, "SR");
  srBtn.addEventListener("click", () => {
    if (typeof shortRestGmCombatant !== "function") return;
    const res = shortRestGmCombatant(c.id);
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Short rest applied to " + c.name + ".");
    }
  });

  const lrBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn gmRestMiniBtn",
    "data-long-rest-combatant-id": c.id,
    "aria-label": "Long rest for " + c.name,
    title: "Long rest"
  }, "LR");
  lrBtn.addEventListener("click", () => {
    if (typeof longRestGmCombatant !== "function") return;
    const res = longRestGmCombatant(c.id);
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Long rest applied to " + c.name + ".");
    }
  });
  actions.push(srBtn, lrBtn);

  const dupBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn",
    "data-duplicate-combatant-id": c.id
  }, "Duplicate");
  dupBtn.addEventListener("click", () => {
    const wasLiveLinked = (c.kind === "linked-pc" || c.kind === "linked-companion") && !c.detached;
    const copy = duplicateGmCombatant(c.id);
    if (copy) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify(
        wasLiveLinked && copy.detached
          ? ("Duplicated " + c.name + " as independent copy " + copy.name + " (detached from live sheet).")
          : ("Duplicated " + c.name + " as " + copy.name + ".")
      );
    }
  });

  const removeBtn = _gmEl("button", {
    type: "button",
    className: "gmMiniBtn gmDangerBtn",
    "data-remove-combatant-id": c.id
  }, "Remove");
  removeBtn.addEventListener("click", () => {
    if (typeof removeGmCombatant !== "function") return;
    const removedName = c.name;
    if (removeGmCombatant(c.id)) {
      _gmRosterUi.groupSelectedIds = _gmRosterUi.groupSelectedIds.filter(id => id !== c.id);
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Removed " + removedName + ".");
    }
  });

  actions.push(dupBtn, removeBtn);

  const soloTurnKey = typeof gmTurnKeyForCombatant === "function" ? gmTurnKeyForCombatant(c.id) : ("combatant:" + c.id);
  const canInspectSolo = !c.defeated && !c.staged;
  const isSoloPreviewing = Boolean(
    canInspectSolo &&
    !enc.started &&
    typeof getGmPrepPreviewTurnKey === "function" &&
    getGmPrepPreviewTurnKey(enc) === soloTurnKey
  );
  const soloNameBtn = _gmEl("button", {
    type: "button",
    className: "gmRosterNameBtn" + (canInspectSolo ? "" : " is-disabled") + (isSoloPreviewing ? " is-previewing" : ""),
    "data-gm-inspect-turn": canInspectSolo ? soloTurnKey : null,
    "aria-current": isSoloPreviewing ? "true" : null,
    "aria-label": !canInspectSolo ? (c.name + (c.defeated ? " (defeated; not in active turn order)" : " (staged; not in active turn order)")) : null,
    disabled: !canInspectSolo
  }, c.name);
  if (canInspectSolo) {
    soloNameBtn.addEventListener("click", () => {
      if (typeof inspectGmCombatantTurnView === "function") {
        inspectGmCombatantTurnView(soloTurnKey, { openTurnView: true, closeRosterDrawer: true });
      } else if (typeof setGmInspectedTurnKey === "function") {
        setGmInspectedTurnKey(soloTurnKey);
      }
    });
  }

  const isDetachedCombatant = Boolean(
    c.detached || (typeof resolveCombatantActor === "function" && resolveCombatantActor(c)?.detached)
  );
  const reconcilingDetached = _gmRosterUi.reconcilingDetachedId === c.id;
  const availablePcSlotsForLink = (isDetachedCombatant && c.kind === "linked-pc" && typeof app === "object" && app && Array.isArray(app.slots))
    ? app.slots.filter(s => s && s.character?.profile && !s.character.profile.isStatblock)
    : [];
  const hasDetachedPortableData = Boolean(
    isDetachedCombatant && c.kind === "linked-pc" && (c.detachedActor?.profile || c.detachedActor?.session || c.profile || c.session)
  );
  if (isDetachedCombatant && c.kind === "linked-pc" && typeof reconcileDetachedGmCombatantToLibrary === "function") {
    const recoveryBtns = [];
    if (hasDetachedPortableData) {
      const saveLibBtn = _gmEl("button", {
        type: "button",
        className: "gmMiniBtn gmPrimaryBtn",
        "data-gm-save-detached-id": c.id
      }, "Save to Library");
      saveLibBtn.addEventListener("click", () => {
        const res = reconcileDetachedGmCombatantToLibrary(c.id, { action: "save-new" });
        if (res && res.ok) {
          _gmRosterUi.reconcilingDetachedId = "";
          if (typeof renderSheetMenu === "function") {
            try { renderSheetMenu(); } catch {}
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Saved " + c.name + " to Library (live linked).");
        }
      });
      recoveryBtns.push(saveLibBtn);
    }
    if (availablePcSlotsForLink.length > 0) {
      const linkLibBtn = _gmEl("button", {
        type: "button",
        className: "gmMiniBtn" + (reconcilingDetached ? " is-active" : ""),
        "data-gm-link-detached-id": c.id,
        "aria-expanded": String(reconcilingDetached)
      }, "Link to Library");
      linkLibBtn.addEventListener("click", () => {
        _gmRosterUi.reconcilingDetachedId = reconcilingDetached ? "" : c.id;
        _gmRosterUi.reconcileSearch = "";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      recoveryBtns.push(linkLibBtn);
    }
    if (recoveryBtns.length) {
      actions.unshift(...recoveryBtns);
    }
  }
  const rowBody = [
    _gmEl("div", { className: "gmRosterRowMain" }, [
      _gmEl("div", { className: "gmRosterRowInfo" }, [
        _gmEl("div", { className: "gmRosterRowTop" }, [
          soloNameBtn,
          _gmEl("span", { className: sideClass }, sideLabel),
          _gmEl("span", { className: "gmTag" }, _gmKindLabel(c.kind)),
          isDetachedCombatant ? _gmEl("span", {
            className: "gmTag is-detached",
            "data-gm-detached-badge": "true"
          }, "Detached") : null,
          c.zone ? _gmEl("span", { className: "gmTag" }, c.zone) : null,
          (c.staged && !c.defeated) ? _gmEl("span", { className: "gmTag is-acting", "data-gm-roster-status-cue": "staged" }, "Staged") : null,
          c.defeated ? _gmEl("span", { className: "gmTag is-enemy" }, "Defeated") : null
        ]),
        (() => {
          const parts = [];
          if (c.kind === "linked-pc" || c.kind === "placeholder") {
            const lv = typeof resolveGmCombatantLevel === "function" ? resolveGmCombatantLevel(c) : (c.level ?? null);
            if (lv !== null) parts.push("Lvl " + lv);
          } else if (c.kind === "statblock") {
            const crXp = typeof resolveGmCombatantCrXp === "function" ? resolveGmCombatantCrXp(c) : null;
            if (crXp && crXp.cr !== null) parts.push("CR " + crXp.cr);
          }
          const rAc = typeof resolveGmCombatantLiveAc === "function"
            ? resolveGmCombatantLiveAc(c, null, { ignoreCover: true }).value
            : (typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(c) : (Number(c.ac) || 10));
          const rHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(c) : (Number(c.hp) || 0);
          const rMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 0);
          const rTempHp = typeof getCombatantLiveTempHp === "function" ? getCombatantLiveTempHp(c) : (Number(c.tempHp) || 0);
          const rInitMod = typeof getCombatantLiveInitiativeMod === "function" ? getCombatantLiveInitiativeMod(c) : (Number(c.initiativeMod) || 0);
          parts.push("AC " + rAc);
          parts.push("HP " + rHp + "/" + rMaxHp + (rTempHp > 0 ? (" (+" + rTempHp + ")") : ""));
          parts.push("Init " + _gmRosterSigned(rInitMod));
          return _gmEl("div", { className: "gmRosterMeta" }, parts.join(" \u00b7 "));
        })()
      ]),
      _gmEl("div", { className: "gmRosterRowActions" }, actions)
    ])
  ];

  if (editingSide) {
    rowBody.push(_gmEl("div", {
      className: "gmInlineChoiceBar",
      "data-gm-roster-side-editor": c.id
    }, [
      _gmEl("span", { className: "gmFieldLabel" }, "Change side"),
      _renderSidePillGroup(c.side, nextSide => {
        _gmRosterUi.editingSideKey = "";
        if (typeof setGmCombatantSide === "function") {
          const res = setGmCombatantSide(c.id, nextSide);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          if (res && res.ok) {
            const nextLbl = typeof _gmSideLabel === "function" ? _gmSideLabel(nextSide) : nextSide;
            _gmRosterNotify("Changed " + c.name + " side to " + nextLbl + ".");
          }
        }
      }, "gmRosterSide-" + c.id)
    ]));
  }

  if (editingZone && enc.zones.length) {
    rowBody.push(_renderZoneChoicePills(enc.zones, c.zone, nextZone => {
      setGmCombatantZone(c.id, nextZone);
      _gmRosterUi.editingZoneKey = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify(nextZone ? ("Tagged " + c.name + " in " + nextZone + ".") : ("Cleared zone on " + c.name + "."));
    }, "Assign zone"));
  }

  if (reconcilingDetached && availablePcSlotsForLink.length > 0) {
    const targetNameNorm = String(c.name || "").trim().toLowerCase();
    const sortedBaseSlots = availablePcSlotsForLink
      .slice()
      .sort((a, b) => {
        const aName = String(a.name || a.character?.profile?.name || "").trim().toLowerCase();
        const bName = String(b.name || b.character?.profile?.name || "").trim().toLowerCase();
        const aExact = aName === targetNameNorm ? 0 : 1;
        const bExact = bName === targetNameNorm ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return aName.localeCompare(bName);
      });

    const pillsHost = _gmEl("div", { className: "gmDetachedLinkPills", role: "group", "aria-label": "Library characters" });
    const _renderDetachedLinkPills = () => {
      const searchNorm = String(_gmRosterUi.reconcileSearch || "").trim().toLowerCase();
      const filtered = sortedBaseSlots.filter(s => {
        if (!searchNorm) return true;
        const nm = String(s.name || s.character?.profile?.name || "").toLowerCase();
        const cls = String(s.character?.profile?.className || "").toLowerCase();
        return nm.includes(searchNorm) || cls.includes(searchNorm);
      });
      const slotBtns = filtered.map(slot => {
        const prof = slot.character?.profile || {};
        const sName = String(slot.name || prof.name || "Character").trim();
        const metaParts = [];
        if (prof.className) metaParts.push(prof.className);
        if (prof.level) metaParts.push("Lvl " + prof.level);
        const label = sName + (metaParts.length ? (" · " + metaParts.join(" ")) : "");
        const isNameMatch = sName.toLowerCase() === targetNameNorm;
        const btn = _gmEl("button", {
          type: "button",
          className: "gmChoicePill" + (isNameMatch ? " is-suggested" : ""),
          "data-gm-link-target-slot-id": slot.id
        }, label);
        btn.addEventListener("click", () => {
          if (typeof reconcileDetachedGmCombatantToLibrary !== "function") return;
          const res = reconcileDetachedGmCombatantToLibrary(c.id, {
            action: "link-existing",
            targetSlotId: slot.id
          });
          if (res && res.ok) {
            _gmRosterUi.reconcilingDetachedId = "";
            _gmRosterUi.reconcileSearch = "";
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            _gmRosterNotify("Linked " + c.name + " to " + sName + " in Library.");
          }
        });
        return btn;
      });
      pillsHost.replaceChildren(
        ...(slotBtns.length ? slotBtns : [_gmEl("span", { className: "gmRosterMeta" }, "No matching characters in Library.")])
      );
    };
    _renderDetachedLinkPills();

    const linkBarChildren = [
      _gmEl("span", { className: "gmFieldLabel" }, "Link to Library character")
    ];
    if (availablePcSlotsForLink.length > 6) {
      const searchIn = _gmEl("input", {
        type: "search",
        className: "gmTextInput gmCompactSearchInput",
        value: _gmRosterUi.reconcileSearch,
        placeholder: "Filter Library characters...",
        "aria-label": "Filter Library characters"
      });
      searchIn.addEventListener("input", () => {
        _gmRosterUi.reconcileSearch = searchIn.value;
        _renderDetachedLinkPills();
      });
      linkBarChildren.push(searchIn);
    }

    linkBarChildren.push(pillsHost);
    rowBody.push(_gmEl("div", {
      className: "gmInlineChoiceBar gmDetachedLinkBar",
      "data-gm-detached-link-editor": c.id
    }, linkBarChildren));
  }

  return _gmEl("div", {
    className: "gmRosterRow" + (c.defeated ? " is-defeated" : "") + (isGroupSelected ? " is-selected" : "") + (isDetachedCombatant ? " is-detached" : ""),
    role: "listitem",
    "data-roster-combatant-id": c.id
  }, rowBody);
}

function _renderWavesPanel(enc) {
  const nameIn = _gmEl("input", {
    type: "text",
    id: "gmWaveNameInput",
    className: "gmTextInput",
    value: _gmRosterUi.newWaveName,
    placeholder: "e.g. Wave 2 — Hangar Reinforcements",
    "aria-label": "Reinforcement wave name",
    required: true
  });
  nameIn.addEventListener("input", () => { _gmRosterUi.newWaveName = nameIn.value; });
  const trigIn = _gmEl("input", {
    type: "text",
    id: "gmWaveTriggerInput",
    className: "gmTextInput",
    value: _gmRosterUi.newWaveTrigger,
    placeholder: "Optional trigger (e.g. Round 3 or Alarm)",
    "aria-label": "Wave trigger note"
  });
  trigIn.addEventListener("input", () => { _gmRosterUi.newWaveTrigger = trigIn.value; });
  const createBtn = _gmEl("button", {
    type: "submit",
    id: "gmAddWaveBtn",
    className: "gmPrimaryBtn gmCompactBtn"
  }, "Create wave");

  const formParts = [
    _gmEl("div", { className: "gmWaveFormRow" }, [nameIn, trigIn, createBtn])
  ];
  if (enc.zones.length) {
    formParts.push(_renderZoneChoicePills(enc.zones, _gmRosterUi.newWaveZone, nextZ => {
      _gmRosterUi.newWaveZone = nextZ;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }, "Default zone"));
  }

  const form = _gmEl("form", { id: "gmAddWaveForm", className: "gmAddForm" }, formParts);
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const nm = String(nameIn.value || "").trim();
    if (!nm || typeof createGmWave !== "function") return;
    const created = createGmWave({
      name: nm,
      triggerNote: String(trigIn.value || "").trim(),
      zone: enc.zones.includes(_gmRosterUi.newWaveZone) ? _gmRosterUi.newWaveZone : ""
    });
    if (created) {
      _gmRosterUi.newWaveName = "";
      _gmRosterUi.newWaveTrigger = "";
      _gmRosterUi.newWaveZone = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Created wave " + created.name + ".");
    }
  });

  const waveCards = enc.waves.map(w => {
    const stagedCombatants = enc.combatants.filter(c => c.waveId === w.id && c.staged);
    const waveSquads = enc.squads.filter(sq => sq.waveId === w.id && enc.combatants.some(c => c.squadId === sq.id && c.staged));
    const waveSolo = stagedCombatants.filter(c => !c.squadId);
    const isStaging = _gmRosterUi.stagingWaveId === w.id;
    const zoneKey = "wave:" + w.id;
    const editingZone = _gmRosterUi.editingZoneKey === zoneKey;

    const statusTag = w.deployed
      ? _gmEl("span", { className: "gmTag is-party" }, "Deployed" + (w.deployedAtRound ? (" \u00b7 Rd " + w.deployedAtRound) : ""))
      : _gmEl("span", { className: "gmTag is-acting" }, "Staged \u00b7 " + stagedCombatants.length);

    const cardActions = [];
    if (!w.deployed) {
      const stageUnitsBtn = _gmEl("button", {
        type: "button",
        className: "gmMiniBtn" + (isStaging ? " is-selected" : ""),
        "data-stage-wave-id": w.id,
        "aria-expanded": String(isStaging)
      }, isStaging ? "Done staging" : "Stage units");
      stageUnitsBtn.addEventListener("click", () => {
        _gmRosterUi.stagingWaveId = isStaging ? "" : w.id;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });

      const deployHintId = "gmWaveDeployHint-" + w.id;
      const deployBtn = _gmEl("button", {
        type: "button",
        className: "gmPrimaryBtn gmCompactBtn",
        "data-deploy-wave-id": w.id,
        disabled: stagedCombatants.length === 0,
        "aria-label": stagedCombatants.length === 0 ? ("Deploy " + w.name + " (stage at least one combatant or squad first)") : null,
        "aria-describedby": stagedCombatants.length === 0 ? deployHintId : null
      }, "Deploy Wave");
      deployBtn.addEventListener("click", () => {
        const count = stagedCombatants.length;
        if (enc.started && typeof deployGmWaveWithInitiative === "function") {
          const res = deployGmWaveWithInitiative(w.id);
          if (res && res.ok) {
            if (_gmRosterUi.stagingWaveId === w.id) _gmRosterUi.stagingWaveId = "";
            if (_gmRosterUi.sbTargetWaveId === w.id) _gmRosterUi.sbTargetWaveId = "";
            if (typeof recordGmWaveDeployNotice === "function") recordGmWaveDeployNotice(enc.id, res);
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            const rollSummary = Array.isArray(res.rolls) && res.rolls.length
              ? (" — Init: " + res.rolls.map(r => r.name + " " + r.total).join(", "))
              : "";
            _gmRosterNotify("Deployed " + w.name + " (" + count + (count === 1 ? " combatant" : " combatants") + ")" + rollSummary + ".");
          }
          return;
        }
        if (typeof deployGmWave !== "function") return;
        if (deployGmWave(w.id)) {
          if (_gmRosterUi.stagingWaveId === w.id) _gmRosterUi.stagingWaveId = "";
          if (_gmRosterUi.sbTargetWaveId === w.id) _gmRosterUi.sbTargetWaveId = "";
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Deployed " + w.name + " (" + count + (count === 1 ? " combatant" : " combatants") + ").");
        }
      });
      cardActions.push(stageUnitsBtn, deployBtn);
    }

    if (enc.zones.length && !w.deployed) {
      const zBtn = _gmEl("button", {
        type: "button",
        className: "gmMiniBtn" + (editingZone ? " is-selected" : ""),
        "data-edit-wave-zone-id": w.id,
        "aria-expanded": String(editingZone)
      }, w.zone ? ("Zone: " + w.zone) : "Zone");
      zBtn.addEventListener("click", () => {
        _gmRosterUi.editingZoneKey = editingZone ? "" : zoneKey;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      cardActions.push(zBtn);
    }

    const delBtn = _gmEl("button", {
      type: "button",
      className: "gmMiniBtn gmDangerBtn",
      "data-remove-wave-id": w.id
    }, "Remove");
    delBtn.addEventListener("click", () => {
      const nm = w.name;
      if (removeGmWave(w.id)) {
        if (_gmRosterUi.stagingWaveId === w.id) _gmRosterUi.stagingWaveId = "";
        if (_gmRosterUi.sbTargetWaveId === w.id) _gmRosterUi.sbTargetWaveId = "";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Removed wave " + nm + ".");
      }
    });
    cardActions.push(delBtn);

    const cardBody = [
      _gmEl("div", { className: "gmWaveCardHead" }, [
        _gmEl("div", { className: "gmRosterRowInfo" }, [
          _gmEl("div", { className: "gmRosterRowTop" }, [
            _gmEl("span", { className: "gmRosterName" }, w.name),
            statusTag,
            w.zone ? _gmEl("span", { className: "gmTag" }, w.zone) : null
          ]),
          w.triggerNote ? _gmEl("div", { className: "gmRosterMeta" }, "Trigger: " + w.triggerNote) : null
        ]),
        _gmEl("div", { className: "gmRosterRowActions" }, cardActions)
      ])
    ];

    if (editingZone && enc.zones.length) {
      cardBody.push(_renderZoneChoicePills(enc.zones, w.zone, nextZone => {
        setGmWaveZone(w.id, nextZone);
        _gmRosterUi.editingZoneKey = "";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify(nextZone ? ("Tagged " + w.name + " in " + nextZone + ".") : ("Cleared zone on " + w.name + "."));
      }, "Wave zone"));
    }

    if (!w.deployed && (waveSquads.length || waveSolo.length)) {
      const stagedItems = [];
      for (const sq of waveSquads) {
        const memCount = stagedCombatants.filter(c => c.squadId === sq.id).length;
        const unstageBtn = _gmEl("button", {
          type: "button",
          className: "gmMiniBtn",
          "data-unstage-squad-id": sq.id
        }, "Unstage");
        unstageBtn.addEventListener("click", () => {
          assignGmSquadWave(sq.id, null);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Unstaged " + sq.name + ".");
        });
        stagedItems.push(_gmEl("div", { className: "gmWaveMemberRow", role: "listitem" }, [
          _gmEl("span", { className: "gmWaveMemberName" }, sq.name + " (\u00d7" + memCount + ")"),
          unstageBtn
        ]));
      }
      for (const c of waveSolo) {
        const unstageBtn = _gmEl("button", {
          type: "button",
          className: "gmMiniBtn",
          "data-unstage-combatant-id": c.id
        }, "Unstage");
        unstageBtn.addEventListener("click", () => {
          assignGmCombatantWave(c.id, null);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Unstaged " + c.name + ".");
        });
        stagedItems.push(_gmEl("div", { className: "gmWaveMemberRow", role: "listitem" }, [
          _gmEl("span", { className: "gmWaveMemberName" }, c.name),
          unstageBtn
        ]));
      }
      cardBody.push(_gmEl("div", { className: "gmWaveMembers", role: "list" }, stagedItems));
    } else if (!w.deployed) {
      cardBody.push(_gmEl("div", {
        id: "gmWaveDeployHint-" + w.id,
        className: "gmRosterHint",
        "data-gm-wave-deploy-hint": w.id
      }, "Stage at least one combatant or squad into this wave to deploy."));
    }

    if (isStaging && !w.deployed) {
      const liveSquads = enc.squads.filter(sq => !sq.waveId && enc.combatants.some(c => c.squadId === sq.id && !c.staged && !c.defeated));
      const liveSolo = enc.combatants.filter(c => !c.squadId && !c.staged && !c.defeated && c.side !== "party");

      const spawnIntoWaveBtn = _gmEl("button", {
        type: "button",
        className: "gmMiniBtn gmAddActionBtn",
        "data-spawn-into-wave-id": w.id
      }, "+ Spawn statblock / squad into wave");
      spawnIntoWaveBtn.addEventListener("click", () => {
        _gmRosterUi.addOpen = true;
        _gmRosterUi.addTab = "statblock";
        _gmRosterUi.sbTargetWaveId = w.id;
        if (w.zone) _gmRosterUi.sbTargetZone = w.zone;
        _gmEnsureStatblockCatalogForRoster();
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });

      const stageChoices = [];
      for (const sq of liveSquads) {
        const btn = _gmEl("button", {
          type: "button",
          className: "gmFilterPill",
          "data-stage-existing-squad-id": sq.id
        }, "+ " + sq.name);
        btn.addEventListener("click", () => {
          assignGmSquadWave(sq.id, w.id);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Staged " + sq.name + " in " + w.name + ".");
        });
        stageChoices.push(btn);
      }
      for (const c of liveSolo) {
        const btn = _gmEl("button", {
          type: "button",
          className: "gmFilterPill",
          "data-stage-existing-combatant-id": c.id
        }, "+ " + c.name);
        btn.addEventListener("click", () => {
          assignGmCombatantWave(c.id, w.id);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Staged " + c.name + " in " + w.name + ".");
        });
        stageChoices.push(btn);
      }

      cardBody.push(_gmEl("div", { className: "gmWaveStageDrawer" }, [
        spawnIntoWaveBtn,
        stageChoices.length
          ? _gmEl("div", { className: "gmSidePills" }, stageChoices)
          : _gmEl("span", { className: "gmRosterHint" }, "Spawn new statblocks/squads directly into this wave, or move live NPCs here.")
      ]));
    }

    return _gmEl("div", {
      className: "gmWaveCard" + (w.deployed ? " is-deployed" : ""),
      "data-wave-id": w.id
    }, cardBody);
  });

  return _gmEl("div", { id: "gmWavesPanel", className: "gmSubPanel" }, [
    _gmEl("div", { className: "gmSubPanelHead" }, [
      _gmEl("strong", { className: "gmSubPanelTitle" }, "Reinforcement Waves"),
      _gmEl("span", { className: "gmTag" }, String(enc.waves.length))
    ]),
    form,
    waveCards.length
      ? _gmEl("div", { id: "gmWaveList", className: "gmWaveList" }, waveCards)
      : _gmEl("p", { className: "gmRosterHint" }, "No reinforcement waves yet. Stage enemies off-board and deploy them mid-combat in one click.")
  ]);
}

function _gmFormatXp(n) {
  const v = Number.isFinite(Number(n)) ? Math.max(0, Math.round(Number(n))) : 0;
  return v.toLocaleString("en-US");
}

function _gmFormatMult(m) {
  const n = Number(m);
  if (!Number.isFinite(n)) return "\u00d71";
  return "\u00d7" + (Number.isInteger(n) ? String(n) : String(n));
}

function _renderDifficultyStrip(enc) {
  if (typeof evaluateGmEncounterDifficulty !== "function") return null;
  const diff = evaluateGmEncounterDifficulty(enc, { includeStaged: _gmRosterUi.diffIncludeStaged });

  const badgeToneClass = diff.rating === "deadly"
    ? " is-deadly"
    : (diff.rating === "hard"
      ? " is-hard"
      : (diff.rating === "medium"
        ? " is-medium"
        : ((diff.rating === "easy" || diff.rating === "trivial") ? " is-easy" : " is-none")));

  const badge = _gmEl("span", {
    id: "gmDifficultyBadge",
    className: "gmDiffBadge" + badgeToneClass,
    "data-difficulty-rating": diff.rating
  }, diff.ratingLabel);

  const summaryParts = [];
  if (diff.partySize > 0) {
    const avgStr = diff.averagePartyLevel !== null ? ("Avg Lvl " + diff.averagePartyLevel) : "";
    summaryParts.push(diff.partySize + (diff.partySize === 1 ? " PC" : " PCs") + (avgStr ? (" (" + avgStr + ")") : ""));
  }
  if (diff.enemyCount > 0) {
    summaryParts.push(diff.enemyCount + (diff.enemyCount === 1 ? " enemy" : " enemies"));
    summaryParts.push(_gmFormatXp(diff.rawXp) + " XP raw");
    summaryParts.push(_gmFormatXp(diff.adjustedXp) + " XP adj (" + _gmFormatMult(diff.multiplier) + ")");
    if (diff.thresholds.daily > 0) {
      summaryParts.push(diff.dailyBudgetPct + "% Daily");
    }
  } else if (diff.partySize > 0) {
    summaryParts.push("Add enemy statblocks to calculate CR/XP difficulty");
  } else {
    summaryParts.push("Add party PCs or set placeholder levels to calculate CR/XP thresholds");
  }

  const activeScopeBtn = _gmEl("button", {
    type: "button",
    id: "gmDiffScopeActive",
    className: "gmFilterPill" + (!_gmRosterUi.diffIncludeStaged ? " is-selected" : ""),
    "aria-pressed": String(!_gmRosterUi.diffIncludeStaged)
  }, "Active only");
  activeScopeBtn.addEventListener("click", () => {
    if (!_gmRosterUi.diffIncludeStaged) return;
    _gmRosterUi.diffIncludeStaged = false;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const stagedLabel = diff.stagedEnemyCount > 0
    ? ("Include staged waves (+" + diff.stagedEnemyCount + ")")
    : "Include staged waves";
  const stagedScopeBtn = _gmEl("button", {
    type: "button",
    id: "gmDiffScopeStaged",
    className: "gmFilterPill" + (_gmRosterUi.diffIncludeStaged ? " is-selected" : ""),
    "aria-pressed": String(_gmRosterUi.diffIncludeStaged)
  }, stagedLabel);
  stagedScopeBtn.addEventListener("click", () => {
    if (_gmRosterUi.diffIncludeStaged) return;
    _gmRosterUi.diffIncludeStaged = true;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const toggleBtn = _gmEl("button", {
    type: "button",
    id: "gmDifficultyToggleBtn",
    className: "gmMiniBtn" + (_gmRosterUi.diffExpanded ? " is-selected" : ""),
    "aria-expanded": String(_gmRosterUi.diffExpanded),
    "aria-controls": "gmDifficultyBreakdown"
  }, _gmRosterUi.diffExpanded ? "Hide breakdown" : "Breakdown");
  toggleBtn.addEventListener("click", () => {
    _gmRosterUi.diffExpanded = !_gmRosterUi.diffExpanded;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const stripChildren = [
    _gmEl("div", { className: "gmDiffSummaryRow" }, [
      _gmEl("div", { className: "gmDiffSummaryMain" }, [
        _gmEl("span", { className: "gmDiffLabel" }, "Difficulty"),
        badge,
        _gmEl("span", { id: "gmDifficultyMetrics", className: "gmDiffMetrics" }, summaryParts.join(" \u00b7 "))
      ]),
      _gmEl("div", { className: "gmDiffControls" }, [
        _gmEl("div", {
          id: "gmDiffScopeGroup",
          className: "gmSidePills gmDiffScopeGroup",
          role: "group",
          "aria-label": "Encounter difficulty wave scope"
        }, [activeScopeBtn, stagedScopeBtn]),
        toggleBtn
      ])
    ])
  ];

  if (_gmRosterUi.diffExpanded) {
    const thresholdDefs = [
      { id: "easy", label: "Easy", value: diff.thresholds.easy },
      { id: "medium", label: "Medium", value: diff.thresholds.medium },
      { id: "hard", label: "Hard", value: diff.thresholds.hard },
      { id: "deadly", label: "Deadly", value: diff.thresholds.deadly },
      { id: "daily", label: "Daily Budget", value: diff.thresholds.daily }
    ];

    const thresholdRow = _gmEl("div", { id: "gmDiffThresholds", className: "gmDiffThresholds" }, thresholdDefs.map(td => {
      const isCurrentTier = diff.rating === td.id;
      const tierCls = isCurrentTier ? (" is-active-tier is-" + td.id) : "";
      return _gmEl("div", { className: "gmDiffThresholdTile" + tierCls, "data-threshold-tier": td.id }, [
        _gmEl("span", { className: "gmDiffThresholdLabel" }, td.label),
        _gmEl("span", { className: "gmDiffThresholdVal" }, _gmFormatXp(td.value) + " XP")
      ]);
    }));

    // Party column
    const partyItems = [];
    for (const pm of diff.partyMembers) {
      partyItems.push(_gmEl("li", { className: "gmDiffListRow" }, [
        _gmEl("span", { className: "gmDiffListName" }, pm.name),
        _gmEl("span", { className: "gmDiffListMeta" },
          "Lvl " + pm.level + " \u00b7 " + _gmFormatXp(pm.thresholds.medium) + " Med / " + _gmFormatXp(pm.thresholds.deadly) + " Deadly")
      ]));
    }
    for (const upm of diff.unleveledPartyMembers) {
      const quickLvl = _gmEl("input", {
        type: "number",
        className: "gmInitInput gmLevelInput",
        placeholder: "1\u201320",
        min: "1",
        max: "20",
        "data-diff-level-id": upm.id,
        "aria-label": "Set level for " + upm.name
      });
      const commitQuickLvl = () => {
        const raw = String(quickLvl.value || "").trim();
        const nextVal = raw === "" ? null : Number(raw);
        if (nextVal === null || !Number.isFinite(nextVal) || Math.trunc(nextVal) < 1) return;
        const clamped = Math.min(20, Math.trunc(nextVal));
        if (typeof setGmCombatantLevel === "function") {
          setGmCombatantLevel(upm.id, clamped);
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          _gmRosterNotify("Set " + upm.name + " to Level " + clamped + ".");
        }
      };
      quickLvl.addEventListener("change", commitQuickLvl);
      quickLvl.addEventListener("keydown", ev => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          commitQuickLvl();
        }
      });
      partyItems.push(_gmEl("li", { className: "gmDiffListRow is-unleveled" }, [
        _gmEl("span", { className: "gmDiffListName" }, upm.name),
        _gmEl("span", { className: "gmDiffListAction" }, [
          _gmEl("span", { className: "gmDiffListMeta" }, "Set Lvl"),
          quickLvl
        ])
      ]));
    }

    const partyCol = _gmEl("div", { className: "gmDiffCol" }, [
      _gmEl("div", { className: "gmDiffColTitle" },
        "Party (" + diff.partySize + (diff.partySize === 1 ? " leveled PC)" : " leveled PCs)")),
      partyItems.length
        ? _gmEl("ul", { className: "gmDiffList" }, partyItems)
        : _gmEl("p", { className: "gmRosterHint" }, "No party PCs or placeholders yet.")
    ]);

    // Enemy column
    const enemyItems = diff.enemyGroups.map(grp => _gmEl("li", { className: "gmDiffListRow" }, [
      _gmEl("span", { className: "gmDiffListName" }, [
        document.createTextNode(grp.count + " \u00d7 " + grp.name),
        grp.staged ? _gmEl("span", { className: "gmTag is-acting gmDiffStagedTag" }, "Staged") : null
      ]),
      _gmEl("span", { className: "gmDiffListMeta" },
        "CR " + grp.cr + " \u00b7 " + _gmFormatXp(grp.xpEach) + " ea = " + _gmFormatXp(grp.totalXp) + " XP")
    ]));

    const multFormula = diff.enemyCount > 0
      ? ("Raw " + _gmFormatXp(diff.rawXp) + " XP \u00d7 " + diff.multiplier + " = " + _gmFormatXp(diff.adjustedXp) + " XP (" +
        diff.multiplierInfo.bracketLabel + "; " + diff.multiplierInfo.partyAdjustmentLabel + ")")
      : "No rated enemies in current scope.";

    const enemyColChildren = [
      _gmEl("div", { className: "gmDiffColTitle" },
        "Enemies (" + diff.enemyCount + (diff.includeStaged ? " incl. staged)" : " active)")),
      enemyItems.length
        ? _gmEl("ul", { className: "gmDiffList" }, enemyItems)
        : _gmEl("p", { className: "gmRosterHint" }, "No rated enemy statblocks in this scope."),
      _gmEl("div", { id: "gmDiffMultiplierLine", className: "gmDiffMultLine" }, multFormula)
    ];

    if (diff.stagedEnemyCount > 0 && !diff.includeStaged) {
      enemyColChildren.push(_gmEl("div", { className: "gmDiffStagedNote" },
        diff.stagedEnemyCount + " staged " + (diff.stagedEnemyCount === 1 ? "enemy" : "enemies") +
        " off-board (+" + _gmFormatXp(diff.stagedRawXp) + " raw XP). Switch to \"Include staged waves\" to budget full battle."));
    }

    const enemyCol = _gmEl("div", { className: "gmDiffCol" }, enemyColChildren);

    const breakdownChildren = [
      thresholdRow,
      _gmEl("div", { className: "gmDiffBreakdownGrid" }, [partyCol, enemyCol])
    ];

    if (diff.warnings.length) {
      breakdownChildren.push(_gmEl("div", { className: "gmDiffWarnings" },
        diff.warnings.map(w => _gmEl("p", { className: "gmDiffWarnLine" }, w))));
    }

    stripChildren.push(_gmEl("div", { id: "gmDifficultyBreakdown", className: "gmDiffBreakdown" }, breakdownChildren));
  }

  return _gmEl("div", {
    id: "gmDifficultyStrip",
    className: "gmDiffStrip"
  }, stripChildren);
}

function renderGmRosterPane(slotEl, ctx = {}) {
  if (!slotEl) return;
  const enc = ctx.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) {
    slotEl.replaceChildren();
    slotEl.hidden = true;
    return;
  }

  // Prune stale group selection IDs
  const liveSoloIds = new Set(enc.combatants.filter(c => !c.squadId && !c.staged).map(c => c.id));
  _gmRosterUi.groupSelectedIds = _gmRosterUi.groupSelectedIds.filter(id => liveSoloIds.has(id));

  const liveSquads = enc.squads.filter(sq => {
    const members = enc.combatants.filter(c => c.squadId === sq.id);
    return members.length > 0 && members.some(m => !m.staged);
  });
  const soloCombatants = enc.combatants.filter(c => !c.squadId && !c.staged);
  const stagedCount = enc.combatants.filter(c => c.staged).length;

  const npcCount = enc.combatants.filter(c => !c.squadId && _gmIsNpcCombatant(c)).length +
    enc.squads.filter(sq => sq.side !== "party" && enc.combatants.some(c => c.squadId === sq.id && !c.defeated && !c.staged)).length;
  const unrolledNpcCount = enc.combatants.filter(c => !c.squadId && _gmIsNpcCombatant(c) && c.initiative === null).length +
    enc.squads.filter(sq => sq.side !== "party" && sq.initiative === null && enc.combatants.some(c => c.squadId === sq.id && !c.defeated && !c.staged)).length;

  const toggleAddBtn = _gmEl("button", {
    type: "button",
    id: "gmToggleAddPanelBtn",
    className: _gmRosterUi.addOpen ? "gmSecondaryBtn gmCompactBtn is-selected" : "gmPrimaryBtn gmCompactBtn",
    "aria-expanded": String(_gmRosterUi.addOpen)
  }, _gmRosterUi.addOpen ? "Done adding" : "+ Add combatant");
  toggleAddBtn.addEventListener("click", () => {
    _gmRosterUi.addOpen = !_gmRosterUi.addOpen;
    if (_gmRosterUi.addOpen && _gmRosterUi.addTab === "statblock") {
      _gmEnsureStatblockCatalogForRoster();
    }
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const rollLabel = unrolledNpcCount > 0 ? "Roll NPC initiative" : "Re-roll NPC initiative";
  const rollBtn = _gmEl("button", {
    type: "button",
    id: "gmRollNpcInitBtn",
    className: "gmSecondaryBtn gmCompactBtn",
    disabled: npcCount === 0,
    "aria-label": npcCount === 0 ? (rollLabel + " (add an active NPC or enemy combatant first)") : null,
    "aria-describedby": npcCount === 0 ? "gmRollNpcInitHint" : null
  }, rollLabel);
  rollBtn.addEventListener("click", () => {
    const res = bulkRollGmNpcInitiatives();
    if (res && res.rolledCount > 0) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      _gmRosterNotify("Rolled initiative for " + res.rolledCount + (res.rolledCount === 1 ? " NPC." : " NPCs."));
    }
  });

  const zonesBtn = _gmEl("button", {
    type: "button",
    id: "gmToggleZonesBtn",
    className: "gmSecondaryBtn gmCompactBtn" + (_gmRosterUi.zonesOpen ? " is-selected" : ""),
    "aria-expanded": String(_gmRosterUi.zonesOpen)
  }, enc.zones.length ? ("Zones (" + enc.zones.length + ")") : "Zones");
  zonesBtn.addEventListener("click", () => {
    _gmRosterUi.zonesOpen = !_gmRosterUi.zonesOpen;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const undeployedWaveCount = enc.waves.filter(w => !w.deployed).length;
  const wavesBtn = _gmEl("button", {
    type: "button",
    id: "gmToggleWavesBtn",
    className: "gmSecondaryBtn gmCompactBtn" + (_gmRosterUi.wavesOpen ? " is-selected" : ""),
    "aria-expanded": String(_gmRosterUi.wavesOpen)
  }, undeployedWaveCount ? ("Waves (" + undeployedWaveCount + ")") : "Waves");
  wavesBtn.addEventListener("click", () => {
    _gmRosterUi.wavesOpen = !_gmRosterUi.wavesOpen;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const importStatblockBtn = _gmEl("button", {
    type: "button",
    id: "gmImportStatblockBtn",
    className: "gmSecondaryBtn gmCompactBtn"
  }, "Import statblock");
  importStatblockBtn.addEventListener("click", () => openGmImportStatblock(importStatblockBtn));

  const importCharacterBtn = _gmEl("button", {
    type: "button",
    id: "gmImportCharacterBtn",
    className: "gmSecondaryBtn gmCompactBtn"
  }, "Import character");
  importCharacterBtn.addEventListener("click", () => openGmImportCharacter(importCharacterBtn));

  const headActions = [toggleAddBtn, importStatblockBtn, importCharacterBtn, rollBtn, zonesBtn, wavesBtn];

  if (soloCombatants.length >= 2) {
    const groupBtn = _gmEl("button", {
      type: "button",
      id: "gmToggleGroupModeBtn",
      className: "gmSecondaryBtn gmCompactBtn" + (_gmRosterUi.groupMode ? " is-selected" : ""),
      "aria-pressed": String(_gmRosterUi.groupMode)
    }, _gmRosterUi.groupMode ? "Cancel group" : "Group squad");
    groupBtn.addEventListener("click", () => {
      _gmRosterUi.groupMode = !_gmRosterUi.groupMode;
      _gmRosterUi.groupSelectedIds = [];
      _gmRosterUi.groupSquadName = "";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    headActions.push(groupBtn);
  } else if (_gmRosterUi.groupMode) {
    _gmRosterUi.groupMode = false;
    _gmRosterUi.groupSelectedIds = [];
  }

  const countLabel = enc.combatants.length + (enc.combatants.length === 1 ? " combatant" : " combatants") +
    (stagedCount ? (" \u00b7 " + stagedCount + " staged") : "");

  const rosterSection = _gmEl("div", { id: "gmRosterPanel", className: "gmRosterPanel" }, [
    _renderEncounterSwitcherBar(enc),
    _gmEl("div", { className: "gmRosterHead" }, [
      _gmEl("div", { className: "gmRosterHeadTitle" }, [
        _gmEl("h3", null, "Roster"),
        _gmEl("span", { id: "gmRosterCountBadge", className: "gmTag" }, countLabel)
      ]),
      _gmEl("div", { className: "gmRosterHeadActions" }, headActions)
    ]),
    npcCount === 0
      ? _gmEl("div", {
          id: "gmRollNpcInitHint",
          className: "gmRosterHint",
          "data-gm-roster-hint": "no-active-npcs"
        }, "Add an active NPC or enemy combatant to roll NPC initiative.")
      : null,
    _renderDifficultyStrip(enc),
    _gmRosterUi.addOpen ? _renderAddCombatantPanel(enc) : null,
    _gmRosterUi.zonesOpen ? _renderZonesPanel(enc) : null,
    _gmRosterUi.wavesOpen ? _renderWavesPanel(enc) : null
  ]);

  if (_gmRosterUi.groupMode) {
    const sqNameIn = _gmEl("input", {
      type: "text",
      id: "gmGroupSquadNameInput",
      className: "gmTextInput",
      value: _gmRosterUi.groupSquadName,
      placeholder: "Optional squad name",
      "aria-label": "New squad name"
    });
    sqNameIn.addEventListener("input", () => {
      _gmRosterUi.groupSquadName = sqNameIn.value;
    });
    const selCount = _gmRosterUi.groupSelectedIds.length;
    const confirmGroupBtn = _gmEl("button", {
      type: "button",
      id: "gmConfirmGroupBtn",
      className: "gmPrimaryBtn gmCompactBtn",
      disabled: selCount < 2,
      "aria-label": selCount < 2 ? ("Group " + selCount + " selected (select at least 2 solo combatants)") : null,
      "aria-describedby": "gmGroupBarHint"
    }, "Group " + selCount + " selected");
    confirmGroupBtn.addEventListener("click", () => {
      const sq = groupSoloCombatantsIntoSquad(_gmRosterUi.groupSelectedIds, {
        name: _gmRosterUi.groupSquadName
      });
      if (sq) {
        _gmRosterUi.groupMode = false;
        _gmRosterUi.groupSelectedIds = [];
        _gmRosterUi.groupSquadName = "";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        _gmRosterNotify("Grouped into " + sq.name + ".");
      }
    });
    rosterSection.appendChild(_gmEl("div", { id: "gmGroupBar", className: "gmGroupBar" }, [
      _gmEl("span", { id: "gmGroupBarHint", className: "gmRosterMeta" },
        selCount < 2
          ? "Select at least 2 solo combatants to form a squad:"
          : ("Ready to group " + selCount + " combatants into a squad:")),
      sqNameIn,
      confirmGroupBtn
    ]));
  }

  if (liveSquads.length) {
    const sortedSquads = liveSquads.slice().sort((a, b) => {
      const am = enc.combatants.filter(c => c.squadId === a.id);
      const bm = enc.combatants.filter(c => c.squadId === b.id);
      const ai = typeof resolveGmSquadInitiative === "function" ? resolveGmSquadInitiative(a, am) : { initiative: a.initiative, dexScore: a.dexScore, initiativeMod: a.initiativeMod };
      const bi = typeof resolveGmSquadInitiative === "function" ? resolveGmSquadInitiative(b, bm) : { initiative: b.initiative, dexScore: b.dexScore, initiativeMod: b.initiativeMod };
      if (typeof compareGmTurnEntries === "function") {
        return compareGmTurnEntries(
          { initiative: ai.initiative, dexScore: ai.dexScore, initiativeMod: ai.initiativeMod, side: a.side, name: a.name, turnKey: "squad:" + a.id },
          { initiative: bi.initiative, dexScore: bi.dexScore, initiativeMod: bi.initiativeMod, side: b.side, name: b.name, turnKey: "squad:" + b.id }
        );
      }
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    const sqList = _gmEl("div", { id: "gmSquadRosterList", className: "gmRosterList", role: "list" },
      sortedSquads.map(sq => _renderSquadRosterRow(enc, sq, enc.combatants.filter(c => c.squadId === sq.id))));
    rosterSection.appendChild(sqList);
  }

  if (soloCombatants.length) {
    const sortedSolo = soloCombatants.slice().sort((a, b) => {
      if (a.defeated !== b.defeated) return a.defeated ? 1 : -1;
      if (typeof compareGmTurnEntries === "function") {
        return compareGmTurnEntries(
          { initiative: a.initiative, dexScore: a.dexScore, initiativeMod: a.initiativeMod, side: a.side, name: a.name, turnKey: "combatant:" + a.id },
          { initiative: b.initiative, dexScore: b.dexScore, initiativeMod: b.initiativeMod, side: b.side, name: b.name, turnKey: "combatant:" + b.id }
        );
      }
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    const list = _gmEl("div", { id: "gmSoloRosterList", className: "gmRosterList", role: "list" },
      sortedSolo.map(c => _renderSoloRosterRow(enc, c)));
    rosterSection.appendChild(list);
  } else if (!liveSquads.length && !stagedCount) {
    rosterSection.appendChild(_gmEl("p", { className: "gmRosterHint" },
      "No combatants in this encounter yet. Click \"+ Add combatant\" to add players, Binder characters, or SW5e statblocks."));
  }

  slotEl.hidden = false;
  slotEl.replaceChildren(rosterSection);
}

function registerGmRosterPane() {
  if (typeof registerGmPaneRenderer === "function") {
    registerGmPaneRenderer("roster", renderGmRosterPane);
    return true;
  }
  return false;
}

registerGmRosterPane();
