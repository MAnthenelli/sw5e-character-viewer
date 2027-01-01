/* SW5e Character Viewer — Phase 7 Focused Solo Combatant Turn View
 * Pass 7.11: Lazy-loaded via loadLazyScript("application/gm-detail.js"); strictly excluded from
 * index.html cold load, precached in sw.js shell.
 * Reuses pure resolveGrantedActions(profile, session) (M7c.0l), buildGmActorEvalContext(),
 * resolveGmOverviewSaves(), resolveGmOverviewDefenseFlags(), resolveCombatEffects(),
 * weaponStats(), castingStats(), and showInfo() (#infoModal).
 * Pure & null-safe (never reads global active player character); leaves Player Play View untouched.
 */

const GM_DETAIL_ZONES = Object.freeze(["action", "bonus", "reaction"]);

const _gmDetailUi = {
  openTargetTagger: null,
  targetPanel: null,
  soloPlayHandle: null,
  squadHasCastingById: {},
  activeSquadMemberBySquadId: {},
  openFallPanel: null
};

function openGmEffectTargetTagger(casterCombatantId, effectIdOrName, opts = {}) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !casterCombatantId || !effectIdOrName) return false;
  _gmDetailUi.openTargetTagger = {
    encounterId: enc.id,
    casterCombatantId: String(casterCombatantId),
    effectKey: String(effectIdOrName)
  };
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
  return true;
}

function closeGmEffectTargetTagger(opts = {}) {
  _gmDetailUi.openTargetTagger = null;
  if (opts.render !== false && typeof renderGmWorkspace === "function") {
    renderGmWorkspace();
  }
}

function getGmOpenEffectTargetTagger() {
  return _gmDetailUi.openTargetTagger ? Object.assign({}, _gmDetailUi.openTargetTagger) : null;
}

/* ---------- Pure Formatting & Normalization Helpers ---------- */

function _gmDetSigned(n) {
  const v = Number.isFinite(Number(n)) ? Math.trunc(Number(n)) : 0;
  return v < 0 ? ("\u2212" + Math.abs(v)) : ("+" + v);
}

function _gmDetSlug(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function _gmDetCanonKey(str) {
  if (typeof canonicalActionKey === "function") return canonicalActionKey(str);
  return String(str || "")
    .toLowerCase()
    .replace(/\s*\((?:reaction|special reaction|legendary action|lair action|recharge[^)]*|costs?\s+\d+[^)]*|\d+\s*\/\s*day)\)\s*/gi, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function _gmDetInterp(str, profile, session) {
  const s = String(str || "").trim();
  if (!s) return "";
  return typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(s, profile, session) : s;
}

function _gmDetEl(tag, attrs = null, children = null) {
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

function _gmDetSideLabel(side) {
  const s = String(side || "").toLowerCase();
  if (s === "party") return "Party";
  if (s === "ally") return "Ally";
  if (s === "neutral") return "Neutral";
  return "Enemy";
}

function _gmDetKindLabel(kind) {
  const k = String(kind || "").toLowerCase();
  if (k === "linked-pc") return "Linked PC";
  if (k === "linked-companion") return "Companion";
  if (k === "placeholder") return "Placeholder";
  return "Statblock";
}

function _gmDetStatblockKey(prefix, name, idx) {
  if (typeof statblockItemKey === "function") return statblockItemKey(prefix, name, idx);
  return prefix + ":" + (_gmDetSlug(name) || idx) + ":" + idx;
}

function _gmDetIsRechargeSpent(combatant, session, sbKey, itemName, actionId) {
  const keys = [sbKey, actionId, itemName, _gmDetCanonKey(itemName)].filter(Boolean);
  const cMap = combatant?.rechargeSpent;
  if (cMap && typeof cMap === "object") {
    for (const k of keys) {
      if (cMap[k]) return true;
    }
  }
  const sMap = session?.statblockState?.rechargeSpent;
  if (sMap && typeof sMap === "object") {
    for (const k of keys) {
      if (sMap[k]) return true;
    }
  }
  return false;
}

/* Cosmetic per-row turn-spent helpers removed in Pass 7.17n in favor of rules-wired turnEconomy */

/* ---------- Pure Statblock & Actor Math Helpers (Zero statblock-sheet.js Dependency) ---------- */

function _gmDetComputeAttackReadout(item, profile, session, combatEffects = null) {
  const a = item?.attack;
  if (!a || typeof a !== "object") return null;
  const computed = typeof computeStatblockAttackStats === "function"
    ? computeStatblockAttackStats(item, profile, session, { combatEffects, interpFn: _gmDetInterp })
    : null;
  let baseToHit = computed ? computed.baseToHit : (Number.isFinite(Number(a.toHit)) ? Number(a.toHit) : null);
  let attackBonus = computed ? computed.attackBonus : 0;
  let damageBonus = computed ? computed.damageBonus : 0;
  let extraDice = computed && Array.isArray(computed.extraDice) ? computed.extraDice : [];
  let critMin = computed ? computed.critMin : 20;
  let modifiers = computed && Array.isArray(computed.modifiers) ? computed.modifiers : [];
  const attackBonusDice = computed && Array.isArray(computed.attackBonusDice) ? computed.attackBonusDice : [];
  if (!computed && (combatEffects || (profile && typeof resolveCombatEffects === "function"))) {
    const kindLow = String(a.kind || "").toLowerCase();
    const isPower = kindLow.includes("force") || kindLow.includes("tech") || kindLow.includes("power");
    const isMelee = kindLow.includes("melee") || (Boolean(a.reach) && !kindLow.includes("ranged"));
    const isRanged = kindLow.includes("ranged") || (Boolean(a.range) && !a.reach);
    const isWeapon = !isPower;
    try {
      const ce = combatEffects || resolveCombatEffects(profile, session);
      for (const m of (ce.attackDamageMods || [])) {
        const sc = String(m.scope || "all").toLowerCase();
        const matches = sc === "all" || (sc === "melee" && isMelee) || (sc === "ranged" && isRanged) || (sc === "weapon" && isWeapon) || (sc === "power" && isPower);
        if (!matches) continue;
        const cadenceKey = m.cadence || (m.oncePerTurn ? "oncePerTurn" : (m.oncePerRound ? "oncePerRound" : ""));
        if (m.condition || m.conditionKind || m.oncePerRound || m.oncePerTurn || (cadenceKey && cadenceKey !== "unlimited")) continue;
        if (Number.isFinite(m.attackBonus) && m.attackBonus !== 0) {
          attackBonus += m.attackBonus;
          modifiers.push(_gmDetSigned(m.attackBonus) + " to hit (" + (m.sourceName || "Effect") + ")");
        }
        if (m.attackBonusDie) {
          const parsedDie = typeof parseHeadlineAttackBonusDieMod === "function" ? parseHeadlineAttackBonusDieMod(m) : null;
          if (parsedDie) {
            attackBonusDice.push(parsedDie);
            modifiers.push(parsedDie.signed + " to hit (" + (parsedDie.sourceName || "Effect") + ")");
          } else {
            const dieStr = String(m.attackBonusDie).trim();
            if (dieStr) {
              attackBonusDice.push({ die: dieStr, sourceName: m.sourceName || "Effect", source: m.source || null });
              modifiers.push("+" + dieStr + " to hit (" + (m.sourceName || "Effect") + ")");
            }
          }
        }
        if (Number.isFinite(m.damageBonus) && m.damageBonus !== 0) {
          damageBonus += m.damageBonus;
          modifiers.push(_gmDetSigned(m.damageBonus) + " damage (" + (m.sourceName || "Effect") + ")");
        }
        if (m.extraDice) {
          const cleanDt = m.damageType && String(m.damageType).trim().toLowerCase() !== "weapon" ? String(m.damageType).trim() : "";
          extraDice.push({ dice: String(m.extraDice), damageType: cleanDt, source: m.sourceName || "Effect" });
          modifiers.push("+" + m.extraDice + (cleanDt ? (" " + cleanDt) : "") + " (" + (m.sourceName || "Effect") + ")");
        }
      }
      for (const cm of (ce.critMods || [])) {
        if (Number.isFinite(cm.critMin) && cm.critMin >= 16 && cm.critMin < critMin) {
          critMin = Math.max(16, cm.critMin);
          modifiers.push("Crit " + critMin + "–20 (" + (cm.sourceName || "Effect") + ")");
        }
      }
    } catch {}
  }
  const toHit = computed ? computed.toHit : (baseToHit !== null ? baseToHit + attackBonus : null);
  const toHitDisplay = computed && computed.toHitDisplay
    ? computed.toHitDisplay
    : (toHit !== null
      ? (typeof formatToHitDisplay === "function" ? formatToHitDisplay(toHit, attackBonusDice) : _gmDetSigned(toHit))
      : "");

  const hits = Array.isArray(a.hits) ? a.hits : [];
  const damageParts = hits.map((h, i) => {
    const typeStr = h.damageType ? (" " + h.damageType) : "";
    if (i === 0 && damageBonus !== 0) {
      const adjAvg = Number.isFinite(Number(h.average)) ? Math.max(0, Number(h.average) + damageBonus) : h.average;
      return adjAvg + " (" + h.formula + " " + _gmDetSigned(damageBonus) + ")" + typeStr;
    }
    return (h.average !== undefined && h.average !== null ? (h.average + " ") : "") + "(" + h.formula + ")" + typeStr;
  });
  for (const xd of extraDice) {
    damageParts.push(xd.dice + (xd.damageType ? (" " + xd.damageType) : ""));
  }

  return {
    baseToHit,
    toHit,
    toHitDisplay,
    attackBonusDice,
    toHitLabel: toHitDisplay ? (toHitDisplay + " to hit") : "",
    reach: a.reach ? ("reach " + a.reach) : "",
    range: a.range ? ("range " + a.range) : "",
    target: a.target || "",
    damageLabel: damageParts.join(" + "),
    critMin,
    modifiers
  };
}

function _gmDetExtractSaveReadout(item, profile, session) {
  if (!item || typeof item !== "object") return "";
  const parts = [];
  const seen = new Set();
  const pushSave = (ability, dc, dcFormula, condName) => {
    const ab = String(ability || "").trim();
    if (!ab) return;
    const dcVal = Number.isFinite(Number(dc))
      ? String(Math.trunc(Number(dc)))
      : (dcFormula ? _gmDetInterp(dcFormula, profile, session) : "");
    const base = dcVal ? ("DC " + dcVal + " " + ab) : (ab + " save");
    const full = condName ? (base + " · " + condName) : base;
    const k = full.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    parts.push(full);
  };

  if (item.save && typeof item.save === "object") {
    pushSave(item.save.ability, item.save.dc, item.save.dcFormula, "");
  }
  const effs = Array.isArray(item.effects) ? item.effects : [];
  for (const ef of effs) {
    if (!ef || typeof ef !== "object") continue;
    if (ef.type === "conditionRule" && ef.mode === "inflict" && ef.save) {
      const condStr = Array.isArray(ef.condition) ? ef.condition.join(", ") : String(ef.condition || "");
      pushSave(ef.save.ability, ef.save.dc, ef.save.dcFormula, condStr);
    }
  }
  return parts.join(" · ");
}

function _gmDetItemMeta(item, profile, session) {
  const effs = Array.isArray(item?.effects) ? item.effects : [];
  const actionGrant = effs.find(e => e && e.type === "actionGrant") || null;
  const resourcePool = effs.find(e => e && e.type === "resourcePool" && e.id) || null;
  const conditionRules = effs.filter(e => e && e.type === "conditionRule");
  const rechargeMin = Number(actionGrant?.rechargeMin || item?.rechargeMin) || 0;
  const cadence = actionGrant?.cadence || item?.cadence || "";
  const reactionKind = actionGrant?.reactionKind || item?.reactionKind || "";
  const durationSpec = actionGrant?.durationSpec || item?.durationSpec || conditionRules.find(c => c.durationSpec)?.durationSpec || null;
  const auraRadius = _gmDetInterp(actionGrant?.auraRadius || conditionRules.find(c => c.auraRadius)?.auraRadius || "", profile, session);
  const targetScope = actionGrant?.targetScope || conditionRules.find(c => c.targetScope)?.targetScope || "";
  const usesPerDay = Number.isFinite(Number(item?.usesPerDay)) && Number(item.usesPerDay) > 0
    ? Math.trunc(Number(item.usesPerDay))
    : 0;
  const cost = Number.isFinite(Number(item?.cost)) && Number(item.cost) > 0
    ? Math.trunc(Number(item.cost))
    : 0;
  return {
    actionGrant,
    resourcePool,
    conditionRules,
    rechargeMin,
    cadence,
    reactionKind,
    durationSpec,
    auraRadius,
    targetScope,
    usesPerDay,
    cost
  };
}

function _gmDetFormatSpeed(evalCtx) {
  const profile = evalCtx?.profile;
  const session = evalCtx?.session;
  const sb = evalCtx?.statblock;

  if (profile && session && !profile.isStatblock) {
    try {
      const sp = speedBreakdown(profile, session);
      if (sp && Number.isFinite(Number(sp.walk))) {
        const parts = [sp.walk + " ft."];
        for (const mode of ["fly", "swim", "climb", "burrow"]) {
          if (Number(sp[mode]) > 0) parts.push(mode + " " + sp[mode] + " ft.");
        }
        return parts.join(", ");
      }
    } catch {}
  }

  if (sb && sb.speed) {
    if (typeof sb.speed === "string") return sb.speed.trim();
    if (typeof sb.speed === "object") {
      const parts = [];
      if (Number(sb.speed.walk) > 0) parts.push(sb.speed.walk + " ft.");
      for (const k of ["fly", "swim", "climb", "burrow"]) {
        const v = sb.speed[k];
        if (Number(v) > 0) {
          parts.push(k + " " + v + " ft." + (k === "fly" && sb.speed.hover ? " (hover)" : ""));
        }
      }
      if (parts.length) return parts.join(", ");
    }
  }
  return "";
}

/* Encounter-wide lazy-catalog hydration is handled via ensureEncounterCatalogs() (Pass M7p.40d). */

function _gmResolveReadiedWeaponActionSpec(actor, enc, ra) {
  const evalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, enc) : null;
  const profile = evalCtx?.profile || actor?.profile || null;
  const session = evalCtx?.session || actor?.session || {};
  const sb = evalCtx?.statblock || actor?.customStatblock || profile?.statblock || null;
  const raging = Boolean(session?.rage);
  const norm = s => (typeof normalizeName === "function" ? normalizeName(s) : String(s || "").trim().toLowerCase());
  const targetName = norm(ra?.weaponName || ra?.actionName || "");

  if (ra?.isUnarmed || ra?.weaponId === "unarmed" || targetName === "unarmed strike") {
    const us = unarmedWeaponStats(profile, raging, session);
    return Object.assign(
      _gmDetBuildPcWeaponTargetSpec("Unarmed strike", us, "unarmed", { zone: "reaction", weaponName: "unarmed" }),
      { itemId: "unarmed", kind: "weapon", delivery: "attack", mode: "damage", isUnarmed: true, isMelee: true, isRanged: false }
    );
  }

  if (sb && Array.isArray(sb.actions)) {
    const sbName = norm(ra?.statblockActionName || ra?.weaponName || ra?.actionName || "");
    const sbAct = sb.actions.find(a => a && a.attack && norm(a.name) === sbName);
    if (sbAct) {
      const combatEffects = resolveCombatEffects(profile, session);
      const meta = _gmDetItemMeta(sbAct, profile, session);
      const atk = _gmDetComputeAttackReadout(sbAct, profile, session, combatEffects);
      const spec = _gmDetBuildStatblockTargetSpec(sbAct, "reaction", sbAct.name, atk, meta, "", null);
      return Object.assign(spec, {
        sourceKind: "statblock",
        weaponName: sbAct.name,
        kind: "attack",
        delivery: "attack",
        mode: "damage",
        isMelee: /melee/i.test(String(sbAct.attack.kind || "")),
        isRanged: /ranged/i.test(String(sbAct.attack.kind || "")),
        statblockAction: sbAct
      });
    }
  }

  if (profile) {
    const eqList = Array.isArray(session?.equipped) ? session.equipped.filter(it => it && it.equipped) : [];
    let matchedItem = eqList.find(it => (ra?.weaponId && it.id === ra.weaponId) || norm(it.name) === targetName) || null;
    let ws = matchedItem ? weaponStats(profile, matchedItem, raging, session) : null;
    if (!ws) {
      const cw = (resolveConjuredWeapons(profile, session, raging) || []).find(c =>
        c && ((ra?.weaponId && c.id === ra.weaponId) || norm(c.name) === targetName)
      );
      if (cw?.item && cw?.stats) {
        matchedItem = cw.item;
        ws = cw.stats;
      }
    }
    if (matchedItem && ws) {
      const wName = matchedItem.name || ra?.actionName || "Weapon";
      return Object.assign(
        _gmDetBuildPcWeaponTargetSpec(wName, ws, matchedItem, {
          zone: "reaction",
          weaponName: wName,
          itemId: matchedItem.id ? String(matchedItem.id) : ""
        }),
        { kind: "weapon", delivery: "attack", mode: "damage" }
      );
    }
  }

  return {
    sourceKind: "weapon",
    name: ra?.weaponName || ra?.actionName || "Weapon Attack",
    weaponName: ra?.weaponName || ra?.actionName || "Weapon Attack",
    zone: "reaction",
    kind: "weapon",
    delivery: "attack",
    mode: "damage",
    isWeapon: true
  };
}

function triggerAndLaunchGmReadiedAction(combatantId, triggerEl = null, opts = {}) {
  if (!combatantId || typeof triggerGmReadiedAction !== "function") return null;
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  const encId = opts.encounterId || enc?.id || null;
  const valid = (enc && typeof validateGmReadiedActionTriggerPure === "function")
    ? validateGmReadiedActionTriggerPure(enc, combatantId)
    : null;
  if (valid && !valid.ok) {
    if (valid.reason === "readied-power-concentration-lost") {
      // Clear dissipated readied power immediately and notify
      const clearRes = triggerGmReadiedAction(combatantId, { encounterId: encId });
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(clearRes?.blockedReason || valid.blockedReason || "Concentration on the readied power was lost; the power dissipated.");
      }
      return clearRes;
    }
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(valid.blockedReason || "Cannot trigger readied action.");
    }
    return valid;
  }

  const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
  const actor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === combatantId) || null;
  const actorName = valid?.combatantName || actor?.name || "Combatant";
  const ra = valid?.readiedAction || actor?.readiedAction || actor?.turnEconomy?.readiedAction || {};
  const kind = String(ra.kind || "").trim().toLowerCase();
  const trigTxt = String(ra.trigger || "").trim();

  if (kind === "weapon") {
    const wepSpec = _gmResolveReadiedWeaponActionSpec(actor, liveEnc, ra);
    openGmActionResolutionModal(combatantId, wepSpec, {
      encounterId: liveEnc?.id || encId,
      trigger: triggerEl,
      skipTurnSlotSpend: true,
      readiedRelease: true,
      readiedReleaseDeferred: true,
      readiedActionSnapshot: ra,
      readiedTrigger: trigTxt
    });
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(actorName + " readied " + (wepSpec.name || "Weapon Attack") + " — Reaction will be spent on confirm.");
    }
    return { ok: true, deferred: true, triggeredAction: ra, combatantId, combatantName: actorName };
  }

  if (kind === "power") {
    _gmDetOpenCastDialogForCombatant(
      combatantId,
      actorName,
      "action",
      ra.powerType || "",
      triggerEl,
      {
        encounterId: liveEnc?.id || encId,
        powerName: ra.powerName || ra.actionName || "",
        readiedRelease: true,
        readiedReleaseDeferred: true,
        readiedActionSnapshot: ra,
        powerPreSpent: true,
        lockedLevel: Number.isFinite(Number(ra.castLevel)) ? Math.max(0, Math.trunc(Number(ra.castLevel))) : 0,
        skipTurnSlotSpend: true,
        readiedTrigger: trigTxt
      }
    );
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(actorName + " readied power: " + (ra.powerName || ra.actionName || "Power") + " — Reaction will be spent on confirm.");
    }
    return { ok: true, deferred: true, triggeredAction: ra, combatantId, combatantName: actorName };
  }

  if (kind === "actiongrant") {
    const evalCtx = actor && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, liveEnc) : null;
    const grants = evalCtx?.profile
      ? (resolveGrantedActions(evalCtx.profile, evalCtx.session) || [])
      : [];
    const norm = s => (typeof normalizeName === "function" ? normalizeName(s) : String(s || "").trim().toLowerCase());
    const grantName = norm(ra.actionGrantName || ra.actionName || "");
    const matched = grants.find(g => g && ((ra.actionGrantId && g.id === ra.actionGrantId) || norm(g.name) === grantName)) || null;
    const matchedRaw = matched && matched.grant && typeof matched.grant === "object" ? matched.grant : null;
    const capSpec = matched ? Object.assign({}, matchedRaw || {}, matched, { zone: "reaction" }) : {
      id: ra.actionGrantId || "",
      name: ra.actionGrantName || ra.actionName || "Action",
      zone: "reaction",
      resolutionKind: "utility",
      targetScope: "none"
    };
    const actionPolicy = typeof resolveGmActionTargetUiPolicy === "function"
      ? resolveGmActionTargetUiPolicy(capSpec, { isReadied: true })
      : null;
    const needsModal = actionPolicy
      ? Boolean(actionPolicy.needsModal)
      : Boolean(
          capSpec.resolutionKind === "targeted" ||
          (capSpec.attackBonus !== undefined && capSpec.attackBonus !== null) ||
          capSpec.saveAbility ||
          capSpec.damageFormula
        );
    if (needsModal) {
      openGmActionResolutionModal(combatantId, capSpec, {
        encounterId: liveEnc?.id || encId,
        trigger: triggerEl,
        skipTurnSlotSpend: true,
        readiedRelease: true,
        readiedReleaseDeferred: true,
        readiedActionSnapshot: ra,
        readiedTrigger: trigTxt
      });
      return { ok: true, deferred: true, triggeredAction: ra, combatantId, combatantName: actorName };
    }
    const res = triggerGmReadiedAction(combatantId, { encounterId: encId });
    if (!res || !res.ok) {
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res?.blockedReason || "Cannot trigger readied action.");
      }
      return res;
    }
    if (typeof executeGmCapabilityAction === "function") {
      const capRes = executeGmCapabilityAction(combatantId, capSpec, {
        encounterId: liveEnc?.id || encId,
        zone: "reaction",
        skipSlotSpend: true,
        readiedRelease: true
      });
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(capRes?.ok ? _gmDetFormatCapabilityActionFeedback(capRes) : (capRes?.blockedReason || (actorName + " triggered readied " + capSpec.name + " (Reaction spent).")));
      }
    }
    return res;
  }

  if (kind === "standard") {
    const stdId = String(ra.standardActionId || "").trim().toLowerCase();
    const modalStds = ["guard", "help", "hide", "grapple", "shove", "escape-grapple", "stabilize"];
    if (modalStds.includes(stdId)) {
      openGmStandardActionModal(combatantId, stdId, {
        encounterId: liveEnc?.id || encId,
        trigger: triggerEl,
        zone: "reaction",
        skipSlotSpend: true,
        readiedRelease: true,
        readiedReleaseDeferred: true,
        readiedActionSnapshot: ra,
        readiedTrigger: trigTxt
      });
      return { ok: true, deferred: true, triggeredAction: ra, combatantId, combatantName: actorName };
    }
    const res = triggerGmReadiedAction(combatantId, { encounterId: encId });
    if (!res || !res.ok) {
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res?.blockedReason || "Cannot trigger readied action.");
      }
      return res;
    }
    let stdRes = null;
    if (stdId === "dodge" && typeof performGmStandardDodge === "function") {
      stdRes = performGmStandardDodge(combatantId, { encounterId: liveEnc?.id || encId, skipSlotSpend: true });
    } else if (stdId === "dash" && typeof performGmStandardDash === "function") {
      stdRes = performGmStandardDash(combatantId, { encounterId: liveEnc?.id || encId, skipSlotSpend: true });
    } else if (stdId === "disengage" && typeof performGmStandardDisengage === "function") {
      stdRes = performGmStandardDisengage(combatantId, { encounterId: liveEnc?.id || encId, skipSlotSpend: true });
    } else if (stdId === "search" && typeof performGmStandardUtility === "function") {
      stdRes = performGmStandardUtility(combatantId, "Search", { encounterId: liveEnc?.id || encId, zone: "reaction", skipSlotSpend: true });
    } else if (stdId === "move") {
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(actorName + " triggered readied Move (up to effective speed; Reaction spent).");
      }
      return res;
    }
    if (stdRes && stdRes.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(actorName + " triggered readied " + (ra.actionName || stdId) + " (Reaction spent).");
      }
    } else if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(stdRes?.message || (actorName + " triggered readied " + (ra.actionName || "Action") + " (Reaction spent)."));
    }
    return res;
  }

  const res = triggerGmReadiedAction(combatantId, { encounterId: encId });
  if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
  else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  if (typeof _syncHostTopBarAndFeedback === "function") {
    _syncHostTopBarAndFeedback(res?.ok ? (actorName + " triggered readied action: " + (ra.actionName || "Action") + " (Reaction spent).") : (res?.blockedReason || "Cannot trigger readied action."));
  }
  return res;
}

function _gmDetOpenCastDialogForCombatant(combatantId, combatantName, zone, powerType, triggerEl, extraOpts = null) {
  if (!combatantId || typeof createGmCastActorAdapter !== "function") return;
  const castExtra = extraOpts && typeof extraOpts === "object" ? extraOpts : {};
  const openNow = () => {
    const adapter = createGmCastActorAdapter(combatantId, {
      encounterId: castExtra.encounterId || null,
      skipTurnSlotSpend: Boolean(castExtra.skipTurnSlotSpend || castExtra.readiedRelease),
      commitDeferredReadiedAction: Boolean(castExtra.readiedReleaseDeferred),
      onAfterCast(meta) {
        if (Number(castExtra.parentLegendaryCost) > 0) {
          spendGmCombatantLegendaryAction(combatantId, Number(castExtra.parentLegendaryCost), {
            encounterId: castExtra.encounterId || null
          });
        } else if ((castExtra.parentResourceId || castExtra.parentCost) && typeof executeGmCapabilityAction === "function") {
          executeGmCapabilityAction(combatantId, {
            name: castExtra.delegatedFrom || (meta?.power?.name || "Cast power"),
            zone: "special",
            resolutionKind: "utility",
            resourceId: castExtra.parentResourceId || "",
            cost: castExtra.parentCost || null
          }, { encounterId: castExtra.encounterId || null, zone: "special" });
        }
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          const pName = meta?.power?.name || "Power";
          const viaStr = castExtra.delegatedFrom ? (" via " + castExtra.delegatedFrom) : "";
          const baseMsg = (combatantName || "Combatant") + " cast " + pName +
            (meta?.castLevel > 0 ? (" (Level " + meta.castLevel + ")") : " (At-will)") + viaStr + ".";
          const msg = meta?.brokenNotice ? (baseMsg + " " + meta.brokenNotice) : baseMsg;
          _syncHostTopBarAndFeedback(msg);
        }
      },
      onAfterConcentrationEnd(res) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function" && res?.notice) {
          _syncHostTopBarAndFeedback(res.notice);
        }
      },
      onAfterUndo() {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Undid power cast for " + (combatantName || "Combatant") + ".");
        }
      }
    });
    adapter.onAfterEquipmentChange = (meta) => {
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function" && meta?.itemName) {
        _syncHostTopBarAndFeedback((combatantName || "Combatant") + " equipped " + meta.itemName + ".");
      }
    };
    openCastChooser(zone || "all", triggerEl || null, castExtra.powerName || "", {
      powerType: powerType || "",
      actorAdapter: adapter,
      ...(castExtra.readiedRelease ? { readiedRelease: true } : {}),
      ...(castExtra.powerPreSpent ? { powerPreSpent: true } : {}),
      ...(castExtra.lockedLevel !== undefined && castExtra.lockedLevel !== null ? { lockedLevel: Number(castExtra.lockedLevel) } : {}),
      ...(castExtra.skipTurnSlotSpend ? { skipTurnSlotSpend: true } : {}),
      ...(castExtra.readiedTrigger ? { readiedTrigger: String(castExtra.readiedTrigger) } : {})
    });
  };
  if (typeof SW5E_POWERS === "undefined") {
    const activeEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null;
    const encLoader = activeEnc && typeof ensureEncounterCatalogs === "function"
      ? ensureEncounterCatalogs(activeEnc)
      : Promise.resolve(false);
    encLoader.then(() => {
      if (typeof SW5E_POWERS === "undefined") {
        return ensureLazyCatalogs(["powers"]);
      }
    }).then(() => openNow(), () => openNow());
  } else {
    openNow();
  }
}

function _gmDetFormatCastingReadouts(evalCtx) {
  const out = [];
  const profile = evalCtx?.profile;
  const session = evalCtx?.session;
  const sb = evalCtx?.statblock;

  if (profile && session) {
    try {
      const cs = castingStats(profile, session);
      if (cs && cs.hasForce) {
        const isInnate = cs.forceMax <= 0 && !cs.forceUsesFocusPoints && !cs.forceUsesTechPoints;
        const ptsText = cs.forceMax > 0
          ? (cs.forceTotalRemaining + "/" + cs.forceMax + " FP")
          : (cs.forceUsesFocusPoints ? "Focus" : "Innate");
        out.push({
          kind: "Force",
          label: isInnate ? "Innate Force" : "Force Casting",
          value: "DC " + cs.forceDC + " · " + _gmDetSigned(cs.forceAttack),
          detail: ptsText,
          remaining: cs.forceTotalRemaining,
          max: cs.forceMax,
          isInnate
        });
      }
      if (cs && cs.hasTech) {
        const isInnate = cs.techMax <= 0 && !cs.techUsesForcePoints;
        const ptsText = cs.techMax > 0
          ? (cs.techTotalRemaining + "/" + cs.techMax + " TP")
          : "Innate";
        out.push({
          kind: "Tech",
          label: isInnate ? "Innate Tech" : "Tech Casting",
          value: cs.showTechDcBadge ? ("DC " + cs.techDC + " · " + _gmDetSigned(cs.techAttack)) : ptsText,
          detail: cs.showTechDcBadge ? ptsText : "",
          remaining: cs.techTotalRemaining,
          max: cs.techMax,
          isInnate
        });
      }
    } catch {}
  }

  if (!out.length && sb && sb.casting) {
    const pushSbCast = (kind, entry) => {
      if (!entry || typeof entry !== "object") return;
      const dc = Number.isFinite(Number(entry.saveDC)) ? entry.saveDC : (Number.isFinite(Number(entry.dc)) ? entry.dc : null);
      const atk = Number.isFinite(Number(entry.attackBonus)) ? entry.attackBonus : (Number.isFinite(Number(entry.attack)) ? entry.attack : null);
      if (dc === null && atk === null) return;
      const isTech = String(kind || entry.kind || "").toLowerCase() === "tech";
      const unit = isTech ? "TP" : "FP";
      const pts = Number.isFinite(Number(entry.points)) && Number(entry.points) > 0 ? (entry.points + " " + unit) : "Innate";
      const baseLabel = isTech ? "Tech" : "Force";
      const label = entry.innate ? ("Innate " + baseLabel) : (baseLabel + " Casting");
      const valParts = [];
      if (dc !== null) valParts.push("DC " + dc);
      if (atk !== null) valParts.push(_gmDetSigned(atk));
      out.push({
        kind: baseLabel,
        label,
        value: valParts.join(" · "),
        detail: pts,
        remaining: Number(entry.points) || 0,
        max: Number(entry.points) || 0,
        isInnate: Boolean(entry.innate || !Number(entry.points))
      });
    };
    if (Array.isArray(sb.casting)) {
      for (const entry of sb.casting) {
        if (!entry || typeof entry !== "object") continue;
        pushSbCast(entry.kind, entry);
      }
    } else if (typeof sb.casting === "object") {
      if (sb.casting.force) pushSbCast("force", sb.casting.force);
      if (sb.casting.tech) pushSbCast("tech", sb.casting.tech);
    }
  }

  return out;
}

function _gmDetPowerMatchesZone(power, zone) {
  if (typeof powerMatchesCastingZone === "function") return powerMatchesCastingZone(power, zone);
  if (!power || !zone) return false;
  if (zone === "Special") return power.castingPeriod === "Minute" || power.castingPeriod === "Hour";
  return String(power.castingPeriod || "") === zone;
}

function _gmDetBuildCastingTriggerEntries(combatant, evalCtx, stateFlags) {
  const out = { action: [], bonus: [], reaction: [], traits: [] };
  const profile = evalCtx?.profile;
  const session = evalCtx?.session;
  if (!profile || !session || typeof knownPowerRecords !== "function" || typeof castingStats !== "function") {
    return out;
  }

  let casting = null;
  try {
    casting = castingStats(profile, session);
  } catch {
    return out;
  }
  if (!casting || (!casting.hasForce && !casting.hasTech)) return out;

  const isSb = Boolean(typeof isStatblockProfile === "function" ? isStatblockProfile(profile) : profile?.isStatblock);
  const innateInfo = (isSb && typeof statblockInnateCastingUses === "function")
    ? statblockInnateCastingUses(profile, session)
    : { byName: new Map(), pools: [], atWillSet: new Set() };

  const timingDefs = [
    {
      zone: "Action",
      bucket: "action",
      timingLabel: "1 Action",
      rule: "At-will powers cost 0 points. Leveled powers spend Force or Tech Points equal to 1 + power level (or innate per-day uses when listed as Innate).",
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : ""
    },
    {
      zone: "BonusAction",
      bucket: "bonus",
      timingLabel: "1 Bonus Action",
      rule: "SW5e Bonus Action Rule (Player's Handbook Ch. 10): You can only cast one 1st-level or higher power using your action or bonus action on each of your turns.",
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : ""
    },
    {
      zone: "Reaction",
      bucket: "reaction",
      timingLabel: "1 Reaction",
      rule: "Cast immediately in response to the power's stated trigger. Regains reaction at the start of its next turn.",
      available: Boolean(stateFlags.canReact),
      disabledReason: !stateFlags.canReact ? (stateFlags.reactionBlockedReason || ((typeof getCombatantLiveReactionUsed === "function" ? getCombatantLiveReactionUsed(combatant) : Boolean(combatant.reactionUsed)) ? "Reaction already used" : "Reaction unavailable")) : ""
    },
    {
      zone: "Special",
      bucket: "traits",
      timingLabel: "Longer Casting Time",
      rule: "Powers with casting times longer than 1 action (1 minute, 10 minutes, 1 hour). Casting a power with a longer casting time requires spending your action each turn and maintaining concentration until complete.",
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : ""
    }
  ];

  const grantedPowersByName = resolveGrantedPowers(profile, session).byName || new Map();

  for (const powerType of ["Force", "Tech"]) {
    const typedPowers = knownPowerRecords(profile, powerType, session);
    if (!typedPowers.length) continue;
    const isTech = powerType === "Tech";
    const dc = isTech ? casting.techDC : casting.forceDC;
    const atk = isTech ? casting.techAttack : casting.forceAttack;
    const showDcBadge = !isTech || casting.showTechDcBadge;
    const poolMax = isTech ? casting.techMax : casting.forceMax;
    const poolRem = isTech ? casting.techTotalRemaining : casting.forceTotalRemaining;
    const poolSummary = poolMax > 0
      ? (poolRem + "/" + poolMax + (isTech ? " TP" : " FP"))
      : (casting.forceUsesFocusPoints && !isTech ? "Focus" : "Innate");
    const triggerTitle = "Cast a " + powerType + " Power";

    for (const def of timingDefs) {
      const bucket = typedPowers.filter(p => _gmDetPowerMatchesZone(p, def.zone));
      if (!bucket.length) continue;

      const innateInBucket = bucket
        .map(p => innateInfo.byName.get(normalizeName(p.name)))
        .filter(Boolean);
      const lead = bucket.length === 1
        ? (def.zone === "Special"
          ? [bucket[0].name, normalizeLongerCastingTimeLabel(bucket[0]), formatSinglePowerCadence(profile, session, bucket[0], { grantedByName: grantedPowersByName, sbInnateUses: innateInfo })].filter(Boolean).join(" · ")
          : [bucket[0].name, formatSinglePowerCadence(profile, session, bucket[0], { grantedByName: grantedPowersByName, sbInnateUses: innateInfo })].filter(Boolean).join(" · "))
        : (bucket.length + " known");
      const summaryParts = [lead];
      if (showDcBadge) summaryParts.push("DC " + dc + " · " + _gmDetSigned(atk));
      summaryParts.push(poolSummary);
      if (innateInBucket.length && bucket.length >= 2) {
        const remSum = innateInBucket.reduce((s, e) => s + e.remaining, 0);
        const maxSum = innateInBucket.reduce((s, e) => s + e.max, 0);
        summaryParts.push(remSum + "/" + maxSum + " innate");
      }

      const sortedPowers = bucket.slice().sort((a, b) => (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name));
      const poolLabel = poolMax > 0
        ? (poolRem + "/" + poolMax + " " + powerType + " Points")
        : (casting.forceUsesFocusPoints && !isTech ? "Focus Points" : "Innate casting");

      out[def.bucket].push({
        id: "gm:cast:" + powerType.toLowerCase() + ":" + def.zone.toLowerCase(),
        canonicalKey: "cast_a_" + powerType.toLowerCase() + "_power_" + def.zone.toLowerCase(),
        zone: def.bucket === "traits" ? "trait" : def.bucket,
        title: triggerTitle,
        summary: summaryParts.join(" · "),
        costPills: [],
        available: def.available,
        disabledReason: def.disabledReason,
        isCastTrigger: true,
        castPowerType: powerType,
        castZone: def.zone,
        castPowers: sortedPowers,
        castInnateInfo: innateInfo,
        castPoolMax: poolMax,
        details: {
          title: combatant.name + " — " + triggerTitle + " (" + def.timingLabel + ")",
          facts: [
            ["Combatant", combatant.name],
            ["Casting Time", def.timingLabel],
            [powerType + "casting", showDcBadge ? ("DC " + dc + " · " + _gmDetSigned(atk) + " attack · " + poolLabel) : poolLabel]
          ],
          rulesText: def.rule
        }
      });
    }
  }
  return out;
}

function _gmDetIsPassiveTraitSurfacedElsewhere(item) {
  if (!item || typeof item !== "object") return false;
  const effs = Array.isArray(item.effects) ? item.effects : [];
  if (!effs.length) return false;
  if (effs.some(e => e && e.type === "actionGrant")) return false;
  const surfacedTypes = new Set([
    "defense", "damageReduction", "sense", "acBonus", "acFormula",
    "hpMod", "speed", "initiativeMod", "sizeMod", "biologyRule"
  ]);
  return effs.every(e => e && (
    surfacedTypes.has(e.type) ||
    (e.type === "conditionRule" && (e.mode === "immunity" || e.mode === "advantage"))
  ));
}

function _gmDetBuildStatblockActionEntry(item, zone, prefix, idx, combatant, evalCtx, stateFlags, combatEffects = null) {
  const { profile, session } = evalCtx;
  const sbKey = _gmDetStatblockKey(prefix, item?.name, idx);
  const meta = _gmDetItemMeta(item, profile, session);
  const atk = _gmDetComputeAttackReadout(item, profile, session, combatEffects);
  const saveReadout = _gmDetExtractSaveReadout(item, profile, session);
  const rawName = String(item?.name || "Ability").trim();
  const title = rawName;
  const canonicalKey = _gmDetCanonKey(rawName);

  const summaryParts = [];
  if (atk) {
    if (atk.toHitLabel) summaryParts.push(atk.toHitLabel);
    if (atk.reach) summaryParts.push(atk.reach);
    else if (atk.range) summaryParts.push(atk.range);
    if (atk.damageLabel) summaryParts.push(atk.damageLabel);
    if (atk.critMin < 20) summaryParts.push("Crit " + atk.critMin + "–20");
  }
  if (saveReadout && !summaryParts.some(p => p.toLowerCase().includes(saveReadout.toLowerCase()))) {
    summaryParts.push(saveReadout);
  }
  if (!summaryParts.length && meta.actionGrant?.summary) {
    summaryParts.push(_gmDetInterp(meta.actionGrant.summary, profile, session));
  }
  if (!summaryParts.length && item?.text) {
    const clean = _gmDetInterp(String(item.text).replace(/\*+/g, ""), profile, session);
    summaryParts.push(clean.length > 155 ? (clean.slice(0, 152) + "…") : clean);
  }
  if (meta.auraRadius && !summaryParts.some(p => p.toLowerCase().includes(meta.auraRadius.toLowerCase()))) {
    summaryParts.push(meta.auraRadius);
  }
  if (meta.durationSpec && typeof formatDurationSpec === "function") {
    const durStr = formatDurationSpec(meta.durationSpec);
    if (durStr && !summaryParts.some(p => p.toLowerCase().includes(durStr.toLowerCase()))) {
      summaryParts.push(durStr);
    }
  }

  let rechargeKey = "";
  let rechargeLabel = "";
  let rechargeSpent = false;
  if (meta.rechargeMin > 0) {
    rechargeLabel = "Recharge " + (meta.rechargeMin >= 6 ? "6" : (meta.rechargeMin + "–6"));
    const rechList = Array.isArray(stateFlags?.rechargeAbilities) ? stateFlags.rechargeAbilities : [];
    const matchedRech = rechList.find(ab =>
      ab && (_gmDetCanonKey(ab.name) === canonicalKey || ab.name === rawName || ab.key === sbKey)
    ) || null;
    rechargeKey = matchedRech ? matchedRech.key : sbKey;
    rechargeSpent = Boolean(matchedRech?.spent) || _gmDetIsRechargeSpent(combatant, session, rechargeKey, rawName, sbKey);
  }

  let linkedPool = null;
  if (!rechargeKey && Array.isArray(stateFlags?.pools) && stateFlags.pools.length) {
    if (meta.resourcePool?.id) {
      linkedPool = stateFlags.pools.find(p => p.id === meta.resourcePool.id) || null;
    }
    if (!linkedPool && (meta.usesPerDay > 0 || meta.cadence === "oncePerShortRest" || meta.cadence === "oncePerLongRest")) {
      linkedPool = stateFlags.pools.find(p =>
        p && (p.id.startsWith("statblock:lim:") && _gmDetCanonKey(p.label) === canonicalKey)
      ) || null;
    }
  }

  const costPills = [];
  let costObj = null;
  if (zone === "legendary") {
    const laCost = Math.max(1, meta.cost || 1);
    costPills.push({ label: laCost + " LA", tone: "gold" });
    costObj = { kind: "legendary", amount: laCost };
  }
  if (meta.rechargeMin > 0) {
    costPills.push({
      label: rechargeSpent ? (rechargeLabel + " · Spent") : rechargeLabel,
      tone: rechargeSpent ? "spent" : "ready"
    });
    costObj = Object.assign(costObj || {}, { rechargeMin: meta.rechargeMin, cadence: "recharge" });
  } else if (linkedPool) {
    costPills.push({
      label: linkedPool.value + "/" + linkedPool.max + (linkedPool.tag ? (" · " + linkedPool.tag) : ""),
      tone: linkedPool.value <= 0 ? "spent" : "neutral"
    });
    costObj = Object.assign(costObj || {}, { usesPerDay: meta.usesPerDay || linkedPool.max, cadence: meta.cadence || "perDay" });
  } else if (meta.usesPerDay > 0) {
    costPills.push({ label: meta.usesPerDay + "/day", tone: "neutral" });
    costObj = Object.assign(costObj || {}, { usesPerDay: meta.usesPerDay, cadence: "perDay" });
  } else if (meta.cadence && meta.cadence !== "unlimited") {
    const cLabel = formatCadenceLabel(meta.cadence, meta.rechargeMin);
    if (cLabel) costPills.push({ label: cLabel, tone: "neutral" });
    costObj = Object.assign(costObj || {}, { cadence: meta.cadence });
  }

  let available = true;
  let disabledReason = "";
  if (zone === "reaction") {
    if (!stateFlags.canReact) {
      available = false;
      disabledReason = stateFlags.reactionBlockedReason || ((typeof getCombatantLiveReactionUsed === "function" ? getCombatantLiveReactionUsed(combatant) : Boolean(combatant.reactionUsed)) ? "Reaction already used" : "Reaction unavailable");
    }
  } else if (zone === "legendary") {
    const laCost = Math.max(1, meta.cost || 1);
    if (stateFlags.incapacitated) {
      available = false;
      disabledReason = "Incapacitated";
    } else if (stateFlags.legendaryRemaining < laCost) {
      available = false;
      disabledReason = "Needs " + laCost + " Legendary " + (laCost === 1 ? "Action" : "Actions") + " (" + stateFlags.legendaryRemaining + " left)";
    }
  } else if (zone === "action" || zone === "bonus") {
    if (stateFlags.incapacitated) {
      available = false;
      disabledReason = "Incapacitated";
    } else if (rechargeSpent) {
      available = false;
      disabledReason = "Spent (Recharge " + (meta.rechargeMin >= 6 ? "6" : (meta.rechargeMin + "–6")) + ")";
    }
  }

  const categoryLabel = zone === "action"
    ? "Action"
    : (zone === "bonus"
      ? "Bonus Action"
      : (zone === "reaction"
        ? "Reaction"
        : (zone === "legendary"
          ? "Legendary Action"
          : (zone === "lair" ? "Lair Action" : "Trait"))));

  const facts = [["Category", categoryLabel]];
  if (zone === "legendary") {
    const laCost = Math.max(1, meta.cost || 1);
    facts.push(["Cost", laCost + " Legendary " + (laCost === 1 ? "Action" : "Actions")]);
  }
  if (meta.rechargeMin > 0) {
    facts.push(["Recharge", "Roll d6 at start of turn; recharges on " + (meta.rechargeMin >= 6 ? "6" : (meta.rechargeMin + "–6"))]);
  } else if (meta.usesPerDay > 0) {
    facts.push(["Uses", meta.usesPerDay + " / day"]);
  }
  if (atk) {
    if (atk.toHitLabel) facts.push(["Attack", atk.toHitLabel]);
    if (atk.reach) facts.push(["Reach", item.attack.reach]);
    if (atk.range) facts.push(["Range", item.attack.range]);
    if (atk.target) facts.push(["Target", atk.target]);
    if (atk.damageLabel) facts.push(["Hit", atk.damageLabel]);
    if (atk.critMin < 20) facts.push(["Critical Range", atk.critMin + "–20"]);
    if (atk.modifiers.length) facts.push(["Active Modifiers", atk.modifiers.join("; ")]);
  }
  if (saveReadout) facts.push(["Saving Throw", saveReadout]);
  if (meta.durationSpec && typeof formatDurationSpec === "function") {
    const dStr = formatDurationSpec(meta.durationSpec);
    if (dStr) facts.push(["Duration", dStr]);
  }
  if (meta.auraRadius || meta.targetScope) {
    const sc = meta.targetScope === "selfOrAllies"
      ? "Self or Allies"
      : (meta.targetScope === "selfAndAllies" ? "Self and Allies" : meta.targetScope);
    facts.push(["Area / Target", [sc, meta.auraRadius].filter(Boolean).join(" · ")]);
  }

  return {
    id: sbKey,
    canonicalKey,
    zone,
    title,
    summary: summaryParts.join(" · "),
    readout: {
      toHit: atk ? atk.toHitLabel : "",
      damage: atk ? atk.damageLabel : "",
      save: saveReadout
    },
    cost: costObj,
    costPills,
    available,
    disabledReason,
    spent: Boolean(rechargeSpent || (linkedPool && linkedPool.value <= 0)),
    rechargeSpent: Boolean(rechargeSpent),
    rechargeKey,
    rechargeLabel,
    resourcePoolId: linkedPool ? linkedPool.id : "",
    resourceRemaining: linkedPool ? linkedPool.value : null,
    resourceMax: linkedPool ? linkedPool.max : null,
    legendaryCost: zone === "legendary" ? Math.max(1, meta.cost || 1) : 0,
    isMultiattack: Boolean(item?.isMultiattack),
    resolutionKind: String(item?.resolutionKind || meta.actionGrant?.resolutionKind || "").trim(),
    targetScope: String(item?.targetScope || meta.actionGrant?.targetScope || "").trim(),
    standardActionId: String(item?.standardActionId || meta.actionGrant?.standardActionId || "").trim(),
    delegateTo: String(item?.delegateTo || meta.actionGrant?.delegateTo || "").trim(),
    delegateWeaponScope: String(item?.delegateWeaponScope || meta.actionGrant?.delegateWeaponScope || "").trim(),
    delegateActionName: String(item?.delegateActionName || meta.actionGrant?.delegateActionName || "").trim(),
    delegateActionNames: Array.isArray(item?.delegateActionNames) ? item.delegateActionNames.slice() : (Array.isArray(meta.actionGrant?.delegateActionNames) ? meta.actionGrant.delegateActionNames.slice() : []),
    delegatePowerFilter: item?.delegatePowerFilter || meta.actionGrant?.delegatePowerFilter || null,
    raw: item || null,
    grant: meta.actionGrant || null,
    toggleEffect: item?.toggleEffect || meta.actionGrant?.toggleEffect || null,
    capabilityCost: (item?.cost && typeof item.cost === "object" && item.cost.pool)
      ? item.cost
      : ((meta.actionGrant?.cost && typeof meta.actionGrant.cost === "object" && meta.actionGrant.cost.pool) ? meta.actionGrant.cost : null),
    targetSpec: _gmDetBuildStatblockTargetSpec(item, zone, rawName, atk, meta, rechargeKey, linkedPool),
    source: { kind: "statblock", name: evalCtx.statblock?.name || combatant.name || "Statblock" },
    details: {
      title,
      facts,
      rulesText: _gmDetInterp(item?.text || summaryParts.join(" · "), profile, session)
    }
  };
}

function _gmDetBuildGrantedActionEntry(ga, evalCtx, stateFlags = null) {
  const { profile, session } = evalCtx;
  const zone = ga.zone === "action" || ga.zone === "bonus" || ga.zone === "reaction" ? ga.zone : "trait";
  const costPills = [];
  if (ga.remaining !== null && ga.max !== null && ga.max > 0 && !ga.cost?.rechargeMin) {
    costPills.push({
      label: ga.remaining + "/" + ga.max,
      tone: ga.remaining <= 0 ? "spent" : "neutral"
    });
  }
  if (ga.cost?.pointPool && ga.cost.amount > 0) {
    const amt = ga.cost.variable ? (ga.cost.amount + "–" + ga.cost.maxAmount) : String(ga.cost.amount);
    const unit = ga.cost.pointPool === "force" ? "FP" : (ga.cost.pointPool === "tech" ? "TP" : "Focus");
    costPills.push({ label: amt + " " + unit, tone: ga.available ? "neutral" : "spent" });
  }
  if (ga.cost?.rechargeMin > 0) {
    const rLbl = "Recharge " + (ga.cost.rechargeMin >= 6 ? "6" : (ga.cost.rechargeMin + "–6"));
    const isSpent = ga.remaining === 0 && ga.max === 1;
    costPills.push({ label: isSpent ? (rLbl + " · Spent") : rLbl, tone: isSpent ? "spent" : "neutral" });
  } else if (ga.cost?.cadence && ga.cost.cadence !== "unlimited") {
    const cLbl = formatCadenceLabel(ga.cost.cadence, ga.cost.rechargeMin);
    if (cLbl) costPills.push({ label: cLbl, tone: "neutral" });
  }
  if (ga.active) {
    costPills.push({ label: "Active", tone: "gold" });
  }

  const summary = _gmDetInterp(ga.summary || "", profile, session);
  const categoryLabel = zone === "action"
    ? "Action"
    : (zone === "bonus" ? "Bonus Action" : (zone === "reaction" ? "Reaction" : "Trait / Special"));

  const facts = [["Category", categoryLabel]];
  if (ga.source?.name) facts.push(["Source", ga.source.name]);
  if (ga.cost?.cadence && ga.cost.cadence !== "unlimited") {
    const cLbl = formatCadenceLabel(ga.cost.cadence, ga.cost.rechargeMin);
    if (cLbl) facts.push(["Cadence", cLbl]);
  }
  if (ga.remaining !== null && ga.max !== null) {
    facts.push(["Uses", ga.remaining + " / " + ga.max]);
  }
  if (ga.grant?.durationSpec && typeof formatDurationSpec === "function") {
    const dStr = formatDurationSpec(ga.grant.durationSpec);
    if (dStr) facts.push(["Duration", dStr]);
  }
  if (!ga.available && ga.disabledReason) {
    facts.push(["Availability", ga.disabledReason]);
  }

  const rulesText = (() => {
    if (ga.source) {
      try {
        const res = resolveRuleElement(ga.source, profile, session);
        if (res && res.rules) return _gmDetInterp(res.rules, profile, session);
      } catch {}
    }
    return summary || ga.title;
  })();

  let available = Boolean(ga.available);
  let disabledReason = ga.disabledReason || "";
  if (stateFlags && available) {
    if (zone === "reaction" && !stateFlags.canReact) {
      available = false;
      disabledReason = stateFlags.reactionBlockedReason || "Reaction already used";
    } else if ((zone === "action" || zone === "bonus") && stateFlags.incapacitated) {
      available = false;
      disabledReason = "Incapacitated";
    }
  }

  let gaRechargeKey = "";
  let gaRechargeLabel = "";
  let gaRechargeSpent = Boolean(ga.cost?.rechargeMin > 0 && ga.remaining === 0);
  if (ga.cost?.rechargeMin > 0) {
    gaRechargeLabel = "Recharge " + (ga.cost.rechargeMin >= 6 ? "6" : (ga.cost.rechargeMin + "–6"));
    const rechList = Array.isArray(stateFlags?.rechargeAbilities) ? stateFlags.rechargeAbilities : [];
    const ck = ga.canonicalKey || _gmDetCanonKey(ga.title);
    const hit = rechList.find(ab => ab && (_gmDetCanonKey(ab.name) === ck || ab.key === ga.source?.sbKey || ab.key === ga.grant?.resourceId)) || null;
    gaRechargeKey = hit ? hit.key : (ga.source?.sbKey || ga.grant?.resourceId || ga.id);
    if (hit) gaRechargeSpent = Boolean(hit.spent);
  }
  let gaPoolId = "";
  if (!gaRechargeKey && Array.isArray(stateFlags?.pools) && stateFlags.pools.length) {
    if (ga.grant?.resourceId) {
      gaPoolId = stateFlags.pools.find(p => p.id === ga.grant.resourceId)?.id || "";
    }
    if (!gaPoolId) {
      const ck = ga.canonicalKey || _gmDetCanonKey(ga.title);
      gaPoolId = stateFlags.pools.find(p => p && p.id.startsWith("statblock:lim:") && _gmDetCanonKey(p.label) === ck)?.id || "";
    }
  }
  const gaLinkedPool = gaPoolId ? stateFlags.pools.find(p => p.id === gaPoolId) : null;

  const isSpent = Boolean(
    gaRechargeSpent ||
    (gaLinkedPool && gaLinkedPool.value <= 0) ||
    (ga.remaining !== null && ga.max !== null && ga.max > 0 && ga.remaining <= 0 && !ga.active)
  );

  return {
    id: ga.id,
    canonicalKey: ga.canonicalKey || _gmDetCanonKey(ga.title),
    zone,
    title: ga.title,
    summary,
    readout: { toHit: "", damage: "", save: "" },
    cost: ga.cost || null,
    costPills,
    available,
    disabledReason,
    spent: isSpent,
    rechargeSpent: gaRechargeSpent,
    rechargeKey: gaRechargeKey,
    rechargeLabel: gaRechargeLabel,
    resourcePoolId: gaPoolId,
    resourceRemaining: gaLinkedPool ? gaLinkedPool.value : ga.remaining,
    resourceMax: gaLinkedPool ? gaLinkedPool.max : ga.max,
    active: Boolean(ga.active),
    resolutionKind: String(ga.grant?.resolutionKind || ga.resolutionKind || "").trim(),
    targetScope: String(ga.grant?.targetScope || ga.targetScope || "").trim(),
    standardActionId: String(ga.grant?.standardActionId || ga.standardActionId || "").trim(),
    delegateTo: String(ga.grant?.delegateTo || ga.delegateTo || "").trim(),
    delegateWeaponScope: String(ga.grant?.delegateWeaponScope || ga.delegateWeaponScope || "").trim(),
    delegateActionName: String(ga.grant?.delegateActionName || ga.delegateActionName || "").trim(),
    delegateActionNames: Array.isArray(ga.grant?.delegateActionNames) ? ga.grant.delegateActionNames.slice() : [],
    delegatePowerFilter: ga.grant?.delegatePowerFilter || null,
    turnCondition: ga.turnCondition || ga.grant?.turnCondition || null,
    routedBonusToWeaponModal: Boolean(ga.routedBonusToWeaponModal),
    routedBonusUnlocked: Boolean(ga._dynamicallyUnlockedFollowUp),
    grant: ga.grant || null,
    legendaryCost: 0,
    source: ga.source || null,
    details: {
      title: ga.title,
      facts,
      rulesText
    }
  };
}

function _gmDetBuildPcWeaponEntries(evalCtx, stateFlags) {
  const { profile, session } = evalCtx;
  if (!profile || !session || profile.isStatblock) return [];
  const items = Array.isArray(session.equipped)
    ? session.equipped
    : (Array.isArray(session.equipment) ? session.equipment : []);
  const raging = Boolean(session.rage);
  const out = [];
  const equippedWeaponRecords = [];
  let idx = 0;

  for (const item of items) {
    if (!item || !item.equipped) continue;
    let ws = null;
    try {
      ws = weaponStats(profile, item, raging, session);
    } catch {}
    if (!ws || ws.isWeapon === false) continue;
    const wName = String(item.name || ws.name || "Weapon").replace(/\s*\*+\s*$/, "").trim() || "Weapon";
    equippedWeaponRecords.push({ item, ws, wName });
    const id = "pc:weapon:" + _gmDetSlug(wName) + ":" + idx;
    idx += 1;

    const rawToHit = ws.toHit !== undefined ? ws.toHit : ws.attack;
    const toHitDisp = ws.toHitDisplay
      ? ws.toHitDisplay
      : (Number.isFinite(Number(rawToHit))
        ? (formatToHitDisplay(Math.trunc(Number(rawToHit)), ws.attackBonusDice))
        : "");
    const toHitLabel = toHitDisp ? (toHitDisp + " to hit") : "";
    const damageLabel = ws.damage || (String(damageNotation(ws) || "").trim());
    const propList = Array.isArray(ws.effectiveProperties)
      ? ws.effectiveProperties
      : (Array.isArray(ws.properties) ? ws.properties : []);
    const notesText = Array.isArray(ws.notes)
      ? ws.notes.filter(Boolean).join("; ")
      : String(ws.notes || "").trim();
    const parts = [];
    if (toHitLabel) parts.push(toHitLabel);
    if (ws.range) parts.push(ws.range);
    if (damageLabel) parts.push(damageLabel);
    if (Number.isFinite(ws.critMin) && ws.critMin < 20) parts.push("Crit " + ws.critMin + "–20");

    const facts = [["Category", "Weapon Attack"]];
    if (toHitLabel) facts.push(["Attack", toHitLabel]);
    if (damageLabel) facts.push(["Damage", damageLabel]);
    if (ws.range) facts.push(["Range / Reach", ws.range]);
    if (propList.length) {
      const srOv = ws.propertyOverrides?.strengthReq;
      let propText = propList.join(", ");
      if (srOv && (srOv.base !== undefined || srOv.effective !== undefined)) {
        const effStr = srOv.effective === null ? "ignored" : String(srOv.effective);
        const srcStr = srOv.sourceName ? (" (" + srOv.sourceName + ")") : "";
        propText += " · Strength requirement: " + srOv.base + " → " + effStr + srcStr;
      }
      facts.push(["Properties", propText]);
    }

    out.push({
      id,
      kind: "weapon",
      canonicalKey: _gmDetCanonKey(wName),
      zone: "action",
      title: wName,
      summary: parts.join(" · "),
      readout: { toHit: toHitLabel, damage: damageLabel, save: "" },
      cost: null,
      costPills: [],
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : "",
      spent: false,
      rechargeSpent: false,
      legendaryCost: 0,
      targetSpec: _gmDetBuildPcWeaponTargetSpec(wName, ws, item, { zone: "action", weaponName: wName }),
      source: { kind: "equipment", name: wName },
      details: {
        title: wName,
        facts,
        rulesText: _gmDetInterp(item.notes || notesText || parts.join(" · "), profile, session)
      }
    });
  }

  // Pass 8.F5b: Active conjured / temporary weapons via resolveConjuredWeapons()
  if (typeof resolveConjuredWeapons === "function") {
    const conjuredList = resolveConjuredWeapons(profile, session, raging);
    for (const cw of conjuredList) {
      const ws = cw?.stats;
      const item = cw?.item;
      if (!ws || !item) continue;
      const wName = String(cw.name || ws.name || "Conjured Weapon").trim() || "Conjured Weapon";
      equippedWeaponRecords.push({ item, ws, wName, conjured: true, source: cw.source || null });
      const id = "pc:weapon:conjured:" + _gmDetSlug(wName) + ":" + idx;
      idx += 1;

      const rawToHit = ws.toHit !== undefined ? ws.toHit : ws.attack;
      const toHitDisp = ws.toHitDisplay
        ? ws.toHitDisplay
        : (Number.isFinite(Number(rawToHit))
          ? (typeof formatToHitDisplay === "function" ? formatToHitDisplay(Math.trunc(Number(rawToHit)), ws.attackBonusDice) : _gmDetSigned(Math.trunc(Number(rawToHit))))
          : "");
      const toHitLabel = toHitDisp ? (toHitDisp + " to hit") : "";
      const damageLabel = ws.damage || (typeof damageNotation === "function" ? String(damageNotation(ws) || "").trim() : "");
      const propList = Array.isArray(ws.effectiveProperties)
        ? ws.effectiveProperties
        : (Array.isArray(ws.properties) ? ws.properties : []);
      const notesText = Array.isArray(ws.notes)
        ? ws.notes.filter(Boolean).join("; ")
        : String(ws.notes || "").trim();
      const parts = [];
      if (toHitLabel) parts.push(toHitLabel);
      if (ws.range) parts.push(ws.range);
      if (damageLabel) parts.push(damageLabel);
      if (Number.isFinite(ws.critMin) && ws.critMin < 20) parts.push("Crit " + ws.critMin + "–20");

      const facts = [["Category", "Conjured Weapon Attack"]];
      if (cw.sourceName) facts.push(["Source", cw.sourceName]);
      if (toHitLabel) facts.push(["Attack", toHitLabel]);
      if (damageLabel) facts.push(["Damage", damageLabel]);
      if (ws.range) facts.push(["Range / Reach", ws.range]);
      if (propList.length) {
        const srOv = ws.propertyOverrides?.strengthReq;
        let propText = propList.join(", ");
        if (srOv && (srOv.base !== undefined || srOv.effective !== undefined)) {
          const effStr = srOv.effective === null ? "ignored" : String(srOv.effective);
          const srcStr = srOv.sourceName ? (" (" + srOv.sourceName + ")") : "";
          propText += " · Strength requirement: " + srOv.base + " → " + effStr + srcStr;
        }
        facts.push(["Properties", propText]);
      }

      out.push({
        id,
        kind: "weapon",
        canonicalKey: _gmDetCanonKey(wName),
        zone: "action",
        title: wName,
        summary: parts.join(" · "),
        readout: { toHit: toHitLabel, damage: damageLabel, save: "" },
        cost: null,
        costPills: [],
        available: !stateFlags.incapacitated,
        disabledReason: stateFlags.incapacitated ? "Incapacitated" : "",
        spent: false,
        rechargeSpent: false,
        legendaryCost: 0,
        targetSpec: _gmDetBuildPcWeaponTargetSpec(wName, ws, item, { zone: "action", weaponName: wName, itemId: cw.id }),
        source: cw.source || { kind: "weapon", name: wName },
        details: {
          title: wName,
          facts,
          rulesText: _gmDetInterp(notesText || parts.join(" · "), profile, session)
        }
      });
    }
  }

  // Pass 7.20d: Unarmed Strike basic attack entry (Action / Attack gate)
  let unarmedWs = null;
  try {
    unarmedWs = weaponStats(profile, "unarmed", raging, session);
  } catch {}
  if (unarmedWs) {
    const rawUHit = unarmedWs.toHit !== undefined ? unarmedWs.toHit : unarmedWs.attack;
    const uHitDisp = unarmedWs.toHitDisplay
      ? unarmedWs.toHitDisplay
      : (Number.isFinite(Number(rawUHit))
        ? (formatToHitDisplay(Math.trunc(Number(rawUHit)), unarmedWs.attackBonusDice))
        : "");
    const uToHit = uHitDisp ? (uHitDisp + " to hit") : "";
    const uDmg = String(damageNotation(unarmedWs) || "").trim();
    out.push({
      id: "pc:weapon:unarmed",
      kind: "weapon",
      canonicalKey: _gmDetCanonKey("Unarmed strike"),
      zone: "action",
      title: "Unarmed strike",
      summary: [uToHit, uDmg].filter(Boolean).join(" · "),
      readout: { toHit: uToHit, damage: uDmg, save: "" },
      cost: null,
      costPills: [],
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : "",
      spent: false,
      rechargeSpent: false,
      legendaryCost: 0,
      targetSpec: _gmDetBuildPcWeaponTargetSpec("Unarmed strike", unarmedWs, "unarmed", { zone: "action", weaponName: "unarmed" }),
      source: { kind: "weapon", name: "Unarmed strike" },
      details: {
        title: "Unarmed strike",
        facts: [["Category", "Weapon Attack"], ...(uToHit ? [["Attack", uToHit]] : []), ...(uDmg ? [["Damage", uDmg]] : [])],
        rulesText: "Melee weapon attack dealing kinetic damage equal to 1 + Strength modifier (or Martial Arts / natural weapon die if higher)."
      }
    });
  }

  // Pass 7.20d: Off-Hand (TWF) & Double-Weapon (DWF) Bonus Attack entries (Bonus Action)
  const armor = evalCtx.armor || (typeof armorStats === "function" ? armorStats(profile, session) : null);
  const traits = typeof characterTraits === "function" ? characterTraits(profile, session) : {};
  const cEffOff = typeof resolveCombatEffects === "function" ? resolveCombatEffects(profile, session) : null;
  const effDwfIgnoreLight = Boolean(traits.dwfIgnoreLight || cEffOff?.weaponRules?.some(wr => wr.kind === "dwfIgnoreLight" || wr.params?.dwfIgnoreLight));
  const blockingPhysicalShield = Boolean(
    armor?.shield && !armor.shieldAnchored && (typeof shieldOccupiesHand === "function" ? shieldOccupiesHand(armor.shield) : true)
  );
  const twfCandidates = equippedWeaponRecords.filter(r => !r.ws.doubleProp && (r.ws.light || (traits.twfIgnoreLight && !r.ws.twoHanded)));
  const totalTwfCount = twfCandidates.reduce((n, r) => n + Math.max(1, r.item.detached ? 2 : (r.item.quantity || 1)), 0);
  let offIdx = 0;
  for (const rec of equippedWeaponRecords) {
    const { item, ws, wName } = rec;
    const isDouble = Boolean(ws.doubleProp);
    const eligible = isDouble
      ? (!blockingPhysicalShield && (ws.useTwoHands || ws.twoHanded) && (ws.light || effDwfIgnoreLight))
      : (!blockingPhysicalShield && totalTwfCount >= 2 && (ws.light || (traits.twfIgnoreLight && !ws.twoHanded)));
    if (!eligible) continue;
    const offhandMode = isDouble ? "dwf" : "twf";
    const labelSuffix = isDouble ? " · double-weapon" : " · off-hand";
    const offTitle = wName + labelSuffix;
    const offStats = Object.assign({}, ws);
    if (isDouble) {
      if (ws.doubleProp.dice) {
        offStats.dice = ws.doubleProp.dice;
        offStats.die = ws.doubleProp.die;
        if (ws.doubleProp.type && !ws.weaponProperties?.conversion) offStats.type = ws.doubleProp.type;
      }
      const effDwfAddToHit = Boolean(traits.dwfAddAbilityModToHit || cEffOff?.attackDamageMods?.some(am => am.scope === "dwf" && am.addAbilityModToHit));
      if (!effDwfAddToHit && (ws.abilityMod || 0) > 0 && Number.isFinite(Number(ws.toHit))) {
        offStats.toHit = ws.toHit - ws.abilityMod;
      }
    } else {
      const effTwfAddDmg = Boolean(traits.twfAddAbilityMod || cEffOff?.attackDamageMods?.some(am => am.scope === "twf" && am.addAbilityMod));
      if (!effTwfAddDmg && (ws.abilityMod || 0) > 0) {
        offStats.bonus = (ws.bonus || 0) - ws.abilityMod;
      }
    }
    const rawOffHit = offStats.toHit !== undefined ? offStats.toHit : offStats.attack;
    const offHitDisp = Number.isFinite(Number(rawOffHit))
      ? (formatToHitDisplay(Math.trunc(Number(rawOffHit)), offStats.attackBonusDice))
      : "";
    const offToHit = offHitDisp ? (offHitDisp + " to hit") : "";
    const offDmg = String(damageNotation(offStats) || "").trim();
    const offInfo = resolveActionEconomyInfo(profile, session);
    const offScopes = Array.isArray(offInfo?.offhandExtraAttackScopes) ? offInfo.offhandExtraAttackScopes : [];
    const offMax = (!offScopes.length || offScopes.includes(offhandMode))
      ? Math.max(1, Number(offInfo?.offhandAttacksPerBonusAction) || 1)
      : 1;
    const offSources = (Array.isArray(offInfo?.offhandExtraAttackSources) ? offInfo.offhandExtraAttackSources : [])
      .filter(s => s && (!Array.isArray(s.scopes) || !s.scopes.length || s.scopes.includes(offhandMode)))
      .map(s => String(s.featureName || "").trim())
      .filter(Boolean);
    const offPills = offMax > 1 ? [{ label: offMax + " attacks", kind: "info" }] : [];
    out.push({
      id: "pc:weapon:offhand:" + _gmDetSlug(wName) + ":" + offIdx++,
      kind: "weapon",
      canonicalKey: _gmDetCanonKey(offTitle),
      zone: "bonus",
      title: offTitle,
      summary: [offToHit, offDmg].filter(Boolean).join(" · "),
      readout: { toHit: offToHit, damage: offDmg, save: "" },
      cost: null,
      costPills: offPills,
      available: !stateFlags.incapacitated,
      disabledReason: stateFlags.incapacitated ? "Incapacitated" : "",
      spent: false,
      rechargeSpent: false,
      legendaryCost: 0,
      targetSpec: _gmDetBuildPcWeaponTargetSpec(offTitle, offStats, item, { zone: "bonus", weaponName: wName, offhandMode }),
      source: { kind: "equipment", name: wName },
      details: {
        title: offTitle,
        facts: [
          ["Category", isDouble ? "Double-Weapon Bonus Attack" : "Off-Hand Bonus Attack"],
          ...(offMax > 1 ? [["Bonus Attacks", offMax + " attacks" + (offSources.length ? (" (" + offSources.join(", ") + ")") : "")]] : []),
          ...(offToHit ? [["Attack", offToHit]] : []),
          ...(offDmg ? [["Damage", offDmg]] : [])
        ],
        rulesText: isDouble ? "Double-Weapon Fighting bonus action attack." : "Two-Weapon Fighting bonus action attack."
      }
    });
  }

  // Pass 7.20d / M8p.33e: Opportunity Attack entries (all melee weapons, natural weapon/unarmed, and eligible ranged/blaster OAs)
  const ctAllOa = (profile && typeof resolveDefenseEffects === "function" ? resolveDefenseEffects(profile, session)?.combatTraits : null) || [];
  const rangedOaTraits = ctAllOa.filter(ct => ct?.kind === "allowRangedOpportunityAttack");
  const ignDisTraits = ctAllOa.filter(ct => ct?.kind === "ignoreDisengageOpportunityAttack");
  const disNote = ignDisTraits.length
    ? (ignDisTraits.some(ct => !ct.conditional) ? " · Ignores Disengage" : " · Ignores Disengage (conditional)")
    : "";
  const oaDisabled = Boolean(stateFlags.incapacitated || stateFlags.shocked);
  const oaDisabledReason = stateFlags.shocked ? "Shocked" : (stateFlags.incapacitated ? "Incapacitated" : "");
  let oaEmitIdx = 0;
  const _pushOaEntry = (oaWepLabel, oaItem, oaWs, oaWepName, extraMeta = "", oaOpts = null) => {
    if (!oaWs) return;
    const rawOaHit = oaWs.toHit !== undefined ? oaWs.toHit : oaWs.attack;
    const oaHitDisp = oaWs.toHitDisplay
      ? oaWs.toHitDisplay
      : (Number.isFinite(Number(rawOaHit))
        ? (formatToHitDisplay(Math.trunc(Number(rawOaHit)), oaWs.attackBonusDice))
        : "");
    const oaToHit = oaHitDisp ? (oaHitDisp + " to hit") : "";
    const oaDmg = String(damageNotation(oaWs) || "").trim();
    const disSrc = String(oaOpts?.disadvantageSource || "").trim();
    const oaEntryId = oaEmitIdx === 0 ? "pc:weapon:opportunity" : ("pc:weapon:opportunity:" + oaEmitIdx);
    oaEmitIdx += 1;
    const oaFacts = [["Timing", "1 Reaction"], ["Weapon", oaWepLabel]];
    if (oaToHit) oaFacts.push(["Attack", oaToHit]);
    if (oaDmg) oaFacts.push(["Damage", oaDmg]);
    if (ignDisTraits.length) oaFacts.push(["Disengage", ignDisTraits.some(ct => !ct.conditional) ? "Ignores Disengage" : "Ignores Disengage (conditional)"]);
    if (disSrc) oaFacts.push(["Roll Mode", "Disadvantage (" + disSrc + ")"]);
    out.push({
      id: oaEntryId,
      kind: "weapon",
      canonicalKey: _gmDetCanonKey("Opportunity attack"),
      zone: "reaction",
      title: "Opportunity attack",
      summary: [oaWepLabel, oaToHit, oaDmg].filter(Boolean).join(" · ") + extraMeta + disNote,
      readout: { toHit: oaToHit, damage: oaDmg, save: "" },
      cost: null,
      costPills: [],
      available: !oaDisabled,
      disabledReason: oaDisabledReason,
      spent: false,
      rechargeSpent: false,
      legendaryCost: 0,
      targetSpec: _gmDetBuildPcWeaponTargetSpec("Opportunity attack", oaWs, oaItem, {
        zone: "reaction",
        weaponName: oaWepName,
        isOpportunityAttack: true,
        ...(disSrc ? { extraDisadvantageSource: disSrc } : {})
      }),
      source: { kind: "weapon", name: "Opportunity attack" },
      details: {
        title: "Opportunity attack",
        facts: oaFacts,
        rulesText: "Use your reaction to make one attack against a provoking hostile creature leaving your reach."
      }
    });
  };
  const meleeRecs = equippedWeaponRecords.filter(r => Boolean(r.ws?.melee));
  for (const mRec of meleeRecs) {
    _pushOaEntry(mRec.wName, mRec.item, mRec.ws, mRec.wName);
  }
  if (!meleeRecs.length || Boolean(unarmedWs?.naturalWeaponName)) {
    const natLabel = unarmedWs?.naturalWeaponName || "Unarmed strike";
    _pushOaEntry(natLabel, "unarmed", unarmedWs, "unarmed");
  }
  if (rangedOaTraits.length) {
    const meleeItemSet = new Set(meleeRecs.map(r => r.item));
    const seenRanged = new Set();
    for (const rRec of equippedWeaponRecords) {
      if (!rRec || !rRec.ws || rRec.ws.melee || meleeItemSet.has(rRec.item)) continue;
      const rk = String(rRec.item?.id || rRec.wName || "");
      if (rk && seenRanged.has(rk)) continue;
      const hits = rangedOaTraits.filter(ct => {
        const wg = _gmDetCanonKey(ct.weaponGroup || "");
        return !wg
          ? Boolean(rRec.ws.ranged || rRec.ws.isBlaster)
          : (wg === "blaster"
            ? Boolean(rRec.ws.isBlaster)
            : _gmDetCanonKey(rRec.ws.weaponGroup || rRec.item?.weaponGroup || "") === wg);
      });
      if (!hits.length) continue;
      if (rk) seenRanged.add(rk);
      const tags = Array.from(new Set(hits.map(ct => [
        String(ct.range || "").replace(/<=/g, "≤").replace(/>=/g, "≥"),
        ct.requiresMarkedTarget ? "marked target" : "",
        ct.disadvantage ? "disadvantage" : ""
      ].filter(Boolean).join(", ")).filter(Boolean)));
      const rangedDisSrc = hits.every(ct => ct.disadvantage)
        ? (hits.map(ct => ct.sourceName || (typeof ct.source === "string" ? ct.source : ct.source?.name) || "").find(Boolean) || "Ranged opportunity attack")
        : "";
      _pushOaEntry(
        rRec.wName,
        rRec.item,
        rRec.ws,
        rRec.wName,
        tags.length ? (" · " + tags.join(" / ")) : "",
        rangedDisSrc ? { disadvantageSource: rangedDisSrc } : null
      );
    }
  }

  return out;
}

function _gmDetBuildPcConsumableEntries(evalCtx, stateFlags) {
  const { profile, session } = evalCtx;
  if (!profile || !session || profile.isStatblock || typeof consumableSpec !== "function" || typeof itemRule !== "function") return [];
  const items = Array.isArray(session.equipped) ? session.equipped : [];
  const out = [];
  let idx = 0;
  for (const item of items) {
    if (!item || item.stored) continue;
    const rule = itemRule(item.name, item);
    const spec = consumableSpec(rule);
    if (!spec || spec.combat !== "action") continue;
    const zone = typeof resolveGmConsumableZone === "function"
      ? resolveGmConsumableZone(profile, session, item, spec)
      : "action";
    const isExplosiveOrArea = Boolean(spec.explosive || rule?.category === "Explosive" || spec.areaAmmo);
    const title = (spec.verb ? (spec.verb + " ") : "") + String(item.name || "Consumable");
    const id = "pc:consumable:" + _gmDetSlug(item.name || "item") + ":" + idx;
    idx += 1;
    out.push({
      id,
      canonicalKey: _gmDetCanonKey(title),
      kind: "consumable",
      consumableItemId: String(item.id || ""),
      consumableName: String(item.name || ""),
      consumableSpec: spec,
      isExplosiveOrArea,
      zone,
      title,
      summary: spec.note || "",
      readout: { toHit: "", damage: spec.explosive?.damage || spec.areaAmmo?.damage || "", save: "" },
      cost: null,
      costPills: [],
      available: zone === "reaction" ? Boolean(stateFlags.canReact) : !stateFlags.incapacitated,
      disabledReason: zone === "reaction" ? (stateFlags.reactionBlockedReason || "") : (stateFlags.incapacitated ? "Incapacitated" : ""),
      spent: false,
      rechargeSpent: false,
      legendaryCost: 0,
      targetSpec: isExplosiveOrArea
        ? { kind: "consumable", sourceKind: "consumable", consumableItemId: String(item.id || ""), name: title, zone }
        : null,
      source: { kind: "equipment", name: item.name },
      details: {
        title: item.name,
        facts: [["Category", "Consumable"], ["Timing", zone]],
        rulesText: rule?.description || spec.note || ""
      }
    });
  }
  return out;
}

/* ---------- Pure Solo Combatant Turn View Model Builder ---------- */

function _isGmRoutedBonusGrantUnlocked(ga, profile, session) {
  if (!ga || ga.zone !== "bonus" || !ga.routedBonusToWeaponModal) return false;
  const tc = ga.turnCondition || ga.grant?.turnCondition || null;
  if (!tc) return false;
  const gmTurn = session?._gmActiveTurn || null;
  if (!gmTurn || gmTurn.active !== true || gmTurn.isOnTurn !== true) return false;
  const econ = gmTurn.econ || null;
  if (!econ || !econ.canBonus) return false;
  const te = gmTurn.turnEconomy || null;
  const keys = [ga.id, ga.canonicalKey, ga.name].filter(Boolean).map(k => String(k).trim());
  if (te?.freeInterruptsUsedTurn && keys.some(k => Boolean(te.freeInterruptsUsedTurn[k]))) return false;
  if (typeof evaluateTurnCondition !== "function" || typeof normalizeTurnCondition !== "function") return false;
  const res = evaluateTurnCondition(tc, econ, { profile, session, turnEconomy: te });
  return Boolean(res && res.met);
}

function _gmBuildPlaySurfaceSessionWithTurn(session, combatant, encounter, econ = null) {
  if (!session || typeof session !== "object" || !encounter || encounter.started !== true || !combatant) {
    return session;
  }
  let isOnTurn = true;
  if (encounter.activeTurnKey && typeof getGmTurnCombatants === "function") {
    const activeTurnMembers = getGmTurnCombatants(encounter, encounter.activeTurnKey, { activeOnly: true });
    isOnTurn = activeTurnMembers.some(c => c && c.id === combatant.id);
  }
  const resolvedEcon = econ || (typeof resolveGmTurnActionEconomy === "function" ? resolveGmTurnActionEconomy(combatant, null, { encounter }) : null);
  const proxy = Object.create(session);
  proxy._gmActiveTurn = {
    active: true,
    isOnTurn,
    combatantId: combatant.id,
    turnEconomy: combatant.turnEconomy || null,
    econ: resolvedEcon
  };
  return proxy;
}

function buildGmSoloTurnModel(combatant, encounter = null, ctx = null) {
  if (!combatant || typeof combatant !== "object") return null;

  const evalCtx = typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(combatant)
    : { profile: combatant.profile || null, session: combatant.session || null, armor: null, statblock: combatant.customStatblock || null };

  const { profile, session, statblock } = evalCtx;
  const liveActor = typeof resolveCombatantActor === "function" ? resolveCombatantActor(combatant) : null;
  const liveSess = liveActor?.session && typeof liveActor.session === "object" ? liveActor.session : session;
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

  const conds = typeof getCombatantLiveConditions === "function"
    ? getCombatantLiveConditions(combatant).slice()
    : (Array.isArray(combatant.conditions) ? combatant.conditions.slice() : []);
  const condNamesLow = new Set(conds.map(c => String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase()).filter(Boolean));
  const incapacitated = condNamesLow.has("incapacitated") || condNamesLow.has("paralyzed") || condNamesLow.has("petrified") || condNamesLow.has("stunned") || condNamesLow.has("unconscious") || Boolean(combatant.defeated);
  const noReactSet = typeof GM_NO_REACTION_CONDITIONS !== "undefined" && GM_NO_REACTION_CONDITIONS
    ? GM_NO_REACTION_CONDITIONS
    : new Set(["incapacitated", "paralyzed", "petrified", "shocked", "stunned", "unconscious"]);
  let blockingCond = "";
  for (const c of conds) {
    const nm = String(typeof c === "string" ? c : (c?.name || "")).trim();
    if (nm && noReactSet.has(nm.toLowerCase())) {
      blockingCond = nm;
      break;
    }
  }
  const liveReactionUsed = typeof getCombatantLiveReactionUsed === "function"
    ? getCombatantLiveReactionUsed(combatant)
    : Boolean(liveSess?.reactionUsed ?? combatant.reactionUsed);
  const canReactNow = typeof canGmCombatantReact === "function"
    ? canGmCombatantReact(combatant)
    : (!combatant.defeated && !combatant.staged && !liveReactionUsed && !blockingCond);
  const reactionState = blockingCond ? "blocked" : (liveReactionUsed ? "used" : (canReactNow ? "ready" : "blocked"));
  const reactionBlockedReason = blockingCond
    ? ("Reactions blocked while " + blockingCond)
    : (combatant.defeated ? "Defeated" : "");

  const liveLeg = getCombatantLiveLegendaryActions(combatant);
  const legendaryMax = liveLeg.max;
  const legendaryRemaining = liveLeg.remaining;

  const resData = typeof resolveGmCombatantResources === "function"
    ? resolveGmCombatantResources(combatant, evalCtx)
    : { pools: [], rechargeAbilities: [] };

  const stateFlags = {
    incapacitated,
    canReact: canReactNow,
    reactionBlockedReason,
    legendaryMax,
    legendaryRemaining,
    pools: resData.pools || [],
    rechargeAbilities: resData.rechargeAbilities || []
  };

  const saves = typeof resolveGmOverviewSaves === "function"
    ? resolveGmOverviewSaves(combatant, evalCtx)
    : [];
  const defInfo = typeof resolveGmOverviewDefenseFlags === "function"
    ? resolveGmOverviewDefenseFlags(combatant, evalCtx)
    : { flags: [], rawProfile: null };

  const speedText = _gmDetFormatSpeed(evalCtx);
  const sensesList = Array.isArray(defInfo.rawProfile?.senses) && defInfo.rawProfile.senses.length
    ? defInfo.rawProfile.senses
    : (Array.isArray(statblock?.senses) ? statblock.senses : (typeof statblock?.senses === "string" && statblock.senses.trim() ? [statblock.senses.trim()] : []));
  const castingReadouts = _gmDetFormatCastingReadouts(evalCtx);

  let subtitleParts = [];
  if (statblock) {
    if (statblock.cr !== undefined && statblock.cr !== null && String(statblock.cr).trim() !== "") {
      subtitleParts.push("CR " + statblock.cr);
    }
    const typeBits = [statblock.size, statblock.creatureType].filter(Boolean).join(" ");
    if (typeBits) subtitleParts.push(typeBits);
  } else if (combatant.kind === "linked-pc" && profile) {
    const lvl = Number(profile.level) || 1;
    subtitleParts.push("Level " + lvl + (profile.species ? (" " + profile.species) : ""));
    if (profile.className) subtitleParts.push(profile.className);
  } else {
    subtitleParts.push(_gmDetKindLabel(combatant.kind));
  }

  // Assemble Action Economy buckets deduplicated by stable ID & canonical key
  const buckets = {
    action: [],
    bonus: [],
    reaction: [],
    traits: [],
    legendary: [],
    lair: []
  };
  const seenIds = new Set();
  const seenZoneKeys = {
    action: new Set(),
    bonus: new Set(),
    reaction: new Set(),
    traits: new Set(),
    legendary: new Set(),
    lair: new Set()
  };

  const pushUnique = (bucketKey, entry) => {
    if (!entry || !entry.id) return;
    if (seenIds.has(entry.id)) return;
    const ck = entry.canonicalKey || _gmDetCanonKey(entry.title);
    if (ck && seenZoneKeys[bucketKey].has(ck)) return;
    seenIds.add(entry.id);
    if (ck) seenZoneKeys[bucketKey].add(ck);
    buckets[bucketKey].push(entry);
  };

  // 1. Linked PC weapons (Action, Bonus Off-Hand/DWF, Reaction OA) & carried combat consumables (Pass 7.17z.4 / 7.20d)
  for (const wEntry of _gmDetBuildPcWeaponEntries(evalCtx, stateFlags)) {
    const bKey = (wEntry.zone === "bonus" || wEntry.zone === "reaction") ? wEntry.zone : "action";
    pushUnique(bKey, wEntry);
  }
  for (const cEntry of _gmDetBuildPcConsumableEntries(evalCtx, stateFlags)) {
    const bKey = (cEntry.zone === "bonus" || cEntry.zone === "reaction") ? cEntry.zone : "action";
    pushUnique(bKey, cEntry);
  }

  // Compute combat effects once per actor model (reused across all attack readouts)
  let cachedCombatEffects = null;
  if (profile) {
    try {
      cachedCombatEffects = resolveCombatEffects(profile, session);
    } catch {
      cachedCombatEffects = null;
    }
  }

  // 2. Statblock structured arrays (Actions, Bonus Actions, Reactions, Legendary, Lair)
  if (statblock && typeof statblock === "object") {
    (Array.isArray(statblock.actions) ? statblock.actions : []).forEach((it, idx) => {
      pushUnique("action", _gmDetBuildStatblockActionEntry(it, "action", "sb:action", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
    (Array.isArray(statblock.bonusActions) ? statblock.bonusActions : []).forEach((it, idx) => {
      pushUnique("bonus", _gmDetBuildStatblockActionEntry(it, "bonus", "sb:bonus", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
    (Array.isArray(statblock.reactions) ? statblock.reactions : []).forEach((it, idx) => {
      pushUnique("reaction", _gmDetBuildStatblockActionEntry(it, "reaction", "sb:reaction", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
    const legList = Array.isArray(statblock.legendary?.actions)
      ? statblock.legendary.actions
      : (Array.isArray(statblock.legendaryActions) ? statblock.legendaryActions : []);
    legList.forEach((it, idx) => {
      pushUnique("legendary", _gmDetBuildStatblockActionEntry(it, "legendary", "sb:legendary", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
    const lairList = Array.isArray(statblock.lair?.actions)
      ? statblock.lair.actions
      : (Array.isArray(statblock.lairActions) ? statblock.lairActions : []);
    lairList.forEach((it, idx) => {
      pushUnique("lair", _gmDetBuildStatblockActionEntry(it, "lair", "sb:lair", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
  }

  // 3. Shared pure resolveGrantedActions(profile, session) (M7c.0l)
  const grantedZoneRoutedKeys = new Set();
  if (profile && session) {
    let granted = [];
    try {
      granted = resolveGrantedActions(profile, session) || [];
    } catch {
      granted = [];
    }
    const showRoutedModalReactions = typeof getShowRoutedModalReactions === "function"
      ? Boolean(getShowRoutedModalReactions())
      : Boolean(typeof app === "object" && app && app.showRoutedModalReactions);
    const showRoutedModalBonusActions = typeof getShowRoutedModalBonusActions === "function"
      ? Boolean(getShowRoutedModalBonusActions())
      : Boolean(typeof app === "object" && app && app.showRoutedModalBonusActions);
    const showRoutedRidersInFreeAction = typeof getShowRoutedRidersInFreeAction === "function"
      ? Boolean(getShowRoutedRidersInFreeAction())
      : Boolean(typeof app === "object" && app && app.showRoutedRidersInFreeAction);
    for (const ga of granted) {
      if (!ga || !ga.id) continue;
      const entry = _gmDetBuildGrantedActionEntry(ga, evalCtx, stateFlags);
      const targetBucket = entry.zone === "action"
        ? "action"
        : (entry.zone === "bonus" ? "bonus" : (entry.zone === "reaction" ? "reaction" : "traits"));
      if (targetBucket !== "traits" && entry.canonicalKey) {
        grantedZoneRoutedKeys.add(entry.canonicalKey);
      }
      if (ga.routedReactionToSaveModal && !showRoutedModalReactions) continue;
      if (targetBucket === "traits" && ga.routedToDamageModal && !showRoutedRidersInFreeAction && ga.damageRider?.hideInFreeAction !== false) continue;
      if (ga.routedBonusToWeaponModal && !showRoutedModalBonusActions) {
        const proxySess = _gmBuildPlaySurfaceSessionWithTurn(session, combatant, encounter, null);
        if (!_isGmRoutedBonusGrantUnlocked(ga, profile, proxySess)) continue;
        entry.routedBonusUnlocked = true;
      }
      pushUnique(targetBucket, entry);
    }
  }

  // 3b. Force & Tech Power Casting triggers (Pass 7.14; hydrated via ensureEncounterCatalogs in Pass M7p.40d)
  if (encounter && typeof _gmHydrateActiveEncounterCatalogs === "function") {
    _gmHydrateActiveEncounterCatalogs(encounter);
  } else if (encounter && typeof ensureEncounterCatalogs === "function") {
    ensureEncounterCatalogs(encounter).then(loaded => {
      if (loaded && typeof renderGmWorkspace === "function") renderGmWorkspace();
    }).catch(() => {});
  }
  const castBuckets = _gmDetBuildCastingTriggerEntries(combatant, evalCtx, stateFlags);
  for (const bk of ["action", "bonus", "reaction", "traits"]) {
    for (const cEntry of (castBuckets[bk] || [])) {
      pushUnique(bk, cEntry);
    }
  }

  // 4. Statblock Traits (excluding traits already routed to Action/Bonus/Reaction or 100% surfaced in Defenses)
  if (statblock && Array.isArray(statblock.traits)) {
    statblock.traits.forEach((tr, idx) => {
      if (!tr || !tr.name) return;
      const ck = _gmDetCanonKey(tr.name);
      if (ck && grantedZoneRoutedKeys.has(ck)) return;
      if (_gmDetIsPassiveTraitSurfacedElsewhere(tr)) return;
      pushUnique("traits", _gmDetBuildStatblockActionEntry(tr, "trait", "sb:trait", idx, combatant, evalCtx, stateFlags, cachedCombatEffects));
    });
  }

  const liveConc = typeof getCombatantLiveConcentration === "function"
    ? getCombatantLiveConcentration(combatant)
    : String(liveSess?.concentration || combatant.concentration || "").trim();
  const concNorm = _gmDetCanonKey(liveConc);
  const linked = (encounter && typeof resolveGmCombatantLinkedEffects === "function")
    ? resolveGmCombatantLinkedEffects(encounter, combatant.id)
    : { ownedEffects: [], incomingEffects: [], emittedAuras: [], affectingAuras: [] };
  const liveEffectsRaw = typeof getCombatantLiveEffects === "function"
    ? getCombatantLiveEffects(combatant)
    : (Array.isArray(liveSess?.effects) ? liveSess.effects : (Array.isArray(combatant.effects) ? combatant.effects : []));
  const activeEffects = liveEffectsRaw
    .filter(ef => ef && ef.name && ef.isCondition !== true && (!concNorm || _gmDetCanonKey(ef.name) !== concNorm))
    .slice();
  const liveAcInfo = typeof resolveGmCombatantLiveAc === "function"
    ? resolveGmCombatantLiveAc(combatant, evalCtx, { ignoreCover: true })
    : null;
  const liveAc = liveAcInfo && Number.isFinite(Number(liveAcInfo.value))
    ? Math.trunc(Number(liveAcInfo.value))
    : (typeof getCombatantLiveAc === "function"
      ? getCombatantLiveAc(combatant)
      : (Number.isFinite(Number(combatant.ac)) ? Math.trunc(Number(combatant.ac)) : 10));

  return {
    id: combatant.id,
    name: String(combatant.name || "Combatant"),
    kind: String(combatant.kind || "statblock"),
    kindLabel: _gmDetKindLabel(combatant.kind),
    side: String(combatant.side || "enemy"),
    sideLabel: _gmDetSideLabel(combatant.side),
    subtitle: subtitleParts.join(" · "),
    initiative: combatant.initiative,
    ac: liveAc,
    hp,
    maxHp,
    tempHp,
    hpPct,
    hpTone,
    speedText,
    sensesText: sensesList.join(", "),
    castingReadouts,
    concentration: liveConc,
    reactionUsed: liveReactionUsed,
    reactionState,
    reactionBlockedReason,
    acted: Boolean(combatant.acted),
    defeated: Boolean(combatant.defeated),
    incapacitated,
    legendaryMax,
    legendaryRemaining,
    legendaryIntro: String(statblock?.legendary?.intro || "").trim(),
    lairInitiativeCount: Number.isFinite(Number(statblock?.lair?.initiativeCount)) ? Math.trunc(Number(statblock.lair.initiativeCount)) : 20,
    lairIntro: String(statblock?.lair?.intro || "").trim(),
    defenseFlags: defInfo.flags || [],
    defenseProfile: defInfo.rawProfile || null,
    saves,
    conditions: conds,
    activeEffects,
    ownedEffects: linked.ownedEffects || [],
    incomingEffects: linked.incomingEffects || [],
    emittedAuras: linked.emittedAuras || [],
    affectingAuras: linked.affectingAuras || [],
    hasCasting: castingReadouts.length > 0,
    resources: resData.pools || [],
    rechargeAbilities: resData.rechargeAbilities || [],
    actions: buckets.action,
    bonusActions: buckets.bonus,
    reactions: buckets.reaction,
    traits: buckets.traits,
    legendaryActions: buckets.legendary,
    lairActions: buckets.lair,
    turnEconomy: typeof resolveGmTurnActionEconomy === "function"
      ? resolveGmTurnActionEconomy(combatant, evalCtx, { encounter: typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null })
      : null,
    combatant,
    evalCtx
  };
}

/* ---------- Modal & Popover Helpers ---------- */

function _gmDetFormatAuraChipLabel(aura, includeSourceName = false) {
  const name = String(aura?.name || "").trim();
  const prefix = /^aura\b/i.test(name) ? "" : "Aura: ";
  const radius = aura?.auraRadius ? (" · " + aura.auraRadius) : "";
  const srcName = (includeSourceName && aura?.sourceCombatantName) ? (" (" + aura.sourceCombatantName + ")") : "";
  return prefix + name + radius + srcName;
}

function _gmDetBuildAffectingAuraChip(aura, targetId, targetName, opts = {}) {
  const inAura = Boolean(aura.inAura);
  const badgeAttrs = {
    type: "button",
    className: "gmDetailAuraBadge is-affecting" + (inAura ? " is-in-aura" : " is-out-of-aura"),
    "data-gm-aura-badge": "affecting",
    "data-gm-aura-active": String(inAura)
  };
  if (opts.squadAttr) badgeAttrs["data-gm-aura-name"] = aura.name;
  else badgeAttrs["data-gm-aura"] = aura.name;
  const aBtn = _gmDetEl("button", badgeAttrs, _gmDetFormatAuraChipLabel(aura, true));
  aBtn.addEventListener("click", () => _gmDetOpenAuraPopover(aBtn, aura, false));

  const toggleBtn = _gmDetEl("button", {
    type: "button",
    className: "gmDetailAuraToggleBtn" + (inAura ? " is-in-aura" : " is-out-of-aura"),
    "data-gm-aura-toggle": aura.auraKey || (aura.sourceCombatantId + "|" + aura.name),
    "data-gm-aura-target": targetId,
    "aria-pressed": String(inAura),
    "aria-label": (inAura ? "In Aura — click to mark Out of Aura: " : "Out of Aura — click to mark In Aura: ") + aura.name
  }, inAura ? "In Aura" : "Out of Aura");
  toggleBtn.addEventListener("click", () => {
    if (typeof toggleGmCombatantInAura !== "function") return;
    const res = toggleGmCombatantInAura(targetId, aura.auraKey || aura.sourceCombatantId, { auraName: aura.name });
    if (res && res.ok) {
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      const msg = targetName + (res.inAura ? " is now In Aura (" : " is now Out of Aura (") + aura.name + ").";
      if (typeof _syncHostTopBarAndFeedback === "function") _syncHostTopBarAndFeedback(msg);
    }
  });

  return _gmDetEl("span", {
    className: "gmDetailAuraChipGroup" + (inAura ? " is-in-aura" : " is-out-of-aura"),
    "data-gm-aura-group": aura.auraKey || aura.name
  }, [aBtn, toggleBtn]);
}

function _gmDetOpenAuraPopover(btn, aura, isEmitted) {
  if (!aura) return;
  const rows = [];
  if (aura.auraRadius) rows.push(["Aura Radius", aura.auraRadius]);
  if (isEmitted) {
    rows.push(["Source", aura.sourceCombatantName + " (Caster)"]);
    if (aura.targetScope) {
      const scopeMap = {
        self: "Self",
        allies: "Allies",
        selfOrAllies: "Self or Allies",
        selfAndAllies: "Self and Allies",
        enemies: "Enemies",
        hostile: "Hostile creatures",
        any: "Any creature"
      };
      rows.push(["Applies To", scopeMap[aura.targetScope] || aura.targetScope]);
    }
    if (aura.targetCombatantIds && aura.targetCombatantIds.length) {
      rows.push(["Tagged Targets", String(aura.targetCombatantIds.length)]);
    }
  } else {
    rows.push(["Source", aura.sourceCombatantName]);
    rows.push(["Aura Status", aura.inAura ? "In Aura (effects active)" : "Out of Aura (effects inactive)"]);
    if (Array.isArray(aura.effects) && aura.effects.length) {
      rows.push(["Propagated Effects", aura.effects.length + (aura.effects.length === 1 ? " active modifier" : " active modifiers")]);
    }
    rows.push(["Position Check", aura.isExplicitTarget ? "Tagged as affected target" : (aura.inAuraOverridden ? "Manually toggled by GM" : ("Verify distance on table (" + (aura.auraRadius || "aura") + ")"))]);
  }
  if (aura.concentration) rows.push(["Concentration", "Ends if caster loses concentration or drops to 0 HP"]);
  if (aura.note) rows.push(["Effect", aura.note]);
  const extra = pop => {
    const linkLabel = (aura.source && aura.source.name) ? aura.source.name : aura.name;
    const linkSource = aura.source ? aura.source : aura.name;
    if (!linkLabel || pop.querySelector(".ruleLink")) return;
    const linkEl = createRuleLink(linkLabel, linkSource);
    if (!linkEl || !linkEl.classList || !linkEl.classList.contains("ruleLink")) return;
    const ref = document.createElement("div");
    ref.className = "mathPopoverNote";
    ref.append(document.createTextNode("Rule: "), linkEl);
    pop.append(ref);
  };
  showMathPopover(btn, aura.name + (aura.auraRadius ? (" (" + aura.auraRadius + ")") : ""), rows, "", [], null, extra);
}

function _renderGmDetailTargetTagger(model, encounter, ownedEff) {
  if (!model || !encounter || !ownedEff) return null;
  const combatants = Array.isArray(encounter.combatants) ? encounter.combatants : [];
  const candidates = combatants.filter(c => c && c.id && c.id !== model.id && !c.staged && !c.defeated);
  const taggedSet = new Set(Array.isArray(ownedEff.targetCombatantIds) ? ownedEff.targetCombatantIds : []);
  const effKey = ownedEff.id || ownedEff.name;

  const headTags = [];
  if (ownedEff.concentration) headTags.push(_gmDetEl("span", { className: "gmTag is-conc" }, "Concentration"));
  if (ownedEff.auraRadius) headTags.push(_gmDetEl("span", { className: "gmTag is-aura" }, "Aura · " + ownedEff.auraRadius));

  const headActions = [];
  if (taggedSet.size > 0) {
    const clearBtn = _gmDetEl("button", {
      type: "button",
      id: "gmTargetTaggerClearBtn",
      className: "gmSecondaryBtn gmTargetTaggerBtn"
    }, "Clear all");
    clearBtn.addEventListener("click", () => {
      if (typeof setGmEffectTargets !== "function") return;
      const res = setGmEffectTargets(model.id, effKey, [], {
        label: "Clear tagged targets for " + ownedEff.name
      });
      if (res && res.ok) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Cleared tagged targets for " + ownedEff.name + ".");
        }
      }
    });
    headActions.push(clearBtn);
  }

  const doneBtn = _gmDetEl("button", {
    type: "button",
    id: "gmTargetTaggerDoneBtn",
    className: "gmSecondaryBtn gmTargetTaggerBtn"
  }, "Done");
  doneBtn.addEventListener("click", () => closeGmEffectTargetTagger());
  headActions.push(doneBtn);

  const chipNodes = candidates.map(cand => {
    const isTagged = taggedSet.has(cand.id);
    const subParts = [_gmDetSideLabel(cand.side)];
    const chip = _gmDetEl("button", {
      type: "button",
      className: "gmTargetChip" + (isTagged ? " is-selected" : ""),
      "aria-pressed": String(isTagged),
      "data-gm-target-toggle": cand.id
    }, [
      _gmDetEl("span", { className: "gmTargetChipName" }, cand.name),
      _gmDetEl("span", { className: "gmTargetChipMeta" }, subParts.join(" · "))
    ]);
    chip.addEventListener("click", () => {
      if (typeof toggleGmEffectTarget !== "function") return;
      const res = toggleGmEffectTarget(model.id, effKey, cand.id);
      if (res && res.ok) {
        const nowTagged = res.targetCombatantIds.includes(cand.id);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(
            nowTagged
              ? ("Tagged " + cand.name + " on " + ownedEff.name + ".")
              : ("Untagged " + cand.name + " from " + ownedEff.name + ".")
          );
        }
      }
    });
    return chip;
  });

  return _gmDetEl("div", {
    id: "gmDetailTargetTagger",
    className: "gmTargetTagger",
    role: "region",
    "aria-label": "Tag targets for " + ownedEff.name,
    "data-effect-key": effKey
  }, [
    _gmDetEl("div", { className: "gmTargetTaggerHead" }, [
      _gmDetEl("div", { className: "gmTargetTaggerTitleWrap" }, [
        _gmDetEl("strong", { className: "gmTargetTaggerTitle" }, "Tag targets — " + ownedEff.name),
        ...headTags
      ]),
      _gmDetEl("div", { className: "gmTargetTaggerHeadActions" }, headActions)
    ]),
    candidates.length
      ? _gmDetEl("div", { className: "gmTargetChipGrid" }, chipNodes)
      : _gmDetEl("p", { className: "gmTargetTaggerEmpty" }, "No other active combatants available to tag.")
  ]);
}

function _gmDetApplyPoolChange(combatantId, combatantName, poolId, nextValue) {
  if (typeof setGmCombatantResourceValue !== "function") return null;
  const res = setGmCombatantResourceValue(combatantId, poolId, nextValue);
  if (res && res.ok) {
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(res.label + " (" + combatantName + "): " + res.value + " / " + res.max + ".");
    }
  }
  return res;
}

/* ============================================================================
   Pass 7.17g — In-Context Player Play View Reuse (renderPlayViewSurface)
   Composes GM-contextual turn controls (Acted, Reaction, Legendary Actions,
   Recharge toggles, Aura/Target Tagger, Turn Spent) with the canonical
   Player Play View component (omitting #binderDetails).
   ============================================================================ */

function _gmDetCollectModelEntryMap(model) {
  const byCanon = new Map();
  if (!model || typeof model !== "object") return byCanon;
  const zonePools = [
    ["action", Array.isArray(model.actions) ? model.actions : []],
    ["bonus", Array.isArray(model.bonusActions) ? model.bonusActions : []],
    ["reaction", Array.isArray(model.reactions) ? model.reactions : []],
    ["legendary", Array.isArray(model.legendaryActions) ? model.legendaryActions : []],
    ["lair", Array.isArray(model.lairActions) ? model.lairActions : []],
    ["special", Array.isArray(model.traits) ? model.traits : []]
  ];
  for (const [zName, list] of zonePools) {
    for (const entry of list) {
      if (!entry || !entry.title) continue;
      const k = _gmDetCanonKey(entry.title);
      if (k) {
        const zk = zName + ":" + k;
        if (!byCanon.has(zk)) byCanon.set(zk, entry);
        if (!byCanon.has(k)) byCanon.set(k, entry);
      }
      // Pass 7.20i.2: Combat options render their primary Play Surface row under the option's
      // source name while the actionGrant carries a descriptive title. Index sourceName as a fallback key so
      // Phase 8 capability metadata binds to the rendered row without overriding exact title matches.
      const srcName = entry.grant?.source?.name || entry.grant?.sourceName || (typeof entry.source === "string" ? entry.source : entry.source?.name) || "";
      const sk = _gmDetCanonKey(srcName);
      if (sk && sk !== k) {
        const zsk = zName + ":" + sk;
        if (!byCanon.has(zsk)) byCanon.set(zsk, entry);
        if (!byCanon.has(sk)) byCanon.set(sk, entry);
      }
    }
  }
  return byCanon;
}

function _gmDetResolveActiveSquadMember(squadModel, activePanel) {
  if (!squadModel || !Array.isArray(squadModel.members) || !squadModel.members.length) return null;
  const members = squadModel.members;
  if (activePanel && activePanel.squadId === squadModel.squadId && activePanel.actorId) {
    const panelMem = members.find(m => m && m.id === activePanel.actorId);
    if (panelMem) return panelMem;
  }
  const savedId = squadModel.squadId ? _gmDetailUi.activeSquadMemberBySquadId[squadModel.squadId] : "";
  if (savedId) {
    const savedMem = members.find(m => m && m.id === savedId && !m.defeated);
    if (savedMem) return savedMem;
  }
  return members.find(m => m && !m.defeated && !m.acted)
    || members.find(m => m && !m.defeated)
    || members[0]
    || null;
}

function _gmDetResolveTargetPanelTurnSlot(spec, st) {
  if (typeof resolveGmTurnSlotForSpec === "function") {
    return resolveGmTurnSlotForSpec(spec, { spendReaction: Boolean(st && st.spendReaction) });
  }
  if (!spec || typeof spec !== "object") return "";
  const z = String(spec.zone || "").trim().toLowerCase();
  if (z === "reaction") return st && st.spendReaction ? "reaction" : "";
  if (z === "attack") return "attack";
  if (z === "action") return (spec.delivery === "attack" || spec.isWeapon) ? "attack" : "action";
  if (z === "bonus") return (spec.offhandMode === "twf" || spec.offhandMode === "dwf") ? "bonusAttack" : "bonus";
  return "";
}

function _gmDetFormatCapabilityActionFeedback(res) {
  if (!res || !res.ok) return (res && (res.blockedReason || res.reason)) || "Action unavailable.";
  const actorName = res.actorName || "Combatant";
  const actionName = res.actionName || "Action";
  const toggledState = res.toggled || res.effectAction || "";
  const bits = [];
  if (toggledState === "activated" && res.effectName) bits.push(res.effectName + " active");
  else if (toggledState === "deactivated" && res.effectName) bits.push(res.effectName + " ended");
  if (res.spent?.legendarySpent > 0) bits.push("−" + res.spent.legendarySpent + " Legendary");
  if (res.spent?.rechargeKey) bits.push("Recharge spent");
  if (Array.isArray(res.spent?.resources)) {
    for (const r of res.spent.resources) {
      const rAmt = Number(r?.amount ?? r?.spent ?? 0);
      if (r && rAmt > 0) bits.push("−" + rAmt + " " + (r.label || r.poolId || "use"));
    }
  }
  if (res.spent?.hitDiceSpent > 0) bits.push("−" + res.spent.hitDiceSpent + " Hit Die");
  if (res.zoneSpent && res.zoneSpent !== "free" && res.zoneSpent !== "special") bits.push(res.zoneSpent);
  const verb = toggledState === "deactivated" ? " ended " : " used ";
  const suffix = bits.length ? (" (" + bits.join(" · ") + ").") : ".";
  const base = actorName + verb + actionName + suffix;
  const concNotice = res.brokenPriorConcentration?.notice || (res.brokenPriorConcentration?.previous ? ("Ended concentration on " + res.brokenPriorConcentration.previous + ".") : "");
  return concNotice ? (base + " " + concNotice) : base;
}

function _gmDetFindStandaloneContestedCheckGrant(row, mEntry, gateEvalCtx, zName, cTitle) {
  const profile = gateEvalCtx?.profile || null;
  const session = gateEvalCtx?.session || null;
  const normZone = String(zName || "").trim().toLowerCase();
  const titleKey = _gmDetCanonKey(cTitle || mEntry?.title || mEntry?.name || "");
  const isOk = e => Boolean(e && e.type === "actionGrant" && e.contestedCheck && !e.weaponRider);
  const hasEff = name => {
    const n = _gmDetCanonKey(name);
    return Boolean(n && Array.isArray(session?.effects) && session.effects.some(ef => _gmDetCanonKey(ef?.name || "") === n));
  };
  const pack = (grant, extra = {}) => {
    if (!grant || !grant.contestedCheck || grant.weaponRider) return null;
    const gCopy = Object.assign({}, grant);
    if (!gCopy.name) gCopy.name = extra.name || cTitle || mEntry?.title || "Contested Check";
    if (extra.source && !gCopy.source) gCopy.source = extra.source;
    if (extra.durationSpec && !gCopy.durationSpec) gCopy.durationSpec = extra.durationSpec;
    if (extra.turnTriggers && !gCopy.turnTriggers) gCopy.turnTriggers = extra.turnTriggers;
    if (extra.cost && !gCopy.cost) gCopy.cost = extra.cost;
    const togName = String(gCopy.toggleEffect?.name || "").trim();
    const srcName = String(extra.sourceEffectName || "").trim();
    const isActive = Boolean((togName && hasEff(togName)) || (srcName && hasEff(srcName)));
    return {
      grant: gCopy,
      activeEffectName: togName,
      sourceEffectName: srcName,
      isActive,
      zone: normZone || String(gCopy.zone || "action").trim().toLowerCase(),
      freeD4Fallback: Boolean(extra.freeD4Fallback),
      freeD4Source: String(extra.freeD4Source || ""),
      resourceMax: extra.resourceMax ?? null
    };
  };

  if (mEntry?.grant && isOk(mEntry.grant)) {
    return pack(mEntry.grant, {
      name: mEntry.title || mEntry.name || cTitle,
      source: mEntry.source || mEntry.grant.source || null,
      cost: mEntry.cost || mEntry.capabilityCost || mEntry.grant.cost || null,
      durationSpec: mEntry.durationSpec || mEntry.grant.durationSpec || null,
      turnTriggers: mEntry.turnTriggers || mEntry.grant.turnTriggers || null,
      resourceMax: mEntry.resourceMax ?? null
    });
  }
  if (!profile || !session || !titleKey) return null;

  const findInRule = r => {
    const es = Array.isArray(r?.effects) ? r.effects : [];
    return (normZone && es.find(e => isOk(e) && (String(e.zone || "").toLowerCase() === normZone || (normZone === "action" && e.zone === "replace-attack")))) || es.find(isOk) || null;
  };

  // 1. Granted actions
  if (typeof resolveGrantedActions === "function") {
    const gaList = resolveGrantedActions(profile, session) || [];
    const hitGa = gaList.find(ga => {
      if (!ga || !isOk(ga.grant)) return false;
      const gk = _gmDetCanonKey(ga.title || ga.name || ga.grant?.name || "");
      const gZone = String(ga.zone || "").toLowerCase();
      return gk === titleKey && (!normZone || !gZone || gZone === normZone || (normZone === "trait" && gZone === "special"));
    }) || gaList.find(ga => ga && isOk(ga.grant) && _gmDetCanonKey(ga.title || ga.name || ga.grant?.name || "") === titleKey);
    if (hitGa) {
      return pack(hitGa.grant, {
        name: hitGa.title || hitGa.name || cTitle,
        source: hitGa.source || hitGa.grant.source || null,
        cost: hitGa.cost || hitGa.grant.cost || null,
        durationSpec: hitGa.grant.durationSpec || null,
        turnTriggers: hitGa.grant.turnTriggers || null,
        resourceMax: hitGa.max ?? null
      });
    }
  }

  // 2. Maneuvers
  const activeManeuvers = Array.isArray(session.maneuvers) ? session.maneuvers : (Array.isArray(profile.maneuvers) ? profile.maneuvers : []);
  if (activeManeuvers.length && typeof resolveActiveManeuvers === "function" && typeof superiorityStats === "function") {
    const sup = superiorityStats(profile, session);
    const _actUpg = typeof resolveResourceEffects === "function" ? (resolveResourceEffects(profile, session).actionUpgrades || []) : [];
    const _vp = typeof generalManeuverOverrides === "function" ? generalManeuverOverrides(profile, session) : [];
    for (const resolved of resolveActiveManeuvers(activeManeuvers, sup, _actUpg, _vp)) {
      const rk = _gmDetCanonKey(resolved.displayName || "");
      const bk = _gmDetCanonKey(resolved.rule?.name || "");
      if (rk !== titleKey && bk !== titleKey) continue;
      const ag = findInRule(resolved.rule);
      if (!ag) continue;
      const baseName = resolved.rule?.name || resolved.displayName;
      const masteryFreeLeft = Math.max(0, (sup.freeD4Max || 0) - (session.spent?.superiority_mastery_d4 !== undefined ? session.spent.superiority_mastery_d4 : (session.spent?.superiorityMasteryD4 || 0)));
      const masteryPicks = Array.isArray(session.combatOptionChoices?.["Superiority Mastery: Free d4 Maneuver"])
        ? session.combatOptionChoices["Superiority Mastery: Free d4 Maneuver"]
        : (Array.isArray(session.combatOptionChoices?.["Superiority Mastery"]) ? session.combatOptionChoices["Superiority Mastery"] : []);
      const hasMasteryFreeD4 = Boolean(masteryFreeLeft > 0 && masteryPicks.some(p => _gmDetCanonKey(p) === _gmDetCanonKey(baseName)));
      const splashLeft = Math.max(0, (sup.splashFighterD4Max || 0) - (session.spent?.splash_fighter_superiority || 0));
      const freeD4Source = (hasMasteryFreeD4 ? "superiorityMastery" : (splashLeft > 0 ? "splashFighter" : ""));
      const freeD4Fallback = Boolean(freeD4Source && sup.remaining <= 0);
      const gMod = Object.assign({}, ag);
      if (freeD4Fallback) {
        const cId = freeD4Source === "superiorityMastery" ? "superiority_mastery_d4" : "splash_fighter_superiority";
        gMod.cost = { pool: "resource", resourceId: cId, amount: 1 };
        gMod.bonusDie = "1d4";
      } else {
        if (!gMod.cost) gMod.cost = { pool: "superiority", amount: 1 };
        if (!gMod.bonusDie) gMod.bonusDie = "{supDie}";
      }
      const rMax = freeD4Fallback
        ? (freeD4Source === "superiorityMastery" ? sup.freeD4Max : sup.splashFighterD4Max)
        : (sup.qty ?? null);
      return pack(gMod, {
        name: resolved.displayName || baseName,
        source: { kind: "maneuver", name: baseName },
        freeD4Fallback,
        freeD4Source,
        resourceMax: rMax
      });
    }
  }

  // 3. Lightsaber Forms
  if (typeof lightsaberFormRule === "function") {
    const lfRule = lightsaberFormRule(cTitle);
    const lfAg = lfRule ? findInRule(lfRule) : null;
    if (lfAg) {
      return pack(lfAg, {
        name: lfRule.name || cTitle,
        source: { kind: "lightsaberForm", name: lfRule.name || cTitle },
        sourceEffectName: lfRule.name || cTitle,
        durationSpec: lfRule.durationSpec || null,
        turnTriggers: lfRule.turnTriggers || null
      });
    }
  }

  // 4. Combat Options (Fighting Styles / Fighting Masteries)
  const fsRule = typeof fightingStyleRule === "function" ? fightingStyleRule(cTitle) : null;
  const fmRule = !fsRule && typeof fightingMasteryRule === "function" ? fightingMasteryRule(cTitle) : null;
  const coRule = fsRule || fmRule;
  const coAg = coRule ? findInRule(coRule) : null;
  if (coAg) {
    return pack(coAg, {
      name: coAg.name || coRule.name || cTitle,
      source: { kind: fsRule ? "fightingStyle" : "fightingMastery", name: coRule.name || cTitle },
      durationSpec: coRule.durationSpec || null,
      turnTriggers: coRule.turnTriggers || null
    });
  }

  return null;
}

function _gmDetBuildCapabilitySpecFromEntry(mEntry, dCap, cTitle, zName) {
  const raw = mEntry?.raw && typeof mEntry.raw === "object" ? mEntry.raw : null;
  const grant = mEntry?.grant && typeof mEntry.grant === "object" ? mEntry.grant : null;
  return {
    name: cTitle || mEntry?.title || mEntry?.name || "Action",
    zone: zName || mEntry?.zone || "action",
    resolutionKind: dCap?.kind || mEntry?.resolutionKind || raw?.resolutionKind || grant?.resolutionKind || "utility",
    resourceId: mEntry?.resourceId || mEntry?.resourcePoolId || mEntry?.sharedResource || raw?.resourceId || grant?.resourceId || grant?.sharedResource || "",
    cost: (mEntry?.capabilityCost && mEntry.capabilityCost.pool ? mEntry.capabilityCost : null)
      || (raw?.cost && typeof raw.cost === "object" && raw.cost.pool ? raw.cost : null)
      || (grant?.cost && typeof grant.cost === "object" && grant.cost.pool ? grant.cost : null)
      || (mEntry?.cost && typeof mEntry.cost === "object" && mEntry.cost.pool ? mEntry.cost : null),
    legendaryCost: Number(mEntry?.legendaryCost || raw?.legendaryCost || 0) || 0,
    toggleEffect: mEntry?.toggleEffect || raw?.toggleEffect || grant?.toggleEffect || null,
    rechargeMin: Number(mEntry?.rechargeMin || raw?.rechargeMin || grant?.rechargeMin || 0) || 0,
    rechargeKey: mEntry?.rechargeKey || mEntry?.targetSpec?.rechargeKey || raw?.rechargeKey || "",
    durationSpec: mEntry?.durationSpec || raw?.durationSpec || grant?.durationSpec || null,
    turnTriggers: mEntry?.turnTriggers || raw?.turnTriggers || grant?.turnTriggers || null,
    targetScope: mEntry?.targetScope || raw?.targetScope || grant?.targetScope || "",
    delivery: mEntry?.delivery || raw?.delivery || grant?.delivery || "",
    effect: mEntry?.effect || raw?.effect || grant?.effect || "",
    formula: mEntry?.formula || raw?.formula || grant?.formula || "",
    mode: mEntry?.mode || raw?.mode || grant?.mode || "",
    defaultHeal: Number(mEntry?.defaultHeal || mEntry?.targetSpec?.defaultHeal || raw?.defaultHeal || grant?.defaultHeal || 0) || 0,
    defaultTempHp: Number(mEntry?.defaultTempHp || mEntry?.targetSpec?.defaultTempHp || raw?.defaultTempHp || grant?.defaultTempHp || 0) || 0,
    defaultDamage: Number(mEntry?.defaultDamage || mEntry?.targetSpec?.defaultDamage || raw?.defaultDamage || grant?.defaultDamage || 0) || 0,
    damageFormula: mEntry?.damageFormula || mEntry?.targetSpec?.damageFormula || raw?.damageFormula || grant?.damageFormula || "",
    damageType: mEntry?.damageType || mEntry?.targetSpec?.damageType || raw?.damageType || grant?.damageType || "",
    conditions: Array.isArray(mEntry?.conditions) ? mEntry.conditions.slice() : (Array.isArray(grant?.conditions) ? grant.conditions.slice() : []),
    auraRadius: mEntry?.auraRadius || raw?.auraRadius || grant?.auraRadius || "",
    delegateActor: mEntry?.delegateActor || raw?.delegateActor || grant?.delegateActor || "",
    cadence: mEntry?.cadence || raw?.cadence || grant?.cadence || "",
    damage: mEntry?.damage || raw?.damage || grant?.damage || null,
    attackBonus: mEntry?.attackBonus !== undefined ? mEntry.attackBonus : (raw?.attackBonus !== undefined ? raw.attackBonus : grant?.attackBonus),
    attackBonusDie: mEntry?.attackBonusDie || raw?.attackBonusDie || grant?.attackBonusDie || "",
    rollModeMod: mEntry?.rollModeMod || raw?.rollModeMod || grant?.rollModeMod || "",
    onHit: mEntry?.onHit || raw?.onHit || grant?.onHit || null,
    riders: mEntry?.riders || raw?.riders || grant?.riders || null,
    weaponRider: mEntry?.weaponRider || raw?.weaponRider || grant?.weaponRider || null,
    turnCondition: mEntry?.turnCondition || raw?.turnCondition || grant?.turnCondition || "",
    triggerEvent: mEntry?.triggerEvent || raw?.triggerEvent || grant?.triggerEvent || "",
    triggerScope: mEntry?.triggerScope || raw?.triggerScope || grant?.triggerScope || "",
    raw,
    grant,
    effects: mEntry?.effects || raw?.effects || null,
    source: mEntry?.source || grant?.source || null
  };
}

function _gmDetBuildDelegatedWeaponSpec(candidate, opts = {}) {
  const { zone, delegatedFrom, parentCost, parentResourceId, parentLegendaryCost, eMap, delegatedWeaponSpec, delegatedGrantSource } = opts;
  const cName = String(candidate?.name || "Attack").replace(/\s*\*+\s*$/, "").trim();
  const baseEntry = (eMap && (eMap.get("action:" + _gmDetCanonKey(cName)) || eMap.get(_gmDetCanonKey(cName)))) || null;
  let delSpec = null;
  if (candidate?.sourceKind === "statblockAction" && candidate.action) {
    const a = candidate.action;
    delSpec = baseEntry
      ? buildGmActionTargetSpecFromEntry(baseEntry, zone || "action", cName)
      : {
          name: cName,
          zone: zone || "action",
          sourceKind: "statblockAction",
          kind: a.save ? "save" : "attack",
          mode: "damage",
          attack: a.attack || null,
          save: a.save || null,
          attackBonus: a.attack?.toHit ?? null,
          damageFormula: a.damage || a.attack?.damage || "",
          damageType: a.damageType || a.attack?.damageType || "",
          isMelee: Boolean(candidate.isMelee),
          isRanged: Boolean(candidate.isRanged),
          summary: String(a.text || a.description || "").trim(),
          rulesText: String(a.text || a.description || "").trim()
        };
  } else if (candidate?.sourceKind === "unarmed") {
    delSpec = baseEntry
      ? buildGmActionTargetSpecFromEntry(baseEntry, zone || "action", "Unarmed strike")
      : { name: "Unarmed strike", zone: zone || "action", kind: "attack", mode: "damage" };
    delSpec.sourceKind = "weapon";
    delSpec.isWeapon = true;
    delSpec.weaponName = "unarmed";
    delSpec.isMelee = true;
    delSpec.isRanged = false;
    delSpec.attackRange = "melee";
  } else {
    delSpec = baseEntry
      ? buildGmActionTargetSpecFromEntry(baseEntry, zone || "action", cName)
      : { name: cName, zone: zone || "action", kind: "attack", mode: "damage" };
    delSpec.sourceKind = "weapon";
    delSpec.isWeapon = true;
    delSpec.weaponName = cName;
    if (candidate?.itemId && !delSpec.itemId) delSpec.itemId = candidate.itemId;
    if (candidate?.isMelee !== undefined && delSpec.isMelee === undefined) delSpec.isMelee = Boolean(candidate.isMelee);
    if (candidate?.isRanged !== undefined && delSpec.isRanged === undefined) delSpec.isRanged = Boolean(candidate.isRanged);
  }
  if (delSpec.name) {
    delSpec.name = String(delSpec.name).replace(/\s*\*+\s*$/, "").trim() || cName;
  }
  delSpec.zone = zone || delSpec.zone || "action";
  if (delegatedFrom) delSpec.delegatedFrom = delegatedFrom;
  if (parentResourceId && !delSpec.resourceId) delSpec.resourceId = parentResourceId;
  if (Number(parentLegendaryCost) > 0 && !(Number(delSpec.legendaryCost) > 0)) {
    delSpec.legendaryCost = Number(parentLegendaryCost);
  }
  if (parentCost && parentCost.pool && Number(parentCost.amount) > 0 && !delSpec.parentCost) {
    delSpec.parentCost = Object.assign({}, parentCost);
  }
  if (delegatedWeaponSpec && typeof delegatedWeaponSpec === "object") {
    const cs = delegatedWeaponSpec.costSpec || null;
    const mods = delegatedWeaponSpec.modifiers || null;
    let _safeDwSpec = delegatedWeaponSpec;
    try {
      _safeDwSpec = JSON.parse(JSON.stringify(delegatedWeaponSpec));
    } catch {
      _safeDwSpec = delegatedWeaponSpec;
    }
    delSpec.delegatedWeaponSpec = _safeDwSpec;
    if (delegatedGrantSource && typeof delegatedGrantSource === "object") {
      try {
        delSpec.delegatedGrantSource = JSON.parse(JSON.stringify(delegatedGrantSource));
      } catch {
        delSpec.delegatedGrantSource = delegatedGrantSource;
      }
    }
    if (cs) {
      delSpec.freeD4Fallback = Boolean(cs.freeD4Fallback);
      delSpec.freeD4Source = String(cs.freeD4Source || "");
      delSpec.freeD4Label = String(cs.freeD4Label || "");
      delSpec.hasAnyFreeD4 = Boolean(cs.hasAnyFreeD4);
      delSpec.effectiveSupDie = String(cs.effectiveSupDie || "");
      if (cs.pool && Number(cs.amount) > 0 && !delSpec.parentCost) {
        delSpec.parentCost = { pool: String(cs.pool), amount: Number(cs.amount) };
      }
    }
    if (mods) {
      if (mods.bonusDamage && mods.bonusDamage.formula) {
        delSpec.extraDamageFormula = String(mods.bonusDamage.formula);
        delSpec.extraDamageType = String(mods.bonusDamage.damageType || "");
        delSpec.extraDamageDoublesOnCrit = mods.bonusDamage.doublesOnCrit !== false;
      }
      if (mods.attackBonusDie) delSpec.attackBonusDie = String(mods.attackBonusDie);
      if (mods.rollModeMod) delSpec.rollModeMod = String(mods.rollModeMod);
      if (Array.isArray(mods.onHit) && mods.onHit.length > 0) delSpec.delegatedOnHit = mods.onHit.slice();
    }
  }
  return delSpec;
}

function _gmDetShowDelegatedChoiceBar(anchorEl, labelText, choices, opts = {}) {
  const hostRow = anchorEl && anchorEl.closest
    ? (anchorEl.closest(".swAction, .gmOffTurnItem, .gmLairActionRow") || anchorEl.parentElement)
    : null;
  if (!hostRow) return false;
  const scopeRoot = hostRow.parentElement || document;
  for (const prev of scopeRoot.querySelectorAll(".gmDelegatedChoiceBar")) {
    prev.remove();
  }
  const bar = _gmDetEl("div", {
    className: "gmDelegatedChoiceBar",
    role: "group",
    "aria-label": labelText || "Choose delegated action"
  });
  bar.appendChild(_gmDetEl("span", { className: "gmHeaderMeta" }, labelText || "Choose:"));
  for (const ch of choices) {
    const btn = _gmDetEl("button", {
      type: "button",
      className: "gmMiniBtn gmDelegatedChoiceBtn",
      "data-gm-delegated-choice": String(ch.key || ch.label || "")
    }, String(ch.label || "Option"));
    btn.addEventListener("click", ev => {
      ev.stopPropagation();
      bar.remove();
      if (typeof ch.onSelect === "function") ch.onSelect(btn);
    });
    bar.appendChild(btn);
  }
  const cancelBtn = _gmDetEl("button", {
    type: "button",
    className: "gmMiniBtn gmSecondaryBtn gmDelegatedChoiceCancelBtn"
  }, "Cancel");
  cancelBtn.addEventListener("click", ev => {
    ev.stopPropagation();
    bar.remove();
    if (opts.trigger && typeof opts.trigger.focus === "function") {
      try { opts.trigger.focus(); } catch {}
    }
  });
  bar.appendChild(cancelBtn);
  hostRow.appendChild(bar);
  const firstChoice = bar.querySelector(".gmDelegatedChoiceBtn");
  if (firstChoice && typeof firstChoice.focus === "function") {
    try { firstChoice.focus(); } catch {}
  }
  return true;
}

function _gmDetDispatchDelegatedAction(actorId, delegation, opts = {}) {
  const liveEnc = opts.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const liveActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === actorId) || opts.actor || null;
  const zName = opts.zone || delegation?.parentZone || "action";
  const cTitle = opts.actionName || delegation?.parentName || "Action";
  const sqShared = Boolean(opts.isSquadShared);
  const sqId = opts.squadId || "";
  const aKey = opts.actionKey || ("del:" + _gmDetSlug(cTitle));
  const triggerEl = opts.trigger || null;
  const eMap = opts.entryMap || null;
  const parentCost = opts.parentCost || delegation?.parentCost || null;
  const parentResourceId = opts.parentResourceId || delegation?.parentResourceId || "";
  const parentLegendaryCost = Math.max(0, Number(opts.parentLegendaryCost ?? delegation?.parentLegendaryCost) || 0);

  if (!delegation || !delegation.ok) {
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(delegation?.blockedReason || ("Cannot resolve delegated action: " + cTitle + "."));
    }
    return false;
  }

  const refreshAndNotify = res => {
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(_gmDetFormatCapabilityActionFeedback(res));
    }
    if (res && res.ok) {
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
  };

  // 1. Move
  if (delegation.kind === "move") {
    if (typeof executeGmCapabilityAction === "function") {
      const moveSpec = Object.assign({}, delegation.executeSpec || { name: cTitle, resolutionKind: "delegated", delegateTo: "move" }, {
        zone: zName,
        ...(parentLegendaryCost > 0 ? { legendaryCost: parentLegendaryCost } : {})
      });
      const res = executeGmCapabilityAction(actorId, moveSpec, { encounterId: liveEnc?.id, zone: zName, legendaryCost: parentLegendaryCost });
      refreshAndNotify(res);
      return Boolean(res && res.ok);
    }
    return false;
  }

  // 2. Cast Power
  if (delegation.kind === "castPower") {
    const castZone = (zName === "legendary" || zName === "lair") ? "all" : (zName || "all");
    _gmDetOpenCastDialogForCombatant(
      actorId,
      liveActor?.name || "Combatant",
      castZone,
      delegation.powerType || "",
      triggerEl,
      {
        encounterId: liveEnc?.id || null,
        delegatePowerFilter: delegation.filter || null,
        maxLevel: delegation.maxLevel,
        atWillOnly: delegation.atWillOnly,
        costPerPowerLevel: delegation.costPerPowerLevel,
        parentCost,
        parentResourceId,
        parentLegendaryCost,
        delegatedFrom: cTitle
      }
    );
    return true;
  }

  // 3. Weapon Attack
  if (delegation.kind === "weaponAttack") {
    if (delegation.isAllyOrOtherDelegated || delegation.isSelfExecuted === false) {
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(delegation.blockedReason || "Delegated to another creature — cannot launch actor's own weapon attack modal.");
      }
      return false;
    }
    const matches = Array.isArray(delegation.matches) ? delegation.matches : [];
    const launchWeapon = (cand, launchTrigger) => {
      const delSpec = _gmDetBuildDelegatedWeaponSpec(cand, {
        zone: zName,
        delegatedFrom: cTitle,
        parentCost,
        parentResourceId,
        parentLegendaryCost,
        delegatedWeaponSpec: delegation.delegatedWeaponSpec || null,
        delegatedGrantSource: delegation.delegatedGrantSource || null,
        eMap
      });
      if (typeof openGmActionResolutionModal === "function") {
        openGmActionResolutionModal(actorId, delSpec, {
          encounter: liveEnc,
          squadId: sqShared ? sqId : null,
          actionKey: aKey,
          trigger: launchTrigger || triggerEl
        });
      }
    };
    if (matches.length === 1) {
      launchWeapon(matches[0], triggerEl);
      return true;
    }
    if (matches.length > 1) {
      const shown = _gmDetShowDelegatedChoiceBar(
        opts.rowEl || triggerEl,
        "Choose weapon for " + cTitle + ":",
        matches.map(m => ({
          key: m.name,
          label: m.name,
          onSelect: btn => launchWeapon(m, btn)
        })),
        { trigger: triggerEl }
      );
      if (shown) return true;
      launchWeapon(matches[0], triggerEl);
      return true;
    }
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(delegation.blockedReason || "No eligible weapon available.");
    }
    return false;
  }

  // 4. Multiattack
  if (delegation.kind === "multiattack") {
    const maName = delegation.actionName || "Multiattack";
    const maEntry = (eMap && (eMap.get("action:" + _gmDetCanonKey(maName)) || eMap.get(_gmDetCanonKey(maName)))) || null;
    const maSpec = maEntry
      ? buildGmActionTargetSpecFromEntry(maEntry, zName, maName)
      : {
          name: maName,
          zone: zName,
          isMultiattack: true,
          multiattackSpec: delegation.multiattackSpec || null,
          attackCount: delegation.attackCount || 2,
          kind: "attack",
          mode: "damage"
        };
    maSpec.zone = zName;
    maSpec.delegatedFrom = cTitle;
    if (parentResourceId && !maSpec.resourceId) maSpec.resourceId = parentResourceId;
    if (parentLegendaryCost > 0) maSpec.legendaryCost = parentLegendaryCost;
    if (parentCost && parentCost.pool && Number(parentCost.amount) > 0) maSpec.parentCost = Object.assign({}, parentCost);
    if (typeof openGmActionResolutionModal === "function") {
      openGmActionResolutionModal(actorId, maSpec, {
        encounter: liveEnc,
        squadId: sqShared ? sqId : null,
        actionKey: aKey,
        trigger: triggerEl
      });
      return true;
    }
    return false;
  }

  // 5. Action Name (standardAction / statblockAction / grantedAction / weaponAttack)
  const dispatchNamedMatch = (match, launchTrigger) => {
    if (!match) return false;
    if (match.kind === "standardAction" && match.standardActionId) {
      const targetStdZone = (zName === "legendary" || zName === "lair") ? "special" : zName;
      if (match.instantZeroModal) {
        const stdCtx = _createGmStandardActionExecuteContext(actorId, liveEnc, { isSquad: sqShared, squadId: sqId || null });
        stdCtx.executeAction(match.standardActionId, {
          zone: targetStdZone,
          legendaryCost: parentLegendaryCost,
          trigger: launchTrigger || triggerEl
        });
      } else {
        openGmStandardActionModal(actorId, match.standardActionId, {
          encounter: liveEnc,
          encounterId: liveEnc?.id || null,
          squadId: sqShared ? sqId : null,
          zone: targetStdZone,
          legendaryCost: parentLegendaryCost,
          trigger: launchTrigger || triggerEl
        });
      }
      return true;
    }
    if (match.kind === "weaponAttack" && match.weapon) {
      const delSpec = _gmDetBuildDelegatedWeaponSpec(match.weapon, {
        zone: zName,
        delegatedFrom: cTitle,
        parentCost,
        parentResourceId,
        parentLegendaryCost,
        delegatedWeaponSpec: delegation.delegatedWeaponSpec || null,
        delegatedGrantSource: delegation.delegatedGrantSource || null,
        eMap
      });
      openGmActionResolutionModal(actorId, delSpec, {
        encounter: liveEnc,
        squadId: sqShared ? sqId : null,
        actionKey: aKey,
        trigger: launchTrigger || triggerEl
      });
      return true;
    }
    if (match.kind === "statblockAction" && match.targetAction) {
      const ta = match.targetAction;
      const isTargeted = match.isMultiattack || match.targetResolutionKind === "targeted" || Boolean(ta.attack || ta.save || ta.damage || ta.aoe);
      if (isTargeted && typeof openGmActionResolutionModal === "function") {
        const foundEntry = (eMap && (eMap.get((match.targetZone || "action") + ":" + _gmDetCanonKey(match.matchedName)) || eMap.get(_gmDetCanonKey(match.matchedName)))) || null;
        const tSpec = foundEntry
          ? buildGmActionTargetSpecFromEntry(foundEntry, zName, match.matchedName)
          : {
              name: match.matchedName,
              zone: zName,
              kind: ta.save ? "save" : (ta.attack ? "attack" : "special"),
              mode: (ta.damage || ta.attack || ta.save) ? "damage" : "condition",
              attack: ta.attack || null,
              save: ta.save || null,
              damageFormula: ta.damage || ta.attack?.damage || "",
              damageType: ta.damageType || ta.attack?.damageType || "",
              isMultiattack: Boolean(match.isMultiattack),
              summary: String(ta.text || ta.description || "").trim(),
              rulesText: String(ta.text || ta.description || "").trim()
            };
        tSpec.zone = zName;
        tSpec.delegatedFrom = cTitle;
        if (parentResourceId && !tSpec.resourceId) tSpec.resourceId = parentResourceId;
        if (parentLegendaryCost > 0) tSpec.legendaryCost = parentLegendaryCost;
        if (parentCost && parentCost.pool && Number(parentCost.amount) > 0) tSpec.parentCost = Object.assign({}, parentCost);
        openGmActionResolutionModal(actorId, tSpec, {
          encounter: liveEnc,
          squadId: sqShared ? sqId : null,
          actionKey: aKey,
          trigger: launchTrigger || triggerEl
        });
        return true;
      }
      if (typeof executeGmCapabilityAction === "function") {
        const capSpec = Object.assign({}, ta, {
          name: match.matchedName,
          zone: zName,
          resolutionKind: match.targetResolutionKind || "utility",
          ...(parentResourceId ? { resourceId: parentResourceId } : {}),
          ...(parentCost ? { cost: parentCost } : {}),
          ...(parentLegendaryCost > 0 ? { legendaryCost: parentLegendaryCost } : {})
        });
        const res = executeGmCapabilityAction(actorId, capSpec, { encounterId: liveEnc?.id, zone: zName, legendaryCost: parentLegendaryCost });
        refreshAndNotify(res);
        return Boolean(res && res.ok);
      }
    }
    if (match.kind === "grantedAction" && match.targetGrant) {
      const tg = match.targetGrant;
      const isTargeted = match.targetResolutionKind === "targeted" || Boolean(tg.save || tg.damage || tg.aoe);
      if (isTargeted && typeof openGmActionResolutionModal === "function") {
        const foundEntry = (eMap && (eMap.get((match.targetZone || "action") + ":" + _gmDetCanonKey(match.matchedName)) || eMap.get(_gmDetCanonKey(match.matchedName)))) || null;
        const tSpec = foundEntry
          ? buildGmActionTargetSpecFromEntry(foundEntry, zName, match.matchedName)
          : {
              name: match.matchedName,
              zone: zName,
              kind: tg.save ? "save" : "special",
              mode: (tg.damage || tg.save) ? "damage" : "condition",
              save: tg.save || null,
              damageFormula: tg.damage?.formula || "",
              damageType: tg.damage?.damageType || "",
              summary: String(tg.summary || "").trim(),
              rulesText: String(tg.summary || "").trim()
            };
        tSpec.zone = zName;
        tSpec.delegatedFrom = cTitle;
        if (parentResourceId && !tSpec.resourceId) tSpec.resourceId = parentResourceId;
        if (parentLegendaryCost > 0) tSpec.legendaryCost = parentLegendaryCost;
        if (parentCost && parentCost.pool && Number(parentCost.amount) > 0) tSpec.parentCost = Object.assign({}, parentCost);
        openGmActionResolutionModal(actorId, tSpec, {
          encounter: liveEnc,
          squadId: sqShared ? sqId : null,
          actionKey: aKey,
          trigger: launchTrigger || triggerEl
        });
        return true;
      }
      if (typeof executeGmCapabilityAction === "function") {
        const capSpec = Object.assign({}, tg, {
          name: match.matchedName,
          zone: zName,
          resolutionKind: match.targetResolutionKind || "utility",
          ...(parentResourceId && !tg.resourceId ? { resourceId: parentResourceId } : {}),
          ...(parentCost && !tg.cost ? { cost: parentCost } : {}),
          ...(parentLegendaryCost > 0 ? { legendaryCost: parentLegendaryCost } : {})
        });
        const res = executeGmCapabilityAction(actorId, capSpec, { encounterId: liveEnc?.id, zone: zName, legendaryCost: parentLegendaryCost });
        refreshAndNotify(res);
        return Boolean(res && res.ok);
      }
    }
    return false;
  };

  const namedMatches = Array.isArray(delegation.matches) && delegation.matches.length
    ? delegation.matches
    : (delegation.primaryMatch ? [delegation.primaryMatch] : []);
  if (namedMatches.length === 1) {
    return dispatchNamedMatch(namedMatches[0], triggerEl);
  }
  if (namedMatches.length > 1) {
    const shown = _gmDetShowDelegatedChoiceBar(
      opts.rowEl || triggerEl,
      "Choose action for " + cTitle + ":",
      namedMatches.map(m => ({
        key: m.matchedName || m.standardActionId || m.kind,
        label: m.matchedName || m.standardActionId || m.kind,
        onSelect: btn => dispatchNamedMatch(m, btn)
      })),
      { trigger: triggerEl }
    );
    if (shown) return true;
    return dispatchNamedMatch(namedMatches[0], triggerEl);
  }
  if (typeof _syncHostTopBarAndFeedback === "function") {
    _syncHostTopBarAndFeedback(delegation.blockedReason || ("Cannot resolve delegated action: " + cTitle + "."));
  }
  return false;
}

function _gmDetDecoratePlaySurfaceActionRows(handle, model, encounter, isSquadShared = false, squadModel = null) {
  if (!handle || !handle.slots || !model) return;
  const entryMap = _gmDetCollectModelEntryMap(model);
  const activePanel = _gmDetailUi.targetPanel && encounter && _gmDetailUi.targetPanel.encounterId === encounter.id
    ? _gmDetailUi.targetPanel
    : null;
  const activeSquadMember = isSquadShared ? _gmDetResolveActiveSquadMember(squadModel, activePanel) : null;
  const defaultSquadActorId = activeSquadMember?.id || "";
  const gateCombatant = isSquadShared
    ? (activeSquadMember?.combatant || null)
    : (model.combatant || null);
  const gateEvalCtx = isSquadShared ? null : (model.evalCtx || null);
  const gateActorId = isSquadShared ? defaultSquadActorId : model.id;
  const gateActorName = isSquadShared ? (activeSquadMember?.name || model.name || "Combatant") : (model.name || "Combatant");

  // Pass M8p.26e: Wire GM Solo #activeStatus Stand up button to live GM movement & atomic GM Undo
  if (!isSquadShared && handle.slots.activeStatus && model.combatant) {
    const moveInfo = resolveGmCombatantMovement(model.combatant, model.evalCtx || null, { encounter });
    if (moveInfo && moveInfo.prone) {
      const costFt = Math.max(0, Number(moveInfo.standCost) || 0);
      const remFt = moveInfo.zeroed ? 0 : Math.max(0, Number(moveInfo.remainingFeet) || 0);
      const isImmobilized = Boolean(moveInfo.zeroed || moveInfo.walk <= 0 || costFt <= 0);
      const isInsufficient = !isImmobilized && remFt < costFt;
      const canStand = !isImmobilized && !isInsufficient;
      const label = costFt > 0 ? ("Stand up (" + costFt + " ft)") : "Stand up";
      const reasonText = isImmobilized
        ? "Speed 0"
        : (isInsufficient ? ("Insufficient movement (" + remFt + " ft left)") : "");
      const standBtns = Array.from(handle.slots.activeStatus.querySelectorAll("button"))
        .filter(b => /^Stand up\b/i.test(String(b.textContent || "").trim()));
      for (const oldBtn of standBtns) {
        const bar = oldBtn.parentElement;
        const newBtn = oldBtn.cloneNode(false);
        newBtn.type = "button";
        newBtn.textContent = label;
        newBtn.disabled = !canStand;
        newBtn.dataset.gmStandUpBtn = "true";
        newBtn.removeAttribute("title");
        newBtn.setAttribute("aria-label", canStand
          ? ("Stand up, spend " + costFt + " ft of movement")
          : (label + " \u2014 " + (reasonText || "Unavailable")));
        if (canStand) {
          newBtn.addEventListener("click", ev => {
            ev.preventDefault();
            ev.stopPropagation();
            const liveEnc = encounter || getActiveGmEncounter();
            const res = standUpGmCombatant(model.id, { encounterId: liveEnc?.id });
            if (res && res.ok && res.changed) {
              if (typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(model.name + " stood up (\u2212" + res.costFeet + " ft).");
              }
              if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            } else if (res && !res.ok && typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback(res.reason === "immobilized"
                ? (model.name + " cannot stand up (Speed 0).")
                : (model.name + " cannot stand up (Insufficient movement)."));
            }
          });
        }
        oldBtn.replaceWith(newBtn);
        if (bar) {
          for (const existing of Array.from(bar.querySelectorAll("span.muted"))) {
            if (/Speed 0|Insufficient movement/i.test(String(existing.textContent || ""))) {
              existing.remove();
            }
          }
          if (!canStand && reasonText) {
            const reasonEl = _gmDetEl("span", { className: "muted", "data-gm-stand-up-reason": "true" }, reasonText);
            bar.appendChild(reasonEl);
          }
        }
      }
    }
  }

  const zones = [
    ["action", handle.slots.actions],
    ["bonus", handle.slots.bonus],
    ["reaction", handle.slots.reaction],
    ["special", handle.slots.freeTriggers]
  ];
  for (const [zoneName, container] of zones) {
    if (!container) continue;
    const rows = container.querySelectorAll(".swAction");
    rows.forEach((row, idx) => {
      if (row.dataset?.readiedActionRow === "true") return;
      const dsKey = _gmDetCanonKey(row.dataset?.actionKey || "");
      const dsBase = _gmDetCanonKey(row.dataset?.actionBaseKey || "");
      const titleEl = row.querySelector(".rowTrigger > b, .rowStatic > b, .swActionMain > b, .rowTrigger b, .rowStatic b, .swActionHead strong, .swActionName, .rowTrigger strong, .rowTrigger > span:first-child") || row.querySelector(".rowTrigger");
      const rawTitle = String(titleEl?.textContent || ("action-" + idx)).trim();
      const cleanRawTitle = rawTitle.replace(/\s*\*+\s*$/, "").trim();
      const cleanTitleCanon = _gmDetCanonKey(cleanRawTitle);
      const offhandMatch = zoneName === "bonus"
        ? cleanRawTitle.match(/^(.+?)\s*·\s*(off-hand|double-weapon)\s*$/i)
        : null;
      const isUnarmedRow = zoneName === "action" && cleanTitleCanon === "unarmed strike";
      const isOaRow = zoneName === "reaction" && /^opportunity attack\b/i.test(cleanRawTitle);
      const canonTitle = dsKey || cleanTitleCanon || dsBase;
      const matchedEntry = (dsKey && entryMap.get(zoneName + ":" + dsKey))
        || (cleanTitleCanon && entryMap.get(zoneName + ":" + cleanTitleCanon))
        || (offhandMatch ? null : (
          (dsKey && entryMap.get(dsKey))
          || (cleanTitleCanon && entryMap.get(cleanTitleCanon))
          || (dsBase && entryMap.get(dsBase))
          || (canonTitle && entryMap.get(canonTitle))
        ))
        || null;
      const actionKey = "ps:" + zoneName + ":" + _gmDetSlug(rawTitle) + ":" + idx;
      const isCastRow = Boolean(
        matchedEntry?.isCastTrigger ||
        /^cast a (force|tech|power)/i.test(rawTitle)
      );

      let rightCol = row.querySelector(".swActionRight, .rowActions");
      if (!rightCol) {
        rightCol = _gmDetEl("div", { className: "swActionRight" });
        row.appendChild(rightCol);
      }

      const econ = gateCombatant && typeof resolveGmTurnActionEconomy === "function"
        ? (!isSquadShared && model.turnEconomy ? model.turnEconomy : resolveGmTurnActionEconomy(gateCombatant, gateEvalCtx))
        : null;
      const extraPoolId = econ?.extraActionPoolId || "";
      const isExtraActionRow = Boolean(
        row.dataset?.extraActionRow === "true" ||
        (extraPoolId && (
          matchedEntry?.resourcePoolId === extraPoolId ||
          matchedEntry?.resourceId === extraPoolId ||
          row.querySelector('[data-resource-id="' + extraPoolId + '"]') ||
          matchedEntry?.extraAction === true ||
          (canonTitle && _gmDetCanonKey(extraPoolId) && canonTitle.replace(/\s+/g, "") === _gmDetCanonKey(extraPoolId).replace(/\s+/g, ""))
        ))
      );
      const hasSbAttackBtn = Boolean(row.querySelector("[data-sb-attack-btn]"));
      const isAttackRow = Boolean(
        zoneName === "action" && !isCastRow && !isExtraActionRow && (
          isUnarmedRow ||
          row.hasAttribute("data-weapon-idx") ||
          hasSbAttackBtn ||
          row.querySelector("[data-weapon-idx], .actionCalcBtn") ||
          matchedEntry?.kind === "weapon" ||
          matchedEntry?.targetSpec?.isWeapon ||
          Boolean(matchedEntry?.attack) ||
          (matchedEntry?.targetSpec && matchedEntry.targetSpec.attackBonus !== null && matchedEntry.targetSpec.attackBonus !== undefined) ||
          Boolean(matchedEntry?.isMultiattack)
        )
      );
      const isAttackForgoRow = row.dataset?.attackForgo === "true" || Boolean(matchedEntry?.grant?.attackForgo);
      const gateZone = isExtraActionRow ? "extraAction" : (isAttackForgoRow && zoneName === "action" ? "attackForgo" : (isAttackRow ? "attack" : zoneName));

      // Pass 7.20i.2: Capability-Driven Whitelist Dispatch (zero modal / zero Use button on informational, selfToggle, or utility rows)
      const nativeRightBtns = Array.from(rightCol.querySelectorAll("button:not(.gmTargetTriggerBtn):not(.gmUseActionBtn)"));
      const isSelfOnlyToggleRow = Boolean(
        !isAttackRow &&
        !matchedEntry?.targetSpec?.attackBonus &&
        !matchedEntry?.targetSpec?.saveAbility &&
        !(Number(matchedEntry?.targetSpec?.defaultDamage) > 0) &&
        nativeRightBtns.some(b => {
          const t = String(b.textContent || "").trim();
          return b.hasAttribute("aria-pressed") && /^(activate|end|self|allies)$/i.test(t);
        })
      );
      const hasNativeExecBtn = nativeRightBtns.some(b => {
        if (b.classList.contains("swWeaponOverrideBtn") || b.classList.contains("swPropChipBtn") || b.classList.contains("actionCalcBtn")) return false;
        const t = String(b.textContent || "").trim();
        return Boolean(t && !/^(1H|2H|Override|Melee|Thrown)$/i.test(t));
      });
      const _stdEligCap = (gateCombatant && typeof resolveGmStandardActionEligibilityCounts === "function")
        ? resolveGmStandardActionEligibilityCounts(gateCombatant, encounter)
        : null;
      const alliesCountCap = _stdEligCap ? _stdEligCap.allies.length : null;
      const zeroHpCountCap = _stdEligCap ? _stdEligCap.zeroHpUnstable.length : null;
      const iuTitleKeyCap = _gmDetCanonKey(cleanRawTitle);
      const iuEvalCap = gateEvalCtx || (gateCombatant ? buildGmActorEvalContext(gateCombatant) : null);
      const isItemUsageRow = Boolean(
        iuTitleKeyCap &&
        (!matchedEntry?.kind || (matchedEntry.kind !== "consumable" && matchedEntry.kind !== "weapon" && matchedEntry.kind !== "power")) &&
        (Array.isArray(iuEvalCap?.session?.equipped) ? iuEvalCap.session.equipped : []).some(
          it => it && !it.stored && _gmDetCanonKey(it.name) === iuTitleKeyCap && itemHasUseRule(itemRule(it.name, it), it) && !(typeof consumableSpec === "function" && consumableSpec(itemRule(it.name, it)))
        )
      );
      const isDelegatedBonusWeaponRow = Boolean(
        zoneName === "bonus" && !isCastRow && !isExtraActionRow && (
          row.dataset?.turnCondition ||
          row.dataset?.routedBonusUnlocked === "true" ||
          row.dataset?.delegatedGrantId
        ) && (
          cleanTitleCanon === "unarmed strike" ||
          row.hasAttribute("data-weapon-idx") ||
          Boolean(row.querySelector(".swActionUseBtn, [data-weapon-idx], .actionCalcBtn")) ||
          matchedEntry?.kind === "weapon" ||
          matchedEntry?.targetSpec?.isWeapon
        )
      );
      const isDelegatedBonusUnarmedRow = Boolean(isDelegatedBonusWeaponRow && cleanTitleCanon === "unarmed strike");
      const standaloneCcMatch = (!isCastRow && !isExtraActionRow && !isAttackRow && !isUnarmedRow && !offhandMatch && !isOaRow)
        ? _gmDetFindStandaloneContestedCheckGrant(row, matchedEntry, gateEvalCtx, zoneName, cleanRawTitle)
        : null;
      const dispatchCap = standaloneCcMatch
        ? { kind: "contestedCheck", showUseBtn: true, hideRow: false, instantZeroModal: false }
        : (isItemUsageRow
        ? { kind: "itemUsage", showUseBtn: true, hideRow: false, instantZeroModal: false }
        : (typeof resolveGmActionDispatchCapability === "function"
          ? resolveGmActionDispatchCapability({
              matchedEntry,
              zoneName,
              cleanRawTitle,
              isCastRow,
              isExtraActionRow,
              isAttackRow: isAttackRow || isDelegatedBonusWeaponRow,
              isAttackForgoRow,
              isObjectInteraction: row.dataset?.objectInteractionTrigger === "true",
              isUnarmedRow: isUnarmedRow || isDelegatedBonusUnarmedRow,
              offhandMatch: Boolean(offhandMatch),
              isOaRow,
              hasNativeToggle: isSelfOnlyToggleRow,
              hasNativeExec: hasNativeExecBtn,
              alliesCount: alliesCountCap,
              zeroHpCount: zeroHpCountCap
            })
          : { kind: (!isCastRow && !isExtraActionRow && !isSelfOnlyToggleRow) ? "targeted" : "informational", showUseBtn: !isCastRow && !isExtraActionRow && !isSelfOnlyToggleRow, hideRow: false, instantZeroModal: false }));

      row.setAttribute("data-gm-dispatch-kind", dispatchCap.kind || "informational");
      if (dispatchCap.hideRow) {
        row.hidden = true;
        row.setAttribute("data-gm-cap-hidden", "true");
      } else if (row.getAttribute("data-gm-cap-hidden") === "true") {
        row.hidden = false;
        row.removeAttribute("data-gm-cap-hidden");
      }

      const isPotentAptitudeRow = Boolean(
        zoneName === "bonus" &&
        cleanTitleCanon === "potent aptitude" &&
        gateCombatant &&
        typeof _gmResolvePotentAptitudeInfo === "function" &&
        _gmResolvePotentAptitudeInfo(gateCombatant, { evalCtx: gateEvalCtx })
      );
      const wantsUseBtn = Boolean(dispatchCap.showUseBtn && !dispatchCap.hideRow && !isAttackForgoRow && !isExtraActionRow && !isPotentAptitudeRow);
      const existingUseBtn = row.querySelector(".gmTargetTriggerBtn");
      if (!wantsUseBtn) {
        if (existingUseBtn) existingUseBtn.remove();
        for (const nb of rightCol.querySelectorAll('button[data-gm-unified-hidden="true"]')) {
          nb.hidden = false;
          nb.removeAttribute("data-gm-unified-hidden");
        }
      } else {
        // Hide any duplicate native one-shot Use / Spend button so strictly ONE `Use` CTA appears
        for (const nb of nativeRightBtns) {
          const nt = String(nb.textContent || "").trim();
          const isKeepUtility = nb.classList.contains("swWeaponOverrideBtn")
            || nb.classList.contains("swPropChipBtn")
            || nb.classList.contains("actionCalcBtn")
            || /^(1H|2H|Override|End)/i.test(nt)
            || (nb.getAttribute("aria-pressed") === "true");
          if (!isKeepUtility && (nb.hasAttribute("data-sb-attack-btn") || nb.classList.contains("swActionUseBtn") || /^(use|spend|attack|roll|activate)$/i.test(nt) || (matchedEntry?.kind === "consumable" && /^(use|throw|set|apply|fire|load|install|drink|eat)$/i.test(nt)))) {
            nb.hidden = true;
            nb.setAttribute("data-gm-unified-hidden", "true");
          }
        }
        const targetActorId = isSquadShared ? defaultSquadActorId : model.id;
        const isModalOpenForRow = Boolean(
          !dispatchCap.instantZeroModal &&
          activePanel &&
          activePanel.actionKey === actionKey &&
          (!isSquadShared ? activePanel.actorId === model.id : activePanel.squadId === squadModel?.squadId)
        );
        const targetDisabled = isSquadShared && !targetActorId;
        let useBtn = existingUseBtn;
        if (!useBtn) {
          useBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetTriggerBtn gmUseActionBtn"
          }, "Use");
          useBtn.addEventListener("click", ev => {
            ev.stopPropagation();
            const uctx = useBtn.__gmUseCtx;
            if (!uctx || useBtn.disabled || uctx.targetDisabled) return;
            const {
              matchedEntry: mEntry,
              dispatchCap: dCap,
              encounter: encRef,
              targetActorId: tActorId,
              gateCombatant: gCombatant,
              gateEvalCtx: gEvalCtx,
              zoneName: zName,
              cleanRawTitle: cTitle,
              offhandMatch: ohMatch,
              entryMap: eMap,
              isUnarmedRow: unarmRow,
              isOaRow: oaRow,
              gateZone: gZone,
              actionKey: aKey,
              isSquadShared: sqShared,
              squadId: sqId,
              rowEl,
              handleRef
            } = uctx;
            const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || encRef;

            // 1. Standard Action — 1-click zero-modal (Dodge, Dash, Disengage, Hide, Search, Use Object)
            if (dCap && dCap.kind === "standardActionInstant" && dCap.standardActionId) {
              const stdCtx = _createGmStandardActionExecuteContext(tActorId, liveEnc, { isSquad: sqShared, squadId: sqId || null });
              stdCtx.executeAction(dCap.standardActionId, { zone: zName, trigger: useBtn });
              return;
            }
            // 2. Standard Action — lightweight 1-step picker with zero damage UI (Guard, Help, Hide, Grapple, Shove, Escape Grapple, Stabilize)
            if (dCap && dCap.kind === "standardActionModal" && dCap.standardActionId) {
              openGmStandardActionModal(tActorId, dCap.standardActionId, {
                encounter: liveEnc,
                encounterId: liveEnc?.id || null,
                squadId: sqShared ? sqId : null,
                zone: zName,
                trigger: useBtn
              });
              return;
            }
            // 2b. Multi-Option Standard Action (Cunning Action, Commando, Nimble Escape, Nimble)
            if (dCap && dCap.kind === "standardActionMulti" && Array.isArray(dCap.standardActionIds) && dCap.standardActionIds.length >= 2) {
              openGmStandardActionModal(tActorId, "standardActionMulti", {
                encounter: liveEnc,
                encounterId: liveEnc?.id || null,
                squadId: sqShared ? sqId : null,
                zone: zName,
                trigger: useBtn,
                multiTitle: cTitle || (zName === "bonus" ? "Choose Bonus Action" : (zName === "reaction" ? "Choose Reaction" : "Choose Action")),
                multiIds: dCap.standardActionIds
              });
              return;
            }
            // 2c. Standalone contestedCheck — open #gmActionResolutionModal in contestedCheck mode (or 1-click End when toggleEffect already active)
            if (dCap && dCap.kind === "contestedCheck") {
              const ccMatch = _gmDetFindStandaloneContestedCheckGrant(rowEl, mEntry, gEvalCtx, zName, cTitle);
              if (ccMatch && ccMatch.isActive) {
                const effNames = [ccMatch.activeEffectName, ccMatch.sourceEffectName].filter(Boolean);
                const endRes = endGmStandaloneContestedEffect(tActorId, effNames, { encounterId: liveEnc?.id });
                if (typeof _syncHostTopBarAndFeedback === "function") {
                  _syncHostTopBarAndFeedback(endRes && endRes.ok ? ("Ended " + (ccMatch.activeEffectName || cTitle) + ".") : (endRes?.reason || "Unable to end effect."));
                }
                if (endRes && endRes.ok) {
                  if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                  else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
                }
                return;
              }
              if (ccMatch) {
                const ccSpec = Object.assign({}, _gmDetBuildCapabilitySpecFromEntry(mEntry, dCap, cTitle, zName), {
                  kind: "contestedCheck",
                  resolutionKind: "contestedCheck",
                  contestedCheck: ccMatch.grant.contestedCheck,
                  grant: ccMatch.grant,
                  zone: ccMatch.zone || zName,
                  freeD4Fallback: ccMatch.freeD4Fallback,
                  freeD4Source: ccMatch.freeD4Source,
                  resourceMax: ccMatch.resourceMax
                });
                openGmActionResolutionModal(tActorId, ccSpec, {
                  encounter: liveEnc,
                  actionKey: aKey,
                  squadId: sqShared ? sqId : "",
                  trigger: useBtn
                });
                return;
              }
            }
            // 3. Self-Toggle / Utility — real state + resource + cost + toggleEffect execution (Pass M7p.10f.2; M7p.57c policy-gated)
            if (dCap && (dCap.kind === "selfToggle" || dCap.kind === "utility")) {
              const capSpec = _gmDetBuildCapabilitySpecFromEntry(mEntry, dCap, cTitle, zName);
              const capPolicy = (typeof resolveGmActionTargetUiPolicy === "function")
                ? resolveGmActionTargetUiPolicy(capSpec)
                : null;
              if (capPolicy && capPolicy.needsModal === true) {
                openGmActionResolutionModal(tActorId, capSpec, {
                  encounter: liveEnc,
                  actionKey: aKey,
                  squadId: sqShared ? sqId : "",
                  trigger: useBtn
                });
                return;
              }
              if (typeof executeGmCapabilityAction === "function") {
                const res = executeGmCapabilityAction(tActorId, capSpec, { encounterId: liveEnc?.id, zone: zName });
                if (typeof _syncHostTopBarAndFeedback === "function") {
                  _syncHostTopBarAndFeedback(_gmDetFormatCapabilityActionFeedback(res));
                }
                if (res && res.ok) {
                  if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                  else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
                }
              }
              return;
            }
            // 4. Delegated — structured resolveGmDelegatedActionTarget() dispatch (Pass M7p.10f.2; zero log-only fallback)
            if (dCap && dCap.kind === "delegated") {
              const liveActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === tActorId) || gCombatant;
              const liveEval = liveActor && typeof buildGmActorEvalContext === "function"
                ? buildGmActorEvalContext(liveActor, liveEnc)
                : gEvalCtx;
              const delInput = Object.assign({}, _gmDetBuildCapabilitySpecFromEntry(mEntry, dCap, cTitle, zName), {
                resolutionKind: "delegated",
                delegateTo: dCap.delegateTo,
                delegateWeaponScope: dCap.delegateWeaponScope || mEntry?.delegateWeaponScope || "",
                delegateActionName: dCap.delegateActionName || mEntry?.delegateActionName || "",
                delegateActionNames: dCap.delegateActionNames || mEntry?.delegateActionNames || null,
                delegatePowerFilter: dCap.delegatePowerFilter || mEntry?.delegatePowerFilter || null
              });
              const delegation = (liveActor && typeof resolveGmDelegatedActionTarget === "function")
                ? resolveGmDelegatedActionTarget(liveActor, liveEnc, delInput, liveEval)
                : { ok: false, blockedReason: "Delegated action resolver unavailable." };
              _gmDetDispatchDelegatedAction(tActorId, delegation, {
                encounter: liveEnc,
                actor: liveActor,
                zone: zName,
                actionName: cTitle,
                isSquadShared: sqShared,
                squadId: sqId,
                actionKey: aKey,
                trigger: useBtn,
                rowEl,
                entryMap: eMap
              });
              return;
            }

            if (mEntry?.kind === "consumable" && !mEntry.isExplosiveOrArea && typeof openConsumableDialog === "function") {
              const liveActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === tActorId) || gCombatant;
              const actorEval = liveActor && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(liveActor) : gEvalCtx;
              if (actorEval?.profile && actorEval?.session) {
                const consAdapter = typeof createGmPlaySurfaceAdapter === "function"
                  ? createGmPlaySurfaceAdapter(tActorId, { encounterId: liveEnc?.id || encRef?.id || null })
                  : null;
                const encTargets = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : [])
                  .filter(c => c && !c.staged && !c.defeated)
                  .map(c => {
                    const ce = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(c) : null;
                    return {
                      id: c.id,
                      name: c.name,
                      hp: typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(c) : (Number(c.hp) || 0),
                      maxHp: typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 0),
                      isSelf: c.id === tActorId,
                      isDroid: Boolean(ce?.profile && typeof isDroidOrConstruct === "function" && isDroidOrConstruct(ce.profile))
                    };
                  });
                openConsumableDialog(mEntry.consumableItemId, useBtn, {
                  actor: { profile: actorEval.profile, session: actorEval.session },
                  hostAdapter: consAdapter,
                  encounterTargets: encTargets,
                  combatantId: tActorId,
                  turnSlot: mEntry.zone || zName
                });
                return;
              }
            }
            if (!mEntry?.kind || (mEntry.kind !== "consumable" && mEntry.kind !== "weapon" && mEntry.kind !== "power")) {
              const iuActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === tActorId) || gCombatant;
              const iuEval = iuActor ? buildGmActorEvalContext(iuActor) : gEvalCtx;
              const iuEq = Array.isArray(iuEval?.session?.equipped) ? iuEval.session.equipped : [];
              const iuTitleKey = _gmDetCanonKey(cTitle);
              const iuItem = iuTitleKey
                ? iuEq.find(it => it && !it.stored && _gmDetCanonKey(it.name) === iuTitleKey && itemHasUseRule(itemRule(it.name, it), it) && !(typeof consumableSpec === "function" && consumableSpec(itemRule(it.name, it))))
                : null;
              if (iuItem) {
                const iuAdapter = createGmPlaySurfaceAdapter(tActorId, { encounterId: liveEnc?.id || encRef?.id || null });
                const iuSurfaceCtx = iuAdapter
                  ? {
                      profile: iuEval.profile,
                      session: iuEval.session,
                      hostAdapter: iuAdapter,
                      mutate: (lbl, fn, meta) => iuAdapter.mutate(lbl, fn, meta)
                    }
                  : null;
                const iuEncTargets = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : [])
                  .filter(c => c && !c.staged && !c.defeated)
                  .map(c => {
                    const ce = buildGmActorEvalContext(c);
                    return {
                      id: c.id,
                      name: c.name,
                      hp: getCombatantLiveHp(c),
                      maxHp: getCombatantLiveMaxHp(c),
                      isSelf: c.id === tActorId,
                      isDroid: Boolean(ce?.profile && isDroidOrConstruct(ce.profile))
                    };
                  });
                const iuPreActId = useBtn.closest(".swAction")?.dataset?.preselectedActivityId || "";
                ensureItemUsageLoaded().then(() => {
                  if (typeof openItemUsageModal === "function") {
                    openItemUsageModal(iuItem.id || iuItem, {
                      trigger: useBtn,
                      surfaceCtx: iuSurfaceCtx,
                      actor: { profile: iuEval.profile, session: iuEval.session },
                      getActor: iuAdapter?.getActor,
                      getTurnEconomy: iuAdapter?.getTurnEconomy,
                      hostUndo: iuAdapter?.undo,
                      combatantId: tActorId,
                      encounterTargets: iuEncTargets,
                      ...(iuPreActId ? { preselectedActivityId: iuPreActId } : {})
                    });
                  }
                });
                return;
              }
            }
            const spec = mEntry?.kind === "consumable" && mEntry.isExplosiveOrArea
              ? Object.assign({ kind: "consumable", sourceKind: "consumable", consumableItemId: mEntry.consumableItemId, name: mEntry.title, zone: mEntry.zone || zName }, mEntry.targetSpec || {})
              : buildGmActionTargetSpecFromEntry(mEntry, zName, cTitle);
            if (spec.name) {
              spec.name = String(spec.name).replace(/\s*\*+\s*$/, "").trim() || cTitle;
            }
            if (ohMatch) {
              const baseWepName = ohMatch[1].replace(/\s*\*+\s*$/, "").trim();
              const modeKey = /double-weapon/i.test(ohMatch[2]) ? "dwf" : "twf";
              const baseActionEntry = eMap.get("action:" + _gmDetCanonKey(baseWepName)) || eMap.get(_gmDetCanonKey(baseWepName)) || null;
              spec.sourceKind = "weapon";
              spec.isWeapon = true;
              spec.weaponName = baseWepName;
              spec.offhandMode = modeKey;
              spec.zone = "bonus";
              if (!spec.itemId && baseActionEntry?.targetSpec?.itemId) spec.itemId = baseActionEntry.targetSpec.itemId;
              if (spec.isMelee === undefined && baseActionEntry?.targetSpec?.isMelee !== undefined) spec.isMelee = baseActionEntry.targetSpec.isMelee;
              if (spec.isRanged === undefined && baseActionEntry?.targetSpec?.isRanged !== undefined) spec.isRanged = baseActionEntry.targetSpec.isRanged;
            } else if (unarmRow) {
              spec.sourceKind = "weapon";
              spec.isWeapon = true;
              spec.weaponName = "unarmed";
              spec.isMelee = true;
              spec.isRanged = false;
              spec.attackRange = "melee";
              spec.zone = "attack";
            } else if (oaRow) {
              const sumEl = rowEl.querySelector(".actionCalcBtn, .rowTrigger > small, .rowStatic > small, small.muted");
              const sumText = String(sumEl?.textContent || "").trim();
              const firstSeg = sumText.split(/\s*·\s*/)[0].replace(/\s*\*+\s*$/, "").trim();
              const oaActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants.find(c => c && c.id === tActorId) : null) || null;
              const oaEval = (oaActor && typeof buildGmActorEvalContext === "function") ? buildGmActorEvalContext(oaActor) : null;
              let oaNatName = "";
              if (oaEval?.profile && !oaEval.profile.isStatblock && typeof unarmedWeaponStats === "function") {
                try {
                  oaNatName = String(unarmedWeaponStats(oaEval.profile, Boolean(oaEval.session?.rage), oaEval.session)?.naturalWeaponName || "").trim();
                } catch {}
              }
              const isUnarmedOa = !firstSeg
                || /^unarmed strike$/i.test(firstSeg)
                || /^unavailable\b/i.test(firstSeg)
                || (Boolean(oaNatName) && firstSeg.toLowerCase() === oaNatName.toLowerCase());
              const oaBaseEntry = !isUnarmedOa
                ? (eMap.get("action:" + _gmDetCanonKey(firstSeg)) || eMap.get(_gmDetCanonKey(firstSeg)) || null)
                : null;
              const oaBaseSpec = oaBaseEntry?.targetSpec || null;
              const oaIsMelee = isUnarmedOa
                ? true
                : (oaBaseSpec?.isMelee !== undefined
                  ? Boolean(oaBaseSpec.isMelee)
                  : (oaBaseSpec?.isRanged ? false : true));
              const oaIsRanged = isUnarmedOa
                ? false
                : (oaBaseSpec?.isRanged !== undefined
                  ? Boolean(oaBaseSpec.isRanged)
                  : !oaIsMelee);
              spec.sourceKind = "weapon";
              spec.isWeapon = true;
              spec.isOpportunityAttack = true;
              spec.isMelee = oaIsMelee;
              spec.isRanged = oaIsRanged;
              spec.attackRange = oaIsMelee ? "melee" : (oaIsRanged ? "ranged" : "");
              spec.zone = "reaction";
              spec.weaponName = isUnarmedOa ? "unarmed" : firstSeg;
              if (oaBaseSpec?.itemId) spec.itemId = oaBaseSpec.itemId;
              if (oaBaseSpec?.extraDisadvantageSource) {
                spec.extraDisadvantageSource = oaBaseSpec.extraDisadvantageSource;
              } else if (!oaIsMelee && oaEval?.profile && typeof resolveDefenseEffects === "function") {
                try {
                  const rTraits = (resolveDefenseEffects(oaEval.profile, oaEval.session)?.combatTraits || [])
                    .filter(ct => ct?.kind === "allowRangedOpportunityAttack");
                  const rHits = rTraits.filter(ct => {
                    const wg = _gmDetCanonKey(ct.weaponGroup || "");
                    return !wg
                      ? Boolean(oaIsRanged)
                      : (wg === "blaster"
                        ? Boolean(oaBaseSpec?.isBlaster)
                        : _gmDetCanonKey(oaBaseSpec?.weaponGroup || "") === wg);
                  });
                  if (rHits.length && rHits.every(ct => ct.disadvantage)) {
                    const disSrc = rHits.map(ct => ct.sourceName || (typeof ct.source === "string" ? ct.source : ct.source?.name) || "").find(Boolean) || "Ranged opportunity attack";
                    spec.extraDisadvantageSource = disSrc;
                  }
                } catch {}
              }
            }
            if (gZone === "attack" && (!spec.zone || spec.zone === "action")) {
              spec.zone = "attack";
            }
            const prePolicy = (typeof resolveGmActionTargetUiPolicy === "function")
              ? resolveGmActionTargetUiPolicy(spec)
              : null;
            if (prePolicy && prePolicy.needsModal === false && !ohMatch && !unarmRow && !oaRow && typeof executeGmCapabilityAction === "function") {
              const capSpec = (dCap && typeof _gmDetBuildCapabilitySpecFromEntry === "function")
                ? _gmDetBuildCapabilitySpecFromEntry(mEntry, dCap, cTitle, zName)
                : Object.assign({}, spec, { zone: zName });
              const capRes = executeGmCapabilityAction(tActorId, capSpec, { encounterId: liveEnc?.id, zone: zName });
              if (typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(_gmDetFormatCapabilityActionFeedback(capRes));
              }
              if (capRes && capRes.ok) {
                if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              }
              return;
            }
            const isRoutedFollowUp = Boolean(row.dataset?.routedBonusUnlocked === "true" || mEntry?.routedBonusUnlocked);
            if (isRoutedFollowUp) {
              const fuGrantId = String(row.dataset?.delegatedGrantId || mEntry?.id || "").trim();
              const fuKeys = Array.from(new Set([fuGrantId, mEntry?.canonicalKey, mEntry?.title, cTitle].filter(Boolean).map(k => String(k).trim())));
              spec.isFollowUpAttack = true;
              spec.followUpDepth = 1;
              if (fuGrantId) spec.followUpGrantId = fuGrantId;
              if (fuKeys.length) spec.followUpGrantKeys = fuKeys;
            }
            openGmActionResolutionModal(tActorId, spec, {
              encounter: liveEnc,
              actionKey: aKey,
              squadId: sqShared ? sqId : "",
              trigger: useBtn,
              ...(isRoutedFollowUp ? { isFollowUpAttack: true, followUpDepth: 1 } : {})
            });
          });
          rightCol.appendChild(useBtn);
        }
        if (dispatchCap.instantZeroModal) {
          useBtn.removeAttribute("aria-haspopup");
          useBtn.classList.add("is-instant-zero-modal");
        } else {
          useBtn.setAttribute("aria-haspopup", "dialog");
          useBtn.classList.remove("is-instant-zero-modal");
        }
        useBtn.classList.toggle("is-active", isModalOpenForRow);
        useBtn.disabled = targetDisabled;
        useBtn.removeAttribute("title");
        if (targetDisabled) useBtn.setAttribute("aria-label", "Use " + cleanRawTitle + " (no active squad members)");
        else useBtn.removeAttribute("aria-label");
        useBtn.setAttribute("data-gm-use-action-btn", actionKey);
        useBtn.setAttribute("data-gm-target-action-btn", actionKey);
        useBtn.setAttribute("data-gm-dispatch-kind", dispatchCap.kind || "targeted");
        useBtn.textContent = (standaloneCcMatch && standaloneCcMatch.isActive) ? "End" : "Use";
        useBtn.__gmUseCtx = {
          matchedEntry,
          dispatchCap,
          encounter,
          targetActorId,
          targetDisabled,
          gateCombatant,
          gateEvalCtx,
          zoneName,
          cleanRawTitle,
          offhandMatch,
          entryMap,
          isUnarmedRow,
          isOaRow,
          gateZone,
          actionKey,
          isSquadShared,
          squadId: squadModel?.squadId || "",
          rowEl: row,
          handleRef: handle
        };
      }

      row.setAttribute("data-gm-action-key", actionKey);
      row.setAttribute("data-gm-gate-zone", gateZone);
      if (isSquadShared && gateActorId) {
        row.setAttribute("data-gm-squad-active-actor", gateActorId);
      }

      // Pass 7.17n / 7.17u / 7.17z.9b: Rules-wired exhausted-slot, lockout & Multiattack quota gating via canGmUseActionZone()
      if (gateCombatant && typeof canGmUseActionZone === "function") {
        const gateOpts = { evalCtx: gateEvalCtx };
        if (econ?.multiattackState?.activeMode && !matchedEntry?.isMultiattack && (gateZone === "attack" || gateZone === "action")) {
          gateOpts.multiattackAction = _gmDetBuildMultiattackCandidate(matchedEntry, rawTitle, zoneName, isAttackRow);
        }
        const gate = canGmUseActionZone(gateCombatant, gateZone, gateOpts);
        if (!gate.allowed) {
          row.classList.add("is-gm-slot-exhausted");
          row.setAttribute("data-gm-slot-exhausted", "true");
          const tip = gate.tooltip || gate.reason || "Action slot exhausted.";
          row.setAttribute("data-gm-slot-exhausted-reason", tip);
          const isActiveActionGroup = row.classList.contains("is-action-group") && row.classList.contains("is-group-active");
          for (const btn of rightCol.querySelectorAll("button")) {
            if (btn.getAttribute("data-gm-unified-hidden") === "true") continue;
            const btnText = String(btn.textContent || "").trim();
            const isEndToggle = (btn.getAttribute("aria-pressed") === "true" && /^end\b/i.test(btnText)) || /^end$/i.test(btnText);
            const isActiveGroupManageBtn = isActiveActionGroup && /^(choose|switch)$/i.test(btnText);
            const isNonSlotUtility = btn.classList.contains("swWeaponOverrideBtn")
              || btn.classList.contains("swPropChipBtn")
              || btn.classList.contains("actionCalcBtn")
              || /^(1H|2H|Override)\b/i.test(btnText);
            if (isEndToggle || isActiveGroupManageBtn || isNonSlotUtility) {
              if (btn.getAttribute("data-gm-slot-hidden") === "true") {
                btn.hidden = false;
                btn.disabled = false;
                btn.removeAttribute("data-gm-slot-hidden");
                btn.removeAttribute("title");
              }
              continue;
            }
            btn.hidden = true;
            btn.disabled = true;
            btn.setAttribute("data-gm-slot-hidden", "true");
            btn.removeAttribute("title");
          }
        } else {
          row.classList.remove("is-gm-slot-exhausted");
          row.removeAttribute("data-gm-slot-exhausted");
          row.removeAttribute("data-gm-slot-exhausted-reason");
          for (const btn of rightCol.querySelectorAll('button[data-gm-slot-hidden="true"]')) {
            btn.hidden = false;
            btn.disabled = false;
            btn.removeAttribute("data-gm-slot-hidden");
            btn.removeAttribute("title");
          }
          if (isPotentAptitudeRow && typeof grantGmPotentAptitudeToAlly === "function" && gateActorId) {
            rightCol.__gmPotentAptitudeCtx = { encounter, gateActorId, gateActorName, gateCombatant, gateEvalCtx };
            if (rightCol.dataset.gmPotentAptitudeBound !== "1") {
              rightCol.dataset.gmPotentAptitudeBound = "1";
              rightCol.addEventListener("click", ev => {
                const targetBtn = ev.target && typeof ev.target.closest === "function"
                  ? ev.target.closest("button:not(.gmTargetTriggerBtn)")
                  : null;
                if (!targetBtn || !rightCol.contains(targetBtn) || targetBtn.disabled) return;
                const pctx = rightCol.__gmPotentAptitudeCtx;
                if (!pctx || !pctx.gateActorId) return;
                ev.preventDefault();
                ev.stopPropagation();
                ev.stopImmediatePropagation();
                openGmPotentAptitudeGrantModal(pctx, targetBtn);
              }, true);
            }
          } else if (isExtraActionRow && typeof grantGmExtraAction === "function" && gateActorId) {
            rightCol.__gmExtraActionCtx = { gateActorId, gateActorName };
            if (rightCol.dataset.gmExtraActionBound !== "1") {
              rightCol.dataset.gmExtraActionBound = "1";
              rightCol.addEventListener("click", ev => {
                const targetBtn = ev.target && typeof ev.target.closest === "function"
                  ? ev.target.closest("button:not(.gmTargetTriggerBtn)")
                  : null;
                if (!targetBtn || !rightCol.contains(targetBtn) || targetBtn.disabled) return;
                const ectx = rightCol.__gmExtraActionCtx;
                if (!ectx || !ectx.gateActorId) return;
                ev.preventDefault();
                ev.stopPropagation();
                ev.stopImmediatePropagation();
                const res = grantGmExtraAction(ectx.gateActorId);
                if (res && res.ok) {
                  if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                  else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
                  if (typeof _syncHostTopBarAndFeedback === "function") {
                    _syncHostTopBarAndFeedback(ectx.gateActorName + ": +1 Action granted.");
                  }
                }
              }, true);
            }
          } else if (
            !isCastRow &&
            (gateZone === "action" || gateZone === "attack" || gateZone === "bonus" || gateZone === "reaction") &&
            typeof setGmPlaySurfacePendingTurnSlot === "function" &&
            Boolean(gateActorId)
          ) {
            // Pass 7.17u / 7.20h: Capture-phase listener on rightCol reads live __gmSlotCtx for idempotent re-decoration.
            rightCol.__gmSlotCtx = { encounter, gateActorId, gateZone, gateCombatant };
            if (rightCol.dataset.gmTurnSlotBound !== "1") {
              rightCol.dataset.gmTurnSlotBound = "1";
              rightCol.addEventListener("click", ev => {
                const sctx = rightCol.__gmSlotCtx;
                if (!sctx) return;
                const btn = ev.target && ev.target.closest ? ev.target.closest("button") : null;
                if (!btn || !rightCol.contains(btn) || btn.classList.contains("gmTargetTriggerBtn")) return;
                const btnText = String(btn.textContent || "").trim();
                const isEndToggle = (btn.getAttribute("aria-pressed") === "true" && /^end\b/i.test(btnText)) || /^end$/i.test(btnText);
                const parentActionRow = btn.closest ? btn.closest(".swAction") : null;
                const isActiveGroupManageBtn = Boolean(parentActionRow && parentActionRow.classList.contains("is-action-group") && parentActionRow.classList.contains("is-group-active") && /^(choose|switch)$/i.test(btnText));
                const isStanceOrOverride = btn.classList.contains("swWeaponOverrideBtn")
                  || btn.classList.contains("swPropChipBtn")
                  || btn.classList.contains("actionCalcBtn")
                  || /^(1H|2H|Override)/i.test(btnText);
                if (isEndToggle || isActiveGroupManageBtn || isStanceOrOverride) return;
                const liveEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : sctx.encounter;
                const liveActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === sctx.gateActorId) || sctx.gateCombatant;
                if (liveActor && typeof canGmUseActionZone === "function") {
                  const liveGate = canGmUseActionZone(liveActor, sctx.gateZone);
                  if (!liveGate.allowed) {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    if (typeof _syncHostTopBarAndFeedback === "function") {
                      _syncHostTopBarAndFeedback(liveGate.reason || "Action slot exhausted.");
                    }
                    return;
                  }
                }
                setGmPlaySurfacePendingTurnSlot(sctx.gateActorId, sctx.gateZone);
                Promise.resolve().then(() => {
                  if (typeof clearGmPlaySurfacePendingTurnSlot === "function") {
                    clearGmPlaySurfacePendingTurnSlot(sctx.gateActorId);
                  }
                });
              }, true);
            }
          }
        }
      }
    });
  }

  // Pass M7p.58c2: Smart initiative & first-turn/first-round filtering on active GM Solo & Squad Play Surfaces
  if (typeof applyInitiativeActionFilterToContainers === "function") {
    const filterContainers = {
      action: handle.slots.actions || null,
      bonus: handle.slots.bonus || null,
      reaction: handle.slots.reaction || null,
      free: handle.slots.freeTriggers || null,
      freeWrap: handle.slots.freeTriggersWrap || null
    };
    if (!encounter || encounter.started !== true || !gateCombatant) {
      applyInitiativeActionFilterToContainers(filterContainers, { active: false });
    } else {
      const filterEcon = (!isSquadShared && model.turnEconomy)
        ? model.turnEconomy
        : (typeof resolveGmTurnActionEconomy === "function" ? resolveGmTurnActionEconomy(gateCombatant, gateEvalCtx) : null);
      let isOnTurn = true;
      if (encounter.activeTurnKey && typeof getGmTurnCombatants === "function") {
        const activeTurnMembers = getGmTurnCombatants(encounter, encounter.activeTurnKey, { activeOnly: true });
        isOnTurn = activeTurnMembers.some(c => c && c.id === gateCombatant.id);
      }
      const filterRound = Math.max(1, Number(encounter.round) || 1);
      const filterHasActed = Boolean(gateCombatant.hasActedInCombat);
      const filterSurprised = Boolean(
        filterEcon?.surprised ||
        (gateCombatant.surprised && !(typeof hasGmCombatantNoSurprise === "function" && hasGmCombatantNoSurprise(gateCombatant)))
      );
      applyInitiativeActionFilterToContainers(filterContainers, {
        active: true,
        timingOnly: true,
        showEmptyCues: false,
        showUnavailable: false,
        isOnTurn,
        round: filterRound,
        hasActedInCombat: filterHasActed,
        surprised: filterSurprised,
        econ: filterEcon,
        turnEconomy: gateCombatant.turnEconomy || null
      });
      // Pass M8p.27e: Evaluate turnCondition gating on GM Solo/Squad #bonus rows
      if (handle.slots.bonus && typeof evaluateTurnCondition === "function") {
        const hideUnavailCond = typeof getHideUnavailableConditionalActions === "function"
          ? Boolean(getHideUnavailableConditionalActions())
          : true;
        const bonusRows = Array.from(handle.slots.bonus.querySelectorAll(".swAction"));
        for (const bRow of bonusRows) {
          if (!bRow || bRow.getAttribute("data-gm-cap-hidden") === "true") continue;
          const rawTc = bRow.dataset?.turnCondition;
          if (!rawTc) continue;
          if (filterEcon?.canContinueBonusAttack && bRow.dataset?.offhandAttack === "true") continue;
          let parsedTc = null;
          try { parsedTc = JSON.parse(rawTc); } catch (_) { parsedTc = null; }
          if (!parsedTc) continue;
          const tcRes = evaluateTurnCondition(parsedTc, filterEcon, {
            profile: gateEvalCtx?.profile || null,
            session: gateEvalCtx?.session || null,
            turnEconomy: gateCombatant.turnEconomy || null
          });
          if (tcRes && !tcRes.met) {
            const reason = tcRes.reason || "Condition unmet";
            bRow.dataset.turnUnavailableReason = reason;
            if (hideUnavailCond) {
              bRow.hidden = true;
            } else {
              bRow.hidden = false;
              bRow.classList.add("is-turn-unavailable");
              if (!bRow.querySelector(".actionReqPill[data-turn-cond-pill='true'], .actionReqPill[data-player-init-req='true']")) {
                if (typeof _playerInitAppendReqPill === "function") {
                  _playerInitAppendReqPill(bRow, reason);
                  const appended = bRow.querySelector(".actionReqPill[data-player-init-req='true']");
                  if (appended) appended.dataset.turnCondPill = "true";
                } else {
                  const sub = bRow.querySelector(".swActionSub") || bRow.querySelector(".swActionLeft") || bRow;
                  if (sub) {
                    const pill = document.createElement("span");
                    pill.className = "actionReqPill is-turn-unavailable";
                    pill.dataset.turnCondPill = "true";
                    pill.textContent = reason;
                    sub.append(pill);
                  }
                }
              }
              bRow.querySelectorAll(".gmUseActionBtn, .swActionUseBtn").forEach(btn => {
                if (btn.dataset.tcPrevDisabled === undefined) btn.dataset.tcPrevDisabled = String(Boolean(btn.disabled));
                btn.disabled = true;
              });
            }
          } else {
            bRow.hidden = false;
            bRow.classList.remove("is-turn-unavailable");
            delete bRow.dataset.turnUnavailableReason;
            bRow.querySelectorAll(".actionReqPill[data-turn-cond-pill='true'], .actionReqPill[data-player-init-req='true']").forEach(el => el.remove());
            bRow.querySelectorAll(".gmUseActionBtn, .swActionUseBtn").forEach(btn => {
              if (btn.dataset.tcPrevDisabled !== undefined) {
                btn.disabled = btn.dataset.tcPrevDisabled === "true";
                delete btn.dataset.tcPrevDisabled;
              }
            });
          }
        }
      }
    }
  }
}

let _gmOverridesMenuOpen = false;
let _gmOverridesMenuGlobalWired = false;

function _gmGetOverridesMenuElements() {
  return {
    btn: document.getElementById("gmOverridesMenuBtn"),
    panel: document.getElementById("gmOverridesMenuPanel")
  };
}

function _gmGetEnabledOverridesMenuItems(panel) {
  if (!panel) return [];
  return [...panel.querySelectorAll('[role="menuitem"]')].filter(el => (
    !el.disabled && !el.hidden && !el.closest("[hidden]")
  ));
}

function setGmOverridesMenuOpen(open, opts = {}) {
  const { btn, panel } = _gmGetOverridesMenuElements();
  if (!btn || !panel) {
    _gmOverridesMenuOpen = false;
    return false;
  }
  const next = Boolean(open);
  if (next && typeof setGmEncounterMenuOpen === "function") {
    setGmEncounterMenuOpen(false);
  }
  _gmOverridesMenuOpen = next;
  panel.style.left = "";
  panel.style.right = "";
  panel.classList.remove("align-left");
  panel.hidden = !next;
  btn.setAttribute("aria-expanded", String(next));

  if (next) {
    const pr = panel.getBoundingClientRect();
    const vw = document.documentElement.clientWidth || window.innerWidth || 1280;
    if (pr.left < 12) {
      panel.classList.add("align-left");
      const prLeft = panel.getBoundingClientRect();
      if (prLeft.right > vw - 12) {
        panel.style.left = Math.round((vw - 12) - prLeft.right) + "px";
      }
    } else if (pr.right > vw - 12) {
      panel.style.right = Math.round(pr.right - (vw - 12)) + "px";
    }
    if (opts.focusMode) {
      const items = _gmGetEnabledOverridesMenuItems(panel);
      if (items.length) {
        (opts.focusMode === "last" ? items[items.length - 1] : items[0]).focus();
      }
    }
  } else if (opts.restoreFocus) {
    btn.focus();
  }
  return next;
}

function _gmEnsureOverridesMenuGlobalListeners() {
  if (_gmOverridesMenuGlobalWired || typeof document === "undefined") return;
  _gmOverridesMenuGlobalWired = true;
  document.addEventListener("click", event => {
    if (!_gmOverridesMenuOpen) return;
    const { btn, panel } = _gmGetOverridesMenuElements();
    if (!panel || panel.hidden) {
      _gmOverridesMenuOpen = false;
      return;
    }
    if (!panel.contains(event.target) && event.target !== btn && !(btn && btn.contains(event.target))) {
      setGmOverridesMenuOpen(false);
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && _gmOverridesMenuOpen) {
      event.preventDefault();
      setGmOverridesMenuOpen(false, { restoreFocus: true });
    }
  });
}

function _gmWireOverridesMenuEvents(btn, panel) {
  if (!btn || !panel) return;
  _gmEnsureOverridesMenuGlobalListeners();
  btn.addEventListener("click", event => {
    event.stopPropagation();
    setGmOverridesMenuOpen(panel.hidden);
  });
  btn.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setGmOverridesMenuOpen(true, { focusMode: "first" });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setGmOverridesMenuOpen(true, { focusMode: "last" });
    }
  });
  panel.addEventListener("keydown", event => {
    const items = _gmGetEnabledOverridesMenuItems(panel);
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(idx + 1 + items.length) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === "Tab") {
      setGmOverridesMenuOpen(false);
    }
  });
}

function _gmFormatSpecialPoolChipLabel(pool) {
  const scope = String(pool?.scope || "").trim();
  const rawLbl = String(pool?.label || "Special").trim();
  const allowedJoined = Array.isArray(pool?.allowedActions) ? pool.allowedActions.join(" ") : "";
  let prefix = "";
  if (scope === "opportunityAttack") {
    prefix = "Opportunity Attack Special";
  } else if (/allie|ally/i.test(rawLbl) || /allie|ally/i.test(allowedJoined)) {
    prefix = "Allied Special";
  } else if (/\bspecial\b/i.test(rawLbl)) {
    prefix = rawLbl;
  } else {
    const shortName = rawLbl.length > 18 ? rawLbl.slice(0, 17).trim() + "…" : rawLbl;
    prefix = shortName + " Special";
  }
  const countTxt = pool.cadence === "everyOtherTurn"
    ? (pool.available ? "1/turn" : "0/turn")
    : (pool.remaining + "/" + pool.max);
  return prefix + " " + countTxt;
}

function _gmShowMovementInfoModal(model, moveInfo, triggerEl) {
  if (!moveInfo) return;
  const facts = [
    ["Combatant", model.name],
    ["Base Walk Speed", moveInfo.baseWalk + " ft"],
    ["Live Movement", moveInfo.walk + " ft"]
  ];
  if (moveInfo.zeroReason) facts.push(["Speed Set to 0", moveInfo.zeroReason]);
  if (moveInfo.slowedLevel > 0) facts.push(["Slowed", "Level " + moveInfo.slowedLevel + " (−" + (10 * moveInfo.slowedLevel) + " ft)"]);
  const dashMult = 1 + (Number(moveInfo.dashCount) || (moveInfo.dashed ? 1 : 0));
  if (moveInfo.dashed) facts.push(["Dash", dashMult + "× movement this turn"]);
  if (moveInfo.prone && moveInfo.standCost > 0) {
    facts.push(["Stand from Prone", "Costs " + moveInfo.standCost + " ft (" + moveInfo.afterStandWalk + " ft remaining)"]);
  } else if (moveInfo.walk > 0 && !moveInfo.zeroed) {
    const baseForStand = Math.max(0, Number(moveInfo.baseWalk) || Number(moveInfo.walk) || 0);
    const estStandCost = moveInfo.standCost > 0 ? moveInfo.standCost : Math.floor(baseForStand / 2);
    if (estStandCost > 0) facts.push(["Stand from Prone", estStandCost + " ft"]);
  }
  const j = moveInfo.jump;
  if (j && typeof j === "object") {
    const abTxt = j.ability + " " + j.abilityScore;
    facts.push(["Long jump", j.runningStartFeet === 0
      ? (j.longRunning + " ft (no running start needed · " + abTxt + ")")
      : (j.longRunning + " ft running (" + j.runningStartFeet + " ft start) · " + j.longStanding + " ft standing (" + abTxt + ")")]);
    const modSign = (Number(j.abilityMod) || 0) >= 0 ? "+" : "−";
    const modAbs = Math.abs(Number(j.abilityMod) || 0);
    const modPart = (j.highJumpModMultiplier > 1 ? (j.highJumpModMultiplier + " × ") : "") + j.ability + " " + modSign + modAbs;
    const formulaTxt = "3 + " + modPart;
    facts.push(["High jump", j.runningStartFeet === 0
      ? (j.highRunning + " ft (no running start needed · " + formulaTxt + ")")
      : (j.highRunning + " ft running (" + j.runningStartFeet + " ft start) · " + j.highStanding + " ft standing (" + formulaTxt + ")")]);
    if (Array.isArray(j.sources) && j.sources.length) {
      const wrap = document.createElement("span");
      j.sources.forEach((src, idx) => {
        if (idx > 0) wrap.append(document.createTextNode(" · "));
        const label = src.label || "Effect";
        wrap.append(
          src.sourceObj && typeof createRuleLink === "function"
            ? createRuleLink(label, src.sourceObj, { profile: model.evalCtx?.profile, session: model.evalCtx?.session })
            : document.createTextNode(label),
          src.detail ? document.createTextNode(" (" + src.detail + ")") : document.createTextNode("")
        );
      });
      facts.push(["Jump modifiers", wrap]);
    }
  }
  for (const [mk, mv] of Object.entries(moveInfo.modes || {})) {
    facts.push([mk.charAt(0).toUpperCase() + mk.slice(1) + " Speed", (moveInfo.zeroed ? 0 : (moveInfo.dashed ? mv * dashMult : mv)) + " ft"]);
  }
  showInfo("Movement: " + model.name, facts, moveInfo.detail || "Current tabletop movement allowance.", { trigger: triggerEl || null });
}

function _renderGmOverridesMenu(model, encounter, opts = {}) {
  const liveEnc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  const soloCombatant = opts.soloCombatant || model.combatant || null;
  const econ = (soloCombatant && typeof resolveGmTurnActionEconomy === "function"
    ? resolveGmTurnActionEconomy(soloCombatant, model.evalCtx, { encounter: liveEnc })
    : null) || model.turnEconomy || null;
  const moveInfo = soloCombatant && typeof resolveGmCombatantMovement === "function"
    ? resolveGmCombatantMovement(soloCombatant, model.evalCtx, { encounter: liveEnc })
    : null;
  const keepOpen = Boolean(opts.keepOpen);

  const econItems = [];

  // 1. Non-pip economy overrides only (pip-tracked slots toggle directly via .pip.is-turn-pip in #gmTurnControlBar)
  if (econ) {
    const actionBlocked = Boolean(econ.lockedOut || econ.actionBlockedByShocked);

    // 1c. Refund forgone attack override (when attackForgo was used this turn)
    if (econ && econ.forgoneAttacks > 0 && !actionBlocked) {
      const afGrants = model.evalCtx?.profile && model.evalCtx?.session && typeof resolveActorAttackForgoGrants === "function"
        ? resolveActorAttackForgoGrants(model.evalCtx.profile, model.evalCtx.session)
        : [];
      const afSpec = afGrants[0]?.attackForgo || null;
      const afRefBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMenuItem gmOverridesSubItem",
        role: "menuitem",
        "data-gm-override-slot": "attackForgo"
      }, [
        _gmDetEl("span", null, "Refund forgone attack"),
        _gmDetEl("span", { className: "gmOverridesItemMeta" }, econ.forgoneAttacks + " forgone")
      ]);
      afRefBtn.addEventListener("click", () => {
        if (typeof refundGmTurnSlot !== "function") return;
        const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => refundGmTurnSlot(model.id, "attackForgo", {
          count: 1,
          attackForgo: afSpec,
          movePerAttackFeet: afSpec ? afSpec.movePerAttackFeet : 10,
          noOpportunityAttacks: afSpec ? afSpec.noOpportunityAttacks : Boolean(econ.noOpportunityAttacksMoveFeet > 0)
        }));
        if (res && res.ok) {
          _gmPatchSoloControlsOrRender(model.id, { econOnly: true, keepOverridesOpen: true, focusSelector: "#gmOverridesMenuBtn" });
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(model.name + ": Refunded forgone attack.");
          }
        }
      });
      econItems.push(afRefBtn);
    }

    // 3c. Stackable Dash refund (Pass M7p.49g)
    const gmDashCount = Math.max(0, Number(moveInfo?.dashCount ?? econ?.dashCount) || (moveInfo?.dashed || econ?.dashed ? 1 : 0));
    if (gmDashCount > 0 && typeof refundGmTurnSlot === "function") {
      const dashRefBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMenuItem",
        role: "menuitem",
        "data-gm-override-slot": "dash"
      }, [
        _gmDetEl("span", null, "Refund Dash"),
        _gmDetEl("span", { className: "gmOverridesItemMeta" }, "Dash " + (1 + gmDashCount) + "×")
      ]);
      dashRefBtn.addEventListener("click", () => {
        const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => refundGmTurnSlot(model.id, "dash", { encounterId: liveEnc?.id }));
        if (res && res.ok) {
          _gmPatchSoloControlsOrRender(model.id, {
            econOnly: true,
            keepOverridesOpen: true,
            focusSelector: gmDashCount > 1 ? '[data-gm-override-slot="dash"]' : "#gmOverridesMenuBtn"
          });
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(model.name + ": Dash refunded.");
          }
        }
      });
      econItems.push(dashRefBtn);
    }
  }

  // 6. Movement details / override
  if (moveInfo) {
    if (moveInfo.prone) {
      const costFt = Math.max(0, Number(moveInfo.standCost) || 0);
      const remFt = moveInfo.zeroed ? 0 : Math.max(0, Number(moveInfo.remainingFeet) || 0);
      const isImmobilized = Boolean(moveInfo.zeroed || moveInfo.walk <= 0 || costFt <= 0);
      const isInsufficient = !isImmobilized && remFt < costFt;
      const canStand = !isImmobilized && !isInsufficient;
      const standLabel = costFt > 0 ? ("Stand up (" + costFt + " ft)") : "Stand up";
      const metaText = isImmobilized
        ? "Speed 0"
        : (isInsufficient ? ("Insufficient movement · " + remFt + " ft left") : (remFt + " ft left"));
      const standBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMenuItem",
        role: "menuitem",
        disabled: !canStand,
        "aria-label": canStand ? ("Stand up, spend " + costFt + " ft of movement") : (standLabel + " — " + metaText),
        "data-gm-override-stand-up": "true"
      }, [
        _gmDetEl("span", null, standLabel),
        _gmDetEl("span", { className: "gmOverridesItemMeta" }, metaText)
      ]);
      if (canStand) {
        standBtn.addEventListener("click", () => {
          const res = standUpGmCombatant(model.id, { encounterId: liveEnc?.id });
          if (res && res.ok && res.changed) {
            setGmOverridesMenuOpen(false);
            if (typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback(model.name + " stood up (−" + res.costFeet + " ft).");
            }
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          }
        });
      }
      econItems.push(standBtn);
    } else if (!soloCombatant?.defeated) {
      const dropBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMenuItem",
        role: "menuitem",
        "data-gm-override-drop-prone": "true"
      }, [
        _gmDetEl("span", null, "Drop Prone (0 ft)"),
        _gmDetEl("span", { className: "gmOverridesItemMeta" }, "Free")
      ]);
      dropBtn.addEventListener("click", () => {
        const res = dropProneGmCombatant(model.id, { encounterId: liveEnc?.id });
        if (res && res.ok && res.changed) {
          setGmOverridesMenuOpen(false);
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(model.name + " dropped Prone (0 ft).");
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
      });
      econItems.push(dropBtn);
    }
    if (Number(moveInfo.usedFeet) > 0) {
      const resetMoveBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMenuItem",
        role: "menuitem",
        "data-gm-override-reset-move": "true"
      }, [
        _gmDetEl("span", null, "Reset Movement"),
        _gmDetEl("span", { className: "gmOverridesItemMeta" }, moveInfo.walk + " ft")
      ]);
      resetMoveBtn.addEventListener("click", () => {
        const res = setGmCombatantMovementUsed(model.id, 0, { label: "Reset Movement (" + model.name + ")" });
        if (res && res.ok) {
          _gmPatchSoloControlsOrRender(model.id, { econOnly: true, keepOverridesOpen: true });
          _syncHostTopBarAndFeedback(model.name + ": Movement reset to " + moveInfo.walk + " ft.");
        }
      });
      econItems.push(resetMoveBtn);
    }
    const moveInfoBtn = _gmDetEl("button", {
      type: "button",
      className: "gmMenuItem",
      role: "menuitem",
      "data-gm-override-move": String(moveInfo.walk)
    }, [
      _gmDetEl("span", null, "Movement details"),
      _gmDetEl("span", { className: "gmOverridesItemMeta" }, moveInfo.label)
    ]);
    moveInfoBtn.addEventListener("click", () => {
      const menuBtn = document.getElementById("gmOverridesMenuBtn");
      setGmOverridesMenuOpen(false);
      _gmShowMovementInfoModal(model, moveInfo, menuBtn);
    });
    econItems.push(moveInfoBtn);
  }

  // Section 2: Cover quick-set chips
  const coverSectionNodes = [];
  if (soloCombatant && soloCombatant.id && typeof setGmCombatantCover === "function") {
    const currentCover = typeof normalizeGmCoverTier === "function"
      ? normalizeGmCoverTier(soloCombatant.cover)
      : (String(soloCombatant.cover || "none") || "none");
    const covBtns = _GM_DET_COVER_OPTIONS.map(opt => {
      const isAct = currentCover === opt.key;
      const toneClass = isAct
        ? (opt.key === "full" ? " is-full" : (opt.key !== "none" ? " is-partial" : " is-active"))
        : "";
      const cBtn = _gmDetEl("button", {
        type: "button",
        className: "gmCoverChip" + toneClass + (isAct ? " is-selected" : ""),
        role: "menuitem",
        "aria-pressed": String(isAct),
        "data-gm-override-cover": opt.key
      }, opt.label);
      cBtn.addEventListener("click", () => {
        const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(
          () => setGmCombatantCover(soloCombatant.id, opt.key, { encounterId: liveEnc?.id || null })
        );
        if (res && res.ok) {
          setGmOverridesMenuOpen(false);
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(model.name + ": Cover → " + (res.tierInfo?.shortLabel || opt.label) + ".");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
      });
      return cBtn;
    });
    coverSectionNodes.push(
      _gmDetEl("div", { className: "gmMenuDivider", role: "separator" }),
      _gmDetEl("div", { className: "gmMenuGroup", "data-gm-overrides-group": "cover" }, [
        _gmDetEl("span", { className: "gmOverridesSectionLabel" }, "Cover"),
        _gmDetEl("div", { className: "gmOverridesCoverGroup", role: "group", "aria-label": "Set cover for " + model.name }, covBtns)
      ])
    );
  }

  // Section 3: Secondary GM Utilities
  const utilItems = [];
  const isQuickTargetOpen = Boolean(
    _gmDetailUi.targetPanel &&
    liveEnc &&
    _gmDetailUi.targetPanel.encounterId === liveEnc.id &&
    _gmDetailUi.targetPanel.actorId === model.id
  );
  const quickTargetBtn = _gmDetEl("button", {
    type: "button",
    id: "gmQuickTargetResolveBtn",
    className: "gmMenuItem gmAdhocEffectLink" + (isQuickTargetOpen ? " is-active" : ""),
    role: "menuitem",
    "aria-haspopup": "dialog"
  }, "Ad-Hoc Target / Resolve");
  quickTargetBtn.addEventListener("click", () => {
    const triggerBtn = document.getElementById("gmOverridesMenuBtn") || quickTargetBtn;
    setGmOverridesMenuOpen(false);
    openGmActionResolutionModal(model.id, {
      kind: "adhoc",
      name: model.name + " Action",
      zone: "action",
      disposition: "hostile"
    }, { encounter: liveEnc, actionKey: "quick:" + model.id, trigger: triggerBtn });
  });
  utilItems.push(quickTargetBtn);

  if (soloCombatant && !soloCombatant.defeated && typeof applyGmFallingDamage === "function") {
    const isFallOpen = Boolean(
      _gmDetailUi.openFallPanel &&
      liveEnc &&
      _gmDetailUi.openFallPanel.encounterId === liveEnc.id &&
      _gmDetailUi.openFallPanel.combatantId === model.id
    );
    const fallBtn = _gmDetEl("button", {
      type: "button",
      id: "gmDetailFallBtn",
      className: "gmMenuItem" + (isFallOpen ? " is-active" : ""),
      role: "menuitem",
      "aria-expanded": String(isFallOpen),
      "data-gm-detail-fall-toggle": model.id
    }, isFallOpen ? "Close Fall / Hazard" : "Fall / Hazard");
    fallBtn.addEventListener("click", () => {
      setGmOverridesMenuOpen(false);
      if (isFallOpen) {
        _gmDetailUi.openFallPanel = null;
      } else {
        _gmDetailUi.openFallPanel = {
          encounterId: liveEnc?.id || "",
          combatantId: model.id,
          feetStr: "20",
          rolledStr: "",
          spendReaction: false,
          reactionReductionStr: "0"
        };
      }
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    utilItems.push(fallBtn);
  }

  if (soloCombatant && typeof setGmQuickEditCombatantId === "function") {
    const openEditId = typeof getGmQuickEditCombatantId === "function" ? getGmQuickEditCombatantId(liveEnc) : null;
    const isEditing = openEditId === soloCombatant.id;
    const quickEditBtn = _gmDetEl("button", {
      type: "button",
      id: "gmQuickEditToggleBtn",
      className: "gmMenuItem" + (isEditing ? " is-active" : ""),
      role: "menuitem",
      "data-gm-quick-edit-btn": soloCombatant.id,
      "aria-expanded": String(isEditing)
    }, isEditing ? "Close Quick Edit Stats" : "Quick Edit Stats");
    quickEditBtn.addEventListener("click", () => {
      setGmOverridesMenuOpen(false);
      setGmQuickEditCombatantId(isEditing ? null : soloCombatant.id, liveEnc?.id);
    });
    utilItems.push(quickEditBtn);
  }

  if (soloCombatant && typeof setGmCombatantHidden === "function") {
    const isHiddenNow = Boolean(soloCombatant.gmHidden);
    const hideBtn = _gmDetEl("button", {
      type: "button",
      id: "gmOverridesHideBtn",
      className: "gmMenuItem",
      role: "menuitem",
      "aria-pressed": String(isHiddenNow),
      "data-gm-override-hide": soloCombatant.id
    }, isHiddenNow ? "Reveal to Players" : "Hide from Players");
    hideBtn.addEventListener("click", () => {
      setGmOverridesMenuOpen(false);
      setGmCombatantHidden(soloCombatant.id, !isHiddenNow);
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback((!isHiddenNow ? "Hidden " : "Revealed ") + model.name + ".");
      }
    });
    utilItems.push(hideBtn);
  }

  const panelChildren = [];
  if (econItems.length) {
    panelChildren.push(_gmDetEl("div", { className: "gmMenuGroup", "data-gm-overrides-group": "economy" }, [
      _gmDetEl("span", { className: "gmOverridesSectionLabel" }, "Action Economy"),
      ...econItems
    ]));
  }
  panelChildren.push(...coverSectionNodes);
  if (utilItems.length) {
    panelChildren.push(
      _gmDetEl("div", { className: "gmMenuDivider", role: "separator" }),
      _gmDetEl("div", { className: "gmMenuGroup", "data-gm-overrides-group": "utilities" }, [
        _gmDetEl("span", { className: "gmOverridesSectionLabel" }, "GM Utilities"),
        ...utilItems
      ])
    );
  }

  const menuBtn = _gmDetEl("button", {
    type: "button",
    id: "gmOverridesMenuBtn",
    className: "gmOverridesMenuBtn",
    "aria-haspopup": "menu",
    "aria-expanded": String(keepOpen),
    "aria-controls": "gmOverridesMenuPanel"
  }, [
    _gmDetEl("span", null, "Overrides"),
    _gmDetEl("span", { className: "gmMenuChevron", "aria-hidden": "true" }, "▾")
  ]);

  const menuPanel = _gmDetEl("div", {
    id: "gmOverridesMenuPanel",
    className: "gmOverridesMenuPanel",
    role: "menu",
    "aria-labelledby": "gmOverridesMenuBtn",
    hidden: !keepOpen
  }, panelChildren);

  _gmWireOverridesMenuEvents(menuBtn, menuPanel);
  _gmOverridesMenuOpen = keepOpen;

  return _gmDetEl("div", { className: "gmOverridesMenuWrap" }, [menuBtn, menuPanel]);
}

function _gmAppendTurnPips(container, {
  max = 1,
  remaining = 0,
  blocked = false,
  subMax = 0,
  subRemaining = 0,
  slotKey = "action",
  slotLabel = "Action",
  subSlotKey = "attack",
  subSlotLabel = "Attack",
  pipKind = "",
  canMutate = false,
  disabledReason = "",
  onSet = null,
  onSetSub = null
} = {}) {
  const kind = pipKind || slotKey;
  const safeMax = Math.max(1, Math.min(8, Math.trunc(Number(max) || 1)));
  const safeRem = blocked ? 0 : Math.max(0, Math.min(safeMax, Math.trunc(Number(remaining) || 0)));
  const interactive = typeof onSet === "function";
  const grp = document.createElement("span");
  grp.className = "pipGroup";
  if (interactive) {
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", slotLabel + " (" + safeRem + " of " + safeMax + ")");
  } else {
    grp.setAttribute("aria-hidden", "true");
  }
  for (let index = 1; index <= safeMax; index++) {
    const isFilled = index <= safeRem;
    const next = isFilled ? Math.max(0, safeRem - 1) : Math.min(safeMax, safeRem + 1);
    const isDisabled = Boolean(blocked || !canMutate);
    const label = safeMax > 1
      ? (slotLabel + " " + index + " of " + safeMax + " · " + (isFilled ? "Ready" : "Spent")
          + (isDisabled && disabledReason
            ? (" · " + disabledReason)
            : (isFilled ? (" · Spend 1 (to " + next + " of " + safeMax + ")") : (" · Restore 1 (to " + next + " of " + safeMax + ")"))))
      : (slotLabel + " " + index + " of " + safeMax + " · " + (isFilled ? "Ready" : "Spent") + " · Set to " + next + " of " + safeMax
          + (isDisabled && disabledReason ? (" · " + disabledReason) : ""));
    const pip = document.createElement(interactive ? "button" : "span");
    pip.dataset.turnPipSlot = slotKey;
    pip.dataset.pipIndex = String(index);
    if (interactive) {
      pip.type = "button";
      pip.setAttribute("aria-pressed", String(isFilled));
      pip.setAttribute("aria-label", label);
      pip.dataset.value = String(next);
      pip.disabled = isDisabled;
      pip.addEventListener("click", () => {
        if (pip.disabled) return;
        onSet(next, safeRem, safeMax);
      });
    }
    pip.className = "pip is-turn-pip" + (isFilled ? " is-filled" : "") + (blocked ? " is-blocked" : "");
    pip.append(makeTurnPipSvg(kind));
    grp.append(pip);
  }
  container.append(grp);
  const safeSubMax = Math.max(0, Math.min(8, Math.trunc(Number(subMax) || 0)));
  if (safeSubMax > 1) {
    const safeSubRem = blocked ? 0 : Math.max(0, Math.min(safeSubMax, Math.trunc(Number(subRemaining) || 0)));
    const subInteractive = typeof onSetSub === "function";
    const subGrp = document.createElement("span");
    subGrp.className = "pipSubGroup";
    if (subInteractive) {
      subGrp.setAttribute("role", "group");
      subGrp.setAttribute("aria-label", subSlotLabel + " (" + safeSubRem + " of " + safeSubMax + ")");
    } else {
      subGrp.setAttribute("aria-hidden", "true");
    }
    for (let index = 1; index <= safeSubMax; index++) {
      const isFilled = index <= safeSubRem;
      const next = isFilled ? Math.max(0, safeSubRem - 1) : Math.min(safeSubMax, safeSubRem + 1);
      const label = subSlotLabel + " " + index + " of " + safeSubMax + " · " + (isFilled ? "Ready" : "Spent")
        + (isFilled ? (" · Spend 1 (to " + next + " of " + safeSubMax + ")") : (" · Restore 1 (to " + next + " of " + safeSubMax + ")"));
      const subPip = document.createElement(subInteractive ? "button" : "span");
      subPip.dataset.turnPipSlot = subSlotKey;
      subPip.dataset.pipIndex = String(index);
      if (subInteractive) {
        subPip.type = "button";
        subPip.setAttribute("aria-pressed", String(isFilled));
        subPip.setAttribute("aria-label", label);
        subPip.dataset.value = String(next);
        subPip.disabled = Boolean(blocked || !canMutate);
        subPip.addEventListener("click", () => {
          if (subPip.disabled) return;
          onSetSub(next, safeSubRem, safeSubMax);
        });
      }
      subPip.className = "pip is-sub" + (isFilled ? " is-filled" : "") + (blocked ? " is-blocked" : "");
      subPip.append(makeTurnPipSvg(subSlotKey));
      subGrp.append(subPip);
    }
    container.append(subGrp);
  }
}

function _gmSetTurnSlotRemaining(model, slot, nextRem, curRem, maxRem, opts = {}) {
  const delta = nextRem - curRem;
  if (delta === 0) return;
  const enc = opts.encounter || getActiveGmEncounter();
  const slotLabel = opts.slotLabel || (slot === "objectInteraction" ? "Object Interaction" : (slot === "bonusAttack" ? "Bonus Attack" : (slot.charAt(0).toUpperCase() + slot.slice(1))));
  const txLabel = "Set " + slotLabel + " to " + nextRem + " of " + maxRem + " (" + model.name + ")";
  const steps = Math.abs(delta);
  let changed = false;
  _gmWithTargetedRender(() => transactGmEncounter(txLabel, draft => {
    const target = (Array.isArray(draft.combatants) ? draft.combatants : []).find(c => c && c.id === model.id);
    if (!target) return;
    if (slot === "specialReaction") {
      for (let i = 0; i < steps; i++) {
        const res = delta < 0
          ? spendGmSpecialReactionPure(draft, model.id, opts.poolId, { _inPlace: true, force: true, evalCtx: model.evalCtx })
          : refundGmSpecialReactionPure(draft, model.id, opts.poolId, { _inPlace: true, evalCtx: model.evalCtx });
        if (!res || !res.ok) break;
        changed = true;
      }
      return;
    }
    if (slot === "maQuota") {
      for (let i = 0; i < steps; i++) {
        const res = delta < 0
          ? spendGmMultiattackQuotaStepPure(draft, model.id, opts.stepKey, { _inPlace: true, force: true, evalCtx: model.evalCtx })
          : refundGmMultiattackQuotaStepPure(draft, model.id, opts.stepKey, { _inPlace: true, evalCtx: model.evalCtx });
        if (!res || !res.ok) break;
        changed = true;
      }
      return;
    }
    if (slot === "objectInteraction") {
      const res = delta < 0
        ? recordGmObjectInteractionPure(draft, model.id, { costKind: "objectInteraction", operation: "override", label: "Object Interaction" }, { _inPlace: true, force: true })
        : refundGmTurnSlotPure(draft, model.id, "objectInteraction", { _inPlace: true });
      if (res && res.ok) changed = true;
      return;
    }
    if (slot === "lair") {
      const res = delta < 0
        ? spendGmTurnSlotPure(draft, model.id, "lair", { _inPlace: true, force: true })
        : refundGmTurnSlotPure(draft, model.id, "lair", { _inPlace: true });
      if (res && res.ok) changed = true;
      return;
    }
    if (slot === "attack" || slot === "bonusAttack") {
      const res = setActorTurnSlotRemainingPure(target.turnEconomy, slot, nextRem, {
        mutateInPlace: true,
        currentRemaining: curRem,
        maxRemaining: maxRem,
        turnStamp: String(draft.round || 0) + ":" + String(draft.activeTurnKey || ""),
        reactionsPerRound: Math.max(1, Number(opts.reactionsPerRound) || 1),
        attacksPerAction: Math.max(1, Number(opts.attacksPerAction) || 1),
        offhandAttacksPerBonusAction: Math.max(1, Number(opts.offhandAttacksPerBonusAction) || 1)
      });
      if (res && res.ok) {
        target.turnEconomy = res.turnEconomy;
        changed = true;
      }
      return;
    }
    for (let i = 0; i < steps; i++) {
      const res = delta < 0
        ? spendGmTurnSlotPure(draft, model.id, slot, { _inPlace: true, force: true, evalCtx: model.evalCtx })
        : refundGmTurnSlotPure(draft, model.id, slot, { _inPlace: true, evalCtx: model.evalCtx });
      if (!res || !res.ok) break;
      changed = true;
    }
  }, { encounterId: enc?.id }));
  if (changed) {
    _gmPatchSoloControlsOrRender(model.id, { econOnly: slot !== "maQuota" });
    _syncHostTopBarAndFeedback(model.name + ": " + slotLabel + " " + nextRem + "/" + maxRem + ".");
  }
}

function _gmMakeSituationalPill({ id, className, label, attrs, popoverTitle, popoverFacts, popoverNote }) {
  const btn = document.createElement("button");
  btn.type = "button";
  if (id) btn.id = id;
  btn.className = "situationalPill " + className;
  btn.setAttribute("aria-haspopup", "dialog");
  if (attrs && typeof attrs === "object") {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== null && v !== undefined) btn.setAttribute(k, String(v));
    }
  }
  btn.textContent = label;
  btn.addEventListener("click", () => {
    const m = String(popoverNote || "").match(/^([^:]{2,48}):\s+(.*)$/);
    const ruleTerm = m ? m[1].trim() : "";
    const extra = pop => {
      if (!ruleTerm || pop.querySelector(".ruleLink")) return;
      const ref = document.createElement("div");
      ref.className = "mathPopoverNote";
      ref.append(document.createTextNode("Rule: "), createRuleLink(ruleTerm, { kind: "sourcebook", name: ruleTerm }));
      pop.append(ref);
    };
    showMathPopover(btn, popoverTitle, popoverFacts, popoverNote || "", [], null, extra);
  });
  return btn;
}

function _renderGmActionEconomyBar(model, encounter) {
  const liveEncForEcon = encounter || getActiveGmEncounter();
  const econ = (model.combatant
    ? resolveGmTurnActionEconomy(model.combatant, model.evalCtx, { encounter: liveEncForEcon })
    : null) || model.turnEconomy || null;
  const canMutateEcon = Boolean(model.combatant && !model.combatant.defeated);
  const items = [];

  // 1. Action / Attack / Multiattack status slot (.pip.is-turn-pip + conditional .pipSubGroup/.pip.is-sub)
  const actionBlocked = Boolean(econ && (econ.lockedOut || econ.actionBlockedByShocked));
  const actionReady = Boolean(econ ? (econ.actionsRemaining > 0 || econ.canContinueAttackAction) : true);
  const attackSubActive = Boolean(econ && econ.attackActionActive && econ.attacksPerAction > 1);
  const actionLabel = econ
    ? (attackSubActive
      ? ((econ.hasMultiattack ? "Multiattack " : "Attack ") + econ.attacksRemainingInAction + "/" + econ.attacksPerAction)
      : ("Action " + econ.actionsRemaining + "/" + econ.actionsMax))
    : "Action 1/1";
  const actSlot = _gmDetEl("span", {
    id: "gmEconSlotAction",
    className: "gmEconStatusPill is-slot-action " + (actionBlocked ? "is-blocked" : (actionReady ? "is-ready" : "is-spent")),
    "data-gm-econ-slot": "action",
    "data-gm-econ-state": actionBlocked ? "blocked" : (actionReady ? "ready" : "spent")
  }, actionLabel);
  _gmAppendTurnPips(actSlot, {
    max: econ ? econ.actionsMax : 1,
    remaining: econ ? econ.actionsRemaining : 1,
    blocked: actionBlocked,
    subMax: attackSubActive ? econ.attacksPerAction : 0,
    subRemaining: attackSubActive ? econ.attacksRemainingInAction : 0,
    slotKey: "action",
    slotLabel: "Action",
    subSlotKey: "attack",
    subSlotLabel: "Attack",
    canMutate: canMutateEcon,
    onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "action", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Action",
      attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
      offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
    }),
    onSetSub: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "attack", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Attack",
      attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
      offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
    })
  });
  items.push(actSlot);

  // 1b. Multiattack active branch & per-sub-action quota status chips (.pip.is-turn-pip)
  const maState = econ?.multiattackState || null;
  if (maState && maState.hasStructuredSpec && maState.activeMode && Array.isArray(maState.quotas) && maState.quotas.length) {
    const maChips = [];
    if (maState.modes.length >= 2 && !actionBlocked) {
      const branchBtn = _gmDetEl("button", {
        type: "button",
        id: "gmEconMaBranchBtn",
        className: "gmEconSlotBtn gmEconMaBranchBtn is-active",
        "data-gm-econ-ma-branch-switch": maState.activeBranchId || "1",
        "aria-haspopup": "dialog"
      }, "Branch: " + maState.activeMode.label);
      branchBtn.addEventListener("click", () => {
        openGmActionResolutionModal(model.id, {
          name: maState.actionName || "Multiattack",
          zone: "action",
          isMultiattack: true,
          disposition: "hostile"
        }, {
          encounter: liveEncForEcon,
          openBranchPicker: true,
          trigger: branchBtn
        });
      });
      maChips.push(branchBtn);
    }
    for (const q of maState.quotas) {
      const stepBaseName = _gmDetStripMultiattackQtyPrefix(q.label || q.actionName || "Step");
      const isReady = q.remaining > 0;
      const quotaChip = _gmDetEl("span", {
        className: "gmEconStatusPill gmEconMaQuotaChip " + (actionBlocked ? "is-blocked" : (isReady ? "is-ready" : "is-spent")) + (q.optional ? " is-optional" : ""),
        "data-gm-econ-ma-quota": q.key,
        "data-gm-econ-ma-remaining": String(q.remaining),
        "data-gm-econ-ma-max": String(q.count)
      }, stepBaseName + " " + q.remaining + "/" + q.count);
      _gmAppendTurnPips(quotaChip, {
        max: q.count,
        remaining: q.remaining,
        blocked: actionBlocked,
        slotKey: "maQuota",
        slotLabel: stepBaseName,
        canMutate: canMutateEcon,
        onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "maQuota", nextRem, curRem, maxRem, {
          encounter: liveEncForEcon,
          slotLabel: stepBaseName,
          stepKey: q.key
        })
      });
      maChips.push(quotaChip);
    }
    items.push(_gmDetEl("div", {
      id: "gmEconMultiattackStrip",
      className: "gmEconMultiattackStrip",
      role: "group",
      "aria-label": "Multiattack routine quotas"
    }, maChips));
  }

  // 2. Bonus Action status slot (.pip.is-turn-pip + conditional .pipSubGroup/.pip.is-sub)
  const bonusBlocked = Boolean(econ && (econ.lockedOut || econ.bonusBlockedByShocked));
  const bonusContinuing = Boolean(econ && !bonusBlocked && econ.canContinueBonusAttack && econ.offhandAttacksPerBonusAction > 1);
  const bonusReady = Boolean(econ ? (econ.bonusActionsRemaining > 0 || bonusContinuing) : true);
  const bonusLabel = econ
    ? (bonusContinuing
      ? ("Bonus Attack " + econ.bonusAttacksRemaining + "/" + econ.offhandAttacksPerBonusAction)
      : ("Bonus " + econ.bonusActionsRemaining + "/" + econ.bonusActionsMax))
    : "Bonus 1/1";
  const bonusSlot = _gmDetEl("span", {
    id: "gmEconSlotBonus",
    className: "gmEconStatusPill is-slot-bonus " + (bonusBlocked ? "is-blocked" : (bonusReady ? "is-ready" : "is-spent")),
    "data-gm-econ-slot": "bonus",
    "data-gm-econ-state": bonusBlocked ? "blocked" : (bonusReady ? "ready" : "spent"),
    "data-gm-econ-bonus-attacks-remaining": String(Math.max(0, Number(econ?.bonusAttacksRemaining) || 0)),
    "data-gm-econ-offhand-max": String(Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1))
  }, bonusLabel);
  _gmAppendTurnPips(bonusSlot, {
    max: econ ? econ.bonusActionsMax : 1,
    remaining: econ ? econ.bonusActionsRemaining : 1,
    blocked: bonusBlocked,
    subMax: bonusContinuing ? econ.offhandAttacksPerBonusAction : 0,
    subRemaining: bonusContinuing ? econ.bonusAttacksRemaining : 0,
    slotKey: "bonus",
    slotLabel: "Bonus Action",
    subSlotKey: "bonusAttack",
    subSlotLabel: "Bonus Attack",
    canMutate: canMutateEcon,
    onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "bonus", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Bonus Action",
      attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
      offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
    }),
    onSetSub: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "bonusAttack", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Bonus Attack",
      attacksPerAction: Math.max(1, Number(econ?.attacksPerAction) || 1),
      offhandAttacksPerBonusAction: Math.max(1, Number(econ?.offhandAttacksPerBonusAction) || 1)
    })
  });
  items.push(bonusSlot);

  // 3. Reaction status slot (.pip.is-turn-pip)
  const reactBlocked = Boolean(econ ? (econ.lockedOut || econ.noReactions) : (model.reactionState === "blocked"));
  const rxPerRound = Math.max(1, Number(econ?.reactionsPerRound) || 1);
  const rxRemaining = econ ? Math.max(0, Number(econ.reactionsRemainingThisRound ?? (econ.reactionUsed ? 0 : 1))) : (model.reactionUsed ? 0 : 1);
  const rxTurnLocked = Boolean(econ && econ.reactionBlockedThisTurn);
  const reactUsed = rxPerRound > 1 ? (rxRemaining <= 0) : Boolean(econ ? econ.reactionUsed : model.reactionUsed);
  const reactState = reactBlocked ? "blocked" : (reactUsed ? "used" : "ready");
  const reactLabel = reactBlocked
    ? "Reaction: Blocked"
    : (rxPerRound > 1
        ? ("Reaction " + rxRemaining + "/" + rxPerRound)
        : ("Reaction: " + (reactUsed ? "Used" : "Ready")));
  const reactSlot = _gmDetEl("span", {
    id: "gmDetailReactionBtn",
    className: "gmEconStatusPill is-slot-reaction gmDetailReactBtn is-" + reactState + (reactUsed && !reactBlocked ? " is-spent" : ""),
    "data-gm-econ-slot": "reaction",
    "data-gm-econ-state": reactState,
    "data-gm-econ-reactions-remaining": String(rxRemaining),
    "data-gm-econ-reactions-max": String(rxPerRound)
  }, reactLabel);
  _gmAppendTurnPips(reactSlot, {
    max: rxPerRound,
    remaining: rxRemaining,
    blocked: reactBlocked,
    slotKey: "reaction",
    slotLabel: "Reaction",
    canMutate: canMutateEcon,
    onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "reaction", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Reaction",
      reactionsPerRound: rxPerRound
    })
  });
  items.push(reactSlot);

  // 3a-1. SW5e RAW per-turn reaction lock clickable situational provenance pill (1/turn or 2/turn with Dodge trait)
  if (rxTurnLocked && !reactBlocked) {
    const rxMaxPerTurn = Math.max(1, Number(econ?.maxReactionsPerTurn) || 1);
    const rxTurnReason = String(econ?.reactionTurnBlockReason || (rxMaxPerTurn > 1 ? ("Maximum " + rxMaxPerTurn + " reactions per turn (1 per trigger)") : "Maximum 1 reaction per turn (SW5e RAW)."));
    items.push(_gmMakeSituationalPill({
      id: "gmEconReactionTurnLock",
      className: "gmEconTurnLockBadge is-gold",
      label: rxMaxPerTurn + "/turn used",
      attrs: { "data-gm-econ-reaction-turn-lock": model.id },
      popoverTitle: "Reaction (" + rxMaxPerTurn + "/turn limit)",
      popoverFacts: [
        ["Reactions remaining", rxRemaining + "/" + rxPerRound + " this round"],
        ["Turn limit", rxMaxPerTurn + (rxMaxPerTurn > 1 ? " reactions per turn" : " reaction per turn")]
      ],
      popoverNote: rxTurnReason
    }));
  }

  // 3a-2. Scoped Special Reaction status slots (.pip.is-turn-pip)
  const specialPools = Array.isArray(econ?.specialReactionPools) ? econ.specialReactionPools : [];
  for (const spPool of specialPools) {
    if (!spPool || !spPool.id) continue;
    const spBlocked = Boolean(reactBlocked);
    const spReady = Boolean(!spBlocked && spPool.available);
    const spLabel = spPool.label || "Special Reaction";
    const spSlot = _gmDetEl("span", {
      className: "gmEconStatusPill gmEconSpecialReactionBtn " + (spBlocked ? "is-blocked" : (spReady ? "is-ready" : "is-spent")),
      "data-gm-econ-special-pool": spPool.id,
      "data-gm-econ-special-scope": spPool.scope || "specificAction",
      "data-gm-econ-special-remaining": String(spPool.remaining),
      "data-gm-econ-special-max": String(spPool.max)
    }, _gmFormatSpecialPoolChipLabel(spPool));
    _gmAppendTurnPips(spSlot, {
      max: Math.max(1, Number(spPool.max) || 1),
      remaining: Math.max(0, Number(spPool.remaining) || 0),
      blocked: spBlocked,
      slotKey: "specialReaction",
      slotLabel: spLabel,
      canMutate: canMutateEcon,
      onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "specialReaction", nextRem, curRem, maxRem, {
        encounter: liveEncForEcon,
        slotLabel: spLabel,
        poolId: spPool.id
      })
    });
    items.push(spSlot);
  }

  // 3a-3. Live Object Interaction status slot (.pip.is-turn-pip)
  const oiBlocked = Boolean(econ && econ.lockedOut);
  const oiCount = Math.max(0, Number(econ?.objectInteractionCount) || 0);
  const oiUsed = Boolean(econ && (econ.objectInteractionUsed || oiCount > 0));
  const oiState = oiBlocked ? "blocked" : (oiUsed ? "used" : "ready");
  const oiLabel = oiBlocked
    ? "Object Interaction: Blocked"
    : (oiUsed ? (oiCount > 1 ? ("Object Interaction: Used (" + oiCount + ")") : "Object Interaction: Used") : "Object Interaction: Ready");
  const oiSlot = _gmDetEl("span", {
    id: "gmEconSlotOi",
    className: "gmEconStatusPill is-slot-oi " + (oiBlocked ? "is-blocked" : (oiUsed ? "is-spent" : "is-ready")),
    "data-gm-econ-slot": "objectInteraction",
    "data-gm-econ-state": oiState,
    "data-gm-econ-oi-count": String(oiCount)
  }, oiLabel);
  _gmAppendTurnPips(oiSlot, {
    max: 1,
    remaining: oiUsed ? 0 : 1,
    blocked: oiBlocked,
    slotKey: "objectInteraction",
    pipKind: "objectInteraction",
    slotLabel: "Object Interaction",
    canMutate: canMutateEcon,
    onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "objectInteraction", nextRem, curRem, maxRem, {
      encounter: liveEncForEcon,
      slotLabel: "Object Interaction"
    })
  });
  items.push(oiSlot);

  // 3b. Movement Stepper (.moveStepper) + clickable situational modifier provenance pill (#gmEconMoveModPill)
  const moveInfo = model.combatant
    ? resolveGmCombatantMovement(model.combatant, model.evalCtx, { encounter: liveEncForEcon })
    : null;
  if (moveInfo) {
    const dashCount = Math.max(0, Number(moveInfo.dashCount) || (moveInfo.dashed ? 1 : 0));
    const dashMult = 1 + dashCount;
    const gmBonusMove = Math.max(0, Number(moveInfo.bonusMoveFeet) || 0);
    const gmNoOaMove = Math.max(0, Number(moveInfo.noOpportunityAttacksMoveFeet) || 0);
    const maxFt = Math.max(0, Number(moveInfo.walk) || 0);
    const usedFt = Math.max(0, Number(moveInfo.usedFeet ?? moveInfo.movementUsedFeet) || 0);
    const remFt = moveInfo.zeroed ? 0 : Math.max(0, Number(moveInfo.remainingFeet ?? (maxFt - usedFt)) || 0);
    const moveTone = moveInfo.zeroed
      ? " is-blocked"
      : ((dashCount > 0 || gmBonusMove > 0) ? " is-ready" : ((moveInfo.prone || moveInfo.slowedLevel > 0) ? " is-gold" : ""));

    const stepper = document.createElement("span");
    stepper.className = "moveStepper";
    stepper.setAttribute("role", "group");
    stepper.setAttribute("aria-label", "Movement remaining");

    const val = document.createElement("span");
    val.className = "moveStepperVal" + (remFt <= 0 ? " is-exhausted" : ((dashCount > 0 || gmBonusMove > 0) ? " is-boosted" : ""));
    val.textContent = usedFt > 0 ? (remFt + "/" + maxFt + " ft") : (maxFt + " ft");

    const canStepMove = Boolean(model.combatant && !model.combatant.defeated && !moveInfo.zeroed && !(econ && econ.lockedOut));
    const minusBtn = document.createElement("button");
    minusBtn.type = "button";
    minusBtn.className = "moveStepperBtn";
    minusBtn.dataset.moveStep = "spend";
    minusBtn.setAttribute("aria-label", "Spend 5 ft of movement");
    minusBtn.textContent = "−";
    minusBtn.disabled = !canStepMove || remFt <= 0;
    minusBtn.addEventListener("click", () => {
      const res = adjustGmCombatantMovementUsed(model.id, 5, { label: "Spend 5 ft Movement (" + model.name + ")" });
      if (res && res.ok) {
        _gmPatchSoloControlsOrRender(model.id, { econOnly: true });
        _syncHostTopBarAndFeedback(model.name + ": Movement " + (res.remainingFeet ?? 0) + "/" + (res.maxFeet ?? moveInfo.walk) + " ft.");
      }
    });

    const plusBtn = document.createElement("button");
    plusBtn.type = "button";
    plusBtn.className = "moveStepperBtn";
    plusBtn.dataset.moveStep = "refund";
    plusBtn.setAttribute("aria-label", "Restore 5 ft of movement");
    plusBtn.textContent = "+";
    plusBtn.disabled = !canStepMove || usedFt <= 0;
    plusBtn.addEventListener("click", () => {
      const res = adjustGmCombatantMovementUsed(model.id, -5, { label: "Restore 5 ft Movement (" + model.name + ")" });
      if (res && res.ok) {
        _gmPatchSoloControlsOrRender(model.id, { econOnly: true });
        _syncHostTopBarAndFeedback(model.name + ": Movement " + (res.remainingFeet ?? 0) + "/" + (res.maxFeet ?? moveInfo.walk) + " ft.");
      }
    });

    stepper.append(minusBtn, val, plusBtn);

    items.push(_gmDetEl("span", {
      id: "gmEconMoveChip",
      className: "gmEconStatusPill is-slot-move gmEconMoveChip" + moveTone,
      "data-gm-econ-move": String(maxFt),
      "data-gm-econ-move-remaining": String(remFt),
      "data-gm-econ-move-used": String(usedFt),
      "data-gm-econ-dash-count": String(dashCount),
      "data-gm-econ-bonus-move": String(gmBonusMove),
      "data-gm-econ-no-oa-move": String(gmNoOaMove),
      "data-gm-econ-move-zeroed": String(Boolean(moveInfo.zeroed)),
      "data-gm-econ-prone": String(Boolean(moveInfo.prone)),
      "data-gm-econ-stand-cost": String(Math.max(0, Number(moveInfo.standCost) || 0))
    }, [makeMoveSpeedSvg("walk"), stepper]));

    const modParts = [];
    if (dashCount > 0 && !moveInfo.zeroed) modParts.push("Dash " + dashMult + "×");
    if (gmBonusMove > 0 && !moveInfo.zeroed) modParts.push("+" + gmBonusMove + " ft");
    if (gmNoOaMove > 0 && !moveInfo.zeroed) modParts.push("No opportunity attacks");
    if (modParts.length) {
      const mvFacts = [
        ["Effective speed", maxFt + " ft"],
        ["Remaining", remFt + " ft" + (usedFt > 0 ? (" (" + usedFt + " ft used)") : "")]
      ];
      if (dashCount > 0) mvFacts.push(["Dash", dashMult + "× (" + dashCount + " active)"]);
      if (gmBonusMove > 0) mvFacts.push(["Bonus movement", "+" + gmBonusMove + " ft"]);
      if (gmNoOaMove > 0) mvFacts.push(["Opportunity attacks", "No opportunity attacks for " + gmNoOaMove + " ft"]);
      if (moveInfo.prone && moveInfo.standCost > 0) {
        mvFacts.push(["Stand from Prone", "Costs " + moveInfo.standCost + " ft (" + remFt + " ft left)"]);
      } else if (maxFt > 0 && !moveInfo.zeroed) {
        const estStand = Math.floor((Number(moveInfo.baseWalk) || maxFt) / 2);
        if (estStand > 0) mvFacts.push(["Stand from Prone", estStand + " ft"]);
      }
      if (moveInfo.jump && typeof moveInfo.jump === "object") {
        const j = moveInfo.jump;
        mvFacts.push(["Long jump", j.runningStartFeet === 0
          ? (j.longRunning + " ft (" + j.ability + " " + j.abilityScore + ")")
          : (j.longRunning + " ft running · " + j.longStanding + " ft standing (" + j.ability + " " + j.abilityScore + ")")]);
        const jSign = (Number(j.abilityMod) || 0) >= 0 ? "+" : "−";
        const jModTxt = (j.highJumpModMultiplier > 1 ? (j.highJumpModMultiplier + " × ") : "") + j.ability + " " + jSign + Math.abs(Number(j.abilityMod) || 0);
        mvFacts.push(["High jump", j.runningStartFeet === 0
          ? (j.highRunning + " ft (3 + " + jModTxt + ")")
          : (j.highRunning + " ft running · " + j.highStanding + " ft standing (3 + " + jModTxt + ")")]);
      }
      items.push(_gmMakeSituationalPill({
        id: "gmEconMoveModPill",
        className: "is-ready",
        label: modParts.join(" · "),
        attrs: { "data-gm-move-mod-pill": "true" },
        popoverTitle: "Movement Modifiers",
        popoverFacts: mvFacts,
        popoverNote: dashCount > 0
          ? "Dash: Gain extra movement for the current turn equal to your speed after applying modifiers."
          : "Movement: Temporary movement modifiers active for this turn."
      }));
    }
  }

  // 4. Legendary Actions status slot (interactive SVG star .pip.is-turn-pip; own-turn gated per SW5e RAW; single-tx GM Undo)
  if (model.legendaryMax > 0) {
    const legRem = model.legendaryRemaining;
    const legMax = model.legendaryMax;
    const legSpentAll = legRem <= 0;
    const activeTurnParsed = liveEncForEcon?.activeTurnKey ? parseGmTurnKey(liveEncForEcon.activeTurnKey) : null;
    const isActingSolo = Boolean(activeTurnParsed && activeTurnParsed.kind === "combatant" && activeTurnParsed.id === model.id);
    const legState = isActingSolo ? "own-turn" : (legSpentAll ? "spent" : "ready");
    const legSlot = _gmDetEl("span", {
      id: "gmDetailLegendaryTile",
      className: "gmEconStatusPill is-slot-legendary is-gold" + (legSpentAll ? " is-spent" : ""),
      "data-gm-econ-slot": "legendary",
      "data-gm-econ-state": legState
    }, "Legendary " + legRem + "/" + legMax);
    _gmAppendTurnPips(legSlot, {
      max: legMax,
      remaining: legRem,
      blocked: false,
      slotKey: "legendary",
      slotLabel: "Legendary Actions",
      canMutate: canMutateEcon && !isActingSolo,
      disabledReason: isActingSolo ? "Unavailable on own turn (off-turn only)" : "",
      onSet: (nextRem, curRem, maxRem) => {
        if (isActingSolo || nextRem === curRem) return;
        const res = _gmWithTargetedRender(() => setGmCombatantResourceValue(model.id, "statblock:legendary", nextRem, {
          label: "Set Legendary Actions to " + nextRem + " of " + maxRem + " (" + model.name + ")"
        }));
        if (res && res.ok) {
          _gmPatchSoloControlsOrRender(model.id, { econOnly: false, syncPlaySurface: true });
          _syncHostTopBarAndFeedback(model.name + ": Legendary Actions " + res.value + "/" + res.max + ".");
        }
      }
    });
    items.push(legSlot);
  }

  // 4b. Lair Action status slot (interactive SVG star .pip.is-turn-pip; single-tx GM Undo)
  if (econ && econ.hasLairActions) {
    const lairUsed = Boolean(econ.lairActionUsed);
    const lairSlot = _gmDetEl("span", {
      id: "gmEconSlotLair",
      className: "gmEconStatusPill is-slot-lair is-gold" + (lairUsed ? " is-spent" : ""),
      "data-gm-econ-slot": "lair",
      "data-gm-econ-state": lairUsed ? "spent" : "ready"
    }, "Lair " + (lairUsed ? "0/1" : "1/1"));
    _gmAppendTurnPips(lairSlot, {
      max: 1,
      remaining: lairUsed ? 0 : 1,
      blocked: false,
      slotKey: "lair",
      slotLabel: "Lair Action",
      canMutate: canMutateEcon,
      onSet: (nextRem, curRem, maxRem) => _gmSetTurnSlotRemaining(model, "lair", nextRem, curRem, maxRem, {
        encounter: liveEncForEcon,
        slotLabel: "Lair Action"
      })
    });
    items.push(lairSlot);
  }

  // 5b. Readied Action clickable situational provenance pill (opens showMathPopover; Trigger remains in #reaction & #gmOffTurnStrip)
  if (model.combatant && model.id) {
    const readied = model.combatant.readiedAction || null;
    if (readied) {
      const canTrig = Boolean(econ && econ.canReaction);
      const rTitle = "Readied: " + (readied.actionName || "Action");
      items.push(_gmMakeSituationalPill({
        id: "gmEconTriggerReadiedBtn",
        className: canTrig ? "is-gold" : "is-spent",
        label: rTitle,
        attrs: { "data-gm-econ-readied-trigger": model.id },
        popoverTitle: rTitle,
        popoverFacts: [
          ["Action", readied.actionName || "Action"],
          ["Trigger", String(readied.trigger || "Declared trigger")],
          ["Reaction", canTrig ? "Ready to trigger in Reactions or Off-Turn Interrupts" : "Reaction spent/blocked"]
        ],
        popoverNote: "Ready: When the declared trigger occurs, use your reaction in the Reactions column or Off-Turn Interrupts strip to resolve this readied action."
      }));
    }
  }

  // 6. Lockout / Shocked clickable situational provenance pill (conditional)
  if (econ && econ.lockedOut) {
    const lockCond = econ.lockCondition || "Incapacitated";
    items.push(_gmMakeSituationalPill({
      id: "gmEconLockNotice",
      className: "gmEconLockNotice is-locked",
      label: lockCond + " — Actions locked",
      attrs: { "data-gm-econ-lock-notice": lockCond },
      popoverTitle: lockCond,
      popoverFacts: [
        ["Effect", "Cannot take actions, bonus actions, or reactions"],
        ["Actor", model.name]
      ],
      popoverNote: lockCond + ": An incapacitated creature cannot take actions or reactions."
    }));
  } else if (econ && econ.shocked) {
    items.push(_gmMakeSituationalPill({
      id: "gmEconLockNotice",
      className: "gmEconLockNotice is-shocked",
      label: "Shocked — Action or Bonus, no Reaction",
      attrs: { "data-gm-econ-lock-notice": "Shocked" },
      popoverTitle: "Shocked",
      popoverFacts: [
        ["Turn limit", "Action OR Bonus Action (not both)"],
        ["Reactions", "Cannot take reactions"]
      ],
      popoverNote: "Shocked: A shocked creature cannot take reactions, and on its turn can take either an action or a bonus action, not both."
    }));
  }

  if (model.combatant && model.combatant.disengagedThisTurn) {
    items.push(_gmMakeSituationalPill({
      id: "gmEconDisengagedBadge",
      className: "gmEconTurnStatusBadge is-gold",
      label: "Disengaged",
      attrs: { "data-gm-disengaged-badge": model.id },
      popoverTitle: "Disengaged",
      popoverFacts: [
        ["Effect", "Movement does not provoke opportunity attacks for the rest of the turn"],
        ["Duration", "Until end of current turn"]
      ],
      popoverNote: "Disengage: If you take the Disengage action, your movement does not provoke opportunity attacks for the rest of the turn."
    }));
  }

  return _gmDetEl("div", {
    id: "gmActionEconomyBar",
    className: "gmActionEconomyBar",
    role: "status",
    "aria-label": "Turn action economy"
  }, items);
}

const _GM_DET_COVER_OPTIONS = Object.freeze([
  Object.freeze({ key: "none", label: "None" }),
  Object.freeze({ key: "oneQuarter", label: "¼ (+2)" }),
  Object.freeze({ key: "half", label: "½ (+3)" }),
  Object.freeze({ key: "threeQuarters", label: "¾ (+5)" }),
  Object.freeze({ key: "full", label: "Full" })
]);

function _renderGmCoverSegment(combatant, opts = {}) {
  if (!combatant || !combatant.id) return null;
  const context = opts.context === "modal" ? "modal" : "turn";
  const currentCover = typeof normalizeGmCoverTier === "function"
    ? normalizeGmCoverTier(combatant.cover)
    : (String(combatant.cover || "none") || "none");
  const coverInfo = opts.coverInfo || null;
  const encounterId = opts.encounter?.id || null;

  const btns = _GM_DET_COVER_OPTIONS.map(opt => {
    const isActive = currentCover === opt.key;
    const toneClass = isActive
      ? (opt.key === "full" ? " is-full" : (opt.key !== "none" ? " is-partial" : " is-active"))
      : "";
    const attrs = {
      type: "button",
      className: "gmCoverChip" + toneClass + (isActive ? " is-selected" : ""),
      "aria-pressed": String(isActive)
    };
    if (context === "modal") {
      attrs["data-gm-modal-cover"] = combatant.id + "::" + opt.key;
    } else {
      attrs["data-gm-turn-cover"] = opt.key;
    }
    const btn = _gmDetEl("button", attrs, opt.label);
    btn.addEventListener("click", () => {
      if (typeof setGmCombatantCover !== "function") return;
      const res = (typeof _gmWithTargetedRender === "function" && context === "turn"
        ? _gmWithTargetedRender
        : (fn => fn()))(() => setGmCombatantCover(combatant.id, opt.key, { encounterId }));
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(combatant.name + ": Cover → " + (res.tierInfo?.shortLabel || opt.label) + ".");
        }
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof opts.onChanged === "function") opts.onChanged(res);
      }
    });
    return btn;
  });

  const children = [
    _gmDetEl("span", { className: "gmCoverLabel" }, "Cover"),
    _gmDetEl("div", {
      className: "gmCoverChipGroup",
      role: "group",
      "aria-label": "Cover for " + (combatant.name || "Combatant")
    }, btns)
  ];

  if (coverInfo && (coverInfo.reducedBySteps > 0 || coverInfo.ignorePowerCoverApplied)) {
    children.push(_gmDetEl("span", {
      className: "gmModalCoverNote is-gold",
      "data-gm-cover-reduction-badge": combatant.id,
      "data-gm-ignore-power-cover": coverInfo.ignorePowerCoverApplied ? "true" : null
    }, coverInfo.note || ("Cover −" + coverInfo.reducedBySteps)));
  }
  if (coverInfo && coverInfo.untargetable) {
    children.push(_gmDetEl("span", {
      className: "gmModalCoverFullWarn",
      "data-gm-cover-full-warn": combatant.id,
      role: "status"
    }, "Full cover — cannot be targeted directly"));
  }

  const rowAttrs = {
    className: context === "modal" ? "gmModalCoverRow" : "gmTurnCoverBar"
  };
  if (context === "modal") {
    rowAttrs["data-gm-modal-cover-group"] = combatant.id;
  } else {
    rowAttrs.id = "gmTurnCoverControl";
    rowAttrs["data-gm-turn-cover-group"] = combatant.id;
  }
  return _gmDetEl("div", rowAttrs, children);
}

/* ---------- Pass 7.17z.6b: Companion Control Bar & Fall/Hazard Quick-Trigger ---------- */

function _renderGmDetailCompanionBar(combatant, encounter) {
  if (typeof renderGmCompanionControlGroup !== "function") return null;
  return renderGmCompanionControlGroup(combatant, encounter, {
    id: "gmDetailCompanionBar",
    className: "gmCompControlBar",
    ariaLabel: "Companion control for " + (combatant?.name || "Companion"),
    dataAttr: "data-gm-comp-bar",
    showUncommanded: true
  });
}

function _renderGmDetailFallPanel(combatant, encounter) {
  const st = _gmDetailUi.openFallPanel;
  if (!st || !combatant || !encounter || st.combatantId !== combatant.id || st.encounterId !== encounter.id) return null;
  if (typeof applyGmFallingDamage !== "function") return null;

  const parseFeet = () => Math.max(0, Math.trunc(Number(st.feetStr) || 0));
  const parseRolled = () => {
    const raw = String(st.rolledStr ?? "").trim();
    if (raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
  };
  const parseRed = () => Math.max(0, Math.trunc(Number(st.reactionReductionStr) || 0));

  const rxInfo = typeof resolveGmTargetReadyReactions === "function"
    ? resolveGmTargetReadyReactions(encounter, combatant.id, { contextKind: "fall", includeAllies: false })
    : null;
  const onFallList = Array.isArray(rxInfo?.reactions) ? rxInfo.reactions : [];

  const feetInput = _gmDetEl("input", {
    id: "gmDetailFallFeetInput",
    type: "number",
    className: "gmFallNumInput",
    min: "0",
    step: "10",
    value: String(st.feetStr ?? "20"),
    placeholder: "Feet",
    "aria-label": "Fall distance in feet for " + combatant.name,
    "data-gm-detail-fall-feet": combatant.id
  });

  const rolledInput = _gmDetEl("input", {
    id: "gmDetailFallRolledInput",
    type: "number",
    className: "gmFallNumInput",
    min: "0",
    step: "1",
    value: String(st.rolledStr ?? ""),
    placeholder: "Avg",
    "aria-label": "Optional rolled kinetic damage for " + combatant.name,
    "data-gm-detail-fall-rolled": combatant.id
  });

  const previewEl = _gmDetEl("span", {
    className: "gmFallPreviewText",
    "data-gm-detail-fall-preview": combatant.id
  });

  const applyBtn = _gmDetEl("button", {
    type: "button",
    id: "gmDetailFallApplyBtn",
    className: "gmFallApplyBtn",
    "data-gm-detail-fall-apply": combatant.id
  }, "Apply Fall");

  const syncFallPreview = () => {
    const ft = parseFeet();
    const dice = Math.min(20, Math.floor(ft / 10));
    const avg = Math.floor(dice * 3.5);
    const rolled = parseRolled();
    const red = st.spendReaction ? parseRed() : 0;
    const rawDmg = dice === 0 ? 0 : (rolled !== null ? rolled : avg);
    const netDmg = Math.max(0, rawDmg - red);
    if (dice === 0) {
      previewEl.textContent = ft + " ft → 0 kinetic damage (under 10 ft)";
    } else {
      previewEl.textContent = ft + " ft → " + dice + "d6 kinetic (" + (rolled !== null ? ("rolled " + rolled) : ("avg " + avg)) + (red > 0 ? (" − " + red + " reaction") : "") + " = " + netDmg + " dmg" + (netDmg > 0 ? " + Prone)" : ")");
    }
    applyBtn.disabled = ft <= 0;
    applyBtn.removeAttribute("title");
  };
  syncFallPreview();

  feetInput.addEventListener("input", () => {
    st.feetStr = feetInput.value;
    syncFallPreview();
  });
  rolledInput.addEventListener("input", () => {
    st.rolledStr = rolledInput.value;
    syncFallPreview();
  });

  const quickChips = [10, 20, 30, 50].map(ft => {
    const qb = _gmDetEl("button", {
      type: "button",
      className: "gmFallQuickBtn",
      "data-gm-detail-fall-quick": String(ft)
    }, ft + " ft");
    qb.addEventListener("click", () => {
      st.feetStr = String(ft);
      feetInput.value = String(ft);
      syncFallPreview();
    });
    return qb;
  });

  let onFallEl = null;
  if (onFallList.length > 0) {
    const rxToggle = _gmDetEl("button", {
      type: "button",
      className: "gmFallRxToggle" + (st.spendReaction ? " is-active" : ""),
      "aria-pressed": String(Boolean(st.spendReaction)),
      "data-gm-detail-fall-rx-toggle": combatant.id
    }, "Use " + onFallList[0].name + " (Reaction)");
    rxToggle.addEventListener("click", () => {
      st.spendReaction = !st.spendReaction;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    });
    const redInput = st.spendReaction ? _gmDetEl("input", {
      type: "number",
      className: "gmFallNumInput is-narrow",
      min: "0",
      step: "1",
      value: String(st.reactionReductionStr ?? "0"),
      placeholder: "−dmg",
      "aria-label": "Falling damage reduction from reaction",
      "data-gm-detail-fall-rx-red": combatant.id
    }) : null;
    if (redInput) {
      redInput.addEventListener("input", () => {
        st.reactionReductionStr = redInput.value;
        syncFallPreview();
      });
    }
    onFallEl = _gmDetEl("div", { className: "gmFallRxRow" }, [
      rxToggle,
      redInput ? _gmDetEl("label", { className: "gmFallInlineLabel" }, ["−", redInput]) : null
    ]);
  }

  applyBtn.addEventListener("click", () => {
    const ft = parseFeet();
    if (ft <= 0) return;
    const rolled = parseRolled();
    const res = applyGmFallingDamage(combatant.id, ft, {
      encounterId: encounter.id,
      ...(rolled !== null ? { rolledDamage: rolled } : {}),
      spendOnFallReaction: Boolean(st.spendReaction),
      reactionReduction: st.spendReaction ? parseRed() : 0
    });
    if (res && res.ok) {
      _gmDetailUi.openFallPanel = null;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(combatant.name + " fell " + res.feet + " ft (" + res.diceFormula + " kinetic → " + res.finalDamage + " dmg" + (res.proneApplied ? ", Prone" : "") + ").");
      }
    }
  });

  const closeBtn = _gmDetEl("button", {
    type: "button",
    className: "gmTargetLinkBtn",
    "data-gm-detail-fall-close": combatant.id
  }, "Close");
  closeBtn.addEventListener("click", () => {
    _gmDetailUi.openFallPanel = null;
    if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  });

  return _gmDetEl("div", {
    id: "gmDetailFallPanel",
    className: "gmDetailFallPanel",
    role: "region",
    "aria-label": "Fall and hazard damage for " + combatant.name,
    "data-gm-detail-fall-panel": combatant.id
  }, [
    _gmDetEl("div", { className: "gmDetailFallRow" }, [
      _gmDetEl("strong", { className: "gmDetailFallTitle" }, "Fall / Hazard"),
      _gmDetEl("label", { className: "gmFallInlineLabel" }, ["Feet", feetInput]),
      _gmDetEl("div", { className: "gmFallQuickGroup" }, quickChips),
      _gmDetEl("label", { className: "gmFallInlineLabel" }, ["Rolled", rolledInput]),
      applyBtn,
      closeBtn
    ]),
    onFallEl,
    previewEl
  ]);
}

function _renderGmSoloTurnControlBar(model, encounter, opts = {}) {
  const sideClass = model.side === "party" || model.side === "ally"
    ? "gmTag is-party"
    : (model.side === "enemy" ? "gmTag is-enemy" : "gmTag");

  const soloCombatant = (encounter && Array.isArray(encounter.combatants)
    ? encounter.combatants.find(c => c && c.id === model.id)
    : null) || model.combatant || null;
  const soloMaxHpPen = Math.max(0, Math.trunc(Number(model.combatant?.maxHpPenalty) || 0));
  const titleTags = [
    _gmDetEl("span", { className: sideClass }, model.sideLabel),
    soloCombatant?.gmHidden ? _gmDetEl("span", { className: "gmTag is-gm-hidden", "data-gm-turn-hidden": model.id }, "Hidden") : null,
    soloMaxHpPen > 0 ? _gmDetEl("span", { className: "gmTag is-warn", "data-gm-turn-max-hp-penalty": String(soloMaxHpPen) }, "−" + soloMaxHpPen + " max HP") : null,
    model.defeated ? _gmDetEl("span", { className: "gmTag is-enemy" }, "Defeated") : null
  ];

  const openFullSheetBtn = (soloCombatant && typeof createGmOpenFullSheetButton === "function")
    ? createGmOpenFullSheetButton(soloCombatant, encounter, { id: "gmOpenFullSheetBtn" })
    : null;

  const overridesMenuEl = _renderGmOverridesMenu(model, encounter, {
    soloCombatant,
    keepOpen: Boolean(opts?.keepOverridesOpen)
  });

  const rightControls = [
    _gmDetEl("span", { className: "gmHeaderMeta" },
      "Init " + (model.initiative !== null && model.initiative !== undefined ? model.initiative : "—")),
    openFullSheetBtn,
    overridesMenuEl
  ];

  const econBarEl = _renderGmActionEconomyBar(model, encounter);
  const headTop = _gmDetEl("div", { className: "gmTurnStatusLine" }, [
    _gmDetEl("div", { className: "gmTurnStatusIdentity" }, [
      _gmDetEl("h3", { id: "gmStageActorTitle", className: "gmTurnStatusTitle" }, model.name),
      ...titleTags
    ]),
    econBarEl,
    _gmDetEl("div", { className: "gmDetailHeaderRight" }, rightControls)
  ]);

  // Pass 7.20f: Only display inline Cover bar when active cover is set (!= none); quick-set when None lives in Overrides ▾
  const currentTurnCover = soloCombatant
    ? (typeof normalizeGmCoverTier === "function" ? normalizeGmCoverTier(soloCombatant.cover) : (String(soloCombatant.cover || "none") || "none"))
    : "none";
  const turnCoverEl = (soloCombatant && currentTurnCover !== "none")
    ? _renderGmCoverSegment(soloCombatant, { context: "turn", encounter })
    : null;

  // Pass 7.17z.4: Conditional Off-Hand (Bonus) quick-attack chips & empty-weapon 1-click Reload pills
  let quickWeaponRowEl = null;
  if (soloCombatant && !soloCombatant.defeated && model.evalCtx?.profile && model.evalCtx?.session) {
    const qChips = [];
    if (typeof resolveGmOffhandWeaponAttacks === "function") {
      const oh = resolveGmOffhandWeaponAttacks(soloCombatant, model.evalCtx);
      if (oh && oh.eligible && oh.attacks.length) {
        const seenNames = new Set();
        for (const atk of oh.attacks) {
          const k = atk.kind + ":" + atk.itemName.toLowerCase();
          if (seenNames.has(k)) continue;
          seenNames.add(k);
          const ohScopes = Array.isArray(oh.offhandExtraAttackScopes) ? oh.offhandExtraAttackScopes : [];
          const ohScopeMatches = !ohScopes.length || ohScopes.includes(atk.kind);
          const ohMax = ohScopeMatches ? Math.max(1, Number(oh.offhandAttacksPerBonusAction) || 1) : 1;
          const ohAtkTag = ohMax > 1
            ? (oh.bonusAttackActive ? (" · " + oh.bonusAttacksRemaining + "/" + ohMax + " left") : (" · " + ohMax + " attacks"))
            : "";
          const btn = _gmDetEl("button", {
            type: "button",
            className: "gmQuickWeaponChip is-offhand",
            "aria-haspopup": "dialog",
            "data-gm-offhand-attack": atk.id,
            "data-gm-offhand-kind": atk.kind,
            "data-gm-offhand-attacks-max": String(ohMax)
          }, (atk.kind === "dwf" ? "Double-Weapon (Bonus): " : "Off-Hand (Bonus): ") + atk.itemName + " (" + (atk.toHitDisplay || (formatToHitDisplay(atk.toHit, atk.attackBonusDice))) + " · " + atk.damageNotation + ohAtkTag + ")");
          btn.addEventListener("click", () => {
            openGmActionResolutionModal(model.id, atk.actionSpec, {
              encounter,
              actionKey: atk.id,
              trigger: btn
            });
          });
          qChips.push(btn);
        }
      }
    }
    if (typeof resolveGmWeaponFireModeInfo === "function" && typeof reloadGmWeapon === "function") {
      const equipped = Array.isArray(model.evalCtx.session.equipped) ? model.evalCtx.session.equipped : [];
      for (const eq of equipped) {
        if (!eq || !eq.equipped || eq.stored) continue;
        let ws = null;
        try { ws = weaponStats(model.evalCtx.profile, eq, Boolean(model.evalCtx.session.rage), model.evalCtx.session); } catch {}
        if (!ws) continue;
        const fm = resolveGmWeaponFireModeInfo(soloCombatant, eq, ws, model.evalCtx);
        if (fm && fm.needsReload) {
          const slotLabel = fm.hasFreeReload ? "Free" : (fm.hasReactionReload ? "Reaction" : (fm.reloadActionOnly ? "Action" : "Action/Bonus"));
          const rBtn = _gmDetEl("button", {
            type: "button",
            className: "gmQuickWeaponChip is-reload",
            "data-gm-reload-weapon": eq.id
          }, "Reload " + eq.name + " (0/" + fm.reloadCap + " · " + slotLabel + ")");
          rBtn.addEventListener("click", () => {
            const rRes = reloadGmWeapon(model.id, eq.id, { encounterId: encounter?.id || null });
            if (rRes && rRes.ok) {
              if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              if (typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(model.name + " reloaded " + eq.name + " (" + rRes.ammoRemaining + "/" + rRes.reloadCap + ").");
              }
            } else if (typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback("Cannot reload " + eq.name + ": " + (rRes?.reason || "no slot available") + ".");
            }
          });
          qChips.push(rBtn);
        }
      }
    }
    if (qChips.length) {
      quickWeaponRowEl = _gmDetEl("div", {
        id: "gmDetailQuickWeaponStrip",
        className: "gmQuickWeaponStrip",
        role: "group",
        "aria-label": "Off-hand and reload actions"
      }, qChips);
    }
  }

  const companionBarEl = soloCombatant ? _renderGmDetailCompanionBar(soloCombatant, encounter) : null;
  const fallPanelEl = soloCombatant ? _renderGmDetailFallPanel(soloCombatant, encounter) : null;
  const barChildren = [headTop, companionBarEl, fallPanelEl, quickWeaponRowEl, turnCoverEl].filter(Boolean);

  // Compact Recharge quick toggles (synced with Play Surface + atomic GM Undo)
  const recharges = Array.isArray(model.rechargeAbilities) ? model.rechargeAbilities : [];
  if (recharges.length) {
    const rechBtns = recharges.map(ab => {
      const btn = _gmDetEl("button", {
        type: "button",
        className: "gmRechBtn" + (ab.spent ? " is-spent" : " is-ready"),
        "aria-pressed": String(!ab.spent),
        "data-gm-recharge-key": ab.key
      }, [
        _gmDetEl("span", { className: "gmRechName" }, ab.name),
        _gmDetEl("span", { className: "gmRechMeta" }, ab.label),
        _gmDetEl("span", { className: "gmRechState" }, ab.spent ? "Spent" : "Ready")
      ]);
      btn.addEventListener("click", () => {
        if (typeof setGmCombatantRechargeSpent === "function") {
          const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => setGmCombatantRechargeSpent(model.id, ab.key, !ab.spent));
          if (!res || res.ok !== false) {
            _gmPatchSoloControlsOrRender(model.id, { econOnly: true });
            if (typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback(model.name + ": " + ab.name + (ab.spent ? " recharged." : " marked spent."));
            }
          }
        }
      });
      return btn;
    });
    barChildren.push(_gmDetEl("div", { id: "gmDetailRechargeStrip", className: "gmTurnRechargeRow" }, rechBtns));
  }

  // Cross-actor Aura badges & Target Tagger chips (GM multi-actor context)
  const metaChips = [];
  const concCanon = _gmDetCanonKey(model.concentration || "");
  const ownedList = Array.isArray(model.ownedEffects) ? model.ownedEffects : [];
  const openTagger = _gmDetailUi.openTargetTagger &&
    encounter &&
    _gmDetailUi.openTargetTagger.encounterId === encounter.id &&
    _gmDetailUi.openTargetTagger.casterCombatantId === model.id
    ? _gmDetailUi.openTargetTagger
    : null;
  let activeTaggerEffect = null;

  const makeSustainUseBtn = (powerName, effObj) => {
    if (typeof _gmDetBuildSustainUseBtn !== "function") return null;
    return _gmDetBuildSustainUseBtn(model.combatant, encounter, powerName, effObj);
  };

  const makeTargetsBtn = (effObj, effKey) => {
    if (typeof isGmEffectTargetTaggerEligible === "function" && !isGmEffectTargetTaggerEligible(effObj)) {
      return null;
    }
    const count = Array.isArray(effObj?.targetCombatantIds) ? effObj.targetCombatantIds.length : 0;
    const isOpen = Boolean(openTagger && (openTagger.effectKey === effKey || _gmDetCanonKey(openTagger.effectKey) === _gmDetCanonKey(effObj.name)));
    if (isOpen) activeTaggerEffect = effObj;
    const btn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailChipTargetBtn" + (isOpen ? " is-active" : ""),
      "aria-expanded": String(isOpen),
      "data-gm-tag-targets": effKey
    }, count > 0 ? ("Targets (" + count + ")") : "Targets");
    btn.addEventListener("click", () => {
      if (isOpen) closeGmEffectTargetTagger();
      else openGmEffectTargetTagger(model.id, effKey, { encounter });
    });
    return btn;
  };

  if (model.concentration) {
    const ownedConc = ownedList.find(e => e && (e.concentration || _gmDetCanonKey(e.name) === concCanon)) || null;
    const concKey = ownedConc?.id || model.concentration;
    const concBreakBtn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailChipRemove",
      "aria-label": "End concentration on " + model.concentration
    }, [createDialogCloseIcon()]);
    concBreakBtn.addEventListener("click", () => {
      if (typeof breakGmConcentration === "function") {
        const res = breakGmConcentration(model.id, { encounterId: encounter?.id, reason: "manual" });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(res?.notice || (model.name + " ended concentration on " + model.concentration + "."));
        }
      }
    });
    const concSustainBtn = makeSustainUseBtn(model.concentration, ownedConc);
    metaChips.push(_gmDetEl("span", {
      className: "gmDetailChipGroup is-conc",
      "data-gm-conc-effect": model.concentration
    }, [
      _gmDetEl("span", { className: "gmDetailChipText" }, "Conc: " + model.concentration + (ownedConc?.auraRadius ? (" · " + ownedConc.auraRadius) : "")),
      concSustainBtn,
      makeTargetsBtn(ownedConc || { id: concKey, name: model.concentration, targetCombatantIds: [] }, concKey),
      concBreakBtn
    ]));
  }

  for (const eff of ownedList) {
    if (!eff || !eff.name) continue;
    if (concCanon && _gmDetCanonKey(eff.name) === concCanon) continue;
    const effKey = eff.id || eff.name;
    const effSustainBtn = makeSustainUseBtn(eff.name, eff);
    const effRemoveBtn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailChipRemove",
      "aria-label": "End " + eff.name,
      "data-gm-remove-owned-effect": effKey
    }, [createDialogCloseIcon()]);
    effRemoveBtn.addEventListener("click", () => {
      if (typeof removeGmCombatantEffect === "function") {
        const res = removeGmCombatantEffect(model.id, effKey, { encounterId: encounter?.id, reason: "end" });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(res?.notice || (model.name + " ended " + eff.name + "."));
        }
      }
    });
    metaChips.push(_gmDetEl("span", {
      className: "gmDetailChipGroup is-effect",
      "data-gm-owned-effect": eff.name
    }, [
      _gmDetEl("span", { className: "gmDetailChipText" }, eff.name + (eff.auraRadius ? (" · " + eff.auraRadius) : "")),
      effSustainBtn,
      makeTargetsBtn(eff, effKey),
      effRemoveBtn
    ]));
  }

  for (const inc of (model.incomingEffects || [])) {
    if (!inc || !inc.name) continue;
    const casterObj = (encounter?.combatants || []).find(c => c.id === inc.casterCombatantId);
    const incLabel = inc.name + (casterObj ? (" · from " + casterObj.name) : "") + (inc.auraRadius ? (" · " + inc.auraRadius) : "");
    metaChips.push(_gmDetEl("span", {
      className: "gmDetailChipGroup is-incoming",
      "data-gm-incoming-effect": inc.name
    }, [
      _gmDetEl("span", { className: "gmDetailChipText" }, incLabel)
    ]));
  }

  for (const aura of (model.emittedAuras || [])) {
    const aBtn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailAuraBadge is-emitted",
      "data-gm-aura": aura.name,
      "data-gm-aura-badge": "emitted"
    }, _gmDetFormatAuraChipLabel(aura));
    aBtn.addEventListener("click", () => _gmDetOpenAuraPopover(aBtn, aura, true));
    metaChips.push(aBtn);
  }
  for (const aura of (model.affectingAuras || [])) {
    metaChips.push(_gmDetBuildAffectingAuraChip(aura, model.id, model.name));
  }

  if (metaChips.length) {
    barChildren.push(_gmDetEl("div", { id: "gmDetailMetaChips", className: "gmChipRow gmDetailMetaChips" }, metaChips));
  }
  if (activeTaggerEffect) {
    barChildren.push(_renderGmDetailTargetTagger(model, encounter, activeTaggerEffect));
  }

  return _gmDetEl("section", {
    id: "gmTurnControlBar",
    className: "gmTurnControlBar",
    "aria-label": "Combatant turn controls"
  }, barChildren);
}

function _renderGmSoloInlineConditionHost(solo, encounter, ctx) {
  const openCondState = typeof getGmOverviewConditionEditorState === "function" ? getGmOverviewConditionEditorState() : null;
  if (
    openCondState &&
    openCondState.encounterId === encounter.id &&
    openCondState.combatantId === solo.id &&
    typeof resolveGmOverviewRowModel === "function" &&
    typeof _renderGmOverviewConditionEditorRow === "function"
  ) {
    const rowModel = resolveGmOverviewRowModel(solo, encounter, ctx);
    if (rowModel) {
      const tr = _renderGmOverviewConditionEditorRow(rowModel, encounter);
      const box = tr?.firstElementChild?.firstElementChild || null;
      if (box) {
        return _gmDetEl("div", {
          id: "gmSoloInlineEditorHost",
          className: "gmSquadEditorHost",
          "data-gm-solo-editor": "condition",
          "data-combatant-id": solo.id
        }, [box]);
      }
    }
  }
  return null;
}

function _gmDetBuildFieldObjectsTargetGroup(encounter, st, opts = {}) {
  if (!encounter) return null;
  const targets = collectGmEncounterDeployables(encounter, { destructibleOnly: true });
  if (!targets.length) return null;

  const activeDepId = st && st._selectedDeployableTargetId ? String(st._selectedDeployableTargetId) : "";
  const activeResult = st && st._lastDeployableResult ? st._lastDeployableResult : null;
  const atkBonus = Number.isFinite(Number(opts.attackBonus)) ? Number(opts.attackBonus) : null;

  const chips = targets.map(entry => {
    const d = entry.instance;
    const isSel = activeDepId === entry.targetId;
    const metaParts = [];
    if (d.ac != null) {
      metaParts.push("AC " + d.ac + (atkBonus !== null ? (" (needs " + Math.max(2, Math.min(20, d.ac - atkBonus)) + "+)") : ""));
    }
    if (d.maxHp != null) metaParts.push(d.hp + "/" + d.maxHp + " HP");
    if (d.damageThreshold > 0) metaParts.push("DT " + d.damageThreshold);
    if (d.collapsed) metaParts.push("Collapsed");
    const chip = _gmDetEl("button", {
      type: "button",
      className: "gmTargetPickChip is-deployable" + (isSel ? " is-selected" : ""),
      "aria-pressed": String(isSel),
      "data-gm-target-chip": entry.targetId,
      "data-gm-target-side": "deployable"
    }, [
      _gmDetEl("span", { className: "gmTargetPickName" }, (d.name || "Field Object") + (entry.ownerName ? (" (" + entry.ownerName + ")") : "")),
      metaParts.length ? _gmDetEl("span", { className: "gmTargetPickMeta" }, metaParts.join(" · ")) : null
    ]);
    chip.addEventListener("click", () => {
      if (!st) return;
      st._selectedDeployableTargetId = isSel ? "" : entry.targetId;
      st._lastDeployableResult = null;
      if (typeof opts.onRefresh === "function") opts.onRefresh();
    });
    return chip;
  });

  const groupChildren = [
    _gmDetEl("div", { className: "gmTargetGroupHead" }, [
      _gmDetEl("span", { className: "gmTargetGroupLabel" }, "Field Objects (" + targets.length + ")")
    ]),
    _gmDetEl("div", { className: "gmTargetChipGrid", role: "group", "aria-label": "Field object targets" }, chips)
  ];

  const selEntry = activeDepId ? targets.find(t => t.targetId === activeDepId) : null;
  if (selEntry) {
    const d = selEntry.instance;
    const dmgVal = Number.isFinite(Number(st._deployableDmgInput)) ? Number(st._deployableDmgInput) : 10;
    const defaultType = String(opts.damageType || "").trim().toLowerCase() || "energy";
    const dmgType = String(st._deployableDmgType ?? defaultType).toLowerCase();
    const isMelee = st._deployableIsMelee !== undefined ? Boolean(st._deployableIsMelee) : Boolean(opts.isMeleeWeapon);

    const amtInput = _gmDetEl("input", {
      type: "number",
      min: "0",
      step: "1",
      value: String(dmgVal),
      className: "gmMiniInput",
      "aria-label": "Damage amount for " + (d.name || "Field Object"),
      "data-gm-deployable-dmg-input": "true"
    });
    amtInput.addEventListener("input", () => {
      st._deployableDmgInput = Math.max(0, Math.trunc(Number(amtInput.value) || 0));
    });

    const meleeBtn = _gmDetEl("button", {
      type: "button",
      className: "gmMiniBtn" + (isMelee ? " is-selected" : ""),
      "aria-pressed": String(isMelee),
      "data-gm-deployable-melee-toggle": "true"
    }, isMelee ? "Melee weapon" : "Non-melee");
    meleeBtn.addEventListener("click", () => {
      st._deployableIsMelee = !isMelee;
      if (typeof opts.onRefresh === "function") opts.onRefresh();
    });

    const allDmgTypes = GM_TARGET_DAMAGE_TYPES.includes(dmgType)
      ? GM_TARGET_DAMAGE_TYPES
      : [dmgType, ...GM_TARGET_DAMAGE_TYPES];
    const typeButtons = allDmgTypes.map(t => {
      const tb = _gmDetEl("button", {
        type: "button",
        className: "gmMiniBtn" + (dmgType === t ? " is-selected" : ""),
        "aria-pressed": String(dmgType === t),
        "data-gm-deployable-dmg-type": t
      }, t.charAt(0).toUpperCase() + t.slice(1));
      tb.addEventListener("click", () => {
        st._deployableDmgType = t;
        if (typeof opts.onRefresh === "function") opts.onRefresh();
      });
      return tb;
    });

    const applyBtn = _gmDetEl("button", {
      type: "button",
      className: "gmPrimaryBtn",
      "data-gm-deployable-apply-dmg": selEntry.targetId
    }, "Apply to " + (d.name || "Object"));
    applyBtn.addEventListener("click", () => {
      const amount = Math.max(0, Math.trunc(Number(amtInput.value) || 0));
      let res = null;
      transactGmEncounter("Damage " + (d.name || "Field Object") + " (" + amount + ")", draft => {
        res = damageGmDeployableTargetPure(draft, selEntry.targetId, amount, {
          _inPlace: true,
          damageType: dmgType,
          isMeleeWeapon: isMelee,
          isWeapon: Boolean(opts.isWeapon || isMelee)
        });
        return draft;
      });
      st._lastDeployableResult = res;
      renderGmWorkspace();
      if (typeof opts.onRefresh === "function") opts.onRefresh();
    });

    groupChildren.push(_gmDetEl("div", {
      className: "gmStageCard gmDeployableTargetBox",
      "data-gm-deployable-target-panel": selEntry.targetId
    }, [
      _gmDetEl("div", { className: "gmChipRow" }, [
        amtInput,
        meleeBtn,
        applyBtn
      ]),
      _gmDetEl("div", { className: "gmChipRow", role: "group", "aria-label": "Damage type" }, typeButtons)
    ]));
  }

  if (activeResult && activeResult.ok) {
    let msg = "";
    let tone = "is-ok";
    if (activeResult.immune) {
      msg = activeResult.name + ": Immune — 0 damage applied.";
      tone = "is-warn";
    } else if (activeResult.blockedByThreshold) {
      msg = activeResult.name + ": Below damage threshold — 0 HP lost.";
      tone = "is-warn";
    } else if (activeResult.collapsed) {
      msg = activeResult.name + ": Collapsed (0 HP)" + (activeResult.zeroHpEffect ? (" — " + activeResult.zeroHpEffect) : ".");
      tone = "is-warn";
    } else if (activeResult.destroyed) {
      msg = activeResult.name + ": Destroyed" + (activeResult.zeroHpEffect ? (" — " + activeResult.zeroHpEffect) : ".");
      tone = "is-danger";
    } else {
      msg = activeResult.name + ": " + activeResult.applied + " damage applied" + (activeResult.resisted ? " (resisted)" : "") + (activeResult.maxHp != null ? (" (" + activeResult.hp + "/" + activeResult.maxHp + " HP).") : ".");
    }
    groupChildren.push(_gmDetEl("div", {
      className: "deployableFeedback " + tone,
      role: "status",
      "data-gm-deployable-feedback": "true"
    }, msg));
  }

  return _gmDetEl("div", {
    className: "gmTargetGroup is-deployables",
    "data-gm-target-group": "deployables"
  }, groupChildren);
}

function renderGmFieldObjectsStrip(enc, opts = {}) {
  if (!enc) return null;
  const activeCombatant = opts.activeCombatant || null;
  const fieldObjs = collectGmEncounterDeployables(enc);
  const allyInts = activeCombatant ? collectGmAllyDeployableInteractions(enc, activeCombatant) : [];
  if (!fieldObjs.length && !allyInts.length) return null;

  if (typeof openDeployableModal !== "function" && typeof ensureDeployablesLoaded === "function") {
    ensureDeployablesLoaded().catch(() => {});
  }

  const children = [];
  if (fieldObjs.length > 0) {
    const depChips = fieldObjs.map(entry => {
      const d = entry.instance;
      const isZero = d.maxHp != null && d.hp <= 0;
      const isLow = d.maxHp != null && d.maxHp > 0 && !isZero && (d.hp / d.maxHp) <= 0.25;
      const isMid = d.maxHp != null && d.maxHp > 0 && !isZero && !isLow && (d.hp / d.maxHp) <= 0.5;
      const modeLbl = d.mode ? String(d.mode).replace(/[-_]+/g, " ").replace(/\b\w/g, ch => ch.toUpperCase()) : "";
      const titleTxt = modeLbl ? ((d.name || "Field Object") + " · " + modeLbl) : (d.name || "Field Object");
      let statsTxt = "";
      if (typeof _formatDeployableChipTelemetry === "function") {
        statsTxt = _formatDeployableChipTelemetry(d);
      } else {
        const parts = [];
        if (d.maxHp != null) parts.push(d.hp + "/" + d.maxHp + " HP");
        if (d.ac != null) parts.push("AC " + d.ac);
        if (d.maxHp == null && d.chargesMax != null) parts.push(d.charges + "/" + d.chargesMax + " chg");
        statsTxt = parts.join(" · ");
      }
      const chip = _gmDetEl("button", {
        type: "button",
        className: "compBarChip deployableChip" + (isZero ? " is-zero" : (isLow ? " is-low" : (isMid ? " is-mid" : ""))),
        "data-gm-field-object-id": entry.targetId,
        "data-deployable-id": entry.deployableId,
        "aria-haspopup": "dialog"
      }, [
        _gmDetEl("strong", {}, titleTxt),
        statsTxt ? _gmDetEl("span", { className: "compBarStats" }, statsTxt) : null,
        entry.ownerName ? _gmDetEl("small", { className: "compBarStats" }, entry.ownerName) : null,
        d.collapsed ? _gmDetEl("small", { className: "compBarConcTag" }, "Collapsed") : null
      ]);
      chip.addEventListener("click", ev => {
        const trigger = ev.currentTarget;
        const launch = () => {
          if (typeof openDeployableModal !== "function") return;
          const liveEnc = getActiveGmEncounter() || enc;
          const liveEntry = liveEnc ? findGmDeployableTarget(liveEnc, entry.targetId) : entry;
          if (!liveEntry) return;
          const actorRef = liveEntry.ownerSession
            ? { profile: liveEntry.ownerProfile || {}, session: liveEntry.ownerSession }
            : { profile: {}, session: { deployables: [liveEntry.instance] } };
          openDeployableModal(liveEntry.deployableId, trigger, {
            actor: actorRef,
            hostMutate: (label, fn) => {
              transactGmEncounter(label || ("Update " + (liveEntry.instance?.name || "Field Object")), draft => {
                const tEntry = findGmDeployableTarget(draft, entry.targetId);
                if (!tEntry) return draft;
                if (tEntry.ownerSession) {
                  if (!Array.isArray(tEntry.ownerSession.deployables)) tEntry.ownerSession.deployables = [];
                  if (typeof fn === "function") fn(tEntry.ownerSession, tEntry.ownerProfile || {});
                } else if (tEntry.standaloneCombatant && tEntry.standaloneCombatant.detachedDeployable) {
                  const tmp = { deployables: [tEntry.standaloneCombatant.detachedDeployable] };
                  if (typeof fn === "function") fn(tmp, {});
                  if (tmp.deployables.length === 0) tEntry.standaloneCombatant.defeated = true;
                  else tEntry.standaloneCombatant.detachedDeployable = tmp.deployables[0];
                }
                return draft;
              });
              renderGmWorkspace();
            }
          });
        };
        if (typeof openDeployableModal === "function") launch();
        else if (typeof ensureDeployablesLoaded === "function") ensureDeployablesLoaded().then(launch, () => {});
      });
      return chip;
    });
    children.push(_gmDetEl("div", { className: "gmStageCardTitleWrap" }, [
      _gmDetEl("span", { className: "gmStatLabel" }, "Field Objects"),
      _gmDetEl("span", { className: "gmTag" }, String(fieldObjs.length))
    ]));
    children.push(_gmDetEl("div", { className: "gmChipRow" }, depChips));
  }

  if (allyInts.length > 0 && activeCombatant) {
    const intBtns = allyInts.map(ai => {
      const costLbl = ai.actionCost ? (ai.actionCost.charAt(0).toUpperCase() + ai.actionCost.slice(1)) : "";
      const descParts = [ai.deployableName + " available"];
      if (costLbl) descParts.push(costLbl);
      if (ai.effectKind === "heal" && ai.formattedFormula) descParts.push("Heal " + ai.formattedFormula);
      else if (ai.label) descParts.push(ai.label);
      if (ai.remainingCharges != null) descParts.push(ai.remainingCharges + " left");
      if (!ai.eligible && ai.ineligibleReason) descParts.push(ai.ineligibleReason);
      const btn = _gmDetEl("button", {
        type: "button",
        className: "gmMiniBtn",
        disabled: !ai.eligible,
        "data-gm-ally-deployable-action": ai.deployableId,
        "data-gm-ally-deployable-interaction": ai.interactionId
      }, descParts.join(" · "));
      if (ai.eligible) {
        btn.addEventListener("click", () => {
          const res = applyGmAllyDeployableInteraction(activeCombatant.id, ai.targetId, ai.interactionId, {
            encounterId: enc.id
          });
          renderGmWorkspace();
          if (res && res.ok && typeof _syncHostTopBarAndFeedback === "function") {
            const msg = res.healAmount > 0
              ? ("Used " + res.deployableName + " on " + activeCombatant.name + " (+" + res.healAmount + " HP).")
              : ("Used " + res.deployableName + " on " + activeCombatant.name + ".");
            _syncHostTopBarAndFeedback(msg);
          }
        });
      }
      return btn;
    });
    children.push(_gmDetEl("div", {
      className: "gmChipRow",
      "data-gm-ally-deployable-cues": "true"
    }, intBtns));
  }

  return _gmDetEl("section", {
    id: opts.id || "gmDetailFieldObjectsStrip",
    className: "gmStageCard gmFieldObjectsStrip",
    "aria-label": opts.ariaLabel || "Active field objects and ally interactions"
  }, children);
}

function renderGmSoloTurnView(stageEl, ctx, opts = {}) {
  if (!stageEl || !ctx || !ctx.encounter) return;
  const enc = ctx.encounter;
  const order = Array.isArray(ctx.order) ? ctx.order : [];
  const targetEntry = opts.targetEntry || ctx.inspectedEntry || ctx.actingEntry || order[0];
  if (!targetEntry || targetEntry.kind !== "combatant") return;

  const members = typeof getGmTurnCombatants === "function"
    ? getGmTurnCombatants(enc, targetEntry.turnKey)
    : [];
  const solo = members[0];
  if (!solo) return;

  const model = buildGmSoloTurnModel(solo, enc, ctx);
  if (!model) return;

  const evalCtx = typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(solo)
    : { profile: null, session: null };

  const nodes = [];
  if (opts.diverge) nodes.push(opts.diverge);
  if (opts.switcher) nodes.push(opts.switcher);

  // 1. GM-contextual Turn Control Bar (Acted, Reaction, Legendary, Recharge, Aura/Target Tagger)
  nodes.push(_renderGmSoloTurnControlBar(model, enc));

  // Pass M8p.9: Conditional Field Objects sub-strip + ally reaction/interaction cues
  const depStrip = renderGmFieldObjectsStrip(enc, { id: "gmDetailFieldObjectsStrip", activeCombatant: solo });
  if (depStrip) nodes.push(depStrip);

  // Optional inline Condition editor (opened via + Effect on the embedded Play Surface)
  const condHost = _renderGmSoloInlineConditionHost(solo, enc, ctx);
  if (condHost) nodes.push(condHost);

  // 2. Canonical Player Play View (Pass 7.20h: keep #gmDetailPlaySurfaceHost mounted in place for __sw5ePlaySurfaceCtx reuse)
  let root = stageEl.querySelector("#gmSoloTurnView");
  let stageBody = root ? root.querySelector(".gmTurnStageBody") : null;
  let playSurfaceHost = stageBody ? stageBody.querySelector("#gmDetailPlaySurfaceHost") : null;
  if (root && stageBody && playSurfaceHost && root.parentNode === stageEl) {
    // Remove any non-root siblings (e.g. stray banners) without detaching root or playSurfaceHost
    for (const child of Array.from(stageEl.childNodes)) {
      if (child !== root) child.remove();
    }
    root.setAttribute("data-combatant-id", model.id);
    playSurfaceHost.setAttribute("data-combatant-id", model.id);
    for (const child of Array.from(root.childNodes)) {
      if (child !== stageBody) child.remove();
    }
    for (const n of nodes) {
      if (n) root.insertBefore(n, stageBody);
    }
  } else {
    playSurfaceHost = _gmDetEl("div", {
      id: "gmDetailPlaySurfaceHost",
      className: "gmTurnPlaySurfaceHost",
      "data-gm-play-surface": "solo",
      "data-combatant-id": model.id
    });
    stageBody = _gmDetEl("div", {
      className: "gmTurnStageBody"
    }, [playSurfaceHost]);
    nodes.push(stageBody);
    root = _gmDetEl("div", {
      id: "gmSoloTurnView",
      className: "gmSoloTurnView",
      "data-combatant-id": model.id
    }, nodes);
    stageEl.replaceChildren(root);
  }

  if (typeof renderPlayViewSurface === "function" && evalCtx && evalCtx.profile && evalCtx.session) {
    const adapter = typeof createGmPlaySurfaceAdapter === "function"
      ? createGmPlaySurfaceAdapter(solo.id, {
          encounterId: enc.id,
          onOpenEffects: () => {
            if (typeof openGmOverviewConditionEditor === "function") {
              openGmOverviewConditionEditor(solo.id, enc.id);
              if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
              else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            }
          },
          onAfterRender: handle => _gmDetDecoratePlaySurfaceActionRows(handle, model, enc, false)
        })
      : {
          surfaceId: "gm-solo-" + solo.id,
          showIdentityHeader: false,
          className: "gmTurnPlaySurface gmTurnPlaySurface--solo",
          onAfterRender: handle => _gmDetDecoratePlaySurfaceActionRows(handle, model, enc, false)
        };
    adapter.gmExecuteContext = _createGmStandardActionExecuteContext(solo.id, enc, { isSquad: false });
    const soloPlaySess = _gmBuildPlaySurfaceSessionWithTurn(evalCtx.session, solo, enc, model.turnEconomy || null);
    const handle = renderPlayViewSurface(playSurfaceHost, evalCtx.profile, soloPlaySess, adapter);
    _gmDetailUi.soloPlayHandle = { encounterId: enc.id, combatantId: solo.id, handle, model };
  }
}

/* ---------- Pass 7.20: Targeted Solo Turn Control Bar & Action-Row Patching ---------- */

function patchGmSoloTurnControls(combatantId, opts = {}) {
  if (typeof document === "undefined" || opts.forceFullRender) return false;
  const cid = String(combatantId || "").trim();
  if (!cid) return false;
  const root = document.getElementById("gmSoloTurnView");
  if (!root || root.getAttribute("data-combatant-id") !== cid) return false;
  const oldBar = document.getElementById("gmTurnControlBar");
  if (!oldBar) return false;

  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !Array.isArray(enc.combatants)) return false;
  const solo = enc.combatants.find(c => c && c.id === cid) || null;
  if (!solo) return false;

  const cachedRec = _gmDetailUi.soloPlayHandle;
  let model = null;
  if (opts.econOnly && cachedRec && cachedRec.combatantId === cid && cachedRec.encounterId === enc.id && cachedRec.model) {
    const prev = cachedRec.model;
    const nextEcon = typeof resolveGmTurnActionEconomy === "function"
      ? resolveGmTurnActionEconomy(solo, prev.evalCtx, { encounter: enc })
      : prev.turnEconomy;
    const nextRech = typeof resolveGmCombatantRechargeAbilities === "function"
      ? resolveGmCombatantRechargeAbilities(solo)
      : prev.rechargeAbilities;
    const nextLeg = getCombatantLiveLegendaryActions(solo);
    model = Object.assign({}, prev, {
      combatant: solo,
      reactionUsed: typeof getCombatantLiveReactionUsed === "function" ? getCombatantLiveReactionUsed(solo) : Boolean(solo.reactionUsed),
      reactionState: nextEcon ? ((nextEcon.lockedOut || nextEcon.noReactions) ? "blocked" : (nextEcon.reactionUsed ? "used" : "ready")) : prev.reactionState,
      legendaryMax: nextLeg.max,
      legendaryRemaining: nextLeg.remaining,
      rechargeAbilities: nextRech,
      turnEconomy: nextEcon
    });
    cachedRec.model = model;
  } else {
    model = buildGmSoloTurnModel(solo, enc);
    if (cachedRec && cachedRec.combatantId === cid && cachedRec.encounterId === enc.id) {
      cachedRec.model = model;
    }
  }
  if (!model) return false;

  // Preserve focus target inside #gmTurnControlBar
  let focusSelector = opts.focusSelector || "";
  const activeEl = document.activeElement;
  if (!focusSelector && activeEl && oldBar.contains(activeEl)) {
    if (activeEl.id) focusSelector = "#" + activeEl.id;
    else if (activeEl.hasAttribute("data-gm-recharge-key")) {
      focusSelector = '[data-gm-recharge-key="' + activeEl.getAttribute("data-gm-recharge-key") + '"]';
    } else if (activeEl.hasAttribute("data-gm-econ-slot")) {
      focusSelector = '[data-gm-econ-slot="' + activeEl.getAttribute("data-gm-econ-slot") + '"]';
    }
  }

  const newBar = _renderGmSoloTurnControlBar(model, enc, { keepOverridesOpen: Boolean(opts.keepOverridesOpen) });
  oldBar.replaceWith(newBar);

  // Sync optional solo inline condition editor host without remounting play surface
  const existingCondHost = document.getElementById("gmSoloInlineEditorHost");
  const nextCondHost = _renderGmSoloInlineConditionHost(solo, enc, { encounter: enc });
  if (existingCondHost && nextCondHost) {
    existingCondHost.replaceWith(nextCondHost);
  } else if (existingCondHost && !nextCondHost) {
    existingCondHost.remove();
  } else if (!existingCondHost && nextCondHost) {
    newBar.insertAdjacentElement("afterend", nextCondHost);
  }

  // Re-render or re-decorate existing Play Surface handle in-place without tearing down root DOM
  const playHandleRec = _gmDetailUi.soloPlayHandle;
  if (playHandleRec && playHandleRec.combatantId === cid && playHandleRec.encounterId === enc.id && playHandleRec.handle) {
    if (opts.syncPlaySurface && typeof playHandleRec.handle.rerender === "function") {
      const freshEval = model.evalCtx || buildGmActorEvalContext(solo, { encounter: enc });
      if (freshEval && freshEval.profile && freshEval.session) {
        playHandleRec.handle.rerender(freshEval.profile, freshEval.session);
      } else {
        _gmDetDecoratePlaySurfaceActionRows(playHandleRec.handle, model, enc, false);
      }
    } else {
      _gmDetDecoratePlaySurfaceActionRows(playHandleRec.handle, model, enc, false);
    }
  }
  if (opts.syncPlaySurface) {
    const offTurnSlot = document.getElementById("gmOffTurnSlot");
    if (offTurnSlot) {
      offTurnSlot.replaceChildren();
      const hasOffTurn = enc.started ? renderGmOffTurnInterruptStrip(offTurnSlot, { encounter: enc }) : false;
      offTurnSlot.hidden = !hasOffTurn;
    }
  }

  if (typeof _gmSyncRailItemForCombatant === "function") {
    _gmSyncRailItemForCombatant(solo, enc);
  }

  if (focusSelector) {
    const nextFocus = newBar.querySelector(focusSelector) || document.querySelector(focusSelector);
    if (nextFocus && !nextFocus.disabled && typeof nextFocus.focus === "function") {
      nextFocus.focus();
    }
  }

  if (typeof _gmPerfStats === "object" && _gmPerfStats) {
    _gmPerfStats.targetedDetailPatches += 1;
  }
  return true;
}

function _gmPatchSoloControlsOrRender(combatantId, opts = {}) {
  if (!(_gmDetailUi.targetPanel && _gmDetailUi.targetPanel.actorId === combatantId) && patchGmSoloTurnControls(combatantId, opts)) return true;
  if (typeof _gmPerfStats === "object" && _gmPerfStats) _gmPerfStats.fullWorkspaceFallbacks += 1;
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  return false;
}

/* ============================================================================
   Pass 7.12 — Squad Turn View (Shared Statblock + Compact #1–#N Member Strip)
   Reuses pure buildGmSoloTurnModel() / resolveGrantedActions(profile, session)
   for one shared statblock alongside a compact #1–#N member strip with live HP
   fill-bars, condition chips, Acted checkoff, Reaction toggle, and inline quick
   HP / Condition editors backed by atomic per-encounter Undo.
   ============================================================================ */

function _gmDetResolveMemberReactionState(member) {
  const conds = typeof getCombatantLiveConditions === "function"
    ? getCombatantLiveConditions(member)
    : (Array.isArray(member?.conditions) ? member.conditions : []);
  const noReactSet = typeof GM_NO_REACTION_CONDITIONS !== "undefined" && GM_NO_REACTION_CONDITIONS
    ? GM_NO_REACTION_CONDITIONS
    : new Set(["incapacitated", "paralyzed", "petrified", "shocked", "stunned", "unconscious"]);
  let blockingCond = "";
  for (const c of conds) {
    const nm = String(typeof c === "string" ? c : (c?.name || "")).trim();
    if (nm && noReactSet.has(nm.toLowerCase())) {
      blockingCond = nm;
      break;
    }
  }
  const canReactNow = typeof canGmCombatantReact === "function"
    ? canGmCombatantReact(member)
    : (!member?.defeated && !member?.staged && !member?.reactionUsed && !blockingCond);
  const reactionState = member?.defeated || blockingCond
    ? "blocked"
    : (member?.reactionUsed ? "used" : (canReactNow ? "ready" : "blocked"));
  const reactionBlockedReason = member?.defeated
    ? "Defeated"
    : (blockingCond ? ("Reactions blocked while " + blockingCond) : "");
  return { canReactNow, reactionState, reactionBlockedReason };
}

function setGmSquadAllActed(squadId, acted, opts = {}) {
  const sid = String(squadId || "").trim();
  if (!sid) return { ok: false, count: 0 };
  const flag = Boolean(acted);
  let count = 0;

  if (typeof transactGmEncounter === "function") {
    (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => transactGmEncounter(flag ? "Mark squad acted" : "Clear squad acted", draft => {
      const list = Array.isArray(draft?.combatants) ? draft.combatants : [];
      for (const c of list) {
        if (!c || c.squadId !== sid || c.staged || c.defeated) continue;
        c.acted = flag;
        count += 1;
      }
      return draft;
    }, {
      encounterId: opts.encounterId || null,
      defer: opts.defer === true
    }));
  } else if (typeof setGmCombatantActed === "function") {
    const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
    const list = Array.isArray(enc?.combatants) ? enc.combatants : [];
    for (const c of list) {
      if (!c || c.squadId !== sid || c.staged || c.defeated) continue;
      setGmCombatantActed(c.id, flag, { defer: true });
      count += 1;
    }
  }

  if (opts.render !== false) {
    if (!patchGmSquadAllActed(sid, opts)) {
      if (typeof _gmPerfStats === "object" && _gmPerfStats) _gmPerfStats.fullWorkspaceFallbacks += 1;
      if (typeof renderGmWorkspace === "function") renderGmWorkspace();
    }
  }
  return { ok: count > 0, count, acted: flag };
}

function _buildGmSquadMemberViewModel(m, idx = 0) {
  const maxHp = typeof getCombatantLiveMaxHp === "function"
    ? getCombatantLiveMaxHp(m)
    : Math.max(0, Number.isFinite(Number(m.maxHp)) ? Math.trunc(Number(m.maxHp)) : 0);
  const hp = typeof getCombatantLiveHp === "function"
    ? getCombatantLiveHp(m)
    : Math.max(0, Number.isFinite(Number(m.hp)) ? Math.trunc(Number(m.hp)) : 0);
  const tempHp = typeof getCombatantLiveTempHp === "function"
    ? getCombatantLiveTempHp(m)
    : Math.max(0, Number.isFinite(Number(m.tempHp)) ? Math.trunc(Number(m.tempHp)) : 0);
  const hpPct = maxHp > 0 ? Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100))) : 0;
  const hpTone = maxHp <= 0 || hpPct <= 25 ? "low" : (hpPct <= 50 ? "mid" : "high");
  const conds = typeof getCombatantLiveConditions === "function"
    ? getCombatantLiveConditions(m).slice()
    : (Array.isArray(m.conditions) ? m.conditions.slice() : []);
  const condLow = new Set(conds.map(c => String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase()).filter(Boolean));
  const incapacitated = condLow.has("incapacitated") || condLow.has("paralyzed") || condLow.has("petrified") || condLow.has("stunned") || condLow.has("unconscious") || Boolean(m.defeated);
  const react = _gmDetResolveMemberReactionState(m);
  const memberRes = typeof resolveGmCombatantResources === "function"
    ? resolveGmCombatantResources(m)
    : { pools: [], rechargeAbilities: [] };
  const liveAcInfo = typeof resolveGmCombatantLiveAc === "function"
    ? resolveGmCombatantLiveAc(m, null, { ignoreCover: true })
    : null;
  const liveAc = liveAcInfo && Number.isFinite(Number(liveAcInfo.value))
    ? Math.trunc(Number(liveAcInfo.value))
    : (typeof getCombatantLiveAc === "function"
      ? getCombatantLiveAc(m)
      : (Number.isFinite(Number(m.ac)) ? Math.trunc(Number(m.ac)) : 10));
  const liveConc = typeof getCombatantLiveConcentration === "function"
    ? getCombatantLiveConcentration(m)
    : String(m.concentration || "").trim();
  const liveEffectsRaw = typeof getCombatantLiveEffects === "function"
    ? getCombatantLiveEffects(m)
    : (Array.isArray(m.effects) ? m.effects : []);
  const liveReactionUsed = typeof getCombatantLiveReactionUsed === "function"
    ? getCombatantLiveReactionUsed(m)
    : Boolean(m.reactionUsed);

  return {
    memberNumber: idx + 1,
    id: m.id,
    name: String(m.name || ("Member #" + (idx + 1))),
    ac: liveAc,
    hp,
    maxHp,
    tempHp,
    hpPct,
    hpTone,
    acted: Boolean(m.acted),
    defeated: Boolean(m.defeated),
    incapacitated,
    concentration: liveConc,
    activeEffects: liveEffectsRaw.filter(ef => {
      const cKey = _gmDetCanonKey(liveConc);
      return ef && ef.name && ef.isCondition !== true && (!cKey || _gmDetCanonKey(ef.name) !== cKey);
    }),
    conditions: conds,
    reactionUsed: liveReactionUsed,
    reactionState: react.reactionState,
    reactionBlockedReason: react.reactionBlockedReason,
    resources: memberRes.pools || [],
    rechargeAbilities: memberRes.rechargeAbilities || [],
    turnEconomy: typeof resolveGmTurnActionEconomy === "function" ? resolveGmTurnActionEconomy(m, null, { encounter: typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null }) : null,
    combatant: m
  };
}

function _gmSyncSquadStripSummaryAndHeader(enc, squadId) {
  const strip = document.getElementById("gmSquadMemberStrip");
  if (!strip || !enc || !squadId) return;
  const allMembers = (Array.isArray(enc.combatants) ? enc.combatants : [])
    .filter(c => c && c.squadId === squadId && !c.staged);
  const activeMembers = allMembers.filter(c => !c.defeated);
  const totalCount = allMembers.length;
  const activeCount = activeMembers.length;
  const actedCount = activeMembers.filter(c => Boolean(c.acted)).length;
  const allActed = activeCount > 0 && actedCount === activeCount;
  const reactReady = activeMembers.filter(c => _gmDetResolveMemberReactionState(c).reactionState === "ready").length;

  const metaEl = strip.querySelector(".gmDetailSectionHead .gmHeaderMeta");
  if (metaEl) {
    metaEl.textContent = activeCount + "/" + totalCount + " active · " + actedCount + "/" + activeCount + " acted";
  }

  const activePill = document.getElementById("gmSquadActiveCountPill");
  if (activePill) {
    activePill.textContent = "Squad · " + activeCount + "/" + totalCount + " active";
  }
  const actedPill = document.getElementById("gmSquadActedProgress");
  if (actedPill) {
    actedPill.textContent = actedCount + "/" + activeCount + " acted";
    actedPill.classList.toggle("is-ready", allActed);
  }
  const allActedBtn = document.getElementById("gmSquadMarkAllActedBtn");
  if (allActedBtn) {
    allActedBtn.classList.toggle("is-active", allActed);
    allActedBtn.setAttribute("aria-pressed", String(allActed));
    allActedBtn.disabled = activeCount === 0;
    allActedBtn.textContent = allActed ? "Clear acted" : "Mark all acted";
  }
  const reactTile = document.getElementById("gmSquadReactionsTile");
  if (reactTile) {
    reactTile.classList.toggle("is-ready", reactReady > 0);
    reactTile.classList.toggle("is-used", reactReady <= 0);
    const rv = reactTile.querySelector(".gmStatValue");
    if (rv) rv.textContent = reactReady + " / " + activeCount;
  }
}

function patchGmSquadMemberCard(combatantId, opts = {}) {
  if (typeof document === "undefined" || opts.forceFullRender) return false;
  const cid = String(combatantId || "").trim();
  if (!cid) return false;
  const strip = document.getElementById("gmSquadMemberStrip");
  if (!strip) return false;
  const oldCard = strip.querySelector('[data-squad-member-id="' + cid + '"]');
  if (!oldCard) return false;

  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !Array.isArray(enc.combatants)) return false;
  const combatant = enc.combatants.find(c => c && c.id === cid) || null;
  if (!combatant || !combatant.squadId) return false;

  const squadId = combatant.squadId;
  const memberNum = Number.isFinite(Number(oldCard.getAttribute("data-member-number")))
    ? Math.max(1, Math.trunc(Number(oldCard.getAttribute("data-member-number"))))
    : 1;

  // Preserve focus target inside the replaced card
  let focusSelector = opts.focusSelector || "";
  const activeEl = document.activeElement;
  if (!focusSelector && activeEl && oldCard.contains(activeEl)) {
    if (activeEl.hasAttribute("data-gm-member-acted")) focusSelector = '[data-gm-member-acted="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-member-reaction")) focusSelector = '[data-gm-member-reaction="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-hp-btn")) focusSelector = '[data-gm-hp-btn="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-cond-add")) focusSelector = '[data-gm-cond-add="' + cid + '"]';
    else if (activeEl.hasAttribute("data-gm-member-recharge")) {
      focusSelector = '[data-gm-member-recharge="' + activeEl.getAttribute("data-gm-member-recharge") + '"]';
    }
  }

  const openHpState = typeof getGmOverviewHpEditorState === "function" ? getGmOverviewHpEditorState() : null;
  const openCondState = typeof getGmOverviewConditionEditorState === "function" ? getGmOverviewConditionEditorState() : null;
  const openHpId = openHpState && openHpState.encounterId === enc.id ? openHpState.combatantId : "";
  const openCondId = openCondState && openCondState.encounterId === enc.id ? openCondState.combatantId : "";

  // Clear .is-editing / .is-selected / .is-active on any OTHER squad card if the editor moved
  const otherEditing = strip.querySelectorAll(".gmSquadMemberCard.is-editing");
  for (let i = 0; i < otherEditing.length; i++) {
    const oc = otherEditing[i];
    const oid = oc.getAttribute("data-squad-member-id");
    if (oid && oid !== cid && oid !== openHpId && oid !== openCondId) {
      oc.classList.remove("is-editing");
      const oh = oc.querySelector(".gmSquadMemberHpBtn");
      if (oh) { oh.classList.remove("is-selected"); oh.setAttribute("aria-expanded", "false"); }
      const oco = oc.querySelector(".gmSquadCondBtn");
      if (oco) { oco.classList.remove("is-active"); oco.setAttribute("aria-expanded", "false"); }
    }
  }

  const memberVm = _buildGmSquadMemberViewModel(combatant, memberNum - 1);
  const squadHasCasting = Boolean(_gmDetailUi.squadHasCastingById[squadId]);
  const newCard = _renderGmSquadMemberCard(memberVm, enc, openHpId, openCondId, squadHasCasting);
  oldCard.replaceWith(newCard);

  // Sync #gmSquadInlineEditorHost in place without touching #gmSquadPlaySurfaceHost
  const existingEditor = document.getElementById("gmSquadInlineEditorHost");
  const allSquadMembers = enc.combatants
    .filter(c => c && c.squadId === squadId && !c.staged)
    .map((m, idx) => ({ id: m.id, combatant: m, memberNumber: idx + 1 }));
  const nextEditor = _renderGmSquadInlineEditorHost({ members: allSquadMembers }, enc, { encounter: enc }, openHpState, openCondState);
  if (existingEditor && nextEditor) {
    existingEditor.replaceWith(nextEditor);
  } else if (existingEditor && !nextEditor) {
    existingEditor.remove();
  } else if (!existingEditor && nextEditor) {
    strip.appendChild(nextEditor);
  }

  _gmSyncSquadStripSummaryAndHeader(enc, squadId);
  if (typeof _gmSyncRailItemForCombatant === "function") {
    _gmSyncRailItemForCombatant(combatant, enc);
  }

  if (focusSelector) {
    const nextFocus = strip.querySelector(focusSelector) || document.querySelector(focusSelector);
    if (nextFocus && !nextFocus.disabled && typeof nextFocus.focus === "function") {
      nextFocus.focus();
    }
  }

  if (typeof _gmPerfStats === "object" && _gmPerfStats) {
    _gmPerfStats.targetedDetailPatches += 1;
  }
  return true;
}

function _resolveGmSquadMemberEconStates(memberOrCombatant, mEcon) {
  const combatant = (memberOrCombatant && memberOrCombatant.combatant) ? memberOrCombatant.combatant : memberOrCombatant;
  const defeated = Boolean(memberOrCombatant?.defeated ?? combatant?.defeated);
  const acted = Boolean(!defeated && (memberOrCombatant?.acted ?? combatant?.acted));
  const rawEcon = mEcon || memberOrCombatant?.turnEconomy || null;
  const econ = (rawEcon && Number.isFinite(Number(rawEcon.actionsRemaining)))
    ? rawEcon
    : (combatant ? resolveGmTurnActionEconomy(combatant) : null);
  let actionState = !econ ? "ready" : ((econ.lockedOut || econ.actionBlockedByShocked) ? "blocked" : ((econ.actionsRemaining > 0 || econ.canContinueAttackAction) ? "ready" : "spent"));
  let bonusState = !econ ? "ready" : ((econ.lockedOut || econ.bonusBlockedByShocked) ? "blocked" : (econ.bonusActionsRemaining > 0 ? "ready" : "spent"));
  let reactState = !econ
    ? (memberOrCombatant?.reactionState === "blocked" ? "blocked" : ((memberOrCombatant?.reactionUsed ?? combatant?.reactionUsed) ? "spent" : "ready"))
    : ((econ.lockedOut || econ.noReactions) ? "blocked" : (econ.reactionUsed ? "spent" : "ready"));
  if (defeated) {
    actionState = "blocked";
    bonusState = "blocked";
    reactState = "blocked";
  } else if (acted) {
    if (actionState !== "blocked") actionState = "spent";
    if (bonusState !== "blocked") bonusState = "spent";
  }
  return { actionState, bonusState, reactState };
}

function _syncGmSquadCardEconStrip(cardEl, memberOrCombatant, mEcon) {
  if (!cardEl) return;
  const { actionState, bonusState, reactState } = _resolveGmSquadMemberEconStates(memberOrCombatant, mEcon);
  const slots = [
    ["action", "Action", actionState],
    ["bonus", "Bonus Action", bonusState],
    ["reaction", "Reaction", reactState]
  ];
  for (const [slotKey, label, state] of slots) {
    const chip = cardEl.querySelector('[data-gm-member-econ-slot="' + slotKey + '"]');
    if (!chip) continue;
    chip.classList.remove("is-ready", "is-spent", "is-blocked");
    chip.classList.add("is-" + state);
    chip.setAttribute("data-state", state);
    const stateLabel = state === "ready" ? "Ready" : (state === "blocked" ? "Blocked" : "Spent");
    chip.setAttribute("aria-label", label + ": " + stateLabel);
  }
}

function patchGmSquadAllActed(squadId, opts = {}) {
  if (typeof document === "undefined") return false;
  const sid = String(squadId || "").trim();
  if (!sid) return false;
  const root = document.getElementById("gmSquadTurnView");
  if (!root || root.getAttribute("data-squad-id") !== sid) return false;
  const strip = document.getElementById("gmSquadMemberStrip");
  if (!strip) return false;
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !Array.isArray(enc.combatants)) return false;

  const members = enc.combatants.filter(c => c && c.squadId === sid && !c.staged);
  for (const m of members) {
    const card = strip.querySelector('[data-squad-member-id="' + m.id + '"]');
    if (!card) continue;
    card.classList.toggle("is-acted", Boolean(!m.defeated && m.acted));
    const btn = card.querySelector('[data-gm-member-acted="' + m.id + '"]');
    if (btn) {
      btn.classList.toggle("is-active", Boolean(m.acted));
      btn.setAttribute("aria-pressed", String(Boolean(m.acted)));
      btn.textContent = m.acted ? "Acted ✓" : "Acted";
    }
    _syncGmSquadCardEconStrip(card, m);
  }
  _gmSyncSquadStripSummaryAndHeader(enc, sid);
  if (members[0] && typeof _gmSyncRailItemForCombatant === "function") {
    _gmSyncRailItemForCombatant(members[0], enc);
  }
  if (typeof _gmPerfStats === "object" && _gmPerfStats) {
    _gmPerfStats.targetedDetailPatches += 1;
  }
  return true;
}

function _gmPatchSquadMemberOrRender(combatantId, opts = {}) {
  if (patchGmSquadMemberCard(combatantId, opts)) return true;
  if (typeof _gmPerfStats === "object" && _gmPerfStats) _gmPerfStats.fullWorkspaceFallbacks += 1;
  if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  return false;
}

function buildGmSquadTurnModel(squadOrEntry, encounter = null, ctx = null) {
  const enc = encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
  if (!enc || !squadOrEntry) return null;

  let squadId = "";
  let turnKey = "";
  let entryMeta = null;
  if (typeof squadOrEntry === "string") {
    squadId = squadOrEntry.startsWith("squad:") ? squadOrEntry.slice(6) : squadOrEntry;
    turnKey = typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(squadId) : ("squad:" + squadId);
  } else if (typeof squadOrEntry === "object") {
    squadId = String(squadOrEntry.squadId || squadOrEntry.id || "").trim();
    turnKey = String(squadOrEntry.turnKey || (typeof gmTurnKeyForSquad === "function" ? gmTurnKeyForSquad(squadId) : ("squad:" + squadId)));
    entryMeta = squadOrEntry;
  }
  if (!squadId) return null;

  const squadObj = (Array.isArray(enc.squads) ? enc.squads : []).find(s => s && s.id === squadId) || null;
  let rawMembers = typeof getGmTurnCombatants === "function"
    ? getGmTurnCombatants(enc, turnKey)
    : [];
  if (!rawMembers.length && Array.isArray(enc.combatants)) {
    rawMembers = enc.combatants
      .filter(c => c && c.squadId === squadId && !c.staged)
      .slice()
      .sort((a, b) => {
        const ai = Number.isFinite(Number(a.squadMemberIndex)) ? Number(a.squadMemberIndex) : 9999;
        const bi = Number.isFinite(Number(b.squadMemberIndex)) ? Number(b.squadMemberIndex) : 9999;
        if (ai !== bi) return ai - bi;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
  }
  if (!rawMembers.length) return null;

  const memberModels = rawMembers.map((m, idx) => _buildGmSquadMemberViewModel(m, idx));

  const activeMembers = memberModels.filter(m => !m.defeated);
  const totalCount = memberModels.length;
  const activeCount = activeMembers.length;
  const defeatedCount = totalCount - activeCount;
  const actedCount = activeMembers.filter(m => m.acted).length;
  const allActed = activeCount > 0 && actedCount === activeCount;
  const reactionsReadyCount = activeMembers.filter(m => m.reactionState === "ready").length;
  const concentratingCount = activeMembers.filter(m => Boolean(m.concentration)).length;
  const allIncapacitated = activeCount === 0 || activeMembers.every(m => m.incapacitated);

  // Build one shared statblock model from a representative baseline member so individual
  // member debuffs/reaction clicks don't falsely disable actions for healthy squadmates.
  const repMember = activeMembers[0]?.combatant || rawMembers[0];
  const cleanSharedSession = repMember.session && typeof repMember.session === "object"
    ? Object.assign({}, repMember.session, {
      forceUsed: 0,
      techUsed: 0,
      tempForce: 0,
      tempTech: 0,
      superiorityUsed: 0,
      spent: {},
      highLevelCasting: {},
      concentration: "",
      concentration2: "",
      effects: [],
      statblockState: { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} }
    })
    : null;
  const sharedBaseline = Object.assign({}, repMember, {
    id: turnKey,
    name: String(entryMeta?.name || squadObj?.name || repMember.name || "Squad"),
    defeated: activeCount === 0,
    reactionUsed: reactionsReadyCount === 0,
    rechargeSpent: {},
    concentration: "",
    effects: [],
    session: cleanSharedSession,
    conditions: allIncapacitated && activeCount > 0 ? (repMember.conditions || []) : []
  });
  const shared = buildGmSoloTurnModel(sharedBaseline, enc, ctx);
  if (!shared) return null;
  shared.isSquadShared = true;

  const side = String(entryMeta?.side || squadObj?.side || repMember.side || "enemy");
  const initiative = entryMeta?.initiative !== undefined
    ? entryMeta.initiative
    : (squadObj?.initiative !== undefined ? squadObj.initiative : repMember.initiative);

  return {
    squadId,
    turnKey,
    name: String(entryMeta?.name || squadObj?.name || shared.name || "Squad"),
    side,
    sideLabel: _gmDetSideLabel(side),
    initiative,
    totalCount,
    activeCount,
    defeatedCount,
    actedCount,
    allActed,
    reactionsReadyCount,
    concentratingCount,
    members: memberModels,
    shared,
    squad: squadObj
  };
}

function _renderGmSquadHeader(model, encounter) {
  const shared = model.shared;
  const sideClass = model.side === "party" || model.side === "ally"
    ? "gmTag is-party"
    : (model.side === "enemy" ? "gmTag is-enemy" : "gmTag");

  const titleTags = [
    _gmDetEl("span", { className: sideClass }, model.sideLabel),
    _gmDetEl("span", { id: "gmSquadActiveCountPill", className: "gmTag" },
      "Squad · " + model.activeCount + "/" + model.totalCount + " active")
  ];

  const markAllDisabled = model.activeCount === 0;
  const markAllBtn = _gmDetEl("button", {
    type: "button",
    id: "gmSquadMarkAllActedBtn",
    className: "gmDetailToggleBtn" + (model.allActed ? " is-active" : ""),
    disabled: markAllDisabled,
    "aria-pressed": String(model.allActed),
    "aria-label": markAllDisabled ? "Mark all acted (no active squad members)" : null
  }, model.allActed ? "Clear acted" : "Mark all acted");
  markAllBtn.addEventListener("click", () => {
    if (markAllBtn.disabled) return;
    const isCurrentlyAllActed = markAllBtn.getAttribute("aria-pressed") === "true";
    const nextAllActed = !isCurrentlyAllActed;
    setGmSquadAllActed(model.squadId, nextAllActed, { encounter });
    if (typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(
        (nextAllActed ? "Marked all active members of " : "Cleared acted state for ") + model.name + "."
      );
    }
  });

  const headTop = _gmDetEl("div", { className: "gmDetailHeaderTop" }, [
    _gmDetEl("div", { className: "gmDetailIdentity" }, [
      _gmDetEl("div", { className: "gmStageCardTitleWrap" }, [
        _gmDetEl("h3", { id: "gmStageActorTitle", className: "gmStageCardTitle" }, model.name),
        ...titleTags
      ]),
      shared.subtitle ? _gmDetEl("p", { className: "gmDetailSubtitle" }, shared.subtitle) : null
    ]),
    _gmDetEl("div", { className: "gmDetailHeaderRight" }, [
      _gmDetEl("span", { className: "gmHeaderMeta" },
        "Init " + (model.initiative !== null && model.initiative !== undefined ? model.initiative : "—")),
      (() => {
        const sqOpen = Boolean(
          _gmDetailUi.targetPanel &&
          encounter &&
          _gmDetailUi.targetPanel.encounterId === encounter.id &&
          _gmDetailUi.targetPanel.squadId === model.squadId
        );
        const firstActiveId = (model.members.find(m => !m.defeated && !m.acted) || model.members.find(m => !m.defeated))?.id || "";
        const sqTargetBtn = _gmDetEl("button", {
          type: "button",
          id: "gmQuickTargetResolveBtn",
          className: "gmSecondaryBtn gmHeaderBtn" + (sqOpen ? " is-active" : ""),
          disabled: !firstActiveId,
          "aria-label": !firstActiveId ? "Manual / ad-hoc effect (no active squad members)" : null,
          "aria-haspopup": "dialog"
        }, "Manual / ad-hoc effect");
        sqTargetBtn.addEventListener("click", () => {
          if (!firstActiveId) return;
          openGmActionResolutionModal(firstActiveId, {
            kind: "adhoc",
            name: model.name + " Action",
            zone: "action",
            disposition: "hostile"
          }, { encounter, actionKey: "quick:squad:" + model.squadId, squadId: model.squadId, trigger: sqTargetBtn });
        });
        return sqTargetBtn;
      })(),
      (() => {
        const leadM = model.members.find(m => !m.defeated && !m.acted) || model.members.find(m => !m.defeated) || model.members[0] || null;
        const leadCmb = leadM && encounter && Array.isArray(encounter.combatants)
          ? (encounter.combatants.find(c => c && c.id === leadM.id) || leadM.combatant || null)
          : null;
        return (leadCmb && typeof createGmOpenFullSheetButton === "function")
          ? createGmOpenFullSheetButton(leadCmb, encounter, { id: "gmOpenFullSheetBtn" })
          : null;
      })(),
      _gmDetEl("span", { id: "gmSquadActedProgress", className: "gmDetailPill" + (model.allActed ? " is-ready" : "") },
        model.actedCount + "/" + model.activeCount + " acted"),
      markAllBtn
    ])
  ]);

  // Pass M7p.UIC.6 (CV-10): Squad header keeps only squad-aggregate status (AC, Speed, and Senses live in the embedded Play Surface below).
  const reactTile = _gmDetEl("div", {
    id: "gmSquadReactionsTile",
    className: "gmDetailTile gmDetailTile--inline gmDetailTile--react " + (model.reactionsReadyCount > 0 ? "is-ready" : "is-used")
  }, [
    _gmDetEl("span", { className: "gmStatLabel" }, "Reactions Ready"),
    _gmDetEl("span", { className: "gmStatValue" }, model.reactionsReadyCount + " / " + model.activeCount)
  ]);

  const tiles = [reactTile];
  if (shared.legendaryMax > 0) {
    tiles.push(_gmDetEl("div", { id: "gmDetailLegendaryTile", className: "gmDetailTile gmDetailTile--inline gmDetailTile--gold" }, [
      _gmDetEl("span", { className: "gmStatLabel" }, "Legendary"),
      _gmDetEl("span", { className: "gmStatValue" }, shared.legendaryRemaining + " / " + shared.legendaryMax)
    ]));
  }
  for (const cr of (shared.castingReadouts || [])) {
    tiles.push(_gmDetEl("div", { className: "gmDetailTile gmDetailTile--inline" }, [
      _gmDetEl("span", { className: "gmStatLabel" }, cr.label),
      _gmDetEl("span", { className: "gmStatValue gmDetailStatCompact" }, cr.value)
    ]));
  }

  const statGrid = _gmDetEl("div", { id: "gmDetailStatusTiles", className: "gmDetailTiles gmSquadAggregateRow" }, tiles);

  const metaChips = [];
  for (const flag of (shared.defenseFlags || [])) {
    const defBtn = _gmDetEl("button", {
      type: "button",
      className: "gmOvDefPill is-" + flag.tone
    }, flag.shortLabel);
    defBtn.addEventListener("click", () => {
      if (typeof _gmOvOpenDefensePopover === "function") {
        _gmOvOpenDefensePopover(defBtn, shared);
      }
    });
    metaChips.push(defBtn);
  }

  const children = [headTop, statGrid];
  if (metaChips.length) {
    children.push(_gmDetEl("div", { id: "gmDetailMetaChips", className: "gmChipRow" }, metaChips));
  }

  return _gmDetEl("section", {
    id: "gmSquadHeader",
    className: "gmDetailHeader gmSquadHeader",
    "aria-label": "Squad status and shared defenses"
  }, children);
}

function _renderGmSquadMemberCard(member, encounter, openHpId, openCondId, squadHasCasting = false) {
  const hpOpen = openHpId === member.id;
  const condOpen = openCondId === member.id;

  const cardClasses = ["gmSquadMemberCard"];
  if (member.defeated) cardClasses.push("is-defeated");
  else if (member.acted) cardClasses.push("is-acted");
  if (hpOpen || condOpen) cardClasses.push("is-editing");

  const hpFill = _gmDetEl("i", {
    className: "gmHpFill" + (member.hpTone !== "high" ? (" is-" + member.hpTone) : "")
  });
  hpFill.style.width = member.hpPct + "%";

  const hpText = member.tempHp > 0
    ? (member.hp + "/" + member.maxHp + " +" + member.tempHp)
    : (member.hp + "/" + member.maxHp + " HP");

  const hpBtn = _gmDetEl("button", {
    type: "button",
    className: "gmSquadMemberHpBtn" + (hpOpen ? " is-selected" : ""),
    "data-gm-hp-btn": member.id,
    "aria-expanded": String(hpOpen),
    "aria-label": "Edit HP for " + member.name + " (" + hpText + ")"
  }, [
    _gmDetEl("span", { className: "gmSquadMemberHpRow" }, [
      _gmDetEl("span", { className: "gmSquadMemberHpVal" }, hpText),
      _gmDetEl("span", { className: "gmSquadMemberHpPct" }, member.hpPct + "%")
    ]),
    _gmDetEl("span", { className: "gmHpTrack" }, [hpFill])
  ]);
  hpBtn.addEventListener("click", () => {
    if (hpOpen && typeof closeGmOverviewHpEditor === "function") {
      closeGmOverviewHpEditor({ restoreFocus: true });
      return;
    }
    if (typeof openGmOverviewHpEditor === "function") {
      openGmOverviewHpEditor(member.id, { encounter });
    }
  });

  const actedDisabled = Boolean(member.defeated);
  const actedBtn = _gmDetEl("button", {
    type: "button",
    className: "gmSquadMiniBtn gmSquadActedBtn" + (member.acted ? " is-active" : ""),
    disabled: actedDisabled,
    "aria-pressed": String(member.acted),
    "data-gm-member-acted": member.id,
    "aria-label": actedDisabled ? (member.name + " defeated") : null
  }, member.acted ? "Acted ✓" : "Acted");
  actedBtn.addEventListener("click", () => {
    if (actedBtn.disabled || typeof setGmCombatantActed !== "function") return;
    const isCurrentlyActed = actedBtn.getAttribute("aria-pressed") === "true";
    (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => setGmCombatantActed(member.id, !isCurrentlyActed));
    _gmPatchSquadMemberOrRender(member.id);
  });

  const reactBlocked = member.reactionState === "blocked";
  const reactText = reactBlocked ? "React: Blocked" : (member.reactionUsed ? "React: Used" : "React: Ready");
  const reactBtn = _gmDetEl("button", {
    type: "button",
    className: "gmSquadMiniBtn gmSquadReactBtn is-" + member.reactionState,
    disabled: reactBlocked,
    "aria-pressed": String(Boolean(member.reactionUsed)),
    "data-gm-member-reaction": member.id,
    "aria-label": reactBlocked ? (member.name + " reaction blocked: " + (member.reactionBlockedReason || "Reaction unavailable")) : null
  }, reactText);
  reactBtn.addEventListener("click", () => {
    if (reactBlocked || typeof setGmCombatantReactionUsed !== "function") return;
    (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => setGmCombatantReactionUsed(member.id, !member.reactionUsed));
    _gmPatchSquadMemberOrRender(member.id);
  });

  const condBtn = _gmDetEl("button", {
    type: "button",
    className: "gmSquadMiniBtn gmSquadCondBtn" + (condOpen ? " is-active" : ""),
    "aria-expanded": String(condOpen),
    "data-gm-cond-add": member.id
  }, "+ Cond");
  condBtn.addEventListener("click", () => {
    if (condOpen && typeof closeGmOverviewConditionEditor === "function") {
      closeGmOverviewConditionEditor({ restoreFocus: true });
      return;
    }
    if (typeof openGmOverviewConditionEditor === "function") {
      openGmOverviewConditionEditor(member.id, { encounter });
    }
  });

  const memberCombatant = (encounter && Array.isArray(encounter.combatants) ? encounter.combatants.find(c => c && c.id === member.id) : null) || member.combatant || member;
  const chips = [];
  if (member.concentration) {
    const breakBtn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailChipRemove",
      "aria-label": "Break concentration on " + member.concentration + " for " + member.name
    }, [createDialogCloseIcon()]);
    breakBtn.addEventListener("click", () => {
      if (typeof breakGmConcentration === "function") {
        const res = breakGmConcentration(member.id);
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function" && res?.notice) {
          _syncHostTopBarAndFeedback(res.notice + ".");
        }
      }
    });
    const memberConcSustainBtn = typeof _gmDetBuildSustainUseBtn === "function"
      ? _gmDetBuildSustainUseBtn(memberCombatant, encounter, member.concentration, null)
      : null;
    chips.push(_gmDetEl("span", {
      className: "gmDetailChipGroup is-conc",
      "data-gm-conc-effect": member.concentration
    }, [
      _gmDetEl("span", { className: "gmDetailChipText" }, "Conc: " + member.concentration),
      memberConcSustainBtn,
      breakBtn
    ]));
  }

  for (const ef of (member.activeEffects || [])) {
    const endEfBtn = _gmDetEl("button", {
      type: "button",
      className: "gmDetailChipRemove",
      "aria-label": "End effect " + ef.name + " on " + member.name
    }, [createDialogCloseIcon()]);
    endEfBtn.addEventListener("click", () => {
      if (typeof removeGmCombatantEffect === "function") {
        (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => removeGmCombatantEffect(member.id, ef.id || ef.name));
        _gmPatchSquadMemberOrRender(member.id);
      }
    });
    const isInc = Boolean(ef.casterCombatantId && ef.casterCombatantId !== member.id);
    const casterObj = isInc && encounter && Array.isArray(encounter.combatants)
      ? encounter.combatants.find(c => c && c.id === ef.casterCombatantId)
      : null;
    const efLabel = ef.name + (isInc && casterObj ? (" · from " + casterObj.name) : "") + (ef.auraRadius ? (" · " + ef.auraRadius) : "");
    const memberEfSustainBtn = (!isInc && typeof _gmDetBuildSustainUseBtn === "function")
      ? _gmDetBuildSustainUseBtn(memberCombatant, encounter, ef.name, ef)
      : null;
    chips.push(_gmDetEl("span", {
      className: "gmDetailChipGroup " + (isInc ? "is-incoming-effect" : "is-effect"),
      "data-gm-active-effect": ef.name
    }, [
      _gmDetEl("span", { className: "gmDetailChipText" }, efLabel),
      memberEfSustainBtn,
      endEfBtn
    ]));
  }

  if (encounter && typeof resolveGmCombatantLinkedEffects === "function") {
    const sqLinked = resolveGmCombatantLinkedEffects(encounter, member.id);
    for (const aura of (sqLinked.emittedAuras || [])) {
      const auraBtn = _gmDetEl("button", {
        type: "button",
        className: "gmDetailAuraBadge is-emitted",
        "data-gm-aura-badge": "emitted",
        "data-gm-aura-name": aura.name
      }, _gmDetFormatAuraChipLabel(aura));
      auraBtn.addEventListener("click", () => _gmDetOpenAuraPopover(auraBtn, aura, true));
      chips.push(auraBtn);
    }
    for (const aura of (sqLinked.affectingAuras || [])) {
      chips.push(_gmDetBuildAffectingAuraChip(aura, member.id, member.name, { squadAttr: true }));
    }
  }

  for (const cond of member.conditions) {
    const cName = String(typeof cond === "string" ? cond : (cond?.name || "")).trim();
    if (!cName) continue;
    const cLbl = cond?.level ? (cName + " " + cond.level) : cName;
    const inspectBtn = _gmDetEl("button", {
      type: "button",
      className: "gmOvCondChip"
    }, cLbl);
    const condObj = (cond && typeof cond === "object") ? Object.assign({}, cond, { name: cName }) : { name: cName };
    inspectBtn.addEventListener("click", () => {
      if (typeof _gmOvOpenConditionPopover === "function") {
        _gmOvOpenConditionPopover(inspectBtn, { name: member.name, combatant: member.combatant || member }, condObj);
      }
    });

    const rmBtn = _gmDetEl("button", {
      type: "button",
      className: "gmOvCondRemoveBtn",
      "aria-label": "Remove " + cLbl + " from " + member.name
    }, [createDialogCloseIcon()]);
    rmBtn.addEventListener("click", () => {
      if (typeof removeGmCombatantCondition === "function") {
        (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => removeGmCombatantCondition(member.id, cName));
        _gmPatchSquadMemberOrRender(member.id);
      }
    });
    chips.push(_gmDetEl("span", { className: "gmOvCondChipGroup" }, [inspectBtn, rmBtn]));
  }

  const memberResNodes = [];
  for (const ab of (member.rechargeAbilities || [])) {
    const rBtn = _gmDetEl("button", {
      type: "button",
      className: "gmSquadMiniBtn gmSquadRechBtn" + (ab.spent ? " is-spent" : " is-ready"),
      "aria-pressed": String(Boolean(ab.spent)),
      "data-gm-member-recharge": member.id + "::" + ab.key
    }, ab.name + ": " + (ab.spent ? "Spent" : "Ready"));
    rBtn.addEventListener("click", () => {
      if (typeof setGmCombatantRechargeSpent !== "function") return;
      const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() => setGmCombatantRechargeSpent(member.id, ab.key, !ab.spent));
      if (res && res.ok) {
        _gmPatchSquadMemberOrRender(member.id, { encounter });
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(ab.name + " (" + member.name + ") marked " + (res.spent ? "Spent" : "Ready") + ".");
        }
      }
    });
    memberResNodes.push(rBtn);
  }
  const _mActorForForce = typeof resolveCombatantActor === "function" ? resolveCombatantActor(member.combatant) : null;
  const memberForceTone = resolveActorForceAlignmentTone(_mActorForForce?.profile || member.combatant, _mActorForForce?.session || null);
  for (const pool of (member.resources || [])) {
    if (pool.kind === "pips" && pool.max <= 6) {
      const pips = [];
      for (let i = 1; i <= pool.max; i++) {
        const filled = i <= pool.value;
        const targetVal = (filled && i === pool.value) ? (i - 1) : i;
        const pipTitle = pool.label + " " + i + " of " + pool.max + " (" + member.name + ") · " + (filled ? "Filled" : "Spent") + " · Set to " + targetVal + " of " + pool.max;
        const pBtn = _gmDetEl("button", {
          type: "button",
          className: "gmResPip gmResPip--sm is-" + (pool.tone || "blue") + (filled ? " is-filled" : ""),
          "aria-pressed": String(filled),
          "aria-label": pipTitle,
          title: pipTitle,
          "data-gm-member-pip": member.id + "::" + pool.id + "::" + i,
          ...(pool.tone === "force" && memberForceTone ? { "data-force-alignment": memberForceTone } : {})
        });
        pBtn.addEventListener("click", () => {
          _gmDetApplyPoolChange(member.id, member.name, pool.id, targetVal);
        });
        pips.push(pBtn);
      }
      memberResNodes.push(_gmDetEl("div", {
        className: "gmSquadMemberPoolItem",
        role: "group",
        "aria-label": pool.label + " for " + member.name
      }, [
        _gmDetEl("span", { className: "gmSquadMemberPoolLabel" }, pool.label),
        _gmDetEl("span", { className: "gmResPips" }, pips)
      ]));
    } else {
      const decDisabled = pool.value <= 0;
      const incDisabled = pool.value >= pool.max;
      const decBtn = _gmDetEl("button", {
        type: "button",
        className: "gmResStepBtn gmResStepBtn--sm",
        disabled: decDisabled,
        "aria-label": "Spend 1 " + pool.label + " for " + member.name + (decDisabled ? " (already at 0)" : ""),
        "data-gm-member-pool-step": member.id + "::" + pool.id + "::-1"
      }, "−1");
      decBtn.addEventListener("click", () => {
        if (!decDisabled) _gmDetApplyPoolChange(member.id, member.name, pool.id, pool.value - 1);
      });
      const incBtn = _gmDetEl("button", {
        type: "button",
        className: "gmResStepBtn gmResStepBtn--sm",
        disabled: incDisabled,
        "aria-label": "Restore 1 " + pool.label + " for " + member.name + (incDisabled ? " (already at max)" : ""),
        "data-gm-member-pool-step": member.id + "::" + pool.id + "::1"
      }, "+1");
      incBtn.addEventListener("click", () => {
        if (!incDisabled) _gmDetApplyPoolChange(member.id, member.name, pool.id, pool.value + 1);
      });
      memberResNodes.push(_gmDetEl("div", { className: "gmSquadMemberPoolItem" }, [
        _gmDetEl("span", { className: "gmSquadMemberPoolLabel" }, pool.label + " " + pool.value + "/" + pool.max),
        _gmDetEl("span", { className: "gmResStepperRow" }, [decBtn, incBtn])
      ]));
    }
  }

  const mEcon = member.turnEconomy || (member.combatant
    ? resolveGmTurnActionEconomy(member.combatant)
    : null);
  const { actionState: mActionState, bonusState: mBonusState, reactState: mReactState } = _resolveGmSquadMemberEconStates(member, mEcon);
  const econStrip = _gmDetEl("span", {
    className: "gmSquadEconStrip",
    "aria-label": "Turn slots for " + member.name
  }, [
    _gmDetEl("span", {
      className: "gmSquadEconChip is-slot-action is-" + mActionState,
      "data-gm-member-econ-slot": "action",
      "data-state": mActionState,
      "aria-label": "Action: " + (mActionState === "ready" ? "Ready" : (mActionState === "blocked" ? "Blocked" : "Spent"))
    }, "A"),
    _gmDetEl("span", {
      className: "gmSquadEconChip is-slot-bonus is-" + mBonusState,
      "data-gm-member-econ-slot": "bonus",
      "data-state": mBonusState,
      "aria-label": "Bonus Action: " + (mBonusState === "ready" ? "Ready" : (mBonusState === "blocked" ? "Blocked" : "Spent"))
    }, "B"),
    _gmDetEl("span", {
      className: "gmSquadEconChip is-slot-reaction is-" + mReactState,
      "data-gm-member-econ-slot": "reaction",
      "data-state": mReactState,
      "aria-label": "Reaction: " + (mReactState === "ready" ? "Ready" : (mReactState === "blocked" ? "Blocked" : "Spent"))
    }, "R")
  ]);

  return _gmDetEl("article", {
    className: cardClasses.join(" "),
    "data-squad-member-id": member.id,
    "data-member-number": String(member.memberNumber)
  }, [
    _gmDetEl("div", { className: "gmSquadMemberTop" }, [
      _gmDetEl("span", { className: "gmSquadMemberNum" }, "#" + member.memberNumber),
      _gmDetEl("span", { className: "gmSquadMemberName" }, member.name),
      econStrip,
      member.defeated ? _gmDetEl("span", { className: "gmTag is-enemy" }, "Defeated") : null
    ]),
    hpBtn,
    _gmDetEl("div", { className: "gmSquadMemberControls" }, [
      actedBtn,
      reactBtn,
      condBtn,
      (() => {
        if (member.defeated) return null;
        const mCmb = (encounter && Array.isArray(encounter.combatants)
          ? encounter.combatants.find(c => c && c.id === member.id)
          : null) || member.combatant || null;
        if (!mCmb || typeof resolveGmCombatantMovement !== "function") return null;
        const mMove = resolveGmCombatantMovement(mCmb, null, { encounter });
        if (!mMove || !mMove.prone) return null;
        const costFt = Math.max(0, Number(mMove.standCost) || 0);
        const remFt = mMove.zeroed ? 0 : Math.max(0, Number(mMove.remainingFeet) || 0);
        const isImmobilized = Boolean(mMove.zeroed || mMove.walk <= 0 || costFt <= 0);
        const isInsufficient = !isImmobilized && remFt < costFt;
        const canStand = !isImmobilized && !isInsufficient;
        const sLabel = costFt > 0 ? ("Stand up (" + costFt + " ft)") : "Stand up";
        const sReason = isImmobilized
          ? "Speed 0"
          : (isInsufficient ? ("Insufficient movement (" + remFt + " ft left)") : "");
        const sBtn = _gmDetEl("button", {
          type: "button",
          className: "gmSquadMiniBtn",
          disabled: !canStand,
          "aria-label": canStand
            ? ("Stand up " + member.name + ", spend " + costFt + " ft of movement")
            : (sLabel + " for " + member.name + " — " + (sReason || "Unavailable")),
          "data-gm-member-stand-up": member.id,
          "data-gm-stand-cost": String(costFt)
        }, sLabel);
        if (canStand) {
          sBtn.addEventListener("click", () => {
            const res = standUpGmCombatant(member.id, { encounterId: encounter?.id });
            if (res && res.ok && res.changed) {
              if (typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(member.name + " stood up (−" + res.costFeet + " ft).");
              }
              if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            }
          });
          return sBtn;
        }
        return _gmDetEl("span", { style: "display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap;" }, [
          sBtn,
          sReason ? _gmDetEl("span", { className: "muted", "data-gm-member-stand-up-reason": member.id }, sReason) : null
        ]);
      })(),
      (() => {
        const mCmb = (encounter && Array.isArray(encounter.combatants)
          ? encounter.combatants.find(c => c && c.id === member.id)
          : null) || member.combatant || null;
        return (mCmb && typeof createGmOpenFullSheetButton === "function")
          ? createGmOpenFullSheetButton(mCmb, encounter, {
              compact: true,
              hideIfUnavailable: true,
              className: "gmSquadMiniBtn gmSquadOpenSheetBtn"
            })
          : null;
      })(),
      squadHasCasting ? (() => {
        const mCastDisabled = Boolean(member.defeated || member.incapacitated);
        const mCastBtn = _gmDetEl("button", {
          type: "button",
          className: "gmSquadMiniBtn gmSquadCastBtn",
          disabled: mCastDisabled,
          "aria-label": mCastDisabled ? ("Cast unavailable (" + (member.defeated ? "Defeated" : "Incapacitated") + ")") : null,
          "data-gm-member-cast": member.id
        }, "Cast");
        mCastBtn.addEventListener("click", () => {
          if (mCastDisabled) return;
          _gmDetOpenCastDialogForCombatant(member.id, member.name, "all", "", mCastBtn);
        });
        return mCastBtn;
      })() : null
    ]),
    memberResNodes.length ? _gmDetEl("div", { className: "gmSquadMemberResRow" }, memberResNodes) : null,
    chips.length ? _gmDetEl("div", { className: "gmChipRow gmSquadMemberChips" }, chips) : null
  ]);
}

function _renderGmSquadInlineEditorHost(model, encounter, ctx, openHpState, openCondState) {
  const memberById = new Map(model.members.map(m => [m.id, m.combatant]));

  if (
    openHpState &&
    openHpState.encounterId === encounter.id &&
    memberById.has(openHpState.combatantId) &&
    typeof resolveGmOverviewRowModel === "function" &&
    typeof _renderGmOverviewHpEditorRow === "function"
  ) {
    const rowModel = resolveGmOverviewRowModel(memberById.get(openHpState.combatantId), encounter, ctx);
    if (rowModel) {
      const tr = _renderGmOverviewHpEditorRow(rowModel, encounter);
      const box = tr?.firstElementChild?.firstElementChild || null;
      if (box) {
        return _gmDetEl("div", {
          id: "gmSquadInlineEditorHost",
          className: "gmSquadEditorHost",
          "data-gm-squad-editor": "hp",
          "data-combatant-id": openHpState.combatantId
        }, [box]);
      }
    }
  }

  if (
    openCondState &&
    openCondState.encounterId === encounter.id &&
    memberById.has(openCondState.combatantId) &&
    typeof resolveGmOverviewRowModel === "function" &&
    typeof _renderGmOverviewConditionEditorRow === "function"
  ) {
    const rowModel = resolveGmOverviewRowModel(memberById.get(openCondState.combatantId), encounter, ctx);
    if (rowModel) {
      const tr = _renderGmOverviewConditionEditorRow(rowModel, encounter);
      const box = tr?.firstElementChild?.firstElementChild || null;
      if (box) {
        return _gmDetEl("div", {
          id: "gmSquadInlineEditorHost",
          className: "gmSquadEditorHost",
          "data-gm-squad-editor": "condition",
          "data-combatant-id": openCondState.combatantId
        }, [box]);
      }
    }
  }

  return null;
}

function renderGmSquadTurnView(stageEl, ctx, opts = {}) {
  if (!stageEl || !ctx || !ctx.encounter) return;
  const enc = ctx.encounter;
  const order = Array.isArray(ctx.order) ? ctx.order : [];
  const targetEntry = opts.targetEntry || ctx.inspectedEntry || ctx.actingEntry || order[0];
  if (!targetEntry || targetEntry.kind !== "squad") return;

  const model = buildGmSquadTurnModel(targetEntry, enc, ctx);
  if (!model) return;

  const openHpState = typeof getGmOverviewHpEditorState === "function" ? getGmOverviewHpEditorState() : null;
  const openCondState = typeof getGmOverviewConditionEditorState === "function" ? getGmOverviewConditionEditorState() : null;
  const openHpId = openHpState && openHpState.encounterId === enc.id ? openHpState.combatantId : "";
  const openCondId = openCondState && openCondState.encounterId === enc.id ? openCondState.combatantId : "";

  const nodes = [];
  if (opts.diverge) nodes.push(opts.diverge);
  if (opts.switcher) nodes.push(opts.switcher);

  // 1. Squad Header & Shared Defenses
  nodes.push(_renderGmSquadHeader(model, enc));

  // Pass M8p.9: Conditional Field Objects sub-strip in Squad view
  const sqActiveMember = (Array.isArray(model.members) ? (model.members.find(m => m && (m.id === openHpId || m.id === openCondId)) || model.members.find(m => m && !m.defeated && !m.acted) || model.members.find(m => m && !m.defeated) || model.members[0]) : null) || null;
  const sqDepStrip = renderGmFieldObjectsStrip(enc, { id: "gmDetailFieldObjectsStrip", activeCombatant: sqActiveMember });
  if (sqDepStrip) nodes.push(sqDepStrip);

  // 2. Compact #1–#N Member Strip + Optional Inline HP / Condition Editor
  const squadHasCasting = Boolean(model.shared?.hasCasting);
  _gmDetailUi.squadHasCastingById[model.squadId] = squadHasCasting;
  const memberCards = model.members.map(m => _renderGmSquadMemberCard(m, enc, openHpId, openCondId, squadHasCasting));
  const editorHost = _renderGmSquadInlineEditorHost(model, enc, ctx, openHpState, openCondState);

  const stripChildren = [
    _gmDetEl("div", { className: "gmDetailSectionHead" }, [
      _gmDetEl("h4", { className: "gmDetailSectionTitle" }, "Squad Members (#1–#" + model.totalCount + ")"),
      _gmDetEl("span", { className: "gmHeaderMeta" },
        model.activeCount + "/" + model.totalCount + " active · " + model.actedCount + "/" + model.activeCount + " acted")
    ]),
    _gmDetEl("div", { className: "gmSquadMemberGrid" }, memberCards)
  ];
  if (editorHost) stripChildren.push(editorHost);

  nodes.push(_gmDetEl("section", {
    id: "gmSquadMemberStrip",
    className: "gmDetailBlock gmSquadMemberStrip",
    "aria-label": "Squad members"
  }, stripChildren));

  const activeSqMemberId = _gmDetailUi.activeSquadMemberBySquadId[model.squadId] || null;
  const activeSqMemberObj = (model.members.find(m => m.id === activeSqMemberId && !m.defeated)
    || model.members.find(m => !m.defeated)
    || model.members[0])?.combatant || null;
  // Pass 7.20i.1: #gmStandardActionsBar deleted; Standard Actions execute via Action/Bonus headers.

  // 3. One Shared Statblock rendered directly via canonical renderPlayViewSurface (omitting #binderDetails)
  const shared = model.shared;
  const repMember = (model.members.find(m => !m.defeated) || model.members[0])?.combatant || null;
  const sharedBaseline = repMember
    ? Object.assign({}, repMember, {
        id: model.turnKey,
        name: model.name,
        defeated: model.activeCount === 0,
        reactionUsed: model.reactionsReadyCount === 0,
        rechargeSpent: {},
        concentration: "",
        effects: [],
        conditions: [],
        session: repMember.session && typeof repMember.session === "object"
          ? Object.assign({}, repMember.session, {
              forceUsed: 0,
              techUsed: 0,
              tempForce: 0,
              tempTech: 0,
              superiorityUsed: 0,
              spent: {},
              highLevelCasting: {},
              concentration: "",
              concentration2: "",
              effects: [],
              statblockState: { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} }
            })
          : null
      })
    : null;
  const sharedEvalCtx = sharedBaseline && typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(sharedBaseline)
    : null;

  // Pass 7.20h: keep #gmSquadPlaySurfaceHost mounted in place for __sw5ePlaySurfaceCtx reuse
  let root = stageEl.querySelector("#gmSquadTurnView");
  let sqStageBody = root ? root.querySelector(".gmTurnStageBody") : null;
  let sharedSurfaceHost = sqStageBody ? sqStageBody.querySelector("#gmSquadPlaySurfaceHost") : null;
  if (root && sqStageBody && sharedSurfaceHost && root.parentNode === stageEl) {
    for (const child of Array.from(stageEl.childNodes)) {
      if (child !== root) child.remove();
    }
    root.setAttribute("data-squad-id", model.squadId);
    root.setAttribute("data-turn-key", model.turnKey);
    sharedSurfaceHost.setAttribute("data-squad-id", model.squadId);
    for (const child of Array.from(root.childNodes)) {
      if (child !== sqStageBody) child.remove();
    }
    for (const n of nodes) {
      if (n) root.insertBefore(n, sqStageBody);
    }
  } else {
    sharedSurfaceHost = _gmDetEl("div", {
      id: "gmSquadPlaySurfaceHost",
      className: "gmTurnPlaySurfaceHost gmTurnPlaySurfaceHost--squad",
      "data-gm-play-surface": "squad",
      "data-squad-id": model.squadId
    });
    sqStageBody = _gmDetEl("div", {
      className: "gmTurnStageBody"
    }, [sharedSurfaceHost]);
    nodes.push(sqStageBody);

    root = _gmDetEl("div", {
      id: "gmSquadTurnView",
      className: "gmSquadTurnView",
      "data-squad-id": model.squadId,
      "data-turn-key": model.turnKey
    }, nodes);

    stageEl.replaceChildren(root);
  }

  if (typeof renderPlayViewSurface === "function" && sharedEvalCtx && sharedEvalCtx.profile && sharedEvalCtx.session) {
    const squadAdapter = typeof createGmPlaySurfaceAdapter === "function"
      ? createGmPlaySurfaceAdapter(model.turnKey, {
          encounterId: enc.id,
          isSquadShared: true,
          squadId: model.squadId,
          onAfterRender: handle => _gmDetDecoratePlaySurfaceActionRows(handle, shared, enc, true, model)
        })
      : {
          surfaceId: "gm-squad-" + model.squadId,
          allowMutation: false,
          showHealthControls: false,
          showActiveEffects: false,
          showAddEffectButton: false,
          showResources: false,
          showRests: false,
          showIdentityHeader: false,
          className: "gmTurnPlaySurface gmTurnPlaySurface--squad",
          onAfterRender: handle => _gmDetDecoratePlaySurfaceActionRows(handle, shared, enc, true, model)
        };
    squadAdapter.gmExecuteContext = _createGmStandardActionExecuteContext(
      () => {
        const curEnc = typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : enc;
        const activeId = _gmDetailUi.activeSquadMemberBySquadId[model.squadId] || null;
        const members = (curEnc?.combatants || []).filter(c => c && c.squadId === model.squadId);
        const target = members.find(c => c.id === activeId && !c.defeated) || members.find(c => !c.defeated) || members[0] || activeSqMemberObj;
        return target ? target.id : null;
      },
      enc,
      { isSquad: true, squadId: model.squadId }
    );
    const squadPlaySess = _gmBuildPlaySurfaceSessionWithTurn(sharedEvalCtx.session, activeSqMemberObj, enc, null);
    renderPlayViewSurface(sharedSurfaceHost, sharedEvalCtx.profile, squadPlaySess, squadAdapter);
  }
}


/* ============================================================================
   Pass 7.17i — Unified In-Encounter Target Picker & Inline Action/Power
   Resolution UI (Solo Turn View, Squad Turn View & #castDialog in GM Mode)
   Reuses getDefaultGmActionTargets(), previewGmActionOnTargetsPure(), and
   resolveGmActionOnTargets() from application/gm-engine.js with 1-click atomic
   per-encounter Undo, zero native dropdowns, zero info-icon glyphs, zero collapsed accordions, and
   pure CSS custom properties.
   ============================================================================ */

const GM_TARGET_DAMAGE_TYPES = Object.freeze([
  "kinetic", "energy", "ion", "acid", "cold", "fire",
  "force", "lightning", "necrotic", "poison", "psychic", "sonic"
]);

const GM_TARGET_QUICK_CONDITIONS = Object.freeze([
  "Prone", "Restrained", "Stunned", "Blinded", "Frightened",
  "Incapacitated", "Paralyzed", "Shocked", "Slowed", "Weakened", "Corroded", "Poisoned"
]);

function _gmDetEstimateFormulaAvg(formula) {
  const raw = String(formula || "").trim();
  if (!raw) return 0;
      try {
      const parsed = parseDiceFormula(raw, { allowSuffix: true });
      if (parsed) {
        let diceAvg = 0;
        if (Array.isArray(parsed.terms) && parsed.terms.length) {
          for (const t of parsed.terms) {
            if (Number.isFinite(t.count) && Number.isFinite(t.die)) {
              diceAvg += t.count * ((t.die + 1) / 2);
            }
          }
        } else if (Number.isFinite(parsed.count) && Number.isFinite(parsed.die)) {
          diceAvg = parsed.count * ((parsed.die + 1) / 2);
        }
        return Math.max(0, Math.floor(diceAvg + (Number(parsed.bonus) || 0)));
      }
    } catch {}
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function _gmDetEstimateDiceOnlyAvg(formula) {
  const raw = String(formula || "").trim();
  if (!raw) return 0;
  try {
    const parsed = parseDiceFormula(raw, { allowSuffix: true });
    if (!parsed) return 0;
    let diceAvg = 0;
    if (Array.isArray(parsed.terms) && parsed.terms.length) {
      for (const t of parsed.terms) {
        if (Number.isFinite(t.count) && Number.isFinite(t.die)) {
          diceAvg += t.count * ((t.die + 1) / 2);
        }
      }
    } else if (Number.isFinite(parsed.count) && Number.isFinite(parsed.die)) {
      diceAvg = parsed.count * ((parsed.die + 1) / 2);
    }
    return Math.max(0, Math.floor(diceAvg));
  } catch {
    return 0;
  }
}

function _gmDetBuildStatblockTargetSpec(item, zone, rawName, atk, meta, rechargeKey, linkedPool) {
  const hits = Array.isArray(item?.attack?.hits) ? item.attack.hits : [];
  const firstHit = hits[0] || null;
  let defaultDamage = 0;
  let critBonusAmount = 0;
  if (firstHit) {
    if (Number.isFinite(Number(firstHit.average))) {
      defaultDamage = Math.max(0, Math.trunc(Number(firstHit.average)));
    } else if (firstHit.formula) {
      defaultDamage = _gmDetEstimateFormulaAvg(firstHit.formula);
    }
    if (firstHit.formula) {
      critBonusAmount = _gmDetEstimateDiceOnlyAvg(firstHit.formula);
    }
  }
  const damageType = String(firstHit?.damageType || "").trim().toLowerCase();
  const damageFormula = atk?.damageLabel || String(firstHit?.formula || "").trim();

  let saveAbility = String(item?.save?.ability || "").trim();
  let saveDc = Number.isFinite(Number(item?.save?.dc)) ? Math.trunc(Number(item.save.dc)) : null;
  const conditions = [];
  const seenCond = new Set();
  for (const cr of (meta?.conditionRules || [])) {
    if (!cr || cr.mode !== "inflict") continue;
    const names = Array.isArray(cr.condition) ? cr.condition : [cr.condition];
    for (const cn of names) {
      const clean = String(cn || "").trim();
      if (!clean) continue;
      const k = clean.toLowerCase();
      if (!seenCond.has(k)) {
        seenCond.add(k);
        conditions.push(clean);
      }
    }
    if (!saveAbility && cr.save?.ability) saveAbility = String(cr.save.ability).trim();
    if (saveDc === null && Number.isFinite(Number(cr.save?.dc))) saveDc = Math.trunc(Number(cr.save.dc));
  }

  const isAllyScope = meta?.targetScope === "selfOrAllies" || meta?.targetScope === "selfAndAllies" || meta?.targetScope === "allies";
  const kindLow = String(item?.attack?.kind || "").toLowerCase();
  const isWeapon = Boolean(atk && !kindLow.includes("force") && !kindLow.includes("tech") && !kindLow.includes("power"));

  return {
    name: String(rawName || "Action").trim() || "Action",
    zone: zone || "action",
    disposition: isAllyScope ? "friendly" : "hostile",
    attackBonus: atk && Number.isFinite(atk.toHit) ? atk.toHit : null,
    saveAbility,
    saveDc,
    defaultDamage,
    critBonusAmount,
    damageFormula,
    damageType,
    isWeapon,
    isBlaster: typeof isGmStatblockActionBlaster === "function" ? isGmStatblockActionBlaster(item) : Boolean(item?.attack?.isBlaster),
    isMultiattack: Boolean(item?.isMultiattack),
    attackKind: String(item?.attack?.kind || "").trim(),
    defaultHeal: 0,
    defaultTempHp: 0,
    conditions,
    rechargeKey: rechargeKey || "",
    resourceId: linkedPool?.id || meta?.resourcePool?.id || "",
    resourceLabel: linkedPool?.label || "",
    legendaryCost: zone === "legendary" ? Math.max(1, meta?.cost || 1) : 0
  };
}

function _gmDetBuildPcWeaponTargetSpec(wName, ws, item = null, extra = {}) {
  const cleanName = String(wName || "Weapon Attack").replace(/\s*\*+\s*$/, "").trim() || "Weapon Attack";
  const dmgText = (ws && typeof damageNotation === "function")
    ? String(damageNotation(ws) || "").trim()
    : String(ws?.damage || "").trim();
  const diceCount = Number.isFinite(Number(ws?.dice)) ? Math.max(0, Math.trunc(Number(ws.dice))) : 0;
  const dieSize = Number.isFinite(Number(ws?.die)) ? Math.max(0, Math.trunc(Number(ws.die))) : 0;
  const flatBonus = Number.isFinite(Number(ws?.bonus)) ? Math.trunc(Number(ws.bonus)) : 0;
  const extraCritDice = Number.isFinite(Number(ws?.critDice)) ? Math.max(0, Math.trunc(Number(ws.critDice))) : 0;
  let defaultDamage = 0;
  let critBonusAmount = 0;
  if (ws?.override) {
    defaultDamage = _gmDetEstimateFormulaAvg(ws.override);
    critBonusAmount = _gmDetEstimateDiceOnlyAvg(ws.override);
  } else if (diceCount > 0 && dieSize > 0) {
    defaultDamage = Math.max(0, Math.floor(diceCount * ((dieSize + 1) / 2) + flatBonus));
    critBonusAmount = Math.max(0, Math.floor((diceCount + extraCritDice) * ((dieSize + 1) / 2)));
  } else if (Number.isFinite(Number(ws?.flat)) && Number(ws.flat) > 0) {
    defaultDamage = Math.max(1, Math.trunc(Number(ws.flat)));
  } else if (Number.isFinite(Number(ws?.averageDamage))) {
    defaultDamage = Math.max(0, Math.trunc(Number(ws.averageDamage)));
  } else if (flatBonus > 0) {
    defaultDamage = flatBonus;
  }
  const dmgType = String(ws?.type || ws?.damageType || "").trim().toLowerCase();
  const rawToHit = ws?.toHit !== undefined ? ws.toHit : ws?.attack;
  const isMelee = Boolean(ws?.melee);
  const isRanged = Boolean(ws?.ranged);
  const itemId = (item && typeof item === "object" && item.id)
    ? String(item.id)
    : String(extra?.itemId || "");
  const weaponName = item === "unarmed"
    ? "unarmed"
    : String(extra?.weaponName || cleanName.replace(/\s*·\s*(off-hand|double-weapon)\s*$/i, "").trim());
  return {
    sourceKind: "weapon",
    name: cleanName,
    weaponName,
    itemId,
    zone: String(extra?.zone || "action"),
    disposition: "hostile",
    attackBonus: Number.isFinite(Number(rawToHit)) ? Math.trunc(Number(rawToHit)) : null,
    saveAbility: "",
    saveDc: null,
    defaultDamage,
    critBonusAmount,
    damageFormula: dmgText,
    damageType: dmgType,
    isWeapon: true,
    isMelee,
    isRanged,
    isBlaster: Boolean(ws?.isBlaster),
    weaponGroup: String(ws?.weaponGroup || (item && typeof item === "object" ? item.weaponGroup : "") || ""),
    weaponCategory: String(ws?.weaponCategory || ws?.category || "Weapon"),
    effectiveProperties: Array.isArray(ws?.effectiveProperties)
      ? ws.effectiveProperties.slice()
      : (Array.isArray(ws?.properties) ? ws.properties.slice() : []),
    propertyOverrides: (ws?.propertyOverrides && typeof ws.propertyOverrides === "object") ? ws.propertyOverrides : null,
    effectiveStrengthReq: ws?.effectiveStrengthReq ?? null,
    attackRange: isMelee ? "melee" : (isRanged ? "ranged" : ""),
    offhandMode: String(extra?.offhandMode || ""),
    isOpportunityAttack: Boolean(extra?.isOpportunityAttack),
    defaultHeal: 0,
    defaultTempHp: 0,
    conditions: [],
    rechargeKey: "",
    resourceId: "",
    resourceLabel: "",
    legendaryCost: 0
  };
}

function buildGmActionTargetSpecFromEntry(entry, zone = "action", fallbackTitle = "Action") {
  if (entry && entry.targetSpec && typeof entry.targetSpec === "object") {
    return Object.assign({}, entry.targetSpec, {
      isMultiattack: Boolean(entry.isMultiattack || entry.targetSpec.isMultiattack),
      conditions: Array.isArray(entry.targetSpec.conditions) ? entry.targetSpec.conditions.slice() : []
    });
  }
  const grant = (entry && entry.grant && typeof entry.grant === "object") ? entry.grant : null;
  const targetScope = String(entry?.targetScope || grant?.targetScope || "").trim();
  const resolutionKind = String(entry?.resolutionKind || grant?.resolutionKind || "").trim();
  const delivery = String(entry?.delivery || grant?.delivery || "").trim();
  const effect = String(entry?.effect || grant?.effect || "").trim();
  const formula = String(entry?.formula || grant?.formula || "").trim();
  const toggleEffect = entry?.toggleEffect || grant?.toggleEffect || null;
  const disposition = String(entry?.disposition || grant?.disposition || "").trim();
  const out = {
    name: String(entry?.title || fallbackTitle || "Action").trim() || "Action",
    zone: entry?.zone || zone || "action",
    attackBonus: null,
    saveAbility: "",
    saveDc: null,
    defaultDamage: 0,
    damageFormula: entry?.readout?.damage || "",
    damageType: "",
    isWeapon: false,
    defaultHeal: 0,
    defaultTempHp: 0,
    conditions: [],
    rechargeKey: entry?.rechargeKey || "",
    resourceId: entry?.resourcePoolId || "",
    resourceLabel: "",
    legendaryCost: Number(entry?.legendaryCost) || 0
  };
  if (targetScope) out.targetScope = targetScope;
  if (resolutionKind) out.resolutionKind = resolutionKind;
  if (delivery) out.delivery = delivery;
  if (effect) out.effect = effect;
  if (formula) out.formula = formula;
  if (toggleEffect) out.toggleEffect = toggleEffect;
  if (disposition) out.disposition = disposition;
  return out;
}

function buildGmPowerTargetSpec(power, stats, casting, castLevel = 0, opts = {}) {
  if (!power || typeof power !== "object") {
    return {
      name: "Power",
      zone: "action",
      targetScope: "",
      resolutionKind: "",
      delivery: "none",
      disposition: "hostile",
      attackBonus: null,
      saveAbility: "",
      saveDc: null,
      defaultDamage: 0,
      damageFormula: "",
      damageType: "",
      isWeapon: false,
      defaultHeal: 0,
      defaultTempHp: 0,
      conditions: [],
      mode: "damage"
    };
  }
  const combat = power.combat || {};
  const rolls = Array.isArray(stats?.rolls) ? stats.rolls : [];
  const roles = Array.isArray(power.roles) ? power.roles : [];
  const pNums = typeof powerCastingNumbers === "function" && casting
    ? powerCastingNumbers(casting, power, null, null)
    : null;
  const targetScope = String(power.targetScope || "").trim();
  const resolutionKind = String(power.resolutionKind || "").trim();
  const rawDelivery = String(combat.delivery || "").trim().toLowerCase();
  const safeOpts = (opts && typeof opts === "object") ? opts : {};

  if (rawDelivery === "weapon_attack") {
    const weaponAttackMode = String(combat.attackMode || "").trim().toLowerCase();
    const saveAbility = combat.saveAbility ? String(combat.saveAbility).trim() : "";
    const saveDc = saveAbility && Number.isFinite(Number(pNums?.dc)) ? Math.trunc(Number(pNums.dc)) : null;
    if ((safeOpts.profile || safeOpts.weaponCandidate) && typeof buildWeaponAttackPowerFlowModel === "function") {
      const flow = buildWeaponAttackPowerFlowModel(
        safeOpts.profile || null,
        safeOpts.session || {},
        power,
        safeOpts.weaponCandidate || null,
        {
          castLevel,
          casting,
          selectedWeaponKey: safeOpts.selectedWeaponKey || "",
          activeSecondaryTriggers: safeOpts.activeSecondaryTriggers || []
        }
      );
      if (flow && flow.isWeaponAttackPower) {
        return {
          name: String(power.name || "Power"),
          zone: power.castingPeriod === "Reaction" ? "reaction" : (power.castingPeriod === "BonusAction" ? "bonus" : "action"),
          targetScope: targetScope || "hostile",
          resolutionKind: resolutionKind || "targeted",
          delivery: "attack",
          disposition: "hostile",
          mode: "damage",
          attackBonus: flow.selectedWeapon && Number.isFinite(Number(flow.toHit)) ? Math.trunc(Number(flow.toHit)) : null,
          attackBonusDisplay: flow.selectedWeapon ? (flow.toHitDisplay || "") : "",
          saveAbility,
          saveDc: flow.onHitSave?.dc != null ? flow.onHitSave.dc : saveDc,
          defaultDamage: flow.selectedWeapon ? (flow.defaultDamage || 0) : 0,
          critBonusAmount: flow.selectedWeapon ? (flow.critBonusAmount || 0) : 0,
          defaultHeal: 0,
          defaultTempHp: 0,
          damageFormula: flow.selectedWeapon ? (flow.hitDamageNotation || "") : "",
          damageType: flow.primaryDamageType || "",
          isWeapon: true,
          isWeaponAttackPower: true,
          weaponAttackMode,
          eligibleWeapons: Array.isArray(flow.eligibleWeapons) ? flow.eligibleWeapons : [],
          selectedWeapon: flow.selectedWeapon || null,
          noEligibleWeapon: !flow.selectedWeapon,
          secondaryRolls: Array.isArray(flow.secondaryRolls) ? flow.secondaryRolls : [],
          onMiss: flow.onMiss || "none",
          hitGated: true,
          conditions: Array.isArray(flow.onHitConditions) ? flow.onHitConditions : [],
          ongoing: Boolean(power.ongoing),
          concentration: Boolean(power.concentration),
          castLevel
        };
      }
    }
    // No profile provided: NEVER fall back to pNums.attack; exclude secondary rolls & secondaryTrigger conditions
    let defaultDamage = 0;
    let critBonusAmount = 0;
    let damageType = "";
    const formulaParts = [];
    for (let i = 0; i < rolls.length; i++) {
      const r = rolls[i];
      if (!r || typeof r !== "object") continue;
      const explicitPhase = String(r.phase || "").trim();
      const isSecondary = explicitPhase === "secondary" || (!explicitPhase && (r.kind === "reduction" || Boolean(r.trigger) || i > 0));
      if (isSecondary || r.kind === "reduction" || r.kind === "healing" || r.kind === "tempHP") continue;
      const hasDice = Number(r.diceCount) > 0 && Number(r.dieSize) > 0;
      const diceOnlyAvg = hasDice ? Math.floor(r.diceCount * ((r.dieSize + 1) / 2)) : 0;
      const avg = hasDice
        ? Math.floor(r.diceCount * ((r.dieSize + 1) / 2) + (Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0))
        : Math.max(0, Math.trunc((Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0)));
      if (typeof formatPowerRollText === "function") {
        const txt = formatPowerRollText(r, 0);
        if (txt && (hasDice || (Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0) !== 0)) formulaParts.push(txt);
      }
      defaultDamage += Math.max(0, avg);
      critBonusAmount += Math.max(0, diceOnlyAvg);
      if (!damageType && r.damageType) damageType = String(r.damageType).trim().toLowerCase();
    }
    const conditions = [];
    const seenCond = new Set();
    const rawEffs = typeof getPowerEffectList === "function"
      ? getPowerEffectList(power)
      : (Array.isArray(power.effects) ? power.effects : []);
    for (const ef of rawEffs) {
      if (!ef || typeof ef !== "object") continue;
      if (String(ef.triggerOn || "hit").trim() === "secondaryTrigger") continue;
      if (ef.type === "conditionRule" && ef.mode === "inflict") {
        const cList = Array.isArray(ef.condition) ? ef.condition : [ef.condition];
        for (const cn of cList) {
          const clean = String(cn || "").trim();
          if (clean && !seenCond.has(clean.toLowerCase())) {
            seenCond.add(clean.toLowerCase());
            conditions.push(clean);
          }
        }
      }
    }
    return {
      name: String(power.name || "Power"),
      zone: power.castingPeriod === "Reaction" ? "reaction" : (power.castingPeriod === "BonusAction" ? "bonus" : "action"),
      targetScope: targetScope || "hostile",
      resolutionKind: resolutionKind || "targeted",
      delivery: "attack",
      disposition: "hostile",
      mode: "damage",
      attackBonus: null,
      saveAbility,
      saveDc,
      defaultDamage,
      critBonusAmount,
      defaultHeal: 0,
      defaultTempHp: 0,
      damageFormula: formulaParts.join(" + "),
      damageType,
      isWeapon: true,
      isWeaponAttackPower: true,
      weaponAttackMode,
      onMiss: String(combat.onMiss || "none").trim().toLowerCase() || "none",
      hitGated: true,
      conditions,
      ongoing: Boolean(power.ongoing),
      concentration: Boolean(power.concentration),
      castLevel
    };
  }

  const isSave = Boolean(combat.hasSave || combat.delivery === "save" || combat.saveAbility);
  const isAttack = Boolean(combat.hasAttack || combat.delivery === "attack");
  const isNonAttackCast = (resolutionKind === "utility" || resolutionKind === "selfToggle") && !isAttack && !isSave && (rawDelivery === "" || rawDelivery === "none");
  const isNonDamageCast = !isAttack && !isSave && (rawDelivery === "" || rawDelivery === "none");
  const saveAbility = isSave ? String(combat.saveAbility || "").trim() : "";
  const saveDc = isSave && Number.isFinite(Number(pNums?.dc)) ? Math.trunc(Number(pNums.dc)) : null;
  const attackBonus = isAttack && Number.isFinite(Number(pNums?.attack)) ? Math.trunc(Number(pNums.attack)) : null;

  let defaultDamage = 0;
  let critBonusAmount = 0;
  let defaultHeal = 0;
  let defaultTempHp = 0;
  let damageType = "";
  const formulaParts = [];

  for (const r of rolls) {
    if (!r) continue;
    const isDmgRoll = !r.kind || r.kind === "damage";
    if (isNonDamageCast && isDmgRoll) continue;
    const hasDice = Number(r.diceCount) > 0 && Number(r.dieSize) > 0;
    const diceOnlyAvg = hasDice ? Math.floor(r.diceCount * ((r.dieSize + 1) / 2)) : 0;
    const avg = hasDice
      ? Math.floor(r.diceCount * ((r.dieSize + 1) / 2) + (Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0))
      : Math.max(0, Math.trunc((Number(r.flat) || 0) + (Number(r.modAdd) || 0) + (Number(r.extraBonus) || 0)));
    if (typeof formatPowerRollText === "function") {
      const txt = formatPowerRollText(r, 0);
      if (txt) formulaParts.push(txt);
    }
    if (r.kind === "healing") {
      defaultHeal += Math.max(0, avg);
    } else if (r.kind === "tempHP") {
      defaultTempHp += Math.max(0, avg);
    } else if (isDmgRoll) {
      defaultDamage += Math.max(0, avg);
      critBonusAmount += Math.max(0, diceOnlyAvg);
      if (!damageType && r.damageType) damageType = String(r.damageType).trim().toLowerCase();
    }
  }

  const conditions = [];
  const seenCond = new Set();
  if (!isNonAttackCast) {
    const rawEffs = typeof getPowerEffectList === "function"
      ? getPowerEffectList(power)
      : (Array.isArray(power.effects) ? power.effects : []);
    for (const ef of rawEffs) {
      if (!ef || typeof ef !== "object") continue;
      if (ef.type === "conditionRule" && ef.mode === "inflict") {
        const cList = Array.isArray(ef.condition) ? ef.condition : [ef.condition];
        for (const cn of cList) {
          const clean = String(cn || "").trim();
          if (clean && !seenCond.has(clean.toLowerCase())) {
            seenCond.add(clean.toLowerCase());
            conditions.push(clean);
          }
        }
      }
    }
  }

  const isHealPrimary = defaultHeal > 0 || (roles.includes("Healing") && defaultTempHp === 0 && defaultDamage === 0);
  const isTempHpPrimary = !isHealPrimary && defaultTempHp > 0 && defaultDamage === 0;
  const rangeLow = String(power.range || "").trim().toLowerCase();
  const isFriendly = isHealPrimary || isTempHpPrimary || targetScope === "allies" || targetScope === "selfOrAllies" || targetScope === "selfAndAllies" || (!targetScope && roles.includes("Defense") && !isSave && !isAttack && defaultDamage === 0 && !combat.hasDamage);
  const isSelfOnly = targetScope === "self" || targetScope === "none" || (resolutionKind === "selfToggle" && !isFriendly) || (!targetScope && rangeLow === "self" && !combat.hasArea && !isSave && !isAttack && defaultDamage === 0);
  const disposition = isSelfOnly ? "self" : (isFriendly ? "friendly" : "hostile");
  const mode = isHealPrimary ? "heal" : (isTempHpPrimary ? "temp" : (defaultDamage > 0 || isAttack || isSave ? "damage" : (conditions.length ? "condition" : "effect")));
  const delivery = isAttack ? "attack" : (isSave ? "save" : ((rawDelivery && rawDelivery !== "none") ? rawDelivery : ((defaultDamage > 0 || defaultHeal > 0 || defaultTempHp > 0) ? "auto" : "none")));

  return {
    name: String(power.name || "Power"),
    zone: power.castingPeriod === "Reaction" ? "reaction" : (power.castingPeriod === "BonusAction" ? "bonus" : "action"),
    targetScope,
    resolutionKind,
    delivery,
    disposition,
    mode,
    attackBonus,
    saveAbility,
    saveDc,
    defaultDamage,
    critBonusAmount,
    defaultHeal,
    defaultTempHp,
    damageFormula: formulaParts.join(" + "),
    damageType,
    isWeapon: false,
    conditions,
    ongoing: Boolean(power.ongoing),
    concentration: Boolean(power.concentration),
    castLevel
  };
}

function _gmDetClearFollowUpState(st) {
  if (!st || typeof st !== "object") return;
  st.isFollowUpAttack = false;
  st.followUpDepth = 0;
  st.followUpContext = null;
  st.followUpOrigin = null;
  st.followUpSpend = null;
  st.followUpRollMode = null;
  st.followUpAttackBonusMod = 0;
  st.isEnhancedShotOverride = null;
  st.followUpExcludedTargetIds = [];
  st.followUpCommittedTx = false;
  st.followUpCommitBannerText = "";
}

function _gmDetFormatFollowUpCue(fuCtx) {
  if (!fuCtx || typeof fuCtx !== "object") return "";
  const parts = ["Follow-up · " + (fuCtx.sourceRiderName || "Follow-up Attack")];
  const kind = String(fuCtx.kind || "").trim();
  const rangeFt = Number(fuCtx.rangeFeet) || 0;
  if (kind === "rerollNewTarget") {
    parts.push(rangeFt > 0 ? ("Different target (within " + rangeFt + " ft)") : "Different target");
  } else if (kind === "rerollSameTarget") {
    parts.push("Same target");
  } else if (fuCtx.targetConstraint) {
    parts.push(String(fuCtx.targetConstraint));
  }
  const rm = String(fuCtx.rollMode || "").trim().toLowerCase();
  if (rm === "advantage") parts.push("Advantage");
  else if (rm === "disadvantage") parts.push("Disadvantage");
  const mod = Number(fuCtx.attackBonusMod) || 0;
  if (mod !== 0) {
    parts.push((mod > 0 ? ("+" + mod) : ("\u2212" + Math.abs(mod))) + " to hit");
  }
  if (fuCtx.consumesBonusAction) parts.push("Bonus Action");
  if (fuCtx.consumesWeaponAmmo) parts.push("1 ammunition");
  return parts.join(" · ");
}

function _gmDetRenderFollowUpCommitBanner(text) {
  const clean = String(text || "").trim();
  if (!clean) return null;
  return _gmDetEl("div", {
    className: "weaponCommitBanner",
    role: "status",
    "data-gm-follow-up-commit-banner": "true"
  }, [
    _gmDetEl("span", { className: "weaponCommitText" }, clean)
  ]);
}

function _gmDetRenderFollowUpBanner(fuCtx) {
  const cue = _gmDetFormatFollowUpCue(fuCtx);
  if (!cue) return null;
  return _gmDetEl("div", {
    className: "weaponCommitBanner",
    role: "status",
    "data-follow-up-banner": "true",
    "data-follow-up-kind": String(fuCtx.kind || "")
  }, [
    _gmDetEl("span", { className: "weaponCommitText" }, cue)
  ]);
}

function _gmDetRefundFollowUpInPlace(st, encounterId) {
  if (!st || !st.isFollowUpAttack) return false;
  const originSnap = st.followUpOrigin && typeof st.followUpOrigin === "object"
    ? st.followUpOrigin
    : null;
  refundWeaponAttackFollowUpPure({
    isFollowUpAttack: Boolean(st.isFollowUpAttack),
    followUpDepth: Number(st.followUpDepth) || 0,
    followUpContext: st.followUpContext || null,
    followUpOrigin: originSnap,
    followUpSpend: st.followUpSpend || null,
    rollMode: st.followUpRollMode || null,
    attackBonusMod: Number(st.followUpAttackBonusMod) || 0,
    isEnhancedShot: st.isEnhancedShotOverride
  });
  if (st.followUpCommittedTx && typeof undoGmEncounter === "function") {
    _gmDetailUi._suppressUndoReset = true;
    try {
      undoGmEncounter(encounterId || st.encounterId || null);
    } finally {
      _gmDetailUi._suppressUndoReset = false;
    }
  }
  const gmSnap = originSnap && originSnap.gmOriginSnapshot ? originSnap.gmOriginSnapshot : null;
  if (gmSnap) {
    if (Array.isArray(gmSnap.selectedTargetIds)) st.selectedTargetIds = gmSnap.selectedTargetIds.slice();
    if (gmSnap.perTargetOutcomes && typeof gmSnap.perTargetOutcomes === "object") {
      st.perTargetOutcomes = Object.assign({}, gmSnap.perTargetOutcomes);
    }
    if (gmSnap.perTargetReactionMitigation && typeof gmSnap.perTargetReactionMitigation === "object") {
      st.perTargetReactionMitigation = Object.assign({}, gmSnap.perTargetReactionMitigation);
    }
    if (Array.isArray(gmSnap.selectedPostRiderKeys)) st.selectedPostRiderKeys = gmSnap.selectedPostRiderKeys.slice();
    if (gmSnap.riderSpendAmounts && typeof gmSnap.riderSpendAmounts === "object") {
      st.riderSpendAmounts = Object.assign({}, gmSnap.riderSpendAmounts);
    }
    st.includeKill = Boolean(gmSnap.includeKill);
    st.skipTurnSlotSpend = Boolean(gmSnap.skipTurnSlotSpend);
    st.spendWeaponAmmo = gmSnap.spendWeaponAmmo !== false;
    st.useManualAmount = Boolean(gmSnap.useManualAmount);
    if (gmSnap.amount !== undefined) st.amount = gmSnap.amount;
    st.activeStep = String(gmSnap.activeStep || "resolve");
  }
  const prevEnh = gmSnap ? gmSnap.isEnhancedShotOverride : null;
  _gmDetClearFollowUpState(st);
  st.isEnhancedShotOverride = prevEnh;
  if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
  else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  return true;
}

function _gmDetResolveEffectiveDelegatedActionInput(state, encounter, actionInput) {
  if (!actionInput || !actionInput.delegatedWeaponSpec || !state?.freeD4Preference || typeof resolveDelegatedWeaponAttackSpec !== "function") {
    return actionInput;
  }
  const _encComb = (Array.isArray(encounter?.combatants) ? encounter.combatants : []).find(c => c && c.id === state.actorId) || null;
  const _ev = _encComb && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(_encComb, encounter) : null;
  if (!_ev?.profile || !_ev?.session) return actionInput;
  const prevDw = actionInput.delegatedWeaponSpec;
  const rawGrant = (actionInput.delegatedGrantSource && typeof actionInput.delegatedGrantSource === "object")
    ? actionInput.delegatedGrantSource
    : ((prevDw.grantSource && typeof prevDw.grantSource === "object") ? prevDw.grantSource : null);
  const hasValidDelegate = Boolean(rawGrant && (
    rawGrant.delegateTo === "weaponAttack"
    || rawGrant.grant?.delegateTo === "weaponAttack"
    || (Array.isArray(rawGrant.effects) && rawGrant.effects.some(e => e && e.type === "actionGrant" && e.delegateTo === "weaponAttack"))
  ));
  if (!hasValidDelegate) return actionInput;
  const reDw = resolveDelegatedWeaponAttackSpec(_ev.profile, _ev.session, rawGrant, {
    zone: prevDw.zone || actionInput.zone || "action",
    freeD4Preference: state.freeD4Preference === "freeD4"
  });
  if (!reDw || !reDw.isDelegated) return actionInput;
  return Object.assign({}, actionInput, {
    delegatedWeaponSpec: reDw,
    delegatedGrantSource: rawGrant,
    freeD4Fallback: Boolean(reDw.costSpec?.freeD4Fallback),
    freeD4Source: String(reDw.costSpec?.freeD4Source || ""),
    freeD4Label: String(reDw.costSpec?.freeD4Label || ""),
    hasAnyFreeD4: Boolean(reDw.costSpec?.hasAnyFreeD4),
    effectiveSupDie: String(reDw.costSpec?.effectiveSupDie || ""),
    delegatedOnHit: Array.isArray(reDw.modifiers?.onHit) ? reDw.modifiers.onHit.slice() : []
  });
}

function _gmDetBuildGuidedModel(state, encounter) {
  if (!state || !encounter || typeof buildGmGuidedResolutionModel !== "function") return null;
  const actionInput = state.actionInput || state.actionSpec || {};
  const manualOverride = (state.manualModeOverride || state.manualDamageTypeOverride !== null)
    ? {
        mode: state.manualModeOverride || undefined,
        damageType: state.manualDamageTypeOverride !== null ? state.manualDamageTypeOverride : undefined
      }
    : null;
  const opts = {
    targetIds: Array.isArray(state.selectedTargetIds) ? state.selectedTargetIds.slice() : [],
    squadId: state.squadId || null,
    selectedChoiceIds: Array.isArray(state.selectedChoiceIds) ? state.selectedChoiceIds.slice() : null,
    castLevel: state.castLevel !== undefined && state.castLevel !== null ? state.castLevel : undefined,
    selectedWeaponKey: state.selectedWeaponKey || "",
    activeSecondaryTriggers: Array.isArray(state.activeSecondaryTriggers) ? state.activeSecondaryTriggers.slice() : [],
    perTargetOutcomes: Object.assign({}, state.perTargetOutcomes || {}),
    perTargetOnHitSaveOutcomes: (state.perTargetOnHitSaveOutcomes && typeof state.perTargetOnHitSaveOutcomes === "object")
      ? Object.assign({}, state.perTargetOnHitSaveOutcomes)
      : null,
    manualOverride,
    coverRange: state.coverRange || null,
    within5ft: state.within5ft !== undefined ? Boolean(state.within5ft) : undefined,
    within30ft: state.within30ft !== undefined ? Boolean(state.within30ft) : undefined,
    longRange: Boolean(state.longRange),
    rangedInMelee: Boolean(state.rangedInMelee),
    flanking: Boolean(state.flanking),
    spendInspiration: Boolean(state.spendInspiration),
    useHelpAdvantage: Boolean(state.useHelpAdvantage),
    nonLethal: Boolean(state.nonLethal),
    fireMode: state.fireMode || undefined,
    gunningTradeoff: Boolean(state.gunningTradeoff),
    burstLine: Boolean(state.burstLine),
    rapidDoubleOneSet: Boolean(state.rapidDoubleOneSet),
    targetRangeFt: state.targetRangeFt !== undefined ? state.targetRangeFt : null,
    abilityOverride: state.abilityOverride || "",
    penetratingCoverMode: state.penetratingCoverMode || "secondTarget",
    replaceAttackKey: state.replaceAttackKey || "",
    stagedPreAttackKeys: Array.isArray(state.stagedPreAttackKeys) ? state.stagedPreAttackKeys.slice() : [],
    contestOutcomes: (state.contestOutcomes && typeof state.contestOutcomes === "object") ? Object.assign({}, state.contestOutcomes) : null,
    selectedPostRiderKeys: Array.isArray(state.selectedPostRiderKeys) ? state.selectedPostRiderKeys.slice() : [],
    riderSpendAmounts: (state.riderSpendAmounts && typeof state.riderSpendAmounts === "object") ? Object.assign({}, state.riderSpendAmounts) : {},
    includeKill: Boolean(state.includeKill),
    selectedTradeoffKeys: Array.isArray(state.selectedTradeoffKeys) ? state.selectedTradeoffKeys.slice() : [],
    selectedDoubleRollKeys: Array.isArray(state.selectedDoubleRollKeys) ? state.selectedDoubleRollKeys.slice() : [],
    activeDamageGrantKeys: Array.isArray(state.activeDamageGrantKeys) ? state.activeDamageGrantKeys.slice() : [],
    selectedActionUpgradeDamageType: state.selectedActionUpgradeDamageType || "",
    perTargetReactionMitigation: (state.perTargetReactionMitigation && typeof state.perTargetReactionMitigation === "object")
      ? Object.assign({}, state.perTargetReactionMitigation)
      : null,
    isFollowUpAttack: Boolean(state.isFollowUpAttack),
    followUpDepth: Math.max(0, Math.trunc(Number(state.followUpDepth) || 0)),
    followUpContext: state.followUpContext || null,
    followUpAttackBonusMod: Number.isFinite(Number(state.followUpAttackBonusMod)) ? Math.trunc(Number(state.followUpAttackBonusMod)) : 0,
    followUpRollMode: state.followUpRollMode || null,
    isEnhancedShotOverride: (state.isEnhancedShotOverride === true || state.isEnhancedShotOverride === false) ? state.isEnhancedShotOverride : null,
    freeD4Preference: state.freeD4Preference === "freeD4" ? "freeD4" : ""
  };
  const effectiveActionInput = _gmDetResolveEffectiveDelegatedActionInput(state, encounter, actionInput);
  if (state.useManualAmount) {
    const amt = Math.max(0, Math.trunc(Number(state.amount) || 0));
    if ((state.manualModeOverride || state.mode) === "heal") opts.healOverrideAmount = amt;
    else opts.damageOverrideAmount = amt;
  }
  const guided = buildGmGuidedResolutionModel(encounter, state.actorId, effectiveActionInput, opts);
  const mOpts = Array.isArray(guided?.spec?.modalAttackOptions) ? guided.spec.modalAttackOptions : [];
  if (mOpts.length > 0) {
    if (!(state._seededDefaultOptKeys instanceof Set)) state._seededDefaultOptKeys = new Set();
    const curSel = new Set(Array.isArray(state.selectedTradeoffKeys) ? state.selectedTradeoffKeys : []);
    let seeded = false;
    for (const opt of mOpts) {
      const oKey = String(opt?.key || opt?.canonicalKey || opt?.id || "").trim();
      if (opt?.defaultIncluded && oKey && !state._seededDefaultOptKeys.has(oKey)) {
        state._seededDefaultOptKeys.add(oKey);
        curSel.add(oKey);
        seeded = true;
      }
    }
    if (seeded) {
      state.selectedTradeoffKeys = Array.from(curSel);
      opts.selectedTradeoffKeys = state.selectedTradeoffKeys.slice();
      return buildGmGuidedResolutionModel(encounter, state.actorId, effectiveActionInput, opts);
    }
  }
  return guided;
}

function _gmDetClearUpgradeTypeIfOwned(st,r){if(st.selectedActionUpgradeDamageType && _extractRiderDamageTypeOptions(r).some(o=>_matchRiderDt(o,st.selectedActionUpgradeDamageType)))st.selectedActionUpgradeDamageType="";}
function _gmDetRenderUpgradeDamageTypeChips(rider,st,rerenderModal){
const opts=_extractRiderDamageTypeOptions(rider);if(!opts.length)return null;
const pKey=String(rider.canonicalKey||rider.id||rider.name||"").trim(),cur=st.selectedActionUpgradeDamageType||"",act=opts.find(o=>_matchRiderDt(o,cur))||null;
const mkB=(id,lbl,on)=>{const b=_gmDetEl("button",{type:"button",className:"gmTargetQuickBtn"+(on?" is-active":""),"aria-pressed":String(on),"data-gm-upgrade-rider":pKey,"data-gm-upgrade-choice-id":id},lbl);b.addEventListener("click",()=>{st.selectedActionUpgradeDamageType=on&&id?"":id;st.useManualAmount=false;rerenderModal();});return b;};
const kids=[_gmDetEl("div",{className:"gmTargetQuickRow",role:"group","aria-label":"Damage type variant for "+(rider.name||"Rider"),"data-gm-upgrade-choice-group":pKey},[mkB("","Default",!act),...opts.map(o=>mkB(o.id,o.label,act===o))])];
if(act?.summary)kids.push(_gmDetEl("span",{className:"gmModalPrepareRiderSummaryText","data-gm-upgrade-choice-summary":pKey},act.summary));
return _gmDetEl("div",{className:"gmModalPrepareRiderGroup","data-gm-upgrade-choice-block":pKey},kids);
}

function openGmPotentAptitudeGrantModal(ctx, triggerEl = null) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || ctx?.encounter || null;
  if (!enc || !ctx?.gateActorId) return null;
  const actor = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === ctx.gateActorId) || ctx.gateCombatant || null;
  if (!actor) return null;
  const paInfo = typeof _gmResolvePotentAptitudeInfo === "function"
    ? _gmResolvePotentAptitudeInfo(actor, { evalCtx: ctx.gateEvalCtx })
    : null;
  if (!paInfo) return null;
  const paDie = paInfo.dieSize || "d4";
  const eligibleAllies = (Array.isArray(enc.combatants) ? enc.combatants : []).filter(c =>
    c && c.id !== actor.id && !c.defeated && !c.staged && isGmSameSide(actor, c)
  );
  const { dialog, form, body, note, confirm } = createModalFrame("Potent Aptitude", triggerEl, { size: "compact" });
  dialog.dataset.modalKind = "gmPotentAptitudeGrant";
  note("Choose one allied creature other than yourself within 60 feet to gain one unrolled Potent Aptitude die (" + paDie + ", 10 minutes; max 1 per creature).");
  const targetOptions = [
    ...eligibleAllies.map(c => ({
      value: String(c.id),
      label: c.name || c.id,
      sublabel: paDie + " · " + ((c.side === "party" || c.side === "ally") ? "Ally" : "Allied combatant")
    })),
    { value: "__external__", label: "Other ally", sublabel: paDie + " · External creature (60 ft)" }
  ];
  let selectedTarget = targetOptions[0].value;
  const chipGrp = createChoiceChipGroup({
    options: targetOptions.map(o => o.value),
    selected: [selectedTarget],
    multi: false,
    getLabel: v => targetOptions.find(o => o.value === v)?.label || v,
    getSummary: v => targetOptions.find(o => o.value === v)?.sublabel || "",
    onToggle: optVal => {
      selectedTarget = String(optVal || "__external__");
      chipGrp.sync([selectedTarget]);
    }
  });
  chipGrp.element.dataset.gmPotentAptitudeRecipients = "true";
  body.append(chipGrp.element);
  confirm.textContent = "Grant " + paDie;
  form.addEventListener("submit", submitEv => {
    submitEv.preventDefault();
    dialog.close();
    const res = typeof grantGmPotentAptitudeToAlly === "function"
      ? grantGmPotentAptitudeToAlly(actor.id, selectedTarget === "__external__" ? "" : selectedTarget, { encounterId: enc.id })
      : null;
    if (res && res.ok) {
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback("Granted Potent Aptitude (" + res.dieSize + ") to " + res.targetName + ".");
      }
    } else if (res && !res.ok && typeof _syncHostTopBarAndFeedback === "function") {
      _syncHostTopBarAndFeedback(res.reason || "Unable to grant Potent Aptitude.");
    }
  });
  dialog.showModal();
  return dialog;
}

function _gmDetCreateTargetPickerState(encounter, actorId, actionSpec, opts = {}) {
  const spec = actionSpec && typeof actionSpec === "object" ? actionSpec : {};
  const actionInput = opts.actionInput && typeof opts.actionInput === "object"
    ? Object.assign({}, opts.actionInput)
    : Object.assign({}, spec);

  const guided = (encounter && typeof buildGmGuidedResolutionModel === "function")
    ? buildGmGuidedResolutionModel(encounter, actorId, actionInput, {
        targetIds: Array.isArray(opts.initialTargetIds) ? opts.initialTargetIds.slice() : undefined,
        squadId: opts.targetSquadId || null,
        castLevel: spec.castLevel !== undefined ? spec.castLevel : undefined
      })
    : null;

  const resolvedSpec = guided?.spec || spec;
  const detModesInit = Array.isArray(resolvedSpec.detonationModes) ? resolvedSpec.detonationModes : spec.detonationModes;
  const detSourceKindInit = resolvedSpec.sourceKind || spec.sourceKind;
  const initialDetonationMode = (
    detSourceKindInit === "consumable" &&
    Array.isArray(detModesInit) &&
    detModesInit.includes("impact") &&
    detModesInit.includes("timer")
  ) ? (String(opts.detonationMode || resolvedSpec.detonationMode || spec.detonationMode || "impact").trim().toLowerCase() === "timer" ? "timer" : "impact") : "";
  const disposition = resolvedSpec.disposition || spec.disposition || "hostile";
  const policySpec = Object.assign({}, spec, resolvedSpec, {
    targetScope: resolvedSpec.targetScope || spec.targetScope || "",
    resolutionKind: resolvedSpec.resolutionKind || spec.resolutionKind || "",
    delivery: resolvedSpec.delivery || spec.delivery || "",
    effect: resolvedSpec.effect || spec.effect || "",
    formula: resolvedSpec.formula || spec.formula || "",
    toggleEffect: resolvedSpec.toggleEffect || spec.toggleEffect || null
  });
  const uiPolicy = (opts.uiPolicy && typeof opts.uiPolicy === "object")
    ? opts.uiPolicy
    : (actionInput.kind === "power" && actionInput.power && typeof resolveGmCastUiPolicy === "function"
        ? resolveGmCastUiPolicy(actionInput.power, policySpec)
        : (typeof resolveGmActionTargetUiPolicy === "function"
            ? resolveGmActionTargetUiPolicy(policySpec, {
                effectiveMode: opts.effectiveMode,
                manualModeOverride: opts.manualModeOverride
              })
            : null));
  const defaults = guided?.step1?.defaultTargetSelection
    || (typeof getDefaultGmActionTargets === "function"
      ? getDefaultGmActionTargets(encounter, actorId, { disposition })
      : { targetIds: [], autoSelected: false, reason: "no-engine", opposingIds: [], friendlyIds: [], candidateIds: [], squads: [] });

  const initialMode = guided?.step2?.mode || spec.mode || (
    spec.defaultHeal > 0 ? "heal"
      : (spec.defaultTempHp > 0 ? "temp"
        : (spec.defaultDamage > 0 || (spec.attackBonus !== undefined && spec.attackBonus !== null) || spec.saveAbility ? "damage"
          : (Array.isArray(spec.conditions) && spec.conditions.length ? "condition" : "effect")))
  );

  let initialAmount = guided
    ? Math.max(0, Math.trunc(Number(guided.step2?.useAverageAmount) || 0))
    : Math.max(0, Math.trunc(Number(
        initialMode === "heal"
          ? (spec.defaultHeal || 0)
          : (initialMode === "temp" ? (spec.defaultTempHp || 0) : (spec.defaultDamage || 0))
      ) || 0));
  let useManualAmount = false;
  // Preserve explicit statblock fallbackAverage when authored average differs from parsed dice average
  if (
    guided &&
    guided.spec?.sourceKind === "statblock" &&
    Number(spec.defaultDamage) > 0 &&
    guided.spec?.damageComponents?.[0]?.fallbackAverage === Number(spec.defaultDamage) &&
    Number(spec.defaultDamage) !== initialAmount
  ) {
    initialAmount = Math.max(0, Math.trunc(Number(spec.defaultDamage)));
    useManualAmount = true;
  }

  const initialDamageType = String(
    guided?.step2?.roll?.damageType || resolvedSpec.damageType || spec.damageType || ""
  ).trim().toLowerCase();

  const initialConditions = Array.isArray(resolvedSpec.conditions) && resolvedSpec.conditions.length
    ? resolvedSpec.conditions.slice()
    : (Array.isArray(spec.conditions) ? spec.conditions.slice() : []);

  const isRuleBacked = Boolean(guided ? guided.isRuleBacked : (
    spec.attackBonus !== null && spec.attackBonus !== undefined ||
    Boolean(spec.saveAbility) ||
    Number(spec.defaultDamage) > 0 ||
    Number(spec.defaultHeal) > 0 ||
    Number(spec.defaultTempHp) > 0 ||
    Boolean(spec.damageFormula)
  ));

  let initialSelectedTargetIds = Array.isArray(opts.initialTargetIds)
    ? opts.initialTargetIds.slice()
    : (Array.isArray(guided?.step1?.targetIds) ? guided.step1.targetIds.slice() : defaults.targetIds.slice());
  let initialAutoSelectedReason = defaults.autoSelected ? defaults.reason : "";
  if (uiPolicy && !Array.isArray(opts.initialTargetIds)) {
    const actorIdStr = String(actorId || "");
    if (uiPolicy.autoBindSelf || uiPolicy.surface === "selfAmount" || uiPolicy.surface === "omit") {
      initialSelectedTargetIds = actorIdStr ? [actorIdStr] : [];
      initialAutoSelectedReason = actorIdStr ? "self" : "";
    } else if (uiPolicy.surface === "friendlyTargets") {
      const combatantList = Array.isArray(encounter?.combatants) ? encounter.combatants : [];
      const actorObj = combatantList.find(c => c && c.id === actorIdStr) || null;
      const friendlyIdSet = new Set(Array.isArray(defaults.friendlyIds) ? defaults.friendlyIds : []);
      if (!friendlyIdSet.size && actorObj) {
        const actorSide = String(actorObj.side || "").trim().toLowerCase();
        for (const c of combatantList) {
          if (c && !c.staged && !c.defeated && String(c.side || "").trim().toLowerCase() === actorSide) {
            friendlyIdSet.add(c.id);
          }
        }
      }
      if (uiPolicy.excludeSelf && actorIdStr) friendlyIdSet.delete(actorIdStr);
      initialSelectedTargetIds = initialSelectedTargetIds.filter(id => friendlyIdSet.has(id));
      if (!initialSelectedTargetIds.length && friendlyIdSet.size === 1) {
        initialSelectedTargetIds = [...friendlyIdSet];
        initialAutoSelectedReason = "sole-friendly";
      } else if (!initialSelectedTargetIds.length) {
        initialAutoSelectedReason = "";
      } else if (uiPolicy.excludeSelf && initialAutoSelectedReason === "self") {
        initialAutoSelectedReason = "";
      }
    }
  }

  return {
    encounterId: encounter?.id || "",
    actorId: String(actorId || ""),
    squadId: String(opts.squadId || ""),
    actionKey: String(opts.actionKey || resolvedSpec.name || spec.name || "action"),
    actionInput,
    actionSpec: Object.assign({}, spec, {
      name: resolvedSpec.name || spec.name || "Action",
      zone: resolvedSpec.zone || spec.zone || "action",
      disposition,
      targetScope: policySpec.targetScope || "",
      resolutionKind: policySpec.resolutionKind || "",
      delivery: policySpec.delivery || "",
      effect: policySpec.effect || "",
      formula: policySpec.formula || "",
      toggleEffect: policySpec.toggleEffect || null,
      attackBonus: resolvedSpec.attackBonus !== undefined ? resolvedSpec.attackBonus : (spec.attackBonus ?? null),
      saveAbility: resolvedSpec.saveAbility || spec.saveAbility || "",
      saveDc: resolvedSpec.saveDc !== undefined ? resolvedSpec.saveDc : (spec.saveDc ?? null),
      saveEffect: resolvedSpec.saveEffect || spec.saveEffect || "none",
      saveForHalf: Boolean(resolvedSpec.saveForHalf || spec.saveForHalf),
      isWeapon: Boolean(resolvedSpec.isWeapon || spec.isWeapon),
      isBlaster: Boolean(resolvedSpec.isBlaster || spec.isBlaster),
      isThrown: Boolean(resolvedSpec.isThrown || spec.isThrown),
      rechargeKey: resolvedSpec.rechargeKey || spec.rechargeKey || "",
      resourceId: resolvedSpec.resourceId || spec.resourceId || "",
      legendaryCost: Number(resolvedSpec.legendaryCost ?? spec.legendaryCost) || 0,
      parentCost: (resolvedSpec.parentCost || spec.parentCost) ? Object.assign({}, resolvedSpec.parentCost || spec.parentCost) : null,
      delegatedWeaponSpec: (resolvedSpec.delegatedWeaponSpec || spec.delegatedWeaponSpec) || null,
      delegatedGrantSource: (resolvedSpec.delegatedGrantSource || spec.delegatedGrantSource) || null,
      freeD4Fallback: Boolean(resolvedSpec.freeD4Fallback ?? spec.freeD4Fallback),
      freeD4Source: String(resolvedSpec.freeD4Source || spec.freeD4Source || ""),
      freeD4Label: String(resolvedSpec.freeD4Label || spec.freeD4Label || ""),
      hasAnyFreeD4: Boolean(resolvedSpec.hasAnyFreeD4 ?? spec.hasAnyFreeD4),
      effectiveSupDie: String(resolvedSpec.effectiveSupDie || spec.effectiveSupDie || ""),
      delegatedOnHit: Array.isArray(resolvedSpec.delegatedOnHit || spec.delegatedOnHit)
        ? (resolvedSpec.delegatedOnHit || spec.delegatedOnHit).slice()
        : []
    }),
    freeD4Preference: (opts.freeD4Preference === "freeD4" || opts.freeD4Preference === "supDie")
      ? opts.freeD4Preference
      : "",
    castUiPolicy: uiPolicy,
    actionUiPolicy: uiPolicy,
    isRuleBacked,
    manualOverrideOpen: guided ? Boolean(guided.openManualByDefault) : !isRuleBacked,
    manualModeOverride: null,
    manualDamageTypeOverride: null,
    selectedChoiceIds: Array.isArray(guided?.step2?.roll?.selectedChoiceIds)
      ? guided.step2.roll.selectedChoiceIds.slice()
      : null,
    castLevel: guided?.step2?.roll?.castLevel !== undefined && guided?.step2?.roll?.castLevel !== null
      ? guided.step2.roll.castLevel
      : (spec.castLevel !== undefined ? spec.castLevel : null),
    mode: initialMode,
    amount: initialAmount,
    useManualAmount,
    forCastDialog: Boolean(opts.forCastDialog),
    damageType: initialDamageType,
    selectedTargetIds: initialSelectedTargetIds,
    autoSelectedReason: initialAutoSelectedReason,
    showAlliesTargets: Boolean(opts.showAlliesTargets),
    perTargetOutcomes: (!opts.forCastDialog && encounter && typeof createGmActionModalState === "function")
      ? (createGmActionModalState(encounter, actorId, actionInput, {
          targetIds: Array.isArray(opts.initialTargetIds) ? opts.initialTargetIds.slice() : undefined,
          squadId: opts.targetSquadId || null,
          castLevel: spec.castLevel !== undefined ? spec.castLevel : undefined
        }).perTargetOutcomes || {})
      : {},
    within5ft: opts.within5ft !== undefined
      ? Boolean(opts.within5ft)
      : Boolean(
          resolvedSpec.isMelee ?? spec.isMelee ??
          (String(resolvedSpec.attackRange || spec.attackRange || "").trim().toLowerCase() === "melee")
        ),
    within30ft: opts.within30ft !== undefined
      ? Boolean(opts.within30ft)
      : Boolean(
          (resolvedSpec.isMelee ?? spec.isMelee ??
            (String(resolvedSpec.attackRange || spec.attackRange || "").trim().toLowerCase() === "melee")) ||
          resolvedSpec.isPower || spec.isPower || resolvedSpec.powerType || spec.powerType ||
          resolvedSpec.sourceKind === "power" || spec.sourceKind === "power"
        ),
    longRange: Boolean(opts.longRange),
    rangedInMelee: Boolean(opts.rangedInMelee),
    flanking: Boolean(opts.flanking),
    spendInspiration: Boolean(opts.spendInspiration),
    useHelpAdvantage: Boolean(opts.useHelpAdvantage),
    specialMeleeMode: String(opts.specialMeleeMode || ""),
    specialMeleeOutcome: String(opts.specialMeleeOutcome || ""),
    nonLethal: Boolean(opts.nonLethal),
    activeStep: String(opts.activeStep || ""),
    fireMode: opts.fireMode || resolvedSpec.activeFireMode || "",
    replaceAttackKey: String(opts.replaceAttackKey || ""),
    stagedPreAttackKeys: Array.isArray(opts.stagedPreAttackKeys) ? opts.stagedPreAttackKeys.slice() : [],
    contestOutcomes: (opts.contestOutcomes && typeof opts.contestOutcomes === "object") ? Object.assign({}, opts.contestOutcomes) : {},
    selectedPostRiderKeys: [],
    riderSpendAmounts: {},
    selectedDiceTradeoffs: {},
    selectedSaveAbilities: {},
    selectedDcFormulas: {},
    riderSaveOutcomes: {},
    stepTxLedger: [],
    committedPreContestKeys: [],
    selectedDamageRiderKeys: [],
    damageRiderOptionsByKey: {},
    selectedConsumableBonusIds: Array.isArray(opts.selectedConsumableBonusIds) ? opts.selectedConsumableBonusIds.slice() : [],
    committedConsumableBonuses: null,
    includeKill: false,
    selectedTradeoffKeys: Array.isArray(opts.selectedTradeoffKeys) ? opts.selectedTradeoffKeys.slice() : [],
    selectedDoubleRollKeys: Array.isArray(opts.selectedDoubleRollKeys) ? opts.selectedDoubleRollKeys.slice() : [],
    activeDamageGrantKeys: Array.isArray(opts.activeDamageGrantKeys) ? opts.activeDamageGrantKeys.slice() : [],
    selectedActionUpgradeDamageType: String(opts.selectedActionUpgradeDamageType || ""),
    gunningTradeoff: Boolean(opts.gunningTradeoff),
    burstLine: Boolean(opts.burstLine),
    rapidDoubleOneSet: Boolean(opts.rapidDoubleOneSet),
    targetRangeFt: opts.targetRangeFt !== undefined ? opts.targetRangeFt : null,
    abilityOverride: String(opts.abilityOverride || ""),
    penetratingCoverMode: opts.penetratingCoverMode || "secondTarget",
    declaredOnHitTargetId: opts.declaredOnHitTargetId || "",
    rerollRequiredById: {},
    step1ModifiersById: {},
    step1AcBonusById: {},
    selectedWeaponKey: String(opts.selectedWeaponKey || resolvedSpec.selectedWeapon?.key || ""),
    activeSecondaryTriggers: Array.isArray(opts.activeSecondaryTriggers) ? opts.activeSecondaryTriggers.slice() : [],
    perTargetOnHitSaveOutcomes: {},
    spendWeaponAmmo: opts.spendWeaponAmmo !== false,
    perTargetReactionMitigation: {},
    selectedConditions: initialConditions,
    showMoreConditions: false,
    conditionQuery: "",
    detonationMode: initialDetonationMode,
    skipTurnSlotSpend: Boolean(opts.skipTurnSlotSpend || opts.readiedRelease),
    readiedRelease: Boolean(opts.readiedRelease),
    isFollowUpAttack: Boolean(opts.isFollowUpAttack || resolvedSpec.isFollowUpAttack || spec.isFollowUpAttack),
    followUpDepth: Math.max(0, Math.trunc(Number(opts.followUpDepth ?? resolvedSpec.followUpDepth ?? spec.followUpDepth) || ((opts.isFollowUpAttack || resolvedSpec.isFollowUpAttack || spec.isFollowUpAttack) ? 1 : 0))),
    followUpGrantId: String(opts.followUpGrantId || resolvedSpec.followUpGrantId || spec.followUpGrantId || "").trim(),
    followUpGrantKeys: Array.isArray(opts.followUpGrantKeys || resolvedSpec.followUpGrantKeys || spec.followUpGrantKeys)
      ? (opts.followUpGrantKeys || resolvedSpec.followUpGrantKeys || spec.followUpGrantKeys).slice()
      : [],
    followUpContext: null,
    followUpOrigin: null,
    followUpSpend: null,
    followUpRollMode: null,
    followUpAttackBonusMod: 0,
    isEnhancedShotOverride: null,
    followUpExcludedTargetIds: [],
    followUpCommittedTx: false,
    followUpCommitBannerText: "",
    readiedReleaseDeferred: Boolean(opts.readiedReleaseDeferred),
    readiedActionSnapshot: opts.readiedActionSnapshot || null,
    readiedTrigger: String(opts.readiedTrigger || "").trim(),
    spendReaction: !(opts.skipTurnSlotSpend || opts.readiedRelease) && (resolvedSpec.zone || spec.zone) === "reaction",
    spendLegendary: Number(resolvedSpec.legendaryCost ?? spec.legendaryCost) > 0,
    spendRecharge: Boolean(resolvedSpec.rechargeKey || spec.rechargeKey),
    spendResource: Boolean(resolvedSpec.resourceId || spec.resourceId),
    spendParentCost: Boolean((resolvedSpec.parentCost || spec.parentCost)?.pool && Number((resolvedSpec.parentCost || spec.parentCost)?.amount) > 0),
    markActed: false,
    expandedReactions: {},
    appliedTriggerIds: [],
    skippedTriggerIds: [],
    appliedTriggerLog: [],
    postFollowUpTriggers: [],
    skippedCounterCastIds: [],
    counterCastOutcome: null,
    triggerEl: opts.trigger || opts.triggerEl || null,
    lastOutcome: null
  };
}

// ==================== Pass 7.17z.9b: Multiattack Branch Picker & Sub-Action Loop Helpers ====================
function _gmDetStripMultiattackQtyPrefix(label) {
  return String(label || "").replace(/^\s*\d+\s*[×x]\s*/i, "").trim() || String(label || "Step");
}

function _gmDetFormatMultiattackConditionalTag(cond) {
  const c = String(cond || "").trim();
  if (!c) return "";
  if (c === "halfHp") return "≤ 50% HP";
  if (c === "ifBothHit") return "If both hit";
  if (c === "ifHit") return "If hit";
  if (c === "ifAvailable") return "If available";
  return c;
}

function _gmDetBuildMultiattackCandidate(specOrEntry, fallbackName = "", zoneName = "action", isAttack = false) {
  const obj = specOrEntry && typeof specOrEntry === "object" ? specOrEntry : {};
  const ts = obj.targetSpec && typeof obj.targetSpec === "object" ? obj.targetSpec : obj;
  const actionName = String(obj.title || ts.name || obj.name || fallbackName || "").trim();
  const isPower = Boolean(
    obj.isCastTrigger ||
    ts.isPower ||
    obj.isPower ||
    ts.sourceKind === "power" ||
    obj.sourceKind === "power" ||
    ts.powerType ||
    obj.powerType
  );
  const powerType = String(ts.powerType || obj.powerType || obj.castPowerType || "").trim().toLowerCase();
  const attackKind = String(ts.attackKind || obj.attackKind || obj.attack?.kind || "").trim()
    || (ts.attackRange === "ranged" ? "rangedWeapon" : (ts.attackRange === "melee" ? "meleeWeapon" : ""));
  const atkFlag = Boolean(
    isAttack ||
    ts.delivery === "attack" ||
    ts.isWeapon ||
    (ts.attackBonus !== null && ts.attackBonus !== undefined) ||
    Boolean(attackKind)
  );
  return {
    actionName,
    name: actionName,
    isAttack: atkFlag,
    attackKind,
    isPower,
    powerType,
    zone: String(ts.zone || obj.zone || zoneName || "action").trim().toLowerCase()
  };
}

function _gmDetResolveMultiattackStepActions(actorCombatant, step, evalCtx = null) {
  if (!actorCombatant || !step || typeof step !== "object") return [];
  const ctx = evalCtx || (typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actorCombatant) : null);
  const sb = ctx?.statblock || actorCombatant.customStatblock || ctx?.profile?.statblock || null;
  if (!sb) return [];

  const profile = ctx?.profile || actorCombatant.profile || null;
  const session = ctx?.session || null;
  const stateFlags = {
    canReact: true,
    reactionBlockedReason: "",
    incapacitated: false,
    legendaryRemaining: 0
  };
  const combatEffects = (profile && session)
    ? resolveCombatEffects(profile, session)
    : null;

  const out = [];
  const seenKeys = new Set();
  const pushItem = (entry) => {
    if (!entry || !entry.name) return;
    const key = entry.name.toLowerCase() + "::" + (entry.isPower ? "power" : "action");
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    out.push(entry);
  };

  // 1. Check statblock actions & bonusActions
  const actionPools = [
    ["action", "act", Array.isArray(sb.actions) ? sb.actions : []],
    ["bonus", "ba", Array.isArray(sb.bonusActions) ? sb.bonusActions : []]
  ];
  for (const [z, pref, list] of actionPools) {
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (!item || item.isMultiattack || !item.name) continue;
      const atkKind = String(item.attack?.kind || "").trim();
      const cand = {
        actionName: String(item.name).trim(),
        name: String(item.name).trim(),
        isAttack: Boolean(item.attack),
        attackKind: atkKind,
        isPower: false,
        powerType: ""
      };
      if (typeof matchGmMultiattackStep === "function" && !matchGmMultiattackStep(step, cand)) continue;
      const built = (profile && session && typeof _gmDetBuildStatblockActionEntry === "function")
        ? _gmDetBuildStatblockActionEntry(item, z, pref, i, actorCombatant, ctx, stateFlags, combatEffects)
        : null;
      const tSpec = built?.targetSpec
        ? Object.assign({}, built.targetSpec, {
            zone: item.attack ? "attack" : "action",
            attackKind: atkKind,
            delivery: item.attack ? "attack" : (built.targetSpec.saveAbility ? "save" : "effect")
          })
        : {
            name: cand.name,
            zone: item.attack ? "attack" : "action",
            disposition: "hostile",
            attackBonus: Number.isFinite(Number(item.attack?.toHit)) ? Number(item.attack.toHit) : null,
            attackKind: atkKind,
            delivery: item.attack ? "attack" : (item.save?.ability ? "save" : "effect"),
            saveAbility: String(item.save?.ability || ""),
            saveDc: Number.isFinite(Number(item.save?.dc)) ? Number(item.save.dc) : null,
            defaultDamage: Number(item.attack?.hits?.[0]?.average) || 0,
            damageFormula: String(item.attack?.hits?.[0]?.formula || ""),
            damageType: String(item.attack?.hits?.[0]?.damageType || "").toLowerCase(),
            isWeapon: Boolean(item.attack),
            conditions: []
          };
      pushItem({
        name: cand.name,
        label: cand.name,
        kind: item.attack ? "attack" : "action",
        zone: tSpec.zone,
        isAttack: cand.isAttack,
        attackKind: atkKind,
        isPower: false,
        powerType: "",
        actionSpec: tSpec,
        candidate: cand
      });
    }
  }

  // 2. Check statblock casting powers (when step references a power name or forcePower/techPower/anyPower category)
  const castingList = Array.isArray(sb.casting) ? sb.casting : [];
  const powerCatalog = typeof SW5E_POWERS !== "undefined" && Array.isArray(SW5E_POWERS) ? SW5E_POWERS : [];
  const powerByNorm = new Map();
  for (const pw of powerCatalog) {
    if (pw && pw.name) powerByNorm.set(String(pw.name).trim().toLowerCase(), pw);
  }
  for (const castBlock of castingList) {
    if (!castBlock || !Array.isArray(castBlock.powers)) continue;
    const pType = String(castBlock.kind || castBlock.type || "force").toLowerCase().includes("tech") ? "tech" : "force";
    const castingNums = {
      forceDc: Number(castBlock.dc) || 12,
      forceAttack: Number(castBlock.attack) || 4,
      techDc: Number(castBlock.dc) || 12,
      techAttack: Number(castBlock.attack) || 4
    };
    for (const grp of castBlock.powers) {
      const plist = Array.isArray(grp?.list) ? grp.list : [];
      for (const rawP of plist) {
        const pName = String(typeof rawP === "string" ? rawP : (rawP?.name || "")).trim();
        if (!pName) continue;
        const cand = {
          actionName: pName,
          name: pName,
          isAttack: false,
          attackKind: "",
          isPower: true,
          powerType: pType
        };
        if (typeof matchGmMultiattackStep === "function" && !matchGmMultiattackStep(step, cand)) continue;
        const catalogPower = powerByNorm.get(pName.toLowerCase()) || null;
        if (step.category && catalogPower) {
          const cp = String(catalogPower.castingPeriod || catalogPower.castingPeriodText || "").trim().toLowerCase();
          if (cp === "reaction" || cp === "1 reaction" || cp.includes("reaction")) continue;
        }
        const powerObj = catalogPower || {
          name: pName,
          type: pType === "tech" ? "Tech" : "Force",
          level: Number(grp?.level) || 0,
          combat: {}
        };
        const sbCastStats = (profile)
          ? castingStats(profile, session)
          : { forceDC: castingNums.forceDc, forceAttack: castingNums.forceAttack, techDC: castingNums.techDc, techAttack: castingNums.techAttack };
        const pStats = (catalogPower && profile && session)
          ? resolvePowerCombatStats(catalogPower, Number(catalogPower.level) || 0, sbCastStats, profile, session)
          : null;
        const pSpec = typeof buildGmPowerTargetSpec === "function"
          ? buildGmPowerTargetSpec(powerObj, pStats, castingNums, Number(powerObj.level) || 0, { profile, session })
          : { name: pName, zone: "action", disposition: "hostile", defaultDamage: 0, conditions: [] };
        pSpec.isPower = true;
        pSpec.powerType = pType;
        pSpec.sourceKind = "power";
        pSpec.zone = "action";
        pushItem({
          name: pName,
          label: pName + (powerObj.level > 0 ? (" (L" + powerObj.level + ")") : " (At-will)"),
          kind: "power",
          zone: "action",
          isAttack: pSpec.attackBonus !== null && pSpec.attackBonus !== undefined,
          attackKind: "",
          isPower: true,
          powerType: pType,
          actionSpec: pSpec,
          candidate: cand
        });
      }
    }
  }

  return out;
}

function _gmDetFindNextMultiattackStep(quotas, preferredStepKey = "") {
  const list = Array.isArray(quotas) ? quotas : [];
  if (preferredStepKey) {
    const pref = list.find(q => q && q.key === preferredStepKey && q.remaining > 0);
    if (pref) return pref;
  }
  const req = list.find(q => q && !q.optional && q.remaining > 0);
  if (req) return req;
  return list.find(q => q && q.remaining > 0) || null;
}

function _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, subAction, stepKey = "") {
  if (!st || !subAction || !subAction.actionSpec) return;
  const freshSpec = Object.assign({}, subAction.actionSpec);
  const guided = (liveEnc && typeof buildGmGuidedResolutionModel === "function")
    ? buildGmGuidedResolutionModel(liveEnc, st.actorId, freshSpec, {
        targetIds: Array.isArray(st.selectedTargetIds) ? st.selectedTargetIds.slice() : undefined,
        squadId: st.squadId || null,
        castLevel: freshSpec.castLevel !== undefined ? freshSpec.castLevel : undefined
      })
    : null;
  const resolvedSpec = guided?.spec || freshSpec;
  const nextMode = guided?.step2?.mode || freshSpec.mode || (
    freshSpec.defaultHeal > 0 ? "heal"
      : (freshSpec.defaultTempHp > 0 ? "temp"
        : (freshSpec.defaultDamage > 0 || freshSpec.attackBonus !== null || freshSpec.saveAbility ? "damage"
          : (Array.isArray(freshSpec.conditions) && freshSpec.conditions.length ? "condition" : "damage")))
  );
  let nextAmount = guided
    ? Math.max(0, Math.trunc(Number(guided.step2?.useAverageAmount) || 0))
    : Math.max(0, Math.trunc(Number(freshSpec.defaultDamage || freshSpec.defaultHeal || freshSpec.defaultTempHp || 0)));
  let nextManual = false;
  if (
    guided &&
    guided.spec?.sourceKind === "statblock" &&
    Number(freshSpec.defaultDamage) > 0 &&
    guided.spec?.damageComponents?.[0]?.fallbackAverage === Number(freshSpec.defaultDamage) &&
    Number(freshSpec.defaultDamage) !== nextAmount
  ) {
    nextAmount = Math.max(0, Math.trunc(Number(freshSpec.defaultDamage)));
    nextManual = true;
  }

  st.actionKey = "ma:" + _gmDetSlug(subAction.name) + ":" + (stepKey || "step");
  st.actionInput = Object.assign({}, freshSpec);
  st.actionSpec = Object.assign({}, freshSpec, {
    name: resolvedSpec.name || freshSpec.name || subAction.name,
    zone: resolvedSpec.zone || freshSpec.zone || subAction.zone || "action",
    attackBonus: resolvedSpec.attackBonus !== undefined ? resolvedSpec.attackBonus : (freshSpec.attackBonus ?? null),
    saveAbility: resolvedSpec.saveAbility || freshSpec.saveAbility || "",
    saveDc: resolvedSpec.saveDc !== undefined ? resolvedSpec.saveDc : (freshSpec.saveDc ?? null),
    saveEffect: resolvedSpec.saveEffect || freshSpec.saveEffect || "none",
    saveForHalf: Boolean(resolvedSpec.saveForHalf || freshSpec.saveForHalf),
    delivery: resolvedSpec.delivery || freshSpec.delivery || (freshSpec.isAttack ? "attack" : (freshSpec.saveAbility ? "save" : "effect")),
    isPower: Boolean(subAction.isPower || freshSpec.isPower),
    powerType: subAction.powerType || freshSpec.powerType || "",
    attackKind: subAction.attackKind || freshSpec.attackKind || "",
    isMultiattack: false
  });
  st.activeMultiattackStepKey = stepKey || st.activeMultiattackStepKey || "";
  st.multiattackContext = true;
  st.multiattackBranchPickerOpen = false;
  st.mode = nextMode;
  st.damageType = String(guided?.step2?.roll?.damageType || resolvedSpec.damageType || freshSpec.damageType || "").trim().toLowerCase();
  st.amount = nextAmount;
  st.useManualAmount = nextManual;
  const nextRuleBacked = Boolean(guided ? guided.isRuleBacked : (
    st.actionSpec.attackBonus !== null && st.actionSpec.attackBonus !== undefined ||
    Boolean(st.actionSpec.saveAbility) ||
    Number(freshSpec.defaultDamage) > 0 ||
    Number(freshSpec.defaultHeal) > 0 ||
    Number(freshSpec.defaultTempHp) > 0 ||
    Boolean(freshSpec.damageFormula)
  ));
  st.isRuleBacked = nextRuleBacked;
  st.manualOverrideOpen = guided ? Boolean(guided.openManualByDefault) : !nextRuleBacked;
  st.manualModeOverride = null;
  st.manualDamageTypeOverride = null;
  st.conditions = Array.isArray(resolvedSpec.conditions) && resolvedSpec.conditions.length
    ? resolvedSpec.conditions.slice()
    : (Array.isArray(freshSpec.conditions) ? freshSpec.conditions.slice() : []);
  st.lastOutcome = null;
  st.appliedTriggerIds = [];
  st.skippedTriggerIds = [];
  st.appliedTriggerLog = [];
  st.triggerChoiceIdsByKey = {};
  st.triggerSecondaryIdsByKey = {};
  st.triggerSaveOutcomeByKey = {};
  st.postFollowUpTriggers = [];
  st.perTargetReactionMitigation = {};
  st.rerollRequiredById = {};
  st.step1ModifiersById = {};
  st.step1AcBonusById = {};
  const needsDecision = Boolean(
    (st.actionSpec.delivery === "attack" && st.actionSpec.attackBonus !== null && st.actionSpec.attackBonus !== undefined) ||
    Boolean(st.actionSpec.saveAbility)
  );
  const resetOut = {};
  for (const cid of (st.selectedTargetIds || [])) {
    resetOut[cid] = needsDecision ? null : "full";
  }
  st.perTargetOutcomes = resetOut;
  st.activeStep = "";
  st.replaceAttackKey = "";
  st.stagedPreAttackKeys = [];
  st.contestOutcomes = {};
  st.selectedPostRiderKeys = [];
  st.riderSpendAmounts = {};
  st.selectedDamageRiderKeys = [];
  st.damageRiderOptionsByKey = {};
  st.selectedConsumableBonusIds = [];
  st.committedConsumableBonuses = null;
  st.includeKill = false;
  st.selectedTradeoffKeys = [];
        if (st._seededDefaultOptKeys instanceof Set) st._seededDefaultOptKeys.clear();
  st.selectedDoubleRollKeys = [];
  st.activeDamageGrantKeys = [];
  st.selectedActionUpgradeDamageType = "";
}

function _gmDetIsRoutedDamageRider(t) {
  if (!t || typeof t !== "object") return false;
  if (t.routedDamageRider || t.action?.routedDamageRider) return true;
  if (t.routedToDamageModal && (t.damageRider || t.grant?.damageRider)) return true;
  if (t.grant?.damageRider && t.grant?.triggerEvent === "onDamage") return true;
  return false;
}

function _gmDetComputeDamageRiderOverlay(profile, session, eligibleDrs, state, opts = {}) {
  const list = Array.isArray(eligibleDrs) ? eligibleDrs : [];
  const optsMap = (state && state.damageRiderOptionsByKey && typeof state.damageRiderOptionsByKey === "object")
    ? state.damageRiderOptionsByKey
    : (state ? (state.damageRiderOptionsByKey = {}) : {});
  const byKey = new Map();
  for (const dr of list) {
    if (!dr) continue;
    const k = String(dr.canonicalKey || dr.id || dr.name || "").trim();
    if (!k) continue;
    byKey.set(k, dr);
    if (!optsMap[k]) {
      const defPts = Math.max(1, Math.trunc(Number(dr.cost?.amount) || 1));
      const defType = Array.isArray(dr.damageTypeChoices) && dr.damageTypeChoices.length ? dr.damageTypeChoices[0] : "";
      optsMap[k] = { pointsSpent: defPts, chosenDamageType: defType, extraFlatAmount: 0 };
    }
  }
  const rawSel = Array.isArray(state?.selectedDamageRiderKeys) ? state.selectedDamageRiderKeys : [];
  const prunedSel = rawSel.filter(k => {
    const clean = String(k || "").trim();
    const dr = byKey.get(clean);
    return Boolean(dr && dr.available !== false);
  });
  if (state && prunedSel.length !== rawSel.length) {
    state.selectedDamageRiderKeys = prunedSel;
  }
  const selectedItems = [];
  const spendSummaryItems = [];
  const primaryDamageType = String(opts.primaryDamageType || "").trim();
  for (const k of prunedSel) {
    const dr = byKey.get(String(k || "").trim());
    if (!dr) continue;
    const o = optsMap[k] || {};
    const pts = Math.max(1, Math.trunc(Number(o.pointsSpent) || Number(dr.cost?.amount) || 1));
    selectedItems.push({
      rider: dr,
      pointsSpent: pts,
      chosenDamageType: o.chosenDamageType || "",
      extraFlatAmount: Number(o.extraFlatAmount) || 0
    });
    const pool = String(dr.cost?.pointPool || dr.cost?.pool || "").trim().toLowerCase();
    const poolShort = pool === "force" ? "FP" : (pool === "tech" ? "TP" : (pool === "focus" ? "Focus" : ""));
    if (dr.cost && poolShort) {
      spendSummaryItems.push((dr.name || "Rider") + " (" + pts + " " + poolShort + ")");
    } else if (dr.cost?.amount > 0) {
      spendSummaryItems.push((dr.name || "Rider") + " (" + dr.cost.amount + ")");
    } else {
      spendSummaryItems.push(dr.name || "Rider");
    }
  }
  const baseHit = String(opts.baseHitFormula || "").trim();
  const baseCrit = String(opts.baseCritFormula || "").trim();
  const hasCalc = typeof computeSelectedDamageRiderModifiers === "function" && typeof formatDamageRiderAdjustedDamage === "function";
  let hitMods = null;
  let critMods = null;
  let adjustedHitFormula = baseHit;
  let adjustedCritFormula = baseCrit;
  if (hasCalc && selectedItems.length > 0) {
    hitMods = computeSelectedDamageRiderModifiers(profile, session, selectedItems, {
      isCrit: false,
      primaryDamageType
    });
    critMods = computeSelectedDamageRiderModifiers(profile, session, selectedItems, {
      isCrit: true,
      primaryDamageType
    });
    const _withPrimaryType = (f) => {
      const s = String(f || "").trim();
      if (!s || !primaryDamageType) return s;
      return /[a-z]{3,}$/i.test(s) ? s : (s + " " + primaryDamageType);
    };
    if (baseHit) adjustedHitFormula = formatDamageRiderAdjustedDamage(_withPrimaryType(baseHit), hitMods);
    else if (hitMods.components?.length) adjustedHitFormula = formatDamageRiderAdjustedDamage("", hitMods);
    if (baseCrit) adjustedCritFormula = formatDamageRiderAdjustedDamage(_withPrimaryType(baseCrit), critMods);
    else if (critMods.components?.length) adjustedCritFormula = formatDamageRiderAdjustedDamage("", critMods);
  }
  return {
    selectedKeys: prunedSel,
    selectedItems,
    hitMods,
    critMods,
    adjustedHitFormula,
    adjustedCritFormula,
    spendSummaryItems
  };
}

function _gmDetRenderDamageRiderSection(eligibleDrs, profile, session, state, opts = {}) {
  const list = Array.isArray(eligibleDrs) ? eligibleDrs : [];
  if (!list.length) return null;
  const onRefresh = typeof opts.onRefresh === "function" ? opts.onRefresh : (() => {});
  const id = String(opts.id || "gmModalDamageRiders");
  const optsMap = state.damageRiderOptionsByKey || (state.damageRiderOptionsByKey = {});
  const selSet = new Set(Array.isArray(state.selectedDamageRiderKeys) ? state.selectedDamageRiderKeys : []);

  const getVarInfo = (dr) => {
    const cost = dr?.cost && typeof dr.cost === "object" ? dr.cost : null;
    const pool = String(cost?.pointPool || cost?.pool || "").trim().toLowerCase();
    if (pool !== "force" && pool !== "tech" && pool !== "focus") return null;
    const minC = Math.max(1, Math.trunc(Number(cost?.amount) || 1));
    const rawMax = cost?.maxAmount;
    const interpMax = (typeof rawMax === "string" && rawMax.trim())
      ? Number(interpolateRuleTokens(rawMax, profile || null, session || null))
      : Number(rawMax);
    const maxFromCost = (Number.isFinite(interpMax) && interpMax > minC) ? Math.trunc(interpMax) : minC;
    const isVar = Boolean(cost?.variable || maxFromCost > minC || dr?.damage?.scaling?.mode === "perPointSpent");
    if (!isVar) return null;
    const remRaw = dr?.remaining;
    const remNum = (remRaw !== null && remRaw !== undefined && Number.isFinite(Number(remRaw)))
      ? Math.max(0, Math.trunc(Number(remRaw)))
      : maxFromCost;
    const maxC = Math.max(minC, Math.min(maxFromCost, remNum > 0 ? remNum : maxFromCost));
    const poolShort = pool === "force" ? "FP" : (pool === "tech" ? "TP" : "Focus");
    return { pool, minC, maxC, poolShort };
  };

  const kids = [
    _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Triggered on Damage")
  ];

  const btns = list.map(dr => {
    const rKey = String(dr.canonicalKey || dr.id || dr.name || "").trim();
    const isAct = selSet.has(rKey);
    const isDisabled = Boolean(dr.available === false && !isAct);
    const cost = dr.cost && typeof dr.cost === "object" ? dr.cost : null;
    const pool = String(cost?.pointPool || cost?.pool || "").trim().toLowerCase();
    const poolShort = pool === "force" ? "FP" : (pool === "tech" ? "TP" : (pool === "focus" ? "Focus" : ""));
    const costTag = (cost && cost.amount > 0 && poolShort)
      ? (" · " + cost.amount + " " + poolShort)
      : (cost && cost.amount > 0 ? (" · " + cost.amount + " " + (cost.amount === 1 ? "use" : "uses")) : "");
    const cadenceTag = dr.cadence === "oncePerTurn"
      ? " [1/turn]"
      : (dr.cadence === "oncePerRound" ? " [1/round]" : "");
    const dmgLabel = (dr.damage && typeof dr.damage === "object")
      ? (dr.damage.formula ? (" · " + dr.damage.formula) : (dr.damage.diceCount && dr.damage.dieSize ? (" · " + dr.damage.diceCount + "d" + dr.damage.dieSize) : ""))
      : "";
    const stateTxt = isDisabled ? (dr.disabledReason || "Unavailable") : (isAct ? "Included" : "Include");

    const b = _gmDetEl("button", {
      type: "button",
      className: "gmGuidedChoiceChip gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
      disabled: isDisabled,
      "aria-pressed": String(isAct),
      "data-gm-damage-rider": rKey,
      "data-gm-rider-included": String(isAct)
    }, [
      _gmDetEl("span", { className: "gmRiderToggleLabel" }, (dr.title || dr.name || "Damage Rider") + cadenceTag + dmgLabel + costTag),
      _gmDetEl("span", { className: "gmRiderToggleState" + (isAct ? " is-included" : "") }, stateTxt)
    ]);
    b.addEventListener("click", () => {
      if (b.disabled) return;
      const next = new Set(Array.isArray(state.selectedDamageRiderKeys) ? state.selectedDamageRiderKeys : []);
      if (next.has(rKey)) next.delete(rKey);
      else next.add(rKey);
      state.selectedDamageRiderKeys = Array.from(next);
      state.useManualAmount = false;
      onRefresh();
    });
    return b;
  });

  kids.push(_gmDetEl("div", { className: "gmGuidedChoiceRow", role: "group", "aria-label": "Triggered on damage riders" }, btns));

  for (const dr of list) {
    const rKey = String(dr.canonicalKey || dr.id || dr.name || "").trim();
    if (!selSet.has(rKey)) continue;
    const o = optsMap[rKey] || (optsMap[rKey] = {
      pointsSpent: Math.max(1, Math.trunc(Number(dr.cost?.amount) || 1)),
      chosenDamageType: Array.isArray(dr.damageTypeChoices) && dr.damageTypeChoices.length ? dr.damageTypeChoices[0] : "",
      extraFlatAmount: 0
    });
    const varInfo = getVarInfo(dr);
    if (varInfo && varInfo.maxC >= varInfo.minC && dr.available !== false) {
      const curAmt = Math.max(varInfo.minC, Math.min(varInfo.maxC, Math.trunc(Number(o.pointsSpent) || varInfo.minC)));
      o.pointsSpent = curAmt;
      const decBtn = _gmDetEl("button", {
        type: "button",
        className: "gmModalTriggerCostStepBtn",
        "aria-label": "Decrease " + (dr.name || "Rider") + " spend",
        disabled: curAmt <= varInfo.minC
      }, "\u2212");
      decBtn.addEventListener("click", () => {
        o.pointsSpent = Math.max(varInfo.minC, curAmt - 1);
        state.useManualAmount = false;
        onRefresh();
      });
      const incBtn = _gmDetEl("button", {
        type: "button",
        className: "gmModalTriggerCostStepBtn",
        "aria-label": "Increase " + (dr.name || "Rider") + " spend",
        disabled: curAmt >= varInfo.maxC
      }, "+");
      incBtn.addEventListener("click", () => {
        o.pointsSpent = Math.min(varInfo.maxC, curAmt + 1);
        state.useManualAmount = false;
        onRefresh();
      });
      kids.push(_gmDetEl("span", {
        className: "gmModalTriggerVarCost",
        "data-gm-damage-rider-spend-key": rKey,
        "data-gm-trigger-spend-amt": String(curAmt)
      }, [decBtn, _gmDetEl("span", { className: "gmModalTriggerVarCostVal" }, curAmt + " " + varInfo.poolShort), incBtn]));
    }
    if (Array.isArray(dr.damageTypeChoices) && dr.damageTypeChoices.length > 1) {
      const curType = o.chosenDamageType || dr.damageTypeChoices[0];
      o.chosenDamageType = curType;
      const typeBtns = dr.damageTypeChoices.map(dt => {
        const dtStr = String(dt || "").trim();
        const dtAct = dtStr.toLowerCase() === String(curType || "").trim().toLowerCase();
        const tb = _gmDetEl("button", {
          type: "button",
          className: "gmGuidedChoiceChip" + (dtAct ? " is-active" : ""),
          "aria-pressed": String(dtAct),
          "data-gm-damage-rider-type-choice": rKey + ":" + dtStr
        }, dtStr.charAt(0).toUpperCase() + dtStr.slice(1));
        tb.addEventListener("click", () => {
          o.chosenDamageType = dtStr;
          state.useManualAmount = false;
          onRefresh();
        });
        return tb;
      });
      kids.push(_gmDetEl("div", { className: "gmGuidedChoiceRow", role: "group", "aria-label": (dr.name || "Rider") + " damage type" }, typeBtns));
    }
  }

  return _gmDetEl("div", {
    id,
    className: "gmModalPostRiders",
    "data-gm-damage-riders": "true"
  }, kids);
}

function openGmActionResolutionModal(actorId, actionSpec = {}, opts = {}) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !actorId) return null;
  const st = _gmDetCreateTargetPickerState(enc, actorId, actionSpec, opts);

  // Pass 7.17z.9b: Structured Multiattack branch auto-select (1 mode) or branch picker (>= 2 modes)
  const actorCmb = (Array.isArray(enc.combatants) ? enc.combatants : []).find(c => c && c.id === actorId) || null;
  const maState = (!(opts.readiedRelease || opts.skipTurnSlotSpend) && actorCmb && typeof resolveGmMultiattackState === "function")
    ? resolveGmMultiattackState(actorCmb)
    : null;
  const isMaEntry = Boolean(
    actionSpec?.isMultiattack ||
    opts.openBranchPicker ||
    (maState && maState.hasMultiattack && maState.actionName &&
      String(actionSpec?.name || "").trim().toLowerCase() === String(maState.actionName).trim().toLowerCase())
  );
  if (maState && maState.hasStructuredSpec && (isMaEntry || maState.activeMode)) {
    st.multiattackContext = true;
    if (opts.openBranchPicker && maState.modes.length >= 2) {
      st.multiattackBranchPickerOpen = true;
    } else if (isMaEntry) {
      if (maState.activeMode) {
        const nextStep = _gmDetFindNextMultiattackStep(maState.quotas);
        if (nextStep) {
          const subs = _gmDetResolveMultiattackStepActions(actorCmb, nextStep);
          if (subs.length) _gmDetSwitchModalToMultiattackSubAction(st, enc, subs[0], nextStep.key);
        }
      } else if (maState.modes.length === 1 && typeof selectGmMultiattackBranch === "function") {
        const selRes = selectGmMultiattackBranch(actorId, maState.modes[0].id, { encounterId: enc.id });
        if (selRes && selRes.ok) {
          const freshEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || enc;
          const freshActor = (Array.isArray(freshEnc.combatants) ? freshEnc.combatants : []).find(c => c && c.id === actorId) || actorCmb;
          const freshMa = resolveGmMultiattackState(freshActor);
          const firstStep = _gmDetFindNextMultiattackStep(freshMa.quotas);
          if (firstStep) {
            const subs = _gmDetResolveMultiattackStepActions(freshActor, firstStep);
            if (subs.length) _gmDetSwitchModalToMultiattackSubAction(st, freshEnc, subs[0], firstStep.key);
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
      } else if (maState.modes.length >= 2) {
        st.multiattackBranchPickerOpen = true;
      }
    } else if (maState.activeMode) {
      const cand = _gmDetBuildMultiattackCandidate(actionSpec, actionSpec?.name, actionSpec?.zone, Boolean(actionSpec?.delivery === "attack" || actionSpec?.isWeapon));
      const matched = maState.quotas.find(q => q.remaining > 0 && typeof matchGmMultiattackStep === "function" && matchGmMultiattackStep(q, cand))
        || maState.quotas.find(q => typeof matchGmMultiattackStep === "function" && matchGmMultiattackStep(q, cand));
      if (matched) st.activeMultiattackStepKey = matched.key;
    }
  } else if (maState && maState.hasMultiattack && !maState.hasStructuredSpec && isMaEntry) {
    const flatSubs = _gmDetResolveMultiattackStepActions(actorCmb, {
      category: "anyAttack",
      count: Math.max(2, Number(maState.attackCount) || 2)
    });
    st.multiattackContext = true;
    if (flatSubs.length) {
      _gmDetSwitchModalToMultiattackSubAction(st, enc, flatSubs[0], "flat-multiattack");
      st.flatMultiattackSubActions = flatSubs;
    }
  }

  _gmDetailUi.targetPanel = st;
  if (!_gmDetailUi._undoSubBound && typeof subscribeGmState === "function") {
    _gmDetailUi._undoSubBound = true;
    subscribeGmState((payload) => {
      const reason = typeof payload === "string" ? payload : payload?.reason;
      const encId = typeof payload === "object" && payload ? payload.encounterId : null;
      if (reason !== "undo") return;
      if (_gmDetailUi._suppressUndoReset) return;
      const curPanel = _gmDetailUi.targetPanel;
      if (!curPanel) return;
      if (encId && curPanel.encounterId && curPanel.encounterId !== encId) return;
      curPanel.step1AcBonusById = {};
      if (curPanel.isFollowUpAttack) {
        _gmDetClearFollowUpState(curPanel);
        curPanel.activeStep = "";
      }
      if (curPanel.lastOutcome) {
        curPanel.lastOutcome = null;
        curPanel.committedConsumableBonuses = null;
        curPanel.activeStep = "";
      }
      if (typeof document !== "undefined") {
        const dlgEl = document.getElementById("gmActionResolutionModal");
        if (dlgEl && dlgEl.open && typeof renderGmActionResolutionModal === "function") {
          renderGmActionResolutionModal();
        }
      }
    });
  }
  if (opts.render !== false) {
    if (typeof renderGmActionResolutionModal === "function") {
      renderGmActionResolutionModal(enc);
    } else if (typeof renderGmWorkspace === "function") {
      renderGmWorkspace();
    }
  }
  return st;
}

function closeGmActionResolutionModal(opts = {}) {
  const closingPanel = _gmDetailUi.targetPanel || null;
  const prevTrigger = closingPanel?.triggerEl || null;
  if (closingPanel && closingPanel.isFollowUpAttack && closingPanel.followUpCommittedTx && !closingPanel.lastOutcome) {
    if (typeof undoGmEncounter === "function") {
      _gmDetailUi._suppressUndoReset = true;
      try {
        undoGmEncounter(closingPanel.encounterId || null);
      } finally {
        _gmDetailUi._suppressUndoReset = false;
      }
    }
    _gmDetClearFollowUpState(closingPanel);
    if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
    else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  }
  if (closingPanel && Array.isArray(closingPanel.stepTxLedger) && closingPanel.stepTxLedger.length > 0 && !closingPanel.lastOutcome) {
    if (typeof undoGmEncounter === "function") {
      _gmDetailUi._suppressUndoReset = true;
      try {
        while (closingPanel.stepTxLedger.length > 0) {
          const popped = closingPanel.stepTxLedger.pop();
          if (popped && Array.isArray(popped.riderKeys) && Array.isArray(closingPanel.committedPreContestKeys)) {
            const drop = new Set(popped.riderKeys);
            closingPanel.committedPreContestKeys = closingPanel.committedPreContestKeys.filter(k => !drop.has(k));
          }
          undoGmEncounter(closingPanel.encounterId || null);
        }
      } finally {
        _gmDetailUi._suppressUndoReset = false;
      }
    } else {
      closingPanel.stepTxLedger = [];
    }
    if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
    else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  }
  _gmDetailUi.targetPanel = null;
  if (typeof document !== "undefined") {
    const dlg = document.getElementById("gmActionResolutionModal");
    if (dlg && dlg.open && typeof dlg.close === "function") {
      try { dlg.close(); } catch {}
    }
    if (opts.restoreFocus !== false && prevTrigger) {
              restoreDialogFocus(prevTrigger);
    }
  }
  if (opts.render === true) {
    if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
    else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
  }
}

function getGmActionResolutionModalState() {
  return _gmDetailUi.targetPanel ? Object.assign({}, _gmDetailUi.targetPanel) : null;
}

function openGmActionTargetPanel(actorId, actionSpec = {}, opts = {}) {
  return openGmActionResolutionModal(actorId, actionSpec, opts);
}

function closeGmActionTargetPanel(opts = {}) {
  return closeGmActionResolutionModal(opts);
}

function getGmActionTargetPanelState() {
  return getGmActionResolutionModalState();
}

function _gmFormatTargetDefenseTags(defenses, damageType) {
  const tags = [];
  if (!defenses) return tags;
  const dt = String(damageType || "").trim().toLowerCase();
  const pushTag = (label, tone) => tags.push({ label, tone });
  const normList = arr => {
    const out = [];
    const seen = new Set();
    for (const x of (Array.isArray(arr) ? arr : [])) {
      const raw = typeof x === "string"
        ? x
        : (x && typeof x === "object" ? (x.damageType || x.type || x.label || x.name || "") : "");
      const clean = String(raw || "").trim();
      if (!clean) continue;
      const k = clean.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(clean);
      }
    }
    return out;
  };

  const imm = normList(defenses.immunities);
  if (imm.length) {
    const match = dt && imm.some(x => x.toLowerCase().includes(dt));
    pushTag("Imm: " + imm.join(", "), match ? "immunity is-matched" : "immunity");
  }
  const res = normList(defenses.resistances);
  if (res.length) {
    const match = dt && res.some(x => x.toLowerCase().includes(dt));
    pushTag("Res: " + res.join(", "), match ? "resistance is-matched" : "resistance");
  }
  const vuln = normList(defenses.vulnerabilities);
  if (vuln.length) {
    const match = dt && vuln.some(x => x.toLowerCase().includes(dt));
    pushTag("Vuln: " + vuln.join(", "), match ? "vulnerability is-matched" : "vulnerability");
  }
  if (Array.isArray(defenses.damageReductions) && defenses.damageReductions.length) {
    const drLabels = defenses.damageReductions.map(d => {
      const rawAmt = d.amount !== undefined ? d.amount : "";
      const amt = /^pb$/i.test(String(rawAmt).trim()) ? "Proficiency Bonus" : rawAmt;
      const types = Array.isArray(d.damageTypes) && d.damageTypes.length ? (" " + d.damageTypes.join("/")) : "";
      return "DR " + amt + types;
    });
    pushTag(drLabels.join(", "), "dr");
  }
  return tags;
}

function _gmResolveActorContext(encounter, combatantId) {
  if (!encounter || !combatantId || !Array.isArray(encounter.combatants)) return { combatant: null, profile: null, session: null };
  const combatant = encounter.combatants.find(c => c && c.id === combatantId) || null;
  if (!combatant) return { combatant: null, profile: null, session: null };
  if (typeof buildGmActorEvalContext === "function") {
    const ctx = buildGmActorEvalContext(combatant, encounter);
    if (ctx) return { combatant, profile: ctx.profile || null, session: ctx.session || null };
  }
  return { combatant, profile: combatant.profile || null, session: combatant.session || null };
}

function _gmSummarizeActorSpend(actorSpend) {
  if (!actorSpend || typeof actorSpend !== "object") return [];
  const items = [];
  if (actorSpend.turnSlot) {
    const slotLabel = actorSpend.turnSlot === "bonus" ? "Bonus Action"
      : (actorSpend.turnSlot === "reaction" ? "Reaction"
      : (actorSpend.turnSlot === "action" ? "Action"
      : (actorSpend.turnSlot === "attack" ? "Attack" : String(actorSpend.turnSlot))));
    items.push({ label: "Turn slot", detail: slotLabel });
  }
  if (Number(actorSpend.legendaryCost) > 0) {
    items.push({ label: "Legendary Action", detail: "−" + Math.trunc(Number(actorSpend.legendaryCost)) });
  }
  if (Number(actorSpend.forcePoints) > 0) {
    items.push({ label: "Force points", detail: "−" + Math.trunc(Number(actorSpend.forcePoints)) });
  }
  if (Number(actorSpend.techPoints) > 0) {
    items.push({ label: "Tech points", detail: "−" + Math.trunc(Number(actorSpend.techPoints)) });
  }
  if (Number(actorSpend.superiorityDice) > 0) {
    items.push({ label: "Superiority dice", detail: "−" + Math.trunc(Number(actorSpend.superiorityDice)) });
  }
  if (Number(actorSpend.hitDice) > 0) {
    items.push({ label: "Hit dice", detail: "−" + Math.trunc(Number(actorSpend.hitDice)) });
  }
  if (actorSpend.rechargeKey) items.push({ label: "Recharge", detail: "Marked spent" });
  if (actorSpend.resourceId) items.push({ label: "Resource", detail: "−1 use" });
  if (actorSpend.spendInspiration) items.push({ label: "Inspiration", detail: "Spent (Advantage)" });
  if (actorSpend.useHelpAdvantage) items.push({ label: "Help", detail: "Used (Advantage)" });
  if (actorSpend.weaponAmmoSpend && Number(actorSpend.weaponAmmoSpend.amount) > 0) {
    const amt = Math.trunc(Number(actorSpend.weaponAmmoSpend.amount));
    items.push({ label: "Ammunition", detail: "−" + amt + " shot" + (amt === 1 ? "" : "s") });
  }
  if (actorSpend.inventoryAmmoSpend && Number(actorSpend.inventoryAmmoSpend.amount) > 0) {
    items.push({ label: actorSpend.inventoryAmmoSpend.ammoName || "Ammunition", detail: "−" + Math.trunc(Number(actorSpend.inventoryAmmoSpend.amount)) });
  }
  if (Array.isArray(actorSpend.resources)) {
    for (const r of actorSpend.resources) {
      if (!r || !r.poolId || !(Number(r.amount) > 0)) continue;
      items.push({ label: String(r.poolId) === "focus" ? "Focus points" : String(r.poolId), detail: "−" + Math.trunc(Number(r.amount)) });
    }
  }
  if (actorSpend.acted) items.push({ label: "Status", detail: "Marked acted" });
  return items;
}

function _gmCollectStructuredSaveRiders(actionSpec, liveSpec) {
  const out = [];
  const pushRider = (timing, raw) => {
    if (!raw || typeof raw !== "object") return;
    const normTiming = String(timing || raw.timing || "onFailedSave").trim().toLowerCase() === "onsave" ? "onSave" : "onFailedSave";
    const entry = { timing: normTiming };
    if (raw.condition) entry.condition = String(raw.condition);
    if (Array.isArray(raw.conditions) && raw.conditions.length) entry.conditions = raw.conditions.map(c => typeof c === "string" ? c : c?.name).filter(Boolean);
    if (raw.speedPenalty) entry.speedPenalty = raw.speedPenalty;
    if (raw.secondaryTarget) entry.secondaryTarget = raw.secondaryTarget;
    if (raw.note || raw.summary) entry.note = String(raw.note || raw.summary);
    if (entry.condition || (entry.conditions && entry.conditions.length) || entry.speedPenalty || entry.secondaryTarget || entry.note) {
      out.push(entry);
    }
  };
  if (Array.isArray(liveSpec?.riders)) {
    for (const r of liveSpec.riders) pushRider(r?.timing, r);
  }
  if (liveSpec?.onFailure) pushRider("onFailedSave", liveSpec.onFailure);
  if (liveSpec?.onSave) pushRider("onSave", liveSpec.onSave);
  if (Array.isArray(actionSpec?.conditions)) {
    for (const c of actionSpec.conditions) {
      const cName = typeof c === "string" ? c : c?.name;
      if (!cName) continue;
      const onFailOnly = typeof c === "object" && c && c.onFailOnly === false ? false : true;
      pushRider("onFailedSave", { condition: String(cName) });
      if (!onFailOnly) pushRider("onSave", { condition: String(cName) });
    }
  }
  return out;
}

function _gmBuildSaveResolutionMeta(state, encounter, actionSpec = {}, liveGuided = null, actorSpend = null) {
  const liveSpec = liveGuided?.spec || state?.actionSpec || {};
  const roll = liveGuided?.step2?.roll || null;
  const rawSaveAb = actionSpec?.saveAbility || liveSpec?.saveAbility || "";
  const fullSaveAb = rawSaveAb ? (_normalizeCastingAbilityName(rawSaveAb) || String(rawSaveAb)) : "";
  const saveDcRaw = actionSpec?.saveDc ?? liveSpec?.saveDc ?? null;
  const saveDcVal = (saveDcRaw !== null && saveDcRaw !== undefined && Number.isFinite(Number(saveDcRaw)))
    ? Math.trunc(Number(saveDcRaw))
    : null;
  const halfOnSuccess = Boolean(actionSpec?.saveForHalf ?? liveSpec?.saveForHalf ?? (String(actionSpec?.saveEffect || liveSpec?.saveEffect || "").toLowerCase() === "half"));
  const saveEffect = halfOnSuccess ? "half" : "none";
  const dmgType = String(actionSpec?.damage?.damageType || liveSpec?.damageType || state?.damageType || "").trim();
  const baseNotation = String(roll?.hitFormula || actionSpec?.damage?.notation || liveSpec?.damageNotation || "").trim();
  const dmgComponents = Array.isArray(roll?.damageComponents) ? roll.damageComponents.slice() : null;

  let onHitSave = null;
  if (liveSpec?.isWeaponAttackPower && liveSpec?.onHitSave && liveSpec.onHitSave.ability) {
    const ohs = liveSpec.onHitSave;
    const ohsAb = _normalizeCastingAbilityName(ohs.ability) || String(ohs.ability);
    const ohsDc = (ohs.dc !== null && ohs.dc !== undefined && Number.isFinite(Number(ohs.dc)))
      ? Math.trunc(Number(ohs.dc))
      : null;
    const ohsHalf = Boolean(ohs.halfOnSuccess || String(ohs.saveEffect || "").toLowerCase() === "half");
    const ohsRiders = [];
    if (ohs.condition) ohsRiders.push({ timing: "onFailedSave", condition: String(ohs.condition) });
    if (ohs.note) ohsRiders.push({ timing: "onFailedSave", note: String(ohs.note) });
    if (Array.isArray(ohs.riders)) {
      for (const r of ohs.riders) {
        if (!r || typeof r !== "object") continue;
        ohsRiders.push({
          timing: String(r.timing || "").toLowerCase() === "onsave" ? "onSave" : "onFailedSave",
          condition: r.condition ? String(r.condition) : undefined,
          speedPenalty: r.speedPenalty,
          secondaryTarget: r.secondaryTarget,
          note: (r.note || r.summary) ? String(r.note || r.summary) : undefined
        });
      }
    }
    onHitSave = {
      ability: ohsAb,
      dc: ohsDc,
      saveEffect: ohsHalf ? "half" : "none",
      halfOnSuccess: ohsHalf,
      damageNotation: String(ohs.extraDamage || ohs.damage || "").trim(),
      riders: ohsRiders
    };
  }

  const isSaveAction = Boolean(fullSaveAb);
  const isOnHitSave = Boolean(onHitSave);
  if (!isSaveAction && !isOnHitSave) return null;

  return {
    isSaveAction,
    isOnHitSave,
    ability: fullSaveAb,
    dc: saveDcVal,
    saveEffect,
    halfOnSuccess,
    damageNotation: baseNotation,
    damageType: dmgType,
    damageComponents: dmgComponents,
    riders: _gmCollectStructuredSaveRiders(actionSpec, liveSpec),
    onHitSave,
    perTargetOnHitSaveOutcomes: (state?.perTargetOnHitSaveOutcomes && typeof state.perTargetOnHitSaveOutcomes === "object")
      ? Object.assign({}, state.perTargetOnHitSaveOutcomes)
      : {},
    featureName: String(actionSpec?.name || liveSpec?.name || "Action").trim(),
    actorId: String(state?.actorId || "").trim(),
    actorSpendSummary: _gmSummarizeActorSpend(actorSpend)
  };
}

function _gmRenderSaveResolutionModelSection(resModel, opts = {}) {
  if (!resModel || typeof resModel !== "object") return null;
  const heading = String(opts.heading || "Save Resolution").trim();
  const encounterId = opts.encounterId || null;
  const actorId = opts.actorId || "";
  const isSaved = resModel.outcome === "success";
  const sec = _gmDetEl("section", {
    className: "weaponRiderSection",
    "aria-label": heading,
    "data-gm-save-res-section": "true"
  });

  const headGroup = _gmDetEl("div", { className: "weaponRiderGroup" });
  headGroup.appendChild(_gmDetEl("div", { className: "weaponRiderSubhead" }, heading));

  const outcomeBadge = _gmDetEl("span", {
    className: "weaponResultValue" + (isSaved ? " is-miss" : ""),
    "data-gm-save-res-outcome": resModel.outcome
  }, resModel.outcomeLabel);
  const summaryParts = [];
  if (resModel.sections.saveMath) {
    const dcTxt = resModel.saveMath.effectiveDc !== null ? ("DC " + resModel.saveMath.effectiveDc) : "";
    const abTxt = resModel.ability ? (resModel.ability + " saving throw") : "Saving throw";
    const totalTxt = resModel.saveMath.displayTotal
      ? resModel.saveMath.displayTotal
      : (resModel.saveMath.baseTotal !== null ? formatToHitDisplay(resModel.saveMath.baseTotal, resModel.saveMath.baseBonusDice) : "");
    const mathBits = [dcTxt, abTxt, totalTxt ? ("target " + totalTxt) : "", resModel.saveMath.needLabel || ""].filter(Boolean);
    if (mathBits.length) summaryParts.push(mathBits.join(" · "));
  }
  const headRow = _gmDetEl("div", { className: "weaponRiderHead" }, [
    outcomeBadge,
    summaryParts.length ? _gmDetEl("span", { className: "gmTargetStatBadge" }, summaryParts.join(" · ")) : null
  ]);
  headGroup.appendChild(headRow);

  if (resModel.sections.damage && resModel.damage.hasDamage) {
    const dmgZero = resModel.damage.multiplier === 0;
    const grouped = (Array.isArray(resModel.damage.components) && resModel.damage.components.length)
      ? formatGroupedDamageNotation(resModel.damage.components)
      : "";
    const baseDmgStr = resModel.damage.effectiveNotation || grouped || resModel.damage.notation || "";
    const dmgDisplay = dmgZero
      ? "No damage"
      : (resModel.damage.multiplier === 0.5 && baseDmgStr && !/^(half|½)/i.test(baseDmgStr.trim())
        ? ("Half of " + baseDmgStr)
        : (baseDmgStr || "Damage"));
    headGroup.appendChild(_gmDetEl("div", {
      className: "weaponRiderSummary weaponResultValue" + (dmgZero ? " is-miss" : ""),
      "data-gm-save-res-damage": String(resModel.damage.multiplier)
    }, "Damage: " + dmgDisplay));
  }
  sec.appendChild(headGroup);

  const riderLines = [
    ...resModel.riders.conditions.map(c => "Condition: " + c),
    ...resModel.riders.speedPenalties.map(sp => "Speed penalty: " + (typeof sp === "string" ? sp : (sp.label || sp.summary || String(sp)))),
    ...resModel.riders.secondaryTargets.map(stItem => "Secondary target: " + (typeof stItem === "string" ? stItem : (stItem.label || stItem.summary || String(stItem)))),
    ...resModel.riders.notes
  ];
  if (riderLines.length) {
    const rGrp = _gmDetEl("div", { className: "weaponRiderGroup", "data-gm-save-res-riders": "true" }, [
      _gmDetEl("div", { className: "weaponRiderSubhead" }, "Save Effects"),
      ...riderLines.map(line => _gmDetEl("p", { className: "weaponRiderSummary" }, line))
    ]);
    sec.appendChild(rGrp);
  }

  const grants = (resModel.grants && Array.isArray(resModel.grants.all) ? resModel.grants.all : [])
    .filter(g => g && (g.name || g.featureName || g.title));
  if (grants.length) {
    const listEl = _gmDetEl("div", { className: "weaponRiderList" });
    for (const g of grants) {
      const gTitle = g.name || g.featureName || g.title || "Grant";
      const gSummary = g.summary || g.note || "";
      const tBtn = _gmDetEl("button", {
        type: "button",
        className: "ruleLink weaponRiderTitle"
      }, gTitle);
      tBtn.addEventListener("click", () => {
        // Re-fetch live actor on click so rule links always reflect current state
        const liveEnc = (encounterId && typeof getGmEncounterById === "function")
          ? getGmEncounterById(encounterId)
          : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
        const curActor = _gmResolveActorContext(liveEnc, actorId);
        const src = g.source || { kind: "feature", name: gTitle };
        if (openRuleElement(src, { profile: curActor.profile, session: curActor.session })) return;
        showInfo(gTitle, [["Context", "Save outcome grant"]], gSummary);
      });
      listEl.appendChild(_gmDetEl("div", { className: "weaponRiderRow" }, [
        _gmDetEl("div", { className: "weaponRiderMain" }, [
          _gmDetEl("div", { className: "weaponRiderHead" }, [tBtn]),
          gSummary ? _gmDetEl("div", { className: "weaponRiderSummary" }, gSummary) : null
        ])
      ]));
    }
    sec.appendChild(_gmDetEl("div", {
      className: "weaponRiderGroup",
      "data-rider-group": "applicableGrants"
    }, [
      _gmDetEl("div", { className: "weaponRiderSubhead" }, "Applicable Grants"),
      listEl
    ]));
  }

  if (Array.isArray(resModel.stateChanges) && resModel.stateChanges.length) {
    sec.appendChild(_gmDetEl("div", {
      className: "weaponRiderGroup",
      "data-save-state-changes": "true"
    }, [
      _gmDetEl("div", { className: "weaponRiderSubhead" }, "State Changes"),
      ...resModel.stateChanges.map(sc => _gmDetEl("p", { className: "weaponRiderSummary" },
        sc.detail ? (sc.label + ": " + sc.detail) : sc.label))
    ]));
  }

  return sec;
}

function renderGmTargetResolutionOutcome(result, opts = {}) {
  if (!result || !result.ok) return null;
  const encounterId = opts.encounterId || null;
  const onMutate = typeof opts.onMutate === "function" ? opts.onMutate : null;
  const inCastDialog = Boolean(opts.inCastDialog);
  const saveMeta = result.saveResolutionMeta || opts.saveResolutionMeta || null;
  const liveEnc = (encounterId && typeof getGmEncounterById === "function")
    ? getGmEncounterById(encounterId)
    : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);

  const summaryBits = [];
  for (const tr of (result.targetResults || [])) {
    if (tr.skipped) {
      summaryBits.push(tr.combatantName + ": Missed / No effect");
      continue;
    }
    const parts = [];
    if (tr.damage) {
      const appliedDmg = tr.damage.mitigation && Number.isFinite(Number(tr.damage.mitigation.finalAmount))
        ? Math.max(0, Math.trunc(Number(tr.damage.mitigation.finalAmount)))
        : Math.max(0, Math.trunc(Number(tr.damage.damageInput) || 0));
      const mitText = tr.damage.mitigation?.note
        || (tr.damage.mitigation?.label && tr.damage.mitigation.label !== "Normal" ? tr.damage.mitigation.label : "");
      const mit = mitText ? (" (" + mitText + ")") : "";
      parts.push("−" + appliedDmg + " dmg" + mit + " → " + tr.hp + "/" + tr.maxHp + " HP");
      if (tr.reactionSpend && tr.reactionSpend.reactionName) {
        parts.push("Reaction: " + tr.reactionSpend.reactionName);
      }
      if (tr.damage.mitigation?.reflected) {
        parts.push("Reflected!");
      }
      if (tr.defeated) parts.push("Defeated");
    }
    if (tr.heal && tr.heal.healed > 0) {
      parts.push("+" + tr.heal.healed + " HP → " + tr.hp + "/" + tr.maxHp);
    }
    if (tr.tempHpGain && tr.tempHpGain.tempHp > tr.tempHpGain.prevTempHp) {
      parts.push("Temp HP " + tr.tempHpGain.tempHp);
    }
    if (Array.isArray(tr.conditions) && tr.conditions.length) {
      parts.push("+" + tr.conditions.map(c => c.condition?.name || "").filter(Boolean).join(", "));
    }
    if (parts.length) summaryBits.push(tr.combatantName + ": " + parts.join(" · "));
  }
  if (!summaryBits.length && result.effectResult?.appliedToIds?.length) {
    summaryBits.push("Linked " + result.effectResult.effectName + " to " + result.effectResult.appliedToIds.length + " target(s).");
  }
  const crbReceipt = result.consumedConsumableBonuses || null;
  if (crbReceipt && Array.isArray(crbReceipt.consumed) && crbReceipt.consumed.length) {
    const names = crbReceipt.consumed.map(it => (it.label || it.effectName || "Bonus") + (it.bonusDisplay ? (" (" + it.bonusDisplay + ")") : ""));
    const concEnded = Array.isArray(crbReceipt.endedConcentration) && crbReceipt.endedConcentration.length > 0;
    summaryBits.push("Consumed: " + names.join(", ") + (concEnded ? " · Concentration ended" : ""));
  }

  const children = [];
  const headRow = _gmDetEl("div", { className: "gmTargetOutcomeHead" }, [
    _gmDetEl("strong", { className: "gmTargetOutcomeTitle" }, "Resolved: " + (result.actionName || "Action")),
    !inCastDialog && typeof undoGmEncounter === "function" ? (() => {
      const uBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetUndoBtn",
        "data-gm-target-undo": "true"
      }, "Undo");
      uBtn.addEventListener("click", () => {
        undoGmEncounter(encounterId);
        if (_gmDetailUi.targetPanel) {
          _gmDetailUi.targetPanel.lastOutcome = null;
          _gmDetailUi.targetPanel.step1AcBonusById = {};
        }
        if (onMutate) onMutate();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Undid " + (result.actionName || "action") + ".");
        }
      });
      return uBtn;
    })() : null
  ]);
  children.push(headRow);

  const hasSaveResBreakdown = Boolean(saveMeta && (saveMeta.isSaveAction || saveMeta.isOnHitSave) && Array.isArray(result.targetResults) && result.targetResults.length);
  if (summaryBits.length && !hasSaveResBreakdown) {
    const ul = _gmDetEl("ul", { className: "gmTargetOutcomeList" },
      summaryBits.map(line => _gmDetEl("li", null, line))
    );
    children.push(ul);
  }

  // M8p.34g: Post-save Resolve Result parity sections via buildSaveResolutionResultModel()
  if (hasSaveResBreakdown) {
    const srcCtx = _gmResolveActorContext(liveEnc, saveMeta.actorId || result.actorId || "");
    const targetList = Array.isArray(result.targetResults) ? result.targetResults : [];
    for (let tIdx = 0; tIdx < targetList.length; tIdx++) {
      const tr = targetList[tIdx];
      if (!tr) continue;
      const defCtx = _gmResolveActorContext(liveEnc, tr.combatantId);
      const stateChanges = [];
      if (tr.damage) {
        const appliedDmg = tr.damage.mitigation && Number.isFinite(Number(tr.damage.mitigation.finalAmount))
          ? Math.max(0, Math.trunc(Number(tr.damage.mitigation.finalAmount)))
          : Math.max(0, Math.trunc(Number(tr.damage.damageInput) || 0));
        stateChanges.push({
          label: "HP",
          detail: tr.damage.prevHp + " → " + tr.hp + "/" + tr.maxHp + " (−" + appliedDmg + ")"
        });
        if (Number(tr.damage.tempAbsorbed) > 0) {
          stateChanges.push({ label: "Temp HP absorbed", detail: String(Math.trunc(Number(tr.damage.tempAbsorbed))) });
        }
        if (tr.reactionSpend && tr.reactionSpend.reactionName) {
          stateChanges.push({ label: "Reaction", detail: tr.reactionSpend.reactionName });
        }
        if (tr.defeated) stateChanges.push({ label: "Status", detail: "Defeated" });
      }
      if (Array.isArray(tr.conditions) && tr.conditions.length) {
        const cNames = tr.conditions.map(c => c.condition?.name || "").filter(Boolean);
        if (cNames.length) stateChanges.push({ label: "Conditions", detail: "+" + cNames.join(", ") });
      }
      if (tIdx === 0 && Array.isArray(saveMeta.actorSpendSummary) && saveMeta.actorSpendSummary.length) {
        for (const sp of saveMeta.actorSpendSummary) stateChanges.push(sp);
      }

      if (saveMeta.isSaveAction) {
        const normOut = (tr.outcome === "save-half" || tr.outcome === "save-none" || tr.outcome === "save-pass" || tr.outcome === "saved" || tr.outcome === "success")
          ? "success"
          : "fail";
        const dmgSpec = (saveMeta.damageNotation || (Array.isArray(saveMeta.damageComponents) && saveMeta.damageComponents.length))
          ? {
              notation: saveMeta.damageNotation || "",
              components: saveMeta.damageComponents || undefined,
              amount: tr.damage ? Number(tr.damage.damageInput) : undefined,
              saveEffect: saveMeta.saveEffect,
              halfOnSuccess: saveMeta.halfOnSuccess
            }
          : (tr.damage ? { amount: Number(tr.damage.damageInput), saveEffect: saveMeta.saveEffect, halfOnSuccess: saveMeta.halfOnSuccess } : undefined);
        const resModel = buildSaveResolutionResultModel(srcCtx.profile, srcCtx.session, {
          perspective: "source",
          outcome: normOut,
          ability: saveMeta.ability,
          dc: saveMeta.dc,
          saveEffect: saveMeta.saveEffect,
          halfOnSuccess: saveMeta.halfOnSuccess,
          damage: dmgSpec,
          riders: saveMeta.riders,
          targetProfile: defCtx.profile,
          targetSession: defCtx.session,
          targetName: tr.combatantName,
          featureName: saveMeta.featureName,
          stateChanges
        });
        const secEl = _gmRenderSaveResolutionModelSection(resModel, {
          heading: tr.combatantName + " · " + (saveMeta.ability ? (saveMeta.ability + " Save") : "Save Resolution"),
          encounterId,
          actorId: saveMeta.actorId || result.actorId || ""
        });
        if (secEl) children.push(secEl);
      } else if (saveMeta.isOnHitSave && saveMeta.onHitSave && !tr.skipped) {
        const ohs = saveMeta.onHitSave;
        const rawOhsOut = String(saveMeta.perTargetOnHitSaveOutcomes?.[tr.combatantId] || "failed").trim().toLowerCase();
        const ohsNormOut = (rawOhsOut === "succeeded" || rawOhsOut === "saved" || rawOhsOut === "success") ? "success" : "fail";
        const ohsModel = buildSaveResolutionResultModel(srcCtx.profile, srcCtx.session, {
          perspective: "source",
          outcome: ohsNormOut,
          ability: ohs.ability,
          dc: ohs.dc,
          saveEffect: ohs.saveEffect,
          halfOnSuccess: ohs.halfOnSuccess,
          damage: ohs.damageNotation ? { notation: ohs.damageNotation, saveEffect: ohs.saveEffect, halfOnSuccess: ohs.halfOnSuccess } : undefined,
          riders: ohs.riders,
          targetProfile: defCtx.profile,
          targetSession: defCtx.session,
          targetName: tr.combatantName,
          featureName: saveMeta.featureName,
          stateChanges
        });
        const ohsEl = _gmRenderSaveResolutionModelSection(ohsModel, {
          heading: tr.combatantName + " · On-Hit " + ohs.ability + " Save",
          encounterId,
          actorId: saveMeta.actorId || result.actorId || ""
        });
        if (ohsEl) children.push(ohsEl);
      }
    }
  }

  // Inline Concentration Saves (Succeeded / Failed)
  const concChecks = Array.isArray(result.concentrationChecks) ? result.concentrationChecks : [];
  if (concChecks.length) {
    const concRows = concChecks.map(cc => {
      const row = _gmDetEl("div", {
        className: "gmTargetPromptRow is-conc",
        "data-gm-target-conc-check": cc.combatantId
      });
      const label = _gmDetEl("span", { className: "gmTargetPromptText" },
        cc.combatantName + " (" + cc.powerName + "): Constitution save DC " + cc.dc +
        (Number.isFinite(cc.conSave) ? (" (" + _gmDetSigned(cc.conSave) + ")") : "")
      );
      const passBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetPromptBtn is-pass",
        "data-gm-conc-pass": cc.combatantId
      }, "Succeeded");
      const failBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetPromptBtn is-fail",
        "data-gm-conc-fail": cc.combatantId
      }, "Fail (Break)");
      passBtn.addEventListener("click", () => {
        row.classList.add("is-resolved");
        row.replaceChildren(_gmDetEl("span", { className: "gmTargetPromptText" },
          cc.combatantName + " kept Concentration on " + cc.powerName + " (Succeeded DC " + cc.dc + ")."));
      });
      failBtn.addEventListener("click", () => {
        if (typeof breakGmConcentration === "function") {
          const res = breakGmConcentration(cc.combatantId, { encounterId, reason: "damage" });
          row.classList.add("is-resolved");
          row.replaceChildren(_gmDetEl("span", { className: "gmTargetPromptText" },
            res?.notice || (cc.combatantName + " lost Concentration on " + cc.powerName + ".")));
          if (onMutate) onMutate();
        }
      });
      row.append(label, _gmDetEl("div", { className: "gmTargetPromptActions" }, [passBtn, failBtn]));
      return row;
    });
    children.push(_gmDetEl("div", {
      className: "gmTargetPromptBox is-gold",
      "data-gm-target-conc-box": "true"
    }, [
      _gmDetEl("div", { className: "gmTargetPromptTitle" }, "Concentration Saves"),
      ...concRows
    ]));
  }

  // Inline zeroHpStopper Prompts (auto-triggered confirmation + prompt activate/decline)
  const autoStoppers = Array.isArray(result.triggeredStoppers) ? result.triggeredStoppers : [];
  const promptStoppers = Array.isArray(result.promptStoppers) ? result.promptStoppers : [];
  if (autoStoppers.length || promptStoppers.length) {
    const stopperRows = [];
    for (const st of autoStoppers) {
      stopperRows.push(_gmDetEl("div", {
        className: "gmTargetPromptRow is-resolved",
        "data-gm-stopper-auto": st.combatantId
      }, [
        _gmDetEl("span", { className: "gmTargetPromptText" },
          st.combatantName + ": " + (st.stopper?.name || "Drop-to-0 prevention") + " triggered automatically (stayed at 1 HP).")
      ]));
    }
    for (const ps of promptStoppers) {
      for (const sp of (ps.stoppers || [])) {
        const row = _gmDetEl("div", {
          className: "gmTargetPromptRow is-stopper",
          "data-gm-stopper-prompt": ps.combatantId
        });
        const txt = _gmDetEl("span", { className: "gmTargetPromptText" },
          ps.combatantName + " dropped to 0 HP · " + sp.name + (sp.note ? (" — " + sp.note) : ""));
        const actBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetPromptBtn is-pass",
          "data-gm-stopper-activate": ps.combatantId + "::" + sp.name
        }, "Activate (1 HP)");
        const decBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetPromptBtn",
          "data-gm-stopper-decline": ps.combatantId + "::" + sp.name
        }, "Decline");
        actBtn.addEventListener("click", () => {
          if (typeof activateGmZeroHpStopper === "function") {
            const actRes = activateGmZeroHpStopper(ps.combatantId, sp.name, { encounterId });
            row.classList.add("is-resolved");
            row.replaceChildren(_gmDetEl("span", { className: "gmTargetPromptText" },
              actRes?.ok
                ? (ps.combatantName + " activated " + sp.name + " and stayed at 1 HP.")
                : ("Could not activate " + sp.name + ".")));
            if (onMutate) onMutate();
          }
        });
        decBtn.addEventListener("click", () => {
          row.classList.add("is-resolved");
          row.replaceChildren(_gmDetEl("span", { className: "gmTargetPromptText" },
            ps.combatantName + " declined " + sp.name + " (remains at 0 HP)."));
        });
        row.append(txt, _gmDetEl("div", { className: "gmTargetPromptActions" }, [actBtn, decBtn]));
        stopperRows.push(row);
      }
    }
    children.push(_gmDetEl("div", {
      className: "gmTargetPromptBox is-gold",
      "data-gm-target-stopper-box": "true"
    }, [
      _gmDetEl("div", { className: "gmTargetPromptTitle" }, "Drop-to-0 HP Prevention"),
      ...stopperRows
    ]));
  }

  return _gmDetEl("div", {
    className: "gmTargetOutcomeCard",
    "data-gm-target-outcome-card": "true"
  }, children);
}

function _gmBuildActionSpecFromState(state, encounter = null) {
  const spec = state.actionSpec || {};
  const guided = encounter ? _gmDetBuildGuidedModel(state, encounter) : null;
  const effectiveMode = guided ? guided.step2.mode : state.mode;
  const isDmg = effectiveMode === "damage";
  const isHeal = effectiveMode === "heal";
  const isTemp = effectiveMode === "temp";
  const resolved = guided?.step2?.actionSpecForResolve || null;

  const dmgAmt = resolved
    ? Math.max(0, Math.trunc(Number(resolved.damageAmount) || 0))
    : Math.max(0, Math.trunc(Number(state.amount) || 0));
  const critBonus = resolved
    ? Math.max(0, Math.trunc(Number(resolved.critBonusAmount) || 0))
    : (Number.isFinite(Number(spec.critBonusAmount)) && Number(spec.critBonusAmount) > 0
      ? Math.trunc(Number(spec.critBonusAmount))
      : Math.max(0, Math.trunc(Number(state.amount) || 0)));
  const critAmt = resolved && resolved.critAmount !== null && resolved.critAmount !== undefined
    ? Math.max(0, Math.trunc(Number(resolved.critAmount) || 0))
    : null;
  const effectiveDmgType = resolved ? (resolved.damageType || "") : (state.damageType || "");
  const effectiveSaveAb = resolved ? (resolved.saveAbility || "") : (spec.saveAbility || "");
  const effectiveSaveDc = resolved ? (resolved.saveDc ?? null) : (spec.saveDc !== undefined && spec.saveDc !== null ? spec.saveDc : null);
  const effectiveSaveEffect = resolved ? (resolved.saveEffect || "none") : (spec.saveEffect || (effectiveSaveAb ? "half" : "none"));
  const effectiveSaveForHalf = resolved ? Boolean(resolved.saveForHalf) : Boolean(effectiveSaveAb && effectiveSaveEffect === "half");
  const effectiveAttackBonus = resolved ? (resolved.attackBonus ?? null) : (spec.attackBonus !== undefined && spec.attackBonus !== null ? spec.attackBonus : null);
  const healAmt = resolved ? Math.max(0, Math.trunc(Number(resolved.healAmount) || 0)) : Math.max(0, Math.trunc(Number(state.amount) || 0));
  const tempAmt = resolved ? Math.max(0, Math.trunc(Number(resolved.tempHpAmount) || 0)) : Math.max(0, Math.trunc(Number(state.amount) || 0));

  const actionSpec = {
    name: resolved?.name || spec.name || "Action",
    saveAbility: effectiveSaveAb,
    saveDc: effectiveSaveDc,
    saveEffect: effectiveSaveEffect,
    saveForHalf: effectiveSaveForHalf,
    saveSuccessDamage: Math.max(0, Number(resolved?.saveSuccessDamage ?? guided?.spec?.saveSuccessDamage) || 0),
    penetratingCoverReduction: Math.max(0, Number(resolved?.penetratingCoverReduction ?? guided?.spec?.penetratingCoverReduction) || 0),
    attackBonus: effectiveAttackBonus,
    damage: isDmg ? {
      amount: dmgAmt,
      critAmount: critAmt,
      critBonusAmount: critBonus,
      maxAmount: (resolved?.maxAmount ?? guided?.roll?.maxDamage ?? null),
      damageType: effectiveDmgType,
      isWeapon: Boolean(resolved ? resolved.isWeapon : spec.isWeapon),
      nonLethal: Boolean(state.nonLethal && (typeof isGmActionNonLethalEligible !== "function" || isGmActionNonLethalEligible(Object.assign({}, spec, state.actionInput || {}, resolved || {})))),
      isDisruptive: Boolean(resolved?.isDisruptive ?? guided?.spec?.isDisruptive ?? spec?.isDisruptive),
      mitigationMode: "auto",
      outcome: effectiveSaveAb ? "save-fail" : "full",
      saveForHalf: effectiveSaveForHalf,
      saveSuccessDamage: Math.max(0, Number(resolved?.saveSuccessDamage ?? guided?.spec?.saveSuccessDamage) || 0)
    } : null,
    healAmount: isHeal ? healAmt : 0,
    tempHpAmount: isTemp ? tempAmt : 0,
    conditions: (state.selectedConditions || []).map(cn => ({
      name: cn,
      onFailOnly: Boolean(effectiveSaveAb)
    })),
    delivery: resolved?.delivery || spec.delivery || "",
    attackRange: resolved?.attackRange || spec.attackRange || "",
    isPower: Boolean(resolved?.isPower || spec.isPower || spec.powerType || state.actionInput?.isPower || state.actionInput?.powerType),
    powerType: resolved?.powerType || spec.powerType || state.actionInput?.powerType || "",
    within5ft: state.within5ft !== undefined ? Boolean(state.within5ft) : undefined,
    within30ft: state.within30ft !== undefined ? Boolean(state.within30ft) : undefined,
    longRange: Boolean(state.longRange),
    rangedInMelee: Boolean(state.rangedInMelee),
    flanking: Boolean(state.flanking),
    spendInspiration: Boolean(state.spendInspiration),
    useHelpAdvantage: Boolean(state.useHelpAdvantage),
    nonLethal: Boolean(state.nonLethal),
    perTargetOutcomes: Object.assign({}, resolved?.perTargetOutcomes || state.perTargetOutcomes || {}),
    perTargetOnHitSaveOutcomes: (state.perTargetOnHitSaveOutcomes && typeof state.perTargetOnHitSaveOutcomes === "object" && Object.keys(state.perTargetOnHitSaveOutcomes).length)
      ? Object.assign({}, state.perTargetOnHitSaveOutcomes)
      : null,
    perTargetReactionMitigation: (state.perTargetReactionMitigation && typeof state.perTargetReactionMitigation === "object" && Object.keys(state.perTargetReactionMitigation).length)
      ? Object.assign({}, state.perTargetReactionMitigation)
      : null
  };
  return actionSpec;
}

function _gmDetOutcomeLabel(oKey, saveForHalf, opts = {}) {
  const saveSuccessDmg = Math.max(0, Math.trunc(Number(opts?.saveSuccessDamage) || 0));
  if (oKey === "hit" || oKey === "full") return "Hit";
  if (oKey === "crit") return "Critical Hit";
  if (oKey === "miss") return "Miss";
  if (oKey === "save-fail") return "Failed Save";
  if (oKey === "save-fail-nat1") return "Failed Save (1 on the d20)";
  if (oKey === "save-half") return "Saved (½)";
  if (oKey === "save-none") return saveSuccessDmg > 0 ? ("Saved (+" + saveSuccessDmg + " damage)") : "Saved (0)";
  if (oKey === "save-pass") return saveForHalf ? "Saved (½)" : (saveSuccessDmg > 0 ? ("Saved (+" + saveSuccessDmg + " damage)") : "Saved (0)");
  if (oKey === "half") return "Half";
  if (oKey === "none") return "No effect";
  return oKey;
}

function _gmDetFormatDamageTypeLabel(dt) {
  const clean = String(dt || "").trim();
  if (!clean) return "";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function _gmDetRenderStep2Choices(choices, roll, state, onRefresh) {
  const list = Array.isArray(choices) ? choices : [];
  if (!list.length) return [];
  const nodes = [];
  const supRemaining = Math.max(0, Number(roll?.superiorityDiceRemaining) || 0);
  const supMax = Math.max(0, Number(roll?.superiorityDiceMax) || 0);
  const supSelectedCost = Math.max(0, Number(roll?.superiorityDiceCost) || 0);
  const hasManeuvers = list.some(c => c && c.kind === "maneuver");
  const activeManeuverNotes = [];

  const choiceBtns = list.map(ch => {
    const isManeuver = ch.kind === "maneuver";
    const mCost = isManeuver ? Math.max(1, Number(ch.superiorityDiceCost) || 1) : 0;
    const exceedsSup = isManeuver && !ch.selected && (supSelectedCost + mCost > supRemaining);
    const btnAttrs = {
      type: "button",
      className: "gmGuidedChoiceChip" + (isManeuver ? " is-maneuver" : "") + (ch.selected ? " is-active" : ""),
      "aria-pressed": String(Boolean(ch.selected)),
      "data-gm-guided-choice": ch.id,
      "data-gm-guided-choice-kind": ch.kind
    };
    if (exceedsSup) {
      btnAttrs.disabled = true;
      btnAttrs["aria-label"] = ch.label + " (" + (supRemaining <= 0 ? "No Superiority Dice remaining" : ("Exceeds remaining Superiority Dice, " + Math.max(0, supRemaining - supSelectedCost) + " left")) + ")";
    }
    const btn = _gmDetEl("button", btnAttrs, ch.label);
    if (isManeuver && ch.selected) {
      const parts = [ch.maneuverName || ch.label];
      if (ch.save && ch.save.ability) {
        parts.push((ch.save.dc ? ("DC " + ch.save.dc + " ") : "") + ch.save.ability + " save");
      }
      if (ch.note) parts.push(ch.note);
      activeManeuverNotes.push(parts.join(" — "));
    }
    btn.addEventListener("click", () => {
      if (exceedsSup) return;
      const curIds = Array.isArray(state.selectedChoiceIds)
        ? state.selectedChoiceIds.slice()
        : (roll?.selectedChoiceIds ? roll.selectedChoiceIds.slice() : []);
      const set = new Set(curIds);
      if (ch.group) {
        for (const sibling of list) {
          if (sibling.group === ch.group) set.delete(sibling.id);
        }
        set.add(ch.id);
        if (ch.group === "upcast" && /^upcast:(\d+)$/.test(ch.id)) {
          state.castLevel = Number(ch.id.split(":")[1]);
        }
      } else {
        if (set.has(ch.id)) set.delete(ch.id);
        else set.add(ch.id);
      }
      state.selectedChoiceIds = Array.from(set);
      state.useManualAmount = false;
      if (typeof onRefresh === "function") onRefresh();
    });
    return btn;
  });

  if (hasManeuvers && supMax > 0) {
    const leftAfter = Math.max(0, supRemaining - supSelectedCost);
    nodes.push(_gmDetEl("div", { className: "gmGuidedManeuverMeta" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Superiority Dice"),
      _gmDetEl("span", {
        className: "gmTargetStatBadge is-gold",
        "data-gm-guided-sup-remaining": String(leftAfter)
      }, leftAfter + "/" + supMax + (supSelectedCost > 0 ? (" (−" + supSelectedCost + " on apply)") : " ready"))
    ]));
  }

  nodes.push(_gmDetEl("div", {
    className: "gmGuidedChoiceRow",
    role: "group",
    "aria-label": "Rule options and riders"
  }, choiceBtns));

  if (activeManeuverNotes.length) {
    nodes.push(_gmDetEl("div", {
      className: "gmGuidedSubNote",
      "data-gm-maneuver-note": "true"
    }, activeManeuverNotes.join(" · ")));
  }

  return nodes;
}

function _gmRenderTargetPickerWidget(state, encounter, hooks = {}) {
  const onRefresh = typeof hooks.onRefresh === "function" ? hooks.onRefresh : () => {};
  const guided = _gmDetBuildGuidedModel(state, encounter);
  const spec = guided?.spec || state.actionSpec || {};
  const roll = guided?.step2?.roll || null;
  const effectiveMode = guided ? guided.step2.mode : state.mode;
  const effectiveDamageType = guided ? (guided.step2.actionSpecForResolve?.damageType || "") : state.damageType;
  const isRuleBacked = Boolean(guided ? guided.isRuleBacked : state.isRuleBacked);
  state.isRuleBacked = isRuleBacked;
  state.mode = effectiveMode;
  state.damageType = effectiveDamageType;
  if (guided && !state.useManualAmount) {
    state.amount = Math.max(0, Math.trunc(Number(guided.step2.useAverageAmount) || 0));
  }

  const isPowerCast = Boolean(state.forCastDialog || state.actionInput?.kind === "power");
  const policy = (isPowerCast && state.actionInput?.power && typeof resolveGmCastUiPolicy === "function")
    ? resolveGmCastUiPolicy(state.actionInput.power, spec, {
        effectiveMode,
        manualModeOverride: state.manualModeOverride
      })
    : (state.castUiPolicy || null);
  const isSelfAmount = Boolean(policy && policy.surface === "selfAmount");
  const isFriendlyOnly = Boolean(policy && policy.surface === "friendlyTargets");
  const isTargetedPolicy = Boolean(policy && policy.surface === "targeted");
  const showTargetPicker = policy ? Boolean(policy.showTargetPicker) : true;
  const showAmountStep = policy ? Boolean(policy.showAmountStep) : (effectiveMode !== "condition");
  const showReadyReactions = policy ? Boolean(policy.showReadyReactions) : true;
  const showManualOverride = policy ? Boolean(policy.showManualOverride) : true;
  const excludeSelf = Boolean(policy && policy.excludeSelf);

  const defaults = guided?.step1?.defaultTargetSelection
    || (typeof getDefaultGmActionTargets === "function"
      ? getDefaultGmActionTargets(encounter, state.actorId, {
          disposition: effectiveMode === "heal" || effectiveMode === "temp" ? "friendly" : (spec.disposition || "hostile")
        })
      : { targetIds: [], autoSelected: false, reason: "", opposingIds: [], friendlyIds: [], candidateIds: [], squads: [] });

  const combatants = Array.isArray(encounter?.combatants) ? encounter.combatants : [];
  const eligible = combatants.filter(c => c && !c.staged && !c.defeated);
  const opposingSet = new Set(defaults.opposingIds || []);
  const friendlySet = new Set(defaults.friendlyIds || []);
  if (!friendlySet.size) {
    const actorObj = combatants.find(c => c && c.id === state.actorId) || null;
    if (actorObj) {
      const actorSide = String(actorObj.side || "").trim().toLowerCase();
      for (const c of eligible) {
        if (String(c.side || "").trim().toLowerCase() === actorSide) friendlySet.add(c.id);
      }
    }
  }

  let policyEligible = eligible;
  if (isSelfAmount) {
    state.selectedTargetIds = state.actorId ? [state.actorId] : [];
    state.autoSelectedReason = state.actorId ? "self" : "";
    policyEligible = eligible.filter(c => c.id === state.actorId);
  } else if (isFriendlyOnly) {
    policyEligible = eligible.filter(c => friendlySet.has(c.id) && (!excludeSelf || c.id !== state.actorId));
    const allowedIdSet = new Set(policyEligible.map(c => c.id));
    state.selectedTargetIds = (state.selectedTargetIds || []).filter(id => allowedIdSet.has(id));
  }

  const selectedSet = new Set(state.selectedTargetIds || []);
  const wantFriendlyFirst = isFriendlyOnly || effectiveMode === "heal" || effectiveMode === "temp" || spec.disposition === "friendly" || spec.disposition === "self";
  const orderedCandidates = policyEligible.slice().sort((a, b) => {
    const aOpp = opposingSet.has(a.id) ? 0 : 1;
    const bOpp = opposingSet.has(b.id) ? 0 : 1;
    if (aOpp !== bOpp) return wantFriendlyFirst ? (bOpp - aOpp) : (aOpp - bOpp);
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  const sections = [];

  // 1. Encounter Target Picker (Smart 1-vs-1 default + Select squad + Multi-select)
  if (showTargetPicker) {
    const allowedIdSet = new Set(policyEligible.map(c => c.id));
    const quickTargetBtns = [];
    for (const sq of (defaults.squads || [])) {
      if (isFriendlyOnly && (!sq.activeMemberIds.length || !sq.activeMemberIds.every(id => allowedIdSet.has(id)))) continue;
      const allIn = sq.activeMemberIds.length > 0 && sq.activeMemberIds.every(id => selectedSet.has(id));
      const sqBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (allIn ? " is-active" : ""),
        "aria-pressed": String(allIn),
        "data-gm-target-squad": sq.squadId
      }, (allIn ? "Squad selected: " : "Select squad: ") + sq.name + " (" + sq.activeMemberIds.length + ")");
      sqBtn.addEventListener("click", () => {
        if (allIn) {
          const drop = new Set(sq.activeMemberIds);
          state.selectedTargetIds = state.selectedTargetIds.filter(id => !drop.has(id));
        } else {
          const next = new Set(state.selectedTargetIds);
          for (const id of sq.activeMemberIds) next.add(id);
          state.selectedTargetIds = [...next];
        }
        state.autoSelectedReason = "";
        onRefresh();
      });
      quickTargetBtns.push(sqBtn);
    }
    if (!isFriendlyOnly && (defaults.opposingIds || []).length > 1) {
      const allOppIn = defaults.opposingIds.every(id => selectedSet.has(id));
      const oppBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (allOppIn ? " is-active" : ""),
        "aria-pressed": String(allOppIn),
        "data-gm-target-all-opposing": "true"
      }, "All opposing (" + defaults.opposingIds.length + ")");
      oppBtn.addEventListener("click", () => {
        state.selectedTargetIds = allOppIn ? [] : defaults.opposingIds.slice();
        state.autoSelectedReason = "";
        onRefresh();
      });
      quickTargetBtns.push(oppBtn);
    }
    if (state.selectedTargetIds.length > 0) {
      const clrBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn",
        "data-gm-target-clear": "true"
      }, "Clear (" + state.selectedTargetIds.length + ")");
      clrBtn.addEventListener("click", () => {
        state.selectedTargetIds = [];
        state.autoSelectedReason = "";
        onRefresh();
      });
      quickTargetBtns.push(clrBtn);
    }

    const buildTargetChip = (c, sideKey) => {
      const isSelected = selectedSet.has(c.id);
      const liveAc = typeof resolveGmCombatantLiveAc === "function" ? resolveGmCombatantLiveAc(c).value : (typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(c) : (c.ac ?? 10));
      const liveHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(c) : (Number(c.hp) || 0);
      const liveMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 0);
      const attrs = {
        type: "button",
        className: "gmTargetPickChip" + (sideKey ? (" is-" + sideKey) : "") + (isSelected ? " is-selected" : ""),
        "aria-pressed": String(isSelected),
        "data-gm-target-chip": c.id,
        "data-gm-target-side": sideKey || "other"
      };
      const chip = _gmDetEl("button", attrs, [
        _gmDetEl("span", { className: "gmTargetPickName" }, c.name),
        _gmDetEl("span", { className: "gmTargetPickMeta" }, "AC " + liveAc + " · " + liveHp + "/" + liveMaxHp)
      ]);
      chip.addEventListener("click", () => {
        if (isSelected) {
          state.selectedTargetIds = state.selectedTargetIds.filter(id => id !== c.id);
        } else {
          state.selectedTargetIds = [...state.selectedTargetIds, c.id];
        }
        state.autoSelectedReason = "";
        onRefresh();
      });
      return chip;
    };

    const targetHeaderChildren = [
      _gmDetEl("span", { className: "gmTargetFieldLabel" },
        (isFriendlyOnly ? "Friendly targets (" : "Targets (") + state.selectedTargetIds.length + " selected)")
    ];
    if (state.autoSelectedReason === "sole-opponent") {
      targetHeaderChildren.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Auto-selected sole opponent"));
    } else if (state.autoSelectedReason === "sole-friendly") {
      targetHeaderChildren.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Auto-selected sole ally"));
    } else if (state.autoSelectedReason === "self") {
      targetHeaderChildren.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Self"));
    }

    let chipContainerEl = null;
    if (isTargetedPolicy && orderedCandidates.length) {
      const opposingCandidates = orderedCandidates.filter(c => opposingSet.has(c.id));
      const allyCandidates = orderedCandidates.filter(c => !opposingSet.has(c.id));
      const anyAllySelected = allyCandidates.some(c => selectedSet.has(c.id));
      const showAlliesExpanded = Boolean(anyAllySelected || state.showAlliesTargets || opposingCandidates.length === 0);
      const groups = [];
      if (opposingCandidates.length) {
        groups.push(_gmDetEl("div", {
          className: "gmTargetGroup is-opposing",
          "data-gm-target-group": "opposing"
        }, [
          _gmDetEl("div", { className: "gmTargetGroupHead" }, [
            _gmDetEl("span", { className: "gmTargetGroupLabel" }, "Opposing (" + opposingCandidates.length + ")")
          ]),
          _gmDetEl("div", { className: "gmTargetChipGrid", role: "group", "aria-label": "Opposing targets" },
            opposingCandidates.map(c => buildTargetChip(c, "opposing")))
        ]));
      }
      if (allyCandidates.length) {
        const toggleBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetGroupToggle",
          "aria-expanded": String(showAlliesExpanded),
          "data-gm-target-allies-toggle": "true"
        }, "Allies / Self (" + allyCandidates.length + ") " + (showAlliesExpanded ? "▾" : "▸"));
        toggleBtn.addEventListener("click", () => {
          state.showAlliesTargets = !showAlliesExpanded;
          onRefresh();
        });
        groups.push(_gmDetEl("div", {
          className: "gmTargetGroup is-allies" + (showAlliesExpanded ? " is-expanded" : " is-collapsed"),
          "data-gm-target-group": "allies"
        }, [
          _gmDetEl("div", { className: "gmTargetGroupHead" }, [toggleBtn]),
          showAlliesExpanded
            ? _gmDetEl("div", { className: "gmTargetChipGrid", role: "group", "aria-label": "Allies and self targets" },
                allyCandidates.map(c => buildTargetChip(c, "ally")))
            : null
        ]));
      }
      const depGroup = _gmDetBuildFieldObjectsTargetGroup(encounter, state, { onRefresh });
      if (depGroup) groups.push(depGroup);
      chipContainerEl = _gmDetEl("div", { className: "gmTargetGroupsWrap" }, groups);
    } else if (orderedCandidates.length) {
      chipContainerEl = _gmDetEl("div", {
        className: "gmTargetChipGrid",
        role: "group",
        "aria-label": isFriendlyOnly ? "Friendly targets" : "Encounter targets"
      }, orderedCandidates.map(c => buildTargetChip(c, isFriendlyOnly ? "ally" : "")));
    } else {
      chipContainerEl = _gmDetEl("p", { className: "muted gmTargetEmptyMsg" },
        isFriendlyOnly ? "No eligible friendly targets available." : "No active combatants available to target.");
    }

    sections.push(_gmDetEl("div", { className: "gmTargetPickerSection" }, [
      _gmDetEl("div", { className: "gmTargetSubHead" }, targetHeaderChildren),
      quickTargetBtns.length ? _gmDetEl("div", { className: "gmTargetQuickRow" }, quickTargetBtns) : null,
      chipContainerEl
    ]));
  }

  // Shared preview container (rendered inside Step 1 for guided flow, or directly for ad-hoc manual flow)
  const previewContainer = _gmDetEl("div", {
    className: "gmTargetPreviewList",
    "data-gm-target-preview-list": "true"
  });

  let useAvgBtnRef = null;

  const renderPreviewList = () => {
    previewContainer.replaceChildren();
    if (!state.selectedTargetIds.length) {
      previewContainer.appendChild(_gmDetEl("p", { className: "muted gmTargetEmptyMsg" },
        "Select 1 or more targets above to preview live AC, Save modifier, and Damage Mitigation."));
      return;
    }

    const liveGuided = _gmDetBuildGuidedModel(state, encounter);
    const preview = liveGuided?.step2?.preview
      || (typeof previewGmActionOnTargetsPure === "function"
        ? previewGmActionOnTargetsPure(encounter, state.actorId, state.selectedTargetIds, _gmBuildActionSpecFromState(state, encounter))
        : null);
    if (!preview || !preview.targets || !preview.targets.length) return;

    const step1ById = new Map();
    for (const s1t of (liveGuided?.step1?.targets || [])) {
      step1ById.set(s1t.combatantId, s1t);
    }

    const curMode = liveGuided ? liveGuided.step2.mode : state.mode;
    const curDmgType = liveGuided ? (liveGuided.step2.actionSpecForResolve?.damageType || "") : state.damageType;
    const isSaveStep = liveGuided ? liveGuided.step1.kind === "save" : Boolean(spec.saveAbility);
    const isAttackStep = liveGuided ? liveGuided.step1.kind === "attack" : Boolean(spec.attackBonus !== null && spec.attackBonus !== undefined);
    const saveForHalf = Boolean(liveGuided?.step2?.roll?.saveForHalf ?? spec.saveForHalf ?? isSaveStep);

    const outcomeOpts = liveGuided && isRuleBacked
      ? (isAttackStep
          ? (liveGuided.step2.roll.canCrit ? ["hit", "crit", "miss"] : ["hit", "miss"])
          : (isSaveStep ? ["save-fail", "save-pass"] : []))
      : (isSaveStep
          ? ["save-fail", "save-pass", "none"]
          : (curMode === "damage" ? ["full", "crit", "half", "miss"] : []));

    if (useAvgBtnRef && liveGuided) {
      const avgVal = liveGuided.step2.useAverageAmount;
      useAvgBtnRef.textContent = "Use average (" + avgVal + ")";
      const isAvgActive = !state.useManualAmount || Number(state.amount) === avgVal;
      useAvgBtnRef.classList.toggle("is-active", isAvgActive);
      useAvgBtnRef.setAttribute("aria-pressed", String(isAvgActive));
    }

    for (const t of preview.targets) {
      const s1t = step1ById.get(t.combatantId) || null;
      const statBadges = [
        _gmDetEl("span", {
          className: "gmTargetStatBadge" + (t.ac?.delta ? " is-adjusted" : ""),
          "data-gm-preview-ac": String(t.acValue)
        }, "AC " + t.acValue),
        _gmDetEl("span", {
          className: "gmTargetStatBadge",
          "data-gm-preview-hp": t.hp + "/" + t.maxHp
        }, "HP " + t.hp + "/" + t.maxHp + (t.tempHp > 0 ? (" +" + t.tempHp) : ""))
      ];
      if (t.save) {
        const saveText = t.save.ability + " " + t.save.signed + (t.save.badgeText ? (" [" + t.save.badgeText + "]") : "");
        statBadges.push(_gmDetEl("span", {
          className: "gmTargetStatBadge is-save",
          "data-gm-preview-save": t.save.ability + ":" + t.save.signed
        }, saveText));
      }
      if (t.concentration) {
        statBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Conc: " + t.concentration));
      }

      const quickCheckEl = s1t && s1t.quickCheckLabel
        ? _gmDetEl("div", {
            className: "gmGuidedQuickCheck",
            "data-gm-guided-check": t.combatantId
          }, s1t.quickCheckLabel)
        : null;

      const defTags = _gmFormatTargetDefenseTags(t.defenses, curDmgType);
      const defRow = defTags.length
        ? _gmDetEl("div", { className: "gmTargetDefRow" },
            defTags.map(dt => _gmDetEl("span", { className: "gmTargetDefTag is-" + dt.tone }, dt.label)))
        : null;

      let outcomeRow = null;
      if (outcomeOpts.length > 0 && (curMode === "damage" || isSaveStep || isAttackStep)) {
        const defaultOut = isSaveStep ? "save-fail" : (isAttackStep && isRuleBacked ? "hit" : "full");
        const curOutcome = s1t?.outcome || t.outcome || defaultOut;
        outcomeRow = _gmDetEl("div", {
          className: "gmTargetOutcomeBtns",
          role: "group",
          "aria-label": "Outcome for " + t.combatantName
        }, outcomeOpts.map(oKey => {
          const active = curOutcome === oKey || (oKey === "hit" && curOutcome === "full");
          const isCritBtn = oKey === "crit";
          const ob = _gmDetEl("button", {
            type: "button",
            className: "gmTargetOutcomeBtn" + (active ? " is-active" : "") + (isCritBtn && active ? " is-crit" : ""),
            "aria-pressed": String(active),
            "data-gm-target-outcome": t.combatantId + "::" + oKey
          }, _gmDetOutcomeLabel(oKey, saveForHalf));
          ob.addEventListener("click", () => {
            state.perTargetOutcomes[t.combatantId] = oKey;
            onRefresh();
          });
          return ob;
        }));
      }

      const impactBits = [];
      if (t.damage) {
        if (t.damage.skipped) {
          impactBits.push("Miss / No damage");
        } else {
          const mitNote = t.damage.mitigation?.note ? (" (" + t.damage.mitigation.note + ")") : "";
          impactBits.push(t.damage.finalAmount + " dmg" + mitNote + " → " + t.damage.projectedHp + "/" + t.maxHp + " HP");
          if (t.damage.readyAutoStopper) {
            impactBits.push("Auto-stopper: " + t.damage.readyAutoStopper.name + " (1 HP)");
          } else if (t.damage.wouldDropToZero) {
            impactBits.push(t.damage.readyPromptStoppers?.length
              ? ("0 HP · Prompt: " + t.damage.readyPromptStoppers.map(s => s.name).join(", "))
              : "Drops to 0 HP");
          }
          if (t.damage.concentrationCheckDc !== null) {
            impactBits.push("Conc DC " + t.damage.concentrationCheckDc);
          }
        }
      }
      if (t.heal) {
        impactBits.push("+" + t.heal.actualHeal + " HP" + (t.heal.weakenedHalved ? " (Weakened ½)" : "") + " → " + t.heal.projectedHp + "/" + t.maxHp);
      }
      if (t.tempHpGain) {
        impactBits.push("Temp HP → " + t.tempHpGain.projectedTempHp);
      }
      for (const cp of (t.conditions || [])) {
        if (cp.skipped) continue;
        impactBits.push(cp.immuneWarning ? (cp.name + " (Immune!)") : ("+" + cp.name));
      }

      // Pass 7.17q — Step 1 Ready Target Defensive/Interrupt Reactions Strip
      const rxInfo = !showReadyReactions
        ? null
        : (s1t?.readyReactions
          || (typeof resolveGmTargetReadyReactions === "function"
            ? resolveGmTargetReadyReactions(encounter, t.combatantId, { spec })
            : null));
      let reactionStripEl = null;
      if (rxInfo && rxInfo.canReact && Array.isArray(rxInfo.reactions) && rxInfo.reactions.length > 0) {
        const expMap = state.expandedReactions || (state.expandedReactions = {});
        const isExpanded = Boolean(expMap[t.combatantId]);
        const maxVisible = isExpanded ? rxInfo.reactions.length : 4;
        const visibleRx = rxInfo.reactions.slice(0, maxVisible);
        const targetCombatant = (encounter.combatants || []).find(c => c && c.id === t.combatantId) || null;
        const targetEvalCtx = targetCombatant && typeof buildGmActorEvalContext === "function"
          ? buildGmActorEvalContext(targetCombatant)
          : null;

        const rxPills = visibleRx.map(rx => {
          const inspectLabel = rx.name + (rx.acBonus > 0 ? (" (+" + rx.acBonus + " AC)") : "");
          const inspectBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetReactionInspectBtn",
            "data-gm-inspect-target-reaction": t.combatantId + "::" + rx.id
          }, inspectLabel);
          inspectBtn.addEventListener("click", () => {
            let opened = false;
            if (rx.source && rx.kind !== "statblockReaction") {
              try {
                opened = Boolean(openRuleElement(rx.source, {
                  profile: targetEvalCtx?.profile || null,
                  session: targetEvalCtx?.session || null,
                  trigger: inspectBtn
                }));
              } catch {
                opened = false;
              }
            }
            if (!opened) {
              const facts = [
                ["Combatant", t.combatantName],
                ["Timing", rx.costLabel || "Reaction"]
              ];
              if (rx.summary) facts.push(["Effect", rx.summary]);
              showInfo(rx.name, facts, rx.rulesText || rx.summary || "Reaction capability.", { trigger: inspectBtn });
            }
          });

          const useAttrs = {
            type: "button",
            className: "gmTargetReactionUseBtn",
            "data-gm-use-target-reaction": t.combatantId + "::" + rx.id
          };
          if (rx.canAfford === false) {
            useAttrs.disabled = true;
            useAttrs["aria-label"] = "Use " + rx.name + " (" + (rx.affordReason || "Insufficient resources") + ")";
          }
          const useBtn = _gmDetEl("button", useAttrs, "Use");
          useBtn.addEventListener("click", () => {
            if (rx.canAfford === false || typeof spendGmTargetReaction !== "function") return;
            const res = spendGmTargetReaction(t.combatantId, rx.id, { encounterId: encounter.id });
            if (res && res.ok) {
              if (typeof _syncHostTopBarAndFeedback === "function") {
                const acBit = res.effectResult && res.liveAc ? (" (AC " + res.liveAc.value + ")") : "";
                _syncHostTopBarAndFeedback(t.combatantName + " used " + rx.name + acBit + ".");
              }
              onRefresh();
            }
          });

          const pillChildren = [inspectBtn];
          if (rx.costLabel && rx.costLabel !== "Reaction") {
            pillChildren.push(_gmDetEl("span", { className: "gmTargetReactionCost" }, rx.costLabel.replace(/^Reaction\s*·\s*/, "")));
          }
          pillChildren.push(useBtn);

          return _gmDetEl("span", {
            className: "gmTargetReactionPill" + (rx.canAfford === false ? " is-unaffordable" : ""),
            "data-gm-target-reaction-pill": rx.id
          }, pillChildren);
        });

        if (rxInfo.reactions.length > 4) {
          const moreBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetLinkBtn",
            "data-gm-target-reactions-toggle": t.combatantId
          }, isExpanded ? "Show fewer" : ("Show all (" + rxInfo.reactions.length + ")"));
          moreBtn.addEventListener("click", () => {
            expMap[t.combatantId] = !isExpanded;
            renderPreviewList();
          });
          rxPills.push(moreBtn);
        }

        reactionStripEl = _gmDetEl("div", {
          className: "gmTargetReactionStrip",
          "data-gm-target-reaction-strip": t.combatantId
        }, [
          _gmDetEl("span", { className: "gmTargetReactionLabel" }, "Ready reactions:"),
          _gmDetEl("div", { className: "gmTargetReactionList" }, rxPills)
        ]);
      } else if (rxInfo && !rxInfo.canReact) {
        reactionStripEl = _gmDetEl("div", {
          className: "gmTargetReactionStrip is-spent",
          "data-gm-target-reaction-strip": t.combatantId
        }, [
          _gmDetEl("span", {
            className: "gmTargetReactionStatusTag",
            "data-gm-target-reaction-status": rxInfo.reactionUsed ? "used" : "blocked"
          }, rxInfo.reactionUsed ? "Reaction used" : "Reaction blocked")
        ]);
      }

      let onHitSaveRow = null;
      if (spec.isWeaponAttackPower && spec.onHitSave && spec.onHitSave.ability) {
        const defaultOutWap = isAttackStep && isRuleBacked ? "hit" : "full";
        const curOutWap = s1t?.outcome || t.outcome || defaultOutWap;
        const isHittingWap = curOutWap !== "miss" && curOutWap !== "none";
        if (isHittingWap) {
          const fullSaveAb = _normalizeCastingAbilityName(spec.onHitSave.ability) || spec.onHitSave.ability;
          const dcLabel = spec.onHitSave.dc != null ? ("DC " + spec.onHitSave.dc + " ") : "";
          const curSaveState = String(state.perTargetOnHitSaveOutcomes?.[t.combatantId] || "failed").trim().toLowerCase();
          const isSucceeded = curSaveState === "succeeded";
          const mkSaveBtn = (val, lbl, active) => {
            const sb = _gmDetEl("button", {
              type: "button",
              className: "gmTargetOutcomeBtn" + (active ? " is-active" : ""),
              "aria-pressed": String(active),
              "data-gm-wap-onhit-save-btn": t.combatantId + "::" + val
            }, lbl);
            sb.addEventListener("click", () => {
              if (!state.perTargetOnHitSaveOutcomes || typeof state.perTargetOnHitSaveOutcomes !== "object") {
                state.perTargetOnHitSaveOutcomes = {};
              }
              state.perTargetOnHitSaveOutcomes[t.combatantId] = val;
              onRefresh();
            });
            return sb;
          };
          onHitSaveRow = _gmDetEl("div", {
            className: "gmTargetOutcomeBtns",
            role: "group",
            "aria-label": "On-hit saving throw for " + t.combatantName,
            "data-gm-wap-onhit-save": t.combatantId
          }, [
            _gmDetEl("span", { className: "gmTargetFieldLabel" }, "On-hit " + dcLabel + fullSaveAb + " save"),
            mkSaveBtn("failed", "Failed", !isSucceeded),
            mkSaveBtn("succeeded", "Succeeded", isSucceeded)
          ]);
        }
      }

      const card = _gmDetEl("div", {
        className: "gmTargetPreviewCard",
        "data-gm-preview-target": t.combatantId
      }, [
        _gmDetEl("div", { className: "gmTargetPreviewHead" }, [
          _gmDetEl("strong", { className: "gmTargetPreviewName" }, t.combatantName),
          _gmDetEl("div", { className: "gmTargetStatRow" }, statBadges)
        ]),
        quickCheckEl,
        defRow,
        reactionStripEl,
        outcomeRow,
        onHitSaveRow,
        impactBits.length
          ? _gmDetEl("div", { className: "gmTargetProjectedLine" }, impactBits.join(" · "))
          : null
      ]);
      previewContainer.appendChild(card);
    }
  };

  // Helper to build Amount Input + Steppers + Optional Use Average CTA
  const buildAmountRow = (showUseAverage) => {
    const amtLabel = effectiveMode === "heal" ? "Healing" : (effectiveMode === "temp" ? "Temp HP" : "Rolled");
    const amtInput = _gmDetEl("input", {
      type: "number",
      className: "gmTargetAmtInput",
      min: "0",
      step: "1",
      value: String(state.amount || 0),
      "aria-label": (effectiveMode === "heal" ? "Healing" : (effectiveMode === "temp" ? "Temp HP" : "Damage")) + " amount",
      "data-gm-target-amount-input": "true"
    });
    amtInput.addEventListener("input", () => {
      const v = Math.max(0, Math.trunc(Number(amtInput.value) || 0));
      state.amount = v;
      state.useManualAmount = true;
      if (typeof hooks.onPreviewOnly === "function") hooks.onPreviewOnly();
      else renderPreviewList();
    });

    const stepDefs = [
      [-5, "−5"],
      [-1, "−1"],
      [1, "+1"],
      [5, "+5"]
    ];
    const stepBtns = stepDefs.map(([delta, lbl]) => {
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmTargetStepBtn",
        "data-gm-target-step": String(delta)
      }, lbl);
      b.addEventListener("click", () => {
        state.amount = Math.max(0, (Number(state.amount) || 0) + delta);
        state.useManualAmount = true;
        onRefresh();
      });
      return b;
    });

    const rowChildren = [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, amtLabel),
      amtInput,
      _gmDetEl("div", { className: "gmTargetStepperGroup" }, stepBtns)
    ];

    if (showUseAverage && guided) {
      const avgVal = guided.step2.useAverageAmount;
      const isAvgActive = !state.useManualAmount || Number(state.amount) === avgVal;
      const avgBtn = _gmDetEl("button", {
        type: "button",
        className: "gmGuidedUseAvgBtn" + (isAvgActive ? " is-active" : ""),
        "aria-pressed": String(isAvgActive),
        "data-gm-guided-use-avg": "true"
      }, "Use average (" + avgVal + ")");
      avgBtn.addEventListener("click", () => {
        state.useManualAmount = false;
        state.amount = avgVal;
        onRefresh();
      });
      useAvgBtnRef = avgBtn;
      rowChildren.push(avgBtn);
    }

    return _gmDetEl("div", { className: "gmTargetAmtRow" }, rowChildren);
  };

  // 2. Guided 2-Step Flow (for rule-backed actions, weapons, statblock actions, and powers)
  const step2ChoicesList = (guided && roll && Array.isArray(roll.availableChoices)) ? roll.availableChoices : [];
  const step2ChoiceEls = (isSelfAmount || isRuleBacked) && step2ChoicesList.length
    ? _gmDetRenderStep2Choices(step2ChoicesList, roll, state, onRefresh)
    : [];
  if (isSelfAmount) {
    const selfTitle = effectiveMode === "heal" ? "Roll Self Healing" : "Roll Self Temp HP";
    const selfChildren = [
      _gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, selfTitle)
      ])
    ];
    if (guided && roll) {
      const activeFormula = effectiveMode === "heal"
        ? (roll.healFormula || (roll.healAverage > 0 ? String(roll.healAverage) : ""))
        : (roll.tempHpFormula || (roll.tempHpAverage > 0 ? String(roll.tempHpAverage) : ""));
      if (activeFormula) {
        selfChildren.push(_gmDetEl("div", { className: "gmGuidedDiceCard" }, [
          _gmDetEl("div", { className: "gmGuidedDiceRow" }, [
            _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Dice to roll"),
            _gmDetEl("strong", {
              className: "gmGuidedDiceFormula",
              "data-gm-guided-dice-formula": "true"
            }, activeFormula)
          ])
        ]));
      }
      if (step2ChoiceEls.length) {
        selfChildren.push(...step2ChoiceEls);
      }
    }
    selfChildren.push(buildAmountRow(Boolean(guided && roll)));
    const selfProj = _gmDetEl("div", {
      className: "gmTargetProjectedLine",
      "data-gm-self-amount-preview": state.actorId || "self"
    });
    const renderSelfProj = () => {
      const selfCombatant = combatants.find(c => c && c.id === state.actorId) || null;
      if (!selfCombatant) { selfProj.textContent = ""; return; }
      const liveHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(selfCombatant) : (Number(selfCombatant.hp) || 0);
      const liveMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(selfCombatant) : (Number(selfCombatant.maxHp) || 0);
      const curTemp = Math.max(0, Number(selfCombatant.session?.tempHp ?? selfCombatant.tempHp ?? 0) || 0);
      const amt = Math.max(0, Math.trunc(Number(state.amount) || 0));
      if (effectiveMode === "heal") {
        const nextHp = liveMaxHp > 0 ? Math.min(liveMaxHp, liveHp + amt) : (liveHp + amt);
        selfProj.textContent = selfCombatant.name + " · HP " + liveHp + "/" + liveMaxHp + " → " + nextHp + "/" + liveMaxHp;
      } else {
        const nextTemp = Math.max(curTemp, amt);
        selfProj.textContent = selfCombatant.name + " · HP " + liveHp + "/" + liveMaxHp + " · Temp HP " + curTemp + " → " + nextTemp;
      }
    };
    const origRefresh = hooks.onPreviewOnly;
    hooks.onPreviewOnly = () => {
      renderSelfProj();
      if (typeof origRefresh === "function") origRefresh();
    };
    renderSelfProj();
    selfChildren.push(selfProj);
    sections.push(_gmDetEl("section", {
      className: "gmGuidedStep",
      "data-gm-guided-step": "self",
      "aria-label": selfTitle
    }, selfChildren));
  } else if (isRuleBacked && guided) {
    // --- Pass M7p.63e: Weapon-Attack Power Weapon Selector, Secondary Triggers & Ammo ---
    if (spec.isWeaponAttackPower) {
      const wapChildren = [];
      const modeLbl = spec.weaponAttackMode === "ranged" ? "Ranged weapon" : "Melee weapon";
      wapChildren.push(_gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, "Weapon Attack"),
        _gmDetEl("span", { className: "gmTargetStatBadge" }, modeLbl)
      ]));
      const eligList = Array.isArray(spec.eligibleWeapons) ? spec.eligibleWeapons : [];
      if (spec.noEligibleWeapon || !eligList.length) {
        wapChildren.push(_gmDetEl("div", {
          className: "gmGuidedSubNote",
          role: "status",
          "data-gm-wap-no-weapon": "true"
        }, "No eligible " + (spec.weaponAttackMode || "") + " weapon equipped or available for this power."));
      } else if (eligList.length === 1) {
        const w = eligList[0];
        const wMeta = [w.toHitDisplay, w.damageNotation].filter(Boolean).join(" · ");
        wapChildren.push(_gmDetEl("div", {
          className: "gmGuidedSubNote",
          "data-gm-wap-single-weapon": w.key
        }, w.name + (wMeta ? (" (" + wMeta + ")") : "")));
      } else {
        const selKey = String(spec.selectedWeapon?.key || state.selectedWeaponKey || eligList[0]?.key || "");
        const wepBtns = eligList.map(w => {
          const isSel = w.key === selKey;
          const wMeta = [w.toHitDisplay, w.damageNotation].filter(Boolean).join(" · ");
          const wb = _gmDetEl("button", {
            type: "button",
            className: "gmTargetQuickBtn" + (isSel ? " is-active" : ""),
            "aria-pressed": String(isSel),
            "data-gm-wap-weapon-key": w.key
          }, w.name + (wMeta ? (" (" + wMeta + ")") : ""));
          wb.addEventListener("click", () => {
            state.selectedWeaponKey = w.key;
            state.useManualAmount = false;
            onRefresh();
          });
          return wb;
        });
        wapChildren.push(_gmDetEl("div", {
          className: "gmTargetQuickRow",
          role: "group",
          "aria-label": "Weapon for " + (spec.name || "power"),
          "data-gm-wap-weapon-picker": "true"
        }, wepBtns));
      }
      // Atomic weapon ammo / thrown / poison deduction toggle when applicable
      const rPlan = spec.resourcePlan || null;
      const spendLabels = [];
      if (rPlan) {
        if (Number(rPlan.loadedAmmoSpend) > 0) {
          const prevL = Number(rPlan.loadedBefore);
          const capL = Number(rPlan.reloadCap);
          const remTxt = (Number.isFinite(prevL) && capL > 0) ? (" (" + Math.max(0, prevL - Number(rPlan.loadedAmmoSpend)) + "/" + capL + " left)") : "";
          spendLabels.push(rPlan.loadedAmmoSpend + " shot" + (rPlan.loadedAmmoSpend === 1 ? "" : "s") + remTxt);
        }
        if (Number(rPlan.inventoryAmmoSpend) > 0 && rPlan.perShotAmmoName) {
          spendLabels.push(rPlan.inventoryAmmoSpend + " " + rPlan.perShotAmmoName);
        }
        if (Number(rPlan.thrownWeaponSpend) > 0) {
          spendLabels.push(rPlan.thrownWeaponSpend + " thrown");
        }
        if (Number(rPlan.poisonShotSpend) > 0) {
          spendLabels.push(rPlan.poisonShotSpend + " poison shot");
        }
      }
      if (spendLabels.length) {
        const isSpending = state.spendWeaponAmmo !== false;
        const ammoBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (isSpending ? " is-active" : ""),
          "aria-pressed": String(isSpending),
          "data-gm-wap-spend-ammo": "true"
        }, (isSpending ? "Deduct on Cast: " : "Skip ammo deduction: ") + spendLabels.join(" + "));
        ammoBtn.addEventListener("click", () => {
          state.spendWeaponAmmo = !isSpending;
          onRefresh();
        });
        wapChildren.push(_gmDetEl("div", { className: "gmTargetQuickRow" }, [ammoBtn]));
      }
      // Secondary triggers & conditional bonus rolls (e.g., Venomous Strike attackerHidden, Sonic Shot movement trigger)
      const secRolls = Array.isArray(spec.secondaryRolls) ? spec.secondaryRolls : [];
      if (secRolls.length) {
        const activeTrigSet = new Set(Array.isArray(state.activeSecondaryTriggers) ? state.activeSecondaryTriggers : []);
        const toggleBtns = [];
        const infoNotes = [];
        for (const sr of secRolls) {
          if (!sr) continue;
          const trigKey = String(sr.trigger || "").trim();
          const trigLabel = WAP_TRIGGER_LABELS[trigKey] || sr.label || trigKey || "Secondary trigger";
          const rollFormula = sr.formula || formatWapSecondaryRollSummary(sr);
          const isToggleable = trigKey === "attackerHidden" || sr.optional === true;
          if (isToggleable && trigKey) {
            const isOn = activeTrigSet.has(trigKey);
            const btnText = trigLabel + (rollFormula ? (" (+" + rollFormula + ")") : "");
            const tb = _gmDetEl("button", {
              type: "button",
              className: "gmGuidedChoiceChip" + (isOn ? " is-active" : ""),
              "aria-pressed": String(isOn),
              "data-gm-wap-secondary-trigger": trigKey
            }, btnText);
            tb.addEventListener("click", () => {
              const next = new Set(Array.isArray(state.activeSecondaryTriggers) ? state.activeSecondaryTriggers : []);
              if (next.has(trigKey)) next.delete(trigKey);
              else next.add(trigKey);
              state.activeSecondaryTriggers = Array.from(next);
              state.useManualAmount = false;
              onRefresh();
            });
            toggleBtns.push(tb);
          } else {
            const noteTxt = trigLabel + (rollFormula ? (": " + rollFormula) : "") + (sr.note ? (" — " + sr.note) : "");
            infoNotes.push(noteTxt);
          }
        }
        if (toggleBtns.length) {
          wapChildren.push(_gmDetEl("div", {
            className: "gmGuidedChoiceRow",
            role: "group",
            "aria-label": "Conditional attack triggers"
          }, toggleBtns));
        }
        if (infoNotes.length) {
          wapChildren.push(_gmDetEl("div", {
            className: "gmGuidedSubNote",
            "data-gm-wap-secondary-note": "true"
          }, infoNotes.join(" · ")));
        }
      }
      sections.push(_gmDetEl("section", {
        className: "gmGuidedStep",
        "data-gm-wap-section": "true",
        "aria-label": "Weapon Attack Setup"
      }, wapChildren));
    }

    // --- STEP 1: Attack / Save vs. Target Live AC / Save ---
    const step1Kind = guided.step1.kind;
    const step1Title = step1Kind === "attack"
      ? "Attack vs. AC"
      : (step1Kind === "save"
        ? "Saving Throw"
        : (step1Kind === "heal"
          ? "Healing Targets"
          : (step1Kind === "temp" ? "Temp HP Targets" : "Targets & Live Stats")));

    const step1Badges = [];
    if (step1Kind === "attack" && guided.step1.attack) {
      const atk = guided.step1.attack;
      const atkDisp = atk.display || atk.signed;
      step1Badges.push(_gmDetEl("span", {
        className: "gmGuidedHeroBadge",
        "data-gm-guided-to-hit": atkDisp
      }, atkDisp + " to hit"));
      if (atk.rollMode === "adv" || atk.rollMode === "advantage") {
        step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-save" }, "Advantage"));
      } else if (atk.rollMode === "dis" || atk.rollMode === "disadvantage") {
        step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Disadvantage"));
      }
      if (atk.critMin < 20) {
        step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Crit " + atk.critRangeLabel));
      }
    } else if (step1Kind === "save" && guided.step1.save) {
      const sv = guided.step1.save;
      step1Badges.push(_gmDetEl("span", {
        className: "gmGuidedHeroBadge",
        "data-gm-guided-save-dc": sv.dc !== null ? String(sv.dc) : ""
      }, (sv.dc !== null ? ("DC " + sv.dc + " ") : "") + sv.ability + " Save"));
      step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge" },
        sv.saveForHalf ? "Half on save" : "Negates on save"));
    }

    const step1Section = _gmDetEl("section", {
      className: "gmGuidedStep",
      "data-gm-guided-step": "1",
      "aria-label": "Step 1: " + step1Title
    }, [
      _gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("span", { className: "gmGuidedStepNum" }, "1"),
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, step1Title),
        step1Badges.length ? _gmDetEl("div", { className: "gmGuidedCheckBanner" }, step1Badges) : null
      ]),
      previewContainer
    ]);
    sections.push(step1Section);

    // --- STEP 2: Rule-Known Dice, Choices, Rolled/Average Input ---
    const hasStep2Choices = step2ChoiceEls.length > 0;
    if (showAmountStep || effectiveMode === "condition" || hasStep2Choices) {
      const step2Title = effectiveMode === "heal"
        ? "Roll Healing"
        : (effectiveMode === "temp"
          ? "Roll Temp HP"
          : (effectiveMode === "condition"
            ? "Apply Conditions"
            : (!showAmountStep ? "Power Options" : "Roll Damage & Mitigation")));

      const step2Children = [
        _gmDetEl("div", { className: "gmGuidedStepHead" }, [
          _gmDetEl("span", { className: "gmGuidedStepNum" }, "2"),
          _gmDetEl("strong", { className: "gmGuidedStepTitle" }, step2Title)
        ])
      ];

      if (showAmountStep && effectiveMode !== "condition" && roll) {
        const selectedTargetOutcomes = (guided.step1.targets || []).map(t => t.outcome);
        const anyCrit = selectedTargetOutcomes.includes("crit");
        const anyHit = selectedTargetOutcomes.some(o => o === "hit" || o === "full" || o === "save-fail" || o === "save-fail-nat1" || o === "save-half" || o === "save-pass");
        const allMissCast = selectedTargetOutcomes.length > 0 && selectedTargetOutcomes.every(o => o === "miss" || o === "none" || o === "save-pass");
        const castEv = state.forCastDialog ? _gmDetEvaluateModalState(state, encounter) : null;
        const castDrEligible = (state.forCastDialog && effectiveMode === "damage" && !allMissCast && Array.isArray(castEv?._drResolvedForTriggers?.eligible))
          ? castEv._drResolvedForTriggers.eligible
          : [];
        const castActorCmb = state.actorId
          ? ((Array.isArray(encounter?.combatants) ? encounter.combatants : []).find(c => c && c.id === state.actorId) || null)
          : null;
        const castActorCtx = (castActorCmb && castDrEligible.length) ? buildGmActorEvalContext(castActorCmb, encounter) : null;
        const castDrOverlay = castDrEligible.length
          ? _gmDetComputeDamageRiderOverlay(castActorCtx?.profile || null, castActorCtx?.session || null, castDrEligible, state, {
              baseHitFormula: roll.hitFormula,
              baseCritFormula: roll.critFormula,
              primaryDamageType: effectiveDamageType || ""
            })
          : null;
        const effHitFormula = castDrOverlay ? castDrOverlay.adjustedHitFormula : roll.hitFormula;
        const effCritFormula = castDrOverlay ? castDrOverlay.adjustedCritFormula : roll.critFormula;
        const activeFormula = effectiveMode === "heal"
          ? (roll.healFormula || (roll.healAverage > 0 ? String(roll.healAverage) : ""))
          : (effectiveMode === "temp"
            ? (roll.tempHpFormula || (roll.tempHpAverage > 0 ? String(roll.tempHpAverage) : ""))
            : (anyCrit && !anyHit ? effCritFormula : effHitFormula));
        const secondaryCritNote = (effectiveMode === "damage" && anyCrit && anyHit && effCritFormula && effCritFormula !== effHitFormula)
          ? ("Crit: " + effCritFormula)
          : "";
        const dmgTypeLabel = effectiveMode === "damage" ? _gmDetFormatDamageTypeLabel(effectiveDamageType) : "";

        const diceMetaBadges = [];
        if (anyCrit && !anyHit && effectiveMode === "damage") {
          diceMetaBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Critical Hit"));
        }
        if (dmgTypeLabel) {
          diceMetaBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-save" }, dmgTypeLabel));
        }

        if (activeFormula || diceMetaBadges.length) {
          step2Children.push(_gmDetEl("div", { className: "gmGuidedDiceCard" }, [
            _gmDetEl("div", { className: "gmGuidedDiceRow" }, [
              _gmDetEl("span", { className: "gmTargetFieldLabel" },
                anyCrit && !anyHit && effectiveMode === "damage" ? "Crit dice" : "Dice to roll"),
              _gmDetEl("strong", {
                className: "gmGuidedDiceFormula",
                "data-gm-guided-dice-formula": "true"
              }, activeFormula || "Flat amount"),
              ...diceMetaBadges
            ]),
            secondaryCritNote
              ? _gmDetEl("div", { className: "gmGuidedSubNote", "data-gm-guided-crit-formula": "true" }, secondaryCritNote)
              : null
          ]));
        }

        step2Children.push(...step2ChoiceEls);
        step2Children.push(buildAmountRow(true));
        if (castDrEligible.length) {
          const castDrEl = _gmDetRenderDamageRiderSection(castDrEligible, castActorCtx?.profile || null, castActorCtx?.session || null, state, {
            id: "castGmDamageRiders",
            onRefresh
          });
          if (castDrEl) step2Children.push(castDrEl);
        }
        if (state.forCastDialog) {
          const filteredCastStep2Trigs = (Array.isArray(castEv?.step2Triggers) ? castEv.step2Triggers : []).filter(t => !_gmDetIsRoutedDamageRider(t));
          const castStep2TrigEl = _gmDetRenderModalTriggerStrip(
            filteredCastStep2Trigs,
            state,
            encounter,
            "cast-step2",
            onRefresh,
            null,
            { damageTypes: effectiveDamageType ? [effectiveDamageType] : [] }
          );
          if (castStep2TrigEl) step2Children.push(castStep2TrigEl);
        }
      } else if (hasStep2Choices && roll) {
        step2Children.push(...step2ChoiceEls);
      }

      sections.push(_gmDetEl("section", {
        className: "gmGuidedStep",
        "data-gm-guided-step": "2",
        "aria-label": "Step 2: " + step2Title
      }, step2Children));
    }
  }

  // 3. Secondary Manual Override Toggle & Manual Backup Controls
  const hasManualCustomizations = Boolean(
    state.manualModeOverride ||
    state.manualDamageTypeOverride !== null ||
    state.showMoreConditions
  );

  if (showManualOverride && isRuleBacked) {
    const toggleBtn = _gmDetEl("button", {
      type: "button",
      className: "gmManualOverrideToggle" + (state.manualOverrideOpen ? " is-open" : "") + (hasManualCustomizations ? " is-customized" : ""),
      "aria-expanded": String(Boolean(state.manualOverrideOpen)),
      "data-gm-manual-override-toggle": "true"
    }, (state.manualOverrideOpen ? "Hide manual override" : "Manual override") + (hasManualCustomizations ? " · Active" : "") + " ▾");
    toggleBtn.addEventListener("click", () => {
      state.manualOverrideOpen = !state.manualOverrideOpen;
      onRefresh();
    });

    const overrideBarChildren = [toggleBtn];
    if (hasManualCustomizations) {
      const resetBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetLinkBtn",
        "data-gm-manual-override-reset": "true"
      }, "Reset to rule defaults");
      resetBtn.addEventListener("click", () => {
        state.manualModeOverride = null;
        state.manualDamageTypeOverride = null;
        state.useManualAmount = false;
        state.showMoreConditions = false;
        onRefresh();
      });
      overrideBarChildren.push(resetBtn);
    }
    sections.push(_gmDetEl("div", { className: "gmManualOverrideBar" }, overrideBarChildren));
  }

  if (showManualOverride && (!isRuleBacked || state.manualOverrideOpen)) {
    const manualSections = [];

    // Mode Switcher (Damage / Heal / Temp HP / Condition)
    const modeDefs = [
      ["damage", "Damage"],
      ["heal", "Heal"],
      ["temp", "Temp HP"],
      ["condition", "Condition"]
    ];
    const modeBtns = modeDefs.map(([mKey, mLabel]) => {
      const active = effectiveMode === mKey;
      const btn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetModeBtn" + (active ? " is-active" : ""),
        "aria-pressed": String(active),
        "data-gm-target-mode": mKey
      }, mLabel);
      btn.addEventListener("click", () => {
        state.mode = mKey;
        if (isRuleBacked || policy) state.manualModeOverride = mKey;
        if (mKey === "heal" && state.amount === 0 && spec.defaultHeal > 0) state.amount = spec.defaultHeal;
        if (mKey === "temp" && state.amount === 0 && spec.defaultTempHp > 0) state.amount = spec.defaultTempHp;
        if (mKey === "damage" && state.amount === 0 && spec.defaultDamage > 0) state.amount = spec.defaultDamage;
        onRefresh();
      });
      return btn;
    });
    manualSections.push(_gmDetEl("div", { className: "gmTargetModeRow", role: "group", "aria-label": "Resolution mode" }, modeBtns));

    // Amount input directly in manual body ONLY when ad-hoc (rule-backed already has Step 2 input)
    if (!isRuleBacked && showAmountStep && effectiveMode !== "condition") {
      manualSections.push(buildAmountRow(false));
    }

    // 14 SW5e Damage Type Chips (when in Damage mode)
    if (effectiveMode === "damage") {
      const dtList = (typeof GM_SW5E_DAMAGE_TYPES !== "undefined" && Array.isArray(GM_SW5E_DAMAGE_TYPES))
        ? GM_SW5E_DAMAGE_TYPES
        : GM_TARGET_DAMAGE_TYPES;
      const dtChips = dtList.map(dt => {
        const active = effectiveDamageType === dt;
        const cap = dt.charAt(0).toUpperCase() + dt.slice(1);
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetTypeChip" + (active ? " is-active" : ""),
          "aria-pressed": String(active),
          "data-gm-target-dmg-type": dt
        }, cap);
        b.addEventListener("click", () => {
          const nextDt = active ? "" : dt;
          state.damageType = nextDt;
          if (isRuleBacked) state.manualDamageTypeOverride = nextDt;
          onRefresh();
        });
        return b;
      });
      manualSections.push(_gmDetEl("div", { className: "gmTargetSubSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Damage type"),
        _gmDetEl("div", { className: "gmTargetTypeRow", role: "group", "aria-label": "Damage type" }, dtChips)
      ]));
    }

    // Conditions Strip
    const hasConds = state.selectedConditions.length > 0;
    const allCondNames = typeof SW5E_CONDITIONS !== "undefined" && Array.isArray(SW5E_CONDITIONS)
      ? SW5E_CONDITIONS.map(c => (typeof c === "string" ? c : c?.name)).filter(Boolean)
      : GM_TARGET_QUICK_CONDITIONS;
    const displayConds = effectiveMode === "condition" ? allCondNames : GM_TARGET_QUICK_CONDITIONS;
    const selCondSet = new Set(state.selectedConditions.map(c => c.toLowerCase()));
    const condChips = displayConds.map(cn => {
      const active = selCondSet.has(cn.toLowerCase());
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmTargetTypeChip" + (active ? " is-active" : ""),
        "aria-pressed": String(active),
        "data-gm-target-cond": cn
      }, cn);
      b.addEventListener("click", () => {
        if (active) {
          state.selectedConditions = state.selectedConditions.filter(x => x.toLowerCase() !== cn.toLowerCase());
        } else {
          state.selectedConditions = [...state.selectedConditions, cn];
        }
        onRefresh();
      });
      return b;
    });
    manualSections.push(_gmDetEl("div", { className: "gmTargetSubSection" }, [
      _gmDetEl("div", { className: "gmTargetSubHead" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Conditions" + (hasConds ? (" (" + state.selectedConditions.length + ")") : ""))
      ]),
      _gmDetEl("div", { className: "gmTargetTypeRow", role: "group", "aria-label": "Inflict conditions" }, condChips)
    ]));

    sections.push(_gmDetEl("div", {
      className: "gmManualOverrideBody" + (isRuleBacked ? " is-secondary" : ""),
      "data-gm-manual-override-body": "true"
    }, manualSections));
  }

  // For untyped ad-hoc manual flow, render target preview cards below manual controls
  if (!isRuleBacked || !guided) {
    sections.push(previewContainer);
  }

  renderPreviewList();

  return {
    root: _gmDetEl("div", {
      className: "gmTargetWidgetBody",
      "data-gm-guided-mode": isRuleBacked ? "guided" : "manual"
    }, sections),
    refreshPreviews: renderPreviewList
  };
}

function _gmDetCreateCloseCrossSvg() {
  if (typeof _gmCreateCloseCrossSvg === "function") return _gmCreateCloseCrossSvg();
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "dialogCloseIcon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M4 4L12 12M12 4L4 12");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.8");
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);
  return svg;
}

function _gmDetEvaluateModalState(state, encounter) {
  if (!state || !encounter || typeof evaluateGmActionModalState !== "function") return null;
  const manualOverride = (state.manualModeOverride || state.manualDamageTypeOverride !== null)
    ? {
        mode: state.manualModeOverride || undefined,
        damageType: state.manualDamageTypeOverride !== null ? state.manualDamageTypeOverride : undefined
      }
    : null;
  const effectiveMode = state.manualModeOverride || state.mode;
  const modalState = {
    actorId: state.actorId,
    actionInput: _gmDetResolveEffectiveDelegatedActionInput(state, encounter, state.actionInput || state.actionSpec || {}),
    opts: {
      grip: state.grip || null,
      castLevel: state.castLevel !== undefined ? state.castLevel : null,
      squadId: state.squadId || null,
      fireMode: state.fireMode || undefined,
      gunningTradeoff: Boolean(state.gunningTradeoff),
      burstLine: Boolean(state.burstLine),
      rapidDoubleOneSet: Boolean(state.rapidDoubleOneSet),
      targetRangeFt: state.targetRangeFt !== undefined ? state.targetRangeFt : null,
      abilityOverride: state.abilityOverride || "",
      penetratingCoverMode: state.penetratingCoverMode || "secondTarget",
      replaceAttackKey: state.replaceAttackKey || "",
      stagedPreAttackKeys: Array.isArray(state.stagedPreAttackKeys) ? state.stagedPreAttackKeys.slice() : [],
      contestOutcomes: (state.contestOutcomes && typeof state.contestOutcomes === "object") ? Object.assign({}, state.contestOutcomes) : {},
      selectedPostRiderKeys: Array.isArray(state.selectedPostRiderKeys) ? state.selectedPostRiderKeys.slice() : [],
      riderSpendAmounts: (state.riderSpendAmounts && typeof state.riderSpendAmounts === "object") ? Object.assign({}, state.riderSpendAmounts) : {},
      includeKill: Boolean(state.includeKill),
      selectedTradeoffKeys: Array.isArray(state.selectedTradeoffKeys) ? state.selectedTradeoffKeys.slice() : [],
      selectedDoubleRollKeys: Array.isArray(state.selectedDoubleRollKeys) ? state.selectedDoubleRollKeys.slice() : [],
      activeDamageGrantKeys: Array.isArray(state.activeDamageGrantKeys) ? state.activeDamageGrantKeys.slice() : [],
      selectedActionUpgradeDamageType: state.selectedActionUpgradeDamageType || ""
    },
    contestOutcomes: (state.contestOutcomes && typeof state.contestOutcomes === "object") ? Object.assign({}, state.contestOutcomes) : {},
    selectedPostRiderKeys: Array.isArray(state.selectedPostRiderKeys) ? state.selectedPostRiderKeys.slice() : [],
    riderSpendAmounts: (state.riderSpendAmounts && typeof state.riderSpendAmounts === "object") ? Object.assign({}, state.riderSpendAmounts) : {},
    includeKill: Boolean(state.includeKill),
    selectedTradeoffKeys: Array.isArray(state.selectedTradeoffKeys) ? state.selectedTradeoffKeys.slice() : [],
    selectedDoubleRollKeys: Array.isArray(state.selectedDoubleRollKeys) ? state.selectedDoubleRollKeys.slice() : [],
    activeDamageGrantKeys: Array.isArray(state.activeDamageGrantKeys) ? state.activeDamageGrantKeys.slice() : [],
    selectedActionUpgradeDamageType: state.selectedActionUpgradeDamageType || "",
    targetIds: Array.isArray(state.selectedTargetIds) ? state.selectedTargetIds.slice() : [],
    perTargetOutcomes: Object.assign({}, state.perTargetOutcomes || {}),
    perTargetReactionMitigation: (state.perTargetReactionMitigation && typeof state.perTargetReactionMitigation === "object")
      ? Object.assign({}, state.perTargetReactionMitigation)
      : null,
    selectedChoiceIds: Array.isArray(state.selectedChoiceIds) ? state.selectedChoiceIds.slice() : [],
    coverRange: state.coverRange || null,
    within5ft: state.within5ft !== undefined ? Boolean(state.within5ft) : undefined,
    within30ft: state.within30ft !== undefined ? Boolean(state.within30ft) : undefined,
    longRange: Boolean(state.longRange),
    rangedInMelee: Boolean(state.rangedInMelee),
    flanking: Boolean(state.flanking),
    spendInspiration: Boolean(state.spendInspiration),
    useHelpAdvantage: Boolean(state.useHelpAdvantage),
    nonLethal: Boolean(state.nonLethal),
    damageOverrideAmount: state.useManualAmount && effectiveMode !== "heal"
      ? Math.max(0, Math.trunc(Number(state.amount) || 0))
      : null,
    healOverrideAmount: state.useManualAmount && effectiveMode === "heal"
      ? Math.max(0, Math.trunc(Number(state.amount) || 0))
      : null,
    useAverage: !state.useManualAmount,
    manualOverrideOpen: Boolean(state.manualOverrideOpen),
    manualOverride,
    appliedTriggerIds: Array.isArray(state.appliedTriggerIds) ? state.appliedTriggerIds.slice() : [],
    skippedTriggerIds: Array.isArray(state.skippedTriggerIds) ? state.skippedTriggerIds.slice() : []
  };
  return evaluateGmActionModalState(encounter, modalState);
}

function _ensureGmActionResolutionDialog() {
  if (typeof document === "undefined") return null;
  let dlg = document.getElementById("gmActionResolutionModal");
  if (dlg) return dlg;
  dlg = document.createElement("dialog");
  dlg.id = "gmActionResolutionModal";
  dlg.className = "sheetDialog modalReading gmActionResolutionModal";
  dlg.setAttribute("aria-labelledby", "gmActionModalTitle");
  dlg.addEventListener("cancel", ev => {
    ev.preventDefault();
    closeGmActionResolutionModal({ restoreFocus: true });
  });
  dlg.addEventListener("click", ev => {
    if (ev.target === dlg) {
      closeGmActionResolutionModal({ restoreFocus: true });
    }
  });
  document.body.appendChild(dlg);
  return dlg;
}

function _gmDetTriggerKey(trig, actorId) {
  const aid = String(actorId || trig?._actorId || "").trim();
  const tid = String(trig?.id || "").trim();
  return aid ? (aid + "::" + tid) : tid;
}

function _gmDetOpenTriggerInfo(trig, combatant, triggerBtn) {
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
    if (trig.event) facts.push(["Trigger", trig.event]);
    showInfo(trig.name || "Triggered Free Action", facts, trig.summary || "Conditional triggered free action.", { trigger: triggerBtn });
}

function _gmDetCollectPostApplyTriggers(encounter, outcome, state = null) {
  if (!encounter || !outcome || !outcome.ok || typeof resolveGmTriggersForEvent !== "function") {
    return [];
  }
  const combatants = Array.isArray(encounter.combatants) ? encounter.combatants : [];
  const byId = new Map(combatants.map(c => [c.id, c]));
  const collected = [];
  const seenKeys = new Set();

  const pushTrig = (trig, actorId, actorName, eventTag) => {
    if (!trig || !trig.id || !actorId) return;
    const key = actorId + "::" + trig.id;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    collected.push(Object.assign({}, trig, {
      _actorId: actorId,
      _actorName: actorName || byId.get(actorId)?.name || "Combatant",
      _eventTag: eventTag || trig.event || "post-apply"
    }));
  };

  const targetResults = Array.isArray(outcome.targetResults) ? outcome.targetResults : [];
  let anyKill = false;
  let anySucceeded = false;

  // 1. onTakeDamage per damaged target (excluding zeroHpStopper already rendered in Drop-to-0 HP Prevention box)
  for (const tr of targetResults) {
    if (!tr || tr.skipped) continue;
    anySucceeded = true;
    const appliedDmg = tr.damage
      ? (tr.damage.mitigation && Number.isFinite(Number(tr.damage.mitigation.finalAmount))
          ? Math.max(0, Math.trunc(Number(tr.damage.mitigation.finalAmount)))
          : Math.max(0, Math.trunc(Number(tr.damage.damageInput) || 0)))
      : 0;
    if (tr.defeated || (tr.damage && tr.hp === 0)) {
      anyKill = true;
    }
    if (tr.damage && appliedDmg > 0) {
      const damageTypes = [];
      const pushDmgType = (dt) => {
        const clean = String(dt || "").trim().toLowerCase();
        if (clean && !damageTypes.includes(clean)) damageTypes.push(clean);
      };
      pushDmgType(tr.damage?.damageType);
      pushDmgType(tr.damage?.mitigation?.damageType);
      if (Array.isArray(outcome.damageTypes)) {
        for (const dt of outcome.damageTypes) pushDmgType(dt);
      }
      pushDmgType(outcome.damageType);
      pushDmgType(state?.manualDamageTypeOverride);
      pushDmgType(state?.damageType);
      const cannotRetrigger = Boolean(tr.damage?.cannotRetrigger || outcome.cannotRetrigger);
      const dmgRes = resolveGmTriggersForEvent(encounter, tr.combatantId, "onTakeDamage", {
        role: "target",
        droppedToZero: tr.hp === 0,
        damageTaken: appliedDmg,
        damageTypes,
        cannotRetrigger,
        actionName: outcome.actionName || ""
      });
      for (const t of (dmgRes?.triggers || [])) {
        if (t.kind === "zeroHpStopper") continue;
        pushTrig(t, tr.combatantId, tr.combatantName, "onTakeDamage");
      }
    }
  }

  const actorId = String(outcome.actorId || state?.actorId || "").trim();
  const actorName = byId.get(actorId)?.name || outcome.actorName || "";

  // 2. onKill on the acting combatant when any target dropped to 0 HP / defeated
  if (actorId && anyKill) {
    const killRes = resolveGmTriggersForEvent(encounter, actorId, "onKill", {
      role: "actor",
      actionName: outcome.actionName || ""
    });
    for (const t of (killRes?.triggers || [])) {
      pushTrig(t, actorId, actorName, "onKill");
    }
  }

  // 3. crossFeatureTrigger on the acting combatant matching outcome.actionName
  if (actorId && outcome.actionName) {
    const crossRes = resolveGmTriggersForEvent(encounter, actorId, "onActionUse", {
      role: "actor",
      actionName: outcome.actionName,
      succeeded: anySucceeded
    });
    for (const t of (crossRes?.triggers || [])) {
      if (t.kind !== "crossFeatureTrigger") continue;
      pushTrig(t, actorId, actorName, "crossFeatureTrigger");
    }
  }

  // 4. Follow-up crossFeatureTriggers emitted when a triggered free action was applied
  if (state && Array.isArray(state.postFollowUpTriggers)) {
    for (const ft of state.postFollowUpTriggers) {
      if (!ft || !ft.id) continue;
      pushTrig(ft, ft._actorId || actorId, ft._actorName || actorName, "crossFeatureTrigger");
    }
  }

  return collected;
}

function _gmDetResolveTriggerText(rawText, actorObj) {
  const s = String(rawText || "");
  if (!s || !s.includes("{")) return s;
      let profile = null;
    let session = null;
    if (actorObj && typeof buildGmActorEvalContext === "function") {
      try {
        const ctx = buildGmActorEvalContext(actorObj);
        profile = ctx?.profile || null;
        session = ctx?.session || null;
      } catch {}
    }
    if ((!profile || !session) && actorObj && typeof resolveCombatantActor === "function") {
      try {
        const ra = resolveCombatantActor(actorObj);
        if (!profile) profile = ra?.profile || null;
        if (!session) session = ra?.session || null;
      } catch {}
    }
    try {
      const out = interpolateRuleTokens(s, profile, session);
      if (typeof out === "string") return out;
    } catch {}
  return s.replace(/\{wisChaMod\}/g, "Wisdom or Charisma modifier");
}

function _gmDetResolvePrimaryTargetId(state, targetCombatantId = null) {
  const explicit = String(targetCombatantId || "").trim();
  if (explicit) return explicit;
  const targetResults = Array.isArray(state?.lastOutcome?.targetResults) ? state.lastOutcome.targetResults : [];
  const firstOutcome = targetResults.find(tr => tr && !tr.skipped && tr.combatantId);
  if (firstOutcome?.combatantId) return String(firstOutcome.combatantId).trim();
  const selIds = Array.isArray(state?.selectedTargetIds) ? state.selectedTargetIds : [];
  if (selIds[0]) return String(selIds[0]).trim();
  return null;
}

function _gmDetRenderModalTriggerStrip(triggers, state, encounter, stepTag, onRefresh, targetCombatantId = null, opts = {}) {
  const list = Array.isArray(triggers) ? triggers : [];
  const skipped = new Set(state.skippedTriggerIds || []);
  const applied = new Set(state.appliedTriggerIds || []);
  const appliedForStep = (Array.isArray(state.appliedTriggerLog) ? state.appliedTriggerLog : [])
    .filter(entry => entry && entry.stepTag === stepTag);

  const visible = list.filter(t => {
    if (!t || !t.id) return false;
    const aid = t._actorId || targetCombatantId || state.actorId;
    const key = _gmDetTriggerKey(t, aid);
    return !skipped.has(key) && !skipped.has(t.id) && !applied.has(key) && !applied.has(t.id);
  });

  if (!visible.length && !appliedForStep.length) return null;

  const combatants = Array.isArray(encounter?.combatants) ? encounter.combatants : [];
  const byId = new Map(combatants.map(c => [c.id, c]));
  const showActorBadge = Boolean(opts.showActorBadge);
  const spendAmounts = state.triggerSpendAmounts || (state.triggerSpendAmounts = {});
  const choiceIdsByKey = state.triggerChoiceIdsByKey || (state.triggerChoiceIdsByKey = {});
  const secondaryIdsByKey = state.triggerSecondaryIdsByKey || (state.triggerSecondaryIdsByKey = {});
  const saveOutcomeByKey = state.triggerSaveOutcomeByKey || (state.triggerSaveOutcomeByKey = {});

  const rows = visible.map(trig => {
    const actorIdForTrigger = trig._actorId || targetCombatantId || state.actorId;
    const actorObj = byId.get(actorIdForTrigger) || null;
    const actorName = trig._actorName || actorObj?.name || "";
    const trigKey = _gmDetTriggerKey(trig, actorIdForTrigger);
    const primaryTargetId = _gmDetResolvePrimaryTargetId(state, targetCombatantId);

    // Variable-cost point stepper (1+ Force/Tech/Focus points)
    let varCostEl = null;
    let chosenSpendAmount = undefined;
    if (trig.variableCost && trig.pointPool && trig.pointMaxCost > trig.pointCost && trig.canAfford !== false) {
      const minC = Math.max(1, Number(trig.pointCost) || 1);
      const maxAvail = trig.remaining !== null && trig.remaining !== undefined
        ? Math.min(Number(trig.pointMaxCost) || minC, Number(trig.remaining) || minC)
        : (Number(trig.pointMaxCost) || minC);
      const maxC = Math.max(minC, maxAvail);
      const curAmt = Math.max(minC, Math.min(maxC, Number(spendAmounts[trigKey]) || minC));
      spendAmounts[trigKey] = curAmt;
      chosenSpendAmount = curAmt;
      const poolShort = trig.pointPool === "force" ? "FP" : (trig.pointPool === "tech" ? "TP" : "Focus");
      const decBtn = _gmDetEl("button", {
        type: "button",
        className: "gmModalTriggerCostStepBtn",
        "aria-label": "Decrease " + trig.name + " spend",
        disabled: curAmt <= minC
      }, "−");
      if (curAmt <= minC) decBtn.setAttribute("aria-label", "Decrease " + trig.name + " spend (minimum " + minC + " " + poolShort + ")");
      decBtn.addEventListener("click", () => {
        spendAmounts[trigKey] = Math.max(minC, curAmt - 1);
        onRefresh();
      });
      const incBtn = _gmDetEl("button", {
        type: "button",
        className: "gmModalTriggerCostStepBtn",
        "aria-label": "Increase " + trig.name + " spend",
        disabled: curAmt >= maxC
      }, "+");
      if (curAmt >= maxC) incBtn.setAttribute("aria-label", "Increase " + trig.name + " spend (maximum " + maxC + " " + poolShort + ")");
      incBtn.addEventListener("click", () => {
        spendAmounts[trigKey] = Math.min(maxC, curAmt + 1);
        onRefresh();
      });
      varCostEl = _gmDetEl("span", {
        className: "gmModalTriggerVarCost",
        "data-gm-trigger-spend-amt": String(curAmt)
      }, [decBtn, _gmDetEl("span", { className: "gmModalTriggerVarCostVal" }, curAmt + " " + poolShort), incBtn]);
    }

    // Inline triggerChoices chips (single vs multi)
    const choiceOptions = (trig.triggerChoices && Array.isArray(trig.triggerChoices.options) && trig.triggerChoices.options.length)
      ? trig.triggerChoices.options.filter(o => o && o.id)
      : [];
    const hasChoices = choiceOptions.length > 0;
    const choiceMode = String(trig.triggerChoices?.mode || "single").trim().toLowerCase() === "multi" ? "multi" : "single";
    const validChoiceIds = new Set(choiceOptions.map(o => String(o.id).trim()));
    const rawSelectedChoiceIds = Array.isArray(choiceIdsByKey[trigKey]) ? choiceIdsByKey[trigKey] : [];
    const selectedChoiceIds = rawSelectedChoiceIds.filter(id => validChoiceIds.has(String(id)));
    if (choiceMode === "single" && selectedChoiceIds.length > 1) selectedChoiceIds.splice(1);
    choiceIdsByKey[trigKey] = selectedChoiceIds;
    const selectedChoiceOptions = selectedChoiceIds
      .map(id => choiceOptions.find(o => String(o.id).trim() === id))
      .filter(Boolean);

    let choiceRowEl = null;
    if (hasChoices) {
      const choiceBtns = choiceOptions.map(opt => {
        const oid = String(opt.id).trim();
        const isSel = selectedChoiceIds.includes(oid);
        const label = _gmDetResolveTriggerText(opt.label || oid, actorObj);
        const chip = _gmDetEl("button", {
          type: "button",
          className: "gmGuidedChoiceChip" + (isSel ? " is-active" : ""),
          "aria-pressed": String(isSel),
          "data-gm-trigger-choice": oid,
          "data-gm-trigger-choice-key": trigKey
        }, label);
        chip.addEventListener("click", () => {
          if (choiceMode === "multi") {
            const next = new Set(selectedChoiceIds);
            if (next.has(oid)) next.delete(oid);
            else next.add(oid);
            choiceIdsByKey[trigKey] = Array.from(next);
          } else {
            choiceIdsByKey[trigKey] = isSel ? [] : [oid];
          }
          onRefresh();
        });
        return chip;
      });
      choiceRowEl = _gmDetEl("div", {
        className: "gmGuidedChoiceRow",
        role: "group",
        "aria-label": trig.name + " options",
        "data-gm-trigger-choice-mode": choiceMode
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, choiceMode === "multi" ? "Options (1+)" : "Choose 1"),
        ...choiceBtns
      ]);
    }

    // Active riders & secondaryTarget specs mirror applyGmTriggeredFreeActionPure()
    const activeRiders = [];
    const activeSecondarySpecs = [];
    if (selectedChoiceOptions.length) {
      for (const opt of selectedChoiceOptions) {
        if (Array.isArray(opt.riders) && opt.riders.length) activeRiders.push(...opt.riders);
        if (opt.secondaryTarget && typeof opt.secondaryTarget === "object") activeSecondarySpecs.push(opt.secondaryTarget);
      }
    } else if (!hasChoices) {
      if (Array.isArray(trig.riders) && trig.riders.length) activeRiders.push(...trig.riders);
      if (trig.secondaryTarget && typeof trig.secondaryTarget === "object") activeSecondarySpecs.push(trig.secondaryTarget);
    }

    // Compact secondaryTarget picker (1..maxCount, excluding primaryTargetId when differentTarget !== false)
    let secondaryPickerEl = null;
    let eligibleSecondary = [];
    let selectedSecondaryIds = [];
    if (activeSecondarySpecs.length) {
      const maxCount = Math.max(1, ...activeSecondarySpecs.map(s => Math.max(1, Number(s.count) || 1)));
      const requireDifferent = activeSecondarySpecs.some(s => s.differentTarget !== false);
      const secSpec = activeSecondarySpecs[0];
      eligibleSecondary = combatants.filter(c => c && !c.defeated && (!requireDifferent || !primaryTargetId || c.id !== primaryTargetId));
      const eligibleIds = new Set(eligibleSecondary.map(c => c.id));
      const rawSec = Array.isArray(secondaryIdsByKey[trigKey]) ? secondaryIdsByKey[trigKey] : [];
      selectedSecondaryIds = rawSec.filter(id => eligibleIds.has(id)).slice(0, maxCount);
      secondaryIdsByKey[trigKey] = selectedSecondaryIds;

      const cueParts = [];
      cueParts.push(maxCount > 1 ? ("1–" + maxCount) : "1");
      if (secSpec.rangeFeet) cueParts.push(secSpec.rangeFeet + " ft");
      if (secSpec.damageFormula && actorObj && typeof _gmEvalSecondaryDamageAmount === "function") {
        try {
          const secDmg = _gmEvalSecondaryDamageAmount(secSpec, actorObj, {});
          if (secDmg > 0) cueParts.push("+" + secDmg + (secSpec.damageType ? (" " + secSpec.damageType) : ""));
        } catch {}
      }
      const secLabel = _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Arc target (" + cueParts.join(", ") + ")");

      if (eligibleSecondary.length) {
        const secBtns = eligibleSecondary.map(c => {
          const isSecSel = selectedSecondaryIds.includes(c.id);
          const chip = _gmDetEl("button", {
            type: "button",
            className: "gmGuidedChoiceChip" + (isSecSel ? " is-active" : ""),
            "aria-pressed": String(isSecSel),
            "data-gm-trigger-secondary-target": c.id,
            "data-gm-trigger-choice-key": trigKey
          }, c.name || "Combatant");
          chip.addEventListener("click", () => {
            if (maxCount === 1) {
              secondaryIdsByKey[trigKey] = isSecSel ? [] : [c.id];
            } else {
              const next = new Set(selectedSecondaryIds);
              if (next.has(c.id)) next.delete(c.id);
              else if (next.size < maxCount) next.add(c.id);
              secondaryIdsByKey[trigKey] = Array.from(next);
            }
            onRefresh();
          });
          return chip;
        });
        secondaryPickerEl = _gmDetEl("div", {
          className: "gmGuidedChoiceRow",
          role: "group",
          "aria-label": trig.name + " secondary target",
          "data-gm-trigger-secondary-picker": trig.id
        }, [secLabel, ...secBtns]);
      } else {
        secondaryPickerEl = _gmDetEl("div", {
          className: "gmGuidedChoiceRow",
          "data-gm-trigger-secondary-picker": trig.id
        }, [
          secLabel,
          _gmDetEl("span", { className: "gmModalTriggerSummary" }, "No eligible secondary targets")
        ]);
      }
    }

    // Save-outcome selector for save-gated riders (Audit Hotfix v1884 contract)
    const hasSaveGatedRider = activeRiders.some(r => {
      const t = String(r?.timing || "").trim().toLowerCase();
      return t === "onsave" || t === "onfailedsave";
    });
    const needsSaveOutcome = hasSaveGatedRider && Boolean(primaryTargetId);
    const curSaveOutcome = (saveOutcomeByKey[trigKey] === "saved" || saveOutcomeByKey[trigKey] === "failed")
      ? saveOutcomeByKey[trigKey]
      : "";
    let saveOutcomeRowEl = null;
    if (needsSaveOutcome) {
      const failChip = _gmDetEl("button", {
        type: "button",
        className: "gmGuidedChoiceChip" + (curSaveOutcome === "failed" ? " is-active" : ""),
        "aria-pressed": String(curSaveOutcome === "failed"),
        "data-gm-trigger-save-outcome": "failed",
        "data-gm-trigger-choice-key": trigKey
      }, "Failed Save");
      failChip.addEventListener("click", () => {
        saveOutcomeByKey[trigKey] = curSaveOutcome === "failed" ? "" : "failed";
        onRefresh();
      });
      const savedChip = _gmDetEl("button", {
        type: "button",
        className: "gmGuidedChoiceChip" + (curSaveOutcome === "saved" ? " is-active" : ""),
        "aria-pressed": String(curSaveOutcome === "saved"),
        "data-gm-trigger-save-outcome": "saved",
        "data-gm-trigger-choice-key": trigKey
      }, "Saved");
      savedChip.addEventListener("click", () => {
        saveOutcomeByKey[trigKey] = curSaveOutcome === "saved" ? "" : "saved";
        onRefresh();
      });
      saveOutcomeRowEl = _gmDetEl("div", {
        className: "gmGuidedChoiceRow",
        role: "group",
        "aria-label": trig.name + " saving throw outcome",
        "data-gm-trigger-save-picker": trig.id
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Target save"),
        failChip,
        savedChip
      ]);
    }

    // Determine disabled state & descriptive aria-label
    let disableReason = "";
    if (trig.canAfford === false) {
      disableReason = trig.blockedReason || trig.affordReason || "Unavailable";
    } else if (hasChoices && selectedChoiceIds.length === 0) {
      disableReason = "select an option first";
    } else if (activeSecondarySpecs.length && !eligibleSecondary.length) {
      disableReason = "no eligible secondary target";
    } else if (activeSecondarySpecs.length && selectedSecondaryIds.length < 1) {
      disableReason = "select a secondary target";
    } else if (needsSaveOutcome && !curSaveOutcome) {
      disableReason = "select Failed Save or Saved first";
    }

    const useAttrs = {
      type: "button",
      className: "gmModalTriggerUseBtn",
      "data-gm-modal-trigger-use": trig.id,
      "data-gm-modal-trigger-actor": actorIdForTrigger
    };
    if (disableReason) {
      useAttrs.disabled = true;
      useAttrs["aria-label"] = "Use " + trig.name + " (" + disableReason + ")";
    }
    const useBtn = _gmDetEl("button", useAttrs, "Use");
    useBtn.addEventListener("click", () => {
      if (disableReason) return;
      if (typeof applyGmTriggeredFreeAction === "function") {
        const applyOpts = { encounterId: encounter.id };
        if (chosenSpendAmount !== undefined) applyOpts.spendAmount = chosenSpendAmount;
        if (primaryTargetId) applyOpts.primaryTargetId = primaryTargetId;
        if (hasChoices) applyOpts.selectedChoiceIds = selectedChoiceIds.slice();
        if (activeSecondarySpecs.length) applyOpts.secondaryTargetIds = selectedSecondaryIds.slice();
        if (needsSaveOutcome && curSaveOutcome) applyOpts.saveOutcome = curSaveOutcome;
        const dmgTypesCtx = Array.isArray(opts.damageTypes) ? opts.damageTypes.filter(Boolean) : undefined;
        applyOpts.context = {
          role: trig._eventTag === "onTakeDamage" ? "target" : "attacker",
          ...(dmgTypesCtx ? { damageTypes: dmgTypesCtx } : {})
        };
        const res = applyGmTriggeredFreeAction(actorIdForTrigger, trig, applyOpts);
        if (res && res.ok) {
          const detailParts = [];
          if (selectedChoiceOptions.length) {
            detailParts.push(selectedChoiceOptions.map(o => _gmDetResolveTriggerText(o.label || o.id, actorObj)).join(" + "));
          }
          if (activeSecondarySpecs.length && selectedSecondaryIds.length) {
            const secNames = selectedSecondaryIds.map(sid => byId.get(sid)?.name || "Target");
            detailParts.push("→ " + secNames.join(", "));
          }
          if (needsSaveOutcome && curSaveOutcome) {
            detailParts.push(curSaveOutcome === "saved" ? "Saved" : "Failed Save");
          }
          let trigSaveMeta = null;
          if (needsSaveOutcome && curSaveOutcome) {
            const rawSaveAb = trig.save?.ability || activeRiders.find(r => r?.save?.ability)?.save?.ability || "";
            const fullSaveAb = rawSaveAb ? (_normalizeCastingAbilityName(rawSaveAb) || String(rawSaveAb)) : "";
            const rawDc = trig.save?.dc ?? activeRiders.find(r => r?.save?.dc != null)?.save?.dc ?? null;
            const dcVal = (rawDc !== null && rawDc !== undefined && Number.isFinite(Number(rawDc))) ? Math.trunc(Number(rawDc)) : null;
            const trigHalf = Boolean(trig.save?.halfOnSuccess || String(trig.save?.saveEffect || "").toLowerCase() === "half");
            const trigDmgNotation = String(trig.save?.damage || trig.damageFormula || "").trim();
            const trigStateChanges = [];
            if (Array.isArray(res.primaryDamageResults)) {
              for (const pd of res.primaryDamageResults) {
                if (!pd) continue;
                const pdAmt = pd.mitigation && Number.isFinite(Number(pd.mitigation.finalAmount))
                  ? Math.max(0, Math.trunc(Number(pd.mitigation.finalAmount)))
                  : Math.max(0, Math.trunc(Number(pd.damageInput || pd.amount) || 0));
                trigStateChanges.push({
                  label: (pd.combatantName || "Target") + " HP",
                  detail: (Number.isFinite(Number(pd.hp)) ? ("→ " + pd.hp + " HP ") : "") + "(−" + pdAmt + ")"
                });
              }
            }
            if (Array.isArray(res.primaryRiderResults)) {
              for (const pr of res.primaryRiderResults) {
                if (!pr) continue;
                if (pr.condition?.name) trigStateChanges.push({ label: "Condition", detail: "+" + pr.condition.name });
                else if (pr.note) trigStateChanges.push({ label: "Effect", detail: String(pr.note) });
              }
            }
            if (Array.isArray(res.secondaryTargetResults)) {
              for (const sr of res.secondaryTargetResults) {
                if (!sr) continue;
                trigStateChanges.push({
                  label: (sr.combatantName || "Secondary target"),
                  detail: "−" + Math.max(0, Math.trunc(Number(sr.damageToHp) || 0)) + " HP"
                });
              }
            }
            const costLbl = chosenSpendAmount !== undefined
              ? (chosenSpendAmount + " " + (trig.pointPool === "force" ? "Force" : (trig.pointPool === "tech" ? "Tech" : "Focus")))
              : (trig.costLabel || "Free");
            if (costLbl && costLbl !== "Free") trigStateChanges.push({ label: "Cost", detail: costLbl });
            trigSaveMeta = {
              outcome: curSaveOutcome === "saved" ? "success" : "fail",
              ability: fullSaveAb,
              dc: dcVal,
              saveEffect: trigHalf ? "half" : "none",
              halfOnSuccess: trigHalf,
              damageNotation: trigDmgNotation,
              riders: activeRiders.map(r => ({
                timing: String(r?.timing || "").trim().toLowerCase() === "onsave" ? "onSave" : "onFailedSave",
                condition: r?.condition ? String(r.condition) : undefined,
                speedPenalty: r?.speedPenalty,
                secondaryTarget: r?.secondaryTarget,
                note: (r?.note || r?.summary) ? String(r.note || r.summary) : undefined
              })),
              actorId: actorIdForTrigger,
              targetCombatantId: primaryTargetId || "",
              targetName: (primaryTargetId && byId.get(primaryTargetId)?.name) || "",
              featureName: trig.name,
              stateChanges: trigStateChanges
            };
          }
          state.appliedTriggerIds = [...(state.appliedTriggerIds || []), trigKey];
          state.appliedTriggerLog = [...(state.appliedTriggerLog || []), {
            key: trigKey,
            id: trig.id,
            name: trig.name,
            detailLabel: detailParts.join(" "),
            combatantId: actorIdForTrigger,
            combatantName: res.combatantName || actorName,
            costLabel: chosenSpendAmount !== undefined
              ? (chosenSpendAmount + " " + (trig.pointPool === "force" ? "Force" : (trig.pointPool === "tech" ? "Tech" : "Focus")))
              : (trig.costLabel || "Free"),
            stepTag,
            saveResolutionMeta: trigSaveMeta
          }];
          if (Array.isArray(res.followUpTriggers) && res.followUpTriggers.length) {
            const existingF = Array.isArray(state.postFollowUpTriggers) ? state.postFollowUpTriggers.slice() : [];
            for (const ft of res.followUpTriggers) {
              if (!ft || !ft.id) continue;
              existingF.push(Object.assign({}, ft, {
                _actorId: actorIdForTrigger,
                _actorName: res.combatantName || actorName
              }));
            }
            state.postFollowUpTriggers = existingF;
          }
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback((res.combatantName || actorName || "Combatant") + " used " + trig.name + ".");
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          onRefresh();
        }
      }
    });

    const skipBtn = _gmDetEl("button", {
      type: "button",
      className: "gmModalTriggerSkipBtn",
      "data-gm-modal-trigger-skip": trig.id,
      "data-gm-modal-trigger-actor": actorIdForTrigger
    }, "Skip");
    skipBtn.addEventListener("click", () => {
      state.skippedTriggerIds = [...(state.skippedTriggerIds || []), trigKey];
      onRefresh();
    });

    const nameBtn = _gmDetEl("button", {
      type: "button",
      className: "ruleLink gmModalTriggerNameBtn"
    }, trig.name);
    nameBtn.addEventListener("click", () => _gmDetOpenTriggerInfo(trig, actorObj, nameBtn));

    const eventBadgeText = trig._eventTag === "onKill"
      ? "On Kill"
      : (trig._eventTag === "onTakeDamage"
          ? "On Damage Taken"
          : (trig._eventTag === "crossFeatureTrigger" ? "Follow-up" : ""));
    const summaryText = trig.summary ? _gmDetResolveTriggerText(trig.summary, actorObj) : "";

    return _gmDetEl("div", {
      className: "gmModalTriggerRow" + (trig.canAfford === false ? " is-unavailable" : ""),
      "data-gm-modal-trigger-id": trig.id,
      "data-gm-modal-trigger-event": trig._eventTag || trig.event || ""
    }, [
      _gmDetEl("div", { className: "gmModalTriggerInfo" }, [
        showActorBadge && actorName ? _gmDetEl("span", { className: "gmTargetStatBadge is-save" }, actorName) : null,
        eventBadgeText ? _gmDetEl("span", { className: "gmTargetStatBadge" }, eventBadgeText) : null,
        nameBtn,
        trig.costLabel ? _gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, trig.costLabel) : null,
        summaryText ? _gmDetEl("span", { className: "gmModalTriggerSummary" }, summaryText) : null,
        choiceRowEl,
        secondaryPickerEl,
        saveOutcomeRowEl
      ]),
      _gmDetEl("div", { className: "gmModalTriggerActions" }, [varCostEl, useBtn, skipBtn])
    ]);
  });

  const appliedRows = appliedForStep.map(entry => {
    const undoBtn = typeof undoGmEncounter === "function" ? (() => {
      const ub = _gmDetEl("button", {
        type: "button",
        className: "gmModalTriggerUndoBtn",
        "data-gm-modal-trigger-undo": entry.id
      }, "Undo");
      ub.addEventListener("click", () => {
        undoGmEncounter(encounter.id);
        state.appliedTriggerIds = (state.appliedTriggerIds || []).filter(k => k !== entry.key && k !== entry.id);
        state.appliedTriggerLog = (state.appliedTriggerLog || []).filter(e => e !== entry);
        state.step1AcBonusById = {};
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Undid " + entry.name + ".");
        }
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        onRefresh();
      });
      return ub;
    })() : null;

    const infoChildren = [
      _gmDetEl("span", { className: "gmModalTriggerAppliedText" },
        "Used: " + (showActorBadge && entry.combatantName ? (entry.combatantName + " · ") : "") +
        entry.name +
        (entry.detailLabel ? (" — " + entry.detailLabel) : "") +
        (entry.costLabel && entry.costLabel !== "Free" ? (" (" + entry.costLabel + ")") : ""))
    ];
    if (entry.saveResolutionMeta) {
      const tm = entry.saveResolutionMeta;
      const srcCtx = _gmResolveActorContext(encounter, tm.actorId || entry.combatantId || "");
      const defCtx = _gmResolveActorContext(encounter, tm.targetCombatantId || "");
      const resModel = buildSaveResolutionResultModel(srcCtx.profile, srcCtx.session, {
        perspective: "source",
        outcome: tm.outcome,
        ability: tm.ability,
        dc: tm.dc,
        saveEffect: tm.saveEffect,
        halfOnSuccess: tm.halfOnSuccess,
        damage: tm.damageNotation ? { notation: tm.damageNotation, saveEffect: tm.saveEffect, halfOnSuccess: tm.halfOnSuccess } : undefined,
        riders: tm.riders,
        targetProfile: defCtx.profile,
        targetSession: defCtx.session,
        targetName: tm.targetName,
        featureName: tm.featureName,
        stateChanges: tm.stateChanges
      });
      const secEl = _gmRenderSaveResolutionModelSection(resModel, {
        heading: (tm.targetName ? (tm.targetName + " · ") : "") + (tm.ability ? (tm.ability + " Save") : "Save Resolution"),
        encounterId: encounter.id,
        actorId: tm.actorId || entry.combatantId || ""
      });
      if (secEl) infoChildren.push(secEl);
    }

    const bodyEl = entry.saveResolutionMeta
      ? _gmDetEl("div", { className: "weaponRiderMain" }, [
          _gmDetEl("div", { className: "gmModalTriggerInfo" }, [infoChildren[0]]),
          ...infoChildren.slice(1)
        ])
      : _gmDetEl("div", { className: "gmModalTriggerInfo" }, infoChildren);

    return _gmDetEl("div", {
      className: "gmModalTriggerRow is-applied",
      "data-gm-modal-trigger-applied": entry.id
    }, [
      bodyEl,
      undoBtn ? _gmDetEl("div", { className: "gmModalTriggerActions" }, [undoBtn]) : null
    ]);
  });

  return _gmDetEl("div", {
    className: "gmModalTriggerStrip",
    "data-gm-modal-triggers": stepTag
  }, [
    _gmDetEl("span", { className: "gmTargetFieldLabel" }, opts.heading || "Triggered Free Actions"),
    ...rows,
    ...appliedRows
  ]);
}

function renderGmActionResolutionModal(encounter = null) {
  if (typeof withEffectCache === "function") {
    return withEffectCache(() => _renderGmActionResolutionModalInner(encounter));
  }
  return _renderGmActionResolutionModalInner(encounter);
}

function _renderGmActionResolutionModalInner(encounter = null) {
  if (typeof document === "undefined") return null;
  const st = _gmDetailUi.targetPanel;
  const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || encounter || null;
  if (!st || !liveEnc || st.encounterId !== liveEnc.id) {
    const existing = document.getElementById("gmActionResolutionModal");
    if (existing && existing.open && typeof existing.close === "function") {
      try { existing.close(); } catch {}
    }
    return null;
  }

  const dlg = _ensureGmActionResolutionDialog();
  if (!dlg) return null;

  const rerenderModal = () => {
    const freshEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || liveEnc;
    renderGmActionResolutionModal(freshEnc);
  };

  if (st.standardActionKind && typeof _renderGmStandardActionModalContent === "function") {
    return _renderGmStandardActionModalContent(dlg, st, liveEnc, rerenderModal);
  }
  if (st.actionSpec?.kind === "contestedCheck" && st.actionSpec?.grant?.contestedCheck) {
    return _renderGmStandaloneContestedModalContent(dlg, st, liveEnc, rerenderModal);
  }

  // Resolve squad context if opened from a Squad Turn View
  const combatants = Array.isArray(liveEnc.combatants) ? liveEnc.combatants : [];
  const squadMembers = st.squadId
    ? combatants
        .filter(c => c && c.squadId === st.squadId && !c.staged)
        .slice()
        .sort((a, b) => (Number(a.squadMemberIndex) || 9999) - (Number(b.squadMemberIndex) || 9999))
        .map((c, idx) => ({ id: c.id, name: c.name, defeated: Boolean(c.defeated), memberNumber: idx + 1, combatant: c }))
    : [];
  if (squadMembers.length) {
    const activeSqMembers = squadMembers.filter(m => !m.defeated);
    if (activeSqMembers.length && !activeSqMembers.some(m => m.id === st.actorId)) {
      st.actorId = activeSqMembers[0].id;
      st.step1AcBonusById = {};
    }
  }

  const actorCombatant = combatants.find(c => c && c.id === st.actorId) || null;
  const actorEvalCtx = actorCombatant && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actorCombatant, liveEnc) : null;
  const actorCanSpendInsp = Boolean(actorEvalCtx && canSpendInspiration(actorEvalCtx.profile, actorEvalCtx.session));
  if (!actorCanSpendInsp && st.spendInspiration) st.spendInspiration = false;
  const actorHelpAdv = actorCombatant?.turnEconomy?.helpAdvantage || null;
  const actorCanUseHelpAdv = Boolean(actorHelpAdv && actorHelpAdv.kind === "weaponAttack" && !actorHelpAdv.consumed);
  if (!actorCanUseHelpAdv && st.useHelpAdvantage) st.useHelpAdvantage = false;
  const actorEcon = actorCombatant && typeof resolveGmTurnActionEconomy === "function"
    ? resolveGmTurnActionEconomy(actorCombatant, null, { encounter: liveEnc })
    : null;

  const ev = _gmDetEvaluateModalState(st, liveEnc);
  const guided = ev?.guided || _gmDetBuildGuidedModel(st, liveEnc);
  const spec = ev?.spec || guided?.spec || st.actionSpec || {};
  const roll = guided?.step2?.roll || null;
  const rawEffectiveMode = guided ? guided.step2.mode : st.mode;
  const effectiveDamageType = guided ? (guided.step2.actionSpecForResolve?.damageType || "") : st.damageType;
  const isRuleBacked = Boolean(guided ? guided.isRuleBacked : st.isRuleBacked);
  st.isRuleBacked = isRuleBacked;
  st.damageType = effectiveDamageType;
  if (guided && !st.useManualAmount) {
    st.amount = Math.max(0, Math.trunc(Number(guided.step2.useAverageAmount) || 0));
  }

  const livePolicySpec = Object.assign({}, st.actionInput || {}, st.actionSpec || {}, spec, {
    targetScope: spec.targetScope || st.actionSpec?.targetScope || st.actionInput?.targetScope || "",
    resolutionKind: spec.resolutionKind || st.actionSpec?.resolutionKind || st.actionInput?.resolutionKind || "",
    delivery: spec.delivery || st.actionSpec?.delivery || st.actionInput?.delivery || "",
    effect: spec.effect || st.actionSpec?.effect || st.actionInput?.effect || "",
    formula: spec.formula || st.actionSpec?.formula || st.actionInput?.formula || "",
    toggleEffect: spec.toggleEffect || st.actionSpec?.toggleEffect || st.actionInput?.toggleEffect || null
  });
  const effectiveMode = (!st.manualModeOverride && (livePolicySpec.effect === "rollHeal" || livePolicySpec.effect === "applyTempHP"))
    ? (livePolicySpec.effect === "rollHeal" ? "heal" : "temp")
    : rawEffectiveMode;
  st.mode = effectiveMode;
  const actionPolicy = (typeof resolveGmActionTargetUiPolicy === "function")
    ? resolveGmActionTargetUiPolicy(livePolicySpec, { effectiveMode, manualModeOverride: st.manualModeOverride })
    : {
        surface: "targeted",
        showTargetPicker: true,
        allowedTargetGroup: "all",
        excludeSelf: false,
        autoBindSelf: false,
        showAmountStep: effectiveMode !== "effect",
        showReadyReactions: true,
        showManualOverride: true,
        needsModal: true,
        targetScope: "",
        resolutionKind: "",
        disposition: spec.disposition || "hostile",
        effectiveMode
      };
  dlg.dataset.gmActionSurface = actionPolicy.surface;
  const showTargetPicker = Boolean(actionPolicy.showTargetPicker);
  const isSelfOnly = Boolean(actionPolicy.autoBindSelf);
  const isFriendlyOnly = actionPolicy.surface === "friendlyTargets";
  const excludeSelf = Boolean(actionPolicy.excludeSelf);
  const showAmountStep = Boolean(actionPolicy.showAmountStep);
  const showReadyReactions = Boolean(actionPolicy.showReadyReactions);
  const showManualOverride = Boolean(actionPolicy.showManualOverride);
  if (isSelfOnly) {
    const selfIdStr = st.actorId ? String(st.actorId) : "";
    st.selectedTargetIds = selfIdStr ? [selfIdStr] : [];
    st.autoSelectedReason = selfIdStr ? "self" : "";
  }

  const isAttackStep = Boolean(spec.delivery === "attack" && spec.attackBonus !== null && spec.attackBonus !== undefined);
  const isSaveStep = !isAttackStep && Boolean(spec.saveAbility);
  const requiresRollDecision = ev ? Boolean(ev.requiresRollDecision) : (isAttackStep || isSaveStep);
  const saveForHalf = Boolean(guided?.step2?.roll?.saveForHalf ?? spec.saveForHalf ?? isSaveStep);

  const actorCrbRes = (isAttackStep && actorEvalCtx?.profile && actorEvalCtx?.session)
    ? resolveConsumableRollBonuses(actorEvalCtx.profile, actorEvalCtx.session, { domain: "attack" })
    : { eligible: [] };
  const eligibleCrbs = Array.isArray(actorCrbRes?.eligible) ? actorCrbRes.eligible : [];
  const eligibleCrbIdSet = new Set(eligibleCrbs.map(it => String(it?.id || "")).filter(Boolean));
  st.selectedConsumableBonusIds = (Array.isArray(st.selectedConsumableBonusIds) ? st.selectedConsumableBonusIds : [])
    .map(id => String(id || "").trim())
    .filter(id => id && eligibleCrbIdSet.has(id));
  const selectedCrbIdSet = new Set(st.selectedConsumableBonusIds);
  const selectedCrbs = eligibleCrbs.filter(it => it && it.id && selectedCrbIdSet.has(String(it.id)));
  const crbCalc = selectedCrbs.length
    ? computeSelectedConsumableRollBonuses(selectedCrbs)
    : { flatBonus: 0, bonusDice: [], summaryLabel: "" };

  const baseLiveAttackBonus = (roll?.attackBonus !== null && roll?.attackBonus !== undefined)
    ? roll.attackBonus
    : spec.attackBonus;
  const liveAttackBonus = (baseLiveAttackBonus !== null && baseLiveAttackBonus !== undefined)
    ? (Math.trunc(Number(baseLiveAttackBonus)) + Math.trunc(Number(crbCalc.flatBonus) || 0))
    : baseLiveAttackBonus;
  const baseLiveAttackDisplay = String(
    roll?.attackBonusDisplay ||
    guided?.step1?.attack?.display ||
    spec.attackBonusDisplay ||
    (baseLiveAttackBonus !== null && baseLiveAttackBonus !== undefined ? _gmDetSigned(baseLiveAttackBonus) : "")
  ).trim();
  const structuredAttackDice = Array.isArray(roll?.attackBonusDice) && roll.attackBonusDice.length
    ? roll.attackBonusDice
    : (Array.isArray(spec.attackBonusDice) ? spec.attackBonusDice : []);
  const baseAttackDiceTokens = structuredAttackDice.map(d => {
    const raw = (d && typeof d === "object")
      ? (d.formula || d.die || "")
      : String(d || "");
    const clean = String(raw || "").trim().replace(/\s+/g, "").replace(/^-/, "\u2212");
    if (!clean) return "";
    return /^[+\u2212]/.test(clean) ? clean : ("+" + clean);
  }).filter(Boolean);
  const mergedAttackDiceTokens = baseAttackDiceTokens.slice();
  for (const d of (Array.isArray(crbCalc.bonusDice) ? crbCalc.bonusDice : [])) {
    const clean = String(d || "").trim().replace(/^-/, "\u2212");
    if (!clean) continue;
    mergedAttackDiceTokens.push(/^[+\u2212]/.test(clean) ? clean : ("+" + clean));
  }
  const liveAttackDisplay = (liveAttackBonus !== null && liveAttackBonus !== undefined)
    ? (selectedCrbs.length > 0
        ? formatToHitDisplay(liveAttackBonus, mergedAttackDiceTokens)
        : (baseLiveAttackDisplay || formatToHitDisplay(liveAttackBonus, [])))
    : "";

  // Header readout
  const readoutBits = [];
  if (actorCombatant?.name) readoutBits.push(actorCombatant.name);
  if (liveAttackBonus !== null && liveAttackBonus !== undefined && liveAttackDisplay) {
    readoutBits.push(liveAttackDisplay + " to hit");
  }
  if (spec.saveAbility) {
    readoutBits.push((spec.saveDc ? ("DC " + spec.saveDc + " ") : "") + spec.saveAbility + " save");
  }
  const formulaBit = roll?.hitFormula || spec.damageFormula || "";
  if (formulaBit) {
    readoutBits.push(formulaBit + (roll?.damageType ? (" " + roll.damageType) : ""));
  }

  const slotBadgeText = st.readiedRelease
    ? "Readied · Reaction spent"
    : (actorEcon
    ? (actorEcon.attackActionActive && actorEcon.attacksPerAction > 1
        ? ((actorEcon.hasMultiattack ? "Multiattack " : "Attack ") + actorEcon.attacksRemainingInAction + "/" + actorEcon.attacksPerAction)
        : (spec.zone === "bonus"
            ? ("Bonus " + actorEcon.bonusActionsRemaining + "/" + actorEcon.bonusActionsMax)
            : (spec.zone === "reaction"
                ? (actorEcon.reactionUsed ? "Reaction Used" : "Reaction Ready")
                : ("Action " + actorEcon.actionsRemaining + "/" + actorEcon.actionsMax))))
    : "");

  const closeBtn = _gmDetEl("button", {
    type: "button",
    id: "gmActionModalCloseBtn",
    className: "dialogClose",
    "aria-label": "Close action resolution dialog"
  });
  closeBtn.appendChild(_gmDetCreateCloseCrossSvg());
  closeBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  const modalMaState = st.readiedRelease
    ? null
    : (actorEcon?.multiattackState || (actorCombatant && typeof resolveGmMultiattackState === "function" ? resolveGmMultiattackState(actorCombatant) : null));
  const isFlatMultiattack = Boolean(st.multiattackContext && modalMaState && modalMaState.hasMultiattack && !modalMaState.hasStructuredSpec && actorEcon);
  const flatSubsResolved = isFlatMultiattack
    ? (Array.isArray(st.flatMultiattackSubActions) && st.flatMultiattackSubActions.length
        ? st.flatMultiattackSubActions
        : _gmDetResolveMultiattackStepActions(actorCombatant, {
            category: "anyAttack",
            count: Math.max(2, Number(modalMaState.attackCount) || 2)
          }))
    : [];
  const flatRemAtks = isFlatMultiattack
    ? (actorEcon.attackActionActive
        ? Math.max(0, Number(actorEcon.attacksRemainingInAction) || 0)
        : Math.max(2, Number(modalMaState.attackCount) || Number(actorEcon.attacksPerAction) || 2))
    : 0;
  const flatTotalAtks = isFlatMultiattack
    ? Math.max(2, Number(actorEcon.attacksPerAction) || Number(modalMaState.attackCount) || 2)
    : 0;
  const flatMaUsesInlineOnly = Boolean(isFlatMultiattack && flatSubsResolved.length < 2);
  let inlineMaBadgeEl = null;
  if (isFlatMultiattack) {
    inlineMaBadgeEl = _gmDetEl("span", {
      id: flatMaUsesInlineOnly ? "gmModalMultiattackBar" : "gmActionModalMaBadge",
      className: "gmTargetStatBadge is-gold gmModalMaInlineBadge"
    }, "MULTIATTACK · " + flatRemAtks + "/" + flatTotalAtks + " left");
  } else if (modalMaState && modalMaState.hasStructuredSpec && modalMaState.activeMode) {
    const structRem = (modalMaState.remainingQuotas || []).reduce((s, q) => s + Math.max(0, Number(q.remaining) || 0), 0);
    const structTot = (modalMaState.remainingQuotas || []).reduce((s, q) => s + Math.max(0, Number(q.count) || 0), 0);
    inlineMaBadgeEl = _gmDetEl("span", {
      id: "gmActionModalMaBadge",
      className: "gmTargetStatBadge is-gold gmModalMaInlineBadge"
    }, "MULTIATTACK · " + structRem + "/" + structTot + " left");
  }

  const header = _gmDetEl("header", { className: "top dialogHeader gmActionModalHeader" }, [
    _gmDetEl("div", { className: "gmActionModalTitleWrap" }, [
      _gmDetEl("div", { className: "gmActionModalTitleRow" }, [
        _gmDetEl("h2", { id: "gmActionModalTitle", className: "gmActionModalTitle" }, (spec.name || "Resolve Action") + ((spec.isSustainedReactivation || st.actionInput?.isSustainedReactivation) && !/0 pts/i.test(spec.name || "") ? " (Sustain · 0 pts)" : "")),
        slotBadgeText ? _gmDetEl("span", {
          id: "gmActionModalSlotBadge",
          className: "gmTargetStatBadge" + (ev && !ev.slotGate?.allowed ? " is-gold" : " is-save")
        }, slotBadgeText) : null,
        inlineMaBadgeEl
      ]),
      readoutBits.length ? _gmDetEl("div", { className: "gmTargetReadoutLine" }, readoutBits.join(" · ")) : null
    ]),
    closeBtn
  ]);
  const showMaBranchPicker = Boolean(
    modalMaState &&
    modalMaState.hasStructuredSpec &&
    modalMaState.modes.length >= 2 &&
    (st.multiattackBranchPickerOpen || (st.multiattackContext && !modalMaState.activeMode))
  );

  // Pass M7p.39l / M8p.52f: Pure Phased Menu-Evolution + Dynamic N-Step Pipeline Flow Model
  const flow = typeof buildGmActionResolutionFlowModel === "function"
    ? buildGmActionResolutionFlowModel(liveEnc, ev, {
        actorId: st.actorId,
        selectedTargetIds: st.selectedTargetIds,
        selectedChoiceIds: st.selectedChoiceIds,
        includeKill: Boolean(st.includeKill),
        autoSelectedReason: st.autoSelectedReason,
        activeStep: st.activeStep,
        showMaBranchPicker,
        squadMemberCount: squadMembers.filter(m => !m.defeated).length,
        hasOutcome: Boolean(st.lastOutcome && st.lastOutcome.ok),
        isFollowUpAttack: Boolean(st.isFollowUpAttack),
        followUpDepth: Math.max(0, Math.trunc(Number(st.followUpDepth) || 0)),
        followUpContext: st.followUpContext || null,
        hasConsumableRollBonuses: eligibleCrbs.length > 0,
        isEnhancedShotOverride: (st.isEnhancedShotOverride === true || st.isEnhancedShotOverride === false) ? st.isEnhancedShotOverride : null,
        selectedDiceTradeoffs: (st.selectedDiceTradeoffs && typeof st.selectedDiceTradeoffs === "object") ? st.selectedDiceTradeoffs : {},
        selectedSaveAbilities: (st.selectedSaveAbilities && typeof st.selectedSaveAbilities === "object") ? st.selectedSaveAbilities : {},
        selectedDcFormulas: (st.selectedDcFormulas && typeof st.selectedDcFormulas === "object") ? st.selectedDcFormulas : {},
        riderSaveOutcomes: (st.riderSaveOutcomes && typeof st.riderSaveOutcomes === "object") ? st.riderSaveOutcomes : {},
        activeDamageGrantKeys: Array.isArray(st.activeDamageGrantKeys) ? st.activeDamageGrantKeys : []
      })
    : {
        activeStep: (st.lastOutcome && st.lastOutcome.ok) ? "outcome" : "roll",
        skipPrepareStep: false,
        skipRollStep: !requiresRollDecision,
        skipResolveStep: Boolean(ev?.allOutcomesSelected && ev?.allMissedOrZero),
        hasPreAttackChoices: false,
        isTargetAutoLocked: false,
        hasOnMissRiders: false,
        legalPostRiders: [],
        resourcePlan: spec.resourcePlan || null,
        resourceBlockers: Array.isArray(spec.resourcePlan?.blockers) ? spec.resourcePlan.blockers : [],
        resourceSummaryItems: Array.isArray(spec.resourcePlan?.summaryItems) ? spec.resourcePlan.summaryItems : [],
        activePipeline: null,
        stepIds: [],
        diceTradeoffOptions: [],
        activeDiceTradeoffs: [],
        riderSaveItems: [],
        damageProjection: null,
        loadedAmmoSummary: null,
        breadcrumbs: [],
        canGoBack: false,
        backStepId: null
      };
  const buildGmLoadedAmmoSummaryText = (flowObj, postCommit = false) => {
    const plan = flowObj?.loadedAmmoSummary || flowObj?.resourcePlan || {};
    if (plan.manualAmmoCost) return "Ammunition cost unspecified. Track this use manually.";
    if (Number(plan.reloadCap) > 0 && plan.loadedShots !== undefined && plan.loadedShots !== null) {
      if (postCommit) return "Loaded ammunition: " + plan.loadedShots + "/" + plan.reloadCap + " remaining";
      return (Number(plan.loadedAmmoSpend) > 0 ? (plan.loadedAmmoSpend + " ammunition \u00b7 ") : "") + plan.loadedShots + "/" + plan.reloadCap + " loaded";
    }
    if (plan.perShotAmmoName && plan.perShotCarried !== undefined && plan.perShotCarried !== null) {
      return "Ammunition: " + plan.perShotAmmoName + " (" + plan.perShotCarried + " carried)";
    }
    return "";
  };
  const appendGmPersistentAmmoSummary = (flowObj, postCommit = false) => {
    const txt = buildGmLoadedAmmoSummaryText(flowObj, postCommit);
    if (!txt) return null;
    return _gmDetEl("p", {
      id: "gmActionModalAmmo",
      className: "weaponAttackAmmo muted",
      "data-gm-ammo-summary": "true"
    }, txt);
  };
  const appendGmSingleValidationPrompt = (msg) => {
    return _gmDetEl("p", {
      id: "gmActionModalValidation",
      className: "weaponAttackAmmo is-blocked",
      "data-gm-validation-prompt": "true",
      role: "alert",
      hidden: !msg
    }, msg || "");
  };
  const _gmFullAbilityName = (raw) => {
    const s = String(raw || "").trim();
    if (!s) return "";
    const map = {
      str: "Strength", strength: "Strength",
      dex: "Dexterity", dexterity: "Dexterity",
      con: "Constitution", constitution: "Constitution",
      int: "Intelligence", intelligence: "Intelligence",
      wis: "Wisdom", wisdom: "Wisdom",
      cha: "Charisma", charisma: "Charisma"
    };
    return map[s.toLowerCase()] || s;
  };
  const _gmApplyDiceTradeoffProjection = (baseFormula, dpProj, activeTradeoffs, primaryDmgType) => {
    const baseStr = String(baseFormula || "").trim();
    if (!dpProj || !Number.isFinite(Number(dpProj.dieSize)) || Number(dpProj.dieSize) <= 0) return baseStr;
    const remDice = Math.max(0, Math.trunc(Number(dpProj.remainingDice) || 0));
    const dieSize = Math.trunc(Number(dpProj.dieSize) || 0);
    if (remDice <= 0) return baseStr;
    const actDt = Array.isArray(activeTradeoffs) && activeTradeoffs.length ? activeTradeoffs[0] : null;
    const poolInfo = actDt && Array.isArray(flow?.diceTradeoffOptions)
      ? (flow.diceTradeoffOptions.find(d => d && d.key === actDt.key)?.sourcePoolInfo || null)
      : null;
    const dtTypeRaw = String(poolInfo?.damageType || primaryDmgType || "").trim().toLowerCase();
    const dtType = dtTypeRaw === "weapon" ? String(primaryDmgType || "kinetic").trim().toLowerCase() : dtTypeRaw;
    if (baseStr && typeof parseDiceFormula === "function" && typeof formatGroupedDamageNotation === "function") {
      const parsedBase = parseDiceFormula(baseStr, { allowSuffix: true });
      if (parsedBase && (parsedBase.terms.length || parsedBase.bonus !== 0)) {
        const comps = [
          { terms: parsedBase.terms, bonus: parsedBase.bonus, damageType: String(primaryDmgType || "").trim().toLowerCase() },
          { terms: [{ count: remDice, die: dieSize }], bonus: 0, damageType: dtType }
        ];
        const combined = formatGroupedDamageNotation(comps);
        if (combined) return combined;
      }
    }
    const remStr = dpProj.remainingFormula || (remDice + "d" + dieSize);
    return baseStr ? (baseStr + " + " + remStr) : remStr;
  };
  const hasDetonationModeChoice = Boolean(
    !st.lastOutcome &&
    spec.sourceKind === "consumable" &&
    Array.isArray(spec.detonationModes) &&
    spec.detonationModes.includes("impact") &&
    spec.detonationModes.includes("timer")
  );
  const isTimerPrimeMode = Boolean(hasDetonationModeChoice && st.detonationMode === "timer");
  if (isTimerPrimeMode) {
    flow.activeStep = "resolve";
    flow.skipPrepareStep = true;
    flow.skipRollStep = true;
    flow.canGoBack = false;
    flow.backStepId = null;
    flow.breadcrumbs = [];
  } else {
    if (!showTargetPicker && flow.activeStep === "prepare" && !flow.hasPreAttackChoices && !showMaBranchPicker && squadMembers.filter(m => !m.defeated).length <= 1) {
      flow.activeStep = flow.skipRollStep ? "resolve" : "roll";
    }
    if (!showTargetPicker && flow.activeStep === "resolve" && flow.skipRollStep && !flow.hasPreAttackChoices && !showMaBranchPicker && squadMembers.filter(m => !m.defeated).length <= 1 && !(Array.isArray(flow.stepIds) && flow.stepIds.some(id => id === "preAttackContest" || id === "postHitDamage" || id === "riderSaves"))) {
      flow.canGoBack = false;
      flow.backStepId = null;
    }
  }
  dlg.dataset.gmActiveStep = flow.activeStep;

  const bodySections = [];
  if (st.readiedRelease) {
    bodySections.push(_gmDetEl("div", {
      className: "auditCard is-missing",
      role: "status",
      "data-gm-readied-release": "true"
    }, "Readied release: Reaction spent — single action/attack only (no Extra Attack or Multiattack; no additional action slot deducted)." + (st.readiedTrigger ? (" Trigger: " + st.readiedTrigger) : "")));
  }
  const _bannerDwSpec = (spec.delegatedWeaponSpec && typeof spec.delegatedWeaponSpec === "object")
    ? spec.delegatedWeaponSpec
    : ((st.actionSpec && st.actionSpec.delegatedWeaponSpec && typeof st.actionSpec.delegatedWeaponSpec === "object") ? st.actionSpec.delegatedWeaponSpec : null);
  const _bannerDwCost = _bannerDwSpec?.costSpec || null;
  const _bannerOnHit = Array.isArray(spec.delegatedOnHit) && spec.delegatedOnHit.length
    ? spec.delegatedOnHit
    : (Array.isArray(_bannerDwSpec?.modifiers?.onHit) && _bannerDwSpec.modifiers.onHit.length
        ? _bannerDwSpec.modifiers.onHit
        : (Array.isArray(st.actionSpec?.delegatedOnHit) ? st.actionSpec.delegatedOnHit : []));
  if (_bannerDwSpec) {
    const _dSrcNames = {
      superiorityMastery: "Superiority Mastery",
      splashFighter: "Splashclass",
      knowledgeUnbound: "Knowledge Unbound"
    };
    const _dFreeFallback = Boolean(_bannerDwCost ? _bannerDwCost.freeD4Fallback : (spec.freeD4Fallback ?? st.actionSpec?.freeD4Fallback));
    const _dFreeSrc = String((_bannerDwCost && _bannerDwCost.freeD4Source) || spec.freeD4Source || st.actionSpec?.freeD4Source || "").trim();
    const _dFreeLabel = String((_bannerDwCost && _bannerDwCost.freeD4Label) || spec.freeD4Label || st.actionSpec?.freeD4Label || "").trim();
    const _dDie = String((_bannerDwCost && _bannerDwCost.effectiveSupDie) || spec.effectiveSupDie || "").trim();
    const _dPool = String((_bannerDwCost && _bannerDwCost.pool) || "").toLowerCase();
    const _dCostText = (_dPool === "superiority" && _dFreeFallback)
      ? (_dFreeLabel || ("Free d4 (" + (_dSrcNames[_dFreeSrc] || "Free d4") + ")"))
      : (_dPool === "superiority"
          ? ((Number(_bannerDwCost.amount) || 1) + " Superiority Die" + (_dDie ? (" (" + _dDie + ")") : ""))
          : (String(_bannerDwCost?.pool || "") ? ((Number(_bannerDwCost.amount) || 1) + " " + String(_bannerDwCost.pool)) : ""));
    const _dChildren = [];
    const _dLink = _gmDetEl("button", {
      type: "button",
      className: "ruleLink",
      "data-gm-delegated-grant-link": "true"
    }, String(_bannerDwSpec.name || spec.delegatedFrom || "Delegated attack"));
    _dLink.addEventListener("click", ev => {
      const src = _bannerDwSpec.source || { kind: "maneuver", name: _bannerDwSpec.baseName || _bannerDwSpec.name || spec.delegatedFrom || "" };
      const _lCmb = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === st.actorId) || null;
      const _lCtx = _lCmb && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(_lCmb, liveEnc) : null;
      if (typeof openRuleElement === "function" && openRuleElement(src, ev?.currentTarget || null, { profile: _lCtx?.profile || null, session: _lCtx?.session || null })) return;
      if (typeof showInfo === "function") {
        showInfo(String(_bannerDwSpec.name || spec.delegatedFrom || "Delegated attack"), [["Timing", String(_bannerDwSpec.zone || spec.zone || "Special")]], String(_bannerDwSpec.summary || ""));
      }
    });
    _dChildren.push(_dLink);
    if (_dCostText) {
      _dChildren.push(_gmDetEl("span", {
        className: "actionCostPill" + (_bannerDwCost?.affordable === false ? " is-empty" : ""),
        "data-gm-delegated-cost-badge": "true"
      }, _dCostText));
    }
    const _dSupPoolRem = Number(_bannerDwCost?.freeD4State?.sup?.remaining ?? (_dFreeFallback ? 0 : _bannerDwCost?.remaining));
    const _dCanToggleFreeD4 = Boolean(
      _bannerDwCost
      && _dPool === "superiority"
      && _bannerDwCost.hasAnyFreeD4
      && Number.isFinite(_dSupPoolRem)
      && _dSupPoolRem >= Math.max(1, Number(_bannerDwCost.amount) || 1)
    );
    if (_dCanToggleFreeD4) {
      const _isFreeActive = st.freeD4Preference === "freeD4" || _dFreeFallback;
      const _fBtn = _gmDetEl("button", {
        type: "button",
        className: "swPropChip",
        "data-gm-delegated-free-d4-toggle": "true",
        "aria-pressed": _isFreeActive ? "true" : "false"
      }, _isFreeActive ? "Using free d4" : "Use free d4");
      _fBtn.addEventListener("click", () => {
        st.freeD4Preference = _isFreeActive ? "supDie" : "freeD4";
        rerenderModal();
      });
      _dChildren.push(_fBtn);
    }
    bodySections.push(_gmDetEl("div", {
      className: "weaponQuickToggles row wrap",
      role: "group",
      "aria-label": "Delegated attack grant",
      "data-gm-delegated-grant-banner": "true"
    }, _dChildren));
    if (_bannerOnHit.length > 0) {
      const _ohText = _bannerOnHit.map(oh => {
        if (!oh) return "";
        if (typeof oh === "string") return oh.trim();
        const nm = String(oh.name || oh.condition || oh.kind || "").trim();
        const desc = String(oh.description || oh.note || oh.summary || "").trim();
        return (nm && desc) ? (nm + ": " + desc) : (nm || desc);
      }).filter(Boolean).join(" · ");
      if (_ohText) {
        bodySections.push(_gmDetEl("div", {
          className: "auditCard is-missing",
          role: "status",
          "data-gm-delegated-on-hit": "true"
        }, "On hit: " + _ohText));
      }
    }
  }
  if (hasDetonationModeChoice) {
    const trigCount = Number.isFinite(Number(spec.initiativeTrigger?.count))
      ? Math.trunc(Number(spec.initiativeTrigger.count))
      : 20;
    const impactBtn = _gmDetEl("button", {
      type: "button",
      className: "gmTargetQuickBtn" + (!isTimerPrimeMode ? " is-active" : ""),
      "aria-pressed": String(!isTimerPrimeMode),
      "data-gm-detonation-mode": "impact"
    }, "Impact");
    impactBtn.addEventListener("click", () => {
      st.detonationMode = "impact";
      st.activeStep = "prepare";
      rerenderModal();
    });
    const timerBtn = _gmDetEl("button", {
      type: "button",
      className: "gmTargetQuickBtn" + (isTimerPrimeMode ? " is-active" : ""),
      "aria-pressed": String(isTimerPrimeMode),
      "data-gm-detonation-mode": "timer"
    }, "Timer (Init " + trigCount + ")");
    timerBtn.addEventListener("click", () => {
      st.detonationMode = "timer";
      rerenderModal();
    });
    const detNoteText = isTimerPrimeMode
      ? ("Primes this explosive and adds it to Initiative Count " + trigCount + " (loses ties). Move, throw back, defuse, or detonate it from the Initiative Rail." + (spec.specialNote ? (" " + spec.specialNote + ".") : ""))
      : "Detonates immediately on impact — choose targets and resolve the saving throw below.";
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep",
      "data-gm-detonation-selector": "true",
      "aria-label": "Detonation Mode"
    }, [
      _gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, "Detonation Mode"),
        spec.area ? _gmDetEl("span", { className: "gmTargetStatBadge" }, spec.area) : null
      ]),
      _gmDetEl("div", { className: "gmTargetQuickRow", role: "group", "aria-label": "Detonation Mode" }, [impactBtn, timerBtn]),
      _gmDetEl("div", { className: "gmGuidedSubNote", "data-gm-detonation-note": "true" }, detNoteText)
    ]));
  }
  const _gmDetNavigateModalStep = (modalSt, activeSpec, targetStepId, resolvedActiveStep = "") => {
    const prevStep = String(modalSt.activeStep || resolvedActiveStep || "");
    const nextStep = String(targetStepId || "");
    const stepSeq = Array.isArray(flow?.stepIds) && flow.stepIds.length
      ? flow.stepIds
      : ["preAttackContest", "prepare", "roll", "postHitDamage", "riderSaves", "resolve"];
    const targetIdx = stepSeq.indexOf(nextStep);
    const prevIdx = stepSeq.indexOf(prevStep);
    if (nextStep === "followUpOrigin" && modalSt.isFollowUpAttack) {
      _gmDetRefundFollowUpInPlace(modalSt, liveEnc?.id);
      return;
    }
    if (nextStep === "prepare" && modalSt.isFollowUpAttack) {
      _gmDetRefundFollowUpInPlace(modalSt, liveEnc?.id);
    }
    // Refund any step-keyed transaction recorded at or after the target step (atomic undo, zero double-spend on re-commit)
    if (Array.isArray(modalSt.stepTxLedger) && modalSt.stepTxLedger.length > 0 && targetIdx >= 0 && (prevIdx < 0 || targetIdx < prevIdx)) {
      const toRefund = [];
      for (let i = modalSt.stepTxLedger.length - 1; i >= 0; i--) {
        const entry = modalSt.stepTxLedger[i];
        const eIdx = stepSeq.indexOf(String(entry?.stepId || ""));
        if (eIdx < 0 || eIdx >= targetIdx) {
          toRefund.push(modalSt.stepTxLedger.splice(i, 1)[0]);
        }
      }
      if (toRefund.length > 0 && typeof undoGmEncounter === "function") {
        _gmDetailUi._suppressUndoReset = true;
        try {
          for (let i = 0; i < toRefund.length; i++) {
            const refEntry = toRefund[i];
            if (refEntry && Array.isArray(refEntry.riderKeys) && Array.isArray(modalSt.committedPreContestKeys)) {
              const drop = new Set(refEntry.riderKeys);
              modalSt.committedPreContestKeys = modalSt.committedPreContestKeys.filter(k => !drop.has(k));
            }
            undoGmEncounter(modalSt.encounterId || liveEnc?.id || null);
          }
        } finally {
          _gmDetailUi._suppressUndoReset = false;
        }
      }
    }
    if (typeof transitionDynamicAttackStepPure === "function" && flow?.activePipeline && targetIdx >= 0 && prevIdx >= 0 && targetIdx < prevIdx) {
      const mapGmToPipe = (id) => (id === "roll" ? "outcome" : (id === "resolve" ? "result" : id));
      const tr = transitionDynamicAttackStepPure({
        step: mapGmToPipe(prevStep),
        selectedDiceTradeoffs: modalSt.selectedDiceTradeoffs || {},
        selectedSaveAbilities: modalSt.selectedSaveAbilities || {},
        selectedDcFormulas: modalSt.selectedDcFormulas || {},
        riderSaveOutcomes: modalSt.riderSaveOutcomes || {},
        contestOutcomes: modalSt.contestOutcomes || {}
      }, flow.activePipeline, mapGmToPipe(nextStep));
      if (tr && tr.ok && tr.flowState) {
        modalSt.selectedDiceTradeoffs = tr.flowState.selectedDiceTradeoffs || {};
        modalSt.selectedSaveAbilities = tr.flowState.selectedSaveAbilities || {};
        modalSt.selectedDcFormulas = tr.flowState.selectedDcFormulas || {};
        modalSt.riderSaveOutcomes = tr.flowState.riderSaveOutcomes || {};
        if (nextStep === "preAttackContest") modalSt.contestOutcomes = tr.flowState.contestOutcomes || {};
      }
    } else if (nextStep === "postHitDamage") {
      modalSt.riderSaveOutcomes = {};
    } else if (nextStep === "roll" || nextStep === "prepare" || nextStep === "preAttackContest") {
      modalSt.selectedDiceTradeoffs = {};
      modalSt.selectedSaveAbilities = {};
      modalSt.selectedDcFormulas = {};
      modalSt.riderSaveOutcomes = {};
      if (nextStep === "preAttackContest") modalSt.contestOutcomes = {};
    }
    if ((prevStep === "resolve" || prevStep === "riderSaves" || prevStep === "postHitDamage") && nextStep !== "resolve" && nextStep !== "riderSaves" && nextStep !== "postHitDamage") {
      modalSt.activeDamageGrantKeys = [];
      modalSt.selectedPostRiderKeys = [];
      modalSt.riderSpendAmounts = {};
      modalSt.includeKill = false;
      modalSt.selectedDoubleRollKeys = [];
      modalSt.useManualAmount = false;
      const postPool = Array.isArray(activeSpec?.weaponRiders?.onHit)
        ? [...activeSpec.weaponRiders.onHit, ...(activeSpec.weaponRiders.onCrit || []), ...(activeSpec.weaponRiders.onMiss || []), ...(activeSpec.weaponRiders.onKill || [])]
        : [];
      for (const pr of postPool) _gmDetClearUpgradeTypeIfOwned(modalSt, pr);
    }
    if ((nextStep === "prepare" || nextStep === "preAttackContest") && prevStep !== nextStep) {
      modalSt.perTargetOutcomes = {};
      modalSt.perTargetReactionMitigation = {};
      modalSt.rerollRequiredById = {};
      modalSt.step1AcBonusById = {};
      modalSt.useManualAmount = false;
      const postRollKeys = new Set(
        (Array.isArray(activeSpec?.weaponRiders?.preAttack) ? activeSpec.weaponRiders.preAttack : [])
          .filter(r => r && r.allowPostRollBeforeOutcome === true)
          .flatMap(r => [String(r.canonicalKey || "").trim(), String(r.id || "").trim(), String(r.name || "").trim()])
          .filter(Boolean)
      );
      if (postRollKeys.size > 0 && Array.isArray(modalSt.stagedPreAttackKeys)) {
        modalSt.stagedPreAttackKeys = modalSt.stagedPreAttackKeys.filter(k => !postRollKeys.has(String(k || "").trim()));
        if (modalSt.contestOutcomes && typeof modalSt.contestOutcomes === "object") {
          for (const k of postRollKeys) delete modalSt.contestOutcomes[k];
        }
      }
    }
    modalSt.activeStep = nextStep;
  };
  let breadcrumbsBar = null;
  if (Array.isArray(flow.breadcrumbs) && flow.breadcrumbs.length > 0) {
    breadcrumbsBar = createStepBreadcrumbs(flow.breadcrumbs, {
      id: "gmActionModalBreadcrumbs",
      className: "gmActionModalBreadcrumbs",
      ariaLabel: "Action resolution steps",
      showBack: flow.canGoBack,
      backLabel: "← Back",
      onBack: () => {
        if (!flow.backStepId) return;
        _gmDetNavigateModalStep(st, spec, flow.backStepId, flow.activeStep);
        rerenderModal();
      },
      onSelect: (stepId) => {
        const nextStep = String(stepId || "");
        if (!nextStep || nextStep === flow.activeStep) return;
        _gmDetNavigateModalStep(st, spec, nextStep, flow.activeStep);
        rerenderModal();
      }
    });
  }

  // Pass M7p.41b: Detect 1-hand-held two-handed weapon for 1-click regrip cue
  const gmActorEval = actorCombatant && typeof buildGmActorEvalContext === "function"
    ? buildGmActorEvalContext(actorCombatant)
    : null;
  const gmActorProf = gmActorEval?.profile || null;
  const gmActorSess = gmActorEval?.session || null;
  let gmLiveWeaponItem = null;
  if ((spec.isWeapon || spec.sourceKind === "weapon") && gmActorProf && gmActorSess && Array.isArray(gmActorSess.equipped) && !spec.isUnarmed && spec.weaponName !== "unarmed") {
    const targetNorm = typeof normalizeName === "function" ? normalizeName(spec.weaponName || spec.name || "") : String(spec.weaponName || spec.name || "").trim().toLowerCase();
    gmLiveWeaponItem = gmActorSess.equipped.find(eq => eq && eq.equipped && (
      (spec.itemId != null && eq.id === spec.itemId) ||
      (targetNorm && (typeof normalizeName === "function" ? normalizeName(eq.name) : String(eq.name || "").trim().toLowerCase()) === targetNorm)
    )) || null;
  }
  const gmHold1HState = gmLiveWeaponItem
    ? resolveWeaponHoldingOneHandState(gmLiveWeaponItem, gmActorProf, gmActorSess)
    : null;
  const gmIsHeld1H = Boolean(gmHold1HState?.holdingOneHand);
  let gmQuickRegripBar = null;
  if (gmIsHeld1H) {
    const canRegrip = gmHold1HState.canGripTwoHands;
    const gmRegripReason = gmHold1HState.blockedReason;
    const gmRegripBtn = _gmDetEl("button", {
      type: "button",
      className: "swActionUseBtn is-primary-choice",
      "data-gm-quick-regrip": "true",
      disabled: !canRegrip,
      "aria-label": canRegrip
        ? ("Grip " + gmLiveWeaponItem.name + " with 2 hands")
        : ("Grip " + gmLiveWeaponItem.name + " with 2 hands (" + gmRegripReason + ")")
    }, "Grip with 2 hands");
    gmRegripBtn.addEventListener("click", () => {
      if (gmRegripBtn.disabled) return;
      const liveAdapter = typeof createGmPlaySurfaceAdapter === "function"
        ? createGmPlaySurfaceAdapter(st.actorId, { encounterId: liveEnc.id })
        : null;
      if (!liveAdapter || typeof liveAdapter.mutate !== "function") return;
      const oiInfo = resolveWeaponRegripOiMeta(gmActorProf, gmActorSess, gmLiveWeaponItem, false, actorCombatant?.turnEconomy || null);
      const res = liveAdapter.mutate("Gripped " + gmLiveWeaponItem.name + " with 2 hands", next => {
        const t = (next.equipped || []).find(e => e && (gmLiveWeaponItem.id != null ? e.id === gmLiveWeaponItem.id : e.name === gmLiveWeaponItem.name));
        if (t) t.holdingOneHand = false;
      }, oiInfo.gmMeta);
      if (res && res.ok === false) return;
      rerenderModal();
    });
    const gmRegripNodes = [
      _gmDetEl("span", { className: "actionReqPill is-weapon-unusable" }, "Held in 1 hand — regrip with 2 hands to attack"),
      gmRegripBtn
    ];
    if (!canRegrip) {
      gmRegripNodes.push(_gmDetEl("span", { className: "actionGroupOptionCue" }, gmRegripReason));
    }
    gmQuickRegripBar = _gmDetEl("div", {
      className: "gmTargetSubSection",
      "data-gm-quick-regrip-bar": "true"
    }, [
      _gmDetEl("div", { className: "row wrap" }, gmRegripNodes)
    ]);
  }

  const prepareSections = [];
  // Squad acting-member selector
  if (squadMembers.length) {
    const activeMembers = squadMembers.filter(m => !m.defeated);
    const memBtns = activeMembers.map(m => {
      const isCur = m.id === st.actorId;
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (isCur ? " is-active" : ""),
        "aria-pressed": String(isCur),
        "data-gm-target-squad-actor": m.id
      }, "#" + m.memberNumber + " " + m.name);
      b.addEventListener("click", () => {
        st.actorId = m.id;
        st.lastOutcome = null;
        st.step1AcBonusById = {};
        if (st.squadId) _gmDetailUi.activeSquadMemberBySquadId[st.squadId] = m.id;
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        rerenderModal();
      });
      return b;
    });
    prepareSections.push(_gmDetEl("div", { className: "gmTargetSubSection gmModalSquadActorRow" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Acting member"),
      _gmDetEl("div", { className: "gmTargetQuickRow" }, memBtns)
    ]));
  }

  // ==================== Pass 7.17z.9b: Multiattack Branch Picker & Active Quota Strip ====================
  if (showMaBranchPicker) {
    const branchCards = modalMaState.modes.map(mode => {
      const isSelected = modalMaState.activeBranchId === mode.id;
      const stepPills = mode.steps.map(s => {
        const condTag = _gmDetFormatMultiattackConditionalTag(s.conditional);
        const pillTxt = s.label + (condTag ? (" · " + condTag) : "");
        return _gmDetEl("span", {
          className: "gmMaBranchStepPill" + (s.optional ? " is-optional" : "") + (s.conditional ? " is-conditional" : "")
        }, pillTxt);
      });
      const cardBtn = _gmDetEl("button", {
        type: "button",
        className: "gmMaBranchCard" + (isSelected ? " is-selected" : ""),
        "aria-pressed": String(isSelected),
        "data-gm-ma-branch-id": mode.id
      }, [
        _gmDetEl("span", { className: "gmMaBranchTitleRow" }, [
          _gmDetEl("strong", { className: "gmMaBranchLabel" }, mode.label),
          isSelected ? _gmDetEl("span", { className: "gmMaBranchActiveTag" }, "Active") : null
        ]),
        _gmDetEl("span", { className: "gmMaBranchSteps" }, stepPills)
      ]);
      cardBtn.addEventListener("click", () => {
        if (typeof selectGmMultiattackBranch !== "function") return;
        const res = selectGmMultiattackBranch(st.actorId, mode.id, { encounterId: liveEnc.id });
        if (res && res.ok) {
          const freshEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || liveEnc;
          const freshActor = (Array.isArray(freshEnc.combatants) ? freshEnc.combatants : []).find(c => c && c.id === st.actorId) || actorCombatant;
          const freshMa = resolveGmMultiattackState(freshActor);
          const firstStep = _gmDetFindNextMultiattackStep(freshMa.quotas);
          st.multiattackContext = true;
          st.multiattackBranchPickerOpen = false;
          if (firstStep) {
            const subs = _gmDetResolveMultiattackStepActions(freshActor, firstStep);
            if (subs.length) _gmDetSwitchModalToMultiattackSubAction(st, freshEnc, subs[0], firstStep.key);
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          rerenderModal();
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback((actorCombatant?.name || "Combatant") + ": Multiattack branch selected — " + mode.label + ".");
          }
        } else if (res && !res.ok && typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(res.reason || "Cannot select Multiattack branch.");
        }
      });
      return cardBtn;
    });

    const pickerHeaderItems = [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, modalMaState.activeMode ? "Switch Multiattack Routine" : "Choose Multiattack Routine")
    ];
    if (modalMaState.activeMode) {
      const cancelSwitchBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn",
        "data-gm-modal-ma-cancel-switch": "true"
      }, "Keep current");
      cancelSwitchBtn.addEventListener("click", () => {
        st.multiattackBranchPickerOpen = false;
        rerenderModal();
      });
      pickerHeaderItems.push(cancelSwitchBtn);
    }
    prepareSections.push(_gmDetEl("section", {
      id: "gmModalMultiattackBranchPanel",
      className: "gmTargetSubSection gmModalMultiattackBranchPanel",
      "aria-label": "Multiattack routine picker"
    }, [
      _gmDetEl("div", { className: "gmModalMaHeaderRow" }, pickerHeaderItems),
      _gmDetEl("div", { className: "gmMaBranchGrid" }, branchCards)
    ]));
  } else if (modalMaState && modalMaState.hasStructuredSpec && modalMaState.activeMode) {
    const activeQuotas = modalMaState.quotas || [];
    const curStep = activeQuotas.find(q => q.key === st.activeMultiattackStepKey)
      || activeQuotas.find(q => q.remaining > 0 && typeof matchGmMultiattackStep === "function" && matchGmMultiattackStep(q, _gmDetBuildMultiattackCandidate(Object.assign({}, st.actionSpec || {}, spec), spec.name, spec.zone, isAttackStep)))
      || _gmDetFindNextMultiattackStep(activeQuotas);

    const quotaBtns = activeQuotas.map(q => {
      const isCur = curStep && curStep.key === q.key;
      const baseLbl = _gmDetStripMultiattackQtyPrefix(q.label || q.actionName || "Step");
      const qBtn = _gmDetEl("button", {
        type: "button",
        className: "gmModalMaQuotaChip" + (isCur ? " is-active" : "") + (q.remaining <= 0 ? " is-spent" : " is-ready"),
        "aria-pressed": String(Boolean(isCur)),
        disabled: q.remaining <= 0,
        "aria-label": q.remaining <= 0 ? (baseLbl + " quota exhausted in this Multiattack routine") : null,
        "data-gm-modal-ma-step": q.key,
        "data-gm-modal-ma-remaining": String(q.remaining)
      }, baseLbl + " " + q.remaining + "/" + q.count);
      qBtn.addEventListener("click", () => {
        if (q.remaining <= 0) return;
        const subs = _gmDetResolveMultiattackStepActions(actorCombatant, q);
        if (subs.length) {
          _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, subs[0], q.key);
          rerenderModal();
        }
      });
      return qBtn;
    });

    const maHeaderChildren = [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Multiattack: " + modalMaState.activeMode.label)
    ];
    if (modalMaState.modes.length >= 2) {
      const switchBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn gmModalMaSwitchBtn",
        "data-gm-modal-ma-switch-branch": "true"
      }, "Switch branch");
      switchBtn.addEventListener("click", () => {
        st.multiattackBranchPickerOpen = true;
        rerenderModal();
      });
      maHeaderChildren.push(switchBtn);
    }

    const maBarChildren = [
      _gmDetEl("div", { className: "gmModalMaHeaderRow" }, maHeaderChildren),
      _gmDetEl("div", { className: "gmModalMaQuotaRow", role: "group", "aria-label": "Remaining Multiattack step quotas" }, quotaBtns)
    ];

    if (curStep && curStep.remaining > 0) {
      const stepSubs = _gmDetResolveMultiattackStepActions(actorCombatant, curStep);
      if (stepSubs.length >= 2) {
        const subBtns = stepSubs.map(sub => {
          const isCurSub = String(spec.name || "").trim().toLowerCase() === sub.name.toLowerCase();
          const sbBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetQuickBtn gmModalMaSubBtn" + (isCurSub ? " is-active" : ""),
            "aria-pressed": String(isCurSub),
            "data-gm-modal-ma-subaction": sub.name
          }, sub.label);
          sbBtn.addEventListener("click", () => {
            _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, sub, curStep.key);
            rerenderModal();
          });
          return sbBtn;
        });
        maBarChildren.push(_gmDetEl("div", {
          id: "gmModalMultiattackSubPicker",
          className: "gmModalMaSubPicker",
          role: "group",
          "aria-label": "Choose sub-action for current Multiattack step"
        }, [
          _gmDetEl("span", { className: "gmModalMaSubLabel" }, "Step option:"),
          ...subBtns
        ]));
      }
    }

    bodySections.push(_gmDetEl("section", {
      id: "gmModalMultiattackBar",
      className: "gmTargetSubSection gmModalMultiattackBar",
      "aria-label": "Active Multiattack routine"
    }, maBarChildren));
  } else if (isFlatMultiattack && !flatMaUsesInlineOnly) {
    const flatSubs = flatSubsResolved;
    const subBtns = flatSubs.map(sub => {
      const isCurSub = String(spec.name || "").trim().toLowerCase() === sub.name.toLowerCase();
      const sbBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn gmModalMaSubBtn" + (isCurSub ? " is-active" : ""),
        "aria-pressed": String(isCurSub),
        "data-gm-modal-ma-subaction": sub.name
      }, sub.label);
      sbBtn.addEventListener("click", () => {
        _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, sub, "flat-multiattack");
        st.flatMultiattackSubActions = flatSubs;
        rerenderModal();
      });
      return sbBtn;
    });
    bodySections.push(_gmDetEl("section", {
      id: "gmModalMultiattackBar",
      className: "gmTargetSubSection gmModalMultiattackBar is-compact",
      "aria-label": "Active Multiattack routine"
    }, [
      _gmDetEl("div", {
        id: "gmModalMultiattackSubPicker",
        className: "gmModalMaSubPicker",
        role: "group",
        "aria-label": "Choose attack for Multiattack"
      }, [
        _gmDetEl("span", { className: "gmModalMaSubLabel" }, "Attack:"),
        ...subBtns
      ])
    ]));
  }

  // ==================== STEP 0: Valid Targets & Pre-Action Triggers ====================
  const defaults = guided?.step1?.defaultTargetSelection
    || (typeof getDefaultGmActionTargets === "function"
      ? getDefaultGmActionTargets(liveEnc, st.actorId, {
          disposition: effectiveMode === "heal" || effectiveMode === "temp" ? "friendly" : (spec.disposition || "hostile")
        })
      : { targetIds: [], autoSelected: false, reason: "", opposingIds: [], friendlyIds: [], candidateIds: [], squads: [] });

  const rawEligible = combatants.filter(c => c && !c.staged && !c.defeated);
  const friendlySet = new Set(Array.isArray(defaults.friendlyIds) ? defaults.friendlyIds : []);
  if (!friendlySet.size && actorCombatant) {
    const actorSide = String(actorCombatant.side || "").trim().toLowerCase();
    for (const c of rawEligible) {
      if (String(c.side || "").trim().toLowerCase() === actorSide) friendlySet.add(c.id);
    }
  }
  if (isFriendlyOnly && excludeSelf && st.actorId) {
    friendlySet.delete(st.actorId);
  }
  const eligible = isFriendlyOnly ? rawEligible.filter(c => friendlySet.has(c.id)) : rawEligible;
  const allowedIdSet = new Set(eligible.map(c => c.id));
  if (isFriendlyOnly) {
    st.selectedTargetIds = (st.selectedTargetIds || []).filter(id => allowedIdSet.has(id));
    if (!st.selectedTargetIds.length && eligible.length === 1) {
      st.selectedTargetIds = [eligible[0].id];
      st.autoSelectedReason = "sole-friendly";
    } else if (excludeSelf && st.autoSelectedReason === "self") {
      st.autoSelectedReason = "";
    }
  }
  const opposingSet = new Set(defaults.opposingIds || []);
  const selectedSet = new Set(st.selectedTargetIds || []);
  const wantFriendlyFirst = isFriendlyOnly || effectiveMode === "heal" || effectiveMode === "temp" || spec.disposition === "friendly" || spec.disposition === "self";
  const orderedCandidates = eligible.slice().sort((a, b) => {
    if (spec.disposition === "self") {
      const aSelf = a.id === st.actorId ? 0 : 1;
      const bSelf = b.id === st.actorId ? 0 : 1;
      if (aSelf !== bSelf) return aSelf - bSelf;
    }
    const aOpp = opposingSet.has(a.id) ? 0 : 1;
    const bOpp = opposingSet.has(b.id) ? 0 : 1;
    if (aOpp !== bOpp) return wantFriendlyFirst ? (bOpp - aOpp) : (aOpp - bOpp);
    return String(a.name || "").localeCompare(String(b.name || ""));
  });

  const addTargetIds = ids => {
    const next = new Set(st.selectedTargetIds);
    for (const id of ids) {
      if (isFriendlyOnly && !allowedIdSet.has(id)) continue;
      if (!next.has(id)) {
        next.add(id);
        if (!(id in st.perTargetOutcomes)) {
          st.perTargetOutcomes[id] = requiresRollDecision ? null : "full";
        }
      }
    }
    st.selectedTargetIds = [...next];
    st.autoSelectedReason = "";
    st.lastOutcome = null;
  };

  const quickTargetBtns = [];
  for (const sq of (defaults.squads || [])) {
    if (isFriendlyOnly && (!sq.activeMemberIds.length || !sq.activeMemberIds.every(id => allowedIdSet.has(id)))) continue;
    const allIn = sq.activeMemberIds.length > 0 && sq.activeMemberIds.every(id => selectedSet.has(id));
    const sqBtn = _gmDetEl("button", {
      type: "button",
      className: "gmTargetQuickBtn" + (allIn ? " is-active" : ""),
      "aria-pressed": String(allIn),
      "data-gm-target-squad": sq.squadId
    }, (allIn ? "Squad selected: " : "Select squad: ") + sq.name + " (" + sq.activeMemberIds.length + ")");
    sqBtn.addEventListener("click", () => {
      if (allIn) {
        const drop = new Set(sq.activeMemberIds);
        st.selectedTargetIds = st.selectedTargetIds.filter(id => !drop.has(id));
      } else {
        addTargetIds(sq.activeMemberIds);
      }
      rerenderModal();
    });
    quickTargetBtns.push(sqBtn);
  }
  if (!isFriendlyOnly && (defaults.opposingIds || []).length > 1) {
    const allOppIn = defaults.opposingIds.every(id => selectedSet.has(id));
    const oppBtn = _gmDetEl("button", {
      type: "button",
      className: "gmTargetQuickBtn" + (allOppIn ? " is-active" : ""),
      "aria-pressed": String(allOppIn),
      "data-gm-target-all-opposing": "true"
    }, "All opposing (" + defaults.opposingIds.length + ")");
    oppBtn.addEventListener("click", () => {
      if (allOppIn) st.selectedTargetIds = [];
      else addTargetIds(defaults.opposingIds);
      rerenderModal();
    });
    quickTargetBtns.push(oppBtn);
  }
  if (st.selectedTargetIds.length > 0) {
    const clrBtn = _gmDetEl("button", {
      type: "button",
      className: "gmTargetQuickBtn",
      "data-gm-target-clear": "true"
    }, "Clear (" + st.selectedTargetIds.length + ")");
    clrBtn.addEventListener("click", () => {
      st.selectedTargetIds = [];
      st.autoSelectedReason = "";
      st.lastOutcome = null;
      rerenderModal();
    });
    quickTargetBtns.push(clrBtn);
  }

  const buildTargetChip = (c, sideKind) => {
    const isSelected = selectedSet.has(c.id);
    const liveAc = typeof resolveGmCombatantLiveAc === "function" ? resolveGmCombatantLiveAc(c).value : (typeof getCombatantLiveAc === "function" ? getCombatantLiveAc(c) : (c.ac ?? 10));
    const liveHp = typeof getCombatantLiveHp === "function" ? getCombatantLiveHp(c) : (Number(c.hp) || 0);
    const liveMaxHp = typeof getCombatantLiveMaxHp === "function" ? getCombatantLiveMaxHp(c) : (Number(c.maxHp) || 0);
    const chip = _gmDetEl("button", {
      type: "button",
      className: "gmTargetPickChip" + (sideKind ? (" is-" + sideKind) : "") + (isSelected ? " is-selected" : ""),
      "aria-pressed": String(isSelected),
      "data-gm-target-chip": c.id,
      "data-gm-target-side": sideKind || "other"
    }, [
      _gmDetEl("span", { className: "gmTargetPickName" }, c.name),
      _gmDetEl("span", { className: "gmTargetPickMeta" }, "AC " + liveAc + " · " + liveHp + "/" + liveMaxHp)
    ]);
    chip.addEventListener("click", () => {
      if (isSelected) {
        st.selectedTargetIds = st.selectedTargetIds.filter(id => id !== c.id);
        st.autoSelectedReason = "";
        st.lastOutcome = null;
      } else {
        addTargetIds([c.id]);
      }
      rerenderModal();
    });
    return chip;
  };
  const opposingCandidates = isFriendlyOnly ? [] : orderedCandidates.filter(c => opposingSet.has(c.id));
  const allyCandidates = isFriendlyOnly ? orderedCandidates : orderedCandidates.filter(c => !opposingSet.has(c.id));
  const anyAllySelected = allyCandidates.some(c => selectedSet.has(c.id));
  const showAlliesExpanded = Boolean(wantFriendlyFirst || anyAllySelected || st.showAlliesTargets || opposingCandidates.length === 0);
  const targetGroupsEl = (() => {
    if (!showTargetPicker || !orderedCandidates.length) return null;
    if (isFriendlyOnly) {
      return _gmDetEl("div", {
        className: "gmTargetChipGrid",
        role: "group",
        "aria-label": "Friendly targets"
      }, orderedCandidates.map(c => buildTargetChip(c, "ally")));
    }
    const groups = [];
    const buildOpposingGroup = () => opposingCandidates.length ? _gmDetEl("div", {
      className: "gmTargetGroup is-opposing",
      "data-gm-target-group": "opposing"
    }, [
      _gmDetEl("div", { className: "gmTargetGroupHead" }, [
        _gmDetEl("span", { className: "gmTargetGroupLabel" }, "Opposing (" + opposingCandidates.length + ")")
      ]),
      _gmDetEl("div", { className: "gmTargetChipGrid", role: "group", "aria-label": "Opposing targets" }, opposingCandidates.map(c => buildTargetChip(c, "opposing")))
    ]) : null;

    const buildAllyGroup = () => {
      if (!allyCandidates.length) return null;
      const toggleBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetGroupToggle",
        "aria-expanded": String(showAlliesExpanded),
        "data-gm-target-allies-toggle": "true"
      }, "Allies / Self (" + allyCandidates.length + ") " + (showAlliesExpanded ? "▾" : "▸"));
      toggleBtn.addEventListener("click", () => {
        st.showAlliesTargets = !showAlliesExpanded;
        rerenderModal();
      });
      return _gmDetEl("div", {
        className: "gmTargetGroup is-allies" + (showAlliesExpanded ? " is-expanded" : " is-collapsed"),
        "data-gm-target-group": "allies"
      }, [
        _gmDetEl("div", { className: "gmTargetGroupHead" }, [toggleBtn]),
        showAlliesExpanded
          ? _gmDetEl("div", { className: "gmTargetChipGrid", role: "group", "aria-label": "Allies and self targets" }, allyCandidates.map(c => buildTargetChip(c, "ally")))
          : null
      ]);
    };

    if (wantFriendlyFirst) {
      const ag = buildAllyGroup();
      const og = buildOpposingGroup();
      if (ag) groups.push(ag);
      if (og) groups.push(og);
    } else {
      const og = buildOpposingGroup();
      const ag = buildAllyGroup();
      if (og) groups.push(og);
      if (ag) groups.push(ag);
    }
    const depGroup = _gmDetBuildFieldObjectsTargetGroup(liveEnc, st, {
      onRefresh: rerenderModal,
      attackBonus: Number.isFinite(Number(spec?.attackBonus)) ? Number(spec.attackBonus) : null,
      damageType: String(spec?.damageType || (Array.isArray(spec?.damageParts) && spec.damageParts[0]?.type) || "").toLowerCase(),
      isMeleeWeapon: Boolean(spec?.isMeleeWeapon || (spec?.isWeapon && /melee/i.test(String(spec?.attackType || spec?.weaponRange || "")))),
      isWeapon: Boolean(spec?.isWeapon || spec?.kind === "weapon")
    });
    if (depGroup) groups.push(depGroup);
    return _gmDetEl("div", { className: "gmTargetGroupsWrap" }, groups);
  })();

  const step0HeadRight = [];
  if (st.autoSelectedReason === "sole-opponent") {
    step0HeadRight.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Auto-selected sole opponent"));
  } else if (st.autoSelectedReason === "sole-friendly") {
    step0HeadRight.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Auto-selected sole ally"));
  } else if (st.autoSelectedReason === "self") {
    step0HeadRight.push(_gmDetEl("span", { className: "gmTargetAutoCue" }, "Self"));
  }
  const step0TriggerEl = _gmDetRenderModalTriggerStrip(ev?.step0Triggers, st, liveEnc, "step0", rerenderModal);

  // Pass 7.17z.4 + M8p.40d: Step 0 Fire Mode pill selector (Normal | Burst | Rapid | Penetrating | Improvised Melee) + Firestorm range-bounded switch + Property Provenance pills
  let step0FireModeEl = null;
  const fmInfo = spec.fireModeInfo || null;
  const frs = spec.firestormRangeState || null;
  const modalPropList = Array.isArray(spec.effectiveProperties) ? spec.effectiveProperties : [];
  const modalPropOverrides = spec.propertyOverrides || null;
  const hasModalPropProvenance = Boolean(modalPropOverrides && modalPropOverrides.strengthReq);
  if ((fmInfo && (fmInfo.modes.length > 1 || fmInfo.isAuto || fmInfo.reloadCap > 0)) || frs || hasModalPropProvenance) {
    const modeBtns = (fmInfo && fmInfo.modes ? fmInfo.modes : []).map(m => {
      const isActive = (spec.activeFireMode || st.fireMode) === m.key;
      const saveAbLabel = String(m.saveAbility || "Dexterity");
      let label = m.label;
      if (m.key === "burst") label += " (DC " + (st.gunningTradeoff && fmInfo.hasGunningMastery ? (m.baseSaveDc - fmInfo.proficiencyBonus) : m.baseSaveDc) + " " + saveAbLabel + " · " + (st.burstLine && fmInfo.burstLineOption ? "20×5 ft line" : m.area) + ")";
      else if (m.key === "rapid") label += " (DC " + (st.gunningTradeoff && fmInfo.hasGunningMastery ? (m.baseSaveDc - fmInfo.proficiencyBonus) : m.baseSaveDc) + " " + saveAbLabel + " · " + (st.rapidDoubleOneSet && fmInfo.rapidDoubleOneSet ? "2× (1 set)" : (m.diceMultiplier + "× dice")) + ")";
      else if (m.key === "penetrating") label += " (15 ft / −1 cover)";
      else if (m.key === "improvisedMelee") label += " (0 ammunition · melee)";
      if (m.key !== "improvisedMelee" && m.ammoCost > 0 && fmInfo.reloadCap > 0) label += " · " + m.ammoCost + " ammunition";
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmFireModePill" + (isActive ? " is-active" : ""),
        disabled: Boolean(m.disabled),
        "aria-label": m.disabled ? (label + " (" + (m.disabledReason || "Unavailable") + ")") : null,
        "aria-pressed": String(isActive),
        "data-gm-fire-mode": m.key
      }, label);
      b.addEventListener("click", () => {
        if (b.disabled) return;
        st.fireMode = m.key;
        st.activeDamageGrantKeys = [];
        st.includeKill = false;
        st.useManualAmount = false;
        st.lastOutcome = null;
        // Reset per-target outcomes when switching between Attack and Save delivery
        const resetOut = {};
        for (const tid of st.selectedTargetIds) resetOut[tid] = null;
        st.perTargetOutcomes = resetOut;
        rerenderModal();
      });
      return b;
    });

    const extraChips = [];
    const seenMetaKeys = new Set();
    const pushMeta = (key, node) => {
      if (!node || seenMetaKeys.has(key)) return;
      seenMetaKeys.add(key);
      extraChips.push(node);
    };
    if (spec.isImprovisedMeleeMode) {
      pushMeta("imp-ammo", _gmDetEl("span", {
        className: "gmFireModeMetaBadge",
        "data-gm-improvised-melee-cue": "true"
      }, "0 ammunition (improvised melee)"));
    } else if (fmInfo && fmInfo.reloadCap > 0) {
      pushMeta("ammo", _gmDetEl("span", {
        className: "gmFireModeMetaBadge" + (fmInfo.needsReload ? " is-gold" : ""),
        "data-gm-ammo-badge": "true"
      }, "Ammunition " + fmInfo.ammoRemaining + "/" + fmInfo.reloadCap));
      if (fmInfo.needsReload || (spec.weaponAmmoCost > 0 && fmInfo.ammoRemaining < spec.weaponAmmoCost)) {
        const slotLbl = fmInfo.hasFreeReload ? "Free" : (fmInfo.hasReactionReload ? "Reaction" : (fmInfo.reloadActionOnly ? "Action" : "Action/Bonus"));
        const rBtn = _gmDetEl("button", {
          type: "button",
          className: "gmFireModeReloadBtn",
          "data-gm-modal-reload-btn": spec.itemId || "weapon"
        }, "Reload (" + slotLbl + ")");
        rBtn.addEventListener("click", () => {
          if (typeof reloadGmWeapon === "function" && spec.itemId) {
            const rRes = reloadGmWeapon(st.actorId, spec.itemId, { encounterId: liveEnc.id });
            if (rRes && rRes.ok) {
              if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              rerenderModal();
            }
          }
        });
        pushMeta("reload-btn", rBtn);
      }
    }
    if (fmInfo && spec.activeFireMode === "burst" && fmInfo.burstLineOption) {
      const lineBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (st.burstLine ? " is-active" : ""),
        "aria-pressed": String(Boolean(st.burstLine)),
        "data-gm-burst-line-toggle": "true"
      }, st.burstLine ? "Area: 20×5 ft line" : "Area: 10-ft cube");
      lineBtn.addEventListener("click", () => {
        st.burstLine = !st.burstLine;
        rerenderModal();
      });
      pushMeta("burst-line", lineBtn);
    }
    if (fmInfo && spec.activeFireMode === "rapid" && fmInfo.rapidDoubleOneSet) {
      const rdBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (st.rapidDoubleOneSet ? " is-active" : ""),
        "aria-pressed": String(Boolean(st.rapidDoubleOneSet)),
        "data-gm-rapid-double-toggle": "true"
      }, st.rapidDoubleOneSet ? "Rapid: Double 1 die set" : "Rapid: Roll dice twice");
      rdBtn.addEventListener("click", () => {
        st.rapidDoubleOneSet = !st.rapidDoubleOneSet;
        st.useManualAmount = false;
        rerenderModal();
      });
      pushMeta("rapid-double", rdBtn);
    }
    if (fmInfo && (spec.activeFireMode === "burst" || spec.activeFireMode === "rapid") && fmInfo.hasGunningMastery) {
      const pb = fmInfo.proficiencyBonus || 2;
      const dmgAdd = spec.activeFireMode === "rapid" ? (2 * pb) : pb;
      const srcPrefix = fmInfo.gunningSourceName ? (fmInfo.gunningSourceName + ": ") : "";
      const trBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (st.gunningTradeoff ? " is-active" : ""),
        "aria-pressed": String(Boolean(st.gunningTradeoff)),
        "data-gm-gunning-tradeoff-toggle": "true"
      }, srcPrefix + "−" + pb + " DC / +" + dmgAdd + " damage");
      trBtn.addEventListener("click", () => {
        st.gunningTradeoff = !st.gunningTradeoff;
        st.useManualAmount = false;
        rerenderModal();
      });
      pushMeta("gunning-tradeoff", trBtn);
    }
    if (fmInfo && spec.activeFireMode === "penetrating") {
      const isReduce = st.penetratingCoverMode === "reduceCover";
      const penBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn" + (isReduce ? " is-active" : ""),
        "aria-pressed": String(isReduce),
        "data-gm-penetrating-cover-toggle": "true"
      }, isReduce ? "−1 Cover step (active)" : "Switch to −1 Cover step (default: 2nd target ≤ 15 ft)");
      penBtn.addEventListener("click", () => {
        st.penetratingCoverMode = isReduce ? "secondTarget" : "reduceCover";
        rerenderModal();
      });
      pushMeta("penetrating-cover", penBtn);
    }
    if (spec.rapidDoubleOneSetActive && spec.rapidBaseDieSetText) {
      pushMeta("rapid-formula-cue", _gmDetEl("span", {
        className: "gmFireModeMetaBadge is-gold",
        "data-gm-rapid-formula-cue": "true"
      }, "2 × (" + spec.rapidBaseDieSetText + ") double one die set"));
    }
    if (fmInfo && (spec.activeFireMode === "burst" || spec.activeFireMode === "rapid") && fmInfo.abilityModForSaveSuccess > 0) {
      pushMeta("save-success-dmg", _gmDetEl("span", {
        className: "gmFireModeMetaBadge is-gold",
        "data-gm-save-success-cue": "true"
      }, "Save succeeded: +" + fmInfo.abilityModForSaveSuccess + " damage"));
    }
    if (fmInfo && spec.activeFireMode === "burst" && st.selectedTargetIds.length > 0) {
      if (!st.declaredOnHitTargetId || !st.selectedTargetIds.includes(st.declaredOnHitTargetId)) {
        st.declaredOnHitTargetId = st.selectedTargetIds[0];
      }
      const decTgt = combatants.find(c => c && c.id === st.declaredOnHitTargetId);
      if (decTgt) {
        pushMeta("declared-target", _gmDetEl("span", { className: "gmFireModeMetaBadge" }, "On-hit riders target: " + decTgt.name));
      }
    }

    // M8p.40d: Range-bounded Strength/Dexterity switch (hidden when improvisedMelee is active)
    let firestormBarEl = null;
    if (frs && !spec.isImprovisedMeleeMode) {
      const inRangeBtn = _gmDetEl("button", {
        type: "button",
        className: "swPropChip",
        "aria-pressed": String(!frs.beyondRange),
        "data-gm-firestorm-range": "within"
      }, "≤" + frs.maxRangeFt + " ft");
      inRangeBtn.addEventListener("click", () => {
        st.targetRangeFt = frs.maxRangeFt;
        rerenderModal();
      });
      const beyondBtn = _gmDetEl("button", {
        type: "button",
        className: "swPropChip",
        "aria-pressed": String(Boolean(frs.beyondRange)),
        "data-gm-firestorm-range": "beyond"
      }, ">" + frs.maxRangeFt + " ft");
      beyondBtn.addEventListener("click", () => {
        st.targetRangeFt = frs.maxRangeFt + 5;
        rerenderModal();
      });
      const strBtn = _gmDetEl("button", {
        type: "button",
        className: "swPropChip",
        disabled: Boolean(frs.beyondRange),
        "aria-pressed": String(frs.effectiveAbility === "Strength"),
        "data-gm-firestorm-ability": "Strength"
      }, "Strength");
      strBtn.addEventListener("click", () => {
        if (frs.beyondRange) return;
        st.abilityOverride = "Strength";
        st.useManualAmount = false;
        rerenderModal();
      });
      const dexBtn = _gmDetEl("button", {
        type: "button",
        className: "swPropChip",
        "aria-pressed": String(frs.effectiveAbility === "Dexterity"),
        "data-gm-firestorm-ability": "Dexterity"
      }, "Dexterity");
      dexBtn.addEventListener("click", () => {
        st.abilityOverride = "Dexterity";
        st.useManualAmount = false;
        rerenderModal();
      });
      firestormBarEl = _gmDetEl("div", {
        className: "gmFireModeMetaRow",
        "data-gm-firestorm-bar": "true"
      }, [
        _gmDetEl("span", { className: "gmFireModeMetaBadge" }, "Range"),
        inRangeBtn,
        beyondBtn,
        strBtn,
        dexBtn,
        frs.forcedReason
          ? _gmDetEl("span", { className: "gmFireModeMetaBadge is-gold", "data-gm-firestorm-cue": "true" }, frs.forcedReason)
          : null
      ]);
    }

    // M8p.40d: Clickable weapon property pills with propertyOverrides.strengthReq provenance
    let propBarEl = null;
    if (modalPropList.length && (typeof buildPropertyChips === "function" || typeof ensureCollectionsLoaded === "function")) {
      const propDetail = _gmDetEl("div", { className: "swPropDetail" });
      propDetail.hidden = true;
      if (typeof buildPropertyChips === "function") {
        const chips = buildPropertyChips(modalPropList, spec.weaponCategory || "Weapon", propDetail, modalPropOverrides || undefined);
        if (chips) {
          propBarEl = _gmDetEl("div", {
            className: "gmFireModeMetaRow",
            "data-gm-weapon-prop-bar": "true"
          }, [chips, propDetail]);
        }
      } else {
        propBarEl = _gmDetEl("div", {
          className: "gmFireModeMetaRow",
          "data-gm-weapon-prop-bar": "true"
        });
        ensureCollectionsLoaded().then(loaded => {
          if (loaded && typeof buildPropertyChips === "function" && propBarEl.isConnected && !propBarEl.childNodes.length) {
            const chips = buildPropertyChips(modalPropList, spec.weaponCategory || "Weapon", propDetail, modalPropOverrides || undefined);
            if (chips) propBarEl.append(chips, propDetail);
          }
        });
      }
    }

    step0FireModeEl = _gmDetEl("div", {
      className: "gmFireModeBar",
      "data-gm-fire-mode-bar": "true"
    }, [
      modeBtns.length > 1 || (fmInfo && fmInfo.isAuto)
        ? _gmDetEl("div", { className: "gmFireModePillRow", role: "group", "aria-label": "Weapon fire mode" }, modeBtns)
        : null,
      firestormBarEl,
      extraChips.length ? _gmDetEl("div", { className: "gmFireModeMetaRow" }, extraChips) : null,
      propBarEl
    ]);
  }

  // Pass M7p.39l + M7p.39m.5 + M7p.39v3: Pre-attack weapon riders & modal attack options (replaceAttack, preAttack, tradeoff, ignoresShieldAC)
  let step0RidersEl = null;
  const replaceList = Array.isArray(spec.weaponRiders?.replaceAttack) ? spec.weaponRiders.replaceAttack : [];
  const allPreList = Array.isArray(spec.weaponRiders?.preAttack) ? spec.weaponRiders.preAttack : [];
  const contestedPreKeySet = new Set(
    (flow.activePipeline?.hasPreAttackContest && Array.isArray(flow.activePipeline?.contestedPreAttackRiders))
      ? flow.activePipeline.contestedPreAttackRiders.map(r => String(r?.canonicalKey || r?.id || r?.name || "").trim()).filter(Boolean)
      : []
  );
  const preList = allPreList.filter(pr => pr && pr.allowPostRollBeforeOutcome !== true).filter(pr => {
    const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
    return !(contestedPreKeySet.size > 0 && pKey && contestedPreKeySet.has(pKey));
  });
  const hasFireModeGunningBtn = Boolean(
    step0FireModeEl &&
    (spec.activeFireMode === "burst" || spec.activeFireMode === "rapid") &&
    spec.fireModeInfo?.hasGunningMastery
  );
  const modalAttackOpts = (Array.isArray(spec.modalAttackOptions) ? spec.modalAttackOptions : []).filter(opt => {
    if (!opt) return false;
    if (hasFireModeGunningBtn && String(opt.scope || "").toLowerCase() === "burstrapid") return false;
    return true;
  });
  if (replaceList.length > 0 || preList.length > 0 || modalAttackOpts.length > 0) {
    const riderRows = [];
    if (replaceList.length > 0) {
      const repBtns = [];
      const stdActive = !st.replaceAttackKey;
      const stdBtn = _gmDetEl("button", {
        type: "button",
        className: "gmFireModePill" + (stdActive ? " is-active is-included" : ""),
        "aria-pressed": String(stdActive),
        "data-gm-replace-attack": "",
        "data-gm-rider-included": String(stdActive)
      }, "Standard attack");
      stdBtn.addEventListener("click", () => {
        st.replaceAttackKey = "";
        st.useManualAmount = false;
        st.lastOutcome = null;
        const resetOut = {};
        for (const tid of st.selectedTargetIds) resetOut[tid] = null;
        st.perTargetOutcomes = resetOut;
        rerenderModal();
      });
      repBtns.push(stdBtn);
      for (const rr of replaceList) {
        const rKey = String(rr.canonicalKey || rr.id || rr.name || "").trim();
        const isAct = st.replaceAttackKey === rKey;
        const ammoTag = rr.consumesWeaponAmmo === false ? " · 0 ammo" : (rr.consumesWeaponAmmo === true ? " · 1 ammo" : "");
        const costTag = rr.costLabel && rr.costLabel !== "Free" ? (" · " + rr.costLabel) : "";
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmFireModePill" + (isAct ? " is-active is-included" : ""),
          disabled: rr.available === false,
          "aria-pressed": String(isAct),
          "data-gm-replace-attack": rKey,
          "data-gm-rider-included": String(isAct),
          "data-gm-consumes-weapon-ammo": String(Boolean(rr.consumesWeaponAmmo))
        }, (rr.name || "Special attack") + costTag + ammoTag);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          st.replaceAttackKey = isAct ? "" : rKey;
          st.useManualAmount = false;
          st.lastOutcome = null;
          const resetOut = {};
          for (const tid of st.selectedTargetIds) resetOut[tid] = null;
          st.perTargetOutcomes = resetOut;
          rerenderModal();
        });
        repBtns.push(b);
      }
      riderRows.push(_gmDetEl("div", { className: "gmModalPrepareRiderGroup" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Attack replacement"),
        _gmDetEl("div", { className: "gmFireModePillRow", role: "group", "aria-label": "Replace attack options" }, repBtns)
      ]));
    }
    if (preList.length > 0 || modalAttackOpts.length > 0) {
      const includedPreSet = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
      const selectedTradeoffSet = new Set(Array.isArray(st.selectedTradeoffKeys) ? st.selectedTradeoffKeys : []);
      const preBtns = preList.map(pr => {
        const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        const isAct = includedPreSet.has(pKey) || pr.active === true;
        const costTag = pr.costLabel && pr.costLabel !== "Free" ? (" · " + pr.costLabel) : "";
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
          disabled: pr.available === false && !isAct,
          "aria-pressed": String(isAct),
          "data-gm-pre-attack-rider": pKey,
          "data-gm-rider-included": String(isAct)
        }, [
          _gmDetEl("span", { className: "gmRiderToggleLabel" }, (pr.name || "Pre-attack") + costTag),
          _gmDetEl("span", { className: "gmRiderToggleState" + (isAct ? " is-included" : "") }, isAct ? "Included" : "Include")
        ]);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          const next = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
          if (next.has(pKey)) {
            next.delete(pKey);
            if (st.contestOutcomes && typeof st.contestOutcomes === "object") delete st.contestOutcomes[pKey];
            _gmDetClearUpgradeTypeIfOwned(st, pr);
          } else {
            next.add(pKey);
          }
          st.stagedPreAttackKeys = Array.from(next);
          st.useManualAmount = false;
          rerenderModal();
        });
        return b;
      });
      const actorEconStep1 = actorCombatant
        ? resolveGmTurnActionEconomy(actorCombatant, null, { encounter: liveEnc })
        : null;
      const step1BonusActionUsed = Boolean(
        actorEconStep1 && (
          actorEconStep1.bonusActionUsed === true ||
          (typeof actorEconStep1.bonusActionsRemaining === "number" && actorEconStep1.bonusActionsRemaining <= 0) ||
          (typeof actorEconStep1.bonusActionsSpent === "number" && actorEconStep1.bonusActionsSpent >= Math.max(1, Number(actorEconStep1.bonusActionsMax) || 1))
        )
      );
      for (const opt of modalAttackOpts) {
        const oKey = String(opt.key || opt.canonicalKey || opt.id || "").trim();
        if (!oKey) continue;
        const isAct = selectedTradeoffSet.has(oKey);
        const optLbl = opt.label || opt.title || opt.name || "Attack option";
        const baMatches = _matchingTradeoffBaRiders(spec.weaponRiders, opt);
        const btnKids = [
          _gmDetEl("span", { className: "gmRiderToggleLabel" }, optLbl),
          _gmDetEl("span", { className: "gmRiderToggleState" + (isAct ? " is-included" : "") }, isAct ? "Included" : "Include")
        ];
        if (baMatches.length > 0) {
          const cueText = step1BonusActionUsed
            ? "Unlocks Bonus Action follow-up (requires Bonus Action) · Bonus action already spent"
            : "Unlocks Bonus Action follow-up (requires Bonus Action)";
          btnKids.push(_gmDetEl("span", {
            className: "gmGuidedSubNote",
            "data-gm-tradeoff-ba-cue": oKey
          }, cueText));
        }
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
          disabled: opt.available === false && !isAct,
          "aria-pressed": String(isAct),
          "data-gm-modal-attack-option": oKey,
          "data-gm-option-kind": opt.kind || "tradeoff",
          "data-gm-rider-included": String(isAct)
        }, btnKids);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          const next = new Set(Array.isArray(st.selectedTradeoffKeys) ? st.selectedTradeoffKeys : []);
          if (next.has(oKey)) next.delete(oKey);
          else next.add(oKey);
          st.selectedTradeoffKeys = Array.from(next);
          st.useManualAmount = false;
          rerenderModal();
        });
        preBtns.push(b);
      }
      const contestBlocks = [];
      for (const pr of preList) {
        if (!pr || !pr.contestedCheck) continue;
        const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        const isAct = includedPreSet.has(pKey) || pr.active === true;
        const ccLine = _formatContestedCheckLine(pr.contestedCheck);
        const outcome = st.contestOutcomes && typeof st.contestOutcomes === "object" ? (st.contestOutcomes[pKey] || "") : "";
        const blockKids = [];
        if (ccLine) {
          blockKids.push(_gmDetEl("span", {
            className: "gmModalPrepareRiderSummaryText",
            "data-gm-contest-info": pKey
          }, (pr.name || "Contest") + " · " + ccLine));
        }
        if (isAct) {
          const makeContestBtn = (val, lbl) => {
            const active = outcome === val;
            const cb = _gmDetEl("button", {
              type: "button",
              className: "gmTargetQuickBtn" + (active ? " is-active" : ""),
              "aria-pressed": String(active),
              "data-gm-contest-rider": pKey,
              "data-gm-contest-outcome": val
            }, lbl);
            cb.addEventListener("click", () => {
              if (!st.contestOutcomes || typeof st.contestOutcomes !== "object") st.contestOutcomes = {};
              st.contestOutcomes[pKey] = val;
              st.useManualAmount = false;
              rerenderModal();
            });
            return cb;
          };
          blockKids.push(_gmDetEl("div", {
            className: "gmTargetQuickRow",
            role: "group",
            "aria-label": "Contested check outcome for " + (pr.name || "Pre-attack"),
            "data-gm-contest-group": pKey
          }, [
            makeContestBtn("succeeded", "Succeeded"),
            makeContestBtn("failed", "Failed")
          ]));
          if (!outcome) {
            blockKids.push(_gmDetEl("span", {
              className: "gmModalPrepareRiderSummaryText",
              "data-gm-contest-pending": pKey
            }, "Choose Succeeded or Failed to resolve contested check"));
          } else if (outcome === "failed") {
            const failTxt = _formatContestedFailPreview(pr.contestedCheck);
            blockKids.push(_gmDetEl("span", {
              className: "gmModalPrepareRiderSummaryText",
              "data-gm-contest-fail-preview": pKey
            }, "Failed: " + (failTxt || "No bonus applied")));
          }
        }
        if (blockKids.length) {
          contestBlocks.push(_gmDetEl("div", {
            className: "gmModalPrepareRiderGroup",
            "data-gm-contest-block": pKey
          }, blockKids));
        }
      }
      for (const pr of preList) {
        const pKey = String(pr?.canonicalKey || pr?.id || pr?.name || "").trim();
        if (!pKey || !(includedPreSet.has(pKey) || pr.active === true)) continue;
        const upBlock = _gmDetRenderUpgradeDamageTypeChips(pr, st, rerenderModal);
        if (upBlock) contestBlocks.push(upBlock);
      }
      riderRows.push(_gmDetEl("div", { className: "gmModalPrepareRiderGroup" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Pre-attack options"),
        _gmDetEl("div", { className: "gmTargetQuickRow", role: "group", "aria-label": "Pre-attack options" }, preBtns),
        ...contestBlocks
      ]));
    }
    if (flow.riderModifiers?.hasModifiers) {
      const previewBits = [];
      if (isAttackStep && liveAttackDisplay) previewBits.push(liveAttackDisplay + " to hit");
      else if (isSaveStep && spec.saveAbility) previewBits.push((spec.saveDc ? ("DC " + spec.saveDc + " ") : "") + spec.saveAbility + " save");
      const prepFormula = effectiveMode === "heal"
        ? (roll?.healFormula || "")
        : (roll?.baseHitFormula || roll?.hitFormula || spec.damageFormula || "");
      if (prepFormula) previewBits.push(prepFormula + (effectiveMode === "damage" && roll?.damageType ? (" " + roll.damageType) : ""));
      if (spec.attackMode === "adv" && spec.advantageSources?.length) previewBits.push("Adv (" + spec.advantageSources.join(", ") + ")");
      else if (spec.forgoAdvantageApplied) previewBits.push("Forgo advantage → Normal");
      if (spec.ignoresShieldAC) previewBits.push("Ignores shield AC");
      if (Number(spec.penetratingCoverReduction) > 0) previewBits.push("−" + spec.penetratingCoverReduction + " cover");
      if (previewBits.length) {
        riderRows.push(_gmDetEl("div", {
          id: "gmModalPrepareRiderSummary",
          className: "gmModalPrepareRiderSummary",
          "data-gm-prepare-rider-summary": "true",
          "aria-live": "polite"
        }, [
          _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Live preview"),
          _gmDetEl("strong", { className: "gmModalPrepareRiderSummaryText" }, previewBits.join(" · "))
        ]));
      }
    }
    step0RidersEl = _gmDetEl("div", {
      id: "gmModalPrepareRiders",
      className: "gmModalPrepareRiders"
    }, riderRows);
  }

  const resourceBlockerEl = flow.resourceBlockers.length > 0
    ? _gmDetEl("div", {
        className: "gmModalResourceBlockerBanner",
        role: "status",
        "data-gm-resource-blocker": "true"
      }, flow.resourceBlockers.map(b => b.message).join(" · "))
    : null;

  const step0HeadingLabel = String(flow.verbs?.step1Heading || "Prepare & Target");
  const enhancedShotCueEl = flow.enhancedShotStatus?.active
    ? _gmDetEl("div", {
        id: "gmModalEnhancedShotCue",
        className: "weaponEnhancedShotCue",
        "data-gm-enhanced-shot-cue": "true"
      }, flow.enhancedShotStatus.label || "Enhanced shot — bypasses resistance/immunity to non-enhanced damage")
    : null;
  let step0CrbEl = null;
  if (isAttackStep && eligibleCrbs.length > 0) {
    const crbRows = eligibleCrbs.map(item => {
      const itemId = String(item.id || "");
      const isIncluded = selectedCrbIdSet.has(itemId);
      const titleText = item.label || item.effectName || "Bonus";
      const titleBtn = _gmDetEl("button", {
        type: "button",
        className: "ruleLink weaponRiderTitle"
      }, titleText);
      titleBtn.addEventListener("click", ev => {
        const src = item.source || { kind: item.isPower ? "power" : "feature", name: item.specEffectName || titleText };
        if (openRuleElement(src, ev.currentTarget, { profile: actorEvalCtx?.profile, session: actorEvalCtx?.session })) return;
        showInfo(titleText, [["Bonus", item.bonusDisplay || ""]], item.condition || (item.endsPowerOnUse ? "Ends Concentration on use." : "Consumed on use."));
      });
      const headChildren = [titleBtn];
      if (item.bonusDisplay) {
        headChildren.push(_gmDetEl("span", { className: "weaponRiderCost" }, item.bonusDisplay));
      }
      const cues = [];
      if (item.endsPowerOnUse) cues.push("Ends Concentration on use");
      if (item.condition) cues.push(item.condition);
      if (!cues.length && item.consumeOnUse) cues.push("Consumed on use");
      const lbl = isIncluded ? "Included" : "Include";
      const toggleBtn = _gmDetEl("button", {
        type: "button",
        className: "weaponRiderActionBtn is-toggle" + (isIncluded ? " is-included" : ""),
        "data-gm-consumable-bonus-id": itemId,
        "aria-pressed": String(isIncluded),
        "aria-label": lbl + " " + titleText + (item.bonusDisplay ? (" (" + item.bonusDisplay + ")") : "")
      }, lbl);
      toggleBtn.addEventListener("click", () => {
        if (selectedCrbIdSet.has(itemId)) {
          st.selectedConsumableBonusIds = st.selectedConsumableBonusIds.filter(x => x !== itemId);
        } else {
          st.selectedConsumableBonusIds = st.selectedConsumableBonusIds.concat([itemId]);
        }
        rerenderModal();
      });
      return _gmDetEl("div", {
        className: "weaponRiderRow" + (isIncluded ? " is-included" : ""),
        "data-gm-consumable-bonus-row": itemId
      }, [
        _gmDetEl("div", { className: "weaponRiderMain" }, [
          _gmDetEl("div", { className: "weaponRiderHead" }, headChildren),
          _gmDetEl("div", { className: "weaponRiderSummary" }, cues.join(" · "))
        ]),
        _gmDetEl("div", { className: "weaponRiderActions" }, [toggleBtn])
      ]);
    });
    const crbSectionChildren = [
      _gmDetEl("div", {
        className: "weaponRiderGroup",
        "data-rider-group": "consumableRollBonuses"
      }, [
        _gmDetEl("div", { className: "weaponRiderSubhead" }, "Consumable Roll Bonuses"),
        _gmDetEl("div", { className: "weaponRiderList" }, crbRows)
      ])
    ];
    if (selectedCrbs.length > 0 && !(flow.riderModifiers?.hasModifiers) && liveAttackDisplay) {
      crbSectionChildren.push(_gmDetEl("div", {
        id: "gmModalPrepareRiderSummary",
        className: "gmModalPrepareRiderSummary",
        "data-gm-prepare-rider-summary": "true",
        "aria-live": "polite"
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Live preview"),
        _gmDetEl("strong", { className: "gmModalPrepareRiderSummaryText" }, liveAttackDisplay + " to hit")
      ]));
    }
    step0CrbEl = _gmDetEl("section", {
      id: "gmModalConsumableBonuses",
      className: "weaponRiderSection",
      "aria-label": "Consumable roll bonuses"
    }, crbSectionChildren);
  }

  const isAttackOrSaveFirst = Boolean(isRuleBacked && (isAttackStep || isSaveStep));
  if (flow.activeStep === "preAttackContest") {
    const contestedList = Array.isArray(flow.activePipeline?.contestedPreAttackRiders)
      ? flow.activePipeline.contestedPreAttackRiders
      : [];
    const stagedPreSet = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
    const contestBlocks = [];
    let pendingContestMsg = "";
    for (const cr of contestedList) {
      if (!cr) continue;
      const cKey = String(cr.canonicalKey || cr.id || cr.name || "").trim();
      const isIncluded = stagedPreSet.has(cKey);
      const cc = cr.contestedCheck || {};
      const skillBonusVal = Number(cc.skillBonus ?? cc.actorBonus);
      const skillLine = [
        _gmFullAbilityName(cc.skillName || cc.abilityName || "Skill check"),
        Number.isFinite(skillBonusVal) && typeof formatToHitDisplay === "function" ? formatToHitDisplay(skillBonusVal) : "",
        cc.targetDefenseLabel || (cc.opposedSkill ? ("vs " + cc.opposedSkill) : "")
      ].filter(Boolean).join(" \u00b7 ");
      const curOut = st.contestOutcomes && typeof st.contestOutcomes === "object" ? String(st.contestOutcomes[cKey] || "") : "";
      if (isIncluded && !curOut && !pendingContestMsg) {
        pendingContestMsg = "Choose Succeeded or Failed for " + (cr.name || "contested check") + " to continue.";
      }
      const costTag = cr.costLabel && cr.costLabel !== "Free" ? (" \u00b7 " + cr.costLabel) : "";
      const includeBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetQuickBtn gmRiderToggleBtn" + (isIncluded ? " is-active is-included" : ""),
        disabled: cr.available === false && !isIncluded,
        "aria-pressed": String(isIncluded),
        "data-gm-pre-contest-include": cKey,
        "data-gm-rider-included": String(isIncluded)
      }, [
        _gmDetEl("span", { className: "gmRiderToggleLabel" }, (cr.name || "Contested Check") + costTag),
        _gmDetEl("span", { className: "gmRiderToggleState" + (isIncluded ? " is-included" : "") }, isIncluded ? "Included" : "Include")
      ]);
      includeBtn.addEventListener("click", () => {
        if (includeBtn.disabled) return;
        const next = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
        if (next.has(cKey)) {
          next.delete(cKey);
          if (st.contestOutcomes && typeof st.contestOutcomes === "object") delete st.contestOutcomes[cKey];
        } else {
          next.add(cKey);
        }
        st.stagedPreAttackKeys = Array.from(next);
        rerenderModal();
      });
      const makeBtn = (val, label) => {
        const active = curOut === val;
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (active ? " is-active" : ""),
          "aria-pressed": String(active),
          "data-gm-pre-contest-rider": cKey,
          "data-gm-pre-contest-outcome": val
        }, label);
        b.addEventListener("click", () => {
          if (!st.contestOutcomes || typeof st.contestOutcomes !== "object") st.contestOutcomes = {};
          st.contestOutcomes[cKey] = val;
          rerenderModal();
        });
        return b;
      };
      contestBlocks.push(_gmDetEl("div", {
        className: "gmModalPrepareRiderGroup",
        "data-gm-pre-contest-block": cKey
      }, [
        _gmDetEl("div", { className: "gmGuidedStepHead" }, [
          _gmDetEl("strong", { className: "gmGuidedStepTitle" }, cr.name || "Contested Check")
        ]),
        skillLine ? _gmDetEl("div", { className: "formulaBanner", id: "gmPreContestFormula" }, skillLine) : null,
        _gmDetEl("div", { className: "gmTargetQuickRow" }, [includeBtn]),
        isIncluded ? _gmDetEl("div", {
          className: "gmTargetQuickRow",
          role: "group",
          "aria-label": "Contested check outcome for " + (cr.name || "Contest")
        }, [
          makeBtn("succeeded", "Succeeded"),
          makeBtn("failed", "Failed")
        ]) : null
      ]));
    }
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep gmModalStep gmModalStepPane",
      "data-gm-modal-step": "preAttackContest",
      "data-gm-phase": "preAttackContest",
      "aria-label": "Pre-Attack Contest"
    }, [
      ...contestBlocks,
      appendGmPersistentAmmoSummary(flow, false),
      appendGmSingleValidationPrompt(pendingContestMsg)
    ]));
  }
  if (flow.activeStep === "prepare") {
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep gmModalStep gmModalStepPane",
      "data-gm-modal-step": "0",
      "data-gm-phase": "prepare",
      "aria-label": step0HeadingLabel
    }, [
      ...prepareSections,
      showTargetPicker ? _gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, (isFriendlyOnly ? "Friendly targets (" : "Targets (") + st.selectedTargetIds.length + " selected)"),
        ...step0HeadRight
      ]) : null,
      showTargetPicker && quickTargetBtns.length ? _gmDetEl("div", { className: "gmTargetQuickRow" }, quickTargetBtns) : null,
      showTargetPicker
        ? (targetGroupsEl
          ? targetGroupsEl
          : _gmDetEl("p", { className: "muted gmTargetEmptyMsg" }, isFriendlyOnly ? "No eligible friendly targets available." : "No active combatants available to target."))
        : null,
      enhancedShotCueEl,
      step0FireModeEl,
      step0RidersEl,
      step0CrbEl,
      resourceBlockerEl,
      step0TriggerEl,
      appendGmPersistentAmmoSummary(flow, false)
    ]));
  }

  const getReactionModTag = rx => {
    if (!rx || typeof rx !== "object") return "";
    if (rx.acBonus > 0) return "+" + rx.acBonus + " AC";
    const mk = String(rx.reactionModifierKind || "").trim();
    if (mk === "imposeDisadvantage") return "Disadv";
    if (mk === "grantAdvantage") return "Adv";
    if (mk === "rollBonus") return "Roll +";
    if (mk === "rollPenalty") return "Roll −";
    if (mk === "rollModifier") return "Roll mod";
    if (mk === "forcedReroll" || rx.resetsOutcome === true) return "Reroll";
    if (mk === "critDowngrade") return "Crit → Hit";
    if (mk === "saveOverride") return "Auto-save";
    if (mk === "saveModifier") return "Save mod";
    if (mk === "retaliate") return "Retaliate";
    if (mk === "damageReflect" || rx.canReflectOnZero === true) return "Reduce / Reflect";
    if (Number(rx.damageMultiplier) === 0.5) return "½ dmg";
    const allEffs = (Array.isArray(rx.effects) ? rx.effects : []).concat(Array.isArray(rx.activeEffects) ? rx.activeEffects : []);
    if (allEffs.some(e => e && e.type === "defense" && e.kind === "resistance")) return "Resist";
    if (mk === "damageMitigation") return "Mitigate";
    return "";
  };

  const deriveDamageMitigationSpec = rx => {
    const allEffs = (Array.isArray(rx.effects) ? rx.effects : []).concat(Array.isArray(rx.activeEffects) ? rx.activeEffects : []);
    const halve = Number(rx.damageMultiplier) === 0.5;
    const grantResistance = allEffs.some(e => e && e.type === "defense" && e.kind === "resistance");
    const drEff = allEffs.find(e => e && e.type === "damageReduction") || null;
    const staticFlat = drEff && Number.isFinite(Number(drEff.amount)) ? Math.max(0, Math.trunc(Number(drEff.amount))) : 0;
    const canReflectOnZero = Boolean(rx.canReflectOnZero === true);
    return {
      reactionId: rx.id,
      reactionName: rx.name,
      actorCombatantId: rx.actorCombatantId || null,
      actorCombatantName: rx.actorCombatantName || "",
      isAllyReaction: Boolean(rx.isAllyReaction),
      costLabel: rx.costLabel || "Reaction",
      modifierKind: rx.reactionModifierKind || "damageMitigation",
      halve,
      grantResistance,
      flatReduction: staticFlat,
      canReflectOnZero
    };
  };

  const reactionContextForModal = {
    spec,
    delivery: spec.delivery || (isAttackStep ? "attack" : (isSaveStep ? "save" : "")),
    attackRange: spec.attackRange || (spec.isMelee ? "melee" : (spec.isRanged ? "ranged" : "")),
    isWeapon: Boolean(spec.isWeapon),
    damageType: effectiveDamageType
  };

  const renderPhaseReactionStrip = (rxInfo, phase, t, opts = {}) => {
    if (!rxInfo) return null;
    const isPre = phase === "preDamage";
    const phaseList = isPre
      ? (Array.isArray(rxInfo.preDamageReactions)
          ? rxInfo.preDamageReactions
          : (Array.isArray(rxInfo.reactions) ? rxInfo.reactions.filter(r => r && r.reactionPhase === "preDamage") : []))
      : (Array.isArray(rxInfo.damagePhaseReactions)
          ? rxInfo.damagePhaseReactions
          : (Array.isArray(rxInfo.reactions) ? rxInfo.reactions.filter(r => r && r.reactionPhase !== "preDamage") : []));

    const eligiblePhaseList = phaseList.filter(r => r && (r.isAllyReaction || rxInfo.canReact));
    if (eligiblePhaseList.length > 0) {
      const expMap = st.expandedReactions || (st.expandedReactions = {});
      const expKey = t.combatantId + "::" + phase;
      const isExpanded = Boolean(expMap[expKey]);
      const visibleRx = eligiblePhaseList.slice(0, isExpanded ? eligiblePhaseList.length : 4);
      const targetCombatant = combatants.find(c => c && c.id === t.combatantId) || null;
      const targetEvalCtx = targetCombatant && typeof buildGmActorEvalContext === "function"
        ? buildGmActorEvalContext(targetCombatant)
        : null;

      const rxPills = visibleRx.map(rx => {
        const baseDisplay = rx.displayName || (rx.isAllyReaction && rx.actorCombatantName ? (rx.actorCombatantName + " · " + rx.name) : rx.name);
        const modTag = getReactionModTag(rx);
        const inspectLabel = baseDisplay + (modTag ? (" (" + modTag + ")") : "");
        const rxActorObj = rx.isAllyReaction && rx.actorCombatantId
          ? (combatants.find(c => c && c.id === rx.actorCombatantId) || null)
          : targetCombatant;
        const rxEvalCtx = rx.isAllyReaction && rxActorObj && typeof buildGmActorEvalContext === "function"
          ? buildGmActorEvalContext(rxActorObj)
          : targetEvalCtx;
        const inspectBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetReactionInspectBtn",
          "data-gm-inspect-target-reaction": t.combatantId + "::" + rx.id
        }, inspectLabel);
        inspectBtn.addEventListener("click", () => {
          let opened = false;
          if (rx.source && rx.kind !== "statblockReaction") {
            try {
              opened = Boolean(openRuleElement(rx.source, {
                profile: rxEvalCtx?.profile || null,
                session: rxEvalCtx?.session || null,
                trigger: inspectBtn
              }));
            } catch { opened = false; }
          }
          if (!opened) {
            const facts = [["Combatant", rx.isAllyReaction ? (rx.actorCombatantName || "Ally") : t.combatantName], ["Timing", rx.costLabel || "Reaction"]];
            if (rx.isAllyReaction) facts.push(["Protecting", t.combatantName]);
            if (rx.summary) facts.push(["Effect", rx.summary]);
            showInfo(rx.name, facts, rx.rulesText || rx.summary || "Reaction capability.", { trigger: inspectBtn });
          }
        });

        const useAttrs = {
          type: "button",
          className: "gmTargetReactionUseBtn",
          "data-gm-use-target-reaction": t.combatantId + "::" + rx.id,
          "data-gm-reaction-phase": phase,
          "data-gm-reaction-mod-kind": rx.reactionModifierKind || null
        };
        if (rx.isAllyReaction) {
          useAttrs["data-gm-ally-reaction"] = "true";
          if (rx.actorCombatantId) useAttrs["data-gm-reaction-actor-id"] = rx.actorCombatantId;
        }
        if (rx.canAfford === false) {
          useAttrs.disabled = true;
          useAttrs["aria-label"] = "Use " + rx.name + " (" + (rx.affordReason || "Insufficient resources") + ")";
        }
        const useBtn = _gmDetEl("button", useAttrs, "Use");
        useBtn.addEventListener("click", () => {
          if (rx.canAfford === false) return;
          if (!isPre) {
            // Step 2: stage damage-phase mitigation/reflect reaction for live HP/Conc preview & 1 atomic Undo commit
            if (!st.perTargetReactionMitigation || typeof st.perTargetReactionMitigation !== "object") {
              st.perTargetReactionMitigation = {};
            }
            st.perTargetReactionMitigation[t.combatantId] = deriveDamageMitigationSpec(rx);
            st.lastOutcome = null;
            rerenderModal();
            return;
          }
          if (typeof spendGmTargetReaction !== "function") return;
          const res = spendGmTargetReaction(t.combatantId, rx.id, {
            encounterId: liveEnc.id,
            context: reactionContextForModal
          });
          if (res && res.ok) {
            const reactorName = rx.isAllyReaction ? (rx.actorCombatantName || "Ally") : t.combatantName;
            const modKind = String(rx.reactionModifierKind || "").trim();
            if (!st.step1ModifiersById || typeof st.step1ModifiersById !== "object") st.step1ModifiersById = {};
            if (!Array.isArray(st.step1ModifiersById[t.combatantId])) st.step1ModifiersById[t.combatantId] = [];
            if (!st.rerollRequiredById || typeof st.rerollRequiredById !== "object") st.rerollRequiredById = {};

            let cueLabel = rx.name;
            if (rx.resetsOutcome === true || modKind === "forcedReroll") {
              st.perTargetOutcomes[t.combatantId] = null;
              if (st.perTargetReactionMitigation) delete st.perTargetReactionMitigation[t.combatantId];
              st.rerollRequiredById[t.combatantId] = { reactionName: rx.name, actorName: reactorName };
              cueLabel = rx.name + " · Reroll required";
            } else if (modKind === "critDowngrade") {
              if (st.perTargetOutcomes[t.combatantId] === "crit") {
                st.perTargetOutcomes[t.combatantId] = "hit";
              }
              cueLabel = rx.name + " · Crit → Hit";
            } else if (modKind === "saveOverride") {
              if (isSaveStep) {
                st.perTargetOutcomes[t.combatantId] = saveForHalf ? "save-half" : "save-none";
              }
              cueLabel = rx.name + " · Auto-succeed";
            } else if (rx.acBonus > 0 || modKind === "acBoost" || res.singleAttackAcBonus > 0) {
              const singleAc = Number(res.singleAttackAcBonus) > 0 && res.persistentEffect === false
                ? Math.trunc(Number(res.singleAttackAcBonus))
                : 0;
              if (singleAc > 0) {
                if (!st.step1AcBonusById || typeof st.step1AcBonusById !== "object") st.step1AcBonusById = {};
                st.step1AcBonusById[t.combatantId] = (Number(st.step1AcBonusById[t.combatantId]) || 0) + singleAc;
              }
              const totalStep1Ac = Number(st.step1AcBonusById?.[t.combatantId]) || 0;
              const effAcVal = res.liveAc && Number.isFinite(Number(res.liveAc.value))
                ? (res.liveAc.value + totalStep1Ac)
                : null;
              const addedAc = singleAc || res.spent?.acBonus || rx.acBonus || 0;
              cueLabel = rx.name
                + (singleAc > 0 ? (" (+" + singleAc + " AC, this attack)") : (addedAc > 0 && effAcVal === null ? (" (+" + addedAc + " AC)") : ""))
                + (effAcVal !== null ? (" → AC " + effAcVal) : "");
            } else if (modTag) {
              cueLabel = rx.name + " · " + modTag;
            }
            st.step1ModifiersById[t.combatantId].push({
              reactionId: rx.id,
              reactionName: rx.name,
              actorName: reactorName,
              modifierKind: modKind || "modifier",
              cueLabel
            });
            st.lastOutcome = null;

            if (typeof _syncHostTopBarAndFeedback === "function") {
              const totalStep1Ac = Number(st.step1AcBonusById?.[t.combatantId]) || 0;
              const effAcVal = res.liveAc && Number.isFinite(Number(res.liveAc.value))
                ? (res.liveAc.value + totalStep1Ac)
                : null;
              const acBit = (res.effectResult || res.singleAttackAcBonus > 0) && effAcVal !== null
                ? (" (AC " + effAcVal + (res.singleAttackAcBonus > 0 && res.persistentEffect === false ? " this attack" : "") + ")")
                : "";
              _syncHostTopBarAndFeedback(reactorName + " used " + rx.name + acBit + ".");
            }
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            rerenderModal();
          }
        });

        const isSpecialRx = Boolean(rx.usesSpecialReactionPool || String(rx.reactionKind || "").toLowerCase() === "special");
        const pillChildren = [inspectBtn];
        if (isSpecialRx) {
          pillChildren.push(_gmDetEl("span", {
            className: "gmTargetSpecialReactionTag",
            "data-gm-special-reaction-badge": "true"
          }, "(Special Reaction)"));
        }
        if (rx.costLabel && rx.costLabel !== "Reaction") {
          pillChildren.push(_gmDetEl("span", { className: "gmTargetReactionCost" }, rx.costLabel.replace(/^Reaction\s*·\s*/, "")));
        }
        pillChildren.push(useBtn);
        return _gmDetEl("span", {
          className: "gmTargetReactionPill" + (rx.isAllyReaction ? " is-ally" : "") + (isSpecialRx ? " is-special-reaction" : "") + (rx.canAfford === false ? " is-unaffordable" : ""),
          "data-gm-target-reaction-pill": rx.id,
          "data-gm-reaction-phase": phase,
          "data-gm-reaction-mod-kind": rx.reactionModifierKind || null,
          "data-gm-ally-reaction": rx.isAllyReaction ? "true" : null,
          "data-gm-special-reaction-pool": rx.specialReactionPoolId || null
        }, pillChildren);
      });

      if (eligiblePhaseList.length > 4) {
        const moreBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetLinkBtn",
          "data-gm-target-reactions-toggle": expKey
        }, isExpanded ? "Show fewer" : ("Show all (" + eligiblePhaseList.length + ")"));
        moreBtn.addEventListener("click", () => {
          expMap[expKey] = !isExpanded;
          rerenderModal();
        });
        rxPills.push(moreBtn);
      }

      const labelText = isPre
        ? "Pre-resolution reactions:"
        : (opts.includeTargetName ? ("Damage reactions (" + t.combatantName + "):") : "Damage reactions:");

      return _gmDetEl("div", {
        className: "gmTargetReactionStrip " + (isPre ? "is-pre-damage" : "is-damage-phase"),
        "data-gm-target-reaction-strip": t.combatantId,
        "data-gm-reaction-phase": phase
      }, [
        _gmDetEl("span", { className: "gmTargetReactionLabel" }, labelText),
        _gmDetEl("div", { className: "gmTargetReactionList" }, rxPills)
      ]);
    }
    if (isPre && !rxInfo.canReact) {
      return _gmDetEl("div", {
        className: "gmTargetReactionStrip is-spent is-pre-damage",
        "data-gm-target-reaction-strip": t.combatantId,
        "data-gm-reaction-phase": "preDamage"
      }, [
        _gmDetEl("span", {
          className: "gmTargetReactionStatusTag",
          "data-gm-target-reaction-status": rxInfo.reactionUsed ? "used" : "blocked"
        }, rxInfo.reactionUsed ? "Reaction used" : "Reaction blocked")
      ]);
    }
    return null;
  };

  // Pass 7.17z.8c: Target-side Free / No-Action Interrupts strip (Step 1 preDamage & Step 2 damagePhase; visible even when reactionUsed === true)
  const _gmDetDefaultDieBonusFromFormula = (formulaStr) => {
    const s = String(formulaStr || "").trim();
    const m = s.match(/(\d*)d(\d+)/i);
    if (m) {
      const cnt = Math.max(1, Number(m[1] || 1));
      const sides = Math.max(2, Number(m[2] || 6));
      return Math.ceil(cnt * (sides + 1) / 2);
    }
    const flat = s.match(/[+]?(\d+)/);
    return flat ? Math.max(1, Number(flat[1])) : 0;
  };

  const renderPhaseFreeInterruptStrip = (rxInfo, phase, t, opts = {}) => {
    if (!rxInfo) return null;
    const isPre = phase === "preDamage";
    const fiList = isPre
      ? (Array.isArray(rxInfo.preDamageFreeInterrupts) ? rxInfo.preDamageFreeInterrupts : [])
      : (Array.isArray(rxInfo.damagePhaseFreeInterrupts) ? rxInfo.damagePhaseFreeInterrupts : []);
    if (!fiList.length) return null;

    const targetCombatant = combatants.find(c => c && c.id === t.combatantId) || null;
    const targetEvalCtx = targetCombatant && typeof buildGmActorEvalContext === "function"
      ? buildGmActorEvalContext(targetCombatant)
      : null;

    const fiPills = fiList.map(fi => {
      const baseDisplay = fi.displayName || (fi.isAllyInterrupt && fi.actorCombatantName ? (fi.actorCombatantName + " · " + fi.name) : fi.name);
      const modTag = getReactionModTag(fi);
      const inspectLabel = baseDisplay + (modTag ? (" (" + modTag + ")") : "");
      const fiActorObj = fi.isAllyInterrupt && fi.actorCombatantId
        ? (combatants.find(c => c && c.id === fi.actorCombatantId) || null)
        : targetCombatant;
      const fiEvalCtx = fi.isAllyInterrupt && fiActorObj && typeof buildGmActorEvalContext === "function"
        ? buildGmActorEvalContext(fiActorObj)
        : targetEvalCtx;

      const inspectBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetReactionInspectBtn",
        "data-gm-inspect-free-interrupt": t.combatantId + "::" + fi.id
      }, inspectLabel);
      inspectBtn.addEventListener("click", () => {
        let opened = false;
        if (fi.source && fi.kind !== "statblockReaction") {
          try {
            opened = Boolean(openRuleElement(fi.source, {
              profile: fiEvalCtx?.profile || null,
              session: fiEvalCtx?.session || null,
              trigger: inspectBtn
            }));
          } catch { opened = false; }
        }
        if (!opened) {
          const facts = [
            ["Combatant", fi.isAllyInterrupt ? (fi.actorCombatantName || "Ally") : t.combatantName],
            ["Timing", fi.costLabel || "No Action"]
          ];
          if (fi.isAllyInterrupt) facts.push(["Protecting", t.combatantName]);
          if (fi.summary) facts.push(["Effect", fi.summary]);
          showInfo(fi.name, facts, fi.rulesText || fi.summary || "Free / No-Action interrupt.", { trigger: inspectBtn });
        }
      });

      const needsRolledAc = Boolean(
        isPre &&
        (fi.reactionModifierKind === "acBoost" || fi.hasAcBonusEffect) &&
        !(Number(fi.acBonus) > 0) &&
        fi.acBonusFormula
      );
      let acRollInput = null;
      const acRollKey = t.combatantId + "::" + fi.id;
      if (needsRolledAc) {
        if (!st.freeInterruptAcRolls || typeof st.freeInterruptAcRolls !== "object") st.freeInterruptAcRolls = {};
        const defaultVal = _gmDetDefaultDieBonusFromFormula(fi.acBonusFormula);
        const curVal = st.freeInterruptAcRolls[acRollKey] !== undefined ? st.freeInterruptAcRolls[acRollKey] : String(defaultVal || "");
        acRollInput = _gmDetEl("input", {
          type: "number",
          className: "gmFreeInterruptAcInput",
          min: "1",
          max: "20",
          step: "1",
          value: String(curVal),
          placeholder: fi.acBonusFormula,
          "aria-label": "Rolled AC bonus (" + fi.acBonusFormula + ") for " + fi.name,
          "data-gm-free-interrupt-ac-input": acRollKey
        });
        acRollInput.addEventListener("input", () => {
          st.freeInterruptAcRolls[acRollKey] = acRollInput.value;
        });
      }

      const isUnavailable = Boolean(fi.canAfford === false || fi.cadenceBlocked);
      const useAttrs = {
        type: "button",
        className: "gmTargetReactionUseBtn gmFreeInterruptUseBtn",
        "data-gm-use-free-interrupt": t.combatantId + "::" + fi.id,
        "data-gm-reaction-phase": phase,
        "data-gm-reaction-mod-kind": fi.reactionModifierKind || null,
        "data-gm-free-interrupt": "true"
      };
      if (fi.isAllyInterrupt) {
        useAttrs["data-gm-ally-interrupt"] = "true";
        if (fi.actorCombatantId) useAttrs["data-gm-interrupt-actor-id"] = fi.actorCombatantId;
      }
      if (isUnavailable) {
        useAttrs.disabled = true;
        useAttrs["aria-label"] = "Use " + fi.name + " (" + (fi.affordReason || "Interrupt unavailable") + ")";
      }
      const useBtn = _gmDetEl("button", useAttrs, "Use");
      useBtn.addEventListener("click", () => {
        if (isUnavailable) return;
        if (!isPre) {
          if (!st.perTargetReactionMitigation || typeof st.perTargetReactionMitigation !== "object") {
            st.perTargetReactionMitigation = {};
          }
          const mitSpec = deriveDamageMitigationSpec(fi);
          mitSpec.isFreeInterrupt = true;
          mitSpec.interruptId = fi.id;
          mitSpec.isAllyReaction = Boolean(fi.isAllyInterrupt);
          st.perTargetReactionMitigation[t.combatantId] = mitSpec;
          st.lastOutcome = null;
          rerenderModal();
          return;
        }
        if (typeof spendGmTargetFreeInterrupt !== "function") return;
        let rolledAcBonus = 0;
        if (needsRolledAc) {
          const rawStr = acRollInput ? acRollInput.value : st.freeInterruptAcRolls?.[acRollKey];
          const parsed = Math.trunc(Number(rawStr));
          rolledAcBonus = (Number.isFinite(parsed) && parsed > 0) ? parsed : _gmDetDefaultDieBonusFromFormula(fi.acBonusFormula);
        }
        const res = spendGmTargetFreeInterrupt(t.combatantId, fi.id, {
          encounterId: liveEnc.id,
          context: reactionContextForModal,
          rolledAcBonus: rolledAcBonus > 0 ? rolledAcBonus : undefined
        });
        if (res && res.ok) {
          const actorName = fi.isAllyInterrupt ? (fi.actorCombatantName || "Ally") : t.combatantName;
          const modKind = String(fi.reactionModifierKind || "").trim();
          if (!st.step1ModifiersById || typeof st.step1ModifiersById !== "object") st.step1ModifiersById = {};
          if (!Array.isArray(st.step1ModifiersById[t.combatantId])) st.step1ModifiersById[t.combatantId] = [];
          if (!st.rerollRequiredById || typeof st.rerollRequiredById !== "object") st.rerollRequiredById = {};

          let cueLabel = fi.name;
          if (fi.resetsOutcome === true || modKind === "forcedReroll") {
            st.perTargetOutcomes[t.combatantId] = null;
            if (st.perTargetReactionMitigation) delete st.perTargetReactionMitigation[t.combatantId];
            st.rerollRequiredById[t.combatantId] = { reactionName: fi.name, actorName };
            cueLabel = fi.name + " (No Action) · Reroll required";
          } else if (modKind === "critDowngrade") {
            if (st.perTargetOutcomes[t.combatantId] === "crit") {
              st.perTargetOutcomes[t.combatantId] = "hit";
            }
            cueLabel = fi.name + " (No Action) · Crit → Hit";
          } else if (modKind === "saveOverride") {
            if (isSaveStep) {
              st.perTargetOutcomes[t.combatantId] = saveForHalf ? "save-half" : "save-none";
            }
            cueLabel = fi.name + " (No Action) · Auto-succeed";
          } else if ((res.spent?.acBonus > 0) || res.singleAttackAcBonus > 0 || fi.acBonus > 0 || modKind === "acBoost") {
            const singleAc = Number(res.singleAttackAcBonus) > 0 && res.persistentEffect === false
              ? Math.trunc(Number(res.singleAttackAcBonus))
              : 0;
            if (singleAc > 0) {
              if (!st.step1AcBonusById || typeof st.step1AcBonusById !== "object") st.step1AcBonusById = {};
              st.step1AcBonusById[t.combatantId] = (Number(st.step1AcBonusById[t.combatantId]) || 0) + singleAc;
            }
            const totalStep1Ac = Number(st.step1AcBonusById?.[t.combatantId]) || 0;
            const effAcVal = res.liveAc && Number.isFinite(Number(res.liveAc.value))
              ? (res.liveAc.value + totalStep1Ac)
              : null;
            const added = singleAc || res.spent?.acBonus || fi.acBonus || rolledAcBonus;
            cueLabel = fi.name + " (No Action" + (added > 0 ? (", +" + added + " AC" + (singleAc > 0 ? " this attack" : "")) : "") + ")" + (effAcVal !== null ? (" → AC " + effAcVal) : "");
          } else if (modTag) {
            cueLabel = fi.name + " (No Action) · " + modTag;
          }
          st.step1ModifiersById[t.combatantId].push({
            reactionId: fi.id,
            reactionName: fi.name,
            actorName,
            modifierKind: modKind || "freeInterrupt",
            cueLabel
          });
          st.lastOutcome = null;

          if (typeof _syncHostTopBarAndFeedback === "function") {
            const totalStep1Ac = Number(st.step1AcBonusById?.[t.combatantId]) || 0;
            const effAcVal = res.liveAc && Number.isFinite(Number(res.liveAc.value))
              ? (res.liveAc.value + totalStep1Ac)
              : null;
            const acBit = effAcVal !== null && ((res.spent?.acBonus > 0) || res.singleAttackAcBonus > 0)
              ? (" (AC " + effAcVal + (res.singleAttackAcBonus > 0 && res.persistentEffect === false ? " this attack" : "") + ")")
              : "";
            _syncHostTopBarAndFeedback(actorName + " used " + fi.name + " (No Action)" + acBit + ".");
          }
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          rerenderModal();
        }
      });

      const costBadgeText = String(fi.costLabel || "No Action").trim() || "No Action";
      const pillChildren = [
        inspectBtn,
        _gmDetEl("span", {
          className: "gmTargetFreeInterruptCost",
          "data-gm-free-interrupt-cost": costBadgeText
        }, costBadgeText)
      ];
      if (acRollInput) pillChildren.push(acRollInput);
      pillChildren.push(useBtn);

      return _gmDetEl("span", {
        className: "gmTargetReactionPill gmTargetFreeInterruptPill" + (fi.isAllyInterrupt ? " is-ally" : "") + (isUnavailable ? " is-unaffordable" : ""),
        "data-gm-free-interrupt-pill": fi.id,
        "data-gm-reaction-phase": phase,
        "data-gm-reaction-mod-kind": fi.reactionModifierKind || null,
        "data-gm-ally-interrupt": fi.isAllyInterrupt ? "true" : null
      }, pillChildren);
    });

    const labelText = isPre
      ? "Free / No-Action interrupts:"
      : (opts.includeTargetName ? ("Free / No-Action damage interrupts (" + t.combatantName + "):") : "Free / No-Action damage interrupts:");

    return _gmDetEl("div", {
      className: "gmTargetReactionStrip gmTargetFreeInterruptStrip " + (isPre ? "is-pre-damage" : "is-damage-phase"),
      "data-gm-free-interrupt-strip": t.combatantId,
      "data-gm-reaction-phase": phase
    }, [
      _gmDetEl("span", { className: "gmTargetReactionLabel" }, labelText),
      _gmDetEl("div", { className: "gmTargetReactionList" }, fiPills)
    ]);
  };

  // ==================== STEP 1: Roll Check & Outcome Decision ====================
  const preview = guided?.step2?.preview
    || (st.selectedTargetIds.length && typeof previewGmActionOnTargetsPure === "function"
      ? previewGmActionOnTargetsPure(liveEnc, st.actorId, st.selectedTargetIds, _gmBuildActionSpecFromState(st, liveEnc))
      : null);
  const step1ById = new Map((guided?.step1?.targets || []).map(x => [x.combatantId, x]));

  const step1Badges = [];
  if (isAttackStep && guided?.step1?.attack) {
    const atk = guided.step1.attack;
    const soleTargetMods = (preview && Array.isArray(preview.targets) && preview.targets.length === 1)
      ? (preview.targets[0].targetAttackModifiers || null)
      : null;
    let headerRollMode = soleTargetMods ? soleTargetMods.rollMode : atk.rollMode;
    if (!soleTargetMods && actorCanSpendInsp && st.spendInspiration) {
      headerRollMode = (headerRollMode === "dis" || headerRollMode === "disadvantage") ? "normal" : "adv";
    }
    const atkDisp = atk.display || atk.signed;
    step1Badges.push(_gmDetEl("span", {
      className: "gmGuidedHeroBadge",
      "data-gm-guided-to-hit": atkDisp
    }, atkDisp + " to hit"));
    if (headerRollMode === "adv" || headerRollMode === "advantage") {
      step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-save", "data-gm-step1-roll-mode": "adv" }, "Advantage"));
    } else if (headerRollMode === "dis" || headerRollMode === "disadvantage") {
      step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold", "data-gm-step1-roll-mode": "dis" }, "Disadvantage"));
    }
    if (atk.critMin < 20) {
      step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Crit " + atk.critRangeLabel));
    }
  } else if (isSaveStep && guided?.step1?.save) {
    const sv = guided.step1.save;
    step1Badges.push(_gmDetEl("span", {
      className: "gmGuidedHeroBadge",
      "data-gm-guided-save-dc": sv.dc !== null ? String(sv.dc) : ""
    }, (sv.dc !== null ? ("DC " + sv.dc + " ") : "") + sv.ability + " Save"));
    step1Badges.push(_gmDetEl("span", { className: "gmTargetStatBadge" },
      sv.saveForHalf ? "Half on save" : "Negates on save"));
  }

  const atkCovRed = guided?.step1?.attackerCoverReduction || null;
  let coverRangeGroupEl = null;
  if (atkCovRed && atkCovRed.hasRangeConditional) {
    const activeCovRange = st.coverRange || atkCovRed.selectedRange || "<=30 ft";
    const rangeGroup = _gmDetEl("div", {
      className: "gmCoverRangeGroup",
      role: "group",
      "aria-label": "Target range for cover reduction",
      "data-gm-modal-cover-range-group": "true"
    }, [
      ["<=30 ft", "≤ 30 ft"],
      [">30 ft", "> 30 ft"]
    ].map(([rVal, rLabel]) => {
      const isAct = activeCovRange === rVal;
      const rBtn = _gmDetEl("button", {
        type: "button",
        className: "gmCoverChip" + (isAct ? " is-selected is-active" : ""),
        "aria-pressed": String(isAct),
        "data-gm-modal-cover-range": rVal
      }, rLabel);
      rBtn.addEventListener("click", () => {
        st.coverRange = rVal;
        rerenderModal();
      });
      return rBtn;
    }));
    coverRangeGroupEl = rangeGroup;
    step1Badges.push(rangeGroup);
  }

  // Pass 7.17y.7b: Tabletop GM resolves physical dice once modifiers & live AC update needs X+

  // Pass 7.17z.2 + Pass 7.20f: Context-filtered Step 1 Tactical Modifiers pill strip (zero VTT grid)
  let step1TacticalStripEl = null;
  if (isAttackStep) {
    const atkRangeNorm = String(spec.attackRange || st.actionInput?.attackRange || "").trim().toLowerCase();
    const isMeleeAtk = Boolean(
      spec.isMelee ?? st.actionInput?.isMelee ??
      (atkRangeNorm === "melee" || atkRangeNorm === "meleeorranged")
    );
    const isRangedAtk = Boolean(
      spec.isRanged ?? st.actionInput?.isRanged ??
      (atkRangeNorm === "ranged" || atkRangeNorm === "meleeorranged" || (!isMeleeAtk && atkRangeNorm !== "melee"))
    );
    const isPowerAtk = Boolean(
      spec.isPower || spec.powerType || spec.sourceKind === "power" ||
      st.actionInput?.isPower || st.actionInput?.powerType
    );
    const actorConds = actorCombatant && typeof getCombatantLiveConditions === "function"
      ? getCombatantLiveConditions(actorCombatant)
      : (Array.isArray(actorCombatant?.conditions) ? actorCombatant.conditions : []);
    const attackerIsProne = actorConds.some(c =>
      String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase() === "prone"
    );
    const flankingEnabled = typeof getGmFlankingRuleEnabled === "function" ? Boolean(getGmFlankingRuleEnabled()) : false;
    const nonLethalCheckSpec = Object.assign({}, st.actionInput || {}, spec, {
      damageType: effectiveDamageType || spec.damageType || st.actionInput?.damageType || "",
      melee: isMeleeAtk,
      isMelee: isMeleeAtk,
      isPower: isPowerAtk
    });
    const nonLethalEligible = typeof isGmActionNonLethalEligible === "function"
      ? Boolean(isGmActionNonLethalEligible(nonLethalCheckSpec))
      : false;

    const selectedTargetObjs = (Array.isArray(st.selectedTargetIds) ? st.selectedTargetIds : [])
      .map(tid => (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants.find(c => c && c.id === tid) : null))
      .filter(Boolean);

    const tacticalDefs = resolveGmStep1TacticalToggleDefs({
      isMelee: isMeleeAtk,
      isRanged: isRangedAtk,
      isPower: isPowerAtk,
      attackerIsProne,
      ignorePowerCover: Boolean(atkCovRed?.ignorePowerCover),
      flankingEnabled,
      nonLethalEligible,
      targets: selectedTargetObjs,
      within5ftActive: Boolean(st.within5ft)
    });

    const canGmInspireHere = Boolean(isAttackStep && actorCanSpendInsp);
    const canGmHelpAdvHere = Boolean(isAttackStep && actorCanUseHelpAdv);
    const canGmSpecialMeleeHere = Boolean(isAttackStep && isMeleeAtk && !isPowerAtk && (spec.zone === "action" || !spec.zone) && typeof buildSpecialMeleeAttackInfo === "function" && actorEvalCtx);
    if (tacticalDefs.length > 0 || canGmInspireHere || canGmHelpAdvHere || canGmSpecialMeleeHere) {
      const tacticalBtns = tacticalDefs.map(def => {
        const active = Boolean(st[def.key]);
        const btn = _gmDetEl("button", {
          type: "button",
          className: "gmTacticalChip" + (active ? " is-active" : ""),
          "aria-pressed": String(active),
          "data-gm-tactical-toggle": def.key
        }, def.label);
        btn.addEventListener("click", () => {
          st[def.key] = !st[def.key];
          st.lastOutcome = null;
          rerenderModal();
        });
        return btn;
      });
      if (canGmHelpAdvHere) {
        const helpAdvActive = Boolean(st.useHelpAdvantage);
        const helpBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTacticalChip" + (helpAdvActive ? " is-active" : ""),
          "aria-pressed": String(helpAdvActive),
          "data-gm-use-help-advantage": "true"
        }, "Use Help Advantage");
        helpBtn.addEventListener("click", () => {
          st.useHelpAdvantage = !st.useHelpAdvantage;
          st.lastOutcome = null;
          rerenderModal();
        });
        tacticalBtns.unshift(helpBtn);
      }
      if (canGmInspireHere) {
        const inspActive = Boolean(st.spendInspiration);
        const inspBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTacticalChip" + (inspActive ? " is-active" : ""),
          "aria-pressed": String(inspActive),
          "data-gm-spend-inspiration": "true"
        }, "Spend Inspiration (Advantage)");
        inspBtn.addEventListener("click", () => {
          st.spendInspiration = !st.spendInspiration;
          st.lastOutcome = null;
          rerenderModal();
        });
        tacticalBtns.unshift(inspBtn);
      }

      const stripChildren = [
        _gmDetEl("span", { className: "gmTacticalLabel" }, "Tactical"),
        _gmDetEl("div", { className: "gmTacticalChipGroup" }, tacticalBtns)
      ];

      if (canGmSpecialMeleeHere) {
        const spInfo = buildSpecialMeleeAttackInfo(actorEvalCtx.profile, actorEvalCtx.session, {
          spendInspiration: Boolean(st.spendInspiration),
          helpAdvLabel: st.useHelpAdvantage ? "Help" : ""
        });
        const spBtns = spInfo.modes.map(m => {
          const active = st.specialMeleeMode === m.id;
          const b = _gmDetEl("button", {
            type: "button",
            className: "gmTacticalChip" + (active ? " is-active" : ""),
            "aria-pressed": String(active),
            "data-gm-special-melee": m.id
          }, m.label);
          b.addEventListener("click", () => {
            if (st.specialMeleeMode === m.id) {
              st.specialMeleeMode = "";
              st.specialMeleeOutcome = "";
            } else {
              st.specialMeleeMode = m.id;
              st.specialMeleeOutcome = "";
            }
            rerenderModal();
          });
          return b;
        });
        stripChildren.push(_gmDetEl("span", { className: "gmTacticalLabel" }, "Special Melee"));
        stripChildren.push(_gmDetEl("div", { className: "gmTacticalChipGroup", "data-gm-special-melee-group": "true" }, spBtns));

        if (st.specialMeleeMode) {
          const selMode = spInfo.modes.find(m => m.id === st.specialMeleeMode) || spInfo.modes[0];
          const needsFreeHand = Boolean(selMode.requiresFreeHand);
          const handBlocked = needsFreeHand && !spInfo.hasFreeHand;
          const spDetailNodes = [
            _gmDetEl("div", { className: "actionGroupOptionSummary" },
              spInfo.skillLabel + " " + spInfo.checkDisplay + " · Target size ≤ " + spInfo.maxTargetSize + " · " + selMode.resultNote
            )
          ];
          if (handBlocked) {
            spDetailNodes.push(_gmDetEl("span", { className: "actionReqPill is-weapon-unusable" }, "Requires 1 free hand"));
          }
          const outBtns = [["succeeded", "Succeeded"], ["failed", "Failed"]].map(([val, lbl]) => {
            const active = st.specialMeleeOutcome === val;
            const ob = _gmDetEl("button", {
              type: "button",
              className: "gmTacticalChip" + (active ? " is-active" : ""),
              "aria-pressed": String(active),
              "data-gm-special-melee-outcome": val
            }, lbl);
            ob.addEventListener("click", () => {
              st.specialMeleeOutcome = val;
              rerenderModal();
            });
            return ob;
          });
          const applySpBtn = _gmDetEl("button", {
            type: "button",
            className: "gmPrimaryBtn",
            "data-gm-special-melee-apply": "true",
            disabled: !st.specialMeleeOutcome || handBlocked || !st.selectedTargetIds.length
          }, st.specialMeleeOutcome ? ("Apply " + selMode.label + " (" + (st.specialMeleeOutcome === "succeeded" ? "Succeeded" : "Failed") + ")") : "Select Succeeded or Failed");
          applySpBtn.addEventListener("click", () => {
            if (!st.specialMeleeOutcome || handBlocked || !st.selectedTargetIds.length) return;
            const tgtId = st.selectedTargetIds[0];
            const outKey = st.specialMeleeOutcome === "succeeded" ? "success" : "fail";
            const callOpts = {
              encounterId: liveEnc.id,
              outcome: outKey,
              ...(st.skipTurnSlotSpend ? { skipSlotSpend: true } : {}),
              ...(st.spendInspiration && actorCanSpendInsp ? { spendInspiration: true } : {}),
              ...(st.useHelpAdvantage && actorCanUseHelpAdv ? { useHelpAdvantage: true } : {}),
              ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {})
            };
            const spRes = st.specialMeleeMode === "grapple"
              ? performGmGrapple(st.actorId, tgtId, callOpts)
              : performGmShoveTrip(st.actorId, tgtId, Object.assign({}, callOpts, { mode: st.specialMeleeMode === "shove" ? "shove" : "trip", method: "contest" }));
            if (spRes && spRes.ok) {
              st.spendInspiration = false;
              st.useHelpAdvantage = false;
              st.readiedReleaseDeferred = false;
              if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
              else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
              if (typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(actorCombatant.name + " used " + selMode.label + " (" + (outKey === "success" ? "Succeeded" : "Failed") + ").");
              }
              closeGmActionResolutionModal({ restoreFocus: true });
            }
          });
          spDetailNodes.push(_gmDetEl("div", { className: "gmTacticalChipGroup", role: "group", "aria-label": "Special melee outcome" }, [...outBtns, applySpBtn]));
          stripChildren.push(_gmDetEl("div", { className: "auditCard", "data-gm-special-melee-panel": st.specialMeleeMode }, spDetailNodes));
        }
      }

      step1TacticalStripEl = _gmDetEl("div", {
        className: "gmModalTacticalStrip",
        role: "group",
        "aria-label": "Tactical modifiers",
        "data-gm-tactical-strip": "true"
      }, stripChildren);
    }
  }

  const step1Cards = [];
  const step2PreviewNodes = [];

  if (preview && Array.isArray(preview.targets) && preview.targets.length) {
    const hasMaxDamageOnNat1 = Boolean(
      isSaveStep &&
      (spec.maxDamageOnNat1 || (spec.fireModeInfo?.maxDamageOnNat1 && (spec.activeFireMode === "burst" || spec.activeFireMode === "rapid")))
    );
    const outcomeOpts = isAttackStep
      ? ((roll?.canCrit !== false) ? ["hit", "crit", "miss"] : ["hit", "miss"])
      : (isSaveStep
          ? (saveForHalf
              ? (hasMaxDamageOnNat1 ? ["save-fail", "save-fail-nat1", "save-half", "save-none"] : ["save-fail", "save-half", "save-none"])
              : (hasMaxDamageOnNat1 ? ["save-fail", "save-fail-nat1", "save-none"] : ["save-fail", "save-none"]))
          : []);

    for (const t of preview.targets) {
      const s1t = step1ById.get(t.combatantId) || null;
      const targetMods = t.targetAttackModifiers || s1t?.targetAttackModifiers || null;
      const curOutcome = ev ? ev.outcomesById[t.combatantId] : (st.perTargetOutcomes[t.combatantId] ?? null);
      const tMath = ev?.targetMathById?.[t.combatantId] || {
        attackTargetMath: s1t?.attackTargetMath || null,
        saveTargetMath: s1t?.saveTargetMath || null
      };
      const step1SingleAc = Number(st.step1AcBonusById?.[t.combatantId]) || 0;
      const effectiveTargetAc = (Number(t.acValue) || 0) + step1SingleAc;

      const statBadges = [
        _gmDetEl("span", {
          className: "gmTargetStatBadge" + ((t.ac?.delta || step1SingleAc > 0) ? " is-adjusted" : ""),
          "data-gm-preview-ac": String(effectiveTargetAc),
          "data-gm-step1-ac-bonus": step1SingleAc > 0 ? String(step1SingleAc) : null
        }, "AC " + effectiveTargetAc + (step1SingleAc > 0 ? (" (+" + step1SingleAc + ")") : "")),
        _gmDetEl("span", {
          className: "gmTargetStatBadge",
          "data-gm-preview-hp": t.hp + "/" + t.maxHp
        }, "HP " + t.hp + "/" + t.maxHp + (t.tempHp > 0 ? (" +" + t.tempHp) : ""))
      ];
      if (t.save) {
        const saveText = t.save.ability + " " + t.save.signed + (t.save.badgeText ? (" [" + t.save.badgeText + "]") : "");
        statBadges.push(_gmDetEl("span", {
          className: "gmTargetStatBadge is-save",
          "data-gm-preview-save": t.save.ability + ":" + t.save.signed
        }, saveText));
      }
      if (t.concentration) {
        statBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Conc: " + t.concentration));
      }

      // Explicit tabletop target number ("+X + 1dY to hit vs AC Y (Needs Z+)")
      const computedAtkMath = isAttackStep && typeof computeGmAttackTargetNumber === "function"
        ? computeGmAttackTargetNumber(liveAttackBonus, effectiveTargetAc, {
            critMin: guided?.step1?.attack?.critMin || 20,
            canCrit: roll?.canCrit !== false,
            attackBonusDisplay: liveAttackDisplay
          })
        : null;
      const computedSaveMath = isSaveStep && spec.saveDc !== null && spec.saveDc !== undefined && typeof computeGmSaveTargetNumber === "function"
        ? computeGmSaveTargetNumber(spec.saveDc, t.save?.bonus || 0, { ability: spec.saveAbility, badgeKind: t.save?.badgeKind || "" })
        : null;
      const mathSummary = isAttackStep
        ? (computedAtkMath?.heroLabel || (step1SingleAc === 0 && (tMath.attackTargetMath?.heroLabel || tMath.attackTargetMath?.summaryLabel)) || computedAtkMath?.summaryLabel || "")
        : (isSaveStep && spec.saveDc !== null && spec.saveDc !== undefined
            ? (computedSaveMath?.heroLabel || tMath.saveTargetMath?.heroLabel || tMath.saveTargetMath?.summaryLabel || computedSaveMath?.summaryLabel || "")
            : "");
      const targetMathEl = mathSummary
        ? _gmDetEl("div", {
            className: "gmModalTargetMath" + (isAttackOrSaveFirst ? " is-hero" : ""),
            "data-gm-target-math": t.combatantId
          }, mathSummary)
        : null;

      const defTags = _gmFormatTargetDefenseTags(t.defenses, effectiveDamageType);
      const defRow = defTags.length
        ? _gmDetEl("div", { className: "gmTargetDefRow" },
            defTags.map(dt => _gmDetEl("span", { className: "gmTargetDefTag is-" + dt.tone }, dt.label)))
        : null;

      const modalTargetCombatant = combatants.find(c => c && c.id === t.combatantId) || null;
      const showModalCover = Boolean(
        modalTargetCombatant &&
        (typeof isGmModalCoverApplicable === "function"
          ? isGmModalCoverApplicable(spec, modalTargetCombatant)
          : (isAttackStep || isSaveStep))
      );
      const modalCoverRow = showModalCover
        ? _renderGmCoverSegment(modalTargetCombatant, {
            context: "modal",
            encounter: liveEnc,
            coverInfo: t.cover || s1t?.cover || null,
            onChanged: () => rerenderModal()
          })
        : null;

      // Pass 7.17y.7b: Context-filtered, phase-split Target Ready Reactions (Step 1 = preDamage; Step 2 = damagePhase)
      const rxInfo = showReadyReactions
        ? (s1t?.readyReactions
          || (typeof resolveGmTargetReadyReactions === "function"
            ? resolveGmTargetReadyReactions(liveEnc, t.combatantId, reactionContextForModal)
            : null))
        : null;
      const reactionStripEl = renderPhaseReactionStrip(rxInfo, "preDamage", t);
      const freeInterruptStripEl = renderPhaseFreeInterruptStrip(rxInfo, "preDamage", t);

      const targetAffectedByOutcome = (
        curOutcome === "hit" ||
        curOutcome === "crit" ||
        curOutcome === "save-fail" ||
        curOutcome === "save-fail-nat1" ||
        curOutcome === "save-half" ||
        curOutcome === "full" ||
        (curOutcome === "save-pass" && (saveForHalf || (Number(spec.saveSuccessDamage) || 0) > 0)) ||
        (curOutcome === "save-none" && (Number(spec.saveSuccessDamage) || 0) > 0)
      );

      // Step 1 applied modifier cues & forced-reroll notice
      const appliedModCues = Array.isArray(st.step1ModifiersById?.[t.combatantId]) ? st.step1ModifiersById[t.combatantId] : [];
      const rerollInfo = st.rerollRequiredById?.[t.combatantId] || null;
      const step1ModCueRow = appliedModCues.length
        ? _gmDetEl("div", {
            className: "gmModalStep1ModRow",
            "data-gm-step1-mod-cues": t.combatantId
          }, appliedModCues.map(mc => _gmDetEl("span", {
            className: "gmModalStep1ModPill" + (mc.modifierKind === "forcedReroll" ? " is-gold" : ""),
            "data-gm-step1-mod-kind": mc.modifierKind
          }, mc.cueLabel)))
        : null;
      const rerollCueEl = rerollInfo
        ? _gmDetEl("div", {
            className: "gmModalRerollCue",
            role: "status",
            "data-gm-reroll-required": t.combatantId
          }, "Reroll required (" + rerollInfo.reactionName + ") — select new outcome")
        : null;

      // Unselected outcome buttons (NEVER pre-selected!)
      let outcomeRow = null;
      if (outcomeOpts.length > 0) {
        outcomeRow = _gmDetEl("div", {
          className: "gmTargetOutcomeBtns gmModalOutcomeBtns" + (curOutcome === null ? " is-awaiting" : ""),
          role: "group",
          "aria-label": "Roll outcome for " + t.combatantName,
          "data-gm-outcome-selected": curOutcome || ""
        }, outcomeOpts.map(oKey => {
          const active = curOutcome === oKey;
          const isCritBtn = oKey === "crit" || oKey === "save-fail-nat1";
          const isMissBtn = oKey === "miss" || oKey === "save-none";
          const ob = _gmDetEl("button", {
            type: "button",
            className: "gmTargetOutcomeBtn" + (active ? " is-active" : "") + (isCritBtn && active ? " is-crit" : "") + (isMissBtn && active ? " is-miss" : ""),
            "aria-pressed": String(active),
            "data-gm-target-outcome": t.combatantId + "::" + oKey
          }, _gmDetOutcomeLabel(oKey, saveForHalf, { saveSuccessDamage: Math.max(0, Number(spec.saveSuccessDamage) || 0) }));
          ob.addEventListener("click", () => {
            const effectiveKey = (oKey === "hit" && targetMods?.autoCritOnHit) ? "crit" : oKey;
            if (typeof setGmActionModalTargetOutcome === "function") {
              const updated = setGmActionModalTargetOutcome({ perTargetOutcomes: st.perTargetOutcomes }, t.combatantId, effectiveKey);
              st.perTargetOutcomes = updated.perTargetOutcomes;
            } else {
              st.perTargetOutcomes[t.combatantId] = effectiveKey;
            }
            if (st.rerollRequiredById && st.rerollRequiredById[t.combatantId]) {
              delete st.rerollRequiredById[t.combatantId];
            }
            if ((oKey === "miss" || oKey === "save-none") && st.perTargetReactionMitigation && st.perTargetReactionMitigation[t.combatantId]) {
              delete st.perTargetReactionMitigation[t.combatantId];
            }
            st.lastOutcome = null;
            st.lastMissNote = "";
            if (oKey === "miss" && isAttackStep && typeof shouldGmModalMissAutoCommit === "function" && typeof resolveGmActionOnTargets === "function") {
              const missEv = _gmDetEvaluateModalState(st, liveEnc);
              const missSlotGate = resolveApplySlotGate();
              const missFlow = buildGmActionResolutionFlowModel(liveEnc, missEv, {
                actorId: st.actorId,
                selectedTargetIds: st.selectedTargetIds,
                selectedChoiceIds: st.selectedChoiceIds,
                includeKill: Boolean(st.includeKill),
                hasOutcome: false,
                isFollowUpAttack: Boolean(st.isFollowUpAttack),
                followUpDepth: Math.max(0, Math.trunc(Number(st.followUpDepth) || 0)),
                followUpContext: st.followUpContext || null,
                isEnhancedShotOverride: (st.isEnhancedShotOverride === true || st.isEnhancedShotOverride === false) ? st.isEnhancedShotOverride : null
              });
              const missDec = shouldGmModalMissAutoCommit(missEv, {
                targetIds: st.selectedTargetIds,
                slotAllowed: missSlotGate.allowed,
                hasPendingReroll: Boolean(Object.keys(st.rerollRequiredById || {}).some(cid => st.selectedTargetIds.includes(cid))),
                countered: Boolean(st.counterCastOutcome && st.counterCastOutcome.ok),
                onMissTriggers: missEv?.step1Triggers || [],
                hasOnMissRiders: Boolean(missFlow && missFlow.hasOnMissRiders)
              });
              if (missDec && missDec.autoCommit) {
                executeModalCommit({ isFastMiss: true, autoCloseOrAdvance: true });
                return;
              }
            }
            // Pass M7p.39l: Auto-advance in-place to Damage, Riders & Commit when all targets have outcomes,
            // at least one target is affected, and no reroll or Legendary Resistance / onFailedSave prompt is pending.
            const nextEvAfterClick = _gmDetEvaluateModalState(st, liveEnc);
            const pendingReroll = Object.keys(st.rerollRequiredById || {}).some(cid => st.selectedTargetIds.includes(cid));
            const pendingFailSavePrompt = Boolean(
              isSaveStep &&
              nextEvAfterClick?.allOutcomesSelected &&
              st.selectedTargetIds.some(cid => {
                if (nextEvAfterClick.outcomesById?.[cid] !== "save-fail") return false;
                const tgtObj = combatants.find(c => c && c.id === cid) || null;
                const hasLr = Boolean(tgtObj && typeof resolveGmLegendaryResistance === "function" && resolveGmLegendaryResistance(tgtObj, { encounter: liveEnc })?.available);
                const hasFailTrig = Boolean((nextEvAfterClick.targetFailedSaveTriggersById?.[cid] || []).length > 0);
                return hasLr || hasFailTrig;
              })
            );
            const pendingContestsAfterClick = Array.isArray(spec?.pendingContests) ? spec.pendingContests.length : (Array.isArray(flow?.pendingContests) ? flow.pendingContests.length : 0);
            const missFlowForAdvance = (oKey === "miss" && isAttackStep && nextEvAfterClick?.allOutcomesSelected && !nextEvAfterClick?.anyTargetAffected)
              ? buildGmActionResolutionFlowModel(liveEnc, nextEvAfterClick, {
                  actorId: st.actorId,
                  selectedTargetIds: st.selectedTargetIds,
                  selectedChoiceIds: st.selectedChoiceIds,
                  includeKill: Boolean(st.includeKill),
                  hasOutcome: false,
                  isFollowUpAttack: Boolean(st.isFollowUpAttack),
                  followUpDepth: Math.max(0, Math.trunc(Number(st.followUpDepth) || 0)),
                  followUpContext: st.followUpContext || null,
                  isEnhancedShotOverride: (st.isEnhancedShotOverride === true || st.isEnhancedShotOverride === false) ? st.isEnhancedShotOverride : null
                })
              : null;
            const hasOnMissFollowAdvance = Boolean(
              missFlowForAdvance &&
              missFlowForAdvance.hasOnMissRiders &&
              !(Array.isArray(nextEvAfterClick?.step1Triggers) && nextEvAfterClick.step1Triggers.length > 0)
            );
            if (
              nextEvAfterClick &&
              nextEvAfterClick.allOutcomesSelected &&
              (nextEvAfterClick.anyTargetAffected || hasOnMissFollowAdvance) &&
              !pendingReroll &&
              !pendingFailSavePrompt &&
              pendingContestsAfterClick === 0
            ) {
              const advFlow = missFlowForAdvance || buildGmActionResolutionFlowModel(liveEnc, nextEvAfterClick, {
                actorId: st.actorId,
                selectedTargetIds: st.selectedTargetIds,
                selectedChoiceIds: st.selectedChoiceIds,
                includeKill: Boolean(st.includeKill),
                hasOutcome: false,
                isFollowUpAttack: Boolean(st.isFollowUpAttack),
                followUpDepth: Math.max(0, Math.trunc(Number(st.followUpDepth) || 0)),
                followUpContext: st.followUpContext || null,
                isEnhancedShotOverride: (st.isEnhancedShotOverride === true || st.isEnhancedShotOverride === false) ? st.isEnhancedShotOverride : null,
                selectedDiceTradeoff: st.selectedDiceTradeoff || null,
                selectedDiceTradeoffOption: st.selectedDiceTradeoffOption || null,
                riderSaveOutcomes: st.riderSaveOutcomes || null,
                preAttackContestOutcomes: st.preAttackContestOutcomes || null,
                activeStep: st.activeStep
              });
              const pipeSteps = Array.isArray(advFlow?.activePipeline?.stepIds) ? advFlow.activePipeline.stepIds : [];
              if (pipeSteps.includes("postHitDamage")) st.activeStep = "postHitDamage";
              else if (pipeSteps.includes("riderSaves")) st.activeStep = "riderSaves";
              else st.activeStep = "resolve";
            }
            rerenderModal();
          });
          return ob;
        }));
      }

      // Pass 7.17z.2: Live merged Adv / Disadv / Auto-Crit source pills from resolveGmTargetAttackModifiersPure()
      let attackModRowEl = null;
      if (isAttackStep && targetMods) {
        const modPills = [];
        if (targetMods.cancelled) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-cancelled",
            "data-gm-attack-mod-pill": "cancelled"
          }, "Normal (Adv: " + targetMods.advantageSources.join(", ") + " cancels Disadv: " + targetMods.disadvantageSources.join(", ") + ")"));
        } else if (targetMods.rollMode === "adv" && targetMods.advantageSources.length) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-adv",
            "data-gm-attack-mod-pill": "adv"
          }, "Adv: " + targetMods.advantageSources.join(", ")));
        } else if (targetMods.rollMode === "dis" && targetMods.disadvantageSources.length) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-dis",
            "data-gm-attack-mod-pill": "dis"
          }, "Disadv: " + targetMods.disadvantageSources.join(", ")));
        }
        if (targetMods.autoCritOnHit) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-autocrit",
            "data-gm-attack-mod-pill": "autocrit"
          }, "Auto-Crit ≤ 5 ft" + (targetMods.autoCritReason ? (" · " + targetMods.autoCritReason) : "")));
        }
        if (spec.forgoAdvantageApplied) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-cancelled",
            "data-gm-attack-mod-pill": "forgo-advantage"
          }, "Forgo advantage → Normal" + (spec.forgoAdvantageSource ? (" (" + spec.forgoAdvantageSource + ")") : "")));
        }
        if (spec.ignoresShieldAC) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-adv",
            "data-gm-attack-mod-pill": "ignores-shield"
          }, "Ignores shield AC"));
        }
        if (Number(spec.penetratingCoverReduction) > 0) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-adv",
            "data-gm-attack-mod-pill": "cover-reduction"
          }, "−" + spec.penetratingCoverReduction + " cover"));
        }
        if (st.nonLethal && targetMods.nonLethalEligible) {
          modPills.push(_gmDetEl("span", {
            className: "gmAttackModPill is-nonlethal",
            "data-gm-attack-mod-pill": "nonlethal"
          }, "Non-Lethal (KO at 0 HP)"));
        }
        if (modPills.length) {
          attackModRowEl = _gmDetEl("div", {
            className: "gmModalAttackModRow",
            "data-gm-target-attack-mods": t.combatantId
          }, modPills);
        }
      }

      // Pass 7.17z.6b: Step 1 Legendary Resistance 1-click override beside failing save targets
      let lrOverrideEl = null;
      let lrOverrideResId = "";
      let lrOverrideName = "";
      if (isSaveStep && (curOutcome === "save-fail" || curOutcome === "save-fail-nat1") && modalTargetCombatant && typeof resolveGmLegendaryResistance === "function") {
        const lrInfo = resolveGmLegendaryResistance(modalTargetCombatant, { encounter: liveEnc });
        if (lrInfo && lrInfo.available && lrInfo.remaining > 0) {
          lrOverrideResId = String(lrInfo.resourceId || "");
          lrOverrideName = String(lrInfo.name || "").trim().toLowerCase();
          const lrName = lrInfo.name || "Legendary Resistance";
          const lrBtn = _gmDetEl("button", {
            type: "button",
            className: "gmLrOverrideBtn",
            "data-gm-lr-override": t.combatantId,
            "data-gm-lr-resource": lrInfo.resourceId || "",
            "data-gm-lr-remaining": String(lrInfo.remaining),
            "data-gm-lr-max": String(lrInfo.max)
          }, "Use " + lrName + " (" + lrInfo.remaining + "/" + lrInfo.max + ") → Succeed");
          lrBtn.addEventListener("click", () => {
            if (typeof spendGmLegendaryResistance !== "function") return;
            const res = spendGmLegendaryResistance(t.combatantId, lrInfo.resourceId || "", { encounterId: liveEnc.id });
            if (!res || !res.ok) return;
            const savedKey = saveForHalf ? "save-half" : "save-none";
            if (typeof setGmActionModalTargetOutcome === "function") {
              const updated = setGmActionModalTargetOutcome({ perTargetOutcomes: st.perTargetOutcomes }, t.combatantId, savedKey);
              st.perTargetOutcomes = updated.perTargetOutcomes;
            } else {
              st.perTargetOutcomes[t.combatantId] = savedKey;
            }
            if (st.rerollRequiredById && st.rerollRequiredById[t.combatantId]) {
              delete st.rerollRequiredById[t.combatantId];
            }
            if (!st.step1ModifiersById || typeof st.step1ModifiersById !== "object") st.step1ModifiersById = {};
            const prevCues = Array.isArray(st.step1ModifiersById[t.combatantId]) ? st.step1ModifiersById[t.combatantId].slice() : [];
            prevCues.push({
              modifierKind: "autoSucceedSave",
              cueLabel: (res.name || lrName) + " used (" + res.remaining + "/" + res.max + " left) → Saved"
            });
            st.step1ModifiersById[t.combatantId] = prevCues;
            st.lastOutcome = null;
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            rerenderModal();
            if (typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback(t.combatantName + " used " + (res.name || lrName) + " (" + res.remaining + "/" + res.max + " left) to succeed on the save.");
            }
          });
          lrOverrideEl = _gmDetEl("div", {
            className: "gmLrOverrideStrip",
            "data-gm-lr-override-strip": t.combatantId
          }, [lrBtn]);
        }
      }

      // Per-target onFailedSave trigger strip (excluding autoSucceedSave when dedicated LR override handles it)
      const rawFailTrigs = ev?.targetFailedSaveTriggersById?.[t.combatantId] || [];
      const failTrigs = rawFailTrigs.filter(tr => {
        if (!tr) return false;
        if (tr.autoSucceedSave === true || tr.grant?.autoSucceedSave === true) return false;
        if (lrOverrideEl && lrOverrideResId && tr.resourceId && tr.resourceId === lrOverrideResId) return false;
        if (lrOverrideEl && lrOverrideName && String(tr.name || "").trim().toLowerCase() === lrOverrideName) return false;
        return true;
      });
      const failTrigEl = _gmDetRenderModalTriggerStrip(failTrigs, st, liveEnc, "step1-save-fail:" + t.combatantId, rerenderModal, t.combatantId);

      if (st.guardInterceptNote && step1Cards.length === 0) {
        step1Cards.push(_gmDetEl("div", {
          className: "gmGuardInterceptBanner",
          role: "status",
          "data-gm-guard-intercept-active": "true"
        }, st.guardInterceptNote));
      }
      const guardInterceptEl = (() => {
          if (!isAttackStep || typeof resolveGmGuardInterceptForTarget !== "function") return null;
          const guardInfo = resolveGmGuardInterceptForTarget(liveEnc, t.combatantId);
          if (!guardInfo || !guardInfo.available) return null;
          const interceptBtn = _gmDetEl("button", {
            type: "button",
            className: "gmGuardInterceptBtn",
            "data-gm-guard-intercept": t.combatantId + "::" + guardInfo.guardianId,
            "data-gm-guard-normal-damage": guardInfo.guardNormalDamage ? "true" : "false"
          }, "Redirect hit");
          interceptBtn.addEventListener("click", () => {
            const wasCrit = curOutcome === "crit";
            const nextOutcome = wasCrit ? "crit" : "hit";
            const nextIds = (Array.isArray(st.selectedTargetIds) ? st.selectedTargetIds : []).map(id => (id === t.combatantId ? guardInfo.guardianId : id));
            if (!nextIds.includes(guardInfo.guardianId)) nextIds.push(guardInfo.guardianId);
            st.selectedTargetIds = Array.from(new Set(nextIds));
            const nextOutcomes = Object.assign({}, st.perTargetOutcomes || {});
            delete nextOutcomes[t.combatantId];
            nextOutcomes[guardInfo.guardianId] = nextOutcome;
            st.perTargetOutcomes = nextOutcomes;
            if (!guardInfo.guardNormalDamage) {
              const fStr = roll?.hitFormula || spec.damageFormula || "";
              const maxDmg = typeof computeGmMaxDamageFromFormula === "function"
                ? computeGmMaxDamageFromFormula(fStr, wasCrit)
                : 0;
              if (maxDmg > 0) {
                st.amount = maxDmg;
                st.useManualAmount = true;
              }
            } else {
              st.useManualAmount = false;
            }
            st.guardInterceptNote = guardInfo.guardianName + " intercepted hit for " + guardInfo.targetName + " (No Action · " + (guardInfo.guardNormalDamage ? "normal damage" : "max damage") + ", editable)";
            st.lastOutcome = null;
            rerenderModal();
          });
          return _gmDetEl("div", {
            className: "gmGuardInterceptStrip",
            "data-gm-guard-intercept-strip": t.combatantId
          }, [
            _gmDetEl("span", { className: "gmGuardInterceptLabel" }, guardInfo.label + " — " + (guardInfo.guardNormalDamage ? "normal dmg" : "max dmg")),
            interceptBtn
          ]);
        })();

      const cardChildren = isAttackOrSaveFirst
        ? [
            _gmDetEl("div", { className: "gmAttackFirstHeroRow" }, [
              _gmDetEl("div", { className: "gmTargetPreviewHead" }, [
                _gmDetEl("strong", { className: "gmTargetPreviewName" }, t.combatantName),
                _gmDetEl("div", { className: "gmTargetStatRow" }, statBadges)
              ])
            ]),
            targetMathEl,
            outcomeRow,
            attackModRowEl,
            rerollCueEl,
            step1ModCueRow,
            modalCoverRow,
            defRow,
            reactionStripEl,
            freeInterruptStripEl,
            guardInterceptEl,
            lrOverrideEl,
            failTrigEl
          ]
        : [
            _gmDetEl("div", { className: "gmTargetPreviewHead" }, [
              _gmDetEl("strong", { className: "gmTargetPreviewName" }, t.combatantName),
              _gmDetEl("div", { className: "gmTargetStatRow" }, statBadges)
            ]),
            targetMathEl,
            outcomeRow,
            attackModRowEl,
            rerollCueEl,
            step1ModCueRow,
            modalCoverRow,
            defRow,
            reactionStripEl,
            freeInterruptStripEl,
            guardInterceptEl,
            lrOverrideEl,
            failTrigEl
          ];

      step1Cards.push(_gmDetEl("div", {
        className: "gmTargetPreviewCard" + (isAttackOrSaveFirst ? " gmAttackFirstTargetCard" : "") + (curOutcome === null && requiresRollDecision ? " is-awaiting-outcome" : "") + (rerollInfo ? " is-reroll-required" : ""),
        "data-gm-preview-target": t.combatantId
      }, cardChildren));

      // Build Step 2 post-mitigation preview & paired damage-phase reaction strip directly beside this affected target
      const impactBits = [];
      let isReflected = false;
      if (t.damage) {
        if (t.damage.skipped) {
          impactBits.push("Miss / 0 damage");
        } else {
          const mitText = t.damage.mitigation?.note
            || (t.damage.mitigation?.label && t.damage.mitigation.label !== "Normal" ? t.damage.mitigation.label : "");
          const mitNote = mitText ? (" (" + mitText + ")") : "";
          impactBits.push(t.damage.finalAmount + " dmg" + mitNote + " → " + t.damage.projectedHp + "/" + t.maxHp + " HP");
          isReflected = Boolean(t.damage.mitigation?.reflected);
          if (t.damage.readyAutoStopper) {
            impactBits.push("Auto-stopper: " + t.damage.readyAutoStopper.name + " (1 HP)");
          } else if (t.damage.wouldDropToZero) {
            impactBits.push(t.damage.readyPromptStoppers?.length
              ? ("0 HP · Prompt: " + t.damage.readyPromptStoppers.map(s => s.name).join(", "))
              : "Drops to 0 HP");
          }
          if (t.damage.concentrationCheckDc !== null) {
            impactBits.push("Conc DC " + t.damage.concentrationCheckDc);
          }
        }
      }
      if (t.heal) {
        impactBits.push("+" + t.heal.actualHeal + " HP" + (t.heal.weakenedHalved ? " (Weakened ½)" : "") + " → " + t.heal.projectedHp + "/" + t.maxHp);
      }
      if (t.tempHpGain) {
        impactBits.push("Temp HP → " + t.tempHpGain.projectedTempHp);
      }
      for (const cp of (t.conditions || [])) {
        if (cp.skipped) continue;
        impactBits.push(cp.immuneWarning ? (cp.name + " (Immune!)") : ("+" + cp.name));
      }

      let targetStep2RxNode = null;
      if (targetAffectedByOutcome && effectiveMode === "damage") {
        const stagedMit = st.perTargetReactionMitigation?.[t.combatantId] || null;
        if (stagedMit) {
          const halveBtn = _gmDetEl("button", {
            type: "button",
            className: "gmStep2MitModeBtn" + (stagedMit.halve ? " is-active" : ""),
            "aria-pressed": String(Boolean(stagedMit.halve)),
            "data-gm-step2-mit-halve": t.combatantId
          }, "½ Halve");
          halveBtn.addEventListener("click", () => {
            stagedMit.halve = !stagedMit.halve;
            rerenderModal();
          });

          const resistBtn = _gmDetEl("button", {
            type: "button",
            className: "gmStep2MitModeBtn" + (stagedMit.grantResistance ? " is-active" : ""),
            "aria-pressed": String(Boolean(stagedMit.grantResistance)),
            "data-gm-step2-mit-resist": t.combatantId
          }, "Resist");
          resistBtn.addEventListener("click", () => {
            stagedMit.grantResistance = !stagedMit.grantResistance;
            rerenderModal();
          });

          const flatInput = _gmDetEl("input", {
            type: "number",
            className: "gmStep2MitFlatInput",
            min: "0",
            step: "1",
            value: String(Math.max(0, Math.trunc(Number(stagedMit.flatReduction) || 0))),
            "aria-label": "Rolled damage reduction for " + t.combatantName,
            "data-gm-step2-reduction-input": t.combatantId
          });
          flatInput.addEventListener("input", () => {
            stagedMit.flatReduction = Math.max(0, Math.trunc(Number(flatInput.value) || 0));
            refreshStep2ImpactOnly();
          });

          const cancelBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetLinkBtn",
            "data-gm-step2-cancel-reaction": t.combatantId
          }, "Cancel");
          cancelBtn.addEventListener("click", () => {
            if (st.perTargetReactionMitigation) delete st.perTargetReactionMitigation[t.combatantId];
            rerenderModal();
          });

          targetStep2RxNode = _gmDetEl("div", {
            className: "gmStep2MitigationActive" + (stagedMit.isFreeInterrupt ? " is-free-interrupt" : ""),
            "data-gm-step2-staged-reaction": t.combatantId,
            "data-gm-step2-free-interrupt": stagedMit.isFreeInterrupt ? "true" : null,
            "data-gm-reaction-phase": "damagePhase"
          }, [
            _gmDetEl("span", { className: "gmStep2MitigationName" },
              (stagedMit.isAllyReaction && stagedMit.actorCombatantName ? (stagedMit.actorCombatantName + " · ") : "") + stagedMit.reactionName),
            stagedMit.isFreeInterrupt
              ? _gmDetEl("span", { className: "gmStep2FreeBadge" }, "No Action")
              : null,
            halveBtn,
            resistBtn,
            _gmDetEl("label", { className: "gmStep2MitFlatWrap" }, [
              _gmDetEl("span", { className: "gmStep2MitFlatLabel" }, "−"),
              flatInput
            ]),
            cancelBtn
          ]);
        } else {
          const dmgRxStrip = renderPhaseReactionStrip(rxInfo, "damagePhase", t, { includeTargetName: false });
          const dmgFiStrip = renderPhaseFreeInterruptStrip(rxInfo, "damagePhase", t, { includeTargetName: false });
          if (dmgRxStrip && dmgFiStrip) {
            targetStep2RxNode = _gmDetEl("div", { className: "gmStep2RxStack" }, [dmgRxStrip, dmgFiStrip]);
          } else {
            targetStep2RxNode = dmgRxStrip || dmgFiStrip || null;
          }
        }
      }

      if (impactBits.length || targetStep2RxNode) {
        const reflectBadge = isReflected
          ? _gmDetEl("span", {
              className: "gmStep2ReflectBadge",
              "data-gm-step2-reflected": t.combatantId
            }, "Reflected!")
          : null;
        step2PreviewNodes.push(_gmDetEl("div", {
          className: "gmModalImpactRow" + (targetStep2RxNode ? " has-reactions" : ""),
          "data-gm-step2-impact-target": t.combatantId
        }, [
          _gmDetEl("div", { className: "gmModalImpactLine" }, [
            _gmDetEl("strong", { className: "gmModalImpactName" }, t.combatantName + ": "),
            _gmDetEl("span", {
              className: "gmTargetProjectedLine",
              "data-gm-step2-projected-line": t.combatantId
            }, impactBits.join(" · ")),
            reflectBadge
          ]),
          targetStep2RxNode
        ]));
      }
    }
  }

  const step1Title = isAttackStep
    ? "Roll Check & Outcome"
    : (isSaveStep ? "Saving Throw & Outcome" : "Target Stats & Reactions");
  const step1MissTrigEl = _gmDetRenderModalTriggerStrip(ev?.step1Triggers, st, liveEnc, "step1-miss", rerenderModal);

  // Pass 7.17z.5b — Step 1 Counter-Cast Interrupt Strip for Force/Tech powers in #gmActionResolutionModal
  let step1CounterCastEl = null;
  const isSustainedModal = Boolean(spec.isSustainedReactivation || st.actionInput?.isSustainedReactivation);
  const modalPowerObj = st.actionInput?.power || (spec.sourceKind === "power" && typeof powerRule === "function" ? powerRule(spec.name) : null);
  const modalPowerType = String(modalPowerObj?.type || spec.powerType || st.actionInput?.powerType || "").trim();
  const isModalPowerCast = !isSustainedModal && (modalPowerType === "Force" || modalPowerType === "Tech");
  if (isModalPowerCast) {
    if (st.counterCastOutcome && st.counterCastOutcome.ok) {
      step1CounterCastEl = _gmDetRenderCounterCastAbortedBanner(st.counterCastOutcome, {
        onUndo: () => {
          if (typeof undoGmEncounter === "function") undoGmEncounter(liveEnc.id);
          st.counterCastOutcome = null;
          st.step1AcBonusById = {};
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          rerenderModal();
        }
      });
    } else if (typeof renderGmCounterCastInterruptStrip === "function") {
      step1CounterCastEl = renderGmCounterCastInterruptStrip(liveEnc, st.actorId, {
        name: modalPowerObj?.name || spec.name,
        powerType: modalPowerType,
        castLevel: st.castLevel !== null && st.castLevel !== undefined ? st.castLevel : (spec.castLevel ?? modalPowerObj?.level ?? 0),
        castingPeriod: modalPowerObj?.castingPeriod || spec.castingPeriod || "",
        turnSlot: _gmDetResolveTargetPanelTurnSlot(spec, st)
      }, {
        skippedIds: st.skippedCounterCastIds,
        onCountered: (res) => {
          st.counterCastOutcome = res;
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          rerenderModal();
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(res.interrupterName + " countered " + res.casterPowerName + " with " + res.counterPowerName + ".");
          }
        },
        onSkip: (intr) => {
          if (!Array.isArray(st.skippedCounterCastIds)) st.skippedCounterCastIds = [];
          if (!st.skippedCounterCastIds.includes(intr.combatantId)) st.skippedCounterCastIds.push(intr.combatantId);
          rerenderModal();
        }
      });
    }
  }

  const lastMissBannerEl = st.lastMissNote
    ? _gmDetEl("div", {
        className: "gmAttackFirstMissBanner",
        role: "status",
        "data-gm-attack-miss-banner": "true"
      }, [
        _gmDetEl("span", null, st.lastMissNote),
        typeof undoGmEncounter === "function"
          ? (() => {
              const ub = _gmDetEl("button", {
                type: "button",
                className: "gmTargetLinkBtn",
                "data-gm-miss-banner-undo": "true"
              }, "Undo");
              ub.addEventListener("click", () => {
                undoGmEncounter(liveEnc.id);
                st.lastMissNote = "";
                st.step1AcBonusById = {};
                if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
                rerenderModal();
              });
              return ub;
            })()
          : null
      ])
    : null;

  let step1PostRollAdjustEl = null;
  if (isAttackStep) {
    const postRollAdjustList = allPreList.filter(pr => pr && pr.allowPostRollBeforeOutcome === true);
    if (postRollAdjustList.length > 0) {
      const includedPreSet = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
      const adjBtns = postRollAdjustList.map(pr => {
        const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        const isAct = includedPreSet.has(pKey) || pr.active === true;
        const costTag = pr.costLabel && pr.costLabel !== "Free" ? (" · " + pr.costLabel) : "";
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
          disabled: pr.available === false && !isAct,
          "aria-pressed": String(isAct),
          "data-gm-post-roll-adjust-rider": pKey,
          "data-gm-rider-included": String(isAct)
        }, [
          _gmDetEl("span", { className: "gmRiderToggleLabel" }, (pr.name || "Adjust roll") + costTag),
          _gmDetEl("span", { className: "gmRiderToggleState" + (isAct ? " is-included" : "") }, isAct ? "Included" : "Include")
        ]);
        b.addEventListener("click", () => {
          if (b.disabled) return;
          const next = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
          if (next.has(pKey)) {
            next.delete(pKey);
            if (st.contestOutcomes && typeof st.contestOutcomes === "object") delete st.contestOutcomes[pKey];
          } else {
            next.add(pKey);
          }
          st.stagedPreAttackKeys = Array.from(next);
          rerenderModal();
        });
        return b;
      });
      const adjContestBlocks = [];
      for (const pr of postRollAdjustList) {
        if (!pr || !pr.contestedCheck) continue;
        const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        const isAct = includedPreSet.has(pKey) || pr.active === true;
        const ccLine = _formatContestedCheckLine(pr.contestedCheck);
        const outcome = st.contestOutcomes && typeof st.contestOutcomes === "object" ? (st.contestOutcomes[pKey] || "") : "";
        const blockKids = [];
        if (ccLine) {
          blockKids.push(_gmDetEl("span", {
            className: "gmModalPrepareRiderSummaryText",
            "data-gm-contest-info": pKey
          }, (pr.name || "Contest") + " · " + ccLine));
        }
        if (isAct) {
          const makeContestBtn = (val, lbl) => {
            const active = outcome === val;
            const cb = _gmDetEl("button", {
              type: "button",
              className: "gmTargetQuickBtn" + (active ? " is-active" : ""),
              "aria-pressed": String(active),
              "data-gm-contest-rider": pKey,
              "data-gm-contest-outcome": val
            }, lbl);
            cb.addEventListener("click", () => {
              if (!st.contestOutcomes || typeof st.contestOutcomes !== "object") st.contestOutcomes = {};
              st.contestOutcomes[pKey] = val;
              rerenderModal();
            });
            return cb;
          };
          blockKids.push(_gmDetEl("div", {
            className: "gmTargetQuickRow",
            role: "group",
            "aria-label": "Contested check outcome for " + (pr.name || "Adjust roll"),
            "data-gm-contest-group": pKey
          }, [
            makeContestBtn("succeeded", "Succeeded"),
            makeContestBtn("failed", "Failed")
          ]));
          if (!outcome) {
            blockKids.push(_gmDetEl("span", {
              className: "gmModalPrepareRiderSummaryText",
              "data-gm-contest-pending": pKey
            }, "Choose Succeeded or Failed to resolve contested check"));
          } else if (outcome === "failed") {
            const failTxt = _formatContestedFailPreview(pr.contestedCheck);
            blockKids.push(_gmDetEl("span", {
              className: "gmModalPrepareRiderSummaryText",
              "data-gm-contest-fail-preview": pKey
            }, "Failed: " + (failTxt || "No bonus applied")));
          }
        }
        if (blockKids.length) {
          adjContestBlocks.push(_gmDetEl("div", {
            className: "gmModalPrepareRiderGroup",
            "data-gm-contest-block": pKey
          }, blockKids));
        }
      }
      step1PostRollAdjustEl = _gmDetEl("div", {
        id: "gmModalPostRollAdjust",
        className: "gmModalPostRollAdjust",
        "data-gm-post-roll-adjust": "true"
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Adjust roll before outcome"),
        _gmDetEl("div", { className: "gmTargetQuickRow", role: "group", "aria-label": "Adjust roll before outcome" }, adjBtns),
        ...adjContestBlocks
      ]);
    }
  }

  const followUpCommitBannerEl = (st.isFollowUpAttack && st.followUpCommitBannerText)
    ? _gmDetRenderFollowUpCommitBanner(st.followUpCommitBannerText)
    : null;
  const followUpContextBannerEl = (st.isFollowUpAttack && st.followUpContext)
    ? _gmDetRenderFollowUpBanner(st.followUpContext)
    : null;

  if (flow.activeStep === "roll") {
    let followUpTargetPickerEl = null;
    if (st.isFollowUpAttack && st.followUpContext && st.followUpContext.kind !== "rerollSameTarget") {
      const fuKind = String(st.followUpContext.kind || "");
      const excludedSet = new Set(Array.isArray(st.followUpExcludedTargetIds) ? st.followUpExcludedTargetIds.map(String) : []);
      const actorSide = actorCombatant ? String(actorCombatant.side || "") : "";
      const fuCandidates = combatants.filter(c => {
        if (!c || !c.id || c.defeated) return false;
        if (c.id === st.actorId) return false;
        if (excludedSet.has(String(c.id))) return false;
        if (!st.showAlliesTargets && actorSide && c.side === actorSide) return false;
        return true;
      });
      const fuRange = Number(st.followUpContext.rangeFeet) || 0;
      const fuPromptLabel = fuKind === "rerollNewTarget"
        ? (fuRange > 0 ? ("Select a different target (within " + fuRange + " ft)") : "Select a different target")
        : (st.followUpContext.targetConstraint ? ("Follow-up target (" + st.followUpContext.targetConstraint + ")") : "Follow-up target");
      const fuTargetBtns = fuCandidates.map(cand => {
        const isSel = st.selectedTargetIds.includes(cand.id);
        const btn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (isSel ? " is-active" : ""),
          "aria-pressed": String(isSel),
          "data-gm-follow-up-target-id": cand.id
        }, cand.name || "Target");
        btn.addEventListener("click", () => {
          st.selectedTargetIds = [cand.id];
          st.perTargetOutcomes = { [cand.id]: null };
          st.perTargetReactionMitigation = {};
          st.rerollRequiredById = {};
          st.useManualAmount = false;
          rerenderModal();
        });
        return btn;
      });
      followUpTargetPickerEl = _gmDetEl("div", {
        className: "gmModalPrepareRiderGroup",
        "data-gm-follow-up-target-picker": "true",
        "data-gm-follow-up-kind": fuKind
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, fuPromptLabel),
        fuTargetBtns.length
          ? _gmDetEl("div", { className: "gmTargetQuickRow", role: "group", "aria-label": fuPromptLabel }, fuTargetBtns)
          : _gmDetEl("p", { className: "muted gmTargetEmptyMsg" }, "No other eligible target available — use ← Back to refund.")
      ]);
    }
    const rollFastMissNotice = flow.skipResolveStep
      ? _gmDetEl("p", {
          className: "gmModalFastMissNotice",
          "data-gm-fast-miss-notice": "true"
        }, isAttackStep
          ? "All targets missed — click Record Miss below to spend the attack slot (0 damage)."
          : "All targets saved for 0 — click Record Saved (0) below to spend the action slot.")
      : null;
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep gmModalStep gmModalStepPane" + (isAttackOrSaveFirst ? " gmAttackFirstCard" : ""),
      "data-gm-modal-step": "1",
      "data-gm-phase": "roll",
      "data-gm-attack-first": isAttackOrSaveFirst ? "true" : null,
      "aria-label": step1Title
    }, [
      followUpCommitBannerEl,
      followUpContextBannerEl,
      lastMissBannerEl,
      !isAttackOrSaveFirst ? _gmDetEl("div", { className: "gmGuidedStepHead" }, [
        _gmDetEl("strong", { className: "gmGuidedStepTitle" }, step1Title),
        step1Badges.length ? _gmDetEl("div", { className: "gmGuidedCheckBanner" }, step1Badges) : null
      ]) : null,
      followUpTargetPickerEl,
      step1CounterCastEl,
      step1Cards.length
        ? _gmDetEl("div", { className: "gmTargetPreviewList" + (isAttackOrSaveFirst ? " gmAttackFirstList" : ""), "data-gm-target-preview-list": "true" }, step1Cards)
        : (followUpTargetPickerEl ? null : _gmDetEl("p", { className: "muted gmTargetEmptyMsg" }, "Select a target in " + step0HeadingLabel + " first.")),
      step1PostRollAdjustEl,
      coverRangeGroupEl,
      step1TacticalStripEl,
      step1MissTrigEl,
      rollFastMissNotice,
      appendGmPersistentAmmoSummary(flow, false)
    ]));
  }

  // ==================== STEP 2: Damage / Effects (STRICTLY GATED ON STEP 1) ====================
  const step2Visible = ev ? Boolean(ev.step2Visible) : (!requiresRollDecision && st.selectedTargetIds.length > 0);
  const allMissedOrZero = ev ? Boolean(ev.allMissedOrZero) : false;
  const awaitingOutcome = requiresRollDecision && st.selectedTargetIds.length > 0 && !(ev && ev.allOutcomesSelected);

  const step2Title = effectiveMode === "heal"
    ? "Roll Healing"
    : (effectiveMode === "temp"
        ? "Roll Temp HP"
        : (effectiveMode === "condition"
            ? "Apply Conditions"
            : ((effectiveMode === "effect" || !showAmountStep) ? "Apply Effect" : "Damage & Effects")));

  const step2Children = [
    followUpCommitBannerEl ? _gmDetRenderFollowUpCommitBanner(st.followUpCommitBannerText) : null,
    followUpContextBannerEl ? _gmDetRenderFollowUpBanner(st.followUpContext) : null,
    _gmDetEl("div", { className: "gmGuidedStepHead" }, [
      _gmDetEl("span", { className: "gmGuidedStepNum" }, String(flow.breadcrumbs.find(b => b && b.id === "resolve")?.index || 2)),
      _gmDetEl("strong", { className: "gmGuidedStepTitle" }, step2Title)
    ])
  ].filter(Boolean);

  // Live post-mitigation impact container (refreshed in-place on rolled input without losing focus)
  const step2ImpactHost = _gmDetEl("div", {
    className: "gmModalImpactList",
    "data-gm-step2-preview-list": "true"
  }, step2PreviewNodes);

  let useAvgBtnRef = null;
  const refreshStep2ImpactOnly = () => {
    const freshEv = _gmDetEvaluateModalState(st, liveEnc);
    const freshPreview = freshEv?.guided?.step2?.preview;
    if (useAvgBtnRef && freshEv?.guided) {
      const avgVal = freshEv.guided.step2.useAverageAmount;
      useAvgBtnRef.textContent = "Use average (" + avgVal + ")";
      const isAvgActive = !st.useManualAmount || Number(st.amount) === avgVal;
      useAvgBtnRef.classList.toggle("is-active", isAvgActive);
      useAvgBtnRef.setAttribute("aria-pressed", String(isAvgActive));
    }
    if (!freshPreview || !Array.isArray(freshPreview.targets)) return;
    for (const t of freshPreview.targets) {
      const bits = [];
      let isReflected = false;
      if (t.damage) {
        if (t.damage.skipped) bits.push("Miss / 0 damage");
        else {
          const mitText = t.damage.mitigation?.note
            || (t.damage.mitigation?.label && t.damage.mitigation.label !== "Normal" ? t.damage.mitigation.label : "");
          const mitNote = mitText ? (" (" + mitText + ")") : "";
          bits.push(t.damage.finalAmount + " dmg" + mitNote + " → " + t.damage.projectedHp + "/" + t.maxHp + " HP");
          isReflected = Boolean(t.damage.mitigation?.reflected);
          if (t.damage.readyAutoStopper) bits.push("Auto-stopper: " + t.damage.readyAutoStopper.name + " (1 HP)");
          else if (t.damage.wouldDropToZero) bits.push("Drops to 0 HP");
          if (t.damage.concentrationCheckDc !== null) bits.push("Conc DC " + t.damage.concentrationCheckDc);
        }
      }
      if (t.heal) bits.push("+" + t.heal.actualHeal + " HP → " + t.heal.projectedHp + "/" + t.maxHp);
      if (t.tempHpGain) bits.push("Temp HP → " + t.tempHpGain.projectedTempHp);
      const rowEl = step2ImpactHost.querySelector('[data-gm-step2-impact-target="' + t.combatantId + '"]');
      if (rowEl) {
        const lineEl = rowEl.querySelector('[data-gm-step2-projected-line]');
        if (lineEl) lineEl.textContent = bits.join(" · ");
        const existingRefl = rowEl.querySelector('[data-gm-step2-reflected]');
        if (isReflected && !existingRefl) {
          const impactLine = rowEl.querySelector(".gmModalImpactLine") || rowEl;
          impactLine.appendChild(_gmDetEl("span", {
            className: "gmStep2ReflectBadge",
            "data-gm-step2-reflected": t.combatantId
          }, "Reflected!"));
        } else if (!isReflected && existingRefl) {
          existingRefl.remove();
        }
      }
    }
  };

  const buildModalAmountRow = (showUseAverage) => {
    const amtLabel = effectiveMode === "heal" ? "Healing" : (effectiveMode === "temp" ? "Temp HP" : "Rolled");
    const amtInput = _gmDetEl("input", {
      type: "number",
      className: "gmTargetAmtInput",
      min: "0",
      step: "1",
      value: String(st.amount || 0),
      "aria-label": (effectiveMode === "heal" ? "Healing" : (effectiveMode === "temp" ? "Temp HP" : "Damage")) + " amount",
      "data-gm-target-amount-input": "true"
    });
    amtInput.addEventListener("input", () => {
      st.amount = Math.max(0, Math.trunc(Number(amtInput.value) || 0));
      st.useManualAmount = true;
      refreshStep2ImpactOnly();
    });

    const stepBtns = [[-5, "−5"], [-1, "−1"], [1, "+1"], [5, "+5"]].map(([delta, lbl]) => {
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmTargetStepBtn",
        "data-gm-target-step": String(delta)
      }, lbl);
      b.addEventListener("click", () => {
        st.amount = Math.max(0, (Number(st.amount) || 0) + delta);
        st.useManualAmount = true;
        rerenderModal();
      });
      return b;
    });

    const rowChildren = [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, amtLabel),
      amtInput,
      _gmDetEl("div", { className: "gmTargetStepperGroup" }, stepBtns)
    ];

    if (showUseAverage && guided) {
      const avgVal = guided.step2.useAverageAmount;
      const isAvgActive = !st.useManualAmount || Number(st.amount) === avgVal;
      const avgBtn = _gmDetEl("button", {
        type: "button",
        className: "gmGuidedUseAvgBtn" + (isAvgActive ? " is-active" : ""),
        "aria-pressed": String(isAvgActive),
        "data-gm-guided-use-avg": "true"
      }, "Use average (" + avgVal + ")");
      avgBtn.addEventListener("click", () => {
        st.useManualAmount = false;
        st.amount = avgVal;
        rerenderModal();
      });
      useAvgBtnRef = avgBtn;
      rowChildren.push(avgBtn);
    }
    return _gmDetEl("div", { className: "gmTargetAmtRow" }, rowChildren);
  };

  let step2StateAttr = "empty";
  if (st.selectedTargetIds.length === 0 && isRuleBacked) {
    step2StateAttr = "empty";
    step2Children.push(_gmDetEl("p", { className: "muted gmModalStepNotice" },
      "Select a target in Step 0 first."));
  } else if (awaitingOutcome) {
    step2StateAttr = "awaiting-outcome";
    const anyReroll = Object.keys(st.rerollRequiredById || {}).some(cid => st.selectedTargetIds.includes(cid));
    step2Children.push(_gmDetEl("p", { className: "muted gmModalStepNotice", "data-gm-awaiting-outcome-notice": "true" },
      anyReroll
        ? "Reroll required in Step 1 — select the new outcome before Step 2 unlocks."
        : ("Choose an outcome (" + (isAttackStep ? "Hit / Crit / Miss" : (saveForHalf ? "Failed Save / Saved (½) / Saved (0)" : "Failed Save / Saved (0)")) + ") for each target in Step 1 to reveal damage or record a miss.")));
  } else if (allMissedOrZero && !flow.hasOnMissRiders) {
    if (Array.isArray(st.activeDamageGrantKeys) && st.activeDamageGrantKeys.length) st.activeDamageGrantKeys = [];
    step2StateAttr = "fast-miss";
    step2Children.push(_gmDetEl("p", { className: "gmModalFastMissNotice", "data-gm-fast-miss-notice": "true" },
      isAttackStep
        ? "All targets missed — click Record Miss below to spend the attack slot (0 damage)."
        : "All targets saved for 0 — click Record Saved (0) below to spend the action slot."));
  } else if (step2Visible || !isRuleBacked || (allMissedOrZero && flow.hasOnMissRiders)) {
    step2StateAttr = "ready";
    if (allMissedOrZero && flow.hasOnMissRiders) {
      if (Array.isArray(st.activeDamageGrantKeys) && st.activeDamageGrantKeys.length) st.activeDamageGrantKeys = [];
      step2Children.push(_gmDetEl("p", { className: "gmModalFastMissNotice", "data-gm-fast-miss-notice": "true" },
        isAttackStep
          ? "All targets missed — select any on-miss riders below, then commit."
          : "All targets saved for 0 — select any on-miss riders below, then commit."));
    }
    if (isRuleBacked && showAmountStep && effectiveMode !== "condition" && roll && !(allMissedOrZero && flow.hasOnMissRiders)) {
      const selectedTargetOutcomes = Object.values(ev?.outcomesById || {});
      const anyCrit = selectedTargetOutcomes.includes("crit");
      const anyHit = selectedTargetOutcomes.some(o => o === "hit" || o === "full" || o === "save-fail" || o === "save-fail-nat1" || o === "save-half" || o === "save-pass");
      const modalDrEligible = (effectiveMode === "damage" && !allMissedOrZero && Array.isArray(flow.eligibleDamageRiders))
        ? flow.eligibleDamageRiders
        : [];
      const modalDrActor = (modalDrEligible.length && st.actorId)
        ? ((Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === st.actorId) || null)
        : null;
      const modalDrCtx = modalDrActor ? buildGmActorEvalContext(modalDrActor, liveEnc) : null;
      const modalDrOverlay = modalDrEligible.length
        ? _gmDetComputeDamageRiderOverlay(modalDrCtx?.profile || null, modalDrCtx?.session || null, modalDrEligible, st, {
            baseHitFormula: roll.hitFormula,
            baseCritFormula: roll.critFormula,
            primaryDamageType: effectiveDamageType || ""
          })
        : null;
      const rawEffHitFormula = modalDrOverlay ? modalDrOverlay.adjustedHitFormula : roll.hitFormula;
      const rawEffCritFormula = modalDrOverlay ? modalDrOverlay.adjustedCritFormula : roll.critFormula;
      const effHitFormula = (effectiveMode === "damage" && flow.damageProjection)
        ? _gmApplyDiceTradeoffProjection(rawEffHitFormula, flow.damageProjection, flow.activeDiceTradeoffs, effectiveDamageType)
        : rawEffHitFormula;
      const effCritFormula = (effectiveMode === "damage" && flow.damageProjection)
        ? _gmApplyDiceTradeoffProjection(rawEffCritFormula, flow.damageProjection, flow.activeDiceTradeoffs, effectiveDamageType)
        : rawEffCritFormula;
      const activeFormula = effectiveMode === "heal"
        ? (roll.healFormula || (roll.healAverage > 0 ? String(roll.healAverage) : ""))
        : (effectiveMode === "temp"
            ? (roll.tempHpFormula || (roll.tempHpAverage > 0 ? String(roll.tempHpAverage) : ""))
            : (anyCrit && !anyHit ? effCritFormula : effHitFormula));
      const secondaryCritNote = (effectiveMode === "damage" && anyCrit && anyHit && effCritFormula && effCritFormula !== effHitFormula)
        ? ("Crit: " + effCritFormula)
        : "";
      const dmgTypeLabel = effectiveMode === "damage" ? _gmDetFormatDamageTypeLabel(effectiveDamageType) : "";
      const diceMetaBadges = [];
      if (anyCrit && !anyHit && effectiveMode === "damage") {
        diceMetaBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Critical Hit"));
      }
      if (effectiveMode === "damage" && flow.damageMultiplier !== null && flow.damageMultiplier !== undefined && flow.damageMultiplier !== 1) {
        diceMetaBadges.push(_gmDetEl("span", {
          className: "gmTargetStatBadge is-gold",
          "data-gm-guided-damage-mult": String(flow.damageMultiplier)
        }, flow.damageMultiplier === 0 ? "0 damage" : ("×" + flow.damageMultiplier + " total damage")));
      }
      if (effectiveMode === "damage" && spec.damageRollMode === "pmax") {
        const pmaxSrc = Array.isArray(spec.damageRollModeSources) && spec.damageRollModeSources.length
          ? (" (" + spec.damageRollModeSources.join(", ") + ")")
          : "";
        diceMetaBadges.push(_gmDetEl("span", {
          className: "gmTargetStatBadge is-gold",
          "data-gm-guided-damage-roll-mode": "pmax"
        }, "Roll dmg twice, take higher" + pmaxSrc));
      }
      if (dmgTypeLabel) {
        diceMetaBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-save" }, dmgTypeLabel));
      }

      const dpg = (effectiveMode === "damage" && !allMissedOrZero) ? (spec.damagePhaseGrants || null) : null;
      const minRollCue = (dpg?.minRoll && dpg.minRoll.active && dpg.minRoll.summary)
        ? ("Minimum roll: " + dpg.minRoll.summary)
        : "";
      const activeDamageRerolls = Array.isArray(dpg?.rerollRules)
        ? dpg.rerollRules.filter(r => r && r.active && r.summary)
        : [];
      const damageRerollCue = activeDamageRerolls.length
        ? ("Damage rerolls: " + activeDamageRerolls.map(r => r.summary).join(" · "))
        : "";
      const condDamageGrants = Array.isArray(dpg?.conditionalGrants) ? dpg.conditionalGrants : [];
      const activeDamageGrantSet = new Set(Array.isArray(st.activeDamageGrantKeys) ? st.activeDamageGrantKeys : []);
      const condDamageToggleRow = condDamageGrants.length > 0
        ? _gmDetEl("div", {
            className: "gmTargetQuickRow",
            role: "group",
            "aria-label": "Conditional damage grants",
            "data-gm-damage-grant-toggles": "true"
          }, condDamageGrants.map(grant => {
            const isAct = activeDamageGrantSet.has(grant.key);
            const btnLabel = (isAct ? "Included · " : "Include · ")
              + grant.sourceName
              + (grant.condition ? (" (" + grant.condition + ")") : "")
              + (grant.shortLabel ? (" — " + grant.shortLabel) : "");
            const gBtn = _gmDetEl("button", {
              type: "button",
              className: "gmTargetQuickBtn" + (isAct ? " is-active" : ""),
              "aria-pressed": String(isAct),
              "data-gm-damage-grant-key": grant.key
            }, btnLabel);
            gBtn.addEventListener("click", () => {
              const next = new Set(Array.isArray(st.activeDamageGrantKeys) ? st.activeDamageGrantKeys : []);
              if (next.has(grant.key)) next.delete(grant.key);
              else next.add(grant.key);
              st.activeDamageGrantKeys = Array.from(next);
              st.useManualAmount = false;
              rerenderModal();
            });
            return gBtn;
          }))
        : null;

      const secTargetCue = effectiveMode === "damage" ? formatWeaponSecondaryTargetCue(flow.secondaryTargetTerms) : "";
      const maxDamageCue = effectiveMode === "damage" ? formatWeaponMaximizeCue(flow.maximizeDamage) : "";
      const drEffectCue = effectiveMode === "damage"
        ? formatWeaponDoubleRollEffectCue(spec.activeDoubleRollEffects)
        : "";
      const provBits = [];
      if (Array.isArray(flow.provenanceTerms) && flow.provenanceTerms.length) {
        for (const pt of flow.provenanceTerms) {
          let s = "";
          if (typeof pt === "string") s = pt.trim();
          else if (pt && typeof pt === "object") {
            const pSrc = String(pt.sourceName || "").trim();
            const pVal = String(pt.value || "").trim();
            const pLbl = String(pt.label || "").trim();
            s = pSrc && pVal ? (pSrc + " (" + pVal + ")") : (pSrc || pVal || pLbl);
          }
          if (s && !provBits.includes(s)) provBits.push(s);
        }
      }

      if (activeFormula || diceMetaBadges.length || minRollCue || damageRerollCue || condDamageToggleRow || secTargetCue || maxDamageCue || drEffectCue || provBits.length) {
        step2Children.push(_gmDetEl("div", { className: "gmGuidedDiceCard" }, [
          _gmDetEl("div", { className: "gmGuidedDiceRow" }, [
            _gmDetEl("span", { className: "gmTargetFieldLabel" },
              anyCrit && !anyHit && effectiveMode === "damage" ? "Crit dice" : "Dice to roll"),
            _gmDetEl("strong", {
              className: "gmGuidedDiceFormula",
              "data-gm-guided-dice-formula": "true"
            }, activeFormula || "Flat amount"),
            ...diceMetaBadges
          ]),
          secondaryCritNote
            ? _gmDetEl("div", { className: "gmGuidedSubNote", "data-gm-guided-crit-formula": "true" }, secondaryCritNote)
            : null,
          minRollCue
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-min-roll": "true" }, minRollCue)
            : null,
          damageRerollCue
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-damage-rerolls": "true" }, damageRerollCue)
            : null,
          condDamageToggleRow,
          maxDamageCue
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-maximize": "true" }, maxDamageCue)
            : null,
          drEffectCue
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-double-roll-effect": "true" }, "Double-roll effect: " + drEffectCue)
            : null,
          secTargetCue
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-secondary-target": "true" }, "Secondary target: " + secTargetCue)
            : null,
          provBits.length
            ? _gmDetEl("div", { className: "gmGuidedSubNote gmGuidedRiderMeta", "data-gm-guided-rider-provenance": "true" }, "Included: " + provBits.join(" · "))
            : null
        ]));
      }

      // Rule-derived choices & riders (Versatile 1H/2H, Rage, Upcast; deduplicate any rider/maneuver already rendered in #gmModalPostRiders)
      const legalPostNameSet = new Set((Array.isArray(flow.legalPostRiders) ? flow.legalPostRiders : []).map(pr => String(pr?.name || "").trim().toLowerCase()).filter(Boolean));
      const choices = (Array.isArray(roll.availableChoices) ? roll.availableChoices : []).filter(ch => {
        if (!ch || !legalPostNameSet.size) return true;
        if (ch.kind !== "rider" && ch.kind !== "maneuver") return true;
        const baseName = String(ch.maneuverName || ch.label || "").replace(/\s*\([^)]*\)\s*$/, "").trim().toLowerCase();
        return !legalPostNameSet.has(baseName);
      });
      step2Children.push(..._gmDetRenderStep2Choices(choices, roll, st, rerenderModal));

      step2Children.push(buildModalAmountRow(true));
    } else if (showAmountStep && effectiveMode !== "condition" && !(allMissedOrZero && flow.hasOnMissRiders) && (isSelfOnly || isFriendlyOnly)) {
      step2Children.push(buildModalAmountRow(false));
    }

    // Pass M7p.39l + M7p.39m.5 + M7p.68e2: Outcome-filtered post-roll weapon riders (onHit / onCrit / onKill / onMiss / onTradeoff) with Bonus Action badge, spent-BA gating & includeKill chip
    const _gmBonusUsed = Boolean(flow.actorBonusActionUsed);
    const _gmLegalPostKeys = new Set(
      (Array.isArray(flow.legalPostRiders) ? flow.legalPostRiders : [])
        .map(pr => ({
          k: String(pr?.canonicalKey || pr?.id || pr?.name || "").trim(),
          blocked: Boolean(pr?.consumesBonusAction && _gmBonusUsed)
        }))
        .filter(x => x.k && !x.blocked)
        .map(x => x.k)
    );
    if (Array.isArray(st.selectedPostRiderKeys) && st.selectedPostRiderKeys.length > 0) {
      const prunedPost = st.selectedPostRiderKeys.filter(k => _gmLegalPostKeys.has(String(k || "").trim()));
      if (prunedPost.length !== st.selectedPostRiderKeys.length) {
        st.selectedPostRiderKeys = prunedPost;
        if (st.riderSpendAmounts && typeof st.riderSpendAmounts === "object") {
          const keepSet = new Set(prunedPost.map(k => String(k || "").trim()));
          for (const rk of Object.keys(st.riderSpendAmounts)) {
            if (!keepSet.has(rk)) delete st.riderSpendAmounts[rk];
          }
        }
      }
    }
    const _gmPostRiderVarCostInfo = (pr) => {
      const cost = pr?.cost && typeof pr.cost === "object" ? pr.cost : (pr?.action?.cost || null);
      const pool = String(cost?.pointPool || cost?.pool || "").trim().toLowerCase();
      if (pool !== "force" && pool !== "tech" && pool !== "focus") return null;
      const minC = Math.max(1, Math.trunc(Number(cost?.amount) || 1));
      const rawMax = cost?.maxAmount;
      const _varActor = (Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === st.actorId) || null;
      const _varCtx = (typeof rawMax === "string" && rawMax.trim() && _varActor) ? buildGmActorEvalContext(_varActor, liveEnc) : null;
      const interpMax = (typeof rawMax === "string" && rawMax.trim())
        ? Number(interpolateRuleTokens(rawMax, _varCtx?.profile || null, _varCtx?.session || null))
        : Number(rawMax);
      const maxFromCost = (Number.isFinite(interpMax) && interpMax > minC) ? Math.trunc(interpMax) : minC;
      const isVar = Boolean(cost?.variable || maxFromCost > minC || (cost?.dicePerPoint != null && String(cost.dicePerPoint).trim() !== ""));
      if (!isVar) return null;
      const remRaw = pr?.remaining ?? pr?.action?.remaining ?? pr?.action?.pointPoolRem ?? cost?.charges?.remaining;
      const remNum = (remRaw !== null && remRaw !== undefined && Number.isFinite(Number(remRaw))) ? Math.max(0, Math.trunc(Number(remRaw))) : maxFromCost;
      const maxC = Math.max(minC, Math.min(maxFromCost, remNum > 0 ? remNum : maxFromCost));
      const poolShort = pool === "force" ? "FP" : (pool === "tech" ? "TP" : "Focus");
      return { pool, minC, maxC, poolShort, cost };
    };
    if (allMissedOrZero && st.includeKill) {
      st.includeKill = false;
    }
    const showKillChip = Boolean(flow.hasOnKillRiders && !allMissedOrZero);
    const hasPostRiders = Boolean(Array.isArray(flow.legalPostRiders) && flow.legalPostRiders.length > 0);
    if (hasPostRiders || showKillChip) {
      const postKids = [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Outcome riders")
      ];
      if (showKillChip) {
        const killOn = Boolean(st.includeKill || flow.includeKill);
        const killBtn = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (killOn ? " is-active" : ""),
          "aria-pressed": String(killOn),
          "data-gm-include-kill": "true"
        }, killOn ? "Target reduced to 0 HP: Yes" : "Target reduced to 0 HP");
        killBtn.addEventListener("click", () => {
          st.includeKill = !Boolean(st.includeKill);
          st.useManualAmount = false;
          rerenderModal();
        });
        postKids.push(_gmDetEl("div", { className: "gmGuidedChoiceRow", role: "group", "aria-label": "Kill trigger option" }, [killBtn]));
      }
      if (hasPostRiders) {
        const selPostSet = new Set(Array.isArray(st.selectedPostRiderKeys) ? st.selectedPostRiderKeys : []);
        const _phaseLabelMap = { onCrit: "Crit", onKill: "Kill", onMiss: "Miss", onTradeoff: "Tradeoff" };
        const postRiderBtns = flow.legalPostRiders.map(pr => {
          const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
          const fuSpec = resolveFollowUpAttackSpec(pr);
          const isFollowUpBtn = Boolean(fuSpec);
          const isAct = !isFollowUpBtn && selPostSet.has(pKey);
          const costTag = pr.costLabel && pr.costLabel !== "Free" && normalizeName(pr.costLabel) !== "bonus action" ? (" · " + pr.costLabel) : "";
          const rawPhs = Array.isArray(pr.phases) && pr.phases.length ? pr.phases : (pr.phase ? [pr.phase] : []);
          const phLabels = rawPhs.map(ph => _phaseLabelMap[ph]).filter(Boolean);
          const phaseTag = phLabels.length ? (" [" + Array.from(new Set(phLabels)).join(" / ") + "]") : "";
          const needsBa = Boolean(pr.consumesBonusAction || fuSpec?.consumesBonusAction);
          const bonusBlocked = Boolean(needsBa && _gmBonusUsed && !isAct);
          const isDisabled = Boolean((pr.available === false && !isAct) || bonusBlocked);
          const btnKids = [
            _gmDetEl("span", { className: "gmRiderToggleLabel" }, (pr.name || "Rider") + phaseTag + costTag)
          ];
          if (needsBa) {
            btnKids.push(_gmDetEl("span", {
              className: "gmTargetStatBadge is-gold",
              "data-gm-rider-bonus-action-badge": "true"
            }, "Bonus Action"));
          }
          btnKids.push(_gmDetEl("span", {
            className: "gmRiderToggleState" + (isAct ? " is-included" : "")
          }, bonusBlocked ? "Unavailable" : (isFollowUpBtn ? "Follow-up →" : (isAct ? "Included" : "Include"))));
          if (bonusBlocked) {
            btnKids.push(_gmDetEl("span", {
              className: "gmGuidedSubNote",
              "data-gm-rider-bonus-blocked": "true"
            }, "Bonus action already spent"));
          }
          const b = _gmDetEl("button", {
            type: "button",
            className: "gmGuidedChoiceChip gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
            disabled: isDisabled,
            "aria-pressed": isFollowUpBtn ? null : String(isAct),
            "aria-label": bonusBlocked
              ? ((pr.name || "Rider") + " — Bonus action already spent")
              : ((pr.name || "Rider") + phaseTag + costTag + (needsBa ? " (Bonus Action)" : "")),
            "data-gm-post-rider": pKey,
            "data-gm-post-rider-phase": pr.phase || "onHit",
            "data-gm-rider-included": isFollowUpBtn ? null : String(isAct),
            "data-gm-follow-up-rider": isFollowUpBtn ? "true" : null,
            "data-gm-follow-up-kind": isFollowUpBtn ? String(fuSpec.kind || "") : null
          }, btnKids);
          b.addEventListener("click", () => {
            if (b.disabled) return;
            if (isFollowUpBtn) {
              executeModalCommit({ followUpRider: pr });
              return;
            }
            const next = new Set(Array.isArray(st.selectedPostRiderKeys) ? st.selectedPostRiderKeys : []);
            if (next.has(pKey)) {
              next.delete(pKey);
              if (st.riderSpendAmounts && typeof st.riderSpendAmounts === "object") delete st.riderSpendAmounts[pKey];
              _gmDetClearUpgradeTypeIfOwned(st, pr);
            } else {
              next.add(pKey);
            }
            st.selectedPostRiderKeys = Array.from(next);
            st.useManualAmount = false;
            rerenderModal();
          });
          return b;
        });
        postKids.push(_gmDetEl("div", { className: "gmGuidedChoiceRow", role: "group", "aria-label": "Post-outcome weapon riders" }, postRiderBtns));
        for (const pr of flow.legalPostRiders) {
          const pKey = String(pr.canonicalKey || pr.id || pr.name || "").trim();
          if (!selPostSet.has(pKey)) continue;
          const varInfo = _gmPostRiderVarCostInfo(pr);
          if (varInfo && varInfo.maxC >= varInfo.minC && pr.available !== false) {
            if (!st.riderSpendAmounts || typeof st.riderSpendAmounts !== "object") st.riderSpendAmounts = {};
            const curAmt = Math.max(varInfo.minC, Math.min(varInfo.maxC, Math.trunc(Number(st.riderSpendAmounts[pKey]) || varInfo.minC)));
            st.riderSpendAmounts[pKey] = curAmt;
            const decBtn = _gmDetEl("button", {
              type: "button",
              className: "gmModalTriggerCostStepBtn",
              "aria-label": "Decrease " + (pr.name || "Rider") + " spend" + (curAmt <= varInfo.minC ? (" (minimum " + varInfo.minC + " " + varInfo.poolShort + ")") : ""),
              disabled: curAmt <= varInfo.minC
            }, "−");
            decBtn.addEventListener("click", () => {
              st.riderSpendAmounts[pKey] = Math.max(varInfo.minC, curAmt - 1);
              st.useManualAmount = false;
              rerenderModal();
            });
            const incBtn = _gmDetEl("button", {
              type: "button",
              className: "gmModalTriggerCostStepBtn",
              "aria-label": "Increase " + (pr.name || "Rider") + " spend" + (curAmt >= varInfo.maxC ? (" (maximum " + varInfo.maxC + " " + varInfo.poolShort + ")") : ""),
              disabled: curAmt >= varInfo.maxC
            }, "+");
            incBtn.addEventListener("click", () => {
              st.riderSpendAmounts[pKey] = Math.min(varInfo.maxC, curAmt + 1);
              st.useManualAmount = false;
              rerenderModal();
            });
            postKids.push(_gmDetEl("span", {
              className: "gmModalTriggerVarCost",
              "data-gm-post-rider-spend-key": pKey,
              "data-gm-trigger-spend-amt": String(curAmt)
            }, [decBtn, _gmDetEl("span", { className: "gmModalTriggerVarCostVal" }, curAmt + " " + varInfo.poolShort), incBtn]));
          }
          const upBlock = _gmDetRenderUpgradeDamageTypeChips(pr, st, rerenderModal);
          if (upBlock) postKids.push(upBlock);
        }
      }
      step2Children.push(_gmDetEl("div", {
        id: "gmModalPostRiders",
        className: "gmModalPostRiders"
      }, postKids));
    }

    // Pass M7p.39v3 + M7p.55a: Interactive Double-Roll Triggers (action-context & per-target gated; prune stale keys)
    const gmDoubleRollList = !allMissedOrZero && Array.isArray(spec.doubleRollTriggers) ? spec.doubleRollTriggers : [];
    const eligibleDrKeys = new Set(gmDoubleRollList.map(d => String(d.key || d.canonicalKey || d.id || "").trim()).filter(Boolean));
    if (Array.isArray(st.selectedDoubleRollKeys) && st.selectedDoubleRollKeys.length > 0) {
      const pruned = st.selectedDoubleRollKeys.filter(k => eligibleDrKeys.has(String(k || "").trim()));
      if (pruned.length !== st.selectedDoubleRollKeys.length) {
        st.selectedDoubleRollKeys = pruned;
      }
    }
    if (gmDoubleRollList.length > 0) {
      const selDrSet = new Set(Array.isArray(st.selectedDoubleRollKeys) ? st.selectedDoubleRollKeys : []);
      const drBtns = gmDoubleRollList.map(drt => {
        const drKey = String(drt.key || drt.canonicalKey || drt.id || "").trim();
        const isAct = selDrSet.has(drKey);
        const drLbl = (drt.modeLabel || (drt.mode === "disadvDoubleFail" ? "Double Fail" : "Double Hit")) + " — " + (drt.sourceName || "Weapon Supremacy");
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmGuidedChoiceChip gmRiderToggleBtn" + (isAct ? " is-active is-included" : ""),
          "aria-pressed": String(isAct),
          "data-gm-double-roll-trigger": drKey,
          "data-gm-double-roll-mode": drt.mode || "",
          "data-gm-rider-included": String(isAct)
        }, [
          _gmDetEl("span", { className: "gmRiderToggleLabel" }, drLbl),
          _gmDetEl("span", { className: "gmRiderToggleState" + (isAct ? " is-included" : "") }, isAct ? "Included" : "Include")
        ]);
        b.addEventListener("click", () => {
          const next = new Set(Array.isArray(st.selectedDoubleRollKeys) ? st.selectedDoubleRollKeys : []);
          if (next.has(drKey)) next.delete(drKey);
          else next.add(drKey);
          st.selectedDoubleRollKeys = Array.from(next);
          st.useManualAmount = false;
          rerenderModal();
        });
        return b;
      });
      step2Children.push(_gmDetEl("div", {
        id: "gmModalDoubleRollTriggers",
        className: "gmModalPostRiders"
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Double-roll triggers"),
        _gmDetEl("div", { className: "gmGuidedChoiceRow", role: "group", "aria-label": "Double-roll triggers" }, drBtns)
      ]));
    }

    // Pass 7.17y.7b: Damage-phase mitigation/reflect reactions render directly beside each affected target in step2ImpactHost
    const modalDrEligibleForPanel = (effectiveMode === "damage" && !allMissedOrZero && Array.isArray(flow.eligibleDamageRiders))
      ? flow.eligibleDamageRiders
      : [];
    const modalDrActorForPanel = (modalDrEligibleForPanel.length && st.actorId)
      ? ((Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === st.actorId) || null)
      : null;
    const modalDrCtxForPanel = modalDrActorForPanel ? buildGmActorEvalContext(modalDrActorForPanel, liveEnc) : null;
    if (modalDrEligibleForPanel.length > 0) {
      const gmDrSectionEl = _gmDetRenderDamageRiderSection(
        modalDrEligibleForPanel,
        modalDrCtxForPanel?.profile || null,
        modalDrCtxForPanel?.session || null,
        st,
        { id: "gmModalDamageRiders", onRefresh: rerenderModal }
      );
      if (gmDrSectionEl) step2Children.push(gmDrSectionEl);
    }
    const filteredStep2Trigs = (Array.isArray(ev?.step2Triggers) ? ev.step2Triggers : []).filter(t => !_gmDetIsRoutedDamageRider(t));
    const step2TrigEl = _gmDetRenderModalTriggerStrip(
      filteredStep2Trigs,
      st,
      liveEnc,
      "step2",
      rerenderModal,
      null,
      { damageTypes: Array.isArray(ev?.spec?.damageTypes) && ev.spec.damageTypes.length ? ev.spec.damageTypes : (ev?.damageType ? [ev.damageType] : (ev?.spec?.damageType ? [ev.spec.damageType] : [])) }
    );
    if (step2TrigEl) step2Children.push(step2TrigEl);
    if (step2PreviewNodes.length) step2Children.push(step2ImpactHost);

    // Pass M7p.39l + Audit Hotfix v1630 + M8p.30e: Atomic weapon ammo / poison / pre + post + damage rider resource summary strip
    const selectedPostSummaryItems = [];
    const selPostKeysNow = new Set(Array.isArray(st.selectedPostRiderKeys) ? st.selectedPostRiderKeys : []);
    if (selPostKeysNow.size > 0 && Array.isArray(flow.legalPostRiders)) {
      for (const pr of flow.legalPostRiders) {
        const pk = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        if (!selPostKeysNow.has(pk)) continue;
        const varInfo = _gmPostRiderVarCostInfo(pr);
        const chosenSpend = varInfo && st.riderSpendAmounts && Number.isFinite(Number(st.riderSpendAmounts[pk]))
          ? Math.max(varInfo.minC, Math.min(varInfo.maxC, Math.trunc(Number(st.riderSpendAmounts[pk]))))
          : null;
        if (chosenSpend !== null && varInfo) {
          selectedPostSummaryItems.push((pr.name || "Rider") + " (" + chosenSpend + " " + varInfo.poolShort + ")");
        } else if (pr.costLabel && pr.costLabel !== "Free") {
          selectedPostSummaryItems.push((pr.name || "Rider") + " (" + pr.costLabel + ")");
        } else if (pr.grant?.toggleEffect?.name || pr.action?.grant?.toggleEffect?.name) {
          selectedPostSummaryItems.push(pr.name || pr.grant?.toggleEffect?.name || pr.action?.grant?.toggleEffect?.name);
        }
      }
    }
    const selectedDrSummaryItems = modalDrEligibleForPanel.length > 0
      ? _gmDetComputeDamageRiderOverlay(modalDrCtxForPanel?.profile || null, modalDrCtxForPanel?.session || null, modalDrEligibleForPanel, st, {
          primaryDamageType: effectiveDamageType || ""
        }).spendSummaryItems
      : [];
    const combinedSummaryItems = [...flow.resourceSummaryItems, ...selectedPostSummaryItems, ...selectedDrSummaryItems];
    if (combinedSummaryItems.length > 0) {
      step2Children.push(_gmDetEl("div", {
        id: "gmModalResourcePlanStrip",
        className: "gmModalResourcePlanStrip",
        "data-gm-resource-plan": "true"
      }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Atomic spend"),
        ...combinedSummaryItems.map(txt => _gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, txt))
      ]));
    }
    if (resourceBlockerEl) step2Children.push(resourceBlockerEl);
  }

  if (flow.activeStep === "postHitDamage") {
    const dtOpts = Array.isArray(flow.diceTradeoffOptions) ? flow.diceTradeoffOptions : [];
    const dpProj = flow.damageProjection || null;
    const actDts = Array.isArray(flow.activeDiceTradeoffs) ? flow.activeDiceTradeoffs : [];
    const anyCritPostHit = Object.values(ev?.outcomesById || {}).includes("crit");
    const basePostHitFormula = anyCritPostHit ? (roll?.critFormula || spec.damageFormula || "") : (roll?.hitFormula || spec.damageFormula || "");
    const combinedPostHitFormula = dpProj
      ? _gmApplyDiceTradeoffProjection(basePostHitFormula, dpProj, actDts, effectiveDamageType)
      : basePostHitFormula;
    const projBannerParts = [];
    if (combinedPostHitFormula) {
      projBannerParts.push((anyCritPostHit ? "Critical Damage: " : "Projected Damage: ") + combinedPostHitFormula);
    } else if (dpProj) {
      projBannerParts.push("Remaining pool: " + (dpProj.remainingFormula || "0"));
    }
    if (dpProj && dpProj.deductedDice > 0) {
      projBannerParts.push("\u2212" + dpProj.deductedDice + "d" + dpProj.dieSize + " forgone");
    }
    const postHitKids = [
      projBannerParts.length ? _gmDetEl("div", {
        id: "gmPostHitFormula",
        className: "formulaBanner",
        "data-gm-post-hit-formula": "true"
      }, projBannerParts.join(" \u00b7 ")) : null,
      (dpProj && dpProj.rollsForgoneDice && dpProj.effectRollFormula)
        ? _gmDetEl("p", {
            className: "gmGuidedSubNote",
            "data-forgone-dice-roll-cue": "true"
          }, "Roll forgone dice: " + dpProj.effectRollFormula + " for effect")
        : null
    ];
    if (dtOpts.length > 0) {
      const dtGroups = [];
      for (const dtEntry of dtOpts) {
        if (!dtEntry) continue;
        const curOptId = st.selectedDiceTradeoffs && typeof st.selectedDiceTradeoffs === "object"
          ? String(st.selectedDiceTradeoffs[dtEntry.key] || "")
          : "";
        const optBtns = (Array.isArray(dtEntry.options) ? dtEntry.options : []).map(opt => {
          const isSel = curOptId === opt.id;
          const metaParts = [];
          if (opt.dcValue) metaParts.push("DC " + opt.dcValue);
          if (opt.saveAbility) metaParts.push(_gmFullAbilityName(opt.saveAbility) + " save");
          if (opt.allyEffect) metaParts.push("Ally effect");
          const labelTxt = metaParts.length ? (opt.label + " (" + metaParts.join(" \u00b7 ") + ")") : opt.label;
          const b = _gmDetEl("button", {
            type: "button",
            className: "gmTargetQuickBtn" + (isSel ? " is-active" : ""),
            disabled: !dtEntry.enabled,
            "aria-pressed": String(isSel),
            "data-gm-dice-tradeoff-key": dtEntry.key,
            "data-gm-dice-tradeoff-opt": opt.id
          }, labelTxt);
          b.addEventListener("click", () => {
            if (b.disabled) return;
            if (!st.selectedDiceTradeoffs || typeof st.selectedDiceTradeoffs !== "object") st.selectedDiceTradeoffs = {};
            if (isSel) delete st.selectedDiceTradeoffs[dtEntry.key];
            else st.selectedDiceTradeoffs[dtEntry.key] = opt.id;
            st.riderSaveOutcomes = {};
            rerenderModal();
          });
          return b;
        });
        const hdrKids = [_gmDetEl("strong", { className: "gmGuidedStepTitle" }, dtEntry.name)];
        if (dtEntry.targetRequirementLabel) {
          hdrKids.push(_gmDetEl("span", { className: "gmTargetStatBadge" }, dtEntry.targetRequirementLabel));
        }
        const gKids = [
          _gmDetEl("div", { className: "gmGuidedStepHead" }, hdrKids),
          !dtEntry.enabled && dtEntry.disabledReason
            ? _gmDetEl("p", { className: "muted gmGuidedSubNote" }, dtEntry.disabledReason)
            : null,
          _gmDetEl("div", {
            className: "gmTargetQuickRow",
            role: "group",
            "aria-label": dtEntry.name + " options"
          }, optBtns)
        ];
        if (curOptId) {
          const selOptObj = (dtEntry.options || []).find(o => o.id === curOptId);
          if (selOptObj && Array.isArray(selOptObj.dcChoices) && selOptObj.dcChoices.length > 1) {
            const curDc = st.selectedDcFormulas && typeof st.selectedDcFormulas === "object"
              ? String(st.selectedDcFormulas[dtEntry.key] || selOptObj.dcChoices[0].formula || "")
              : "";
            gKids.push(_gmDetEl("div", {
              className: "gmTargetQuickRow",
              role: "group",
              "aria-label": "Save DC choice for " + selOptObj.label
            }, selOptObj.dcChoices.map(dcC => {
              const active = curDc === dcC.formula;
              const db = _gmDetEl("button", {
                type: "button",
                className: "swPropChip" + (active ? " is-active" : ""),
                "aria-pressed": String(active),
                "data-gm-dt-dc-choice": dcC.formula
              }, "DC " + dcC.value + (dcC.ability ? (" (" + _gmFullAbilityName(dcC.ability) + ")") : ""));
              db.addEventListener("click", () => {
                if (!st.selectedDcFormulas || typeof st.selectedDcFormulas !== "object") st.selectedDcFormulas = {};
                st.selectedDcFormulas[dtEntry.key] = dcC.formula;
                rerenderModal();
              });
              return db;
            })));
          }
          if (selOptObj && Array.isArray(selOptObj.saveAbilityChoices) && selOptObj.saveAbilityChoices.length > 1) {
            const curAb = st.selectedSaveAbilities && typeof st.selectedSaveAbilities === "object"
              ? String(st.selectedSaveAbilities[dtEntry.key] || selOptObj.saveAbilityChoices[0] || "")
              : "";
            gKids.push(_gmDetEl("div", {
              className: "gmTargetQuickRow",
              role: "group",
              "aria-label": "Saving throw ability for " + selOptObj.label
            }, selOptObj.saveAbilityChoices.map(ab => {
              const active = curAb === ab;
              const abBtn = _gmDetEl("button", {
                type: "button",
                className: "swPropChip" + (active ? " is-active" : ""),
                "aria-pressed": String(active),
                "data-gm-dt-save-ability": ab
              }, _gmFullAbilityName(ab));
              abBtn.addEventListener("click", () => {
                if (!st.selectedSaveAbilities || typeof st.selectedSaveAbilities !== "object") st.selectedSaveAbilities = {};
                st.selectedSaveAbilities[dtEntry.key] = ab;
                rerenderModal();
              });
              return abBtn;
            })));
          }
        }
        dtGroups.push(_gmDetEl("div", {
          className: "gmModalPrepareRiderGroup",
          "data-gm-dice-tradeoff-group": dtEntry.key
        }, gKids));
      }
      postHitKids.push(_gmDetEl("div", {
        id: "gmActionDiceTradeoffs",
        className: "gmModalPostRiders",
        "data-gm-dice-tradeoffs": "true"
      }, dtGroups));
    }
    if (actDts.length > 0) {
      postHitKids.push(_gmDetEl("p", {
        className: "gmGuidedSubNote",
        "data-gm-active-tradeoff-preview": "true"
      }, "Selected: " + actDts.map(a => a.name + " \u2014 " + a.optionLabel).join(" \u00b7 ")));
    }
    postHitKids.push(appendGmPersistentAmmoSummary(flow, false));
    postHitKids.push(appendGmSingleValidationPrompt(""));
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep gmModalStep gmModalStepPane",
      "data-gm-modal-step": "postHitDamage",
      "data-gm-phase": "postHitDamage",
      "aria-label": "Post-Hit Damage"
    }, postHitKids));
  }

  if (flow.activeStep === "riderSaves") {
    const saveItems = Array.isArray(flow.riderSaveItems) ? flow.riderSaveItems : [];
    const rsKids = [];
    let pendingSaveMsg = "";
    for (const item of saveItems) {
      if (!item) continue;
      const rKey = String(item.key || item.sourceName || "").trim();
      const curOut = st.riderSaveOutcomes && typeof st.riderSaveOutcomes === "object"
        ? String(st.riderSaveOutcomes[rKey] || "")
        : "";
      if (!curOut && !pendingSaveMsg) {
        pendingSaveMsg = "Choose Failed Save or Saved for " + (item.sourceName || "rider save") + ".";
      }
      const makeSaveBtn = (val, lbl) => {
        const active = curOut === val;
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (active ? " is-active" : ""),
          "aria-pressed": String(active),
          "data-gm-rider-save-key": rKey,
          "data-gm-rider-save-outcome": val
        }, lbl);
        b.addEventListener("click", () => {
          if (!st.riderSaveOutcomes || typeof st.riderSaveOutcomes !== "object") st.riderSaveOutcomes = {};
          st.riderSaveOutcomes[rKey] = val;
          rerenderModal();
        });
        return b;
      };
      const meta = [
        item.saveAbility ? (_gmFullAbilityName(item.saveAbility) + " saving throw") : "Saving throw",
        item.dcValue ? ("DC " + item.dcValue) : ""
      ].filter(Boolean).join(" \u00b7 ");
      rsKids.push(_gmDetEl("div", {
        className: "gmModalPrepareRiderGroup",
        "data-gm-rider-save-block": rKey
      }, [
        _gmDetEl("div", { className: "gmGuidedStepHead" }, [
          _gmDetEl("strong", { className: "gmGuidedStepTitle" }, item.sourceName || "Rider Save")
        ]),
        meta ? _gmDetEl("div", { className: "formulaBanner" }, meta) : null,
        item.note ? _gmDetEl("p", { className: "muted gmGuidedSubNote" }, item.note) : null,
        _gmDetEl("div", {
          className: "gmTargetQuickRow",
          role: "group",
          "aria-label": "Save outcome for " + (item.sourceName || "rider")
        }, [
          makeSaveBtn("failed", "Failed Save"),
          makeSaveBtn("saved", "Saved")
        ])
      ]));
    }
    bodySections.push(_gmDetEl("section", {
      id: "gmActionRiderSaves",
      className: "gmGuidedStep gmModalStep gmModalStepPane",
      "data-gm-modal-step": "riderSaves",
      "data-gm-phase": "riderSaves",
      "aria-label": "Rider Saves"
    }, [
      ...rsKids,
      appendGmPersistentAmmoSummary(flow, false),
      appendGmSingleValidationPrompt(pendingSaveMsg)
    ]));
  }

  if (flow.activeStep === "resolve" && (!requiresRollDecision || step2StateAttr === "ready")) {
    const activeTradeoffsSummaryEl = (Array.isArray(flow.activeDiceTradeoffs) && flow.activeDiceTradeoffs.length > 0)
      ? _gmDetEl("div", {
          id: "gmModalActiveTradeoffSummary",
          className: "formulaBanner",
          "data-gm-active-tradeoff-summary": "true"
        }, flow.activeDiceTradeoffs.map(a => {
          const dedTxt = a.projection?.deductedDice > 0 ? (" (\u2212" + a.projection.deductedDice + "d" + a.projection.dieSize + ")") : "";
          const outKey = a.key + ":" + a.optionId;
          const outVal = st.riderSaveOutcomes && typeof st.riderSaveOutcomes === "object" ? st.riderSaveOutcomes[outKey] : "";
          const outTxt = outVal === "failed" ? " \u00b7 Failed Save" : (outVal === "saved" ? " \u00b7 Saved" : "");
          return a.name + " \u2014 " + a.optionLabel + dedTxt + outTxt;
        }).join(" \u00b7 "))
      : null;
    bodySections.push(_gmDetEl("section", {
      className: "gmGuidedStep gmModalStep gmModalStep2 gmModalStepPane",
      "data-gm-modal-step": "2",
      "data-gm-phase": "resolve",
      "data-gm-step2-state": step2StateAttr,
      "aria-label": (flow.breadcrumbs.find(b => b && b.id === "resolve")?.label || "Damage, Riders & Commit") + ": " + step2Title
    }, [
      activeTradeoffsSummaryEl,
      ...step2Children,
      appendGmPersistentAmmoSummary(flow, false)
    ]));
  }

  // ==================== Secondary Manual Override Toggle (open by default ONLY for ad-hoc) ====================
  const hasManualCustomizations = Boolean(
    st.manualModeOverride ||
    st.manualDamageTypeOverride !== null ||
    st.showMoreConditions
  );
  if (isRuleBacked && showManualOverride) {
    const toggleBtn = _gmDetEl("button", {
      type: "button",
      className: "gmManualOverrideToggle" + (st.manualOverrideOpen ? " is-open" : "") + (hasManualCustomizations ? " is-customized" : ""),
      "aria-expanded": String(Boolean(st.manualOverrideOpen)),
      "data-gm-manual-override-toggle": "true"
    }, (st.manualOverrideOpen ? "Hide manual override" : "Manual override") + (hasManualCustomizations ? " · Active" : "") + " ▾");
    toggleBtn.addEventListener("click", () => {
      st.manualOverrideOpen = !st.manualOverrideOpen;
      rerenderModal();
    });
    const overrideBarChildren = [toggleBtn];
    if (hasManualCustomizations) {
      const resetBtn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetLinkBtn",
        "data-gm-manual-override-reset": "true"
      }, "Reset to rule defaults");
      resetBtn.addEventListener("click", () => {
        st.manualModeOverride = null;
        st.manualDamageTypeOverride = null;
        st.useManualAmount = false;
        st.showMoreConditions = false;
        rerenderModal();
      });
      overrideBarChildren.push(resetBtn);
    }
    bodySections.push(_gmDetEl("div", { className: "gmManualOverrideBar" }, overrideBarChildren));
  }

  if (flow.activeStep === "resolve" && showManualOverride && (!isRuleBacked || st.manualOverrideOpen)) {
    const manualSections = [];
    const modeDefs = [["damage", "Damage"], ["heal", "Heal"], ["temp", "Temp HP"], ["condition", "Condition"]];
    const modeBtns = modeDefs.map(([mKey, mLabel]) => {
      const active = effectiveMode === mKey;
      const btn = _gmDetEl("button", {
        type: "button",
        className: "gmTargetModeBtn" + (active ? " is-active" : ""),
        "aria-pressed": String(active),
        "data-gm-target-mode": mKey
      }, mLabel);
      btn.addEventListener("click", () => {
        st.mode = mKey;
        if (isRuleBacked) st.manualModeOverride = mKey;
        if (mKey === "heal" && st.amount === 0 && spec.defaultHeal > 0) st.amount = spec.defaultHeal;
        if (mKey === "temp" && st.amount === 0 && spec.defaultTempHp > 0) st.amount = spec.defaultTempHp;
        if (mKey === "damage" && st.amount === 0 && spec.defaultDamage > 0) st.amount = spec.defaultDamage;
        rerenderModal();
      });
      return btn;
    });
    manualSections.push(_gmDetEl("div", { className: "gmTargetModeRow", role: "group", "aria-label": "Resolution mode" }, modeBtns));

    if (!isRuleBacked && showAmountStep && effectiveMode !== "condition") {
      manualSections.push(buildModalAmountRow(false));
    }

    if (effectiveMode === "damage") {
      const dtList = (typeof GM_SW5E_DAMAGE_TYPES !== "undefined" && Array.isArray(GM_SW5E_DAMAGE_TYPES))
        ? GM_SW5E_DAMAGE_TYPES
        : GM_TARGET_DAMAGE_TYPES;
      const dtChips = dtList.map(dt => {
        const active = effectiveDamageType === dt;
        const cap = dt.charAt(0).toUpperCase() + dt.slice(1);
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetTypeChip" + (active ? " is-active" : ""),
          "aria-pressed": String(active),
          "data-gm-target-dmg-type": dt
        }, cap);
        b.addEventListener("click", () => {
          const nextDt = active ? "" : dt;
          st.damageType = nextDt;
          if (isRuleBacked) st.manualDamageTypeOverride = nextDt;
          rerenderModal();
        });
        return b;
      });
      manualSections.push(_gmDetEl("div", { className: "gmTargetSubSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Damage type"),
        _gmDetEl("div", { className: "gmTargetTypeRow", role: "group", "aria-label": "Damage type" }, dtChips)
      ]));
    }

    const hasConds = st.selectedConditions.length > 0;
    const allCondNames = typeof SW5E_CONDITIONS !== "undefined" && Array.isArray(SW5E_CONDITIONS)
      ? SW5E_CONDITIONS.map(c => (typeof c === "string" ? c : c?.name)).filter(Boolean)
      : GM_TARGET_QUICK_CONDITIONS;
    const displayConds = effectiveMode === "condition" ? allCondNames : GM_TARGET_QUICK_CONDITIONS;
    const selCondSet = new Set(st.selectedConditions.map(c => c.toLowerCase()));
    const condChips = displayConds.map(cn => {
      const active = selCondSet.has(cn.toLowerCase());
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmTargetTypeChip" + (active ? " is-active" : ""),
        "aria-pressed": String(active),
        "data-gm-target-cond": cn
      }, cn);
      b.addEventListener("click", () => {
        if (active) st.selectedConditions = st.selectedConditions.filter(x => x.toLowerCase() !== cn.toLowerCase());
        else st.selectedConditions = [...st.selectedConditions, cn];
        rerenderModal();
      });
      return b;
    });
    manualSections.push(_gmDetEl("div", { className: "gmTargetSubSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Conditions" + (hasConds ? (" (" + st.selectedConditions.length + ")") : "")),
      _gmDetEl("div", { className: "gmTargetTypeRow", role: "group", "aria-label": "Inflict conditions" }, condChips)
    ]));

    bodySections.push(_gmDetEl("div", {
      className: "gmManualOverrideBody" + (isRuleBacked ? " is-secondary" : ""),
      "data-gm-manual-override-body": "true"
    }, manualSections));
  }

  // ==================== Primary Commit CTA & Spend Checkboxes ====================
  const targetCount = st.selectedTargetIds.length;
  const timerTrigInit = Number.isFinite(Number(spec.initiativeTrigger?.count))
    ? Math.trunc(Number(spec.initiativeTrigger.count))
    : 20;
  const computeCanApply = () => isTimerPrimeMode || targetCount > 0 || Boolean(st.spendReaction || st.spendLegendary || st.spendRecharge || st.spendResource || st.markActed);
  const applyLabel = isTimerPrimeMode
    ? ("Prime & Throw (Timer · Init " + timerTrigInit + ")")
    : (targetCount === 0
      ? "Apply spend only"
      : (ev ? ev.commitLabel : (targetCount === 1 ? "Apply to target" : ("Apply to " + targetCount + " targets"))));

  const applyBtn = _gmDetEl("button", {
    type: "button",
    id: "gmTargetApplyBtn",
    className: "gmTargetApplyBtn" + (allMissedOrZero ? " is-fast-miss" : ""),
    "data-gm-fast-miss": allMissedOrZero ? "true" : null
  }, applyLabel);
  const footerHint = _gmDetEl("span", {
    id: "gmModalFooterHint",
    className: "gmModalFooterHint",
    role: "status",
    hidden: true
  });

  const resolveApplySlotGate = () => {
    if (st.skipTurnSlotSpend || st.readiedRelease) {
      return { requiredSlot: "", allowed: true, tooltip: "", reason: "" };
    }
    const requiredSlot = _gmDetResolveTargetPanelTurnSlot(spec, st);
    if (!requiredSlot || typeof canGmUseActionZone !== "function") {
      return { requiredSlot, allowed: true, tooltip: "", reason: "" };
    }
    const freshEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || liveEnc;
    const actorCmb = (Array.isArray(freshEnc?.combatants) ? freshEnc.combatants : []).find(c => c && c.id === st.actorId) || null;
    if (!actorCmb) return { requiredSlot, allowed: true, tooltip: "", reason: "" };
    const gateOpts = { encounter: freshEnc };
    const maActive = Boolean(actorEcon?.multiattackState?.activeMode);
    if (maActive && (requiredSlot === "attack" || requiredSlot === "action")) {
      gateOpts.multiattackAction = _gmDetBuildMultiattackCandidate(Object.assign({}, st.actionSpec || {}, spec), spec.name, spec.zone, isAttackStep);
    }
    const gate = canGmUseActionZone(actorCmb, requiredSlot, gateOpts);
    return {
      requiredSlot,
      allowed: Boolean(gate && gate.allowed),
      matchedStepKey: gate?.matchedStepKey || "",
      tooltip: gate?.tooltip || gate?.reason || "Action slot exhausted.",
      reason: gate?.reason || "Action slot exhausted."
    };
  };

  const syncApplyBtnState = () => {
    const setHint = msg => {
      applyBtn.removeAttribute("title");
      if (msg) {
        footerHint.textContent = msg;
        footerHint.hidden = false;
        applyBtn.setAttribute("aria-describedby", "gmModalFooterHint");
      } else {
        footerHint.textContent = "";
        footerHint.hidden = true;
        applyBtn.removeAttribute("aria-describedby");
      }
    };
    if (st.counterCastOutcome && st.counterCastOutcome.ok) {
      applyBtn.disabled = true;
      setHint("Power was countered and aborted");
      applyBtn.setAttribute("data-gm-countered-blocked", "true");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      return;
    }
    applyBtn.removeAttribute("data-gm-countered-blocked");
    const hasPayload = computeCanApply();
    const slotGate = resolveApplySlotGate();
    const awaitingMaBranch = Boolean(showMaBranchPicker && !modalMaState?.activeMode);
    const pendingContestCount = Array.isArray(spec?.pendingContests) ? spec.pendingContests.length : (Array.isArray(flow?.pendingContests) ? flow.pendingContests.length : 0);
    const contestReady = pendingContestCount === 0;
    const outcomeReady = isTimerPrimeMode || !requiresRollDecision || targetCount === 0 || Boolean(ev && ev.allOutcomesSelected);
    const _dCostBlocked = Boolean(spec.delegatedWeaponSpec?.costSpec && spec.delegatedWeaponSpec.costSpec.affordable === false);
    const ok = !awaitingMaBranch && contestReady && hasPayload && slotGate.allowed && outcomeReady && !_dCostBlocked;
    applyBtn.disabled = !ok;
    if (awaitingMaBranch) {
      setHint("Choose a Multiattack branch first");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    } else if (_dCostBlocked) {
      setHint(spec.delegatedWeaponSpec.costSpec.disabledReason || "Insufficient resource");
      applyBtn.setAttribute("data-gm-slot-blocked", "true");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    } else if (!contestReady) {
      setHint("Choose Succeeded or Failed for contested check");
      applyBtn.setAttribute("data-gm-contest-blocked", "true");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
    } else if (!slotGate.allowed) {
      setHint(slotGate.tooltip || slotGate.reason || "Action slot unavailable");
      applyBtn.setAttribute("data-gm-slot-blocked", slotGate.requiredSlot || "true");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    } else if (!outcomeReady) {
      setHint("Choose an outcome for each target in Step 1");
      applyBtn.setAttribute("data-gm-outcome-blocked", "true");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    } else if (!hasPayload) {
      setHint("Select at least 1 target or resource spend");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    } else {
      setHint("");
      applyBtn.removeAttribute("data-gm-slot-blocked");
      applyBtn.removeAttribute("data-gm-outcome-blocked");
      applyBtn.removeAttribute("data-gm-contest-blocked");
    }
  };

  const spendItems = [];
  const addSpendCheck = (propKey, labelText) => {
    const chk = _gmDetEl("input", { type: "checkbox" });
    chk.checked = Boolean(st[propKey]);
    chk.addEventListener("change", () => {
      st[propKey] = chk.checked;
      syncApplyBtnState();
    });
    spendItems.push(_gmDetEl("label", { className: "gmTargetSpendCheck" }, [chk, labelText]));
  };
  if (spec.zone === "reaction" && !st.skipTurnSlotSpend && !st.readiedRelease) addSpendCheck("spendReaction", "Spend Reaction");
  if (Number(spec.legendaryCost) > 0) addSpendCheck("spendLegendary", "Spend " + spec.legendaryCost + " Legendary Action");
  if (spec.rechargeKey) addSpendCheck("spendRecharge", "Mark Recharge spent");
  if (spec.resourceId) addSpendCheck("spendResource", "Spend 1 " + (spec.resourceLabel || "use"));
  const activeDwSpec = (spec.delegatedWeaponSpec && typeof spec.delegatedWeaponSpec === "object")
    ? spec.delegatedWeaponSpec
    : ((st.actionSpec && st.actionSpec.delegatedWeaponSpec && typeof st.actionSpec.delegatedWeaponSpec === "object") ? st.actionSpec.delegatedWeaponSpec : null);
  const activeDwCost = activeDwSpec?.costSpec || null;
  const activeFreeD4Fallback = Boolean(activeDwCost ? activeDwCost.freeD4Fallback : (spec.freeD4Fallback ?? st.actionSpec?.freeD4Fallback));
  const activeFreeD4Label = String((activeDwCost && activeDwCost.freeD4Label) || spec.freeD4Label || st.actionSpec?.freeD4Label || "").trim();
  const activeFreeD4Source = String((activeDwCost && activeDwCost.freeD4Source) || spec.freeD4Source || st.actionSpec?.freeD4Source || "").trim();
  const activeFreeD4SourceNames = {
    superiorityMastery: "Superiority Mastery",
    splashFighter: "Splashclass",
    knowledgeUnbound: "Knowledge Unbound"
  };
  const activeParentCost = (spec.parentCost && spec.parentCost.pool && Number(spec.parentCost.amount) > 0)
    ? spec.parentCost
    : (st.actionSpec && st.actionSpec.parentCost && st.actionSpec.parentCost.pool && Number(st.actionSpec.parentCost.amount) > 0 ? st.actionSpec.parentCost : null);
  if (activeParentCost) {
    const _pcPoolLabels = {
      force: "Force Pt",
      tech: "Tech Pt",
      focus: "Focus Pt",
      superiority: "Superiority Die",
      hitDice: "Hit Die",
      legendary: "Legendary Action",
      resource: activeParentCost.resourceId || "Resource"
    };
    const _pcPoolKey = String(activeParentCost.pool);
    const _pcLabel = _pcPoolLabels[_pcPoolKey] || _pcPoolKey;
    const _isFreeD4Spend = _pcPoolKey === "superiority" && activeFreeD4Fallback;
    const _freeD4Pretty = activeFreeD4Label || ("Free d4 (" + (activeFreeD4SourceNames[activeFreeD4Source] || "Free d4") + ")");
    addSpendCheck("spendParentCost", _isFreeD4Spend ? _freeD4Pretty : ("Spend " + Number(activeParentCost.amount) + " " + _pcLabel));
  }
  addSpendCheck("markActed", "Mark Acted");

  if (spendItems.length && (flow.activeStep === "resolve" || (flow.activeStep === "roll" && flow.skipResolveStep))) {
    bodySections.push(_gmDetEl("div", { className: "gmTargetSpendRow" }, spendItems));
  }
  syncApplyBtnState();

  function executeModalCommit(commitOpts = {}) {
    const isFastMissCommit = Boolean(commitOpts.isFastMiss);
    const autoCloseOrAdvance = Boolean(commitOpts.autoCloseOrAdvance);
    const followUpRider = commitOpts.followUpRider || null;
    const isFollowUpActivation = Boolean(followUpRider);
    let followUpActivationRes = null;
    let followUpGmOriginSnapshot = null;
    if (isFollowUpActivation) {
      const curFuFlowState = {
        isFollowUpAttack: Boolean(st.isFollowUpAttack),
        followUpDepth: Math.max(0, Math.trunc(Number(st.followUpDepth) || 0)),
        rollMode: st.followUpRollMode || null,
        attackBonusMod: Number(st.followUpAttackBonusMod) || 0,
        isEnhancedShot: Boolean(spec.isEnhancedShot || spec.enhancedShotStatus?.active || st.isEnhancedShotOverride === true)
      };
      followUpActivationRes = beginWeaponAttackFollowUpPure(curFuFlowState, followUpRider, {
        bonusActionSpent: Boolean(flow.actorBonusActionUsed)
      });
      if (!followUpActivationRes || !followUpActivationRes.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Cannot activate follow-up (" + (followUpActivationRes?.reason || "unavailable") + ").");
        }
        return;
      }
      followUpGmOriginSnapshot = {
        selectedTargetIds: Array.isArray(st.selectedTargetIds) ? st.selectedTargetIds.slice() : [],
        perTargetOutcomes: Object.assign({}, st.perTargetOutcomes || {}),
        perTargetReactionMitigation: Object.assign({}, st.perTargetReactionMitigation || {}),
        selectedPostRiderKeys: Array.isArray(st.selectedPostRiderKeys) ? st.selectedPostRiderKeys.slice() : [],
        riderSpendAmounts: Object.assign({}, st.riderSpendAmounts || {}),
        includeKill: Boolean(st.includeKill),
        activeStep: flow.activeStep || "resolve",
        skipTurnSlotSpend: Boolean(st.skipTurnSlotSpend),
        spendWeaponAmmo: st.spendWeaponAmmo !== false,
        useManualAmount: Boolean(st.useManualAmount),
        amount: st.amount,
        isEnhancedShotOverride: st.isEnhancedShotOverride
      };
    }
    const slotGate = resolveApplySlotGate();
    if (!slotGate.allowed) {
      syncApplyBtnState();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(slotGate.reason || "Action slot exhausted.");
      }
      return;
    }
    if (isTimerPrimeMode && spec.sourceKind === "consumable" && (spec.consumableItemId || spec.consumableSpend?.itemId)) {
      const primeRes = spawnGmTimedGrenade(st.actorId, spec.consumableItemId || spec.consumableSpend?.itemId, {
        encounterId: liveEnc.id,
        skipTurnSlotSpend: Boolean(st.skipTurnSlotSpend)
      });
      if (primeRes && primeRes.ok) {
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback("Primed " + (spec.consumableName || spec.name || "Explosive") + " (Timer · Init " + primeRes.initiativeCount + ").");
        }
      } else if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback("Could not prime explosive (" + (primeRes?.reason || "unavailable") + ").");
      }
      return;
    }
    const freshEvForCommit = isFastMissCommit ? _gmDetEvaluateModalState(st, liveEnc) : ev;
    if (requiresRollDecision && targetCount > 0 && !(freshEvForCommit && freshEvForCommit.allOutcomesSelected)) {
      syncApplyBtnState();
      return;
    }
    if (!computeCanApply() || typeof resolveGmActionOnTargets !== "function") return;
    const liveGuided = _gmDetBuildGuidedModel(st, liveEnc);
    if (Array.isArray(liveGuided?.spec?.pendingContests) && liveGuided.spec.pendingContests.length > 0) {
      syncApplyBtnState();
      return;
    }
    const actionSpec = _gmBuildActionSpecFromState(st, liveEnc);
    const actorSpend = {};
    if (!st.skipTurnSlotSpend && !st.readiedRelease) {
      const requiredSlot = _gmDetResolveTargetPanelTurnSlot(spec, st);
      if (requiredSlot) actorSpend.turnSlot = requiredSlot;
      if (actorEcon?.multiattackState?.activeMode && (requiredSlot === "attack" || requiredSlot === "action")) {
        actorSpend.multiattackAction = _gmDetBuildMultiattackCandidate(Object.assign({}, st.actionSpec || {}, spec), spec.name, spec.zone, isAttackStep);
        if (slotGate.matchedStepKey) actorSpend.multiattackStepKey = slotGate.matchedStepKey;
      }
    }
    if (st.spendLegendary && Number(spec.legendaryCost) > 0) actorSpend.legendaryCost = Number(spec.legendaryCost);
    if (st.spendRecharge && spec.rechargeKey) actorSpend.rechargeKey = spec.rechargeKey;
    if (st.spendResource && spec.resourceId) actorSpend.resourceId = spec.resourceId;
    if (st.spendParentCost && activeParentCost) {
      const pPool = String(activeParentCost.pool).trim();
      const pAmt = Math.max(1, Math.trunc(Number(activeParentCost.amount) || 1));
      const commitDwSpec = (liveGuided?.spec?.delegatedWeaponSpec && typeof liveGuided.spec.delegatedWeaponSpec === "object")
        ? liveGuided.spec.delegatedWeaponSpec
        : activeDwSpec;
      if (pPool === "superiority" && commitDwSpec && typeof applyDelegatedWeaponAttackSpendPure === "function") {
        const prevDwMutator = typeof actorSpend.castMutator === "function" ? actorSpend.castMutator : null;
        actorSpend.castMutator = (actorSess, castProfile) => {
          let mut = prevDwMutator ? Boolean(prevDwMutator(actorSess, castProfile)) : false;
          const dwRes = applyDelegatedWeaponAttackSpendPure(castProfile, actorSess, commitDwSpec, {
            mutateInPlace: true,
            spendTurnSlot: false
          });
          if (dwRes && dwRes.ok && dwRes.receipt && dwRes.receipt.applied) mut = true;
          return mut;
        };
      } else if (pPool === "force") actorSpend.forcePoints = (Number(actorSpend.forcePoints) || 0) + pAmt;
      else if (pPool === "tech") actorSpend.techPoints = (Number(actorSpend.techPoints) || 0) + pAmt;
      else if (pPool === "superiority") actorSpend.superiorityDice = (Number(actorSpend.superiorityDice) || 0) + pAmt;
      else if (pPool === "legendary") actorSpend.legendaryCost = (Number(actorSpend.legendaryCost) || 0) + pAmt;
      else if (pPool === "focus") {
        if (!Array.isArray(actorSpend.resources)) actorSpend.resources = [];
        actorSpend.resources.push({ poolId: "focus", amount: pAmt });
      } else if (pPool === "hitDice") {
        actorSpend.hitDice = (Number(actorSpend.hitDice) || 0) + pAmt;
      } else if (pPool === "resource" && activeParentCost.resourceId) {
        if (!Array.isArray(actorSpend.resources)) actorSpend.resources = [];
        actorSpend.resources.push({ poolId: String(activeParentCost.resourceId), amount: pAmt });
      }
    }
    const supCost = Math.max(0, Number(liveGuided?.step2?.roll?.superiorityDiceCost) || 0);
    if (supCost > 0) actorSpend.superiorityDice = (Number(actorSpend.superiorityDice) || 0) + supCost;
    if (isAttackStep && actorCanSpendInsp && st.spendInspiration) actorSpend.spendInspiration = true;
    if (isAttackStep && actorCanUseHelpAdv && st.useHelpAdvantage) actorSpend.useHelpAdvantage = true;
    if (st.readiedReleaseDeferred) actorSpend.commitDeferredReadiedAction = true;
    if (st.markActed) actorSpend.acted = true;
    const liveSpec = liveGuided?.spec || spec;
    const livePlan = liveSpec.resourcePlan || null;
    const skipAmmoForCommittedFollowUp = Boolean(!isFollowUpActivation && st.isFollowUpAttack && st.followUpCommittedTx);
    const effectiveLoadedAmmo = skipAmmoForCommittedFollowUp
      ? 0
      : (livePlan ? Math.max(0, Number(livePlan.loadedAmmoSpend) || 0) : Math.max(0, Number(liveSpec.weaponAmmoCost) || 0));
    if (liveSpec.sourceKind === "weapon" && liveSpec.itemId && effectiveLoadedAmmo > 0) {
      actorSpend.weaponAmmoSpend = {
        itemId: liveSpec.itemId,
        modalModeName: liveSpec.modalModeName || "",
        reloadCap: livePlan?.reloadCap || liveSpec.fireModeInfo?.reloadCap || 0,
        amount: effectiveLoadedAmmo
      };
    }
    if (!skipAmmoForCommittedFollowUp && livePlan && livePlan.inventoryAmmoSpend > 0 && livePlan.perShotAmmoName) {
      actorSpend.inventoryAmmoSpend = {
        ammoName: livePlan.perShotAmmoName,
        amount: livePlan.inventoryAmmoSpend
      };
    }
    if (!skipAmmoForCommittedFollowUp && livePlan && livePlan.thrownWeaponSpend > 0 && liveSpec.itemId) {
      actorSpend.thrownWeaponSpend = {
        itemId: liveSpec.itemId,
        amount: livePlan.thrownWeaponSpend
      };
    }
    if (livePlan && livePlan.poisonShotSpend > 0 && liveSpec.itemId) {
      actorSpend.poisonShotSpend = {
        itemId: liveSpec.itemId,
        amount: livePlan.poisonShotSpend
      };
    }
    const combinedRiderSpends = Array.isArray(livePlan?.riderSpends) ? livePlan.riderSpends.slice() : [];
    let selectedRiderNeedsBonus = false;
    const _gmCommitSpendAmounts = (st.riderSpendAmounts && typeof st.riderSpendAmounts === "object") ? Object.assign({}, st.riderSpendAmounts) : null;
    const selPostSet = new Set(Array.isArray(st.selectedPostRiderKeys) ? st.selectedPostRiderKeys : []);
    if (selPostSet.size > 0 && Array.isArray(flow.legalPostRiders)) {
      for (const pr of flow.legalPostRiders) {
        const pk = String(pr.canonicalKey || pr.id || pr.name || "").trim();
        if (!selPostSet.has(pk)) continue;
        if (pr.consumesBonusAction) selectedRiderNeedsBonus = true;
        const cost = pr.cost && typeof pr.cost === "object" ? pr.cost : (pr.action?.cost || null);
        const minAmt = Math.max(0, Math.trunc(Number(cost?.amount) || 0));
        const rawMax = cost?.maxAmount;
        const _cActor = (typeof rawMax === "string" && rawMax.trim()) ? ((Array.isArray(liveEnc?.combatants) ? liveEnc.combatants : []).find(c => c && c.id === st.actorId) || null) : null;
        const _cCtx = _cActor ? buildGmActorEvalContext(_cActor, liveEnc) : null;
        const interpMax = (typeof rawMax === "string" && rawMax.trim())
          ? Number(interpolateRuleTokens(rawMax, _cCtx?.profile || null, _cCtx?.session || null))
          : Number(rawMax);
        const maxAmt = (Number.isFinite(interpMax) && interpMax > minAmt) ? Math.trunc(interpMax) : minAmt;
        const isVar = Boolean(cost?.variable || maxAmt > minAmt || (cost?.dicePerPoint != null && String(cost.dicePerPoint).trim() !== ""));
        let resolvedAmt = minAmt;
        if (isVar && _gmCommitSpendAmounts && Number.isFinite(Number(_gmCommitSpendAmounts[pk]))) {
          const rawChosen = Math.trunc(Number(_gmCommitSpendAmounts[pk]));
          const remRaw = pr?.remaining ?? pr?.action?.remaining ?? pr?.action?.pointPoolRem ?? cost?.charges?.remaining;
          const hi = (remRaw !== null && remRaw !== undefined && Number.isFinite(Number(remRaw)))
            ? Math.min(maxAmt, Math.max(0, Math.trunc(Number(remRaw))))
            : maxAmt;
          resolvedAmt = rawChosen <= 0 ? 0 : Math.max(Math.max(1, minAmt), Math.min(Math.max(Math.max(1, minAmt), hi), rawChosen));
        }
        combinedRiderSpends.push({
          id: pr.id || "",
          canonicalKey: pr.canonicalKey || "",
          name: pr.name || "",
          cost,
          pool: cost?.pointPool || cost?.pool || null,
          amount: resolvedAmt,
          ...(isVar ? { minAmount: minAmt, maxAmount: maxAmt, variable: true } : {}),
          resourceId: cost?.resourceId || pr.action?.linkedRes?.id || "",
          toggleEffectName: pr.grant?.toggleEffect?.name || pr.action?.grant?.toggleEffect?.name || "",
          consumesBonusAction: Boolean(pr.consumesBonusAction),
          sharedCadenceGroup: String(pr.sharedCadenceGroup || "").trim()
        });
      }
    }
    if (selectedRiderNeedsBonus) {
      actorSpend.bonusActionByRider = true;
    }
    const failedContestsForCommit = Array.isArray(liveSpec.failedContests) ? liveSpec.failedContests : [];
    if (failedContestsForCommit.length > 0 && combinedRiderSpends.length > 0) {
      const failedNames = new Set(failedContestsForCommit.map(fc => normalizeName(fc?.name || fc?.key || "")).filter(Boolean));
      for (let i = 0; i < combinedRiderSpends.length; i++) {
        const rs = combinedRiderSpends[i];
        if (rs && failedNames.has(normalizeName(rs.name || ""))) {
          combinedRiderSpends[i] = Object.assign({}, rs, { toggleEffectName: "" });
        }
      }
    }
    const preCommittedSet = new Set(Array.isArray(st.committedPreContestKeys) ? st.committedPreContestKeys : []);
    const filteredRiderSpends = preCommittedSet.size > 0
      ? combinedRiderSpends.filter(rs => {
          const k = String(rs?.canonicalKey || rs?.id || rs?.name || "").trim();
          return !k || !preCommittedSet.has(k);
        })
      : combinedRiderSpends;
    if (filteredRiderSpends.length > 0) {
      actorSpend.riderSpends = filteredRiderSpends;
    }
    if (_gmCommitSpendAmounts && Object.keys(_gmCommitSpendAmounts).length > 0) {
      actorSpend.riderSpendAmounts = _gmCommitSpendAmounts;
    }
    const failMutContests = failedContestsForCommit.filter(fc => fc?.contestedCheck?.onFailCondition || fc?.contestedCheck?.onFailEndEffect);
    if (failMutContests.length > 0) {
      const prevMutator = typeof actorSpend.castMutator === "function" ? actorSpend.castMutator : null;
      actorSpend.castMutator = (actorSess, castProfile) => {
        let mut = prevMutator ? Boolean(prevMutator(actorSess, castProfile)) : false;
        for (const fc of failMutContests) {
          if (_applyContestedFailConsequences({ name: fc.name, contestedCheck: fc.contestedCheck }, actorSess, castProfile)) {
            mut = true;
          }
        }
        return mut;
      };
    }
    const consumeModalOpts = (Array.isArray(liveSpec.activeModalAttackOptions) ? liveSpec.activeModalAttackOptions : [])
      .filter(opt => opt && opt.consumeEffectOnAttack === true && String(opt.activeEffectName || "").trim());
    if (consumeModalOpts.length > 0) {
      const prevConsumeMut = typeof actorSpend.castMutator === "function" ? actorSpend.castMutator : null;
      actorSpend.castMutator = (actorSess, castProfile) => {
        let mut = prevConsumeMut ? Boolean(prevConsumeMut(actorSess, castProfile)) : false;
        if (actorSess && Array.isArray(actorSess.effects)) {
          const effNames = new Set(consumeModalOpts.map(o => normalizeName(o.activeEffectName)).filter(Boolean));
          const beforeLen = actorSess.effects.length;
          actorSess.effects = actorSess.effects.filter(ef => !effNames.has(normalizeName(ef?.name || "")));
          if (actorSess.effects.length !== beforeLen) mut = true;
        }
        return mut;
      };
    }
    const selDrKeysForCommit = Array.isArray(st.selectedDamageRiderKeys) ? st.selectedDamageRiderKeys.slice() : [];
    if (selDrKeysForCommit.length > 0 && Array.isArray(flow.eligibleDamageRiders) && typeof applyDamageRiderSpendPure === "function") {
      const drByKeyCommit = new Map();
      for (const dr of flow.eligibleDamageRiders) {
        if (!dr) continue;
        const rk = String(dr.canonicalKey || dr.id || dr.name || "").trim();
        if (rk) drByKeyCommit.set(rk, dr);
      }
      const drItemsCommit = selDrKeysForCommit.map(rk => {
        const dr = drByKeyCommit.get(String(rk || "").trim());
        if (!dr) return null;
        const o = (st.damageRiderOptionsByKey && st.damageRiderOptionsByKey[rk]) || {};
        return { rider: dr, pointsSpent: Math.max(1, Math.trunc(Number(o.pointsSpent) || Number(dr.cost?.amount) || 1)) };
      }).filter(Boolean);
      if (drItemsCommit.length > 0) {
        const prevDrMutator = typeof actorSpend.castMutator === "function" ? actorSpend.castMutator : null;
        actorSpend.castMutator = (actorSess, castProfile) => {
          let mut = prevDrMutator ? Boolean(prevDrMutator(actorSess, castProfile)) : false;
          for (const item of drItemsCommit) {
            const res = applyDamageRiderSpendPure(castProfile, actorSess, item.rider, {
              mutateInPlace: true,
              pointsSpent: item.pointsSpent
            });
            if (res && res.ok) mut = true;
          }
          return mut;
        };
      }
    }

    let committedCrbReceipt = null;
    const selCrbItemsForCommit = isAttackStep && Array.isArray(selectedCrbs) && selectedCrbs.length
      ? selectedCrbs.slice()
      : [];
    if (selCrbItemsForCommit.length > 0) {
      const prevCrbMutator = typeof actorSpend.castMutator === "function" ? actorSpend.castMutator : null;
      actorSpend.castMutator = (actorSess, castProfile) => {
        let mut = prevCrbMutator ? Boolean(prevCrbMutator(actorSess, castProfile)) : false;
        const cRes = consumeConsumableRollBonusesPure(actorSess, selCrbItemsForCommit, {
          profile: castProfile
        });
        if (cRes && cRes.ok && cRes.consumedCount > 0) {
          committedCrbReceipt = {
            consumed: selCrbItemsForCommit.map(it => ({
              id: it.id,
              label: it.label || it.effectName || "Bonus",
              effectName: it.effectName || it.label || "",
              bonusDisplay: it.bonusDisplay || ""
            })),
            endedConcentration: Array.isArray(cRes.receipt?.endedConcentrations) ? cRes.receipt.endedConcentrations : [],
            summary: cRes.summary || ""
          };
          mut = true;
        }
        return mut;
      };
    }

    if (liveSpec.sourceKind === "consumable" && liveSpec.consumableSpend?.itemId) {
      actorSpend.consumableSpend = Object.assign({}, liveSpec.consumableSpend);
    }
    const detDepCmbId = liveSpec.detonatingDeployableCombatantId || st.actionSpec?.detonatingDeployableCombatantId || spec.detonatingDeployableCombatantId || "";
    if (detDepCmbId) {
      actorSpend.detonatingDeployableCombatantId = String(detDepCmbId);
    }
    if (isFollowUpActivation && followUpActivationRes) {
      const fuActorSpend = buildGmFollowUpActorSpend(followUpRider, followUpActivationRes.spend, liveSpec);
      if (fuActorSpend.bonusActionByRider) actorSpend.bonusActionByRider = true;
      if (Array.isArray(fuActorSpend.riderSpends) && fuActorSpend.riderSpends.length > 0) {
        actorSpend.riderSpends = (Array.isArray(actorSpend.riderSpends) ? actorSpend.riderSpends : []).concat(fuActorSpend.riderSpends);
      }
      if (fuActorSpend.weaponAmmoSpend) {
        if (actorSpend.weaponAmmoSpend) {
          actorSpend.weaponAmmoSpend.amount = (Number(actorSpend.weaponAmmoSpend.amount) || 0) + (Number(fuActorSpend.weaponAmmoSpend.amount) || 0);
        } else {
          actorSpend.weaponAmmoSpend = Object.assign({}, fuActorSpend.weaponAmmoSpend);
        }
      }
      if (fuActorSpend.inventoryAmmoSpend) {
        if (actorSpend.inventoryAmmoSpend) {
          actorSpend.inventoryAmmoSpend.amount = (Number(actorSpend.inventoryAmmoSpend.amount) || 0) + (Number(fuActorSpend.inventoryAmmoSpend.amount) || 0);
        } else {
          actorSpend.inventoryAmmoSpend = Object.assign({}, fuActorSpend.inventoryAmmoSpend);
        }
      }
      if (fuActorSpend.thrownWeaponSpend) {
        if (actorSpend.thrownWeaponSpend) {
          actorSpend.thrownWeaponSpend.amount = (Number(actorSpend.thrownWeaponSpend.amount) || 0) + (Number(fuActorSpend.thrownWeaponSpend.amount) || 0);
        } else {
          actorSpend.thrownWeaponSpend = Object.assign({}, fuActorSpend.thrownWeaponSpend);
        }
      }
    }
    if (Object.keys(actorSpend).length) actionSpec.actorSpend = actorSpend;
    if (st.isFollowUpAttack) {
      actionSpec.isFollowUpAttack = true;
      actionSpec.followUpDepth = Math.max(1, Math.trunc(Number(st.followUpDepth) || 1));
      if (st.followUpGrantId) actionSpec.followUpGrantId = st.followUpGrantId;
      if (Array.isArray(st.followUpGrantKeys) && st.followUpGrantKeys.length) {
        actionSpec.followUpGrantKeys = st.followUpGrantKeys.slice();
      }
    }
    let selectedForgoProf = spec?.forgoProficiency === true || st.forgoProficiency === true;
    let selectedForgoAdv = spec?.forgoAdvantageApplied === true || st.forgoAdvantageApplied === true;
    if (Array.isArray(st.selectedTradeoffKeys) && st.selectedTradeoffKeys.length) {
      const selTradeoffSet = new Set(st.selectedTradeoffKeys.map(k => String(k || "").trim()).filter(Boolean));
      const allOpts = Array.isArray(spec?.modalAttackOptions) ? spec.modalAttackOptions
        : (Array.isArray(flow?.modalAttackOptions) ? flow.modalAttackOptions : []);
      for (const opt of allOpts) {
        if (!opt) continue;
        const ok = String(opt.key || opt.canonicalKey || opt.id || "").trim();
        if (!ok || !selTradeoffSet.has(ok)) continue;
        if (opt.tradeoffKind === "forgoProficiency" || opt.forgoProficiency === true) selectedForgoProf = true;
        if (opt.tradeoffKind === "forgoAdvantage" || opt.forgoAdvantage === true) selectedForgoAdv = true;
      }
    }
    if (selectedForgoProf) actionSpec.forgoProficiency = true;
    if (selectedForgoAdv) actionSpec.forgoAdvantageApplied = true;

    const commitTxOpts = { encounterId: liveEnc.id };
    if (isFollowUpActivation) {
      commitTxOpts.label = (actorCombatant?.name || "Combatant") + ": " + (spec.name || "Attack") + " → " + (followUpRider?.name || "Follow-up");
    }
    if (Array.isArray(flow.activeDiceTradeoffs) && flow.activeDiceTradeoffs.length > 0) {
      actionSpec.activeDiceTradeoffs = flow.activeDiceTradeoffs.slice();
      actionSpec.selectedDiceTradeoffs = Object.assign({}, st.selectedDiceTradeoffs || {});
      if (st.riderSaveOutcomes && Object.keys(st.riderSaveOutcomes).length > 0) {
        actionSpec.riderSaveOutcomes = Object.assign({}, st.riderSaveOutcomes);
      }
      if (flow.damageProjection && flow.damageProjection.remainingFormula) {
        actionSpec.damageProjection = Object.assign({}, flow.damageProjection);
      }
    }
    const res = resolveGmActionOnTargets(st.actorId, st.selectedTargetIds, actionSpec, commitTxOpts);
    if (res && res.ok) {
      if (isFollowUpActivation && followUpActivationRes) {
        const nextFu = followUpActivationRes.flowState;
        const fuKind = String(followUpActivationRes.spec?.kind || "");
        const origIds = Array.isArray(st.selectedTargetIds) ? st.selectedTargetIds.slice() : [];
        const atk1Missed = Boolean(allMissedOrZero);
        st.isFollowUpAttack = true;
        st.followUpDepth = Math.max(1, Number(nextFu.followUpDepth) || 1);
        st.followUpContext = nextFu.followUpContext || null;
        st.followUpOrigin = Object.assign({}, followUpActivationRes.origin || {}, { gmOriginSnapshot: followUpGmOriginSnapshot });
        st.followUpSpend = followUpActivationRes.spend || null;
        st.followUpRollMode = nextFu.rollMode || null;
        st.followUpAttackBonusMod = Number(nextFu.attackBonusMod) || 0;
        st.isEnhancedShotOverride = nextFu.isEnhancedShot === true ? true : false;
        st.followUpCommittedTx = true;
        st.skipTurnSlotSpend = true;
        st.followUpCommitBannerText = (atk1Missed ? "Attack 1 missed (0 dmg)" : "Attack 1 committed")
          + " · " + (followUpRider?.name || "Follow-up") + " activated"
          + (followUpActivationRes.spend?.bonusAction ? " (Bonus Action)" : "");
        st.lastOutcome = null;
        st.lastMissNote = "";
        st.selectedConsumableBonusIds = [];
        st.committedConsumableBonuses = null;
        st.selectedPostRiderKeys = [];
        st.riderSpendAmounts = {};
        st.includeKill = false;
        st.selectedDoubleRollKeys = [];
        st.activeDamageGrantKeys = [];
        st.selectedActionUpgradeDamageType = "";
        st.perTargetReactionMitigation = {};
        st.rerollRequiredById = {};
        st.step1AcBonusById = {};
        st.useManualAmount = false;
        if (fuKind === "rerollNewTarget") {
          st.followUpExcludedTargetIds = origIds.slice();
          st.selectedTargetIds = [];
          st.perTargetOutcomes = {};
        } else {
          st.followUpExcludedTargetIds = [];
          const freshOut = {};
          for (const cid of origIds) freshOut[cid] = null;
          st.selectedTargetIds = origIds;
          st.perTargetOutcomes = freshOut;
        }
        st.activeStep = "roll";
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback((followUpRider?.name || "Follow-up") + " activated.");
        }
        rerenderModal();
        return;
      }
      if (st.isFollowUpAttack) {
        st.followUpCommittedTx = false;
      }
      const saveResolutionMeta = _gmBuildSaveResolutionMeta(st, liveEnc, actionSpec, liveGuided, actorSpend);
      const outcomeExtra = {};
      if (saveResolutionMeta) outcomeExtra.saveResolutionMeta = saveResolutionMeta;
      if (committedCrbReceipt) outcomeExtra.consumedConsumableBonuses = committedCrbReceipt;
      st.committedConsumableBonuses = committedCrbReceipt;
      st.lastOutcome = Object.keys(outcomeExtra).length ? Object.assign({}, res, outcomeExtra) : res;
      st.activeStep = "outcome";
      st.selectedConsumableBonusIds = [];
      st.selectedPostRiderKeys = [];
      st.riderSpendAmounts = {};
      st.includeKill = false;
      st.selectedDoubleRollKeys = [];
      st.activeDamageGrantKeys = [];
      st.selectedActionUpgradeDamageType = "";
      st.perTargetReactionMitigation = {};
      st.rerollRequiredById = {};
      st.step1AcBonusById = {};
      st.spendInspiration = false;
      st.useHelpAdvantage = false;
      st.readiedReleaseDeferred = false;
      const missOutcome = isFastMissCommit || allMissedOrZero;
      if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(
          missOutcome
            ? ("Recorded " + (spec.name || "action") + " miss (0 damage).")
            : ("Resolved " + (spec.name || "action") + " on " + res.targetIds.length + " target(s).")
        );
      }
      if (autoCloseOrAdvance) {
        const postEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || liveEnc;
        const postActor = (Array.isArray(postEnc?.combatants) ? postEnc.combatants : []).find(c => c && c.id === st.actorId) || null;
        const postEcon = postActor && typeof resolveGmTurnActionEconomy === "function"
          ? resolveGmTurnActionEconomy(postActor, null, { encounter: postEnc })
          : null;
        if (!st.readiedRelease && postEcon && postEcon.canContinueAttackAction && postEcon.attacksRemainingInAction > 0) {
          const postMa = postEcon.multiattackState?.activeMode ? postEcon.multiattackState : null;
          const nextMaStep = postMa ? _gmDetFindNextMultiattackStep(postMa.quotas, st.activeMultiattackStepKey) : null;
          const nextMaSubs = (nextMaStep && postActor) ? _gmDetResolveMultiattackStepActions(postActor, nextMaStep) : [];
          const primarySub = nextMaSubs.length
            ? (nextMaSubs.find(s => s.name.toLowerCase() === String(spec.name || "").trim().toLowerCase()) || nextMaSubs[0])
            : null;
          const missBannerTxt = (spec.name || "Attack") + " missed (0 dmg) · " + postEcon.attacksRemainingInAction + "/" + postEcon.attacksPerAction + " attacks left";
          if (primarySub && nextMaStep) {
            _gmDetSwitchModalToMultiattackSubAction(st, postEnc, primarySub, nextMaStep.key);
            st.lastMissNote = missBannerTxt;
            rerenderModal();
            return;
          }
          _gmDetClearFollowUpState(st);
          st.skipTurnSlotSpend = Boolean(st.readiedRelease);
          st.lastOutcome = null;
          st.activeStep = "";
          st.lastMissNote = missBannerTxt;
          st.useManualAmount = false;
          const resetOut = {};
          for (const cid of st.selectedTargetIds) resetOut[cid] = requiresRollDecision ? null : "full";
          st.perTargetOutcomes = resetOut;
          rerenderModal();
          return;
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        return;
      }
      rerenderModal();
    } else if (res && !res.ok) {
      syncApplyBtnState();
      if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res.reason || "Action slot unavailable.");
      }
    }
  }

  applyBtn.addEventListener("click", () => executeModalCommit());

  // ==================== Post-Commit Outcome & Next-Step Loop ====================
  if (st.lastOutcome && st.lastOutcome.ok) {
    const outEl = renderGmTargetResolutionOutcome(st.lastOutcome, {
      encounterId: liveEnc.id,
      inCastDialog: false,
      onMutate: () => {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        rerenderModal();
      }
    });
    const nextStepItems = [];
    if (actorEcon && actorEcon.canContinueAttackAction && actorEcon.attacksRemainingInAction > 0) {
      const nextAtkNum = actorEcon.attacksUsedInAction + 1;
      const totalAtks = actorEcon.attacksPerAction;
      const postMa = actorEcon.multiattackState?.activeMode ? actorEcon.multiattackState : null;
      const nextMaStep = postMa ? _gmDetFindNextMultiattackStep(postMa.quotas, st.activeMultiattackStepKey) : null;
      const nextMaSubs = (nextMaStep && actorCombatant) ? _gmDetResolveMultiattackStepActions(actorCombatant, nextMaStep) : [];
      const primarySub = nextMaSubs.length
        ? (nextMaSubs.find(s => s.name.toLowerCase() === String(spec.name || "").trim().toLowerCase()) || nextMaSubs[0])
        : null;
      const nextBtnLabel = primarySub
        ? ("Next Attack: " + primarySub.name + " (" + nextAtkNum + " of " + totalAtks + ") →")
        : ("Next Attack (" + nextAtkNum + " of " + totalAtks + ") →");
      const nextAtkBtn = _gmDetEl("button", {
        type: "button",
        id: "gmModalNextAttackBtn",
        className: "gmModalNextStepBtn is-primary",
        "data-gm-modal-next-attack": "true",
        "data-gm-modal-next-step-key": nextMaStep ? nextMaStep.key : null
      }, nextBtnLabel);
      nextAtkBtn.addEventListener("click", () => {
        _gmDetClearFollowUpState(st);
        st.skipTurnSlotSpend = Boolean(st.readiedRelease);
        if (primarySub && nextMaStep) {
          _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, primarySub, nextMaStep.key);
          rerenderModal();
          return;
        }
        st.lastOutcome = null;
        st.activeStep = "";
        st.replaceAttackKey = "";
        st.stagedPreAttackKeys = [];
        st.contestOutcomes = {};
        st.selectedPostRiderKeys = [];
        st.riderSpendAmounts = {};
        st.includeKill = false;
        st.selectedTradeoffKeys = [];
        if (st._seededDefaultOptKeys instanceof Set) st._seededDefaultOptKeys.clear();
        st.selectedDoubleRollKeys = [];
        st.activeDamageGrantKeys = [];
        st.selectedActionUpgradeDamageType = "";
        st.useManualAmount = false;
        st.appliedTriggerIds = [];
        st.skippedTriggerIds = [];
        st.appliedTriggerLog = [];
        st.triggerChoiceIdsByKey = {};
        st.triggerSecondaryIdsByKey = {};
        st.triggerSaveOutcomeByKey = {};
        st.postFollowUpTriggers = [];
        const resetOut = {};
        for (const cid of st.selectedTargetIds) resetOut[cid] = requiresRollDecision ? null : "full";
        st.perTargetOutcomes = resetOut;
        st.perTargetReactionMitigation = {};
        st.rerollRequiredById = {};
        st.step1ModifiersById = {};
        st.step1AcBonusById = {};
        rerenderModal();
      });
      nextStepItems.push(nextAtkBtn);

      // Pass 7.17z.9b: 1-click jump chips for alternate remaining sub-actions/specials/powers in active Multiattack
      if (postMa && actorCombatant) {
        const altSeen = new Set(primarySub ? [primarySub.name.toLowerCase()] : []);
        for (const remQ of postMa.quotas) {
          if (!remQ || remQ.remaining <= 0) continue;
          const remSubs = _gmDetResolveMultiattackStepActions(actorCombatant, remQ);
          for (const sub of remSubs) {
            const k = sub.name.toLowerCase();
            if (altSeen.has(k)) continue;
            altSeen.add(k);
            const altBtn = _gmDetEl("button", {
              type: "button",
              className: "gmModalNextStepBtn gmModalNextAltBtn",
              "data-gm-modal-next-alt": sub.name,
              "data-gm-modal-next-step-key": remQ.key
            }, "Switch to " + sub.name + " →");
            altBtn.addEventListener("click", () => {
              _gmDetSwitchModalToMultiattackSubAction(st, liveEnc, sub, remQ.key);
              rerenderModal();
            });
            nextStepItems.push(altBtn);
            if (altSeen.size >= 5) break;
          }
          if (altSeen.size >= 5) break;
        }
      }
    } else if (actorEcon && actorEcon.actionsRemaining <= 0 && !actorEcon.canContinueAttackAction && (ev?.turnSlot === "attack" || ev?.turnSlot === "action")) {
      nextStepItems.push(_gmDetEl("span", {
        id: "gmModalActionSpentPill",
        className: "gmModalStatusPill is-spent"
      }, "Action spent"));
      if (actorEcon.hasExtraActionFeature && actorEcon.canGrantExtraActionThisTurn && typeof grantGmExtraAction === "function") {
        const surgeBtn = _gmDetEl("button", {
          type: "button",
          id: "gmModalActionSurgeBtn",
          className: "gmModalNextStepBtn is-gold",
          "data-gm-modal-action-surge": "true"
        }, "Action Surge (+1 Action)");
        surgeBtn.addEventListener("click", () => {
          const sRes = grantGmExtraAction(st.actorId);
          if (sRes && sRes.ok) {
            _gmDetClearFollowUpState(st);
            st.skipTurnSlotSpend = Boolean(st.readiedRelease);
            st.lastOutcome = null;
            st.activeStep = "";
            st.replaceAttackKey = "";
            st.stagedPreAttackKeys = [];
            st.contestOutcomes = {};
            st.selectedPostRiderKeys = [];
            st.riderSpendAmounts = {};
            st.includeKill = false;
            st.selectedTradeoffKeys = [];
        if (st._seededDefaultOptKeys instanceof Set) st._seededDefaultOptKeys.clear();
            st.selectedDoubleRollKeys = [];
            st.activeDamageGrantKeys = [];
            st.selectedActionUpgradeDamageType = "";
            st.appliedTriggerIds = [];
            st.skippedTriggerIds = [];
            st.appliedTriggerLog = [];
            st.triggerChoiceIdsByKey = {};
            st.triggerSecondaryIdsByKey = {};
            st.triggerSaveOutcomeByKey = {};
            st.postFollowUpTriggers = [];
            const resetOut = {};
            for (const cid of st.selectedTargetIds) resetOut[cid] = requiresRollDecision ? null : "full";
            st.perTargetOutcomes = resetOut;
            st.perTargetReactionMitigation = {};
            st.rerollRequiredById = {};
            st.step1ModifiersById = {};
            st.step1AcBonusById = {};
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            rerenderModal();
            if (typeof _syncHostTopBarAndFeedback === "function") {
              _syncHostTopBarAndFeedback((actorCombatant?.name || "Combatant") + ": Action Surge (+1 Action).");
            }
          }
        });
        nextStepItems.push(surgeBtn);
      }
    }

    if (st.squadId && typeof findNextReadyGmSquadMember === "function") {
      const nextReady = findNextReadyGmSquadMember(liveEnc, st.squadId, st.actorId);
      if (nextReady) {
        const nextBtn = _gmDetEl("button", {
          type: "button",
          id: "gmSquadNextMemberBtn",
          className: "gmSquadNextMemberBtn",
          "data-gm-squad-next-member": nextReady.id
        }, "Next member (#" + nextReady.memberNumber + ") →");
        nextBtn.addEventListener("click", () => {
          _gmDetClearFollowUpState(st);
          st.skipTurnSlotSpend = Boolean(st.readiedRelease);
          st.actorId = nextReady.id;
          st.lastOutcome = null;
          st.activeStep = "";
          st.replaceAttackKey = "";
          st.stagedPreAttackKeys = [];
          st.contestOutcomes = {};
          st.selectedPostRiderKeys = [];
          st.riderSpendAmounts = {};
          st.includeKill = false;
          st.selectedTradeoffKeys = [];
        if (st._seededDefaultOptKeys instanceof Set) st._seededDefaultOptKeys.clear();
          st.selectedDoubleRollKeys = [];
          st.activeDamageGrantKeys = [];
          st.selectedActionUpgradeDamageType = "";
          st.appliedTriggerIds = [];
          st.skippedTriggerIds = [];
          st.appliedTriggerLog = [];
          st.triggerChoiceIdsByKey = {};
          st.triggerSecondaryIdsByKey = {};
          st.triggerSaveOutcomeByKey = {};
          st.postFollowUpTriggers = [];
          const resetOut = {};
          for (const cid of st.selectedTargetIds) resetOut[cid] = requiresRollDecision ? null : "full";
          st.perTargetOutcomes = resetOut;
          st.perTargetReactionMitigation = {};
          st.rerollRequiredById = {};
          st.step1ModifiersById = {};
          st.step1AcBonusById = {};
          _gmDetailUi.activeSquadMemberBySquadId[st.squadId] = nextReady.id;
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          rerenderModal();
        });
        nextStepItems.push(nextBtn);
      }
    }

    const postTriggers = _gmDetCollectPostApplyTriggers(liveEnc, st.lastOutcome, st);
    const postDamageTypes = [];
    const pushPostDmgType = (dt) => {
      const clean = String(dt || "").trim().toLowerCase();
      if (clean && !postDamageTypes.includes(clean)) postDamageTypes.push(clean);
    };
    if (Array.isArray(st.lastOutcome?.damageTypes)) {
      for (const dt of st.lastOutcome.damageTypes) pushPostDmgType(dt);
    }
    pushPostDmgType(st.lastOutcome?.damageType);
    pushPostDmgType(st?.manualDamageTypeOverride);
    pushPostDmgType(st?.damageType);
    for (const tr of (Array.isArray(st.lastOutcome?.targetResults) ? st.lastOutcome.targetResults : [])) {
      pushPostDmgType(tr?.damage?.damageType);
      pushPostDmgType(tr?.damage?.mitigation?.damageType);
    }
    const postTrigEl = _gmDetRenderModalTriggerStrip(
      postTriggers,
      st,
      liveEnc,
      "post-apply",
      rerenderModal,
      null,
      { heading: "Post-Apply Triggered Free Actions", showActorBadge: true, damageTypes: postDamageTypes }
    );

    const postChildren = [];
    if (outEl) postChildren.push(outEl);
    const postCommitAmmoEl = appendGmPersistentAmmoSummary(flow, true);
    if (postCommitAmmoEl) postChildren.push(postCommitAmmoEl);
    if (postTrigEl) postChildren.push(postTrigEl);
    if (nextStepItems.length) {
      postChildren.push(_gmDetEl("div", {
        id: "gmModalNextStepBar",
        className: "gmModalNextStepBar"
      }, nextStepItems));
    }
    bodySections.push(_gmDetEl("section", {
      id: "gmModalPostCommitSection",
      className: "gmModalPostCommitSection"
    }, postChildren));
  }

  const doneBtn = _gmDetEl("button", {
    type: "button",
    id: "gmModalDoneBtn",
    className: "gmTargetCloseBtn"
  }, st.lastOutcome ? "Done" : "Cancel");
  doneBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  if (gmQuickRegripBar && flow.activeStep !== "outcome") {
    bodySections.unshift(gmQuickRegripBar);
  }
  const resolveStepCtaLabel = flow.breadcrumbs.find(b => b && b.id === "resolve")?.label || "Damage & Commit";
  const _mapGmStepToPipeFooter = (id) => (id === "roll" ? "outcome" : (id === "resolve" ? "result" : id));
  const _mapPipeStepToGmFooter = (id) => (id === "outcome" ? "roll" : (id === "result" ? "resolve" : id));
  const _resolveNextGmStep = (curGmStep, fallbackStep) => {
    if (flow.activePipeline && typeof resolveDynamicAttackNextStep === "function") {
      const nextPipe = resolveDynamicAttackNextStep(flow.activePipeline, _mapGmStepToPipeFooter(curGmStep));
      if (nextPipe && nextPipe !== "done") return _mapPipeStepToGmFooter(nextPipe);
    }
    return fallbackStep;
  };
  let primaryFooterBtn = applyBtn;
  const footerPendingContests = Array.isArray(spec?.pendingContests) ? spec.pendingContests.length : (Array.isArray(flow?.pendingContests) ? flow.pendingContests.length : 0);
  if (flow.activeStep === "preAttackContest") {
    const contestedList = Array.isArray(flow.activePipeline?.contestedPreAttackRiders)
      ? flow.activePipeline.contestedPreAttackRiders
      : [];
    const stagedPreSet = new Set(Array.isArray(st.stagedPreAttackKeys) ? st.stagedPreAttackKeys : []);
    const stagedContested = contestedList.filter(cr => {
      const k = String(cr?.canonicalKey || cr?.id || cr?.name || "").trim();
      return Boolean(k && stagedPreSet.has(k));
    });
    const allContestsResolved = stagedContested.every(cr => {
      const k = String(cr?.canonicalKey || cr?.id || cr?.name || "").trim();
      return Boolean(k && st.contestOutcomes && st.contestOutcomes[k]);
    });
    const nextStep = _resolveNextGmStep("preAttackContest", "prepare");
    const nextTitle = flow.breadcrumbs.find(b => b && b.id === nextStep)?.label || "Next";
    const contPreBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalContinueBtn",
      className: "gmTargetApplyBtn",
      disabled: !allContestsResolved,
      "data-gm-modal-continue": nextStep
    }, "Continue to " + nextTitle + " \u2192");
    contPreBtn.addEventListener("click", () => {
      if (contPreBtn.disabled) return;
      const alreadyCommitted = new Set(Array.isArray(st.committedPreContestKeys) ? st.committedPreContestKeys : []);
      const toSpend = stagedContested.filter(cr => {
        const k = String(cr?.canonicalKey || cr?.id || cr?.name || "").trim();
        return Boolean(k && !alreadyCommitted.has(k) && cr.cost && (cr.cost.pool || cr.cost.pointPool || cr.cost.resourceId || cr.action?.linkedRes?.id));
      });
      if (toSpend.length > 0 && typeof transactGmEncounter === "function" && typeof setGmCombatantResourceValuePure === "function") {
        const spentKeys = [];
        transactGmEncounter((actorCombatant?.name || "Combatant") + ": Pre-attack contest", draft => {
          const curDraft = draft;
          for (const cr of toSpend) {
            const k = String(cr?.canonicalKey || cr?.id || cr?.name || "").trim();
            const cost = cr.cost || {};
            const pool = String(cost.pointPool || cost.pool || "").trim();
            const amt = Math.max(1, Math.trunc(Number(cost.amount) || 1));
            const resId = String(cost.resourceId || cr.action?.linkedRes?.id || "").trim();
            const targetPoolId = pool === "force" ? "forcePoints"
              : (pool === "tech" ? "techPoints"
              : (pool === "focus" ? "focus"
              : (pool === "superiority" ? "superiority"
              : (resId || ""))));
            if (!targetPoolId) continue;
            const liveActor = (Array.isArray(curDraft?.combatants) ? curDraft.combatants : []).find(c => c && c.id === st.actorId);
            if (!liveActor || typeof resolveGmCombatantResources !== "function") continue;
            const resolved = resolveGmCombatantResources(liveActor);
            const foundPool = resolved?.pools?.find(p => p && p.id === targetPoolId) || null;
            if (foundPool) {
              const nextVal = Math.max(0, foundPool.value - amt);
              const setRes = setGmCombatantResourceValuePure(curDraft, liveActor.id, targetPoolId, nextVal, { _inPlace: true });
              if (setRes && setRes.ok) spentKeys.push(k);
            }
          }
        }, { encounterId: liveEnc?.id });
        if (spentKeys.length > 0) {
          if (!Array.isArray(st.stepTxLedger)) st.stepTxLedger = [];
          st.stepTxLedger.push({ stepId: "preAttackContest", riderKeys: spentKeys });
          if (!Array.isArray(st.committedPreContestKeys)) st.committedPreContestKeys = [];
          for (const k of spentKeys) {
            if (!st.committedPreContestKeys.includes(k)) st.committedPreContestKeys.push(k);
          }
        }
      }
      st.activeStep = nextStep;
      rerenderModal();
    });
    footerHint.textContent = "";
    footerHint.hidden = true;
    primaryFooterBtn = contPreBtn;
  } else if (flow.activeStep === "prepare") {
    const nextStep = _resolveNextGmStep("prepare", flow.skipRollStep ? "resolve" : "roll");
    const nextLabel = nextStep === "resolve"
      ? ("Continue to " + resolveStepCtaLabel + " \u2192")
      : ("Continue to " + (flow.breadcrumbs.find(b => b && b.id === nextStep)?.label || "Roll & Reactions") + " \u2192");
    const canContinuePrepare = !gmIsHeld1H && footerPendingContests === 0 && st.selectedTargetIds.length > 0 && !showMaBranchPicker && flow.resourceBlockers.length === 0;
    const contBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalContinueBtn",
      className: "gmTargetApplyBtn",
      disabled: !canContinuePrepare,
      "data-gm-modal-continue": nextStep,
      "data-gm-contest-blocked": footerPendingContests > 0 ? "true" : null
    }, nextLabel);
    contBtn.addEventListener("click", () => {
      if (contBtn.disabled) return;
      st.activeStep = nextStep;
      rerenderModal();
    });
    if (!canContinuePrepare) {
      if (gmIsHeld1H) {
        contBtn.setAttribute("aria-label", nextLabel + " \u2014 Held in 1 hand \u2014 regrip with 2 hands to attack");
        footerHint.textContent = "";
        footerHint.hidden = true;
      } else if (footerPendingContests > 0) {
        footerHint.textContent = "Choose Succeeded or Failed for contested check";
        footerHint.hidden = false;
      } else {
        footerHint.textContent = showMaBranchPicker
          ? "Choose a Multiattack branch first"
          : (flow.resourceBlockers.length > 0
            ? flow.resourceBlockers[0].message
            : "Select at least 1 target to continue");
        footerHint.hidden = false;
      }
    } else {
      footerHint.textContent = "";
      footerHint.hidden = true;
    }
    primaryFooterBtn = contBtn;
  } else if (flow.activeStep === "roll" && !flow.skipResolveStep) {
    const nextStep = _resolveNextGmStep("roll", "resolve");
    const nextTitle = flow.breadcrumbs.find(b => b && b.id === nextStep)?.label || resolveStepCtaLabel;
    const canContinueRoll = !gmIsHeld1H && footerPendingContests === 0 && Boolean(ev && ev.allOutcomesSelected && (ev.anyTargetAffected || flow.hasOnMissRiders)) && !(st.counterCastOutcome && st.counterCastOutcome.ok);
    const contRollBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalContinueBtn",
      className: "gmTargetApplyBtn",
      disabled: !canContinueRoll,
      "data-gm-modal-continue": nextStep,
      "data-gm-contest-blocked": footerPendingContests > 0 ? "true" : null
    }, "Continue to " + nextTitle + " \u2192");
    contRollBtn.addEventListener("click", () => {
      if (contRollBtn.disabled) return;
      st.activeStep = nextStep;
      rerenderModal();
    });
    if (!canContinueRoll) {
      if (gmIsHeld1H) {
        contRollBtn.setAttribute("aria-label", "Continue to " + nextTitle + " \u2014 Held in 1 hand \u2014 regrip with 2 hands to attack");
        footerHint.textContent = "";
        footerHint.hidden = true;
      } else if (footerPendingContests > 0) {
        footerHint.textContent = "Choose Succeeded or Failed for contested check";
        footerHint.hidden = false;
      } else {
        footerHint.textContent = (st.counterCastOutcome && st.counterCastOutcome.ok)
          ? "Power was countered and aborted"
          : "Choose an outcome for each target";
        footerHint.hidden = false;
      }
    } else {
      footerHint.textContent = "";
      footerHint.hidden = true;
    }
    primaryFooterBtn = contRollBtn;
  } else if (flow.activeStep === "postHitDamage") {
    const nextStep = _resolveNextGmStep("postHitDamage", "resolve");
    const nextTitle = flow.breadcrumbs.find(b => b && b.id === nextStep)?.label || resolveStepCtaLabel;
    const contPostBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalContinueBtn",
      className: "gmTargetApplyBtn",
      "data-gm-modal-continue": nextStep
    }, "Continue to " + nextTitle + " \u2192");
    contPostBtn.addEventListener("click", () => {
      st.activeStep = nextStep;
      rerenderModal();
    });
    footerHint.textContent = "";
    footerHint.hidden = true;
    primaryFooterBtn = contPostBtn;
  } else if (flow.activeStep === "riderSaves") {
    const saveItems = Array.isArray(flow.riderSaveItems) ? flow.riderSaveItems : [];
    const allSavesResolved = saveItems.every(item => {
      const k = String(item?.key || item?.sourceName || "").trim();
      return Boolean(k && st.riderSaveOutcomes && st.riderSaveOutcomes[k]);
    });
    const nextStep = _resolveNextGmStep("riderSaves", "resolve");
    const nextTitle = flow.breadcrumbs.find(b => b && b.id === nextStep)?.label || resolveStepCtaLabel;
    const contSavesBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalContinueBtn",
      className: "gmTargetApplyBtn",
      disabled: !allSavesResolved,
      "data-gm-modal-continue": nextStep
    }, "Continue to " + nextTitle + " \u2192");
    contSavesBtn.addEventListener("click", () => {
      if (contSavesBtn.disabled) return;
      st.activeStep = nextStep;
      rerenderModal();
    });
    footerHint.textContent = "";
    footerHint.hidden = true;
    primaryFooterBtn = contSavesBtn;
  } else if (flow.activeStep === "outcome") {
    footerHint.textContent = "";
    footerHint.hidden = true;
    primaryFooterBtn = null;
  } else if (gmIsHeld1H) {
    applyBtn.disabled = true;
    applyBtn.setAttribute("aria-label", (applyBtn.textContent || "Apply") + " — Held in 1 hand — regrip with 2 hands to attack");
    footerHint.textContent = "";
    footerHint.hidden = true;
  } else if (flow.resourceBlockers.length > 0) {
    applyBtn.disabled = true;
    footerHint.textContent = flow.resourceBlockers[0].message;
    footerHint.hidden = false;
  }

  const footer = _gmDetEl("footer", { className: "dialogFooter" }, [
    doneBtn,
    footerHint,
    primaryFooterBtn
  ]);

  const body = _gmDetEl("div", { className: "dialogBody gmActionModalBody" }, bodySections);
  dlg.replaceChildren(...[header, breadcrumbsBar, body, footer].filter(Boolean));

  if (!dlg.open && typeof dlg.showModal === "function") {
    try { dlg.showModal(); } catch {}
  }
  return dlg;
}

function createGmCastTargetController(config = {}) {
  const adapter = config.adapter || null;
  const power = config.power || null;
  const stats = config.stats || null;
  const casting = config.casting || null;
  const castLevel = Number(config.castLevel) || 0;
  if (!adapter || !adapter.combatantId || typeof getActiveGmEncounter !== "function") return null;

  const enc = (adapter.encounterId && typeof getGmEncounterById === "function")
    ? getGmEncounterById(adapter.encounterId)
    : getActiveGmEncounter();
  if (!enc) return null;

  const actorCombatant = Array.isArray(enc.combatants) ? enc.combatants.find(c => c && c.id === adapter.combatantId) : null;
  const actorEvalCtx = (actorCombatant && typeof buildGmActorEvalContext === "function") ? buildGmActorEvalContext(actorCombatant, enc) : null;
  const spec = buildGmPowerTargetSpec(power, stats, casting, castLevel, actorEvalCtx ? { profile: actorEvalCtx.profile, session: actorEvalCtx.session } : {});
  const initialPolicy = typeof resolveGmCastUiPolicy === "function"
    ? resolveGmCastUiPolicy(power, spec)
    : null;
  if (initialPolicy && initialPolicy.surface === "omit") return null;

  const powerActionInput = {
    kind: "power",
    name: power?.name || spec.name,
    power,
    stats,
    casting,
    castLevel
  };
  const state = _gmDetCreateTargetPickerState(enc, adapter.combatantId, spec, {
    actionKey: "cast:" + (power?.name || "power"),
    actionInput: powerActionInput,
    forCastDialog: true,
    uiPolicy: initialPolicy
  });

  const host = _gmDetEl("section", {
    id: "castGmTargetPanel",
    className: "castPreControl gmCastTargetPanel",
    "aria-label": "Encounter target selection for power cast",
    "data-gm-cast-surface": initialPolicy ? initialPolicy.surface : "targeted"
  });

  const rerender = () => {
    const liveEnc = (adapter.encounterId && typeof getGmEncounterById === "function")
      ? getGmEncounterById(adapter.encounterId)
      : getActiveGmEncounter();
    if (!liveEnc) return;
    const livePolicy = typeof resolveGmCastUiPolicy === "function"
      ? resolveGmCastUiPolicy(power, state.actionSpec, { manualModeOverride: state.manualModeOverride })
      : initialPolicy;
    const surface = livePolicy ? livePolicy.surface : "targeted";
    host.dataset.gmCastSurface = surface;
    const headTitle = surface === "selfAmount"
      ? "Self Healing & Temp HP"
      : (surface === "friendlyTargets" ? "Friendly Targets" : "Encounter Targets & Guided Resolution");
    host.replaceChildren();
    host.appendChild(_gmDetEl("div", { className: "gmCastTargetHead" }, [
      _gmDetEl("strong", { className: "gmCastTargetTitle" }, headTitle),
      _gmDetEl("span", { className: "gmHeaderMeta" }, "Applies atomically on Cast (1 Undo)")
    ]));
    let widgetRef = null;
    widgetRef = _gmRenderTargetPickerWidget(state, liveEnc, {
      onRefresh: () => {
        if (typeof config.onCastLevelChange === "function" && Number.isFinite(Number(state.castLevel))) {
          config.onCastLevelChange(Math.max(0, Math.trunc(Number(state.castLevel))));
        }
        rerender();
      },
      onPreviewOnly: () => {
        if (widgetRef && typeof widgetRef.refreshPreviews === "function") widgetRef.refreshPreviews();
      }
    });
    host.appendChild(widgetRef.root);
  };

  rerender();

  let lastSaveResolutionMeta = null;
  return {
    el: host,
    state,
    policy: initialPolicy,
    getLastSaveResolutionMeta() {
      return lastSaveResolutionMeta;
    },
    setCastLevel(nextLevel) {
      const lvl = Math.max(0, Math.trunc(Number(nextLevel) || 0));
      if (state.castLevel === lvl) return;
      state.castLevel = lvl;
      if (Array.isArray(state.selectedChoiceIds)) {
        state.selectedChoiceIds = state.selectedChoiceIds.filter(id => !/^upcast:/.test(id));
        state.selectedChoiceIds.push("upcast:" + lvl);
      }
      if (!state.useManualAmount) state.useManualAmount = false;
      rerender();
    },
    buildCastResolutionPayload(selectedCastLevel, castOpts = {}) {
      const liveEnc = (adapter.encounterId && typeof getGmEncounterById === "function")
        ? getGmEncounterById(adapter.encounterId)
        : getActiveGmEncounter();
      const targetIds = (initialPolicy && initialPolicy.surface === "selfAmount" && adapter.combatantId)
        ? [String(adapter.combatantId)]
        : (Array.isArray(state.selectedTargetIds) ? state.selectedTargetIds.slice() : []);
      if (Number.isFinite(Number(selectedCastLevel))) {
        const lvl = Math.max(0, Math.trunc(Number(selectedCastLevel)));
        state.castLevel = lvl;
        if (Array.isArray(state.selectedChoiceIds)) {
          state.selectedChoiceIds = state.selectedChoiceIds.filter(id => !/^upcast:/.test(id));
          state.selectedChoiceIds.push("upcast:" + lvl);
        }
      }
      const actionSpec = _gmBuildActionSpecFromState(state, liveEnc);
      actionSpec.name = power?.name || actionSpec.name;
      if (power?.castingPeriod && !actionSpec.castingPeriod) {
        actionSpec.castingPeriod = power.castingPeriod;
      }
      const liveGuidedPayload = liveEnc ? _gmDetBuildGuidedModel(state, liveEnc) : null;
      const liveWapSpec = liveGuidedPayload?.spec || state.actionSpec || {};
      const isWapCast = Boolean(liveWapSpec.isWeaponAttackPower);
      const outcomeMap = actionSpec.perTargetOutcomes && typeof actionSpec.perTargetOutcomes === "object"
        ? actionSpec.perTargetOutcomes
        : {};
      const hittingTargetIds = isWapCast
        ? targetIds.filter(cid => {
            const o = String(outcomeMap[cid] || "hit").trim().toLowerCase();
            return o !== "miss" && o !== "none";
          })
        : targetIds.slice();
      const allMissedWap = isWapCast && targetIds.length > 0 && hittingTargetIds.length === 0;

      // Attach linked cross-actor effect tracking when casting an ongoing/concentration power onto targets
      // For hit-gated weapon_attack powers, suppress ongoing/linked effects on targets that missed
      if (hittingTargetIds.length && (castOpts.concentration || (castOpts.trackEffect && power?.ongoing))) {
        actionSpec.effect = {
          name: power.name,
          concentration: Boolean(castOpts.concentration),
          targetCombatantIds: hittingTargetIds.slice(),
          includeCaster: false
        };
      }
      if (allMissedWap && liveWapSpec.hitGated && liveWapSpec.onMiss === "none") {
        actionSpec.actorSpend = Object.assign({}, actionSpec.actorSpend || {}, {
          suppressCasterOngoingOnMiss: true,
          suppressCasterEffectName: String(power?.name || actionSpec.name || "").trim()
        });
      }
      // Atomic weapon ammunition / thrown / poison deduction for weapon_attack powers (1 GM Undo)
      if (isWapCast && state.spendWeaponAmmo !== false && liveWapSpec.itemId) {
        const livePlan = liveWapSpec.resourcePlan || null;
        const effectiveLoadedAmmo = livePlan
          ? Math.max(0, Number(livePlan.loadedAmmoSpend) || 0)
          : Math.max(0, Number(liveWapSpec.weaponAmmoCost) || 0);
        const spendObj = Object.assign({}, actionSpec.actorSpend || {});
        if (effectiveLoadedAmmo > 0) {
          spendObj.weaponAmmoSpend = {
            itemId: liveWapSpec.itemId,
            modalModeName: liveWapSpec.modalModeName || "",
            reloadCap: livePlan?.reloadCap || 0,
            amount: effectiveLoadedAmmo
          };
        }
        if (livePlan && Number(livePlan.inventoryAmmoSpend) > 0 && livePlan.perShotAmmoName) {
          spendObj.inventoryAmmoSpend = {
            ammoName: livePlan.perShotAmmoName,
            amount: Number(livePlan.inventoryAmmoSpend)
          };
        }
        if (livePlan && Number(livePlan.thrownWeaponSpend) > 0) {
          spendObj.thrownWeaponSpend = {
            itemId: liveWapSpec.itemId,
            amount: Number(livePlan.thrownWeaponSpend)
          };
        }
        if (livePlan && Number(livePlan.poisonShotSpend) > 0) {
          spendObj.poisonShotSpend = {
            itemId: liveWapSpec.itemId,
            amount: Number(livePlan.poisonShotSpend)
          };
        }
        actionSpec.actorSpend = spendObj;
      }
      const castDrSelKeys = Array.isArray(state.selectedDamageRiderKeys) ? state.selectedDamageRiderKeys.slice() : [];
      if (castDrSelKeys.length > 0 && liveEnc && typeof applyDamageRiderSpendPure === "function") {
        const castEvCommit = _gmDetEvaluateModalState(state, liveEnc);
        const castDrList = Array.isArray(castEvCommit?._drResolvedForTriggers?.eligible)
          ? castEvCommit._drResolvedForTriggers.eligible
          : [];
        const drMap = new Map();
        for (const dr of castDrList) {
          if (!dr) continue;
          const rk = String(dr.canonicalKey || dr.id || dr.name || "").trim();
          if (rk) drMap.set(rk, dr);
        }
        const drItemsCast = castDrSelKeys.map(rk => {
          const dr = drMap.get(String(rk || "").trim());
          if (!dr) return null;
          const o = (state.damageRiderOptionsByKey && state.damageRiderOptionsByKey[rk]) || {};
          return { rider: dr, pointsSpent: Math.max(1, Math.trunc(Number(o.pointsSpent) || Number(dr.cost?.amount) || 1)) };
        }).filter(Boolean);
        if (drItemsCast.length > 0) {
          const spendObj = Object.assign({}, actionSpec.actorSpend || {});
          const prevMut = typeof spendObj.castMutator === "function" ? spendObj.castMutator : null;
          spendObj.castMutator = (actorSess, castProfile) => {
            let mut = prevMut ? Boolean(prevMut(actorSess, castProfile)) : false;
            for (const item of drItemsCast) {
              const res = applyDamageRiderSpendPure(castProfile, actorSess, item.rider, {
                mutateInPlace: true,
                pointsSpent: item.pointsSpent
              });
              if (res && res.ok) mut = true;
            }
            return mut;
          };
          actionSpec.actorSpend = spendObj;
        }
      }
      lastSaveResolutionMeta = _gmBuildSaveResolutionMeta(state, liveEnc, actionSpec, liveGuidedPayload, actionSpec.actorSpend || null);
      return {
        targetIds,
        actionSpec,
        castLevel: selectedCastLevel
      };
    },
    getBlockedReason() {
      const liveEnc = getActiveGmEncounter();
      const liveGuided = liveEnc ? _gmDetBuildGuidedModel(state, liveEnc) : null;
      const liveSpec = liveGuided?.spec || state.actionSpec || {};
      if (liveSpec.isWeaponAttackPower && liveSpec.noEligibleWeapon) {
        return "No eligible " + (liveSpec.weaponAttackMode || "") + " weapon equipped or available for this power.";
      }
      return "";
    }
  };
}


/* ==========================================================================
   Pass 7.20f — Pure Context-Filtered Step 1 Tactical Toggle Resolver
   ========================================================================== */

function resolveGmStep1TacticalToggleDefs(opts = {}) {
  const isMelee = Boolean(opts.isMelee);
  const isRanged = opts.isRanged !== undefined ? Boolean(opts.isRanged) : !isMelee;
  const isPureMelee = isMelee && !isRanged;
  const isPower = Boolean(opts.isPower);
  const attackerIsProne = Boolean(opts.attackerIsProne);
  const ignorePowerCover = Boolean(opts.ignorePowerCover);
  const flankingEnabled = Boolean(opts.flankingEnabled);
  const nonLethalEligible = Boolean(opts.nonLethalEligible);
  const targets = Array.isArray(opts.targets) ? opts.targets : [];

  const targetHasCloseRangeCond = targets.some(t => {
    if (!t) return false;
    const liveConds = typeof getCombatantLiveConditions === "function"
      ? getCombatantLiveConditions(t)
      : [];
    const conds = liveConds.length ? liveConds : (Array.isArray(t.conditions) ? t.conditions : []);
    return conds.some(c => {
      const n = String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase();
      return n === "prone" || n === "paralyzed" || n === "unconscious";
    });
  });

  const defs = [];
  // ≤ 5 ft: always relevant on melee (Reach / Prone / Paralyzed), and on ranged ONLY when relevant (e.g. Prone/Paralyzed/Unconscious target or already active)
  if (isMelee || targetHasCloseRangeCond || Boolean(opts.within5ftActive)) {
    defs.push({ key: "within5ft", label: "≤ 5 ft" });
  }
  if (!isPureMelee && (attackerIsProne || (ignorePowerCover && isPower))) {
    defs.push({ key: "within30ft", label: "≤ 30 ft" });
  }
  if (!isPureMelee) {
    defs.push(
      { key: "longRange", label: "Long Range (Disadv)" },
      { key: "rangedInMelee", label: "Hostile in 5 ft (Disadv)" }
    );
  }
  if (flankingEnabled && isMelee) {
    defs.push({ key: "flanking", label: "Flanking (Adv)" });
  }
  if (nonLethalEligible) {
    defs.push({ key: "nonLethal", label: "Non-Lethal" });
  }
  return defs;
}

/* ==========================================================================
   Pass 7.17z.3 — Standard SW5e Combat Actions Bar & Modal Contest/Target UI
   ========================================================================== */

function _createGmStandardActionExecuteContext(combatantIdOrGetter, encounter, opts = {}) {
  const resolveActorAndEnc = () => {
    const liveEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || encounter || null;
    const cid = typeof combatantIdOrGetter === "function" ? combatantIdOrGetter() : combatantIdOrGetter;
    const actor = liveEnc && cid && Array.isArray(liveEnc.combatants)
      ? (liveEnc.combatants.find(c => c && c.id === cid) || null)
      : null;
    return { actor, enc: liveEnc };
  };
  return {
    isGmMode: true,
    isSquad: Boolean(opts.isSquad),
    squadId: opts.squadId || null,
    getActorName() {
      const { actor } = resolveActorAndEnc();
      return actor ? String(actor.name || "") : "";
    },
    getResolvedTurnEconomy() {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || typeof resolveGmTurnActionEconomy !== "function") return null;
      const evalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, enc) : null;
      return resolveGmTurnActionEconomy(actor, evalCtx, { encounter: enc });
    },
    commitReadyAction(spec) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof setGmReadiedAction !== "function") return null;
      const res = setGmReadiedAction(actor.id, spec, { encounterId: enc.id });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " readied " + (spec?.actionName || "an action") + ".");
        }
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
      return res;
    },
    grantHelpAdvantage(helpOpts = {}) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof grantGmHelpAdvantage !== "function") return null;
      const res = grantGmHelpAdvantage(actor.id, Object.assign({ encounterId: enc.id }, helpOpts));
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          const kindLbl = res.kind === "abilityCheck" ? "ability check" : "attack roll";
          _syncHostTopBarAndFeedback(actor.name + " took the Help action (" + res.zoneSpent + " — next " + kindLbl + " has advantage).");
        }
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
      return res;
    },
    executeAttackForgo(afOpts = {}) {
      const { actor } = resolveActorAndEnc();
      if (!actor || typeof spendGmTurnSlot !== "function") return { ok: false };
      const res = spendGmTurnSlot(actor.id, "attackForgo", {
        attackForgo: afOpts.attackForgo || null,
        count: afOpts.count || 1,
        movePerAttackFeet: afOpts.movePerAttackFeet,
        noOpportunityAttacks: Boolean(afOpts.noOpportunityAttacks),
        useBonusUpgrade: Boolean(afOpts.useBonusUpgrade)
      });
      if (res && res.ok) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          const gain = res.gainedFeet || afOpts.movePerAttackFeet || 10;
          const label = String(afOpts.title || "Attack Sacrifice");
          const modeTag = afOpts.useBonusUpgrade ? "Bonus" : ("−" + (res.forgoneCount || 1) + " Atk");
          _syncHostTopBarAndFeedback(actor.name + ": " + label + " (" + modeTag + " · +" + gain + " ft" + (res.noOpportunityAttacks ? " · No opportunity attacks" : "") + ").");
        }
      }
      return res;
    },
    getActions(zone = "action") {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof resolveGmStandardActionsCatalog !== "function") return [];
      const all = resolveGmStandardActionsCatalog(actor, enc) || [];
      if (zone === "bonus") {
        const bonusGate = typeof canGmUseActionZone === "function"
          ? canGmUseActionZone(actor, "bonus", { encounter: enc })
          : { allowed: true, tooltip: "" };
        return all
          .filter(a => Array.isArray(a.zones) && a.zones.includes("bonus"))
          .map(a => {
            const blocked = !bonusGate.allowed || Boolean(a.suppressed);
            const tooltip = a.suppressed
              ? (a.suppressedReason || a.tooltip || "Unavailable")
              : (!bonusGate.allowed ? (bonusGate.tooltip || "Bonus action unavailable") : "");
            return Object.assign({}, a, {
              effectiveZone: "bonus",
              allowed: !blocked,
              tooltip
            });
          });
      }
      const list = all.slice();
      if (!list.some(a => a && a.id === "ready")) {
        const readyGate = typeof canGmUseActionZone === "function"
          ? canGmUseActionZone(actor, "action", { encounter: enc })
          : { allowed: true, tooltip: "" };
        list.push({
          id: "ready",
          name: "Ready",
          ruleName: "Ready",
          baseZone: "action",
          effectiveZone: "action",
          zones: ["action"],
          modalKind: "ready",
          active: Boolean(actor.readiedAction),
          activeLabel: actor.readiedAction ? "Readied" : "",
          allowed: Boolean(readyGate.allowed),
          tooltip: readyGate.allowed ? "" : (readyGate.tooltip || readyGate.reason || "Action unavailable")
        });
      }
      return list;
    },
    isProne() {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor) return false;
      if (typeof resolveGmCombatantMovement === "function") {
        return Boolean(resolveGmCombatantMovement(actor, null, { encounter: enc }).prone);
      }
      return (Array.isArray(actor.conditions) ? actor.conditions : []).some(c => String(typeof c === "string" ? c : (c?.name || "")).trim().toLowerCase() === "prone");
    },
    executeAction(actionId, execOpts = {}) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc) return null;
      if (actionId === "drop-prone" && typeof dropProneGmCombatant === "function") {
        const res = dropProneGmCombatant(actor.id, { encounterId: enc.id });
        if (res && res.ok && res.changed) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(actor.name + " dropped Prone (0 ft).");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
        return res;
      }
      const requestedZone = (execOpts.zone === "bonus" || execOpts.zone === "reaction" || execOpts.zone === "special") ? execOpts.zone : null;
      const extraLegCost = Math.max(0, Number(execOpts.legendaryCost) || 0);
      const callOpts = {
        encounterId: enc.id,
        ...(requestedZone ? { zone: requestedZone } : {}),
        ...(extraLegCost > 0 ? { extraLegendarySpend: { actorId: actor.id, cost: extraLegCost } } : {})
      };
      if (actionId === "dodge" && typeof performGmStandardDodge === "function") {
        const res = performGmStandardDodge(actor.id, callOpts);
        if (res && res.ok) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(actor.name + " took the Dodge action (" + res.zoneSpent + ").");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
        return res;
      }
      if (actionId === "dash" && typeof performGmStandardDash === "function") {
        const res = performGmStandardDash(actor.id, callOpts);
        if (res && res.ok) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            const liveAfter = (res.encounter || (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null))?.combatants?.find(c => c && c.id === actor.id);
            const dashMult = 1 + Math.max(1, Number(res.dashCount ?? res.dashCountThisTurn ?? liveAfter?.dashCountThisTurn ?? liveAfter?.turnEconomy?.dashCount) || 1);
            _syncHostTopBarAndFeedback(actor.name + " took the Dash action (" + res.zoneSpent + " — " + dashMult + "× movement).");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
        return res;
      }
      if (actionId === "disengage" && typeof performGmStandardDisengage === "function") {
        const res = performGmStandardDisengage(actor.id, callOpts);
        if (res && res.ok) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(actor.name + " took the Disengage action (" + res.zoneSpent + ").");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
        return res;
      }
      if (actionId === "ready") {
        if (typeof setGmReadiedAction !== "function") return null;
        const activeEnc = enc;
        const loadReadyDeps = () => {
          const p1 = ensurePlaySurfaceLoaded();
          const p2 = (typeof SW5E_POWERS === "undefined" && activeEnc && typeof ensureEncounterCatalogs === "function")
            ? ensureEncounterCatalogs(activeEnc)
            : Promise.resolve();
          return Promise.all([p1, p2]).then(() => {
            if (typeof SW5E_POWERS === "undefined") {
              return ensureLazyCatalogs(["powers"]);
            }
          });
        };
        loadReadyDeps().then(() => {
          const freshEnc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || activeEnc;
          const liveCmb = (Array.isArray(freshEnc?.combatants) ? freshEnc.combatants : []).find(c => c && c.id === actor.id) || actor;
          const evalCtx = liveCmb && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(liveCmb, freshEnc) : null;
          const profile = evalCtx?.profile || null;
          const session = evalCtx?.session || null;
          if (!profile || !session) return;
          openReadyActionDialog({
            profile,
            session,
            turnEconomy: liveCmb?.turnEconomy || null,
            trigger: execOpts.trigger || null,
            onCommit(spec) {
              const res = setGmReadiedAction(actor.id, spec, { encounterId: freshEnc?.id || null });
              if (res && res.ok) {
                if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
                else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
                if (typeof _syncHostTopBarAndFeedback === "function") {
                  const ra = res.readiedAction || spec || {};
                  const bits = [];
                  if (Number(res.pointsSpent) > 0) {
                    bits.push("−" + res.pointsSpent + " " + (res.poolType === "tech" ? "Tech" : "Force") + " pt" + (res.pointsSpent === 1 ? "" : "s"));
                  }
                  if (res.brokenPriorConcentration?.previous) {
                    bits.push("ended concentration on " + res.brokenPriorConcentration.previous);
                  }
                  const extraMsg = bits.length ? (" [" + bits.join("; ") + "]") : "";
                  _syncHostTopBarAndFeedback((liveCmb?.name || actor.name) + " readied " + (ra.actionName || "Action") + (ra.trigger ? (" (" + ra.trigger + ")") : "") + extraMsg + ".");
                }
              } else if (res?.blockedReason && typeof _syncHostTopBarAndFeedback === "function") {
                _syncHostTopBarAndFeedback(res.blockedReason);
              }
              return res;
            }
          });
        });
        return { ok: true, delegated: "ready" };
      }
      if (actionId === "attack" && typeof _gmResolveReadiedWeaponActionSpec === "function" && typeof openGmActionResolutionModal === "function") {
        const wepSpec = Object.assign(
          {},
          _gmResolveReadiedWeaponActionSpec(actor, enc, { kind: "weapon", actionName: "" }),
          { zone: requestedZone || "action" }
        );
        openGmActionResolutionModal(actor.id, wepSpec, {
          encounterId: enc.id,
          trigger: execOpts.trigger || null
        });
        return { ok: true, delegated: "attack" };
      }
      if ((actionId === "castPower" || actionId === "cast a power") && typeof _gmDetOpenCastDialogForCombatant === "function") {
        _gmDetOpenCastDialogForCombatant(actor.id, actor.name, requestedZone || "action", "", execOpts.trigger || null, {
          encounterId: enc.id
        });
        return { ok: true, delegated: "castPower" };
      }
      if (actionId === "hide") {
        return openGmStandardActionModal(actor.id, "hide", {
          encounter: enc,
          encounterId: enc.id,
          squadId: opts.squadId || null,
          zone: requestedZone || undefined,
          trigger: execOpts.trigger || null
        });
      }
      if ((actionId === "useObject" || actionId === "use-object") && typeof recordGmObjectInteraction === "function") {
        const slotCost = requestedZone === "bonus" ? "bonus" : "action";
        const res = recordGmObjectInteraction(actor.id, { costKind: slotCost, operation: "useObject", label: "Use an Object" }, callOpts);
        if (res && res.ok) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(actor.name + " took the Use an Object action (" + (res.spentSlot || slotCost) + ").");
          }
          if (!_gmPatchSoloControlsOrRender(actor.id, { econOnly: true })) {
            if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
            else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          }
        }
        return res;
      }
      if ((actionId === "search" || actionId === "useObject" || actionId === "use-object") && typeof performGmStandardUtility === "function") {
        const labelName = actionId === "search" ? "Search" : "Use an Object";
        const res = performGmStandardUtility(actor.id, labelName, callOpts);
        if (res && res.ok) {
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(actor.name + " took the " + labelName + " action (" + res.zoneSpent + ").");
          }
          if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
          else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
        return res;
      }
      return openGmStandardActionModal(actor.id, actionId, {
        encounterId: enc.id,
        squadId: opts.squadId || null,
        zone: requestedZone || undefined,
        trigger: execOpts.trigger || null
      });
    },
    releaseGrapple(targetId) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof releaseGmGrapple !== "function") return null;
      const target = (enc.combatants || []).find(c => c && c.id === targetId) || null;
      const res = releaseGmGrapple(actor.id, targetId, { encounterId: enc.id });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " released grapple on " + (target?.name || "target") + " (no action).");
        }
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
      return res;
    },
    getTurnEconomy() {
      const { actor } = resolveActorAndEnc();
      return actor && actor.turnEconomy && typeof actor.turnEconomy === "object" ? actor.turnEconomy : null;
    },
    getTurnStamp() {
      const { enc } = resolveActorAndEnc();
      return enc ? (String(enc.round || 0) + ":" + String(enc.activeTurnKey || "")) : "";
    },
    getTurnStamp() {
      const { enc } = resolveActorAndEnc();
      return enc ? (String(enc.round || 0) + ":" + String(enc.activeTurnKey || "")) : "";
    },
    getReadiedAction() {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || !actor.readiedAction) return null;
      const rxGate = typeof canGmUseActionZone === "function"
        ? canGmUseActionZone(actor, "reaction", { encounter: enc })
        : { allowed: !actor.turnEconomy?.reactionUsed, tooltip: "Reaction already used" };
      return {
        readied: actor.readiedAction,
        canReaction: Boolean(rxGate.allowed),
        reactionBlockedReason: rxGate.allowed ? "" : (rxGate.tooltip || rxGate.reason || "Reaction already used"),
        isGm: true,
        combatantId: actor.id
      };
    },
    triggerReadiedAction(triggerEl = null) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof triggerAndLaunchGmReadiedAction !== "function") return null;
      return triggerAndLaunchGmReadiedAction(actor.id, triggerEl || null, { encounterId: enc.id });
    },
    recordObjectInteraction(meta = {}, recOpts = {}) {
      const { actor, enc } = resolveActorAndEnc();
      if (!actor || !enc || typeof recordGmObjectInteraction !== "function") return null;
      const res = (typeof _gmWithTargetedRender === "function" ? _gmWithTargetedRender : (fn => fn()))(() =>
        recordGmObjectInteraction(actor.id, meta, Object.assign({ encounterId: enc.id }, recOpts))
      );
      if (res && res.ok) {
        if (!opts.isSquad) _gmPatchSoloControlsOrRender(actor.id, { econOnly: false });
        else if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
      }
      return res;
    }
  };
}

function openGmStandardActionModal(actorId, actionId, opts = {}) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc) return null;
  const actor = (enc.combatants || []).find(c => c && c.id === actorId) || null;
  if (!actor) return null;

  const { activeOthers, allies, hostiles, zeroHpUnstable: zeroHpTargets } = typeof resolveGmStandardActionEligibilityCounts === "function"
    ? resolveGmStandardActionEligibilityCounts(actor, enc)
    : { activeOthers: [], allies: [], hostiles: [], zeroHpUnstable: [] };
  let defaultTargetId = "";
  let defaultHelpMode = hostiles.length > 0 ? "attack" : "check";
  if (actionId === "guard") {
    defaultTargetId = allies[0]?.id || "";
  } else if (actionId === "help") {
    defaultTargetId = defaultHelpMode === "attack" ? (hostiles[0]?.id || "") : (allies[0]?.id || "");
  } else if (actionId === "stabilize") {
    defaultTargetId = zeroHpTargets[0]?.id || "";
  } else if (actionId === "grapple" || actionId === "shove") {
    defaultTargetId = hostiles[0]?.id || activeOthers[0]?.id || "";
  } else if (actionId === "escape-grapple") {
    defaultTargetId = actor.grapplerId || hostiles[0]?.id || "";
  }

  const actions = typeof resolveGmStandardActionsCatalog === "function"
    ? resolveGmStandardActionsCatalog(actor, enc)
    : [];
  const actMeta = actions.find(a => a.id === actionId) || null;

  _gmDetailUi.targetPanel = {
    encounterId: enc.id,
    actorId: actor.id,
    squadId: opts.squadId || null,
    standardActionKind: actionId,
    stdTargetId: defaultTargetId,
    stdHelpMode: defaultHelpMode,
    stdZone: (opts.zone === "special" || opts.zone === "free")
      ? "special"
      : (actionId === "standardActionMulti"
          ? ((opts.zone === "bonus" || opts.zone === "reaction" || opts.zone === "action") ? opts.zone : "bonus")
          : ((opts.zone && Array.isArray(actMeta?.zones) && actMeta.zones.includes(opts.zone))
              ? opts.zone
              : (actMeta?.effectiveZone || ((opts.zone === "bonus" || opts.zone === "reaction" || opts.zone === "action") ? opts.zone : "action")))),
    stdLegendaryCost: Math.max(0, Number(opts.legendaryCost) || 0),
    stdShoveMode: "trip",
    stdShoveMethod: "contest",
    stdStealthTotal: "",
    stdSelectedHideOptIns: Array.isArray(opts.selectedHideOptIns) ? opts.selectedHideOptIns.slice() : [],
    stdMultiTitle: opts.multiTitle || "",
    stdMultiIds: Array.isArray(opts.multiIds) ? opts.multiIds.slice() : [],
    stdReturnToMulti: opts.returnToMulti || null,
    skipSlotSpend: Boolean(opts.skipSlotSpend || opts.skipTurnSlotSpend || opts.readiedRelease),
    readiedRelease: Boolean(opts.readiedRelease),
    readiedReleaseDeferred: Boolean(opts.readiedReleaseDeferred),
    readiedActionSnapshot: opts.readiedActionSnapshot || null,
    readiedTrigger: String(opts.readiedTrigger || "").trim(),
    triggerEl: opts.trigger || (typeof document !== "undefined" ? document.activeElement : null)
  };
  return renderGmActionResolutionModal(enc);
}

function _renderGmStandardActionModalContent(dlg, st, enc, rerenderModal) {
  const combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
  const actor = combatants.find(c => c && c.id === st.actorId) || null;
  if (!actor) {
    closeGmActionResolutionModal({ restoreFocus: true });
    return null;
  }

  const kind = st.standardActionKind;
  const titles = {
    guard: "Guard Action",
    help: "Help Action",
    hide: "Hide Action",
    grapple: "Grapple (Contested Check)",
    shove: "Shove / Trip (Contested Check)",
    "escape-grapple": "Escape Grapple (Action)",
    stabilize: "Stabilize Creature"
  };
  const zoneTitleWord = st.stdZone === "bonus" ? "Bonus Action" : (st.stdZone === "reaction" ? "Reaction" : "Action");
  const titleText = kind === "standardActionMulti"
    ? (st.stdMultiTitle || ("Choose " + zoneTitleWord))
    : (kind === "hide" && (st.stdZone === "bonus" || st.stdZone === "reaction" || st.stdReturnToMulti)
        ? ((st.stdReturnToMulti?.heading && st.stdReturnToMulti.heading.toLowerCase() !== "hide")
            ? (st.stdReturnToMulti.heading + " · Hide")
            : "Hide Attempt")
        : (titles[kind] || "Standard Action"));
  const closeBtn = _gmDetEl("button", {
    type: "button",
    id: "gmActionModalCloseBtn",
    className: "dialogClose",
    "aria-label": "Close " + titleText
  });
  if (typeof _gmDetCreateCloseCrossSvg === "function") closeBtn.appendChild(_gmDetCreateCloseCrossSvg());
  closeBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  const actions = typeof resolveGmStandardActionsCatalog === "function"
    ? resolveGmStandardActionsCatalog(actor, enc)
    : [];
  const actMeta = actions.find(a => a.id === kind) || null;

  const { activeOthers, allies, hostiles, zeroHpUnstable: zeroHpTargets } = typeof resolveGmStandardActionEligibilityCounts === "function"
    ? resolveGmStandardActionEligibilityCounts(actor, enc)
    : { activeOthers: [], allies: [], hostiles: [], zeroHpUnstable: [] };

  const bodyNodes = [];
  if (st.readiedRelease) {
    bodyNodes.push(_gmDetEl("div", {
      className: "auditCard is-missing",
      role: "status",
      "data-gm-readied-release": "true"
    }, "Readied release: Reaction spent — no additional action slot deducted." + (st.readiedTrigger ? (" Trigger: " + st.readiedTrigger) : "")));
  }

  // Optional upgraded slot selector when actor has Bonus / Reaction upgrades
  if (!st.skipSlotSpend && actMeta && Array.isArray(actMeta.zones) && actMeta.zones.length > 1) {
    const slotBtns = actMeta.zones.map(z => {
      const gate = typeof canGmUseActionZone === "function" ? canGmUseActionZone(actor, z, { encounter: enc }) : { allowed: true };
      const active = st.stdZone === z;
      const lbl = z === "bonus" ? "Bonus Action" : (z === "reaction" ? "Reaction (on turn)" : "Action");
      const attrs = {
        type: "button",
        className: "gmStdModalChoiceChip" + (active ? " is-selected" : ""),
        "aria-pressed": String(active),
        "data-gm-std-modal-zone": z
      };
      if (!gate.allowed) {
        attrs.disabled = true;
        attrs["aria-label"] = lbl + " (" + (gate.tooltip || "Slot unavailable") + ")";
      }
      const b = _gmDetEl("button", attrs, lbl);
      b.addEventListener("click", () => {
        if (!gate.allowed) return;
        st.stdZone = z;
        rerenderModal();
      });
      return b;
    });
    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Action economy slot"),
      _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": "Choose action economy slot" }, slotBtns)
    ]));
  }

  const buildTargetPicker = (list, labelText) => {
    if (!list.length) {
      return _gmDetEl("p", { className: "muted" }, "No eligible active targets in this encounter.");
    }
    if (!list.some(c => c.id === st.stdTargetId)) {
      st.stdTargetId = list[0].id;
    }
    const btns = list.map(c => {
      const selected = st.stdTargetId === c.id;
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmStdModalChoiceChip" + (selected ? " is-selected" : ""),
        "aria-pressed": String(selected),
        "data-gm-std-target": c.id
      }, c.name);
      b.addEventListener("click", () => {
        st.stdTargetId = c.id;
        rerenderModal();
      });
      return b;
    });
    return _gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, labelText),
      _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": labelText }, btns)
    ]);
  };

  const footerBtns = [];

  if (kind === "guard") {
    if (!allies.some(c => c.id === st.stdTargetId)) {
      st.stdTargetId = allies[0]?.id || "";
    }
    bodyNodes.push(
      allies.length
        ? buildTargetPicker(allies, "Select ally within 5 ft to Guard")
        : _gmDetEl("p", { className: "muted", "data-gm-guard-no-allies": "true" }, "No eligible allies in this encounter.")
    );
    const notes = [
      "Incoming attacks against the guarded ally have disadvantage while you remain within 5 ft and can see the attacker.",
      actMeta?.guardNormalDamage
        ? "Guard Intercept (No Action / No Reaction): redirect hit to you with normal rolled damage."
        : "Guard Intercept (No Action / No Reaction): redirect hit to you taking maximum damage (editable)."
    ];
    if (actMeta?.guardAllyDexSaveAdv) {
      notes.push("Guarded ally has advantage on single-target Dexterity saving throws.");
    }
    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSummary" }, notes.map(n => _gmDetEl("p", { className: "gmStdModalNote" }, n))));

    const confirmBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionConfirmBtn",
      className: "gmPrimaryBtn",
      disabled: !st.stdTargetId || !allies.length
    }, "Apply Guard");
    confirmBtn.addEventListener("click", () => {
      if (!st.stdTargetId || !allies.length || typeof performGmStandardGuard !== "function") return;
      const res = performGmStandardGuard(actor.id, st.stdTargetId, { encounterId: enc.id, zone: st.stdZone, ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.stdLegendaryCost > 0 ? { extraLegendarySpend: { actorId: actor.id, cost: st.stdLegendaryCost } } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " is guarding " + res.allyName + " (" + res.zoneSpent + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });
    footerBtns.push(confirmBtn);
  } else if (kind === "help") {
    const rangeFt = actMeta?.helpRangeFt || 5;
    if (st.stdHelpMode !== "attack" && st.stdHelpMode !== "check") {
      st.stdHelpMode = hostiles.length > 0 ? "attack" : "check";
    }
    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalBadgeRow" }, [
      _gmDetEl("span", { className: "gmTargetStatBadge is-blue", "data-gm-help-range": String(rangeFt) }, "Range: " + rangeFt + " ft"),
      actMeta?.helpNoDisadvantage
        ? _gmDetEl("span", { className: "gmTargetStatBadge is-gold", "data-gm-help-no-disadv": "true" }, "Helped roll cannot have disadvantage")
        : null
    ]));
    const helpModeBtns = [
      ["attack", "Distract Enemy (Adv on next attack)"],
      ["check", "Aid Ally (Adv on next check)"]
    ].map(([mk, ml]) => {
      const active = st.stdHelpMode === mk;
      const b = _gmDetEl("button", {
        type: "button",
        className: "gmStdModalChoiceChip" + (active ? " is-selected" : ""),
        "aria-pressed": String(active),
        "data-gm-help-mode": mk
      }, ml);
      b.addEventListener("click", () => {
        st.stdHelpMode = mk;
        const nextList = mk === "attack" ? hostiles : allies;
        st.stdTargetId = nextList[0]?.id || "";
        rerenderModal();
      });
      return b;
    });
    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Help mode"),
      _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": "Choose Help mode" }, helpModeBtns)
    ]));
    const modeTargets = st.stdHelpMode === "attack" ? hostiles : allies;
    if (!modeTargets.some(c => c.id === st.stdTargetId)) {
      st.stdTargetId = modeTargets[0]?.id || "";
    }
    bodyNodes.push(
      modeTargets.length
        ? buildTargetPicker(modeTargets, st.stdHelpMode === "attack" ? "Select enemy to distract" : "Select ally to aid")
        : _gmDetEl("p", { className: "muted" }, st.stdHelpMode === "attack" ? "No active enemies in this encounter." : "No active allies in this encounter.")
    );
    const confirmBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionConfirmBtn",
      className: "gmPrimaryBtn",
      disabled: !st.stdTargetId || !modeTargets.length
    }, st.stdHelpMode === "attack" ? "Distract Enemy" : "Aid Ally");
    confirmBtn.addEventListener("click", () => {
      if (!st.stdTargetId || !modeTargets.length || typeof performGmStandardHelp !== "function") return;
      const res = performGmStandardHelp(actor.id, st.stdTargetId, { encounterId: enc.id, zone: st.stdZone, helpKind: st.stdHelpMode, ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}), ...(st.stdLegendaryCost > 0 ? { extraLegendarySpend: { actorId: actor.id, cost: st.stdLegendaryCost } } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " used Help on " + res.targetName + " (" + res.zoneSpent + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });
    footerBtns.push(confirmBtn);
  } else if (kind === "stabilize") {
    if (!zeroHpTargets.some(c => c.id === st.stdTargetId)) {
      st.stdTargetId = zeroHpTargets[0]?.id || "";
    }
    bodyNodes.push(
      zeroHpTargets.length
        ? buildTargetPicker(zeroHpTargets, "Select 0 HP creature to Stabilize")
        : _gmDetEl("p", { className: "muted", "data-gm-stabilize-empty": "true" }, "No 0 HP creatures require stabilization.")
    );
    const stabEvalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, enc) : null;
    const selStabTarget = zeroHpTargets.find(c => c.id === st.stdTargetId) || null;
    const selTargetEval = selStabTarget && typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(selStabTarget, enc) : null;
    const isDroidTarget = Boolean(selTargetEval?.profile && typeof isDroidOrConstruct === "function" && isDroidOrConstruct(selTargetEval.profile));
    const gmStabFormulaHost = _gmDetEl("div", { id: "gmStabilizeFormula", "data-gm-stabilize-formula": "true" });
    if (selStabTarget) {
      const activeStab = resolveGmStabilizeFormulaSpec(actor, isDroidTarget ? "droid" : "organic", { evalCtx: stabEvalCtx, encounter: enc, dc: 10 });
      if (activeStab?.formulaSpec) renderFormulaBanner(gmStabFormulaHost, activeStab.formulaSpec);
      bodyNodes.push(gmStabFormulaHost);
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSummary" }, [
        _gmDetEl("p", { className: "gmStdModalNote" }, "Make a DC 10 " + (activeStab?.ability || (isDroidTarget ? "Intelligence" : "Wisdom")) + " (" + (activeStab?.skill || (isDroidTarget ? "Technology" : "Medicine")) + ") check (" + (activeStab?.totalDisplay || formatToHitDisplay(0, [])) + ") to stabilize " + selStabTarget.name + ".")
      ]));
    } else {
      const orgStab = resolveGmStabilizeFormulaSpec(actor, "organic", { evalCtx: stabEvalCtx, encounter: enc, dc: 10 });
      const droidStab = resolveGmStabilizeFormulaSpec(actor, "droid", { evalCtx: stabEvalCtx, encounter: enc, dc: 10 });
      const stabSpecs = [orgStab?.formulaSpec, droidStab?.formulaSpec].filter(Boolean);
      if (stabSpecs.length) renderFormulaBanner(gmStabFormulaHost, stabSpecs);
      bodyNodes.push(gmStabFormulaHost);
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSummary" }, [
        _gmDetEl("p", { className: "gmStdModalNote" }, "Make a DC 10 " + (orgStab?.ability || "Wisdom") + " (Medicine) or " + (droidStab?.ability || "Intelligence") + " (Technology, for droids/constructs) check to stabilize a 0 HP creature.")
      ]));
    }
    const confirmBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionConfirmBtn",
      className: "gmPrimaryBtn",
      disabled: !st.stdTargetId || !zeroHpTargets.length
    }, "Stabilize");
    confirmBtn.addEventListener("click", () => {
      if (!st.stdTargetId || !zeroHpTargets.length || typeof performGmStandardStabilize !== "function") return;
      const res = performGmStandardStabilize(actor.id, st.stdTargetId, { encounterId: enc.id, zone: st.stdZone, ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}), ...(st.stdLegendaryCost > 0 ? { extraLegendarySpend: { actorId: actor.id, cost: st.stdLegendaryCost } } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " stabilized " + res.targetName + " (" + res.zoneSpent + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });
    footerBtns.push(confirmBtn);
  } else if (kind === "standardActionMulti") {
    const evalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, enc) : null;
    const cRes = (evalCtx?.profile)
      ? resolveCunningActionOptions(evalCtx.profile, evalCtx.session, { containerName: st.stdMultiTitle || "" })
      : null;
    const fallbackLabels = { dash: "Dash", disengage: "Disengage", dodge: "Dodge", guard: "Guard", help: "Help", hide: "Hide", search: "Search", shove: "Shove", useObject: "Use an Object", grapple: "Grapple", stabilize: "Stabilize" };
    const stdActionSummaries = {
      dash: "Gain extra movement equal to your speed this turn.",
      disengage: "Movement doesn’t provoke opportunity attacks this turn.",
      dodge: "Attacks against you have disadvantage; advantage on Dexterity saves until your next turn.",
      guard: "Intercept attacks against a nearby ally.",
      help: "Give an ally advantage on their next check or attack against a target within 5 ft.",
      hide: "Make a Dexterity (Stealth) check in an attempt to become Hidden.",
      search: "Make a Perception or Investigation check to find something.",
      shove: "Contested check to knock prone or push 5 ft.",
      useObject: "Interact with a second object or activate an item.",
      grapple: "Attempt to grapple a creature within reach.",
      stabilize: "DC 10 Wisdom (Medicine) check to stabilize a dying creature."
    };
    const makeRuleTitleBtn = (label, src, fallbackSummary, timingLabel, sourceNameLabel) => {
      const btn = _gmDetEl("button", { type: "button", className: "ruleLink actionGroupOptionTitle" }, label);
      btn.addEventListener("click", () => {
        if (src && openRuleElement(src, { profile: evalCtx?.profile || null, session: evalCtx?.session || null })) return;
                  const facts = [];
          if (timingLabel) facts.push(["Timing", timingLabel]);
          if (sourceNameLabel) facts.push(["Source", sourceNameLabel]);
          showInfo(label, facts, fallbackSummary || "");
      });
      return btn;
    };
    const options = (cRes && Array.isArray(cRes.options) && cRes.options.length)
      ? cRes.options
      : (Array.isArray(st.stdMultiIds) ? st.stdMultiIds : []).map(id => ({
          id: "std:" + id,
          kind: "standardAction",
          standardActionId: id,
          label: fallbackLabels[id] || id,
          summary: stdActionSummaries[id] || "",
          available: true,
          blocked: false
        }));
    const triggers = (cRes && Array.isArray(cRes.triggers)) ? cRes.triggers : [];
    const zoneLabel = st.stdZone === "bonus" ? "Bonus Action" : (st.stdZone === "reaction" ? "Reaction" : "Action");

    const listEl = _gmDetEl("div", { className: "actionGroupOptionList", "data-gm-std-multi-list": "true" });
    for (const opt of options) {
      const isHide = opt.standardActionId === "hide";
      const isModalStd = ["hide", "guard", "help", "grapple", "shove", "escape-grapple", "stabilize"].includes(opt.standardActionId);
      const optToggle = opt.toggleEffect || opt.grant?.toggleEffect || opt.grant?.grant?.toggleEffect || null;
      const isToggleExt = Boolean(optToggle?.name);
      const isActive = Boolean(isToggleExt && opt.active);
      const optDisabled = Boolean(opt.blocked && !isActive);
      const optSummary = opt.summary || stdActionSummaries[opt.standardActionId] || "";

      const card = _gmDetEl("div", {
        className: "actionGroupOptionCard" + (isActive ? " is-active" : "") + (optDisabled ? " is-disabled" : ""),
        "data-gm-cunning-option": opt.standardActionId || opt.id
      });
      const head = _gmDetEl("div", { className: "actionGroupOptionHead" }, [
        makeRuleTitleBtn(opt.label, opt.source || null, optSummary, zoneLabel, opt.sourceName || "")
      ]);
      const badges = _gmDetEl("div", { className: "actionGroupOptionBadges" });
      if (isActive) badges.appendChild(_gmDetEl("span", { className: "actionGroupActivePill" }, "Active"));
      if (opt.isExtension && opt.sourceName && opt.sourceName !== opt.label) {
        badges.appendChild(_gmDetEl("span", { className: "actionGroupSubPill" }, opt.sourceName));
      }
      if (opt.linkedRes) {
        badges.appendChild(_gmDetEl("span", { className: "actionCostPill" + ((Number(opt.linkedRes.value) || 0) <= 0 ? " is-empty" : "") }, opt.linkedRes.value + "/" + opt.linkedRes.max));
      }
      head.appendChild(badges);

      const mainCol = _gmDetEl("div", { className: "actionGroupOptionMain" }, [
        head,
        optSummary ? _gmDetEl("div", { className: "actionGroupOptionSummary" }, optSummary) : null
      ]);
      card.appendChild(mainCol);

      const btnLabel = isHide ? "Hide" : (isActive ? "End" : (isToggleExt ? "Activate" : "Use"));
      const useBtn = _gmDetEl("button", {
        type: "button",
        className: "swActionUseBtn actionGroupOptionBtn" + (isActive ? " is-active-end" : " is-primary-choice"),
        ...(optDisabled ? { disabled: true } : {}),
        "aria-label": btnLabel + " " + opt.label
      }, btnLabel);
      useBtn.addEventListener("click", () => {
        if (optDisabled) return;
        if (isModalStd) {
          st.stdReturnToMulti = { heading: st.stdMultiTitle, ids: st.stdMultiIds };
          st.standardActionKind = opt.standardActionId;
          rerenderModal();
          return;
        }
        if (opt.standardActionId && !isToggleExt) {
          const stdCtx = _createGmStandardActionExecuteContext(actor.id, enc, { isSquad: Boolean(st.squadId), squadId: st.squadId || null });
          closeGmActionResolutionModal({ restoreFocus: true });
          stdCtx.executeAction(opt.standardActionId, { zone: st.stdZone || "bonus" });
          return;
        }
        if (opt.grant && typeof executeGmCapabilityAction === "function") {
          const capSpec = {
            id: opt.grant.id || opt.id,
            name: opt.grant.name || opt.label,
            zone: st.stdZone || "bonus",
            resolutionKind: opt.grant.resolutionKind || (isToggleExt ? "selfToggle" : "utility"),
            toggleEffect: optToggle,
            raw: opt.grant,
            source: opt.source || opt.grant.source || null,
            durationSpec: optToggle?.durationSpec || opt.grant.durationSpec || opt.grant.grant?.durationSpec || null,
            ...(opt.grant.targetScope || opt.targetScope ? { targetScope: opt.grant.targetScope || opt.targetScope } : {}),
            ...(Array.isArray(opt.grant.turnTriggers) ? { turnTriggers: opt.grant.turnTriggers } : {}),
            ...(opt.grant.auraRadius ? { auraRadius: opt.grant.auraRadius } : {}),
            ...(opt.grant.onEnd ? { onEnd: opt.grant.onEnd } : {}),
            ...(opt.grant.damage ? { damage: opt.grant.damage } : {}),
            resourceId: opt.linkedRes?.id || opt.grant.cost?.resourceId || "",
            cost: opt.grant.cost || null
          };
          const res = executeGmCapabilityAction(actor.id, capSpec, { encounterId: enc.id, zone: st.stdZone || "bonus" });
          if (typeof _syncHostTopBarAndFeedback === "function") {
            const verb = res?.toggled === "deactivated" ? " ended " : " used ";
            _syncHostTopBarAndFeedback(res?.ok ? (actor.name + verb + opt.label + ".") : (res?.reason || "Action unavailable."));
          }
          closeGmActionResolutionModal({ restoreFocus: true });
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          return;
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof performGmStandardUtility === "function") {
          performGmStandardUtility(actor.id, opt.label, { encounterId: enc.id, zone: st.stdZone || "bonus" });
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        }
      });
      card.appendChild(_gmDetEl("div", { className: "actionGroupOptionRight" }, [useBtn]));
      listEl.appendChild(card);
    }

    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, zoneLabel + " · Choose an option (" + options.length + ")"),
      listEl
    ]));

    if (triggers.length) {
      const trigList = _gmDetEl("div", { className: "actionGroupOptionList" });
      for (const tr of triggers) {
        const tCard = _gmDetEl("div", { className: "actionGroupOptionCard" }, [
          _gmDetEl("div", { className: "actionGroupOptionMain" }, [
            _gmDetEl("div", { className: "actionGroupOptionHead" }, [
              makeRuleTitleBtn(tr.sourceName || tr.label || "Trigger", tr.source || null, tr.note || tr.prompt || "", "On Use Trigger", tr.sourceName || ""),
              _gmDetEl("div", { className: "actionGroupOptionBadges" }, [
                _gmDetEl("span", { className: "actionGroupSubPill" }, "On Use Trigger"),
                ...(tr.linkedRes ? [_gmDetEl("span", { className: "actionCostPill" + ((Number(tr.linkedRes.value) || 0) <= 0 ? " is-empty" : "") }, tr.linkedRes.value + "/" + tr.linkedRes.max)] : [])
              ])
            ]),
            _gmDetEl("div", { className: "actionGroupOptionSummary" }, tr.note || tr.prompt || "")
          ])
        ]);
        trigList.appendChild(tCard);
      }
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Active Triggers"),
        trigList
      ]));
    }
  } else if (kind === "hide") {
    const selectedOptIns = Array.isArray(st.stdSelectedHideOptIns) ? st.stdSelectedHideOptIns : [];
    const hideCtx = typeof resolveGmHideAttemptContext === "function"
      ? resolveGmHideAttemptContext(enc, actor.id, { selectedOptInIds: selectedOptIns })
      : null;
    const hp = hideCtx?.hideProfile || null;
    const opponents = Array.isArray(hideCtx?.opponents)
      ? hideCtx.opponents
      : (typeof resolveGmHideOpponents === "function" ? resolveGmHideOpponents(enc, actor.id).opponents : []);
    const baseHighestPP = hideCtx ? hideCtx.highestPassivePerception : (opponents.length ? Math.max(...opponents.map(o => o.passivePerception)) : 10);
    const effHighestPP = hideCtx ? hideCtx.effectiveHighestPassivePerception : baseHighestPP;
    const hideEvalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(actor, enc) : null;
    const stealthMod = hp ? hp.stealthMod : (typeof resolveGmCombatantSkillMod === "function" ? resolveGmCombatantSkillMod(actor, "Stealth") : 0);
    const stealthModDisplay = (hp && hp.stealthModDisplay)
      ? hp.stealthModDisplay
      : (formatToHitDisplay(stealthMod, hp?.bonusDice || []));
    const makeHideRuleTitleBtn = (label, src, fallbackSummary, timingLabel) => {
      const btn = _gmDetEl("button", { type: "button", className: "ruleLink actionGroupOptionTitle" }, label);
      btn.addEventListener("click", () => {
        if (src && openRuleElement(src, { profile: hideEvalCtx?.profile || null, session: hideEvalCtx?.session || null })) return;
                  showInfo(label, timingLabel ? [["Timing", timingLabel]] : [], fallbackSummary || "");
      });
      return btn;
    };

    if (st.stdReturnToMulti) {
      const backToMenu = () => {
        st.standardActionKind = "standardActionMulti";
        st.stdMultiTitle = st.stdReturnToMulti.heading || "";
        st.stdMultiIds = Array.isArray(st.stdReturnToMulti.ids) ? st.stdReturnToMulti.ids.slice() : [];
        st.stdReturnToMulti = null;
        rerenderModal();
      };
      bodyNodes.unshift(createStepBreadcrumbs([
        { id: "menu", label: st.stdReturnToMulti.heading || "Cunning Action", status: "completed", clickable: true },
        { id: "hide", label: "Hide Attempt", status: "active" }
      ], {
        onBack: backToMenu,
        onSelect: id => { if (id === "menu") backToMenu(); }
      }));
    }

    // Live Stealth Formula Banner (consuming M8p.58b formulaSpec directly, zero regex stripping)
    const hideFormulaSpec = hideCtx?.formulaSpec || hp?.formulaSpec || null;
    if (hideFormulaSpec) {
      const fHost = _gmDetEl("div", { "data-gm-hide-formula": "true" });
      renderFormulaBanner(fHost, hideFormulaSpec);
      bodyNodes.push(fHost);
    }

    // Roll-mode, floor & observer badges
    const statusBadges = [];
    if (hp?.rollMode?.advantage && !hp?.rollMode?.disadvantage) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge" }, "Stealth Advantage"));
    } else if (hp?.rollMode?.disadvantage && !hp?.rollMode?.advantage) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-warn" }, "Stealth Disadvantage"));
    }
    if (hp?.rollFloor) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge" }, "Min d20: " + hp.rollFloor));
    }
    if (hideCtx?.activeObserverPenalty) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold", "data-gm-hide-obs-penalty": String(hideCtx.activeObserverPenalty) }, _gmDetSigned(hideCtx.activeObserverPenalty) + " enemy Perception"));
    }
    if (hideCtx?.hasObserverDisadvantage || hp?.hasObserverDisadvantage) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Observer Perception disadvantage"));
    }
    if (actMeta?.hideKeepOnMiss || hp?.hideKeepOnMiss) {
      statusBadges.push(_gmDetEl("span", { className: "gmTargetStatBadge is-gold" }, "Missing with a weapon/unarmed attack keeps Hidden"));
    }
    if (statusBadges.length) {
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalBadgeRow" }, statusBadges));
    }

    // Opt-in Hide Modifiers (e.g. Commando motionless -10 Perception, Prone Concealment)
    if (hp && Array.isArray(hp.optInToggles) && hp.optInToggles.length) {
      const optChips = hp.optInToggles.map(tog => {
        const isSel = selectedOptIns.includes(tog.id);
        const btn = _gmDetEl("button", {
          type: "button",
          className: "gmStdModalChoiceChip" + (isSel ? " is-selected" : ""),
          "aria-pressed": String(isSel),
          "data-gm-hide-optin": tog.id
        }, tog.label);
        btn.addEventListener("click", () => {
          const cur = Array.isArray(st.stdSelectedHideOptIns) ? st.stdSelectedHideOptIns.slice() : [];
          const idx = cur.indexOf(tog.id);
          if (idx >= 0) cur.splice(idx, 1);
          else cur.push(tog.id);
          st.stdSelectedHideOptIns = cur;
          rerenderModal();
        });
        return btn;
      });
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Optional Hide Modifiers (0 ft move / Prone)"),
        _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": "Optional Hide modifiers" }, optChips)
      ]));
    }

    // Active Hide Rules & Obscurement Cues
    const optInKeys = new Set((hp?.optInToggles || []).map(t => String(t.sourceName || "").toLowerCase() + "|" + String(t.note || "").toLowerCase()));
    const passiveHideRules = hp
      ? [...(hp.obscurementRules || []), ...(hp.observerPenalties || []), ...(hp.stealthCheckMods || []), ...(hp.stayHiddenRules || [])]
          .filter(r => !optInKeys.has(String(r.sourceName || "").toLowerCase() + "|" + String(r.note || "").toLowerCase()))
      : [];
    if (passiveHideRules.length) {
      const ruleList = _gmDetEl("div", { className: "actionGroupOptionList" });
      for (const r of passiveHideRules) {
        ruleList.appendChild(_gmDetEl("div", { className: "actionGroupOptionCard", "data-gm-hide-rule": r.kind }, [
          _gmDetEl("div", { className: "actionGroupOptionMain" }, [
            _gmDetEl("div", { className: "actionGroupOptionHead" }, [
              makeHideRuleTitleBtn(r.sourceName || "Hide Rule", r.source || null, r.note || r.condition || "", "Hide Rule")
            ]),
            _gmDetEl("div", { className: "actionGroupOptionSummary" }, r.note || r.condition || "")
          ])
        ]));
      }
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Active Hide Rules & Obscurement"),
        ruleList
      ]));
    }

    // On-Hide Triggers (e.g. Articulate Authority)
    if (hp && Array.isArray(hp.onHideTriggers) && hp.onHideTriggers.length) {
      const trigList = _gmDetEl("div", { className: "actionGroupOptionList" });
      for (const tr of hp.onHideTriggers) {
        trigList.appendChild(_gmDetEl("div", { className: "actionGroupOptionCard", "data-gm-hide-trigger": tr.sourceName }, [
          _gmDetEl("div", { className: "actionGroupOptionMain" }, [
            _gmDetEl("div", { className: "actionGroupOptionHead" }, [
              makeHideRuleTitleBtn(tr.sourceName || "On-Hide Trigger", tr.source || null, tr.note || "", "On-Hide Trigger"),
              ...(tr.linkedRes ? [_gmDetEl("span", { className: "actionCostPill" + ((Number(tr.linkedRes.value) || 0) <= 0 ? " is-empty" : "") }, tr.linkedRes.value + "/" + tr.linkedRes.max)] : [])
            ]),
            _gmDetEl("div", { className: "actionGroupOptionSummary" }, tr.note || "")
          ])
        ]));
      }
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "On-Hide Triggers"),
        trigList
      ]));
    }

    const oppChips = opponents.length
      ? opponents.map(o => {
          const effPP = Number.isFinite(o.effectivePassivePerception) ? o.effectivePassivePerception : o.passivePerception;
          const labelTxt = effPP !== o.passivePerception
            ? (o.name + " PP " + effPP + " (base " + o.passivePerception + ")")
            : (o.name + " PP " + o.passivePerception);
          return _gmDetEl("span", {
            className: "gmTargetStatBadge",
            "data-gm-hide-opp-pp": o.combatantId + ":" + effPP
          }, labelTxt);
        })
      : [_gmDetEl("span", { className: "muted" }, "No active opposing combatants (default DC " + effHighestPP + ")")];

    const input = _gmDetEl("input", {
      type: "number",
      id: "gmHideStealthInput",
      className: "gmStdNumberInput",
      value: st.stdStealthTotal,
      placeholder: "Enter total",
      "aria-label": "Manual Stealth roll total"
    });
    const parsedTotal = st.stdStealthTotal !== "" && Number.isFinite(Number(st.stdStealthTotal))
      ? Math.trunc(Number(st.stdStealthTotal))
      : null;
    const verdictEl = _gmDetEl("div", {
      className: "gmStdModalVerdict" + (parsedTotal !== null ? (parsedTotal >= effHighestPP ? " is-success" : " is-fail") : ""),
      "data-gm-hide-verdict": parsedTotal !== null ? (parsedTotal >= effHighestPP ? "success" : "fail") : "pending"
    }, parsedTotal !== null
      ? (parsedTotal >= effHighestPP
          ? ("Beats highest Passive Perception (" + effHighestPP + ") → Apply Hidden")
          : ("Below highest Passive Perception (" + effHighestPP + ") → Hide fails"))
      : ("Enter rolled Stealth total vs highest Passive Perception " + effHighestPP));

    input.addEventListener("input", () => {
      st.stdStealthTotal = input.value;
      const v = input.value !== "" && Number.isFinite(Number(input.value)) ? Math.trunc(Number(input.value)) : null;
      verdictEl.textContent = v !== null
        ? (v >= effHighestPP
            ? ("Beats highest Passive Perception (" + effHighestPP + ") → Apply Hidden")
            : ("Below highest Passive Perception (" + effHighestPP + ") → Hide fails"))
        : ("Enter rolled Stealth total vs highest Passive Perception " + effHighestPP);
      verdictEl.setAttribute("data-gm-hide-verdict", v !== null ? (v >= effHighestPP ? "success" : "fail") : "pending");
      verdictEl.className = "gmStdModalVerdict" + (v !== null ? (v >= effHighestPP ? " is-success" : " is-fail") : "");
    });

    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Opposing Live Passive Perception" + (effHighestPP !== baseHighestPP ? (" (effective DC " + effHighestPP + ")") : "")),
      _gmDetEl("div", { className: "gmStdModalChipRow" }, oppChips)
    ]));
    bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
      _gmDetEl("label", { className: "gmTargetFieldLabel", "for": "gmHideStealthInput" }, "Stealth total (mod " + stealthModDisplay + ")"),
      input,
      verdictEl
    ]));

    const confirmBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionConfirmBtn",
      className: "gmPrimaryBtn"
    }, "Resolve Hide");
    confirmBtn.addEventListener("click", () => {
      if (typeof performGmStandardHide !== "function") return;
      const v = st.stdStealthTotal !== "" && Number.isFinite(Number(st.stdStealthTotal)) ? Math.trunc(Number(st.stdStealthTotal)) : null;
      const selectedTogs = (hp?.optInToggles || []).filter(t => selectedOptIns.includes(t.id));
      const optInDur = selectedTogs.find(t => t.durationSpec)?.durationSpec || null;
      const optInNote = selectedTogs.map(t => t.label).filter(Boolean).join("; ");
      const hideOpts = {
        encounterId: enc.id,
        zone: st.stdZone,
        ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}),
        ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}),
        effectiveHighestPassivePerception: effHighestPP,
        ...(optInNote ? { hideNote: optInNote } : {}),
        ...(optInDur ? { durationSpec: optInDur } : {}),
        ...(st.stdLegendaryCost > 0 ? { extraLegendarySpend: { actorId: actor.id, cost: st.stdLegendaryCost } } : {})
      };
      const res = performGmStandardHide(actor.id, v, hideOpts);
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + (res.succeeded ? " is now Hidden." : " failed to Hide."));
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });
    footerBtns.push(confirmBtn);
  } else if (kind === "grapple" || kind === "shove") {
    bodyNodes.push(buildTargetPicker(hostiles.length ? hostiles : activeOthers, "Select target (1 Attack slot)"));
    const preview = st.stdTargetId && typeof resolveGmContestPreview === "function"
      ? resolveGmContestPreview(enc, actor.id, st.stdTargetId, kind)
      : null;

    if (kind === "shove") {
      const modeBtns = [
        ["trip", "Trip (Apply Prone)"],
        ["shove", "Shove (Push 5 ft)"]
      ].map(([mk, ml]) => {
        const active = st.stdShoveMode === mk;
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmStdModalChoiceChip" + (active ? " is-selected" : ""),
          "aria-pressed": String(active),
          "data-gm-shove-mode": mk
        }, ml);
        b.addEventListener("click", () => {
          st.stdShoveMode = mk;
          rerenderModal();
        });
        return b;
      });
      bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Effect"),
        _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": "Shove or Trip effect" }, modeBtns)
      ]));

      if (preview && preview.shoveMeleeAttackOverride) {
        const methodBtns = [
          ["contest", "Contested Athletics"],
          ["meleeAttack", "Melee Attack vs AC (" + _gmDetSigned(preview.meleeAttackBonus) + " vs AC " + preview.targetAc + " — needs " + preview.meleeNeeds + "+, Adv if 2H)"]
        ].map(([mk, ml]) => {
          const active = st.stdShoveMethod === mk;
          const b = _gmDetEl("button", {
            type: "button",
            className: "gmStdModalChoiceChip" + (active ? " is-selected" : ""),
            "aria-pressed": String(active),
            "data-gm-shove-method": mk
          }, ml);
          b.addEventListener("click", () => {
            st.stdShoveMethod = mk;
            rerenderModal();
          });
          return b;
        });
        bodyNodes.push(_gmDetEl("div", { className: "gmStdModalSection" }, [
          _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Resolution method"),
          _gmDetEl("div", { className: "gmStdModalChipRow", role: "group", "aria-label": "Shove resolution method" }, methodBtns)
        ]));
      }
    }

    if (preview) {
      bodyNodes.push(_gmDetEl("div", {
        className: "gmStdContestCard",
        "data-gm-contest-preview": kind
      }, [
        _gmDetEl("div", { className: "gmStdContestLine" },
          preview.actorName + " Athletics (" + _gmDetSigned(preview.attackerAthletics) + ") vs " +
          preview.targetName + " Athletics (" + _gmDetSigned(preview.targetAthletics) + ") / Acrobatics (" + _gmDetSigned(preview.targetAcrobatics) + ")"),
        _gmDetEl("div", { className: "gmStdContestMeta" },
          "Size: " + preview.attackerSize + " vs " + preview.targetSize + (preview.sizeEligible ? " (eligible)" : "")),
        !preview.sizeEligible
          ? _gmDetEl("div", { className: "gmStdContestWarn", role: "alert", "data-gm-size-warning": "true" }, preview.sizeWarning)
          : null
      ]));
    }

    const canSubmit = Boolean(st.stdTargetId && (!preview || preview.sizeEligible));
    const successLabel = kind === "grapple"
      ? "Success (Apply Grappled)"
      : (st.stdShoveMode === "shove" ? "Success (Pushed 5 ft)" : "Success (Apply Prone)");
    const successBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionSuccessBtn",
      className: "gmPrimaryBtn",
      disabled: !canSubmit,
      "aria-label": !canSubmit ? (successLabel + " (" + (preview?.sizeWarning || "Select an eligible target") + ")") : null
    }, successLabel);
    successBtn.addEventListener("click", () => {
      if (!canSubmit) return;
      const res = kind === "grapple"
        ? performGmGrapple(actor.id, st.stdTargetId, { encounterId: enc.id, outcome: "success", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) })
        : performGmShoveTrip(actor.id, st.stdTargetId, { encounterId: enc.id, mode: st.stdShoveMode, method: st.stdShoveMethod, outcome: "success", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          const msg = kind === "grapple"
            ? (actor.name + " grappled " + res.targetName + ".")
            : (actor.name + (res.mode === "shove" ? (" pushed " + res.targetName + " 5 ft.") : (" tripped " + res.targetName + " (Prone).")));
          _syncHostTopBarAndFeedback(msg);
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });

    const isReadiedStd = Boolean(st.readiedRelease || st.skipSlotSpend);
    const failBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionFailBtn",
      className: "gmSecondaryBtn",
      disabled: !canSubmit,
      "aria-label": !canSubmit ? ("Failed (" + (preview?.sizeWarning || "Select an eligible target") + ")") : null
    }, isReadiedStd ? "Failed (Reaction spent)" : "Failed (Spend 1 Attack)");
    failBtn.addEventListener("click", () => {
      if (!canSubmit) return;
      const res = kind === "grapple"
        ? performGmGrapple(actor.id, st.stdTargetId, { encounterId: enc.id, outcome: "fail", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) })
        : performGmShoveTrip(actor.id, st.stdTargetId, { encounterId: enc.id, mode: st.stdShoveMode, method: st.stdShoveMethod, outcome: "fail", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + "'s " + (kind === "grapple" ? "Grapple" : "Shove / Trip") + " attempt failed (" + (isReadiedStd ? "Reaction spent" : "1 Attack spent") + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });

    footerBtns.push(failBtn, successBtn);
  } else if (kind === "escape-grapple") {
    const isReadiedStd = Boolean(st.readiedRelease || st.skipSlotSpend);
    const grappler = combatants.find(c => c && c.id === actor.grapplerId) || null;
    const escAth = typeof resolveGmCombatantSkillMod === "function" ? resolveGmCombatantSkillMod(actor, "Athletics") : 0;
    const escAcr = typeof resolveGmCombatantSkillMod === "function" ? resolveGmCombatantSkillMod(actor, "Acrobatics") : 0;
    const grpAth = grappler && typeof resolveGmCombatantSkillMod === "function" ? resolveGmCombatantSkillMod(grappler, "Athletics") : null;
    bodyNodes.push(_gmDetEl("div", { className: "gmStdContestCard" }, [
      _gmDetEl("div", { className: "gmStdContestLine" },
        actor.name + " Athletics (" + _gmDetSigned(escAth) + ") / Acrobatics (" + _gmDetSigned(escAcr) + ")" +
        (grappler ? (" vs " + grappler.name + " Athletics (" + _gmDetSigned(grpAth) + ")") : ""))
    ]));

    const failBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionFailBtn",
      className: "gmSecondaryBtn"
    }, isReadiedStd ? "Failed (Reaction spent)" : "Failed (Spend Action)");
    failBtn.addEventListener("click", () => {
      if (typeof escapeGmGrapple !== "function") return;
      const res = escapeGmGrapple(actor.id, { encounterId: enc.id, outcome: "fail", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " failed to escape grapple (" + (isReadiedStd ? "Reaction spent" : "Action spent") + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });

    const okBtn = _gmDetEl("button", {
      type: "button",
      id: "gmStdActionSuccessBtn",
      className: "gmPrimaryBtn"
    }, "Escaped (Remove Grappled)");
    okBtn.addEventListener("click", () => {
      if (typeof escapeGmGrapple !== "function") return;
      const res = escapeGmGrapple(actor.id, { encounterId: enc.id, outcome: "success", ...(st.skipSlotSpend ? { skipSlotSpend: true } : {}), ...(st.readiedReleaseDeferred ? { commitDeferredReadiedAction: true } : {}) });
      if (res && res.ok) {
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(actor.name + " escaped the grapple (" + (isReadiedStd ? "Reaction spent" : "Action spent") + ").");
        }
        closeGmActionResolutionModal({ restoreFocus: true });
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
      }
    });
    footerBtns.push(failBtn, okBtn);
  }

  const cancelBtn = _gmDetEl("button", {
    type: "button",
    className: "gmSecondaryBtn"
  }, "Cancel");
  cancelBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  const headerEl = _gmDetEl("header", { className: "top dialogHeader gmActionModalHeader" }, [
    _gmDetEl("div", { className: "gmActionModalTitleWrap" }, [
      _gmDetEl("div", { className: "gmActionModalTitleRow" }, [
        _gmDetEl("h2", { id: "gmActionModalTitle", className: "gmActionModalTitle" }, titleText)
      ]),
      _gmDetEl("div", { className: "gmActionModalReadout" }, actor.name)
    ]),
    closeBtn
  ]);

  const bodyEl = _gmDetEl("div", { className: "dialogBody gmActionModalBody gmStdModalBody" }, bodyNodes);
  const footerEl = _gmDetEl("footer", { className: "dialogFooter" }, [cancelBtn, ...footerBtns]);

  dlg.replaceChildren(headerEl, bodyEl, footerEl);
  if (!dlg.open && typeof dlg.showModal === "function") {
    try { dlg.showModal(); } catch {}
  }
  return dlg;
}


/* ==========================================================================
   Pass 7.17z.5b — Counter-Cast Interrupt Strip & Sustained Power Use (0 pts)
   ========================================================================== */

function _gmDetResolveSustainZoneForEffect(powerName, effObj = null) {
  const rawFromEff = String(effObj?.sustainActionZone || "").trim().toLowerCase();
  if (rawFromEff === "action" || rawFromEff === "bonus") return rawFromEff;
  const pRule = powerName && typeof powerRule === "function" ? powerRule(powerName) : null;
  const rawFromCat = String(pRule?.sustainActionZone || "").trim().toLowerCase();
  return (rawFromCat === "action" || rawFromCat === "bonus") ? rawFromCat : "";
}

function _gmDetBuildSustainUseBtn(combatant, encounter, powerName, effObj = null) {
  if (!combatant || !combatant.id || !powerName) return null;
  const sustainZone = _gmDetResolveSustainZoneForEffect(powerName, effObj);
  if (!sustainZone) return null;
  const gate = typeof canGmUseActionZone === "function"
    ? canGmUseActionZone(combatant, sustainZone)
    : { allowed: true, tooltip: "" };
  const allowed = Boolean(gate && gate.allowed !== false);
  const btnAttrs = {
    type: "button",
    className: "gmDetailSustainBtn" + (allowed ? "" : " is-disabled"),
    "data-gm-sustain-power": powerName,
    "data-gm-sustain-zone": sustainZone,
    "data-gm-sustain-actor": combatant.id
  };
  if (!allowed) {
    btnAttrs.disabled = true;
    btnAttrs["aria-label"] = "Use " + powerName + " (" + (gate.tooltip || (sustainZone === "bonus" ? "Bonus Action already spent" : "Action already spent")) + ")";
  }
  const btn = _gmDetEl("button", btnAttrs, "Use (0 pts)");
  btn.addEventListener("click", () => {
    if (!allowed) return;
    const pRule = typeof powerRule === "function" ? powerRule(powerName) : null;
    const hasCombatResolution = Boolean(
      pRule &&
      pRule.combat &&
      (pRule.combat.hasAttack || pRule.combat.hasSave || pRule.combat.saveAbility || (Array.isArray(pRule.combat.rolls) && pRule.combat.rolls.length > 0))
    );
    if (hasCombatResolution && typeof openGmActionResolutionModal === "function" && typeof buildGmPowerTargetSpec === "function") {
      const evalCtx = typeof buildGmActorEvalContext === "function" ? buildGmActorEvalContext(combatant, encounter) : null;
      const cStats = evalCtx?.profile && evalCtx?.session
        ? castingStats(evalCtx.profile, evalCtx.session)
        : null;
      const castLevel = Number.isFinite(Number(effObj?.castLevel))
        ? Math.max(0, Math.trunc(Number(effObj.castLevel)))
        : (Number(pRule.level) || 0);
      const pStats = cStats
        ? resolvePowerCombatStats(pRule, castLevel, cStats, evalCtx.profile, evalCtx.session)
        : null;
      const spec = Object.assign(buildGmPowerTargetSpec(pRule, pStats, cStats, castLevel, { profile: evalCtx?.profile, session: evalCtx?.session }), {
        name: pRule.name + " (Sustain · 0 pts)",
        zone: sustainZone,
        sourceKind: "power",
        isSustainedReactivation: true,
        sustainActionZone: sustainZone,
        pointsSpent: 0
      });
      openGmActionResolutionModal(combatant.id, spec, {
        encounter,
        trigger: btn,
        actionInput: {
          kind: "power",
          name: pRule.name + " (Sustain · 0 pts)",
          powerName: pRule.name,
          power: pRule,
          stats: pStats,
          casting: cStats,
          castLevel,
          zone: sustainZone,
          isSustainedReactivation: true,
          sustainActionZone: sustainZone
        }
      });
      return;
    }
    if (typeof reActivateOngoingPower === "function") {
      const res = reActivateOngoingPower(combatant.id, powerName, {
        encounterId: encounter?.id || null,
        sustainActionZone: sustainZone
      });
      if (res && res.ok) {
        if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        if (typeof _syncHostTopBarAndFeedback === "function") {
          const zLbl = sustainZone === "bonus" ? "Bonus Action" : "Action";
          _syncHostTopBarAndFeedback(combatant.name + " sustained " + powerName + " (" + zLbl + ", 0 pts).");
        }
      } else if (res && res.blockedReason && typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res.blockedReason);
      }
    }
  });
  return btn;
}

function _gmDetRenderCounterCastAbortedBanner(result, opts = {}) {
  if (!result || !result.ok) return null;
  const ptsUnit = result.powerType === "Tech" ? "TP" : "FP";
  const detailText = result.interrupterName + " countered " + result.casterPowerName +
    " with " + result.counterPowerName +
    " (Reaction, " + result.counterCost + " " + ptsUnit + " spent; " +
    result.casterName + " spent " + result.casterCost + " " + ptsUnit + " & turn slot — power aborted).";
  const actions = [];
  if (typeof opts.onUndo === "function") {
    const undoBtn = _gmDetEl("button", {
      type: "button",
      className: "gmCounterCastUndoBtn",
      "data-gm-counter-cast-undo": "true"
    }, "Undo");
    undoBtn.addEventListener("click", () => opts.onUndo());
    actions.push(undoBtn);
  }
  return _gmDetEl("div", {
    className: "gmCounterCastResolvedBanner",
    role: "status",
    "data-gm-counter-cast-aborted": "true"
  }, [
    _gmDetEl("div", { className: "gmCounterCastResolvedBody" }, [
      _gmDetEl("strong", { className: "gmCounterCastResolvedTitle" }, "Countered (Aborted)"),
      _gmDetEl("span", { className: "gmCounterCastResolvedMeta" }, detailText)
    ]),
    actions.length ? _gmDetEl("div", { className: "gmCounterCastActions" }, actions) : null
  ]);
}

function renderGmCounterCastInterruptStrip(encounter, casterId, powerSpec = {}, opts = {}) {
  if (!encounter || !casterId || typeof resolveGmPowerCastInterruptsPure !== "function") return null;
  const interrupts = resolveGmPowerCastInterruptsPure(encounter, casterId, powerSpec);
  if (!Array.isArray(interrupts) || !interrupts.length) return null;
  const skipped = opts.skippedIds instanceof Set
    ? opts.skippedIds
    : new Set(Array.isArray(opts.skippedIds) ? opts.skippedIds : []);
  const visible = interrupts.filter(i => i && !skipped.has(i.combatantId));
  if (!visible.length) return null;

  const rows = visible.map(intr => {
    const ptsUnit = intr.powerType === "Tech" ? "TP" : "FP";
    const ruleClause = intr.autoCounter
      ? ("Auto-counters ≤ Lv " + intr.autoCounterMaxLevel + " / DC " + intr.checkDC + " check")
      : ("Auto-counters ≤ Lv " + intr.autoCounterMaxLevel + " / DC " + intr.checkDC + " " + intr.castingAbility + " check" +
          (intr.canUpcastToAutoCounter && intr.upcastAutoCost ? (" (upcast " + intr.upcastAutoCost + " " + ptsUnit + " to auto-counter)") : ""));
    const summaryText = intr.combatantName + " · " + intr.powerName +
      " (Reaction, " + intr.cost + " " + ptsUnit + ") — " + ruleClause;

    const abortBtn = _gmDetEl("button", {
      type: "button",
      className: "gmCounterCastAbortBtn",
      "data-gm-counter-cast-abort": intr.combatantId,
      "data-gm-counter-power": intr.powerName
    }, "Countered (Abort)");
    abortBtn.addEventListener("click", () => {
      if (typeof applyGmCounterCast !== "function") return;
      const res = applyGmCounterCast(intr.combatantId, casterId, {
        counterPowerName: intr.powerName,
        casterPowerName: powerSpec.name || "Power",
        powerType: intr.powerType,
        counterCastLevel: intr.counterCastLevel,
        castLevel: Number(powerSpec.castLevel) || 0,
        casterTurnSlot: powerSpec.turnSlot || "",
        castingPeriod: powerSpec.castingPeriod || ""
      }, { encounterId: encounter.id });
      if (res && res.ok && typeof opts.onCountered === "function") {
        opts.onCountered(res, intr);
      } else if (res && res.blockedReason && typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res.blockedReason);
      }
    });

    const skipBtn = _gmDetEl("button", {
      type: "button",
      className: "gmCounterCastSkipBtn",
      "data-gm-counter-cast-skip": intr.combatantId
    }, "Failed / Skip");
    skipBtn.addEventListener("click", () => {
      if (typeof opts.onSkip === "function") opts.onSkip(intr);
    });

    return _gmDetEl("div", {
      className: "gmCounterCastRow",
      "data-gm-counter-cast-row": intr.combatantId
    }, [
      _gmDetEl("span", { className: "gmCounterCastLabel" }, summaryText),
      _gmDetEl("div", { className: "gmCounterCastActions" }, [abortBtn, skipBtn])
    ]);
  });

  return _gmDetEl("section", {
    className: "gmCounterCastStrip",
    role: "region",
    "aria-label": "Counter-Cast Interrupts",
    "data-gm-counter-cast-strip": "true"
  }, [
    _gmDetEl("div", { className: "gmCounterCastHead" }, [
      _gmDetEl("strong", { className: "gmCounterCastTitle" }, "Counter-Cast Interrupt")
    ]),
    _gmDetEl("div", { className: "gmCounterCastList" }, rows)
  ]);
}

function openGmTimedDeployableDetonationModal(deployableCombatantId, opts = {}) {
  const enc = (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null) || opts.encounter || null;
  if (!enc || !deployableCombatantId) return null;
  const spec = buildGmTimedDeployableDetonationSpec(enc, deployableCombatantId, opts);
  if (!spec) return null;
  return openGmActionResolutionModal(spec.actorId || deployableCombatantId, spec, {
    encounter: enc,
    skipTurnSlotSpend: true,
    trigger: opts.trigger || null
  });
}

function _renderGmStandaloneContestedModalContent(dlg, st, enc, rerenderModal) {
  const combatants = Array.isArray(enc.combatants) ? enc.combatants : [];
  const actor = combatants.find(c => c && c.id === st.actorId) || null;
  if (!actor) {
    closeGmActionResolutionModal({ restoreFocus: true });
    return null;
  }
  const evalCtx = buildGmActorEvalContext(actor, enc);
  const profile = evalCtx?.profile || null;
  const session = evalCtx?.session || {};
  const actionSpec = st.actionSpec || {};
  const grant = actionSpec.grant || null;
  if (!grant || !grant.contestedCheck) {
    closeGmActionResolutionModal({ restoreFocus: true });
    return null;
  }

  const grantTitle = String(actionSpec.name || grant.name || grant.title || grant.source?.name || "Contested Check").trim();
  const zoneName = String(actionSpec.zone || grant.zone || "action").trim().toLowerCase();
  const resMax = (actionSpec.resourceMax !== undefined && actionSpec.resourceMax !== null && Number.isFinite(Number(actionSpec.resourceMax)))
    ? Number(actionSpec.resourceMax)
    : null;
  const plan = resolveStandaloneContestedCheckPlan(profile, session, grant, {
    requireOutcome: false,
    ...(st.contestedActorSkill ? { actorSkill: st.contestedActorSkill } : {}),
    ...(resMax !== null ? { resourceMax: resMax } : {})
  });
  if (!st.contestedActorSkill && plan.selectedActorSkill) {
    st.contestedActorSkill = plan.selectedActorSkill;
  }

  const isResolved = Boolean(st.contestedCommitted && st.contestedResult);
  const rawBonusDie = actionSpec.freeD4Fallback
    ? "1d4"
    : String(grant.bonusDie ?? grant.contestedCheck?.bonusDie ?? "").trim();
  const resolvedBonusDie = (() => {
    if (!rawBonusDie) return "";
    const iv = rawBonusDie.includes("{") ? String(interpolateRuleTokens(rawBonusDie, profile, session) || "").trim() : rawBonusDie;
    if (!iv || iv.includes("{")) return "";
    return /^d\d+$/i.test(iv) ? ("1" + iv) : iv;
  })();
  const rangeFeet = (() => {
    const rf = Number(grant.rangeFeet ?? grant.contestedCheck?.rangeFeet);
    return (Number.isFinite(rf) && rf > 0) ? rf : null;
  })();
  const rawActorBonus = plan.actorBonusDisplay || (plan.actorBonus !== null && Number.isFinite(Number(plan.actorBonus)) ? formatToHitDisplay(plan.actorBonus) : "");
  const actorModDisplay = (() => {
    const baseNum = plan.actorBonus !== null && Number.isFinite(Number(plan.actorBonus)) ? Number(plan.actorBonus) : null;
    if (resolvedBonusDie && baseNum !== null) return formatToHitDisplay(baseNum, [resolvedBonusDie]);
    if (resolvedBonusDie) return "+" + resolvedBonusDie;
    if (baseNum !== null) return formatToHitDisplay(baseNum);
    return String(rawActorBonus || "").replace(/-/g, "\u2212");
  })();

  const closeBtn = _gmDetEl("button", {
    type: "button",
    id: "gmActionModalCloseBtn",
    className: "dialogClose",
    "aria-label": "Close " + grantTitle
  });
  if (typeof _gmDetCreateCloseCrossSvg === "function") closeBtn.appendChild(_gmDetCreateCloseCrossSvg());
  closeBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  const breadcrumbs = createStepBreadcrumbs([
    {
      id: "contest",
      label: "Resolve Contest",
      status: isResolved ? "completed" : "active",
      clickable: false
    },
    {
      id: "result",
      label: "Result",
      status: isResolved ? "active" : "upcoming",
      clickable: false
    }
  ], {
    id: "gmActionModalBreadcrumbs",
    ariaLabel: "Contested check steps",
    showBack: false
  });

  const bodyKids = [breadcrumbs];
  const canAfford = !(plan.resourceCost > 0 && plan.resourceRemaining !== null && plan.resourceRemaining < plan.resourceCost);
  const fullOutcome = st.contestedOutcome || "";
  const isSkipChosen = fullOutcome === "skipped";
  const hasChoice = fullOutcome === "succeeded" || fullOutcome === "failed" || isSkipChosen;

  // Squad acting-member selector when invoked from a Squad Turn View
  const squadMembers = st.squadId
    ? combatants
        .filter(c => c && c.squadId === st.squadId && !c.staged && !c.defeated)
        .slice()
        .sort((a, b) => (Number(a.squadMemberIndex) || 9999) - (Number(b.squadMemberIndex) || 9999))
        .map((c, idx) => ({ id: c.id, name: c.name, memberNumber: idx + 1 }))
    : [];
  if (!isResolved && squadMembers.length > 0) {
    bodyKids.push(_gmDetEl("div", { className: "gmTargetSubSection gmModalSquadActorRow" }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Acting member"),
      _gmDetEl("div", { className: "gmTargetQuickRow" }, squadMembers.map(m => {
        const isCur = m.id === st.actorId;
        const b = _gmDetEl("button", {
          type: "button",
          className: "gmTargetQuickBtn" + (isCur ? " is-active" : ""),
          "aria-pressed": String(isCur),
          "data-gm-target-squad-actor": m.id
        }, "#" + m.memberNumber + " " + m.name);
        b.addEventListener("click", () => {
          st.actorId = m.id;
          st.contestedActorSkill = "";
          if (st.squadId) _gmDetailUi.activeSquadMemberBySquadId[st.squadId] = m.id;
          rerenderModal();
        });
        return b;
      }))
    ]));
  }

  if (!isResolved) {
    const skOpts = Array.isArray(plan.contestedCheck?.actorSkillOptions) ? plan.contestedCheck.actorSkillOptions : [];
    const activeSkillObj = skOpts.find(x => normalizeName(x?.skill) === normalizeName(plan.selectedActorSkill)) || skOpts[0] || null;
    const abilityName = String(activeSkillObj?.ability || plan.contestedCheck?.actorAbility || "").trim();
    const skillName = String(activeSkillObj?.skill || plan.selectedActorSkill || "").trim();
    const actorLabel = [abilityName, skillName].filter(Boolean).join(" ") || "Check";

    const ruleText = actorLabel + (plan.opponentLabel ? (" vs " + plan.opponentLabel) : "");
    const eqKids = [_gmDetEl("span", { className: "formulaTerm" }, "1d20")];
    if (actorModDisplay) {
      eqKids.push(_gmDetEl("span", { className: "formulaOp" }, " "));
      eqKids.push(_gmDetEl("span", { className: "formulaTotal" }, actorModDisplay));
    }
    const metaParts = [];
    if (rangeFeet) metaParts.push(rangeFeet + " ft.");
    if (actionSpec.freeD4Fallback) metaParts.push("Free d4 fallback");
    if (plan.resourceCost > 0) {
      const remTxt = plan.resourceRemaining !== null ? (" \u00b7 " + plan.resourceRemaining + " left") : "";
      const costUnit = plan.costPool === "superiority"
        ? (plan.resourceCost === 1 ? "Superiority die" : "Superiority dice")
        : (plan.resourceCost === 1 ? "use" : "uses");
      metaParts.push("Cost: " + plan.resourceCost + " " + costUnit + remTxt);
    }
    const bannerKids = [
      _gmDetEl("div", { className: "formulaLine" }, [
        _gmDetEl("div", { className: "formulaRule" }, ruleText),
        _gmDetEl("div", { className: "formulaEq" }, eqKids)
      ])
    ];
    if (metaParts.length) {
      bannerKids.push(_gmDetEl("div", { className: "formulaRule" }, metaParts.join(" \u00b7 ")));
    }
    bodyKids.push(_gmDetEl("div", {
      className: "formulaBanner",
      "data-gm-contested-banner": "true"
    }, bannerKids));

    if (plan.opponentAdvantageCondition) {
      bodyKids.push(_gmDetEl("div", {
        className: "gmGuidedSubNote",
        "data-gm-contested-opp-adv": "true"
      }, "Target has advantage — " + plan.opponentAdvantageCondition));
    }

    if (skOpts.length > 1) {
      bodyKids.push(_gmDetEl("div", { className: "gmModalPrepareRiderGroup" }, [
        _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Actor skill"),
        _gmDetEl("div", { className: "gmFireModePillRow", role: "group", "aria-label": "Choose skill for contested check", "data-gm-contested-skills": "true" }, skOpts.map(sk => {
          const skName = String(sk.skill || "").trim();
          const isCur = normalizeName(plan.selectedActorSkill) === normalizeName(skName);
          const skMod = (sk.bonus !== null && Number.isFinite(Number(sk.bonus))) ? (" " + formatToHitDisplay(sk.bonus)) : (sk.display ? (" " + sk.display) : "");
          const sb = _gmDetEl("button", {
            type: "button",
            className: "gmFireModePill" + (isCur ? " is-active is-included" : ""),
            "aria-pressed": String(isCur),
            "data-gm-contested-skill": skName
          }, skName + skMod);
          sb.addEventListener("click", () => {
            st.contestedActorSkill = skName;
            rerenderModal();
          });
          return sb;
        }))
      ]));
    }

    const contestKey = _gmDetCanonKey(grantTitle) || "standalone";
    const mkOutcomeBtn = (val, lbl, extraAttrs = {}) => {
      const active = fullOutcome === val;
      const b = _gmDetEl("button", Object.assign({
        type: "button",
        className: "gmTargetQuickBtn" + (active ? " is-active" : ""),
        "aria-pressed": String(active),
        "data-gm-contest-rider": contestKey,
        "data-gm-contest-outcome": val
      }, extraAttrs), lbl);
      b.addEventListener("click", () => {
        st.contestedOutcome = val;
        rerenderModal();
      });
      return b;
    };
    const outcomeBtns = [
      mkOutcomeBtn("succeeded", "Succeeded"),
      mkOutcomeBtn("failed", "Failed")
    ];
    if (plan.optional) {
      outcomeBtns.push(mkOutcomeBtn("skipped", "Skip Contest & Activate", { "data-gm-contest-skip": "true" }));
    }
    bodyKids.push(_gmDetEl("div", { className: "gmModalPrepareRiderGroup", "data-gm-contest-block": contestKey }, [
      _gmDetEl("span", { className: "gmTargetFieldLabel" }, "Contested check outcome"),
      _gmDetEl("div", {
        className: "gmTargetQuickRow",
        role: "group",
        "aria-label": "Contested check outcome for " + grantTitle,
        "data-gm-contest-group": contestKey
      }, outcomeBtns)
    ]));

    if (!hasChoice) {
      // Pending hint rendered once in footerHint with [data-gm-contest-pending]
    } else if (fullOutcome === "succeeded" || isSkipChosen) {
      const okParts = [];
      if (plan.onSuccess.toggleEffect?.name) {
        const teNote = plan.onSuccess.toggleEffect.note ? interpolateRuleTokens(String(plan.onSuccess.toggleEffect.note), profile, session) : "";
        okParts.push("Applies " + plan.onSuccess.toggleEffect.name + (teNote ? (" \u2014 " + teNote) : ""));
      }
      if (plan.onSuccess.targetDebuff?.note) {
        const tdNote = interpolateRuleTokens(String(plan.onSuccess.targetDebuff.note), profile, session);
        if (tdNote && !okParts.some(p => p.includes(tdNote))) okParts.push(tdNote);
      } else if (plan.onSuccess.targetDebuff?.name) {
        okParts.push(String(plan.onSuccess.targetDebuff.name));
      }
      if (plan.onSuccess.condition) okParts.push("Applies " + plan.onSuccess.condition);
      if (!okParts.length && plan.onSuccess.summary) {
        okParts.push(interpolateRuleTokens(String(plan.onSuccess.summary), profile, session));
      }
      bodyKids.push(_gmDetEl("div", {
        className: "gmModalPrepareRiderSummaryText",
        "data-gm-contest-success-preview": contestKey
      }, (isSkipChosen ? "Skip Contest: " : "Succeeded: ") + (okParts.filter(Boolean).join(" \u00b7 ") || "Effect applied")));
    } else if (fullOutcome === "failed") {
      const failParts = [];
      if (plan.onFail.preview) failParts.push(plan.onFail.preview);
      if (plan.optional && plan.onSuccess.toggleEffect?.name) failParts.push("Stance " + plan.onSuccess.toggleEffect.name + " still activates");
      bodyKids.push(_gmDetEl("div", {
        className: "gmModalPrepareRiderSummaryText",
        "data-gm-contest-fail-preview": contestKey
      }, "Failed: " + (failParts.filter(Boolean).join(" · ") || "No bonus applied")));
    }
    if (!canAfford) {
      bodyKids.push(_gmDetEl("div", {
        className: "gmGuidedSubNote",
        role: "alert"
      }, "No uses remaining."));
    }
  } else {
    const res = st.contestedResult;
    const outcomeLines = [];
    if (res.summary) outcomeLines.push(res.summary);
    if (Array.isArray(res.effectsAdded) && res.effectsAdded.length) outcomeLines.push("Applied: " + res.effectsAdded.join(", "));
    if (Array.isArray(res.conditionsAdded) && res.conditionsAdded.length) outcomeLines.push("Conditions: " + res.conditionsAdded.join(", "));
    if (Array.isArray(res.effectsRemoved) && res.effectsRemoved.length) outcomeLines.push("Ended: " + res.effectsRemoved.join(", "));
    if (res.cooldownNote) outcomeLines.push("Cooldown: " + res.cooldownNote);
    if (res.zoneSpent && res.zoneSpent !== "free") outcomeLines.push("Spent " + res.zoneSpent + " slot");
    bodyKids.push(_gmDetEl("section", {
      id: "gmModalPostCommitSection",
      className: "gmModalPostCommitSection",
      "data-gm-contested-resolved": "true"
    }, [
      _gmDetEl("div", { className: "gmTargetOutcomeHead" }, [
        _gmDetEl("strong", { className: "gmTargetOutcomeTitle" }, "Resolved: " + grantTitle + " (" + (res.outcomeLabel || res.outcome) + ")"),
        typeof undoGmEncounter === "function" ? (() => {
          const uBtn = _gmDetEl("button", {
            type: "button",
            className: "gmTargetUndoBtn",
            "data-gm-target-undo": "true"
          }, "Undo");
          uBtn.addEventListener("click", () => {
            undoGmEncounter(enc.id);
            st.contestedCommitted = false;
            st.contestedResult = null;
            st.contestedOutcome = "";
            if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
            else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
            rerenderModal();
          });
          return uBtn;
        })() : null
      ]),
      _gmDetEl("ul", { className: "gmTargetOutcomeList" }, outcomeLines.map(line => _gmDetEl("li", null, line)))
    ]));
  }

  const cancelBtn = _gmDetEl("button", {
    type: "button",
    id: "gmModalDoneBtn",
    className: "gmTargetCloseBtn"
  }, isResolved ? "Done" : "Cancel");
  cancelBtn.addEventListener("click", () => closeGmActionResolutionModal({ restoreFocus: true }));

  const footerBtns = [cancelBtn];
  const footerHint = _gmDetEl("span", { className: "gmTargetFooterHint", role: "status" }, "");
  if (!isResolved) {
    const canCommit = hasChoice && canAfford;
    const applyBtn = _gmDetEl("button", {
      type: "button",
      id: "gmModalApplyBtn",
      className: "gmTargetApplyBtn",
      disabled: !canCommit,
      "data-gm-contest-blocked": !hasChoice ? "true" : null
    }, isSkipChosen ? "Skip & Activate" : "Commit Contest");
    applyBtn.addEventListener("click", () => {
      if (applyBtn.disabled) return;
      const res = executeGmStandaloneContestedCheck(actor.id, grant, {
        encounterId: enc.id,
        zone: zoneName,
        actorSkill: plan.selectedActorSkill || st.contestedActorSkill || "",
        outcome: isSkipChosen ? "failed" : fullOutcome,
        skipped: isSkipChosen,
        resourceMax: resMax,
        freeD4Fallback: Boolean(actionSpec.freeD4Fallback),
        freeD4Source: String(actionSpec.freeD4Source || "")
      });
      if (res && res.ok) {
        st.contestedCommitted = true;
        st.contestedResult = res;
        if (typeof _syncHostTopBarAndFeedback === "function") {
          _syncHostTopBarAndFeedback(res.summary || (grantTitle + " resolved."));
        }
        if (typeof scheduleGmWorkspaceRender === "function") scheduleGmWorkspaceRender();
        else if (typeof renderGmWorkspace === "function") renderGmWorkspace();
        rerenderModal();
      } else if (typeof _syncHostTopBarAndFeedback === "function") {
        _syncHostTopBarAndFeedback(res?.blockedReason || "Unable to resolve contested check.");
      }
    });
    if (!hasChoice) {
      footerHint.setAttribute("data-gm-contest-pending", String(grantTitle || "standalone").toLowerCase().replace(/[^a-z0-9]+/g, "_"));
      footerHint.textContent = "Choose Succeeded or Failed for contested check";
    } else if (!canAfford) {
      footerHint.textContent = "No uses remaining.";
    } else {
      footerHint.hidden = true;
    }
    footerBtns.push(applyBtn);
  } else {
    footerHint.hidden = true;
  }

  const zoneLabel = zoneName === "bonus" ? "Bonus Action" : (zoneName === "reaction" ? "Reaction" : (zoneName === "action" ? "Action" : "Special"));
  const headerEl = _gmDetEl("header", { className: "top dialogHeader gmActionModalHeader" }, [
    _gmDetEl("div", { className: "gmActionModalTitleWrap" }, [
      _gmDetEl("div", { className: "gmActionModalTitleRow" }, [
        _gmDetEl("h2", { id: "gmActionModalTitle", className: "gmActionModalTitle" }, grantTitle),
        _gmDetEl("span", { className: "gmTargetStatBadge is-save" }, zoneLabel)
      ]),
      _gmDetEl("div", { className: "gmTargetReadoutLine" }, (actor.name || "Actor") + " · " + zoneLabel)
    ]),
    closeBtn
  ]);
  const bodyEl = _gmDetEl("div", { className: "dialogBody gmActionModalBody" }, bodyKids);
  const footerEl = _gmDetEl("footer", { className: "dialogFooter" }, [
    footerHint,
    _gmDetEl("div", { className: "gmTargetFooterActions" }, footerBtns)
  ]);

  dlg.dataset.gmActiveStep = isResolved ? "result" : "contest";
  dlg.dataset.gmContestedStandalone = "true";
  dlg.replaceChildren(headerEl, bodyEl, footerEl);
  if (!dlg.open && typeof dlg.showModal === "function") {
    try { dlg.showModal(); } catch {}
  }
  return dlg;
}
