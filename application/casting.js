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
 const tr = (profile) ? effectiveTraining(profile, session) : {};
 if (cfg.allSkills) {
 const unprof = Object.keys(skills).filter(sk => (tr[sk] || 0) === 0).sort();
 return {label: cfg.label, multi: false, options: unprof.length ? unprof : Object.keys(skills).sort()};
 }
 if (cfg.dynamicSkills || cfg.dynamicSkillsAndTools) {
 const eligible = Object.keys(skills).filter(sk => tr[sk] === 1).sort();
 const profSkills = Object.keys(skills).filter(sk => (tr[sk] || 0) >= 1).sort();
 const skillOpts = eligible.length ? eligible : (profSkills.length ? profSkills : Object.keys(skills).sort());
 if (cfg.dynamicSkillsAndTools && profile) {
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
const powerLibraryState = {
 taxonomyPath: [],
 expandedPaths: new Set(),
 sidebarCollapsed: false
};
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
 const granted = resolveGrantedPowers(profile, sess);
 for (const gp of granted.all) {
 if (!base.some(n => normalizeName(n) === normalizeName(gp.name))) base.push(gp.name);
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
 if (profile || session?.universalForceAbility) {
 const fc = resolveForceCastingContext(profile, session, { power, alignment: power?.alignment, casting });
 if (Number.isFinite(fc.dc) && Number.isFinite(fc.attack)) return { dc: fc.dc, attack: fc.attack, ability: fc.ability };
 }
 return { dc: casting.forceDC, attack: casting.forceAttack, ability: casting.forceAbility };
 }
 return { dc: casting.techDC, attack: casting.techAttack, ability: casting.techAbility };
 }
 if (casting?.forceUsesTechPoints && !casting?.forceMax) return { dc: casting.techDC, attack: casting.techAttack, ability: casting.techAbility };
 if (profile || session?.universalForceAbility) {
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
 if (!profile || !castLevel) return null;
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
 const focusRes = characterResources(profile, session).find(r => r.id === "focus");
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
 if (!session || !power) return false;
 return hasElementRestrictionBypass(session, "power", power.name, power.name, restrictionType);
}
function powerCastOptions(profile, session, power) {
 const casting = castingStats(profile, session);
 const poolState = castingPoolState(profile, session, power, casting);
 const poolType = poolState.poolType;
 const remaining = poolState.remaining;
 const poolMax = poolState.poolMax;
 const maxLevel = power.type === "Tech" ? casting.maxTechLevel : casting.maxForceLevel;
 const castModEffs = (resolveCastingEffects(profile, session).castingModifiers) || [];
 const rageAllowsThisPower = Boolean(session?.rage) && castModEffs.some(cm => {
 if (cm.kind !== "castWhileRaging") return false;
 if (cm.powerType && normalizeName(cm.powerType) !== normalizeName(power.type)) return false;
 if (cm.noConcentration && power.concentration) return false;
 if (cm.maxCastingPeriod === "Action" && !["Action", "BonusAction", "Reaction"].includes(power.castingPeriod)) return false;
 if (cm.noHeavyArmor && armorStats(profile, session)?.armor?.armor === "Heavy") return false;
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
 const innateInfo = (isStatblock)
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
 const consularLvlForSig = classLevelOf(profile, "Consular");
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
 const hlcMinCh = highLevelCastingMinLevel(profile, session);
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
 const hlcMin = highLevelCastingMinLevel(profile, session);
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
 ["Source", power.source ? (formatSourceBook(power.source)) : ""],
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
function _resolvePointPoolCap(next, poolKey, maxPool = 0, actorProfile = null) {
 if (Number(maxPool) > 0) return Number(maxPool);
 if (actorProfile && typeof actorProfile === "object") {
 return Number(castingStats(actorProfile, next)?.[poolKey]) || 0;
 }
 if (typeof getActivePlaySurface === "function") {
 const activeSurface = getActivePlaySurface();
 if (activeSurface?.profile) {
 return Number(castingStats(activeSurface.profile, next)?.[poolKey]) || 0;
 }
 }
 if (!next || typeof next !== "object") return 0;
 const pcProfile = (typeof app !== "undefined" && app?.character?.profile) ? app.character.profile : null;
 const pcSession = (typeof app !== "undefined" && app?.character?.session) ? app.character.session : null;
 const isCompanionObj = Boolean(
 (next.statblock && typeof next.statblock === "object") ||
 typeof next.scaleWithPc === "boolean" ||
 next.hpScalingMode === "hitDie" ||
 next.hpScalingMode === "flat" ||
 (typeof next.id === "string" && next.id.startsWith("comp-")) ||
 (Array.isArray(pcSession?.companions) && pcSession.companions.includes(next))
 );
 if (isCompanionObj) {
 if (next.statblock && typeof next.statblock === "object") {
 const ownerP = pcProfile && !pcProfile.isStatblock ? pcProfile : null;
 const ownerS = pcSession && pcSession !== next ? pcSession : null;
 const compProfile = buildCompanionActorProfile(next, ownerP, ownerS);
 if (compProfile) return Number(castingStats(compProfile, next)?.[poolKey]) || 0;
 }
 return 0;
 }
 if (pcProfile && !pcProfile.isStatblock && next.statblockState && (!pcSession || !pcSession.statblockState)) {
 return 0;
 }
 return pcProfile ? (Number(castingStats(pcProfile, next)?.[poolKey]) || 0) : 0;
}
function spendForcePoints(next, amount, maxPool = 0, actorProfile = null) {
 const cost = Math.max(0, Number(amount) || 0);
 const fromTemp = Math.min(cost, next.tempForce || 0);
 next.tempForce = Math.max(0, (next.tempForce || 0) - fromTemp);
 const nextUsed = (next.forceUsed || 0) + (cost - fromTemp);
 const cap = _resolvePointPoolCap(next, "forceMax", maxPool, actorProfile);
 next.forceUsed = cap > 0 ? Math.min(cap, nextUsed) : nextUsed;
}
function spendTechPoints(next, amount, maxPool = 0, actorProfile = null) {
 const cost = Math.max(0, Number(amount) || 0);
 const fromTemp = Math.min(cost, next.tempTech || 0);
 next.tempTech = Math.max(0, (next.tempTech || 0) - fromTemp);
 const nextUsed = (next.techUsed || 0) + (cost - fromTemp);
 const cap = _resolvePointPoolCap(next, "techMax", maxPool, actorProfile);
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
function _hasTempHpFlagPrimitive(list, flag) {
 if (!Array.isArray(list)) return false;
 for (const ef of list) {
  if (!ef || typeof ef !== "object") continue;
  if (ef[flag] === true && (flag === "endsWhenTempHpDepleted" || ef.type === "hpMod")) return true;
  if (ef.type === "actionGrant") {
   if (ef.damage?.[flag] === true || (flag === "endsWhenTempHpDepleted" && ef.toggleEffect?.[flag] === true)) return true;
   if (Array.isArray(ef.riders) && ef.riders.some(r => r && r[flag] === true)) return true;
  }
 }
 return false;
}
function _isEffectTempHpFlagged(effectOrName, flag) {
 if (!effectOrName) return false;
 if (typeof effectOrName === "object") {
  if (effectOrName[flag] === true) return true;
  if (effectOrName.effects && !Array.isArray(effectOrName.effects) && effectOrName.effects[flag] === true) return true;
  if (_hasTempHpFlagPrimitive(effectOrName.activeEffects, flag) || _hasTempHpFlagPrimitive(effectOrName.effects, flag)) return true;
  if (effectOrName.damage?.[flag] === true || (flag === "endsWhenTempHpDepleted" && effectOrName.toggleEffect?.[flag] === true)) return true;
  if (typeof effectOrName.name === "string" && effectOrName.name.trim()) return _isEffectTempHpFlagged(effectOrName.name, flag);
  return false;
 }
 const key = normalizeName(effectOrName);
 if (!key) return false;
 if (typeof powerRule === "function") {
  const pw = powerRule(effectOrName);
  if (pw && ((flag === "endsWhenTempHpDepleted" && pw[flag] === true) || _hasTempHpFlagPrimitive(pw.activeEffects, flag) || pw.effects?.[flag] === true)) return true;
 }
 if (typeof classOptionRule === "function") {
  const opt = classOptionRule(effectOrName);
  if (opt && _hasTempHpFlagPrimitive(opt.effects, flag)) return true;
 }
 if (typeof SW5E_MANEUVERS !== "undefined" && Array.isArray(SW5E_MANEUVERS)) {
  const man = SW5E_MANEUVERS.find(m => m && normalizeName(m.name) === key);
  if (man && _hasTempHpFlagPrimitive(man.effects, flag)) return true;
 }
 const _matchesNamed = (list) => {
  if (!Array.isArray(list)) return false;
  for (const ef of list) {
   if (!ef || typeof ef !== "object") continue;
   if (ef.type === "actionGrant") {
    if (normalizeName(ef.name) === key || normalizeName(ef.toggleEffect?.name) === key) {
     if ((flag === "endsWhenTempHpDepleted" && ef[flag] === true) || ef.damage?.[flag] === true || ef.toggleEffect?.[flag] === true) return true;
     if (Array.isArray(ef.riders) && ef.riders.some(r => r && r[flag] === true)) return true;
    }
   } else if (ef.type === "hpMod" && ef[flag] === true) {
    if (ef.when && normalizeName(ef.when.activeEffect) === key) return true;
   } else if (ef.type === "companionGrant") {
    for (const tl of [ef.traits, ef.companionTraits].filter(Array.isArray)) {
     for (const t of tl) {
      if (t && (normalizeName(t.name) === key ? _hasTempHpFlagPrimitive(t.effects, flag) : _matchesNamed(t.effects))) return true;
     }
    }
   }
  }
  return false;
 };
 for (const src of [typeof SW5E_ARCHETYPES !== "undefined" ? SW5E_ARCHETYPES : null, typeof SW5E_CLASSES !== "undefined" ? SW5E_CLASSES : null]) {
  if (!src) continue;
  for (const rec of (Array.isArray(src) ? src : Object.values(src))) {
   if (rec && _matchesNamed(rec.effects)) return true;
  }
 }
 return false;
}
function isEffectTempHpDurationBound(effectOrName) { return _isEffectTempHpFlagged(effectOrName, "tempHPDurationBound"); }
function isEffectEndsWhenTempHpDepleted(effectOrName) { return _isEffectTempHpFlagged(effectOrName, "endsWhenTempHpDepleted"); }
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
function _sweepOwnerConcentrationOnCompanions(session, endedNames = [], opts = {}) {
 if (!session || !Array.isArray(session.companions) || !session.companions.length || opts?.skipCompanionSweep) return 0;
 const endedSet = new Set(
 (Array.isArray(endedNames) ? endedNames : [])
 .map(n => normalizeName(n))
 .filter(Boolean)
 );
 const sweepAll = Boolean(opts?.sweepAll) && endedSet.size === 0;
 if (!sweepAll && endedSet.size === 0) return 0;
 let removedCount = 0;
 for (const comp of session.companions) {
 if (!comp || typeof comp !== "object" || !Array.isArray(comp.effects) || !comp.effects.length) continue;
 const removed = [];
 const kept = [];
 for (const e of comp.effects) {
 if (e && e.fromOwnerConcentration === true) {
 const ownerConcKey = normalizeName(e.ownerConcentrationName || e.name);
 if (sweepAll || (ownerConcKey && endedSet.has(ownerConcKey))) {
 removed.push(e);
 continue;
 }
 }
 kept.push(e);
 }
 if (removed.length) {
 comp.effects = kept;
 removedCount += removed.length;
 for (const rem of removed) {
 if (rem?.name) clearDurationBoundTempHpIfMatching(comp, rem.name);
 if (rem?.ownerConcentrationName && normalizeName(rem.ownerConcentrationName) !== normalizeName(rem.name)) {
 clearDurationBoundTempHpIfMatching(comp, rem.ownerConcentrationName);
 }
 }
 }
 }
 return removedCount;
}
function endConcentration(session, targetName = "", opts = {}) {
 if (!session) return { endedNames: [], onEndResults: [], removedDeployables: [] };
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
 const removedDeployables = [];
 if (Array.isArray(session.deployables) && tKey) {
 const keptDep = [];
 for (const dep of session.deployables) {
 if (dep && dep.concentrationName && normalizeName(dep.concentrationName) === tKey) {
 removedDeployables.push(dep);
 } else {
 keptDep.push(dep);
 }
 }
 if (removedDeployables.length) {
 session.deployables = keptDep;
 didClear = true;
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
 _sweepOwnerConcentrationOnCompanions(session, [endedName || targetName], opts);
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
 return { endedNames: didClear && endedName ? [endedName] : [], onEndResults, removedDeployables };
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
 _sweepOwnerConcentrationOnCompanions(session, allEndedNames, { ...opts, sweepAll: true });
 const removedDeployables = [];
 if (Array.isArray(session.deployables)) {
 const keptDep = [];
 for (const dep of session.deployables) {
 if (dep && String(dep.concentrationName || "").trim()) {
 removedDeployables.push(dep);
 } else {
 keptDep.push(dep);
 }
 }
 if (removedDeployables.length) session.deployables = keptDep;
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
 return { endedNames: Array.from(new Set(allEndedNames)), onEndResults, removedDeployables };
}
function removeSessionEffect(session, effectId, opts = {}) {
 if (!session || !Array.isArray(session.effects)) return null;
 const target = session.effects.find(item => item && item.id === effectId) || null;
 if (!target) return null;
 const reason = String(opts?.reason || "end").trim() || "end";
 session.effects = session.effects.filter(item => item && item.id !== effectId);
 const tKey = normalizeName(target.name);
 if (tKey === "reckless attack") session.reckless = false;
 syncShieldItemStateFromEffect(session, target.name, false);
 if (target.fromConcentration || (tKey && activeConcentrations(session).some(c => normalizeName(c) === tKey))) {
 endConcentration(session, target.name, { ...(opts || {}), reason, skipOnEnd: true });
 }
 clearDurationBoundTempHpIfMatching(session, target.name);
 if (Array.isArray(target.ownerTargetCompanionIds) && target.ownerTargetCompanionIds.length && Array.isArray(session.companions) && !opts?.skipCompanionSweep) {
 const targetCompIds = new Set(target.ownerTargetCompanionIds.map(String));
 for (const comp of session.companions) {
 if (!comp || !targetCompIds.has(String(comp.id || "")) || !Array.isArray(comp.effects) || !comp.effects.length) continue;
 const removedComp = [];
 const keptComp = [];
 for (const ce of comp.effects) {
 const matchesId = Boolean(target.id && ce?.ownerEffectId && ce.ownerEffectId === target.id);
 const matchesFallback = Boolean(!ce?.ownerEffectId && tKey && normalizeName(ce?.name) === tKey);
 if (ce && ce.fromOwnerCast === true && (matchesId || matchesFallback)) {
 removedComp.push(ce);
 } else {
 keptComp.push(ce);
 }
 }
 if (removedComp.length) {
 comp.effects = keptComp;
 for (const rem of removedComp) {
 if (rem?.name) clearDurationBoundTempHpIfMatching(comp, rem.name);
 }
 }
 }
 }
 if (!opts?.skipOnEnd) {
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
 syncShieldItemStateFromEffect(session, eff.name, false);
 if (eff.fromConcentration || (tKey && activeConcentrations(session).some(c => normalizeName(c) === tKey))) {
 endConcentration(session, eff.name, { ...opts, reason, skipOnEnd: true });
 }
 clearDurationBoundTempHpIfMatching(session, eff.name);
 if (!opts?.skipOnEnd) {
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
 if (!opts?.skipOnEnd) {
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
 if (!opts?.skipOnEnd) {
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
 : (power.targetScope === "selfOrAllies" ? resolvePowerDefaultTargetMode(power, profile, session).defaultMode : ""));
 const rawAura = extraOpts?.auraRadius || power.auraRadius || "";
 const resolvedAura = rawAura
 ? (interpolateRuleTokens(String(rawAura), profile, session, { power, alignment: power?.alignment || "", choice: choice || "" }))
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
 const unifiedPowerEffs = getPowerEffectList(power);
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
 const scores = profile ? effectiveScores(profile, session) : null;
 const cast = profile ? castingStats(profile, session) : null;
 const rawMax = evaluateResourceMax(trigPool.max, profile, scores, cast, trigPool.min || 1);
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
 case "hasForcedMove": return Boolean(p.forcedMove && typeof p.forcedMove === "object");
 default: return false;
 }
}
function applicableForceEmpoweredOptions(profile, session, power) {
 if (!power || power.type !== "Force") return [];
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
const CAST_ALLY_TARGET_SCOPES = new Set(["allies", "selfOrAllies", "selfAndAllies", "any"]);
function castPower(powerName, castLevel, trackEffect = false, choice = "", choices = null, extra = {}) {
  if (typeof castPowerImpl === "function") {
    return castPowerImpl(powerName, castLevel, trackEffect, choice, choices, extra);
  }
  if (typeof ensurePlaySurfaceLoaded === "function") {
    return ensurePlaySurfaceLoaded().then(() => (
      typeof castPowerImpl === "function"
        ? castPowerImpl(powerName, castLevel, trackEffect, choice, choices, extra)
        : null
    ));
  }
  return null;
}
function addKnownPower(powerName) {
 if (isActorBuildLocked()) return;
 update("Added power · " + powerName, (next, prof) => {
 if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
 if (!next.powers.some(n => normalizeName(n) === normalizeName(powerName))) {
 next.powers.push(powerName);
 }
 });
}
function addKnownPowerChain(chainRes) {
 if (isActorBuildLocked()) return;
 if (!chainRes || !Array.isArray(chainRes.chain) || !chainRes.chain.length) return;
 const notice = chainRes.unlockNotice || (formatPrerequisiteChainNotice(chainRes));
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
 if (isActorBuildLocked()) return;
 update("Removed power · " + powerName, (next, prof) => {
 if (!Array.isArray(next.powers)) next.powers = [...activePowerNames(prof, next)];
 next.powers = next.powers.filter(n => normalizeName(n) !== normalizeName(powerName));
 });
}
function openCastChooser(kind = "all", trigger = null, powerName = "", opts = null) {
 const dialog = getElementById("castDialog");
 if (!dialog || dialog.open) return;
 const rawActorAdapter = opts?.actorAdapter || opts?.companionActor || null;
 const isReadiedRelease = Boolean(opts?.readiedRelease);
 castDraft = {
 trigger,
 kind,
 powerType: opts?.powerType || "",
 role: powerName ? "" : "All powers",
 powerName,
 stage: powerName ? "options" : "list",
 disableAutoSkip: Boolean(opts?.disableAutoSkip || isReadiedRelease),
 readiedRelease: isReadiedRelease,
 powerPreSpent: Boolean(opts?.powerPreSpent || isReadiedRelease),
 lockedLevel: Number.isFinite(Number(opts?.lockedLevel)) ? Math.max(0, Math.trunc(Number(opts.lockedLevel))) : null,
 skipTurnSlotSpend: Boolean(opts?.skipTurnSlotSpend || isReadiedRelease),
 readiedTrigger: String(opts?.readiedTrigger || "").trim(),
 actorAdapter: rawActorAdapter,
 companionActor: opts?.companionActor || rawActorAdapter,
 onCastComplete: typeof opts?.onCastComplete === "function" ? opts.onCastComplete : null
 };
 renderCastChooser();
 dialog.showModal();
}
function formatPowerCompactSummary(power, stats = null, profile = null, session = null) {
 if (!power || typeof power !== "object") return "";
 let effStats = stats;
 if (!effStats && profile && (power.combat || power.forcedMove)) {
 const cStats = castingStats(profile, session);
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
 const scaledList = (profile)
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
 if (effStats?.forcedMove?.compactLabel) parts.push(effStats.forcedMove.compactLabel);
 const effSum = summarizePowerEffects(power.effects, "", power.level || 0);
 if (effSum && !parts.some(p => p.toLowerCase().includes(effSum.toLowerCase()))) parts.push(effSum);
 if (!parts.length && Array.isArray(power.roles) && power.roles.length) {
 parts.push(power.roles.join(" · "));
 }
 return parts.join(" · ");
}
function isLongerCastingPeriod(power) {
 return Boolean(power && (power.castingPeriod === "Minute" || power.castingPeriod === "Hour"));
}
function isSpecialCastingPeriod(power) {
 return Boolean(power && power.castingPeriod === "None");
}
function isAttackActionRiderPower(power) {
 return Boolean(power && (
 power.castingTimingKind === "attackActionRider" ||
 (power.castingPeriod === "None" && power.weaponRider && typeof power.weaponRider === "object")
 ));
}
function powerCastingModes(power) {
 return Array.isArray(power?.castingModes)
 ? power.castingModes.filter(m => m && typeof m === "object" && m.castingPeriod)
 : [];
}
function powerMatchesCastingPeriod(power, period) {
 if (!power || !period) return false;
 if (power.castingPeriod === period) return true;
 return powerCastingModes(power).some(m => m.castingPeriod === period);
}
function powerMatchesCastingZone(power, zone) {
 if (!power || !zone) return false;
 if (zone === "Special" || zone === "Longer") return isLongerCastingPeriod(power);
 if (isAttackActionRiderPower(power)) return false;
 return powerMatchesCastingPeriod(power, zone);
}
function isLongerOrSpecialCastingPeriod(power) {
 return Boolean(power && !["Action", "BonusAction", "Reaction"].includes(power.castingPeriod));
}
function normalizeLongerCastingTimeLabel(power) {
 const modes = powerCastingModes(power);
 if (power?.castingPeriod === "None" && modes.length) {
 const longerMode = modes.find(m => m.castingPeriod === "Minute" || m.castingPeriod === "Hour");
 if (longerMode) return String(longerMode.castingPeriodText || (longerMode.castingPeriod === "Hour" ? "1 hour" : "1 minute")).trim();
 }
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
function summarizeLongerCastingPowers(powersList) {
 const list = Array.isArray(powersList) ? powersList.filter(isLongerCastingPeriod) : [];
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
function summarizeLongerCastingTimes(powersList) {
 return summarizeLongerCastingPowers(powersList);
}
function filteredCastPowers(profile, kind, session = null, powerType = "") {
 const all = knownPowerRecords(profile, powerType || "", session);
 if (kind === "all") return all;
 if (kind === "Special" || kind === "Longer") return all.filter(isLongerCastingPeriod);
 if (kind === "BonusAction" && (resolveCastingEffects(profile, session).castingModifiers || []).some(m => m.enablesBonusActionCast)) {
 return all.filter(p => powerMatchesCastingPeriod(p, "BonusAction") || (p.type === "Force" && powerMatchesCastingPeriod(p, "Action")));
 }
 return all.filter(p => powerMatchesCastingPeriod(p, kind));
}
const SW5E_MIN_ROLL_THRESHOLD = { 4: 2, 6: 2, 8: 3, 10: 4, 12: 5, 20: 8 };
const ABILITY_FULL_NAME_MAP = { str: "Strength", strength: "Strength", dex: "Dexterity", dexterity: "Dexterity", con: "Constitution", constitution: "Constitution", int: "Intelligence", intelligence: "Intelligence", wis: "Wisdom", wisdom: "Wisdom", cha: "Charisma", charisma: "Charisma" };
function canonicalAbilityName(raw) {
 const s = String(raw || "").trim();
 if (!s) return "";
 return ABILITY_FULL_NAME_MAP[s.toLowerCase()] || s;
}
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
 if (scope.hasForcedMove && !(power.forcedMove && typeof power.forcedMove === "object")) return false;
 if (Array.isArray(scope.forcedMoveDirections) && scope.forcedMoveDirections.length) {
 const fd = String(power.forcedMove?.direction || "");
 if (!fd || !scope.forcedMoveDirections.some(d => d === fd || (fd === "pushOrPull" && (d === "push" || d === "pull")))) return false;
 }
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
 if (scope.requiresAttack) {
 const isAutoHit = combat.delivery === "auto" || combat.delivery === "Automatic Hit";
 const hasAtk = !isAutoHit && Boolean(combat.hasAttack || combat.delivery === "attack" || combat.delivery === "weapon_attack");
 if (!hasAtk) return false;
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
 const abFull = canonicalAbilityName(ab);
 modLabel = signed(modAdd) + (mult !== 1 ? (" (" + mult + "×" + abFull + ")") : (" " + abFull));
 }
 const rollDiceStr = (diceCount > 0 && dieSize > 0) ? (diceCount + "d" + dieSize) : "";
 const rollFormulaStr = rollDiceStr
 ? (rollDiceStr + (flat > 0 ? (" + " + flat) : (flat < 0 ? (" − " + Math.abs(flat)) : "")))
 : (flat ? String(flat) : "");
 let resolvedLabel = rawRoll.label || "";
 if (rawRoll.scaledLabel) {
 const rollScaling = rawRoll.castScaling || power?.effects?.castScaling || null;
 const rollExtra = {
 ...(rollDiceStr ? { rollDice: rollDiceStr } : {}),
 ...(rollFormulaStr ? { rollFormula: rollFormulaStr } : {}),
 ...(Number.isFinite(flat) ? { rollFlat: String(flat) } : {})
 };
 resolvedLabel = formatCastScaledText(rawRoll.scaledLabel, rollScaling, castLevel, rawRoll.label || "", rollExtra, profile || { level: charLvl });
 }
 if (resolvedLabel) {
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
 hasScaling,
 ...(rawRoll.phase ? { phase: rawRoll.phase } : {}),
 ...(rawRoll.trigger ? { trigger: rawRoll.trigger } : {}),
 ...(rawRoll.doublesOnCrit !== undefined ? { doublesOnCrit: Boolean(rawRoll.doublesOnCrit) } : {})
 };
}
function _spaceModLabel(s) {
 return String(s || "").trim().replace(/^([+\u2212-])\s*(\S)/, (_, op, ch) => (op === "-" ? "\u2212" : op) + " " + ch);
}
function _fmtGroupedModRoll(comps, mods, bonus, dt) {
 const dExpr = formatGroupedDamageNotation(comps, { includeType: false });
 if (!dExpr && !bonus) return "";
 const mPart = mods.length ? (" " + mods.join(" ")) : "";
 const bPart = bonus > 0 ? (" + " + bonus) : (bonus < 0 ? (" \u2212 " + Math.abs(bonus)) : "");
 const out = dExpr ? (dExpr + mPart + bPart) : (bonus < 0 ? ("\u2212" + Math.abs(bonus)) : String(bonus));
 return (out + (dt ? " " + dt : "")).trim();
}
function formatPowerRollText(r, extraFlat = 0) {
 const totalFlat = (r.flat || 0) + (r.extraBonus || 0) + (extraFlat || 0);
 if (r && !(r.diceCount > 0) && r.dieSize > 0 && (totalFlat + (r.modAdd || 0)) === 0) return "";
 const typeLabel = r.kind === "healing" ? "healing" : (r.kind === "tempHP" ? "temp HP" : (r.kind === "reduction" ? "damage reduction" : (r.kind === "hpPool" ? "HP pool" : (r.kind === "maxHP" ? (r.damageType || "max & current HP") : ((r.kind === "penalty" || r.kind === "bonus") ? (r.damageType || "") : (r.damageType === "weapon" ? "weapon damage" : (r.damageType === "chosen" ? "chosen damage" : r.damageType)))))));
 const hasDice = r.diceCount > 0 && r.dieSize > 0;
 if (r.kind !== "penalty" && r.kind !== "bonus") {
 const flatVal = hasDice ? totalFlat : (totalFlat + (r.modAdd || 0));
 if (!hasDice && !flatVal) return r.label || "";
 const comp = { count: hasDice ? r.diceCount : 0, die: hasDice ? r.dieSize : 0, bonus: 0, damageType: typeLabel, minRollPerDie: hasDice && r.minPerDie > 0 ? r.minPerDie : 0 };
 return _fmtGroupedModRoll([comp], (hasDice && r.modLabel) ? [_spaceModLabel(r.modLabel)] : [], flatVal, typeLabel);
 }
 const flat0 = totalFlat + (r.modAdd || 0);
 if (!hasDice) return flat0 ? ((flat0 < 0 ? "\u2212" + Math.abs(flat0) : String(flat0)) + (typeLabel ? " " + typeLabel : "")) : (r.label || "");
 const diceStr = r.minPerDie > 0 ? formatDiceWithMin(r.diceCount, r.dieSize, r.minPerDie) : ((r.kind === "penalty" ? "\u2212" : "+") + r.diceCount + "d" + r.dieSize);
 const modPart = r.modLabel ? (" " + _spaceModLabel(r.modLabel)) : "";
 const flatPart = totalFlat > 0 ? (" + " + totalFlat) : (totalFlat < 0 ? (" \u2212 " + Math.abs(totalFlat)) : "");
 return (diceStr + modPart + flatPart + (typeLabel ? " " + typeLabel : "")).trim();
}
function formatPowerRollsNotation(rolls, surgeBonus = 0, healBonus = 0) {
 const list = Array.isArray(rolls) ? rolls : [];
 if (!list.length) return "";
 if (list.length === 1) {
 const r0 = list[0];
 return formatPowerRollText(r0, r0?.kind === "damage" ? surgeBonus : (r0?.kind === "healing" ? healBonus : 0));
 }
 const canGroupAll = typeof formatGroupedDamageNotation === "function" && list.every(r =>
 r && r.kind === "damage" && ((r.diceCount > 0 && r.dieSize > 0) || ((r.flat || 0) + (r.extraBonus || 0) + (r.modAdd || 0)) !== 0)
 );
 if (canGroupAll && new Set(list.map(r => String(r.label || "").trim().toLowerCase())).size <= 1) {
 const groups = new Map();
 list.forEach((r, idx) => {
 const hasDice = r.diceCount > 0 && r.dieSize > 0;
 const dt = r.damageType === "weapon" ? "weapon damage" : (r.damageType === "chosen" ? "chosen damage" : (r.damageType || ""));
 const key = dt.trim().toLowerCase();
 if (!groups.has(key)) groups.set(key, { dt, comps: [], mods: [], bonus: 0 });
 const g = groups.get(key);
 g.comps.push({ count: hasDice ? r.diceCount : 0, die: hasDice ? r.dieSize : 0, bonus: 0, damageType: dt, minRollPerDie: hasDice && r.minPerDie > 0 ? r.minPerDie : 0 });
 if (hasDice && r.modLabel) g.mods.push(_spaceModLabel(r.modLabel));
 g.bonus += (r.flat || 0) + (r.extraBonus || 0) + (idx === 0 ? (surgeBonus || 0) : 0) + (hasDice ? 0 : (r.modAdd || 0));
 });
 return Array.from(groups.values()).map(g => _fmtGroupedModRoll(g.comps, g.mods, g.bonus, g.dt)).filter(Boolean).join(" + ");
 }
 let appliedDmg = false, appliedHeal = false;
 return list.map(r => {
 let extra = 0;
 if (r?.kind === "damage" && !appliedDmg && surgeBonus) { extra = surgeBonus; appliedDmg = true; }
 else if (r?.kind === "healing" && !appliedHeal && healBonus) { extra = healBonus; appliedHeal = true; }
 return formatPowerRollText(r, extra);
 }).filter(Boolean).join(" + ");
}
function resolveActivePowerAttackBonusDice(profile, session) {
 if (!profile || !session) {
 return { dice: [], breakdown: [] };
 }
 const cEff = resolveCombatEffects(profile, session);
 const mods = (cEff && Array.isArray(cEff.attackDamageMods)) ? cEff.attackDamageMods : [];
 const fmtTok = v => (typeof v === "string" && v.includes("{"))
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
 const dice = applyHeadlineAttackBonusDice(headDice, breakdown);
 return { dice, breakdown };
}
function resolvePowerCombatStats(power, castLevel, casting, profile, session) {
 const combat = power.combat || {};
 let pNums = powerCastingNumbers(casting, power, profile, session);
 const lvl = Number.isFinite(castLevel) ? castLevel : (power.level || 0);
 const charLvl = profile?.level || 1;
 const scores = effectiveScores(profile, session);
 const castEff = resolveCastingEffects(profile, session);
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
 const powOv = getElementOverride(session, "power", power.name, power.name);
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
 const saveEffectOverrideMod = (resolveCastingEffects(profile, session)?.castingModifiers || []).find(m => m.saveEffectOverride && matchesCastingScope(m.castingScope, power, combat.rolls || [], lvl));
 const effSaveEffect = saveEffectOverrideMod?.saveEffectOverride || combat.saveEffect;
 let delivery = "";
 let deliverySub = "";
 let deliveryLabel = "";
 if (combat.delivery === "save" && combat.saveAbility) {
 const abFull = combat.saveAbility.split(/\s+or\s+/i)
 .map(canonicalAbilityName)
 .filter(Boolean)
 .join(" or ");
 delivery = abFull + " Save DC " + pNums.dc;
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
 const cPow = session ? conditionState(session, profile) : null;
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
 ? ((resolveDefenseEffects(profile, session).combatTraits.some(ct => ct.kind === "noProneCloseRangedDisadv"))
 ? ""
 : "Prone: disadvantage within 30 ft")
 : "";
 const riderSaveNote = combat.saveAbility
 ? (combat.saveAbility.split(/\s+or\s+/i).map(canonicalAbilityName).filter(Boolean).join(" or ") + " Save DC " + pNums.dc + (combat.saveEffect === "half" ? " (half on success)" : ""))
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
 ? ("Weapon attack + " + combat.saveAbility.split(/\s+or\s+/i).map(canonicalAbilityName).filter(Boolean).join(" or ") + " Save DC " + pNums.dc)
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
 if (hasElementRestrictionBypass(session, "power", power.name, power.name, "any")) hasManualOverride = true;
 }
 const hasScaling = rolls.some(r => r.hasScaling);
 let hasBogan = false;
 let hasAshla = false;
 let powerSurge = null;
 let powerAdept = null;
 let maxHealingDice = false;
 const activeModifierNotes = [];
 let fmBonus = 0;
 const fmSources = [];
 for (const mod of (castEff.castingModifiers || [])) {
 if (!matchesCastingScope(mod.castingScope, power, rolls, lvl)) continue;
 const fmAdd = Number(mod.forcedMoveBonusFeet);
 if (Number.isFinite(fmAdd) && fmAdd > 0) {
 const fmLbl = mod.label || mod.sourceName || "Feature";
 if (!fmSources.some(s => s.label === fmLbl)) { fmBonus += fmAdd; fmSources.push({ label: fmLbl, value: fmAdd }); }
 }
 if (mod.kind === "minRollThreshold") {
 hasBogan = true;
 } else if (mod.kind === "ashlaBonusHP") {
 hasAshla = true;
 } else if (mod.kind === "powerSurge") {
 const surgeRes = characterResources(profile, session).find(r => r.id === (mod.resourceId || "power_surge"));
 const primaryDmgType = rolls.find(r => r.kind === "damage")?.damageType || "force";
 const surgeLvl = (mod.source?.className)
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
 ? Number((effectiveRageStats(profile, session).rageDamage) || 2)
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
 if (mod.riderGate && typeof mod.riderGate === "object") continue;
 const mTitle = mod.label || mod.sourceName;
 const mText = mod.text || "";
 if (!activeModifierNotes.some(x => x.title === mTitle && x.text === mText)) {
 activeModifierNotes.push({ title: mTitle, text: mText, castingScope: mod.castingScope || null, sourceKind: mod.source?.kind || "", sourceObj: mod.source || null });
 }
 }
 }
 for (const r of rolls) {
 if (r.kind !== "damage" || !(r.diceCount > 0 && r.dieSize > 0)) continue;
 let mpd = 0;
 if (hasBogan && SW5E_MIN_ROLL_THRESHOLD[r.dieSize]) mpd = Math.max(mpd, SW5E_MIN_ROLL_THRESHOLD[r.dieSize]);
 if (powerAdept && powerAdept.minDieValue > 0) mpd = Math.max(mpd, powerAdept.minDieValue);
 if (mpd > 0) r.minPerDie = mpd;
 }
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
 const cEffPow = (profile) ? resolveCombatEffects(profile, session) : null;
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
 attackBreakdown = [{ label: canonicalAbilityName(abName), value: abMod }, ...(profVal ? [{ label: "Proficiency", value: profVal }] : [])];
 const rem = toHit - abMod - profVal;
 if (rem) attackBreakdown.push({ label: (powOv && Number(powOv.toHitBonus) === rem) ? "Manual" : "Bonus", value: rem });
 }
 const fmtTok = v => (typeof v === "string" && v.includes("{")) ? interpolateRuleTokens(v, profile, session) : String(v || "").trim();
 const headDice = [], atkNotes = [];
 for (const am of powerAttackDamageMods) {
 if (!am.attackBonusDie) continue;
 const pDie = parseHeadlineAttackBonusDieMod(am, fmtTok);
 if (pDie) headDice.push(pDie);
 else { const abd = fmtTok(am.attackBonusDie); if (abd) atkNotes.push(`${am.label || am.sourceName}: ${("+-\u2212".includes(abd[0]) ? abd : "+" + abd)} to attack rolls`); }
 }
 attackBonusDice = applyHeadlineAttackBonusDice(headDice, attackBreakdown);
 toHitDisplay = formatToHitDisplay(toHit, attackBonusDice);
 if (attackBonusDice.length && combat.attackMode && combat.attackKind) {
 const lbl = combat.attackMode[0].toUpperCase() + combat.attackMode.slice(1) + " " + (combat.attackKind === "tech" ? "Tech" : "Force") + " Attack ";
 if (combat.delivery === "attack") delivery = lbl + toHitDisplay;
 else if (combat.delivery === "save" && combat.hasAttack) deliverySub = deliverySub.replace(lbl + signed(toHit), lbl + toHitDisplay);
 }
 if (atkNotes.length) deliverySub = [deliverySub, ...atkNotes].filter(Boolean).join(" · ");
 }
 let forcedMove = null;
 const fmRaw = power.forcedMove && typeof power.forcedMove === "object" ? power.forcedMove : null;
 if (fmRaw) {
 let baseFt = Number(fmRaw.distanceFeet) || 0;
 const bySize = fmRaw.bySize ? { ...fmRaw.bySize } : null;
 if (fmRaw.cantripScaling && bySize) {
 for (const [tLv, ov] of Object.entries(fmRaw.cantripScaling).sort((a, b) => Number(a[0]) - Number(b[0]))) {
 if (charLvl >= Number(tLv)) Object.assign(bySize, ov);
 }
 if (Number.isFinite(Number(bySize.Medium))) baseFt = Number(bySize.Medium);
 }
 if (fmRaw.upcastStepLevels > 0 && fmRaw.upcastBonusFeet > 0) {
 const uBase = Number.isFinite(Number(fmRaw.upcastBaseLevel)) ? Number(fmRaw.upcastBaseLevel) : (power.level || 0);
 if (lvl > uBase) baseFt += Math.floor((lvl - uBase) / fmRaw.upcastStepLevels) * fmRaw.upcastBonusFeet;
 }
 if (profile) {
 for (const ct of (resolveDefenseEffects(profile, session)?.combatTraits || [])) {
 if (ct?.kind === "forcedMoveAdvantage" && Number(ct.value) > 0) {
 const sLbl = ct.sourceName || ct.source?.name || "Feature";
 if (!fmSources.some(s => s.label === sLbl)) { fmBonus += Number(ct.value); fmSources.push({ label: sLbl, value: Number(ct.value) }); }
 }
 }
 }
 const effFt = baseFt + fmBonus;
 const effBySize = bySize ? Object.fromEntries(Object.entries(bySize).map(([k, v]) => [k, Number(v) + fmBonus])) : null;
 const dir = fmRaw.direction || "push";
 const dirLbl = dir === "pull" ? "Pull" : (dir === "pushOrPull" ? "Push/pull" : "Push");
 forcedMove = { direction: dir, dirLabel: dirLbl, baseFeet: baseFt, bonusFeet: fmBonus, effectiveFeet: effFt, sources: fmSources, bySize: effBySize, maxSize: fmRaw.maxSize || "", willingOnly: Boolean(fmRaw.willingOnly), optionalChoice: Boolean(fmRaw.optionalChoice), compactLabel: dirLbl + " " + effFt + " ft" };
 }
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
 activeModifierNotes,
 forcedMove,
 effectiveForcedMoveFeet: forcedMove ? forcedMove.effectiveFeet : 0
 };
}
const parsePowerCombatStats = resolvePowerCombatStats;
function relevantCastingNotes(profile, session, power, stats, castLevel = null) {
 const all = resolveContextualNotes(profile, session, "casting") || [];
 const rolls = stats?.rolls || [];
 const lvl = Number.isFinite(castLevel) ? castLevel : (power.level || 0);
 const fecPillKeys = new Set(
 (applicableForceEmpoweredOptions(profile, session, power))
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
function isCounterCastPower(power) {
 return Boolean(power && typeof power === "object" && power.reactionModifierKind === "counterCast");
}
function classifyPowerForCastingRider(power, stats = null) {
 const c = power?.combat || {};
 const hasAttack = Boolean(c.delivery !== "auto" && c.delivery !== "Automatic Hit" && (c.hasAttack || c.delivery === "attack" || c.delivery === "weapon_attack" || (stats && stats.delivery !== "Automatic Hit" && (stats.toHit != null || stats.deliveryKind === "attack" || stats.isWeaponAttackPower))));
 const hasSave = Boolean(c.hasSave || c.delivery === "save" || c.saveAbility);
 const hasCheck = Boolean(c.hasCheck || c.delivery === "check" || c.contestedCheck || isCounterCastPower(power));
 const rolls = (stats?.rolls?.length ? stats.rolls : c.rolls) || [];
 const hasDieRoll = rolls.some(r => (Number(r?.diceCount) || 0) > 0 && (Number(r?.dieSize) || 0) > 0);
 return { hasAttack, hasSave, hasCheck, hasDieRoll, isAttackOrSave: hasAttack || hasSave, isNoCheckAttackOrSaveDie: !hasCheck && !hasAttack && !hasSave && hasDieRoll };
}
function renderCastChooser() {
 if (typeof renderCastChooserImpl === "function") {
  if (typeof resolveDamageRiders !== "function" && typeof ensureTurnEconomyLoaded === "function") {
   ensureTurnEconomyLoaded()?.then?.(() => {
    if (typeof renderCastChooserImpl === "function" && castDraft && getElementById("castDialog")?.open) {
     renderCastChooserImpl();
    }
   })?.catch?.(() => {});
  }
  return renderCastChooserImpl();
 }
 if (typeof ensurePlaySurfaceLoaded === "function") {
  getElementById("castBody")?.replaceChildren?.();
  if (typeof ensureTurnEconomyLoaded === "function") ensureTurnEconomyLoaded()?.catch?.(() => {});
  return ensurePlaySurfaceLoaded().then(() => {
   if (typeof renderCastChooserImpl === "function" && castDraft && getElementById("castDialog")?.open) {
    return renderCastChooserImpl();
   }
   return null;
  }).catch(() => null);
 }
 return null;
}
function renderTypedPowerList(profile, session, powerType, listId, metaId, searchId) {
 if (typeof renderTypedPowerListImpl === "function") {
  return renderTypedPowerListImpl(profile, session, powerType, listId, metaId, searchId);
 }
 if (typeof ensurePlaySurfaceLoaded === "function") {
  return ensurePlaySurfaceLoaded().then(() => {
   if (typeof renderTypedPowerListImpl !== "function") return;
   if (typeof app !== "undefined" && app?.character && (app.character.profile !== profile || app.character.session !== session)) return;
   renderTypedPowerListImpl(profile, session, powerType, listId, metaId, searchId);
  }).catch(() => {});
 }
 return undefined;
}
function renderPowerManager(profile, session) {
 const buildLocked = isActorBuildLocked();
 const openForceBtn = getElementById("openForcePowerCatalog");
 const openTechBtn = getElementById("openTechPowerCatalog");
 if (openForceBtn) openForceBtn.hidden = buildLocked;
 if (openTechBtn) openTechBtn.hidden = buildLocked;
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
 return withEffectCache(run);
}
function _renderPowerLibraryInner() {
 if (typeof renderPowerLibraryShell === "function") return renderPowerLibraryShell();
}
function openPowerLibrary(type, trigger = null) {
 if (isActorBuildLocked()) return;
 const capturedTrigger = trigger || (typeof document !== "undefined" ? document.activeElement : null) || null;
 const deps = [];
 if (typeof buildLibraryTaxonomyTree !== "function" && typeof loadLazyScript === "function") {
 deps.push(loadLazyScript("application/library-shell.js"));
 }
 if (typeof SW5E_POWERS === "undefined" && typeof ensureLazyCatalogs === "function") {
 deps.push(ensureLazyCatalogs(["powers"]));
 }
 if (typeof wireCastingDialogsImpl !== "function" && typeof ensurePlaySurfaceLoaded === "function") {
 deps.push(ensurePlaySurfaceLoaded());
 }
 if (deps.length) {
 return Promise.all(deps).then(() => openPowerLibrary(type, capturedTrigger));
 }
 _powerLibraryTrigger = capturedTrigger;
 powerLibraryType = type;
 powerLibraryPage = 0;
 powerLibraryState.taxonomyPath = [];
 powerLibraryState.expandedPaths = new Set();
 powerLibraryState.sidebarCollapsed = Boolean(typeof window !== "undefined" && window.innerWidth <= 760);
 const search = getElementById("powerSearch");
 if (search) search.value = "";
 const timingEl = getElementById("powerTimingFilter");
 if (timingEl) timingEl.value = "";
 const sortEl = getElementById("powerSort");
 if (sortEl) sortEl.value = "available";
 const avEl = getElementById("powerAvailableOnly");
 if (avEl) avEl.setAttribute("aria-pressed", "false");
 renderPowerLibrary();
 if (typeof wireCastingDialogsImpl === "function") wireCastingDialogsImpl();
 getElementById("powerCatalog")?.showModal();
 search?.focus();
}
function wireCasting() {
  getElementById("openForcePowerCatalog")?.addEventListener("click", ev => openPowerLibrary("Force", ev.currentTarget));
  getElementById("openTechPowerCatalog")?.addEventListener("click", ev => openPowerLibrary("Tech", ev.currentTarget));
  for (const id of ["knownForceSearch", "knownTechSearch"]) {
    getElementById(id)?.addEventListener("input", () => renderPowerManager(app.character.profile, app.character.session));
  }
  if (typeof wireCastingDialogsImpl === "function") {
    wireCastingDialogsImpl();
  }
}

function areCastOptionsInnateOnly(castOpts) {
 const opts = Array.isArray(castOpts) ? castOpts : [];
 return opts.length > 0 && opts.every(o => Boolean(o?.isInnateAtWill || (o?.freeCastId && !(Number(o?.cost) > 0))));
}
const _POWER_UPCAST_PARA_RE = /^(?:\*{1,3}|_{1,3})?\s*(?:Overcharge\s+(?:Tech|Force)|Force\s+Potency|At\s+Higher\s+Levels)\b/i;
function stripPowerUpcastProse(text, power = null) {
 const raw = String(text || "");
 if (!raw) return "";
 if (power && (Number(power.level) || 0) <= 0) return raw;
 const paras = raw.split(/\n\s*\n/);
 const kept = paras.filter(p => !_POWER_UPCAST_PARA_RE.test(p.trim()));
 return kept.join("\n\n").trim();
}
function actorCreatureTypes(profile, session = null) {
 const types = new Set();
 const defEff = resolveDefenseEffects(profile, session);
 for (const br of (defEff?.biologyRules || [])) {
  const k = String(br?.kind || "").trim().toLowerCase();
  if (k === "droid" || k === "construct") types.add(k);
 }
 const sp = speciesRecord(profile?.species);
 for (const e of (sp?.effects || [])) {
  if (e && e.type === "biologyRule") {
   const k = String(e.kind || "").trim().toLowerCase();
   if (k === "droid" || k === "construct") types.add(k);
  }
 }
 const rawTypeStr = [
  profile?.statblock?.creatureType,
  profile?.statblock?.type,
  profile?.creatureType
 ].filter(Boolean).join(" ").toLowerCase();
 if (rawTypeStr) {
  for (const tok of rawTypeStr.split(/[^a-z]+/).filter(Boolean)) {
   types.add(tok);
  }
 }
 if (!types.size && !profile?.isStatblock) types.add("humanoid");
 return [...types];
}
function powerBiologyEligibleForSelf(power, profile, session = null) {
 if (!power || typeof power !== "object") return false;
 const targetTypes = Array.isArray(power.targetCreatureTypes)
  ? power.targetCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
  : [];
 const excludeTypes = Array.isArray(power.excludeCreatureTypes)
  ? power.excludeCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
  : [];
 if (!targetTypes.length && !excludeTypes.length) return true;
 const actorTypes = new Set(actorCreatureTypes(profile, session));
 if (targetTypes.length && !targetTypes.some(t => actorTypes.has(t))) return false;
 if (excludeTypes.length && excludeTypes.some(t => actorTypes.has(t))) return false;
 return true;
}
function _formatCreatureTypesTargetLabel(types) {
 const clean = (Array.isArray(types) ? types : [])
  .map(t => String(t || "").trim().toLowerCase())
  .filter(Boolean);
 if (!clean.length) return "Allies";
 const first = clean[0].charAt(0).toUpperCase() + clean[0].slice(1);
 if (clean.length === 1) return first;
 if (clean.length === 2) return first + " or " + clean[1];
 return first + ", " + clean.slice(1, -1).join(", ") + ", or " + clean[clean.length - 1];
}
function resolvePowerDefaultTargetMode(power, profile, session = null) {
 const scope = String(power?.targetScope || "any");
 const targetCreatureTypes = Array.isArray(power?.targetCreatureTypes)
  ? power.targetCreatureTypes.map(t => String(t || "").trim().toLowerCase()).filter(Boolean)
  : [];
 const casterEligible = powerBiologyEligibleForSelf(power, profile, session);
 const allyTargetLabel = _formatCreatureTypesTargetLabel(targetCreatureTypes);
 if (scope === "selfOrAllies") {
  return {
   defaultMode: casterEligible ? "self" : "allies",
   casterEligible,
   targetCreatureTypes,
   allyTargetLabel
  };
 }
 return {
  defaultMode: scope,
  casterEligible,
  targetCreatureTypes,
  allyTargetLabel
 };
}
function formatInnatePowerRecharge(r) {
 const k = String(r || "").trim().toLowerCase();
 return k === "short" ? "Short Rest" : (k === "shortorlong" || k === "short_or_long" || k === "any" ? "Short or Long Rest" : "Long Rest");
}
function formatSinglePowerCadence(profile, session, p, pre = null) {
 if (!p?.name) return "";
 const key = normalizeName(p.name);
 const gp = (pre?.grantedByName || resolveGrantedPowers(profile, session).byName)?.get(key);
 if (gp?.freeCasts > 0) return (gp.freeCasts === 1 ? "once per " : gp.freeCasts + " per ") + formatInnatePowerRecharge(gp.recharge);
 if (gp?.atWill) return "At-will";
 const sb = pre?.sbInnateUses !== undefined ? pre.sbInnateUses : (isStatblockProfile(profile) ? statblockInnateCastingUses(profile, session) : null);
 const e = sb?.byName?.get(key);
 if (e?.max > 0) return e.max + "/day";
 if (sb?.atWillSet?.has(key)) return "At-will";
 const o = powerCastOptions(profile, session, p);
 if (areCastOptionsInnateOnly(o)) {
  if (o.some(x => x?.isInnateAtWill)) return "At-will";
  const fc = o.find(x => x?.freeCastId && x.freeMax > 0);
  if (fc) return fc.freeMax === 1 ? "once per Long Rest" : fc.freeMax + " per Long Rest";
 }
 return "";
}
