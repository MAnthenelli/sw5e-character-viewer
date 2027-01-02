/* ============================================================================
   Phase 5.2 / Pass 5R.0: Lazy-Loaded Standalone Statblock Sheet Mode Renderer
   Renders imported or catalog SW5e statblocks through the null-safe
   (profile, session) engine with structured effects[] evaluation and zero
   startup overhead for PC sheets.
   Loaded strictly on demand via loadLazyScript() and precached in sw.js shell.
   ============================================================================ */

function _sbKey(prefix, name, idx) {
  return statblockItemKey(prefix, name, idx);
}

function _sbUpdate(surf, label, fn) {
  if (surf && typeof surf.mutate === "function") return surf.mutate(label, fn);
  if (surf && typeof surf.hostAdapter?.mutate === "function") return surf.hostAdapter.mutate(label, fn);
  return update(label, fn);
}

function _sbState(session) {
  if (!session.statblockState || typeof session.statblockState !== "object") {
    session.statblockState = { rechargeSpent: {}, legendaryUsed: 0, limitedSpent: {}, componentHp: {} };
  }
  const st = session.statblockState;
  if (!st.rechargeSpent || typeof st.rechargeSpent !== "object") st.rechargeSpent = {};
  if (!Number.isFinite(st.legendaryUsed)) st.legendaryUsed = 0;
  if (!st.limitedSpent || typeof st.limitedSpent !== "object") st.limitedSpent = {};
  if (!st.componentHp || typeof st.componentHp !== "object") st.componentHp = {};
  return st;
}

function _sbSigned(n) {
  const v = Number(n) || 0;
  return v >= 0 ? "+" + v : "−" + Math.abs(v);
}

function _sbInterp(str, profile, session) {
  const s = String(str || "").trim();
  if (!s) return "";
  return interpolateRuleTokens(s, profile, session);
}

function _sbComputeAttackStats(item, profile, session) {
  return computeStatblockAttackStats(item, profile, session, { interpFn: _sbInterp });
}

function _sbEntryEffectsMeta(item, profile, session) {
  const effs = Array.isArray(item?.effects) ? item.effects : [];
  const activeEffs = [];
  for (const ef of effs) {
    if (!ef || !ef.type) continue;
    if (!evaluateEffectWhen(ef.when, profile, session, { statblock: profile?.statblock, statblockEntry: item })) {
      continue;
    }
    activeEffs.push(ef);
  }
  const actionGrant = activeEffs.find(e => e.type === "actionGrant") || null;
  const resourcePool = activeEffs.find(e => e.type === "resourcePool" && e.id) || null;
  const conditionRules = activeEffs.filter(e => e.type === "conditionRule" && e.condition);
  const zeroHpStoppers = activeEffs.filter(e => e.type === "zeroHpStopper");
  const toggleEffect = actionGrant?.toggleEffect?.name ? actionGrant.toggleEffect : null;
  const activeEffect = actionGrant?.activeEffect?.name ? actionGrant.activeEffect : null;
  const resourceId = actionGrant?.resourceId || resourcePool?.id || "";
  const targetScope = actionGrant?.targetScope || conditionRules.find(c => c.targetScope)?.targetScope || "";
  const auraRadius = _sbInterp(actionGrant?.auraRadius || conditionRules.find(c => c.auraRadius)?.auraRadius || "", profile, session);
  const durationSpec = actionGrant?.durationSpec || item?.durationSpec || conditionRules.find(c => c.durationSpec)?.durationSpec || null;

  const turnTriggers = [];
  const seenTrig = new Set();
  const addTrigs = list => {
    for (const t of (Array.isArray(list) ? list : [])) {
      if (!t || !t.timing || !t.note) continue;
      const k = `${t.timing}|${t.actor || ""}|${t.note}`;
      if (seenTrig.has(k)) continue;
      seenTrig.add(k);
      turnTriggers.push(t);
    }
  };
  addTrigs(actionGrant?.turnTriggers);
  addTrigs(item?.turnTriggers);
  for (const cr of conditionRules) addTrigs(cr.turnTriggers);

  const cadence = actionGrant?.cadence || item?.cadence || "";
  const reactionKind = actionGrant?.reactionKind || item?.reactionKind || "";
  const rechargeMin = Number(actionGrant?.rechargeMin || item?.rechargeMin) || 0;
  const contestedCheck = (actionGrant && actionGrant.contestedCheck && !actionGrant.weaponRider)
    ? actionGrant.contestedCheck
    : (!actionGrant?.weaponRider && item?.contestedCheck ? item.contestedCheck : null);

  return {
    activeEffs,
    actionGrant,
    resourcePool,
    conditionRules,
    zeroHpStoppers,
    toggleEffect,
    activeEffect,
    resourceId,
    targetScope,
    auraRadius,
    durationSpec,
    turnTriggers,
    cadence,
    reactionKind,
    rechargeMin,
    contestedCheck
  };
}

function _sbFormatContestedCheckCue(cc) {
  if (!cc || typeof cc !== "object") return "";
  const actorParts = [];
  if (Array.isArray(cc.actorSkillChoices) && cc.actorSkillChoices.length) {
    actorParts.push(cc.actorSkillChoices.filter(Boolean).join(" or "));
  } else if (cc.actorSkill) {
    actorParts.push(String(cc.actorSkill).trim());
  } else if (cc.actorAbility) {
    actorParts.push(String(cc.actorAbility).trim());
  }
  const oppParts = [];
  if (Array.isArray(cc.opponentSkills) && cc.opponentSkills.length) {
    oppParts.push(cc.opponentSkills.filter(Boolean).join(" or "));
  } else if (cc.opponentAbility) {
    oppParts.push(String(cc.opponentAbility).trim());
  }
  const actorTxt = actorParts.filter(Boolean).join(" / ");
  const oppTxt = oppParts.filter(Boolean).join(" / ");
  if (actorTxt && oppTxt) return `Contest: ${actorTxt} vs ${oppTxt}`;
  if (actorTxt) return `Contest: ${actorTxt}`;
  if (oppTxt) return `Contest: vs ${oppTxt}`;
  return "Contested check";
}

function _sbFormatConditionRuleTag(cr, profile, session) {
  if (!cr || !cr.condition) return "";
  const condStr = Array.isArray(cr.condition) ? cr.condition.join(", ") : String(cr.condition);
  if (cr.mode === "immunity") return `Immune: ${condStr}`;
  if (cr.mode === "advantage") return `Advantage vs ${condStr}`;
  if (cr.mode === "disadvantage") return `Disadvantage vs ${condStr}`;
  if (cr.mode === "inflict") {
    const saveBit = cr.save?.ability
      ? (cr.save.dc ? `DC ${cr.save.dc} ${cr.save.ability}` : (cr.save.dcFormula ? `DC ${_sbInterp(cr.save.dcFormula, profile, session)} ${cr.save.ability}` : cr.save.ability))
      : "";
    return saveBit ? `${saveBit} · ${condStr}` : `Inflicts ${condStr}`;
  }
  return cr.note ? _sbInterp(cr.note, profile, session) : condStr;
}

function resolveLevelScalingRangeTier(item, profile = null, session = null) {
  const effs = Array.isArray(item?.effects) ? item.effects : [];
  const ef = effs.find(e => Array.isArray(e?.rangeTiers) && e.rangeTiers.length > 0);
  if (!ef) return null;
  const tiers = ef.rangeTiers;
  const isScaledCompanion = Boolean(
    profile?.isCompanion &&
    (session && typeof session === "object" && "scaleWithPc" in session ? session.scaleWithPc !== false : true)
  );
  const rawLvl = profile?.isCompanion ? (isScaledCompanion ? Number(profile.level) : 1) : Number(profile?.level);
  const lvl = Math.max(1, Math.min(20, Math.floor(rawLvl || 1)));
  let best = tiers[0];
  for (const pair of tiers) {
    if (Array.isArray(pair) && pair.length >= 2 && lvl >= Number(pair[0])) {
      best = pair;
    }
  }
  const value = Number(best?.[1]);
  if (!Number.isFinite(value)) return null;
  const prefix = typeof ef.rangePrefix === "string" ? ef.rangePrefix : "";
  const unit = typeof ef.rangeUnit === "string" && ef.rangeUnit.trim() ? ef.rangeUnit.trim() : "ft.";
  const label = typeof ef.rangeLabel === "string" ? ef.rangeLabel.trim() : "";
  const distance = `${prefix}${value} ${unit}`;
  const readout = label ? `${distance} ${label}` : distance;
  const resolvedSummary = typeof ef.resolvedSummary === "string" && ef.resolvedSummary.trim()
    ? ef.resolvedSummary.trim().replaceAll("{rangeTier}", distance)
    : readout;
  return { minLevel: Number(best[0]) || 1, value, prefix, unit, label, distance, readout, resolvedSummary };
}

function withResolvedRangeTierTraits(sb, profile = null, session = null) {
  if (!sb || !Array.isArray(sb.traits) || !sb.traits.length) return sb;
  let changed = false;
  const traits = sb.traits.map(tr => {
    const rt = resolveLevelScalingRangeTier(tr, profile, session);
    if (!rt?.resolvedSummary) return tr;
    changed = true;
    const effs = Array.isArray(tr.effects)
      ? tr.effects.map(e => (e && e.type === "contextualNote" && Array.isArray(e.rangeTiers) ? { ...e, text: rt.resolvedSummary } : e))
      : tr.effects;
    return { ...tr, effects: effs };
  });
  return changed ? { ...sb, traits } : sb;
}

function _sbFormatAttackSummary(item, profile = null, session = null) {
  const parts = [];
  const meta = _sbEntryEffectsMeta(item, profile, session);
  const atkStats = item?.attack ? _sbComputeAttackStats(item, profile, session) : null;
  if (item.attack) {
    const a = item.attack;
    const toHitVal = atkStats && Number.isFinite(atkStats.toHit) ? atkStats.toHit : a.toHit;
    const hitDisp = (atkStats && atkStats.toHitDisplay) ? atkStats.toHitDisplay : (Number.isFinite(toHitVal) ? _sbSigned(toHitVal) : "");
    const hitStr = hitDisp ? (hitDisp + " to hit") : "";
    const rngStr = a.reach ? ("reach " + a.reach) : (a.range ? ("range " + a.range) : "");
    const hits = Array.isArray(a.hits) ? a.hits : [];
    const dmgParts = hits.map((h, i) => {
      const hasAvg = h.average != null && h.average !== "" && Number.isFinite(Number(h.average));
      if (i === 0 && atkStats && atkStats.damageBonus !== 0) {
        const adjFormula = `${h.formula} ${_sbSigned(atkStats.damageBonus)}`;
        const head = hasAvg ? `${Math.max(0, Number(h.average) + atkStats.damageBonus)} (${adjFormula})` : adjFormula;
        return `${head}${h.damageType ? " " + h.damageType : ""}`;
      }
      const head = hasAvg ? `${h.average} (${h.formula})` : `${h.formula}`;
      return `${head}${h.damageType ? " " + h.damageType : ""}`;
    });
    if (atkStats && atkStats.extraDice.length) {
      for (const xd of atkStats.extraDice) {
        dmgParts.push(`${xd.dice}${xd.damageType ? " " + xd.damageType : ""}`);
      }
    }
    const dmgStr = dmgParts.join(" + ");
    if (hitStr) parts.push(hitStr);
    if (rngStr) parts.push(rngStr);
    if (dmgStr) parts.push(dmgStr);
    if (atkStats && atkStats.critMin < 20) parts.push(`Crit ${atkStats.critMin}–20`);
  }
  if (!parts.length && meta.actionGrant?.summary) {
    parts.push(_sbInterp(meta.actionGrant.summary, profile, session));
  }
  if (!parts.length) {
    const rangeTier = resolveLevelScalingRangeTier(item, profile, session);
    if (rangeTier?.resolvedSummary) {
      parts.push(_sbInterp(rangeTier.resolvedSummary, profile, session));
    } else {
      const tSum = formatStatblockTraitSummary(item, profile, session);
      if (tSum) parts.push(tSum);
    }
  }
  if (!parts.length && item.text) {
    const clean = String(item.text).replace(/\*+/g, "").trim();
    parts.push(clean.length > 160 ? clean.slice(0, 157) + "…" : clean);
  }
  if (meta.auraRadius && !parts.some(p => p.toLowerCase().includes(meta.auraRadius.toLowerCase()))) {
    parts.push(meta.auraRadius);
  }
  if (meta.durationSpec && typeof formatDurationSpec === "function") {
    const durText = formatDurationSpec(meta.durationSpec);
    const dup = typeof isDurationDuplicated === "function" ? isDurationDuplicated(durText, parts) : false;
    if (durText && !dup) parts.push(durText);
  }
  if (meta.conditionRules.length) {
    const cr0 = meta.conditionRules[0];
    const crTag = _sbFormatConditionRuleTag(cr0, profile, session);
    const condNames = Array.isArray(cr0.condition) ? cr0.condition : [cr0.condition];
    const joinedLow = parts.join(" ").toLowerCase();
    const alreadyCovered = condNames.every(cn => cn && joinedLow.includes(String(cn).toLowerCase()));
    if (crTag && !alreadyCovered && !joinedLow.includes(crTag.toLowerCase())) {
      parts.push(crTag);
    }
  }
  if (meta.contestedCheck && !parts.some(p => /contest\s*:/i.test(p))) {
    const ccCue = _sbFormatContestedCheckCue(meta.contestedCheck);
    if (ccCue) parts.push(ccCue);
  }
  let summary = parts.join(" · ");
  if (meta.rechargeMin) {
    const rTag = `Recharge ${meta.rechargeMin}–6`;
    if (!/recharge\s+\d/i.test(item.name || "") && !/recharge\s+\d/i.test(summary)) {
      summary = summary ? `${rTag} · ${summary}` : rTag;
    }
  } else if (meta.cadence && meta.cadence !== "unlimited") {
    if (meta.cadence === "perDay") {
      if (item.usesPerDay && !/\d+\s*\/\s*day/i.test(item.name || "") && !/\d+\s*\/\s*day/i.test(summary)) {
        summary = summary ? `${item.usesPerDay}/day · ${summary}` : `${item.usesPerDay}/day`;
      }
    } else if (typeof appendCadenceIfMissing === "function") {
      const cLabel = typeof formatCadenceLabel === "function" ? formatCadenceLabel(meta.cadence, meta.rechargeMin) : "";
      if (cLabel) summary = appendCadenceIfMissing(summary, cLabel);
    }
  }
  return summary;
}

function _sbOpenEntryModal(title, item, categoryLabel, trigger, profile = null, session = null) {
  const facts = [];
  const meta = _sbEntryEffectsMeta(item, profile, session);
  const atkStats = item?.attack ? _sbComputeAttackStats(item, profile, session) : null;
  if (categoryLabel) facts.push(["Type", categoryLabel]);
  if (meta.reactionKind) {
    const rLabel = typeof formatReactionKindTiming === "function"
      ? formatReactionKindTiming(meta.reactionKind)
      : meta.reactionKind;
    facts.push(["Timing", rLabel]);
  }
  if (meta.rechargeMin) {
    facts.push(["Recharge", `Roll d6 at start of turn; recharges on ${meta.rechargeMin}–6`]);
  } else if (meta.cadence && meta.cadence !== "unlimited") {
    const cLabel = typeof formatCadenceLabel === "function"
      ? formatCadenceLabel(meta.cadence, meta.rechargeMin)
      : meta.cadence;
    if (cLabel) facts.push(["Cadence", cLabel]);
  }
  if (item.cost && item.cost > 1) facts.push(["Cost", `${item.cost} Legendary Actions`]);
  if (meta.durationSpec && typeof formatDurationSpec === "function") {
    const durLabel = formatDurationSpec(meta.durationSpec);
    if (durLabel) facts.push(["Duration", durLabel]);
  }
  if (meta.auraRadius || meta.targetScope) {
    const scopeText = meta.targetScope === "selfOrAllies"
      ? "Self or Allies"
      : (meta.targetScope === "selfAndAllies" ? "Self and Allies" : meta.targetScope);
    facts.push(["Area / Target", [scopeText, meta.auraRadius].filter(Boolean).join(" · ")]);
  }
  if (item.attack) {
    const a = item.attack;
    const toHitVal = atkStats && Number.isFinite(atkStats.toHit) ? atkStats.toHit : a.toHit;
    if (Number.isFinite(toHitVal)) {
      const hitDisp = (atkStats && atkStats.toHitDisplay) ? atkStats.toHitDisplay : _sbSigned(toHitVal);
      const hasHitMod = Boolean(atkStats && (atkStats.attackBonus !== 0 || (Array.isArray(atkStats.attackBonusDice) && atkStats.attackBonusDice.length)));
      const modSuffix = hasHitMod ? ` (base ${_sbSigned(atkStats.baseToHit)})` : "";
      facts.push(["Attack", hitDisp + " to hit" + modSuffix]);
    }
    if (a.reach) facts.push(["Reach", a.reach]);
    if (a.range) facts.push(["Range", a.range]);
    if (a.target) facts.push(["Target", a.target]);
    if (Array.isArray(a.hits) && a.hits.length) {
      const hitList = a.hits.map((h, i) => {
        const hasAvg = h.average != null && h.average !== "" && Number.isFinite(Number(h.average));
        if (i === 0 && atkStats && atkStats.damageBonus !== 0) {
          const adjFormula = `${h.formula} ${_sbSigned(atkStats.damageBonus)}`;
          const head = hasAvg ? `${Math.max(0, Number(h.average) + atkStats.damageBonus)} (${adjFormula})` : adjFormula;
          return `${head}${h.damageType ? " " + h.damageType + " damage" : ""}`;
        }
        const head = hasAvg ? `${h.average} (${h.formula})` : `${h.formula}`;
        return `${head}${h.damageType ? " " + h.damageType + " damage" : ""}`;
      });
      if (atkStats && atkStats.extraDice.length) {
        for (const xd of atkStats.extraDice) {
          hitList.push(`${xd.dice}${xd.damageType ? " " + xd.damageType + " damage" : ""}`);
        }
      }
      facts.push(["Hit", hitList.join(" plus ")]);
    }
    if (atkStats && atkStats.critMin < 20) facts.push(["Critical Range", `${atkStats.critMin}–20`]);
    if (atkStats && atkStats.modifiers.length) {
      if (typeof createRuleLink === "function") {
        const modWrap = document.createElement("span");
        const modEntries = [
          ...(atkStats.attackBreakdown || []).map(b => ({ prefix: `${b.signed || (b.die ? (/^[+\u2212-]/.test(String(b.die)) ? b.die : ("+" + b.die)) : _sbSigned(b.value))} to hit (`, label: b.label, source: b.source, suffix: ")" })),
          ...(atkStats.damageBreakdown || []).map(b => ({ prefix: `${_sbSigned(b.value)} damage (`, label: b.label, source: b.source, suffix: ")" })),
          ...(atkStats.extraDice || []).map(x => ({ prefix: `+${x.dice}${x.damageType ? " " + x.damageType : ""} (`, label: x.source, source: x.sourceObj, suffix: ")" }))
        ];
        if (modEntries.length) {
          modEntries.forEach((me, idx) => {
            if (idx > 0) modWrap.append(document.createTextNode("; "));
            modWrap.append(
              document.createTextNode(me.prefix),
              me.source ? createRuleLink(me.label, me.source, { profile, session, push: true }) : document.createTextNode(me.label),
              document.createTextNode(me.suffix)
            );
          });
          facts.push(["Active Modifiers", modWrap]);
        } else {
          facts.push(["Active Modifiers", atkStats.modifiers.join("; ")]);
        }
      } else {
        facts.push(["Active Modifiers", atkStats.modifiers.join("; ")]);
      }
    }
  }
  if (meta.conditionRules.length) {
    const crNode = typeof renderConditionRuleLinks === "function"
      ? renderConditionRuleLinks(meta.conditionRules, { profile, session, push: true })
      : null;
    if (crNode) {
      facts.push(["Condition Rule", crNode]);
    } else {
      const crText = meta.conditionRules.map(cr => _sbFormatConditionRuleTag(cr, profile, session)).filter(Boolean).join("; ");
      if (crText) facts.push(["Condition Rule", crText]);
    }
  }
  if (meta.turnTriggers.length && typeof formatTurnTriggerCue === "function") {
    const cues = meta.turnTriggers.map(t => {
      const c = formatTurnTriggerCue(t, profile, session);
      return c ? `${c.label}: ${c.note}` : "";
    }).filter(Boolean);
    if (cues.length) facts.push(["Turn Triggers", cues.join(" · ")]);
  }
  if (meta.zeroHpStoppers.length) {
    const zText = meta.zeroHpStoppers.map(z => `${z.name || title} (${z.mode === "prompt" ? "Prompt" : "Auto"} at 0 HP)`).join("; ");
    facts.push(["0 HP Stopper", zText]);
  }
  const sbObj = profile?.statblock || null;
  if (sbObj?.name && typeof createRuleLink === "function") {
    facts.push(["Granted by", createRuleLink(sbObj.name, { kind: "statblock", name: sbObj.name, statblockId: sbObj.id || "", section: "statblock" }, { profile, session, push: true })]);
  }
  const cleanText = String(item.text || "").replace(/\*+/g, "").trim();
  if (typeof showInfo === "function") {
    showInfo(title, facts, cleanText, { readOnly: true, navKey: "statblock:" + normalizeName(title) });
  }
}

function showStatblockInfo(profile, session, trigger = null) {
  const sb = profile?.statblock;
  if (!sb || typeof showInfo !== "function") return;
  const typeLine = [
    sb.size,
    sb.creatureType + (sb.subtype ? ` (${sb.subtype})` : ""),
    sb.alignment
  ].filter(Boolean).join(" · ");
  const condImmNode = (Array.isArray(sb.conditionImmunities) && sb.conditionImmunities.length && typeof renderSourceLinks === "function")
    ? renderSourceLinks(sb.conditionImmunities.map(ci => {
        const cap = String(ci || "").trim();
        const titled = cap ? cap.charAt(0).toUpperCase() + cap.slice(1) : "";
        return { label: cap, source: { kind: "condition", name: titled || cap } };
      }), { profile, session, push: true })
    : "";
  const facts = [
    ["Challenge", `CR ${sb.cr} (${(sb.xp || 0).toLocaleString()} XP)`],
    ["Proficiency Bonus", `+${sb.proficiencyBonus || profile.proficiency || 2}`],
    ["Creature", typeLine],
    ["Armor Class", sb.ac?.value + (sb.ac?.source ? ` (${sb.ac.source})` : "")],
    ["Hit Points", sb.hp?.average + (sb.hp?.formula ? ` (${sb.hp.formula})` : "")],
    ["Speed", sb.speed?.raw || "30 ft."],
    ["Senses", sb.senses?.raw || "—"],
    ["Languages", (sb.languages && sb.languages.length) ? sb.languages.join(", ") : "—"],
    ["Condition Immunities", condImmNode],
    ["Encounter Form", [sb.encounterForm, sb.functionalFamily, sb.subFamily].filter(Boolean).join(" › ")],
    ["Source", sb.source || "Homebrew"]
  ].filter(([, v]) => Boolean(v));
  const sbArt = typeof resolveStatblockArtwork === "function" ? resolveStatblockArtwork(sb) : null;
  showInfo(sb.name, facts, sb.notes || "", {
    readOnly: true,
    navKey: "statblock:" + normalizeName(sb.name),
    artwork: sbArt,
    afterRender: typeof renderStatblockTraitsList === "function"
      ? body => renderStatblockTraitsList(body, withResolvedRangeTierTraits(sb, profile, session), profile, session)
      : null
  });
}

function _sbLimitedMax(item) {
  if (Number.isInteger(item.usesPerDay) && item.usesPerDay > 0) return item.usesPerDay;
  if (Number.isInteger(item.uses) && item.uses > 0) return item.uses;
  if (item.cadence === "oncePerShortRest" || item.cadence === "oncePerLongRest") return 1;
  return 0;
}


function _sbPushActiveEffect(next, spec, meta, item, sb, profile, session, chosenScope = "") {
  if (!spec || !spec.name) return;
  const effName = spec.name;
  const effNames = [effName, ...(spec.aliases || [])].map(normalizeName);
  next.effects = Array.isArray(next.effects) ? next.effects : [];
  next.effects = next.effects.filter(e => !effNames.includes(normalizeName(e.name)));
  if (spec.exclusiveGroup) {
    next.effects = next.effects.filter(e => e.exclusiveGroup !== spec.exclusiveGroup);
  }
  if (spec.concentration) {
    endConcentration(next);
    next.concentration = effName;
  }
  const tHp = Number(spec.tempHP);
  if (Number.isFinite(tHp) && tHp > 0) {
    setSessionTempHp(next, tHp, { name: effName, effectName: effName, durationBound: Boolean(spec.tempHPDurationBound), endsWhenTempHpDepleted: Boolean(spec.endsWhenTempHpDepleted) });
  }
  const resolvedScope = chosenScope || (meta.targetScope === "selfOrAllies" ? "self" : (meta.targetScope || ""));
  const noteRaw = resolvedScope === "allies" && meta.actionGrant?.allyNote
    ? meta.actionGrant.allyNote
    : (resolvedScope === "self" && meta.actionGrant?.selfNote ? meta.actionGrant.selfNote : (spec.note || item.name));
  const note = _sbInterp(noteRaw, profile, session);
  const entry = conditionEntry(effName, 1, false, {
    id: typeof newID === "function" ? newID() : ("sb-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6)),
    note,
    persistent: false,
    fromActionGrant: true,
    ...(meta.durationSpec ? { durationSpec: meta.durationSpec } : {}),
    ...(meta.turnTriggers.length ? { turnTriggers: meta.turnTriggers } : {}),
    ...(resolvedScope ? { targetScope: resolvedScope } : {}),
    ...(meta.auraRadius ? { auraRadius: meta.auraRadius } : {}),
    ...(spec.exclusiveGroup ? { exclusiveGroup: spec.exclusiveGroup } : {}),
    ...(spec.concentration ? { fromConcentration: true } : {}),
    source: {
      kind: "statblock",
      name: item.name || sb.name,
      statblockId: sb.id || "",
      statblockName: sb.name || "",
      section: "feature"
    }
  });
  next.effects.push(entry);
}

function _sbRemoveActiveEffect(next, spec, profile = null) {
  if (!spec || !spec.name) return;
  const rawNames = [spec.name, ...(spec.aliases || [])];
  removeMatchingSessionEffects(next, rawNames, {
    reason: "end",
    profile,
    concentration: Boolean(spec.concentration),
    concentrationName: spec.name
  });
  return;
}

function _sbRenderActionRow(parent, opts) {
  const { title, summary, item, categoryLabel, controlBuilder, rowClass = "", profile = null, session = null, actionId = "", details = null, onSummaryClick: onSummaryClickOverride = null, mode = null } = opts;
  const hasAttackMath = Boolean(
    item?.attack &&
    (Number.isFinite(Number(item.attack.toHit)) || (Array.isArray(item.attack.hits) && item.attack.hits.length)) &&
    typeof showStatblockAttackMathPopover === "function"
  );
  const openFullRules = triggerEl => _sbOpenEntryModal(title, item, categoryLabel, triggerEl, profile, session);
  const onSummaryClick = hasAttackMath
    ? ev => {
        const meta = _sbEntryEffectsMeta(item, profile, session);
        const condText = meta.conditionRules.length
          ? meta.conditionRules.map(cr => _sbFormatConditionRuleTag(cr, profile, session)).filter(Boolean).join("; ")
          : "";
        showStatblockAttackMathPopover(ev.currentTarget, title, item, {
          profile,
          session,
          attackStats: _sbComputeAttackStats(item, profile, session),
          conditionRuleText: condText,
          onFullRules: () => openFullRules(ev.currentTarget)
        });
      }
    : null;

  const entry = appendText(parent, "div", "");
  entry.className = "swAction" + (rowClass ? " " + rowClass : "");
  if (actionId) {
    entry.dataset.actionId = actionId;
    if (actionId === "opportunity-attack") entry.dataset.actionKey = "opportunity attack";
  }
  if (item && typeof item === "object" && actionId !== "opportunity-attack") {
    const _rowMeta = _sbEntryEffectsMeta(item, profile, session);
    const _ag = _rowMeta?.actionGrant || null;
    const _cns = Array.isArray(_rowMeta?.activeEffs)
      ? _rowMeta.activeEffs.filter(e => e && e.type === "contextualNote")
      : [];
    const _cnTe = _cns.flatMap(cn => Array.isArray(cn.triggerEvents) && cn.triggerEvents.length
      ? cn.triggerEvents
      : (cn.triggerEvent ? (Array.isArray(cn.triggerEvent) ? cn.triggerEvent : [cn.triggerEvent]) : []));
    const _rawTe = Array.isArray(_ag?.triggerEvents) && _ag.triggerEvents.length
      ? _ag.triggerEvents
      : (Array.isArray(item.triggerEvents) && item.triggerEvents.length
        ? item.triggerEvents
        : (_ag?.triggerEvent
          ? (Array.isArray(_ag.triggerEvent) ? _ag.triggerEvent : [_ag.triggerEvent])
          : (item.triggerEvent
            ? (Array.isArray(item.triggerEvent) ? item.triggerEvent : [item.triggerEvent])
            : _cnTe)));
    const _teClean = _rawTe.map(x => String(x || "").trim()).filter(Boolean);
    if (_teClean.length) entry.dataset.triggerEvents = _teClean.join(",");
    if (_ag?.requiresNotSurprised || item.requiresNotSurprised || _cns.some(cn => cn.requiresNotSurprised)) entry.dataset.requiresNotSurprised = "true";
    const _isFirstTurn = Boolean(
      _ag?.firstTurnOnly || item.firstTurnOnly || _cns.some(cn => cn.firstTurnOnly) ||
      _ag?.triggerPredicates?.onFirstTurn || item.triggerPredicates?.onFirstTurn ||
      (_teClean.length > 0 && _teClean.every(ev => ev === "onFirstTurn"))
    );
    if (_isFirstTurn) entry.dataset.firstTurnOnly = "true";
    if (_ag?.firstRoundOnly || item.firstRoundOnly || _cns.some(cn => cn.firstRoundOnly)) {
      entry.dataset.firstRoundOnly = "true";
    }
    const _rxPool = String(_ag?.reactionPoolId || item.reactionPoolId || "").trim();
    if (_rxPool) entry.dataset.reactionPoolId = _rxPool;
    const _cad = String(_ag?.cost?.cadence || _rowMeta?.cadence || "").trim();
    if (_cad) entry.dataset.cadence = _cad;
    if (_ag?.outOfCombatOnly || item.outOfCombatOnly) entry.dataset.outOfCombatOnly = "true";
    const _gKey = String(_ag?.id || item.id || (typeof normalizeName === "function" ? normalizeName(item.name || title) : "")).trim();
    if (_gKey) entry.dataset.grantKey = _gKey;
  }
  const finalOnSummaryClick = typeof onSummaryClickOverride === "function" ? onSummaryClickOverride : onSummaryClick;
  const finalDetails = typeof details === "function" ? details : (ev => openFullRules(ev.currentTarget));
  const { actions: right } = createRuleElementRow(entry, {
    name: title,
    summary: summary || "",
    details: finalDetails,
    onSummaryClick: finalOnSummaryClick,
    mode,
    summaryTitle: "View attack & damage formula",
    rowClass: "swActionRow",
    actionsClass: "rowActions swActionRight",
    alwaysCreateActions: typeof controlBuilder === "function"
  });
  if (typeof controlBuilder === "function" && right) {
    controlBuilder(right);
  }
  return entry;
}

function _sbAppendDisabledReasonPill(right, beforeBtn, reason) {
  return appendDisabledReasonPill(right, reason, { before: beforeBtn });
}

function _sbBuildEffectControls(right, opts) {
  const _sbSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  const {
    item, meta, sb, profile, session, key,
    blocked, zoneBlocked, blockReason,
    resById, spendFn, limMax, limRem, isRech, rechSpent
  } = opts;

  const linkedRes = meta.resourceId ? resById.get(meta.resourceId) : null;
  const hasLinkedRes = Boolean(linkedRes);
  const linkedRem = hasLinkedRes ? Math.max(0, Number(linkedRes.value) || 0) : null;

  const spendCost = next => {
    if (hasLinkedRes) {
      if (String(meta.resourceId).startsWith("statblock:lim:")) {
        const sbKey = String(meta.resourceId).slice("statblock:lim:".length);
        const cur = _sbState(next);
        cur.limitedSpent[sbKey] = Math.min(linkedRes.max, (Number(cur.limitedSpent[sbKey]) || 0) + 1);
      } else {
        next.spent = next.spent || {};
        next.spent[meta.resourceId] = Math.min(linkedRes.max, (Number(next.spent[meta.resourceId]) || 0) + 1);
      }
    }
    if (typeof spendFn === "function") spendFn(next);
  };

  // 0. Standalone contestedCheck (MUST NOT fall into toggleEffect auto-apply; mirrors combat.js:6150-6151,6193)
  const isStandaloneContested = Boolean(meta.contestedCheck && !meta.actionGrant?.weaponRider);
  if (isStandaloneContested) {
    const teForCC = meta.toggleEffect || null;
    const tNamesCC = teForCC ? [teForCC.name, ...(teForCC.aliases || [])].map(normalizeName) : [];
    const activeEntryCC = teForCC ? ((session.effects || []).find(e => tNamesCC.includes(normalizeName(e.name))) || null) : null;
    const isActiveCC = Boolean(activeEntryCC);
    if (!teForCC || !isActiveCC) {
      const noUses = (hasLinkedRes && linkedRem <= 0) || (!hasLinkedRes && limMax > 0 && limRem <= 0) || (isRech && rechSpent);
      const legCost = Math.max(1, Number(meta.actionGrant?.cost?.amount ?? item?.cost) || 1);
      const isMultiCostLeg = String(meta.actionGrant?.cost?.pool || meta.reactionKind || "").toLowerCase() === "legendary" && legCost > 1;
      const ccBtn = appendText(right, "button", isMultiCostLeg ? `Contest (${legCost})` : "Contest");
      ccBtn.type = "button";
      ccBtn.className = "swActionUseBtn";
      ccBtn.dataset.sbContestBtn = item.name || meta.actionGrant?.name || "";
      const dis = Boolean(zoneBlocked || noUses);
      ccBtn.disabled = dis;
      if (dis) _sbAppendDisabledReasonPill(right, ccBtn, zoneBlocked ? blockReason : "No uses remaining");
      ccBtn.addEventListener("click", ev => {
        if (typeof openCheckRollModal !== "function") return;
        const contestedGrant = meta.actionGrant
          ? {
              ...meta.actionGrant,
              contestedCheck: meta.contestedCheck,
              name: meta.actionGrant.name || item.name || "",
              ...(teForCC && !meta.actionGrant.toggleEffect ? { toggleEffect: teForCC } : {})
            }
          : {
              type: "actionGrant",
              name: item.name || "",
              summary: item.text || "",
              contestedCheck: meta.contestedCheck,
              ...(teForCC ? { toggleEffect: teForCC } : {})
            };
        const actorProf = _sbSurf?.profile || profile;
        const actorSess = _sbSurf?.session || session;
        const ccZone = String(contestedGrant.zone || opts.zone || "").trim().toLowerCase();
        openCheckRollModal(null, {
          contestedGrant,
          name: item.name || contestedGrant.name || "Contested Check",
          source: { kind: "statblock", name: sb?.name || actorProf?.name || "Statblock" },
          linkedRes: hasLinkedRes ? linkedRes : null,
          cost: contestedGrant.cost || null,
          spendFn: spendCost,
          trigger: ev.currentTarget || null,
          profile: actorProf,
          session: actorSess,
          zone: ccZone
        });
      });
      return;
    }
  }

  // 1. Executable toggleEffect (standard Activate/End or Self/Allies for targetScope: "selfOrAllies")
  if (meta.toggleEffect) {
    const te = meta.toggleEffect;
    const tNames = [te.name, ...(te.aliases || [])].map(normalizeName);
    const activeEntry = (session.effects || []).find(e => tNames.includes(normalizeName(e.name))) || null;
    const isActive = Boolean(activeEntry);
    const noUses = (hasLinkedRes && linkedRem <= 0) || (!hasLinkedRes && limMax > 0 && limRem <= 0) || (isRech && rechSpent);

    if (meta.targetScope === "selfOrAllies") {
      const curScope = isActive ? (activeEntry.targetScope || "self") : "";
      for (const [scopeKey, scopeLabel] of [["self", "Self"], ["allies", "Allies"]]) {
        const btn = appendText(right, "button", scopeLabel);
        btn.type = "button";
        const pressed = isActive && curScope === scopeKey;
        btn.setAttribute("aria-pressed", String(pressed));
        if (pressed) btn.className = "is-active";
        const dis = !pressed && (zoneBlocked || (!isActive && noUses));
        btn.disabled = dis;
        if (dis) _sbAppendDisabledReasonPill(right, right.firstChild, zoneBlocked ? blockReason : "No uses remaining");
        btn.addEventListener("click", () => {
          if (pressed) {
            _sbUpdate(_sbSurf, "Ended " + te.name, next => _sbRemoveActiveEffect(next, te));
          } else {
            _sbUpdate(_sbSurf, `Activated ${te.name} (${scopeLabel})`, next => {
              if (!isActive) spendCost(next);
              _sbPushActiveEffect(next, te, meta, item, sb, profile, session, scopeKey);
            });
          }
        });
      }
      return;
    }

    if (isRech && rechSpent && !isActive) {
      const rollBtn = appendText(right, "button", `Roll d6 (${meta.rechargeMin}–6)`);
      rollBtn.type = "button";
      rollBtn.className = "restPrimary sbRechargeBtn";
      rollBtn.dataset.rechargeKey = key;
      rollBtn.addEventListener("click", () => {
        const roll = Math.floor(Math.random() * 6) + 1;
        const ok = roll >= meta.rechargeMin;
        _sbUpdate(_sbSurf, 
          ok ? `Recharged ${item.name} (rolled ${roll})` : `${item.name} did not recharge (rolled ${roll}, needs ${meta.rechargeMin}+)`,
          s => { if (ok) delete _sbState(s).rechargeSpent[key]; }
        );
      });
      return;
    }

    const btn = appendText(right, "button", isActive ? "End" : "Activate");
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(isActive));
    btn.className = "swActionUseBtn" + (isActive ? " is-active" : "");
    const dis = !isActive && (zoneBlocked || noUses);
    btn.disabled = dis;
    if (dis) _sbAppendDisabledReasonPill(right, btn, zoneBlocked ? blockReason : "No uses remaining");
    btn.addEventListener("click", () => {
      if (isActive) {
        _sbUpdate(_sbSurf, "Ended " + te.name, next => _sbRemoveActiveEffect(next, te));
      } else {
        _sbUpdate(_sbSurf, "Activated " + te.name, next => {
          spendCost(next);
          _sbPushActiveEffect(next, te, meta, item, sb, profile, session);
        });
      }
    });
    return;
  }

  // 2. Recharge action (with optional one-shot activeEffect push)
  if (isRech) {
    if (!rechSpent) {
      const useBtn = appendText(right, "button", "Use");
      useBtn.type = "button";
      useBtn.className = "swActionUseBtn";
      useBtn.disabled = zoneBlocked;
      if (zoneBlocked) _sbAppendDisabledReasonPill(right, useBtn, blockReason);
      useBtn.addEventListener("click", () => {
        _sbUpdate(_sbSurf, "Used " + item.name, s => {
          _sbState(s).rechargeSpent[key] = true;
          if (hasLinkedRes) {
            s.spent = s.spent || {};
            s.spent[meta.resourceId] = Math.min(linkedRes.max, (Number(s.spent[meta.resourceId]) || 0) + 1);
          }
          if (meta.activeEffect) _sbPushActiveEffect(s, meta.activeEffect, meta, item, sb, profile, session);
        });
      });
    } else {
      const rollBtn = appendText(right, "button", `Roll d6 (${meta.rechargeMin}–6)`);
      rollBtn.type = "button";
      rollBtn.className = "restPrimary sbRechargeBtn";
      rollBtn.dataset.rechargeKey = key;
      rollBtn.addEventListener("click", () => {
        const roll = Math.floor(Math.random() * 6) + 1;
        const ok = roll >= meta.rechargeMin;
        _sbUpdate(_sbSurf, 
          ok ? `Recharged ${item.name} (rolled ${roll})` : `${item.name} did not recharge (rolled ${roll}, needs ${meta.rechargeMin}+)`,
          s => { if (ok) delete _sbState(s).rechargeSpent[key]; }
        );
      });
    }
    return;
  }

  // 2b. triggerChoices / standalone secondaryTarget choice dialog (Pass M7p.60c2)
  const _sbAg = meta.actionGrant || null;
  const _sbHasChoices = Boolean(Array.isArray(_sbAg?.triggerChoices?.options) && _sbAg.triggerChoices.options.length);
  const _sbHasSec = Boolean(!_sbHasChoices && _sbAg?.secondaryTarget && typeof _sbAg.secondaryTarget === "object");
  if ((_sbHasChoices || _sbHasSec) && typeof openTriggerChoiceDialog === "function") {
    const noUses = (hasLinkedRes && linkedRem <= 0) || (!hasLinkedRes && limMax > 0 && limRem <= 0);
    const useBtn = appendText(right, "button", _sbHasChoices ? "Choose" : (opts.useLabel || "Use"));
    useBtn.type = "button";
    useBtn.className = "swActionUseBtn";
    useBtn.disabled = zoneBlocked || noUses;
    if (zoneBlocked) _sbAppendDisabledReasonPill(right, useBtn, blockReason);
    else if (noUses) _sbAppendDisabledReasonPill(right, useBtn, "No uses remaining");
    useBtn.addEventListener("click", () => {
      const _sbCostLabel = hasLinkedRes
        ? (linkedRes?.label || linkedRes?.name || "1 Use")
        : (limMax > 0 ? "1 Use" : "");
      openTriggerChoiceDialog({
        grant: _sbAg,
        ag: _sbAg,
        title: item.name,
        profile,
        session,
        trigger: useBtn,
        zone: _sbAg?.zone || "special",
        cadence: meta.cadence || _sbAg?.cadence || "",
        grantKey: String(_sbAg?.id || normalizeName(item.name)),
        costLabel: _sbCostLabel,
        spendFn: spendCost,
        update: (msg, fn) => _sbUpdate(_sbSurf, msg, fn)
      });
    });
    return;
  }

  // 3. Linked resourcePool or limited-use or one-shot activeEffect
  const noUses = (hasLinkedRes && linkedRem <= 0) || (!hasLinkedRes && limMax > 0 && limRem <= 0);
  const useBtn = appendText(right, "button", opts.useLabel || "Use");
  useBtn.type = "button";
  useBtn.className = "swActionUseBtn";
  useBtn.disabled = zoneBlocked || noUses;
  if (zoneBlocked) _sbAppendDisabledReasonPill(right, useBtn, blockReason);
  else if (noUses) _sbAppendDisabledReasonPill(right, useBtn, "No uses remaining");
  useBtn.addEventListener("click", () => {
    _sbUpdate(_sbSurf, (opts.toastPrefix || "Used ") + item.name, s => {
      spendCost(s);
      if (meta.activeEffect) _sbPushActiveEffect(s, meta.activeEffect, meta, item, sb, profile, session);
    });
  });
}


function _sbPowerMatchesZone(power, zone) {
  return powerMatchesCastingZone(power, zone);
}

function renderStatblockPowerCastingActions(zones, sb, profile, session, ctx = {}) {
  const blocks = Array.isArray(sb?.casting) ? sb.casting : [];
  if (!blocks.length) return;
  const { actionCol, bonusCol, reactionCol, freeCol } = zones || {};
  const casting = castingStats(profile, session);
  if (!casting) return;
  const innateInfo = statblockInnateCastingUses(profile, session);
  const blocked = Boolean(ctx.blocked);
  const canDoReact = ctx.canDoReact !== undefined ? Boolean(ctx.canDoReact) : !blocked;

  const showSbCastingTimingInfo = (title, timingLabel, powersList, timingRule, filterKey, powerType, isBlocked) => {
    const isTech = powerType === "Tech";
    const dc = isTech ? casting.techDC : casting.forceDC;
    const atk = isTech ? casting.techAttack : casting.forceAttack;
    const poolMax = isTech ? casting.techMax : casting.forceMax;
    const poolRem = isTech ? casting.techRemaining : casting.forceRemaining;
    const maxLvl = isTech ? casting.maxTechLevel : casting.maxForceLevel;
    const poolLabel = poolMax > 0
      ? (poolRem + "/" + poolMax + " " + powerType + " Points" + (maxLvl > 0 ? " (max L" + maxLvl + ")" : ""))
      : "Innate casting";
    const facts = [
      ["Casting Time", timingLabel],
      [powerType + "casting", "DC " + dc + " · " + _sbSigned(atk) + " attack · " + poolLabel]
    ];
    const sorted = [...powersList].sort((a, b) => (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name));
    showInfo(title, facts, timingRule, {
      readOnly: true,
      afterRender: body => {
        if (sorted.length) {
          const h3 = appendText(body, "h3", "Known " + title + " (" + sorted.length + ")");
          h3.className = "infoSubHead";
          const ul = appendText(body, "ul", "");
          ul.className = "infoLinkList";
          for (const p of sorted) {
            const li = appendText(ul, "li", "");
            const pKey = normalizeName(p.name);
            const innateEntry = innateInfo.byName.get(pKey);
            const isInnateAtWill = innateInfo.atWillSet.has(pKey);
            const lvl = p.level ? "L" + p.level : "At-will";
            const isMultiMode = powerCastingModes(p).length > 1;
            const castTimeMeta = filterKey === "Special"
              ? (" · " + (normalizeLongerCastingTimeLabel(p)))
              : (isMultiMode && p.castingPeriodText ? (" · " + String(p.castingPeriodText).trim()) : "");
            const conc = p.concentration ? " · Concentration" : "";
            const cost = innateEntry
              ? (" · " + innateEntry.remaining + "/" + innateEntry.max + " innate")
              : (isInnateAtWill ? " · Innate" : (p.level && poolMax > 0 ? (" · " + powerPointCost(p.level) + " points") : ""));
            if (typeof createRuleLink === "function") {
              li.append(createRuleLink(p.name, { kind: "power", name: p.name }, { profile, session, push: true }));
            } else {
              appendText(li, "strong", p.name);
            }
            li.append(document.createTextNode(" (" + lvl + cost + castTimeMeta + conc + ")"));
          }
        }
        const _sbInfoSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
        const _sbInfoCanCast = !_sbInfoSurf || _sbInfoSurf.hostAdapter?.allowMutation !== false || typeof _sbInfoSurf.hostAdapter?.onCastPower === "function";
        if (!isBlocked && _sbInfoCanCast) {
          const bar = appendText(body, "div", "");
          bar.className = "row wrap";
          bar.style.marginTop = "12px";
          const castNow = appendText(bar, "button", "Open Cast dialog");
          castNow.type = "button";
          castNow.className = "primary";
          castNow.addEventListener("click", () => {
            getElementById("infoModal")?.close();
            const activeSurf = (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null) || _sbInfoSurf;
            if (activeSurf && typeof activeSurf.hostAdapter?.onCastPower === "function") {
              activeSurf.hostAdapter.onCastPower(filterKey, document.activeElement, { powerType, profile: activeSurf.profile, session: activeSurf.session, handle: activeSurf.handle });
            } else {
              openCastChooser(filterKey, document.activeElement, "", { powerType });
            }
          });
        }
      }
    });
  };

  const timingDefs = [
    {
      zone: "Action",
      col: actionCol,
      timingLabel: "1 Action",
      rule: "At-will powers cost 0 points. Leveled powers spend Force or Tech Points equal to **1 + power level** (or innate per-day uses when listed as Innate).",
      isBlocked: blocked,
      blockReason: "Cannot cast powers while Incapacitated"
    },
    {
      zone: "BonusAction",
      col: bonusCol,
      timingLabel: "1 Bonus Action",
      rule: "**SW5e Bonus Action Rule (Player's Handbook Ch. 10):** You can only cast one 1st-level or higher power using your action or bonus action on each of your turns. Once you've done so, you can only cast **at-will** powers with your action or bonus action on that turn.",
      isBlocked: blocked,
      blockReason: "Cannot cast powers while Incapacitated"
    },
    {
      zone: "Reaction",
      col: reactionCol,
      timingLabel: "1 Reaction",
      rule: "Cast immediately in response to the power's stated trigger (on your turn or another creature's). You regain your reaction at the start of your next turn.",
      isBlocked: !canDoReact,
      blockReason: blocked ? "Cannot cast powers while Incapacitated" : "Cannot take reactions right now"
    },
    {
      zone: "Special",
      col: freeCol,
      timingLabel: "Longer Casting Time",
      rule: "Powers with casting times longer than 1 action (1 minute, 10 minutes, 1 hour). Casting a power with a longer casting time requires spending your action each turn and maintaining concentration until complete (if broken, the power fails without spending Force or Tech Points).",
      isBlocked: blocked,
      blockReason: "Cannot cast powers while Incapacitated"
    }
  ];

  for (const powerType of ["Force", "Tech"]) {
    const typedPowers = knownPowerRecords(profile, powerType, session);
    if (!typedPowers.length) continue;
    const isTech = powerType === "Tech";
    const dc = isTech ? casting.techDC : casting.forceDC;
    const atk = isTech ? casting.techAttack : casting.forceAttack;
    const poolMax = isTech ? casting.techMax : casting.forceMax;
    const poolRem = isTech ? casting.techRemaining : casting.forceRemaining;
    const poolSummary = poolMax > 0
      ? (poolRem + "/" + poolMax + (isTech ? " TP" : " FP"))
      : "Innate";
    const triggerTitle = "Cast a " + powerType + " Power";

    for (const def of timingDefs) {
      if (!def.col) continue;
      const bucket = typedPowers.filter(p => _sbPowerMatchesZone(p, def.zone));
      if (!bucket.length) continue;

      const emptyP = def.col.querySelector(":scope > p.muted");
      if (emptyP && /^No (actions|bonus actions|reactions) listed\.$/.test(emptyP.textContent.trim())) {
        emptyP.remove();
      }

      const innateInBucket = bucket
        .map(p => innateInfo.byName.get(normalizeName(p.name)))
        .filter(Boolean);
      const summaryParts = [
        bucket.length + " known",
        "DC " + dc + " · " + _sbSigned(atk),
        poolSummary
      ];
      if (innateInBucket.length) {
        const remSum = innateInBucket.reduce((s, e) => s + e.remaining, 0);
        const maxSum = innateInBucket.reduce((s, e) => s + e.max, 0);
        summaryParts.push(remSum + "/" + maxSum + " innate");
      }

      const _sbEntrySurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
      const _sbEntryCanCast = !_sbEntrySurf || _sbEntrySurf.hostAdapter?.allowMutation !== false || typeof _sbEntrySurf.hostAdapter?.onCastPower === "function";
      const entry = actionEntry(def.col, triggerTitle, summaryParts.join(" · "), {
        use: _sbEntryCanCast ? (ev => {
          const activeSurf = (typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null) || _sbEntrySurf;
          if (activeSurf && typeof activeSurf.hostAdapter?.onCastPower === "function") {
            activeSurf.hostAdapter.onCastPower(def.zone, ev.currentTarget, { powerType, profile: activeSurf.profile, session: activeSurf.session, handle: activeSurf.handle });
          } else {
            openCastChooser(def.zone, ev.currentTarget, "", { powerType });
          }
        }) : null,
        useLabel: "Cast",
        disabled: def.isBlocked,
        disabledTitle: def.isBlocked ? def.blockReason : "",
        details: () => showSbCastingTimingInfo(
          triggerTitle + " (" + def.timingLabel + ")",
          def.timingLabel,
          bucket,
          def.rule,
          def.zone,
          powerType,
          def.isBlocked
        )
      });
      if (entry) {
        entry.dataset.sbCastZone = def.zone;
        entry.dataset.sbCastType = powerType;
      }
    }
  }
}

/**
 * Pure helper (Pass M8p.37d): resolves all bonus actions surfaced on Standalone Statblock
 * and Companion play sheets — combining explicit `sb.bonusActions[]`, bonus-routed `sb.traits[]`,
 * and any additional `zone: "bonus"` grants from `resolveGrantedActions(profile, session)`
 * (matching GM Solo/Squad parity in `gm-detail.js`), deduplicated by canonical name.
 */
function resolveStatblockSurfacedBonusActions(profile, session) {
  const sb = profile?.statblock;
  if (!sb) return [];
  const sess = (session && typeof session === "object") ? session : {};
  const out = [];
  const seen = new Set();
  const markSeen = name => {
    const n = normalizeName(name);
    if (n) seen.add(n);
  };

  for (const ba of (sb.bonusActions || [])) {
    if (!ba || !ba.name) continue;
    const norm = normalizeName(ba.name);
    if (seen.has(norm)) continue;
    markSeen(ba.name);
    const meta = _sbEntryEffectsMeta(ba, profile, sess);
    if (meta.actionGrant?.name) markSeen(meta.actionGrant.name);
    out.push({ name: ba.name, canonicalKey: norm, sourceKind: "bonusActions", item: ba, grant: meta.actionGrant || null });
  }

  for (const tr of (sb.traits || [])) {
    if (!tr || !tr.name) continue;
    const route = classifyStatblockTrait(tr, profile, sess);
    if (route.placement !== "bonus") continue;
    const norm = normalizeName(tr.name);
    if (seen.has(norm)) continue;
    markSeen(tr.name);
    const meta = _sbEntryEffectsMeta(tr, profile, sess);
    if (meta.actionGrant?.name) markSeen(meta.actionGrant.name);
    out.push({ name: tr.name, canonicalKey: norm, sourceKind: "trait", item: tr, grant: meta.actionGrant || route.actionGrant || null });
  }

  const showRoutedModalBonus = typeof getShowRoutedModalBonusActions === "function"
    ? Boolean(getShowRoutedModalBonusActions())
    : false;
  const granted = resolveGrantedActions(profile, sess) || [];
  for (const ga of granted) {
    if (!ga || ga.zone !== "bonus" || !ga.name) continue;
    if (ga.routedBonusToWeaponModal && !showRoutedModalBonus) continue;
    const norm = normalizeName(ga.name);
    if (!norm || seen.has(norm)) continue;
    markSeen(ga.name);
    out.push({ name: ga.name, canonicalKey: norm, sourceKind: "granted", item: null, grant: ga });
  }

  return out;
}

function _sbIsValidWeaponAttack(a) {
  return Boolean(
    a && !a.isMultiattack && a.attack &&
    (Number.isFinite(Number(a.attack.toHit)) || (Array.isArray(a.attack.hits) && a.attack.hits.length))
  );
}

function _sbIsMeleeWeaponAttack(a) {
  if (!_sbIsValidWeaponAttack(a)) return false;
  const k = String(a.attack.kind || "").trim().toLowerCase();
  if (k.includes("power")) return false;
  return Boolean(
    a.attack.isMelee === true ||
    k === "melee" ||
    k === "meleeweapon" ||
    k === "meleeorrangedweapon" ||
    k === "meleeattack" ||
    k.includes("melee")
  );
}

function _sbIsRangedWeaponAttack(a) {
  if (!_sbIsValidWeaponAttack(a)) return false;
  const k = String(a.attack.kind || "").trim().toLowerCase();
  if (k.includes("power")) return false;
  return Boolean(
    a.attack.isRanged === true ||
    a.attack.ranged === true ||
    k === "ranged" ||
    k === "rangedweapon" ||
    k === "meleeorrangedweapon" ||
    k.includes("ranged")
  );
}

function _sbBuildUnarmedOaFallback(profile, session) {
  const scores = (typeof effectiveScores === "function" && profile?.abilities && session)
    ? effectiveScores(profile, session)
    : (profile?.statblock?.scores || {});
  const strScore = Number(scores?.Strength ?? profile?.statblock?.scores?.Strength);
  const strMod = Number.isFinite(strScore) ? Math.floor((strScore - 10) / 2) : 0;
  const pbRaw = Number(profile?.proficiency ?? profile?.statblock?.proficiencyBonus ?? 2);
  const pb = Number.isFinite(pbRaw) ? Math.max(0, pbRaw) : 2;
  const toHit = strMod + pb;
  const dmgVal = Math.max(1, 1 + strMod);
  return {
    name: "Unarmed strike",
    isMultiattack: false,
    cadence: "unlimited",
    text: `Melee Weapon Attack: ${_sbSigned(toHit)} to hit, reach 5 ft., one target. Hit: ${dmgVal} kinetic damage.`,
    attack: {
      kind: "melee",
      unarmed: true,
      ability: "Strength",
      toHit,
      reach: "5 ft.",
      target: "one target",
      hits: [{ average: dmgVal, formula: String(dmgVal), damageType: "kinetic" }]
    }
  };
}

function resolveStatblockOpportunityAttackCandidates(profile, session) {
  const sb = profile?.statblock;
  if (!sb) return { blocked: false, reason: "", disNote: "", candidates: [] };
  const sess = (session && typeof session === "object") ? session : {};
  const c = typeof conditionState === "function" ? conditionState(sess, profile) : {};
  const canDoReact = typeof canReact === "function"
    ? canReact(sess, profile)
    : (typeof canAct === "function" ? canAct(sess, profile) : true);
  if (!canDoReact) {
    return {
      blocked: true,
      reason: c?.shocked ? "Unavailable while Shocked" : "Unavailable while Incapacitated",
      disNote: "",
      candidates: []
    };
  }
  const ctAll = (typeof resolveDefenseEffects === "function"
    ? resolveDefenseEffects(profile, sess)?.combatTraits
    : null) || [];
  const rangedOa = ctAll.filter(ct => ct?.kind === "allowRangedOpportunityAttack");
  const ignDis = ctAll.filter(ct => ct?.kind === "ignoreDisengageOpportunityAttack");
  const disNote = ignDis.length
    ? (ignDis.some(ct => !ct.conditional) ? " · Ignores Disengage" : " · Ignores Disengage (conditional)")
    : "";

  const candidates = [];
  const seen = new Set();
  const pushCandidate = (item, meta = "", extraDisadvantageSource = "") => {
    const label = String(item?.name || "Unarmed strike").trim() || "Unarmed strike";
    const key = normalizeName(label);
    if (key && seen.has(key)) return;
    if (key) seen.add(key);
    candidates.push({ label, item, meta, extraDisadvantageSource });
  };

  const actions = Array.isArray(sb.actions) ? sb.actions : [];
  const meleeItems = actions.filter(_sbIsMeleeWeaponAttack);
  for (const act of meleeItems) {
    pushCandidate(act);
  }
  if (!meleeItems.length) {
    pushCandidate(_sbBuildUnarmedOaFallback(profile, sess));
  }

  if (rangedOa.length) {
    const meleeSet = new Set(meleeItems);
    for (const act of actions) {
      if (meleeSet.has(act) || !_sbIsRangedWeaponAttack(act)) continue;
      const wgAct = normalizeName(act.attack?.weaponGroup || act.weaponGroup || "");
      const isBlaster = Boolean(act.attack?.isBlaster || wgAct === "blaster");
      const hits = rangedOa.filter(ct => {
        const wg = normalizeName(ct.weaponGroup || "");
        if (!wg) return true;
        if (wg === "blaster") return isBlaster || !wgAct;
        return wgAct === wg;
      });
      if (!hits.length) continue;
      const tags = [...new Set(hits.map(ct => [
        String(ct.range || "").replace(/<=/g, "≤").replace(/>=/g, "≥"),
        ct.requiresMarkedTarget ? "marked target" : "",
        ct.disadvantage ? "disadvantage" : ""
      ].filter(Boolean).join(", ")).filter(Boolean))];
      const rangedDisSrc = hits.every(ct => ct.disadvantage)
        ? (hits.map(ct => ct.sourceName || (typeof ct.source === "string" ? ct.source : ct.source?.name) || "").find(Boolean) || "Ranged opportunity attack")
        : "";
      pushCandidate(act, tags.join(" / "), rangedDisSrc);
    }
  }

  return { blocked: false, reason: "", disNote, candidates };
}

function renderStatblockActions(profile, session) {
  const _sbSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  const sb = profile?.statblock;
  if (!sb) return;
  const actionCol = getElementById("actions");
  const bonusCol = getElementById("bonus");
  const reactionCol = getElementById("reaction");
  const freeCol = getElementById("freeTriggers");
  const freeWrap = getElementById("freeTriggersWrap");
  const restrictionEl = getElementById("actionRestriction");
  for (const node of [actionCol, bonusCol, reactionCol, freeCol].filter(Boolean)) node.replaceChildren();

  const c = conditionState(session, profile);
  const blocked = typeof canAct === "function" ? !canAct(session, profile) : false;
  const canDoReact = typeof canReact === "function" ? canReact(session, profile) : !blocked;
  if (restrictionEl && typeof _actionRestrictionText === "function") {
    restrictionEl.textContent = _actionRestrictionText(profile, session, c, blocked);
  }

  const st = _sbState(session);
  const resList = characterResources(profile, session);
  const resById = new Map(resList.map(r => [r.id, r]));
  const renderedEntryNames = new Set();
  const clearEmptyPlaceholder = col => {
    if (!col) return;
    const emptyP = col.querySelector(":scope > p.muted");
    if (emptyP && /^No (actions|bonus actions|reactions) listed\.$/.test(emptyP.textContent.trim())) {
      emptyP.remove();
    }
  };

  const _prefixUsage = (summary, meta, limMax, limRem, isRech, rechSpent) => {
    const linkedRes = meta.resourceId ? resById.get(meta.resourceId) : null;
    if (isRech && rechSpent) {
      const stripped = summary.replace(/^Recharge\s+\d+(?:[–-]6)?\s*·\s*/i, "");
      return `Spent · Recharges on ${meta.rechargeMin}–6` + (stripped ? " · " + stripped : "");
    }
    if (linkedRes) {
      return `${linkedRes.value}/${linkedRes.max} left` + (summary ? " · " + summary : "");
    }
    if (limMax > 0) {
      return `${limRem}/${limMax} left` + (summary ? " · " + summary : "");
    }
    return summary;
  };

  // ── 1. Action Column (Multiattack first, then Attacks / Recharge / Actions) ──
  const sortedActions = [
    ...(sb.actions || []).filter(a => a.isMultiattack),
    ...(sb.actions || []).filter(a => !a.isMultiattack)
  ];
  sortedActions.forEach((act, idx) => {
    renderedEntryNames.add(normalizeName(act.name));
    const key = _sbKey("act", act.name, idx);
    const meta = _sbEntryEffectsMeta(act, profile, session);
    const limMax = meta.resourceId ? 0 : _sbLimitedMax(act);
    const limSpent = Number(st.limitedSpent[key]) || 0;
    const limRem = Math.max(0, limMax - limSpent);
    const isRech = Boolean(meta.rechargeMin);
    const rechSpent = Boolean(st.rechargeSpent[key]);
    const hasEffectControl = Boolean(isRech || limMax > 0 || meta.toggleEffect || meta.activeEffect || meta.resourceId || (meta.contestedCheck && !meta.actionGrant?.weaponRider));
    const hasWeaponAttack = Boolean(
      act.attack &&
      !act.isMultiattack &&
      (Number.isFinite(Number(act.attack.toHit)) || (Array.isArray(act.attack.hits) && act.attack.hits.length)) &&
      typeof openStatblockWeaponAttack === "function"
    );
    const needsControl = Boolean(hasEffectControl || hasWeaponAttack);

    const summary = _prefixUsage(_sbFormatAttackSummary(act, profile, session), meta, limMax, limRem, isRech, rechSpent);
    _sbRenderActionRow(actionCol, {
      title: act.name,
      summary,
      item: act,
      categoryLabel: act.isMultiattack ? "Multiattack" : "Action",
      rowClass: act.isMultiattack ? "sbMultiattackRow" : "",
      profile,
      session,
      controlBuilder: needsControl ? right => {
        if (hasEffectControl) {
          _sbBuildEffectControls(right, {
            item: act, meta, sb, profile, session, key,
            blocked, zoneBlocked: blocked, blockReason: "Cannot take actions right now",
            resById, limMax, limRem, isRech, rechSpent,
            spendFn: (!meta.resourceId && !isRech && limMax > 0) ? s => {
              const cur = _sbState(s);
              cur.limitedSpent[key] = Math.min(limMax, (Number(cur.limitedSpent[key]) || 0) + 1);
            } : (isRech && meta.toggleEffect ? s => { _sbState(s).rechargeSpent[key] = true; } : null)
          });
        } else if (hasWeaponAttack) {
          const atkBtn = appendText(right, "button", "Attack");
          atkBtn.type = "button";
          atkBtn.className = "swActionUseBtn";
          atkBtn.dataset.sbAttackBtn = act.name;
          atkBtn.disabled = blocked;
          if (blocked) _sbAppendDisabledReasonPill(right, atkBtn, "Cannot take actions right now");
          atkBtn.addEventListener("click", ev => {
            openStatblockWeaponAttack(ev.currentTarget, act, profile, session, { phase: "action" });
          });
        }
      } : null
    });
  });

  if (!sortedActions.length) {
    appendText(actionCol, "p", "No actions listed.").className = "muted";
  }

  // ── 2. Bonus Action Column ──
  const bonusList = sb.bonusActions || [];
  bonusList.forEach((ba, idx) => {
    renderedEntryNames.add(normalizeName(ba.name));
    const key = _sbKey("bonus", ba.name, idx);
    const meta = _sbEntryEffectsMeta(ba, profile, session);
    if (meta.actionGrant?.name) renderedEntryNames.add(normalizeName(meta.actionGrant.name));
    const limMax = meta.resourceId ? 0 : _sbLimitedMax(ba);
    const limSpent = Number(st.limitedSpent[key]) || 0;
    const limRem = Math.max(0, limMax - limSpent);
    const isRech = Boolean(meta.rechargeMin);
    const rechSpent = Boolean(st.rechargeSpent[key]);
    const hasEffectControl = Boolean(isRech || limMax > 0 || meta.toggleEffect || meta.activeEffect || meta.resourceId || (meta.contestedCheck && !meta.actionGrant?.weaponRider));
    const hasWeaponAttack = Boolean(
      ba.attack &&
      (Number.isFinite(Number(ba.attack.toHit)) || (Array.isArray(ba.attack.hits) && ba.attack.hits.length)) &&
      typeof openStatblockWeaponAttack === "function"
    );
    const needsControl = Boolean(hasEffectControl || hasWeaponAttack);

    const summary = _prefixUsage(_sbFormatAttackSummary(ba, profile, session), meta, limMax, limRem, isRech, rechSpent);
    _sbRenderActionRow(bonusCol, {
      title: ba.name,
      summary,
      item: ba,
      categoryLabel: "Bonus Action",
      profile,
      session,
      controlBuilder: needsControl ? right => {
        if (hasEffectControl) {
          _sbBuildEffectControls(right, {
            item: ba, meta, sb, profile, session, key,
            blocked, zoneBlocked: blocked, blockReason: "Cannot take bonus actions right now",
            resById, limMax, limRem, isRech, rechSpent,
            spendFn: (!meta.resourceId && !isRech && limMax > 0) ? s => {
              const cur = _sbState(s);
              cur.limitedSpent[key] = Math.min(limMax, (Number(cur.limitedSpent[key]) || 0) + 1);
            } : (isRech && meta.toggleEffect ? s => { _sbState(s).rechargeSpent[key] = true; } : null)
          });
        } else if (hasWeaponAttack) {
          const atkBtn = appendText(right, "button", "Attack");
          atkBtn.type = "button";
          atkBtn.className = "swActionUseBtn";
          atkBtn.dataset.sbAttackBtn = ba.name;
          atkBtn.disabled = blocked;
          if (blocked) _sbAppendDisabledReasonPill(right, atkBtn, "Cannot take bonus actions right now");
          atkBtn.addEventListener("click", ev => {
            openStatblockWeaponAttack(ev.currentTarget, ba, profile, session, { phase: "bonus" });
          });
        }
      } : null
    });
  });
  if (!bonusList.length) {
    appendText(bonusCol, "p", "No bonus actions listed.").className = "muted";
  }

  // ── 3. Reaction Column (Standard Reactions + Legendary Actions + Lair Actions) ──
  const reactList = sb.reactions || [];
  reactList.forEach((rx, idx) => {
    renderedEntryNames.add(normalizeName(rx.name));
    const key = _sbKey("react", rx.name, idx);
    const meta = _sbEntryEffectsMeta(rx, profile, session);
    const limMax = meta.resourceId ? 0 : _sbLimitedMax(rx);
    const limSpent = Number(st.limitedSpent[key]) || 0;
    const limRem = Math.max(0, limMax - limSpent);
    const isRech = Boolean(meta.rechargeMin);
    const rechSpent = Boolean(st.rechargeSpent[key]);
    const rTag = typeof formatReactionKindTag === "function" ? formatReactionKindTag(meta.reactionKind || "standard") : "(Reaction)";
    const title = rx.name.includes("(") && /reaction/i.test(rx.name) ? rx.name : `${rx.name} ${rTag}`;
    const summary = _prefixUsage(_sbFormatAttackSummary(rx, profile, session), meta, limMax, limRem, isRech, rechSpent);

    _sbRenderActionRow(reactionCol, {
      title,
      summary,
      item: rx,
      categoryLabel: "Reaction",
      profile,
      session,
      controlBuilder: right => _sbBuildEffectControls(right, {
        item: rx, meta, sb, profile, session, key,
        blocked, zoneBlocked: !canDoReact, blockReason: "Cannot take reactions right now",
        resById, limMax, limRem, isRech, rechSpent,
        toastPrefix: "Used reaction: ",
        spendFn: (!meta.resourceId && !isRech && limMax > 0) ? s => {
          const cur = _sbState(s);
          cur.limitedSpent[key] = Math.min(limMax, (Number(cur.limitedSpent[key]) || 0) + 1);
        } : (isRech && meta.toggleEffect ? s => { _sbState(s).rechargeSpent[key] = true; } : null)
      })
    });
  });

  // Legendary Actions block
  if (sb.legendary && Array.isArray(sb.legendary.actions) && sb.legendary.actions.length) {
    const legMax = Math.max(1, Number(sb.legendary.count) || 3);
    const legRem = Math.max(0, legMax - (Number(st.legendaryUsed) || 0));
    const legWrap = appendText(reactionCol, "div", "");
    legWrap.className = "sbSubSection";
    const legHead = appendText(legWrap, "div", "");
    legHead.className = "sbSubHead";
    const legTitle = appendText(legHead, "div", "");
    const legBold = appendText(legTitle, "b", "");
    const legTrigger = appendText(legBold, "button", "Legendary Actions");
    legTrigger.type = "button";
    legTrigger.className = "headingTrigger";
    legTrigger.setAttribute("aria-haspopup", "dialog");
    legTrigger.setAttribute("aria-label", "Legendary Actions rules");
    legTrigger.addEventListener("click", ev => {
      if (typeof showMathPopover !== "function") return;
      const introText = sb.legendary.intro || `The creature can take ${legMax} legendary actions, choosing from the options below. Only one legendary action option can be used at a time and only at the end of another creature's turn. The creature regains spent legendary actions at the start of its turn.`;
      showMathPopover(ev.currentTarget, "Legendary Actions", [
        ["Actions per round", String(legMax)],
        ["Remaining", `${legRem} / ${legMax}`],
        ["Timing", "End of another creature's turn"]
      ], introText);
    });
    appendText(legTitle, "small", ` · ${legRem} / ${legMax} left`).className = "muted";
    const resetBtn = appendText(legHead, "button", "Reset");
    resetBtn.type = "button";
    resetBtn.className = "sbResetBtn";
    resetBtn.disabled = legRem >= legMax;
    resetBtn.addEventListener("click", () => {
      _sbUpdate(_sbSurf, "Reset Legendary Actions", s => { _sbState(s).legendaryUsed = 0; });
    });

    sb.legendary.actions.forEach((la, idx) => {
      renderedEntryNames.add(normalizeName(la.name));
      const cost = Math.max(1, Number(la.cost) || 1);
      const meta = _sbEntryEffectsMeta(la, profile, session);
      const rTag = typeof formatReactionKindTag === "function" ? formatReactionKindTag(meta.reactionKind || "legendary") : "(Legendary Action)";
      const title = `${la.name} ${rTag}`;
      _sbRenderActionRow(legWrap, {
        title,
        summary: _sbFormatAttackSummary(la, profile, session),
        item: la,
        categoryLabel: "Legendary Action",
        profile,
        session,
        controlBuilder: right => {
          const legBlocked = !canDoReact || legRem < cost;
          const legReason = !canDoReact
            ? "Cannot take legendary actions right now"
            : `Requires ${cost} legendary action${cost === 1 ? "" : "s"} (${legRem} remaining)`;
          if (meta.toggleEffect || (meta.contestedCheck && !meta.actionGrant?.weaponRider)) {
            _sbBuildEffectControls(right, {
              item: la, meta, sb, profile, session, key: _sbKey("leg", la.name, idx),
              blocked, zoneBlocked: legBlocked, blockReason: legReason,
              resById, limMax: 0, limRem: 0, isRech: false, rechSpent: false,
              spendFn: s => {
                const cur = _sbState(s);
                cur.legendaryUsed = Math.min(legMax, (Number(cur.legendaryUsed) || 0) + cost);
              }
            });
            return;
          }
          const useBtn = appendText(right, "button", cost > 1 ? `Use (${cost})` : "Use");
          useBtn.type = "button";
          useBtn.className = "swActionUseBtn";
          useBtn.disabled = legBlocked;
          if (legBlocked) _sbAppendDisabledReasonPill(right, useBtn, legReason);
          useBtn.addEventListener("click", () => {
            _sbUpdate(_sbSurf, `Used Legendary Action: ${la.name}`, s => {
              const cur = _sbState(s);
              cur.legendaryUsed = Math.min(legMax, (Number(cur.legendaryUsed) || 0) + cost);
              if (meta.activeEffect) _sbPushActiveEffect(s, meta.activeEffect, meta, la, sb, profile, session);
            });
          });
        }
      });
    });
  }

  // Lair Actions block
  if (sb.lair && Array.isArray(sb.lair.actions) && sb.lair.actions.length) {
    const lairWrap = appendText(reactionCol, "div", "");
    lairWrap.className = "sbSubSection";
    const lairHead = appendText(lairWrap, "div", "");
    lairHead.className = "sbSubHead";
    const initCount = sb.lair.initiativeCount || 20;
    const lairTitle = appendText(lairHead, "div", "");
    const lairBold = appendText(lairTitle, "b", "");
    const lairTrigger = appendText(lairBold, "button", "Lair Actions");
    lairTrigger.type = "button";
    lairTrigger.className = "headingTrigger";
    lairTrigger.setAttribute("aria-haspopup", "dialog");
    lairTrigger.setAttribute("aria-label", "Lair Actions rules");
    lairTrigger.addEventListener("click", ev => {
      if (typeof showMathPopover !== "function") return;
      showMathPopover(ev.currentTarget, "Lair Actions", [
        ["Initiative count", `${initCount} (losing initiative ties)`],
        ...(sb.lair.crInLairNote ? [["Challenge in lair", sb.lair.crInLairNote]] : [])
      ], `On initiative count ${initCount} (losing initiative ties), the creature takes a lair action to cause one of its listed effects. It can't use the same effect two rounds in a row.`);
    });
    appendText(lairTitle, "small", ` · Initiative ${initCount}`).className = "muted";
    if (sb.lair.crInLairNote) {
      appendText(lairWrap, "p", sb.lair.crInLairNote).className = "muted sbSubNote";
    }
    sb.lair.actions.forEach((la, idx) => {
      const baseName = la.name || `Lair Action ${idx + 1}`;
      renderedEntryNames.add(normalizeName(baseName));
      const meta = _sbEntryEffectsMeta(la, profile, session);
      const rTag = typeof formatReactionKindTag === "function" ? formatReactionKindTag(meta.reactionKind || "lair") : "(Lair Action)";
      const hasCtrl = Boolean(meta.toggleEffect || meta.activeEffect || meta.resourceId || (meta.contestedCheck && !meta.actionGrant?.weaponRider));
      _sbRenderActionRow(lairWrap, {
        title: `${baseName} ${rTag}`,
        summary: _sbFormatAttackSummary(la, profile, session),
        item: la,
        categoryLabel: "Lair Action",
        profile,
        session,
        controlBuilder: hasCtrl ? right => _sbBuildEffectControls(right, {
          item: { ...la, name: baseName }, meta, sb, profile, session, key: _sbKey("lair", baseName, idx),
          blocked: false, zoneBlocked: false, blockReason: "",
          resById, limMax: 0, limRem: 0, isRech: false, rechSpent: false,
          toastPrefix: "Used Lair Action: "
        }) : null
      });
    });
    if (Array.isArray(sb.lair.regionalEffects) && sb.lair.regionalEffects.length) {
      const regText = sb.lair.regionalEffects.map((eff, i) => `${i + 1}. ${eff}`).join("\n\n");
      const firstEff = String(sb.lair.regionalEffects[0] || "").trim();
      const regSummary = sb.lair.regionalEffects.length === 1
        ? (firstEff.length > 130 ? firstEff.slice(0, 127) + "…" : firstEff)
        : `${sb.lair.regionalEffects.length} regional effects active around the lair — click to inspect`;
      _sbRenderActionRow(lairWrap, {
        title: `Regional Effects (${sb.lair.regionalEffects.length})`,
        summary: regSummary,
        item: { name: "Regional Effects", text: regText },
        categoryLabel: "Lair Regional Effects",
        profile,
        session
      });
    }
  }

  // Synthesized Opportunity Attack reaction rows (Pass M8p.70b)
  if (reactionCol && !renderedEntryNames.has("opportunity attack")) {
    const oaPlan = resolveStatblockOpportunityAttackCandidates(profile, session);
    const opportunityDetails = () => showInfo(
      "Opportunity Attack",
      [["Timing", "1 Reaction"], ["System", "SW5e Player's Handbook Chapter 9"]],
      "You can make an opportunity attack when a hostile creature that you can see moves out of your reach. To make the opportunity attack, you use your reaction to make one melee attack against the provoking creature. The attack occurs right before the creature leaves your reach.\n\nYou can avoid provoking an opportunity attack by taking the **Disengage** action. You also don’t provoke an opportunity attack when you teleport or when someone or something moves you without using your movement, action, or reaction."
    );
    const _sbCanMutateOa = !_sbSurf || _sbSurf.hostAdapter?.allowMutation !== false;
    if (oaPlan.blocked) {
      _sbRenderActionRow(reactionCol, {
        title: "Opportunity attack",
        summary: oaPlan.reason,
        item: { name: "Opportunity attack", text: oaPlan.reason },
        categoryLabel: "Reaction",
        actionId: "opportunity-attack",
        details: opportunityDetails,
        profile,
        session,
        controlBuilder: null
      });
    } else {
      oaPlan.candidates.forEach(cand => {
        const atkStats = typeof buildStatblockWeaponAttackStats === "function"
          ? buildStatblockWeaponAttackStats(cand.item, profile, session)
          : null;
        const hitDisp = (atkStats && typeof _weaponToHitDisplay === "function")
          ? _weaponToHitDisplay(atkStats)
          : _sbSigned(cand.item?.attack?.toHit ?? 0);
        const dmgDisp = (atkStats && typeof damageNotation === "function")
          ? damageNotation(atkStats)
          : _sbFormatAttackSummary(cand.item, profile, session);
        const summaryParts = [cand.label, `${hitDisp} to hit`, dmgDisp];
        if (cand.meta) summaryParts.push(cand.meta);
        const summary = summaryParts.join(" · ") + oaPlan.disNote;
        const synItem = {
          id: "sb:" + normalizeName(cand.label),
          name: cand.label,
          isStatblockAttack: true,
          statblockAction: cand.item,
          unarmed: Boolean(atkStats?.unarmed || cand.item?.attack?.unarmed),
          source: cand.item?.source || null
        };
        const onSummaryClick = (atkStats && typeof showWeaponMathPopover === "function")
          ? ev => showWeaponMathPopover(ev.currentTarget, cand.label, atkStats, profile, session, synItem, { phase: "reaction" })
          : null;
        const baseMode = (atkStats && typeof attackMode === "function")
          ? attackMode(session, atkStats, "reaction", profile)
          : null;
        const oaMode = cand.extraDisadvantageSource
          ? { ...(baseMode || {}), disadvantage: [baseMode?.disadvantage, cand.extraDisadvantageSource].filter(Boolean).join(", ") }
          : baseMode;
        _sbRenderActionRow(reactionCol, {
          title: "Opportunity attack",
          summary,
          item: cand.item,
          categoryLabel: "Reaction",
          actionId: "opportunity-attack",
          details: opportunityDetails,
          onSummaryClick,
          mode: oaMode,
          profile,
          session,
          controlBuilder: right => {
            const canLaunch = _sbCanMutateOa && typeof openStatblockWeaponAttack === "function";
            const atkBtn = appendText(right, "button", "Attack");
            atkBtn.type = "button";
            atkBtn.className = "swActionUseBtn";
            atkBtn.dataset.sbAttackBtn = cand.label;
            atkBtn.disabled = !canLaunch;
            if (!_sbCanMutateOa) {
              _sbAppendDisabledReasonPill(right, atkBtn, "Read-only preview");
            }
            if (canLaunch) {
              atkBtn.addEventListener("click", ev => {
                openStatblockWeaponAttack(ev.currentTarget, cand.item, profile, session, {
                  phase: "reaction",
                  isOpportunityAttack: true,
                  ...(cand.extraDisadvantageSource ? { extraDisadvantageSource: cand.extraDisadvantageSource } : {})
                });
              });
            }
          }
        });
      });
    }
  }

  if (!reactionCol.childElementCount) {
    appendText(reactionCol, "p", "No reactions listed.").className = "muted";
  }

  // ── 4. Casting Triggers (Exact PC Procedure across Action / Bonus / Reaction / Special) ──
  if (Array.isArray(sb.casting) && sb.casting.length) {
    renderStatblockPowerCastingActions({ actionCol, bonusCol, reactionCol, freeCol }, sb, profile, session, { blocked, canDoReact });
  }

  // Traits: PC-parity display routing via structured effects[] (Pass 5R.69g)
  // 1. Route actionGrant(action/bonus/reaction) traits into their declared action-economy column
  // 2. Suppress passive traits already 100% surfaced on Saves/Skills/#defense/Dashboard/.headingTrigger
  // 3. Render remaining combat-relevant traits as legible at-a-glance .swAction rows (zero collapsed trait accordions)
  if (Array.isArray(sb.traits) && sb.traits.length) {
    let traitBox = null;
    const ensureTraitBox = () => {
      if (!traitBox && freeCol) {
        traitBox = appendText(freeCol, "div", "");
        traitBox.className = "sbTraitsBox";
      }
      return traitBox;
    };

    sb.traits.forEach((tr, idx) => {
      const normTr = normalizeName(tr.name);
      if (renderedEntryNames.has(normTr)) return;
      renderedEntryNames.add(normTr);

      const key = _sbKey("trait", tr.name, idx);
      const meta = _sbEntryEffectsMeta(tr, profile, session);
      if (meta.actionGrant?.name) renderedEntryNames.add(normalizeName(meta.actionGrant.name));

      const route = classifyStatblockTrait(tr, profile, session);

      if (route.placement === "suppressed") return;
      const _showRoutedFreeRiders = typeof getShowRoutedRidersInFreeAction === "function" ? Boolean(getShowRoutedRidersInFreeAction()) : false;
      if (!_showRoutedFreeRiders && route.placement !== "action" && route.placement !== "bonus" && route.placement !== "reaction") {
        const _drAg = meta.actionGrant || route.actionGrant;
        const _drEvs = _drAg ? (Array.isArray(_drAg.triggerEvents) ? _drAg.triggerEvents : (_drAg.triggerEvent ? (Array.isArray(_drAg.triggerEvent) ? _drAg.triggerEvent : [_drAg.triggerEvent]) : [])).map(e => String(e || "").trim().toLowerCase()) : [];
        if (_drAg && _drAg.damageRider && !_drAg.toggleEffect && _drEvs.includes("ondamage") && _drAg.damageRider.hideInFreeAction !== false) return;
      }

      const limMax = meta.resourceId ? 0 : _sbLimitedMax(tr);
      const limSpent = Number(st.limitedSpent[key]) || 0;
      const limRem = Math.max(0, limMax - limSpent);
      const isRech = Boolean(meta.rechargeMin);
      const rechSpent = Boolean(st.rechargeSpent[key]);
      const isRoutedReaction = route.placement === "reaction";
      const hasInteractiveControl = Boolean(isRech || limMax > 0 || meta.toggleEffect || meta.activeEffect || meta.resourceId || isRoutedReaction || meta.actionGrant?.triggerChoices?.options?.length || meta.actionGrant?.secondaryTarget || (meta.contestedCheck && !meta.actionGrant?.weaponRider));

      let targetCol = null;
      let catLabel = "Trait";
      let displayTitle = tr.name;
      let zoneBlocked = false;
      let blockReason = "";
      let toastPrefix = "Used ";

      if (route.placement === "action") {
        targetCol = actionCol;
        catLabel = "Action (Trait)";
        zoneBlocked = blocked;
        blockReason = "Cannot take actions right now";
        clearEmptyPlaceholder(actionCol);
      } else if (route.placement === "bonus") {
        targetCol = bonusCol;
        catLabel = "Bonus Action (Trait)";
        zoneBlocked = blocked;
        blockReason = "Cannot take bonus actions right now";
        clearEmptyPlaceholder(bonusCol);
      } else if (route.placement === "reaction") {
        targetCol = reactionCol;
        catLabel = "Reaction (Trait)";
        zoneBlocked = !canDoReact;
        blockReason = "Cannot take reactions right now";
        toastPrefix = "Used reaction: ";
        const rTag = typeof formatReactionKindTag === "function" ? formatReactionKindTag(meta.reactionKind || "standard") : "(Reaction)";
        displayTitle = tr.name.includes("(") && /reaction/i.test(tr.name) ? tr.name : `${tr.name} ${rTag}`;
        clearEmptyPlaceholder(reactionCol);
      } else {
        targetCol = ensureTraitBox();
      }

      if (!targetCol) return;
      const summary = _prefixUsage(_sbFormatAttackSummary(tr, profile, session), meta, limMax, limRem, isRech, rechSpent);
      const row = _sbRenderActionRow(targetCol, {
        title: displayTitle,
        summary,
        item: tr,
        categoryLabel: catLabel,
        rowClass: "sbTraitRow",
        profile,
        session,
        controlBuilder: hasInteractiveControl ? right => _sbBuildEffectControls(right, {
          item: tr, meta, sb, profile, session, key,
          blocked, zoneBlocked, blockReason, toastPrefix,
          resById, limMax, limRem, isRech, rechSpent,
          spendFn: (!meta.resourceId && !isRech && limMax > 0) ? s => {
            const cur = _sbState(s);
            cur.limitedSpent[key] = Math.min(limMax, (Number(cur.limitedSpent[key]) || 0) + 1);
          } : (isRech && meta.toggleEffect ? s => { _sbState(s).rechargeSpent[key] = true; } : null)
        }) : null
      });
      if (row) row.dataset.sbTraitZone = route.placement;
    });
  }

  // Bonus-action parity (Pass M8p.37d): surface active zone: "bonus" actionGrants from
  // non-trait entries (e.g., multi-zone follow-ups in actions[] / reactions[]) into #bonus,
  // matching GM Solo/Squad parity via resolveGrantedActions(profile, session).
  if (bonusCol) {
    const showRoutedModalBonus = typeof getShowRoutedModalBonusActions === "function"
      ? Boolean(getShowRoutedModalBonusActions())
      : false;
    const grantedBonus = (resolveGrantedActions(profile, session) || []).filter(ga => {
      if (!ga || ga.zone !== "bonus" || !ga.name) return false;
      if (ga.routedBonusToWeaponModal && !showRoutedModalBonus) return false;
      return !renderedEntryNames.has(normalizeName(ga.name));
    });
    grantedBonus.forEach((ga, idx) => {
      const gaNorm = normalizeName(ga.name);
      if (renderedEntryNames.has(gaNorm)) return;
      renderedEntryNames.add(gaNorm);
      clearEmptyPlaceholder(bonusCol);

      const _isValidSbAttack = _sbIsValidWeaponAttack;
      let delegatedWeaponCandidates = [];
      if (ga.delegateTo === "actionName" && ga.delegateActionName) {
        const hit = (sb.actions || []).find(a => a && normalizeName(a.name) === normalizeName(ga.delegateActionName)) || null;
        if (hit) delegatedWeaponCandidates = [hit];
      } else if (ga.delegateTo === "weaponAttack") {
        const scope = String(ga.delegateWeaponScope || "any").trim().toLowerCase();
        delegatedWeaponCandidates = (sb.actions || []).filter(a => {
          if (!_isValidSbAttack(a)) return false;
          if (scope === "melee") return _sbIsMeleeWeaponAttack(a);
          if (scope === "ranged") return _sbIsRangedWeaponAttack(a);
          return true;
        });
      }
      const delegatedAction = delegatedWeaponCandidates[0] || null;
      const grantItem = {
        name: ga.name,
        text: ga.text || ga.summary || "",
        attack: (delegatedWeaponCandidates.length === 1 ? delegatedAction?.attack : null) || null,
        effects: [ga]
      };
      const key = _sbKey("gbonus", ga.name, idx);
      const meta = _sbEntryEffectsMeta(grantItem, profile, session);
      const limMax = meta.resourceId ? 0 : _sbLimitedMax(grantItem);
      const limSpent = Number(st.limitedSpent[key]) || 0;
      const limRem = Math.max(0, limMax - limSpent);
      const isRech = Boolean(meta.rechargeMin);
      const rechSpent = Boolean(st.rechargeSpent[key]);
      const hasEffectControl = Boolean(isRech || limMax > 0 || meta.toggleEffect || meta.activeEffect || meta.resourceId || (meta.contestedCheck && !meta.actionGrant?.weaponRider));
      const validDelegatedAttacks = delegatedWeaponCandidates.filter(_isValidSbAttack);
      const hasDelegatedAttack = validDelegatedAttacks.length > 0;
      const needsControl = Boolean(hasEffectControl || hasDelegatedAttack);
      const summary = _prefixUsage(ga.summary || _sbFormatAttackSummary(grantItem, profile, session), meta, limMax, limRem, isRech, rechSpent);
      const row = _sbRenderActionRow(bonusCol, {
        title: ga.name,
        summary,
        item: grantItem,
        categoryLabel: "Bonus Action",
        profile,
        session,
        controlBuilder: needsControl ? right => {
          if (hasEffectControl) {
            _sbBuildEffectControls(right, {
              item: grantItem, meta, sb, profile, session, key,
              blocked, zoneBlocked: blocked, blockReason: "Cannot take bonus actions right now",
              resById, limMax, limRem, isRech, rechSpent,
              spendFn: (!meta.resourceId && !isRech && limMax > 0) ? s => {
                const cur = _sbState(s);
                cur.limitedSpent[key] = Math.min(limMax, (Number(cur.limitedSpent[key]) || 0) + 1);
              } : (isRech && meta.toggleEffect ? s => { _sbState(s).rechargeSpent[key] = true; } : null)
            });
          } else if (hasDelegatedAttack) {
            validDelegatedAttacks.forEach(cand => {
              const label = validDelegatedAttacks.length === 1 ? "Attack" : cand.name;
              const atkBtn = appendText(right, "button", label);
              atkBtn.type = "button";
              atkBtn.className = "swActionUseBtn";
              atkBtn.dataset.sbAttackBtn = ga.name;
              if (validDelegatedAttacks.length > 1) atkBtn.dataset.sbAttackWeapon = cand.name;
              atkBtn.disabled = blocked;
              if (blocked) _sbAppendDisabledReasonPill(right, atkBtn, "Cannot take bonus actions right now");
              atkBtn.addEventListener("click", ev => {
                openStatblockWeaponAttack(ev.currentTarget, cand, profile, session, { phase: "bonus" });
              });
            });
          }
        } : null
      });
      if (row) row.dataset.sbGrantedBonus = ga.id || ga.name;
    });
  }

  // Active structured contextualNotes for combat zones (e.g., active-toggle-gated notes)
  const surfaceTargets = [
    ["combat.action", actionCol, "Action Note"],
    ["combat.bonus", bonusCol, "Bonus Action Note"],
    ["combat.reaction", reactionCol, "Reaction Note"],
    ["combat.special", freeCol, "Special Note"]
  ];
  for (const [surf, col, catLabel] of surfaceTargets) {
    if (!col) continue;
    const notes = resolveContextualNotes(profile, session, surf);
    for (const cn of notes) {
      const tNorm = normalizeName(cn.title);
      if (renderedEntryNames.has(tNorm)) continue;
      renderedEntryNames.add(tNorm);
      const emptyP = col.querySelector(":scope > p.muted");
      if (emptyP && /^No (actions|bonus actions|reactions) listed\.$/.test(emptyP.textContent.trim())) {
        emptyP.remove();
      }
      _sbRenderActionRow(col, {
        title: cn.title,
        summary: cn.text,
        item: { name: cn.title, text: cn.text, durationSpec: cn.durationSpec, turnTriggers: cn.turnTriggers, cadence: cn.cadence, rechargeMin: cn.rechargeMin, triggerEvent: cn.triggerEvent, triggerEvents: cn.triggerEvents, requiresNotSurprised: cn.requiresNotSurprised, firstTurnOnly: cn.firstTurnOnly, firstRoundOnly: cn.firstRoundOnly, reactionPoolId: cn.reactionPoolId, outOfCombatOnly: cn.outOfCombatOnly },
        categoryLabel: catLabel,
        profile,
        session
      });
    }
  }

  // Vehicle Components (e.g., Landspeeder, Cargo Skiff)
  if (Array.isArray(sb.components) && sb.components.length) {
    const compBox = appendText(freeCol, "div", "");
    compBox.className = "sbComponentsBox";
    appendText(compBox, "b", "Vehicle Components").className = "sbComponentsTitle";
    for (const comp of sb.components) {
      const card = appendText(compBox, "div", "");
      card.className = "sbComponentCard";
      const head = appendText(card, "div", "");
      head.className = "sbComponentHead";
      appendText(head, "strong", comp.name);
      const statsBits = [];
      if (comp.ac?.value) statsBits.push("AC " + comp.ac.value + (comp.ac.source ? ` (${comp.ac.source})` : ""));
      if (comp.speed?.raw) statsBits.push("Speed " + comp.speed.raw);
      if (statsBits.length) appendText(head, "span", statsBits.join(" · ")).className = "muted";

      if (comp.hp?.average) {
        const maxHp = comp.hp.average;
        const curHp = st.componentHp[comp.name] !== undefined ? st.componentHp[comp.name] : maxHp;
        const hpRow = appendText(card, "div", "");
        hpRow.className = "sbComponentHpRow";
        appendText(hpRow, "span", `HP ${curHp} / ${maxHp}`).className = "sbComponentHpVal";
        const btns = appendText(hpRow, "div", "");
        btns.className = "resourcePoolControls";
        for (const delta of [-5, -1, 1, 5]) {
          const next = clamp(curHp + delta, 0, maxHp);
          const b = appendText(btns, "button", delta > 0 ? "+" + delta : "−" + Math.abs(delta));
          b.type = "button";
          b.disabled = next === curHp;
          b.setAttribute("aria-label", `${delta > 0 ? "Heal" : "Damage"} ${comp.name} by ${Math.abs(delta)}`);
          b.addEventListener("click", () => {
            _sbUpdate(_sbSurf, `Updated ${comp.name} HP`, s => { _sbState(s).componentHp[comp.name] = next; });
          });
        }
      }
      for (const tr of (comp.traits || [])) {
        _sbRenderActionRow(card, {
          title: tr.name,
          summary: _sbFormatAttackSummary(tr, profile, session),
          item: tr,
          categoryLabel: `${comp.name} Trait`,
          rowClass: "sbTraitRow",
          profile,
          session
        });
      }
      for (const act of (comp.actions || [])) {
        _sbRenderActionRow(card, {
          title: act.name,
          summary: _sbFormatAttackSummary(act, profile, session),
          item: act,
          categoryLabel: `${comp.name} Action`,
          profile,
          session
        });
      }
    }
  }

  if (freeWrap && freeCol) {
    freeWrap.hidden = !freeCol.childElementCount;
  }
}

function renderStatblockCrWarning(profile, session) {
  const activeSurf = typeof getActivePlaySurface === "function" ? getActivePlaySurface() : null;
  if (activeSurf) return;
  const existing = getElementById("statblockCrWarning");
  const sb = profile?.statblock;
  const shouldShow = Boolean(profile?.isStatblock && !profile?.isCompanion && sb && sb.crMissing === true);
  if (!shouldShow) {
    if (existing) {
      existing.hidden = true;
      existing.replaceChildren();
    }
    return;
  }
  const dashMain = document.querySelector("#dashboard .dashboardMain");
  if (!dashMain) return;
  const formHead = dashMain.querySelector(".dashboardFormHead");
  let warn = existing;
  if (!warn) {
    warn = document.createElement("section");
    warn.id = "statblockCrWarning";
    warn.className = "auditCard is-actionable";
    warn.setAttribute("role", "status");
    warn.setAttribute("aria-live", "polite");
    warn.setAttribute("aria-label", "Challenge Rating warning");
  }
  if (warn.parentNode !== dashMain) {
    if (formHead && formHead.nextSibling) dashMain.insertBefore(warn, formHead.nextSibling);
    else dashMain.prepend(warn);
  }
  warn.hidden = false;
  warn.replaceChildren();

  const inferredLevel = Number.isInteger(sb.crInferredFromLevel) && sb.crInferredFromLevel >= 1 && sb.crInferredFromLevel <= 20
    ? sb.crInferredFromLevel
    : null;
  const head = appendText(warn, "div", "");
  head.className = "auditCardHead";
  appendText(head, "strong", inferredLevel ? "Inferred Challenge Rating" : "Unconfirmed Challenge Rating");
  const badge = appendText(head, "span", inferredLevel ? ("Inferred · Level " + inferredLevel) : "Missing CR");
  badge.className = "auditBadge is-actionable";

  const msg = inferredLevel
    ? ("Imported without a Challenge line; CR " + sb.cr + " was inferred from level " + inferredLevel + ". Verify Challenge Rating in the Statblock Creator.")
    : ("Imported without a Challenge line; defaulted to CR " + sb.cr + " and excluded from GM encounter XP budgets until confirmed.");
  const p = appendText(warn, "p", msg);
  p.className = "muted";

  const locked = typeof isActorBuildLocked === "function" && isActorBuildLocked();
  if (!locked) {
    const btn = appendText(warn, "button", inferredLevel ? "Verify Challenge Rating" : "Set Challenge Rating");
    btn.type = "button";
    btn.id = "statblockCrWarningEditBtn";
    btn.style.minHeight = "40px";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.addEventListener("click", ev => {
      if (typeof openStatblockCreatorShell === "function") {
        openStatblockCreatorShell(ev.currentTarget, { statblock: sb, tab: "identity", focusId: "sbCrChallenge" });
      }
    });
  }
}

function renderStatblockBinder(profile, session) {
  renderStatblockCrWarning(profile, session);
  const sb = profile?.statblock;
  const details = getElementById("binderDetails");
  const titleEl = getElementById("binderTitle") || details?.querySelector("summary");
  if (!sb || !details) return;
  if (titleEl) titleEl.textContent = "Statblock details";

  const charGrp = getElementById("binderCharGroup");
  const gearGrp = getElementById("binderGearGroup");
  const binderHost = getElementById("binderBody") || details;
  const binderLayout = binderHost.querySelector(".binderLayout");
  if (charGrp) charGrp.hidden = true;
  if (gearGrp) gearGrp.hidden = true;
  if (binderLayout) binderLayout.hidden = true;

  let sbPanel = getElementById("statblockBinderSummary");
  if (!sbPanel) {
    sbPanel = document.createElement("div");
    sbPanel.id = "statblockBinderSummary";
    sbPanel.className = "binderCard sbBinderSummary";
  }
  if (binderLayout && sbPanel.parentNode !== binderHost) {
    binderHost.insertBefore(sbPanel, binderLayout);
  } else if (!sbPanel.parentNode) {
    binderHost.append(sbPanel);
  }
  sbPanel.hidden = false;
  sbPanel.replaceChildren();

  const headBar = appendText(sbPanel, "div", "");
  headBar.className = "sbBinderHeadBar";
  appendText(headBar, "strong", sb.name);
  const headActions = appendText(headBar, "div", "");
  headActions.className = "sbBinderHeadActions";

  const exportJsonBtn = appendText(headActions, "button", "Export JSON");
  exportJsonBtn.type = "button";
  exportJsonBtn.id = "sbBinderExportJsonBtn";
  exportJsonBtn.addEventListener("click", () => {
    const run = () => {
      if (typeof downloadStatblockJson === "function") downloadStatblockJson(sb);
    };
    if (typeof downloadStatblockJson === "function") run();
    else if (typeof loadLazyScript === "function") loadLazyScript("application/statblock-creator.js").then(run).catch(() => {});
  });

  const exportMdBtn = appendText(headActions, "button", "Export Markdown");
  exportMdBtn.type = "button";
  exportMdBtn.id = "sbBinderExportMdBtn";
  exportMdBtn.addEventListener("click", () => {
    const run = () => {
      if (typeof downloadStatblockMarkdown === "function") downloadStatblockMarkdown(sb);
    };
    if (typeof downloadStatblockMarkdown === "function") run();
    else if (typeof loadLazyScript === "function") loadLazyScript("application/statblock-creator.js").then(run).catch(() => {});
  });

  const editBtn = appendText(headActions, "button", "Edit statblock");
  editBtn.type = "button";
  editBtn.id = "sbBinderEditBtn";
  editBtn.setAttribute("aria-haspopup", "dialog");
  editBtn.addEventListener("click", ev => {
    if (typeof openStatblockCreatorShell === "function") {
      openStatblockCreatorShell(ev.currentTarget, { statblock: sb });
    }
  });

  const dl = appendText(sbPanel, "dl", "");
  dl.className = "infoFacts";
  const facts = [
    ["Challenge", `CR ${sb.cr}${sb.crMissing === true ? (Number.isInteger(sb.crInferredFromLevel) && sb.crInferredFromLevel >= 1 && sb.crInferredFromLevel <= 20 ? ` (inferred from level ${sb.crInferredFromLevel})` : " (unconfirmed)") : ""} (${(sb.xp || 0).toLocaleString()} XP) · Proficiency +${sb.proficiencyBonus || profile.proficiency || 2}`],
    ["Creature", [sb.size, sb.creatureType + (sb.subtype ? ` (${sb.subtype})` : ""), sb.alignment].filter(Boolean).join(" · ")],
    ["Senses", sb.senses?.raw || "—"],
    ["Languages", (sb.languages && sb.languages.length) ? sb.languages.join(", ") : "—"],
    ...(Array.isArray(sb.casting) && sb.casting.length ? [["Casting", sb.casting.map(b => {
      const k = (b.innate ? "Innate " : "") + (b.kind === "tech" ? "Techcasting" : "Forcecasting");
      const pts = (!b.innate && Number(b.points) > 0) ? (" · " + b.points + " pts") : "";
      const dc = Number.isFinite(b.saveDC) ? (" · DC " + b.saveDC) : "";
      return k + dc + pts;
    }).join("; ")]] : []),
    ["Category", [sb.encounterForm, sb.functionalFamily, sb.subFamily].filter(Boolean).join(" › ")],
    ["Source", sb.source || "Homebrew"]
  ];
  for (const [k, v] of facts) {
    const row = appendText(dl, "div", "");
    if (String(v).length > 34) row.className = "is-wide";
    appendText(row, "dt", k);
    appendText(row, "dd", v);
  }
  if (sb.notes) {
    const notesWrap = appendText(sbPanel, "div", "");
    notesWrap.className = "infoRules";
    if (typeof renderFormattedRuleText === "function") {
      renderFormattedRuleText(notesWrap, sb.notes);
    } else if (typeof renderRules === "function") {
      renderRules(notesWrap, sb.notes);
    } else {
      appendText(notesWrap, "p", sb.notes);
    }
  }
}

function restorePcBinderChrome() {
  const details = getElementById("binderDetails");
  const titleEl = getElementById("binderTitle") || details?.querySelector("summary");
  if (titleEl) titleEl.textContent = "Manage character";
  const charGrp = getElementById("binderCharGroup");
  const gearGrp = getElementById("binderGearGroup");
  const binderLayout = details?.querySelector(".binderLayout");
  if (charGrp) charGrp.hidden = false;
  if (gearGrp) gearGrp.hidden = false;
  if (binderLayout) binderLayout.hidden = false;
  const sbPanel = getElementById("statblockBinderSummary");
  if (sbPanel) sbPanel.hidden = true;
  const crWarn = getElementById("statblockCrWarning");
  if (crWarn) {
    crWarn.hidden = true;
    crWarn.replaceChildren();
  }
}

function renderStatblockSheet(profile, session) {
  renderStatblockActions(profile, session);
  renderStatblockBinder(profile, session);
}
