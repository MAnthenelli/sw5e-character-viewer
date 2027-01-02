let rest = null;

function hitDieHealing(profile, session, roll) {
  const scores = effectiveScores(profile, session);
  const hpEff = resolveHpEffects(profile, session);
  let con = modifier(scores.Constitution);
  for (const ab of (hpEff?.hitDieAbilityOverrides || [])) {
    const alt = modifier(scores[ab]);
    if (alt > con) con = alt;
  }
  const raw = Math.max(0, roll + con);
  const effMin = hpEff?.hitDieMin || 0;
  if (effMin > 0) return Math.max(raw, effMin);
  return raw;
}

function _applyRestTempForceGrants(profile, next) {
  const mods = (resolveResourceEffects(profile, next).pointPoolMods || [])
    .filter(m => String(m.pool || "").toLowerCase() === "force" && m.trigger === "shortOrLongRest" && m.tempGrant);
  if (!mods.length) return;
  const sc = effectiveScores(profile, next);
  for (const m of mods) {
    let tf = 0;
    if (m.tempGrant === "halfForceMod") {
      tf = Math.max(1, Math.floor(Math.max(modifier(sc.Wisdom), modifier(sc.Charisma)) / 2));
    } else if (Number.isFinite(Number(m.tempGrant))) {
      tf = Number(m.tempGrant);
    }
    if (tf > (next.tempForce || 0)) next.tempForce = tf;
  }
}

function resetResourcePool(next, id) {
  if (id === "forcePoints") next.forceUsed = 0;
  else if (id === "techPoints") next.techUsed = 0;
  else if (id === "tempForce") next.tempForce = 0;
  else if (id === "tempTech") next.tempTech = 0;
  else if (id === "superiority") next.superiorityUsed = 0;
  else if (id.startsWith("hlc:")) {
    if (!next.highLevelCasting) next.highLevelCasting = {level4: false, level5: false, level6: false, level7: false, level8: false, level9: false};
    next.highLevelCasting[id.slice(4)] = false;
  } else if (id === "statblock:legendary") {
    if (next.statblockState && typeof next.statblockState === "object") next.statblockState.legendaryUsed = 0;
  } else if (id.startsWith("statblock:rech:")) {
    if (next.statblockState?.rechargeSpent) delete next.statblockState.rechargeSpent[id.slice("statblock:rech:".length)];
  } else if (id.startsWith("statblock:lim:")) {
    if (next.statblockState?.limitedSpent) delete next.statblockState.limitedSpent[id.slice("statblock:lim:".length)];
  } else {
    next.spent[id] = 0;
    if (id === "calmAndCollected") next.spent.calm_and_collected = 0;
    if (id === "superiorityMasteryD4") next.spent.superiority_mastery_d4 = 0;
  }
}

function forceRecoveryAmount(profile, session) {
  return consularForceRecoveryAmount(profile, session);
}

function _applyPartialResourceRecovery(next, res, restKind) {
  const delta = Number(res?.restRestore?.[restKind]) || 0;
  if (!(delta > 0) || !next || !res?.id) return;
  if (!next.spent || typeof next.spent !== "object") next.spent = {};
  const rawSpent = next.spent[res.id];
  const curSpent = rawSpent !== undefined
    ? Math.max(0, Number(rawSpent) || 0)
    : Math.max(0, (Number(res.max) || 0) - (Number(res.value) || 0));
  next.spent[res.id] = Math.max(0, curSpent - delta);
}

function _compCollectStructuredPoolRecharge(comp) {
  const map = new Map();
  const sb = comp?.statblock || {};
  const scan = effs => {
    for (const ef of (Array.isArray(effs) ? effs : [])) {
      if (ef && ef.type === "resourcePool" && ef.id) {
        map.set(ef.id, {
          name: ef.name || ef.id,
          unit: typeof ef.unit === "string" ? ef.unit.trim() : "",
          recharge: ef.recharge || "long",
          restRestore: resolveResourcePoolRestRestore(ef),
          rechargeRate: ef.rechargeRate && typeof ef.rechargeRate === "object" ? ef.rechargeRate : null
        });
      } else if (ef && ef.type === "grantPower" && ef.power && Number(ef.freeCasts) > 0) {
        const gpId = "gpFree:" + normalizeName(ef.power);
        map.set(gpId, {
          name: ef.power + " (Free Cast)",
          unit: "",
          recharge: ef.recharge || "long",
          restRestore: null,
          rechargeRate: null
        });
      }
    }
  };
  scan(sb.effects);
  for (const list of [sb.traits, sb.actions, sb.bonusActions, sb.reactions]) {
    for (const item of (Array.isArray(list) ? list : [])) scan(item?.effects);
  }
  for (const tr of resolveCompanionSelectedTraits(comp)) {
    scan(tr?.effects);
  }
  return map;
}

function _compHasShortRestTechPool(comp) {
  const sb = comp?.statblock || {};
  const casting = Array.isArray(sb.casting) ? sb.casting : [];
  for (const blk of casting) {
    if (!blk || blk.innate) continue;
    if (String(blk.kind || "").toLowerCase() !== "tech") continue;
    if (!(Number(blk.points) > 0)) continue;
    const rch = String(blk.recharge || blk.resetOn || "short").toLowerCase();
    if (rch !== "long") return true;
  }
  const hasTechPoolMod = effs => (Array.isArray(effs) ? effs : []).some(ef =>
    ef && ef.type === "pointPoolMod" &&
    String(ef.pool || "").toLowerCase() === "tech" &&
    Number(ef.maxBonus) > 0 &&
    String(ef.recharge || "short").toLowerCase() !== "long"
  );
  if (hasTechPoolMod(sb.effects)) return true;
  for (const list of [sb.traits, sb.actions, sb.bonusActions, sb.reactions]) {
    if ((Array.isArray(list) ? list : []).some(it => hasTechPoolMod(it?.effects))) return true;
  }
  return resolveCompanionSelectedTraits(comp).some(tr => hasTechPoolMod(tr?.effects));
}

function _formatCompanionPartialPoolDeltas(compBefore, compAfter) {
  const deltas = [];
  const poolMap = _compCollectStructuredPoolRecharge(compBefore);
  for (const [pid, meta] of poolMap.entries()) {
    if (!meta || (meta.recharge !== "timed" && !meta.restRestore)) continue;
    const beforeSpent = Math.max(0, Number(compBefore?.spent?.[pid]) || 0);
    const afterSpent = Math.max(0, Number(compAfter?.spent?.[pid]) || 0);
    const gain = beforeSpent - afterSpent;
    if (gain > 0) {
      const unitSuffix = meta.unit ? (" " + meta.unit) : "";
      deltas.push(meta.name + " +" + gain + unitSuffix);
    }
  }
  return deltas;
}

function _companionHitDicePool(comp, profile = null, session = null) {
  if (!comp || typeof comp !== "object") {
    return { max: 0, dieSize: 0, conMod: 0, spent: 0, remaining: 0, effectiveMaxHp: 1 };
  }
  const core = computeCompanionCoreStats(comp, profile, session);
  const hpInfo = core?.hpInfo || computeCompanionMaxHp(comp, profile);
  let effectiveMaxHp = Number(core?.effectiveMaxHp);
  if (!Number.isFinite(effectiveMaxHp) || effectiveMaxHp < 1) {
    effectiveMaxHp = Number(hpInfo?.maxHp);
  }
  if (!Number.isFinite(effectiveMaxHp) || effectiveMaxHp < 1) {
    effectiveMaxHp = Math.max(1, Math.trunc(Number(comp.statblock?.hp?.average) || 1));
  } else {
    effectiveMaxHp = Math.max(1, Math.trunc(effectiveMaxHp));
  }
  let max = 0;
  let dieSize = 0;
  let conMod = 0;
  if (hpInfo?.mode === "hitDie") {
    max = Math.max(1, Math.trunc(Number(hpInfo.level) || 1));
    dieSize = Math.max(4, Math.min(12, Math.trunc(Number(hpInfo.hitDieSize) || 6)));
    conMod = Number(hpInfo.conMod) || 0;
  } else {
    const rawFormula = String(comp.statblock?.hp?.formula || "").trim();
    if (rawFormula) {
      try {
        const parsed = parseDiceFormula(rawFormula, { allowSuffix: true });
        if (parsed && parsed.count > 0 && parsed.die > 0) {
          max = Math.max(1, Math.trunc(parsed.count));
          dieSize = Math.max(4, Math.min(12, Math.trunc(parsed.die)));
        }
      } catch {}
    }
    const effCon = Number(core?.effectiveScores?.Constitution ?? comp.statblock?.scores?.Constitution);
    conMod = Number.isFinite(effCon) ? Math.floor((effCon - 10) / 2) : 0;
  }
  const rawSpent = Number.isFinite(Number(comp.hitDiceSpent)) ? Math.max(0, Math.trunc(Number(comp.hitDiceSpent))) : 0;
  const spent = max > 0 ? Math.min(max, rawSpent) : 0;
  return { max, dieSize, conMod, spent, remaining: Math.max(0, max - spent), effectiveMaxHp };
}

function longRestCompanion(comp, profile = null, session = null) {
  if (!comp || typeof comp !== "object") return;
  let maxHp;
  const core = computeCompanionCoreStats(comp, profile, session);
  if (core && Number.isFinite(Number(core.effectiveMaxHp))) maxHp = core.effectiveMaxHp;
  if (!Number.isFinite(maxHp)) {
    maxHp = computeCompanionMaxHp(comp, profile).maxHp;
  }
  if (!Number.isFinite(maxHp)) {
    const baseHp = Math.max(1, Number(comp.statblock?.hp?.average) || 1);
    const pcLvl = Number(profile?.level) || 1;
    const hpPer = comp.scaleWithPc && Number(comp.hpPerPcLevel) > 0 ? Number(comp.hpPerPcLevel) : 0;
    const manualHp = Number(comp.statModifiers?.hpMax) || 0;
    maxHp = Math.max(1, baseHp + (hpPer > 0 ? pcLvl * hpPer : 0) + manualHp);
  }
  comp.hp = maxHp;
  comp.temp = 0;
  comp.tempSource = "";
  comp.tempHpSource = null;
  comp.reactionUsed = false;
  const emptyRech = {};
  const emptyLim = {};
  comp.rechargeSpent = emptyRech;
  comp.limitedSpent = emptyLim;
  if (comp.statblockState && typeof comp.statblockState === "object") {
    comp.statblockState.rechargeSpent = emptyRech;
    comp.statblockState.limitedSpent = emptyLim;
    comp.statblockState.legendaryUsed = 0;
  }
  if (!comp.spent || typeof comp.spent !== "object") {
    comp.spent = {};
  } else {
    const poolMap = _compCollectStructuredPoolRecharge(comp);
    for (const pid of Object.keys(comp.spent)) {
      const meta = poolMap.get(pid);
      if (meta) {
        const rch = meta.recharge || "long";
        if (rch === "long" || rch === "short" || rch === "zeroMove") {
          delete comp.spent[pid];
        } else if (meta.restRestore?.long > 0) {
          const nextSpent = Math.max(0, (Number(comp.spent[pid]) || 0) - meta.restRestore.long);
          comp.spent[pid] = nextSpent;
        }
      } else {
        delete comp.spent[pid];
      }
    }
  }
  clearTempMaxPoolReductionsForRest(comp, "long");
  delete comp.restToolSpecialUsed;
  const hdPool = _companionHitDicePool(comp, profile, session);
  if (hdPool.max > 0) {
    const recover = Math.max(1, Math.floor(hdPool.max / 2));
    comp.hitDiceSpent = Math.max(0, hdPool.spent - recover);
  } else {
    comp.hitDiceSpent = 0;
  }
  comp.forceUsed = 0;
  comp.techUsed = 0;
  endConcentration(comp, "", { reason: "rest" });
  if (Array.isArray(comp.effects)) {
    comp.effects = comp.effects.filter(e => e && e.persistent);
  }
}

function shortRestCompanion(comp, profile = null) {
  if (!comp || typeof comp !== "object") return;
  comp.reactionUsed = false;
  clearTempMaxPoolReductionsForRest(comp, "short");
  delete comp.restToolSpecialUsed;
  const emptySrRech = {};
  comp.rechargeSpent = emptySrRech;
  if (comp.statblockState && typeof comp.statblockState === "object") {
    comp.statblockState.rechargeSpent = emptySrRech;
    if (comp.statblockState.limitedSpent && typeof comp.statblockState.limitedSpent === "object") {
      comp.limitedSpent = comp.statblockState.limitedSpent;
    } else if (comp.limitedSpent && typeof comp.limitedSpent === "object") {
      comp.statblockState.limitedSpent = comp.limitedSpent;
    }
  }
  if (_compHasShortRestTechPool(comp)) {
    comp.techUsed = 0;
  }
  if (comp.limitedSpent && typeof comp.limitedSpent === "object") {
    const sb = comp.statblock || {};
    const rawActs = Array.isArray(sb.actions) ? sb.actions : [];
    const orderedActs = [...rawActs.filter(a => a?.isMultiattack), ...rawActs.filter(a => !a?.isMultiattack)];
    const allTraits = [
      ...(Array.isArray(sb.traits) ? sb.traits : []),
      ...resolveCompanionSelectedTraits(comp)
    ];
    const groups = [
      ["act", orderedActs],
      ["bonus", sb.bonusActions || []],
      ["react", sb.reactions || []],
      ["trait", allTraits]
    ];
    for (const [pref, arr] of groups) {
      arr.forEach((item, idx) => {
        const isShortRestLimited = item?.cadence === "oncePerShortRest" ||
          (Array.isArray(item?.effects) && item.effects.some(e => e && e.type === "actionGrant" && e.cadence === "oncePerShortRest"));
        if (isShortRestLimited) {
          const slug = String(item?.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
          delete comp.limitedSpent[`${pref}:${slug || idx}:${idx}`];
        }
      });
    }
  }
  if (comp.spent && typeof comp.spent === "object") {
    const poolMap = _compCollectStructuredPoolRecharge(comp);
    for (const [pid, meta] of poolMap.entries()) {
      const rch = meta.recharge || "long";
      if (rch === "short" || rch === "zeroMove") {
        comp.spent[pid] = 0;
      } else if (meta.restRestore?.short > 0 && comp.spent[pid] !== undefined) {
        comp.spent[pid] = Math.max(0, (Number(comp.spent[pid]) || 0) - meta.restRestore.short);
      }
    }
  }
  if (Array.isArray(comp.effects) && comp.effects.length) {
    const expiredConcNames = new Set();
    comp.effects = comp.effects.filter(ef => {
      if (!ef || typeof ef !== "object") return false;
      const anchor = ef.durationSpec?.anchor || "";
      if (anchor === "untilShortRest" || anchor === "untilShortOrLongRest") {
        if (ef.fromConcentration && ef.name) expiredConcNames.add(normalizeName(ef.name));
        return false;
      }
      return true;
    });
    if (expiredConcNames.size) {
      for (const expName of expiredConcNames) {
        endConcentration(comp, expName, { reason: "rest" });
      }
    }
  }
}

function _normalizeRestRoll(entry, fallbackDie) {
  if (entry && typeof entry === "object") {
    const die = Number(entry.die) || fallbackDie || 8;
    const key = entry.key || ("d" + die);
    const roll = Number(entry.roll) || 0;
    return { die, key, roll };
  }
  const die = fallbackDie || 8;
  return { die, key: "d" + die, roll: Number(entry) || 0 };
}

function _clearExpiredRestTriggers(profile, next, restKind) {
  if (!profile || !next || profile.isStatblock) return;
  const kindNorm = String(restKind || "").toLowerCase();
  if (kindNorm === "long") {
    next.infusedItem = null;
  }
  if (next.restRollValues && typeof next.restRollValues === "object") {
    for (const spec of resolveRestTriggerChoices(profile, next, kindNorm)) {
      if (spec.rollMode === "recordRolls" && spec.featureName in next.restRollValues) {
        delete next.restRollValues[spec.featureName];
      }
    }
  }
}

function applyRestTriggerChoice(next, profile, spec, value) {
  if (!next || !spec) return;
  const rt = spec.restTrigger || {};
  const featName = spec.featureName || spec.sourceName || "";
  if (!featName) return;
  if (spec.rollMode === "recordRolls") {
    const sides = Math.max(2, Number(rt.dieSides) || 20);
    const rawArr = Array.isArray(value) ? value : [value];
    const clean = rawArr
      .map(v => Math.floor(Number(v)))
      .filter(v => Number.isFinite(v) && v >= 1 && v <= sides);
    if (clean.length) {
      next.restRollValues = next.restRollValues || {};
      next.restRollValues[featName] = clean;
    }
    return;
  }
  const pool = spec.targetPool || "archetypeChoice";
  if (pool === "infuseEquipment") {
    if (!value || value === "__none__" || value?.none) {
      next.infusedItem = null;
    } else if (typeof value === "object") {
      next.infusedItem = {
        itemId: value.itemId ?? value.id ?? null,
        itemName: value.itemName || value.name || "",
        bonus: Number(spec.infuseBonus) || Number(value.bonus) || 1
      };
    } else {
      const itemName = String(value);
      const match = (next.equipped || []).find(eq => normalizeName(eq.name) === normalizeName(itemName));
      next.infusedItem = {
        itemId: match?.id ?? null,
        itemName: match?.name || itemName,
        bonus: Number(spec.infuseBonus) || 1
      };
    }
    return;
  }
  if (pool === "techPowers") {
    next.techPowers = Array.isArray(next.techPowers) ? [...next.techPowers] : [];
    const swaps = Array.isArray(value?.swaps) ? value.swaps : (value && typeof value === "object" && value.add ? [value] : []);
    for (const sw of swaps) {
      if (!sw?.add) continue;
      if (sw.remove) {
        const idx = next.techPowers.findIndex(p => normalizeName(p) === normalizeName(sw.remove));
        if (idx >= 0) next.techPowers.splice(idx, 1, sw.add);
        else if (!next.techPowers.some(p => normalizeName(p) === normalizeName(sw.add))) next.techPowers.push(sw.add);
      } else if (!next.techPowers.some(p => normalizeName(p) === normalizeName(sw.add))) {
        next.techPowers.push(sw.add);
      }
    }
    return;
  }
  if (pool === "classOptions") {
    next.classOptions = Array.isArray(next.classOptions) ? [...next.classOptions] : [];
    const swaps = Array.isArray(value?.swaps) ? value.swaps : (value && typeof value === "object" && value.add ? [value] : []);
    for (const sw of swaps) {
      if (!sw?.add) continue;
      if (sw.remove) {
        const idx = next.classOptions.findIndex(o => normalizeName(o) === normalizeName(sw.remove));
        if (idx >= 0) next.classOptions.splice(idx, 1, sw.add);
        else if (!next.classOptions.some(o => normalizeName(o) === normalizeName(sw.add))) next.classOptions.push(sw.add);
        if (next.classOptionChoices && typeof next.classOptionChoices === "object") {
          const rmRule = typeof classOptionRule === "function" ? classOptionRule(sw.remove) : null;
          for (const k of Object.keys(next.classOptionChoices)) {
            if (normalizeName(k) === normalizeName(sw.remove)) {
              const prevPicks = next.classOptionChoices[k];
              delete next.classOptionChoices[k];
              if (rmRule?.choiceSpec) {
                syncGrantedRuleElementPool(next, prevPicks, [], rmRule.choiceSpec, { profile, excludeSource: { type: "classOption", name: k } });
              }
            }
          }
        }
      } else if (!next.classOptions.some(o => normalizeName(o) === normalizeName(sw.add))) {
        next.classOptions.push(sw.add);
      }
    }
    return;
  }
  const mapKey = pool === "classOptionChoice" ? "classOptionChoices" : "archetypeFeatureChoices";
  next[mapKey] = next[mapKey] || {};
  const prevPicks = Array.isArray(next[mapKey][featName]) ? [...next[mapKey][featName]] : [];
  const grantSpec = pool === "classOptionChoice"
    ? (typeof classOptionGrantSpec === "function" ? classOptionGrantSpec(featName, profile, next) : spec)
    : spec;
  if (value && typeof value === "object" && !Array.isArray(value) && (value.add || Array.isArray(value.swaps))) {
    const cur = [...prevPicks];
    const swaps = Array.isArray(value.swaps) ? value.swaps : [value];
    for (const sw of swaps) {
      if (!sw?.add) continue;
      if (Number.isInteger(sw.replaceIndex) && sw.replaceIndex >= 0 && sw.replaceIndex < cur.length) {
        cur[sw.replaceIndex] = sw.add;
      } else if (sw.remove) {
        const idx = cur.findIndex(x => normalizeName(x) === normalizeName(sw.remove));
        if (idx >= 0) cur[idx] = sw.add;
        else cur.push(sw.add);
      } else if (cur.length === 1 && Number(spec.count || 1) === 1) {
        cur[0] = sw.add;
      } else {
        cur.push(sw.add);
      }
    }
    next[mapKey][featName] = cur;
    if (ruleElementGrantSpecInfo(grantSpec)) {
      syncGrantedRuleElementPool(next, prevPicks, cur, grantSpec, {
        profile,
        excludeSource: { type: pool === "classOptionChoice" ? "classOption" : "archetypeFeature", name: featName }
      });
    }
    return;
  }
  if (value) {
    const nextPicks = Array.isArray(value) ? [...value] : [value];
    next[mapKey][featName] = nextPicks;
    if (ruleElementGrantSpecInfo(grantSpec)) {
      syncGrantedRuleElementPool(next, prevPicks, nextPicks, grantSpec, {
        profile,
        excludeSource: { type: pool === "classOptionChoice" ? "classOption" : "archetypeFeature", name: featName }
      });
    }
  }
}

function _applyRestChoicesMap(next, profile, restKind, restChoices) {
  if (!restChoices || typeof restChoices !== "object") return;
  const activeSpecs = resolveRestTriggerChoices(profile, next, restKind);
  const byName = new Map(activeSpecs.map(s => [normalizeName(s.featureName), s]));
  for (const [featName, val] of Object.entries(restChoices)) {
    if (val === undefined) continue;
    const spec = byName.get(normalizeName(featName));
    if (spec) {
      applyRestTriggerChoice(next, profile, spec, val);
    } else if (val) {
      next.archetypeFeatureChoices = next.archetypeFeatureChoices || {};
      next.archetypeFeatureChoices[featName] = Array.isArray(val) ? val : [val];
    }
  }
}

function longRestOutcome(session, profile, provisions, restChoices = null) {
  const next = structuredClone(session);
  next.playerCombat = null;
  next.reactionUsed = false;
  startWeaponTurn(next);
  endRage(next, { profile, reason: "rest" });
  endConcentration(next, "", { reason: "rest", profile });
  delete next.innateConcentrationEnded;
  delete next.endedInnateConcentrations;
  if (provisions && !conditionState(next).dead) {
    const exhStep = 1 + (exhaustionReductionBonus(profile, next));
    next.exhaustion = Math.max(0, next.exhaustion - exhStep);
  }
  next.effects = next.effects.filter(effect => effect.persistent);
  next.consumableEffects = [];
  recoverHP(next, hitPointMaximum(profile, next) - next.hp, hitPointMaximum(profile, next));
  next.temp = 0;
  next.tempSource = "";
  next.tempHpSource = null;
  next.tempForce = 0;
  next.tempTech = 0;
  clearTempMaxPoolReductionsForRest(next, "long");
  delete next.restToolSpecialUsed;
  for (const res of characterResources(profile, next)) {
    if (res.id === "power_surge") {
      next.spent.power_surge = Math.max(0, res.max - 1);
    } else if (res.resetOn === "long" || res.resetOn === "short" || res.resetOn === "zeroMove") {
      resetResourcePool(next, res.id);
    } else if (res.restRestore?.long > 0) {
      _applyPartialResourceRecovery(next, res, "long");
    }
  }
  if (profile?.isStatblock && next.statblockState && typeof next.statblockState === "object") {
    next.statblockState.rechargeSpent = {};
    next.statblockState.legendaryUsed = 0;
    next.statblockState.limitedSpent = {};
    if (Array.isArray(profile.statblock?.components)) {
      if (!next.statblockState.componentHp || typeof next.statblockState.componentHp !== "object") {
        next.statblockState.componentHp = {};
      }
      for (const comp of profile.statblock.components) {
        if (comp?.name && comp.hp?.average) next.statblockState.componentHp[comp.name] = comp.hp.average;
      }
    }
  }
  if (!profile?.isStatblock && Array.isArray(next.companions) && next.companions.length) {
    for (const comp of next.companions) longRestCompanion(comp, profile, next);
  }
  if (Array.isArray(next.deployables) && next.deployables.length) {
    if (typeof applyRestToDeployables === "function") next.deployables = applyRestToDeployables(next.deployables, "long").next;
  }
  if ("frenzy" in (next.spent || {})) next.spent.frenzy = 0;
  if (next.spent?.relentlessRage) next.spent.relentlessRage = 0;
  const hdTotalMax = hitDiceState(profile, next).totalMax;
  const hdGain = Math.max(1, Math.floor(Math.max(1, hdTotalMax) / 2));
  recoverHitDice(next, profile, hdGain);
  next.reckless = false;
  next.castingRiderLedger = typeof resetCastingRiderLedgerPure === "function" ? resetCastingRiderLedgerPure(next).ledger : { powers: {}, creatures: {} };
  _applyRestTempForceGrants(profile, next);
  _clearExpiredRestTriggers(profile, next, "long");
  _applyRestChoicesMap(next, profile, "long", restChoices);
  return next;
}

function shortRestOutcome(session, profile, rolls, useForceRecovery = false, useTimelessVessel = false, useVigorousVirility = false, restChoices = null, companionHitDice = null) {
  const next = structuredClone(session);
  next.playerCombat = null;
  next.reactionUsed = false;
  startWeaponTurn(next);
  endRage(next, { profile, reason: "rest" });
  delete next.innateConcentrationEnded;
  delete next.endedInnateConcentrations;
  next.castingRiderLedger = typeof resetCastingRiderLedgerPure === "function" ? resetCastingRiderLedgerPure(next).ledger : { powers: {}, creatures: {} };
  if (next.spent?.relentlessRage) next.spent.relentlessRage = 0;
  if (!profile?.isStatblock && Array.isArray(next.companions) && next.companions.length) {
    for (const comp of next.companions) {
      shortRestCompanion(comp, profile);
      const spend = companionHitDice && comp?.id ? companionHitDice[comp.id] : null;
      if (spend && typeof spend === "object") {
        const pool = _companionHitDicePool(comp, profile, next);
        const diceToSpend = pool.remaining > 0
          ? Math.min(pool.remaining, Math.max(0, Math.trunc(Number(spend.dice) || 0)))
          : 0;
        const healTotal = Math.max(0, Math.trunc(Number(spend.healing) || 0));
        if (diceToSpend > 0) {
          comp.hitDiceSpent = Math.min(pool.max, pool.spent + diceToSpend);
          if (healTotal > 0) {
            const curHp = Math.max(0, Math.trunc(Number(comp.hp) || 0));
            comp.hp = Math.min(pool.effectiveMaxHp, curHp + healTotal);
          }
        }
      }
    }
  }
  if (Array.isArray(next.deployables) && next.deployables.length) {
    if (typeof applyRestToDeployables === "function") next.deployables = applyRestToDeployables(next.deployables, "short").next;
  }
  const normRolls = (rolls || []).map(r => _normalizeRestRoll(r, profile.hitDie || 8));
  const healing = normRolls.reduce((total, r) => total + hitDieHealing(profile, session, r.roll), 0);
  for (const r of normRolls) {
    spendAnyHitDie(next, profile, r.key);
  }
  recoverHP(next, healing, hitPointMaximum(profile, next));
  const monkLvl = classLevelOf(profile, "Monk");
  const availAfterRolls = hitDiceState(profile, next).totalCurrent;
  if (useTimelessVessel && monkLvl >= 15 && availAfterRolls > 0) {
    const slowedEntry = (next.effects || []).find(e => normalizeName(e.name) === "slowed" && (e.level || e.value || 1) > 0);
    const preferSlowed = useTimelessVessel === "slowed";
    const removeSlowed = () => {
      spendAnyHitDie(next, profile);
      const curLvl = Number(slowedEntry.level || slowedEntry.value || 1);
      if (curLvl <= 1) next.effects = next.effects.filter(e => e !== slowedEntry);
      else { slowedEntry.level = curLvl - 1; slowedEntry.value = curLvl - 1; }
    };
    const removeExhaustion = () => {
      spendAnyHitDie(next, profile);
      const exhStep = 1 + (exhaustionReductionBonus(profile, next));
      next.exhaustion = Math.max(0, (next.exhaustion || 0) - exhStep);
    };
    if (preferSlowed && slowedEntry) {
      removeSlowed();
    } else if ((next.exhaustion || 0) > 0) {
      removeExhaustion();
    } else if (slowedEntry) {
      removeSlowed();
    }
  }
  const exhRestEff = collectCharacterEffects(profile, next).find(e => e.restEffect === "removeExhaustionHitDie");
  const exhPoolId = exhRestEff?.resourceId || "feat_vigorous_virility_exhaustion";
  const availForVV = hitDiceState(profile, next).totalCurrent;
  if (useVigorousVirility && exhRestEff && !(next.spent?.[exhPoolId] > 0) && availForVV > 0 && (next.exhaustion || 0) > 0) {
    spendAnyHitDie(next, profile);
    const exhStep = 1 + (exhaustionReductionBonus(profile, next));
    next.exhaustion = Math.max(0, (next.exhaustion || 0) - exhStep);
    next.spent[exhPoolId] = 1;
  }
  clearTempMaxPoolReductionsForRest(next, "short");
  delete next.restToolSpecialUsed;
  for (const res of characterResources(profile, next)) {
    if (res.id === "power_surge") {
      if (res.value <= 0) next.spent.power_surge = Math.max(0, res.max - 1);
    } else if (res.resetOn === "short" || res.resetOn === "zeroMove") {
      resetResourcePool(next, res.id);
    } else if (res.restRestore?.short > 0) {
      _applyPartialResourceRecovery(next, res, "short");
    }
  }
  if (profile?.isStatblock && next.statblockState && typeof next.statblockState === "object") {
    next.statblockState.rechargeSpent = {};
    next.statblockState.legendaryUsed = 0;
  }
  if (useForceRecovery && characterTraits(profile, next).isConsular && !(next.spent.forceRecovery > 0)) {
    const gain = forceRecoveryAmount(profile, next);
    next.forceUsed = Math.max(0, (next.forceUsed || 0) - gain);
    next.spent.forceRecovery = 1;
  }
  _applyRestTempForceGrants(profile, next);
  _clearExpiredRestTriggers(profile, next, "short");
  _applyRestChoicesMap(next, profile, "short", restChoices);
  return next;
}

function _renderRestKeypad(dieSides, disabled) {
  const hdChips = getElementById("hitDieChips");
  if (!hdChips) return;
  if (Number(hdChips.dataset.dieSides) !== dieSides) {
    hdChips.replaceChildren();
    hdChips.dataset.dieSides = String(dieSides);
    for (let i = 1; i <= dieSides; i++) {
      const btn = appendText(hdChips, "button", String(i));
      btn.type = "button";
      btn.className = "dieKeyBtn";
      btn.setAttribute("aria-label", "Record roll of " + i);
      btn.addEventListener("click", () => addRestDie(i));
    }
  }
  for (const b of hdChips.querySelectorAll("button")) b.disabled = disabled;
}

function _renderRestOnlyPools(profile, session, preview, isLong) {
  const host = getElementById("restOnlyPools");
  if (!host) return;
  host.replaceChildren();
  const curList = restOnlyResources(profile, session);
  if (!curList.length) {
    host.hidden = true;
    return;
  }
  const nextList = preview
    ? (restOnlyResources(profile, preview))
    : curList;
  const nextById = new Map(nextList.map(r => [r.id, r]));

  const items = [];
  const hdPools = curList.filter(r => Boolean(r.isHitDiePool));
  const nonHdPools = curList.filter(r => !r.isHitDiePool);

  if (isLong && hdPools.length) {
    const hdBefore = hitDiceState(profile, session);
    const hdAfter = preview ? hitDiceState(profile, preview) : hdBefore;
    if (hdBefore && hdBefore.pools?.length) {
      const beforeTxt = hdBefore.pools.map(p => p.current + "/" + p.max + " " + p.key).join(" · ");
      const afterTxt = hdAfter && hdAfter.pools?.length ? hdAfter.pools.map(p => p.current + "/" + p.max + " " + p.key).join(" · ") : beforeTxt;
      items.push({
        id: "hitDice",
        label: "Hit Dice",
        tag: "Long Rest",
        countText: beforeTxt !== afterTxt ? (beforeTxt + " → " + afterTxt) : beforeTxt,
        note: beforeTxt !== afterTxt ? "Recovering on Long Rest" : "Full",
        interactive: false
      });
    }
  }

  for (const res of nonHdPools) {
    const nxt = nextById.get(res.id) || res;
    const tag = res.resetOn === "short" ? "Short Rest" : res.resetOn === "long" ? "Long Rest" : res.resetOn === "timed" ? "Timed" : "";
    const unitSuffix = res.unit ? (" " + res.unit) : "";
    const curStr = res.value + "/" + res.max + unitSuffix;
    const nxtStr = nxt.value + "/" + nxt.max + unitSuffix;
    let note = "";
    if (nxt.value > res.value) {
      const delta = nxt.value - res.value;
      if (nxt.value < res.max || res.restRestore || res.unit) {
        note = "+" + delta + unitSuffix + (isLong ? " on Long Rest" : " on Short Rest");
      } else {
        note = isLong ? "Restores on Long Rest" : "Restores on Short Rest";
      }
    } else if (nxt.value < res.value) {
      note = "Using on this rest";
    } else if (res.value <= 0) {
      note = res.resetOn === "short"
        ? "Spent · resets on Short Rest"
        : res.resetOn === "timed"
          ? (res.note || "Spent · timed recharge")
          : "Spent · resets on Long Rest";
    } else if (!isLong && res.id === "forceRecovery" && !(session.forceUsed > 0)) {
      note = "Ready · Force Points full";
    } else if (!isLong && res.id === "feat_vigorous_virility_exhaustion" && !(session.exhaustion > 0)) {
      note = "Ready · no exhaustion";
    } else {
      note = "Ready";
    }
    const isDedicated = res.id === "forceRecovery" || res.id === "feat_vigorous_virility_exhaustion";
    items.push({
      id: res.id,
      label: res.label,
      tag,
      countText: nxt.value !== res.value ? (curStr + " → " + nxtStr) : curStr,
      note,
      interactive: !isLong && !isDedicated,
      value: res.value,
      max: res.max
    });
  }

  if (!items.length) {
    host.hidden = true;
    return;
  }
  host.hidden = false;
  for (const it of items) {
    const row = appendText(host, "div", "");
    row.className = "restOnlyPoolRow";
    row.dataset.restPoolId = it.id;
    const left = appendText(row, "div", "");
    left.className = "restOnlyPoolMeta";
    const head = appendText(left, "div", "");
    head.className = "restOnlyPoolHead";
    appendText(head, "span", it.label).className = "restOnlyPoolLabel";
    if (it.tag) {
      const badge = appendText(head, "span", it.tag);
      badge.className = "restOnlyPoolTag";
    }
    if (it.note) {
      appendText(left, "span", it.note).className = "restOnlyPoolNote muted";
    }
    const right = appendText(row, "div", "");
    right.className = "restOnlyPoolRight";
    appendText(right, "span", it.countText).className = "restOnlyPoolCount";
    if (it.interactive && typeof changePip === "function") {
      const btn = appendText(right, "button", it.value > 0 ? "Use" : "Restore");
      btn.type = "button";
      btn.className = "restOnlyPoolBtn";
      btn.addEventListener("click", () => {
        changePip(it.id, it.value > 0 ? Math.max(0, it.value - 1) : it.max);
        restSummary();
      });
    }
  }
}

/**
 * Builds deduplicated Long Rest Maintenance Mode summary lines for attached
 * droid companions. Excludes turrets/constructs even when they share
 * biologyRule.kind === "droid" for non-maintenance traits.
 * @param {any} session
 * @param {any} profile
 * @returns {string[]}
 */
function _resolveDroidCompanionMaintenanceNotes(session, profile) {
  const comps = Array.isArray(session?.companions) ? session.companions : [];
  if (!comps.length) return [];
  const out = [];
  const fallbackText = "Spend 3 hours performing routine maintenance during a Long Rest (disadvantage on Wisdom (Perception) checks).";
  for (const comp of comps) {
    if (!comp || typeof comp !== "object") continue;
    const compKind = String(comp.kind || "").trim().toLowerCase();
    const creatureType = String(comp.statblock?.creatureType || comp.statblock?.type || "").trim().toLowerCase();
    const traits = [
      ...(Array.isArray(comp.statblock?.traits) ? comp.statblock.traits : []),
      ...resolveCompanionSelectedTraits(comp)
    ];
    const hasDroidBiology = traits.some(tr =>
      Array.isArray(tr?.effects) && tr.effects.some(ef => ef?.type === "biologyRule" && ef.kind === "droid")
    );
    const isExplicitDroid = compKind === "droid" || compKind === "tracker_droid" || creatureType === "droid";
    const isNonDroidConstruct = compKind === "turret" || creatureType === "construct";
    if (!isExplicitDroid && !(hasDroidBiology && !isNonDroidConstruct)) continue;

    const compName = String(comp.name || comp.statblock?.name || "Droid companion").trim();
    const seen = new Set();
    let emittedMaintenance = false;
    for (const tr of traits) {
      for (const ef of (Array.isArray(tr?.effects) ? tr.effects : [])) {
        if (!ef || ef.type !== "contextualNote") continue;
        if (ef.surface !== "rests") continue;
        if (ef.restKind && ef.restKind !== "long") continue;
        const title = String(ef.title || tr.name || "Maintenance Mode").trim();
        const rawText = String(ef.text || "").trim();
        if (!rawText) continue;
        const txt = interpolateRuleTokens(rawText, profile, session);
        const key = `${normalizeName(title)}|${normalizeName(txt)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(`${compName}: ${title} — ${txt}`);
        if (normalizeName(title).includes("maintenance") || normalizeName(txt).includes("maintenance")) {
          emittedMaintenance = true;
        }
      }
    }
    if (!emittedMaintenance) {
      out.push(`${compName}: Maintenance Mode — ${fallbackText}`);
    }
  }
  return out;
}

function restSummary() {
  const {profile, session} = app.character;
  const long = rest.kind === "long";
  const list = getElementById("restSummary");
  list.replaceChildren();
  const summary = text => appendText(list, "li", text);
  const scores = effectiveScores(profile, session);
  const constitution = modifier(scores.Constitution);
  const normRolls = rest.rolls.map(r => _normalizeRestRoll(r, profile.hitDie || 8));
  const healing = normRolls.reduce((total, r) => total + hitDieHealing(profile, session, r.roll), 0);

  if (long) {
    const next = longRestOutcome(session, profile, getElementById("restProvisions").checked);
    summary("HP " + session.hp + " → " + next.hp);
    if (session.temp) summary("Clear " + session.temp + " temporary HP");
    const nextResById = new Map(characterResources(profile, next).map(r => [r.id, r]));
    for (const res of characterResources(profile, session)) {
      if (res.isHitDiePool || res.id === "tempForce" || res.id === "tempTech") continue;
      const nxt = nextResById.get(res.id);
      const diff = nxt ? (nxt.value - res.value) : 0;
      if (diff > 0) {
        const unitSuffix = res.unit ? (" " + res.unit) : "";
        summary("Restore " + diff + unitSuffix + " " + res.label);
      }
    }
    if (profile?.isStatblock && Array.isArray(profile.statblock?.components)) {
      for (const comp of profile.statblock.components) {
        if (!comp?.name || !comp.hp?.average) continue;
        const curCompHp = session.statblockState?.componentHp?.[comp.name];
        if (Number.isFinite(curCompHp) && curCompHp < comp.hp.average) {
          summary("Restore " + comp.name + " HP " + curCompHp + " → " + comp.hp.average);
        }
      }
    }
    if (session.spent.frenzy) summary("Reset Frenzy uses");
    if (session.spent.relentlessRage) summary("Reset Relentless Rage DC to 10");
    const hdBefore = hitDiceState(profile, session);
    const hdAfter = hitDiceState(profile, next);
    if (hdBefore && hdAfter && hdBefore.isMultiDie) {
      const changed = hdBefore.pools
        .map(p => ({ key: p.key, before: p.current, after: hdAfter.pools.find(x => x.key === p.key)?.current ?? p.current }))
        .filter(x => x.before !== x.after);
      if (changed.length) {
        const totalRec = changed.reduce((s, x) => s + (x.after - x.before), 0);
        summary("Hit Dice · " + changed.map(x => x.key + " " + x.before + " → " + x.after).join(", ") + " (+" + totalRec + " recovered)");
      }
    } else if (session.hitDice !== next.hitDice) {
      summary("Hit Dice " + session.hitDice + " → " + next.hitDice);
    }
    if (session.rage) summary("End Rage" + (session.rage.frenzy ? " and Frenzy" : ""));
    const activeConcs = activeConcentrations(session);
    if (activeConcs.length) summary("End Concentration (" + activeConcs.join(", ") + ")");
    if (session.exhaustion !== next.exhaustion) summary("Exhaustion " + session.exhaustion + " → " + next.exhaustion);
    if (session.effects.length !== next.effects.length) summary("Clear effects marked to end on a Long Rest");
    if ((session.consumableEffects || []).length) summary("Clear active consumable effects");
    if (!profile?.isStatblock && Array.isArray(session.companions) && session.companions.length) {
      const compLines = [];
      session.companions.forEach((c, i) => {
        const nc = next.companions?.[i];
        if (!c || !nc) return;
        const spentChanged = JSON.stringify(c.spent || {}) !== JSON.stringify(nc.spent || {});
        const hdBeforeC = _companionHitDicePool(c, profile, session);
        const hdAfterC = _companionHitDicePool(nc, profile, next);
        const hdChanged = hdBeforeC.spent !== hdAfterC.spent;
        const changed = c.hp !== nc.hp || (c.temp || 0) > 0 || c.reactionUsed || hdChanged ||
          Object.keys(c.rechargeSpent || {}).length > 0 || Object.keys(c.limitedSpent || {}).length > 0 ||
          spentChanged ||
          (c.effects || []).length !== (nc.effects || []).length ||
          (Number(c.forceUsed) || 0) > 0 || (Number(c.techUsed) || 0) > 0 || Boolean(c.concentration);
        if (!changed) return;
        const partialDeltas = _formatCompanionPartialPoolDeltas(c, nc);
        if (hdChanged) {
          partialDeltas.push("Hit Dice " + hdBeforeC.remaining + " → " + hdAfterC.remaining);
        }
        const nm = c.name || "Companion";
        compLines.push(partialDeltas.length ? (nm + " (" + partialDeltas.join(", ") + ")") : nm);
      });
      if (compLines.length) {
        summary("Companions · Restore " + compLines.join(", ") + " (full HP, Recharge & uses)");
      }
    }
    if (conditionState(next).weakened && session.hp < hitPointMaximum(profile, next)) summary("Weakened halves HP recovered");
    _renderRestOnlyPools(profile, session, next, true);
    const noRecEl = getElementById("restNoRecovery");
    if (noRecEl) {
      const hideNoRec = list.childElementCount > 1 || session.hp !== next.hp;
      noRecEl.hidden = hideNoRec;
      noRecEl.textContent = hideNoRec ? "" : "HP and tracked resources are already full.";
    }
  } else {
    let srOtherStartIdx = 0;
    const frBox = getElementById("restForceRecovery");
    const useFR = Boolean(rest.canForceRecovery && (!frBox || frBox.checked));
    rest.forceRecovery = useFR;
    if (useFR) {
      const gain = Math.min(session.forceUsed || 0, forceRecoveryAmount(profile, session));
      summary("Force Recovery · Restore " + gain + " Force Points (once per Long Rest)");
    }
    const hdBase = hitDiceState(profile, session);
    const tvBox = getElementById("restTimelessVessel");
    const tvSel = getElementById("restTimelessVesselTarget");
    const hasTVDice = (hdBase.totalCurrent - normRolls.length) > 0;
    if (tvBox) {
      tvBox.disabled = !hasTVDice;
      if (!hasTVDice && tvBox.checked) tvBox.checked = false;
    }
    const tvChoice = (tvSel && !tvSel.hidden && tvSel.dataset?.value === "slowed") ? "slowed" : ((session.exhaustion || 0) > 0 ? "exhaustion" : "slowed");
    const useTV = Boolean(rest.canTimelessVessel && tvBox && tvBox.checked && hasTVDice) ? tvChoice : false;
    rest.timelessVessel = useTV;
    if (useTV) {
      const tvTarget = useTV === "slowed" ? "1 level of Slowed" : "1 level of Exhaustion";
      summary("Timeless Vessel · Spend 1 Hit Die to remove " + tvTarget);
    }
    if (session.rage) {
      summary("End Rage" + (session.rage.frenzy ? " and Frenzy" : "") +
        (session.rage.exhaustionDue ? " · Gain 1 exhaustion" : ""));
    }
    if (session.spent.relentlessRage) summary("Reset Relentless Rage DC to 10");
    const restHitDieMin = resolveHpEffects(profile, session).hitDieMin || 0;
    if (restHitDieMin > 0) {
      summary("Hit Die floor · Minimum " + restHitDieMin + " HP per Hit Die");
    }
    const vvBox = getElementById("restVigorousVirility");
    const useVV = Boolean(rest.canVigorousVirility && vvBox && vvBox.checked && (hdBase.totalCurrent - normRolls.length - (useTV ? 1 : 0)) > 0);
    rest.vigorousVirility = useVV;
    if (useVV) {
      summary((rest.exhRestSource || "Short Rest Recovery") + " · Spend 1 Hit Die to remove 1 level of Exhaustion (once per Long Rest)");
    }
    const preview = shortRestOutcome(session, profile, rest.rolls, useFR, useTV, useVV, null, rest.companionHitDice);
    const srNextResById = new Map(characterResources(profile, preview).map(r => [r.id, r]));
    for (const res of characterResources(profile, session)) {
      if (res.isHitDiePool || res.id === "tempForce" || res.id === "tempTech") continue;
      if (useFR && res.id === "forcePoints") continue;
      const nxt = srNextResById.get(res.id);
      const diff = nxt ? (nxt.value - res.value) : 0;
      if (diff > 0) {
        const unitSuffix = res.unit ? (" " + res.unit) : "";
        const li = document.createElement("li");
        li.textContent = (res.resetOn === "timed" || res.restRestore)
          ? ("+" + diff + unitSuffix + " " + res.label)
          : ("Restore " + diff + unitSuffix + " " + res.label);
        const refNode = list.children[srOtherStartIdx] || null;
        if (refNode) list.insertBefore(li, refNode);
        else list.append(li);
        srOtherStartIdx++;
      }
    }
    if (!profile?.isStatblock && Array.isArray(session.companions) && session.companions.length) {
      const compLines = [];
      session.companions.forEach((c, i) => {
        const nc = preview.companions?.[i];
        if (!c || !nc) return;
        const hdBeforeC = _companionHitDicePool(c, profile, session);
        const hdAfterC = _companionHitDicePool(nc, profile, preview);
        const diceSpent = Math.max(0, hdAfterC.spent - hdBeforeC.spent);
        const healedHp = Math.max(0, (Number(nc.hp) || 0) - (Number(c.hp) || 0));
        const changed = Boolean(c.reactionUsed) || diceSpent > 0 || healedHp > 0 ||
          Object.keys(c.rechargeSpent || {}).length !== Object.keys(nc.rechargeSpent || {}).length ||
          JSON.stringify(c.limitedSpent || {}) !== JSON.stringify(nc.limitedSpent || {}) ||
          JSON.stringify(c.spent || {}) !== JSON.stringify(nc.spent || {}) ||
          (c.effects || []).length !== (nc.effects || []).length ||
          (Number(c.techUsed) || 0) !== (Number(nc.techUsed) || 0);
        if (!changed) return;
        const partialDeltas = _formatCompanionPartialPoolDeltas(c, nc);
        if (diceSpent > 0) {
          const dieWord = diceSpent === 1 ? "Hit Die" : "Hit Dice";
          partialDeltas.push((healedHp > 0 ? ("+" + healedHp + " HP, ") : "") + diceSpent + " " + dieWord);
        }
        const nm = c.name || "Companion";
        compLines.push(partialDeltas.length ? (nm + ": " + partialDeltas.join(", ")) : nm);
      });
      if (compLines.length) {
        summary("Companions · Reset Recharge, reactions & short-rest uses (" + compLines.join("; ") + ")");
      }
    }
    const hdAfter = hitDiceState(profile, preview);
    const leftover = hdAfter.totalCurrent;

    // Ensure selectedDieKey points to a valid pool with remaining dice (or first pool if all 0)
    if (!rest.selectedDieKey || !hdAfter.pools.some(p => p.key === rest.selectedDieKey)) {
      rest.selectedDieKey = (hdAfter.pools.find(p => p.current > 0) || hdAfter.pools[0])?.key || ("d" + (profile.hitDie || 8));
    }
    let activePool = hdAfter.pools.find(p => p.key === rest.selectedDieKey) || hdAfter.pools[0];
    if (activePool && activePool.current <= 0 && leftover > 0) {
      const fallbackPool = hdAfter.pools.find(p => p.current > 0);
      if (fallbackPool) {
        rest.selectedDieKey = fallbackPool.key;
        activePool = fallbackPool;
      }
    }
    const activeDie = activePool?.die || profile.hitDie || 8;
    const activeRem = activePool?.current || 0;

    const selWrap = getElementById("hitDiePoolSelector");
    if (selWrap) {
      selWrap.replaceChildren();
      selWrap.hidden = !hdAfter.isMultiDie;
      const existingPoolHint = getElementById("restHitDiePoolHint");
      if (existingPoolHint) existingPoolHint.remove();
      if (hdAfter.isMultiDie) {
        const exhaustedChips = [];
        const exhaustedKeys = [];
        for (const p of hdAfter.pools) {
          const chip = appendText(selWrap, "button", p.key + " (" + p.current + "/" + p.max + ")");
          chip.type = "button";
          chip.setAttribute("aria-pressed", String(p.key === rest.selectedDieKey));
          chip.disabled = p.current <= 0;
          if (p.current <= 0) {
            exhaustedChips.push(chip);
            exhaustedKeys.push(p.key);
          }
          chip.addEventListener("click", () => {
            rest.selectedDieKey = p.key;
            restSummary();
          });
        }
        if (exhaustedChips.length && typeof attachInlineDisabledHint === "function") {
          const keyList = exhaustedKeys.length > 2
            ? exhaustedKeys.slice(0, -1).join(", ") + ", or " + exhaustedKeys[exhaustedKeys.length - 1]
            : exhaustedKeys.join(" or ");
          attachInlineDisabledHint(exhaustedChips, "restHitDiePoolHint", {
            container: selWrap.parentElement,
            before: selWrap.nextElementSibling,
            initialText: "No " + keyList + " Hit Dice remaining"
          });
        }
      }
    }

    const maxHpNow = hitPointMaximum(profile, session);
    getElementById("restDiceRemaining").textContent = hdAfter.isMultiDie
      ? (hdAfter.pools.map(p => p.current + "/" + p.max + " " + p.key).join(" · ") + " available")
      : (leftover + "/" + hdAfter.totalMax + " available");
    const healedNow = Math.max(0, preview.hp - session.hp);
    const fEl = getElementById("restHitDieFormula");
    if (fEl) fEl.textContent = "1d" + activeDie + (constitution ? (constitution > 0 ? " + " + constitution : " − " + Math.abs(constitution)) + " (Constitution)" : "");
    getElementById("restHealingPreview").textContent = normRolls.length ? ("+" + healedNow + " HP") : "— HP";
    const impEl = getElementById("restHpImpact");
    if (impEl) impEl.textContent = "HP " + session.hp + " → " + preview.hp + " / " + maxHpNow;
    const prEl = getElementById("restHitDiePrompt");
    if (prEl) prEl.textContent = "Hit Die roll (1d" + activeDie + ") — type, roll, or tap a value";
    const hdIn = getElementById("restHitDieInput");
    if (hdIn) { hdIn.max = String(activeDie); hdIn.disabled = !activeRem; }
    const addBtn = getElementById("addRestHitDieBtn");
    if (addBtn) addBtn.disabled = !activeRem;
    const rollBtn = getElementById("rollHitDie");
    if (rollBtn) {
      rollBtn.textContent = "Roll 1d" + activeDie;
      rollBtn.disabled = !activeRem;
    }
    _renderRestKeypad(activeDie, !activeRem);
    const rolls = getElementById("restHitDieRolls");
    rolls.replaceChildren();
    for (const r of normRolls) {
      const gained = hitDieHealing(profile, session, r.roll);
      appendText(rolls, "li", r.key + " " + r.roll + " " + signed(constitution) + " CON → +" + gained + " HP");
    }
    rolls.hidden = !normRolls.length;
    const rmBtn = getElementById("removeRestHitDie");
    if (rmBtn) {
      rmBtn.hidden = !normRolls.length;
      rmBtn.textContent = normRolls.length ? "Remove last die" : "";
    }
    _renderRestCompanionHealing(profile, session, preview);
    _renderRestOnlyPools(profile, session, preview, false);
    const noRecEl = getElementById("restNoRecovery");
    if (noRecEl) {
      noRecEl.hidden = true;
      noRecEl.textContent = "";
    }
  }
  const restTriggerSpecs = resolveRestTriggerChoices(profile, session, rest.kind);
  const restTriggerNames = new Set();
  for (const spec of restTriggerSpecs) {
    restTriggerNames.add(normalizeName(spec.featureName));
    if (spec.sourceName) restTriggerNames.add(normalizeName(spec.sourceName));
    const rt = spec.restTrigger || {};
    const srcLabel = spec.sourceName || spec.archetypeName || spec.className || "Feature";
    if (spec.rollMode === "recordRolls") {
      summary(spec.featureName + ": Roll " + (spec.rollCount || 1) + "d" + (rt.dieSides || 20) + " and record on rest completion (" + srcLabel + ")");
    } else if (spec.optionalSwap) {
      const swapWord = spec.targetPool === "infuseEquipment"
        ? ("Optional rest infusion (+" + (spec.infuseBonus || 1) + ")")
        : ("Optional rest swap (up to " + (spec.maxSwaps || 1) + ")");
      summary(spec.featureName + ": " + swapWord + " on rest completion (" + srcLabel + ")");
    } else {
      summary(spec.featureName + ": Roll 1d" + (rt.dieSides || 6) + " or choose a new configuration on rest completion (" + srcLabel + ")");
    }
  }
  for (const cn of resolveContextualNotes(profile, session, "rests")) {
    if (cn.restKind === "long" && !long) continue;
    if (cn.restKind === "short" && long) continue;
    if (normalizeName(cn.title) === "force recovery" && (long || rest.canForceRecovery)) continue;
    if (normalizeName(cn.title) === "timeless vessel" && (long || rest.canTimelessVessel)) continue;
    if (restTriggerNames.has(normalizeName(cn.title))) continue;
    const txt = interpolateRuleTokens(cn.text, profile, session);
    const sameTitle = cn.title && cn.source && (normalizeName(cn.title) === normalizeName(cn.source) || normalizeName(cn.title).startsWith(normalizeName(cn.source) + " ("));
    summary(sameTitle ? `${cn.title}: ${txt}` : `${cn.title}: ${txt} (${cn.source})`);
  }
  if (long && !profile?.isStatblock) {
    for (const line of _resolveDroidCompanionMaintenanceNotes(session, profile)) {
      summary(line);
    }
  }
  return healing;
}

function _clearRestCompanionHealing() {
  const host = getElementById("restCompanionHealing");
  if (!host) return;
  host.replaceChildren();
  host.hidden = true;
  host.removeAttribute("aria-labelledby");
  delete host.dataset.compSig;
}

function _renderRestCompanionHealing(profile, session, preview) {
  const host = getElementById("restCompanionHealing");
  if (!host) return;
  if (!rest || rest.kind === "long" || profile?.isStatblock || !Array.isArray(session?.companions) || !session.companions.length) {
    _clearRestCompanionHealing();
    return;
  }
  const eligible = [];
  session.companions.forEach((comp, idx) => {
    if (!comp || typeof comp !== "object") return;
    const pool = _companionHitDicePool(comp, profile, session);
    if (pool.max <= 0) return;
    const prevComp = preview?.companions?.[idx] || comp;
    const afterPool = _companionHitDicePool(prevComp, profile, preview || session);
    eligible.push({ comp, prevComp, pool, afterPool });
  });
  if (!eligible.length) {
    _clearRestCompanionHealing();
    return;
  }
  if (!rest.companionHitDice || typeof rest.companionHitDice !== "object") {
    rest.companionHitDice = {};
  }
  const sig = eligible.map(item => item.comp.id + ":" + item.pool.max + ":" + item.pool.dieSize).join("|");
  if (host.dataset.compSig !== sig) {
    host.replaceChildren();
    host.dataset.compSig = sig;
    const head = document.createElement("div");
    head.className = "top wrap";
    const h3 = appendText(head, "h3", "Companion Hit Dice");
    h3.id = "restCompanionTitle";
    host.setAttribute("aria-labelledby", "restCompanionTitle");
    host.append(head);

    for (const item of eligible) {
      const { comp, pool } = item;
      const cid = comp.id;
      const nm = comp.name || "Companion";
      if (!rest.companionHitDice[cid]) rest.companionHitDice[cid] = { dice: 0, healing: 0 };

      const card = document.createElement("div");
      card.className = "dieRollBox";
      card.dataset.compRestCard = cid;

      const rowHead = document.createElement("div");
      rowHead.className = "top wrap";
      appendText(rowHead, "strong", nm);
      const remSpan = appendText(rowHead, "span", "");
      remSpan.className = "muted";
      remSpan.dataset.compHdRem = cid;
      card.append(rowHead);

      const banner = document.createElement("div");
      banner.className = "dieLiveBanner";
      const left = document.createElement("div");
      const formulaEl = appendText(left, "div", "");
      formulaEl.className = "dieLiveFormula";
      formulaEl.dataset.compHdFormula = cid;
      const totalEl = appendText(left, "div", "");
      totalEl.className = "dieLiveTotal";
      totalEl.setAttribute("role", "status");
      totalEl.dataset.compHdTotal = cid;
      banner.append(left);
      const impactEl = appendText(banner, "div", "");
      impactEl.className = "dieLiveImpact";
      impactEl.dataset.compHdImpact = cid;
      card.append(banner);

      const promptEl = appendText(card, "small", "Roll 1d" + pool.dieSize + " at the table and enter total healing");
      promptEl.className = "muted";
      promptEl.dataset.compHdPrompt = cid;

      const ctrlRow = document.createElement("div");
      ctrlRow.className = "dieInputRow";

      const stepper = document.createElement("div");
      stepper.className = "moveStepper";
      stepper.setAttribute("role", "group");
      stepper.setAttribute("aria-label", "Hit Dice to spend for " + nm);

      const decBtn = appendText(stepper, "button", "−");
      decBtn.type = "button";
      decBtn.className = "moveStepperBtn";
      decBtn.dataset.compHdDec = cid;
      decBtn.setAttribute("aria-label", "Spend fewer Hit Dice for " + nm);

      const countSpan = appendText(stepper, "span", "0");
      countSpan.className = "moveStepperVal";
      countSpan.dataset.compHdCount = cid;

      const incBtn = appendText(stepper, "button", "+");
      incBtn.type = "button";
      incBtn.className = "moveStepperBtn";
      incBtn.dataset.compHdInc = cid;
      incBtn.setAttribute("aria-label", "Spend one more Hit Die for " + nm);

      decBtn.addEventListener("click", () => {
        const entry = rest.companionHitDice[cid] || { dice: 0, healing: 0 };
        entry.dice = Math.max(0, (Number(entry.dice) || 0) - 1);
        if (entry.dice === 0) {
          entry.healing = 0;
          healInput.value = "";
        }
        rest.companionHitDice[cid] = entry;
        restSummary();
      });
      incBtn.addEventListener("click", () => {
        const curPool = _companionHitDicePool(comp, app.character?.profile || profile, app.character?.session || session);
        const entry = rest.companionHitDice[cid] || { dice: 0, healing: 0 };
        entry.dice = Math.min(curPool.remaining, (Number(entry.dice) || 0) + 1);
        rest.companionHitDice[cid] = entry;
        restSummary();
      });

      const healInput = document.createElement("input");
      healInput.type = "number";
      healInput.min = "0";
      healInput.step = "1";
      healInput.inputMode = "numeric";
      healInput.placeholder = "—";
      healInput.dataset.compHdHeal = cid;
      healInput.setAttribute("aria-label", "Table-rolled healing total for " + nm);
      healInput.addEventListener("input", () => {
        const curPool = _companionHitDicePool(comp, app.character?.profile || profile, app.character?.session || session);
        const entry = rest.companionHitDice[cid] || { dice: 0, healing: 0 };
        const raw = healInput.value.trim();
        const val = raw === "" ? 0 : Math.max(0, Math.trunc(Number(raw) || 0));
        entry.healing = val;
        if (val > 0 && (Number(entry.dice) || 0) === 0 && curPool.remaining > 0) {
          entry.dice = 1;
        }
        rest.companionHitDice[cid] = entry;
        restSummary();
      });

      ctrlRow.append(stepper, healInput);
      card.append(ctrlRow);
      host.append(card);
    }
  }

  host.hidden = false;
  const cards = Array.from(host.children).filter(el => el.dataset?.compRestCard);
  for (const item of eligible) {
    const { comp, prevComp, pool, afterPool } = item;
    const cid = comp.id;
    const card = cards.find(el => el.dataset.compRestCard === cid);
    if (!card) continue;
    const entry = rest.companionHitDice[cid] || { dice: 0, healing: 0 };
    const diceSpent = Math.min(pool.remaining, Math.max(0, Math.trunc(Number(entry.dice) || 0)));
    const curHp = Math.max(0, Math.trunc(Number(comp.hp) || 0));
    const nextHp = Math.max(0, Math.trunc(Number(prevComp.hp) || 0));
    const healedNow = Math.max(0, nextHp - curHp);
    const countForFormula = diceSpent > 1 ? diceSpent : 1;
    const conTotal = pool.conMod * countForFormula;
    const conText = pool.conMod
      ? (conTotal > 0 ? " + " + conTotal : " − " + Math.abs(conTotal)) + " (Constitution)"
      : "";

    const remEl = card.querySelector("[data-comp-hd-rem]");
    if (remEl) remEl.textContent = afterPool.remaining + "/" + pool.max + " d" + pool.dieSize + " available";
    const formulaEl = card.querySelector("[data-comp-hd-formula]");
    if (formulaEl) formulaEl.textContent = countForFormula + "d" + pool.dieSize + conText;
    const promptEl = card.querySelector("[data-comp-hd-prompt]");
    if (promptEl) promptEl.textContent = "Roll " + countForFormula + "d" + pool.dieSize + " at the table and enter total healing";
    const totalEl = card.querySelector("[data-comp-hd-total]");
    if (totalEl) totalEl.textContent = diceSpent > 0 ? ("+" + healedNow + " HP") : "— HP";
    const impactEl = card.querySelector("[data-comp-hd-impact]");
    if (impactEl) impactEl.textContent = "HP " + curHp + " → " + nextHp + " / " + pool.effectiveMaxHp;
    const countEl = card.querySelector("[data-comp-hd-count]");
    if (countEl) countEl.textContent = diceSpent + (diceSpent === 1 ? " die" : " dice");
    const decEl = card.querySelector("[data-comp-hd-dec]");
    if (decEl) decEl.disabled = diceSpent <= 0;
    const incEl = card.querySelector("[data-comp-hd-inc]");
    if (incEl) incEl.disabled = diceSpent >= pool.remaining;
    const healEl = card.querySelector("[data-comp-hd-heal]");
    if (healEl) healEl.disabled = pool.remaining <= 0;
  }
}

let _restDialogTrigger = null;

function openRest(kind, triggerEl = null) {
  const {profile, session} = app.character;
  const activeEl = typeof document !== "undefined" ? document.activeElement : null;
  _restDialogTrigger = (triggerEl && triggerEl !== document.body && triggerEl !== document.documentElement)
    ? triggerEl
    : ((activeEl && activeEl !== document.body && activeEl !== document.documentElement) ? activeEl : getElementById(kind === "long" ? "longRest" : "shortRest"));
  const hdNow = hitDiceState(profile, session);
  const canForceRecovery = kind === "short" && characterTraits(profile, session).isConsular &&
    !(session.spent.forceRecovery > 0) && (session.forceUsed || 0) > 0;
  const hasSlowed = (session.effects || []).some(e => normalizeName(e.name) === "slowed" && (e.level || e.value || 1) > 0);
  const monkLvl = classLevelOf(profile, "Monk");
  const canTimelessVessel = kind === "short" && monkLvl >= 15 &&
    hdNow.totalCurrent > 0 && ((session.exhaustion || 0) > 0 || hasSlowed);
  const exhRestEffOpen = kind === "short"
    ? collectCharacterEffects(profile, session).find(e => e.restEffect === "removeExhaustionHitDie")
    : null;
  const exhPoolIdOpen = exhRestEffOpen?.resourceId || "feat_vigorous_virility_exhaustion";
  const canVigorousVirility = Boolean(exhRestEffOpen && !(session.spent?.[exhPoolIdOpen] > 0) && hdNow.totalCurrent > 0 && (session.exhaustion || 0) > 0);
  const firstAvail = (hdNow.pools.find(p => p.current > 0) || hdNow.pools[0]);
  rest = {
    kind,
    rolls: [],
    companionHitDice: {},
    selectedDieKey: firstAvail?.key || ("d" + (profile.hitDie || 8)),
    canForceRecovery,
    forceRecovery: canForceRecovery,
    canTimelessVessel,
    timelessVessel: false,
    canVigorousVirility,
    vigorousVirility: false,
    exhRestSource: exhRestEffOpen?.source?.name || ""
  };
  const title = kind === "long" ? "Long Rest" : "Short Rest";
  getElementById("restTitle").textContent = title;
  getElementById("takeRest").textContent = "Take " + title;
  const isLong = kind === "long";
  getElementById("shortRestHealing").hidden = isLong;
  const showProvisions = isLong && Boolean(session.exhaustion || session.rage?.exhaustionDue);
  getElementById("restProvisionsField").hidden = !showProvisions;
  const provLabel = getElementById("restProvisionsLabel");
  if (provLabel) provLabel.textContent = showProvisions ? "Had food and drink" : "";
  getElementById("restProvisions").checked = true;
  const frField = getElementById("restForceRecoveryField");
  const frInput = getElementById("restForceRecovery");
  if (frField && frInput) {
    frField.hidden = !canForceRecovery;
    frInput.checked = canForceRecovery;
    const gain = canForceRecovery ? Math.min(session.forceUsed || 0, forceRecoveryAmount(profile, session)) : 0;
    const frLabel = getElementById("restForceRecoveryLabel");
    if (frLabel) {
      frLabel.textContent = canForceRecovery
        ? ("Use Force Recovery (+" + gain + " Force Points · once per Long Rest)")
        : "";
    }
  }
  const tvField = getElementById("restTimelessVesselField");
  const tvInput = getElementById("restTimelessVessel");
  const tvSel = getElementById("restTimelessVesselTarget");
  if (tvField && tvInput) {
    const hasExh = (session.exhaustion || 0) > 0;
    const hasBothTV = hasExh && hasSlowed;
    const showTvSel = Boolean(canTimelessVessel && hasBothTV);
    tvField.hidden = !canTimelessVessel;
    tvInput.checked = false;
    tvInput.disabled = false;
    if (tvSel) {
      tvSel.hidden = !showTvSel;
      const initTv = hasExh ? "exhaustion" : "slowed";
      tvSel.dataset.value = initTv;
      for (const btn of tvSel.querySelectorAll("button[data-value]")) {
        btn.setAttribute("aria-pressed", String(btn.dataset.value === initTv));
        btn.textContent = showTvSel
          ? (btn.dataset.value === "exhaustion" ? "Remove 1 Exhaustion" : "Remove 1 Slowed")
          : "";
      }
    }
    const tvLabel = getElementById("restTimelessVesselLabel");
    if (tvLabel) {
      tvLabel.textContent = canTimelessVessel
        ? (hasBothTV
          ? "Use Timeless Vessel (spend 1 Hit Die)"
          : ("Use Timeless Vessel (spend 1 Hit Die to remove 1 " + (hasExh ? "Exhaustion" : "Slowed") + ")"))
        : "";
    }
  }
  const vvField = getElementById("restVigorousVirilityField");
  const vvInput = getElementById("restVigorousVirility");
  if (vvField && vvInput) {
    vvField.hidden = !canVigorousVirility;
    vvInput.checked = false;
    const vvLabel = getElementById("restVigorousVirilityLabel");
    if (vvLabel) {
      vvLabel.textContent = canVigorousVirility
        ? ("Use " + (rest.exhRestSource || "Short Rest Recovery") + " (spend 1 Hit Die to remove 1 Exhaustion · once per Long Rest)")
        : "";
    }
  }
  const hdChips = getElementById("hitDieChips");
  if (hdChips) delete hdChips.dataset.dieSides;
  const hdInputEl = getElementById("restHitDieInput");
  if (hdInputEl) hdInputEl.value = "";
  const hdTitle = getElementById("hitDiceTitle");
  if (hdTitle) hdTitle.textContent = isLong ? "" : "Hit Dice";
  const addHdBtn = getElementById("addRestHitDieBtn");
  if (addHdBtn) addHdBtn.textContent = isLong ? "" : "Add";
  if (isLong) {
    for (const id of ["restDiceRemaining", "restHitDieFormula", "restHealingPreview", "restHpImpact", "restHitDiePrompt", "rollHitDie"]) {
      const el = getElementById(id);
      if (el) el.textContent = "";
    }
    const poolSel = getElementById("hitDiePoolSelector");
    if (poolSel) { poolSel.replaceChildren(); poolSel.hidden = true; }
    getElementById("restHitDiePoolHint")?.remove();
    if (hdChips) hdChips.replaceChildren();
    const rollsEl = getElementById("restHitDieRolls");
    if (rollsEl) { rollsEl.replaceChildren(); rollsEl.hidden = true; }
    const rmEl = getElementById("removeRestHitDie");
    if (rmEl) { rmEl.textContent = ""; rmEl.hidden = true; }
    _clearRestCompanionHealing();
  } else {
    _clearRestCompanionHealing();
  }
  restSummary();
  getElementById("restDialog").showModal();
  getElementById("restTitle").focus();
}

function _activeRestDieSides() {
  if (!rest || !app.character) return app.character?.profile?.hitDie || 8;
  const { profile, session } = app.character;
  const st = hitDiceState(profile, session);
  const pool = st?.pools?.find(p => p.key === rest.selectedDieKey) || st?.pools?.[0];
  return pool?.die || profile.hitDie || 8;
}

function addRestDie(value) {
  if (!rest || !value || !app.character) return;
  const { profile, session } = app.character;
  const preview = shortRestOutcome(session, profile, rest.rolls, Boolean(rest.forceRecovery), rest.timelessVessel || false, Boolean(rest.vigorousVirility));
  const st = hitDiceState(profile, preview);
  const pool = st ? (st.pools.find(p => p.key === rest.selectedDieKey && p.current > 0) || st.pools.find(p => p.current > 0)) : null;
  if (st && !pool) return;
  if (!st && rest.rolls.length >= (session.hitDice || 0)) return;
  const die = pool?.die || profile.hitDie || 8;
  const key = pool?.key || ("d" + die);
  rest.rolls.push({ die, key, roll: value });
  restSummary();
}

function wireRests() {
  const _restDlgGuard = getElementById("restDialog");
  if (_restDlgGuard && _restDlgGuard.dataset.restsWired === "1") return;
  if (_restDlgGuard) _restDlgGuard.dataset.restsWired = "1";
  getElementById("restProvisions").addEventListener("change", restSummary);
  getElementById("restForceRecovery")?.addEventListener("change", restSummary);
  getElementById("restTimelessVessel")?.addEventListener("change", restSummary);
  getElementById("restTimelessVesselTarget")?.addEventListener("click", event => {
    const btn = event.target?.closest?.("button[data-value]");
    const group = getElementById("restTimelessVesselTarget");
    if (!btn || !group) return;
    group.dataset.value = btn.dataset.value;
    for (const b of group.querySelectorAll("button[data-value]")) {
      b.setAttribute("aria-pressed", String(b === btn));
    }
    restSummary();
  });
  getElementById("restVigorousVirility")?.addEventListener("change", restSummary);
  const _srBtn = getElementById("shortRest");
  if (_srBtn && !_srBtn.dataset.restShellWired) _srBtn.addEventListener("click", ev => openRest("short", ev.currentTarget));
  const _lrBtn = getElementById("longRest");
  if (_lrBtn && !_lrBtn.dataset.restShellWired) _lrBtn.addEventListener("click", ev => openRest("long", ev.currentTarget));
  const dialog = getElementById("restDialog");
  wireDialogDismissal(dialog, getElementById("cancelRest"));
  getElementById("closeRest")?.addEventListener("click", () => dialog.close());
  dialog?.addEventListener("close", () => {
    const trig = _restDialogTrigger;
    _restDialogTrigger = null;
    const fallback = getElementById(rest?.kind === "long" ? "longRest" : "shortRest") || getElementById("shortRest") || getElementById("actionsTab") || null;
    if (typeof restoreDialogFocus === "function") restoreDialogFocus(trig, fallback);
    else (trig || fallback)?.focus?.({ preventScroll: true });
  });
  const submitTypedDie = () => {
    const inp = getElementById("restHitDieInput");
    const v = Number(inp?.value);
    const maxD = _activeRestDieSides();
    if (Number.isFinite(v) && v >= 1 && v <= maxD) {
      addRestDie(Math.floor(v));
      inp.value = "";
    }
  };
  getElementById("addRestHitDieBtn")?.addEventListener("click", submitTypedDie);
  getElementById("restHitDieInput")?.addEventListener("keydown", ev => {
    if (ev.key === "Enter") { ev.preventDefault(); submitTypedDie(); }
  });
  getElementById("rollHitDie").addEventListener("click", () => addRestDie(rollDie(_activeRestDieSides())));
  getElementById("removeRestHitDie").addEventListener("click", () => { rest.rolls.pop(); restSummary(); });
  getElementById("takeRest").addEventListener("click", () => {
    const restKindDone = rest.kind;
    restSummary();
    dialog.close();
    if (restKindDone === "long") {
      transact("Took a Long Rest", character => {
        character.session = longRestOutcome(character.session, character.profile, getElementById("restProvisions").checked);
        return character;
      });
    } else {
      const compSpends = structuredClone(rest.companionHitDice || {});
      transact("Took a Short Rest", character => {
        character.session = shortRestOutcome(character.session, character.profile, rest.rolls, Boolean(rest.forceRecovery), rest.timelessVessel || false, Boolean(rest.vigorousVirility), null, compSpends);
        return character;
      });
    }
    if (app?.character) {
      const specs = resolveRestTriggerChoices(app.character.profile, app.character.session, restKindDone);
      if (specs.length && typeof openRestTriggerChoiceDialog === "function") {
        openRestTriggerChoiceDialog(specs, 0, restKindDone);
      }
    }
  });
}

function _resolveRestSwapState(profile, session, spec) {
  const rt = spec.restTrigger || {};
  const pool = spec.targetPool || "archetypeChoice";
  const featName = spec.featureName || spec.sourceName || "";
  if (pool === "infuseEquipment") {
    const curName = session?.infusedItem?.itemName || "";
    const current = curName ? [curName] : [];
    const eligible = [];
    const seen = new Set();
    for (const eq of (session?.equipped || [])) {
      if (!eq || !eq.name) continue;
      const r = typeof itemRule === "function" ? itemRule(eq.name, eq) : null;
      const grp = equipmentGroup(r);
      const isValidKind = grp === "armor" || grp === "shield" || r?.category === "Weapon";
      if (!isValidKind) continue;
      if (r?.enhanced || eq.enhanced) continue;
      const key = normalizeName(eq.name);
      if (seen.has(key)) continue;
      seen.add(key);
      eligible.push(eq.name);
    }
    const options = [...eligible, "None (uninfuse)"];
    const getPreview = opt => {
      if (opt === "None (uninfuse)") return "Clear any active infused item bonus.";
      const r = typeof itemRule === "function" ? itemRule(opt) : null;
      const grp = equipmentGroup(r);
      const b = spec.infuseBonus || 1;
      if (grp === "armor" || grp === "shield") return "Infuse with +" + b + " AC until your next Long Rest.";
      return "Infuse with +" + b + " to attack and damage rolls until your next Long Rest.";
    };
    return { current, options, getPreview, isInfuse: true };
  }
  if (pool === "techPowers") {
    const current = Array.isArray(session?.techPowers) ? [...session.techPowers] : [];
    const curSet = new Set(current.map(normalizeName));
    const cast = castingStats(profile, session);
    const maxLvl = Math.max(1, Number(cast?.techMaxLevel) || Number(cast?.maxTechLevel) || 1);
    const options = (typeof SW5E_POWERS !== "undefined" ? SW5E_POWERS : [])
      .filter(p => String(p.type || p.powerType || "").toLowerCase() === "tech" && Number(p.level || 0) <= maxLvl && !curSet.has(normalizeName(p.name)))
      .map(p => p.name)
      .sort((a, b) => a.localeCompare(b));
    const getPreview = opt => {
      const rec = typeof powerRule === "function" ? powerRule(opt) : null;
      return rec ? ("Level " + (rec.level || 0) + " Tech Power · " + (rec.summary || rec.description || "").slice(0, 220)) : "";
    };
    return { current, options, getPreview, isInfuse: false };
  }
  if (pool === "classOptions") {
    const poolCls = rt.poolClassName || spec.className || "";
    const allClassOpts = (typeof SW5E_CLASS_OPTIONS !== "undefined" ? SW5E_CLASS_OPTIONS : [])
      .filter(o => !poolCls || normalizeName(o.className) === normalizeName(poolCls));
    const poolNameSet = new Set(allClassOpts.map(o => normalizeName(o.name)));
    const current = (Array.isArray(session?.classOptions) ? session.classOptions : [])
      .filter(n => poolNameSet.has(normalizeName(n)));
    const curSet = new Set(current.map(normalizeName));
    const options = allClassOpts
      .filter(o => {
        if (curSet.has(normalizeName(o.name))) return false;
        const chk = checkClassOptionPrerequisite(o, profile, session);
        if (chk && chk.ok === false) return false;
        return true;
      })
      .map(o => o.name)
      .sort((a, b) => a.localeCompare(b));
    const getPreview = opt => {
      const rec = typeof classOptionRule === "function" ? classOptionRule(opt) : null;
      return rec ? (rec.summary || rec.description || "").slice(0, 240) : "";
    };
    return { current, options, getPreview, isInfuse: false };
  }
  if (pool === "classOptionChoice") {
    const current = Array.isArray(session?.classOptionChoices?.[featName]) ? [...session.classOptionChoices[featName]] : [];
    const curSet = new Set(current.map(normalizeName));
    let options = [];
    let getPreview = null;
    if (spec.kind === "fightingStyles" && typeof SW5E_FIGHTING_STYLES !== "undefined") {
      const ownedStyles = new Set((session?.fightingStyles || []).map(normalizeName));
      options = SW5E_FIGHTING_STYLES
        .filter(s => !curSet.has(normalizeName(s.name)) && !ownedStyles.has(normalizeName(s.name)))
        .map(s => s.name)
        .sort((a, b) => a.localeCompare(b));
      getPreview = opt => {
        const rec = SW5E_FIGHTING_STYLES.find(s => normalizeName(s.name) === normalizeName(opt));
        return rec ? (rec.summary || rec.description || "").slice(0, 240) : "";
      };
    } else if (spec.kind === "maneuvers" && typeof SW5E_MANEUVERS !== "undefined") {
      const ownedMans = new Set((session?.maneuvers || []).map(normalizeName));
      options = SW5E_MANEUVERS
        .filter(m => !curSet.has(normalizeName(m.name)) && !ownedMans.has(normalizeName(m.name)))
        .map(m => m.name)
        .sort((a, b) => a.localeCompare(b));
      getPreview = opt => {
        const rec = SW5E_MANEUVERS.find(m => normalizeName(m.name) === normalizeName(opt));
        return rec ? ((rec.type ? rec.type + " · " : "") + (rec.summary || rec.description || "")).slice(0, 240) : "";
      };
    } else if (Array.isArray(spec.options)) {
      options = spec.options.filter(o => !curSet.has(normalizeName(o)));
    }
    return { current, options, getPreview, isInfuse: false };
  }
  // Default: archetypeChoice
  const current = Array.isArray(session?.archetypeFeatureChoices?.[featName]) ? [...session.archetypeFeatureChoices[featName]] : [];
  const curSet = new Set(current.map(normalizeName));
  let options = [];
  let getPreview = opt => spec.optionDescriptions?.[opt] || "";
  if (Array.isArray(spec.options) && spec.options.length) {
    options = spec.options.filter(o => !curSet.has(normalizeName(o)));
  } else if (spec.choicePool === "weapons" || spec.kind === "weapons") {
    const classSet = Array.isArray(spec.classifications) && spec.classifications.length
      ? new Set(spec.classifications.map(c => String(c).toLowerCase()))
      : null;
    options = (typeof SW5E_EQUIPMENT !== "undefined" ? SW5E_EQUIPMENT : [])
      .filter(eq => eq && eq.category === "Weapon" && (!classSet || classSet.has(String(eq.classification || "").toLowerCase())) && !curSet.has(normalizeName(eq.name)))
      .map(eq => eq.name)
      .sort((a, b) => a.localeCompare(b));
    getPreview = opt => {
      const r = typeof itemRule === "function" ? itemRule(opt) : null;
      if (!r) return "";
      const dmg = r.damage ? (r.damage + " " + (r.damageType || "")) : "";
      const props = Array.isArray(r.properties) && r.properties.length ? r.properties.join(", ") : "";
      return [r.classification, dmg, props].filter(Boolean).join(" · ");
    };
  }
  return { current, options, getPreview, isInfuse: false };
}

function openRestTriggerChoiceDialog(specs, idx = 0, restKind = "short", swapsRemaining = null) {
  if (!Array.isArray(specs) || idx >= specs.length || !app?.character) return;
  const spec = specs[idx];
  const rt = spec.restTrigger || {};
  if (typeof ensureLazyCatalogs === "function") {
    const needLazy = [];
    if (rt.pool === "techPowers" && typeof SW5E_POWERS === "undefined") needLazy.push("powers");
    if (rt.pool === "classOptions" && typeof SW5E_CLASS_OPTIONS === "undefined") needLazy.push("classOptions");
    if ((spec.kind === "fightingStyles" || spec.kind === "maneuvers") && typeof SW5E_MANEUVERS === "undefined") needLazy.push("combatOptions");
    if ((spec.choicePool === "weapons" || spec.kind === "weapons" || rt.pool === "infuseItem") && typeof SW5E_EQUIPMENT === "undefined") needLazy.push("equipment");
    if (needLazy.length) {
      return ensureLazyCatalogs(needLazy).then(() => openRestTriggerChoiceDialog(specs, idx, restKind, swapsRemaining));
    }
  }
  const { profile, session } = app.character;
  const promptText = interpolateRuleTokens(rt.prompt || ("Choose an update for " + spec.featureName + " after your " + restKind + " rest."), profile, session);
  const stepSuffix = specs.length > 1 ? (" (" + (idx + 1) + " of " + specs.length + ")") : "";
  const titleSuffix = spec.rollMode === "recordRolls" ? "Rest Roll" : (spec.optionalSwap ? "Rest Swap" : "Rest Choice");
  const { dialog, form, body, note, cancel, confirm } = createModalFrame(spec.featureName + " — " + titleSuffix, null, { size: "reading" });
  dialog.id = "restTriggerChoiceDialog";
  dialog.dataset.restTriggerFeature = spec.featureName;
  dialog.dataset.restTriggerMode = spec.rollMode === "recordRolls" ? "recordRolls" : (spec.optionalSwap ? "optionalSwap" : "rollTable");
  if (stepSuffix) {
    const stepEl = appendText(body, "p", "Rest trigger " + (idx + 1) + " of " + specs.length);
    stepEl.className = "restStepMeta";
  }
  note(promptText);

  const advanceNext = () => {
    if (idx + 1 < specs.length) openRestTriggerChoiceDialog(specs, idx + 1, restKind);
  };

  // Mode B: Forced roll-and-record (e.g., Vow of Fate, Fate's Exploit, Force Visions)
  if (spec.rollMode === "recordRolls") {
    const dieSides = Math.max(2, Number(rt.dieSides) || 20);
    const rollCount = Math.max(1, Number(spec.rollCount) || 1);
    const rollBar = appendText(body, "div", "");
    rollBar.className = "row wrap";
    rollBar.style.marginTop = "8px";
    const rollBtn = appendText(rollBar, "button", "Roll " + rollCount + "d" + dieSides);
    rollBtn.type = "button";
    rollBtn.className = "primaryBtn";
    const rollReadout = appendText(rollBar, "span", "");
    rollReadout.className = "muted";

    const inputsWrap = appendText(body, "div", "");
    inputsWrap.className = "restRollInputs";
    const inputs = [];
    const syncConfirm = () => {
      const vals = inputs.map(inp => Math.floor(Number(inp.value)));
      const allValid = vals.length === rollCount && vals.every(v => Number.isFinite(v) && v >= 1 && v <= dieSides);
      confirm.disabled = !allValid;
      confirm.textContent = allValid
        ? ("Record " + vals.join(", "))
        : ("Enter " + rollCount + "d" + dieSides + " roll" + (rollCount > 1 ? "s" : ""));
    };
    for (let i = 0; i < rollCount; i++) {
      const row = appendText(inputsWrap, "label", rollCount > 1 ? ("Roll #" + (i + 1) + " (1–" + dieSides + ")") : ("d" + dieSides + " result (1–" + dieSides + ")"));
      row.className = "restRollInputRow";
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "1";
      inp.max = String(dieSides);
      inp.step = "1";
      inp.inputMode = "numeric";
      inp.placeholder = "—";
      inp.className = "restRollInput";
      inp.dataset.rollIndex = String(i);
      inp.addEventListener("input", syncConfirm);
      row.append(inp);
      inputs.push(inp);
    }
    rollBtn.addEventListener("click", () => {
      const rolled = [];
      for (let i = 0; i < rollCount; i++) {
        const r = typeof rollDie === "function" ? rollDie(dieSides) : (1 + Math.floor(Math.random() * dieSides));
        inputs[i].value = String(r);
        rolled.push(r);
      }
      rollReadout.textContent = "Rolled " + rolled.join(", ");
      syncConfirm();
    });
    cancel.textContent = "Close";
    cancel.addEventListener("click", () => advanceNext());
    syncConfirm();
    form.addEventListener("submit", ev => {
      ev.preventDefault();
      const vals = inputs.map(inp => Math.floor(Number(inp.value)));
      if (!vals.every(v => Number.isFinite(v) && v >= 1 && v <= dieSides)) return;
      dialog.close();
      update(spec.featureName + " → " + vals.join(", "), next => {
        applyRestTriggerChoice(next, profile, spec, vals);
      });
      advanceNext();
    });
    dialog.showModal();
    return;
  }

  // Mode C: Optional swap / infusion (e.g., Platform Armament, Chimeric Adaptation, Totem Options, Style Strategist, Maneuver Strategist, Malleable Maneuvering, Adaptive Techie, Adaptable Intellectual, Infuse Item)
  if (spec.optionalSwap) {
    const remaining = swapsRemaining == null ? Math.max(1, Number(spec.maxSwaps) || 1) : swapsRemaining;
    const swapState = _resolveRestSwapState(profile, session, spec);
    let replaceTarget = swapState.current[0] || "";
    let selectedNew = "";

    if (swapState.current.length) {
      const curSec = appendText(body, "div", "");
      curSec.className = "restSwapSection";
      const curLbl = appendText(curSec, "span", swapState.isInfuse
        ? "Currently infused:"
        : (swapState.current.length > 1 ? "Choose current item to replace:" : "Current selection:"));
      curLbl.className = "restSwapLabel";
      const curRow = appendText(curSec, "div", "");
      curRow.className = "restSwapCurrentChips";
      const curBtns = swapState.current.map(item => {
        const b = appendText(curRow, "button", item);
        b.type = "button";
        b.className = "pickerChip";
        b.dataset.replaceItem = item;
        b.setAttribute("aria-pressed", String(item === replaceTarget));
        b.addEventListener("click", () => {
          replaceTarget = item;
          curBtns.forEach(x => x.setAttribute("aria-pressed", String(x.dataset.replaceItem === replaceTarget)));
        });
        return b;
      });
    }

    const pickSec = appendText(body, "div", "");
    pickSec.className = "restSwapSection";
    const pickLbl = appendText(pickSec, "span", swapState.isInfuse
      ? ("Select item to infuse (+" + (spec.infuseBonus || 1) + "):")
      : ("Choose replacement" + (remaining >= 1 ? (" (" + remaining + " swap" + (remaining === 1 ? "" : "s") + " remaining)") : "") + ":"));
    pickLbl.className = "restSwapLabel";

    const syncSwapBtn = () => {
      confirm.disabled = !selectedNew;
      if (!selectedNew) {
        confirm.textContent = swapState.isInfuse ? "Choose item" : "Apply swap";
      } else if (swapState.isInfuse) {
        confirm.textContent = selectedNew === "None (uninfuse)" ? "Clear infusion" : ("Infuse " + selectedNew);
      } else {
        confirm.textContent = "Swap to " + selectedNew;
      }
    };

    if (!swapState.options.length) {
      appendText(pickSec, "p", "No eligible replacement options are currently available.").className = "muted";
    } else if (swapState.options.length <= 14 && typeof createChoiceChipGroup === "function") {
      let picker = null;
      picker = createChoiceChipGroup({
        options: swapState.options,
        selected: [],
        multi: false,
        getPreview: swapState.getPreview,
        onToggle: nextSel => {
          const picked = Array.isArray(nextSel) ? (nextSel[0] || "") : (nextSel || "");
          selectedNew = selectedNew === picked ? "" : picked;
          if (picker && typeof picker.sync === "function") picker.sync(selectedNew ? [selectedNew] : []);
          syncSwapBtn();
        }
      });
      pickSec.append(picker.element || picker);
    } else if (typeof createSearchablePicker === "function") {
      const picker = createSearchablePicker({
        options: swapState.options,
        value: "",
        placeholder: "Search " + spec.featureName + " options",
        getPreview: swapState.getPreview,
        onSelect: val => {
          selectedNew = val || "";
          syncSwapBtn();
        }
      });
      pickSec.append(picker.element || picker);
    }

    cancel.textContent = "Keep current";
    cancel.dataset.restSkip = "true";
    cancel.addEventListener("click", () => advanceNext());
    syncSwapBtn();

    form.addEventListener("submit", ev => {
      ev.preventDefault();
      if (!selectedNew) return;
      dialog.close();
      const payload = swapState.isInfuse
        ? (selectedNew === "None (uninfuse)" ? null : selectedNew)
        : { remove: replaceTarget, add: selectedNew };
      const feedbackLabel = swapState.isInfuse
        ? (selectedNew === "None (uninfuse)" ? (spec.featureName + " cleared") : (spec.featureName + " → " + selectedNew))
        : (spec.featureName + " → " + selectedNew);
      update(feedbackLabel, next => {
        applyRestTriggerChoice(next, profile, spec, payload);
      });
      if (!swapState.isInfuse && remaining > 1) {
        openRestTriggerChoiceDialog(specs, idx, restKind, remaining - 1);
      } else {
        advanceNext();
      }
    });
    dialog.showModal();
    return;
  }

  // Mode A: Forced rollTable / choice (e.g., Stochastic Core)
  const dieSides = Number(rt.dieSides) || 6;
  const table = Array.isArray(rt.rollTable) && rt.rollTable.length ? rt.rollTable : (spec.options || []);
  const options = Array.isArray(spec.options) && spec.options.length ? spec.options : table;

  let selected = "";
  const rollBar = appendText(body, "div", "");
  rollBar.className = "row wrap";
  rollBar.style.marginTop = "8px";
  const rollBtn = appendText(rollBar, "button", "Roll 1d" + dieSides);
  rollBtn.type = "button";
  rollBtn.className = "primaryBtn";
  const rollReadout = appendText(rollBar, "span", "");
  rollReadout.className = "muted";

  const grid = appendText(body, "div", "");
  grid.className = "restChoiceGrid";
  const optBtns = options.map((opt, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "restChoiceBtn";
    btn.dataset.option = opt;
    btn.setAttribute("aria-pressed", "false");
    const numPrefix = i < table.length ? ((i + 1) + " · ") : "";
    appendText(btn, "strong", numPrefix + opt);
    const desc = spec.optionDescriptions?.[opt];
    if (desc) appendText(btn, "small", desc).className = "muted";
    btn.addEventListener("click", () => {
      selected = opt;
      optBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.option === selected)));
      confirm.disabled = !selected;
      confirm.textContent = selected ? ("Activate " + selected) : "Choose configuration";
    });
    grid.append(btn);
    return btn;
  });

  rollBtn.addEventListener("click", () => {
    const r = typeof rollDie === "function" ? rollDie(dieSides) : (1 + Math.floor(Math.random() * dieSides));
    if (rt.chooseAnyOn && r === Number(rt.chooseAnyOn)) {
      rollReadout.textContent = "Rolled " + r + " — Choose any configuration below";
    } else if (r >= 1 && r <= table.length) {
      selected = table[r - 1];
      rollReadout.textContent = "Rolled " + r + " → " + selected;
      optBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.option === selected)));
      confirm.disabled = false;
      confirm.textContent = "Activate " + selected;
    }
  });

  confirm.textContent = "Choose configuration";
  confirm.disabled = true;
  cancel.addEventListener("click", () => advanceNext());
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    if (!selected) return;
    dialog.close();
    update(spec.featureName + " → " + selected, next => {
      applyRestTriggerChoice(next, profile, spec, selected);
    });
    advanceNext();
  });
  dialog.showModal();
}
