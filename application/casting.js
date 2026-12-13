// Kincaid-parity progressive cast chooser, separated Force/Tech Power lists, and Force/Tech Power Library.
const POWER_ROLES = ["Damage", "Control", "Defense", "Mobility", "Utility", "Healing"];
const powerRoleIcons = {Damage: "✦", Control: "⊞", Defense: "◈", Mobility: "↗", Utility: "◇", Healing: "+"};

function powerRolesOf(power) {
  if (!power || typeof power !== "object") return [];
  const set = new Set(Array.isArray(power.roles) ? power.roles.filter(Boolean) : []);
  if (!set.has("Defense")) {
    const e = power.effects && typeof power.effects === "object" && !Array.isArray(power.effects) ? power.effects : null;
    const isPosMod = v => { if (typeof v === "number") return v > 0; if (typeof v === "string") { const t = v.trim(); return t !== "" && !t.startsWith("-") && !t.startsWith("\u2212"); } return false; };
    const hasDefEffect = Boolean(e && !e.targetDebuff && (
      isPosMod(e.acBonus) || isPosMod(e.acBase) ||
      isPosMod(e.saveBonus) || isPosMod(e.dexSaveBonus) ||
      Boolean(e.incomingDisadvantage) ||
      (Array.isArray(e.resistances) && e.resistances.length > 0) ||
      (Array.isArray(e.immunities) && e.immunities.length > 0) ||
      isPosMod(e.tempHPBase) || isPosMod(e.tempHPPerLevel) || isPosMod(e.maxHPBase)
    ));
    const hasDefRoll = Boolean(Array.isArray(power.combat?.rolls) && power.combat.rolls.some(r =>
      r && (r.kind === "reduction" || r.kind === "tempHP" || r.kind === "maxHP")
    ));
    if (hasDefEffect || hasDefRoll) set.add("Defense");
  }
  return [...set];
}
const powerCastContexts = {
  all: "Cast a power",
  Action: "Action powers",
  BonusAction: "Bonus action powers",
  Reaction: "Reaction powers",
  Special: "Longer Casting Time Powers"
};

const POWER_CHOICE_CONFIGS = {
  energyDamageType: {label: "Choose damage type", options: ["acid", "cold", "fire", "lightning", "sonic"]},
  absorbEnergyDamageType: {label: "Choose damage type", options: ["acid", "cold", "energy", "fire", "ion", "kinetic", "lightning", "sonic"]},
  enhanceWeaponDamageType: {label: "Choose damage type", options: ["acid", "cold", "energy", "fire", "ion", "kinetic", "lightning"]},
  spectrumDischargeDamageType: {label: "Choose damage type", options: ["acid", "cold", "fire", "lightning", "poison", "sonic"]},
  fabricateMinorTrap: {label: "Choose trap type", options: ["Blaster", "Pitfall", "Snare"]},
  disperseDamageType: {label: "Choose damage type", options: ["cold", "energy", "fire", "ion", "lightning", "sonic"]},
  forceEnlightenment: {label: "Choose Force Enlightenment aspect", options: ["Strength (2× carry)", "Dexterity (no 20ft fall)", "Constitution (2d6 temporary HP)", "Intelligence", "Wisdom", "Charisma"]},
  enhanceDroid: {label: "Choose Enhance Droid aspect", options: ["Servomotor (Strength · 2× carry)", "Motivator (Dexterity · no 20ft fall)", "Power Core (Constitution · 2d6 temporary HP)", "Databanks (Intelligence)", "Sensors (Wisdom)", "Relations Protocols (Charisma)"]},
  alterSelf: {label: "Choose Alter Self form", options: ["Aquatic Adaptation (Swim)", "Natural Weapons (+1 & die step)", "Change Appearance"]},
  constructDroid: {label: "Choose Constructed Droid design", options: ["Probe (Fly 60 ft)", "Pyro (15-ft Flamethrower)", "Battle (1d12 Vibroweapon)"]},
  mutateAugment: {label: "Choose augmentations (3 at 3rd level, +1/slot)", multi: true, options: ["Hardened Flesh (Minimum AC 16)", "Additional Appendage (Extra Arm)", "Tremorsense (30 ft)", "Burrow Speed", "Climb Speed", "Reach (+5 ft)", "Flexible (Advantage vs. Grapple/Restrain)", "Alter Self: Aquatic Adaptation (Swim)", "Alter Self: Natural Weapons (+1 & die step)", "Alter Self: Change Appearance", "Force Enlightenment: Strength (2× carry)", "Force Enlightenment: Dexterity (no 20ft fall)", "Force Enlightenment: Endurance (Constitution · 2d6 temporary HP)", "Force Enlightenment: Cunning (Intelligence)", "Force Enlightenment: Wisdom", "Force Enlightenment: Splendor (Charisma)"]},
  bestowCurse: {label: "Choose curse effect", options: ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma", "Attack disadvantage vs caster", "Wisdom save or lose action", "+1d8 necrotic from caster"]},
  bestowVirus: {label: "Choose virus effect", options: ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma", "Attack disadvantage vs caster", "Intelligence save or lose action", "+1d8 lightning from caster"]},
  abilityCheckDisadv: {label: "Choose penalized ability", options: ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]},
  blindOrDeafen: {label: "Choose condition", options: ["Blinded", "Deafened"]},
  skillExpertise: {label: "Choose proficient skill for Expertise", dynamicSkills: true},
  skillOrToolExpertise: {label: "Choose proficient skill or tool for Expertise", dynamicSkillsAndTools: true},
  anySkill: {label: "Choose skill", allSkills: true},
  anyAbility: {label: "Choose saving throw ability", options: ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma"]}
};

function powerChoiceConfig(choiceKind, profile = null, session = null) {
  const cfg = POWER_CHOICE_CONFIGS[choiceKind];
  if (!cfg) return null;
  const tr = (profile && typeof effectiveTraining === "function") ? effectiveTraining(profile, session) : {};
  if (cfg.allSkills) {
    const unprof = Object.keys(skills).filter(sk => (tr[sk] || 0) === 0).sort();
    return {label: cfg.label, multi: false, options: unprof.length ? unprof : Object.keys(skills).sort()};
  }
  if (cfg.dynamicSkills || cfg.dynamicSkillsAndTools) {
    const eligible = Object.keys(skills).filter(sk => tr[sk] === 1).sort();
    const profSkills = Object.keys(skills).filter(sk => (tr[sk] || 0) >= 1).sort();
    const skillOpts = eligible.length ? eligible : (profSkills.length ? profSkills : Object.keys(skills).sort());
    if (cfg.dynamicSkillsAndTools && profile && typeof characterProficiencies === "function") {
      const prof = characterProficiencies(profile, session);
      const toolOpts = [...new Set((prof?.tools || []).map(t => String(t?.name || "").trim()).filter(Boolean))].sort();
      return {label: cfg.label, multi: false, options: [...skillOpts, ...toolOpts]};
    }
    return {label: cfg.label, multi: false, options: skillOpts};
  }
  return cfg;
}
const powerLibraryPageSize = 20;
let castDraft = null;
let powerLibraryType = "Force";
let _powerLibraryTrigger = null;
let powerLibraryPage = 0;
let powerLevelFilterVal = "";

function activePowerNames(profile, session = null) {
  const sess = session || (typeof app !== "undefined" ? app?.character?.session : null);
  const base = Array.isArray(sess?.powers)
    ? [...sess.powers]
    : [...new Set([
        ...(profile?.forcePowers || []),
        ...(profile?.customForcePowers || []),
        ...(profile?.techPowers || []),
        ...(profile?.customTechPowers || [])
      ])];
  if (typeof resolveGrantedPowers === "function") {
    const granted = resolveGrantedPowers(profile, sess);
    for (const gp of granted.all) {
      if (!base.some(n => normalizeName(n) === normalizeName(gp.name))) base.push(gp.name);
    }
  }
  return base;
}

function knownPowerRecords(profile, powerType = "", session = null) {
  const names = activePowerNames(profile, session);
  const seen = new Set();
  const records = [];
  for (const rawName of names) {
    const key = normalizeName(rawName);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const rule = powerRule(rawName);
    const rec = rule || {
      name: rawName,
      type: (profile?.techPowers || []).includes(rawName) || (profile?.customTechPowers || []).includes(rawName) ? "Tech" : "Force",
      level: 0,
      alignment: "",
      castingPeriod: "Action",
      castingPeriodText: "1 action",
      range: "",
      duration: "Instantaneous",
      concentration: false,
      ongoing: false,
      roles: ["Utility"],
      description: "Custom power from character export.",
      higherLevel: ""
    };
    if (powerType && rec.type !== powerType) continue;
    records.push(rec);
  }
  return records.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
}

function powerCastingNumbers(casting, power, profile = null, session = null) {
  if (power?.type === "Tech") {
    if (casting?.techUsesForcePoints && !casting?.techMax) {
      if (typeof resolveForceCastingContext === "function" && (profile || session?.universalForceAbility)) {
        const fc = resolveForceCastingContext(profile, session, { power, alignment: power?.alignment, casting });
        if (Number.isFinite(fc.dc) && Number.isFinite(fc.attack)) return { dc: fc.dc, attack: fc.attack, ability: fc.ability };
      }
      return { dc: casting.forceDC, attack: casting.forceAttack, ability: casting.forceAbility };
    }
    return { dc: casting.techDC, attack: casting.techAttack, ability: casting.techAbility };
  }
  if (casting?.forceUsesTechPoints && !casting?.forceMax) return { dc: casting.techDC, attack: casting.techAttack, ability: casting.techAbility };
  if (typeof resolveForceCastingContext === "function" && (profile || session?.universalForceAbility)) {
    const fc = resolveForceCastingContext(profile, session, { power, alignment: power?.alignment, casting });
    if (Number.isFinite(fc.dc) && Number.isFinite(fc.attack)) return { dc: fc.dc, attack: fc.attack, ability: fc.ability };
    if (fc.ability === "Wisdom" && Number.isFinite(casting?.lightDC)) return { dc: casting.lightDC, attack: casting.lightAttack, ability: casting.lightAbility || "Wisdom" };
    if (fc.ability === "Charisma" && Number.isFinite(casting?.darkDC)) return { dc: casting.darkDC, attack: casting.darkAttack, ability: casting.darkAbility || "Charisma" };
  }
  const al = String(power?.alignment || "").toLowerCase();
  if (al === "light") return { dc: casting.lightDC, attack: casting.lightAttack, ability: casting.lightAbility };
  if (al === "dark") return { dc: casting.darkDC, attack: casting.darkAttack, ability: casting.darkAbility };
  return { dc: casting.forceDC, attack: casting.forceAttack, ability: casting.forceAbility };
}

function powerPointCost(castLevel) {
  return castLevel <= 0 ? 0 : castLevel + 1;
}

function powerPoolType(power, casting) {
  if (power?.type === "Tech") return casting?.techUsesForcePoints ? "Force" : "Tech";
  if (casting?.forceUsesFocusPoints) return "Focus";
  return casting?.forceUsesTechPoints ? "Tech" : "Force";
}

function resolveCastSlotPool(profile, session, powerType, castLevel) {
  if (!profile || !castLevel || typeof resolveResourceEffects !== "function") return null;
  const pools = resolveResourceEffects(profile, session).pools || [];
  const wantType = normalizeName(powerType || "");
  for (const p of pools) {
    if (!p || !p.id || Number(p.castSlotLevel) !== Number(castLevel)) continue;
    if (p.powerType && wantType && normalizeName(p.powerType) !== wantType) continue;
    const maxVal = Number.isFinite(Number(p.max)) ? Number(p.max) : 1;
    const spent = Math.max(0, Number(session?.spent?.[p.id]) || 0);
    return {
      id: p.id,
      name: p.name || p.id,
      max: maxVal,
      spent,
      remaining: Math.max(0, maxVal - spent),
      recharge: p.recharge || "long"
    };
  }
  return null;
}

function castingPoolState(profile, session, power, casting) {
  const poolType = powerPoolType(power, casting);
  if (poolType === "Focus") {
    const focusRes = typeof characterResources === "function"
      ? characterResources(profile, session).find(r => r.id === "focus")
      : null;
    const poolMax = focusRes ? (Number(focusRes.max) || 0) : 0;
    const remaining = focusRes ? (Number(focusRes.value) || 0) : 0;
    return {
      poolType,
      poolMax,
      remaining,
      baseRemaining: remaining,
      tempPoints: 0,
      costForLevel: lvl => (lvl <= 0 ? 0 : lvl)
    };
  }
  const usesTechPool = poolType === "Tech";
  return {
    poolType,
    poolMax: usesTechPool ? (casting?.techMax || 0) : (casting?.forceMax || 0),
    remaining: usesTechPool ? (casting?.techTotalRemaining || 0) : (casting?.forceTotalRemaining || 0),
    baseRemaining: usesTechPool ? (casting?.techRemaining || 0) : (casting?.forceRemaining || 0),
    tempPoints: usesTechPool ? (casting?.tempTech || 0) : (casting?.tempForce || 0),
    costForLevel: powerPointCost
  };
}

function _powerHasRestrictionBypass(session, power, restrictionType = "any") {
  if (!session || !power || typeof hasElementRestrictionBypass !== "function") return false;
  return hasElementRestrictionBypass(session, "power", power.name, power.name, restrictionType);
}

function powerCastOptions(profile, session, power) {
  const casting = castingStats(profile, session);
  const poolState = castingPoolState(profile, session, power, casting);
  const poolType = poolState.poolType;
  const remaining = poolState.remaining;
  const poolMax = poolState.poolMax;
  const maxLevel = power.type === "Tech" ? casting.maxTechLevel : casting.maxForceLevel;
  const castModEffs = (typeof resolveCastingEffects === "function" ? resolveCastingEffects(profile, session).castingModifiers : []) || [];
  const rageAllowsThisPower = Boolean(session?.rage) && castModEffs.some(cm => {
    if (cm.kind !== "castWhileRaging") return false;
    if (cm.powerType && normalizeName(cm.powerType) !== normalizeName(power.type)) return false;
    if (cm.noConcentration && power.concentration) return false;
    if (cm.maxCastingPeriod === "Action" && !["Action", "BonusAction", "Reaction"].includes(power.castingPeriod)) return false;
    if (cm.noHeavyArmor && typeof armorStats === "function" && armorStats(profile, session)?.armor?.armor === "Heavy") return false;
    return true;
  });
  const bypassPrereq = _powerHasRestrictionBypass(session, power, "prerequisites");
  const bypassCasting = _powerHasRestrictionBypass(session, power, "casting");
  const bypassState = _powerHasRestrictionBypass(session, power, "state");
  const bypassResources = _powerHasRestrictionBypass(session, power, "resources");
  const noCastingRestriction = (casting.castingRestrictions || []).find(r => r.kind === "noCasting") || null;
  const blockedByRage = !bypassState && ((Boolean(session?.rage) && !rageAllowsThisPower) || (casting.castingRestrictions || []).some(r => r.kind === "noCastOrConcWhileRaging" && !rageAllowsThisPower));
  const blockedByNoCasting = !bypassCasting && Boolean(noCastingRestriction);
  const blockedByTechImpaired = !bypassCasting && Boolean(power.type === "Tech" && (casting.castingRestrictions || []).some(r => r.kind === "techInsensitive"));
  const blockedByForceInsensitive = !bypassCasting && Boolean(power.type === "Force" && (casting.castingRestrictions || []).some(r => r.kind === "forceInsensitive"));
  const isStatblock = Boolean(typeof isStatblockProfile === "function" && isStatblockProfile(profile));
  const blockedByArmor = !bypassState && Boolean(!isStatblock && typeof armorStats === "function" && armorStats(profile, session)?.nonproficient);
  const prereqName = String(power?.prerequisite || "").trim();
  const isBonusGrantedPower = Boolean(casting?.nonCountingPowerSet?.has(normalizeName(power?.name)));
  const prereqsBypassed = typeof isPrerequisitesDisabled === "function" && isPrerequisitesDisabled(profile, session) || bypassPrereq;
  const blockedByMissingPrereq = Boolean(
    !isStatblock &&
    !isBonusGrantedPower &&
    !prereqsBypassed &&
    prereqName &&
    !activePowerNames(profile, session).some(n => normalizeName(n) === normalizeName(prereqName))
  );
  const blockReason = blockedByForceInsensitive
    ? "Force-Insensitive: cannot cast force powers"
    : (blockedByTechImpaired ? "Tech-Impaired: cannot cast tech powers"
      : (blockedByArmor ? "Cannot cast powers while wearing armor or a shield you are not proficient with"
        : (blockedByRage ? "Cannot cast or concentrate on powers while raging"
          : (blockedByNoCasting ? (noCastingRestriction.note || "Cannot cast powers while this effect is active")
            : (blockedByMissingPrereq ? ("Missing prerequisite power: " + prereqName) : "")))));
  const castBlocked = blockedByRage || blockedByNoCasting || blockedByTechImpaired || blockedByForceInsensitive || blockedByArmor || blockedByMissingPrereq;
  const innateInfo = (isStatblock && typeof statblockInnateCastingUses === "function")
    ? statblockInnateCastingUses(profile, session)
    : null;
  const pKey = normalizeName(power.name);
  const innateEntry = innateInfo?.byName?.get(pKey) || null;
  const isInnateAtWill = Boolean(innateInfo?.atWillSet?.has(pKey));

  if (power.level === 0 && !innateEntry) {
    return [{level: 0, cost: 0, disabled: castBlocked, reason: blockReason}];
  }
  const hlcUsedAt = k => Boolean(k && (globalThis.normalizeHighLevelSlotUsed || Boolean)(session.highLevelCasting?.[k]));
  const options = [];
  if (innateEntry) {
    const iReason = blockReason || (!bypassResources && innateEntry.remaining <= 0 ? "Innate uses spent (long rest)" : "");
    options.push({
      level: power.level || 0,
      cost: 0,
      freeCastId: innateEntry.id,
      freeLeft: innateEntry.remaining,
      freeMax: innateEntry.max,
      labelOverride: "Cast innate",
      disabled: Boolean(iReason),
      reason: iReason
    });
  } else if (isInnateAtWill) {
    options.push({
      level: power.level || 0,
      cost: 0,
      costOverride: 0,
      isInnateAtWill: true,
      labelOverride: "Cast innate (At-will)",
      disabled: castBlocked,
      reason: blockReason
    });
  }
  const consularLvlForSig = typeof classLevelOf === "function" ? classLevelOf(profile, "Consular") : (normalizeName(profile?.className) === "consular" ? (profile?.level || 1) : 0);
  if (power.type === "Force" && power.level === 3 && consularLvlForSig >= 20 && session?.signaturePower && normalizeName(session.signaturePower) === normalizeName(power.name)) {
    const sigLeft = Math.max(0, 1 - (session?.spent?.signaturePower || 0));
    const sigReason = blockReason || (!bypassResources && sigLeft <= 0 ? "Signature Power already used (short or long rest)" : "");
    options.push({
      level: 3,
      cost: 0,
      freeCastId: "signaturePower",
      freeLeft: sigLeft,
      freeMax: 1,
      labelOverride: "Signature Power",
      disabled: Boolean(sigReason),
      reason: sigReason
    });
  }
  if (typeof resolveGrantedPowers === "function") {
    const gp = resolveGrantedPowers(profile, session).byName?.get(normalizeName(power.name));
    if (gp && gp.freeCasts > 0) {
      const freeId = "gpFree:" + normalizeName(power.name);
      const freeLeft = Math.max(0, gp.freeCasts - (session?.spent?.[freeId] || 0));
      options.push({
        level: power.level,
        cost: 0,
        freeCastId: freeId,
        freeLeft,
        freeMax: gp.freeCasts,
        disabled: castBlocked || (!bypassResources && freeLeft <= 0),
        reason: blockReason || (!bypassResources && freeLeft <= 0 ? "Free cast already used (" + (gp.recharge === "short" ? "short rest" : "long rest") + ")" : "")
      });
    }
  }
  // Feat-granted 1/long rest leveled powers via structured choiceSpec.leveledSlots
  for (const ft of (session?.feats || [])) {
    const fRule = typeof featRule === "function" ? featRule(ft?.name) : null;
    if (!fRule || !Array.isArray(ft?.powersChoice) || !ft.powersChoice.length) continue;
    const cs = fRule.choiceSpec;
    const fMech = fRule.mechanics;
    const awCount = cs?.atWillCount || fMech?.atWillCount || 1;
    const rawSlots = Array.isArray(cs?.leveledSlots)
      ? cs.leveledSlots
      : (Array.isArray(fMech?.leveledLevels)
        ? fMech.leveledLevels
        : (fMech?.leveledPoolId ? [{ level: fMech.leveledLevel || 1, poolId: fMech.leveledPoolId }] : []));
    const lvlEntries = rawSlots.filter(le => (profile?.level || 1) >= (le.minLevel || 1));
    lvlEntries.forEach((le, li) => {
      const chosenName = ft.powersChoice[awCount + li];
      if (!chosenName || normalizeName(chosenName) !== normalizeName(power.name) || power.level !== le.level) return;
      if (options.some(o => o.freeCastId === le.poolId)) return;
      const freeLeft = Math.max(0, 1 - (session?.spent?.[le.poolId] || 0));
      const fReason = blockReason || (!bypassResources && freeLeft <= 0 ? (fRule.name + " free cast already used (long rest)") : "");
      options.push({
        level: power.level,
        cost: 0,
        freeCastId: le.poolId,
        freeLeft,
        freeMax: 1,
        labelOverride: fRule.name + " (Free)",
        disabled: Boolean(fReason),
        reason: fReason
      });
    });
  }
  // Structured castingModifiers: freeBonusActionCast and channelHalfCost
  for (const cm of castModEffs) {
    if (cm.kind === "freeBonusActionCast") {
      const maxLvl = cm.maxLevelFormula === "proficiency" ? (profile?.proficiency || 2) : (Number(cm.maxLevel) || (profile?.proficiency || 2));
      if (power.castingPeriod === "BonusAction" && power.level >= 1 && power.level <= maxLvl && cm.resourceId && !options.some(o => o.freeCastId === cm.resourceId)) {
        const left = Math.max(0, 1 - (session?.spent?.[cm.resourceId] || 0));
        const reason = blockReason || (!bypassResources && left <= 0 ? ((cm.sourceName || "Feature") + " free cast already used (long rest)") : "");
        options.push({
          level: power.level,
          cost: 0,
          freeCastId: cm.resourceId,
          freeLeft: left,
          freeMax: 1,
          labelOverride: cm.label || ((cm.sourceName || "Feature") + " (Free)"),
          disabled: Boolean(reason),
          reason
        });
      }
    } else if (cm.kind === "channelHalfCost" && poolMax > 0 && power.level >= (cm.minLevel || 1)) {
      if (cm.powerType && normalizeName(cm.powerType) !== normalizeName(power.type)) continue;
      const chosenList = Array.isArray(cm.source?.multiChoice) ? cm.source.multiChoice : [];
      if (!chosenList.some(n => normalizeName(n) === normalizeName(power.name))) continue;
      if (options.some(o => o.labelOverride && o.labelOverride.startsWith("Channel Level "))) continue;
      const chCost = Math.floor(powerPointCost(power.level) / 2);
      const hlcMinCh = typeof highLevelCastingMinLevel === "function" ? highLevelCastingMinLevel(profile, session) : 6;
      const hlcKey = (hlcMinCh > 0 && power.level >= hlcMinCh && power.level <= 9) ? "level" + power.level : "";
      const hlcUsed = !bypassCasting && hlcUsedAt(hlcKey);
      const lackCh = !bypassResources && chCost > remaining;
      const chReason = blockReason || (hlcUsed ? (power.level + "th-level slot already used (long rest)") :
        lackCh ? ("Needs " + chCost + " " + poolType + " points (" + remaining + " left)") : "");
      options.push({
        level: power.level,
        cost: chCost,
        costOverride: chCost,
        hlcKey,
        labelOverride: "Channel Level " + power.level + " (+" + power.level + " min)",
        disabled: Boolean(chReason),
        reason: chReason
      });
    }
  }
  const hlcMin = typeof highLevelCastingMinLevel === "function" ? highLevelCastingMinLevel(profile, session) : 6;
  const skipPaidForNonCaster = poolMax <= 0 && options.some(o => o.freeCastId || o.isInnateAtWill);
  const top = Math.max(power.level, maxLevel || power.level);
  for (let lvl = power.level; !skipPaidForNonCaster && lvl <= top; lvl++) {
    const cost = poolState.costForLevel(lvl);
    const hlcKey = (hlcMin > 0 && lvl >= hlcMin && lvl <= 9) ? "level" + lvl : "";
    const slotPool = resolveCastSlotPool(profile, session, power.type, lvl);
    const slotPoolUsed = Boolean(slotPool && slotPool.remaining <= 0);
    const hlcUsed = Boolean((!bypassCasting && hlcUsedAt(hlcKey)) || (!bypassResources && slotPoolUsed));
    const overMax = !bypassCasting && !bypassPrereq && maxLevel > 0 && lvl > maxLevel;
    const lackPoints = !bypassResources && poolMax > 0 && cost > remaining;
    const reason = blockReason || (overMax ? "Above maximum power level" :
      hlcUsed ? (lvl + "th-level slot already used (long rest)") :
      lackPoints ? "Needs " + cost + " " + poolType + " points (" + remaining + " left)" : "");
    options.push({level: lvl, cost, hlcKey, ...(slotPool ? { slotPoolId: slotPool.id } : {}), disabled: Boolean(reason), reason});
  }
  return options;
}

function showPowerInfo(power, opts = {}) {
  if (!power) return;
  const meta = [
    ["Kind", power.type + " Power"],
    ["Alignment", power.alignment || ""],
    ["Level", power.level ? "Level " + power.level + " (" + powerPointCost(power.level) + " points)" : "At-will"],
    ["Casting time", power.castingPeriodText],
    ["Range", power.range],
    ["Duration", (power.concentration ? "Concentration, " : "") + power.duration],
    ["Prerequisite", power.prerequisite],
    ["Source", power.source ? (typeof formatSourceBook === "function" ? formatSourceBook(power.source) : power.source) : ""],
    ["Sheet effects", summarizePowerEffects(power.effects)]
  ];
  const profile = typeof app !== "undefined" ? app?.character?.profile : null;
  const session = typeof app !== "undefined" ? app?.character?.session : null;
  if (typeof buildProvenanceChain === "function" && typeof renderSourceLinks === "function" && typeof document !== "undefined") {
    const chain = buildProvenanceChain({ kind: "power", name: power.name }, profile, session);
    if (chain.length) {
      meta.push(["Granted by", renderSourceLinks(chain, { separator: " › ", className: "ruleLinkChain", push: true, profile, session })]);
    }
  }
  const body = power.description + (power.higherLevel ? "\n\nAt Higher Levels: " + power.higherLevel : "");
  showInfo(power.name, meta, body, { push: opts?.push, returnTo: opts?.returnTo || null, trigger: opts?.trigger || null, navKey: "power:" + normalizeName(power.name) });
}

function spendForcePoints(next, amount, maxPool = 0) {
  const cost = Math.max(0, Number(amount) || 0);
  const fromTemp = Math.min(cost, next.tempForce || 0);
  next.tempForce = Math.max(0, (next.tempForce || 0) - fromTemp);
  const nextUsed = (next.forceUsed || 0) + (cost - fromTemp);
  const cap = Number(maxPool) > 0
    ? Number(maxPool)
    : ((typeof app !== "undefined" && app?.character?.profile && typeof castingStats === "function")
        ? (castingStats(app.character.profile, next)?.forceMax || 0)
        : 0);
  next.forceUsed = cap > 0 ? Math.min(cap, nextUsed) : nextUsed;
}

function spendTechPoints(next, amount, maxPool = 0) {
  const cost = Math.max(0, Number(amount) || 0);
  const fromTemp = Math.min(cost, next.tempTech || 0);
  next.tempTech = Math.max(0, (next.tempTech || 0) - fromTemp);
  const nextUsed = (next.techUsed || 0) + (cost - fromTemp);
  const cap = Number(maxPool) > 0
    ? Number(maxPool)
    : ((typeof app !== "undefined" && app?.character?.profile && typeof castingStats === "function")
        ? (castingStats(app.character.profile, next)?.techMax || 0)
        : 0);
  next.techUsed = cap > 0 ? Math.min(cap, nextUsed) : nextUsed;
}

function normalizeTempHpSource(raw) {
  if (!raw) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed ? { name: trimmed, effectName: trimmed, durationBound: false, endsWhenTempHpDepleted: false } : null;
  }
  if (typeof raw !== "object") return null;
  const name = String(raw.name || raw.effectName || "").trim();
  if (!name) return null;
  const effectName = String(raw.effectName || name).trim() || name;
  return {
    name,
    effectName,
    durationBound: Boolean(raw.durationBound),
    endsWhenTempHpDepleted: Boolean(raw.endsWhenTempHpDepleted)
  };
}

function _hasDurationBoundTempHpPrimitive(list) {
  if (!Array.isArray(list)) return false;
  for (const ef of list) {
    if (!ef || typeof ef !== "object") continue;
    if (ef.type === "hpMod" && ef.tempHPDurationBound === true) return true;
    if (ef.type === "actionGrant") {
      if (ef.damage && ef.damage.tempHPDurationBound === true) return true;
      if (Array.isArray(ef.riders) && ef.riders.some(r => r && r.tempHPDurationBound === true)) return true;
    }
  }
  return false;
}

function isEffectTempHpDurationBound(effectOrName) {
  if (!effectOrName) return false;
  if (typeof effectOrName === "object") {
    if (effectOrName.tempHPDurationBound === true) return true;
    if (effectOrName.effects && !Array.isArray(effectOrName.effects) && effectOrName.effects.tempHPDurationBound === true) return true;
    if (_hasDurationBoundTempHpPrimitive(effectOrName.activeEffects)) return true;
    if (_hasDurationBoundTempHpPrimitive(effectOrName.effects)) return true;
    if (effectOrName.damage && effectOrName.damage.tempHPDurationBound === true) return true;
    if (typeof effectOrName.name === "string" && effectOrName.name.trim()) {
      return isEffectTempHpDurationBound(effectOrName.name);
    }
    return false;
  }
  const key = normalizeName(effectOrName);
  if (!key) return false;
  if (typeof powerRule === "function") {
    const p = powerRule(effectOrName);
    if (p && (_hasDurationBoundTempHpPrimitive(p.activeEffects) || Boolean(p.effects && p.effects.tempHPDurationBound === true))) {
      return true;
    }
  }
  if (typeof classOptionRule === "function") {
    const opt = classOptionRule(effectOrName);
    if (opt && _hasDurationBoundTempHpPrimitive(opt.effects)) return true;
  }
  if (typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS)) {
    const man = SW5E_MANEUVERS.find(m => m && normalizeName(m.name) === key);
    if (man && _hasDurationBoundTempHpPrimitive(man.effects)) return true;
  }
  const _matchesNamedDurationBound = (list) => {
    if (!Array.isArray(list)) return false;
    for (const ef of list) {
      if (!ef || typeof ef !== "object") continue;
      if (ef.type === "actionGrant") {
        const agMatch = normalizeName(ef.name) === key || normalizeName(ef.toggleEffect?.name) === key;
        if (agMatch) {
          if (ef.damage && ef.damage.tempHPDurationBound === true) return true;
          if (ef.toggleEffect && ef.toggleEffect.tempHPDurationBound === true) return true;
          if (Array.isArray(ef.riders) && ef.riders.some(r => r && r.tempHPDurationBound === true)) return true;
        }
      } else if (ef.type === "hpMod" && ef.tempHPDurationBound === true) {
        if (ef.when && normalizeName(ef.when.activeEffect) === key) return true;
      } else if (ef.type === "companionGrant") {
        const traitLists = [ef.traits, ef.companionTraits].filter(Array.isArray);
        for (const tl of traitLists) {
          for (const t of tl) {
            if (t && (normalizeName(t.name) === key ? _hasDurationBoundTempHpPrimitive(t.effects) : _matchesNamedDurationBound(t.effects))) {
              return true;
            }
          }
        }
      }
    }
    return false;
  };
  if (typeof SW5E_ARCHETYPES !== "undefined" && SW5E_ARCHETYPES) {
    const archList = Array.isArray(SW5E_ARCHETYPES) ? SW5E_ARCHETYPES : Object.values(SW5E_ARCHETYPES);
    for (const arch of archList) {
      if (arch && _matchesNamedDurationBound(arch.effects)) return true;
    }
  }
  if (typeof SW5E_CLASSES !== "undefined" && SW5E_CLASSES) {
    const clsList = Array.isArray(SW5E_CLASSES) ? SW5E_CLASSES : Object.values(SW5E_CLASSES);
    for (const cls of clsList) {
      if (cls && _matchesNamedDurationBound(cls.effects)) return true;
    }
  }
  return false;
}

function _hasEndsWhenTempHpDepletedPrimitive(list) {
  if (!Array.isArray(list)) return false;
  for (const ef of list) {
    if (!ef || typeof ef !== "object") continue;
    if (ef.endsWhenTempHpDepleted === true) return true;
    if (ef.type === "actionGrant") {
      if (ef.damage && ef.damage.endsWhenTempHpDepleted === true) return true;
      if (ef.toggleEffect && ef.toggleEffect.endsWhenTempHpDepleted === true) return true;
      if (Array.isArray(ef.riders) && ef.riders.some(r => r && r.endsWhenTempHpDepleted === true)) return true;
    }
  }
  return false;
}

function isEffectEndsWhenTempHpDepleted(effectOrName) {
  if (!effectOrName) return false;
  if (typeof effectOrName === "object") {
    if (effectOrName.endsWhenTempHpDepleted === true) return true;
    if (effectOrName.effects && !Array.isArray(effectOrName.effects) && effectOrName.effects.endsWhenTempHpDepleted === true) return true;
    if (_hasEndsWhenTempHpDepletedPrimitive(effectOrName.activeEffects)) return true;
    if (_hasEndsWhenTempHpDepletedPrimitive(effectOrName.effects)) return true;
    if (effectOrName.damage && effectOrName.damage.endsWhenTempHpDepleted === true) return true;
    if (effectOrName.toggleEffect && effectOrName.toggleEffect.endsWhenTempHpDepleted === true) return true;
    if (typeof effectOrName.name === "string" && effectOrName.name.trim()) {
      return isEffectEndsWhenTempHpDepleted(effectOrName.name);
    }
    return false;
  }
  const key = normalizeName(effectOrName);
  if (!key) return false;
  if (typeof powerRule === "function") {
    const p = powerRule(effectOrName);
    if (p && (p.endsWhenTempHpDepleted === true || _hasEndsWhenTempHpDepletedPrimitive(p.activeEffects) || Boolean(p.effects && p.effects.endsWhenTempHpDepleted === true))) {
      return true;
    }
  }
  if (typeof classOptionRule === "function") {
    const opt = classOptionRule(effectOrName);
    if (opt && _hasEndsWhenTempHpDepletedPrimitive(opt.effects)) return true;
  }
  if (typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS)) {
    const man = SW5E_MANEUVERS.find(m => m && normalizeName(m.name) === key);
    if (man && _hasEndsWhenTempHpDepletedPrimitive(man.effects)) return true;
  }
  const _matchesNamedDepletionBound = (list) => {
    if (!Array.isArray(list)) return false;
    for (const ef of list) {
      if (!ef || typeof ef !== "object") continue;
      if (ef.type === "actionGrant") {
        const agMatch = normalizeName(ef.name) === key || normalizeName(ef.toggleEffect?.name) === key;
        if (agMatch) {
          if (ef.endsWhenTempHpDepleted === true) return true;
          if (ef.damage && ef.damage.endsWhenTempHpDepleted === true) return true;
          if (ef.toggleEffect && ef.toggleEffect.endsWhenTempHpDepleted === true) return true;
          if (Array.isArray(ef.riders) && ef.riders.some(r => r && r.endsWhenTempHpDepleted === true)) return true;
        }
      } else if (ef.type === "hpMod" && ef.endsWhenTempHpDepleted === true) {
        if (ef.when && normalizeName(ef.when.activeEffect) === key) return true;
      } else if (ef.type === "companionGrant") {
        const traitLists = [ef.traits, ef.companionTraits].filter(Array.isArray);
        for (const tl of traitLists) {
          for (const t of tl) {
            if (t && (normalizeName(t.name) === key ? _hasEndsWhenTempHpDepletedPrimitive(t.effects) : _matchesNamedDepletionBound(t.effects))) {
              return true;
            }
          }
        }
      }
    }
    return false;
  };
  if (typeof SW5E_ARCHETYPES !== "undefined" && SW5E_ARCHETYPES) {
    const archList = Array.isArray(SW5E_ARCHETYPES) ? SW5E_ARCHETYPES : Object.values(SW5E_ARCHETYPES);
    for (const arch of archList) {
      if (arch && _matchesNamedDepletionBound(arch.effects)) return true;
    }
  }
  if (typeof SW5E_CLASSES !== "undefined" && SW5E_CLASSES) {
    const clsList = Array.isArray(SW5E_CLASSES) ? SW5E_CLASSES : Object.values(SW5E_CLASSES);
    for (const cls of clsList) {
      if (cls && _matchesNamedDepletionBound(cls.effects)) return true;
    }
  }
  return false;
}

function endTempHpBoundEffectsIfDepleted(profile, session, prevTempHpSource, opts = {}) {
  const empty = { ended: [], removed: [], onEndResults: [], notice: "" };
  if (!session || typeof session !== "object" || !prevTempHpSource) return empty;
  const src = normalizeTempHpSource(prevTempHpSource);
  if (!src) return empty;
  const targetNames = Array.from(new Set([src.effectName, src.name].filter(Boolean)));
  const targetKeys = new Set(targetNames.map(normalizeName).filter(Boolean));
  if (!targetKeys.size) return empty;
  const activeMatched = Array.isArray(session.effects)
    ? session.effects.filter(e => e && !e.isCondition && targetKeys.has(normalizeName(e.name)))
    : [];
  const rawExplicitFalse = Boolean(prevTempHpSource && typeof prevTempHpSource === "object" && prevTempHpSource.endsWhenTempHpDepleted === false);
  const shouldEnd = src.endsWhenTempHpDepleted === true || (
    !rawExplicitFalse && (
      activeMatched.some(e => e && e.endsWhenTempHpDepleted === true) ||
      isEffectEndsWhenTempHpDepleted(src.effectName || src.name)
    )
  );
  if (!shouldEnd) return empty;
  const concs = activeConcentrations(session);
  const matchedConc = concs.find(c => targetKeys.has(normalizeName(c))) || "";
  if (!activeMatched.length && !matchedConc) return empty;
  const reason = String(opts?.reason || "expired").trim() || "expired";
  const remRes = removeMatchingSessionEffects(session, targetNames, {
    reason,
    profile: profile || opts?.profile || null,
    concentration: Boolean(matchedConc),
    concentrationName: matchedConc || src.effectName || src.name,
    ...(opts?.currentHp !== undefined ? { currentHp: opts.currentHp } : {}),
    ...(opts?.skipOnEnd ? { skipOnEnd: true } : {}),
    ...(opts?.skipGmNotify ? { skipGmNotify: true } : {})
  });
  const endedNames = Array.from(new Set(
    (remRes.removed || []).map(r => r && r.name).filter(Boolean)
  ));
  if (!endedNames.length && matchedConc) endedNames.push(matchedConc);
  const suffix = opts?.depletionKind === "replaced" ? " (temporary HP replaced)" : " (temporary HP depleted)";
  const baseNotice = endedNames.length ? (endedNames.join(", ") + " ended" + suffix) : "";
  const notice = baseNotice
    ? (remRes.summary ? (baseNotice + " · " + remRes.summary) : baseNotice)
    : "";
  if (notice && !opts?.suppressSessionNotice) {
    session._lastTempHpEndedNotice = notice;
  }
  return {
    ended: endedNames,
    removed: remRes.removed || [],
    onEndResults: remRes.onEndResults || [],
    notice
  };
}

function setSessionTempHp(session, amount, opts = null) {
  if (!session || typeof session !== "object") return false;
  const prevTemp = Math.max(0, Number(session.temp) || 0);
  const prevRawSrc = prevTemp > 0 ? session.tempHpSource : null;
  const amt = Math.max(0, Math.trunc(Number(amount) || 0));
  const force = Boolean(opts && opts.force);
  if (!force && amt <= prevTemp) return false;
  session.temp = amt;
  if (amt <= 0) {
    session.tempSource = "";
    session.tempHpSource = null;
    if (prevTemp > 0 && prevRawSrc && !opts?.skipDepletionEnd) {
      endTempHpBoundEffectsIfDepleted(opts?.profile || null, session, prevRawSrc, {
        ...(opts || {}),
        reason: opts?.reason || "expired",
        depletionKind: "depleted"
      });
    }
    return true;
  }
  const srcName = String(opts?.name || opts?.effectName || "").trim();
  const effName = String(opts?.effectName || srcName).trim();
  const durationBound = (opts && typeof opts.durationBound === "boolean")
    ? opts.durationBound
    : (effName ? isEffectTempHpDurationBound(effName) : false);
  const endsWhenTempHpDepleted = (opts && typeof opts.endsWhenTempHpDepleted === "boolean")
    ? opts.endsWhenTempHpDepleted
    : (effName ? isEffectEndsWhenTempHpDepleted(effName) : false);
  session.tempSource = srcName;
  session.tempHpSource = srcName
    ? {
        name: srcName,
        effectName: effName || srcName,
        durationBound: Boolean(durationBound),
        endsWhenTempHpDepleted: Boolean(endsWhenTempHpDepleted)
      }
    : null;
  if (prevTemp > 0 && prevRawSrc && !opts?.skipDepletionEnd) {
    const prevNorm = normalizeTempHpSource(prevRawSrc);
    const prevKey = prevNorm ? normalizeName(prevNorm.effectName || prevNorm.name) : "";
    const nextKey = normalizeName(effName || srcName);
    if (prevKey && (!nextKey || nextKey !== prevKey)) {
      endTempHpBoundEffectsIfDepleted(opts?.profile || null, session, prevRawSrc, {
        ...(opts || {}),
        reason: opts?.reason || "expired",
        depletionKind: "replaced"
      });
    }
  }
  return true;
}

function clearDurationBoundTempHpIfMatching(session, endedEffectName) {
  if (!session || typeof session !== "object") return false;
  const targetKey = normalizeName(endedEffectName);
  if (!targetKey) return false;
  const src = normalizeTempHpSource(session.tempHpSource);
  if (!src || !src.durationBound) return false;
  const srcKey = normalizeName(src.effectName || src.name);
  const nameKey = normalizeName(src.name);
  if (srcKey !== targetKey && nameKey !== targetKey) return false;
  const labelKey = normalizeName(session.tempSource);
  if (labelKey && labelKey !== targetKey && labelKey !== nameKey) return false;
  const hadTemp = (Number(session.temp) || 0) > 0;
  session.temp = 0;
  session.tempSource = "";
  session.tempHpSource = null;
  return hadTemp;
}

function activeConcentrations(session) {
  if (!session) return [];
  return [session.concentration, session.concentration2].filter(Boolean);
}

function _fireOnEndForEntries(profile, session, entries, opts = {}) {
  if (!session || !Array.isArray(entries) || !entries.length || opts?.skipOnEnd) return [];
  if (typeof applyEffectOnEndTriggers !== "function") return [];
  const results = [];
  const seen = new Set();
  const reason = String(opts?.reason || "end").trim() || "end";
  for (const ent of entries) {
    if (!ent) continue;
    const nm = typeof ent === "string" ? ent : (ent.name || ent.source?.name || "");
    const key = normalizeName(nm);
    if (key && seen.has(key)) continue;
    if (key) seen.add(key);
    const res = applyEffectOnEndTriggers(profile || null, session, ent, {
      reason,
      ...(opts?.currentHp !== undefined ? { currentHp: opts.currentHp } : {})
    });
    if (res && res.triggered) results.push(res);
  }
  return results;
}

function endConcentration(session, targetName = "", opts = {}) {
  if (!session) return { endedNames: [], onEndResults: [] };
  const reason = String(opts?.reason || "end").trim() || "end";
  const profile = opts?.profile || null;
  const hasConc2 = Boolean(session.concentration2) || Object.prototype.hasOwnProperty.call(session, "concentration2");
  if (targetName) {
    const tKey = normalizeName(targetName);
    let didClear = false;
    let endedName = String(targetName).trim();
    if (normalizeName(session.concentration) === tKey) {
      endedName = session.concentration || endedName;
      const nextPrimary = (session.concentration2 && normalizeName(session.concentration2) !== tKey)
        ? session.concentration2
        : "";
      session.concentration = nextPrimary;
      if (hasConc2) session.concentration2 = "";
      didClear = true;
    } else if (normalizeName(session.concentration2) === tKey) {
      endedName = session.concentration2 || endedName;
      session.concentration2 = "";
      didClear = true;
    }
    const removedEntries = [];
    if (Array.isArray(session.effects)) {
      const beforeLen = session.effects.length;
      const kept = [];
      for (const e of session.effects) {
        if (e && (e.fromConcentration || (e.concentration && !e.casterCombatantId)) && normalizeName(e.name) === tKey) {
          removedEntries.push(e);
        } else {
          kept.push(e);
        }
      }
      session.effects = kept;
      if (session.effects.length !== beforeLen) didClear = true;
      if (activeConcentrations(session).length < 2) {
        for (const ef of session.effects) {
          if (Array.isArray(ef.turnTriggers) && ef.turnTriggers.some(t => t && t.fromDualConcentration)) {
            ef.turnTriggers = ef.turnTriggers.filter(t => !(t && t.fromDualConcentration));
          }
        }
      }
    }
    if (tKey) {
      if (!Array.isArray(session.endedInnateConcentrations)) session.endedInnateConcentrations = [];
      if (!session.endedInnateConcentrations.some(n => normalizeName(n) === tKey)) {
        session.endedInnateConcentrations.push(endedName || targetName);
      }
    }
    let onEndResults = [];
    if (didClear) {
      clearDurationBoundTempHpIfMatching(session, endedName || targetName);
      const triggerEntries = removedEntries.length
        ? removedEntries
        : (endedName ? [{ name: endedName, source: { kind: "power", name: endedName } }] : []);
      onEndResults = _fireOnEndForEntries(profile, session, triggerEntries, { ...opts, reason });
    }
    if (didClear && !opts?.skipGmNotify && typeof notifyActorConcentrationEnded === "function") {
      try {
        notifyActorConcentrationEnded(session, endedName, {
          endedNames: endedName ? [endedName] : [],
          reason,
          onEndHandledOnCaster: !opts?.skipOnEnd
        });
      } catch {}
    }
    return { endedNames: didClear && endedName ? [endedName] : [], onEndResults };
  }
  const olds = activeConcentrations(session);
  const isOwnConcEffect = e => Boolean(e && (e.fromConcentration || (e.concentration && !e.casterCombatantId)));
  const removedConcEffects = Array.isArray(session.effects)
    ? session.effects.filter(isOwnConcEffect)
    : [];
  const endedConcEffectNames = removedConcEffects.map(e => e.name).filter(Boolean);
  const hadConcEffects = endedConcEffectNames.length > 0;
  session.concentration = "";
  if (hasConc2) session.concentration2 = "";
  session.innateConcentrationEnded = true;
  if (Array.isArray(session.effects) && (olds.length || hadConcEffects)) {
    session.effects = session.effects.filter(e => !isOwnConcEffect(e));
    for (const ef of session.effects) {
      if (Array.isArray(ef.turnTriggers) && ef.turnTriggers.some(t => t && t.fromDualConcentration)) {
        ef.turnTriggers = ef.turnTriggers.filter(t => !(t && t.fromDualConcentration));
      }
    }
  }
  const allEndedNames = [...olds, ...endedConcEffectNames];
  for (const ended of allEndedNames) {
    clearDurationBoundTempHpIfMatching(session, ended);
  }
  const triggerEntries = [...removedConcEffects];
  for (const oldName of olds) {
    if (!triggerEntries.some(e => normalizeName(e?.name) === normalizeName(oldName))) {
      triggerEntries.push({ name: oldName, source: { kind: "power", name: oldName } });
    }
  }
  const onEndResults = (olds.length || hadConcEffects)
    ? _fireOnEndForEntries(profile, session, triggerEntries, { ...opts, reason })
    : [];
  if ((olds.length || hadConcEffects) && !opts?.skipGmNotify && typeof notifyActorConcentrationEnded === "function") {
    try {
      notifyActorConcentrationEnded(session, olds.length === 1 ? olds[0] : "", {
        endedNames: olds.slice(),
        reason,
        onEndHandledOnCaster: !opts?.skipOnEnd
      });
    } catch {}
  }
  return { endedNames: Array.from(new Set(allEndedNames)), onEndResults };
}

function removeSessionEffect(session, effectId, opts = {}) {
  if (!session || !Array.isArray(session.effects)) return null;
  const target = session.effects.find(item => item && item.id === effectId) || null;
  if (!target) return null;
  const reason = String(opts?.reason || "end").trim() || "end";
  session.effects = session.effects.filter(item => item && item.id !== effectId);
  const tKey = normalizeName(target.name);
  if (target.fromConcentration || (tKey && activeConcentrations(session).some(c => normalizeName(c) === tKey))) {
    endConcentration(session, target.name, { ...(opts || {}), reason, skipOnEnd: true });
  }
  clearDurationBoundTempHpIfMatching(session, target.name);
  if (!opts?.skipOnEnd && typeof applyEffectOnEndTriggers === "function") {
    const onEndRes = applyEffectOnEndTriggers(opts?.profile || null, session, target, {
      reason,
      ...(opts?.currentHp !== undefined ? { currentHp: opts.currentHp } : {})
    });
    if (onEndRes && onEndRes.triggered) target._onEndResult = onEndRes;
  }
  return target;
}

function removeMatchingSessionEffects(session, names, opts = {}) {
  if (!session) return { removed: [], onEndResults: [], summary: "" };
  const nameList = (Array.isArray(names) ? names : [names]).filter(Boolean);
  const nameKeys = new Set(nameList.map(normalizeName).filter(Boolean));
  const reason = String(opts?.reason || "end").trim() || "end";
  const removed = [];
  const onEndResults = [];
  const matched = Array.isArray(session.effects)
    ? session.effects.filter(e => e && nameKeys.has(normalizeName(e.name)))
    : [];
  for (const eff of matched) {
    if (eff.id) {
      const rem = removeSessionEffect(session, eff.id, { ...opts, reason });
      if (rem) {
        removed.push(rem);
        if (rem._onEndResult && rem._onEndResult.triggered) onEndResults.push(rem._onEndResult);
      }
    } else {
      session.effects = session.effects.filter(item => item !== eff);
      const tKey = normalizeName(eff.name);
      if (eff.fromConcentration || (tKey && activeConcentrations(session).some(c => normalizeName(c) === tKey))) {
        endConcentration(session, eff.name, { ...opts, reason, skipOnEnd: true });
      }
      clearDurationBoundTempHpIfMatching(session, eff.name);
      if (!opts?.skipOnEnd && typeof applyEffectOnEndTriggers === "function") {
        const onEndRes = applyEffectOnEndTriggers(opts?.profile || null, session, eff, {
          reason,
          ...(opts?.currentHp !== undefined ? { currentHp: opts.currentHp } : {})
        });
        if (onEndRes && onEndRes.triggered) {
          eff._onEndResult = onEndRes;
          onEndResults.push(onEndRes);
        }
      }
      removed.push(eff);
    }
  }
  if (!removed.length && opts?.concentration && opts?.concentrationName) {
    const cRes = endConcentration(session, opts.concentrationName, { ...opts, reason });
    if (Array.isArray(cRes?.onEndResults) && cRes.onEndResults.length) {
      onEndResults.push(...cRes.onEndResults);
    }
  }
  for (const nm of nameList) {
    clearDurationBoundTempHpIfMatching(session, nm);
  }
  const summary = onEndResults.map(r => r.summary).filter(Boolean).join(" · ");
  return { removed, onEndResults, summary };
}

function endEffectTurnSurge(session, effectId, opts = {}) {
  if (!session || !Array.isArray(session.effects)) return null;
  const target = session.effects.find(item => item && item.id === effectId) || null;
  if (!target) return null;
  if ((Number(target.charges) || 0) <= 0) {
    const reason = String(opts?.reason || "expired").trim() || "expired";
    session.effects = session.effects.filter(item => item && item.id !== effectId);
    const tKey = normalizeName(target.name);
    if (target.fromConcentration || activeConcentrations(session).some(c => normalizeName(c) === tKey)) {
      endConcentration(session, target.name, { ...(opts || {}), reason, skipOnEnd: true });
    }
    clearDurationBoundTempHpIfMatching(session, target.name);
    if (!opts?.skipOnEnd && typeof applyEffectOnEndTriggers === "function") {
      const onEndRes = applyEffectOnEndTriggers(opts?.profile || null, session, target, { reason });
      if (onEndRes && onEndRes.triggered) target._onEndResult = onEndRes;
    }
  } else {
    target.surgeActive = false;
  }
  return target;
}

function setEffectChargeCount(session, effectId, value, opts = {}) {
  if (!session || !Array.isArray(session.effects)) return null;
  const target = session.effects.find(item => item && item.id === effectId) || null;
  if (!target) return null;
  const prev = Number(target.charges) || 0;
  const maxC = Number(target.chargesMax) || 1;
  const clamped = typeof clamp === "function" ? clamp(value, 0, maxC) : Math.max(0, Math.min(maxC, Number(value) || 0));
  target.charges = clamped;
  if (target.perTurnCharges) {
    if (target.charges < prev) target.surgeActive = true;
    else if (target.charges >= maxC) target.surgeActive = false;
  }
  if (!target.perTurnCharges && target.charges <= 0) {
    const reason = String(opts?.reason || "expired").trim() || "expired";
    session.effects = session.effects.filter(item => item && item.id !== effectId);
    const tKey = normalizeName(target.name);
    if (target.fromConcentration || activeConcentrations(session).some(c => normalizeName(c) === tKey)) {
      endConcentration(session, target.name, { ...(opts || {}), reason, skipOnEnd: true });
    }
    clearDurationBoundTempHpIfMatching(session, target.name);
    if (!opts?.skipOnEnd && typeof applyEffectOnEndTriggers === "function") {
      const onEndRes = applyEffectOnEndTriggers(opts?.profile || null, session, target, { reason });
      if (onEndRes && onEndRes.triggered) target._onEndResult = onEndRes;
    }
  }
  return target;
}

function _unitToMinutes(n, rawUnit) {
  if (!Number.isFinite(n) || n <= 0) return null;
  let u = String(rawUnit || "").trim().toLowerCase();
  if (u.endsWith("s")) u = u.slice(0, -1);
  if (u === "round") return n / 10;
  if (u === "minute") return n;
  if (u === "hour") return n * 60;
  if (u === "day") return n * 1440;
  return null;
}

function _parsePowerDurationMinutes(p) {
  if (!p || typeof p !== "object") return null;
  const rawDur = String(p.duration || "").trim().toLowerCase();
  if (rawDur) {
    if (rawDur === "instantaneous" || rawDur === "special" || rawDur === "until dispelled" || rawDur === "1 turn") return null;
    const stripped = rawDur.startsWith("up to ") ? rawDur.slice(6).trim() : rawDur;
    const parts = stripped.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      const n = Number(parts[0]);
      const mins = _unitToMinutes(n, parts[1]);
      if (mins !== null) return mins;
    }
    return null;
  }
  const spec = p.durationSpec;
  if (spec && typeof spec === "object" && (spec.anchor === "timed" || spec.anchor === "concentration")) {
    return _unitToMinutes(Number(spec.value), spec.unit);
  }
  return null;
}

function _firstWordLower(str) {
  const s = String(str || "").trim().toLowerCase();
  if (!s) return "";
  let end = s.length;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    const isAlnum = (ch >= 97 && ch <= 122) || (ch >= 48 && ch <= 57);
    if (!isAlnum) { end = i; break; }
  }
  return s.slice(0, end);
}

function _isPowerNonSelfRange(p) {
  if (!p || !p.range) return false;
  if (p.combat?.isSelfRange) return false;
  const first = _firstWordLower(p.range);
  if (!first || first === "self" || first === "unlimited" || first === "special" || first === "sight" || first === "varies") return false;
  return true;
}

function _isPowerCanExtend(p) {
  if (!p) return false;
  const mins = _parsePowerDurationMinutes(p);
  if (mins !== null) return mins >= 1 && mins < 1440;
  if (String(p.duration || "").trim()) return false;
  return Boolean(p.combat?.canExtend);
}

function _isPowerSingleTarget(p) {
  if (!p || !p.combat?.isSingleTarget) return false;
  if (p.combat?.isSelfRange || _firstWordLower(p.range) === "self") return false;
  if (p.combat?.hasArea) return false;
  const ts = String(p.targetScope || "");
  if (ts === "self" || ts === "selfAndAllies" || ts === "none") return false;
  return true;
}

function resolveExtendedPowerDuration(power, maxHours = 24) {
  if (!power || typeof power !== "object") {
    return { extended: false, duration: "", durationSpec: null };
  }
  const capMins = Math.max(1, Number(maxHours) || 24) * 60;
  const baseMins = _parsePowerDurationMinutes(power);
  if (baseMins === null || baseMins < 1 || baseMins >= capMins) {
    return {
      extended: false,
      duration: power.duration || "",
      durationSpec: power.durationSpec || (power.concentration ? { anchor: "concentration" } : null)
    };
  }
  const doubledMins = Math.min(capMins, Math.round(baseMins * 2));
  const rawDur = String(power.duration || "").trim();
  const hasUpTo = rawDur.toLowerCase().startsWith("up to ");
  const prefix = hasUpTo ? "up to " : "";
  let unit = "minute";
  let value = doubledMins;
  if (doubledMins >= 60 && doubledMins % 60 === 0) {
    unit = "hour";
    value = doubledMins / 60;
  }
  const duration = prefix + value + " " + unit + (value === 1 ? "" : "s");
  const baseAnchor = power.durationSpec?.anchor;
  const anchor = (baseAnchor === "concentration" || power.concentration) ? "concentration" : "timed";
  const durationSpec = { anchor, value, unit };
  return { extended: true, duration, durationSpec, minutes: doubledMins };
}

function formatFecOptionCostLabel(opt, castLevel) {
  const lvl = Number.isFinite(Number(castLevel)) ? Number(castLevel) : 0;
  const c = typeof opt?.spec?.cost === "function" ? opt.spec.cost(lvl) : (Number(opt?.fpCost) || 1);
  return "+" + c + " " + (c === 1 ? "point" : "points");
}

function _resolveExtendedDurationFecSpec(profile, session, fecNames) {
  if (!Array.isArray(fecNames) || !fecNames.length) return null;
  if (typeof resolveCastingEffects !== "function") return null;
  const wanted = new Set(fecNames.map(normalizeName).filter(Boolean));
  const mods = (resolveCastingEffects(profile, session).castingModifiers || [])
    .filter(m => m.kind === "forceEmpoweredCasting" && m.doublesDuration);
  for (const m of mods) {
    const nm = normalizeName(m.label || m.sourceName || "");
    if (nm && wanted.has(nm)) return m;
  }
  return null;
}

function buildPowerEffectEntry(power, castLevel, choice = "", choices = null, fromConcentration = false, profile = null, session = null, extraOpts = null) {
  const extInfo = extraOpts?.extendedDuration ? resolveExtendedPowerDuration(power, extraOpts?.extendedMaxHours || 24) : null;
  const effectiveDuration = extInfo?.extended ? extInfo.duration : power.duration;
  const effectiveDurationSpec = extInfo?.extended
    ? extInfo.durationSpec
    : (power.durationSpec ? power.durationSpec : (power.concentration ? { anchor: "concentration" } : null));
  const hasActiveDurationSpec = Boolean(effectiveDurationSpec?.anchor && !["instant", "onUse", "permanent"].includes(effectiveDurationSpec.anchor));
  const durNote = (hasActiveDurationSpec && String(effectiveDuration || "").trim().toLowerCase() === "instantaneous") ? "" : effectiveDuration;
  const noteParts = [durNote, power.concentration ? "Concentration" : ""].filter(Boolean);
  const resolvedScope = (extraOpts?.targetScope === "self" || extraOpts?.targetScope === "allies" || extraOpts?.targetScope === "selfAndAllies")
    ? extraOpts.targetScope
    : ((power.targetScope === "self" || power.targetScope === "allies" || power.targetScope === "selfAndAllies")
      ? power.targetScope
      : (power.targetScope === "selfOrAllies" ? "self" : ""));
  const rawAura = extraOpts?.auraRadius || power.auraRadius || "";
  const resolvedAura = rawAura
    ? (typeof interpolateRuleTokens === "function" ? interpolateRuleTokens(String(rawAura), profile, session, { power, alignment: power?.alignment || "", choice: choice || "" }) : String(rawAura))
    : "";
  const extra = {
    id: newID(),
    note: noteParts.join(" · "),
    persistent: true,
    castLevel,
    fromConcentration: Boolean(fromConcentration && power.concentration),
    source: { kind: "power", name: power.name },
    ...(extInfo?.extended ? { extendedDuration: true, duration: extInfo.duration } : {}),
    ...(resolvedScope ? { targetScope: resolvedScope } : {}),
    ...(resolvedAura ? { auraRadius: resolvedAura } : {}),
    ...(effectiveDurationSpec ? { durationSpec: effectiveDurationSpec } : {}),
    ...(Array.isArray(power.turnTriggers) && power.turnTriggers.length ? { turnTriggers: power.turnTriggers } : {}),
    ...(power.onEnd && typeof power.onEnd === "object" ? { onEnd: power.onEnd } : {})
  };
  if (extraOpts?.sourceParent && typeof extraOpts.sourceParent === "object") {
    extra.source.parent = extraOpts.sourceParent;
  }
  if (choice) extra.choice = choice;
  if (Array.isArray(choices) && choices.length) extra.choices = [...choices];
  if (extraOpts?.animatedWeapons?.length) extra.animatedWeapons = normalizeAnimatedWeaponList(extraOpts.animatedWeapons);
  const unifiedPowerEffs = typeof getPowerEffectList === "function"
    ? getPowerEffectList(power)
    : (Array.isArray(power.activeEffects) ? power.activeEffects : (Array.isArray(power.effects) ? power.effects : []));
  const ch = power.effects?.charges;
  if (ch) {
    const steps = (ch.upcastStart && castLevel >= ch.upcastStart)
      ? Math.floor((castLevel - ch.upcastStart) / (ch.upcastEvery || 1)) + 1 : 0;
    const bonus = ch.perTurn
      ? ((ch.upcastStart && castLevel >= ch.upcastStart) ? Math.floor((castLevel - 1) / (ch.upcastEvery || 2)) : 0)
      : steps * (ch.upcastAmount || 1);
    const total = ch.base + bonus;
    extra.chargesMax = total;
    extra.charges = ch.perTurn ? Math.max(0, total - 1) : total;
    extra.chargeLabel = ch.label || "Charges";
    extra.perTurnCharges = Boolean(ch.perTurn);
    if (ch.perTurn) extra.surgeActive = true;
  } else if (unifiedPowerEffs.length) {
    const trigPool = unifiedPowerEffs.find(e => e && e.type === "resourcePool" && e.recharge === "trigger");
    if (trigPool) {
      const scores = profile && typeof effectiveScores === "function" ? effectiveScores(profile, session) : null;
      const cast = profile && typeof castingStats === "function" ? castingStats(profile, session) : null;
      const rawMax = typeof evaluateResourceMax === "function"
        ? evaluateResourceMax(trigPool.max, profile, scores, cast, trigPool.min || 1)
        : Number(trigPool.max);
      const total = Number.isFinite(rawMax) && rawMax > 0 ? Math.max(trigPool.min || 1, rawMax) : (trigPool.min || 1);
      extra.chargesMax = total;
      extra.charges = total;
      const rawLbl = String(trigPool.name || "Charges").trim();
      const stripped = rawLbl.toLowerCase().startsWith(power.name.toLowerCase()) ? rawLbl.slice(power.name.length).trim() : rawLbl;
      extra.chargeLabel = stripped || rawLbl;
      extra.perTurnCharges = false;
    }
  }
  return conditionEntry(power.name, 1, false, extra);
}

function _fecAppliesToPower(appliesTo, p) {
  if (!p) return false;
  switch (appliesTo) {
    case "hasSave": return Boolean(p.combat?.hasSave);
    case "nonSelfRange": return _isPowerNonSelfRange(p);
    case "canExtend": return _isPowerCanExtend(p);
    case "hasDamage": return Boolean(p.combat?.hasDamage || (p.roles || []).includes("Damage"));
    case "concentration": return Boolean(p.concentration);
    case "areaSave": return Boolean(p.combat?.hasSave && p.combat?.hasArea);
    case "actionCast": return p.castingPeriod === "Action";
    case "singleTarget": return _isPowerSingleTarget(p);
    default: return false;
  }
}

function splashFecCapStats(profile, session) {
  if (!profile || typeof resolveResourceEffects !== "function") return { active: false, max: 0, spent: 0, remaining: 0 };
  const pool = (resolveResourceEffects(profile, session).pools || []).find(p => p.id === "splash_consular_fec");
  if (!pool) return { active: false, max: 0, spent: 0, remaining: 0 };
  const scores = typeof effectiveScores === "function" ? effectiveScores(profile, session) : (profile.scores || {});
  const max = typeof evaluateResourceMax === "function" ? evaluateResourceMax(pool.max, profile, scores, {}) : (profile.proficiency || 2);
  const spent = Math.max(0, Number(session?.spent?.splash_consular_fec) || 0);
  return { active: max > 0, max, spent, remaining: Math.max(0, max - spent) };
}

function applicableForceEmpoweredOptions(profile, session, power) {
  if (!power || power.type !== "Force") return [];
  if (typeof resolveCastingEffects !== "function") return [];
  const mods = (resolveCastingEffects(profile, session).castingModifiers || [])
    .filter(m => m.kind === "forceEmpoweredCasting");
  const out = [];
  const seen = new Set();
  for (const m of mods) {
    const name = m.label || m.sourceName || "";
    const key = normalizeName(name);
    if (!key || seen.has(key)) continue;
    if (!_fecAppliesToPower(m.appliesTo, power)) continue;
    seen.add(key);
    const costFn = m.fpCostFormula === "powerLevelMin1"
      ? (lvl => Math.max(1, lvl || 0))
      : (() => Number(m.fpCost) || 1);
    out.push({
      name,
      spec: {
        cost: costFn,
        fpCostFormula: m.fpCostFormula || "",
        stackable: Boolean(m.stackable),
        enablesBonusActionCast: Boolean(m.enablesBonusActionCast),
        doublesDuration: Boolean(m.doublesDuration),
        maxDurationHours: Number(m.maxDurationHours) || 24,
        durationSpec: m.durationSpec || null,
        note: m.text || ""
      },
      summary: m.text || ""
    });
  }
  return out;
}

function resolveOnCastModifierFpCost(mod, castLevel) {
  if (!mod || typeof mod !== "object") return 0;
  const cm = mod.castModifier && typeof mod.castModifier === "object" ? mod.castModifier : {};
  const lvl = Math.max(0, Number(castLevel) || 0);
  if (cm.fpCostFormula === "halfPowerLevelMin1") return Math.max(1, Math.floor(lvl / 2));
  if (cm.fpCostFormula === "powerLevelMin1") return Math.max(1, lvl);
  const pool = String(mod.pointPool || mod.cost?.pool || "").toLowerCase();
  if (pool === "force" || pool === "tech") return Math.max(0, Number(mod.cost?.amount) || 0);
  return 0;
}

function resolveOnCastModifierBonusDamage(mod, profile, session) {
  if (!mod || typeof mod !== "object") return 0;
  const cm = mod.castModifier && typeof mod.castModifier === "object" ? mod.castModifier : null;
  if (!cm || cm.kind !== "bonusDamage") return 0;
  if (cm.bonusFormula === "halfEngineerLevel") {
    const engLvl = (typeof classLevelOf === "function" && profile) ? classLevelOf(profile, "Engineer") : 0;
    const baseLvl = engLvl > 0 ? engLvl : Math.max(1, Number(profile?.level || profile?.totalLevel) || 1);
    return Math.max(1, Math.floor(baseLvl / 2));
  }
  if (Number.isFinite(Number(cm.bonusAmount))) return Math.max(0, Number(cm.bonusAmount));
  return 0;
}

function resolveOnCastEffectiveLevel(baseLevel, selectedMods, power, casting) {
  let eff = Math.max(0, Number(baseLevel) || 0);
  if (!Array.isArray(selectedMods) || !selectedMods.length) return eff;
  const pType = String(power?.type || "").toLowerCase();
  const maxTech = Number(casting?.maxTechLevel ?? casting?.tech?.maxLevel) || 0;
  const maxForce = Number(casting?.maxForceLevel ?? casting?.force?.maxLevel) || 0;
  const maxLvl = pType === "tech" ? maxTech : (pType === "force" ? maxForce : Math.max(maxForce, maxTech));
  for (const mod of selectedMods) {
    if (mod?.castModifier?.kind === "maxPowerLevel" && maxLvl > eff) eff = maxLvl;
  }
  for (const mod of selectedMods) {
    if (mod?.castModifier?.kind === "levelBonus") {
      const bonus = Math.max(1, Number(mod.castModifier.levelBonus) || 1);
      eff = Math.min(9, eff + bonus);
    }
  }
  return eff;
}

function applicableOnCastModifiers(profile, session, power, stats = null, castLevel = null) {
  if (!profile || !power || typeof resolveGrantedActions !== "function") return [];
  const grants = resolveGrantedActions(profile, session) || [];
  const effLvl = Number.isFinite(Number(castLevel)) ? Number(castLevel) : (power.level || 0);
  let rolls = Array.isArray(stats?.rolls) ? stats.rolls : null;
  if (!rolls) {
    if (typeof resolvePowerCombatStats === "function" && typeof castingStats === "function") {
      const computed = resolvePowerCombatStats(power, effLvl, castingStats(profile, session), profile, session);
      rolls = Array.isArray(computed?.rolls) ? computed.rolls : [];
    } else {
      rolls = Array.isArray(power?.combat?.rolls) ? power.combat.rolls : [];
    }
  }
  const out = [];
  const seen = new Set();
  for (const ga of grants) {
    if (!ga || !ga.routedToCastDialog || !ga.castModifier) continue;
    const key = normalizeName(ga.name);
    if (!key || seen.has(key)) continue;
    if (typeof matchesCastingScope === "function" && !matchesCastingScope(ga.castingScope, power, rolls, effLvl)) continue;
    seen.add(key);
    const rawShort = String(ga.castModifier.shortEffect || ga.summary || "").trim();
    const shortEffect = rawShort && typeof interpolateRuleTokens === "function"
      ? interpolateRuleTokens(rawShort, profile, session, { power, alignment: power.alignment || "" })
      : rawShort;
    const resourceId = ga.cost?.resourceId || "";
    const pointPool = ga.cost?.pool || "";
    const remaining = ga.remaining;
    const max = ga.max;
    const exhausted = Boolean(!ga.available && !ga.bypassResources && resourceId && typeof remaining === "number" && remaining <= 0);
    const disabledReason = exhausted ? (ga.disabledReason || "No uses remaining") : "";
    out.push({
      id: ga.id,
      name: ga.name,
      source: ga.source || null,
      resourceId,
      pointPool,
      cost: ga.cost || null,
      remaining,
      max,
      available: Boolean(ga.available),
      bypassResources: Boolean(ga.bypassResources),
      exhausted,
      disabledReason,
      castingScope: ga.castingScope || null,
      castModifier: ga.castModifier,
      shortEffect,
      summary: ga.summary || ""
    });
  }
  return out;
}

function resolveCastActorAdapter(rawAdapter) {
  const src = rawAdapter && typeof rawAdapter === "object" ? rawAdapter : null;
  if (!src) {
    return {
      isCustom: false,
      raw: null,
      trackReaction: false,
      getActor: () => app.character,
      update: (label, mutator) => update(label, mutator),
      undo: typeof undo === "function" ? () => undo() : null,
      onCast: null,
      onAfterCast: null,
      onEndConcentration: null,
      onAfterUndo: null
    };
  }
  const hasUpdate = typeof src.update === "function";
  const hasLegacyOnCast = !hasUpdate && typeof src.onCast === "function";
  return {
    isCustom: true,
    raw: src,
    combatantId: src.combatantId || "",
    encounterId: src.encounterId || null,
    trackReaction: Boolean(src.trackReaction),
    getActor: typeof src.getActor === "function" ? () => src.getActor() : () => null,
    getTurnEconomy: typeof src.getTurnEconomy === "function" ? () => src.getTurnEconomy() : null,
    canUseActionZone: typeof src.canUseActionZone === "function" ? (zone, extraOpts) => src.canUseActionZone(zone, extraOpts) : null,
    update: hasUpdate ? (label, mutator, meta) => src.update(label, mutator, meta) : null,
    resolveCastWithTargets: typeof src.resolveCastWithTargets === "function"
      ? (label, mutator, targetIds, actionSpec) => src.resolveCastWithTargets(label, mutator, targetIds, actionSpec)
      : null,
    undo: typeof src.undo === "function" ? () => src.undo() : (hasLegacyOnCast && typeof undo === "function" ? () => undo() : null),
    onCast: hasLegacyOnCast ? (...args) => src.onCast(...args) : null,
    onAfterCast: typeof src.onAfterCast === "function" ? meta => src.onAfterCast(meta) : null,
    onEndConcentration: typeof src.onEndConcentration === "function" ? targetName => src.onEndConcentration(targetName) : null,
    onAfterUndo: typeof src.onAfterUndo === "function" ? () => src.onAfterUndo() : null
  };
}

function castPower(powerName, castLevel, trackEffect = false, choice = "", choices = null, extra = {}) {
  const rawAdapter = extra?.actorAdapter || extra?.companionActor || castDraft?.actorAdapter || castDraft?.companionActor || null;
  const adapter = resolveCastActorAdapter(rawAdapter);
  const actor = adapter.getActor();
  if (!actor || !actor.profile || !actor.session) return;
  const {profile, session} = actor;
  const power = knownPowerRecords(profile, "", session).find(p => normalizeName(p.name) === normalizeName(powerName)) || powerRule(powerName);
  if (!power) return;
  const fecCost = Math.max(0, Number(extra?.fecCost) || 0);
  const fecNames = Array.isArray(extra?.fecNames) ? extra.fecNames : [];
  const onCastModifiers = Array.isArray(extra?.onCastModifiers) ? extra.onCastModifiers : [];
  const onCastPointCost = Math.max(0, Number(extra?.onCastPointCost) || 0);
  const extendedFecSpec = _resolveExtendedDurationFecSpec(profile, session, fecNames);
  const isExtendedDuration = Boolean(extra?.extendedDuration || extendedFecSpec);
  const extendedMaxHours = Number(extra?.extendedMaxHours || extendedFecSpec?.maxDurationHours) || 24;
  const extendedDurInfo = isExtendedDuration ? resolveExtendedPowerDuration(power, extendedMaxHours) : null;
  const castingNow = castingStats(profile, session);
  const poolStateNow = castingPoolState(profile, session, power, castingNow);
  const poolType = poolStateNow.poolType;
  const isTech = poolType === "Tech";
  const isFocus = poolType === "Focus";
  const freeCastId = extra?.freeCastId || "";
  const isInnateAtWill = Boolean(extra?.isInnateAtWill);
  if (adapter.onCast) {
    adapter.onCast(power, castLevel, {
      freeCastId,
      freeMax: extra?.freeMax || 0,
      costOverride: Number.isFinite(extra?.costOverride) ? extra.costOverride : undefined,
      isInnateAtWill,
      poolType,
      choice,
      choices,
      trackEffect,
      ...(Array.isArray(extra?.animatedWeapons) && extra.animatedWeapons.length ? { animatedWeapons: extra.animatedWeapons } : {})
    });
    if (adapter.onAfterCast) {
      adapter.onAfterCast({ power, castLevel, cost: 0, poolType, freeCastId, trackEffect, choice, choices, extra });
    }
    return;
  }
  if (!adapter.update) return;
  const effectiveCastLevel = Number.isFinite(Number(extra?.effectiveCastLevel))
    ? Number(extra.effectiveCastLevel)
    : resolveOnCastEffectiveLevel(castLevel, onCastModifiers, power, castingNow);
  const resolvedEffectLevel = Math.max(castLevel || 0, effectiveCastLevel || 0);
  const cost = (freeCastId || isInnateAtWill ? 0 : (Number.isFinite(extra?.costOverride) ? extra.costOverride : poolStateNow.costForLevel(castLevel))) + fecCost + onCastPointCost;
  const choiceTag = Array.isArray(choices) && choices.length ? " · " + choices.join(", ") : (choice ? " · " + choice : "");
  const fecTag = fecNames.length ? " · " + fecNames.join(" + ") : "";
  const onCastTag = onCastModifiers.length ? " · " + onCastModifiers.map(m => m.name).filter(Boolean).join(" + ") : "";
  const levelLabel = castLevel
    ? (resolvedEffectLevel > castLevel ? ("Level " + castLevel + " → Level " + resolvedEffectLevel) : ("Level " + castLevel))
    : "";
  const costSummary = freeCastId
    ? (cost > 0 ? "Free cast + " + cost + " " + poolType + " points" : "Free cast")
    : (cost + " " + poolType + " points");
  const label = "Cast " + power.name + (levelLabel ? " (" + levelLabel + " · " + costSummary + ")" : (cost ? " (At-will · " + costSummary + ")" : " (At-will)")) + fecTag + onCastTag + choiceTag;
  const gmTargetResSpec = extra?.gmTargetResolution && typeof extra.gmTargetResolution === "object"
    ? extra.gmTargetResolution
    : null;
  let gmResolutionResult = null;
  const runCastMutator = (next, prof) => {
    const activeProfile = prof || profile;
    if (freeCastId) {
      if (!next.spent || typeof next.spent !== "object") next.spent = {};
      const nextSpent = (next.spent[freeCastId] || 0) + 1;
      const freeMax = Number(extra?.freeMax) || 0;
      next.spent[freeCastId] = freeMax > 0 ? Math.min(freeMax, nextSpent) : nextSpent;
    }
    if (cost > 0) {
      if (isFocus) {
        if (!next.spent) next.spent = {};
        next.spent.focus = Math.min(poolStateNow.poolMax || 999, (next.spent.focus || 0) + cost);
      } else if (isTech) {
        const fromTemp = Math.min(cost, next.tempTech || 0);
        next.tempTech = Math.max(0, (next.tempTech || 0) - fromTemp);
        const nextTechUsed = (next.techUsed || 0) + (cost - fromTemp);
        next.techUsed = poolStateNow.poolMax > 0 ? Math.min(poolStateNow.poolMax, nextTechUsed) : nextTechUsed;
      } else {
        const fromTemp = Math.min(cost, next.tempForce || 0);
        next.tempForce = Math.max(0, (next.tempForce || 0) - fromTemp);
        const nextForceUsed = (next.forceUsed || 0) + (cost - fromTemp);
        next.forceUsed = poolStateNow.poolMax > 0 ? Math.min(poolStateNow.poolMax, nextForceUsed) : nextForceUsed;
      }
    }
    if (fecCost > 0 && !isTech) {
      const fecCapNow = splashFecCapStats(activeProfile, next);
      if (fecCapNow.active) {
        if (!next.spent) next.spent = {};
        next.spent.splash_consular_fec = Math.min(fecCapNow.max, (next.spent.splash_consular_fec || 0) + fecCost);
      }
    }
    if (!freeCastId) {
      const slotPool = resolveCastSlotPool(activeProfile, next, power.type, castLevel);
      if (slotPool) {
        if (!next.spent) next.spent = {};
        next.spent[slotPool.id] = Math.min(slotPool.max, (next.spent[slotPool.id] || 0) + 1);
      }
      const hlcMinCast = typeof highLevelCastingMinLevel === "function" ? highLevelCastingMinLevel(activeProfile, next) : 6;
      if ((!slotPool || !isFocus) && hlcMinCast > 0 && castLevel >= hlcMinCast && castLevel <= 9) {
        if (!next.highLevelCasting) next.highLevelCasting = {level4: false, level5: false, level6: false, level7: false, level8: false, level9: false};
        next.highLevelCasting["level" + castLevel] = true;
      }
    }
    if (power.concentration) {
      const castEffConc = typeof resolveCastingEffects === "function" ? resolveCastingEffects(activeProfile, next) : null;
      const maxConc = castEffConc?.maxConcurrentConcentration || 1;
      const curList = activeConcentrations(next);
      if (maxConc >= 2 && curList.length === 1 && normalizeName(curList[0]) !== normalizeName(power.name)) {
        next.concentration2 = power.name;
        const dualTrigs = Array.isArray(castEffConc?.dualConcentrationTriggers) ? castEffConc.dualConcentrationTriggers : [];
        if (dualTrigs.length) {
          for (const ef of (next.effects || [])) {
            if (ef.fromConcentration && normalizeName(ef.name) === normalizeName(curList[0])) {
              const existing = Array.isArray(ef.turnTriggers) ? ef.turnTriggers.filter(t => !(t && t.fromDualConcentration)) : [];
              ef.turnTriggers = [...existing, ...dualTrigs.map(t => ({ ...t }))];
            }
          }
        }
      } else if (maxConc >= 2 && curList.some(n => normalizeName(n) === normalizeName(power.name))) {
        // Refreshing an already concentrated power keeps the other slot intact
      } else {
        const isSamePower = normalizeName(next.concentration) === normalizeName(power.name);
        endConcentration(next, "", { reason: isSamePower ? "replaced" : "concentrationBreak", profile });
        next.concentration = power.name;
      }
    }
    if (power.effects?.tempHPPerLevel && resolvedEffectLevel > 0) {
      const gained = power.effects.tempHPPerLevel * resolvedEffectLevel;
      setSessionTempHp(next, gained, {
        name: power.name,
        effectName: power.name,
        durationBound: isEffectTempHpDurationBound(power),
        endsWhenTempHpDepleted: isEffectEndsWhenTempHpDepleted(power),
        profile: activeProfile
      });
    } else if (power.effects?.tempHPBase) {
      const gained = power.effects.tempHPBase + Math.max(0, resolvedEffectLevel - (power.effects.baseLevel || power.level || 1)) * (power.effects.tempHPPerUpcast || 0);
      setSessionTempHp(next, gained, {
        name: power.name,
        effectName: power.name,
        durationBound: isEffectTempHpDurationBound(power),
        endsWhenTempHpDepleted: isEffectEndsWhenTempHpDepleted(power),
        profile: activeProfile
      });
    }
    if (trackEffect && power.ongoing) {
      // Player's Handbook Ch. 10 §Combining Effects: effects of the same power cast multiple times do not combine.
      next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== normalizeName(power.name));
      next.effects.push(buildPowerEffectEntry(power, resolvedEffectLevel, choice, choices, Boolean(power.concentration), activeProfile, next, {
        targetScope: extra?.targetScope || "",
        auraRadius: extra?.auraRadius || "",
        sourceParent: extra?.sourceParent || null,
        animatedWeapons: Array.isArray(extra?.animatedWeapons) ? extra.animatedWeapons : null,
        extendedDuration: Boolean(extendedDurInfo?.extended),
        extendedMaxHours
      }));
      if (power.effects?.maxHPBase) {
        const gain = power.effects.maxHPBase + Math.max(0, resolvedEffectLevel - (power.effects.baseLevel || 1)) * (power.effects.maxHPPerUpcast || 0);
        next.hp += gain;
      }
    }
    if (onCastModifiers.length) {
      const bypassOnCastRes = _powerHasRestrictionBypass(next, power, "resources");
      if (!bypassOnCastRes) {
        for (const mod of onCastModifiers) {
          const resId = mod?.resourceId || mod?.cost?.resourceId || "";
          if (!resId) continue;
          const resObj = characterResources(activeProfile, next).find(r => r.id === resId);
          const maxVal = resObj ? resObj.max : (Number(mod?.max) || 0);
          if (!next.spent || typeof next.spent !== "object") next.spent = {};
          const curSpent = Math.max(0, Number(next.spent[resId]) || 0);
          const spendAmt = Math.max(1, Number(mod?.cost?.amount) || 1);
          next.spent[resId] = maxVal > 0 ? Math.min(maxVal, curSpent + spendAmt) : (curSpent + spendAmt);
        }
      }
    }
    if (extra?.usePowerSurge && !isTech) {
      const surgeRes = characterResources(activeProfile, next).find(r => r.id === "power_surge");
      if (surgeRes && surgeRes.value > 0) {
        if (!next.spent || typeof next.spent !== "object") next.spent = {};
        const curSpent = next.spent.power_surge !== undefined ? next.spent.power_surge : Math.max(0, surgeRes.max - 1);
        next.spent.power_surge = Math.min(surgeRes.max, curSpent + 1);
      }
    }
    if (extra?.applyAshlaSelf && castLevel >= 1 && !isTech && power.alignment === "Light") {
      const prev = (next.effects || []).find(e => normalizeName(e.name) === "force affinity: ashla")?.value || 0;
      next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== "force affinity: ashla");
      next.effects.push(conditionEntry("Force Affinity: Ashla", castLevel, false, {
        id: newID(),
        note: "+" + castLevel + " maximum & current HP (1 minute)",
        persistent: false,
        durationSpec: { anchor: "timed", value: 1, unit: "minute" },
        source: { kind: "classFeature", name: "Force Affinity", className: "Consular" }
      }));
      const newMax = hitPointMaximum(activeProfile, next);
      const delta = castLevel - prev;
      if (delta > 0) next.hp = Math.min(newMax, (next.hp || 0) + delta);
      else if ((next.hp || 0) > newMax) next.hp = newMax;
    }
    if ((adapter.trackReaction || extra?.trackReaction) && power.castingPeriod === "Reaction") {
      next.reactionUsed = true;
    }
  };
  const effectiveCastingPeriod = String(extra?.effectiveCastingPeriod || power.castingPeriod || "");
  if (gmTargetResSpec && typeof adapter.resolveCastWithTargets === "function") {
    const castActionSpec = Object.assign({ castingPeriod: effectiveCastingPeriod, power, castLevel }, gmTargetResSpec.actionSpec || {});
    if (extendedDurInfo?.extended && castActionSpec.effect && typeof castActionSpec.effect === "object") {
      castActionSpec.effect = Object.assign({}, castActionSpec.effect, {
        durationSpec: extendedDurInfo.durationSpec,
        extendedDuration: true
      });
    }
    gmResolutionResult = adapter.resolveCastWithTargets(
      label,
      runCastMutator,
      Array.isArray(gmTargetResSpec.targetIds) ? gmTargetResSpec.targetIds : [],
      castActionSpec
    );
  } else {
    adapter.update(label, runCastMutator, { castingPeriod: effectiveCastingPeriod, power });
  }
  if (adapter.onAfterCast) {
    adapter.onAfterCast({ power, castLevel, cost, poolType, freeCastId, trackEffect, choice, choices, extra, gmResolutionResult });
  }
  return gmResolutionResult;
}
function addKnownPower(powerName) {
  update("Added power · " + powerName, (next, prof) => {
    if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
    if (!next.powers.some(n => normalizeName(n) === normalizeName(powerName))) {
      next.powers.push(powerName);
    }
  });
}

function addKnownPowerChain(chainRes) {
  if (!chainRes || !Array.isArray(chainRes.chain) || !chainRes.chain.length) return;
  const notice = chainRes.unlockNotice || (typeof formatPrerequisiteChainNotice === "function" ? formatPrerequisiteChainNotice(chainRes) : "");
  const label = notice ? ("Added " + chainRes.target + " · " + notice) : ("Added power · " + chainRes.target);
  update(label, (next, prof) => {
    if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
    for (const pName of chainRes.chain) {
      if (!next.powers.some(n => normalizeName(n) === normalizeName(pName))) {
        next.powers.push(pName);
      }
    }
  });
}

function removeKnownPower(powerName) {
  update("Removed power · " + powerName, (next, prof) => {
    if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
    next.powers = next.powers.filter(n => normalizeName(n) !== normalizeName(powerName));
  });
}

function openCastChooser(kind = "all", trigger = null, powerName = "", opts = null) {
  const dialog = getElementById("castDialog");
  if (!dialog || dialog.open) return;
  const rawActorAdapter = opts?.actorAdapter || opts?.companionActor || null;
  castDraft = {
    trigger,
    kind,
    powerType: opts?.powerType || "",
    role: "",
    powerName,
    stage: powerName ? "options" : "roles",
    actorAdapter: rawActorAdapter,
    companionActor: opts?.companionActor || rawActorAdapter
  };
  renderCastChooser();
  dialog.showModal();
}

function formatPowerCompactSummary(power, stats = null, profile = null, session = null) {
  if (!power || typeof power !== "object") return "";
  let effStats = stats;
  if (!effStats && profile && power.combat && typeof resolvePowerCombatStats === "function") {
    const cStats = typeof castingStats === "function" ? castingStats(profile, session) : null;
    if (cStats) {
      effStats = resolvePowerCombatStats(power, power.level || 0, cStats, profile, session);
    }
  }
  const parts = [];
  if (effStats?.delivery) parts.push(effStats.delivery);
  if (effStats?.rolls?.length) {
    const rollStr = formatPowerRollsNotation(effStats.rolls, 0);
    if (rollStr) parts.push(rollStr);
  } else if (power.combat) {
    const c = power.combat;
    if (!parts.length && c.delivery === "save" && c.saveAbility) {
      parts.push(c.saveAbility + " save");
    } else if (!parts.length && c.delivery === "attack" && c.attackMode && c.attackKind) {
      const m = c.attackMode.charAt(0).toUpperCase() + c.attackMode.slice(1);
      const k = c.attackKind === "tech" ? "Tech" : "Force";
      parts.push(m + " " + k + " attack");
    }
    if (Array.isArray(c.rolls) && c.rolls.length) {
      const charLvl = Number.isFinite(Number(profile?.level)) && Number(profile.level) > 0 ? Number(profile.level) : 1;
      const scaledList = (profile && typeof _scalePowerRoll === "function")
        ? c.rolls.map(r => _scalePowerRoll(r, power, power.level || 0, charLvl, profile?.scores || {}, null, profile, null))
        : c.rolls;
      const rawRolls = scaledList.map(r => {
        if (r.diceCount && r.dieSize) return r.diceCount + "d" + r.dieSize + (r.damageType ? " " + r.damageType : (r.kind === "healing" ? " healing" : (r.kind === "tempHP" ? " temp HP" : "")));
        if (r.flat) return String(r.flat) + (r.damageType ? " " + r.damageType : "");
        return "";
      }).filter(Boolean);
      if (rawRolls.length) parts.push(rawRolls.join(" + "));
    }
  }
  const effSum = typeof summarizePowerEffects === "function" ? summarizePowerEffects(power.effects, "", power.level || 0) : "";
  if (effSum && !parts.some(p => p.toLowerCase().includes(effSum.toLowerCase()))) parts.push(effSum);
  if (!parts.length && Array.isArray(power.roles) && power.roles.length) {
    parts.push(power.roles.join(" · "));
  }
  return parts.join(" · ");
}

function isLongerOrSpecialCastingPeriod(power) {
  return Boolean(power && !["Action", "BonusAction", "Reaction"].includes(power.castingPeriod));
}

function normalizeLongerCastingTimeLabel(power) {
  const raw = String(power?.castingPeriodText || "").trim();
  if (raw) return raw;
  const cp = String(power?.castingPeriod || "").trim();
  if (cp === "Minute") return "1 minute";
  if (cp === "Hour") return "1 hour";
  return "Special";
}

function _castingTimeSortRank(label) {
  const s = String(label || "").toLowerCase().trim();
  const parts = s.split(" ").filter(Boolean);
  const n = Number(parts[0]);
  const u = parts[1] || "";
  if (Number.isFinite(n) && n > 0 && u) {
    if (u.startsWith("minute")) return n;
    if (u.startsWith("hour")) return n * 60;
    if (u.startsWith("day")) return n * 1440;
  }
  if (s === "special") return 1e6;
  return 2e6;
}

function summarizeLongerCastingTimes(powersList) {
  const list = Array.isArray(powersList) ? powersList.filter(Boolean) : [];
  if (!list.length) return { groups: [], timingLabel: "Longer casting time", summary: "" };
  const map = new Map();
  for (const p of list) {
    const label = normalizeLongerCastingTimeLabel(p);
    const key = label.toLowerCase();
    if (!map.has(key)) map.set(key, { label, count: 0, powers: [] });
    const g = map.get(key);
    g.count += 1;
    g.powers.push(p);
  }
  const groups = [...map.values()].sort((a, b) => _castingTimeSortRank(a.label) - _castingTimeSortRank(b.label) || a.label.localeCompare(b.label));
  const timingLabel = groups.map(g => g.label).join(" · ");
  const groupStr = groups.length === 1 && list.length === 1
    ? groups[0].label
    : groups.map(g => g.count + " × " + g.label).join(", ");
  const sortedNames = [...list].sort((a, b) => (a.level || 0) - (b.level || 0) || a.name.localeCompare(b.name)).map(p => p.name);
  const namePreview = sortedNames.length <= 4
    ? sortedNames.join(", ")
    : sortedNames.slice(0, 3).join(", ") + " +" + (sortedNames.length - 3) + " more";
  return {
    groups,
    timingLabel,
    summary: list.length + " known (" + groupStr + ") · " + namePreview
  };
}

function filteredCastPowers(profile, kind, session = null, powerType = "") {
  const all = knownPowerRecords(profile, powerType || "", session);
  if (kind === "all") return all;
  if (kind === "Special") return all.filter(isLongerOrSpecialCastingPeriod);
  if (kind === "BonusAction" && typeof resolveCastingEffects === "function" && (resolveCastingEffects(profile, session).castingModifiers || []).some(m => m.enablesBonusActionCast)) {
    return all.filter(p => p.castingPeriod === "BonusAction" || (p.type === "Force" && p.castingPeriod === "Action"));
  }
  return all.filter(p => p.castingPeriod === kind);
}


const SW5E_MIN_ROLL_THRESHOLD = { 4: 2, 6: 2, 8: 3, 10: 4, 12: 5, 20: 8 };
const ABILITY_SHORT_MAP = { strength: "STR", dexterity: "DEX", constitution: "CON", intelligence: "INT", wisdom: "WIS", charisma: "CHA" };

function matchesCastingScope(scope, power, rolls, castLevel) {
  if (!scope || typeof scope !== "object") return true;
  if (scope.hideInCastDialog) return false;
  const combat = power.combat || {};
  const pType = String(power.type || "").toLowerCase();
  const pAlign = String(power.alignment || "").toLowerCase();
  const effLvl = Number.isFinite(castLevel) ? castLevel : (power.level || 0);
  const baseLvl = power.level || 0;

  if (scope.powerType && String(scope.powerType).toLowerCase() !== "all") {
    if (pType !== String(scope.powerType).toLowerCase()) return false;
  }
  if (scope.alignment) {
    if (pAlign !== String(scope.alignment).toLowerCase()) return false;
  }
  if (scope.replacedAbility) {
    const rep = String(scope.replacedAbility).toLowerCase();
    if (pType !== "force") return false;
    if (rep === "wisdom" && pAlign === "dark") return false;
    if (rep === "charisma" && pAlign === "light") return false;
  }
  if (scope.minLevel !== undefined && Math.max(effLvl, baseLvl) < scope.minLevel) return false;
  if (scope.maxLevel !== undefined && baseLvl > scope.maxLevel) return false;
  if (scope.castingPeriod && power.castingPeriod !== scope.castingPeriod) return false;
  if (scope.range && String(power.range || "").toLowerCase() !== String(scope.range).toLowerCase()) return false;
  if (scope.nonSelfRange && !_isPowerNonSelfRange(power)) return false;
  if (scope.hasArea && !combat.hasArea) return false;
  if (scope.canExtend && !_isPowerCanExtend(power)) return false;
  if (scope.concentration && !power.concentration) return false;
  if (scope.isSingleTarget && !_isPowerSingleTarget(power)) return false;
  if (Array.isArray(scope.powerNames) && scope.powerNames.length) {
    const pNorm = normalizeName(power.name);
    if (!scope.powerNames.some(n => normalizeName(n) === pNorm)) return false;
  }
  const hasDmg = Boolean(combat.hasDamage || (power.roles || []).includes("Damage") || rolls.some(r => r.kind === "damage"));
  const hasHeal = Boolean(combat.hasHealing || (power.roles || []).includes("Healing") || rolls.some(r => r.kind === "healing"));
  if (scope.hasDamage && !hasDmg) return false;
  if (scope.hasHealing && !hasHeal) return false;
  if (scope.hasDamageOrHealing && !hasDmg && !hasHeal) return false;

  if (Array.isArray(scope.damageTypes) && scope.damageTypes.length) {
    const wantTypes = scope.damageTypes.map(t => String(t).toLowerCase());
    const rollTypes = rolls.map(r => (r.kind === "tempHP" ? "temphp" : String(r.damageType || "").toLowerCase()));
    if (!rollTypes.some(rt => wantTypes.includes(rt))) return false;
  }
  if (Array.isArray(scope.delivery) && scope.delivery.length) {
    const matchedDelivery = scope.delivery.some(d => {
      if (d === "save") return Boolean(combat.hasSave);
      if (d === "attack") return Boolean(combat.hasAttack);
      if (d === "ranged_attack") return Boolean(combat.hasAttack && combat.attackMode === "ranged");
      if (d === "melee_attack") return Boolean(combat.hasAttack && combat.attackMode === "melee");
      if (d === "weapon_attack") return combat.delivery === "weapon_attack";
      return false;
    });
    if (!matchedDelivery) return false;
  }
  if (scope.attackKind && String(combat.attackKind || "").toLowerCase() !== String(scope.attackKind).toLowerCase()) return false;
    if (Array.isArray(scope.saveAbilities) && scope.saveAbilities.length) {
    const sAb = String(combat.saveAbility || "").toLowerCase();
    if (!scope.saveAbilities.some(a => String(a).toLowerCase() === sAb)) return false;
  }
  return true;
}

function _scalePowerRoll(rawRoll, power, castLevel, charLvl, scores, pNums, profile = null, session = null) {
  let diceCount = Number(rawRoll.diceCount) || 0;
  const baseDiceCount = diceCount;
  let dieSize = Number(rawRoll.dieSize) || 0;
  const baseDieSize = dieSize;
  let flat = Number(rawRoll.flat) || 0;
  const baseFlat = flat;
  const sc = rawRoll.scaling || null;
  let hasScaling = false;

  if (sc) {
    if (sc.mode === "upcast" && dieSize > 0) {
      hasScaling = true;
      const baseL = sc.baseLevel || power.level || 1;
      const step = sc.stepLevels || 1;
      if (castLevel > baseL) {
        diceCount = baseDiceCount + Math.floor((castLevel - baseL) / step) * (sc.perStepDice || 1);
      }
    } else if (sc.mode === "upcast_flat") {
      hasScaling = true;
      const baseL = sc.baseLevel || power.level || 1;
      const step = sc.stepLevels || 1;
      if (castLevel > baseL) {
        flat = baseFlat + Math.floor((castLevel - baseL) / step) * (sc.perStepFlat || 0);
      }
    } else if (sc.mode === "upcast_tiers" && Array.isArray(sc.tiers)) {
      hasScaling = true;
      for (const [thr, cnt] of sc.tiers) {
        if (castLevel >= thr) diceCount = cnt;
      }
    } else if (sc.mode === "cantrip" || sc.mode === "cantrip_dice" || sc.mode === "cantrip_tiers") {
      if (Array.isArray(sc.tiers)) {
        for (const [thr, cnt] of sc.tiers) {
          if (charLvl >= thr && Number.isFinite(Number(cnt))) diceCount = Number(cnt);
        }
      } else if (sc.perTierAdd || sc.dicePerTier) {
        const steps = charLvl >= 17 ? 3 : charLvl >= 11 ? 2 : charLvl >= 5 ? 1 : 0;
        diceCount = baseDiceCount + steps * (Number(sc.perTierAdd ?? sc.dicePerTier) || 1);
      }
    } else if (sc.mode === "cantrip_flat") {
      if (Array.isArray(sc.tiers)) {
        for (const [thr, val] of sc.tiers) {
          if (charLvl >= thr) flat = val;
        }
      } else if (sc.perTierAdd || sc.flatPerTier) {
        const steps = charLvl >= 17 ? 3 : charLvl >= 11 ? 2 : charLvl >= 5 ? 1 : 0;
        flat = baseFlat + steps * (Number(sc.perTierAdd ?? sc.flatPerTier) || 0);
      }
    } else if (sc.mode === "cantrip_die") {
      if (Array.isArray(sc.tiers)) {
        for (const [thr, size] of sc.tiers) {
          if (charLvl >= thr) dieSize = size;
        }
      } else {
        const dieSeq = Array.isArray(sc.dieSizes) && sc.dieSizes.length ? sc.dieSizes : [4, 6, 8, 10, 12];
        const steps = charLvl >= 17 ? 3 : charLvl >= 11 ? 2 : charLvl >= 5 ? 1 : 0;
        const idx = dieSeq.indexOf(dieSize);
        dieSize = dieSeq[Math.min(dieSeq.length - 1, Math.max(0, idx) + steps)];
      }
    } else if (sc.mode === "upcast_die" && Array.isArray(sc.tiers)) {
      hasScaling = true;
      for (const [thr, size] of sc.tiers) {
        if (castLevel >= thr) dieSize = size;
      }
    }
  }

  let modAdd = 0;
  let modLabel = "";
  if (rawRoll.addCastingMod) {
    const ab = pNums?.ability || (power?.type === "Tech" ? "Intelligence" : "Wisdom");
    const mult = Number.isFinite(rawRoll.castingModMultiplier) && rawRoll.castingModMultiplier > 0 ? rawRoll.castingModMultiplier : 1;
    modAdd = modifier(scores?.[ab] || 10) * mult;
    modLabel = signed(modAdd) + (mult !== 1 ? (" (" + mult + "×" + ab.slice(0, 3).toUpperCase() + ")") : (" " + ab.slice(0, 3).toUpperCase()));
  }

  const rollDiceStr = (diceCount > 0 && dieSize > 0) ? (diceCount + "d" + dieSize) : "";
  const rollFormulaStr = rollDiceStr
    ? (rollDiceStr + (flat > 0 ? (" + " + flat) : (flat < 0 ? (" − " + Math.abs(flat)) : "")))
    : (flat ? String(flat) : "");
  let resolvedLabel = rawRoll.label || "";
  if (rawRoll.scaledLabel && typeof formatCastScaledText === "function") {
    const rollScaling = rawRoll.castScaling || power?.effects?.castScaling || null;
    const rollExtra = {
      ...(rollDiceStr ? { rollDice: rollDiceStr } : {}),
      ...(rollFormulaStr ? { rollFormula: rollFormulaStr } : {}),
      ...(Number.isFinite(flat) ? { rollFlat: String(flat) } : {})
    };
    resolvedLabel = formatCastScaledText(rawRoll.scaledLabel, rollScaling, castLevel, rawRoll.label || "", rollExtra, profile || { level: charLvl });
  }
  if (resolvedLabel && typeof interpolateRuleTokens === "function") {
    resolvedLabel = interpolateRuleTokens(resolvedLabel, profile, session, power ? { powerType: power.type, powerAlignment: power.alignment } : undefined);
  }

  return {
    kind: rawRoll.kind || "damage",
    diceCount,
    baseDiceCount,
    dieSize,
    baseDieSize,
    flat,
    baseFlat,
    modAdd,
    modLabel,
    extraBonus: 0,
    extraLabels: [],
    damageType: rawRoll.damageType || "",
    label: resolvedLabel,
    hasScaling
  };
}

function dedupeCastCombatSubParts(parts) {
  const seen = new Set();
  const out = [];
  for (const raw of (parts || [])) {
    const s = String(raw || "").trim();
    if (!s) continue;
    const key = s.replace(/\s+/g, " ").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

function formatPowerRollText(r, extraFlat = 0) {
  const totalFlat = (r.flat || 0) + (r.extraBonus || 0) + (extraFlat || 0);
  if (r && !(r.diceCount > 0) && r.dieSize > 0 && (totalFlat + (r.modAdd || 0)) === 0) return "";
  const typeLabel = r.kind === "healing" ? "healing" : (r.kind === "tempHP" ? "temp HP" : (r.kind === "reduction" ? "damage reduction" : (r.kind === "hpPool" ? "HP pool" : (r.kind === "maxHP" ? (r.damageType || "max & current HP") : ((r.kind === "penalty" || r.kind === "bonus") ? (r.damageType || "") : (r.damageType === "weapon" ? "weapon damage" : (r.damageType === "chosen" ? "chosen damage" : r.damageType)))))));
  if (!r.modLabel && r.kind !== "penalty" && r.kind !== "bonus" && typeof formatGroupedDamageNotation === "function") {
    const hasDice = r.diceCount > 0 && r.dieSize > 0;
    const flatVal = hasDice ? totalFlat : (totalFlat + (r.modAdd || 0));
    if (hasDice || flatVal !== 0) {
      return formatGroupedDamageNotation([{
        count: hasDice ? r.diceCount : 0,
        die: hasDice ? r.dieSize : 0,
        bonus: flatVal,
        damageType: typeLabel,
        minRollPerDie: hasDice && r.minPerDie > 0 ? r.minPerDie : 0
      }]);
    }
    if (r.label) return r.label;
  }
  const parts = [];
  if (r.diceCount > 0 && r.dieSize > 0) {
    const diceStr = (r.minPerDie > 0 && typeof formatDiceWithMin === "function")
      ? formatDiceWithMin(r.diceCount, r.dieSize, r.minPerDie)
      : ((r.kind === "penalty" ? "\u2212" : (r.kind === "bonus" ? "+" : "")) + r.diceCount + "d" + r.dieSize);
    parts.push(diceStr);
  }
  if (parts.length) {
    if (r.modLabel) parts.push(String(r.modLabel).replace(/^([+\u2212-])(\S)/, "$1 $2"));
    if (totalFlat > 0) parts.push("+ " + totalFlat);
    else if (totalFlat < 0) parts.push("\u2212 " + Math.abs(totalFlat));
  } else {
    const combined = totalFlat + (r.modAdd || 0);
    if (combined !== 0) parts.push(String(combined));
    else if (r.label) return r.label;
  }
  return (parts.join(" ") + (typeLabel ? " " + typeLabel : "")).trim();
}

function formatPowerRollsNotation(rolls, surgeBonus = 0, healBonus = 0) {
  const list = Array.isArray(rolls) ? rolls : [];
  if (!list.length) return "";
  if (list.length === 1) {
    const r0 = list[0];
    const extra = r0 && r0.kind === "damage" ? surgeBonus : (r0 && r0.kind === "healing" ? healBonus : 0);
    return formatPowerRollText(r0, extra);
  }
  // Group simultaneous damage rolls only when they share no conflicting distinct labels (e.g., never merge Enfeeble full-HP vs missing-HP or Siphon Life fail vs save).
  const canGroupAll = typeof formatGroupedDamageNotation === "function" && list.every(r =>
    r && r.kind === "damage" && !r.modLabel && ((r.diceCount > 0 && r.dieSize > 0) || ((r.flat || 0) + (r.extraBonus || 0) + (r.modAdd || 0)) !== 0)
  );
  if (canGroupAll) {
    const normLabels = new Set(list.map(r => String(r.label || "").trim().toLowerCase()));
    if (normLabels.size <= 1) {
      return formatGroupedDamageNotation(list.map((r, idx) => {
        const hasDice = r.diceCount > 0 && r.dieSize > 0;
        const extra = idx === 0 ? (surgeBonus || 0) : 0;
        const totalFlat = (r.flat || 0) + (r.extraBonus || 0) + extra + (hasDice ? 0 : (r.modAdd || 0));
        const dt = r.damageType === "weapon" ? "weapon damage" : (r.damageType === "chosen" ? "chosen damage" : (r.damageType || ""));
        return {
          count: hasDice ? r.diceCount : 0,
          die: hasDice ? r.dieSize : 0,
          bonus: totalFlat,
          damageType: dt,
          minRollPerDie: hasDice && r.minPerDie > 0 ? r.minPerDie : 0
        };
      }));
    }
  }
  let appliedDmg = false;
  let appliedHeal = false;
  return list.map(r => {
    let extra = 0;
    if (r && r.kind === "damage" && !appliedDmg && surgeBonus) { extra = surgeBonus; appliedDmg = true; }
    else if (r && r.kind === "healing" && !appliedHeal && healBonus) { extra = healBonus; appliedHeal = true; }
    return formatPowerRollText(r, extra);
  }).filter(Boolean).join(" + ");
}

function resolveActivePowerAttackBonusDice(profile, session) {
  if (!profile || !session || typeof resolveCombatEffects !== "function" || typeof parseHeadlineAttackBonusDieMod !== "function") {
    return { dice: [], breakdown: [] };
  }
  const cEff = resolveCombatEffects(profile, session);
  const mods = (cEff && Array.isArray(cEff.attackDamageMods)) ? cEff.attackDamageMods : [];
  const fmtTok = v => (typeof v === "string" && v.includes("{") && typeof interpolateRuleTokens === "function")
    ? interpolateRuleTokens(v, profile, session)
    : String(v || "").trim();
  const headDice = [];
  for (const am of mods) {
    if (!am || !am.alsoAppliesToPowers || !am.attackBonusDie) continue;
    if (am.damageTypes && am.damageTypes.length) continue;
    if (Number.isFinite(Number(am.minPowerLevel))) continue;
    if (am.castingScope) continue;
    const pDie = parseHeadlineAttackBonusDieMod(am, fmtTok);
    if (pDie) headDice.push(pDie);
  }
  const breakdown = [];
  const dice = typeof applyHeadlineAttackBonusDice === "function"
    ? applyHeadlineAttackBonusDice(headDice, breakdown)
    : headDice;
  return { dice, breakdown };
}

function resolvePowerCombatStats(power, castLevel, casting, profile, session) {
  const combat = power.combat || {};
  let pNums = powerCastingNumbers(casting, power, profile, session);
  const lvl = Number.isFinite(castLevel) ? castLevel : (power.level || 0);
  const charLvl = profile?.level || 1;
  const scores = effectiveScores(profile, session);
  const castEff = typeof resolveCastingEffects === "function" ? resolveCastingEffects(profile, session) : { castingModifiers: [], notes: [] };
  const rawCombatRolls = combat.rolls || [];
  for (const mod of (castEff.castingModifiers || [])) {
    if (!Array.isArray(mod.abilityChoice) || !mod.abilityChoice.length) continue;
    if (!matchesCastingScope(mod.castingScope, power, rawCombatRolls, lvl)) continue;
    const baseAb = pNums?.ability || "Wisdom";
    const baseMod = modifier(scores?.[baseAb] || 10);
    let bestAb = baseAb;
    let bestMod = baseMod;
    for (const cand of mod.abilityChoice) {
      const m = modifier(scores?.[cand] || 10);
      if (m > bestMod) { bestMod = m; bestAb = cand; }
    }
    if (bestAb !== baseAb) {
      const delta = bestMod - baseMod;
      pNums = { ...pNums, ability: bestAb, dc: (pNums.dc || 0) + delta, attack: (pNums.attack || 0) + delta };
    }
  }

  const powOv = typeof getElementOverride === "function" ? getElementOverride(session, "power", power.name, power.name) : null;
  let hasManualOverride = false;
  if (powOv) {
    pNums = { ...pNums };
    if (powOv.dcOverride !== null && powOv.dcOverride !== undefined && Number.isFinite(Number(powOv.dcOverride))) {
      pNums.dc = Number(powOv.dcOverride);
      hasManualOverride = true;
    } else if (Number.isFinite(Number(powOv.dcBonus)) && Number(powOv.dcBonus) !== 0) {
      pNums.dc = (pNums.dc || 0) + Number(powOv.dcBonus);
      hasManualOverride = true;
    }
    if (powOv.toHitOverride !== null && powOv.toHitOverride !== undefined && Number.isFinite(Number(powOv.toHitOverride))) {
      pNums.attack = Number(powOv.toHitOverride);
      hasManualOverride = true;
    } else if (Number.isFinite(Number(powOv.toHitBonus)) && Number(powOv.toHitBonus) !== 0) {
      pNums.attack = (pNums.attack || 0) + Number(powOv.toHitBonus);
      hasManualOverride = true;
    }
  }
  const saveEffectOverrideMod = (typeof resolveCastingEffects === "function")
    ? (resolveCastingEffects(profile, session)?.castingModifiers || []).find(m => m.saveEffectOverride && matchesCastingScope(m.castingScope, power, combat.rolls || [], lvl))
    : null;
  const effSaveEffect = saveEffectOverrideMod?.saveEffectOverride || combat.saveEffect;
  let delivery = "";
  let deliverySub = "";
  let deliveryLabel = "";
  if (combat.delivery === "save" && combat.saveAbility) {
    const abShort = combat.saveAbility.split(/\s+or\s+/i)
      .map(a => ABILITY_SHORT_MAP[a.trim().toLowerCase()] || a.trim().slice(0, 3).toUpperCase())
      .join(" or ");
    delivery = abShort + " Save DC " + pNums.dc;
    deliveryLabel = "Saving throw";
    const saveParts = [];
    if (Number.isFinite(combat.hpThreshold) && combat.hpThreshold > 0) saveParts.push("≤" + combat.hpThreshold + " HP threshold");
    if (effSaveEffect === "half") saveParts.push("Half damage on success");
    else if (effSaveEffect === "none") saveParts.push("No damage on success");
    else if (effSaveEffect === "full") saveParts.push("Full damage on success");
    if (combat.hasAttack && combat.attackMode && combat.attackKind) {
      const mode = combat.attackMode.charAt(0).toUpperCase() + combat.attackMode.slice(1);
      const kindLbl = combat.attackKind === "tech" ? "Tech" : "Force";
      saveParts.push(mode + " " + kindLbl + " Attack " + signed(pNums.attack));
    }
    deliverySub = saveParts.join(" · ");
  } else if (combat.delivery === "attack" && combat.attackMode && combat.attackKind) {
    const mode = combat.attackMode.charAt(0).toUpperCase() + combat.attackMode.slice(1);
    const kindLbl = combat.attackKind === "tech" ? "Tech" : "Force";
    delivery = mode + " " + kindLbl + " Attack " + signed(pNums.attack);
    deliveryLabel = "Attack";
    const cPow = session && typeof conditionState === "function" ? conditionState(session, profile) : null;
    const atkAdv = [];
    const atkDisadv = [];
    if (cPow) {
      if (cPow.invisible) atkAdv.push("Invisible");
      if (cPow.hidden) atkAdv.push("Hidden");
      if (cPow.exhaustion >= 3) atkDisadv.push("Exhaustion");
      if (cPow.blinded) atkDisadv.push("Blinded");
      if (cPow.poisoned) atkDisadv.push("Poisoned");
      if (cPow.frightened) atkDisadv.push("Frightened");
      if (cPow.restrained) atkDisadv.push("Restrained");
      if (cPow.prone && combat.attackMode === "melee") atkDisadv.push("Prone");
    }
    const modeNote = atkAdv.length && atkDisadv.length
      ? ("Normal (" + atkAdv.join(", ") + " vs " + atkDisadv.join(", ") + ")")
      : atkAdv.length
        ? ("Advantage (" + atkAdv.join(", ") + ")")
        : atkDisadv.length
          ? ("Disadvantage (" + atkDisadv.join(", ") + ")")
          : "";
    const proneRangedNote = (cPow?.prone && combat.attackMode === "ranged")
      ? ((typeof resolveDefenseEffects === "function" && resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv"))
        ? ""
        : "Prone: disadvantage within 30 ft")
      : "";
    const riderSaveNote = combat.saveAbility
      ? ((ABILITY_SHORT_MAP[combat.saveAbility.toLowerCase()] || combat.saveAbility.slice(0, 3).toUpperCase()) + " Save DC " + pNums.dc + (combat.saveEffect === "half" ? " (half on success)" : ""))
      : "";
    deliverySub = [
      pNums.ability + " (" + (power.type === "Force" ? (power.alignment || "Universal") : "Tech") + ")",
      riderSaveNote,
      modeNote,
      proneRangedNote
    ].filter(Boolean).join(" · ");
  } else if (combat.delivery === "weapon_attack" && combat.attackMode) {
    const mode = combat.attackMode.charAt(0).toUpperCase() + combat.attackMode.slice(1);
    delivery = mode + " Weapon Attack";
    deliveryLabel = "Attack";
    deliverySub = combat.saveAbility
      ? ("Weapon attack + " + (ABILITY_SHORT_MAP[combat.saveAbility.toLowerCase()] || combat.saveAbility.slice(0, 3).toUpperCase()) + " Save DC " + pNums.dc)
      : "Uses equipped weapon attack bonus";
  } else if (combat.delivery === "auto") {
    delivery = "Automatic Hit";
    deliveryLabel = "Delivery";
    deliverySub = "No attack roll or saving throw";
  } else if (combat.delivery === "none" && Number.isFinite(combat.hpThreshold) && combat.hpThreshold > 0) {
    delivery = "≤" + combat.hpThreshold + " HP";
    deliveryLabel = "Threshold";
    deliverySub = "No attack roll or saving throw";
  }

  const rolls = (combat.rolls || [])
    .map(r => _scalePowerRoll(r, power, lvl, charLvl, scores, pNums, profile, session))
    .filter(r => r.diceCount > 0 || r.flat > 0 || r.modAdd > 0 || r.label);
  if (powOv) {
    if (Number.isFinite(Number(powOv.damageBonus)) && Number(powOv.damageBonus) !== 0 && rolls.length) {
      rolls[0].extraBonus = (rolls[0].extraBonus || 0) + Number(powOv.damageBonus);
      hasManualOverride = true;
    }
    if (typeof powOv.damageOverride === "string" && powOv.damageOverride.trim()) hasManualOverride = true;
    if (typeof powOv.note === "string" && powOv.note.trim()) hasManualOverride = true;
    if (typeof hasElementRestrictionBypass === "function" && hasElementRestrictionBypass(session, "power", power.name, power.name, "any")) hasManualOverride = true;
  }

  const hasScaling = rolls.some(r => r.hasScaling);

  // Evaluate structured castingModifiers from classes, archetypes, and feats
  let hasBogan = false;
  let hasAshla = false;
  let powerSurge = null;
  let powerAdept = null;
  let maxHealingDice = false;
  const activeModifierNotes = [];

  for (const mod of (castEff.castingModifiers || [])) {
    if (!matchesCastingScope(mod.castingScope, power, rolls, lvl)) continue;
    if (mod.kind === "minRollThreshold") {
      hasBogan = true;
    } else if (mod.kind === "ashlaBonusHP") {
      hasAshla = true;
    } else if (mod.kind === "powerSurge") {
      const surgeRes = characterResources(profile, session).find(r => r.id === (mod.resourceId || "power_surge"));
      const primaryDmgType = rolls.find(r => r.kind === "damage")?.damageType || "force";
      const surgeLvl = (mod.source?.className && typeof classLevelOf === "function")
        ? (classLevelOf(profile, mod.source.className) || charLvl)
        : charLvl;
      powerSurge = {
        bonus: Math.max(1, Math.floor(surgeLvl / 2)),
        left: surgeRes ? surgeRes.value : 0,
        max: surgeRes ? surgeRes.max : Math.max(1, modifier(scores[casting.forceAbility || "Wisdom"])),
        damageType: primaryDmgType,
        hasTutaminis: Boolean(mod.tutaminisMinLevel && surgeLvl >= mod.tutaminisMinLevel)
      };
    } else if (mod.kind === "dieFloor") {
      powerAdept = {
        label: mod.label || mod.sourceName || "Power Adept",
        minDieValue: mod.minDieValue || 2,
        ignoreResistance: Boolean(mod.ignoreResistance),
        text: mod.text || ""
      };
    } else if (mod.kind === "healingBonus") {
      const bonusVal = 2 + Math.max(1, lvl);
      for (const r of rolls) {
        if (r.kind === "healing") {
          r.extraBonus += bonusVal;
          r.extraLabels.push("+" + bonusVal + " " + (mod.label || mod.sourceName));
        }
      }
    } else if (mod.kind === "maxHealingDice") {
      maxHealingDice = true;
    } else if (mod.kind === "damageModBonus") {
      const bonusVal = mod.bonusFormula === "max(1, intMod)"
        ? Math.max(1, modifier(scores.Intelligence || 10))
        : mod.bonusFormula === "halfIntUp"
          ? Math.max(1, Math.ceil(modifier(scores.Intelligence || 10) / 2))
          : mod.bonusFormula === "halfForceMod"
          ? Math.max(1, Math.floor(Math.max(modifier(scores.Wisdom || 10), modifier(scores.Charisma || 10)) / 2))
          : (mod.bonusFormula === "rageDamage"
            ? Number((typeof effectiveRageStats === "function" ? effectiveRageStats(profile, session).rageDamage : profile?.rageDamage) || 2)
            : Math.max(1, modifier(scores[pNums.ability] || 10)));
      const wantTypes = Array.isArray(mod.castingScope?.damageTypes)
        ? mod.castingScope.damageTypes.map(t => String(t).toLowerCase())
        : [];
      const matchFn = r => wantTypes.length
        ? ((r.kind === "tempHP" && wantTypes.includes("temphp")) || (r.kind === "damage" && wantTypes.includes(String(r.damageType || "").toLowerCase())))
        : (r.kind === "damage" || (mod.includeHealing && r.kind === "healing"));
      const targetRolls = mod.allDamageRolls
        ? rolls.filter(matchFn)
        : [(wantTypes.length ? rolls.find(matchFn) : null) || rolls.find(r => r.kind === "damage" || (mod.includeHealing && r.kind === "healing"))].filter(Boolean);
      const targetNote = (!power?.combat?.isSingleTarget && mod.singleTargetNote) ? (" (" + mod.singleTargetNote + ")") : "";
      for (const dmgRoll of targetRolls) {
        if (bonusVal > 0 && !(mod.onlyIfNoMod && (dmgRoll.modAdd || 0) > 0)) {
          dmgRoll.extraBonus += bonusVal;
          dmgRoll.extraLabels.push("+" + bonusVal + " " + (mod.label || mod.sourceName) + targetNote);
        }
      }
    } else if (mod.kind === "maxDamageOnNat1Save" || mod.kind === "note") {
      const mTitle = mod.label || mod.sourceName;
      const mText = mod.text || "";
      if (!activeModifierNotes.some(x => x.title === mTitle && x.text === mText)) {
        activeModifierNotes.push({ title: mTitle, text: mText });
      }
    }
  }

  // Stamp per-roll minPerDie (Bogan Ch. 7 + Power Adept dieFloor) onto damage rolls
  for (const r of rolls) {
    if (r.kind !== "damage" || !(r.diceCount > 0 && r.dieSize > 0)) continue;
    let mpd = 0;
    if (hasBogan && SW5E_MIN_ROLL_THRESHOLD[r.dieSize]) mpd = Math.max(mpd, SW5E_MIN_ROLL_THRESHOLD[r.dieSize]);
    if (powerAdept && powerAdept.minDieValue > 0) mpd = Math.max(mpd, powerAdept.minDieValue);
    if (mpd > 0) r.minPerDie = mpd;
  }

  // Bogan Ch. 7 Minimum Roll Threshold calculation across all damage dice
  let boganMinPerDie = 0;
  let boganMinTotal = 0;
  let boganDetail = "";
  if (hasBogan) {
    const dmgRollsWithDice = rolls.filter(r => r.kind === "damage" && r.diceCount > 0 && SW5E_MIN_ROLL_THRESHOLD[r.dieSize]);
    if (dmgRollsWithDice.length === 1) {
      const r0 = dmgRollsWithDice[0];
      boganMinPerDie = SW5E_MIN_ROLL_THRESHOLD[r0.dieSize];
      boganMinTotal = boganMinPerDie * r0.diceCount + (r0.flat || 0) + (r0.extraBonus || 0);
      boganDetail = "Min " + boganMinPerDie + " per d" + r0.dieSize;
    } else if (dmgRollsWithDice.length > 1) {
      const parts = [];
      for (const r of dmgRollsWithDice) {
        const thr = SW5E_MIN_ROLL_THRESHOLD[r.dieSize];
        boganMinTotal += thr * r.diceCount + (r.flat || 0) + (r.extraBonus || 0);
        parts.push(thr + "/d" + r.dieSize);
      }
      boganMinPerDie = SW5E_MIN_ROLL_THRESHOLD[dmgRollsWithDice[0].dieSize];
      boganDetail = "Min " + [...new Set(parts)].join(", ");
    }
  }

  const manualDamageOverride = (powOv && typeof powOv.damageOverride === "string" && powOv.damageOverride.trim()) ? powOv.damageOverride.trim() : "";
  const manualNote = (powOv && typeof powOv.note === "string" && powOv.note.trim()) ? powOv.note.trim() : "";
  if (manualNote) activeModifierNotes.push({ title: "Manual Override", text: manualNote });
  // Pass 8.D2 headless DPR passthroughs (null-safe): weapon_attack delivery, projectileCount, targetMultiplier, sustainedAutoHit, alsoAppliesToPowers
  const deliveryKind = String(combat.delivery || "");
  const isWeaponAttackPower = deliveryKind === "weapon_attack";
  const weaponAttackMode = isWeaponAttackPower ? String(combat.attackMode || "") : "";
  const rawProjectileCount = power?.projectileCount !== undefined ? power.projectileCount : combat.projectileCount;
  let projectileCount = null;
  if (Number.isFinite(Number(rawProjectileCount)) && Number(rawProjectileCount) > 0) {
    projectileCount = Math.max(1, Math.floor(Number(rawProjectileCount)));
  } else if (rawProjectileCount && typeof rawProjectileCount === "object") {
    let count = Number.isFinite(Number(rawProjectileCount.base)) ? Number(rawProjectileCount.base) : 1;
    if (Array.isArray(rawProjectileCount.cantripTiers) && rawProjectileCount.cantripTiers.length) {
      for (const tier of rawProjectileCount.cantripTiers) {
        if (Array.isArray(tier) && tier.length >= 2 && charLvl >= Number(tier[0])) {
          count = Number(tier[1]);
        }
      }
    }
    if (Number.isFinite(Number(rawProjectileCount.upcastPerSlot)) && lvl > (power.level || 0)) {
      count += (lvl - (power.level || 0)) * Number(rawProjectileCount.upcastPerSlot);
    }
    projectileCount = Math.max(1, Math.floor(count));
  }
  const rawTargetMult = power?.targetMultiplier !== undefined ? power.targetMultiplier : combat.targetMultiplier;
  const targetMultiplier = Number.isFinite(Number(rawTargetMult)) && Number(rawTargetMult) > 0 ? Number(rawTargetMult) : null;
  const rawSustained = power?.sustainedAutoHit !== undefined ? power.sustainedAutoHit : combat.sustainedAutoHit;
  const sustainedAutoHit = (rawSustained && typeof rawSustained === "object") ? { ...rawSustained } : null;
  const cEffPow = (typeof resolveCombatEffects === "function" && profile) ? resolveCombatEffects(profile, session) : null;
  const rollDmgTypes = new Set(rolls.filter(r => r.kind === "damage" && r.damageType).map(r => String(r.damageType).toLowerCase()));
  const powerAttackDamageMods = (cEffPow?.attackDamageMods || []).filter(am => {
    if (!am.alsoAppliesToPowers) return false;
    if (am.powerType && power?.type && String(am.powerType).toLowerCase() !== String(power.type).toLowerCase()) return false;
    const amDmgType = am.damageType ? String(am.damageType).trim().toLowerCase() : "";
    const isRiderDiceMod = Boolean(am.extraDice || am.extraWeaponDice);
    if (amDmgType === "weapon" || (amDmgType && isRiderDiceMod)) {
      if (rollDmgTypes.size === 0 && !am.castingScope) return false;
    } else if (amDmgType && !rollDmgTypes.has(amDmgType)) {
      return false;
    }
    const resistTypesRaw = am.ignoresResistance ?? am.bypassResistance;
    if (resistTypesRaw && !am.damageType && !am.castingScope) {
      const resistTypes = (Array.isArray(resistTypesRaw) ? resistTypesRaw : [resistTypesRaw]).filter(Boolean);
      if (resistTypes.length && !resistTypes.some(dt => rollDmgTypes.has(String(dt).toLowerCase()))) return false;
    }
    if (Number.isFinite(Number(am.minPowerLevel)) && lvl < Number(am.minPowerLevel)) return false;
    if (am.castingScope && !matchesCastingScope(am.castingScope, power, rolls, lvl)) return false;
    return true;
  });
  const hasPowerAttackRoll = combat.delivery === "attack" || (combat.delivery === "save" && combat.hasAttack);
  let attackBonusDice = [], attackBreakdown = [], toHit = null, toHitDisplay = "";
  if (hasPowerAttackRoll) {
    toHit = Number.isFinite(Number(pNums.attack)) ? Number(pNums.attack) : 0;
    if (powOv && powOv.toHitOverride != null && Number.isFinite(Number(powOv.toHitOverride))) {
      attackBreakdown = [{ label: "Manual Override", value: toHit }];
    } else {
      const abName = pNums.ability || "Wisdom", abMod = modifier(scores?.[abName] ?? 10), profVal = Number(profile?.proficiency) || 0;
      attackBreakdown = [{ label: String(abName).slice(0, 3).toUpperCase(), value: abMod }, ...(profVal ? [{ label: "Prof", value: profVal }] : [])];
      const rem = toHit - abMod - profVal;
      if (rem) attackBreakdown.push({ label: (powOv && Number(powOv.toHitBonus) === rem) ? "Manual" : "Bonus", value: rem });
    }
    const fmtTok = v => (typeof v === "string" && v.includes("{") && typeof interpolateRuleTokens === "function") ? interpolateRuleTokens(v, profile, session) : String(v || "").trim();
    const headDice = [], atkNotes = [];
    for (const am of powerAttackDamageMods) {
      if (!am.attackBonusDie) continue;
      const pDie = typeof parseHeadlineAttackBonusDieMod === "function" ? parseHeadlineAttackBonusDieMod(am, fmtTok) : null;
      if (pDie) headDice.push(pDie);
      else { const abd = fmtTok(am.attackBonusDie); if (abd) atkNotes.push(`${am.label || am.sourceName}: ${("+-\u2212".includes(abd[0]) ? abd : "+" + abd)} to attack rolls`); }
    }
    attackBonusDice = typeof applyHeadlineAttackBonusDice === "function" ? applyHeadlineAttackBonusDice(headDice, attackBreakdown) : headDice;
    toHitDisplay = typeof formatToHitDisplay === "function" ? formatToHitDisplay(toHit, attackBonusDice) : signed(toHit);
    if (attackBonusDice.length && combat.attackMode && combat.attackKind) {
      const lbl = combat.attackMode[0].toUpperCase() + combat.attackMode.slice(1) + " " + (combat.attackKind === "tech" ? "Tech" : "Force") + " Attack ";
      if (combat.delivery === "attack") delivery = lbl + toHitDisplay;
      else if (combat.delivery === "save" && combat.hasAttack) deliverySub = deliverySub.replace(lbl + signed(toHit), lbl + toHitDisplay);
    }
    if (atkNotes.length) deliverySub = [deliverySub, ...atkNotes].filter(Boolean).join(" · ");
  }

  // Back-compat convenience fields for primary roll
  const primary = rolls[0] || null;
  return {
    deliveryKind,
    toHit,
    attackBonusDice,
    toHitDisplay,
    attackBreakdown,
    isWeaponAttackPower,
    weaponAttackMode,
    projectileCount,
    targetMultiplier,
    sustainedAutoHit,
    powerAttackDamageMods,
    hasManualOverride,
    manualDamageOverride,
    manualNote,
    pNums,
    delivery,
    deliveryLabel,
    deliverySub,
    rolls,
    diceCount: primary?.diceCount || 0,
    baseDiceCount: primary?.baseDiceCount || 0,
    dieSize: primary?.dieSize || 0,
    dmgType: primary?.damageType || "",
    isHealing: primary?.kind === "healing",
    flatMod: (primary?.flat || 0) + (primary?.modAdd || 0) + (primary?.extraBonus || 0),
    flatLabel: primary?.modLabel || "",
    hasScaling,
    hasBogan,
    boganMinPerDie,
    boganMinTotal,
    boganDetail,
    hasAshla,
    powerSurge,
    powerAdept,
    maxHealingDice,
    activeModifierNotes
  };
}

// Keep alias for any external caller
const parsePowerCombatStats = resolvePowerCombatStats;

function relevantCastingNotes(profile, session, power, stats, castLevel = null) {
  if (typeof resolveContextualNotes !== "function") return stats?.activeModifierNotes || [];
  const all = resolveContextualNotes(profile, session, "casting") || [];
  const rolls = stats?.rolls || [];
  const lvl = Number.isFinite(castLevel) ? castLevel : (power.level || 0);
  const fecPillKeys = new Set(
    (typeof applicableForceEmpoweredOptions === "function" ? applicableForceEmpoweredOptions(profile, session, power) : [])
      .map(o => normalizeName(o.name))
      .filter(Boolean)
  );
  const out = [...(stats?.activeModifierNotes || [])];
  const seen = new Set(out.map(x => normalizeName(x.title)));
  for (const n of all) {
    if (n.castingScope?.signatureOnly && !(session?.signaturePower && normalizeName(session.signaturePower) === normalizeName(power.name))) continue;
    if (!matchesCastingScope(n.castingScope, power, rolls, lvl)) continue;
    const key = normalizeName(n.title);
    if (fecPillKeys.has(key)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(n);
  }
  return out;
}

function renderCastChooser() {
  const adapter = resolveCastActorAdapter(castDraft?.actorAdapter || castDraft?.companionActor);
  const resolvedActor = adapter.getActor();
  if (!resolvedActor || !resolvedActor.profile) return;
  const {profile, session} = resolvedActor;
  const title = getElementById("castTitle");
  const body = getElementById("castBody");
  const back = getElementById("castBack");
  const {kind, powerType = "", role, powerName, stage} = castDraft;
  const dialogEl = getElementById("castDialog");
  if (dialogEl) dialogEl.dataset.stage = stage;
  back.hidden = stage === "roles" || (stage === "options" && !role);
  const timingShort = { Action: "Action", BonusAction: "Bonus Action", Reaction: "Reaction", Special: "Special" }[kind] || "";
  const rolesHeading = powerType
    ? ("Cast a " + powerType + " Power" + (timingShort ? " · " + timingShort : ""))
    : (powerCastContexts[kind] || "Cast a power");
  title.textContent = stage === "options" ? powerName :
    stage === "list" ? role : rolesHeading;
  body.replaceChildren();

  const records = filteredCastPowers(profile, kind, session, powerType);
  const renderCastPoolStatus = () => {
    const cStats = typeof castingStats === "function" ? castingStats(profile, session) : null;
    if (!cStats) return;
    const showForce = (!powerType || powerType === "Force") && cStats.hasForce;
    const showTech = (!powerType || powerType === "Tech") && cStats.hasTech;
    const concs = typeof activeConcentrations === "function" ? activeConcentrations(session) : [];
    if (!showForce && !showTech && !concs.length) return;
    const strip = appendText(body, "div", "");
    strip.className = "castStatusStrip";
    const pAtkDice = resolveActivePowerAttackBonusDice(profile, session).dice;
    const fmtPowHit = val => (typeof formatToHitDisplay === "function" && pAtkDice.length)
      ? formatToHitDisplay(val, pAtkDice)
      : signed(val);
    if (showForce) {
      const focusRes = (cStats.forceUsesFocusPoints && typeof characterResources === "function")
        ? characterResources(profile, session).find(r => r.id === "focus")
        : null;
      const fHit = fmtPowHit(cStats.forceAttack) + " to hit";
      const fBits = cStats.forceUsesFocusPoints && focusRes
        ? [focusRes.value + "/" + focusRes.max + " Focus Points", "DC " + cStats.forceDC, fHit]
        : cStats.forceMax > 0
          ? [cStats.forceRemaining + "/" + cStats.forceMax + " Force Points" + (cStats.tempForce ? " (+" + cStats.tempForce + " temp)" : ""), "DC " + cStats.forceDC, fHit]
          : ["Innate Forcecasting", "DC " + cStats.forceDC, fHit];
      const badge = appendText(strip, "span", fBits.join(" · "));
      badge.className = "sbCastPoolBadge is-force";
    }
    if (showTech) {
      const tHit = fmtPowHit(cStats.techAttack) + " to hit";
      const tBits = cStats.techMax > 0
        ? [cStats.techRemaining + "/" + cStats.techMax + " Tech Points" + (cStats.tempTech ? " (+" + cStats.tempTech + " temp)" : ""), "DC " + cStats.techDC, tHit]
        : ["Innate Techcasting", "DC " + cStats.techDC, tHit];
      const badge = appendText(strip, "span", tBits.join(" · "));
      badge.className = "sbCastPoolBadge is-tech";
    }
    if (concs.length) {
      const concBar = appendText(strip, "div", "");
      concBar.className = "sbCastConcBar";
      appendText(concBar, "span", "Concentrating: " + concs.join(" & ")).className = "sbCastConcLabel";
      const endBtn = appendText(concBar, "button", "End");
      endBtn.type = "button";
      endBtn.className = "sbResetBtn";
      endBtn.addEventListener("click", () => {
        if (adapter.onEndConcentration) {
          adapter.onEndConcentration();
        } else if (adapter.update) {
          let _onEndSummary = "";
          adapter.update("Ended concentration", (next, prof) => {
            const res = endConcentration(next, "", { reason: "end", profile: prof || adapter.profile || null });
            const sums = (res?.onEndResults || []).map(r => r.summary).filter(Boolean);
            if (sums.length) _onEndSummary = sums.join(" · ");
          });
          if (_onEndSummary && typeof notice !== "undefined") {
            notice = "Ended concentration — " + _onEndSummary;
            if (typeof renderFeedback === "function") renderFeedback();
          }
        }
        renderCastChooser();
      });
    }
  };

  const renderGmLeveledCastAdvisory = (container = body) => {
    const econ = typeof adapter.getTurnEconomy === "function" ? adapter.getTurnEconomy() : null;
    if (!econ || !econ.actionPowerRestrictedToAtWill) return null;
    const pill = appendText(
      container,
      "div",
      "Leveled power cast this turn — SW5e RAW limits further Action or Bonus Action casts to At-Will (non-blocking GM override)."
    );
    pill.id = "castLeveledTurnAdvisory";
    pill.className = "gmCastLeveledAdvisory castPreControl";
    pill.setAttribute("role", "status");
    pill.setAttribute("data-gm-leveled-cast-advisory", "true");
    return pill;
  };

  if (stage === "roles") {
    renderCastPoolStatus();
    renderGmLeveledCastAdvisory(body);
    const grid = appendText(body, "div", "");
    grid.className = "castRoleGrid";
    for (const r of [...POWER_ROLES, "All powers"]) {
      const count = records.filter(p => r === "All powers" || powerRolesOf(p).includes(r)).length;
      const btn = collectionButton(grid, "", r + " (" + count + ")", "castRole", r);
      if (powerRoleIcons[r]) appendText(btn, "span", powerRoleIcons[r]).setAttribute("aria-hidden", "true");
      appendText(btn, "span", r);
      appendText(btn, "small", String(count));
      btn.disabled = !count;
    }
    if (!records.length) appendText(body, "p", "No powers match this timing.").className = "muted";
  } else if (stage === "list") {
    renderCastPoolStatus();
    renderGmLeveledCastAdvisory(body);
    const list = appendText(body, "div", "");
    list.className = "castSpellList";
    const subset = records.filter(p => role === "All powers" || powerRolesOf(p).includes(role));
    const isSb = Boolean(typeof isStatblockProfile === "function" && isStatblockProfile(profile));
    const innateInfo = (isSb && typeof statblockInnateCastingUses === "function")
      ? statblockInnateCastingUses(profile, session)
      : null;
    const cStats = typeof castingStats === "function" ? castingStats(profile, session) : null;
    let currentLvl = -1;
    for (const p of subset) {
      if (p.level !== currentLvl) {
        currentLvl = p.level;
        const poolMaxForType = cStats ? (p.type === "Tech" ? cStats.techMax : cStats.forceMax) : 0;
        const lvlHead = currentLvl
          ? (poolMaxForType > 0 ? ("Level " + currentLvl + " (" + powerPointCost(currentLvl) + " points)") : ("Level " + currentLvl + " (Innate)"))
          : "At-will";
        appendText(list, "h3", lvlHead);
      }
      const row = collectionButton(list, "", p.name, "castChoose", p.name);
      row.className = "castSpellRow";
      row.replaceChildren();
      const nameSpan = appendText(row, "span", p.name);
      const schoolKey = typeof resolvePowerSchoolIconKey === "function" ? resolvePowerSchoolIconKey(p) : "";
      if (schoolKey && typeof prependUiIcon === "function") {
        prependUiIcon(nameSpan, schoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
      if (p.concentration) {
        const mark = appendText(row, "span", "C");
        mark.className = "spellProperty castMark";
        mark.title = "Concentration";
      }
      const pKey = normalizeName(p.name);
      const innateEntry = innateInfo?.byName?.get(pKey) || null;
      const isInnateAtWill = Boolean(innateInfo?.atWillSet?.has(pKey));
      const qTag = (kind === "BonusAction" && p.castingPeriod === "Action" && p.type === "Force") ? "Quickened (+2) · " : "";
      const innateTag = innateEntry
        ? (innateEntry.remaining + "/" + innateEntry.max + " innate" + (innateEntry.remaining <= 0 ? " · spent" : "") + " · ")
        : (isInnateAtWill ? "Innate · " : "");
      appendText(row, "small", qTag + innateTag + p.type);
    }
  } else {
    const power = knownPowerRecords(profile, "", session).find(p => normalizeName(p.name) === normalizeName(powerName)) || powerRule(powerName);
    if (!power) return;
    const casting = castingStats(profile, session);
    const metaEl = appendText(body, "p", "");
    metaEl.className = "muted castMetaLine";
    const selSchoolKey = typeof resolvePowerSchoolIconKey === "function" ? resolvePowerSchoolIconKey(power) : "";
    const renderCastMetaLine = (extDurInfo = null) => {
      const durText = extDurInfo?.extended
        ? (extDurInfo.duration + " (Extended)")
        : power.duration;
      const metaLine = [
        power.type + (power.alignment ? " · " + power.alignment : ""),
        power.castingPeriodText,
        power.range,
        (power.concentration ? "Concentration, " : "") + durText
      ].filter(Boolean).join(" · ");
      metaEl.replaceChildren(document.createTextNode(metaLine));
      if (selSchoolKey && typeof prependUiIcon === "function") {
        prependUiIcon(metaEl, selSchoolKey, { className: "swUiIcon--inline", hostClass: "has-ui-icon" });
      }
    };
    renderCastMetaLine(null);
    const controlsTop = appendText(body, "div", "");
    controlsTop.className = "castControlsTop";

    const isLongerCast = power.castingPeriod === "Minute" || power.castingPeriod === "Hour";
    if (isLongerCast) {
      appendText(body, "p", "Longer casting time (" + power.castingPeriodText + "): spend your action each turn and maintain Concentration while casting (if broken, the power fails without spending points).").className = "muted";
      if (!power.concentration) {
        const curConcsLong = activeConcentrations(session);
        if (curConcsLong.length) {
          appendText(body, "p", "Starting this casting ends Concentration on " + curConcsLong.join(" and ") + ".").className = "importWarning";
        }
      }
    }

    if (power.concentration) {
      const castEffDlg = typeof resolveCastingEffects === "function" ? resolveCastingEffects(profile, session) : null;
      const maxConc = castEffDlg?.maxConcurrentConcentration || 1;
      const curConcs = activeConcentrations(session);
      if (curConcs.length && !curConcs.some(n => normalizeName(n) === normalizeName(power.name))) {
        if (maxConc >= 2 && curConcs.length < maxConc) {
          const dualSrc = castEffDlg?.dualConcentrationSource || "Dual Concentration";
          const dualNote = castEffDlg?.dualConcentrationNote || "Maintain concentration on both powers simultaneously (spend your Action each round; end-of-turn Constitution saving throw DC 10 + complete rounds; damage Constitution saving throw DC max(10 + combined levels, half damage)).";
          appendText(body, "p", dualSrc + ": you will concentrate on " + curConcs[0] + " and " + power.name + " simultaneously. " + dualNote).className = "muted";
        } else {
          appendText(body, "p", "Casting this ends Concentration on " + curConcs.join(" and ") + ".").className = "importWarning";
        }
      }
    }

    let trackCheckbox = null;
    let selectedChoice = "";
    const selectedChoices = new Set();
    const choiceCfg = power.effects?.choiceKind ? powerChoiceConfig(power.effects.choiceKind, profile, session) : null;
    const castButtons = [];

    if (power.ongoing) {
      const wrap = appendText(body, "label", "");
      wrap.className = "row";
      trackCheckbox = document.createElement("input");
      trackCheckbox.type = "checkbox";
      trackCheckbox.id = "castTrackEffect";
      const isDebuff = Boolean(power.effects?.targetDebuff);
      trackCheckbox.checked = !isDebuff;
      wrap.append(trackCheckbox, document.createTextNode(isDebuff ? " Apply debuff to MY sheet (normally targets a foe)" : " Add to Active Effects"));
      body.append(wrap);
    }

    const disabledHint = appendText(body, "small", "");
    disabledHint.className = "castDisabledHint";
    disabledHint.hidden = true;

    const gmSlotNotice = appendText(controlsTop, "div", "");
    gmSlotNotice.id = "castGmSlotNotice";
    gmSlotNotice.className = "gmCastSlotNotice castPreControl";
    gmSlotNotice.setAttribute("role", "status");
    gmSlotNotice.hidden = true;

    renderGmLeveledCastAdvisory(controlsTop);

    const gmCounterCastHost = appendText(controlsTop, "div", "");
    gmCounterCastHost.id = "castGmCounterCastHost";
    gmCounterCastHost.className = "castPreControl";
    const skippedCounterCastIds = new Set();

    // Contextual Force-Empowered Casting options (only owned & applicable to THIS power)
    const fecOptions = applicableForceEmpoweredOptions(profile, session, power);
    const selectedFec = new Set();
    const bonusCastOpt = kind === "BonusAction" && power.castingPeriod === "Action"
      ? fecOptions.find(o => o.spec.enablesBonusActionCast)
      : null;
    if (bonusCastOpt) selectedFec.add(bonusCastOpt.name);
    const extraFecCostForLevel = lvl => {
      let total = 0;
      for (const opt of fecOptions) {
        if (selectedFec.has(opt.name)) total += opt.spec.cost(lvl);
      }
      return total;
    };

    const selectedExtendedFec = () => fecOptions.find(o => selectedFec.has(o.name) && o.spec?.doublesDuration) || null;
    let currentFecPreviewLevel = power.level || 0;
    let renderFecPills = null;
    const fecCap = splashFecCapStats(profile, session);
    if (fecOptions.length) {
      const fecWrap = appendText(body, "div", ""); fecWrap.className = "castPreControl";
      fecWrap.style.marginTop = "10px";
      const fecCapLabel = fecCap.active ? (" · " + fecCap.remaining + "/" + fecCap.max + " Force points left") : "";
      appendText(fecWrap, "small", "Force-Empowered Casting (optional" + fecCapLabel + ")").className = "muted";
      const fecPills = appendText(fecWrap, "div", "");
      fecPills.className = "row wrap";
      fecPills.style.marginTop = "6px";
      renderFecPills = (previewLevel = currentFecPreviewLevel) => {
        if (Number.isFinite(Number(previewLevel))) currentFecPreviewLevel = Number(previewLevel);
        fecPills.replaceChildren();
        for (const opt of fecOptions) {
          const costLbl = formatFecOptionCostLabel(opt, currentFecPreviewLevel);
          const pill = appendText(fecPills, "button", opt.name + " (" + costLbl + ")");
          pill.type = "button";
          pill.className = "swPropChip";
          pill.dataset.fecOption = opt.name;
          pill.setAttribute("aria-pressed", String(selectedFec.has(opt.name)));
          pill.addEventListener("click", () => {
            if (selectedFec.has(opt.name)) {
              selectedFec.delete(opt.name);
            } else {
              // SW5e rule: only 1 Force-Empowered Casting per cast, except stackable options (e.g. Improved Power)
              if (!opt.spec.stackable) {
                for (const existingName of [...selectedFec]) {
                  const exOpt = fecOptions.find(o => o.name === existingName);
                  if (!exOpt?.spec?.stackable) selectedFec.delete(existingName);
                }
              }
              selectedFec.add(opt.name);
            }
            const extOpt = selectedExtendedFec();
            renderCastMetaLine(extOpt ? resolveExtendedPowerDuration(power, extOpt.spec?.maxDurationHours || 24) : null);
            renderFecPills(currentFecPreviewLevel);
            syncCastDisabled();
            if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
            if (typeof renderCastCounterStrip === "function") renderCastCounterStrip(activeGmPreviewLevel);
          });
        }
      };
      renderFecPills(currentFecPreviewLevel);
    }

    const baseStats = resolvePowerCombatStats(power, power.level || 0, casting, profile, session);
    const hasAshla = Boolean(baseStats.hasAshla);
    let ashlaTarget = "self";
    let usePowerSurge = false;

    // Contextual on-cast resource-spending modifiers (pure onPowerCast actionGrants routed from Free Action)
    const onCastMods = applicableOnCastModifiers(profile, session, power, baseStats, power.level || 0);
    const selectedOnCastModIds = new Set();
    const getSelectedOnCastMods = () => onCastMods.filter(m => selectedOnCastModIds.has(m.id));
    const extraOnCastPointCostForLevel = lvl => getSelectedOnCastMods().reduce((sum, m) => sum + resolveOnCastModifierFpCost(m, lvl), 0);
    let currentOnCastPreviewLevel = power.level || 0;
    let renderOnCastModPills = null;
    if (onCastMods.length) {
      const ocmWrap = appendText(body, "div", "");
      ocmWrap.id = "castOnCastModsWrap";
      ocmWrap.className = "castPreControl";
      ocmWrap.style.marginTop = "10px";
      appendText(ocmWrap, "small", "On-cast modifiers (optional)").className = "muted";
      const ocmPills = appendText(ocmWrap, "div", "");
      ocmPills.className = "row wrap";
      ocmPills.style.marginTop = "6px";
      renderOnCastModPills = (previewLevel = currentOnCastPreviewLevel) => {
        if (Number.isFinite(Number(previewLevel))) currentOnCastPreviewLevel = Number(previewLevel);
        ocmPills.replaceChildren();
        const bypassOnCastRes = _powerHasRestrictionBypass(session, power, "resources");
        for (const mod of onCastMods) {
          let useTag = "";
          if (mod.resourceId && typeof mod.max === "number" && mod.max > 0) {
            useTag = mod.remaining + "/" + mod.max + " left";
          } else if (mod.pointPool) {
            const ptCost = resolveOnCastModifierFpCost(mod, currentOnCastPreviewLevel);
            const ptLbl = String(mod.pointPool).toLowerCase() === "tech" ? "TP" : "FP";
            useTag = "+" + ptCost + " " + ptLbl;
          }
          const metaParts = [useTag, mod.shortEffect].filter(Boolean).join(" · ");
          const pill = appendText(ocmPills, "button", mod.name + (metaParts ? (" (" + metaParts + ")") : ""));
          pill.type = "button";
          pill.className = "swPropChip";
          pill.dataset.onCastMod = mod.id;
          pill.dataset.onCastModName = mod.name;
          const isDisabled = Boolean(mod.exhausted && !bypassOnCastRes);
          if (isDisabled) {
            selectedOnCastModIds.delete(mod.id);
            pill.disabled = true;
            pill.title = mod.disabledReason || "No uses remaining";
          } else {
            pill.disabled = false;
            pill.removeAttribute("title");
          }
          pill.setAttribute("aria-pressed", String(selectedOnCastModIds.has(mod.id)));
          pill.addEventListener("click", () => {
            if (pill.disabled) return;
            if (selectedOnCastModIds.has(mod.id)) selectedOnCastModIds.delete(mod.id);
            else selectedOnCastModIds.add(mod.id);
            renderOnCastModPills(currentOnCastPreviewLevel);
            syncOnCastPreview();
            syncCastDisabled();
            if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
            if (typeof renderCastCounterStrip === "function") renderCastCounterStrip(activeGmPreviewLevel);
          });
        }
      };
      renderOnCastModPills(currentOnCastPreviewLevel);
    }

    const combatStrip = document.createElement("div");
    combatStrip.className = "castCombatStrip";
    controlsTop.prepend(combatStrip);

    const _populateCombatStrip = (container, stats, withSurge, isResolved = false, activeOnCastMods = []) => {
      container.replaceChildren();
      const hasAny = Boolean(stats.delivery || stats.rolls.length || stats.manualDamageOverride || stats.hasBogan || stats.powerAdept || stats.maxHealingDice);
      container.hidden = !hasAny;
      if (!hasAny) return;
      if (stats.delivery) {
        const c = appendText(container, "div", "");
        c.className = "castCombatCell";
        appendText(c, "span", stats.deliveryLabel || "Delivery").className = "castCombatLabel";
        appendText(c, "span", stats.delivery).className = "castCombatVal";
        if (stats.deliverySub) appendText(c, "span", stats.deliverySub).className = "castCombatSub";
        const atkDiceRows = Array.isArray(stats.attackBreakdown) ? stats.attackBreakdown.filter(b => b && (b.die || b.dice)) : [];
        if (atkDiceRows.length) {
          const diceSub = appendText(c, "span", "");
          diceSub.className = "castCombatSub castCombatBonusDice";
          diceSub.append(document.createTextNode("Includes "));
          atkDiceRows.forEach((b, idx) => {
            if (idx > 0) diceSub.append(document.createTextNode(" · "));
            const rawD = String(b.die || b.dice).trim().replace(/^[+\u2212-]/, "");
            const sgn = (b.sign === "-" || b.sign === "\u2212") ? "\u2212" : "+";
            diceSub.append(document.createTextNode(sgn + rawD + " ("));
            if (b.source && typeof createRuleLink === "function") {
              diceSub.append(createRuleLink(b.label || b.source.name || "Effect", b.source, { profile, session }));
            } else {
              diceSub.append(document.createTextNode(b.label || "Effect"));
            }
            diceSub.append(document.createTextNode(")"));
          });
        }
      }
      const surgeBonus = (withSurge && stats.powerSurge) ? stats.powerSurge.bonus : 0;
      const onCastBonusMods = Array.isArray(activeOnCastMods) ? activeOnCastMods.filter(m => m?.castModifier?.kind === "bonusDamage") : [];
      const onCastHealMods = onCastBonusMods.filter(m => m?.castModifier?.includeHealing);
      const onCastBonusDmg = onCastBonusMods.reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, profile, session), 0);
      const onCastBonusHeal = onCastHealMods.reduce((sum, m) => sum + resolveOnCastModifierBonusDamage(m, profile, session), 0);
      const maximizeMod = Array.isArray(activeOnCastMods) ? (activeOnCastMods.find(m => m?.castModifier?.kind === "maximizeDamage") || null) : null;
      const rollDisplay = stats.manualDamageOverride
        ? String(stats.manualDamageOverride)
        : formatPowerRollsNotation(stats.rolls, surgeBonus + onCastBonusDmg, onCastBonusHeal);
      if (rollDisplay || stats.manualDamageOverride) {
        const c = appendText(container, "div", "");
        c.className = "castCombatCell";
        const firstActiveRoll = stats.rolls.find(r => r && (r.diceCount > 0 || (r.flat || 0) !== 0 || (r.modAdd || 0) !== 0 || !(r.dieSize > 0))) || stats.rolls[0];
        const firstKind = firstActiveRoll?.kind || "damage";
        const lbl = firstKind === "healing" ? (isResolved ? "Healing roll" : "Healing")
          : firstKind === "tempHP" ? "Temporary HP"
          : firstKind === "reduction" ? "Damage reduction"
          : firstKind === "hpPool" ? "HP pool"
          : firstKind === "penalty" ? "Penalty"
          : firstKind === "bonus" ? "Bonus"
          : firstKind === "maxHP" ? "Max & current HP"
          : (isResolved ? "Damage roll" : "Damage");
        appendText(c, "span", lbl).className = "castCombatLabel";
        appendText(c, "span", rollDisplay).className = "castCombatVal";
        const rawSubParts = stats.manualDamageOverride ? ["Manual override"] : [];
        for (const r of stats.rolls) {
          if (r.label && (r.diceCount > 0 || r.modAdd !== 0 || r.flat > 0)) {
            const lblTxt = typeof interpolateRuleTokens === "function"
              ? interpolateRuleTokens(String(r.label), profile, session, { power, alignment: power.alignment || "" })
              : String(r.label);
            if (lblTxt.trim()) rawSubParts.push(lblTxt.trim());
          }
          for (const ex of (r.extraLabels || [])) rawSubParts.push(ex);
        }
        if (withSurge && stats.powerSurge) {
          rawSubParts.push(isResolved
            ? ("Power Surge applied (" + stats.powerSurge.left + "/" + stats.powerSurge.max + " left)")
            : ("Includes +" + stats.powerSurge.bonus + " Power Surge"));
        }
        if (!isResolved && stats.hasScaling && stats.diceCount === stats.baseDiceCount && stats.dieSize === (stats.rolls[0]?.baseDieSize || stats.dieSize)) rawSubParts.push("Scales with cast level");
        const activeOnCastBonus = firstKind === "healing" ? onCastBonusHeal : onCastBonusDmg;
        const activeOnCastBonusMods = firstKind === "healing" ? onCastHealMods : onCastBonusMods;
        if (activeOnCastBonus > 0) {
          rawSubParts.push("+" + activeOnCastBonus + " (" + activeOnCastBonusMods.map(m => m.name).join(", ") + ")");
        }
        if (maximizeMod && stats.rolls.length && (firstKind === "damage" || (firstKind === "healing" && maximizeMod.castModifier?.includeHealing))) {
          const maxExtra = firstKind === "healing" ? onCastBonusHeal : (surgeBonus + onCastBonusDmg);
          const maxTotal = stats.rolls.reduce((sum, r) => {
            const okKind = r.kind === "damage" || (r.kind === "healing" && maximizeMod.castModifier?.includeHealing);
            if (!okKind) return sum;
            return sum + (r.diceCount || 0) * (r.dieSize || 0) + (r.flat || 0) + (r.modAdd || 0) + (r.extraBonus || 0);
          }, 0) + maxExtra;
          if (maxTotal > 0) rawSubParts.push(maximizeMod.name + ": " + maxTotal + " (max dice)");
        }
        if (stats.maxHealingDice && firstKind === "healing" && stats.rolls[0].diceCount > 0) {
          const r0 = stats.rolls[0];
          const maxTotal = r0.diceCount * r0.dieSize + (r0.flat || 0) + (r0.modAdd || 0) + (r0.extraBonus || 0);
          rawSubParts.push("Supreme Healing: " + maxTotal + " HP (max dice)");
        }
        const subParts = dedupeCastCombatSubParts(rawSubParts);
        if (subParts.length) appendText(c, "span", subParts.join(" · ")).className = "castCombatSub";
      }
      if (stats.hasBogan) {
        const c = appendText(container, "div", "");
        c.className = "castCombatCell";
        appendText(c, "span", "Force Affinity: Bogan").className = "castCombatLabel";
        if (stats.boganMinPerDie) {
          const totalMin = stats.boganMinTotal + ((withSurge && stats.powerSurge) ? stats.powerSurge.bonus : 0);
          appendText(c, "span", stats.boganDetail || ("Min " + stats.boganMinPerDie + " per d" + stats.dieSize)).className = "castCombatVal";
          appendText(c, "span", "Minimum " + totalMin + " total (Ch. 7 threshold)").className = "castCombatSub";
        } else {
          appendText(c, "span", "Min roll threshold").className = "castCombatVal";
          appendText(c, "span", "2 (d4/d6) · 3 (d8) · 4 (d10) · 5 (d12)").className = "castCombatSub";
        }
      }
      if (stats.powerAdept) {
        const c = appendText(container, "div", "");
        c.className = "castCombatCell";
        appendText(c, "span", stats.powerAdept.label).className = "castCombatLabel";
        appendText(c, "span", "Treat 1s as " + stats.powerAdept.minDieValue + "s").className = "castCombatVal";
        if (stats.powerAdept.ignoreResistance) appendText(c, "span", "Ignores resistance").className = "castCombatSub";
      }
    };
    const renderCombatStrip = (stats, withSurge) => _populateCombatStrip(combatStrip, stats, withSurge, false, getSelectedOnCastMods());
    const syncOnCastPreview = (previewLevel = currentOnCastPreviewLevel) => {
      const selMods = getSelectedOnCastMods();
      const baseLvl = Number.isFinite(Number(previewLevel)) ? Number(previewLevel) : (power.level || 0);
      const effLvl = resolveOnCastEffectiveLevel(baseLvl, selMods, power, casting);
      const previewStats = effLvl !== (power.level || 0)
        ? resolvePowerCombatStats(power, effLvl, casting, profile, session)
        : baseStats;
      renderCombatStrip(previewStats, usePowerSurge);
    };
    renderCombatStrip(baseStats, false);

    let gmTargetCtrl = null;
    let activeGmPreviewLevel = power.level || 0;
    const syncCastButtonLevelHighlight = (lvl) => {
      activeGmPreviewLevel = lvl;
      for (const entry of castButtons) {
        if (!entry || !entry.btn || !entry.opt) continue;
        const isMatch = entry.opt.level === lvl && !entry.opt.disabled && castButtons.length > 1;
        entry.btn.classList.toggle("is-guided-selected", isMatch);
      }
    };
    const showCounteredCast = (ccRes) => {
      for (const el of body.querySelectorAll(".castPreControl")) el.hidden = true;
      controlsTop.replaceChildren();
      const banner = appendText(controlsTop, "div", "");
      banner.className = "castResolvedBanner";
      banner.setAttribute("data-gm-counter-cast-aborted", "true");
      const ptsUnit = ccRes.powerType === "Tech" ? "TP" : "FP";
      const head = appendText(banner, "div", "");
      head.className = "castResolvedHead";
      appendText(head, "span", "Countered: " + (ccRes.casterPowerName || power.name) + " (Aborted)").className = "castResolvedTitle";
      appendText(head, "span", ccRes.interrupterName + " · " + ccRes.counterPowerName + " (−" + ccRes.counterCost + " " + ptsUnit + ", Reaction)").className = "castResolvedPool";
      appendText(
        banner,
        "small",
        ccRes.casterName + " spent " + ccRes.casterCost + " " + ptsUnit + " and turn slot; power damage and effects were aborted."
      ).className = "muted";
      const actRow = appendText(banner, "div", "");
      actRow.className = "castResolvedActions";
      if (adapter.undo) {
        const undoBtn = appendText(actRow, "button", "Undo");
        undoBtn.type = "button";
        undoBtn.setAttribute("data-gm-counter-cast-undo", "true");
        undoBtn.addEventListener("click", () => {
          adapter.undo();
          if (adapter.onAfterUndo) adapter.onAfterUndo();
          renderCastChooser();
        });
      }
      const againBtn = appendText(actRow, "button", "Cast again");
      againBtn.type = "button";
      againBtn.addEventListener("click", () => renderCastChooser());
      const doneBtn = appendText(actRow, "button", "Done");
      doneBtn.type = "button";
      doneBtn.className = "primaryBtn";
      doneBtn.addEventListener("click", () => getElementById("castDialog")?.close());
    };

    const renderCastCounterStrip = (lvl = activeGmPreviewLevel) => {
      gmCounterCastHost.replaceChildren();
      if (!adapter.combatantId || typeof renderGmCounterCastInterruptStrip !== "function") {
        gmCounterCastHost.hidden = true;
        return;
      }
      const enc = (adapter.encounterId && typeof getGmEncounterById === "function")
        ? getGmEncounterById(adapter.encounterId)
        : (typeof getActiveGmEncounter === "function" ? getActiveGmEncounter() : null);
      if (!enc) {
        gmCounterCastHost.hidden = true;
        return;
      }
      const hasQuickenedBonusNow = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
      const effectivePeriodNow = (hasQuickenedBonusNow && power.castingPeriod === "Action")
        ? "BonusAction"
        : String(power.castingPeriod || "");
      const stripEl = renderGmCounterCastInterruptStrip(enc, adapter.combatantId, {
        name: power.name,
        powerType: power.type,
        castLevel: Number(lvl) || 0,
        castingPeriod: effectivePeriodNow
      }, {
        skippedIds: skippedCounterCastIds,
        onCountered(res) {
          if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          showCounteredCast(res);
          if (typeof _syncHostTopBarAndFeedback === "function") {
            _syncHostTopBarAndFeedback(res.interrupterName + " countered " + res.casterPowerName + " with " + res.counterPowerName + ".");
          }
        },
        onSkip(intr) {
          skippedCounterCastIds.add(intr.combatantId);
          renderCastCounterStrip(activeGmPreviewLevel);
        }
      });
      if (stripEl) {
        gmCounterCastHost.appendChild(stripEl);
        gmCounterCastHost.hidden = false;
      } else {
        gmCounterCastHost.hidden = true;
      }
    };

    renderCastCounterStrip(activeGmPreviewLevel);

    if (adapter.combatantId && typeof createGmCastTargetController === "function") {
      gmTargetCtrl = createGmCastTargetController({
        adapter,
        power,
        stats: baseStats,
        castLevel: power.level || 0,
        casting,
        onCastLevelChange(nextLvl) {
          if (nextLvl === activeGmPreviewLevel) return;
          syncCastButtonLevelHighlight(nextLvl);
          if (typeof renderFecPills === "function") renderFecPills(nextLvl);
          renderCastCounterStrip(nextLvl);
          if (typeof resolvePowerCombatStats === "function") {
            const upStats = resolvePowerCombatStats(power, nextLvl, casting, profile, session);
            if (upStats) renderCombatStrip(upStats, usePowerSurge);
          }
        }
      });
      if (gmTargetCtrl && gmTargetCtrl.el) {
        controlsTop.appendChild(gmTargetCtrl.el);
      }
    }
    if (!adapter.isCustom && typeof openElementOverrideDialog === "function") {
      const ovBar = appendText(body, "div", "");
      ovBar.className = "row wrap";
      ovBar.style.marginTop = "6px";
      const ovBtn = appendText(ovBar, "button", baseStats.hasManualOverride ? "Override *" : "Override");
      ovBtn.type = "button";
      ovBtn.className = "swPropChip" + (baseStats.hasManualOverride ? " is-adjusted" : "");
      ovBtn.addEventListener("click", ev => {
        openElementOverrideDialog("power", power.name, power.name, ev.currentTarget, { onSave: () => renderCastChooser() });
      });
      const powOvObj = typeof getElementOverride === "function" ? getElementOverride(session, "power", power.name, power.name) : null;
      const powBypassSum = powOvObj && typeof formatElementRestrictionBypassSummary === "function"
        ? formatElementRestrictionBypassSummary(powOvObj)
        : "";
      if (powBypassSum) {
        const bpBadge = appendText(ovBar, "span", powBypassSum + " *");
        bpBadge.className = "actionCostPill is-adjusted";
        bpBadge.dataset.castBypassBadge = "true";
      }
    }

    if (baseStats.powerSurge) {
      const ps = baseStats.powerSurge;
      const psWrap = appendText(body, "div", ""); psWrap.className = "castPreControl";
      psWrap.style.marginTop = "10px";
      appendText(psWrap, "small", "Way of Negation: Power Surge (once per turn)").className = "muted";
      const psRow = appendText(psWrap, "div", "");
      psRow.className = "row wrap";
      psRow.style.marginTop = "6px";
      const psBtn = appendText(psRow, "button", "Power Surge (+" + ps.bonus + " " + ps.damageType + " · " + ps.left + "/" + ps.max + " stored)");
      psBtn.type = "button";
      psBtn.className = "swPropChip";
      psBtn.disabled = ps.left <= 0;
      psBtn.setAttribute("aria-pressed", "false");
      if (ps.left <= 0) psBtn.title = "No Power Surges stored (gain surges by ending force powers or via Force Deflection / Force Shield)";
      psBtn.addEventListener("click", () => {
        usePowerSurge = !usePowerSurge;
        psBtn.setAttribute("aria-pressed", String(usePowerSurge));
        renderCombatStrip(baseStats, usePowerSurge);
      });
      if (ps.hasTutaminis) {
        appendText(psWrap, "small", "Tutaminis Mastery (L18): you can also spend 1 Power Surge to waive the Force Point cost of a Force-Empowered Casting option.").className = "muted";
      }
    }

    let selectedTargetScope = power.targetScope === "selfOrAllies"
      ? "self"
      : ((power.targetScope === "self" || power.targetScope === "allies" || power.targetScope === "selfAndAllies") ? power.targetScope : "");
    if (power.targetScope === "selfOrAllies" && !gmTargetCtrl) {
      const scopeWrap = appendText(body, "div", "");
      scopeWrap.className = "castPreControl";
      scopeWrap.style.marginTop = "10px";
      appendText(scopeWrap, "small", "Target scope").className = "muted";
      const sPills = appendText(scopeWrap, "div", "");
      sPills.id = "castTargetScopeGroup";
      sPills.className = "row wrap";
      sPills.setAttribute("role", "group");
      sPills.setAttribute("aria-label", "Target scope");
      sPills.style.marginTop = "6px";
      for (const [val, lbl] of [["self", "Self"], ["allies", "Allies"]]) {
        const b = appendText(sPills, "button", lbl);
        b.type = "button";
        b.className = "swPropChip";
        b.dataset.targetScope = val;
        b.setAttribute("aria-pressed", String(selectedTargetScope === val));
        b.addEventListener("click", () => {
          selectedTargetScope = val;
          for (const el of sPills.querySelectorAll("button")) el.setAttribute("aria-pressed", String(el === b));
        });
      }
    }

    if (hasAshla) {
      const ashlaWrap = appendText(body, "div", ""); ashlaWrap.className = "castPreControl";
      ashlaWrap.style.marginTop = "10px";
      appendText(ashlaWrap, "small", "Force Affinity: Ashla (+power level maximum & current HP for 1 minute)").className = "muted";
      const aPills = appendText(ashlaWrap, "div", "");
      aPills.className = "row wrap";
      aPills.style.marginTop = "6px";
      for (const [val, lbl] of [["self", "Apply to myself"], ["ally", "Apply to target (ally)"]]) {
        const b = appendText(aPills, "button", lbl);
        b.type = "button";
        b.className = "swPropChip";
        b.setAttribute("aria-pressed", String(ashlaTarget === val));
        b.addEventListener("click", () => {
          ashlaTarget = val;
          for (const el of aPills.querySelectorAll("button")) el.setAttribute("aria-pressed", String(el === b));
        });
      }
    }

    const renderedOnCastNorms = new Set(onCastMods.map(m => normalizeName(m.name)));
    const castMods = relevantCastingNotes(profile, session, power, baseStats)
      .filter(n => !renderedOnCastNorms.has(normalizeName(n.title)));
    if (castMods.length) {
      const mBox = appendText(body, "div", "");
      mBox.className = "castModList";
      appendText(mBox, "span", "Active casting modifiers").className = "castModListTitle";
      for (const n of castMods) {
        const mRow = appendText(mBox, "div", "");
        mRow.className = "castModRow";
        appendText(mRow, "strong", n.title + ": ");
        mRow.append(document.createTextNode(n.text));
      }
    }

    const syncCastDisabled = () => {
      const needsChoice = Boolean(choiceCfg && trackCheckbox?.checked);
      const hasChoice = choiceCfg?.multi ? selectedChoices.size > 0 : Boolean(selectedChoice);
      const reasons = [];
      if (needsChoice && !hasChoice) reasons.push(choiceCfg.label + " to enable casting.");
      const pState = castingPoolState(profile, session, power, casting);
      const poolType = pState.poolType;
      const usesTechPool = poolType === "Tech";
      const remPoints = pState.remaining;
      const poolMax = pState.poolMax;
      const hasQuickenedBonus = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
      const effectiveCastPeriod = (hasQuickenedBonus && power.castingPeriod === "Action")
        ? "BonusAction"
        : String(power.castingPeriod || "");
      let gmSlotGate = null;
      if (typeof adapter.canUseActionZone === "function") {
        const castSlotZone = typeof _gmTurnSlotFromCastingPeriod === "function"
          ? _gmTurnSlotFromCastingPeriod(effectiveCastPeriod)
          : (effectiveCastPeriod === "BonusAction" ? "bonus" : (effectiveCastPeriod === "Reaction" ? "reaction" : (effectiveCastPeriod === "Action" ? "action" : "")));
        if (castSlotZone) {
          const g = adapter.canUseActionZone(castSlotZone);
          if (g && g.allowed === false) gmSlotGate = g;
        }
      }
      if (gmSlotGate) {
        const hintSuffix = gmSlotGate.unlockHint || "Refund in the turn bar or use Action Surge.";
        gmSlotNotice.textContent = "Slot exhausted — " + hintSuffix;
        gmSlotNotice.hidden = false;
      } else {
        gmSlotNotice.textContent = "";
        gmSlotNotice.hidden = true;
      }
      const selOnCastMods = getSelectedOnCastMods();
      for (const {btn, opt} of castButtons) {
        const extraFecC = extraFecCostForLevel(opt.level);
        const extraOnCastC = extraOnCastPointCostForLevel(opt.level);
        const extraC = extraFecC + extraOnCastC;
        const totalCost = opt.cost + extraC;
        const effLvl = resolveOnCastEffectiveLevel(opt.level, selOnCastMods, power, casting);
        const boostedTag = effLvl > opt.level ? (" → Level " + effLvl) : "";
        const lvlStats = (baseStats.hasScaling || effLvl > opt.level) ? resolvePowerCombatStats(power, effLvl, casting, profile, session) : null;
        const diceParts = (lvlStats?.rolls || [])
          .map(r => r.diceCount && r.dieSize
            ? ((r.minPerDie > 0 && typeof formatDiceWithMin === "function") ? formatDiceWithMin(r.diceCount, r.dieSize, r.minPerDie) : ((r.kind === "penalty" ? "\u2212" : (r.kind === "bonus" ? "+" : "")) + r.diceCount + "d" + r.dieSize))
            : (r.flat > 0 ? String(r.flat + (r.extraBonus || 0)) : ""))
          .filter(Boolean);
        const diceSuffix = diceParts.length ? (" · " + diceParts.join("+")) : "";
        btn.textContent = opt.freeCastId
          ? ((opt.labelOverride || "Cast free") + " (" + opt.freeLeft + "/" + opt.freeMax + " left" + (extraC > 0 ? " · +" + extraC + " " + (extraC === 1 ? "point" : "points") : "") + boostedTag + diceSuffix + ")")
          : opt.level === 0
            ? (totalCost > 0 ? "Cast at-will (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + ")" : "Cast at-will")
            : (opt.labelOverride || ("Cast Level " + opt.level)) + " (" + totalCost + " " + (totalCost === 1 ? "point" : "points") + boostedTag + diceSuffix + ")";
        const bypassCastRes = _powerHasRestrictionBypass(session, power, "resources");
        const lackTotal = !bypassCastRes && totalCost > 0 && poolMax > 0 && totalCost > remPoints;
        const lackFecCap = !bypassCastRes && !usesTechPool && fecCap.active && extraFecC > fecCap.remaining;
        if (opt.isInnateAtWill) {
          btn.textContent = (opt.labelOverride || "Cast innate (At-will)") + diceSuffix;
        }
        const slotReason = gmSlotGate ? (gmSlotGate.tooltip || gmSlotGate.reason || "Action slot exhausted.") : "";
        const reason = slotReason || opt.reason || (lackFecCap ? "Exceeds Splashclass Force-Empowered Casting cap (" + fecCap.remaining + "/" + fecCap.max + " Force points left)" : (lackTotal ? "Needs " + totalCost + " " + poolType + " points (" + remPoints + " left)" : ""));
        btn.disabled = Boolean(reason) || (needsChoice && !hasChoice);
        if (reason) {
          btn.title = reason;
          if (!slotReason && !reasons.includes(reason)) reasons.push(reason);
        } else {
          btn.removeAttribute("title");
        }
      }
      disabledHint.textContent = reasons.join(" · ");
      disabledHint.hidden = !reasons.length;
    };

    if (choiceCfg) {
      const cWrap = appendText(body, "div", "");
      cWrap.style.marginTop = "10px";
      appendText(cWrap, "small", choiceCfg.label).className = "muted";
      const pills = appendText(cWrap, "div", "");
      pills.className = "row wrap";
      pills.style.marginTop = "6px";
      for (const optVal of choiceCfg.options) {
        const pill = appendText(pills, "button", optVal);
        pill.type = "button";
        pill.className = "swPropChip";
        pill.setAttribute("aria-pressed", "false");
        pill.addEventListener("click", () => {
          if (choiceCfg.multi) {
            if (selectedChoices.has(optVal)) selectedChoices.delete(optVal);
            else selectedChoices.add(optVal);
            pill.setAttribute("aria-pressed", String(selectedChoices.has(optVal)));
          } else {
            selectedChoice = optVal;
            for (const b of pills.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.textContent === optVal));
          }
          syncCastDisabled();
        });
      }
      if (trackCheckbox) trackCheckbox.addEventListener("change", syncCastDisabled);
    }

    let weaponPickerCtrl = null;
    if (power.weaponSelectSpec) {
      if (typeof mountCastAnimatedWeaponPicker === "function") weaponPickerCtrl = mountCastAnimatedWeaponPicker(controlsTop, profile, session, power, () => syncCastDisabled());
      else if (typeof ensureAnimatedWeaponPickerLoaded === "function") ensureAnimatedWeaponPickerLoaded().then(() => { if (getElementById("castDialog")?.open && castDraft?.powerName === power.name) renderCastChooser(); }).catch(() => {});
    }

    const opts = powerCastOptions(profile, session, power);
    const row = appendText(controlsTop, "div", "");
    row.className = "row wrap";
    row.style.marginTop = "12px";

    const showResolvedCast = (opt, extraC, usedSurge, usedFec, gmResResult = null, usedAnimWeapons = null, usedOnCastMods = [], effLvl = opt.level) => {
      const curChar = adapter.getActor();
      const postCasting = curChar ? castingStats(curChar.profile, curChar.session) : casting;
      const resolvedLvl = Math.max(opt.level || 0, Number(effLvl) || 0);
      const postStats = parsePowerCombatStats(power, resolvedLvl, postCasting, curChar?.profile || profile, curChar?.session || session);
      const postPool = castingPoolState(curChar?.profile || profile, curChar?.session || session, power, postCasting);
      const pType = postPool.poolType;
      const totalSpent = opt.freeCastId ? extraC : (opt.cost + extraC);
      const activeMax = postPool.poolMax;
      let remStr = "";
      if (opt.freeCastId && opt.freeCastId.startsWith("sbInnate:")) {
        const postSpent = Number(curChar?.session?.spent?.[opt.freeCastId]) || 0;
        const postLeft = Math.max(0, (opt.freeMax || 1) - postSpent);
        remStr = postLeft + "/" + (opt.freeMax || 1) + " innate uses left";
      } else if (activeMax > 0) {
        remStr = postPool.baseRemaining + "/" + postPool.poolMax + " " + pType + " Points left";
      } else {
        remStr = "Innate casting";
      }

      for (const el of body.querySelectorAll(".castPreControl")) el.hidden = true;
      controlsTop.replaceChildren();
      const banner = appendText(controlsTop, "div", "");
      banner.className = "castResolvedBanner";

      const head = appendText(banner, "div", "");
      head.className = "castResolvedHead";
      const resolvedTitleSuffix = opt.level > 0
        ? (resolvedLvl > opt.level ? (" at Level " + opt.level + " (as Level " + resolvedLvl + ")") : (" at Level " + opt.level))
        : " (At-Will)";
      appendText(head, "span", "Cast " + power.name + resolvedTitleSuffix).className = "castResolvedTitle";
      const costSummary = (totalSpent > 0 ? ("−" + totalSpent + " " + pType + " " + (totalSpent === 1 ? "point" : "points") + " · ") : "Free cast · ") + remStr;
      appendText(head, "span", costSummary).className = "castResolvedPool";

      const resStrip = appendText(banner, "div", "");
      resStrip.className = "castCombatStrip";
      resStrip.style.marginBottom = "0";
      _populateCombatStrip(resStrip, postStats, usedSurge, true, usedOnCastMods);

      const awSum = typeof formatAnimatedWeaponSummary === "function" ? formatAnimatedWeaponSummary(usedAnimWeapons) : "";
      const usedFecDetailed = usedFec.map(fn => {
        const fo = fecOptions.find(o => o.name === fn);
        return fo ? (fn + " (" + formatFecOptionCostLabel(fo, opt.level) + ")") : fn;
      });
      const usedExtOpt = fecOptions.find(o => usedFec.includes(o.name) && o.spec?.doublesDuration);
      const usedExtInfo = usedExtOpt ? resolveExtendedPowerDuration(power, usedExtOpt.spec?.maxDurationHours || 24) : null;
      const usedOnCastDetailed = (Array.isArray(usedOnCastMods) ? usedOnCastMods : []).map(m =>
        m.shortEffect ? (m.name + " (" + m.shortEffect + ")") : m.name
      );
      if (usedFecDetailed.length || usedOnCastDetailed.length || usedExtInfo?.extended || power.concentration || awSum) {
        const notes = [
          awSum,
          usedFecDetailed.length ? ("Force-Empowered: " + usedFecDetailed.join(", ")) : "",
          usedOnCastDetailed.length ? ("Modifiers: " + usedOnCastDetailed.join(", ")) : "",
          usedExtInfo?.extended ? ("Duration: " + usedExtInfo.duration) : "",
          power.concentration ? ("Concentrating on " + power.name) : ""
        ].filter(Boolean);
        appendText(banner, "small", notes.join(" · ")).className = "muted";
      }

      const resolvedTriggers = typeof resolveCrossFeatureTriggers === "function"
        ? resolveCrossFeatureTriggers(curChar?.profile || profile, curChar?.session || session, power.name)
        : [];
      if (resolvedTriggers.length) {
        const tStrip = appendText(banner, "div", "");
        tStrip.className = "castTriggerStrip";
        for (const trig of resolvedTriggers) {
          const tItem = appendText(tStrip, "div", "");
          tItem.className = "castTriggerItem";
          const trigActor = adapter.getActor() || curChar || { profile, session };
          const tText = typeof interpolateRuleTokens === "function"
            ? interpolateRuleTokens(trig.prompt || trig.note || "", trigActor.profile, trigActor.session, { power, alignment: power?.alignment || "" })
            : (trig.prompt || trig.note || "");
          const tLabel = trig.label || trig.sourceName || "Feature";
          const tRow = appendText(tItem, "small", "");
          tRow.className = "muted";
          if (trig.source && typeof createRuleLink === "function") {
            tRow.append(createRuleLink(tLabel, trig.source, { profile: trigActor.profile, session: trigActor.session }));
            tRow.append(document.createTextNode(": " + tText));
          } else {
            tRow.textContent = tLabel + ": " + tText;
          }
          if (trig.kind === "gainResource" && trig.resourceId && adapter.update) {
            const amt = Math.max(1, Number(trig.amount) || 1);
            const gBtn = appendText(tItem, "button", "");
            gBtn.type = "button";
            gBtn.className = "swPropChip";
            const syncGainBtn = () => {
              const latest = adapter.getActor() || trigActor;
              const resNow = characterResources(latest.profile, latest.session).find(r => r.id === trig.resourceId);
              const cVal = resNow ? resNow.value : 0;
              const mVal = resNow ? resNow.max : 1;
              const atMax = cVal >= mVal;
              gBtn.textContent = atMax
                ? ((trig.label || "Resource") + " at max (" + cVal + "/" + mVal + ")")
                : ("Gain +" + amt + " " + (trig.label || "Resource") + " (" + cVal + "/" + mVal + ")");
              gBtn.disabled = atMax;
              if (atMax) gBtn.title = "Already at maximum";
              else gBtn.removeAttribute("title");
            };
            syncGainBtn();
            gBtn.addEventListener("click", () => {
              adapter.update("Gained +" + amt + " " + (trig.label || trig.resourceId) + " (" + power.name + ")", (next, prof) => {
                const activeProf = prof || adapter.getActor()?.profile || profile;
                const resNow = characterResources(activeProf, next).find(r => r.id === trig.resourceId);
                const maxNow = resNow ? resNow.max : 1;
                const curVal = resNow ? resNow.value : 0;
                const curSpent = Math.max(0, maxNow - curVal);
                next.spent = next.spent || {};
                next.spent[trig.resourceId] = Math.max(0, curSpent - amt);
              });
              syncGainBtn();
            });
          }
        }
      }
      if (gmResResult && gmResResult.ok && typeof renderGmTargetResolutionOutcome === "function") {
        const outcomeEl = renderGmTargetResolutionOutcome(gmResResult, {
          encounterId: adapter.encounterId || null,
          inCastDialog: true,
          onMutate: () => {
            if (typeof renderGmWorkspace === "function") renderGmWorkspace();
          }
        });
        if (outcomeEl) banner.appendChild(outcomeEl);
      }
      const actRow = appendText(banner, "div", "");
      actRow.className = "castResolvedActions";
      if (adapter.undo) {
        const undoBtn = appendText(actRow, "button", "Undo");
        undoBtn.type = "button";
        undoBtn.addEventListener("click", () => {
          adapter.undo();
          if (adapter.onAfterUndo) adapter.onAfterUndo();
          renderCastChooser();
        });
      }
      const againBtn = appendText(actRow, "button", "Cast again");
      againBtn.type = "button";
      againBtn.addEventListener("click", () => renderCastChooser());
      const doneBtn = appendText(actRow, "button", "Done");
      doneBtn.type = "button";
      doneBtn.className = "primaryBtn";
      doneBtn.addEventListener("click", () => getElementById("castDialog")?.close());
    };

    for (const opt of opts) {
      const label = opt.level === 0 ? "Cast at-will" : "Cast Level " + opt.level + " (" + opt.cost + " points)";
      const btn = appendText(row, "button", label);
      btn.type = "button";
      btn.disabled = opt.disabled;
      if (opt.reason) btn.title = opt.reason;
      if (typeof renderFecPills === "function" && fecOptions.some(o => o.spec?.fpCostFormula)) {
        btn.addEventListener("mouseenter", () => renderFecPills(opt.level));
        btn.addEventListener("focus", () => renderFecPills(opt.level));
      }
      if (typeof renderOnCastModPills === "function" && onCastMods.some(m => m.castModifier?.fpCostFormula)) {
        btn.addEventListener("mouseenter", () => renderOnCastModPills(opt.level));
        btn.addEventListener("focus", () => renderOnCastModPills(opt.level));
      }
      castButtons.push({btn, opt});
      btn.addEventListener("click", () => {
        const track = Boolean(trackCheckbox?.checked);
        const extraFecC = extraFecCostForLevel(opt.level);
        const extraOnCastC = extraOnCastPointCostForLevel(opt.level);
        const extraC = extraFecC + extraOnCastC;
        const usedOnCastMods = getSelectedOnCastMods();
        const effLvl = resolveOnCastEffectiveLevel(opt.level, usedOnCastMods, power, casting);
        const usedSurge = Boolean(usePowerSurge && baseStats.powerSurge && baseStats.powerSurge.left > 0);
        const usedFec = [...selectedFec];
        const gmTargetResolution = gmTargetCtrl && typeof gmTargetCtrl.buildCastResolutionPayload === "function"
          ? gmTargetCtrl.buildCastResolutionPayload(effLvl, {
              trackEffect: track,
              concentration: Boolean(power.concentration)
            })
          : null;
        const hasQuickenedBonusNow = fecOptions.some(o => selectedFec.has(o.name) && o.spec?.enablesBonusActionCast);
        const effectiveCastingPeriod = (hasQuickenedBonusNow && power.castingPeriod === "Action")
          ? "BonusAction"
          : String(power.castingPeriod || "");
        const pickedAnimWeapons = weaponPickerCtrl ? weaponPickerCtrl.getSelected() : null;
        const extOptNow = selectedExtendedFec();
        const gmResResult = castPower(power.name, opt.level, track, selectedChoice, choiceCfg?.multi ? [...selectedChoices] : null, {
          actorAdapter: adapter.isCustom ? (adapter.raw || adapter) : null,
          effectiveCastingPeriod,
          fecNames: usedFec,
          fecCost: extraFecC,
          onCastModifiers: usedOnCastMods,
          onCastPointCost: extraOnCastC,
          effectiveCastLevel: effLvl,
          extendedDuration: Boolean(extOptNow),
          extendedMaxHours: Number(extOptNow?.spec?.maxDurationHours) || 24,
          freeCastId: opt.freeCastId || "",
          freeMax: opt.freeMax || 0,
          isInnateAtWill: Boolean(opt.isInnateAtWill),
          costOverride: Number.isFinite(opt.costOverride) ? opt.costOverride : undefined,
          applyAshlaSelf: hasAshla && ashlaTarget === "self",
          targetScope: selectedTargetScope || "",
          usePowerSurge: usedSurge,
          animatedWeapons: pickedAnimWeapons,
          gmTargetResolution
        });
        showResolvedCast(opt, extraC, usedSurge, usedFec, gmResResult, pickedAnimWeapons, usedOnCastMods, effLvl);
      });
    }
    syncCastDisabled();
    if (gmTargetCtrl) syncCastButtonLevelHighlight(activeGmPreviewLevel);
    const pNums = powerCastingNumbers(casting, power, profile, session);
    const activePool = castingPoolState(profile, session, power, casting);
    const activePoolType = activePool.poolType;
    const powHitText = (baseStats.toHitDisplay || signed(pNums.attack)) + " to hit (" + pNums.ability + ")";
    const pool = activePoolType === "Focus"
      ? (activePool.poolMax > 0
        ? "Focus Points: " + activePool.baseRemaining + "/" + activePool.poolMax + " (1 per power level) · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText
        : "Innate Forcecasting · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText)
      : activePoolType === "Tech"
        ? (casting.techMax > 0
          ? "Tech Points: " + casting.techRemaining + "/" + casting.techMax + (casting.tempTech ? " (+" + casting.tempTech + " temporary)" : "") + " · DC " + pNums.dc + " · " + powHitText
          : "Innate Techcasting · DC " + pNums.dc + " · " + powHitText)
        : (casting.forceMax > 0
          ? "Force Points: " + casting.forceRemaining + "/" + casting.forceMax + (casting.tempForce ? " (+" + casting.tempForce + " temporary)" : "") + " · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText
          : "Innate Forcecasting · " + (power.alignment || "Universal") + " DC " + pNums.dc + " · " + powHitText);
    appendText(controlsTop, "small", pool).className = "muted";
    const effSummary = summarizePowerEffects(power.effects);
    if (effSummary) appendText(controlsTop, "small", "Sheet effects: " + effSummary).className = "muted";
    const desc = appendText(body, "div", "");
    desc.className = "infoRules castDescVisible";
    appendRules(desc, power.description + (power.higherLevel ? "\n\nAt Higher Levels: " + power.higherLevel : ""));
  }
}

function renderTypedPowerList(profile, session, powerType, listId, metaId, searchId) {
  const root = getElementById(listId);
  const meta = getElementById(metaId);
  if (!root) return;
  root.replaceChildren();
  const casting = castingStats(profile, session);
  const records = knownPowerRecords(profile, powerType, session);
  const query = (getElementById(searchId)?.value || "").trim().toLowerCase();
  const filtered = records.filter(p => !query || (p.name + " " + p.castingPeriodText + " " + p.duration + " " + (p.description || "")).toLowerCase().includes(query));

  if (meta) {
    if (powerType === "Force") {
      const byCls = Array.isArray(casting.forceKnownByClass) && casting.forceKnownByClass.length > 1
        ? (" (" + casting.forceKnownByClass.map(c => c.className + " " + c.levels + ": " + c.knownCap).join(", ") + ")")
        : "";
      const knownLabel = casting.forceKnownCap > 0
        ? (casting.forceKnownUsed + " / " + casting.forceKnownCap + " known" + (casting.forceBonusKnown > 0 ? " (+" + casting.forceBonusKnown + " bonus)" : "") + byCls)
        : (records.length + " known" + (casting.forceBonusKnown > 0 ? " (" + casting.forceBonusKnown + " bonus)" : ""));
      const dcLabel = (casting.forceUsesTechPoints && !casting.forceMax)
        ? "DC " + casting.techDC + " (" + signed(casting.techAttack) + " · " + casting.techAbility + ")"
        : (casting.lightDC !== casting.darkDC
          ? "Light DC " + casting.lightDC + " (" + signed(casting.lightAttack) + " " + casting.lightAbility + ") · Dark DC " + casting.darkDC + " (" + signed(casting.darkAttack) + " " + casting.darkAbility + ")"
          : "DC " + casting.forceDC + " (" + signed(casting.forceAttack) + " · " + casting.forceAbility + ")");
      meta.textContent = knownLabel + " · " + dcLabel +
        (casting.forceMax ? " · " + casting.forceRemaining + "/" + casting.forceMax + (casting.tempForce ? " (+" + casting.tempForce + " temporary)" : "") + " points" : (casting.forceUsesTechPoints ? " · Uses Tech Points" : ""));
    } else {
      const byCls = Array.isArray(casting.techKnownByClass) && casting.techKnownByClass.length > 1
        ? (" (" + casting.techKnownByClass.map(c => c.className + " " + c.levels + ": " + c.knownCap).join(", ") + ")")
        : "";
      const knownLabel = casting.techKnownCap > 0
        ? (casting.techKnownUsed + " / " + casting.techKnownCap + " known" + (casting.techBonusKnown > 0 ? " (+" + casting.techBonusKnown + " bonus)" : "") + byCls)
        : (records.length + " known" + (casting.techBonusKnown > 0 ? " (" + casting.techBonusKnown + " bonus)" : ""));
      const techDcLabel = (casting.techUsesForcePoints && !casting.techMax)
        ? "DC " + casting.forceDC + " (" + signed(casting.forceAttack) + " · " + casting.forceAbility + ")"
        : "DC " + casting.techDC + " (" + signed(casting.techAttack) + " · " + casting.techAbility + ")";
      meta.textContent = knownLabel + " · " + techDcLabel +
        (casting.techMax ? " · " + casting.techRemaining + "/" + casting.techMax + " points" : (casting.techUsesForcePoints ? " · Uses Force Points" : ""));
    }
  }

  if (typeof resolveContextualNotes === "function") {
    const cNotes = resolveContextualNotes(profile, session, "casting");
    for (const cn of cNotes) {
      const sameTitle = cn.title && cn.source && (normalizeName(cn.title) === normalizeName(cn.source) || normalizeName(cn.title).startsWith(normalizeName(cn.source) + " ("));
      appendText(root, "p", sameTitle ? `${cn.title}: ${cn.text}` : `${cn.title}: ${cn.text} (${cn.source})`).className = "muted";
    }
  }

  if (!filtered.length) {
    appendText(root, "p", records.length ? "No matching " + powerType.toLowerCase() + " powers." : "No " + powerType.toLowerCase() + " powers known yet.").className = "muted";
    return;
  }

  const blocked = isIncapacitated(session);
  let currentLevel = -1;
  for (const p of filtered) {
    if (p.level !== currentLevel) {
      currentLevel = p.level;
      appendText(root, "h3", currentLevel ? "Level " + currentLevel + " (" + powerPointCost(currentLevel) + " points)" : "At-will");
    }
    const isBonusNonCounting = Boolean(casting.nonCountingPowerSet?.has(normalizeName(p.name)));
    const summary = [
      isBonusNonCounting ? "Bonus (doesn't count)" : "",
      p.castingPeriodText,
      p.range,
      (p.concentration ? "Concentration, " : "") + p.duration,
      summarizePowerEffects(p.effects)
    ].filter(Boolean).join(" · ");
    const pSchoolKey = typeof resolvePowerSchoolIconKey === "function" ? resolvePowerSchoolIconKey(p) : "";
    const controls = collectionRow(root, p.name, summary, () => showPowerInfo(p), pSchoolKey ? { leadingIcon: pSchoolKey } : null);
    const castBtn = ownedControl(controls, "Cast", p.name, event => openCastChooser("all", event.currentTarget, p.name));
    const isReactionPower = normalizeName(p.castingPeriod) === "reaction" || normalizeName(p.castingPeriodText).startsWith("1 reaction");
    const reactionBlocked = isReactionPower && typeof canReact === "function" && !canReact(session);
    const bypassCastState = _powerHasRestrictionBypass(session, p, "state");
    castBtn.disabled = !bypassCastState && (blocked || reactionBlocked);
    if (castBtn.disabled && blocked) castBtn.title = "Unavailable while Incapacitated";
    else if (castBtn.disabled && reactionBlocked) castBtn.title = conditionState(session, profile).shocked ? "Unavailable while Shocked" : "Unavailable while reactions are blocked";
    ownedControl(controls, "Remove", p.name, () => removeKnownPower(p.name));
  }
}

function renderPowerManager(profile, session) {
  const casting = castingStats(profile, session);
  const forceTab = getElementById("forcePowerTab");
  const techTab = getElementById("techPowerTab");
  if (forceTab) forceTab.hidden = !casting.hasForce;
  if (techTab) techTab.hidden = !casting.hasTech;

  const fc = getElementById("forcePowerTabCount");
  if (fc) fc.textContent = String(knownPowerRecords(profile, "Force", session).length);
  const tc = getElementById("techPowerTabCount");
  if (tc) tc.textContent = String(knownPowerRecords(profile, "Tech", session).length);

  renderTypedPowerList(profile, session, "Force", "knownForcePowerList", "forcePowerMeta", "knownForceSearch");
  renderTypedPowerList(profile, session, "Tech", "knownTechPowerList", "techPowerMeta", "knownTechSearch");
  if (getElementById("powerCatalog")?.open) renderPowerLibrary();
}

function _powerSearchText(p) {
  if (p._searchText === undefined) {
    p._searchText = (p.name + " " + (p.alignment || "") + " " + (p.castingPeriodText || "") + " " + (p.roles || []).join(" ") + " " + (p.description || "")).toLowerCase();
  }
  return p._searchText;
}

function renderPowerLibrary() {
  const run = () => _renderPowerLibraryInner();
  if (typeof withEffectCache === "function") return withEffectCache(run);
  return run();
}

function _renderPowerLibraryInner() {
  const list = getElementById("powerCatalogList");
  if (!list || typeof SW5E_POWERS === "undefined") return;
  const {profile, session} = app.character;
  const knownSet = new Set(activePowerNames(profile, session).map(normalizeName));
  const title = getElementById("powerCatalogTitle");
  if (title) title.textContent = powerLibraryType + " power library";
  const query = (getElementById("powerSearch")?.value || "").trim().toLowerCase();
  const levelFilter = powerLevelFilterVal;
  const timingFilter = getElementById("powerTimingFilter")?.value || "";
  const alignEl = getElementById("powerAlignFilter");
  if (alignEl) alignEl.hidden = powerLibraryType === "Tech";
  const alignFilter = powerLibraryType === "Tech" ? "" : (alignEl?.value || "");
  const roleFilter = getElementById("powerRoleFilter")?.value || "";
  const sortMode = getElementById("powerSort")?.value || "available";
  const availOnly = getElementById("powerAvailableOnly")?.getAttribute("aria-pressed") === "true";

  const casting = typeof castingStats === "function" ? castingStats(profile, session) : null;
  const knownCap = casting ? (powerLibraryType === "Tech" ? (casting.techKnownCap || 0) : (casting.forceKnownCap || 0)) : 0;
  const knownUsed = casting ? (powerLibraryType === "Tech" ? (casting.techKnownUsed || 0) : (casting.forceKnownUsed || 0)) : 0;
  const remainingPowerBudget = knownCap > 0 ? Math.max(0, knownCap - knownUsed) : Infinity;

  const matches = SW5E_POWERS.filter(p => {
    if (p.type !== powerLibraryType) return false;
    if (levelFilter !== "" && String(p.level) !== levelFilter) return false;
    if (timingFilter) {
      if (timingFilter === "Special") {
        if (["Action", "BonusAction", "Reaction"].includes(p.castingPeriod)) return false;
      } else if (p.castingPeriod !== timingFilter) return false;
    }
    if (alignFilter && p.alignment !== alignFilter) return false;
    if (roleFilter && !powerRolesOf(p).includes(roleFilter)) return false;
    if (!query) return true;
    return _powerSearchText(p).includes(query);
  }).map(p => {
    const owned = knownSet.has(normalizeName(p.name));
    const prereq = typeof checkPowerPrerequisite === "function"
      ? checkPowerPrerequisite(profile, session, p)
      : {met: true, reason: ""};
    const chain = (!owned && !prereq.met && typeof resolvePrerequisiteChain === "function")
      ? resolvePrerequisiteChain("power", p.name, profile, session, { remainingBudget: remainingPowerBudget, powerType: powerLibraryType })
      : null;
    const canAutoUnlock = Boolean(chain && chain.canAutoUnlock);
    return {p, owned, prereq, chain, canAutoUnlock};
  }).filter(item => !availOnly || item.owned || item.prereq.met || item.canAutoUnlock);

  const byName = (a, b) => a.p.name.localeCompare(b.p.name);
  const byAvail = (a, b) => Number(b.owned || b.prereq.met || b.canAutoUnlock) - Number(a.owned || a.prereq.met || a.canAutoUnlock);
  matches.sort((a, b) => {
    if (sortMode === "level-asc") return a.p.level - b.p.level || byName(a, b);
    if (sortMode === "level-desc") return b.p.level - a.p.level || byName(a, b);
    if (sortMode === "name") return byName(a, b);
    if (sortMode === "name-desc") return byName(b, a);
    if (sortMode === "timing") return (a.p.castingPeriod || "").localeCompare(b.p.castingPeriod || "") || a.p.level - b.p.level || byName(a, b);
    if (sortMode === "alignment") return (a.p.alignment || "").localeCompare(b.p.alignment || "") || a.p.level - b.p.level || byName(a, b);
    if (sortMode === "owned") return Number(b.owned) - Number(a.owned) || a.p.level - b.p.level || byName(a, b);
    return byAvail(a, b) || a.p.level - b.p.level || byName(a, b);
  });

  const totalPages = Math.max(1, Math.ceil(matches.length / powerLibraryPageSize));
  powerLibraryPage = clamp(powerLibraryPage, 0, totalPages - 1);
  const start = powerLibraryPage * powerLibraryPageSize;
  const slice = matches.slice(start, start + powerLibraryPageSize);

  list.replaceChildren();
  if (!slice.length) appendText(list, "p", "No matching powers found.").className = "muted";

  let showedLockedHeader = false;
  for (const {p, owned, prereq, chain, canAutoUnlock} of slice) {
    if (sortMode === "available" && !owned && !prereq.met && !canAutoUnlock && !showedLockedHeader) {
      showedLockedHeader = true;
      appendText(list, "h3", "Prerequisites Not Met");
    }
    const statusReason = !owned && !prereq.met ? (chain?.reason || prereq.reason) : "";
    const summary = [
      statusReason,
      p.alignment,
      p.level ? "Level " + p.level + " (" + powerPointCost(p.level) + " pts)" : "At-will",
      p.castingPeriodText,
      (p.concentration ? "Concentration, " : "") + p.duration
    ].filter(Boolean).join(" · ");
    const libSchoolKey = typeof resolvePowerSchoolIconKey === "function" ? resolvePowerSchoolIconKey(p) : "";
    const actions = collectionRow(list, p.name, summary, () => showPowerInfo(p), libSchoolKey ? { leadingIcon: libSchoolKey } : null);
    const btnLabel = owned ? "Remove" : (canAutoUnlock ? "Add + Prereq" : (!prereq.met ? "Locked" : "Add"));
    const btn = ownedControl(actions, btnLabel, p.name, () => {
      if (owned) removeKnownPower(p.name);
      else if (canAutoUnlock) addKnownPowerChain(chain);
      else if (prereq.met) addKnownPower(p.name);
    });
    if (!owned && !prereq.met && !canAutoUnlock) {
      btn.disabled = true;
      btn.title = statusReason;
    }
  }

  const status = getElementById("powerPageStatus");
  if (status) {
    status.textContent = matches.length
      ? "Showing " + (start + 1) + "–" + Math.min(matches.length, start + slice.length) + " of " + matches.length + " (page " + (powerLibraryPage + 1) + "/" + totalPages + ")"
      : "0 powers";
  }
  const nav = getElementById("powerPages");
  if (nav) {
    nav.hidden = totalPages <= 1;
    getElementById("previousPowerPage").disabled = powerLibraryPage <= 0;
    getElementById("nextPowerPage").disabled = powerLibraryPage >= totalPages - 1;
  }
}

function renderPowerLevelChips() {
  const wrap = getElementById("powerLevelChips");
  if (!wrap) return;
  wrap.replaceChildren();
  const opts = [["", "All"], ["0", "At-will"], ["1", "Level 1"], ["2", "Level 2"], ["3", "Level 3"], ["4", "Level 4"], ["5", "Level 5"], ["6", "Level 6"], ["7", "Level 7"], ["8", "Level 8"], ["9", "Level 9"]];
  for (const [val, label] of opts) {
    const btn = appendText(wrap, "button", label);
    btn.type = "button";
    btn.className = "pickerChip";
    btn.setAttribute("aria-pressed", String(powerLevelFilterVal === val));
    btn.addEventListener("click", () => {
      powerLevelFilterVal = val;
      powerLibraryPage = 0;
      renderPowerLevelChips();
      renderPowerLibrary();
    });
  }
}

function openPowerLibrary(type, trigger = null) {
  const capturedTrigger = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
  if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
    return ensureLazyCatalogs(["powers"]).then(() => openPowerLibrary(type, capturedTrigger));
  }
  _powerLibraryTrigger = capturedTrigger;
  powerLibraryType = type;
  powerLibraryPage = 0;
  const search = getElementById("powerSearch");
  if (search) search.value = "";
  for (const id of ["powerTimingFilter", "powerAlignFilter", "powerRoleFilter"]) {
    const el = getElementById(id);
    if (el) el.value = "";
  }
  const sortEl = getElementById("powerSort");
  if (sortEl) sortEl.value = "available";
  const avEl = getElementById("powerAvailableOnly");
  if (avEl) avEl.setAttribute("aria-pressed", "false");
  powerLevelFilterVal = "";
  renderPowerLevelChips();
  renderPowerLibrary();
  getElementById("powerCatalog")?.showModal();
  search?.focus();
}

function wireCasting() {
  const dialog = getElementById("castDialog");
  if (dialog) {
    wireDialogDismissal(dialog, getElementById("castClose"));
    getElementById("castBack").addEventListener("click", () => {
      if (!castDraft) return;
      castDraft.stage = castDraft.stage === "options" ? "list" : "roles";
      renderCastChooser();
    });
    dialog.addEventListener("close", () => {
      const trigger = castDraft?.trigger;
      const adapterFallback = typeof castDraft?.actorAdapter?.getCloseFocusFallback === "function"
        ? castDraft.actorAdapter.getCloseFocusFallback(castDraft.kind, castDraft.powerType)
        : null;
      castDraft = null;
      const fallback = adapterFallback || getElementById("actionsTab") || null;
      if (typeof restoreDialogFocus === "function") restoreDialogFocus(trigger, fallback);
      else if (trigger?.isConnected) trigger.focus({preventScroll: true});
      else if (fallback?.isConnected) fallback.focus({preventScroll: true});
    });
    dialog.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button || button.disabled || !castDraft) return;
      if (button.dataset.castRole) {
        castDraft.role = button.dataset.castRole;
        castDraft.stage = "list";
        renderCastChooser();
      } else if (button.dataset.castChoose) {
        castDraft.powerName = button.dataset.castChoose;
        castDraft.stage = "options";
        renderCastChooser();
      }
    });
  }

  const libDialog = getElementById("powerCatalog");
  if (libDialog) {
    wireDialogDismissal(libDialog, getElementById("closePowerCatalog"));
    libDialog.addEventListener("close", () => {
      const trig = _powerLibraryTrigger;
      _powerLibraryTrigger = null;
      const fallback = getElementById(powerLibraryType === "Tech" ? "openTechPowerCatalog" : "openForcePowerCatalog") || null;
      if (typeof restoreDialogFocus === "function") restoreDialogFocus(trig, fallback);
      else (trig || fallback)?.focus?.({ preventScroll: true });
    });
    getElementById("openForcePowerCatalog")?.addEventListener("click", ev => openPowerLibrary("Force", ev.currentTarget));
    getElementById("openTechPowerCatalog")?.addEventListener("click", ev => openPowerLibrary("Tech", ev.currentTarget));
    renderPowerLevelChips();
    getElementById("powerAvailableOnly")?.addEventListener("click", ev => { const b = ev.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); powerLibraryPage = 0; renderPowerLibrary(); });
    const onPowerSearch = typeof _debounceFn === "function"
      ? _debounceFn(() => { powerLibraryPage = 0; renderPowerLibrary(); }, 120)
      : () => { powerLibraryPage = 0; renderPowerLibrary(); };
    getElementById("powerSearch")?.addEventListener("input", onPowerSearch);
    for (const id of ["powerTimingFilter", "powerAlignFilter", "powerRoleFilter", "powerSort"]) {
      getElementById(id)?.addEventListener("change", () => { powerLibraryPage = 0; renderPowerLibrary(); });
    }
    getElementById("previousPowerPage")?.addEventListener("click", () => { powerLibraryPage--; renderPowerLibrary(); });
    getElementById("nextPowerPage")?.addEventListener("click", () => { powerLibraryPage++; renderPowerLibrary(); });
  }

  for (const id of ["knownForceSearch", "knownTechSearch"]) {
    getElementById(id)?.addEventListener("input", () => renderPowerManager(app.character.profile, app.character.session));
  }
}
