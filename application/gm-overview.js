/* SW5e Character Viewer — Phase 7 Core GM Combatant Overview Table (Party Turns)
 * Pass 7.6: Lazy-loaded via loadLazyScript("application/gm-overview.js"); strictly excluded from
 * index.html cold load, precached in sw.js deferredShell.
 * Hooks into #gmStageContent via registerGmPaneRenderer("stage", renderGmStagePane).
 * Pure & null-safe (never reads global active player character); reuses rules.js & conditions.js.
 */

const GM_OVERVIEW_ABILITIES = Object.freeze([
  { key: "Strength", short: "Str" },
  { key: "Dexterity", short: "Dex" },
  { key: "Constitution", short: "Con" },
  { key: "Intelligence", short: "Int" },
  { key: "Wisdom", short: "Wis" },
  { key: "Charisma", short: "Cha" }
]);

const GM_OVERVIEW_STATUS_FILTERS = Object.freeze(["active", "damaged", "concentrating"]);

const _gmOverviewUi = {
  overrideKey: "",
  overrideMode: null,   // "overview" | "turn" | null
  openHpEditor: null,   // { encounterId, combatantId, mode, amountStr, damageType, mitigationMode, pendingConc, pendingStoppers, lastNotice }
  openCondEditor: null, // { encounterId, combatantId, search, selectedName, level, source, durationPreset, roundsStr, saveAbility, saveDcStr, note, lastNotice }
  openSideEditor: null, // { encounterId, kind: "combatant" | "squad", id }
  alertBanner: null,    // { encounterId, combatantId, combatantName, kind: "prompt-stopper"|"zero-hp", stoppers, message }
  postDamageTriggers: [], // [{ key, combatantId, combatantName, eventTag, trigger, applied }]
  postDamageTriggersEncounterId: "",
  filterEncounterId: "",
  filters: {
    search: "",
    zone: "",
    status: "active"
  },
  defeatedTrayOpen: false,
  defeatedTrayEncounterId: "",
  aoeSelectMode: false,
  selectedIds: new Set(),
  selectionEncounterId: "",
  batchState: {
    mode: "damage",       // "damage" | "heal" | "condition"
    amountStr: "",
    damageType: "",
    mitigationMode: "auto",
    condSearch: "",
    condName: "",
    condLevel: 1,
    condSource: "",
    condDurationPreset: "none",
    condRoundsStr: "",
    condSaveAbility: "",
    condSaveDcStr: "",
    condNote: "",
    lastNotice: null
  },
  batchConcPrompts: [],   // [{ combatantId, combatantName, concentration, dc, damageTaken }]
  batchConcEncounterId: ""
};

const GM_OV_DAMAGE_TYPES = typeof GM_SW5E_DAMAGE_TYPES !== "undefined"
  ? GM_SW5E_DAMAGE_TYPES
  : Object.freeze([
    "acid", "cold", "energy", "fire", "force", "ion",
    "kinetic", "lightning", "necrotic", "poison", "psychic", "sonic"
  ]);

const _gmOverviewInlineEditors = Object.create(null);

function registerGmOverviewInlineEditor(kind, fn) {
  const key = String(kind || "").trim();
  if (!key || typeof fn !== "function") return;
  _gmOverviewInlineEditors[key] = fn;
}

/* ---------- Pure Formatting & Actor Context Helpers ---------- */

function _gmOvSigned(n) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0;
  return v < 0 ? ("\u2212" + Math.abs(v)) : ("+" + v);
}

function _gmOvClone(val) {
  if (typeof _gmClone === "function") return _gmClone(val);
  if (typeof structuredClone === "function") return structuredClone(val);
  return JSON.parse(JSON.stringify(val));
}

function _gmOvEl(tag, attrs = null, children = null) {
  if (typeof _gmUiEl === "function") return _gmUiEl(tag, attrs, children);
  const el = document.createElement(tag);
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "className") el.className = String(v);
      else if (k === "textContent") el.textContent = String(v);
      else if (k === "hidden") el.hidden = Boolean(v);
      else if (k === "disabled") el.disabled = Boolean(v);
      else if (k.startsWith("data-")) el.setAttribute(k, String(v));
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

function _gmOvActorEvalContext(combatant) {
  if (typeof buildGmActorEvalContext === "function") return buildGmActorEvalContext(combatant);
  return { profile: combatant?.profile || null, session: combatant?.session || null, armor: null, statblock: combatant?.customStatblock || null };
}

function _gmOvBlockingReactionCondition(combatant) {
  const conds = typeof getCombatantLiveConditions === "function"
    ? getCombatantLiveConditions(combatant)
    : (Array.isArray(combatant?.conditions) ? combatant.conditions : []);
  const noReactSet = typeof GM_NO_REACTION_CONDITIONS !== "undefined" && GM_NO_REACTION_CONDITIONS
    ? GM_NO_REACTION_CONDITIONS
    : new Set(["incapacitated", "paralyzed", "petrified", "shocked", "stunned", "unconscious"]);
  for (const c of conds) {
    const nm = String(typeof c === "string" ? c : (c?.name || "")).trim();
    if (nm && noReactSet.has(nm.toLowerCase())) return nm;
  }
  return "";
}

function resolveGmOverviewDefenseFlags(combatant, evalCtx = null) {
  const ctx = evalCtx || _gmOvActorEvalContext(combatant);
  const isCleanBaseline = Boolean(
    ctx && ctx.statblock &&
    typeof isGmCombatantBaselineClean === "function" &&
    isGmCombatantBaselineClean(combatant) &&
    typeof getGmStatblockBaseline === "function"
  );
  const baseline = isCleanBaseline ? (ctx.baseline || getGmStatblockBaseline(ctx.statblock)) : null;
  if (baseline && baseline.overviewDefenseResult) {
    return baseline.overviewDefenseResult;
  }
  const flags = [];
  let raw = baseline ? baseline.defenseProfileRaw : null;

  if (!raw && ctx.profile && typeof defenseProfile === "function") {
    try {
      raw = defenseProfile(ctx.profile, ctx.session);
    } catch {}
  }

  if (!raw && ctx.statblock) {
    const sb = ctx.statblock;
    raw = {
      immunities: Array.isArray(sb.damageImmunities) ? sb.damageImmunities.slice() : [],
      resistances: Array.isArray(sb.damageResistances) ? sb.damageResistances.slice() : [],
      vulnerabilities: Array.isArray(sb.damageVulnerabilities) ? sb.damageVulnerabilities.slice() : [],
      conditionImmunities: Array.isArray(sb.conditionImmunities) ? sb.conditionImmunities.slice() : [],
      senses: [],
      tacticalNotes: []
    };
  }

  if (!raw) {
    return { flags, rawProfile: null };
  }

  const fmtList = list => list.map(x => String(x || "").trim()).filter(Boolean);
  const imm = fmtList(raw.immunities || []);
  const res = fmtList(raw.resistances || []);
  const vul = fmtList(raw.vulnerabilities || []);
  const cImm = fmtList(raw.conditionImmunities || []);

  if (vul.length) {
    flags.push({
      tone: "vuln",
      shortLabel: "Vuln: " + (vul.length <= 2 ? vul.join(", ") : (vul.slice(0, 2).join(", ") + " +" + (vul.length - 2))),
      label: "Vulnerabilities",
      detail: vul.join(", ")
    });
  }
  if (imm.length) {
    flags.push({
      tone: "imm",
      shortLabel: "Imm: " + (imm.length <= 2 ? imm.join(", ") : (imm.slice(0, 2).join(", ") + " +" + (imm.length - 2))),
      label: "Damage Immunities",
      detail: imm.join(", ")
    });
  }
  if (res.length) {
    flags.push({
      tone: "res",
      shortLabel: "Res: " + (res.length <= 2 ? res.join(", ") : (res.slice(0, 2).join(", ") + " +" + (res.length - 2))),
      label: "Damage Resistances",
      detail: res.join(", ")
    });
  }
  if (cImm.length) {
    flags.push({
      tone: "cimm",
      shortLabel: "Cond Imm (" + cImm.length + ")",
      label: "Condition Immunities",
      detail: cImm.join(", ")
    });
  }

  let drList = [];
  if (baseline && baseline.defenseEffectsRaw && Array.isArray(baseline.defenseEffectsRaw.damageReductions)) {
    drList = baseline.defenseEffectsRaw.damageReductions;
  } else if (ctx.profile && typeof resolveDefenseEffects === "function") {
    try {
      const defEff = resolveDefenseEffects(ctx.profile, ctx.session);
      if (defEff && Array.isArray(defEff.damageReductions)) drList = defEff.damageReductions;
    } catch {}
  }
  if (!drList.length && typeof _gmCollectCombatantDamageDefenses === "function") {
    drList = _gmCollectCombatantDamageDefenses(combatant).damageReductions || [];
  }
  if (drList.length) {
    const drDetails = drList.map(dr => {
      const types = Array.isArray(dr.damageTypes) && dr.damageTypes.length ? dr.damageTypes.join("/") : "all";
      const amt = dr.amount !== undefined && dr.amount !== null ? String(dr.amount) : "";
      const cond = dr.condition ? (" (" + dr.condition + ")") : "";
      return (dr.source ? (dr.source + ": ") : "") + "Reduce " + types + " damage by " + amt + cond;
    });
    flags.push({
      tone: "res",
      shortLabel: "DR",
      label: "Damage Reduction",
      detail: drDetails.join("; ")
    });
  }

  const result = { flags, rawProfile: raw };
  if (baseline) baseline.overviewDefenseResult = result;
  return result;
}

function resolveGmOverviewSaves(combatant, evalCtx = null) {
  const ctx = evalCtx || _gmOvActorEvalContext(combatant);
  const isCleanBaseline = Boolean(
    ctx && ctx.statblock &&
    typeof isGmCombatantBaselineClean === "function" &&
    isGmCombatantBaselineClean(combatant) &&
    typeof getGmStatblockBaseline === "function"
  );
  const baseline = isCleanBaseline ? (ctx.baseline || getGmStatblockBaseline(ctx.statblock)) : null;
  if (baseline && baseline.overviewSavesResult) {
    return baseline.overviewSavesResult;
  }
  const storedSaves = typeof getCombatantLiveSaves === "function"
    ? getCombatantLiveSaves(combatant)
    : (combatant?.saves && typeof combatant.saves === "object" ? combatant.saves : {});

  const out = GM_OVERVIEW_ABILITIES.map(ab => {
    const baseSv = baseline && baseline.savesByAbility ? baseline.savesByAbility[ab.key] : null;
    let total = Number.isFinite(Number(storedSaves[ab.key])) ? Math.trunc(Number(storedSaves[ab.key])) : 0;
    const saveBonusDice = [];
    const pushSaveDie = d => {
      const s = String(d || "").trim();
      if (!s) return;
      const m = s.match(/([+−-])?\s*(\d+d\d+)/i);
      const token = m ? ((m[1] === "-" || m[1] === "−" ? "−" : "+") + m[2].toLowerCase()) : s;
      if (token && !saveBonusDice.includes(token)) saveBonusDice.push(token);
    };
    if (baseSv && Number.isFinite(Number(baseSv.total))) {
      total = Math.trunc(Number(baseSv.total));
      if (Array.isArray(baseSv.saveBonusDice)) baseSv.saveBonusDice.forEach(pushSaveDie);
    } else if (ctx.profile && typeof savingThrowTotal === "function" && (combatant.kind === "linked-pc" || ctx.profile.isStatblock)) {
      try {
        const st = savingThrowTotal(ctx.profile, ctx.session, ab.key);
        const val = typeof st === "object" && st !== null ? st.total : st;
        if (Number.isFinite(Number(val))) total = Math.trunc(Number(val));
        if (st && Array.isArray(st.saveBonusDice)) st.saveBonusDice.forEach(pushSaveDie);
      } catch {}
    }
    if (Array.isArray(combatant?.saveBonusDice)) {
      combatant.saveBonusDice.forEach(pushSaveDie);
    }
    if (ctx.session && Array.isArray(ctx.session.effects)) {
      for (const raw of ctx.session.effects) {
        if (!raw || typeof raw !== "object") continue;
        const name = String(raw.name || "").trim();
        if (!name) continue;
        const rec = typeof powerRule === "function" ? powerRule(name) : null;
        if (rec?.effects?.targetDebuff && raw.fromConcentration) continue;
        if (raw.targetScope === "allies") continue;
        const sb = rec?.effects?.saveBonus || raw.saveBonus;
        if (typeof sb === "string" && /\d+d\d+/i.test(sb)) {
          pushSaveDie(sb);
        }
      }
    }

    let mode = baseSv ? baseSv.mode : null;
    if (!mode && ctx.profile && ctx.session && typeof saveMode === "function") {
      try {
        mode = saveMode(ctx.profile, ctx.session, ab.key, ctx.armor);
      } catch {}
    }

    // Fallback condition checks when saveMode() is unavailable (e.g. minimal headless VM)
    if (!mode) {
      const condLower = new Set(
        (typeof getCombatantLiveConditions === "function"
          ? getCombatantLiveConditions(combatant)
          : (Array.isArray(combatant?.conditions) ? combatant.conditions : []))
          .map(c => String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase())
          .filter(Boolean)
      );
      const autoFail = (ab.key === "Strength" || ab.key === "Dexterity") &&
        (condLower.has("paralyzed") || condLower.has("petrified") || condLower.has("stunned") || condLower.has("unconscious"));
      const adv = ab.key === "Dexterity" && condLower.has("dodging") ? "Dodging" : "";
      const dis = ab.key === "Dexterity" && condLower.has("restrained") ? "Restrained" : "";
      mode = {
        advantage: adv,
        disadvantage: dis,
        conditional: "",
        badgeConditional: "",
        automatic: autoFail
      };
    }

    const hasAdv = Boolean(mode?.advantage);
    const hasDis = Boolean(mode?.disadvantage);
    const badgeCond = mode && mode.badgeConditional !== undefined ? mode.badgeConditional : mode?.conditional;
    const hasCond = Boolean(badgeCond);
    const isAutoFail = Boolean(mode?.automatic);

    let badgeKind = "";
    let badgeText = "";
    if (isAutoFail) {
      badgeKind = "auto-fail";
      badgeText = "\u2715";
    } else if (hasAdv && hasDis) {
      badgeKind = "cancel";
      badgeText = "=";
    } else if (hasAdv) {
      badgeKind = "adv";
      badgeText = "A";
    } else if (hasDis) {
      badgeKind = "dis";
      badgeText = "D";
    } else if (hasCond) {
      badgeKind = "cond";
      badgeText = "?";
    }

    const hintLines = [];
    if (isAutoFail) hintLines.push("Automatically fails " + ab.key + " saving throws.");
    if (hasAdv) hintLines.push("Advantage: " + mode.advantage);
    if (hasDis) hintLines.push("Disadvantage: " + mode.disadvantage);
    if (mode?.conditional) hintLines.push("Conditional: " + mode.conditional);
    if (ab.key === "Constitution" && Number(mode?.concentrationBonus) > 0) {
      hintLines.push("Concentration bonus: +" + mode.concentrationBonus);
    }

    const signedVal = typeof formatToHitDisplay === "function"
      ? formatToHitDisplay(total, saveBonusDice)
      : _gmOvSigned(total);

    return {
      ability: ab.key,
      short: ab.short,
      total,
      signed: signedVal,
      saveBonusDice,
      mode,
      badgeKind,
      badgeText,
      hintLines
    };
  });
  if (baseline) baseline.overviewSavesResult = out;
  return out;
}

function resolveGmOverviewRowModel(combatant, encounter = null, ctx = null) {
  if (!combatant || typeof combatant !== "object") return null;
  const evalCtx = _gmOvActorEvalContext(combatant);
  const liveActor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(combatant) : null;
  const liveSess = liveActor?.session && typeof liveActor.session === "object" ? liveActor.session : evalCtx?.session;
  const maxHp = typeof getCombatantLiveMaxHp === "function"
    ? getCombatantLiveMaxHp(combatant)
    : Math.max(0, Number.isFinite(Number(combatant.maxHp)) ? Math.trunc(Number(combatant.maxHp)) : 0);
  const hp = typeof getCombatantLiveHp === "function"
    ? getCombatantLiveHp(combatant)
    : Math.max(0, Number.isFinite(Number(liveSess?.hp)) ? Math.trunc(Number(liveSess.hp)) : (Number.isFinite(Number(combatant.hp)) ? Math.trunc(Number(combatant.hp)) : 0));
  const tempHp = typeof getCombatantLiveTempHp === "function"
    ? getCombatantLiveTempHp(combatant)
    : Math.max(0, Number.isFinite(Number(liveSess?.temp)) ? Math.trunc(Number(liveSess.temp)) : (Number.isFinite(Number(combatant.tempHp)) ? Math.trunc(Number(combatant.tempHp)) : 0));
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  const hpTone = maxHp <= 0 || hpPct <= 25 ? "low" : (hpPct <= 50 ? "mid" : "high");

  const blockingCond = _gmOvBlockingReactionCondition(combatant);
  const liveReactionUsed = typeof getCombatantLiveReactionUsed === "function"
    ? getCombatantLiveReactionUsed(combatant)
    : Boolean(liveSess?.reactionUsed ?? combatant.reactionUsed);
  const canReact = typeof canGmCombatantReact === "function"
    ? canGmCombatantReact(combatant)
    : (!combatant.defeated && !combatant.staged && !liveReactionUsed && !blockingCond);
  const reactionState = blockingCond
    ? "blocked"
    : (liveReactionUsed ? "used" : (canReact ? "ready" : "blocked"));

  const squad = combatant.squadId && Array.isArray(encounter?.squads)
    ? (encounter.squads.find(s => s.id === combatant.squadId) || null)
    : null;

  const turnKey = squad
    ? (typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(squad.id) : ("squad:" + squad.id))
    : (typeof gmTurnKeyForCombatant === "function" ? gmTurnKeyForCombatant(combatant.id) : ("combatant:" + combatant.id));

  const actingTurnKey = ctx?.actingEntry?.turnKey || (encounter?.started ? encounter?.activeTurnKey : null) || null;
  const inspectedTurnKey = ctx?.inspectedEntry?.turnKey || null;

  const defInfo = resolveGmOverviewDefenseFlags(combatant, evalCtx);
  const saves = resolveGmOverviewSaves(combatant, evalCtx);
  const conditions = typeof getCombatantLiveConditions === "function"
    ? getCombatantLiveConditions(combatant).slice()
    : (Array.isArray(combatant.conditions) ? combatant.conditions.slice() : []);

  const liveAcInfo = typeof resolveGmCombatantLiveAc === "function"
    ? resolveGmCombatantLiveAc(combatant, evalCtx, { ignoreCover: true })
    : null;
  const liveAc = liveAcInfo && Number.isFinite(Number(liveAcInfo.value))
    ? Math.trunc(Number(liveAcInfo.value))
    : (typeof getCombatantLiveAc === "function"
      ? getCombatantLiveAc(combatant)
      : (Number.isFinite(Number(combatant.ac)) ? Math.trunc(Number(combatant.ac)) : 10));

  const liveDeathSaves = typeof getCombatantLiveDeathSaves === "function"
    ? getCombatantLiveDeathSaves(combatant)
    : (typeof _gmNormalizeDeathSaves === "function"
      ? _gmNormalizeDeathSaves(liveSess?.death || combatant.deathSaves)
      : { successes: 0, failures: 0, stabilized: false });

  const liveConcentration = typeof getCombatantLiveConcentration === "function"
    ? getCombatantLiveConcentration(combatant)
    : String(liveSess?.concentration || combatant.concentration || "").trim();

  const usesDeathSaves = typeof doesGmCombatantUseDeathSaves === "function"
    ? doesGmCombatantUseDeathSaves(combatant, { actor: liveActor })
    : (combatant.side === "party");
  const knockedOut = Boolean(liveSess?.knockedOut || combatant.session?.knockedOut) && hp <= 0;

  return {
    id: combatant.id,
    name: String(combatant.name || "Combatant"),
    kind: String(combatant.kind || "statblock"),
    side: String(combatant.side || "enemy"),
    zone: String(combatant.zone || squad?.zone || ""),
    squadId: squad ? squad.id : null,
    squadName: squad ? squad.name : "",
    turnKey,
    initiative: squad ? squad.initiative : combatant.initiative,
    ac: liveAc,
    hp,
    maxHp,
    baseMaxHp: typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(combatant, { ignorePenalty: true }) : maxHp,
    maxHpPenalty: Math.max(0, Math.trunc(Number(combatant.maxHpPenalty) || 0)),
    tempHp,
    hpPct,
    hpTone,
    deathSaves: liveDeathSaves,
    usesDeathSaves,
    knockedOut,
    concentration: liveConcentration,
    reactionUsed: liveReactionUsed,
    reactionState,
    reactionBlockedReason: blockingCond ? ("Reactions blocked while " + blockingCond) : "",
    acted: Boolean(combatant.acted),
    defeated: Boolean(combatant.defeated),
    isActing: Boolean(actingTurnKey && turnKey === actingTurnKey),
    isInspecting: Boolean(inspectedTurnKey && turnKey === inspectedTurnKey),
    defenseFlags: defInfo.flags,
    defenseProfile: defInfo.rawProfile,
    saves,
    conditions,
    combatant
  };
}

function buildGmOverviewTableModel(encounter, order = null, ctx = null) {
  if (!encounter || typeof encounter !== "object") return [];
  const turnOrder = Array.isArray(order)
    ? order
    : (typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(encounter) : []);
  const rows = [];
  const seenIds = new Set();

  for (const entry of turnOrder) {
    const members = typeof getGmTurnCombatants === "function"
      ? getGmTurnCombatants(encounter, entry.turnKey, { activeOnly: true })
      : [];
    for (const m of members) {
      if (!m || !m.id || seenIds.has(m.id)) continue;
      seenIds.add(m.id);
      const row = resolveGmOverviewRowModel(m, encounter, ctx);
      if (row) rows.push(row);
    }
  }
  return rows;
}

/* ---------- Pass 7.9: Squad Collapsing, Quick Filters & Defeated Tray Model ---------- */

function _gmOvSyncUiEncounter(encounter) {
  const encId = encounter && encounter.id ? String(encounter.id) : "";
  if (encId && _gmOverviewUi.filterEncounterId && _gmOverviewUi.filterEncounterId !== encId) {
    _gmOverviewUi.filters = { search: "", zone: "", status: "active" };
  }
  if (encId) _gmOverviewUi.filterEncounterId = encId;
  if (encId && _gmOverviewUi.defeatedTrayEncounterId && _gmOverviewUi.defeatedTrayEncounterId !== encId) {
    _gmOverviewUi.defeatedTrayOpen = false;
  }
  if (encId) _gmOverviewUi.defeatedTrayEncounterId = encId;
  if (encId && _gmOverviewUi.selectionEncounterId && _gmOverviewUi.selectionEncounterId !== encId) {
    _gmOverviewUi.aoeSelectMode = false;
    _gmOverviewUi.selectedIds.clear();
    _gmOverviewUi.batchState.lastNotice = null;
  }
  if (encId) _gmOverviewUi.selectionEncounterId = encId;
  if (encId && _gmOverviewUi.batchConcEncounterId && _gmOverviewUi.batchConcEncounterId !== encId) {
    _gmOverviewUi.batchConcPrompts = [];
  }
  if (encId) _gmOverviewUi.batchConcEncounterId = encId;
}

function getGmOverviewFilters(encounter = null) {
  if (encounter) _gmOvSyncUiEncounter(encounter);
  const f = _gmOverviewUi.filters || {};
  const status = GM_OVERVIEW_STATUS_FILTERS.includes(f.status) ? f.status : "active";
  return {
    search: String(f.search || ""),
    zone: String(f.zone || ""),
    status
  };
}

function isGmOverviewFilterActive(filters) {
  if (!filters || typeof filters !== "object") return false;
  return Boolean(
    String(filters.search || "").trim() ||
    String(filters.zone || "").trim() ||
    (filters.status && filters.status !== "active")
  );
}

function setGmOverviewFilters(patch = {}, opts = {}) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (enc) _gmOvSyncUiEncounter(enc);
  const cur = getGmOverviewFilters(enc);
  const next = {
    search: patch.search !== undefined ? String(patch.search) : cur.search,
    zone: patch.zone !== undefined ? String(patch.zone).trim() : cur.zone,
    status: patch.status !== undefined && GM_OVERVIEW_STATUS_FILTERS.includes(patch.status)
      ? patch.status
      : cur.status
  };
  _gmOverviewUi.filters = next;
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    const preserveSearchFocus = Boolean(opts.preserveSearchFocus);
    let selStart = null;
    let selEnd = null;
    if (preserveSearchFocus && typeof document !== "undefined") {
      const active = document.activeElement;
      if (active && active.id === "gmOvSearchInput") {
        selStart = active.selectionStart;
        selEnd = active.selectionEnd;
      }
    }
    renderGmWorkspace();
    if (preserveSearchFocus && typeof document !== "undefined") {
      const inp = document.getElementById("gmOvSearchInput");
      if (inp && typeof inp.focus === "function") {
        inp.focus();
        if (selStart !== null && typeof inp.setSelectionRange === "function") {
          try { inp.setSelectionRange(selStart, selEnd ?? selStart); } catch {}
        }
      }
    }
  }
  return getGmOverviewFilters(enc);
}

function resetGmOverviewFilters(opts = {}) {
  return setGmOverviewFilters({ search: "", zone: "", status: "active" }, opts);
}

function getGmDefeatedTrayOpen(encounter = null) {
  if (encounter) _gmOvSyncUiEncounter(encounter);
  return Boolean(_gmOverviewUi.defeatedTrayOpen);
}

function setGmDefeatedTrayOpen(open, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  _gmOverviewUi.defeatedTrayOpen = Boolean(open);
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return _gmOverviewUi.defeatedTrayOpen;
}

function matchesGmOverviewFilters(row, filters = null) {
  if (!row || typeof row !== "object") return false;
  const f = filters || {};
  const status = GM_OVERVIEW_STATUS_FILTERS.includes(f.status) ? f.status : "active";
  if (status === "damaged") {
    if (!(row.maxHp > 0 && row.hp < row.maxHp)) return false;
  } else if (status === "concentrating") {
    if (!row.concentration) return false;
  }

  const wantedZone = String(f.zone || "").trim().toLowerCase();
  if (wantedZone) {
    if (String(row.zone || "").trim().toLowerCase() !== wantedZone) return false;
  }

  const q = String(f.search || "").trim().toLowerCase();
  if (q) {
    const condNames = Array.isArray(row.conditions)
      ? row.conditions.map(c => String(c?.name || "")).join(" ")
      : "";
    const haystack = [
      row.name,
      row.squadName,
      row.zone,
      row.concentration,
      row.side,
      condNames
    ].join(" ").toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

function buildGmOverviewZones(encounter) {
  if (!encounter || typeof encounter !== "object") return [];
  const seen = new Set();
  const ordered = [];
  const pushZone = raw => {
    const z = String(raw || "").trim();
    if (!z) return;
    const key = z.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    ordered.push(z);
  };
  if (Array.isArray(encounter.zones)) encounter.zones.forEach(pushZone);
  if (Array.isArray(encounter.squads)) encounter.squads.forEach(sq => pushZone(sq?.zone));
  if (Array.isArray(encounter.combatants)) {
    for (const c of encounter.combatants) {
      if (c && !c.staged) pushZone(c.zone);
    }
  }
  return ordered;
}

function buildGmOverviewDefeatedModel(encounter, ctx = null) {
  if (!encounter || typeof encounter !== "object") return [];
  const combatants = Array.isArray(encounter.combatants) ? encounter.combatants : [];
  const defeated = combatants.filter(c => c && c.defeated && !c.staged);
  const rows = defeated.map(c => resolveGmOverviewRowModel(c, encounter, ctx)).filter(Boolean);
  rows.sort((a, b) => {
    const sqCmp = String(a.squadName || "").localeCompare(String(b.squadName || ""), undefined, { sensitivity: "base", numeric: true });
    if (sqCmp !== 0) return sqCmp;
    return String(a.name || "").localeCompare(String(b.name || ""), undefined, { sensitivity: "base", numeric: true });
  });
  return rows;
}

function _buildGmOverviewSquadGroup(sq, activeRows, totalDeployedCount, opts = {}) {
  const matchedRows = Array.isArray(opts.matchedRows) ? opts.matchedRows : activeRows;
  const collapsed = typeof opts.collapsed === "boolean" ? opts.collapsed : (sq ? (sq.collapsed !== false) : true);
  const forceExpanded = Boolean(opts.forceExpanded);
  const expanded = typeof opts.expanded === "boolean" ? opts.expanded : (forceExpanded || !collapsed);

  let totalHp = 0;
  let totalMaxHp = 0;
  let totalTempHp = 0;
  let minAc = Infinity;
  let maxAc = -Infinity;
  let damagedCount = 0;
  let concentratingCount = 0;
  let readyReactionsCount = 0;
  const condCounts = new Map();

  for (const r of activeRows) {
    totalHp += r.hp;
    totalMaxHp += r.maxHp;
    totalTempHp += r.tempHp;
    if (r.ac < minAc) minAc = r.ac;
    if (r.ac > maxAc) maxAc = r.ac;
    if (r.maxHp > 0 && r.hp < r.maxHp) damagedCount += 1;
    if (r.concentration) concentratingCount += 1;
    if (r.reactionState === "ready") readyReactionsCount += 1;
    for (const c of (r.conditions || [])) {
      const nm = String(typeof c === "string" ? c : (c?.name || "")).trim();
      if (nm) condCounts.set(nm, (condCounts.get(nm) || 0) + 1);
    }
  }

  const hpPct = totalMaxHp > 0 ? Math.max(0, Math.min(100, Math.round((totalHp / totalMaxHp) * 100))) : 0;
  const hpTone = totalMaxHp <= 0 || hpPct <= 25 ? "low" : (hpPct <= 50 ? "mid" : "high");
  const acSummary = Number.isFinite(minAc)
    ? (minAc === maxAc ? String(minAc) : (minAc + "–" + maxAc))
    : "10";

  const firstSaves = activeRows[0]?.saves || [];
  const uniformSaves = activeRows.every(r =>
    r.saves.length === firstSaves.length &&
    r.saves.every((sv, idx) => sv.total === firstSaves[idx].total && sv.badgeKind === firstSaves[idx].badgeKind)
  );

  const conditionSummary = Array.from(condCounts.entries()).map(([name, count]) => ({ name, count }));
  const turnKey = opts.turnKey || (typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(opts.squadId || sq?.id) : ("squad:" + (opts.squadId || sq?.id || "")));
  const actingTurnKey = opts.actingTurnKey || null;
  const inspectedTurnKey = opts.inspectedTurnKey || null;

  return {
    kind: "squad",
    turnKey,
    squadId: opts.squadId || sq?.id || "",
    squadName: String(sq?.name || opts.fallbackName || "Squad"),
    side: String(sq?.side || opts.fallbackSide || activeRows[0]?.side || "enemy"),
    zone: String(sq?.zone || activeRows[0]?.zone || ""),
    initiative: opts.initiative !== undefined ? opts.initiative : (sq?.initiative ?? activeRows[0]?.initiative ?? null),
    activeCount: activeRows.length,
    totalCount: Math.max(activeRows.length, Number.isFinite(Number(totalDeployedCount)) ? Math.trunc(Number(totalDeployedCount)) : activeRows.length),
    defeatedCount: Math.max(0, (Number.isFinite(Number(totalDeployedCount)) ? Math.trunc(Number(totalDeployedCount)) : activeRows.length) - activeRows.length),
    totalHp,
    totalMaxHp,
    totalTempHp,
    hpPct,
    hpTone,
    acSummary,
    damagedCount,
    concentratingCount,
    readyReactionsCount,
    uniformSaves,
    representativeRow: activeRows[0],
    conditionSummary,
    collapsed,
    forceExpanded,
    expanded,
    isActing: Boolean(actingTurnKey && turnKey === actingTurnKey),
    isInspecting: Boolean(inspectedTurnKey && turnKey === inspectedTurnKey),
    members: matchedRows,
    allActiveMembers: activeRows
  };
}

function buildGmOverviewDisplayGroups(encounter, order = null, ctx = null, filters = null, precomputedRows = null) {
  if (!encounter || typeof encounter !== "object") return [];
  const turnOrder = Array.isArray(order)
    ? order
    : (typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(encounter) : []);
  const effFilters = filters || getGmOverviewFilters(encounter);
  const filterActive = isGmOverviewFilterActive(effFilters);
  const squads = Array.isArray(encounter.squads) ? encounter.squads : [];
  const rowCache = Array.isArray(precomputedRows)
    ? new Map(precomputedRows.filter(r => r && r.id).map(r => [r.id, r]))
    : null;
  const resolveRow = m => (rowCache && rowCache.has(m.id)) ? rowCache.get(m.id) : resolveGmOverviewRowModel(m, encounter, ctx);
  const groups = [];
  const seenCombatantIds = new Set();

  for (const entry of turnOrder) {
    if (!entry || !entry.turnKey) continue;
    if (entry.kind === "squad") {
      const sq = squads.find(s => s.id === entry.squadId) || null;
      const deployedMembers = (typeof getGmTurnCombatants === "function"
        ? getGmTurnCombatants(encounter, entry.turnKey, { activeOnly: false })
        : []).filter(m => m && m.id && !m.staged);
      const activeMembers = deployedMembers.filter(m => !m.defeated);
      const activeRows = [];
      for (const m of activeMembers) {
        if (seenCombatantIds.has(m.id)) continue;
        seenCombatantIds.add(m.id);
        const r = resolveRow(m);
        if (r) activeRows.push(r);
      }
      if (!activeRows.length) continue;

      const matchedRows = filterActive
        ? activeRows.filter(r => matchesGmOverviewFilters(r, effFilters))
        : activeRows;
      if (filterActive && !matchedRows.length) continue;

      const actingTurnKey = ctx?.actingEntry?.turnKey || (encounter?.started ? encounter?.activeTurnKey : null) || null;
      const inspectedTurnKey = ctx?.inspectedEntry?.turnKey || null;
      groups.push(_buildGmOverviewSquadGroup(sq, activeRows, deployedMembers.length, {
        turnKey: entry.turnKey,
        squadId: entry.squadId,
        fallbackName: entry.name,
        fallbackSide: entry.side,
        initiative: entry.initiative,
        matchedRows,
        forceExpanded: filterActive,
        actingTurnKey,
        inspectedTurnKey
      }));
    } else {
      const members = typeof getGmTurnCombatants === "function"
        ? getGmTurnCombatants(encounter, entry.turnKey, { activeOnly: true })
        : [];
      for (const m of members) {
        if (!m || !m.id || seenCombatantIds.has(m.id)) continue;
        seenCombatantIds.add(m.id);
        const row = resolveRow(m);
        if (!row) continue;
        if (filterActive && !matchesGmOverviewFilters(row, effFilters)) continue;
        groups.push({
          kind: "solo",
          turnKey: entry.turnKey,
          row
        });
      }
    }
  }
  return groups;
}

/* ---------- Stage View Mode (Auto Party Turn = Overview Table, Non-Party = Turn Summary) ---------- */

function _gmStageContextKey(encounter, targetEntry) {
  return String(encounter?.id || "") + "|" + String(targetEntry?.turnKey || "");
}

function getGmStageViewMode(encounter, targetEntry) {
  const key = _gmStageContextKey(encounter, targetEntry);
  if (_gmOverviewUi.overrideKey === key && (_gmOverviewUi.overrideMode === "overview" || _gmOverviewUi.overrideMode === "turn")) {
    return _gmOverviewUi.overrideMode;
  }
  if (!targetEntry) return "overview";
  return targetEntry.side === "party" ? "overview" : "turn";
}

function setGmStageViewMode(mode, encounter = null, targetEntry = null, opts = {}) {
  if (mode !== "overview" && mode !== "turn") return;
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const order = enc && typeof buildGmTurnOrder === "function" ? buildGmTurnOrder(enc) : [];
  const target = targetEntry || (enc && typeof getGmInspectedTurnKey === "function"
    ? order.find(e => e.turnKey === getGmInspectedTurnKey(enc))
    : order[0]);
  _gmOverviewUi.overrideKey = _gmStageContextKey(enc, target);
  _gmOverviewUi.overrideMode = mode;
  if (opts.render !== false && typeof renderGmWorkspace === "function") renderGmWorkspace();
}

function clearGmStageViewOverride() {
  _gmOverviewUi.overrideKey = "";
  _gmOverviewUi.overrideMode = null;
}

/* ---------- Popover Inspectors (Reusing Shared showMathPopover) ---------- */

function _gmOvRuleLink(label, source, evalCtx = null) {
  const txt = String(label || "").trim();
  if (!txt) return "";
  if (typeof document === "undefined") return txt;
  const opts = {};
  if (evalCtx?.profile) opts.profile = evalCtx.profile;
  if (evalCtx?.session) opts.session = evalCtx.session;
  const node = createRuleLink(txt, source || txt, opts);
  return node || txt;
}

function _gmOvLinkList(items, evalCtx = null, kind = null) {
  const list = (Array.isArray(items) ? items : String(items || "").split(/\s*[,;]\s*/))
    .map(s => String(s || "").trim())
    .filter(Boolean);
  if (!list.length) return "";
  if (typeof document === "undefined") return list.join(", ");
  const frag = document.createDocumentFragment();
  list.forEach((item, idx) => {
    if (idx > 0) frag.appendChild(document.createTextNode(", "));
    const cleanName = item.replace(/\s*\([^)]*\)\s*$/, "").trim();
    const src = kind ? { kind, name: cleanName } : cleanName;
    const node = _gmOvRuleLink(item, src, evalCtx);
    frag.appendChild(typeof node === "string" ? document.createTextNode(node) : node);
  });
  return frag;
}

function _gmOvOpenDefensePopover(btn, row) {
  const raw = row.defenseProfile || {};
  const evalCtx = row.combatant ? _gmOvActorEvalContext(row.combatant) : null;
  let acFormula = null;
  if (evalCtx?.profile && evalCtx?.session) {
    try {
      const ar = armorStats(evalCtx.profile, evalCtx.session);
      const fp = ar?.formulaParts || null;
      if (ar && Number.isFinite(Number(ar.value)) && fp) {
        const terms = [];
        if (fp.acOverride !== null && fp.acOverride !== undefined && Number.isFinite(Number(fp.acOverride))) {
          terms.push({ label: "Armor Class Override", value: fp.acOverride });
        } else if (ar.armor) {
          terms.push({
            label: ar.armor.name || "Armor",
            value: Number.isFinite(Number(fp.base)) ? fp.base : row.ac,
            source: ar.armor.name ? { kind: "equipment", name: ar.armor.name } : null
          });
          if (Number(fp.armorDex) !== 0 && Number.isFinite(Number(fp.armorDex))) {
            terms.push({ label: "Dexterity", value: fp.armorDex, signed: true });
          }
        } else if (evalCtx.profile.isStatblock) {
          terms.push({
            label: ar.unarmoredLabel || "Base Armor Class",
            value: Number.isFinite(Number(fp.base)) ? fp.base : row.ac
          });
        } else {
          terms.push({ label: "Unarmored Base", value: Number.isFinite(Number(fp.base)) ? (fp.base - (Number(fp.dex) || 0) - (fp.allowUnarmored ? (Number(fp.unarmoredExtra) || 0) : 0)) : 10 });
          if (Number(fp.dex) !== 0 && Number.isFinite(Number(fp.dex))) {
            terms.push({ label: "Dexterity", value: fp.dex, signed: true });
          }
          if (fp.allowUnarmored && fp.unarmoredAbility && Number(fp.unarmoredExtra) !== 0 && Number.isFinite(Number(fp.unarmoredExtra))) {
            terms.push({ label: fp.unarmoredAbility, value: fp.unarmoredExtra, signed: true });
          }
        }
        if (Number(fp.shieldBonus) > 0) {
          terms.push({
            label: ar.shield?.name || "Shield",
            value: fp.shieldBonus,
            signed: true,
            source: ar.shield?.name ? { kind: "equipment", name: ar.shield.name } : null
          });
        }
        const totalMods = (Number(fp.exportBonus) || 0) + (Number(fp.allEffectBonus) || 0) + (Number(fp.itemACBonus) || 0) + (Number(fp.manualACMod) || 0);
        if (totalMods !== 0) {
          terms.push({ label: "Modifiers", value: totalMods, signed: true });
        }
        const liveDelta = Number(row.ac) - Number(ar.value);
        if (Number.isFinite(liveDelta) && liveDelta !== 0) {
          terms.push({ label: "Encounter Modifiers", value: liveDelta, signed: true });
        }
        if (terms.length) {
          acFormula = {
            rule: ar.armor ? "Armor + Dexterity + Shield + Modifiers" : "Base Armor Class + Modifiers",
            terms,
            total: String(row.ac)
          };
        }
      }
    } catch {}
  }
  if (!acFormula) {
    const baseAc = Number.isFinite(Number(row.combatant?.ac)) ? Math.trunc(Number(row.combatant.ac)) : row.ac;
    const delta = row.ac - baseAc;
    const terms = [{ label: "Base Armor Class", value: baseAc }];
    if (delta !== 0) terms.push({ label: "Active Modifiers", value: delta, signed: true });
    acFormula = {
      rule: "Base Armor Class + Active Modifiers",
      terms,
      total: String(row.ac)
    };
  }
  const facts = [
    ["Armor Class", _gmOvRuleLink("Armor Class " + row.ac, { kind: "sourcebook", id: "armor-class", name: "Armor Class" }, evalCtx)],
    ["Vulnerabilities", (raw.vulnerabilities || []).join(", ")],
    ["Damage Immunities", (raw.immunities || []).join(", ")],
    ["Damage Resistances", (raw.resistances || []).join(", ")],
    ["Condition Immunities", _gmOvLinkList(raw.conditionImmunities || [], evalCtx, "condition")],
    ["Senses", (raw.senses || []).join(", ")]
  ];
  const note = (raw.tacticalNotes || []).slice(0, 4).join(" ");
  showMathPopover(btn, row.name + " — Defenses", facts, note, [], acFormula);
}

function _gmOvOpenHpPopover(btn, row) {
  const evalCtx = row.combatant ? _gmOvActorEvalContext(row.combatant) : null;
  const statusLabel = row.hp <= 0
    ? "0 HP"
    : (row.hpTone === "low" ? "Critical (\u2264 25%)" : (row.hpTone === "mid" ? "Bloodied (\u2264 50%)" : "Healthy"));
  const hpTerms = [{ label: "Current HP", value: row.hp }];
  if (row.tempHp > 0) hpTerms.push({ label: "Temp HP", value: row.tempHp, signed: true });
  const hpFormula = {
    rule: row.tempHp > 0 ? "Current HP + Temp HP (Max " + row.maxHp + ")" : "Current HP / Max HP",
    terms: hpTerms,
    total: row.tempHp > 0 ? (row.hp + " / " + row.maxHp + " (+" + row.tempHp + ")") : (row.hp + " / " + row.maxHp)
  };
  const facts = [
    ["Current HP", _gmOvRuleLink(row.hp + " / " + row.maxHp + " (" + row.hpPct + "%)", { kind: "sourcebook", id: "hit-points", name: "Hit Points" }, evalCtx)],
    ["Temp HP", row.tempHp > 0 ? ("+" + row.tempHp) : "None"],
    ["Status", statusLabel],
    ["Armor Class", String(row.ac)],
    ["Concentration", row.concentration ? _gmOvRuleLink(row.concentration, row.concentration, evalCtx) : ""]
  ];
  if (row.defenseFlags.length) {
    for (const f of row.defenseFlags) {
      facts.push([f.label, f.detail]);
    }
  }
  showMathPopover(btn, row.name + " — Hit Points", facts, "", [], hpFormula);
}

function _gmOvOpenSavePopover(btn, row, sv) {
  const evalCtx = row.combatant ? _gmOvActorEvalContext(row.combatant) : null;
  const terms = [];
  let ruleText = "1d20 + " + sv.ability + " Modifier + Proficiency + Bonuses";
  let builtFromBreakdown = false;
  if (evalCtx?.profile && evalCtx?.session && (row.combatant?.kind === "linked-pc" || evalCtx.profile.isStatblock)) {
    try {
      const st = savingThrowTotal(evalCtx.profile, evalCtx.session, sv.ability);
      if (st && typeof st === "object" && st.importTweakOverride == null && !(evalCtx.profile.isStatblock && evalCtx.profile.statblock?.saves && Number.isFinite(evalCtx.profile.statblock.saves[sv.ability]))) {
        if (Number.isFinite(Number(st.baseMod))) {
          terms.push({ label: sv.ability + " Modifier", value: st.baseMod, signed: true });
        }
        const profBonus = (Number(st.saveRank) || 0) * (Number(evalCtx.profile.proficiency) || 0);
        if (profBonus !== 0) {
          terms.push({ label: st.saveRank >= 2 ? "Expertise" : "Proficiency", value: profBonus, signed: true });
        }
        const otherBonus = (Number(st.adaptBonus) || 0) + (Number(st.effectBonus) || 0) + (Number(st.itemSaveBonus) || 0) + (Number(st.importTweakBonus) || 0) + (Number(st.manualMod) || 0);
        if (otherBonus !== 0) {
          terms.push({ label: "Bonuses", value: otherBonus, signed: true });
        }
        if (terms.length) builtFromBreakdown = true;
      }
    } catch {}
  }
  if (!builtFromBreakdown) {
    ruleText = "1d20 + " + sv.ability + " Saving Throw";
    terms.push({ label: sv.ability + " Save", value: sv.total, signed: true });
  }
  if (Array.isArray(sv.saveBonusDice) && sv.saveBonusDice.length) {
    for (const d of sv.saveBonusDice) {
      terms.push({ value: d });
    }
  }
  const saveFormula = {
    rule: ruleText,
    terms,
    total: sv.signed
  };
  const facts = [
    ["Saving Throw", _gmOvRuleLink(sv.ability + " " + sv.signed, { kind: "sourcebook", id: "saving-throws", name: "Saving Throws" }, evalCtx)],
    ["Roll State", sv.badgeKind === "auto-fail"
      ? "Automatic failure"
      : (sv.badgeKind === "adv"
        ? "Advantage"
        : (sv.badgeKind === "dis"
          ? "Disadvantage"
          : (sv.badgeKind === "cancel" ? "Advantage + Disadvantage (Normal)" : "Normal")))],
    ["Advantage", sv.mode?.advantage ? _gmOvLinkList(sv.mode.advantage, evalCtx) : ""],
    ["Disadvantage", sv.mode?.disadvantage ? _gmOvLinkList(sv.mode.disadvantage, evalCtx) : ""]
  ];
  if (sv.ability === "Constitution" && Number(sv.mode?.concentrationBonus) > 0) {
    facts.push(["Concentration Bonus", "+" + sv.mode.concentrationBonus]);
  }
  const note = sv.mode?.conditional || "";
  showMathPopover(btn, row.name + " — " + sv.ability + " Save", facts, note, [], saveFormula);
}

function _gmOvLookupConditionRules(condName) {
  const key = String(condName || "").trim().toLowerCase();
  if (!key) return "";
  if (typeof SW5E_CONDITION_DEFS_BY_NAME !== "undefined" && SW5E_CONDITION_DEFS_BY_NAME && typeof SW5E_CONDITION_DEFS_BY_NAME.get === "function") {
    const def = SW5E_CONDITION_DEFS_BY_NAME.get(key);
    if (def && def.rules) return String(def.rules);
  }
  if (typeof SW5E_CONDITION_DEFS !== "undefined" && Array.isArray(SW5E_CONDITION_DEFS)) {
    const def = SW5E_CONDITION_DEFS.find(d => String(d?.name || "").toLowerCase() === key);
    if (def && def.rules) return String(def.rules);
  }
  if (typeof SW5E_CONDITIONS !== "undefined" && SW5E_CONDITIONS && typeof SW5E_CONDITIONS === "object" && !Array.isArray(SW5E_CONDITIONS)) {
    const hit = Object.keys(SW5E_CONDITIONS).find(k => k.toLowerCase() === key);
    if (hit && SW5E_CONDITIONS[hit]) return String(SW5E_CONDITIONS[hit]);
  }
  return "";
}

function _gmOvFormatDurationSummary(cond) {
  if (!cond) return "";
  if (cond.remainingRounds !== null && cond.remainingRounds !== undefined) {
    return cond.remainingRounds + (cond.remainingRounds === 1 ? " round" : " rounds");
  }
  const anchor = cond.durationSpec?.anchor || "";
  if (anchor === "endOfOwnTurn" || anchor === "endOfTargetTurn") return "Until end of turn";
  if (anchor === "startOfOwnNextTurn" || anchor === "startOfTargetNextTurn") return "Until start of next turn";
  if (anchor === "endOfOwnNextTurn" || anchor === "endOfTargetNextTurn") return "Until end of next turn";
  if (anchor === "untilShortRest") return "Until short rest";
  if (anchor === "untilLongRest") return "Until long rest";
  return "";
}

function _gmOvOpenConditionPopover(btn, row, cond) {
  const evalCtx = row.combatant ? _gmOvActorEvalContext(row.combatant) : null;
  const condLabel = cond.level ? (cond.name + " (Level " + cond.level + ")") : cond.name;
  const condFormula = {
    rule: "Active Condition",
    terms: [{
      label: cond.name,
      value: cond.level ? ("Level " + cond.level) : "Active",
      source: { kind: "condition", name: cond.name }
    }]
  };
  const facts = [
    ["Condition", _gmOvRuleLink(condLabel, { kind: "condition", name: cond.name }, evalCtx)],
    ["Source", cond.source ? _gmOvRuleLink(cond.source, cond.source, evalCtx) : ""],
    ["Save DC", cond.saveDc ? ((cond.saveAbility ? cond.saveAbility + " " : "") + "DC " + cond.saveDc) : ""],
    ["Duration", _gmOvFormatDurationSummary(cond)],
    ["Note", cond.note || ""]
  ];
  const catalogRules = _gmOvLookupConditionRules(cond.name);
  const bodyNote = catalogRules || cond.note || "";
  showMathPopover(btn, row.name + " — " + cond.name, facts, bodyNote, [], condFormula);
}

/* ---------- DOM Rendering for Core Overview Table ---------- */

function _gmOvSideTagClass(side) {
  const s = String(side || "").toLowerCase();
  if (s === "party") return "gmOvSideBtn is-party";
  if (s === "ally") return "gmOvSideBtn is-ally";
  if (s === "enemy") return "gmOvSideBtn is-enemy";
  return "gmOvSideBtn is-neutral";
}

function _gmOvBuildSideButtonContent(side) {
  return [
    _gmOvEl("span", { className: "gmOvSideDot", "aria-hidden": "true" }),
    _gmOvEl("span", { className: "gmOvSideLabel" }, _gmOvSideText(side))
  ];
}

let _gmOvOverflowMenuEl = null;
let _gmOvOverflowTriggerEl = null;
let _gmOvOverflowCleanup = null;

function _closeGmOvOverflowMenu(restoreFocus = false) {
  const trigger = _gmOvOverflowTriggerEl;
  if (_gmOvOverflowCleanup) {
    try { _gmOvOverflowCleanup(); } catch {}
    _gmOvOverflowCleanup = null;
  }
  if (_gmOvOverflowMenuEl) {
    _gmOvOverflowMenuEl.remove();
    _gmOvOverflowMenuEl = null;
  }
  if (trigger) {
    trigger.setAttribute("aria-expanded", "false");
  }
  _gmOvOverflowTriggerEl = null;
  if (restoreFocus && trigger && typeof trigger.focus === "function") {
    try { trigger.focus(); } catch {}
  }
}

function _openGmOvOverflowMenu(triggerBtn, row, enc) {
  if (!triggerBtn || !row || typeof document === "undefined") return;
  if (_gmOvOverflowMenuEl && _gmOvOverflowTriggerEl === triggerBtn) {
    _closeGmOvOverflowMenu(false);
    return;
  }
  _closeGmOvOverflowMenu(false);

  const c = row.combatant;
  const isHiddenNow = Boolean(c && c.gmHidden);
  const openEditId = typeof getGmQuickEditCombatantId === "function" ? getGmQuickEditCombatantId(enc) : null;
  const isEditOpen = Boolean(c && openEditId === c.id);

  const items = [];

  const hideItem = _gmOvEl("button", {
    type: "button",
    className: "invOverflowItem" + (isHiddenNow ? " is-active" : ""),
    role: "menuitem",
    "data-gm-ov-hide-btn": row.id,
    "aria-pressed": String(isHiddenNow),
    "aria-label": (isHiddenNow ? "Reveal " : "Hide ") + row.name
  }, isHiddenNow ? "Reveal" : "Hide");
  hideItem.addEventListener("click", () => {
    _closeGmOvOverflowMenu(false);
    if (typeof setGmCombatantHidden === "function") {
      setGmCombatantHidden(row.id, !isHiddenNow);
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback((!isHiddenNow ? "Hidden " : "Revealed ") + row.name + ".");
      }
    }
  });
  items.push(hideItem);

  const editItem = _gmOvEl("button", {
    type: "button",
    className: "invOverflowItem" + (isEditOpen ? " is-active" : ""),
    role: "menuitem",
    "data-gm-quick-edit-btn": row.id,
    "aria-expanded": String(isEditOpen),
    "aria-label": "Quick edit " + row.name
  }, isEditOpen ? "Close Edit" : "Edit");
  editItem.addEventListener("click", () => {
    _closeGmOvOverflowMenu(false);
    if (typeof setGmQuickEditCombatantId === "function") {
      setGmQuickEditCombatantId(isEditOpen ? null : row.id, enc ? enc.id : null);
    }
  });
  items.push(editItem);

  if (c && typeof createGmOpenFullSheetButton === "function") {
    const nativeSheetBtn = createGmOpenFullSheetButton(c, enc, { compact: true, hideIfUnavailable: true });
    if (nativeSheetBtn) {
      const sheetItem = _gmOvEl("button", {
        type: "button",
        className: "invOverflowItem",
        role: "menuitem",
        "data-gm-open-sheet-btn": row.id,
        "aria-label": "Open full sheet for " + row.name
      }, "Full sheet");
      sheetItem.addEventListener("click", () => {
        _closeGmOvOverflowMenu(false);
        nativeSheetBtn.click();
      });
      items.push(sheetItem);
    }
  }

  const menu = _gmOvEl("div", {
    id: "gmOvOverflowMenu",
    className: "invOverflowMenu gmOvOverflowMenu",
    role: "menu",
    "aria-label": "Actions for " + row.name
  }, items);
  document.body.appendChild(menu);

  const rect = triggerBtn.getBoundingClientRect();
  const mRect = menu.getBoundingClientRect();
  const top = Math.min(window.innerHeight - mRect.height - 8, rect.bottom + 4);
  const left = Math.max(8, Math.min(window.innerWidth - mRect.width - 8, rect.right - mRect.width));
  menu.style.top = Math.max(8, top) + "px";
  menu.style.left = left + "px";

  triggerBtn.setAttribute("aria-expanded", "true");
  _gmOvOverflowMenuEl = menu;
  _gmOvOverflowTriggerEl = triggerBtn;

  const onKeyDown = ev => {
    const btns = Array.from(menu.querySelectorAll('[role="menuitem"]'));
    if (!btns.length) return;
    const idx = btns.indexOf(document.activeElement);
    if (ev.key === "Escape") {
      ev.preventDefault();
      _closeGmOvOverflowMenu(true);
    } else if (ev.key === "ArrowDown") {
      ev.preventDefault();
      btns[(idx + 1 + btns.length) % btns.length].focus();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      btns[(idx - 1 + btns.length) % btns.length].focus();
    } else if (ev.key === "Home") {
      ev.preventDefault();
      btns[0].focus();
    } else if (ev.key === "End") {
      ev.preventDefault();
      btns[btns.length - 1].focus();
    }
  };
  const onDocClick = ev => {
    if (!menu.contains(ev.target) && ev.target !== triggerBtn && !triggerBtn.contains(ev.target)) {
      _closeGmOvOverflowMenu(false);
    }
  };
  const onScroll = () => _closeGmOvOverflowMenu(false);

  document.addEventListener("keydown", onKeyDown, true);
  setTimeout(() => document.addEventListener("click", onDocClick, true), 0);
  window.addEventListener("scroll", onScroll, true);

  _gmOvOverflowCleanup = () => {
    document.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("click", onDocClick, true);
    window.removeEventListener("scroll", onScroll, true);
  };

  if (items[0] && typeof items[0].focus === "function") items[0].focus();
}

function _gmOvSideText(side) {
  if (typeof _gmSideLabel === "function") return _gmSideLabel(side);
  const s = String(side || "").toLowerCase();
  if (s === "party") return "Party";
  if (s === "ally") return "Ally";
  if (s === "neutral") return "Neutral";
  return "Enemy";
}

function _renderGmStageViewSwitcher(enc, targetEntry, activeMode) {
  const overviewLabel = activeMode === "turn" && targetEntry && targetEntry.side === "party"
    ? "← Overview"
    : "Overview table";
  const overviewBtn = _gmOvEl("button", {
    type: "button",
    id: "gmViewOverviewBtn",
    className: "gmStageViewBtn" + (activeMode === "overview" ? " is-selected" : ""),
    "aria-pressed": String(activeMode === "overview")
  }, overviewLabel);
  overviewBtn.addEventListener("click", () => setGmStageViewMode("overview", enc, targetEntry));

  const turnBtn = _gmOvEl("button", {
    type: "button",
    id: "gmViewTurnBtn",
    className: "gmStageViewBtn" + (activeMode === "turn" ? " is-selected" : ""),
    "aria-pressed": String(activeMode === "turn")
  }, "Turn summary");
  turnBtn.addEventListener("click", () => setGmStageViewMode("turn", enc, targetEntry));

  const contextHint = targetEntry && targetEntry.side === "party"
    ? "Party turn — quick battlefield overview"
    : (targetEntry ? (targetEntry.name + " turn") : "Encounter overview");

  return _gmOvEl("div", { id: "gmStageViewBar", className: "gmStageViewBar" }, [
    _gmOvEl("span", { className: "gmStageViewHint" }, contextHint),
    _gmOvEl("div", { className: "gmStageViewToggle", role: "group", "aria-label": "Stage view" }, [
      overviewBtn,
      turnBtn
    ])
  ]);
}

/* ---------- Pass 7.20: Targeted Overview Row & Inline Editor DOM Patching ---------- */

let _gmSuppressAutoWorkspaceRender = 0;

function _gmWithTargetedRender(fn) {
  _gmSuppressAutoWorkspaceRender += 1;
  try {
    return fn();
  } finally {
    _gmSuppressAutoWorkspaceRender = Math.max(0, _gmSuppressAutoWorkspaceRender - 1);
  }
}

const _gmPerfStats = {
  targetedOverviewPatches: 0,
  targetedDetailPatches: 0,
  fullWorkspaceFallbacks: 0
};

function getGmPerfStats() {
  return {
    targetedOverviewPatches: _gmPerfStats.targetedOverviewPatches,
    targetedDetailPatches: _gmPerfStats.targetedDetailPatches,
    fullWorkspaceFallbacks: _gmPerfStats.fullWorkspaceFallbacks,
    baselineCache: typeof getGmStatblockBaselineStats === "function" ? getGmStatblockBaselineStats() : null
  };
}

function resetGmPerfStats() {
  _gmPerfStats.targetedOverviewPatches = 0;
  _gmPerfStats.targetedDetailPatches = 0;
  _gmPerfStats.fullWorkspaceFallbacks = 0;
  if (typeof resetGmStatblockBaselineStats === "function") resetGmStatblockBaselineStats();
}

function _gmSyncRailItemForCombatant(combatant, enc) {
  if (typeof document === "undefined" || !combatant || !enc) return;
  const rail = document.getElementById("gmInitiativeRail");
  if (!rail) return;
  const isSquad = Boolean(combatant.squadId);
  const turnKey = isSquad
    ? (typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(combatant.squadId) : ("squad:" + combatant.squadId))
    : (typeof gmTurnKeyForCombatant === "function" ? gmTurnKeyForCombatant(combatant.id) : ("combatant:" + combatant.id));
  const railBtn = rail.querySelector('.gmRailItem[data-turn-key="' + turnKey + '"]');
  if (!railBtn) return;

  const metaEl = railBtn.querySelector(".gmRailMeta");
  if (metaEl && !isSquad) {
    const sideLbl = typeof _gmSideLabel === "function" ? _gmSideLabel(combatant.side) : _gmOvSideText(combatant.side);
    const railHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(combatant) : (Number(combatant.hp) || 0);
    const railMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(combatant) : (Number(combatant.maxHp) || 0);
    const railTempHp = typeof getCombatantLiveTempHp === "function" ? getCombatantLiveTempHp(combatant) : (Number(combatant.tempHp) || 0);
    const hpStr = railTempHp > 0
      ? (railHp + "/" + railMaxHp + " +" + railTempHp + " HP")
      : (railHp + "/" + railMaxHp + " HP");
    const parts = [sideLbl, hpStr];
    if (combatant.zone) parts.push(combatant.zone);
    metaEl.textContent = parts.join(" · ");

    const hpFillEl = railBtn.querySelector(".gmRailHpFill");
    if (hpFillEl) {
      const pct = railMaxHp > 0 ? Math.max(0, Math.min(100, Math.round((railHp / railMaxHp) * 100))) : 0;
      const tone = railMaxHp <= 0 || pct <= 25 ? "is-low" : (pct <= 50 ? "is-mid" : "is-high");
      hpFillEl.style.width = pct + "%";
      hpFillEl.className = "gmRailHpFill " + tone;
    }

    // Sync 0-HP death-save / knocked-out rail badge on targeted HP patches
    const bodyEl = railBtn.querySelector(".gmRailBody");
    if (bodyEl) {
      let badgesEl = bodyEl.querySelector(".gmRailBadges");
      const oldDs = bodyEl.querySelector("[data-gm-rail-death-saves]");
      if (oldDs) oldDs.remove();
      const oldKo = bodyEl.querySelector("[data-gm-rail-knocked-out]");
      if (oldKo) oldKo.remove();

      if (Number.isFinite(railHp) && railHp <= 0 && !combatant.defeated && !combatant.staged) {
        const cActor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(combatant) : null;
        const cUsesDeathSaves = typeof doesGmCombatantUseDeathSaves === "function"
          ? doesGmCombatantUseDeathSaves(combatant, { actor: cActor })
          : (combatant.side === "party");
        const cKnockedOut = Boolean(cActor?.session?.knockedOut || combatant.session?.knockedOut);
        let nextBadge = null;
        if (cUsesDeathSaves) {
          const ds = typeof getCombatantLiveDeathSaves === "function"
            ? getCombatantLiveDeathSaves(combatant)
            : (combatant.deathSaves && typeof combatant.deathSaves === "object"
              ? combatant.deathSaves
              : { successes: 0, failures: 0, stabilized: false });
          const isStable = Boolean(ds.stabilized);
          const compactText = typeof formatGmDeathSavesCompact === "function"
            ? formatGmDeathSavesCompact(combatant)
            : (isStable ? "Stable" : ("\u2713".repeat(Number(ds.successes) || 0) + "\u25cb".repeat(3 - (Number(ds.successes) || 0)) + " \u00b7 " + "\u2715".repeat(Number(ds.failures) || 0) + "\u25cb".repeat(3 - (Number(ds.failures) || 0))));
          nextBadge = _gmOvEl("span", {
            className: "gmTag " + (isStable ? "is-stable" : "is-death-saves"),
            "data-gm-rail-death-saves": isStable ? "stable" : ((Number(ds.successes) || 0) + "/" + (Number(ds.failures) || 0)),
            "aria-label": isStable
              ? (combatant.name + " stabilized at 0 HP")
              : (combatant.name + " death saves: " + (Number(ds.successes) || 0) + " of 3 successes, " + (Number(ds.failures) || 0) + " of 3 failures")
          }, compactText);
        } else if (cKnockedOut) {
          nextBadge = _gmOvEl("span", {
            className: "gmTag is-stable",
            "data-gm-rail-knocked-out": "true",
            "aria-label": combatant.name + " knocked unconscious at 0 HP"
          }, "Knocked out");
        }
        if (nextBadge) {
          if (!badgesEl) {
            badgesEl = _gmOvEl("span", { className: "gmRailBadges" });
            bodyEl.appendChild(badgesEl);
          }
          badgesEl.appendChild(nextBadge);
        }
      }
      if (badgesEl && !badgesEl.childNodes.length) {
        badgesEl.remove();
      }
    }
  } else if (metaEl && isSquad) {
    const squadObj = (Array.isArray(enc.squads) ? enc.squads : []).find(s => s && s.id === combatant.squadId) || null;
    const members = (Array.isArray(enc.combatants) ? enc.combatants : []).filter(c => c && c.squadId === combatant.squadId && !c.staged);
    const activeMembers = members.filter(c => !c.defeated);
    const allActed = activeMembers.length > 0 && activeMembers.every(c => Boolean(c.acted));
    railBtn.classList.toggle("is-acted", Boolean(enc.started && allActed));
    const sideLbl = typeof _gmSideLabel === "function" ? _gmSideLabel(squadObj?.side || combatant.side) : _gmOvSideText(squadObj?.side || combatant.side);
    const parts = [sideLbl, activeMembers.length + "/" + members.length + " active"];
    const zone = squadObj?.zone || combatant.zone || "";
    if (zone) parts.push(zone);
    metaEl.textContent = parts.join(" · ");
  }
}

function _gmSyncOverviewFilterBarCounts(enc) {
  if (typeof document === "undefined" || !enc || !Array.isArray(enc.combatants)) return;
  const bar = document.getElementById("gmOvFilterBar");
  if (!bar) return;
  let activeCount = 0;
  let damagedCount = 0;
  let concCount = 0;
  for (const c of enc.combatants) {
    if (!c || c.staged || c.defeated) continue;
    activeCount += 1;
    const maxHp = typeof getCombatantLiveMaxHp === "function"
      ? getCombatantLiveMaxHp(c)
      : (Number.isFinite(Number(c.maxHp)) ? Math.trunc(Number(c.maxHp)) : 0);
    const hp = typeof getCombatantLiveHp === "function"
      ? getCombatantLiveHp(c)
      : (Number.isFinite(Number(c.hp)) ? Math.trunc(Number(c.hp)) : 0);
    const conc = typeof getCombatantLiveConcentration === "function"
      ? getCombatantLiveConcentration(c)
      : String(c.concentration || "").trim();
    if (maxHp > 0 && hp < maxHp) damagedCount += 1;
    if (conc) concCount += 1;
  }
  const updates = { active: activeCount, damaged: damagedCount, concentrating: concCount };
  for (const [key, val] of Object.entries(updates)) {
    const cntEl = bar.querySelector('[data-gm-filter-status="' + key + '"] .gmOvFilterCount');
    if (cntEl) cntEl.textContent = String(val);
  }
}

function _gmPatchSquadHeaderRowInPlace(tbody, squadId, enc, ctxLite) {
  if (!tbody || !squadId || !enc) return;
  const oldSquadTr = tbody.querySelector('tr[data-gm-squad-row="' + squadId + '"]');
  if (!oldSquadTr) return;
  const squadObj = (Array.isArray(enc.squads) ? enc.squads : []).find(s => s && s.id === squadId);
  if (!squadObj) return;

  const allSquadCombatants = (Array.isArray(enc.combatants) ? enc.combatants : [])
    .filter(c => c && c.squadId === squadId && !c.staged);
  const activeCombatants = allSquadCombatants.filter(c => !c.defeated);
  const memberRows = activeCombatants
    .map(c => resolveGmOverviewRowModel(c, enc, ctxLite))
    .filter(Boolean);
  if (!memberRows.length) return;

  const expanded = oldSquadTr.getAttribute("data-collapsed") !== "true";
  const filters = getGmOverviewFilters(enc);
  const matchedMembers = memberRows.filter(r => matchesGmOverviewFilters(r, filters));
  const group = _buildGmOverviewSquadGroup(squadObj, memberRows, allSquadCombatants.length, {
    squadId,
    matchedRows: matchedMembers.length ? matchedMembers : memberRows,
    expanded,
    collapsed: !expanded,
    forceExpanded: isGmOverviewFilterActive(filters) && matchedMembers.length < memberRows.length,
    actingTurnKey: enc.started ? enc.activeTurnKey : null,
    inspectedTurnKey: typeof getGmInspectedTurnKey === "function" ? getGmInspectedTurnKey(enc) : null
  });
  const newSquadTr = _renderGmSquadHeaderRow(group, enc);
  oldSquadTr.replaceWith(newSquadTr);
}

function patchGmOverviewCombatantRow(combatantId, opts = {}) {
  if (typeof document === "undefined" || opts.forceFullRender) return false;
  const tbody = document.getElementById("gmOverviewTbody");
  if (!tbody) return false;
  const cid = String(combatantId || "").trim();
  if (!cid) return false;
  const oldTr = tbody.querySelector('tr[data-gm-overview-row="' + cid + '"]');
  if (!oldTr) return false;

  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !Array.isArray(enc.combatants)) return false;
  const combatant = enc.combatants.find(c => c && c.id === cid) || null;
  if (!combatant || combatant.defeated || combatant.staged) return false;

  const actingTurnKey = enc.started ? enc.activeTurnKey : null;
  const inspectingTurnKey = typeof getGmInspectedTurnKey === "function" ? getGmInspectedTurnKey(enc) : null;
  const ctxLite = {
    encounter: enc,
    actingEntry: actingTurnKey ? { turnKey: actingTurnKey } : null,
    inspectedEntry: inspectingTurnKey ? { turnKey: inspectingTurnKey } : null
  };

  const newRow = resolveGmOverviewRowModel(combatant, enc, ctxLite);
  if (!newRow) return false;

  // If active filters would now hide this row, fall back to full workspace render
  const filters = getGmOverviewFilters(enc);
  if (isGmOverviewFilterActive(filters) && !matchesGmOverviewFilters(newRow, filters)) {
    return false;
  }

  // Remember focus target if focus was inside the replaced row
  let restoreSelector = opts.focusSelector || "";
  const activeEl = document.activeElement;
  if (!restoreSelector && activeEl && oldTr.contains(activeEl)) {
    if (activeEl.hasAttribute("data-gm-reaction-btn")) restoreSelector = '[data-gm-reaction-btn="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-hp-btn")) restoreSelector = '[data-gm-hp-btn="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-cond-add")) restoreSelector = '[data-gm-cond-add="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-cond-remove")) restoreSelector = '[data-gm-cond-add="' + cid + '"]';
  }

  const isSquadMember = oldTr.classList.contains("is-squad-member");
  const memberIndex = Number.isFinite(Number(combatant.squadMemberIndex))
    ? Math.trunc(Number(combatant.squadMemberIndex))
    : null;

  const newTr = _renderGmOverviewRow(newRow, enc, { isSquadMember, memberIndex });
  oldTr.replaceWith(newTr);
  if (typeof _gmEnhanceStageWithQolControls === "function") {
    _gmEnhanceStageWithQolControls(tbody, enc, ctxLite);
  }

  // Sync inline editor rows inside #gmOverviewTbody (remove stale editor rows, clear other buttons' open state)
  const prevEditors = tbody.querySelectorAll("tr.gmOvEditorRow");
  for (let i = 0; i < prevEditors.length; i++) {
    prevEditors[i].remove();
  }
  const openHpId = (_gmOverviewUi.openHpEditor && (!enc || !_gmOverviewUi.openHpEditor.encounterId || _gmOverviewUi.openHpEditor.encounterId === enc.id))
    ? _gmOverviewUi.openHpEditor.combatantId
    : "";
  const openCondId = (_gmOverviewUi.openCondEditor && (!enc || !_gmOverviewUi.openCondEditor.encounterId || _gmOverviewUi.openCondEditor.encounterId === enc.id))
    ? _gmOverviewUi.openCondEditor.combatantId
    : "";

  const staleOpenBtns = tbody.querySelectorAll(".gmOvHpBtn.is-editor-open, .gmOvAddCondBtn.is-editor-open");
  for (let i = 0; i < staleOpenBtns.length; i++) {
    const b = staleOpenBtns[i];
    const bHp = b.getAttribute("data-gm-hp-btn");
    const bCond = b.getAttribute("data-gm-cond-add");
    if ((bHp && bHp !== openHpId) || (bCond && bCond !== openCondId)) {
      b.classList.remove("is-editor-open");
      b.setAttribute("aria-expanded", "false");
    }
  }

  if (openHpId === cid) {
    const editorTr = _renderGmOverviewHpEditorRow(newRow, enc);
    newTr.insertAdjacentElement("afterend", editorTr);
  } else if (openCondId === cid) {
    const editorTr = _renderGmOverviewConditionEditorRow(newRow, enc);
    newTr.insertAdjacentElement("afterend", editorTr);
  }

  // If this combatant belongs to a squad, patch its squad header row summary in place
  if (combatant.squadId) {
    _gmPatchSquadHeaderRowInPlace(tbody, combatant.squadId, enc, ctxLite);
  }

  // Keep matching Initiative Rail item HP/acted summary and filter-bar counts in sync
  _gmSyncRailItemForCombatant(combatant, enc);
  _gmSyncOverviewFilterBarCounts(enc);

  if (restoreSelector) {
    const nextFocus = tbody.querySelector(restoreSelector) || document.querySelector(restoreSelector);
    if (nextFocus && typeof nextFocus.focus === "function") nextFocus.focus();
  }

  _gmPerfStats.targetedOverviewPatches += 1;
  return true;
}

function _gmPatchOrRenderCombatant(combatantId, opts = {}) {
  if (!opts.forceFullRender) {
    if (patchGmOverviewCombatantRow(combatantId, opts)) return true;
    if (typeof patchGmSquadMemberCard === "function" && patchGmSquadMemberCard(combatantId, opts)) return true;
  }
  _gmPerfStats.fullWorkspaceFallbacks += 1;
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  return false;
}

function _renderGmOverviewRow(row, enc, opts = {}) {
  const isSquadMember = Boolean(opts && opts.isSquadMember);
  const memberIndex = opts && Number.isFinite(Number(opts.memberIndex)) ? Math.trunc(Number(opts.memberIndex)) : null;
  const isSelected = Boolean(_gmOverviewUi.selectedIds && _gmOverviewUi.selectedIds.has(row.id));
  const rowClasses = ["gmOvRow"];
  if (isSquadMember) rowClasses.push("is-squad-member");
  if (isSelected) rowClasses.push("is-selected");
  if (row.isActing) rowClasses.push("is-acting");
  if (row.isInspecting) rowClasses.push("is-inspecting");
  if (row.hp <= 0) rowClasses.push("is-zero-hp");

  // 1. Combatant cell: Name, side/zone/squad, defense flags, concentration, inline Reaction toggle
  const nameBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvNameBtn",
    "data-gm-inspect-turn": row.turnKey
  }, row.name);
  nameBtn.addEventListener("click", () => {
    if (typeof inspectGmCombatantTurnView === "function") {
      inspectGmCombatantTurnView(row.turnKey, { openTurnView: true });
    } else if (typeof setGmInspectedTurnKey === "function") {
      setGmInspectedTurnKey(row.turnKey);
    }
  });

  const isSideEditorOpen = Boolean(
    _gmOverviewUi.openSideEditor &&
    _gmOverviewUi.openSideEditor.kind === "combatant" &&
    _gmOverviewUi.openSideEditor.id === row.id &&
    (!enc || !_gmOverviewUi.openSideEditor.encounterId || _gmOverviewUi.openSideEditor.encounterId === enc.id)
  );
  const sideBtn = _gmOvEl("button", {
    type: "button",
    className: _gmOvSideTagClass(row.side) + (isSideEditorOpen ? " is-selected" : ""),
    "data-gm-ov-side-btn": row.id,
    "aria-expanded": String(isSideEditorOpen),
    "aria-label": "Change side for " + row.name + " (currently " + _gmOvSideText(row.side) + ")"
  }, _gmOvBuildSideButtonContent(row.side));
  sideBtn.addEventListener("click", ev => {
    ev.stopPropagation();
    if (isSideEditorOpen) {
      _gmOverviewUi.openSideEditor = null;
    } else {
      _gmOverviewUi.openHpEditor = null;
      _gmOverviewUi.openCondEditor = null;
      _gmOverviewUi.openSideEditor = { encounterId: enc ? enc.id : "", kind: "combatant", id: row.id };
    }
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
  const metaTags = [];
  if (row.isActing) metaTags.push(_gmOvEl("span", { className: "gmTag is-acting" }, "Acting"));
  if (row.squadName && !isSquadMember) metaTags.push(_gmOvEl("span", { className: "gmTag" }, row.squadName));
  if (row.zone) metaTags.push(_gmOvEl("span", { className: "gmTag" }, row.zone));
  if (row.concentration) {
    metaTags.push(_gmOvEl("span", { className: "gmTag is-conc" }, "Conc: " + row.concentration));
  }

  const defChips = row.defenseFlags.map(f => {
    const toneClass = f.tone === "vuln" ? " is-vuln" : (f.tone === "imm" || f.tone === "cimm" ? " is-imm" : " is-res");
    const chip = _gmOvEl("button", {
      type: "button",
      className: "gmOvDefPill" + toneClass,
      "data-gm-def-flag": f.tone
    }, f.shortLabel);
    chip.addEventListener("click", () => _gmOvOpenDefensePopover(chip, row));
    return chip;
  });

  const isBlocked = row.reactionState === "blocked";
  const isUsed = row.reactionState === "used";
  const reactBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvReactBtn" + (isBlocked ? " is-blocked" : (isUsed ? " is-used" : " is-ready")),
    "data-gm-reaction-btn": row.id,
    "aria-pressed": String(isUsed),
    "aria-label": row.name + " reaction: " + (isBlocked ? ("blocked (" + (row.reactionBlockedReason || "Reactions unavailable") + ")") : (isUsed ? "used" : "ready")),
    disabled: isBlocked
  }, isBlocked ? "React: Blocked" : (isUsed ? "React: Used" : "React: Ready"));

  if (!isBlocked) {
    reactBtn.addEventListener("click", () => {
      if (typeof setGmCombatantReactionUsed !== "function") return;
      const nextUsed = !row.reactionUsed;
      _gmWithTargetedRender(() => setGmCombatantReactionUsed(row.id, nextUsed));
      _gmPatchOrRenderCombatant(row.id);
      const msg = nextUsed
        ? ("Marked reaction used for " + row.name + ".")
        : ("Restored reaction for " + row.name + ".");
      if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
      else showGmWorkspaceNotice(msg);
    });
  }

  const aoeModeOn = isGmOverviewAoeMode(enc);
  let selectCheck = null;
  if (aoeModeOn) {
    selectCheck = _gmOvEl("input", {
      type: "checkbox",
      className: "gmOvSelectCheck",
      "data-gm-select-id": row.id,
      "aria-label": "Select " + row.name + " for AoE action"
    });
    selectCheck.checked = isSelected;
    selectCheck.addEventListener("change", ev => {
      ev.stopPropagation();
      toggleGmCombatantSelected(row.id, selectCheck.checked, { encounter: enc });
    });
  }

  const showMemberIdx = isSquadMember && memberIndex !== null && !/#\d+/.test(row.name);
  const actorLeft = _gmOvEl("span", { className: "gmOvActorLead" }, [
    selectCheck,
    showMemberIdx ? _gmOvEl("span", { className: "gmOvMemberIdx" }, "#" + memberIndex) : null,
    nameBtn,
    sideBtn
  ]);
  const overflowBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvOverflowBtn",
    "data-gm-ov-overflow-btn": row.id,
    "aria-haspopup": "menu",
    "aria-expanded": "false",
    "aria-label": "More actions for " + row.name
  }, "⋯");
  overflowBtn.addEventListener("click", ev => {
    ev.stopPropagation();
    _openGmOvOverflowMenu(overflowBtn, row, enc);
  });
  const actorRight = _gmOvEl("span", { className: "gmOvActorRight" }, [reactBtn, overflowBtn]);
  // Pass 7.17z.6b (shared helper): Linked-companion control toggle & milestone status pills
  const compRowEl = row.combatant
    ? renderGmCompanionControlGroup(row.combatant, enc, {
        className: "gmOvCompRow",
        ariaLabel: "Companion controls for " + row.name,
        dataAttr: "data-gm-ov-comp-row",
        showUncommanded: false
      })
    : null;

  const identityCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--actor", "data-col": "Combatant" }, [
    _gmOvEl("div", { className: "gmOvActorTop" }, [actorLeft, actorRight]),
    _gmOvEl("div", { className: "gmOvTagRow" }, metaTags),
    compRowEl,
    defChips.length ? _gmOvEl("div", { className: "gmOvDefRow" }, defChips) : null
  ]);

  // 2. AC cell
  const acBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvAcBtn",
    "data-gm-ac-btn": row.id,
    "aria-label": row.name + " Armor Class " + row.ac
  }, String(row.ac));
  acBtn.addEventListener("click", () => _gmOvOpenDefensePopover(acBtn, row));
  const acCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--ac", "data-col": "AC" }, [acBtn]);

  // 3. Clickable HP fill-bar cell
  const hpFill = _gmOvEl("i", {
    className: "gmHpFill" + (row.hpTone !== "high" ? (" is-" + row.hpTone) : "")
  });
  hpFill.style.width = row.hpPct + "%";
  const hpText = row.tempHp > 0
    ? (row.hp + " / " + row.maxHp + " (+" + row.tempHp + ")")
    : (row.hp + " / " + row.maxHp);

  const isHpEditorOpen = Boolean(
    _gmOverviewUi.openHpEditor &&
    _gmOverviewUi.openHpEditor.combatantId === row.id &&
    (!enc || !_gmOverviewUi.openHpEditor.encounterId || _gmOverviewUi.openHpEditor.encounterId === enc.id)
  );
  const hpBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvHpBtn" + (row.hpTone !== "high" ? (" is-" + row.hpTone) : "") + (isHpEditorOpen ? " is-editor-open" : ""),
    "data-gm-hp-btn": row.id,
    "data-hp-tone": row.hpTone,
    "aria-expanded": String(isHpEditorOpen),
    "aria-label": row.name + " Hit Points " + hpText
  }, [
    _gmOvEl("span", { className: "gmOvHpText" }, hpText),
    _gmOvEl("span", { className: "gmHpTrack", "aria-hidden": "true" }, [hpFill])
  ]);
  hpBtn.addEventListener("click", () => {
    if (typeof _gmOverviewInlineEditors.hp === "function") {
      _gmOverviewInlineEditors.hp(row, enc, hpBtn);
      return;
    }
    _gmOvOpenHpPopover(hpBtn, row);
  });
  let deathPipsNode = null;
  if (row.hp <= 0 && !row.defeated) {
    const rowUsesDeathSaves = typeof row.usesDeathSaves === "boolean"
      ? row.usesDeathSaves
      : (typeof doesGmCombatantUseDeathSaves === "function" && row.combatant
        ? doesGmCombatantUseDeathSaves(row.combatant)
        : false);
    const rowKnockedOut = typeof row.knockedOut === "boolean"
      ? row.knockedOut
      : Boolean(row.combatant?.session?.knockedOut);
    if (rowUsesDeathSaves) {
      const ds = row.deathSaves || { successes: 0, failures: 0, stabilized: false };
      const isStable = Boolean(ds.stabilized);
      const compactText = typeof formatGmDeathSavesCompact === "function"
        ? formatGmDeathSavesCompact(row.combatant || { deathSaves: ds })
        : (isStable ? "Stable" : ("\u2713".repeat(ds.successes) + "\u25cb".repeat(3 - ds.successes) + " \u00b7 " + "\u2715".repeat(ds.failures) + "\u25cb".repeat(3 - ds.failures)));
      deathPipsNode = _gmOvEl("div", {
        className: "gmOvDeathPips" + (isStable ? " is-stable" : ""),
        "data-gm-ov-death-saves": isStable ? "stable" : (ds.successes + "/" + ds.failures),
        "aria-label": isStable
          ? (row.name + " stabilized at 0 HP")
          : (row.name + " death saves: " + ds.successes + " of 3 successes, " + ds.failures + " of 3 failures")
      }, compactText);
    } else if (rowKnockedOut) {
      deathPipsNode = _gmOvEl("div", {
        className: "gmOvDeathPips is-stable",
        "data-gm-ov-knocked-out": "true",
        "aria-label": row.name + " knocked unconscious at 0 HP"
      }, "Knocked out");
    }
  }
  const maxHpPenNode = row.maxHpPenalty > 0
    ? _gmOvEl("div", {
        className: "gmOvMaxHpPenTag",
        "data-gm-max-hp-penalty": row.id
      }, "−" + row.maxHpPenalty + " max HP")
    : null;
  const hpCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--hp", "data-col": "HP" }, [hpBtn, maxHpPenNode, deathPipsNode].filter(Boolean));

  // 4. All 6 Saving Throws cell with live saveMode() hints
  const saveBtns = row.saves.map(sv => {
    const svClasses = ["gmOvSaveBtn"];
    if (sv.badgeKind) svClasses.push("has-hint", "is-" + sv.badgeKind);
    const labelParts = [row.name, sv.ability, "saving throw", sv.signed];
    if (sv.badgeKind === "auto-fail") labelParts.push("(automatic failure)");
    else if (sv.badgeKind === "adv") labelParts.push("(advantage)");
    else if (sv.badgeKind === "dis") labelParts.push("(disadvantage)");
    else if (sv.badgeKind === "cond") labelParts.push("(conditional modifier)");

    const btn = _gmOvEl("button", {
      type: "button",
      className: svClasses.join(" "),
      "data-gm-save-ability": sv.ability,
      "data-gm-save-hint": sv.badgeKind || "normal",
      "aria-label": labelParts.join(" ")
    }, [
      _gmOvEl("span", { className: "gmOvSaveAb" }, sv.short),
      _gmOvEl("span", { className: "gmOvSaveVal" }, sv.signed),
      sv.badgeText ? _gmOvEl("span", { className: "gmOvSaveBadge is-" + sv.badgeKind, "aria-hidden": "true" }, sv.badgeText) : null
    ]);
    btn.addEventListener("click", () => _gmOvOpenSavePopover(btn, row, sv));
    return btn;
  });
  const savesCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--saves", "data-col": "Saving Throws" }, [
    _gmOvEl("div", { className: "gmOvSaveGrid" }, saveBtns)
  ]);

  // 5. Conditions cell (inspectable chips + 1-click removal + "+ Condition" inline picker toggle)
  const condNodes = row.conditions.map(cond => {
    let label = cond.name;
    if (cond.level) label += " " + cond.level;
    if (cond.remainingRounds !== null && cond.remainingRounds !== undefined) {
      label += " (" + cond.remainingRounds + "r)";
    }
    const chipBtn = _gmOvEl("button", {
      type: "button",
      className: "gmOvCondChip",
      "data-gm-cond-name": cond.name
    }, label);
    chipBtn.addEventListener("click", () => _gmOvOpenConditionPopover(chipBtn, row, cond));

    const removeBtn = _gmOvEl("button", {
      type: "button",
      className: "gmOvCondRemoveBtn",
      "data-gm-cond-remove": cond.id || cond.name,
      "data-gm-cond-remove-name": cond.name,
      "aria-label": "Remove " + cond.name + " from " + row.name
    }, "×");
    removeBtn.addEventListener("click", ev => {
      ev.stopPropagation();
      if (typeof removeGmCombatantCondition !== "function") return;
      const res = _gmWithTargetedRender(() => removeGmCombatantCondition(row.id, cond.id || cond.name));
      if (res && res.ok) {
        const msg = "Removed " + cond.name + " from " + row.name + ".";
        _gmPatchOrRenderCombatant(row.id, { encounter: enc });
        if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
        else showGmWorkspaceNotice(msg);
      }
    });

    return _gmOvEl("span", {
      className: "gmOvCondChipGroup",
      "data-gm-cond-chip": cond.name
    }, [chipBtn, removeBtn]);
  });

  const isCondEditorOpen = Boolean(
    _gmOverviewUi.openCondEditor &&
    _gmOverviewUi.openCondEditor.combatantId === row.id &&
    (!enc || !_gmOverviewUi.openCondEditor.encounterId || _gmOverviewUi.openCondEditor.encounterId === enc.id)
  );
  const addCondBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvAddCondBtn" + (isCondEditorOpen ? " is-editor-open" : ""),
    "data-gm-cond-add": row.id,
    "aria-expanded": String(isCondEditorOpen),
    "aria-label": (isCondEditorOpen ? "Close condition picker for " : "Add condition to ") + row.name
  }, "+ Condition");
  addCondBtn.addEventListener("click", () => {
    if (typeof _gmOverviewInlineEditors.condition === "function") {
      _gmOverviewInlineEditors.condition(row, enc, null, addCondBtn);
    }
  });

  const condCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--conds", "data-col": "Conditions" }, [
    _gmOvEl("div", { className: "gmOvCondList" }, condNodes.concat([addCondBtn]))
  ]);

  return _gmOvEl("tr", {
    className: rowClasses.join(" "),
    "data-gm-overview-row": row.id,
    "data-gm-squad-member": isSquadMember ? (row.squadId || "") : null,
    "data-side": row.side
  }, [identityCell, acCell, hpCell, savesCell, condCell]);
}

function _renderGmSquadHeaderRow(group, enc) {
  const rowClasses = ["gmOvSquadRow"];
  if (group.isActing) rowClasses.push("is-acting");
  if (group.isInspecting) rowClasses.push("is-inspecting");
  if (group.expanded) rowClasses.push("is-expanded");

  const squadTurnKey = group.turnKey || (typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(group.squadId) : ("squad:" + group.squadId));
  const toggleBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvSquadToggleBtn",
    "data-gm-squad-toggle": group.squadId,
    "aria-expanded": String(group.expanded),
    "aria-label": (group.expanded ? "Collapse " : "Expand ") + group.squadName + " (" + group.activeCount + " of " + group.totalCount + " active)"
  }, [
    _gmOvEl("span", { className: "gmOvChevron" + (group.expanded ? " is-open" : ""), "aria-hidden": "true" }, "▾")
  ]);
  toggleBtn.addEventListener("click", () => {
    if (typeof setGmSquadCollapsed === "function") {
      setGmSquadCollapsed(group.squadId, group.expanded);
    }
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const squadNameBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvSquadNameBtn",
    "data-gm-inspect-turn": squadTurnKey
  }, group.squadName);
  squadNameBtn.addEventListener("click", () => {
    if (typeof inspectGmCombatantTurnView === "function") {
      inspectGmCombatantTurnView(squadTurnKey, { openTurnView: true });
    } else if (typeof setGmInspectedTurnKey === "function") {
      setGmInspectedTurnKey(squadTurnKey);
    }
  });

  const squadLead = _gmOvEl("div", { className: "gmOvSquadLead" }, [
    toggleBtn,
    squadNameBtn,
    _gmOvEl("span", { className: "gmOvSquadCount" }, group.activeCount + " / " + group.totalCount)
  ]);

  const isSqSideEditorOpen = Boolean(
    _gmOverviewUi.openSideEditor &&
    _gmOverviewUi.openSideEditor.kind === "squad" &&
    _gmOverviewUi.openSideEditor.id === group.squadId &&
    (!enc || !_gmOverviewUi.openSideEditor.encounterId || _gmOverviewUi.openSideEditor.encounterId === enc.id)
  );
  const sqSideBtn = _gmOvEl("button", {
    type: "button",
    className: _gmOvSideTagClass(group.side) + (isSqSideEditorOpen ? " is-selected" : ""),
    "data-gm-ov-squad-side-btn": group.squadId,
    "aria-expanded": String(isSqSideEditorOpen),
    "aria-label": "Change side for " + group.squadName + " (currently " + _gmOvSideText(group.side) + ")"
  }, _gmOvBuildSideButtonContent(group.side));
  sqSideBtn.addEventListener("click", ev => {
    ev.stopPropagation();
    if (isSqSideEditorOpen) {
      _gmOverviewUi.openSideEditor = null;
    } else {
      _gmOverviewUi.openHpEditor = null;
      _gmOverviewUi.openCondEditor = null;
      _gmOverviewUi.openSideEditor = { encounterId: enc ? enc.id : "", kind: "squad", id: group.squadId };
    }
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
  const metaTags = [sqSideBtn];
  metaTags.push(_gmOvEl("span", { className: "gmTag" }, "Squad"));
  if (group.isActing) metaTags.push(_gmOvEl("span", { className: "gmTag is-acting" }, "Acting"));
  if (group.zone) metaTags.push(_gmOvEl("span", { className: "gmTag" }, group.zone));
  if (group.concentratingCount > 0) {
    metaTags.push(_gmOvEl("span", { className: "gmTag is-conc" }, group.concentratingCount + " conc"));
  }
  if (group.defeatedCount > 0) {
    metaTags.push(_gmOvEl("span", { className: "gmTag" }, group.defeatedCount + " defeated"));
  }
  if (group.forceExpanded && group.members.length < group.allActiveMembers.length) {
    metaTags.push(_gmOvEl("span", { className: "gmTag is-inspecting" }, "Showing " + group.members.length + " of " + group.allActiveMembers.length));
  }

  const aoeModeOn = isGmOverviewAoeMode(enc);
  let selectSquadBtn = null;
  if (aoeModeOn) {
    const activeMemberIds = Array.isArray(group.allActiveMembers) ? group.allActiveMembers.map(m => m.id) : [];
    const selectedInSquad = activeMemberIds.filter(id => _gmOverviewUi.selectedIds && _gmOverviewUi.selectedIds.has(id)).length;
    const allSquadSelected = activeMemberIds.length > 0 && selectedInSquad === activeMemberIds.length;
    const partialSquadSelected = selectedInSquad > 0 && !allSquadSelected;
    const selectSquadLabel = allSquadSelected
      ? ("Selected (" + selectedInSquad + "/" + activeMemberIds.length + ")")
      : (partialSquadSelected ? ("Select squad (" + selectedInSquad + "/" + activeMemberIds.length + ")") : "Select squad");
    selectSquadBtn = _gmOvEl("button", {
      type: "button",
      className: "gmOvSquadSelectBtn" + (allSquadSelected ? " is-selected" : (partialSquadSelected ? " is-partial" : "")),
      "data-gm-select-squad": group.squadId,
      "aria-pressed": String(allSquadSelected),
      "aria-label": (allSquadSelected ? "Deselect all active members of " : "Select all active members of ") + group.squadName
    }, selectSquadLabel);
    selectSquadBtn.addEventListener("click", ev => {
      ev.stopPropagation();
      selectGmSquadCombatants(group.squadId, !allSquadSelected, { encounter: enc });
    });
  }

  const identityCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--actor", "data-col": "Squad" }, [
    _gmOvEl("div", { className: "gmOvSquadTop" }, [squadLead, selectSquadBtn]),
    _gmOvEl("div", { className: "gmOvTagRow" }, metaTags)
  ]);

  const sqAcBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvAcBtn gmOvSquadAcBtn",
    "data-gm-squad-ac-btn": group.squadId,
    "aria-label": group.squadName + " Armor Class " + group.acSummary + " — inspect defenses"
  }, String(group.acSummary));
  sqAcBtn.addEventListener("click", () => {
    const repRow = group.representativeRow || (Array.isArray(group.allActiveMembers) && group.allActiveMembers[0]) || null;
    if (repRow) {
      _gmOvOpenDefensePopover(sqAcBtn, repRow);
    } else if (typeof setGmSquadCollapsed === "function") {
      setGmSquadCollapsed(group.squadId, false);
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
  });
  const acCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--ac", "data-col": "AC" }, [sqAcBtn]);

  const hpFill = _gmOvEl("i", {
    className: "gmHpFill" + (group.hpTone !== "high" ? (" is-" + group.hpTone) : "")
  });
  hpFill.style.width = group.hpPct + "%";
  const hpText = group.totalTempHp > 0
    ? (group.totalHp + " / " + group.totalMaxHp + " (+" + group.totalTempHp + ")")
    : (group.totalHp + " / " + group.totalMaxHp);
  const sqHpBtn = _gmOvEl("button", {
    type: "button",
    className: "gmOvHpBtn gmOvSquadHpBtn" + (group.hpTone !== "high" ? (" is-" + group.hpTone) : ""),
    "data-gm-squad-hp-btn": group.squadId,
    "data-hp-tone": group.hpTone,
    "aria-expanded": String(group.expanded),
    "aria-label": group.squadName + " Hit Points " + hpText + " — " + (group.expanded ? "focus squad members" : "expand squad members")
  }, [
    _gmOvEl("span", { className: "gmOvSquadHpHead" }, [
      _gmOvEl("span", { className: "gmOvHpText" }, hpText),
      group.damagedCount > 0
        ? _gmOvEl("span", { className: "gmOvSquadHpSub" }, group.damagedCount + " dmg")
        : null
    ]),
    _gmOvEl("span", { className: "gmHpTrack", "aria-hidden": "true" }, [hpFill])
  ]);
  sqHpBtn.addEventListener("click", () => {
    try { closeMathPopover({ restoreFocus: false }); } catch {}
    if (!group.expanded && typeof setGmSquadCollapsed === "function") {
      setGmSquadCollapsed(group.squadId, false);
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
    const firstMemberId = (Array.isArray(group.allActiveMembers) && group.allActiveMembers[0]?.id) || "";
    const focusSel = firstMemberId
      ? ('[data-gm-hp-btn="' + firstMemberId + '"]')
      : ('tr[data-gm-squad-member="' + group.squadId + '"] [data-gm-hp-btn]');
    const targetHpBtn = document.querySelector(focusSel);
    if (targetHpBtn && typeof targetHpBtn.focus === "function") {
      try { targetHpBtn.focus(); } catch {}
    }
  });
  const hpCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--hp", "data-col": "HP" }, [sqHpBtn]);

  let savesContent;
  if (group.uniformSaves && group.representativeRow) {
    const rep = group.representativeRow;
    const saveBtns = rep.saves.map(sv => {
      const svClasses = ["gmOvSaveBtn"];
      if (sv.badgeKind) svClasses.push("has-hint", "is-" + sv.badgeKind);
      const btn = _gmOvEl("button", {
        type: "button",
        className: svClasses.join(" "),
        "data-gm-save-ability": sv.ability,
        "data-gm-save-hint": sv.badgeKind || "normal",
        "aria-label": group.squadName + " " + sv.ability + " saving throw " + sv.signed
      }, [
        _gmOvEl("span", { className: "gmOvSaveAb" }, sv.short),
        _gmOvEl("span", { className: "gmOvSaveVal" }, sv.signed),
        sv.badgeText ? _gmOvEl("span", { className: "gmOvSaveBadge is-" + sv.badgeKind, "aria-hidden": "true" }, sv.badgeText) : null
      ]);
      btn.addEventListener("click", () => _gmOvOpenSavePopover(btn, rep, sv));
      return btn;
    });
    savesContent = _gmOvEl("div", { className: "gmOvSaveGrid" }, saveBtns);
  } else {
    savesContent = _gmOvEl("span", { className: "gmOvNone" }, "Varies — expand");
  }
  const savesCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--saves", "data-col": "Saving Throws" }, [savesContent]);

  const condItems = group.conditionSummary.map(cs =>
    _gmOvEl("span", { className: "gmTag is-conc" }, cs.name + " ×" + cs.count)
  );
  condItems.push(_gmOvEl("span", { className: "gmTag" }, group.readyReactionsCount + "/" + group.activeCount + " react"));
  const condCell = _gmOvEl("td", { className: "gmOvCell gmOvCell--conds", "data-col": "Conditions" }, [
    _gmOvEl("div", { className: "gmOvCondList" }, condItems)
  ]);

  return _gmOvEl("tr", {
    className: rowClasses.join(" "),
    "data-gm-squad-row": group.squadId,
    "data-collapsed": String(!group.expanded),
    "data-side": group.side
  }, [identityCell, acCell, hpCell, savesCell, condCell]);
}

function _renderGmOverviewFilterBar(enc, allActiveRows, matchedCount, filters) {
  const zones = buildGmOverviewZones(enc);
  const damagedCount = allActiveRows.filter(r => r.maxHp > 0 && r.hp < r.maxHp).length;
  const concCount = allActiveRows.filter(r => Boolean(r.concentration)).length;
  const activeFilterOn = isGmOverviewFilterActive(filters);

  const searchInp = _gmOvEl("input", {
    type: "search",
    id: "gmOvSearchInput",
    className: "gmOvSearchInput",
    placeholder: "Search name, squad, zone, condition…",
    "aria-label": "Filter combatants",
    value: filters.search
  });
  searchInp.value = filters.search;
  searchInp.addEventListener("input", () => {
    setGmOverviewFilters({ search: searchInp.value }, { encounter: enc, preserveSearchFocus: true });
  });

  const searchWrapChildren = [searchInp];
  if (filters.search) {
    const clearSearchBtn = _gmOvEl("button", {
      type: "button",
      id: "gmOvSearchClearBtn",
      className: "gmOvSearchClearBtn",
      "aria-label": "Clear combatant search"
    }, "×");
    clearSearchBtn.addEventListener("click", () => {
      setGmOverviewFilters({ search: "" }, { encounter: enc, preserveSearchFocus: true });
    });
    searchWrapChildren.push(clearSearchBtn);
  }

  const statusDefs = [
    { key: "active", label: "Active", count: allActiveRows.length },
    { key: "damaged", label: "Damaged", count: damagedCount },
    { key: "concentrating", label: "Concentrating", count: concCount }
  ];
  const statusBtns = statusDefs.map(def => {
    const selected = filters.status === def.key;
    const btn = _gmOvEl("button", {
      type: "button",
      className: "gmOvFilterChip" + (selected ? " is-selected" : ""),
      "data-gm-filter-status": def.key,
      "aria-pressed": String(selected)
    }, [
      _gmOvEl("span", null, def.label),
      _gmOvEl("span", { className: "gmOvFilterCount" }, String(def.count))
    ]);
    btn.addEventListener("click", () => {
      setGmOverviewFilters({ status: def.key }, { encounter: enc });
    });
    return btn;
  });

  const aoeModeOn = isGmOverviewAoeMode(enc);
  const aoeToggleBtn = _gmOvEl("button", {
    type: "button",
    id: "gmAoEModeToggleBtn",
    className: "gmOvFilterChip gmOvAoeModeBtn" + (aoeModeOn ? " is-selected" : ""),
    "aria-pressed": String(aoeModeOn)
  }, "Multi-target / AoE");
  aoeToggleBtn.addEventListener("click", () => {
    toggleGmOverviewAoeMode({ encounter: enc });
  });

  const filterRows = [
    _gmOvEl("div", { className: "gmOvFilterPrimary gmOvToolbar" }, [
      _gmOvEl("div", { className: "gmOvSearchWrap" }, searchWrapChildren),
      _gmOvEl("div", { className: "gmOvFilterGroup", role: "group", "aria-label": "Status filter" }, statusBtns),
      aoeToggleBtn
    ])
  ];

  if (zones.length > 0 || activeFilterOn) {
    const secondaryChildren = [];
    if (zones.length > 0) {
      const allZonesSelected = !filters.zone;
      const zoneBtns = [
        _gmOvEl("button", {
          type: "button",
          className: "gmOvFilterChip" + (allZonesSelected ? " is-selected" : ""),
          "data-gm-filter-zone": "",
          "aria-pressed": String(allZonesSelected)
        }, "All zones")
      ];
      zoneBtns[0].addEventListener("click", () => {
        setGmOverviewFilters({ zone: "" }, { encounter: enc });
      });
      for (const z of zones) {
        const zSel = filters.zone.toLowerCase() === z.toLowerCase();
        const zBtn = _gmOvEl("button", {
          type: "button",
          className: "gmOvFilterChip" + (zSel ? " is-selected" : ""),
          "data-gm-filter-zone": z,
          "aria-pressed": String(zSel)
        }, z);
        zBtn.addEventListener("click", () => {
          setGmOverviewFilters({ zone: zSel ? "" : z }, { encounter: enc });
        });
        zoneBtns.push(zBtn);
      }
      secondaryChildren.push(
        _gmOvEl("div", { className: "gmOvFilterGroup", role: "group", "aria-label": "Zone filter" }, [
          _gmOvEl("span", { className: "gmOvFilterLabel" }, "Zone"),
          ...zoneBtns
        ])
      );
    }

    if (activeFilterOn) {
      const clearAllBtn = _gmOvEl("button", {
        type: "button",
        id: "gmOvClearFiltersBtn",
        className: "gmOvClearFiltersBtn"
      }, "Clear filters");
      clearAllBtn.addEventListener("click", () => {
        resetGmOverviewFilters({ encounter: enc });
      });
      secondaryChildren.push(
        _gmOvEl("div", { className: "gmOvFilterMeta" }, [
          _gmOvEl("span", { id: "gmOvFilterCountLabel", className: "gmHeaderMeta" }, "Showing " + matchedCount + " of " + allActiveRows.length),
          clearAllBtn
        ])
      );
    }

    filterRows.push(_gmOvEl("div", { className: "gmOvFilterSecondary" }, secondaryChildren));
  }

  return _gmOvEl("div", { id: "gmOvFilterBar", className: "gmOvFilterBar" }, filterRows);
}

function _renderGmDefeatedTray(enc, defeatedRows) {
  if (!Array.isArray(defeatedRows) || !defeatedRows.length) return null;
  const isOpen = getGmDefeatedTrayOpen(enc);

  const toggleBtn = _gmOvEl("button", {
    type: "button",
    id: "gmDefeatedTrayToggle",
    className: "gmDefeatedToggle" + (isOpen ? " is-open" : ""),
    "aria-expanded": String(isOpen),
    "aria-controls": "gmDefeatedList"
  }, [
    _gmOvEl("span", { className: "gmOvChevron" + (isOpen ? " is-open" : ""), "aria-hidden": "true" }, "▾"),
    _gmOvEl("span", { className: "gmDefeatedTitle" }, "Defeated"),
    _gmOvEl("span", { className: "gmDefeatedCount" }, String(defeatedRows.length))
  ]);
  toggleBtn.addEventListener("click", () => {
    setGmDefeatedTrayOpen(!isOpen, { encounter: enc });
  });

  const itemNodes = defeatedRows.map(row => {
    const tags = [_gmOvEl("span", { className: _gmOvSideTagClass(row.side) }, _gmOvSideText(row.side))];
    if (row.squadName) tags.push(_gmOvEl("span", { className: "gmTag" }, row.squadName));
    if (row.zone) tags.push(_gmOvEl("span", { className: "gmTag" }, row.zone));
    tags.push(_gmOvEl("span", { className: "gmTag" }, "0 / " + row.maxHp + " HP"));

    const reviveBtn = _gmOvEl("button", {
      type: "button",
      className: "gmDefeatedReviveBtn",
      "data-gm-revive-btn": row.id,
      "aria-label": "Revive " + row.name + " to 1 HP"
    }, "Revive");
    reviveBtn.addEventListener("click", () => {
      if (typeof setGmCombatantHp !== "function") return;
      const res = setGmCombatantHp(row.id, 1, { revive: true, label: "Revive " + row.name });
      if (res && res.ok) {
        const msg = "Revived " + row.name + " at 1 HP.";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
        else showGmWorkspaceNotice(msg);
      }
    });

    const removeBtn = _gmOvEl("button", {
      type: "button",
      className: "gmDefeatedRemoveBtn",
      "data-gm-defeated-remove": row.id,
      "aria-label": "Remove " + row.name + " from encounter"
    }, "Remove");
    removeBtn.addEventListener("click", () => {
      if (typeof removeGmCombatant !== "function") return;
      const ok = removeGmCombatant(row.id);
      if (ok) {
        const msg = "Removed " + row.name + " from encounter.";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
        else showGmWorkspaceNotice(msg);
      }
    });

    return _gmOvEl("div", {
      className: "gmDefeatedRow",
      "data-gm-defeated-row": row.id,
      "data-side": row.side
    }, [
      _gmOvEl("div", { className: "gmDefeatedInfo" }, [
        _gmOvEl("span", { className: "gmDefeatedName" }, row.name),
        _gmOvEl("div", { className: "gmOvTagRow" }, tags)
      ]),
      _gmOvEl("div", { className: "gmDefeatedActions" }, [reviveBtn, removeBtn])
    ]);
  });

  const listEl = _gmOvEl("div", {
    id: "gmDefeatedList",
    className: "gmDefeatedList",
    hidden: !isOpen
  }, itemNodes);

  return _gmOvEl("section", {
    id: "gmDefeatedTray",
    className: "gmDefeatedTray",
    "aria-label": "Defeated combatants"
  }, [toggleBtn, listEl]);
}

function renderGmOverviewTable(stageEl, ctx) {
  _closeGmOvOverflowMenu(false);
  const enc = ctx?.encounter || null;
  if (enc) _gmOvSyncUiEncounter(enc);
  const order = Array.isArray(ctx?.order) ? ctx.order : [];
  const actingEntry = ctx?.actingEntry || null;
  const inspectedEntry = ctx?.inspectedEntry || null;
  const targetEntry = inspectedEntry || actingEntry || order[0] || null;
  // CV-12: Overview mode shows all combatants at once, so #gmDivergeNotice is hidden here.
  const nodes = [];

  if (targetEntry && (typeof document === "undefined" || !document.getElementById("gmHeaderViewToggle"))) {
    nodes.push(_renderGmStageViewSwitcher(enc, targetEntry, "overview"));
  }

  const allRows = buildGmOverviewTableModel(enc, order, ctx);
  const defeatedRows = buildGmOverviewDefeatedModel(enc, ctx);
  const filters = getGmOverviewFilters(enc);
  const groups = buildGmOverviewDisplayGroups(enc, order, ctx, filters, allRows);

  let matchedCount = 0;
  const visibleRowIds = new Set();
  for (const g of groups) {
    if (g.kind === "solo") {
      matchedCount += 1;
      visibleRowIds.add(g.row.id);
    } else if (g.kind === "squad") {
      matchedCount += g.members.length;
      if (g.expanded) {
        for (const m of g.members) visibleRowIds.add(m.id);
      }
    }
  }

  const headTitle = targetEntry && targetEntry.side === "party"
    ? (targetEntry.name + " — Combatant Overview")
    : "Combatant Overview";

  nodes.push(_gmOvEl("div", { className: "gmStageCardHead gmOvHead" }, [
    _gmOvEl("div", { className: "gmStageCardTitleWrap" }, [
      _gmOvEl("h3", { id: "gmStageActorTitle", className: "gmStageCardTitle" }, headTitle),
      targetEntry && targetEntry.side === "party"
        ? _gmOvEl("span", { className: "gmTag is-party" }, "Party turn")
        : null,
      _gmOvEl("span", { className: "gmTag" }, allRows.length + " active"),
      defeatedRows.length > 0
        ? _gmOvEl("span", { className: "gmTag" }, defeatedRows.length + " defeated")
        : null
    ]),
    _gmOvEl("span", { className: "gmHeaderMeta" }, "Click HP or + Condition to edit inline; click AC, saves, or flags to inspect")
  ]));

  // Clean stale editor state if encounter switched or combatant left visible active rows
  if (_gmOverviewUi.openHpEditor && enc && _gmOverviewUi.openHpEditor.encounterId && _gmOverviewUi.openHpEditor.encounterId !== enc.id) {
    _gmOverviewUi.openHpEditor = null;
  }
  if (_gmOverviewUi.alertBanner && enc && _gmOverviewUi.alertBanner.encounterId && _gmOverviewUi.alertBanner.encounterId !== enc.id) {
    _gmOverviewUi.alertBanner = null;
  }
  if (_gmOverviewUi.postDamageTriggersEncounterId && enc && _gmOverviewUi.postDamageTriggersEncounterId !== enc.id) {
    _gmOverviewUi.postDamageTriggers = [];
    _gmOverviewUi.postDamageTriggersEncounterId = "";
  }
  if (_gmOverviewUi.openHpEditor && !visibleRowIds.has(_gmOverviewUi.openHpEditor.combatantId)) {
    _gmOverviewUi.openHpEditor = null;
  }
  if (_gmOverviewUi.openCondEditor && enc && _gmOverviewUi.openCondEditor.encounterId && _gmOverviewUi.openCondEditor.encounterId !== enc.id) {
    _gmOverviewUi.openCondEditor = null;
  }
  if (_gmOverviewUi.openCondEditor && !visibleRowIds.has(_gmOverviewUi.openCondEditor.combatantId)) {
    _gmOverviewUi.openCondEditor = null;
  }
  if (_gmOverviewUi.openSideEditor && enc && _gmOverviewUi.openSideEditor.encounterId && _gmOverviewUi.openSideEditor.encounterId !== enc.id) {
    _gmOverviewUi.openSideEditor = null;
  }
  if (_gmOverviewUi.openSideEditor && _gmOverviewUi.openSideEditor.kind === "combatant" && !visibleRowIds.has(_gmOverviewUi.openSideEditor.id)) {
    _gmOverviewUi.openSideEditor = null;
  }
  if (_gmOverviewUi.openSideEditor && _gmOverviewUi.openSideEditor.kind === "squad") {
    const visibleSquadIds = new Set(groups.filter(g => g.kind === "squad").map(g => g.squadId));
    if (!visibleSquadIds.has(_gmOverviewUi.openSideEditor.id)) {
      _gmOverviewUi.openSideEditor = null;
    }
  }

  // Prune stale batch selections & resolved/defeated concentration prompts
  const activeIdSet = new Set(allRows.map(r => r.id));
  if (_gmOverviewUi.selectedIds && _gmOverviewUi.selectedIds.size) {
    for (const sid of Array.from(_gmOverviewUi.selectedIds)) {
      if (!activeIdSet.has(sid)) _gmOverviewUi.selectedIds.delete(sid);
    }
  }
  if (Array.isArray(_gmOverviewUi.batchConcPrompts) && _gmOverviewUi.batchConcPrompts.length) {
    const rowById = new Map(allRows.map(r => [r.id, r]));
    _gmOverviewUi.batchConcPrompts = _gmOverviewUi.batchConcPrompts.filter(p => {
      const r = rowById.get(p.combatantId);
      return Boolean(r && r.hp > 0 && r.concentration);
    });
  }

  if (allRows.length > 0) {
    nodes.push(_renderGmOverviewFilterBar(enc, allRows, matchedCount, filters));
  }

  const aoeModeOn = isGmOverviewAoeMode(enc);
  if (allRows.length > 0 && aoeModeOn) {
    const visibleActiveIds = [];
    for (const g of groups) {
      if (g.kind === "solo") visibleActiveIds.push(g.row.id);
      else if (g.kind === "squad") {
        for (const m of g.members) visibleActiveIds.push(m.id);
      }
    }
    const selAllBtn = _gmOvEl("button", {
      type: "button",
      id: "gmAoESelectAllVisibleBtn",
      className: "gmOvClearFiltersBtn",
      disabled: visibleActiveIds.length === 0,
      "aria-label": visibleActiveIds.length === 0 ? "Select all visible (no visible combatants)" : null
    }, "Select all visible");
    selAllBtn.addEventListener("click", () => {
      for (const id of visibleActiveIds) _gmOverviewUi.selectedIds.add(id);
      _gmOverviewUi.batchState.lastNotice = null;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });

    const clearModeBtn = _gmOvEl("button", {
      type: "button",
      id: "gmAoEClearBtn",
      className: "gmOvClearFiltersBtn"
    }, "Clear");
    clearModeBtn.addEventListener("click", () => {
      clearGmBatchSelection({ encounter: enc });
    });

    const exitModeBtn = _gmOvEl("button", {
      type: "button",
      id: "gmAoEExitBtn",
      className: "gmOvClearFiltersBtn"
    }, "Exit AoE mode");
    exitModeBtn.addEventListener("click", () => {
      setGmOverviewAoeMode(false, { encounter: enc });
    });

    nodes.push(_gmOvEl("div", { id: "gmAoEModeBar", className: "gmAoEModeBar", role: "region", "aria-label": "Multi-target AoE selection mode" }, [
      _gmOvEl("span", { className: "gmAoEModeText" }, "Multi-target / AoE mode — select targets below"),
      _gmOvEl("div", { className: "gmAoEModeActions" }, [selAllBtn, clearModeBtn, exitModeBtn])
    ]));
  }

  const alertNode = _renderGmOverviewAlertBanner(enc);
  if (alertNode) nodes.push(alertNode);

  const batchConcNode = _renderGmBatchConcBanner(enc, allRows);
  if (batchConcNode) nodes.push(batchConcNode);

  const postTrigBannerNode = _renderGmOverviewTriggerBanner(enc);
  if (postTrigBannerNode) nodes.push(postTrigBannerNode);

  const selectedIds = aoeModeOn ? getGmSelectedCombatantIds(enc, allRows) : [];
  const batchBarNode = aoeModeOn ? _renderGmBatchActionBar(enc, allRows, selectedIds) : null;
  if (batchBarNode) nodes.push(batchBarNode);

  if (!allRows.length) {
    nodes.push(_gmOvEl("p", { className: "gmEmptyLead" }, "No active combatants in the overview table yet."));
  } else if (!groups.length) {
    const emptyClearBtn = _gmOvEl("button", {
      type: "button",
      className: "gmSecondaryBtn"
    }, "Clear filters");
    emptyClearBtn.addEventListener("click", () => resetGmOverviewFilters({ encounter: enc }));
    nodes.push(_gmOvEl("div", { id: "gmOvEmptyFilter", className: "gmOvEmptyFilter" }, [
      _gmOvEl("p", { className: "gmEmptyLead" }, "No active combatants match the current filters."),
      emptyClearBtn
    ]));
  } else {
    const trNodes = [];
    const renderInlineSideRow = (kind, id, name, currentSide) => {
      const sides = [
        { id: "party", label: "Party" },
        { id: "ally", label: "Ally" },
        { id: "enemy", label: "Enemy" },
        { id: "neutral", label: "Neutral" }
      ];
      const pills = sides.map(s => {
        const active = currentSide === s.id;
        const btn = _gmOvEl("button", {
          type: "button",
          className: "gmFilterPill" + (active ? " is-selected" : ""),
          "data-gm-ov-side-choice": s.id,
          "aria-pressed": String(active)
        }, s.label);
        btn.addEventListener("click", () => {
          _gmOverviewUi.openSideEditor = null;
          let res = null;
          if (kind === "squad" && typeof setGmSquadSide === "function") {
            res = setGmSquadSide(id, s.id);
          } else if (kind === "combatant" && typeof setGmCombatantSide === "function") {
            res = setGmCombatantSide(id, s.id);
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          if (res && res.ok) {
            const msg = "Changed " + name + " side to " + s.label + ".";
            if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
            else showGmWorkspaceNotice(msg);
          }
        });
        return btn;
      });
      const closeBtn = _gmOvEl("button", {
        type: "button",
        className: "gmMiniBtn",
        "data-gm-ov-side-close": id
      }, "Close");
      closeBtn.addEventListener("click", () => {
        _gmOverviewUi.openSideEditor = null;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      return _gmOvEl("tr", {
        className: "gmOvEditorRow gmOvSideEditorRow",
        "data-gm-ov-side-editor": id,
        "data-gm-ov-side-editor-kind": kind
      }, [
        _gmOvEl("td", { colSpan: "5", className: "gmOvEditorCell" }, [
          _gmOvEl("div", { className: "gmInlineChoiceBar", role: "group", "aria-label": "Change side for " + name }, [
            _gmOvEl("span", { className: "gmFieldLabel" }, "Change side — " + name),
            _gmOvEl("div", { className: "gmSidePills" }, pills),
            closeBtn
          ])
        ])
      ]);
    };
    for (const g of groups) {
      if (g.kind === "squad") {
        trNodes.push(_renderGmSquadHeaderRow(g, enc));
        if (_gmOverviewUi.openSideEditor && _gmOverviewUi.openSideEditor.kind === "squad" && _gmOverviewUi.openSideEditor.id === g.squadId) {
          trNodes.push(renderInlineSideRow("squad", g.squadId, g.squadName, g.side));
        }
        if (g.expanded) {
          g.members.forEach((mRow, idx) => {
            const memberIdx = Number.isFinite(Number(mRow.combatant?.squadMemberIndex))
              ? Math.trunc(Number(mRow.combatant.squadMemberIndex))
              : (idx + 1);
            trNodes.push(_renderGmOverviewRow(mRow, enc, { isSquadMember: true, memberIndex: memberIdx }));
            if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === mRow.id) {
              trNodes.push(_renderGmOverviewHpEditorRow(mRow, enc));
            } else if (_gmOverviewUi.openCondEditor && _gmOverviewUi.openCondEditor.combatantId === mRow.id) {
              trNodes.push(_renderGmOverviewConditionEditorRow(mRow, enc));
            } else if (_gmOverviewUi.openSideEditor && _gmOverviewUi.openSideEditor.kind === "combatant" && _gmOverviewUi.openSideEditor.id === mRow.id) {
              trNodes.push(renderInlineSideRow("combatant", mRow.id, mRow.name, mRow.side));
            }
          });
        }
      } else {
        const r = g.row;
        trNodes.push(_renderGmOverviewRow(r, enc));
        if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === r.id) {
          trNodes.push(_renderGmOverviewHpEditorRow(r, enc));
        } else if (_gmOverviewUi.openCondEditor && _gmOverviewUi.openCondEditor.combatantId === r.id) {
          trNodes.push(_renderGmOverviewConditionEditorRow(r, enc));
        } else if (_gmOverviewUi.openSideEditor && _gmOverviewUi.openSideEditor.kind === "combatant" && _gmOverviewUi.openSideEditor.id === r.id) {
          trNodes.push(renderInlineSideRow("combatant", r.id, r.name, r.side));
        }
      }
    }
    const tbody = _gmOvEl("tbody", { id: "gmOverviewTbody" }, trNodes);
    const table = _gmOvEl("table", { id: "gmOverviewTable", className: "gmOvTable" }, [
      _gmOvEl("thead", null, [
        _gmOvEl("tr", null, [
          _gmOvEl("th", { scope: "col", className: "gmOvTh gmOvTh--actor" }, "Combatant"),
          _gmOvEl("th", { scope: "col", className: "gmOvTh gmOvTh--ac" }, "AC"),
          _gmOvEl("th", { scope: "col", className: "gmOvTh gmOvTh--hp" }, "HP"),
          _gmOvEl("th", { scope: "col", className: "gmOvTh gmOvTh--saves" }, "Saving Throws"),
          _gmOvEl("th", { scope: "col", className: "gmOvTh gmOvTh--conds" }, "Conditions")
        ])
      ]),
      tbody
    ]);
    nodes.push(_gmOvEl("div", { id: "gmOverviewSection", className: "gmOvWrap" }, [table]));
  }

  const defeatedTray = _renderGmDefeatedTray(enc, defeatedRows);
  if (defeatedTray) nodes.push(defeatedTray);

  stageEl.replaceChildren(...nodes);
}

function renderGmStagePane(stageEl, ctx) {
  if (!stageEl || !ctx || !ctx.encounter) return;
  const order = Array.isArray(ctx.order) ? ctx.order : [];
  const hasDefeated = Array.isArray(ctx.encounter.combatants) && ctx.encounter.combatants.some(c => c && c.defeated && !c.staged);
  if (!order.length) {
    if (hasDefeated) {
      renderGmOverviewTable(stageEl, ctx);
    }
    return;
  }

  const targetEntry = ctx.inspectedEntry || ctx.actingEntry || order[0];
  const mode = getGmStageViewMode(ctx.encounter, targetEntry);

  if (mode === "overview") {
    renderGmOverviewTable(stageEl, ctx);
    return;
  }

  // Turn view mode: delegate solo combatant (Pass 7.11) / squad (Pass 7.12) to gm-detail.js when loaded
  const existingBar = stageEl.querySelector("#gmStageViewBar");
  if (existingBar) existingBar.remove();
  const switcher = (typeof document !== "undefined" && document.getElementById("gmHeaderViewToggle"))
    ? null
    : _renderGmStageViewSwitcher(ctx.encounter, targetEntry, "turn");
  const diverge = stageEl.querySelector("#gmDivergeNotice");
  if (targetEntry && targetEntry.kind === "combatant" && typeof renderGmSoloTurnView === "function") {
    renderGmSoloTurnView(stageEl, ctx, { targetEntry, switcher, diverge });
    return;
  }
  if (targetEntry && targetEntry.kind === "squad" && typeof renderGmSquadTurnView === "function") {
    renderGmSquadTurnView(stageEl, ctx, { targetEntry, switcher, diverge });
    return;
  }
  if (diverge && diverge.nextSibling) {
    stageEl.insertBefore(switcher, diverge.nextSibling);
  } else if (diverge) {
    stageEl.appendChild(switcher);
  } else {
    stageEl.prepend(switcher);
  }
}

/* ---------- Pass 7.7: Expandable Inline Table HP/Damage Editor ---------- */

function _gmOvCapWord(s) {
  const str = String(s || "").trim();
  return str ? (str.charAt(0).toUpperCase() + str.slice(1)) : "";
}

function getGmOverviewHpEditorState() {
  return _gmOverviewUi.openHpEditor ? Object.assign({}, _gmOverviewUi.openHpEditor) : null;
}

function openGmOverviewHpEditor(combatantId, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const cid = String(combatantId || "").trim();
  if (!cid) return null;
  const mode = ["damage", "heal", "temp", "set", "maxhp", "fall"].includes(opts.mode) ? opts.mode : "damage";
  _gmOverviewUi.openCondEditor = null;
  _gmOverviewUi.openHpEditor = {
    encounterId: enc ? enc.id : "",
    combatantId: cid,
    mode,
    amountStr: opts.amountStr !== undefined ? String(opts.amountStr) : (mode === "fall" ? "20" : ""),
    damageType: String(opts.damageType || "").trim().toLowerCase(),
    mitigationMode: String(opts.mitigationMode || "auto").trim().toLowerCase(),
    fallRolledStr: opts.fallRolledStr !== undefined ? String(opts.fallRolledStr) : "",
    spendOnFallReaction: Boolean(opts.spendOnFallReaction),
    fallReactionReductionStr: opts.fallReactionReductionStr !== undefined ? String(opts.fallReactionReductionStr) : "0",
    pendingConc: null,
    pendingStoppers: null,
    pendingTriggers: null,
    lastNotice: null
  };
  if (opts.render !== false) {
    _gmPatchOrRenderCombatant(cid, { encounter: enc });
    if (opts.focus !== false && typeof document !== "undefined") {
      const inp = document.getElementById("gmHpEditorAmount");
      if (inp && typeof inp.focus === "function") inp.focus();
    }
  }
  return getGmOverviewHpEditorState();
}

function closeGmOverviewHpEditor(opts = {}) {
  const prevId = _gmOverviewUi.openHpEditor ? _gmOverviewUi.openHpEditor.combatantId : "";
  _gmOverviewUi.openHpEditor = null;
  if (opts.render !== false) {
    if (prevId) _gmPatchOrRenderCombatant(prevId);
    else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    if (opts.restoreFocus && prevId && typeof document !== "undefined") {
      const btn = document.querySelector('[data-gm-hp-btn="' + prevId + '"]');
      if (btn && typeof btn.focus === "function") btn.focus();
    }
  }
}

function _gmOvDefenseTagForType(combatant, damageType, cachedDefenses = null) {
  if (!damageType || typeof resolveGmDamageMitigation !== "function") return null;
  const probe = resolveGmDamageMitigation(combatant, 10, damageType, {
    mitigationMode: "auto",
    ...(cachedDefenses ? { defenses: cachedDefenses } : {})
  });
  if (probe.autoImmune) return { code: "Imm", tone: "imm" };
  if (probe.autoResist && probe.autoVuln) return { code: "R/V", tone: "res" };
  if (probe.autoResist) return { code: "Res", tone: "res" };
  if (probe.autoVuln) return { code: "Vuln", tone: "vuln" };
  if (probe.drReduced > 0) return { code: "DR", tone: "res" };
  return null;
}

function previewGmHpEditorAction(combatant, editorState) {
  if (!combatant || !editorState) return { valid: false, summary: "", tone: "neutral" };
  const mode = editorState.mode || "damage";
  const rawStr = String(editorState.amountStr ?? "").trim();
  const parsed = rawStr === "" ? NaN : Number(rawStr);
  const validNum = Number.isFinite(parsed) && parsed >= 0;
  const amount = validNum ? Math.trunc(parsed) : 0;
  const curHp = typeof getCombatantLiveHp === "function"
    ? getCombatantLiveHp(combatant)
    : Math.max(0, Number.isFinite(Number(combatant.hp)) ? Math.trunc(Number(combatant.hp)) : 0);
  const maxHp = typeof getCombatantLiveMaxHp === "function"
    ? getCombatantLiveMaxHp(combatant)
    : Math.max(0, Number.isFinite(Number(combatant.maxHp)) ? Math.trunc(Number(combatant.maxHp)) : 0);
  const curTemp = typeof getCombatantLiveTempHp === "function"
    ? getCombatantLiveTempHp(combatant)
    : Math.max(0, Number.isFinite(Number(combatant.tempHp)) ? Math.trunc(Number(combatant.tempHp)) : 0);
  const curConc = typeof getCombatantLiveConcentration === "function"
    ? getCombatantLiveConcentration(combatant)
    : String(combatant.concentration || "").trim();
  const liveActor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(combatant) : null;
  const usesDeathSaves = typeof doesGmCombatantUseDeathSaves === "function"
    ? doesGmCombatantUseDeathSaves(combatant, { actor: liveActor })
    : (combatant.side === "party");
  const isKnockedOut = Boolean(liveActor?.session?.knockedOut || combatant.session?.knockedOut);

  if (mode === "damage") {
    if (!validNum || amount <= 0) {
      return { valid: false, summary: "Enter damage amount to preview mitigation and resulting HP.", tone: "neutral" };
    }
    const mit = typeof resolveGmDamageMitigation === "function"
      ? resolveGmDamageMitigation(combatant, amount, editorState.damageType || "", { mitigationMode: editorState.mitigationMode || "auto" })
      : { rawAmount: amount, finalAmount: amount, effectiveMod: "normal", drReduced: 0, label: "Normal" };
    const finalDmg = mit.finalAmount;
    const tempAbsorbed = Math.min(curTemp, finalDmg);
    const dmgToHp = Math.max(0, finalDmg - tempAbsorbed);
    const rawNewHp = curHp - dmgToHp;
    const nextHp = Math.max(0, rawNewHp);
    const overflow = rawNewHp < 0 ? Math.abs(rawNewHp) : 0;
    const isMassive = maxHp > 0 && overflow >= maxHp;

    const parts = [];
    const typeLabel = editorState.damageType ? (" " + _gmOvCapWord(editorState.damageType)) : "";
    if (finalDmg !== amount || mit.effectiveMod !== "normal") {
      parts.push(amount + typeLabel + " → " + finalDmg + " dmg (" + mit.label + ")");
    } else {
      parts.push(finalDmg + typeLabel + " dmg");
    }
    if (tempAbsorbed > 0) parts.push("Temp absorbs " + tempAbsorbed);

    let stopperHint = "";
    let tone = finalDmg === 0 ? "neutral" : "danger";
    if (curHp > 0 && rawNewHp <= 0 && typeof resolveGmCombatantZeroHpStoppers === "function") {
      const st = resolveGmCombatantZeroHpStoppers(combatant);
      const autoSt = st.readyAuto.filter(s => !isMassive || s.allowMassiveDamage);
      const promptSt = st.readyPrompt.filter(s => !isMassive || s.allowMassiveDamage);
      if (autoSt.length) {
        stopperHint = "Triggers " + autoSt[0].name + " → 1 HP";
        tone = "warn";
      } else if (promptSt.length) {
        stopperHint = "Drops to 0 HP (prompt: " + promptSt[0].name + ")";
        tone = "warn";
      }
    }

    if (stopperHint) {
      parts.push(stopperHint);
    } else if (curHp > 0 && nextHp === 0) {
      parts.push("HP " + curHp + " → 0" + (!usesDeathSaves ? " (Defeated)" : ""));
      if (curConc) parts.push("Breaks " + curConc);
    } else if (curHp === 0 && finalDmg > 0 && !usesDeathSaves && !combatant.defeated && isKnockedOut) {
      parts.push("HP 0 → 0 (Defeated)");
      if (curConc) parts.push("Breaks " + curConc);
    } else {
      parts.push("HP " + curHp + " → " + nextHp);
      const actualHpLoss = Math.min(curHp, dmgToHp);
      if (nextHp > 0 && actualHpLoss > 0 && curConc) {
        const dc = Math.max(10, Math.floor(actualHpLoss / 2));
        parts.push("Conc DC " + dc);
        tone = "warn";
      }
    }
    return { valid: true, summary: parts.join(" · "), tone, mitigation: mit, finalDamage: finalDmg };
  }

  if (mode === "heal") {
    if (!validNum || amount <= 0) {
      return { valid: false, summary: "Enter healing amount (caps at " + maxHp + " max HP).", tone: "neutral" };
    }
    const weakened = typeof isGmCombatantWeakened === "function" && isGmCombatantWeakened(combatant);
    const effHeal = weakened ? Math.floor(amount / 2) : amount;
    const nextHp = maxHp > 0 ? Math.min(maxHp, curHp + effHeal) : (curHp + effHeal);
    const gained = Math.max(0, nextHp - curHp);
    const healPrefix = weakened
      ? ("Heal " + amount + " → +" + gained + " (Weakened ½)")
      : ("Heal +" + gained);
    return {
      valid: true,
      summary: healPrefix + " · HP " + curHp + " → " + nextHp + " / " + maxHp,
      tone: "heal"
    };
  }

  if (mode === "temp") {
    if (!validNum || amount <= 0) {
      return { valid: false, summary: "Enter Temp HP to grant (keeps higher of current +" + curTemp + " or new).", tone: "neutral" };
    }
    const nextTemp = Math.max(curTemp, amount);
    const note = nextTemp === curTemp && curTemp > 0
      ? ("Temp HP stays +" + curTemp + " (higher than +" + amount + ")")
      : ("Temp HP +" + curTemp + " → +" + nextTemp);
    return { valid: true, summary: note, tone: "accent" };
  }

  if (mode === "maxhp") {
    const baseMax = typeof getCombatantLiveMaxHp === "function"
      ? getCombatantLiveMaxHp(combatant, { ignorePenalty: true })
      : maxHp;
    const curPen = Math.max(0, Math.trunc(Number(combatant.maxHpPenalty) || 0));
    if (!validNum || amount <= 0) {
      return {
        valid: false,
        summary: "Base Max HP " + baseMax + (curPen > 0 ? (" · Current penalty −" + curPen + " (effective " + maxHp + ")") : " · No current penalty") + ". Enter amount to reduce or restore Max HP.",
        tone: "neutral"
      };
    }
    const nextPen = curPen + amount;
    const nextEffMax = Math.max(0, baseMax - nextPen);
    const clampNote = curHp > nextEffMax ? (" · clamps HP " + curHp + " → " + nextEffMax) : "";
    return {
      valid: true,
      summary: "Reduce Max HP by " + amount + " → " + nextEffMax + " / " + baseMax + " (penalty −" + nextPen + ")" + clampNote,
      tone: nextEffMax === 0 ? "danger" : "warn"
    };
  }

  if (mode === "fall") {
    if (!validNum || amount <= 0) {
      return { valid: false, summary: "Enter fall distance in feet (1d6 kinetic per 10 ft, max 20d6 + Prone).", tone: "neutral" };
    }
    const dice = Math.min(20, Math.floor(amount / 10));
    const avg = Math.floor(dice * 3.5);
    const rolledRaw = String(editorState.fallRolledStr ?? "").trim();
    const rolledParsed = rolledRaw === "" ? NaN : Number(rolledRaw);
    const hasRolled = Number.isFinite(rolledParsed) && rolledParsed >= 0;
    const rawDmg = dice === 0 ? 0 : (hasRolled ? Math.trunc(rolledParsed) : avg);
    const rxRed = editorState.spendOnFallReaction ? Math.max(0, Math.trunc(Number(editorState.fallReactionReductionStr) || 0)) : 0;
    const afterRx = Math.max(0, rawDmg - rxRed);
    const mit = typeof resolveGmDamageMitigation === "function"
      ? resolveGmDamageMitigation(combatant, afterRx, "kinetic", { mitigationMode: "auto" })
      : { finalAmount: afterRx, label: "Normal" };
    const finalDmg = mit.finalAmount;
    if (dice === 0) {
      return { valid: true, summary: amount + " ft fall → 0 kinetic damage (under 10 ft, no Prone).", tone: "neutral" };
    }
    const parts = [
      amount + " ft → " + dice + "d6 kinetic (" + (hasRolled ? ("rolled " + Math.trunc(rolledParsed)) : ("avg " + avg)) + ")"
    ];
    if (rxRed > 0) parts.push("−" + rxRed + " reaction");
    if (mit.label && mit.label !== "Normal") parts.push(finalDmg + " dmg (" + mit.label + ")");
    else parts.push(finalDmg + " dmg");
    if (finalDmg > 0) parts.push("+ Prone");
    return { valid: true, summary: parts.join(" · "), tone: finalDmg > 0 ? "danger" : "neutral" };
  }

  // mode === "set"
  if (!validNum) {
    return { valid: false, summary: "Enter exact HP value (0 to " + maxHp + ").", tone: "neutral" };
  }
  const clamped = maxHp > 0 ? Math.min(maxHp, amount) : amount;
  return {
    valid: true,
    summary: "Set HP " + curHp + " → " + clamped + " / " + maxHp + (clamped === 0 && !usesDeathSaves ? " (Defeated)" : ""),
    tone: clamped === 0 ? "danger" : "accent"
  };
}

function commitGmHpEditorAction(combatantId, editorState, opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc) return null;
  const combatant = (enc.combatants || []).find(c => c.id === combatantId) || null;
  if (!combatant) return null;

  const st = editorState || _gmOverviewUi.openHpEditor || {};
  const mode = st.mode || "damage";
  const rawStr = String(st.amountStr ?? "").trim();
  const parsed = rawStr === "" ? NaN : Number(rawStr);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  const amount = Math.trunc(parsed);

  let result = null;
  let feedbackMsg = "";

  if (mode === "damage") {
    if (amount <= 0 || typeof applyGmCombatantDamage !== "function") return null;
    result = _gmWithTargetedRender(() => applyGmCombatantDamage(combatant.id, amount, {
      damageType: st.damageType || "",
      mitigationMode: st.mitigationMode || "auto",
      defer: opts.defer
    }));
    if (!result || !result.ok) return result;

    if (result.mitigation && result.mitigation.effectiveMod === "immune") {
      feedbackMsg = combatant.name + " is immune (" + amount + (st.damageType ? (" " + st.damageType) : "") + " → 0 dmg).";
    } else if (result.triggeredStopper) {
      feedbackMsg = combatant.name + " triggered " + result.triggeredStopper.name + " and stayed at 1 HP.";
    } else if (result.hp === 0) {
      feedbackMsg = combatant.name + " took " + result.damageInput + " damage and dropped to 0 HP.";
      if (result.casterPruneResult && result.casterPruneResult.notice) {
        feedbackMsg += " " + result.casterPruneResult.notice + ".";
      }
    } else {
      const liveMax = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(combatant) : combatant.maxHp;
      feedbackMsg = combatant.name + " took " + result.damageInput + " damage (" + result.hp + " / " + liveMax + " HP).";
    }

    const freshEncAfterDmg = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
    const postTrigs = _gmOvCollectPostDamageTriggers(freshEncAfterDmg, combatant.id, result);

    // Preserve inline prompts when Concentration Check, zeroHpStopper, or triggered free actions apply
    if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.amountStr = "";
      _gmOverviewUi.openHpEditor.pendingConc = result.concentrationCheck || null;
      _gmOverviewUi.openHpEditor.pendingStoppers = (result.promptStoppers && result.promptStoppers.length) ? result.promptStoppers : null;
      _gmOverviewUi.openHpEditor.pendingTriggers = postTrigs.length ? postTrigs : null;
      _gmOverviewUi.openHpEditor.lastNotice = result.triggeredStopper
        ? (result.triggeredStopper.name + " triggered — stayed at 1 HP.")
        : (result.mitigation && result.mitigation.effectiveMod === "immune" ? "0 damage applied (Immune)." : null);
    }

    // If combatant was marked defeated and has prompt stoppers, hoist to overview alert banner so GM can activate it!
    if (result.defeated && result.promptStoppers && result.promptStoppers.length) {
      _gmOverviewUi.alertBanner = {
        encounterId: enc.id,
        combatantId: combatant.id,
        combatantName: combatant.name,
        kind: "prompt-stopper",
        stoppers: result.promptStoppers.slice(),
        message: combatant.name + " dropped to 0 HP with a ready 0-HP stopper."
      };
      if (postTrigs.length) {
        _gmOverviewUi.postDamageTriggersEncounterId = enc.id;
        _gmOverviewUi.postDamageTriggers = postTrigs;
      }
      _gmOverviewUi.openHpEditor = null;
    } else if (result.defeated) {
      _gmOverviewUi.alertBanner = null;
      if (postTrigs.length) {
        _gmOverviewUi.postDamageTriggersEncounterId = enc.id;
        _gmOverviewUi.postDamageTriggers = postTrigs;
      }
      _gmOverviewUi.openHpEditor = null;
    } else if (!result.concentrationCheck && !result.triggeredStopper && !(result.promptStoppers && result.promptStoppers.length) && !(result.mitigation && result.mitigation.effectiveMod === "immune")) {
      if (_gmOverviewUi.openHpEditor) {
        _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
      }
    }
  } else if (mode === "heal") {
    if (amount <= 0 || typeof healGmCombatant !== "function") return null;
    result = _gmWithTargetedRender(() => healGmCombatant(combatant.id, amount, { defer: opts.defer }));
    if (!result || !result.ok) return result;
    feedbackMsg = "Healed " + combatant.name + " +" + result.healed + " HP" + (result.weakenedHalved ? " (Weakened ½)" : "") + " (" + result.hp + " / " + result.maxHp + ").";
    if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.amountStr = "";
      _gmOverviewUi.openHpEditor.pendingConc = null;
      _gmOverviewUi.openHpEditor.pendingStoppers = null;
      _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
    }
  } else if (mode === "temp") {
    if (amount <= 0 || typeof gainGmCombatantTempHp !== "function") return null;
    result = _gmWithTargetedRender(() => gainGmCombatantTempHp(combatant.id, amount, { defer: opts.defer }));
    if (!result || !result.ok) return result;
    feedbackMsg = result.changed
      ? ("Granted +" + result.tempHp + " Temp HP to " + combatant.name + ".")
      : (combatant.name + " kept higher Temp HP (+" + result.tempHp + ").");
    if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.amountStr = "";
      _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
    }
  } else if (mode === "set") {
    if (typeof setGmCombatantHp !== "function") return null;
    result = _gmWithTargetedRender(() => setGmCombatantHp(combatant.id, amount, { defer: opts.defer }));
    if (!result || !result.ok) return result;
    feedbackMsg = "Set " + combatant.name + " HP to " + result.hp + " / " + result.maxHp + ".";
    if (result.casterPruneResult && result.casterPruneResult.notice) {
      feedbackMsg += " " + result.casterPruneResult.notice + ".";
    }
    if (result.defeated) {
      _gmOverviewUi.openHpEditor = null;
    } else if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.amountStr = "";
      _gmOverviewUi.openHpEditor.pendingConc = null;
      _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
    }
  } else if (mode === "maxhp") {
    if (amount <= 0 || typeof adjustGmMaxHpPenalty !== "function") return null;
    const delta = opts.restore === true ? -amount : amount;
    result = _gmWithTargetedRender(() => adjustGmMaxHpPenalty(combatant.id, delta, { defer: opts.defer }));
    if (!result || !result.ok) return result;
    feedbackMsg = delta > 0
      ? ("Reduced " + combatant.name + " Max HP by " + amount + " (" + result.effectiveMaxHp + " / " + result.baseMaxHp + " max" + (result.hpClamped ? (", HP clamped to " + result.hp) : "") + ").")
      : ("Restored " + combatant.name + " Max HP by " + amount + " (" + result.effectiveMaxHp + " / " + result.baseMaxHp + " max).");
    if (result.defeated) {
      _gmOverviewUi.openHpEditor = null;
    } else if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.amountStr = "";
      _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
    }
  } else if (mode === "fall") {
    if (amount <= 0 || typeof applyGmFallingDamage !== "function") return null;
    const rolledRaw = String(st.fallRolledStr ?? "").trim();
    const rolledParsed = rolledRaw === "" ? NaN : Number(rolledRaw);
    const hasRolled = Number.isFinite(rolledParsed) && rolledParsed >= 0;
    const rxRed = st.spendOnFallReaction ? Math.max(0, Math.trunc(Number(st.fallReactionReductionStr) || 0)) : 0;
    result = _gmWithTargetedRender(() => applyGmFallingDamage(combatant.id, amount, {
      ...(hasRolled ? { rolledDamage: Math.trunc(rolledParsed) } : {}),
      spendOnFallReaction: Boolean(st.spendOnFallReaction),
      reactionReduction: rxRed,
      defer: opts.defer
    }));
    if (!result || !result.ok) return result;
    feedbackMsg = combatant.name + " fell " + result.feet + " ft (" + result.diceFormula + " kinetic → " + result.finalDamage + " dmg" + (result.proneApplied ? ", Prone" : "") + ").";
    const dmgRes = result.damageResult || {};
    if (dmgRes.defeated) {
      _gmOverviewUi.openHpEditor = null;
    } else if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === combatant.id) {
      _gmOverviewUi.openHpEditor.fallRolledStr = "";
      _gmOverviewUi.openHpEditor.pendingConc = dmgRes.concentrationCheck || null;
      _gmOverviewUi.openHpEditor.pendingStoppers = (dmgRes.promptStoppers && dmgRes.promptStoppers.length) ? dmgRes.promptStoppers : null;
      _gmOverviewUi.openHpEditor.lastNotice = feedbackMsg;
    }
  }

  if (opts.render !== false) {
    const needsFull = Boolean(
      result?.defeated ||
      (result?.casterPruneResult && result.casterPruneResult.prunedCount > 0) ||
      _gmOverviewUi.alertBanner ||
      (_gmOverviewUi.postDamageTriggers && _gmOverviewUi.postDamageTriggers.length > 0)
    );
    _gmPatchOrRenderCombatant(combatant.id, { forceFullRender: needsFull });
  }
  if (feedbackMsg) {
    if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(feedbackMsg);
    else if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(feedbackMsg);
  }
  return result;
}

function _renderGmOverviewAlertBanner(enc) {
  const alert = _gmOverviewUi.alertBanner;
  if (!alert || !enc || alert.kind !== "prompt-stopper" || !Array.isArray(alert.stoppers) || !alert.stoppers.length) {
    return null;
  }
  const btns = alert.stoppers.map(st => {
    const useBtn = _gmOvEl("button", {
      type: "button",
      className: "gmHpPromptBtn is-activate",
      "data-gm-use-stopper": st.name
    }, "Use " + st.name + " (1 HP)");
    useBtn.addEventListener("click", () => {
      if (typeof activateGmZeroHpStopper !== "function") return;
      const res = activateGmZeroHpStopper(alert.combatantId, st.name);
      _gmOverviewUi.alertBanner = null;
      if (res && res.ok) {
        const msg = alert.combatantName + " used " + st.name + " and stayed at 1 HP.";
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
      }
    });
    return useBtn;
  });

  const keepBtn = _gmOvEl("button", {
    type: "button",
    className: "gmSecondaryBtn gmHpPromptDismissBtn"
  }, "Keep at 0 HP");
  keepBtn.addEventListener("click", () => {
    _gmOverviewUi.alertBanner = null;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  const noteText = alert.stoppers.map(s => s.note).filter(Boolean).join(" ");
  return _gmOvEl("div", { id: "gmOverviewStopperBanner", className: "gmHpPromptBanner is-stopper", role: "region", "aria-label": "Zero HP stopper prompt" }, [
    _gmOvEl("div", { className: "gmHpPromptCopy" }, [
      _gmOvEl("strong", null, alert.combatantName + " dropped to 0 HP"),
      _gmOvEl("span", { className: "gmHpPromptSub" }, noteText || "Activate a ready 0-HP stopper to stay at 1 HP.")
    ]),
    _gmOvEl("div", { className: "gmHpPromptActions" }, btns.concat([keepBtn]))
  ]);
}

function _gmOvCollectPostDamageTriggers(enc, targetCombatantId, damageResult = {}) {
  if (!enc || !targetCombatantId || typeof resolveGmTriggersForEvent !== "function") return [];
  const combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
  const byId = new Map(combatants.map(c => [c.id, c]));
  const target = byId.get(targetCombatantId) || null;
  const appliedDmg = damageResult.mitigation && Number.isFinite(Number(damageResult.mitigation.finalAmount))
    ? Math.max(0, Math.trunc(Number(damageResult.mitigation.finalAmount)))
    : Math.max(0, Math.trunc(Number(damageResult.damageInput) || 0));
  const liveTargetHp = target
    ? (typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(target) : Number(target.hp))
    : NaN;
  const droppedToZero = Boolean(damageResult.hp === 0 || damageResult.defeated || (Number.isFinite(liveTargetHp) && liveTargetHp <= 0));

  const entries = [];
  const seen = new Set();

  if (target && appliedDmg > 0) {
    const damageTypes = [];
    const pushDmgType = (dt) => {
      const clean = String(dt || "").trim().toLowerCase();
      if (clean && !damageTypes.includes(clean)) damageTypes.push(clean);
    };
    if (Array.isArray(damageResult.damageTypes)) {
      for (const dt of damageResult.damageTypes) pushDmgType(dt);
    }
    pushDmgType(damageResult.damageType);
    pushDmgType(damageResult.mitigation && damageResult.mitigation.damageType);
    const cannotRetrigger = Boolean(damageResult.cannotRetrigger);
    const res = resolveGmTriggersForEvent(enc, target.id, "onTakeDamage", {
      role: "target",
      droppedToZero,
      damageTaken: appliedDmg,
      damageTypes,
      cannotRetrigger
    });
    for (const trig of (res?.triggers || [])) {
      if (!trig || !trig.id || trig.kind === "zeroHpStopper") continue;
      const key = target.id + "::" + trig.id;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({
        key,
        combatantId: target.id,
        combatantName: target.name || "Combatant",
        eventTag: "onTakeDamage",
        trigger: trig,
        damageTypes: damageTypes.slice(),
        cannotRetrigger,
        applied: false
      });
    }
  }

  // If the target dropped to 0 HP during an active combatant's turn, surface onKill triggers for the active actor
  if (droppedToZero && enc.started && typeof enc.activeTurnKey === "string" && enc.activeTurnKey.startsWith("c:")) {
    const activeId = enc.activeTurnKey.slice(2);
    const activeActor = byId.get(activeId) || null;
    if (activeActor && activeActor.id !== targetCombatantId && !activeActor.defeated) {
      const killRes = resolveGmTriggersForEvent(enc, activeActor.id, "onKill", { role: "actor" });
      for (const trig of (killRes?.triggers || [])) {
        if (!trig || !trig.id) continue;
        const key = activeActor.id + "::" + trig.id;
        if (seen.has(key)) continue;
        seen.add(key);
        entries.push({
          key,
          combatantId: activeActor.id,
          combatantName: activeActor.name || "Combatant",
          eventTag: "onKill",
          trigger: trig,
          applied: false
        });
      }
    }
  }

  return entries;
}

function _gmOvOpenTriggerInfo(trig, combatant, triggerBtn) {
  if (!trig) return;
  const evalCtx = combatant && typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(combatant)
    : null;
  if (trig.source) {
    try {
      const opened = openRuleElement(trig.source, {
        profile: evalCtx?.profile || null,
        session: evalCtx?.session || null,
        trigger: triggerBtn
      });
      if (opened) return;
    } catch {}
  }
  const facts = [];
  if (combatant?.name) facts.push(["Combatant", combatant.name]);
  if (trig.costLabel) facts.push(["Cost", trig.costLabel]);
  showInfo(trig.name || "Triggered Free Action", facts, trig.summary || "Conditional triggered free action.", { trigger: triggerBtn });
}

function _gmOvRenderTriggerPromptBox(entries, enc, opts = {}) {
  const list = Array.isArray(entries) ? entries.filter(Boolean) : [];
  if (!list.length || !enc) return null;

  const combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
  const byId = new Map(combatants.map(c => [c.id, c]));
  const showActorBadge = Boolean(opts.showActorBadge);
  const onUpdate = typeof opts.onUpdate === "function" ? opts.onUpdate : (() => {
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });
  const onRemoveEntry = typeof opts.onRemoveEntry === "function" ? opts.onRemoveEntry : null;

  const rows = list.map(entry => {
    const trig = entry.trigger;
    const combatant = byId.get(entry.combatantId) || null;
    if (entry.applied) {
      const undoBtn = typeof undoGmEncounter === "function" ? (() => {
        const ub = _gmOvEl("button", {
          type: "button",
          className: "gmModalTriggerUndoBtn",
          "data-gm-ov-trigger-undo": trig.id
        }, "Undo");
        ub.addEventListener("click", () => {
          undoGmEncounter(enc.id);
          entry.applied = false;
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback("Undid " + trig.name + ".");
          }
          onUpdate();
        });
        return ub;
      })() : null;
      return _gmOvEl("div", {
        className: "gmModalTriggerRow is-applied",
        "data-gm-ov-trigger-applied": trig.id
      }, [
        _gmOvEl("div", { className: "gmModalTriggerInfo" }, [
          _gmOvEl("span", { className: "gmModalTriggerAppliedText" },
            "Used: " + (showActorBadge ? (entry.combatantName + " · ") : "") + trig.name +
            (trig.costLabel && trig.costLabel !== "Free" ? (" (" + trig.costLabel + ")") : ""))
        ]),
        undoBtn ? _gmOvEl("div", { className: "gmModalTriggerActions" }, [undoBtn]) : null
      ]);
    }

    const useAttrs = {
      type: "button",
      className: "gmModalTriggerUseBtn",
      "data-gm-ov-trigger-use": trig.id,
      "data-gm-ov-trigger-actor": entry.combatantId
    };
    if (trig.canAfford === false) {
      useAttrs.disabled = true;
      useAttrs["aria-label"] = "Use " + trig.name + " (" + (trig.blockedReason || "Unavailable") + ")";
    }
    const useBtn = _gmOvEl("button", useAttrs, "Use");
    useBtn.addEventListener("click", () => {
      if (trig.canAfford === false || typeof applyGmTriggeredFreeAction !== "function") return;
      const dmgTypesCtx = Array.isArray(entry.damageTypes) ? entry.damageTypes.filter(Boolean) : undefined;
      const res = applyGmTriggeredFreeAction(entry.combatantId, trig, {
        encounterId: enc.id,
        context: {
          role: entry.eventTag === "onTakeDamage" ? "target" : "actor",
          ...(dmgTypesCtx ? { damageTypes: dmgTypesCtx } : {}),
          ...(entry.cannotRetrigger ? { cannotRetrigger: true } : {})
        }
      });
      if (res && res.ok) {
        entry.applied = true;
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback((res.combatantName || entry.combatantName) + " used " + trig.name + ".");
        }
        onUpdate();
      }
    });

    const skipBtn = _gmOvEl("button", {
      type: "button",
      className: "gmModalTriggerSkipBtn",
      "data-gm-ov-trigger-skip": trig.id,
      "data-gm-ov-trigger-actor": entry.combatantId
    }, "Skip");
    skipBtn.addEventListener("click", () => {
      if (onRemoveEntry) onRemoveEntry(entry);
      onUpdate();
    });

    const nameBtn = _gmOvEl("button", {
      type: "button",
      className: "ruleLink gmModalTriggerNameBtn"
    }, trig.name);
    nameBtn.addEventListener("click", () => _gmOvOpenTriggerInfo(trig, combatant, nameBtn));

    const evBadge = entry.eventTag === "onKill" ? "On Kill" : "On Damage Taken";

    return _gmOvEl("div", {
      className: "gmModalTriggerRow" + (trig.canAfford === false ? " is-unavailable" : ""),
      "data-gm-ov-trigger-id": trig.id,
      "data-gm-ov-trigger-event": entry.eventTag || ""
    }, [
      _gmOvEl("div", { className: "gmModalTriggerInfo" }, [
        showActorBadge ? _gmOvEl("span", { className: "gmTargetStatBadge is-save" }, entry.combatantName) : null,
        _gmOvEl("span", { className: "gmTargetStatBadge" }, evBadge),
        nameBtn,
        trig.costLabel ? _gmOvEl("span", { className: "gmTargetStatBadge is-gold" }, trig.costLabel) : null,
        trig.summary ? _gmOvEl("span", { className: "gmModalTriggerSummary" }, trig.summary) : null
      ]),
      _gmOvEl("div", { className: "gmModalTriggerActions" }, [useBtn, skipBtn])
    ]);
  });

  return _gmOvEl("div", {
    id: opts.id || null,
    className: "gmModalTriggerStrip gmOvTriggerStrip",
    role: "region",
    "aria-label": opts.ariaLabel || "Triggered free actions",
    "data-gm-overview-triggers": opts.scopeTag || "post-damage"
  }, [
    _gmOvEl("span", { className: "gmTargetFieldLabel" }, opts.heading || "Triggered Free Actions"),
    ...rows
  ]);
}

function _renderGmOverviewTriggerBanner(enc) {
  const entries = Array.isArray(_gmOverviewUi.postDamageTriggers) ? _gmOverviewUi.postDamageTriggers : [];
  if (!entries.length || !enc) return null;
  return _gmOvRenderTriggerPromptBox(entries, enc, {
    id: "gmOverviewTriggerBanner",
    heading: "Post-Damage Triggered Free Actions",
    ariaLabel: "Post-damage triggered free actions",
    scopeTag: "overview-banner",
    showActorBadge: true,
    onRemoveEntry: entry => {
      _gmOverviewUi.postDamageTriggers = (_gmOverviewUi.postDamageTriggers || []).filter(e => e !== entry);
    },
    onUpdate: () => {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
  });
}

function _renderGmOverviewHpEditorRow(row, enc) {
  const st = _gmOverviewUi.openHpEditor;
  const combatant = row.combatant;

  const hpReadout = row.tempHp > 0
    ? (row.hp + " / " + row.maxHp + " HP (+" + row.tempHp + " temp)")
    : (row.hp + " / " + row.maxHp + " HP");

  const inspectBtn = _gmOvEl("button", {
    type: "button",
    className: "gmHpHeadLinkBtn"
  }, "Details");
  inspectBtn.addEventListener("click", () => _gmOvOpenHpPopover(inspectBtn, row));

  const closeBtn = _gmOvEl("button", {
    type: "button",
    id: "gmHpEditorCloseBtn",
    className: "gmHpCloseBtn",
    "aria-label": "Close HP editor for " + row.name
  }, "×");
  closeBtn.addEventListener("click", () => closeGmOverviewHpEditor({ restoreFocus: true }));

  const head = _gmOvEl("div", { className: "gmHpEdHead" }, [
    _gmOvEl("div", { className: "gmHpEdTitleWrap" }, [
      _gmOvEl("strong", { className: "gmHpEdTitle" }, row.name),
      _gmOvEl("span", { className: "gmHpEdReadout" }, hpReadout)
    ]),
    _gmOvEl("div", { className: "gmHpEdHeadActions" }, [inspectBtn, closeBtn])
  ]);

  // Mode segmented control (zero native dropdown, --blue selected chrome)
  const modes = [
    { id: "damage", label: "Damage" },
    { id: "heal", label: "Heal" },
    { id: "temp", label: "Gain Temp" },
    { id: "set", label: "Set HP" },
    { id: "maxhp", label: "Max HP ±" },
    { id: "fall", label: "Fall / Hazard" }
  ];
  const modeBtns = modes.map(m => {
    const active = st.mode === m.id;
    const btn = _gmOvEl("button", {
      type: "button",
      className: "gmHpModeBtn" + (active ? " is-selected" : ""),
      "data-gm-hp-mode": m.id,
      "aria-pressed": String(active)
    }, m.label);
    btn.addEventListener("click", () => {
      st.mode = m.id;
      if (m.id === "fall" && !st.amountStr) st.amountStr = "20";
      st.lastNotice = null;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      const inp = document.getElementById("gmHpEditorAmount");
      if (inp && typeof inp.focus === "function") inp.focus();
    });
    return btn;
  });

  // Amount input + quick stepper chips + submit button
  const amountInput = _gmOvEl("input", {
    id: "gmHpEditorAmount",
    className: "gmHpAmountInput",
    type: "number",
    inputmode: "numeric",
    min: "0",
    step: "1",
    placeholder: st.mode === "set" ? String(row.hp) : (st.mode === "fall" ? "Feet (e.g. 20)" : (st.mode === "maxhp" ? "Penalty" : "Amount")),
    "aria-label": _gmOvCapWord(st.mode) + " amount for " + row.name
  });
  amountInput.value = st.amountStr || "";

  const previewEl = _gmOvEl("div", { id: "gmHpEditorPreview", className: "gmHpPreview" });
  const submitLabel = st.mode === "damage"
    ? "Apply Damage"
    : (st.mode === "heal"
      ? "Apply Heal"
      : (st.mode === "temp"
        ? "Grant Temp HP"
        : (st.mode === "maxhp"
          ? "Reduce Max HP"
          : (st.mode === "fall" ? "Apply Fall" : "Set HP"))));
  const submitTone = (st.mode === "damage" || st.mode === "fall") ? "is-damage" : (st.mode === "heal" ? "is-heal" : "is-primary");
  const submitBtn = _gmOvEl("button", {
    type: "button",
    id: "gmHpEditorApplyBtn",
    className: "gmHpApplyBtn " + submitTone
  }, submitLabel);

  const syncPreview = () => {
    const pv = previewGmHpEditorAction(combatant, st);
    previewEl.textContent = pv.summary;
    previewEl.className = "gmHpPreview is-" + (pv.tone || "neutral");
    submitBtn.disabled = !pv.valid;
    submitBtn.removeAttribute("title");
  };
  syncPreview();

  amountInput.addEventListener("input", () => {
    st.amountStr = amountInput.value;
    syncPreview();
  });
  amountInput.addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      if (!submitBtn.disabled) commitGmHpEditorAction(row.id, st);
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      closeGmOverviewHpEditor({ restoreFocus: true });
    }
  });
  submitBtn.addEventListener("click", () => commitGmHpEditorAction(row.id, st));

  const quickAmts = st.mode === "set"
    ? [0, Math.floor(row.maxHp / 2), row.maxHp].filter((v, i, arr) => arr.indexOf(v) === i)
    : (st.mode === "fall" ? [10, 20, 30, 50] : [5, 10, 15, 20]);
  const quickBtns = quickAmts.map(val => {
    const lbl = st.mode === "set"
      ? (val === row.maxHp ? ("Max (" + val + ")") : (val === 0 ? "0 HP" : ("Half (" + val + ")")))
      : (st.mode === "fall" ? (val + " ft") : ("+" + val));
    const qb = _gmOvEl("button", {
      type: "button",
      className: "gmHpQuickBtn",
      "data-gm-hp-quick": String(val)
    }, lbl);
    qb.addEventListener("click", () => {
      if (st.mode === "set" || st.mode === "fall") {
        st.amountStr = String(val);
      } else {
        const cur = Number.isFinite(Number(st.amountStr)) && st.amountStr !== "" ? Math.trunc(Number(st.amountStr)) : 0;
        st.amountStr = String(cur + val);
      }
      amountInput.value = st.amountStr;
      syncPreview();
      amountInput.focus();
    });
    return qb;
  });

  // Flat contextual Clear Temp button shown ONLY when tempHp > 0 (zero <details> accordion per §4.2)
  const clearTempBtn = (st.mode === "temp" && row.tempHp > 0)
    ? _gmOvEl("button", {
      type: "button",
      id: "gmHpClearTempBtn",
      className: "gmSecondaryBtn gmHpClearTempBtn"
    }, "Clear temp (+" + row.tempHp + ")")
    : null;
  if (clearTempBtn) {
    clearTempBtn.addEventListener("click", () => {
      if (typeof gainGmCombatantTempHp !== "function") return;
      gainGmCombatantTempHp(row.id, 0, { clear: true });
      st.lastNotice = "Cleared Temp HP for " + row.name + ".";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(st.lastNotice);
    });
  }

  // Max HP ± contextual Restore & Clear Penalty buttons (shown only when maxHpPenalty > 0)
  const restoreMaxBtn = (st.mode === "maxhp" && row.maxHpPenalty > 0)
    ? (() => {
        const rb = _gmOvEl("button", {
          type: "button",
          id: "gmHpRestoreMaxBtn",
          className: "gmHpApplyBtn is-heal",
          "data-gm-max-hp-restore": row.id
        }, "Restore Max HP");
        rb.addEventListener("click", () => commitGmHpEditorAction(row.id, st, { restore: true }));
        return rb;
      })()
    : null;
  const clearMaxPenBtn = (st.mode === "maxhp" && row.maxHpPenalty > 0)
    ? (() => {
        const cb = _gmOvEl("button", {
          type: "button",
          id: "gmHpClearMaxPenaltyBtn",
          className: "gmSecondaryBtn gmHpClearTempBtn",
          "data-gm-max-hp-clear": row.id
        }, "Clear penalty (−" + row.maxHpPenalty + ")");
        cb.addEventListener("click", () => {
          if (typeof setGmMaxHpPenalty !== "function") return;
          const res = setGmMaxHpPenalty(row.id, 0);
          if (res && res.ok) {
            st.lastNotice = "Cleared Max HP penalty for " + row.name + " (" + res.effectiveMaxHp + " max HP).";
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(st.lastNotice);
          }
        });
        return cb;
      })()
    : null;

  const inputRow = _gmOvEl("div", { className: "gmHpInputRow" }, [
    amountInput,
    _gmOvEl("div", { className: "gmHpQuickGroup" }, quickBtns),
    clearTempBtn,
    restoreMaxBtn,
    clearMaxPenBtn,
    submitBtn
  ]);

  // Damage type quick-picker & mitigation override bar (Damage mode only, zero native dropdown)
  let damageSection = null;
  if (st.mode === "damage") {
    const cachedDefs = typeof _gmCollectCombatantDamageDefenses === "function"
      ? _gmCollectCombatantDamageDefenses(combatant)
      : null;
    const inlineTypes = [];
    const overflowTypes = [];
    for (const dt of GM_OV_DAMAGE_TYPES) {
      const defTag = _gmOvDefenseTagForType(combatant, dt, cachedDefs);
      if (defTag || st.damageType === dt) {
        inlineTypes.push({ dt, defTag });
      } else {
        overflowTypes.push({ dt, defTag: null });
      }
    }

    const buildTypeChip = (dt, defTag, closePickerOnPick = false) => {
      const selected = st.damageType === dt;
      const chipClasses = ["gmHpTypeChip"];
      if (selected) chipClasses.push("is-selected");
      if (defTag) chipClasses.push("has-def-" + defTag.tone);
      const chip = _gmOvEl("button", {
        type: "button",
        className: chipClasses.join(" "),
        "data-gm-dmg-type": dt,
        "aria-pressed": String(selected)
      }, [
        _gmOvEl("span", null, _gmOvCapWord(dt)),
        defTag ? _gmOvEl("span", { className: "gmHpTypeDefTag is-" + defTag.tone }, defTag.code) : null
      ]);
      chip.addEventListener("click", () => {
        st.damageType = dt;
        if (closePickerOnPick) st.damageTypePickerOpen = false;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      return chip;
    };

    const typeChips = [];
    const untypedBtn = _gmOvEl("button", {
      type: "button",
      className: "gmHpTypeChip" + (!st.damageType ? " is-selected" : ""),
      "data-gm-dmg-type": "",
      "aria-pressed": String(!st.damageType)
    }, "Untyped");
    untypedBtn.addEventListener("click", () => {
      st.damageType = "";
      st.damageTypePickerOpen = false;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    typeChips.push(untypedBtn);

    for (const entry of inlineTypes) {
      typeChips.push(buildTypeChip(entry.dt, entry.defTag, false));
    }

    const pickerOpen = Boolean(st.damageTypePickerOpen);
    const pickerLabel = st.damageType
      ? ("Type: " + _gmOvCapWord(st.damageType) + " ▾")
      : "Type: Untyped ▾";
    const pickerBtn = _gmOvEl("button", {
      type: "button",
      className: "gmHpTypePickerBtn" + (pickerOpen ? " is-open" : ""),
      "data-gm-dmg-type-picker-btn": row.id,
      "aria-expanded": String(pickerOpen),
      "aria-label": "Choose damage type (currently " + (st.damageType ? _gmOvCapWord(st.damageType) : "Untyped") + ")"
    }, pickerLabel);
    pickerBtn.addEventListener("click", () => {
      st.damageTypePickerOpen = !st.damageTypePickerOpen;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    typeChips.push(pickerBtn);

    const pickerPanel = pickerOpen && overflowTypes.length
      ? _gmOvEl("div", {
          className: "gmHpTypePickerPanel",
          "data-gm-dmg-type-picker-panel": row.id,
          role: "group",
          "aria-label": "All damage types"
        }, overflowTypes.map(entry => buildTypeChip(entry.dt, entry.defTag, true)))
      : null;

    const mitModes = [
      { id: "auto", label: "Auto" },
      { id: "none", label: "Full" },
      { id: "resist", label: "½ Resist" },
      { id: "vuln", label: "×2 Vuln" },
      { id: "immune", label: "0 Immune" }
    ];
    const mitBtns = mitModes.map(mm => {
      const active = (st.mitigationMode || "auto") === mm.id;
      const mb = _gmOvEl("button", {
        type: "button",
        className: "gmHpMitBtn" + (active ? " is-selected" : ""),
        "data-gm-mit-mode": mm.id,
        "aria-pressed": String(active)
      }, mm.label);
      mb.addEventListener("click", () => {
        st.mitigationMode = mm.id;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      return mb;
    });

    damageSection = _gmOvEl("div", { className: "gmHpDamageOpts" }, [
      _gmOvEl("div", { className: "gmHpChipBar", role: "group", "aria-label": "Damage type" }, typeChips),
      pickerPanel,
      _gmOvEl("div", { className: "gmHpMitBar", role: "group", "aria-label": "Damage mitigation" }, [
        _gmOvEl("span", { className: "gmHpBarLabel" }, "Mitigation"),
        ...mitBtns
      ])
    ]);
  } else if (st.mode === "fall") {
    const rolledInp = _gmOvEl("input", {
      id: "gmHpFallRolledInput",
      type: "number",
      className: "gmFallNumInput",
      min: "0",
      step: "1",
      value: String(st.fallRolledStr ?? ""),
      placeholder: "Avg",
      "aria-label": "Optional rolled kinetic falling damage for " + row.name,
      "data-gm-hp-fall-rolled": row.id
    });
    rolledInp.addEventListener("input", () => {
      st.fallRolledStr = rolledInp.value;
      syncPreview();
    });

    const fallChildren = [
      _gmOvEl("div", { className: "gmHpFallRow" }, [
        _gmOvEl("label", { className: "gmFallInlineLabel" }, [
          "Rolled kinetic (blank = avg)",
          rolledInp
        ])
      ])
    ];

    const rxInfo = typeof resolveGmTargetReadyReactions === "function"
      ? resolveGmTargetReadyReactions(enc, combatant.id, { contextKind: "fall", includeAllies: false })
      : null;
    const onFallList = Array.isArray(rxInfo?.reactions) ? rxInfo.reactions : [];
    if (onFallList.length > 0) {
      const rxBtn = _gmOvEl("button", {
        type: "button",
        className: "gmFallRxToggle" + (st.spendOnFallReaction ? " is-active" : ""),
        "aria-pressed": String(Boolean(st.spendOnFallReaction)),
        "data-gm-hp-fall-rx-toggle": row.id
      }, "Use " + onFallList[0].name + " (Reaction)");
      rxBtn.addEventListener("click", () => {
        st.spendOnFallReaction = !st.spendOnFallReaction;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      const redInp = st.spendOnFallReaction ? _gmOvEl("input", {
        type: "number",
        className: "gmFallNumInput is-narrow",
        min: "0",
        step: "1",
        value: String(st.fallReactionReductionStr ?? "0"),
        placeholder: "−dmg",
        "aria-label": "Falling damage reduction from reaction",
        "data-gm-hp-fall-rx-red": row.id
      }) : null;
      if (redInp) {
        redInp.addEventListener("input", () => {
          st.fallReactionReductionStr = redInp.value;
          syncPreview();
        });
      }
      fallChildren.push(_gmOvEl("div", { className: "gmFallRxRow" }, [
        rxBtn,
        redInp ? _gmOvEl("label", { className: "gmFallInlineLabel" }, ["−", redInp]) : null
      ]));
    }

    damageSection = _gmOvEl("div", { className: "gmHpFallOpts", "data-gm-hp-fall-opts": row.id }, fallChildren);
  }

  // Inline Concentration Check prompt (--gold semantic banner with 1-click Pass / Fail)
  let concBanner = null;
  if (st.pendingConc && st.pendingConc.combatantId === row.id && row.concentration) {
    const conSave = row.saves.find(s => s.ability === "Constitution");
    const conBonusText = conSave ? ("Constitution " + conSave.signed) : "Constitution save";
    const passBtn = _gmOvEl("button", {
      type: "button",
      id: "gmHpConcPassBtn",
      className: "gmHpPromptBtn is-pass"
    }, "Succeeded");
    passBtn.addEventListener("click", () => {
      st.pendingConc = null;
      st.lastNotice = row.name + " maintained concentration on " + row.concentration + ".";
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(st.lastNotice);
    });

    const failBtn = _gmOvEl("button", {
      type: "button",
      id: "gmHpConcFailBtn",
      className: "gmHpPromptBtn is-fail"
    }, "Fail (Break)");
    failBtn.addEventListener("click", () => {
      const brokenName = row.concentration;
      st.pendingConc = null;
      const res = typeof breakGmConcentration === "function" ? breakGmConcentration(row.id) : null;
      const msg = (res && res.notice) ? (res.notice + ".") : (row.name + " lost concentration on " + brokenName + ".");
      st.lastNotice = msg;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
    });

    concBanner = _gmOvEl("div", { id: "gmHpConcPrompt", className: "gmHpPromptBanner is-conc", role: "region", "aria-label": "Concentration save" }, [
      _gmOvEl("div", { className: "gmHpPromptCopy" }, [
        _gmOvEl("strong", null, "Concentration Save — DC " + st.pendingConc.dc),
        _gmOvEl("span", { className: "gmHpPromptSub" }, row.concentration + " · " + conBonusText + " (" + st.pendingConc.damageTaken + " HP damage)")
      ]),
      _gmOvEl("div", { className: "gmHpPromptActions" }, [passBtn, failBtn])
    ]);
  }

  // Inline Prompt Stopper banner (e.g. Party PC at 0 HP with ready prompt zeroHpStopper)
  let stopperBanner = null;
  if (st.pendingStoppers && st.pendingStoppers.length && row.hp === 0) {
    const sBtns = st.pendingStoppers.map(sp => {
      const sb = _gmOvEl("button", {
        type: "button",
        className: "gmHpPromptBtn is-activate",
        "data-gm-use-stopper": sp.name
      }, "Use " + sp.name + " (1 HP)");
      sb.addEventListener("click", () => {
        if (typeof activateGmZeroHpStopper !== "function") return;
        const res = activateGmZeroHpStopper(row.id, sp.name);
        st.pendingStoppers = null;
        if (res && res.ok) {
          st.lastNotice = row.name + " used " + sp.name + " and stayed at 1 HP.";
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(st.lastNotice);
        }
      });
      return sb;
    });
    const dismissBtn = _gmOvEl("button", {
      type: "button",
      className: "gmSecondaryBtn gmHpPromptDismissBtn"
    }, "Stay at 0 HP");
    dismissBtn.addEventListener("click", () => {
      st.pendingStoppers = null;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    stopperBanner = _gmOvEl("div", { id: "gmHpStopperPrompt", className: "gmHpPromptBanner is-stopper", role: "region", "aria-label": "Zero HP stopper" }, [
      _gmOvEl("div", { className: "gmHpPromptCopy" }, [
        _gmOvEl("strong", null, "0-HP Stopper Available"),
        _gmOvEl("span", { className: "gmHpPromptSub" }, st.pendingStoppers.map(s => s.note || s.name).join(" "))
      ]),
      _gmOvEl("div", { className: "gmHpPromptActions" }, sBtns.concat([dismissBtn]))
    ]);
  }

  const triggerBanner = Array.isArray(st.pendingTriggers) && st.pendingTriggers.length
    ? _gmOvRenderTriggerPromptBox(st.pendingTriggers, enc, {
        id: "gmHpTriggerPrompt",
        heading: "Triggered Free Actions",
        ariaLabel: "Triggered free actions after damage",
        scopeTag: "inline-hp",
        showActorBadge: st.pendingTriggers.some(e => e.combatantId !== row.id),
        onRemoveEntry: entry => {
          st.pendingTriggers = (st.pendingTriggers || []).filter(e => e !== entry);
          if (!st.pendingTriggers.length) st.pendingTriggers = null;
        },
        onUpdate: () => {
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
      })
    : null;

  const noticeEl = st.lastNotice
    ? _gmOvEl("div", { className: "gmHpLastNotice", role: "status" }, st.lastNotice)
    : null;

  const editorBox = _gmOvEl("div", {
    id: "gmHpInlineEditor",
    className: "gmOvHpEditor",
    "data-gm-hp-editor-for": row.id
  }, [
    head,
    _gmOvEl("div", { className: "gmHpModeBar", role: "group", "aria-label": "HP edit mode" }, modeBtns),
    inputRow,
    damageSection,
    previewEl,
    concBanner,
    stopperBanner,
    triggerBanner,
    noticeEl
  ]);

  editorBox.addEventListener("keydown", ev => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeGmOverviewHpEditor({ restoreFocus: true });
    }
  });

  return _gmOvEl("tr", {
    className: "gmOvEditorRow",
    "data-gm-hp-editor-row": row.id
  }, [
    _gmOvEl("td", { className: "gmOvEditorCell", colspan: "5" }, [editorBox])
  ]);
}

registerGmOverviewInlineEditor("hp", (row, enc) => {
  if (!row || !row.id) return;
  if (_gmOverviewUi.openHpEditor && _gmOverviewUi.openHpEditor.combatantId === row.id) {
    closeGmOverviewHpEditor({ restoreFocus: true });
    return;
  }
  openGmOverviewHpEditor(row.id, { encounter: enc });
});


/* ---------- Pass 7.8: Expandable Inline Table SW5e Condition Picker ---------- */

const GM_FALLBACK_SW5E_CONDITIONS = Object.freeze([
  { name: "Blinded", leveled: false, maxLevel: 1, implies: [] },
  { name: "Charmed", leveled: false, maxLevel: 1, implies: [] },
  { name: "Corroded", leveled: true, maxLevel: 3, implies: [] },
  { name: "Deafened", leveled: false, maxLevel: 1, implies: [] },
  { name: "Diseased", leveled: false, maxLevel: 1, implies: [] },
  { name: "Exhaustion", leveled: true, maxLevel: 6, implies: [] },
  { name: "Frightened", leveled: false, maxLevel: 1, implies: [] },
  { name: "Grappled", leveled: false, maxLevel: 1, implies: [] },
  { name: "Ignited", leveled: false, maxLevel: 1, implies: [] },
  { name: "Incapacitated", leveled: false, maxLevel: 1, implies: [] },
  { name: "Invisible", leveled: false, maxLevel: 1, implies: [] },
  { name: "Paralyzed", leveled: false, maxLevel: 1, implies: ["Incapacitated"] },
  { name: "Petrified", leveled: false, maxLevel: 1, implies: ["Incapacitated"] },
  { name: "Poisoned", leveled: false, maxLevel: 1, implies: [] },
  { name: "Prone", leveled: false, maxLevel: 1, implies: [] },
  { name: "Restrained", leveled: false, maxLevel: 1, implies: ["Slowed"] },
  { name: "Shocked", leveled: false, maxLevel: 1, implies: [] },
  { name: "Slowed", leveled: true, maxLevel: 4, implies: [] },
  { name: "Stunned", leveled: false, maxLevel: 1, implies: ["Incapacitated"] },
  { name: "Unconscious", leveled: false, maxLevel: 1, implies: ["Incapacitated", "Prone"] },
  { name: "Weakened", leveled: false, maxLevel: 1, implies: [] }
]);

const GM_COND_DURATION_PRESETS = Object.freeze([
  { id: "none", label: "Until removed", rounds: null, anchor: "" },
  { id: "1r", label: "1 round", rounds: 1, anchor: "timed" },
  { id: "2r", label: "2 rounds", rounds: 2, anchor: "timed" },
  { id: "endOfTargetTurn", label: "End of turn", rounds: null, anchor: "endOfTargetTurn" },
  { id: "startOfTargetNextTurn", label: "Start of next turn", rounds: null, anchor: "startOfTargetNextTurn" }
]);

function getGmSw5eConditionCatalog() {
  if (typeof SW5E_CONDITION_DEFS !== "undefined" && Array.isArray(SW5E_CONDITION_DEFS) && SW5E_CONDITION_DEFS.length) {
    return SW5E_CONDITION_DEFS.map(def => ({
      name: String(def.name || ""),
      leveled: Boolean(def.leveled),
      maxLevel: Number.isFinite(Number(def.maxLevel)) ? Math.max(1, Math.trunc(Number(def.maxLevel))) : 1,
      implies: Array.isArray(def.implies) ? def.implies.slice() : [],
      rules: String(def.rules || _gmOvLookupConditionRules(def.name) || "")
    })).filter(d => d.name);
  }
  return GM_FALLBACK_SW5E_CONDITIONS.map(d => Object.assign({}, d, {
    rules: _gmOvLookupConditionRules(d.name)
  }));
}

function getGmOverviewConditionEditorState() {
  return _gmOverviewUi.openCondEditor ? Object.assign({}, _gmOverviewUi.openCondEditor) : null;
}

function openGmOverviewConditionEditor(combatantId, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const cid = String(combatantId || "").trim();
  if (!cid) return null;
  _gmOverviewUi.openHpEditor = null;
  _gmOverviewUi.openCondEditor = {
    encounterId: enc ? enc.id : "",
    combatantId: cid,
    search: String(opts.search || ""),
    selectedName: String(opts.selectedName || ""),
    level: Number.isFinite(Number(opts.level)) ? Math.max(1, Math.trunc(Number(opts.level))) : 1,
    source: String(opts.source || ""),
    durationPreset: String(opts.durationPreset || "none"),
    roundsStr: opts.roundsStr !== undefined ? String(opts.roundsStr) : "",
    saveAbility: String(opts.saveAbility || ""),
    saveDcStr: opts.saveDcStr !== undefined ? String(opts.saveDcStr) : "",
    note: String(opts.note || ""),
    lastNotice: null
  };
  if (opts.render !== false) {
    _gmPatchOrRenderCombatant(cid, { encounter: enc });
    if (opts.focus !== false && typeof document !== "undefined") {
      const inp = document.getElementById("gmCondSearchInput");
      if (inp && typeof inp.focus === "function") inp.focus();
    }
  }
  return getGmOverviewConditionEditorState();
}

function closeGmOverviewConditionEditor(opts = {}) {
  const prevId = _gmOverviewUi.openCondEditor ? _gmOverviewUi.openCondEditor.combatantId : "";
  _gmOverviewUi.openCondEditor = null;
  if (opts.render !== false) {
    if (prevId) _gmPatchOrRenderCombatant(prevId);
    else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    if (opts.restoreFocus && prevId && typeof document !== "undefined") {
      const btn = document.querySelector('[data-gm-cond-add="' + prevId + '"]');
      if (btn && typeof btn.focus === "function") btn.focus();
    }
  }
}

function _gmBuildConditionSpecFromEditor(editorState) {
  const st = editorState || {};
  const name = String(st.selectedName || "").trim();
  if (!name) return null;
  const catalog = getGmSw5eConditionCatalog();
  const def = catalog.find(d => d.name.toLowerCase() === name.toLowerCase()) || null;
  const spec = {
    name: def ? def.name : name,
    source: String(st.source || "").trim(),
    note: String(st.note || "").trim(),
    saveAbility: String(st.saveAbility || "").trim()
  };

  if (def && def.leveled) {
    const lv = Number(st.level);
    spec.level = Number.isFinite(lv) ? Math.max(1, Math.min(def.maxLevel, Math.trunc(lv))) : 1;
  }

  const dcRaw = String(st.saveDcStr ?? "").trim();
  if (dcRaw !== "") {
    const dcNum = Number(dcRaw);
    if (Number.isFinite(dcNum) && dcNum > 0) spec.saveDc = Math.trunc(dcNum);
  }

  const roundsRaw = String(st.roundsStr ?? "").trim();
  if (roundsRaw !== "") {
    const rNum = Number(roundsRaw);
    if (Number.isFinite(rNum) && rNum > 0) {
      spec.remainingRounds = Math.trunc(rNum);
      spec.durationSpec = { anchor: "timed", value: Math.trunc(rNum), unit: "round" };
    }
  } else if (st.durationPreset && st.durationPreset !== "none") {
    const preset = GM_COND_DURATION_PRESETS.find(p => p.id === st.durationPreset);
    if (preset) {
      if (preset.rounds !== null) {
        spec.remainingRounds = preset.rounds;
        spec.durationSpec = { anchor: "timed", value: preset.rounds, unit: "round" };
      } else if (preset.anchor) {
        spec.durationSpec = { anchor: preset.anchor };
      }
    }
  }

  return spec;
}

function commitGmConditionEditorAction(combatantId, editorState, opts = {}) {
  const enc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
  if (!enc || typeof addGmCombatantCondition !== "function") return null;
  const combatant = (enc.combatants || []).find(c => c.id === combatantId) || null;
  if (!combatant) return null;

  const st = editorState || _gmOverviewUi.openCondEditor || {};
  const spec = _gmBuildConditionSpecFromEditor(st);
  if (!spec) return null;

  const res = _gmWithTargetedRender(() => addGmCombatantCondition(combatant.id, spec, { defer: opts.defer }));
  if (!res || !res.ok) return res;

  const condLabel = res.condition.level ? (res.condition.name + " " + res.condition.level) : res.condition.name;
  let feedbackMsg = (res.updated ? "Updated " : "Applied ") + condLabel + " on " + combatant.name + ".";
  if (res.immuneWarning) {
    feedbackMsg += " (Note: listed as condition-immune.)";
  }

  if (_gmOverviewUi.openCondEditor && _gmOverviewUi.openCondEditor.combatantId === combatant.id) {
    _gmOverviewUi.openCondEditor.selectedName = "";
    _gmOverviewUi.openCondEditor.search = "";
    _gmOverviewUi.openCondEditor.level = 1;
    _gmOverviewUi.openCondEditor.source = "";
    _gmOverviewUi.openCondEditor.durationPreset = "none";
    _gmOverviewUi.openCondEditor.roundsStr = "";
    _gmOverviewUi.openCondEditor.saveAbility = "";
    _gmOverviewUi.openCondEditor.saveDcStr = "";
    _gmOverviewUi.openCondEditor.note = "";
    _gmOverviewUi.openCondEditor.lastNotice = feedbackMsg;
  }

  if (opts.render !== false) {
    _gmPatchOrRenderCombatant(combatant.id, { encounter: enc });
  }
  if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(feedbackMsg);
  else if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(feedbackMsg);
  return res;
}

function _gmOvFormatConditionRulesPreview(rulesText) {
  const raw = String(rulesText || "").trim();
  if (!raw) return "Standard SW5e condition.";
  // Keep preview crisp & readable without raw markdown table pipes
  const firstPara = raw.split(/\n\n/)[0] || raw;
  return firstPara.replace(/^[-*]\s+/gm, "• ").replace(/\s*\n\s*/g, " ");
}

function _renderGmOverviewConditionEditorRow(row, enc) {
  const st = _gmOverviewUi.openCondEditor;
  const catalog = getGmSw5eConditionCatalog();
  const activeCondNames = new Set(row.conditions.map(c => String(c?.name || "").trim().toLowerCase()));
  const immuneSet = new Set(
    (Array.isArray(row.defenseProfile?.conditionImmunities) ? row.defenseProfile.conditionImmunities : [])
      .map(x => String(x || "").trim().toLowerCase())
      .filter(Boolean)
  );

  const countLabel = row.conditions.length
    ? (row.conditions.length + (row.conditions.length === 1 ? " active condition" : " active conditions"))
    : "No active conditions";

  const closeBtn = _gmOvEl("button", {
    type: "button",
    id: "gmCondEditorCloseBtn",
    className: "gmHpCloseBtn",
    "aria-label": "Close condition picker for " + row.name
  }, "×");
  closeBtn.addEventListener("click", () => closeGmOverviewConditionEditor({ restoreFocus: true }));

  const head = _gmOvEl("div", { className: "gmHpEdHead" }, [
    _gmOvEl("div", { className: "gmHpEdTitleWrap" }, [
      _gmOvEl("strong", { className: "gmHpEdTitle" }, row.name + " — Conditions"),
      _gmOvEl("span", { className: "gmHpEdReadout" }, countLabel)
    ]),
    _gmOvEl("div", { className: "gmHpEdHeadActions" }, [closeBtn])
  ]);

  // Active conditions quick-remove strip
  let activeStrip = null;
  if (row.conditions.length) {
    const activeItems = row.conditions.map(c => {
      const meta = [];
      if (c.source) meta.push(c.source);
      const dur = _gmOvFormatDurationSummary(c);
      if (dur) meta.push(dur);
      if (c.saveDc) meta.push((c.saveAbility ? c.saveAbility + " " : "") + "DC " + c.saveDc);
      if (c.note) meta.push(c.note);
      const titleText = c.level ? (c.name + " " + c.level) : c.name;

      const rmBtn = _gmOvEl("button", {
        type: "button",
        className: "gmCondActiveRemoveBtn",
        "data-gm-cond-editor-remove": c.id || c.name,
        "aria-label": "Remove " + c.name + " from " + row.name
      }, "×");
      rmBtn.addEventListener("click", () => {
        if (typeof removeGmCombatantCondition !== "function") return;
        const res = removeGmCombatantCondition(row.id, c.id || c.name);
        if (res && res.ok) {
          const msg = "Removed " + c.name + " from " + row.name + ".";
          st.lastNotice = msg;
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
        }
      });

      return _gmOvEl("span", { className: "gmCondActivePill" }, [
        _gmOvEl("span", { className: "gmCondActiveName" }, titleText),
        meta.length ? _gmOvEl("span", { className: "gmCondActiveMeta" }, meta.join(" · ")) : null,
        rmBtn
      ]);
    });
    activeStrip = _gmOvEl("div", { id: "gmCondActiveStrip", className: "gmCondActiveStrip" }, [
      _gmOvEl("span", { className: "gmHpBarLabel" }, "Active"),
      ...activeItems
    ]);
  }

  // Search filter + 21-condition chip grid
  const searchInput = _gmOvEl("input", {
    id: "gmCondSearchInput",
    className: "gmCondSearchInput",
    type: "search",
    placeholder: "Filter 21 SW5e conditions…",
    "aria-label": "Filter SW5e conditions"
  });
  searchInput.value = st.search || "";

  const gridEl = _gmOvEl("div", {
    id: "gmCondOptionGrid",
    className: "gmCondGrid",
    role: "group",
    "aria-label": "SW5e conditions"
  });

  const previewWrap = _gmOvEl("div", { id: "gmCondPreview", className: "gmCondPreview" });
  const levelWrap = _gmOvEl("div", { id: "gmCondLevelWrap", className: "gmCondLevelBar" });

  const applyBtn = _gmOvEl("button", {
    type: "button",
    id: "gmCondApplyBtn",
    className: "gmHpApplyBtn is-primary"
  }, "Apply Condition");

  const renderDynamicGridAndPreview = () => {
    const q = String(st.search || "").trim().toLowerCase();
    const filtered = q
      ? catalog.filter(d => d.name.toLowerCase().includes(q) || d.rules.toLowerCase().includes(q))
      : catalog;

    const chips = filtered.map(d => {
      const isSelected = st.selectedName && st.selectedName.toLowerCase() === d.name.toLowerCase();
      const isActiveOnActor = activeCondNames.has(d.name.toLowerCase());
      const isImmune = immuneSet.has(d.name.toLowerCase());
      const cls = ["gmCondOptBtn"];
      if (isSelected) cls.push("is-selected");
      if (isActiveOnActor) cls.push("is-active-on-actor");
      if (isImmune) cls.push("is-immune");
      const btn = _gmOvEl("button", {
        type: "button",
        className: cls.join(" "),
        "data-gm-cond-option": d.name,
        "aria-pressed": String(Boolean(isSelected))
      }, [
        _gmOvEl("span", null, d.name),
        isActiveOnActor ? _gmOvEl("span", { className: "gmCondOptTag is-active", "aria-hidden": "true" }, "On") : null,
        isImmune ? _gmOvEl("span", { className: "gmCondOptTag is-imm", "aria-hidden": "true" }, "Imm") : null
      ]);
      btn.addEventListener("click", () => {
        st.selectedName = isSelected ? "" : d.name;
        st.level = 1;
        st.lastNotice = null;
        renderDynamicGridAndPreview();
      });
      return btn;
    });

    if (!chips.length) {
      gridEl.replaceChildren(_gmOvEl("span", { className: "gmOvNone" }, "No matching SW5e conditions."));
    } else {
      gridEl.replaceChildren(...chips);
    }

    const selDef = st.selectedName
      ? (catalog.find(d => d.name.toLowerCase() === st.selectedName.toLowerCase()) || null)
      : null;

    if (!selDef) {
      previewWrap.className = "gmCondPreview is-empty";
      previewWrap.replaceChildren(
        _gmOvEl("span", { className: "gmCondPreviewHint" }, "Select any SW5e condition above to inspect its rules and apply it to " + row.name + ".")
      );
      levelWrap.hidden = true;
      levelWrap.replaceChildren();
      applyBtn.textContent = "Apply Condition";
      applyBtn.disabled = true;
      applyBtn.removeAttribute("title");
      return;
    }

    const isImmune = immuneSet.has(selDef.name.toLowerCase());
    const alreadyOn = activeCondNames.has(selDef.name.toLowerCase());
    const blocksReact = typeof GM_NO_REACTION_CONDITIONS !== "undefined" && GM_NO_REACTION_CONDITIONS.has(selDef.name.toLowerCase());
    previewWrap.className = "gmCondPreview" + (isImmune ? " is-warn" : " is-selected");

    const previewKids = [
      _gmOvEl("div", { className: "gmCondPreviewHead" }, [
        _gmOvEl("strong", null, selDef.leveled ? (selDef.name + " (Level " + st.level + " of " + selDef.maxLevel + ")") : selDef.name),
        blocksReact ? _gmOvEl("span", { className: "gmTag is-enemy" }, "Blocks reactions") : null,
        selDef.implies.length ? _gmOvEl("span", { className: "gmTag" }, "Implies: " + selDef.implies.join(", ")) : null
      ]),
      isImmune
        ? _gmOvEl("div", { className: "gmCondImmuneWarn" }, row.name + " has Condition Immunity to " + selDef.name + " (you can still override and apply).")
        : null,
      _gmOvEl("p", { className: "gmCondPreviewText" }, _gmOvFormatConditionRulesPreview(selDef.rules))
    ];
    previewWrap.replaceChildren(...previewKids);

    // Leveled condition stepper (Corroded 1-3, Slowed 1-4, Exhaustion 1-6)
    if (selDef.leveled && selDef.maxLevel > 1) {
      levelWrap.hidden = false;
      const lvBtns = [];
      for (let lv = 1; lv <= selDef.maxLevel; lv++) {
        const activeLv = st.level === lv;
        const lb = _gmOvEl("button", {
          type: "button",
          className: "gmHpMitBtn" + (activeLv ? " is-selected" : ""),
          "data-gm-cond-level": String(lv),
          "aria-pressed": String(activeLv)
        }, "Lv " + lv);
        lb.addEventListener("click", () => {
          st.level = lv;
          renderDynamicGridAndPreview();
        });
        lvBtns.push(lb);
      }
      levelWrap.replaceChildren(_gmOvEl("span", { className: "gmHpBarLabel" }, selDef.name + " Level"), ...lvBtns);
    } else {
      levelWrap.hidden = true;
      levelWrap.replaceChildren();
    }

    applyBtn.textContent = (alreadyOn ? "Update " : "Apply ") + (selDef.leveled ? (selDef.name + " " + st.level) : selDef.name);
    applyBtn.disabled = false;
    applyBtn.removeAttribute("title");
  };

  searchInput.addEventListener("input", () => {
    st.search = searchInput.value;
    renderDynamicGridAndPreview();
  });

  // Optional Source, Duration, Save Ability/DC, Note fields (zero native dropdowns)
  const sourceInput = _gmOvEl("input", {
    id: "gmCondSourceInput",
    className: "gmCondTextInput",
    type: "text",
    placeholder: "Source (optional, e.g. Stasis Field)",
    "aria-label": "Condition source"
  });
  sourceInput.value = st.source || "";
  sourceInput.addEventListener("input", () => { st.source = sourceInput.value; });

  const roundsInput = _gmOvEl("input", {
    id: "gmCondRoundsInput",
    className: "gmCondNumInput",
    type: "number",
    inputmode: "numeric",
    min: "1",
    step: "1",
    placeholder: "Rounds",
    "aria-label": "Duration in rounds"
  });
  roundsInput.value = st.roundsStr || "";

  const durBtns = GM_COND_DURATION_PRESETS.map(p => {
    const active = st.durationPreset === p.id && !st.roundsStr;
    const db = _gmOvEl("button", {
      type: "button",
      className: "gmHpMitBtn" + (active ? " is-selected" : ""),
      "data-gm-cond-dur": p.id,
      "aria-pressed": String(active)
    }, p.label);
    db.addEventListener("click", () => {
      st.durationPreset = p.id;
      st.roundsStr = p.rounds !== null ? String(p.rounds) : "";
      roundsInput.value = st.roundsStr;
      for (const b of durBtns) {
        const isMe = b.getAttribute("data-gm-cond-dur") === p.id;
        b.classList.toggle("is-selected", isMe);
        b.setAttribute("aria-pressed", String(isMe));
      }
    });
    return db;
  });

  roundsInput.addEventListener("input", () => {
    st.roundsStr = roundsInput.value;
    st.durationPreset = roundsInput.value ? "custom" : "none";
    for (const b of durBtns) {
      const isNone = !roundsInput.value && b.getAttribute("data-gm-cond-dur") === "none";
      b.classList.toggle("is-selected", isNone);
      b.setAttribute("aria-pressed", String(isNone));
    }
  });

  const saveAbilityOpts = [{ key: "", short: "None" }].concat(GM_OVERVIEW_ABILITIES);
  const saveAbBtns = saveAbilityOpts.map(ab => {
    const active = (st.saveAbility || "") === ab.key;
    const sb = _gmOvEl("button", {
      type: "button",
      className: "gmHpMitBtn" + (active ? " is-selected" : ""),
      "data-gm-cond-save-ab": ab.key,
      "aria-pressed": String(active)
    }, ab.short);
    sb.addEventListener("click", () => {
      st.saveAbility = ab.key;
      for (const b of saveAbBtns) {
        const isMe = b.getAttribute("data-gm-cond-save-ab") === ab.key;
        b.classList.toggle("is-selected", isMe);
        b.setAttribute("aria-pressed", String(isMe));
      }
    });
    return sb;
  });

  const saveDcInput = _gmOvEl("input", {
    id: "gmCondSaveDcInput",
    className: "gmCondNumInput",
    type: "number",
    inputmode: "numeric",
    min: "1",
    max: "40",
    step: "1",
    placeholder: "Save DC",
    "aria-label": "Condition save DC"
  });
  saveDcInput.value = st.saveDcStr || "";
  saveDcInput.addEventListener("input", () => { st.saveDcStr = saveDcInput.value; });

  const noteInput = _gmOvEl("input", {
    id: "gmCondNoteInput",
    className: "gmCondTextInput",
    type: "text",
    placeholder: "Optional note (e.g. 1d6 fire end of turn, repeat save)",
    "aria-label": "Condition note"
  });
  noteInput.value = st.note || "";
  noteInput.addEventListener("input", () => { st.note = noteInput.value; });

  const metaSection = _gmOvEl("div", { className: "gmCondMetaGrid" }, [
    _gmOvEl("div", { className: "gmCondMetaRow" }, [
      sourceInput,
      noteInput
    ]),
    _gmOvEl("div", { className: "gmCondPillRow", role: "group", "aria-label": "Condition duration" }, [
      _gmOvEl("span", { className: "gmHpBarLabel" }, "Duration"),
      ...durBtns,
      roundsInput
    ]),
    _gmOvEl("div", { className: "gmCondPillRow", role: "group", "aria-label": "Condition save" }, [
      _gmOvEl("span", { className: "gmHpBarLabel" }, "Save"),
      ...saveAbBtns,
      saveDcInput
    ])
  ]);

  applyBtn.addEventListener("click", () => {
    if (!applyBtn.disabled) commitGmConditionEditorAction(row.id, st);
  });

  const doneBtn = _gmOvEl("button", {
    type: "button",
    id: "gmCondDoneBtn",
    className: "gmSecondaryBtn"
  }, "Done");
  doneBtn.addEventListener("click", () => closeGmOverviewConditionEditor({ restoreFocus: true }));

  const noticeEl = st.lastNotice
    ? _gmOvEl("div", { className: "gmHpLastNotice", role: "status" }, st.lastNotice)
    : null;

  renderDynamicGridAndPreview();

  const editorBox = _gmOvEl("div", {
    id: "gmCondInlineEditor",
    className: "gmOvCondEditor",
    "data-gm-cond-editor-for": row.id
  }, [
    head,
    activeStrip,
    _gmOvEl("div", { className: "gmCondSearchRow" }, [searchInput]),
    gridEl,
    previewWrap,
    levelWrap,
    metaSection,
    _gmOvEl("div", { className: "gmCondActions" }, [noticeEl, doneBtn, applyBtn])
  ]);

  editorBox.addEventListener("keydown", ev => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      closeGmOverviewConditionEditor({ restoreFocus: true });
    } else if (ev.key === "Enter" && ev.target && ev.target.tagName === "INPUT" && !applyBtn.disabled) {
      ev.preventDefault();
      commitGmConditionEditorAction(row.id, st);
    }
  });

  return _gmOvEl("tr", {
    className: "gmOvEditorRow",
    "data-gm-cond-editor-row": row.id
  }, [
    _gmOvEl("td", { className: "gmOvEditorCell", colspan: "5" }, [editorBox])
  ]);
}

registerGmOverviewInlineEditor("condition", (row, enc) => {
  if (!row || !row.id) return;
  if (_gmOverviewUi.openCondEditor && _gmOverviewUi.openCondEditor.combatantId === row.id) {
    closeGmOverviewConditionEditor({ restoreFocus: true });
    return;
  }
  openGmOverviewConditionEditor(row.id, { encounter: enc });
});

/* ---------- Pass 7.10: Multi-Target AoE Batch Action Bar ---------- */

function getGmSelectedCombatantIds(encounter = null, activeRows = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  if (!_gmOverviewUi.selectedIds || !_gmOverviewUi.selectedIds.size) return [];
  if (Array.isArray(activeRows)) {
    const valid = new Set(activeRows.map(r => r.id));
    return Array.from(_gmOverviewUi.selectedIds).filter(id => valid.has(id));
  }
  if (enc && Array.isArray(enc.combatants)) {
    const valid = new Set(enc.combatants.filter(c => c && !c.staged && !c.defeated).map(c => c.id));
    return Array.from(_gmOverviewUi.selectedIds).filter(id => valid.has(id));
  }
  return Array.from(_gmOverviewUi.selectedIds);
}

function toggleGmCombatantSelected(combatantId, selected = undefined, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  const cid = String(combatantId || "").trim();
  if (!cid) return false;
  const shouldSelect = selected === undefined ? !_gmOverviewUi.selectedIds.has(cid) : Boolean(selected);
  if (shouldSelect) _gmOverviewUi.selectedIds.add(cid);
  else _gmOverviewUi.selectedIds.delete(cid);
  _gmOverviewUi.batchState.lastNotice = null;
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return shouldSelect;
}

function selectGmSquadCombatants(squadId, selected = undefined, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return [];
  _gmOvSyncUiEncounter(enc);
  const sid = String(squadId || "").trim();
  if (!sid) return [];
  const activeMembers = (Array.isArray(enc.combatants) ? enc.combatants : [])
    .filter(c => c && c.squadId === sid && !c.staged && !c.defeated);
  if (!activeMembers.length) return [];

  const allSelected = activeMembers.every(m => _gmOverviewUi.selectedIds.has(m.id));
  const shouldSelect = selected === undefined ? !allSelected : Boolean(selected);
  for (const m of activeMembers) {
    if (shouldSelect) _gmOverviewUi.selectedIds.add(m.id);
    else _gmOverviewUi.selectedIds.delete(m.id);
  }
  _gmOverviewUi.batchState.lastNotice = null;
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return getGmSelectedCombatantIds(enc);
}

function isGmOverviewAoeMode(encounter = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  return Boolean(_gmOverviewUi.aoeSelectMode);
}

function setGmOverviewAoeMode(enabled, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  const next = Boolean(enabled);
  _gmOverviewUi.aoeSelectMode = next;
  if (!next) {
    _gmOverviewUi.selectedIds.clear();
    _gmOverviewUi.batchState.lastNotice = null;
  }
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return _gmOverviewUi.aoeSelectMode;
}

function toggleGmOverviewAoeMode(opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  return setGmOverviewAoeMode(!isGmOverviewAoeMode(enc), opts);
}

function clearGmBatchSelection(opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (enc) _gmOvSyncUiEncounter(enc);
  _gmOverviewUi.selectedIds.clear();
  _gmOverviewUi.batchState.lastNotice = null;
  if (opts.exitAoeMode !== false) {
    _gmOverviewUi.aoeSelectMode = false;
  }
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
}

function getGmBatchActionState() {
  return Object.assign({}, _gmOverviewUi.batchState);
}

function setGmBatchActionMode(mode, opts = {}) {
  if (!["damage", "heal", "condition"].includes(mode)) return getGmBatchActionState();
  _gmOverviewUi.batchState.mode = mode;
  _gmOverviewUi.batchState.lastNotice = null;
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return getGmBatchActionState();
}

function getGmBatchConcPrompts() {
  return Array.isArray(_gmOverviewUi.batchConcPrompts)
    ? _gmOverviewUi.batchConcPrompts.map(p => Object.assign({}, p))
    : [];
}

function resolveGmBatchConcPrompt(combatantId, outcome, opts = {}) {
  const cid = String(combatantId || "").trim();
  if (!cid) return null;
  const idx = _gmOverviewUi.batchConcPrompts.findIndex(p => p.combatantId === cid);
  if (idx < 0) return null;
  const prompt = _gmOverviewUi.batchConcPrompts[idx];
  _gmOverviewUi.batchConcPrompts.splice(idx, 1);

  let msg = "";
  let res = null;
  if (outcome === "fail") {
    res = typeof breakGmConcentration === "function" ? breakGmConcentration(cid, opts) : null;
    msg = (res && res.notice)
      ? (res.notice + ".")
      : (prompt.combatantName + " lost concentration on " + prompt.concentration + ".");
  } else {
    msg = prompt.combatantName + " maintained concentration on " + prompt.concentration + ".";
  }

  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  if (msg) {
    if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
    else if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(msg);
  }
  return { ok: true, outcome: outcome === "fail" ? "fail" : "pass", prompt, breakResult: res };
}

function dismissAllGmBatchConcPrompts(opts = {}) {
  const count = _gmOverviewUi.batchConcPrompts.length;
  _gmOverviewUi.batchConcPrompts = [];
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  if (count > 0) {
    const msg = "Marked " + count + (count === 1 ? " concentration save" : " concentration saves") + " succeeded.";
    if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
    else if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(msg);
  }
}

function _gmBuildBatchConditionSpec(st) {
  const name = String(st?.condName || "").trim();
  if (!name) return null;
  return _gmBuildConditionSpecFromEditor({
    selectedName: name,
    level: st.condLevel,
    source: st.condSource,
    durationPreset: st.condDurationPreset,
    roundsStr: st.condRoundsStr,
    saveAbility: st.condSaveAbility,
    saveDcStr: st.condSaveDcStr,
    note: st.condNote
  });
}

function previewGmBatchAction(encounter, combatantIds, batchState = null) {
  const st = batchState || _gmOverviewUi.batchState || {};
  const mode = st.mode || "damage";
  const ids = Array.isArray(combatantIds) ? combatantIds : [];
  const combatants = (Array.isArray(encounter?.combatants) ? encounter.combatants : [])
    .filter(c => c && ids.includes(c.id));
  const count = combatants.length;
  if (!count) {
    return { valid: false, summary: "Select one or more combatants to apply a batch action.", tone: "neutral" };
  }

  const targetWord = count === 1 ? "1 target" : (count + " targets");

  if (mode === "damage") {
    const rawStr = String(st.amountStr ?? "").trim();
    const parsed = rawStr === "" ? NaN : Number(rawStr);
    const amount = Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0;
    if (amount <= 0) {
      return { valid: false, summary: "Enter damage amount to apply Full or Half damage to " + targetWord + ".", tone: "neutral" };
    }
    const halfAmt = Math.floor(amount / 2);
    const typeLabel = st.damageType ? (" " + _gmOvCapWord(st.damageType)) : "";
    let immCount = 0;
    let resCount = 0;
    let vulnCount = 0;
    let concCount = 0;
    for (const c of combatants) {
      const liveConc = typeof getCombatantLiveConcentration === "function"
        ? getCombatantLiveConcentration(c)
        : String(c.concentration || "").trim();
      if (liveConc) concCount += 1;
      if (typeof resolveGmDamageMitigation === "function") {
        const m = resolveGmDamageMitigation(c, amount, st.damageType || "", { mitigationMode: st.mitigationMode || "auto" });
        if (m.effectiveMod === "immune") immCount += 1;
        else if (m.effectiveMod === "resist") resCount += 1;
        else if (m.effectiveMod === "vuln") vulnCount += 1;
      }
    }
    const parts = ["Full: " + amount + typeLabel + " dmg (Half: " + halfAmt + ") to " + targetWord];
    if (immCount > 0) parts.push(immCount + " Immune");
    if (resCount > 0) parts.push(resCount + " Resistant");
    if (vulnCount > 0) parts.push(vulnCount + " Vulnerable");
    if (concCount > 0) parts.push(concCount + " Concentrating");
    return { valid: true, summary: parts.join(" · "), tone: concCount > 0 ? "warn" : "danger", fullAmount: amount, halfAmount: halfAmt };
  }

  if (mode === "heal") {
    const rawStr = String(st.amountStr ?? "").trim();
    const parsed = rawStr === "" ? NaN : Number(rawStr);
    const amount = Number.isFinite(parsed) && parsed > 0 ? Math.trunc(parsed) : 0;
    if (amount <= 0) {
      return { valid: false, summary: "Enter healing amount to heal " + targetWord + ".", tone: "neutral" };
    }
    const weakenedCount = typeof isGmCombatantWeakened === "function"
      ? combatants.filter(c => isGmCombatantWeakened(c)).length
      : 0;
    const parts = ["Heal +" + amount + " HP to " + targetWord + " (capped at max HP)"];
    if (weakenedCount > 0) parts.push(weakenedCount + " Weakened (½)");
    return { valid: true, summary: parts.join(" · "), tone: "heal" };
  }

  // mode === "condition"
  const condName = String(st.condName || "").trim();
  if (!condName) {
    return { valid: false, summary: "Select an SW5e condition to apply to " + targetWord + ".", tone: "neutral" };
  }
  const catalog = getGmSw5eConditionCatalog();
  const def = catalog.find(d => d.name.toLowerCase() === condName.toLowerCase()) || null;
  const label = def && def.leveled ? (def.name + " " + (st.condLevel || 1)) : (def ? def.name : condName);
  const immuneCount = typeof _gmIsCombatantImmuneToCondition === "function"
    ? combatants.filter(c => _gmIsCombatantImmuneToCondition(c, def ? def.name : condName)).length
    : 0;
  const parts = ["Apply " + label + " to " + targetWord];
  if (immuneCount > 0) parts.push(immuneCount + " condition-immune (override)");
  return { valid: true, summary: parts.join(" · "), tone: immuneCount > 0 ? "warn" : "accent" };
}

function commitGmBatchAction(actionKind, opts = {}) {
  const enc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc) return null;
  const ids = Array.isArray(opts.combatantIds) ? opts.combatantIds : getGmSelectedCombatantIds(enc);
  if (!ids.length) return null;

  const st = opts.batchState || _gmOverviewUi.batchState;
  let result = null;
  let feedbackMsg = "";

  if (actionKind === "damage-full" || actionKind === "damage-half") {
    const parsed = Number(String(st.amountStr ?? "").trim());
    if (!Number.isFinite(parsed) || parsed <= 0 || typeof applyGmBatchDamage !== "function") return null;
    const rawAmt = Math.trunc(parsed);
    const halfDamage = actionKind === "damage-half";
    result = applyGmBatchDamage(ids, rawAmt, {
      halfDamage,
      damageType: st.damageType || "",
      mitigationMode: st.mitigationMode || "auto",
      defer: opts.defer
    });
    if (!result || !result.ok) return result;

    // Roll up concentration checks (deduplicated per combatantId, keeping latest/highest DC)
    if (Array.isArray(result.concentrationChecks) && result.concentrationChecks.length) {
      _gmOverviewUi.batchConcEncounterId = enc.id;
      for (const cc of result.concentrationChecks) {
        const existingIdx = _gmOverviewUi.batchConcPrompts.findIndex(p => p.combatantId === cc.combatantId);
        if (existingIdx >= 0) _gmOverviewUi.batchConcPrompts[existingIdx] = Object.assign({}, cc);
        else _gmOverviewUi.batchConcPrompts.push(Object.assign({}, cc));
      }
    }

    // Hoist prompt stopper if any target dropped to 0 HP with a ready prompt stopper
    if (Array.isArray(result.promptStoppers) && result.promptStoppers.length) {
      const first = result.promptStoppers[0];
      _gmOverviewUi.alertBanner = {
        encounterId: enc.id,
        combatantId: first.combatantId,
        combatantName: first.combatantName,
        kind: "prompt-stopper",
        stoppers: first.stoppers.slice(),
        message: first.combatantName + " dropped to 0 HP with a ready 0-HP stopper."
      };
    }

    // Collect post-damage triggered free actions for all damaged batch targets
    const freshBatchEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
    const batchTrigs = [];
    const seenBatchKeys = new Set();
    for (const tr of (result.results || [])) {
      if (!tr || !tr.combatantId) continue;
      const trForTrig = (st.damageType && !tr.damageType && !tr.mitigation?.damageType)
        ? Object.assign({}, tr, { damageType: st.damageType })
        : tr;
      for (const entry of _gmOvCollectPostDamageTriggers(freshBatchEnc, tr.combatantId, trForTrig)) {
        if (!seenBatchKeys.has(entry.key)) {
          seenBatchKeys.add(entry.key);
          batchTrigs.push(entry);
        }
      }
    }
    if (batchTrigs.length) {
      _gmOverviewUi.postDamageTriggersEncounterId = enc.id;
      _gmOverviewUi.postDamageTriggers = batchTrigs;
    }

    const typeStr = st.damageType ? (" " + _gmOvCapWord(st.damageType)) : "";
    const parts = [
      (halfDamage ? "Applied half damage (" + result.effectiveInput : "Applied " + result.effectiveInput) +
      (halfDamage ? typeStr + ")" : typeStr + " damage") +
      " to " + result.affectedCount + (result.affectedCount === 1 ? " target" : " targets")
    ];
    if (result.defeatedIds.length > 0) parts.push(result.defeatedIds.length + " defeated");
    if (result.concentrationChecks.length > 0) {
      parts.push(result.concentrationChecks.length + (result.concentrationChecks.length === 1 ? " concentration save" : " concentration saves"));
    }
    feedbackMsg = parts.join(" · ") + ".";
    st.amountStr = "";
    st.lastNotice = feedbackMsg;
  } else if (actionKind === "heal") {
    const parsed = Number(String(st.amountStr ?? "").trim());
    if (!Number.isFinite(parsed) || parsed <= 0 || typeof healGmBatchCombatants !== "function") return null;
    const val = Math.trunc(parsed);
    result = healGmBatchCombatants(ids, val, { defer: opts.defer });
    if (!result || !result.ok) return result;
    feedbackMsg = "Healed " + result.affectedCount + (result.affectedCount === 1 ? " target" : " targets") +
      " (+" + result.totalHealed + " total HP" + (result.weakenedCount > 0 ? (", " + result.weakenedCount + " Weakened ½") : "") + ").";
    st.amountStr = "";
    st.lastNotice = feedbackMsg;
  } else if (actionKind === "condition") {
    const spec = _gmBuildBatchConditionSpec(st);
    if (!spec || typeof addGmBatchCondition !== "function") return null;
    result = addGmBatchCondition(ids, spec, { defer: opts.defer });
    if (!result || !result.ok) return result;
    const condLabel = spec.level ? (result.conditionName + " " + spec.level) : result.conditionName;
    feedbackMsg = "Applied " + condLabel + " to " + result.affectedCount + (result.affectedCount === 1 ? " target" : " targets") +
      (result.immuneTargets.length > 0 ? (" (" + result.immuneTargets.length + " condition-immune)") : "") + ".";
    st.condName = "";
    st.condLevel = 1;
    st.lastNotice = feedbackMsg;
  } else {
    return null;
  }

  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  if (feedbackMsg) {
    if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(feedbackMsg);
    else if (typeof showGmWorkspaceNotice === "function") showGmWorkspaceNotice(feedbackMsg);
  }
  return result;
}

function _renderGmBatchConcBanner(enc, allRows) {
  const prompts = Array.isArray(_gmOverviewUi.batchConcPrompts) ? _gmOverviewUi.batchConcPrompts : [];
  if (!prompts.length) return null;

  const rowById = new Map((Array.isArray(allRows) ? allRows : []).map(r => [r.id, r]));

  const passAllBtn = _gmOvEl("button", {
    type: "button",
    id: "gmBatchConcPassAllBtn",
    className: "gmSecondaryBtn gmBatchConcPassAllBtn"
  }, prompts.length === 1 ? "Dismiss" : "Succeed all");
  passAllBtn.addEventListener("click", () => dismissAllGmBatchConcPrompts());

  const rows = prompts.map(p => {
    const row = rowById.get(p.combatantId);
    const conSave = row ? row.saves.find(s => s.ability === "Constitution") : null;
    const conText = conSave ? ("Constitution " + conSave.signed) : "Constitution save";

    const passBtn = _gmOvEl("button", {
      type: "button",
      className: "gmHpPromptBtn is-pass",
      "data-gm-batch-conc-pass": p.combatantId,
      "aria-label": p.combatantName + " succeeded on concentration save"
    }, "Succeeded");
    passBtn.addEventListener("click", () => resolveGmBatchConcPrompt(p.combatantId, "pass"));

    const failBtn = _gmOvEl("button", {
      type: "button",
      className: "gmHpPromptBtn is-fail",
      "data-gm-batch-conc-fail": p.combatantId,
      "aria-label": p.combatantName + " failed concentration save and broke " + p.concentration
    }, "Fail (Break)");
    failBtn.addEventListener("click", () => resolveGmBatchConcPrompt(p.combatantId, "fail"));

    return _gmOvEl("div", {
      className: "gmBatchConcRow",
      "data-gm-batch-conc-row": p.combatantId
    }, [
      _gmOvEl("div", { className: "gmBatchConcInfo" }, [
        _gmOvEl("strong", { className: "gmBatchConcName" }, p.combatantName),
        _gmOvEl("span", { className: "gmTag is-conc" }, "DC " + p.dc),
        _gmOvEl("span", { className: "gmBatchConcSub" }, p.concentration + " · " + conText + " (" + p.damageTaken + " HP dmg)")
      ]),
      _gmOvEl("div", { className: "gmBatchConcActions" }, [passBtn, failBtn])
    ]);
  });

  return _gmOvEl("section", {
    id: "gmBatchConcBanner",
    className: "gmBatchConcBanner",
    role: "region",
    "aria-label": "Rolled-up concentration saves"
  }, [
    _gmOvEl("div", { className: "gmBatchConcHead" }, [
      _gmOvEl("strong", null, "Concentration Saves (" + prompts.length + ")"),
      passAllBtn
    ]),
    _gmOvEl("div", { className: "gmBatchConcList" }, rows)
  ]);
}

function _renderGmBatchActionBar(enc, allRows, selectedIds) {
  if (!Array.isArray(selectedIds) || !selectedIds.length) return null;

  const st = _gmOverviewUi.batchState;
  const rowById = new Map((Array.isArray(allRows) ? allRows : []).map(r => [r.id, r]));
  const selectedRows = selectedIds.map(id => rowById.get(id)).filter(Boolean);
  if (!selectedRows.length) return null;

  const shownTargets = selectedRows.slice(0, 4).map(r =>
    _gmOvEl("span", { className: "gmBatchTargetChip" }, r.name)
  );
  if (selectedRows.length > 4) {
    shownTargets.push(_gmOvEl("span", { className: "gmBatchTargetChip is-more" }, "+" + (selectedRows.length - 4) + " more"));
  }

  const clearBtn = _gmOvEl("button", {
    type: "button",
    id: "gmBatchClearBtn",
    className: "gmOvClearFiltersBtn"
  }, "Clear selection");
  clearBtn.addEventListener("click", () => clearGmBatchSelection());

  const head = _gmOvEl("div", { className: "gmBatchHead" }, [
    _gmOvEl("div", { className: "gmBatchTargets" }, [
      _gmOvEl("span", { id: "gmBatchSelectedCount", className: "gmOvSquadCount" }, selectedRows.length + (selectedRows.length === 1 ? " target" : " targets")),
      ...shownTargets
    ]),
    clearBtn
  ]);

  // Mode segmented toggle (--blue-soft / --blue active)
  const modes = [
    { id: "damage", label: "Damage" },
    { id: "heal", label: "Heal" },
    { id: "condition", label: "+ Condition" }
  ];
  const modeBtns = modes.map(m => {
    const active = st.mode === m.id;
    const btn = _gmOvEl("button", {
      type: "button",
      className: "gmHpModeBtn" + (active ? " is-selected" : ""),
      "data-gm-batch-mode": m.id,
      "aria-pressed": String(active)
    }, m.label);
    btn.addEventListener("click", () => setGmBatchActionMode(m.id));
    return btn;
  });

  const bodyNodes = [];
  const previewEl = _gmOvEl("div", { id: "gmBatchPreview", className: "gmHpPreview" });

  if (st.mode === "damage" || st.mode === "heal") {
    const amountInput = _gmOvEl("input", {
      id: "gmBatchAmountInput",
      className: "gmHpAmountInput",
      type: "number",
      inputmode: "numeric",
      min: "1",
      step: "1",
      placeholder: st.mode === "damage" ? "Damage" : "Heal",
      "aria-label": (st.mode === "damage" ? "Batch damage" : "Batch heal") + " amount"
    });
    amountInput.value = st.amountStr || "";

    const actionBtns = [];
    let fullDmgBtn = null;
    let halfDmgBtn = null;
    let healBtn = null;

    if (st.mode === "damage") {
      fullDmgBtn = _gmOvEl("button", {
        type: "button",
        id: "gmBatchFullDmgBtn",
        className: "gmHpApplyBtn is-damage"
      }, "Full Damage");
      fullDmgBtn.addEventListener("click", () => commitGmBatchAction("damage-full", { encounter: enc }));

      halfDmgBtn = _gmOvEl("button", {
        type: "button",
        id: "gmBatchHalfDmgBtn",
        className: "gmHpApplyBtn is-half"
      }, "Half Damage");
      halfDmgBtn.addEventListener("click", () => commitGmBatchAction("damage-half", { encounter: enc }));

      actionBtns.push(fullDmgBtn, halfDmgBtn);
    } else {
      healBtn = _gmOvEl("button", {
        type: "button",
        id: "gmBatchHealBtn",
        className: "gmHpApplyBtn is-heal"
      }, "Heal Selected");
      healBtn.addEventListener("click", () => commitGmBatchAction("heal", { encounter: enc }));
      actionBtns.push(healBtn);
    }

    const syncBatchPreview = () => {
      const pv = previewGmBatchAction(enc, selectedIds, st);
      previewEl.textContent = pv.summary;
      previewEl.className = "gmHpPreview is-" + (pv.tone || "neutral");
      for (const b of actionBtns) {
        b.disabled = !pv.valid;
        b.removeAttribute("title");
      }
      if (fullDmgBtn && pv.valid) {
        fullDmgBtn.textContent = "Full Damage (" + pv.fullAmount + ")";
      } else if (fullDmgBtn) {
        fullDmgBtn.textContent = "Full Damage";
      }
      if (halfDmgBtn && pv.valid) {
        halfDmgBtn.textContent = "Half Damage (" + pv.halfAmount + ")";
      } else if (halfDmgBtn) {
        halfDmgBtn.textContent = "Half Damage";
      }
    };
    syncBatchPreview();

    amountInput.addEventListener("input", () => {
      st.amountStr = amountInput.value;
      syncBatchPreview();
    });
    amountInput.addEventListener("keydown", ev => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        if (st.mode === "damage" && fullDmgBtn && !fullDmgBtn.disabled) {
          commitGmBatchAction("damage-full", { encounter: enc });
        } else if (st.mode === "heal" && healBtn && !healBtn.disabled) {
          commitGmBatchAction("heal", { encounter: enc });
        }
      }
    });

    const quickBtns = [5, 10, 15, 20].map(val => {
      const qb = _gmOvEl("button", {
        type: "button",
        className: "gmHpQuickBtn",
        "data-gm-batch-quick": String(val)
      }, "+" + val);
      qb.addEventListener("click", () => {
        const cur = Number.isFinite(Number(st.amountStr)) && st.amountStr !== "" ? Math.trunc(Number(st.amountStr)) : 0;
        st.amountStr = String(cur + val);
        amountInput.value = st.amountStr;
        syncBatchPreview();
        amountInput.focus();
      });
      return qb;
    });

    bodyNodes.push(_gmOvEl("div", { className: "gmBatchInputRow" }, [
      amountInput,
      _gmOvEl("div", { className: "gmHpQuickGroup" }, quickBtns),
      _gmOvEl("div", { className: "gmBatchApplyGroup" }, actionBtns)
    ]));

    if (st.mode === "damage") {
      const typeChips = [];
      const untypedBtn = _gmOvEl("button", {
        type: "button",
        className: "gmHpTypeChip" + (!st.damageType ? " is-selected" : ""),
        "data-gm-batch-dmg-type": "",
        "aria-pressed": String(!st.damageType)
      }, "Untyped");
      untypedBtn.addEventListener("click", () => {
        st.damageType = "";
        st.damageTypePickerOpen = false;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      typeChips.push(untypedBtn);

      if (st.damageType) {
        const selChip = _gmOvEl("button", {
          type: "button",
          className: "gmHpTypeChip is-selected",
          "data-gm-batch-dmg-type": st.damageType,
          "aria-pressed": "true"
        }, _gmOvCapWord(st.damageType));
        selChip.addEventListener("click", () => {
          st.damageType = "";
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        });
        typeChips.push(selChip);
      }

      const batchPickerOpen = Boolean(st.damageTypePickerOpen);
      const batchPickerBtn = _gmOvEl("button", {
        type: "button",
        className: "gmHpTypePickerBtn" + (batchPickerOpen ? " is-open" : ""),
        "data-gm-batch-dmg-type-picker-btn": "1",
        "aria-expanded": String(batchPickerOpen),
        "aria-label": "Choose batch damage type (currently " + (st.damageType ? _gmOvCapWord(st.damageType) : "Untyped") + ")"
      }, st.damageType ? ("Type: " + _gmOvCapWord(st.damageType) + " ▾") : "Type: Untyped ▾");
      batchPickerBtn.addEventListener("click", () => {
        st.damageTypePickerOpen = !st.damageTypePickerOpen;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      });
      typeChips.push(batchPickerBtn);

      const batchPickerPanel = batchPickerOpen
        ? _gmOvEl("div", {
            className: "gmHpTypePickerPanel",
            "data-gm-batch-dmg-type-picker-panel": "1",
            role: "group",
            "aria-label": "All batch damage types"
          }, GM_OV_DAMAGE_TYPES.filter(dt => dt !== st.damageType).map(dt => {
            const chip = _gmOvEl("button", {
              type: "button",
              className: "gmHpTypeChip",
              "data-gm-batch-dmg-type": dt,
              "aria-pressed": "false"
            }, _gmOvCapWord(dt));
            chip.addEventListener("click", () => {
              st.damageType = dt;
              st.damageTypePickerOpen = false;
              if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            });
            return chip;
          }))
        : null;

      const mitModes = [
        { id: "auto", label: "Auto" },
        { id: "none", label: "Raw" },
        { id: "resist", label: "½ Resist" },
        { id: "vuln", label: "×2 Vuln" }
      ];
      const mitBtns = mitModes.map(mm => {
        const active = (st.mitigationMode || "auto") === mm.id;
        const mb = _gmOvEl("button", {
          type: "button",
          className: "gmHpMitBtn" + (active ? " is-selected" : ""),
          "data-gm-batch-mit-mode": mm.id,
          "aria-pressed": String(active)
        }, mm.label);
        mb.addEventListener("click", () => {
          st.mitigationMode = mm.id;
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        });
        return mb;
      });

      bodyNodes.push(_gmOvEl("div", { className: "gmHpDamageOpts" }, [
        _gmOvEl("div", { className: "gmHpChipBar", role: "group", "aria-label": "Batch damage type" }, typeChips),
        batchPickerPanel,
        _gmOvEl("div", { className: "gmHpMitBar", role: "group", "aria-label": "Batch damage mitigation" }, [
          _gmOvEl("span", { className: "gmHpBarLabel" }, "Mitigation"),
          ...mitBtns
        ])
      ]));
    }

    bodyNodes.push(previewEl);
  } else {
    // Batch "+ Condition" mode
    const catalog = getGmSw5eConditionCatalog();
    const searchInput = _gmOvEl("input", {
      id: "gmBatchCondSearch",
      className: "gmCondSearchInput",
      type: "search",
      placeholder: "Filter 21 SW5e conditions…",
      "aria-label": "Filter batch SW5e conditions"
    });
    searchInput.value = st.condSearch || "";

    const gridEl = _gmOvEl("div", {
      id: "gmBatchCondGrid",
      className: "gmCondGrid",
      role: "group",
      "aria-label": "Batch SW5e conditions"
    });
    const levelWrap = _gmOvEl("div", { id: "gmBatchCondLevelWrap", className: "gmCondLevelBar" });

    const applyCondBtn = _gmOvEl("button", {
      type: "button",
      id: "gmBatchCondApplyBtn",
      className: "gmHpApplyBtn is-primary"
    }, "Apply Condition");
    applyCondBtn.addEventListener("click", () => {
      if (!applyCondBtn.disabled) commitGmBatchAction("condition", { encounter: enc });
    });

    const renderCondChoices = () => {
      const q = String(st.condSearch || "").trim().toLowerCase();
      const filtered = q
        ? catalog.filter(d => d.name.toLowerCase().includes(q) || d.rules.toLowerCase().includes(q))
        : catalog;
      const chips = filtered.map(d => {
        const isSel = st.condName && st.condName.toLowerCase() === d.name.toLowerCase();
        const btn = _gmOvEl("button", {
          type: "button",
          className: "gmCondOptBtn" + (isSel ? " is-selected" : ""),
          "data-gm-batch-cond-option": d.name,
          "aria-pressed": String(Boolean(isSel))
        }, d.name);
        btn.addEventListener("click", () => {
          st.condName = isSel ? "" : d.name;
          st.condLevel = 1;
          renderCondChoices();
        });
        return btn;
      });
      gridEl.replaceChildren(...(chips.length ? chips : [_gmOvEl("span", { className: "gmOvNone" }, "No matching SW5e conditions.")]));

      const selDef = st.condName
        ? (catalog.find(d => d.name.toLowerCase() === st.condName.toLowerCase()) || null)
        : null;
      if (selDef && selDef.leveled && selDef.maxLevel > 1) {
        levelWrap.hidden = false;
        const lvBtns = [];
        for (let lv = 1; lv <= selDef.maxLevel; lv++) {
          const activeLv = st.condLevel === lv;
          const lb = _gmOvEl("button", {
            type: "button",
            className: "gmHpMitBtn" + (activeLv ? " is-selected" : ""),
            "data-gm-batch-cond-level": String(lv),
            "aria-pressed": String(activeLv)
          }, "Lv " + lv);
          lb.addEventListener("click", () => {
            st.condLevel = lv;
            renderCondChoices();
          });
          lvBtns.push(lb);
        }
        levelWrap.replaceChildren(_gmOvEl("span", { className: "gmHpBarLabel" }, selDef.name + " Level"), ...lvBtns);
      } else {
        levelWrap.hidden = true;
        levelWrap.replaceChildren();
      }

      const pv = previewGmBatchAction(enc, selectedIds, st);
      previewEl.textContent = pv.summary;
      previewEl.className = "gmHpPreview is-" + (pv.tone || "neutral");
      applyCondBtn.disabled = !pv.valid;
      if (!pv.valid) {
        applyCondBtn.textContent = "Apply Condition";
        applyCondBtn.removeAttribute("title");
      } else {
        const lbl = selDef && selDef.leveled ? (selDef.name + " " + st.condLevel) : (selDef ? selDef.name : st.condName);
        applyCondBtn.textContent = "Apply " + lbl;
        applyCondBtn.removeAttribute("title");
      }
    };

    searchInput.addEventListener("input", () => {
      st.condSearch = searchInput.value;
      renderCondChoices();
    });

    const sourceInput = _gmOvEl("input", {
      id: "gmBatchCondSource",
      className: "gmCondTextInput",
      type: "text",
      placeholder: "Source (optional, e.g. Cryo Grenade)",
      "aria-label": "Batch condition source"
    });
    sourceInput.value = st.condSource || "";
    sourceInput.addEventListener("input", () => { st.condSource = sourceInput.value; });

    const saveDcInput = _gmOvEl("input", {
      id: "gmBatchCondSaveDc",
      className: "gmCondNumInput",
      type: "number",
      inputmode: "numeric",
      min: "1",
      max: "40",
      step: "1",
      placeholder: "Save DC",
      "aria-label": "Batch condition save DC"
    });
    saveDcInput.value = st.condSaveDcStr || "";
    saveDcInput.addEventListener("input", () => { st.condSaveDcStr = saveDcInput.value; });

    const roundsInput = _gmOvEl("input", {
      id: "gmBatchCondRounds",
      className: "gmCondNumInput",
      type: "number",
      inputmode: "numeric",
      min: "1",
      step: "1",
      placeholder: "Rounds",
      "aria-label": "Batch condition duration in rounds"
    });
    roundsInput.value = st.condRoundsStr || "";
    roundsInput.addEventListener("input", () => { st.condRoundsStr = roundsInput.value; });

    renderCondChoices();

    bodyNodes.push(
      _gmOvEl("div", { className: "gmCondSearchRow" }, [searchInput]),
      gridEl,
      levelWrap,
      _gmOvEl("div", { className: "gmBatchCondMetaRow" }, [sourceInput, roundsInput, saveDcInput, applyCondBtn]),
      previewEl
    );
  }

  return _gmOvEl("section", {
    id: "gmAoEBatchBar",
    className: "gmBatchBar",
    role: "region",
    "aria-label": "Multi-target AoE batch action bar"
  }, [
    head,
    _gmOvEl("div", { className: "gmHpModeBar", role: "group", "aria-label": "Batch action mode" }, modeBtns),
    ...bodyNodes
  ]);
}

if (typeof registerGmPaneRenderer === "function") {
  registerGmPaneRenderer("stage", renderGmStagePane);
}

/* ---------- Shared Linked-Companion Control Group (Overview + Turn View) ---------- */
function renderGmCompanionControlGroup(combatant, encounter, opts = {}) {
  if (!combatant || combatant.kind !== "linked-companion" || !encounter) return null;
  if (typeof resolveGmCompanionControl !== "function") return null;
  const ctrl = resolveGmCompanionControl(encounter, combatant);
  if (!ctrl || !ctrl.isCompanion) return null;

  const items = [];
  const isIndep = ctrl.controlMode === "independent";
  const ownerLabel = ctrl.ownerName ? ("Follows " + ctrl.ownerName) : "Follows Owner";
  const modeBtn = _gmOvEl("button", {
    type: "button",
    className: "gmCompModeBtn" + (isIndep ? " is-independent" : " is-shared"),
    "aria-pressed": String(isIndep),
    "data-gm-comp-mode-toggle": combatant.id,
    "data-gm-comp-mode": ctrl.controlMode
  }, isIndep ? "Independent" : ownerLabel);
  modeBtn.addEventListener("click", () => {
    if (typeof setGmCompanionControlMode !== "function") return;
    const nextMode = isIndep ? "shared-after-master" : "independent";
    const res = setGmCompanionControlMode(combatant.id, nextMode, { encounterId: encounter.id });
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(combatant.name + " initiative set to " + (nextMode === "independent" ? "Independent." : (ownerLabel + ".")));
      }
    }
  });
  items.push(modeBtn);

  if (ctrl.turretFrozen) {
    items.push(_gmOvEl("span", {
      className: "gmCompStatusPill is-frozen",
      "data-gm-comp-turret-frozen": combatant.id
    }, "Turret frozen"));
  } else if (ctrl.hasCompanionFreedom) {
    items.push(_gmOvEl("span", {
      className: "gmCompStatusPill is-freedom",
      "data-gm-comp-freedom": combatant.id
    }, "Companion Freedom"));
  } else {
    const cmdOn = Boolean(ctrl.masterCommandedThisTurn);
    const cmdBtn = _gmOvEl("button", {
      type: "button",
      className: "gmCompCommandBtn" + (cmdOn ? " is-commanded" : ""),
      "aria-pressed": String(cmdOn),
      "data-gm-comp-command-toggle": combatant.id
    }, cmdOn ? "Commanded (Bonus) ✓" : "Command (Bonus)");
    cmdBtn.addEventListener("click", () => {
      if (typeof setGmCompanionMasterCommanded !== "function") return;
      const nextCmd = !cmdOn;
      const res = setGmCompanionMasterCommanded(combatant.id, nextCmd, {
        encounterId: encounter.id,
        spendOwnerBonus: nextCmd
      });
      if (res && res.ok) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(nextCmd
            ? (combatant.name + " commanded" + (res.ownerBonusSpent ? " (owner Bonus Action spent)." : "."))
            : ("Cleared command status for " + combatant.name + "."));
        }
      }
    });
    items.push(cmdBtn);
  }

  if (ctrl.hasHelpful && !ctrl.turretFrozen) {
    items.push(_gmOvEl("span", {
      className: "gmCompStatusPill is-helpful",
      "data-gm-comp-helpful": combatant.id
    }, "Helpful (Bonus)"));
  }

  if (opts.showUncommanded && !ctrl.canActFreely && !ctrl.turretFrozen && Array.isArray(ctrl.allowedUncommandedActions) && ctrl.allowedUncommandedActions.length) {
    items.push(_gmOvEl("span", {
      className: "gmCompUncommandedNote",
      "data-gm-comp-uncommanded": combatant.id
    }, "Uncommanded: " + ctrl.allowedUncommandedActions.join(", ")));
  }

  const attrs = {
    className: opts.className || "gmCompControlBar",
    role: "group",
    "aria-label": opts.ariaLabel || ("Companion control for " + combatant.name)
  };
  if (opts.id) attrs.id = opts.id;
  if (opts.dataAttr) attrs[opts.dataAttr] = combatant.id;
  return _gmOvEl("div", attrs, items);
}
