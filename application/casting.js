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
function formatFecOptionCostLabel(opt, castLevel) {
 const lvl = Number.isFinite(Number(castLevel)) ? Number(castLevel) : 0;
 const c = typeof opt?.spec?.cost === "function" ? opt.spec.cost(lvl) : (Number(opt?.fpCost) || 1);
 return "+" + c + " " + (c === 1 ? "point" : "points");
}
function _resolveExtendedDurationFecSpec(profile, session, fecNames) {
 if (!Array.isArray(fecNames) || !fecNames.length) return null;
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
function splashFecCapStats(profile, session) {
 if (!profile) return { active: false, max: 0, spent: 0, remaining: 0 };
 const pool = (resolveResourceEffects(profile, session).pools || []).find(p => p.id === "splash_consular_fec");
 if (!pool) return { active: false, max: 0, spent: 0, remaining: 0 };
 const scores = effectiveScores(profile, session);
 const max = evaluateResourceMax(pool.max, profile, scores, {});
 const spent = Math.max(0, Number(session?.spent?.splash_consular_fec) || 0);
 return { active: max > 0, max, spent, remaining: Math.max(0, max - spent) };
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
 const engLvl = (profile) ? classLevelOf(profile, "Engineer") : 0;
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
 if (!profile || !power) return [];
 const grants = resolveGrantedActions(profile, session) || [];
 const effLvl = Number.isFinite(Number(castLevel)) ? Number(castLevel) : (power.level || 0);
 let rolls = Array.isArray(stats?.rolls) ? stats.rolls : null;
 if (!rolls) {
 const computed = resolvePowerCombatStats(power, effLvl, castingStats(profile, session), profile, session);
 rolls = Array.isArray(computed?.rolls) ? computed.rolls : [];
 }
 const out = [];
 const seen = new Set();
 for (const ga of grants) {
 if (!ga || !ga.routedToCastDialog || !ga.castModifier) continue;
 const key = normalizeName(ga.name);
 if (!key || seen.has(key)) continue;
 if (!matchesCastingScope(ga.castingScope, power, rolls, effLvl)) continue;
 seen.add(key);
 const rawShort = String(ga.castModifier.shortEffect || ga.summary || "").trim();
 const shortEffect = rawShort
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
 undo: () => undo(),
 onCast: null,
 onAfterCast: null,
 onAfterEquipmentChange: null,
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
 getCompanionTurnEconomyById: typeof src.getCompanionTurnEconomyById === "function" ? () => src.getCompanionTurnEconomyById() : null,
 canUseActionZone: typeof src.canUseActionZone === "function" ? (zone, extraOpts) => src.canUseActionZone(zone, extraOpts) : null,
 update: hasUpdate ? (label, mutator, meta) => src.update(label, mutator, meta) : null,
 resolveCastWithTargets: typeof src.resolveCastWithTargets === "function"
 ? (label, mutator, targetIds, actionSpec) => src.resolveCastWithTargets(label, mutator, targetIds, actionSpec)
 : null,
 undo: typeof src.undo === "function" ? () => src.undo() : (hasLegacyOnCast ? () => undo() : null),
 onCast: hasLegacyOnCast ? (...args) => src.onCast(...args) : null,
 onAfterCast: typeof src.onAfterCast === "function" ? meta => src.onAfterCast(meta) : null,
 onAfterEquipmentChange: typeof src.onAfterEquipmentChange === "function" ? meta => src.onAfterEquipmentChange(meta) : null,
 onEndConcentration: typeof src.onEndConcentration === "function" ? targetName => src.onEndConcentration(targetName) : null,
 onAfterUndo: typeof src.onAfterUndo === "function" ? () => src.onAfterUndo() : null
 };
}
const CAST_ALLY_TARGET_SCOPES = new Set(["allies", "selfOrAllies", "selfAndAllies", "any"]);
function resolveCastCompanionTargetSpec(power) {
 if (!power || typeof power !== "object") {
 return {
 eligible: false,
 targetScope: "",
 cleanseConditions: [],
 creatureTypeFilter: "",
 hasRolledHeal: false,
 hasFlatHeal: false,
 hasTempHp: false,
 hasMaxHp: false
 };
 }
 const targetScope = String(power.targetScope || "").trim();
 const eligible = CAST_ALLY_TARGET_SCOPES.has(targetScope);
 const cleanseSet = new Set();
 for (const ae of (Array.isArray(power.activeEffects) ? power.activeEffects : [])) {
 if (!ae || ae.type !== "conditionRule" || ae.mode !== "endTrigger") continue;
 const conds = Array.isArray(ae.condition) ? ae.condition : (ae.condition ? [ae.condition] : []);
 for (const c of conds) {
 const clean = String(c || "").trim();
 if (clean) cleanseSet.add(clean);
 }
 }
 const creatureTypeFilter = String(power.creatureTypeFilter || "").trim()
 || (Array.isArray(power.targetCreatureTypes) && power.targetCreatureTypes.length ? power.targetCreatureTypes : "");
 const combatRolls = Array.isArray(power.combat?.rolls) ? power.combat.rolls : [];
 const healRolls = combatRolls.filter(r => r && r.kind === "healing");
 const hasRolledHeal = healRolls.some(r => Number(r.diceCount) > 0 && Number(r.dieSize) > 0);
 const hasFlatHeal = !hasRolledHeal && healRolls.some(r => Number(r.flat) > 0);
 const hasTempHp = Boolean(power.effects?.tempHPPerLevel || power.effects?.tempHPBase);
 const hasMaxHp = Boolean(power.effects?.maxHPBase);
 return {
 eligible,
 targetScope,
 cleanseConditions: [...cleanseSet],
 creatureTypeFilter,
 hasRolledHeal,
 hasFlatHeal,
 hasTempHp,
 hasMaxHp
 };
}
function _resolvePowerFlatHealAtLevel(power, castLevel) {
 if (!power || !Array.isArray(power.combat?.rolls)) return 0;
 const hr = power.combat.rolls.find(r => r && r.kind === "healing" && Number(r.flat) > 0 && !(Number(r.diceCount) > 0));
 if (!hr) return 0;
 let total = Number(hr.flat) || 0;
 const sc = hr.scaling;
 if (sc && sc.mode === "upcast_flat" && Number(sc.perStepFlat) > 0) {
 const base = Number(sc.baseLevel) || Number(power.level) || 1;
 const step = Math.max(1, Number(sc.stepLevels) || 1);
 const steps = Math.max(0, Math.floor(((Number(castLevel) || base) - base) / step));
 total += steps * Number(sc.perStepFlat);
 }
 return Math.max(0, Math.floor(total));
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
 const companionBoosts = Array.isArray(extra?.companionBoosts) ? extra.companionBoosts : [];
 const allOnCastMods = companionBoosts.length ? [...onCastModifiers, ...companionBoosts] : onCastModifiers;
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
 const isReadiedRelease = Boolean(extra?.readiedRelease);
 const isPowerPreSpent = Boolean(extra?.powerPreSpent || isReadiedRelease);
 const skipTurnSlotSpend = Boolean(extra?.skipTurnSlotSpend || isReadiedRelease);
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
 : resolveOnCastEffectiveLevel(castLevel, allOnCastMods, power, castingNow);
 const resolvedEffectLevel = Math.max(castLevel || 0, effectiveCastLevel || 0);
 const cost = (freeCastId || isInnateAtWill || isPowerPreSpent ? 0 : (Number.isFinite(extra?.costOverride) ? extra.costOverride : poolStateNow.costForLevel(castLevel))) + fecCost + onCastPointCost;
 const choiceTag = Array.isArray(choices) && choices.length ? " · " + choices.join(", ") : (choice ? " · " + choice : "");
 const fecTag = fecNames.length ? " · " + fecNames.join(" + ") : "";
 const onCastTagNames = [
  ...onCastModifiers.map(m => m.name),
  ...companionBoosts.map(b => (b.companionName ? b.companionName + ": " : "") + (b.grantName || b.name || ""))
 ].filter(Boolean);
 const onCastTag = onCastTagNames.length ? " · " + onCastTagNames.join(" + ") : "";
 const levelLabel = castLevel
 ? (resolvedEffectLevel > castLevel ? ("Level " + castLevel + " → Level " + resolvedEffectLevel) : ("Level " + castLevel))
 : "";
 const costSummary = isPowerPreSpent
 ? (cost > 0 ? "Pre-spent + " + cost + " " + poolType + " points" : "Pre-spent")
 : (freeCastId
 ? (cost > 0 ? "Free cast + " + cost + " " + poolType + " points" : "Free cast")
 : (cost + " " + poolType + " points"));
 const inspTag = extra?.spendInspiration ? " · Inspiration (Advantage)" : "";
 const label = (isReadiedRelease ? "Released readied " : "Cast ") + power.name + (levelLabel ? " (" + levelLabel + " · " + costSummary + ")" : (cost ? " (At-will · " + costSummary + ")" : (isPowerPreSpent ? " (At-will · Pre-spent)" : " (At-will)"))) + fecTag + onCastTag + choiceTag + inspTag;
 const gmTargetResSpec = extra?.gmTargetResolution && typeof extra.gmTargetResolution === "object"
 ? extra.gmTargetResolution
 : null;
 let gmResolutionResult = null;
 const runCastMutator = (next, prof, mutCtx = null) => {
 const activeProfile = prof || profile;
 if (extra?.spendInspiration && canSpendInspiration(activeProfile, next)) next.inspiration = false;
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
 if (!freeCastId && !isPowerPreSpent) {
 const slotPool = resolveCastSlotPool(activeProfile, next, power.type, castLevel);
 if (slotPool) {
 if (!next.spent) next.spent = {};
 next.spent[slotPool.id] = Math.min(slotPool.max, (next.spent[slotPool.id] || 0) + 1);
 }
 const hlcMinCast = highLevelCastingMinLevel(activeProfile, next);
 if ((!slotPool || !isFocus) && hlcMinCast > 0 && castLevel >= hlcMinCast && castLevel <= 9) {
 if (!next.highLevelCasting) next.highLevelCasting = {level4: false, level5: false, level6: false, level7: false, level8: false, level9: false};
 next.highLevelCasting["level" + castLevel] = true;
 }
 }
 if (power.concentration) {
 const castEffConc = resolveCastingEffects(activeProfile, next);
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
 } else {
 const isSamePower = normalizeName(next.concentration) === normalizeName(power.name);
 if (!(isReadiedRelease && isSamePower)) {
 endConcentration(next, "", { reason: isSamePower ? "replaced" : "concentrationBreak", profile });
 }
 next.concentration = power.name;
 }
 }
 const targetCompIds = Array.isArray(extra?.targetCompanionIds)
 ? extra.targetCompanionIds.map(id => String(id || "").trim()).filter(Boolean)
 : [];
 const includesSelf = typeof extra?.includesSelf === "boolean"
 ? extra.includesSelf
 : (extra?.targetScope !== "allies");
 const includesExternalAlly = Boolean(extra?.includesExternalAlly);
 const companionHealAmount = Math.max(0, Math.floor(Number(extra?.companionHealAmount) || 0));
 const ashlaCompanionId = String(extra?.ashlaCompanionId || "").trim();
 let powerTempHpAmount = 0;
 if (power.effects?.tempHPPerLevel && resolvedEffectLevel > 0) {
 powerTempHpAmount = power.effects.tempHPPerLevel * resolvedEffectLevel;
 } else if (power.effects?.tempHPBase) {
 powerTempHpAmount = power.effects.tempHPBase + Math.max(0, resolvedEffectLevel - (power.effects.baseLevel || power.level || 1)) * (power.effects.tempHPPerUpcast || 0);
 }
 if (includesSelf && powerTempHpAmount > 0) {
 setSessionTempHp(next, powerTempHpAmount, {
 name: power.name,
 effectName: power.name,
 durationBound: isEffectTempHpDurationBound(power),
 endsWhenTempHpDepleted: isEffectEndsWhenTempHpDepleted(power),
 profile: activeProfile
 });
 }
 let pcTrackedEffect = null;
 const powerMaxHpGain = power.effects?.maxHPBase
 ? (power.effects.maxHPBase + Math.max(0, resolvedEffectLevel - (power.effects.baseLevel || 1)) * (power.effects.maxHPPerUpcast || 0))
 : 0;
 if (trackEffect && power.ongoing) {
 next.effects = (next.effects || []).filter(e => normalizeName(e.name) !== normalizeName(power.name));
 pcTrackedEffect = buildPowerEffectEntry(power, resolvedEffectLevel, choice, choices, Boolean(power.concentration), activeProfile, next, {
 targetScope: extra?.targetScope || "",
 auraRadius: extra?.auraRadius || "",
 sourceParent: extra?.sourceParent || null,
 animatedWeapons: Array.isArray(extra?.animatedWeapons) ? extra.animatedWeapons : null,
 extendedDuration: Boolean(extendedDurInfo?.extended),
 extendedMaxHours
 });
 if (targetCompIds.length) {
 pcTrackedEffect.ownerTargetCompanionIds = [...targetCompIds];
 pcTrackedEffect.includesExternalAlly = includesExternalAlly;
 }
 next.effects.push(pcTrackedEffect);
 if (includesSelf && powerMaxHpGain > 0) {
 next.hp += powerMaxHpGain;
 }
 }
 if (targetCompIds.length && Array.isArray(next.companions) && typeof applyAllyTargetedOutcomeToCompanion === "function") {
 const castSpec = resolveCastCompanionTargetSpec(power);
 const flatHeal = _resolvePowerFlatHealAtLevel(power, resolvedEffectLevel);
 const effectiveHealAmt = companionHealAmount > 0 ? companionHealAmount : flatHeal;
 const tempDurationBound = isEffectTempHpDurationBound(power);
 const tempDepleteEnds = isEffectEndsWhenTempHpDepleted(power);
 const baseCompEffect = (trackEffect && power.ongoing)
 ? (pcTrackedEffect || buildPowerEffectEntry(power, resolvedEffectLevel, choice, choices, Boolean(power.concentration), activeProfile, next, {
 targetScope: "self",
 auraRadius: extra?.auraRadius || "",
 sourceParent: extra?.sourceParent || null,
 animatedWeapons: Array.isArray(extra?.animatedWeapons) ? extra.animatedWeapons : null,
 extendedDuration: Boolean(extendedDurInfo?.extended),
 extendedMaxHours
 }))
 : null;
 for (const cid of targetCompIds) {
 const comp = next.companions.find(c => c && String(c.id) === cid);
 if (!comp) continue;
 const outcome = {
 ownerName: activeProfile?.name || "Owner",
 ownerEffectId: pcTrackedEffect?.id || "",
 isConcentration: Boolean(power.concentration),
 ownerConcentrationName: power.concentration ? power.name : ""
 };
 if (baseCompEffect) {
 const compEffCopy = structuredClone(baseCompEffect);
 compEffCopy.id = newID();
 delete compEffCopy.ownerTargetCompanionIds;
 delete compEffCopy.includesExternalAlly;
 outcome.effectEntry = compEffCopy;
 }
 if (trackEffect && power.ongoing && powerMaxHpGain > 0) {
 outcome.maxHpDelta = powerMaxHpGain;
 }
 if (effectiveHealAmt > 0) {
 outcome.healAmount = effectiveHealAmt;
 }
 if (powerTempHpAmount > 0) {
 outcome.tempHpAmount = powerTempHpAmount;
 outcome.tempHpName = power.name;
 outcome.tempHpEffectName = power.name;
 outcome.tempHpDurationBound = tempDurationBound;
 outcome.endsWhenTempHpDepleted = tempDepleteEnds;
 }
 if (castSpec.cleanseConditions.length) {
 outcome.cleanseConditions = castSpec.cleanseConditions;
 }
 applyAllyTargetedOutcomeToCompanion(comp, activeProfile, next, outcome);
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
 if (companionBoosts.length && typeof spendCompanionOnPowerCastBoostPure === "function") {
  const compTeMap = mutCtx?.companionTurnEconomyById || extra?.companionTurnEconomyById || null;
  const spentBoostIds = [];
  for (const boost of companionBoosts) {
   const res = spendCompanionOnPowerCastBoostPure(activeProfile, next, boost, {
    mutateInPlace: true, power, castLevel, alreadySpentIds: spentBoostIds,
    ...(compTeMap ? { companionTurnEconomyById: compTeMap } : {})
   });
   if (res?.ok && res.boost?.id) spentBoostIds.push(res.boost.id);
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
 if (castLevel >= 1 && !isTech && power.alignment === "Light") {
 if (extra?.applyAshlaSelf) {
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
 } else if (ashlaCompanionId && Array.isArray(next.companions) && typeof applyAllyTargetedOutcomeToCompanion === "function") {
 const ashlaComp = next.companions.find(c => c && String(c.id) === ashlaCompanionId);
 if (ashlaComp) {
 const prevAshla = Number((ashlaComp.effects || []).find(e => normalizeName(e.name) === "force affinity: ashla")?.value) || 0;
 const ashlaDelta = castLevel - prevAshla;
 const ashlaEntry = conditionEntry("Force Affinity: Ashla", castLevel, false, {
 id: newID(),
 note: "+" + castLevel + " maximum & current HP (1 minute)",
 persistent: false,
 durationSpec: { anchor: "timed", value: 1, unit: "minute" },
 source: { kind: "classFeature", name: "Force Affinity", className: "Consular" }
 });
 applyAllyTargetedOutcomeToCompanion(ashlaComp, activeProfile, next, {
 effectEntry: ashlaEntry,
 maxHpDelta: Math.max(0, ashlaDelta),
 isConcentration: false,
 ownerName: activeProfile?.name || "Owner"
 });
 if (ashlaDelta < 0) {
 const coreAfter = computeCompanionCoreStats(ashlaComp, activeProfile, next);
 const clampedMax = Math.max(1, Math.trunc(Number(coreAfter?.effectiveMaxHp) || 1));
 if ((Number(ashlaComp.hp) || 0) > clampedMax) ashlaComp.hp = clampedMax;
 }
 }
 }
 }
 if (!skipTurnSlotSpend && (adapter.trackReaction || extra?.trackReaction) && power.castingPeriod === "Reaction") {
 next.reactionUsed = true;
 }
 if (extra?.deployObject !== false && typeof deployPowerObjectsIfAny === "function") deployPowerObjectsIfAny(activeProfile, next, power, { slotLevel: resolvedEffectLevel, mode: String(extra?.deployMode || "").trim(), appendLastRoll: true });
 if (!skipTurnSlotSpend && typeof consumePlayerCombatSlotIfActive === "function" && !gmTargetResSpec && !extra?.isGmEmbedded && !adapter?.isGmEmbedded) {
 const rawPeriod = String(extra?.effectiveCastingPeriod || power.castingPeriod || "").toLowerCase();
 const castSlot = rawPeriod.includes("bonus")
 ? "bonus"
 : (rawPeriod.includes("reaction") ? "reaction" : (rawPeriod.includes("action") ? "action" : ""));
 if (castSlot) {
 consumePlayerCombatSlotIfActive(next, activeProfile, castSlot, {
 isPowerCast: true,
 castLevel: Number(castLevel) || 0,
 powerType: String(power.powerType || "").trim().toLowerCase(),
 isWeaponAttackPower: String(power.combat?.delivery || "").trim().toLowerCase() === "weapon_attack"
 });
 }
 }
 if (typeof extra?.onBeforeCommit === "function") extra.onBeforeCommit(next, activeProfile);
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
function describePowerCastingTiming(power, selectedModeId = "") {
 if (!power || typeof power !== "object") {
 return { kind: "standard", label: "", notice: "", requiresCastingConcentration: false, effectiveCastingPeriod: "", modes: [], activeMode: null };
 }
 const cleanText = txt => (typeof stripOrFormatInlineMarkdown === "function"
 ? stripOrFormatInlineMarkdown(String(txt || ""), { singleLine: true })
 : String(txt || "").trim());
 if (isLongerCastingPeriod(power)) {
 const label = cleanText(normalizeLongerCastingTimeLabel(power));
 return {
 kind: "longer",
 label,
 notice: "Longer casting time (" + label + "): spend your action each turn and maintain Concentration while casting (if broken, the power fails without spending points).",
 requiresCastingConcentration: true,
 effectiveCastingPeriod: power.castingPeriod,
 modes: [],
 activeMode: null
 };
 }
 if (isAttackActionRiderPower(power)) {
 const label = cleanText(power.castingPeriodText || "Special (with Attack action)");
 return {
 kind: "attackActionRider",
 label,
 notice: "Attack-action rider: cast simultaneously the first time you take the Attack action on your turn (does not use a longer casting time).",
 requiresCastingConcentration: false,
 effectiveCastingPeriod: "Action",
 modes: [],
 activeMode: null
 };
 }
 const modes = powerCastingModes(power);
 if (modes.length) {
 const activeMode = modes.find(m => m.id === selectedModeId) || modes[0];
 const modeIsLonger = isLongerCastingPeriod(activeMode);
 const label = cleanText(activeMode.castingPeriodText || activeMode.castingPeriod);
 const notice = modeIsLonger
 ? ("Longer casting time (" + label + "): spend your action each turn and maintain Concentration while casting (if broken, the power fails without spending points).")
 : (activeMode.label + (activeMode.summary ? ": " + cleanText(activeMode.summary) : ""));
 return {
 kind: "multiMode",
 label,
 notice,
 requiresCastingConcentration: modeIsLonger,
 effectiveCastingPeriod: activeMode.castingPeriod,
 modes,
 activeMode
 };
 }
 return {
 kind: "standard",
 label: cleanText(power.castingPeriodText || power.castingPeriod || ""),
 notice: "",
 requiresCastingConcentration: false,
 effectiveCastingPeriod: String(power.castingPeriod || ""),
 modes: [],
 activeMode: null
 };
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
 if (!r.modLabel && r.kind !== "penalty" && r.kind !== "bonus") {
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
 const diceStr = (r.minPerDie > 0)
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
 attackBreakdown = [{ label: String(abName).slice(0, 3).toUpperCase(), value: abMod }, ...(profVal ? [{ label: "Proficiency", value: profVal }] : [])];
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
function resolveStep4CastingNotes(profile, session, power, stats, castLevel = null, opts = {}) {
 const o = opts && typeof opts === "object" ? opts : {};
 const ex = new Set();
 if (o.excludeNames) for (const k of o.excludeNames) { const n = normalizeName(k || ""); if (n) ex.add(n); }
 const noDmg = o.damageDealt === false;
 const noMove = o.outcome === "success" || o.outcome === "miss";
 const hasHeal = Boolean(power?.combat?.hasHealing || (power?.roles || []).includes("Healing") || (stats?.rolls || []).some(r => r.kind === "healing"));
 return relevantCastingNotes(profile, session, power, stats, castLevel).filter(n => {
  const sc = n?.castingScope || {};
  if (noDmg && (sc.hasDamage || (Array.isArray(sc.damageTypes) && sc.damageTypes.length) || (sc.hasDamageOrHealing && !hasHeal))) return false;
  if (noMove && (sc.hasForcedMove || (Array.isArray(sc.forcedMoveDirections) && sc.forcedMoveDirections.length))) return false;
  return !ex.has(normalizeName(n?.title || ""));
 });
}
function buildCastDialogFlowModel(profile, session, power, flowOpts = {}) {
 const optsIn = flowOpts && typeof flowOpts === "object" ? flowOpts : {};
 const stageRaw = String(optsIn.stage || (power ? "options" : "list"));
 const hasRole = Boolean(optsIn.role);
 const autoSkipped = Boolean(optsIn.autoSkipped);
 const hasGmTargetCtrl = Boolean(optsIn.hasGmTargetCtrl);
 const hasPendingCounterCast = Boolean(optsIn.hasPendingCounterCast);
 const gmSlotBlocked = Boolean(optsIn.gmSlotBlocked);
 const hasSaveDelivery = Boolean(
  power && !hasGmTargetCtrl && !optsIn.isGmCast
  && power.combat?.delivery !== "weapon_attack"
  && (power.combat?.delivery === "save" || Boolean(power.combat?.hasSave && power.combat?.saveAbility))
 );
 const isSavePower = optsIn.isSavePower !== undefined ? Boolean(optsIn.isSavePower) : hasSaveDelivery;
 const saveOutcome = String(optsIn.saveOutcome || "").trim().toLowerCase();
 const isResolved = Boolean(optsIn.resolved || stageRaw === "resolved" || stageRaw === "outcome" || stageRaw === "saveOutcome" || stageRaw === "result" || stageRaw === "saveResult");
 let activeStep = stageRaw === "options" ? "configure" : (stageRaw === "roles" ? "list" : stageRaw);
 if (isSavePower && isResolved) {
  if (stageRaw === "result" || stageRaw === "saveResult" || (stageRaw === "resolved" && saveOutcome)) activeStep = "result";
  else activeStep = "outcome";
 } else if (isResolved) {
  activeStep = "resolved";
 }
 const preCastChoices = [];
 let hasAttackRoll = false;
 if (power && typeof power === "object") {
 const cStats = optsIn.casting || (profile ? castingStats(profile, session) : null);
 const castOpts = Array.isArray(optsIn.opts)
 ? optsIn.opts
 : (profile ? powerCastOptions(profile, session, power) : []);
 const castModes = powerCastingModes(power);
 const fecOptions = Array.isArray(optsIn.fecOptions)
 ? optsIn.fecOptions
 : (profile ? applicableForceEmpoweredOptions(profile, session, power) : []);
 const baseStats = optsIn.baseStats
 || (profile && cStats
 ? resolvePowerCombatStats(power, power.level || 0, cStats, profile, session)
 : null);
 const onCastMods = Array.isArray(optsIn.onCastMods)
 ? optsIn.onCastMods
 : (profile ? applicableOnCastModifiers(profile, session, power, baseStats, power.level || 0) : []);
 const hasAttachedCompanions = Boolean(Array.isArray(session?.companions) && session.companions.some(c => c && typeof c === "object"));
 const castTargetSpec = resolveCastCompanionTargetSpec(power);
 const focusBlocked = optsIn.focusBlocked !== undefined
 ? Boolean(optsIn.focusBlocked)
 : Boolean(castingFocusStatus(profile, session, power, {
 isInnateOnly: areCastOptionsInnateOnly(castOpts)
 }).blocked);
 const timingInfo = describePowerCastingTiming(power, optsIn.selectedCastingModeId || "");
 const activeConcs = session ? activeConcentrations(session) : [];
 if (castOpts.length > 1) {
 preCastChoices.push("castLevel");
 } else if (castOpts.length === 1) {
 const onlyOpt = castOpts[0];
 if ((Number(onlyOpt?.cost) || 0) > 0 || Boolean(onlyOpt?.freeCastId)) preCastChoices.push("resourceCost");
 if (Boolean(onlyOpt?.disabled) || gmSlotBlocked) preCastChoices.push("blocked");
 } else {
 preCastChoices.push("blocked");
 }
 if (castModes.length > 1) preCastChoices.push("castingMode");
 if (fecOptions.length > 0) preCastChoices.push("fec");
 const companionBoosts = Array.isArray(optsIn.companionBoosts)
  ? optsIn.companionBoosts
  : (profile && hasAttachedCompanions && typeof collectCompanionOnPowerCastBoosts === "function"
   ? collectCompanionOnPowerCastBoosts(profile, session, power, { castLevel: power.level || 0, stats: baseStats })
   : []);
 if (onCastMods.length > 0 || companionBoosts.length > 0) preCastChoices.push("onCastModifier");
 if (Boolean(baseStats?.powerSurge)) preCastChoices.push("powerSurge");
 if (Boolean(power.ongoing)) preCastChoices.push("ongoing");
 if (Boolean(power.concentration) || Boolean(timingInfo?.requiresCastingConcentration && activeConcs.length > 0)) {
 preCastChoices.push("concentration");
 }
 if (Boolean(power.effects?.choiceKind)) preCastChoices.push("choice");
 if (Boolean(power.weaponSelectSpec)) preCastChoices.push("weaponSelect");
 if (
 (!hasGmTargetCtrl && !optsIn.isGmCast && castTargetSpec.eligible && hasAttachedCompanions)
 || (!hasGmTargetCtrl && !optsIn.isGmCast && power.targetScope === "selfOrAllies")
 || Boolean(baseStats?.hasAshla)
 ) {
 preCastChoices.push("allyTarget");
 }
 hasAttackRoll = Boolean(baseStats && baseStats.delivery !== "Automatic Hit" && ((baseStats.toHit !== null && baseStats.toHit !== undefined) || baseStats.deliveryKind === "attack" || baseStats.isWeaponAttackPower));
 if (hasAttackRoll && canSpendInspiration(profile, session)) preCastChoices.push("inspiration");
 const attackCrbs = hasAttackRoll ? (resolveConsumableRollBonuses(profile, session, { domain: "attack" })?.eligible || []) : [];
 if (attackCrbs.length > 0) preCastChoices.push("consumableRollBonus");
 if (focusBlocked) preCastChoices.push("focusRequired");
 if (hasGmTargetCtrl) preCastChoices.push("gmTarget");
 if (hasPendingCounterCast) preCastChoices.push("gmCounterCast");
 if (power.combat?.delivery === "weapon_attack") preCastChoices.push("weaponAttack");
 }
 const hasPreCastChoices = preCastChoices.length > 0;
 const canAutoSkipConfigure = Boolean(power && !hasPreCastChoices && !optsIn.disableAutoSkip);
 const defaultConfigureSummary = power
 ? (power.level > 0 ? ("Level " + power.level + "+") : "At-Will")
 : "";
 const configureSummary = isResolved
 ? (autoSkipped ? "Auto-skipped" : String(optsIn.configureSummary || defaultConfigureSummary))
 : String(optsIn.configureSummary || defaultConfigureSummary);
 const resolvedSummary = isResolved ? String(optsIn.resolvedSummary || "") : "";
 const outcomeSummary = activeStep === "result"
  ? (saveOutcome === "success" ? "Saved" : (saveOutcome === "fail" ? "Failed Save" : ""))
  : "";
 const powerLabel = String(optsIn.powerName || power?.name || "");
 let breadcrumbs = [];
 if (isSavePower) {
  let idx = 1;
  if (hasRole) {
   breadcrumbs.push({
    id: "list",
    index: idx++,
    label: "Power",
    summary: activeStep === "list" ? "" : powerLabel,
    status: activeStep === "list" ? "active" : "completed",
    clickable: activeStep !== "list"
   });
  }
  if (hasRole || activeStep !== "list") {
   breadcrumbs.push({
    id: "configure",
    index: idx++,
    label: hasRole ? "Configure" : "Configure Cast",
    summary: activeStep === "list" ? "" : configureSummary,
    status: activeStep === "configure" ? "active" : ((activeStep === "outcome" || activeStep === "result") ? "completed" : "upcoming"),
    clickable: activeStep === "outcome" || activeStep === "result"
   });
   breadcrumbs.push({
    id: "outcome",
    index: idx++,
    label: "Save Outcome",
    summary: outcomeSummary,
    status: activeStep === "outcome" ? "active" : (activeStep === "result" ? "completed" : "upcoming"),
    clickable: activeStep === "result"
   });
   breadcrumbs.push({
    id: "result",
    index: idx++,
    label: "Resolve Result",
    summary: "",
    status: activeStep === "result" ? "active" : "upcoming",
    clickable: false
   });
  }
 } else if (hasRole) {
 breadcrumbs = [
 {
 id: "list",
 index: 1,
 label: "Power",
 summary: activeStep === "list" ? "" : powerLabel,
 status: activeStep === "list" ? "active" : "completed",
 clickable: activeStep !== "list"
 },
 {
 id: "configure",
 index: 2,
 label: "Configure",
 summary: activeStep === "list" ? "" : configureSummary,
 status: activeStep === "configure" ? "active" : (activeStep === "resolved" ? "completed" : "upcoming"),
 clickable: activeStep === "resolved"
 },
 {
 id: "resolved",
 index: 3,
 label: "Resolved",
 summary: resolvedSummary,
 status: activeStep === "resolved" ? "active" : "upcoming",
 clickable: false
 }
 ];
 } else if (activeStep !== "list") {
 breadcrumbs = [
 {
 id: "configure",
 index: 1,
 label: "Configure Cast",
 summary: configureSummary,
 status: isResolved ? "completed" : "active",
 clickable: isResolved
 },
 {
 id: "resolved",
 index: 2,
 label: "Cast Resolved",
 summary: resolvedSummary,
 status: isResolved ? "active" : "upcoming",
 clickable: false
 }
 ];
 }
 const showBack = activeStep === "resolved" || activeStep === "outcome" || activeStep === "result" || (activeStep === "configure" && hasRole);
 const backTarget = activeStep === "result"
 ? "outcome"
 : ((activeStep === "outcome" || activeStep === "resolved")
 ? "configure"
 : (activeStep === "configure" && hasRole ? "list" : ""));
 return {
 activeStep,
 hasRole,
 isSavePower,
 hasAttackRoll,
 preCastChoices,
 hasPreCastChoices,
 canAutoSkipConfigure,
 autoSkipped,
 showBack,
 backTarget,
 breadcrumbs
 };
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
 const wt = String(powerType || "").toLowerCase();
 const cNotes = resolveContextualNotes(profile, session, "casting").filter(cn => {
 const st = String(cn.castingScope?.powerType || "").trim().toLowerCase();
 return !st || !wt || st === wt;
 });
 if (cNotes.length) {
 const row = document.createElement("div");
 row.className = "binderCastingRuleRow";
 row.setAttribute("role", "region");
 row.setAttribute("aria-label", powerType + " casting rules");
 appendText(row, "span", "Casting rules:").className = "binderCastingRuleLabel muted";
 const seen = new Set();
 for (const cn of cNotes) {
 const lbl = String(cn.title || cn.source || "Casting rule").trim();
 const key = normalizeName(cn.sourceObj?.name || cn.source || lbl) + "|" + normalizeName(lbl);
 if (!lbl || seen.has(key)) continue;
 seen.add(key);
 const ln = typeof createRuleLink === "function" ? createRuleLink(lbl, cn.sourceObj || cn.source || lbl, { profile, session, className: "binderCastingRuleChip" }) : null;
 if (ln?.nodeType === 1) { row.append(ln); continue; }
 const b = appendText(row, "button", lbl);
 b.type = "button"; b.className = "ruleLink binderCastingRuleChip";
 b.addEventListener("click", ev => typeof showInfo === "function" && showInfo(lbl, cn.source ? [["Source", cn.source]] : [], cn.text || "", { trigger: ev.currentTarget }));
 row.append(b);
 }
 if (row.children.length > 1) root.append(row);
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
 const castDisabledReason = castBtn.disabled
 ? (blocked ? "Unavailable while Incapacitated" : (reactionBlocked ? (conditionState(session, profile).shocked ? "Unavailable while Shocked" : "Unavailable while reactions are blocked") : ""))
 : "";
 if (castDisabledReason) {
 appendDisabledReasonPill(controls, castDisabledReason, { before: castBtn });
 }
 if (!isActorBuildLocked()) {
 ownedControl(controls, "Remove", p.name, () => removeKnownPower(p.name));
 }
 }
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
 getElementById("powerCatalog")?.showModal();
 search?.focus();
}
function wireCasting() {
 const dialog = getElementById("castDialog");
 if (dialog) {
 wireDialogDismissal(dialog, getElementById("castClose"));
 dialog.addEventListener("close", () => {
 const trigger = castDraft?.trigger;
 if (castDraft?.weaponFlow && !castDraft.weaponFlow.closingConfirmed && !castDraft.weaponFlow.outcome && typeof castDraft.weaponFlow.rollbackUnresolvedOnDismiss === "function") {
  castDraft.weaponFlow.rollbackUnresolvedOnDismiss();
 }
 if (castDraft?.weaponFlow?.txState && typeof resolveWeaponAttackDismissPure === "function") {
  const hasCustomActor = Boolean(castDraft?.actorAdapter || castDraft?.companionActor);
  const closeAdapter = typeof resolveCastActorAdapter === "function"
   ? resolveCastActorAdapter(castDraft?.actorAdapter || castDraft?.companionActor)
   : null;
  const closeSession = closeAdapter?.getActor?.()?.session || (hasCustomActor ? null : app?.character?.session) || null;
  if (closeSession) resolveWeaponAttackDismissPure(closeSession, castDraft.weaponFlow.txState, { mutateInPlace: true });
 }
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
 castDraft.disableAutoSkip = false;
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
 getElementById("powerTreeToggleBtn")?.addEventListener("click", () => {
 powerLibraryState.sidebarCollapsed = !powerLibraryState.sidebarCollapsed;
 _syncPowerSidebarVisibility();
 });
 getElementById("powerTreeUpBtn")?.addEventListener("click", () => {
 if (powerLibraryState.taxonomyPath.length > 0) {
 powerLibraryState.taxonomyPath = powerLibraryState.taxonomyPath.slice(0, -1);
 powerLibraryPage = 0;
 renderPowerLibrary();
 }
 });
 getElementById("powerResetFiltersBtn")?.addEventListener("click", () => {
 const sEl = getElementById("powerSearch");
 if (sEl) sEl.value = "";
 const tEl = getElementById("powerTimingFilter");
 if (tEl) tEl.value = "";
 const avEl = getElementById("powerAvailableOnly");
 if (avEl) avEl.setAttribute("aria-pressed", "false");
 powerLibraryState.taxonomyPath = [];
 powerLibraryPage = 0;
 renderPowerLibrary();
 sEl?.focus?.({ preventScroll: true });
 });
 getElementById("powerAvailableOnly")?.addEventListener("click", ev => { const b = ev.currentTarget; b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); powerLibraryPage = 0; renderPowerLibrary(); });
 const onPowerSearch = _debounceFn(() => { powerLibraryPage = 0; renderPowerLibrary(); }, 120);
 getElementById("powerSearch")?.addEventListener("input", onPowerSearch);
 for (const id of ["powerTimingFilter", "powerSort"]) {
 getElementById(id)?.addEventListener("change", () => { powerLibraryPage = 0; renderPowerLibrary(); });
 }
 const scrollPowerTop = () => {
 const resEl = getElementById("powerCatalogResults");
 if (resEl) resEl.scrollTop = 0;
 const mainEl = getElementById("powerCatalogMain");
 if (mainEl) mainEl.scrollTop = 0;
 };
 getElementById("previousPowerPage")?.addEventListener("click", () => { powerLibraryPage--; renderPowerLibrary(); scrollPowerTop(); });
 getElementById("nextPowerPage")?.addEventListener("click", () => { powerLibraryPage++; renderPowerLibrary(); scrollPowerTop(); });
 }
 for (const id of ["knownForceSearch", "knownTechSearch"]) {
 getElementById(id)?.addEventListener("input", () => renderPowerManager(app.character.profile, app.character.session));
 }
}

function areCastOptionsInnateOnly(castOpts) {
 const opts = Array.isArray(castOpts) ? castOpts : [];
 return opts.length > 0 && opts.every(o => Boolean(o?.isInnateAtWill || (o?.freeCastId && !(Number(o?.cost) > 0))));
}
function isPowerCastUpcastable(profile, session, power, castOpts = null) {
 if (!power || typeof power !== "object") return false;
 const baseLevel = Number(power.level) || 0;
 if (baseLevel <= 0) return false;
 const opts = Array.isArray(castOpts)
  ? castOpts
  : (profile ? powerCastOptions(profile, session, power) : []);
 return opts.some(o => Number(o?.level) > baseLevel);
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
function formatPowerDescriptionForCast(power, canUpcast = true) {
 if (!power || typeof power !== "object") return "";
 const baseDesc = String(power.description || "");
 if (canUpcast) {
  return baseDesc + (power.higherLevel ? "\n\nAt Higher Levels: " + power.higherLevel : "");
 }
 return stripPowerUpcastProse(baseDesc, power);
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
 if (gp?.freeCasts > 0) return gp.freeCasts + "/" + formatInnatePowerRecharge(gp.recharge);
 if (gp?.atWill) return "At-will";
 const sb = pre?.sbInnateUses !== undefined ? pre.sbInnateUses : (isStatblockProfile(profile) ? statblockInnateCastingUses(profile, session) : null);
 const e = sb?.byName?.get(key);
 if (e?.max > 0) return e.max + "/day";
 if (sb?.atWillSet?.has(key)) return "At-will";
 const o = powerCastOptions(profile, session, p);
 if (areCastOptionsInnateOnly(o)) {
  if (o.some(x => x?.isInnateAtWill)) return "At-will";
  const fc = o.find(x => x?.freeCastId && x.freeMax > 0);
  if (fc) return fc.freeMax + "/Long Rest";
 }
 return "";
}
